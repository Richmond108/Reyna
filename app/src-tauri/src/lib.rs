//! Tauri 2 shell for the Windows video/audio player.
//!
//! Phase 0/1 scaffold: transparent frameless window (mpv's child HWND renders
//! beneath the WebView2 layer), mpv sidecar lifecycle, JSON IPC controller and
//! a small whitelist of typed commands. No arbitrary mpv/shell passthrough.

mod media;
mod mpv;
mod tools;

use std::path::PathBuf;
use std::sync::atomic::{AtomicBool, Ordering};
use std::sync::{Arc, Mutex};

use serde_json::{json, Value};
use tauri::menu::{Menu, MenuItem};
use tauri::tray::{MouseButton, MouseButtonState, TrayIconBuilder, TrayIconEvent};
use tauri::{AppHandle, Emitter, Manager, State};
use tauri::WebviewWindow;

use mpv::MpvController;

struct AppState {
    mpv: Mutex<Option<Arc<MpvController>>>,
    close_to_tray: AtomicBool,
}

/// Run blocking work (processes, shell calls, native dialogs, disk scans) on
/// Tauri's blocking pool so Tokio async workers stay free for other commands.
async fn offload<T, F>(label: &'static str, work: F) -> Result<T, String>
where
    T: Send + 'static,
    F: FnOnce() -> Result<T, String> + Send + 'static,
{
    tauri::async_runtime::spawn_blocking(work)
        .await
        .map_err(|e| format!("{label} task failed: {e}"))?
}

/// Locate the bundled mpv.exe: explicit override, installed resource dir,
/// executable-relative fallbacks, then the dev source tree.
fn resolve_mpv_path(app: &AppHandle) -> Result<PathBuf, String> {
    if let Ok(override_path) = std::env::var("MEDIAPLAYER_MPV_PATH") {
        let p = PathBuf::from(&override_path);
        if p.is_file() {
            return Ok(p);
        }
    }

    let mut candidates: Vec<PathBuf> = Vec::new();
    if let Ok(resource_dir) = app.path().resource_dir() {
        candidates.push(resource_dir.join("resources").join("mpv").join("mpv.exe"));
        candidates.push(resource_dir.join("mpv").join("mpv.exe"));
    }
    if let Ok(exe) = std::env::current_exe() {
        if let Some(dir) = exe.parent() {
            candidates.push(dir.join("resources").join("mpv").join("mpv.exe"));
            candidates.push(dir.join("mpv").join("mpv.exe"));
        }
    }
    candidates.push(
        PathBuf::from(env!("CARGO_MANIFEST_DIR"))
            .join("resources")
            .join("mpv")
            .join("mpv.exe"),
    );

    for candidate in &candidates {
        if candidate.is_file() {
            return Ok(candidate.clone());
        }
    }

    Err(format!(
        "mpv.exe not found. Looked in: {}",
        candidates
            .iter()
            .map(|p| p.display().to_string())
            .collect::<Vec<_>>()
            .join("; ")
    ))
}

/// Tauri top-level HWND cast to the unsigned 32-bit value mpv's `--wid` expects.
/// (A sign-extended 64-bit HWND makes mpv open a separate window instead.)
#[cfg(windows)]
fn window_hwnd_u32(window: &WebviewWindow) -> Result<u32, String> {
    let hwnd = window
        .hwnd()
        .map_err(|e| format!("failed to get main window HWND: {e}"))?;
    let value = hwnd.0 as usize as u32;
    if value == 0 {
        return Err("main window HWND is null".into());
    }
    Ok(value)
}

#[cfg(not(windows))]
fn window_hwnd_u32(_window: &WebviewWindow) -> Result<u32, String> {
    Err("mpv --wid embedding is currently implemented for Windows only".into())
}

/// Enable or clear the mini player aspect ratio lock on the current window.
#[tauri::command]
fn set_window_aspect(window: WebviewWindow, ratio: Option<f64>) -> Result<(), String> {
    #[cfg(windows)]
    {
        let hwnd = window
            .hwnd()
            .map_err(|e| format!("failed to get window HWND: {e}"))?
            .0 as isize as windows_sys::Win32::Foundation::HWND;
        miniwin::install(hwnd);
        miniwin::set_aspect(ratio);
    }
    #[cfg(not(windows))]
    {
        let _ = (window, ratio);
    }
    Ok(())
}

/// Snap the embedded mpv video window to the client area right now. The mpv side
/// follows parent resizes asynchronously, so a scripted resize (mini player, restore)
/// would otherwise leave uncovered edges visible until mpv catches up.
#[tauri::command]
fn fit_video_child(window: WebviewWindow) -> Result<(), String> {
    #[cfg(windows)]
    {
        use windows_sys::Win32::Foundation::HWND;
        let hwnd = window
            .hwnd()
            .map_err(|e| e.to_string())?
            .0 as isize as HWND;
        if let Some(child) = pipwin::find_mpv_child(hwnd) {
            pipwin::fit_child_now(child, hwnd)?;
        }
    }
    #[cfg(not(windows))]
    {
        let _ = window;
    }
    Ok(())
}

fn with_mpv<F>(state: &State<'_, AppState>, f: F) -> Result<Value, String>
where
    F: FnOnce(&MpvController) -> Result<Value, String>,
{
    let (controller, stale) = {
        let mut guard = state
            .mpv
            .lock()
            .map_err(|_| "mpv state lock poisoned".to_string())?;
        let controller = match guard.as_ref() {
            Some(existing) if existing.is_alive() => Some(Arc::clone(existing)),
            _ => None,
        };
        let stale = if controller.is_none() {
            guard.take()
        } else {
            None
        };
        (controller, stale)
    };
    drop(stale);
    let controller = controller
        .ok_or_else(|| "mpv sidecar is not running".to_string())?;
    f(&controller)
}

#[tauri::command(async)]
fn mpv_start(
    app: AppHandle,
    window: WebviewWindow,
    state: State<'_, AppState>,
) -> Result<Value, String> {
    // Take the lock only for a quick liveness check / slot update; spawning
    // mpv and polling its IPC pipes must never block other mpv commands.
    let stale = {
        let mut guard = state
            .mpv
            .lock()
            .map_err(|_| "mpv state lock poisoned".to_string())?;
        match guard.as_ref() {
            Some(existing) if existing.is_alive() => {
                return Ok(existing.status_json());
            }
            _ => guard.take(),
        }
    };
    drop(stale);

    let mpv_path = resolve_mpv_path(&app)?;
    let hwnd = window_hwnd_u32(&window)?;
    let controller = Arc::new(MpvController::spawn(&app, hwnd, &mpv_path)?);

    // Re-check under a short lock in case another concurrent start won while
    // this one was spawning. Drop any discarded controller outside the lock.
    let (status, to_drop) = {
        let mut guard = state
            .mpv
            .lock()
            .map_err(|_| "mpv state lock poisoned".to_string())?;
        let existing_alive = guard.as_ref().map_or(false, |c| c.is_alive());
        if existing_alive {
            let status = guard
                .as_ref()
                .map(|c| c.status_json())
                .unwrap_or(Value::Null);
            (status, Some(controller))
        } else {
            let replaced = guard.replace(controller);
            let status = guard
                .as_ref()
                .map(|c| c.status_json())
                .unwrap_or(Value::Null);
            (status, replaced)
        }
    };
    drop(to_drop);
    Ok(status)
}

pub(crate) fn ytdl_format_for(quality: Option<&str>) -> String {
    let q = quality.unwrap_or("1080");
    if q == "audio" {
        return "bestaudio[acodec^=opus][protocol!*=m3u8]/bestaudio[acodec^=mp4a][protocol!*=m3u8]/bestaudio/best".to_string();
    }
    let height = match q {
        "8k" => 4320,
        "4k" => 2160,
        other => other
            .parse::<u32>()
            .ok()
            .filter(|h| (144..=4320).contains(h))
            .unwrap_or(1080),
    };
    // Prefer YouTube HLS H.264 video when it exists (up to 1080p). Each HLS segment has its
    // own URL, so it avoids the DASH fragmented MP4 demuxer. For 1440p and above HLS H.264
    // does not exist, and this mpv/FFmpeg build loses its place after a backward seek in a
    // fragmented MP4 DASH stream: playback jumps to the previous seek keyframe nearby and
    // freezes. The VP9 WebM DASH stream does not have that seek bug, so prefer it before the
    // MP4 formats.
    let hls = if height <= 1080 {
        format!(
            "bestvideo[height<=?{height}][vcodec^=avc1][protocol^=m3u8]+bestaudio[acodec^=opus][protocol!*=m3u8]/bestvideo[height<=?{height}][vcodec^=avc1][protocol^=m3u8]+bestaudio[acodec^=mp4a][protocol!*=m3u8]/"
        )
    } else {
        String::new()
    };
    let webm = format!(
        "bestvideo[height<=?{height}][vcodec^=vp9][protocol!*=m3u8]+bestaudio[acodec^=opus][protocol!*=m3u8]/bestvideo[height<=?{height}][vcodec^=vp9][protocol!*=m3u8]+bestaudio[acodec^=mp4a][protocol!*=m3u8]/bestvideo[height<=?{height}][ext=webm][protocol!*=m3u8]+bestaudio[acodec^=opus][protocol!*=m3u8]/bestvideo[height<=?{height}][ext=webm][protocol!*=m3u8]+bestaudio[acodec^=mp4a][protocol!*=m3u8]/"
    );
    format!(
        "{hls}{webm}bestvideo[height<=?{height}][protocol!*=m3u8]+bestaudio[acodec^=opus][protocol!*=m3u8]/bestvideo[height<=?{height}][protocol!*=m3u8]+bestaudio[acodec^=mp4a][protocol!*=m3u8]/bestvideo[height<=?{height}][protocol!*=m3u8]+bestaudio/best[height<=?{height}]/best"
    )
}

fn is_youtube_url(url: &str) -> bool {
    let rest = match url.strip_prefix("https://").or_else(|| url.strip_prefix("http://")) {
        Some(r) => r,
        None => return false,
    };
    let host = rest
        .split(['/', '?', '#'])
        .next()
        .unwrap_or("")
        .rsplit('@')
        .next()
        .unwrap_or("")
        .split(':')
        .next()
        .unwrap_or("")
        .to_ascii_lowercase();
    host == "youtube.com"
        || host.ends_with(".youtube.com")
        || host == "youtu.be"
        || host == "youtube-nocookie.com"
        || host.ends_with(".youtube-nocookie.com")
}

fn edl_num(v: f64) -> String {
    if (v - v.round()).abs() < 0.001 {
        format!("{}", v.round() as i64)
    } else {
        format!("{v:.3}")
    }
}

/// Build an mpv EDL URL from cached direct YouTube stream URLs. Wrapping them
/// in edl:// keeps mpv's ytdl_hook from resolving the link a second time.
fn resolved_youtube_target(stream: &Value) -> Option<(String, Value)> {
    let urls = stream.get("urls")?.as_array()?;
    let mut list: Vec<&str> = Vec::new();
    for u in urls {
        let s = u.as_str()?;
        if !(s.starts_with("http://") || s.starts_with("https://")) {
            return None;
        }
        list.push(s);
    }
    if list.is_empty() || list.len() > 2 {
        return None;
    }
    let headers = stream.get("headers").cloned().unwrap_or(Value::Null);
    if list.len() == 1 {
        return Some((list[0].to_string(), headers));
    }
    let kinds = stream.get("kinds").and_then(|v| v.as_array());
    let metas = stream.get("meta").and_then(|v| v.as_array());
    let duration = stream.get("duration").and_then(|v| v.as_f64()).unwrap_or(0.0);
    // Every entry needs an explicit length; without it mpv's timeline treats the
    // stream as open ended, duration grows after each seek and playback breaks.
    let length = if duration > 0.0 {
        format!(",length={}", edl_num(duration))
    } else {
        String::new()
    };
    let mut parts = Vec::with_capacity(list.len());
    for (i, u) in list.iter().enumerate() {
        let kind = kinds
            .and_then(|a| a.get(i))
            .and_then(|v| v.as_str())
            .unwrap_or(if i == 0 { "video" } else { "audio" });
        let mut delay = String::new();
        if kind == "video" || kind == "audio" {
            delay.push_str(&format!("!delay_open,media_type={kind}"));
            if let Some(m) = metas.and_then(|a| a.get(i)).and_then(|v| v.as_object()) {
                if let Some(codec) = m.get("codec").and_then(|v| v.as_str()) {
                    if !codec.is_empty() {
                        delay.push_str(&format!(",codec=%{}%{}", codec.len(), codec));
                    }
                }
                if kind == "video" {
                    for (key, opt) in [("width", "w"), ("height", "h"), ("fps", "fps")] {
                        if let Some(v) = m.get(key).and_then(|v| v.as_f64()) {
                            if v > 0.0 {
                                delay.push_str(&format!(",{opt}={}", edl_num(v)));
                            }
                        }
                    }
                } else if let Some(v) = m.get("samplerate").and_then(|v| v.as_f64()) {
                    if v > 0.0 {
                        delay.push_str(&format!(",samplerate={}", edl_num(v)));
                    }
                }
            }
            delay.push(';');
        }
        parts.push(format!(
            "!new_stream;!no_clip;!no_chapters;{}%{}%{}{}",
            delay,
            u.len(),
            u,
            length
        ));
    }
    let target = format!("edl://{}", parts.join(";"));
    Some((target, headers))
}

#[tauri::command(async)]
fn mpv_load(
    state: State<'_, AppState>,
    file: String,
    start: Option<f64>,
    paused: Option<bool>,
    quality: Option<String>,
    stream: Option<Value>,
) -> Result<Value, String> {
    let is_url = file.starts_with("http://") || file.starts_with("https://");
    if !is_url && !std::path::Path::new(&file).is_file() {
        return Err(format!("file does not exist: {file}"));
    }
    let ytdl_fmt = ytdl_format_for(quality.as_deref());
    let mut target = file.clone();
    let mut load_options = serde_json::Map::new();
    if is_youtube_url(&file) {
        if let Some((edl, headers)) = stream.as_ref().and_then(resolved_youtube_target) {
            target = edl;
            if let Some(ua) = headers.get("User-Agent").and_then(|v| v.as_str()) {
                if !ua.is_empty() {
                    load_options.insert("user-agent".into(), Value::String(ua.to_string()));
                }
            }
            let mut fields: Vec<Value> = Vec::new();
            for key in ["Cookie", "Referer", "X-Forwarded-For"] {
                if let Some(v) = headers.get(key).and_then(|v| v.as_str()) {
                    if !v.is_empty() {
                        fields.push(Value::String(format!("{key}: {v}")));
                    }
                }
            }
            if !fields.is_empty() {
                load_options.insert("http-header-fields".into(), Value::Array(fields));
            }
        }
    }
    if let Some(start_at) = start.filter(|s| s.is_finite() && *s >= 0.0) {
        load_options.insert("start".into(), Value::String(format!("{start_at:.3}")));
    }
    with_mpv(&state, |controller| {
        let _ = controller.command_strs(&["set_property", "ytdl-format", &ytdl_fmt]);
        let mut command = vec![
            serde_json::Value::String("loadfile".into()),
            serde_json::Value::String(target),
            serde_json::Value::String("replace".into()),
        ];
        if !load_options.is_empty() {
            command.push(json!(0));
            command.push(Value::Object(load_options));
        }
        let reply = controller.request(Value::Array(command))?;
        // pause can persist across loadfile; set it explicitly for the new item.
        let _ = controller.command_strs(&[
            "set_property",
            "pause",
            if paused.unwrap_or(false) { "yes" } else { "no" },
        ]);
        Ok(reply)
    })
}

#[tauri::command(async)]
fn mpv_toggle_pause(state: State<'_, AppState>) -> Result<Value, String> {
    with_mpv(&state, |c| c.command_strs(&["cycle", "pause"]))
}

#[tauri::command(async)]
fn mpv_seek(state: State<'_, AppState>, pos: f64) -> Result<Value, String> {
    if !pos.is_finite() {
        return Err("seek position must be finite".into());
    }
    let pos = pos.max(0.0);
    with_mpv(&state, |c| {
        c.command_strs(&["seek", &format!("{pos:.3}"), "absolute"])
    })
}

#[tauri::command(async)]
fn mpv_set_volume(state: State<'_, AppState>, level: f64) -> Result<Value, String> {
    if !level.is_finite() {
        return Err("volume must be finite".into());
    }
    // mpv runs with --volume-max=200; 200% is +6 dB software gain.
    let level = level.clamp(0.0, 200.0);
    with_mpv(&state, |c| {
        c.request(json!(["set_property", "volume", level]))
    })
}

#[tauri::command(async)]
fn mpv_set_mute(state: State<'_, AppState>, mute: bool) -> Result<Value, String> {
    with_mpv(&state, |c| c.request(json!(["set_property", "mute", mute])))
}

#[tauri::command(async)]
fn mpv_set_speed(state: State<'_, AppState>, speed: f64) -> Result<Value, String> {
    if !speed.is_finite() {
        return Err("speed must be finite".into());
    }
    let speed = speed.clamp(0.25, 5.0);
    with_mpv(&state, |c| {
        c.request(json!(["set_property", "speed", speed]))
    })
}

#[tauri::command(async)]
fn mpv_set_track(
    state: State<'_, AppState>,
    kind: String,
    track: Value,
) -> Result<Value, String> {
    let prop = match kind.as_str() {
        "audio" => "aid",
        "sub" | "subtitle" => "sid",
        "video" => "vid",
        _ => return Err(format!("unknown track kind: {kind}")),
    };
    let valid_track = track.is_number() || track.as_str() == Some("no");
    if !valid_track {
        return Err("track must be a numeric id or \"no\"".into());
    }
    with_mpv(&state, |c| c.request(json!(["set_property", prop, track])))
}

#[tauri::command(async)]
fn mpv_set_prop(state: State<'_, AppState>, name: String, value: Value) -> Result<Value, String> {
    const ALLOWED: &[&str] = &[
        "sub-font-size", "sub-color", "sub-border-style", "sub-back-color",
        "sub-outline-size", "sub-shadow-offset", "sub-shadow-color", "sub-blur",
        "sub-pos", "sub-margin-y", "sub-margin-y-offset", "sub-delay",
        "sub-ass-override", "sub-font", "sub-spacing", "sub-line-spacing",
        "sub-bold", "sub-italic",
        "video-zoom", "video-aspect-override", "video-crop", "deinterlace",
        "vf", "panscan", "keepaspect-window", "stream-record",
    ];
    if !ALLOWED.contains(&name.as_str()) {
        return Err(format!("property not allowed: {name}"));
    }
    with_mpv(&state, |controller| {
        controller.request(json!(["set_property", name, value]))
    })
}

#[tauri::command(async)]
fn mpv_simple_command(state: State<'_, AppState>, command: String) -> Result<Value, String> {
    const ALLOWED: &[&str] = &["frame-step", "frame-back-step"];
    if !ALLOWED.contains(&command.as_str()) {
        return Err(format!("command not allowed: {command}"));
    }
    with_mpv(&state, |controller| controller.command_strs(&[command.as_str()]))
}

#[tauri::command]
async fn copy_image_to_clipboard(path: String) -> Result<(), String> {
    offload("clipboard", move || copy_image_to_clipboard_blocking(path)).await
}

fn copy_image_to_clipboard_blocking(path: String) -> Result<(), String> {
    if !std::path::Path::new(&path).is_file() {
        return Err("image file does not exist".into());
    }
    let escaped = path.replace('\'', "''");
    let script = format!(
        "Add-Type -AssemblyName System.Windows.Forms; Add-Type -AssemblyName System.Drawing; $img=[System.Drawing.Image]::FromFile('{escaped}'); [System.Windows.Forms.Clipboard]::SetImage($img); $img.Dispose()"
    );
    let mut cmd = std::process::Command::new("powershell.exe");
    cmd.args(["-NoProfile", "-STA", "-Command", &script]);
    #[cfg(windows)]
    {
        use std::os::windows::process::CommandExt;
        cmd.creation_flags(0x0800_0000);
    }
    // Bound the PowerShell helper; run_with_timeout kills it on timeout.
    let output = media::run_with_timeout(&mut cmd, std::time::Duration::from_secs(15))
        .ok_or_else(|| "clipboard copy failed or timed out".to_string())?;
    if !output.status.success() {
        return Err("clipboard copy failed".into());
    }
    Ok(())
}

#[cfg(windows)]
#[repr(C)]
struct ShFileOpStructW {
    hwnd: *mut core::ffi::c_void,
    w_func: u32,
    p_from: *const u16,
    p_to: *const u16,
    f_flags: u16,
    f_any_operations_aborted: i32,
    h_name_mappings: *mut core::ffi::c_void,
    lpsz_progress_title: *const u16,
}

#[cfg(windows)]
const FO_DELETE: u32 = 0x0003;
#[cfg(windows)]
const FOF_SILENT: u16 = 0x0004;
#[cfg(windows)]
const FOF_NOCONFIRMATION: u16 = 0x0010;
#[cfg(windows)]
const FOF_ALLOWUNDO: u16 = 0x0040;
#[cfg(windows)]
const FOF_NOERRORUI: u16 = 0x0400;

#[cfg(windows)]
#[link(name = "shell32")]
extern "system" {
    fn SHFileOperationW(file_op: *mut ShFileOpStructW) -> i32;
}

#[cfg(windows)]
fn recycle_one_file(path: &str) -> Result<(), String> {
    let from: Vec<u16> = path.encode_utf16().chain([0u16, 0u16]).collect();
    let mut op = ShFileOpStructW {
        hwnd: std::ptr::null_mut(),
        w_func: FO_DELETE,
        p_from: from.as_ptr(),
        p_to: std::ptr::null(),
        f_flags: FOF_ALLOWUNDO | FOF_SILENT | FOF_NOCONFIRMATION | FOF_NOERRORUI,
        f_any_operations_aborted: 0,
        h_name_mappings: std::ptr::null_mut(),
        lpsz_progress_title: std::ptr::null(),
    };
    let code = unsafe { SHFileOperationW(&mut op) };
    if code != 0 || op.f_any_operations_aborted != 0 {
        return Err("The file could not be moved to the Recycle Bin".to_string());
    }
    Ok(())
}

#[cfg(not(windows))]
fn recycle_one_file(_path: &str) -> Result<(), String> {
    Err("The Recycle Bin is only available on Windows".to_string())
}

#[tauri::command]
async fn delete_to_recycle_bin(path: String) -> Result<(), String> {
    offload("recycle", move || {
        let target = std::path::Path::new(&path);
        if !target.is_file() {
            return Err(format!("file does not exist: {path}"));
        }
        recycle_one_file(&path)?;
        if target.exists() {
            return Err(format!("file is still present after recycle bin request: {path}"));
        }
        Ok(())
    })
    .await
}

#[cfg(windows)]
mod pipwin {
    use std::sync::atomic::{AtomicBool, Ordering};
    use windows_sys::Win32::Foundation::{BOOL, HWND, LPARAM, RECT};
    use windows_sys::Win32::Graphics::Gdi::{CreateRoundRectRgn, DeleteObject, SetWindowRgn};
    use windows_sys::Win32::UI::HiDpi::GetDpiForWindow;
    use windows_sys::Win32::UI::WindowsAndMessaging::{
        EnumChildWindows, GetClassNameW, GetClientRect, IsWindowVisible, SetParent, SetWindowPos, HWND_BOTTOM,
        SWP_ASYNCWINDOWPOS, SWP_NOACTIVATE, SWP_NOOWNERZORDER, SWP_NOSENDCHANGING, SWP_NOZORDER, SWP_SHOWWINDOW,
    };

    const MINI_RADIUS_DIP: f64 = 16.0;
    static MINI_CLIP: AtomicBool = AtomicBool::new(false);

    pub fn set_mini_clip(enabled: bool) {
        MINI_CLIP.store(enabled, Ordering::Relaxed);
    }

    pub fn mini_clip_enabled() -> bool {
        MINI_CLIP.load(Ordering::Relaxed)
    }

    fn apply_clip(child: HWND, parent: HWND) {
        if !mini_clip_enabled() {
            unsafe {
                SetWindowRgn(child, std::ptr::null_mut(), 1);
            }
            return;
        }
        let mut rect: RECT = unsafe { std::mem::zeroed() };
        if unsafe { GetClientRect(parent, &mut rect) } == 0 {
            return;
        }
        let w = (rect.right - rect.left).max(1);
        let h = (rect.bottom - rect.top).max(1);
        let dpi = unsafe { GetDpiForWindow(parent) };
        let scale = if dpi > 0 { dpi as f64 / 96.0 } else { 1.0 };
        let radius = ((MINI_RADIUS_DIP * scale).round() as i32).max(1);
        let rgn = unsafe { CreateRoundRectRgn(0, 0, w + 1, h + 1, radius * 2, radius * 2) };
        if rgn.is_null() {
            return;
        }
        let ok = unsafe { SetWindowRgn(child, rgn, 1) };
        if ok == 0 {
            unsafe {
                DeleteObject(rgn);
            }
        }
    }

    pub fn refresh_clip(child: HWND, parent: HWND) {
        apply_clip(child, parent);
    }

    unsafe extern "system" fn find_mpv_cb(hwnd: HWND, lparam: LPARAM) -> BOOL {
        let mut buf = [0u16; 64];
        let n = GetClassNameW(hwnd, buf.as_mut_ptr(), buf.len() as i32);
        let len = if n > 0 { n as usize } else { 0 };
        let class = String::from_utf16_lossy(&buf[..len]);
        if class == "mpv" {
            *(lparam as *mut HWND) = hwnd;
            return 0;
        }
        1
    }

    pub fn find_mpv_child(parent: HWND) -> Option<HWND> {
        let mut found: HWND = std::ptr::null_mut();
        unsafe {
            EnumChildWindows(
                parent,
                Some(find_mpv_cb),
                &mut found as *mut HWND as LPARAM,
            );
        }
        if found.is_null() {
            None
        } else {
            Some(found)
        }
    }

    fn fit_child(child: HWND, parent: HWND, initial: bool) -> Result<(), String> {
        let mut rect: RECT = unsafe { std::mem::zeroed() };
        if unsafe { GetClientRect(parent, &mut rect) } == 0 {
            return Err("cannot read picture in picture size".into());
        }
        let w = (rect.right - rect.left).max(1);
        let h = (rect.bottom - rect.top).max(1);
        let (after, flags) = if initial {
            (
                HWND_BOTTOM,
                SWP_ASYNCWINDOWPOS | SWP_NOACTIVATE | SWP_NOOWNERZORDER | SWP_NOSENDCHANGING | SWP_SHOWWINDOW,
            )
        } else {
            (
                std::ptr::null_mut(),
                SWP_ASYNCWINDOWPOS | SWP_NOACTIVATE | SWP_NOZORDER | SWP_NOOWNERZORDER | SWP_NOSENDCHANGING,
            )
        };
        unsafe {
            SetWindowPos(child, after, 0, 0, w, h, flags);
        }
        apply_clip(child, parent);
        Ok(())
    }

    pub fn set_parent_fill(child: HWND, parent: HWND) -> Result<(), String> {
        unsafe {
            SetParent(child, parent);
        }
        fit_child(child, parent, true)
    }

    pub fn refit_child(child: HWND, parent: HWND) -> Result<(), String> {
        fit_child(child, parent, false)
    }

    /// Synchronous snap of the mpv child to the parent client area. Used after a
    /// scripted window resize so the video never leaves uncovered edges on screen.
    pub fn fit_child_now(child: HWND, parent: HWND) -> Result<(), String> {
        let mut rect: RECT = unsafe { std::mem::zeroed() };
        if unsafe { GetClientRect(parent, &mut rect) } == 0 {
            return Err("cannot read window size".into());
        }
        let w = (rect.right - rect.left).max(1);
        let h = (rect.bottom - rect.top).max(1);
        unsafe {
            SetWindowPos(
                child,
                std::ptr::null_mut(),
                0,
                0,
                w,
                h,
                SWP_NOACTIVATE | SWP_NOZORDER | SWP_NOOWNERZORDER | SWP_NOSENDCHANGING,
            );
        }
        apply_clip(child, parent);
        Ok(())
    }

    pub fn refit_child_if_visible(child: HWND, parent: HWND) -> Result<(), String> {
        if unsafe { IsWindowVisible(child) } == 0 {
            return Ok(());
        }
        fit_child(child, parent, false)
    }
}

/// Locks the main window to the active video aspect ratio while the mini player is open.
#[cfg(windows)]
mod miniwin {
    use std::sync::atomic::{AtomicBool, AtomicU64, Ordering};
    use std::sync::Mutex;
    use windows_sys::Win32::Foundation::{HWND, LPARAM, LRESULT, POINT, RECT, WPARAM};
    use windows_sys::Win32::Graphics::Gdi::{
        GetMonitorInfoW, MonitorFromWindow, MONITOR_DEFAULTTONEAREST, MONITORINFO,
    };
    use windows_sys::Win32::UI::Input::KeyboardAndMouse::{ReleaseCapture, SetCapture, VK_ESCAPE};
    use windows_sys::Win32::UI::Shell::{DefSubclassProc, SetWindowSubclass};
    use windows_sys::Win32::UI::WindowsAndMessaging::{
        GetClientRect, GetCursorPos, GetWindowRect, IsZoomed, KillTimer, MINMAXINFO,
        NCCALCSIZE_PARAMS, SendMessageW, SetTimer, SetWindowPos, HTBOTTOM, HTBOTTOMLEFT,
        HTBOTTOMRIGHT, HTLEFT, HTRIGHT, HTTOP, HTTOPLEFT, HTTOPRIGHT, SWP_NOACTIVATE,
        SWP_NOOWNERZORDER, SWP_NOZORDER, WMSZ_BOTTOM, WMSZ_BOTTOMLEFT, WMSZ_BOTTOMRIGHT,
        WMSZ_LEFT, WMSZ_RIGHT, WMSZ_TOP, WMSZ_TOPLEFT, WMSZ_TOPRIGHT, WM_CAPTURECHANGED,
        WM_GETMINMAXINFO, WM_KEYDOWN, WM_LBUTTONUP, WM_MOUSEMOVE, WM_NCCALCSIZE,
        WM_NCLBUTTONDOWN, WM_SIZE, WM_SIZING, WM_TIMER,
    };

    const SUBCLASS_ID: usize = 0x52594E41;
    const RESIZE_TIMER: usize = 0x525A;
    // One size change per frame at most. A step costs 5 to 20 ms inside SetWindowPos
    // (WebView2 bounds, mpv child, DWM), so the native loop applied every mouse step and
    // fell behind the cursor on fast drags; the timer coalesces steps to the latest cursor.
    const RESIZE_STEP_MS: u32 = 16;
    static ASPECT_BITS: AtomicU64 = AtomicU64::new(0);
    static INSTALLED: AtomicBool = AtomicBool::new(false);

    struct Resize {
        active: bool,
        edge: u32,
        start: RECT,
        applied: RECT,
        target: RECT,
        start_cursor: POINT,
        min_w: i32,
        min_h: i32,
        max_w: i32,
        max_h: i32,
    }

    static RESIZE: Mutex<Resize> = Mutex::new(Resize {
        active: false,
        edge: 0,
        start: RECT { left: 0, top: 0, right: 0, bottom: 0 },
        applied: RECT { left: 0, top: 0, right: 0, bottom: 0 },
        target: RECT { left: 0, top: 0, right: 0, bottom: 0 },
        start_cursor: POINT { x: 0, y: 0 },
        min_w: 0,
        min_h: 0,
        max_w: 0,
        max_h: 0,
    });

    fn edge_from_ht(ht: u32) -> Option<u32> {
        match ht {
            HTLEFT => Some(WMSZ_LEFT),
            HTRIGHT => Some(WMSZ_RIGHT),
            HTTOP => Some(WMSZ_TOP),
            HTBOTTOM => Some(WMSZ_BOTTOM),
            HTTOPLEFT => Some(WMSZ_TOPLEFT),
            HTTOPRIGHT => Some(WMSZ_TOPRIGHT),
            HTBOTTOMLEFT => Some(WMSZ_BOTTOMLEFT),
            HTBOTTOMRIGHT => Some(WMSZ_BOTTOMRIGHT),
            _ => None,
        }
    }

    fn same_rect(a: &RECT, b: &RECT) -> bool {
        a.left == b.left && a.top == b.top && a.right == b.right && a.bottom == b.bottom
    }

    unsafe fn apply_rect(hwnd: HWND, r: &RECT) {
        SetWindowPos(
            hwnd,
            std::ptr::null_mut(),
            r.left,
            r.top,
            r.right - r.left,
            r.bottom - r.top,
            SWP_NOZORDER | SWP_NOACTIVATE | SWP_NOOWNERZORDER,
        );
    }

    unsafe fn begin_resize(hwnd: HWND, ht: u32) -> bool {
        let mut wr: RECT = std::mem::zeroed();
        if GetWindowRect(hwnd, &mut wr) == 0 {
            return false;
        }
        let mut cur: POINT = std::mem::zeroed();
        if GetCursorPos(&mut cur) == 0 {
            return false;
        }
        let mut mmi: MINMAXINFO = std::mem::zeroed();
        SendMessageW(hwnd, WM_GETMINMAXINFO, 0, &mut mmi as *mut MINMAXINFO as isize);
        let Ok(mut st) = RESIZE.lock() else { return false; };
        st.active = true;
        st.edge = ht;
        st.start = wr;
        st.applied = wr;
        st.target = wr;
        st.start_cursor = cur;
        st.min_w = mmi.ptMinTrackSize.x.max(1);
        st.min_h = mmi.ptMinTrackSize.y.max(1);
        // WM_GETMINMAXINFO leaves ptMaxTrackSize at 0 when no maximum is set; a max below
        // the min used to reach clamp(), which panics, and panic=abort kills the app.
        st.max_w = if mmi.ptMaxTrackSize.x > st.min_w { mmi.ptMaxTrackSize.x } else { i32::MAX };
        st.max_h = if mmi.ptMaxTrackSize.y > st.min_h { mmi.ptMaxTrackSize.y } else { i32::MAX };
        drop(st);
        SetCapture(hwnd);
        SetTimer(hwnd, RESIZE_TIMER, RESIZE_STEP_MS, None);
        true
    }

    unsafe fn resize_move(hwnd: HWND) -> bool {
        let mut cur: POINT = std::mem::zeroed();
        if GetCursorPos(&mut cur) == 0 {
            return true;
        }
        let Ok(mut st) = RESIZE.lock() else { return false; };
        if !st.active {
            return false;
        }
        let dx = cur.x - st.start_cursor.x;
        let dy = cur.y - st.start_cursor.y;
        let mut r = st.start;
        match st.edge {
            HTLEFT | HTTOPLEFT | HTBOTTOMLEFT => r.left = st.start.left + dx,
            HTRIGHT | HTTOPRIGHT | HTBOTTOMRIGHT => r.right = st.start.right + dx,
            _ => {}
        }
        match st.edge {
            HTTOP | HTTOPLEFT | HTTOPRIGHT => r.top = st.start.top + dy,
            HTBOTTOM | HTBOTTOMLEFT | HTBOTTOMRIGHT => r.bottom = st.start.bottom + dy,
            _ => {}
        }
        if let Some(wmsz) = edge_from_ht(st.edge) {
            let bits = ASPECT_BITS.load(Ordering::Relaxed);
            if bits != 0 {
                let aspect = f64::from_bits(bits);
                if aspect.is_finite() && aspect > 0.05 && aspect < 20.0 {
                    constrain(hwnd, &mut r, wmsz, aspect);
                }
            }
        }
        // Clamp size, keeping the edge opposite to the dragged one fixed. No clamp():
        // inverted bounds would panic, and panic=abort would take the app down.
        let mut w = r.right - r.left;
        if w < st.min_w {
            w = st.min_w;
        }
        if w > st.max_w {
            w = st.max_w;
        }
        if w < 1 {
            w = 1;
        }
        if matches!(st.edge, HTLEFT | HTTOPLEFT | HTBOTTOMLEFT) {
            r.left = r.right - w;
        } else {
            r.right = r.left + w;
        }
        let mut h = r.bottom - r.top;
        if h < st.min_h {
            h = st.min_h;
        }
        if h > st.max_h {
            h = st.max_h;
        }
        if h < 1 {
            h = 1;
        }
        if matches!(st.edge, HTTOP | HTTOPLEFT | HTTOPRIGHT) {
            r.top = r.bottom - h;
        } else {
            r.bottom = r.top + h;
        }
        st.target = r;
        true
    }

    unsafe fn resize_tick(hwnd: HWND) -> bool {
        let Ok(mut st) = RESIZE.lock() else { return false; };
        if !st.active {
            return false;
        }
        let r = st.target;
        if same_rect(&r, &st.applied) {
            return true;
        }
        st.applied = r;
        drop(st);
        apply_rect(hwnd, &r);
        true
    }

    unsafe fn finish_resize(hwnd: HWND, commit: bool) -> bool {
        let Ok(mut st) = RESIZE.lock() else { return false; };
        if !st.active {
            return false;
        }
        let r = if commit { st.target } else { st.start };
        let differs = !same_rect(&r, &st.applied);
        st.active = false;
        st.applied = r;
        drop(st);
        KillTimer(hwnd, RESIZE_TIMER);
        ReleaseCapture();
        if differs {
            apply_rect(hwnd, &r);
        }
        true
    }

    pub fn set_aspect(ratio: Option<f64>) {
        let bits = match ratio {
            Some(r) if r.is_finite() && r > 0.05 && r < 20.0 => r.to_bits(),
            _ => 0,
        };
        ASPECT_BITS.store(bits, Ordering::Relaxed);
    }

    pub fn install(hwnd: HWND) {
        if INSTALLED.swap(true, Ordering::Relaxed) {
            return;
        }
        let ok = unsafe { SetWindowSubclass(hwnd, Some(subclass_proc), SUBCLASS_ID, 0) };
        if ok == 0 {
            INSTALLED.store(false, Ordering::Relaxed);
        }
    }

    unsafe extern "system" fn subclass_proc(
        hwnd: HWND,
        msg: u32,
        wparam: WPARAM,
        lparam: LPARAM,
        _id: usize,
        _data: usize,
    ) -> LRESULT {
        // Edge resizing is driven here instead of the system's modal sizing loop so the
        // window follows the cursor without a growing backlog on fast drags.
        if msg == WM_NCLBUTTONDOWN {
            let ht = wparam as u32;
            if edge_from_ht(ht).is_some() && IsZoomed(hwnd) == 0 && begin_resize(hwnd, ht) {
                return 0;
            }
        }
        if msg == WM_MOUSEMOVE && resize_move(hwnd) {
            return 0;
        }
        if msg == WM_TIMER && wparam == RESIZE_TIMER && resize_tick(hwnd) {
            return 0;
        }
        if msg == WM_LBUTTONUP && finish_resize(hwnd, true) {
            return 0;
        }
        if msg == WM_CAPTURECHANGED && finish_resize(hwnd, true) {
            return 0;
        }
        if msg == WM_KEYDOWN && wparam == VK_ESCAPE as usize && finish_resize(hwnd, false) {
            return 0;
        }
        if msg == WM_SIZING && lparam != 0 {
            let bits = ASPECT_BITS.load(Ordering::Relaxed);
            if bits != 0 {
                let aspect = f64::from_bits(bits);
                if aspect.is_finite() && aspect > 0.05 && aspect < 20.0 {
                    constrain(hwnd, lparam as *mut RECT, wparam as u32, aspect);
                }
            }
        }
        if msg == WM_SIZE && crate::pipwin::mini_clip_enabled() {
            if let Some(child) = crate::pipwin::find_mpv_child(hwnd) {
                crate::pipwin::refresh_clip(child, hwnd);
            }
        }
        let result = DefSubclassProc(hwnd, msg, wparam, lparam);
        // Tao keeps a 1 px gap on a monitor with an auto-hide taskbar so the taskbar can still
        // pop up. When maximized, that gap shows as a bottom pixel line, so cover the work area.
        if msg == WM_NCCALCSIZE && lparam != 0 && IsZoomed(hwnd) != 0 {
            let mut info: MONITORINFO = std::mem::zeroed();
            info.cbSize = std::mem::size_of::<MONITORINFO>() as u32;
            let monitor = MonitorFromWindow(hwnd, MONITOR_DEFAULTTONEAREST);
            if !monitor.is_null() && GetMonitorInfoW(monitor, &mut info) != 0 {
                if wparam == 0 {
                    *(lparam as *mut RECT) = info.rcWork;
                } else {
                    (*(lparam as *mut NCCALCSIZE_PARAMS)).rgrc[0] = info.rcWork;
                }
            }
        }
        result
    }

    unsafe fn constrain(hwnd: HWND, rect: *mut RECT, edge: u32, aspect: f64) {
        let mut wr: RECT = std::mem::zeroed();
        let mut cr: RECT = std::mem::zeroed();
        if GetWindowRect(hwnd, &mut wr) == 0 || GetClientRect(hwnd, &mut cr) == 0 {
            return;
        }
        let mx = ((wr.right - wr.left) - (cr.right - cr.left)).max(0) as f64;
        let my = ((wr.bottom - wr.top) - (cr.bottom - cr.top)).max(0) as f64;
        let rect = &mut *rect;
        let ow = (rect.right - rect.left).max(1) as f64;
        let oh = (rect.bottom - rect.top).max(1) as f64;
        let cw = (ow - mx).max(1.0);
        let ch = (oh - my).max(1.0);
        match edge {
            WMSZ_LEFT | WMSZ_RIGHT => {
                let nh = (cw / aspect).round().max(1.0) + my;
                let cy = (rect.top as f64 + rect.bottom as f64) / 2.0;
                let top = (cy - nh / 2.0).round() as i32;
                rect.top = top;
                rect.bottom = top + nh.round() as i32;
            }
            WMSZ_TOP | WMSZ_BOTTOM => {
                let nw = (ch * aspect).round().max(1.0) + mx;
                let cx = (rect.left as f64 + rect.right as f64) / 2.0;
                let left = (cx - nw / 2.0).round() as i32;
                rect.left = left;
                rect.right = left + nw.round() as i32;
            }
            WMSZ_TOPLEFT | WMSZ_TOPRIGHT => {
                let nh = (cw / aspect).round().max(1.0) + my;
                rect.top = rect.bottom - nh.round() as i32;
            }
            WMSZ_BOTTOMLEFT | WMSZ_BOTTOMRIGHT => {
                let nh = (cw / aspect).round().max(1.0) + my;
                rect.bottom = rect.top + nh.round() as i32;
            }
            _ => {}
        }
    }
}

/// The main window's topmost z-order, driven straight through SetWindowPos.
///
/// tao only calls SetWindowPos when its own always-on-top flag changes, so a
/// plain `set_always_on_top(true)` cannot repair a z-order that Windows or a
/// raise routine changed. Every topmost change for the main window goes here,
/// and the pin state is re-asserted whenever the window is activated.
#[cfg(windows)]
mod mainz {
    use std::sync::atomic::{AtomicBool, Ordering};
    use windows_sys::Win32::Foundation::HWND;
    use windows_sys::Win32::UI::WindowsAndMessaging::{
        SetWindowPos, HWND_NOTOPMOST, HWND_TOPMOST, SWP_NOACTIVATE, SWP_NOMOVE, SWP_NOSIZE,
    };

    static PINNED: AtomicBool = AtomicBool::new(false);
    const FLAGS: u32 = SWP_NOMOVE | SWP_NOSIZE | SWP_NOACTIVATE;

    pub fn set_pinned(hwnd: Option<HWND>, on: bool) {
        PINNED.store(on, Ordering::Relaxed);
        if let Some(h) = hwnd {
            let after = if on { HWND_TOPMOST } else { HWND_NOTOPMOST };
            unsafe {
                SetWindowPos(h, after, 0, 0, 0, 0, FLAGS);
            }
        }
    }

    /// Called when the main window is activated: re-assert the pin, or lift an
    /// ordinary window to the top of the non-topmost band so nothing topmost
    /// (desktop, another app's pinned or fullscreen helper) keeps it underneath.
    pub fn on_activated(h: HWND) {
        unsafe {
            SetWindowPos(h, HWND_TOPMOST, 0, 0, 0, 0, FLAGS);
            if !PINNED.load(Ordering::Relaxed) {
                SetWindowPos(h, HWND_NOTOPMOST, 0, 0, 0, 0, FLAGS);
            }
        }
    }
}

#[cfg(windows)]
fn tauri_window_hwnd(window: &WebviewWindow) -> Result<windows_sys::Win32::Foundation::HWND, String> {
    let h = window.hwnd().map_err(|e| e.to_string())?;
    Ok(h.0 as isize as windows_sys::Win32::Foundation::HWND)
}

/// Set the main window's topmost state directly (mini player pin).
#[tauri::command]
fn set_main_topmost(app: AppHandle, on: bool) -> Result<(), String> {
    #[cfg(windows)]
    {
        let h = app
            .get_webview_window("main")
            .and_then(|w| tauri_window_hwnd(&w).ok());
        mainz::set_pinned(h, on);
    }
    #[cfg(not(windows))]
    let _ = (app, on);
    Ok(())
}

#[cfg(windows)]
fn find_mpv_child_in(app: &AppHandle, labels: &[&str]) -> Option<windows_sys::Win32::Foundation::HWND> {
    for label in labels {
        if let Some(win) = app.get_webview_window(label) {
            if let Ok(h) = tauri_window_hwnd(&win) {
                if let Some(child) = pipwin::find_mpv_child(h) {
                    return Some(child);
                }
            }
        }
    }
    None
}

/// Move the mpv child window into a separate always on top PiP window.
#[tauri::command(async)]
fn enter_pip(app: AppHandle) -> Result<(), String> {
    let pip = if let Some(win) = app.get_webview_window("pip") {
        win
    } else {
        let url = tauri::WebviewUrl::App("pip.html".into());
        tauri::WebviewWindowBuilder::new(&app, "pip", url)
            .title("Reyna")
            .inner_size(420.0, 236.0)
            .min_inner_size(240.0, 135.0)
            .resizable(true)
            .decorations(false)
            .transparent(true)
            .background_color(tauri::window::Color(0, 0, 0, 0))
            .shadow(true)
            .always_on_top(true)
            .skip_taskbar(true)
            .build()
            .map_err(|e| format!("cannot open picture in picture window: {e}"))?
    };
    let _ = pip.unminimize();
    let _ = pip.show();
    #[cfg(windows)]
    {
        let child = find_mpv_child_in(&app, &["main", "pip"])
            .ok_or_else(|| "video window is not ready".to_string())?;
        let target = tauri_window_hwnd(&pip)?;
        pipwin::set_parent_fill(child, target)?;
        let _ = pip.set_focus();
    }
    Ok(())
}

/// Move the mpv child window back into the main window and close PiP.
#[tauri::command(async)]
fn exit_pip(app: AppHandle) -> Result<(), String> {
    #[cfg(windows)]
    {
        if let Some(main) = app.get_webview_window("main") {
            if let Some(child) = find_mpv_child_in(&app, &["pip", "main"]) {
                if let Ok(target) = tauri_window_hwnd(&main) {
                    let _ = pipwin::set_parent_fill(child, target);
                }
            }
        }
    }
    if let Some(pip) = app.get_webview_window("pip") {
        let _ = pip.close();
    }
    let _ = app.emit("pip-closed", ());
    Ok(())
}

/// Create or focus the separate Settings window and optionally switch page.

/// Check the main branch latest.json manifest for a newer signed build.
#[tauri::command(async)]
async fn check_update(app: AppHandle) -> Result<Option<Value>, String> {
    use tauri_plugin_updater::UpdaterExt;
    let updater = app
        .updater_builder()
        .target("windows-x86_64-nsis")
        .header("User-Agent", "reyna-updater")
        .map_err(|e| e.to_string())?
        .timeout(std::time::Duration::from_secs(20))
        .build()
        .map_err(|e| e.to_string())?;
    let update = updater.check().await.map_err(|e| e.to_string())?;
    Ok(update.map(|u| {
        json!({
            "version": u.version,
            "currentVersion": u.current_version,
            "body": u.body,
            "date": u.date.map(|d| d.to_string()),
        })
    }))
}

/// Minimum interval between throttled `update-progress` emissions; the updater
/// invokes its chunk callback once per HTTP chunk (thousands for an installer).
const UPDATE_PROGRESS_INTERVAL: std::time::Duration = std::time::Duration::from_millis(200);

/// Accumulates downloaded update bytes and throttles progress events while
/// keeping the existing `{ chunk, total }` payload shape (`chunk` remains the
/// byte delta since the previous event, as the frontend accumulates it).
struct UpdateProgress {
    downloaded: u64,
    emitted: u64,
    total: Option<u64>,
    last_emit: Option<std::time::Instant>,
    last_percent: Option<u64>,
}

impl UpdateProgress {
    fn new() -> Self {
        Self {
            downloaded: 0,
            emitted: 0,
            total: None,
            last_emit: None,
            last_percent: None,
        }
    }

    fn record(&mut self, app: &AppHandle, chunk: usize, total: Option<u64>, force: bool) {
        self.downloaded = self.downloaded.saturating_add(chunk as u64);
        if total.is_some() {
            self.total = total;
        }
        let percent = self
            .total
            .filter(|t| *t > 0)
            .map(|t| (self.downloaded.saturating_mul(100) / t).min(100));
        let interval_elapsed = self
            .last_emit
            .map_or(true, |last| last.elapsed() >= UPDATE_PROGRESS_INTERVAL);
        let percent_changed = percent.is_some() && percent != self.last_percent;
        if !force && !interval_elapsed && !percent_changed {
            return;
        }
        let delta = self.downloaded.saturating_sub(self.emitted);
        if !force && delta == 0 {
            return;
        }
        let _ = app.emit(
            "update-progress",
            json!({ "chunk": delta, "total": self.total, "downloaded": self.downloaded }),
        );
        self.emitted = self.downloaded;
        self.last_emit = Some(std::time::Instant::now());
        self.last_percent = percent;
    }

    fn finish(&mut self, app: &AppHandle) {
        // Flush bytes accumulated since the last throttled event so the UI
        // reaches 100% before the installer takes over.
        if self.downloaded > self.emitted {
            self.record(app, 0, self.total, true);
        }
    }
}

/// Pass the active app theme and language to the update installer UI.
fn clean_update_token(value: Option<String>, fallback: &str) -> String {
    let text = value.unwrap_or_default();
    let cleaned: String = text
        .chars()
        .filter(|c| c.is_ascii_alphanumeric() || *c == '-' || *c == '_')
        .take(32)
        .collect();
    if cleaned.is_empty() {
        fallback.to_string()
    } else {
        cleaned
    }
}

fn write_update_theme(theme: Option<String>, language: Option<String>) {
    let t = clean_update_token(theme, "ion");
    let l = clean_update_token(language, "en");
    let path = std::env::temp_dir().join("ReynaUpdateTheme.txt");
    let _ = std::fs::write(path, format!("{}\n{}\n", t, l));
}

/// Download and install the available signed update from GitHub.
#[tauri::command(async)]
async fn install_update(
    app: AppHandle,
    theme: Option<String>,
    language: Option<String>,
) -> Result<(), String> {
    use tauri_plugin_updater::UpdaterExt;
    write_update_theme(theme, language);
    let updater = app
        .updater_builder()
        .target("windows-x86_64-nsis")
        .header("User-Agent", "reyna-updater")
        .map_err(|e| e.to_string())?
        .timeout(std::time::Duration::from_secs(600))
        .on_before_exit(|| write_update_relaunch_flag())
        .build()
        .map_err(|e| e.to_string())?;
    let update = updater
        .check()
        .await
        .map_err(|e| e.to_string())?
        .ok_or_else(|| "no update available".to_string())?;
    let progress = Arc::new(Mutex::new(UpdateProgress::new()));
    let emit_app = app.clone();
    let progress_chunk = Arc::clone(&progress);
    let progress_finish = Arc::clone(&progress);
    let emit_finish = app.clone();
    let installed = update
        .download_and_install(
            move |chunk, total| {
                if let Ok(mut state) = progress_chunk.lock() {
                    state.record(&emit_app, chunk, total, false);
                }
            },
            move || {
                if let Ok(mut state) = progress_finish.lock() {
                    state.finish(&emit_finish);
                }
            },
        )
        .await;
    if let Err(err) = installed {
        let _ = take_update_relaunch_flag();
        return Err(err.to_string());
    }
    Ok(())
}

#[tauri::command(async)]
fn open_settings_window(app: AppHandle, page: Option<String>) -> Result<(), String> {
    let target_page = page.unwrap_or_else(|| "general".to_string());
    if let Some(win) = app.get_webview_window("settings") {
        let visible = win.is_visible().unwrap_or(true);
        let minimized = win.is_minimized().unwrap_or(false);
        if visible && !minimized {
            let _ = win.close();
            return Ok(());
        }
        let _ = win.unminimize();
        let _ = win.show();
        let _ = win.set_focus();
        let _ = win.emit("settings-page", &target_page);
        return Ok(());
    }
    let url = tauri::WebviewUrl::App(format!("index.html?window=settings&page={target_page}").into());
    let builder = tauri::WebviewWindowBuilder::new(&app, "settings", url)
        .title("Reyna")
        .inner_size(1120.0, 760.0)
        .min_inner_size(860.0, 600.0)
        .resizable(true)
        .maximizable(true)
        .minimizable(true)
        .decorations(false)
        .transparent(true)
        .background_color(tauri::window::Color(0, 0, 0, 0))
        .shadow(false)
        .visible(false)
        .center();
    let win = builder.build().map_err(|e| format!("cannot open settings window: {e}"))?;
    if let Some((x, y)) = settings_window_center(&app, 1120.0, 760.0) {
        let _ = win.set_position(tauri::PhysicalPosition::new(x, y));
    }
    Ok(())
}

/// Center the Settings window on the monitor that currently hosts the main window.
fn settings_window_center(app: &AppHandle, width: f64, height: f64) -> Option<(i32, i32)> {
    let main = app.get_webview_window("main")?;
    let monitor = main.current_monitor().ok().flatten()?;
    let area = monitor.work_area();
    let scale = monitor.scale_factor();
    let w = (width * scale).round() as i32;
    let h = (height * scale).round() as i32;
    let x = area.position.x + ((area.size.width as i32 - w) / 2).max(0);
    let y = area.position.y + ((area.size.height as i32 - h) / 2).max(0);
    Some((x, y))
}

/// Toggle the opaque dark backdrop behind the main window so resize gaps never show the desktop.
#[tauri::command]
fn set_main_backdrop(app: AppHandle, enabled: bool) -> Result<(), String> {
    let Some(win) = app.get_window("main") else {
        return Ok(());
    };
    win.set_background_color(if enabled {
        Some(tauri::window::Color(7, 6, 13, 255))
    } else {
        None
    })
    .map_err(|e| e.to_string())
}

/// Show the main window once the frontend has fully painted its first frame.
#[tauri::command]
fn show_main_window(app: AppHandle) -> Result<(), String> {
    let Some(win) = app.get_webview_window("main") else {
        return Ok(());
    };
    win.show().map_err(|e| e.to_string())?;
    let _ = win.set_focus();
    Ok(())
}

/// Force the main window to the foreground even when Windows would otherwise
/// keep a second process or a helper window active.
#[cfg(windows)]
fn force_window_foreground(win: &WebviewWindow) {
    if let Ok(h) = tauri_window_hwnd(win) {
        use windows_sys::Win32::UI::WindowsAndMessaging::{
            GetWindowLongW, IsIconic, SetForegroundWindow, SetWindowPos, ShowWindow, GWL_EXSTYLE,
            HWND_NOTOPMOST, HWND_TOPMOST, SWP_NOMOVE, SWP_NOSIZE, SWP_SHOWWINDOW, SW_SHOW,
            SW_RESTORE, WS_EX_TOPMOST,
        };
        unsafe {
            // A pinned window (mini player) must stay topmost: the raise dance ends with NOTOPMOST.
            let pinned = (GetWindowLongW(h, GWL_EXSTYLE) as u32 & WS_EX_TOPMOST) != 0;
            if IsIconic(h) != 0 { ShowWindow(h, SW_RESTORE); } else { ShowWindow(h, SW_SHOW); }
            SetWindowPos(h, HWND_TOPMOST, 0, 0, 0, 0, SWP_NOMOVE | SWP_NOSIZE | SWP_SHOWWINDOW);
            if !pinned {
                SetWindowPos(h, HWND_NOTOPMOST, 0, 0, 0, 0, SWP_NOMOVE | SWP_NOSIZE | SWP_SHOWWINDOW);
            }
            SetForegroundWindow(h);
        }
    }
}

/// Bring the main window forward and close the separate Settings window.
#[tauri::command]
fn settings_to_main(app: AppHandle) -> Result<(), String> {
    if let Some(main) = app.get_webview_window("main") {
        let _ = main.show();
        let _ = main.unminimize();
        let _ = main.set_focus();
        #[cfg(windows)]
        force_window_foreground(&main);
    }
    if let Some(settings) = app.get_webview_window("settings") {
        let _ = settings.close();
    }
    Ok(())
}

/// Set the Windows desktop wallpaper to an image file (used by the frame snapshot menu).
#[tauri::command(async)]
fn set_wallpaper(path: String) -> Result<(), String> {
    if !std::path::Path::new(&path).is_file() {
        return Err(format!("wallpaper file does not exist: {path}"));
    }
    #[cfg(windows)]
    {
        use windows_sys::Win32::UI::WindowsAndMessaging::{
            SystemParametersInfoW, SPI_SETDESKWALLPAPER, SPIF_SENDCHANGE, SPIF_UPDATEINIFILE,
        };
        let wide: Vec<u16> = path.encode_utf16().chain(std::iter::once(0)).collect();
        let flags = SPIF_UPDATEINIFILE | SPIF_SENDCHANGE;
        let ok = unsafe {
            SystemParametersInfoW(SPI_SETDESKWALLPAPER, 0, wide.as_ptr() as *mut core::ffi::c_void, flags)
        };
        if ok == 0 {
            return Err("Windows refused to set the wallpaper".into());
        }
        Ok(())
    }
    #[cfg(not(windows))]
    {
        Err("Setting the wallpaper is only available on Windows".into())
    }
}

#[tauri::command(async)]
fn open_new_instance(path: String) -> Result<(), String> {
    let exe = std::env::current_exe().map_err(|e| e.to_string())?;
    std::process::Command::new(exe)
        .arg("--new-window")
        .arg(path)
        .spawn()
        .map(|_| ())
        .map_err(|e| e.to_string())
}

#[tauri::command(async)]
fn quit_app(app: AppHandle) {
    app.exit(0);
}

#[tauri::command(async)]
fn set_close_to_tray(state: State<'_, AppState>, enabled: bool) -> Result<(), String> {
    state.close_to_tray.store(enabled, Ordering::Relaxed);
    Ok(())
}

#[tauri::command(async)]
fn mpv_stop(state: State<'_, AppState>) -> Result<Value, String> {
    with_mpv(&state, |c| c.command_strs(&["stop"]))
}

/// Read-only info properties for the (future) Media Information dialog.
#[tauri::command(async)]
fn mpv_get_info(state: State<'_, AppState>) -> Result<Value, String> {
    const INFO_PROPS: &[&str] = &[
        "mpv-version",
        "ffmpeg-version",
        "video-codec",
        "audio-codec",
        "hwdec-current",
        "duration",
        "time-pos",
        "pause",
        "volume",
        "mute",
        "speed",
        "media-title",
        "path",
        "playlist-pos",
        "playlist-count",
        "width",
        "height",
        "track-list",
        "current-tracks/sub",
        "current-tracks/audio",
        "current-tracks/video",
        "eof-reached",
        "paused-for-cache",
    ];
    with_mpv(&state, |controller| {
        // The IPC writer serializes requests, so query the properties on one
        // thread (no per-property threads) and take each `data` value instead
        // of cloning it into the result map.
        Ok(controller.get_properties(INFO_PROPS))
    })
}

#[tauri::command(async)]
fn mpv_add_subtitle(
    state: State<'_, AppState>,
    path: String,
    title: Option<String>,
    lang: Option<String>,
) -> Result<Value, String> {
    if !std::path::Path::new(&path).is_file() {
        return Err(format!("subtitle file does not exist: {path}"));
    }
    let mut cmd = vec![
        serde_json::Value::String("sub-add".into()),
        serde_json::Value::String(path),
        serde_json::Value::String("select".into()),
    ];
    if let Some(t) = title.map(|v| v.trim().to_string()).filter(|v| !v.is_empty()) {
        cmd.push(serde_json::Value::String(t));
        if let Some(l) = lang.map(|v| v.trim().to_string()).filter(|v| !v.is_empty()) {
            cmd.push(serde_json::Value::String(l));
        }
    }
    with_mpv(&state, |c| c.request(serde_json::Value::Array(cmd)))
}

/// Save the current frame into the chosen folder and return the written path.
#[tauri::command(async)]
fn mpv_snapshot(state: State<'_, AppState>, dir: String, stem: String) -> Result<String, String> {
    let dir_path = PathBuf::from(&dir);
    std::fs::create_dir_all(&dir_path).map_err(|e| format!("cannot create snapshot folder: {e}"))?;
    let clean: String = stem
        .chars()
        .map(|c| if c.is_control() || "<>:\"/\\|?*".contains(c) { '_' } else { c })
        .collect();
    let clean = clean.trim().trim_matches('.').to_string();
    let clean = if clean.is_empty() { "snapshot".to_string() } else { clean };
    let clean = clean.chars().take(80).collect::<String>();
    let secs = std::time::SystemTime::now()
        .duration_since(std::time::UNIX_EPOCH)
        .map(|d| d.as_secs())
        .unwrap_or(0);
    let mut out = dir_path.join(format!("{clean}_{secs}.png"));
    let mut n = 2;
    while out.exists() {
        out = dir_path.join(format!("{clean}_{secs}_{n}.png"));
        n += 1;
    }
    let out_str = out.to_string_lossy().to_string();
    let value = with_mpv(&state, |c| {
        let reply = c.request(serde_json::json!(["screenshot-to-file", out_str, "video"]))?;
        if let Some(err) = reply.get("error").and_then(Value::as_str) {
            if err != "success" {
                return Err(format!("snapshot failed: {err}"));
            }
        }
        Ok(Value::String(out_str.clone()))
    })?;
    Ok(value.as_str().map(|s| s.to_string()).unwrap_or(out_str))
}

/// Capture the current frame to a temporary file, copy it to the clipboard, then delete it.
#[tauri::command(async)]
async fn copy_frame_to_clipboard(state: State<'_, AppState>) -> Result<(), String> {
    let dir = std::env::temp_dir().join("reyna-clipboard");
    std::fs::create_dir_all(&dir).map_err(|e| format!("cannot create temporary folder: {e}"))?;
    let nanos = std::time::SystemTime::now()
        .duration_since(std::time::UNIX_EPOCH)
        .map(|d| d.as_nanos())
        .unwrap_or(0);
    let out = dir.join(format!("frame_{}_{nanos}.png", std::process::id()));
    let out_str = out.to_string_lossy().to_string();
    with_mpv(&state, |c| {
        let reply = c.request(serde_json::json!(["screenshot-to-file", out_str, "video"]))?;
        if let Some(err) = reply.get("error").and_then(Value::as_str) {
            if err != "success" {
                return Err(format!("snapshot failed: {err}"));
            }
        }
        Ok(Value::Null)
    })?;
    let result = copy_image_to_clipboard(out_str).await;
    let _ = std::fs::remove_file(&out);
    result
}

#[tauri::command]
async fn dialog_open_media(window: WebviewWindow) -> Result<Vec<String>, String> {
    let hwnd = window.hwnd().map(|h| h.0 as isize).unwrap_or(0);
    drop(window);
    offload("open dialog", move || media::open_file_dialog(hwnd)).await
}

#[tauri::command]
async fn dialog_open_folder(window: WebviewWindow) -> Result<Option<String>, String> {
    let hwnd = window.hwnd().map(|h| h.0 as isize).unwrap_or(0);
    drop(window);
    offload("folder dialog", move || media::open_folder_dialog(hwnd)).await
}

#[tauri::command]
async fn dialog_open_subtitle(window: WebviewWindow) -> Result<Vec<String>, String> {
    let hwnd = window.hwnd().map(|h| h.0 as isize).unwrap_or(0);
    drop(window);
    offload("subtitle dialog", move || media::open_subtitle_dialog(hwnd)).await
}

#[tauri::command]
async fn profile_export_dialog(window: WebviewWindow, json: String, suggested: String) -> Result<Option<String>, String> {
    if json.len() > 1_500_000 {
        return Err("profile is too large to export".into());
    }
    let hwnd = window.hwnd().map(|h| h.0 as isize).unwrap_or(0);
    drop(window);
    offload("profile export", move || media::save_profile_dialog(hwnd, &json, &suggested)).await
}

#[tauri::command]
async fn profile_import_dialog(window: WebviewWindow) -> Result<Option<String>, String> {
    let hwnd = window.hwnd().map(|h| h.0 as isize).unwrap_or(0);
    drop(window);
    offload("profile import", move || media::open_profile_dialog(hwnd)).await
}

#[tauri::command]
async fn pick_save_path(window: WebviewWindow, title: String, suggested: String, ext: String) -> Result<Option<String>, String> {
    let hwnd = window.hwnd().map(|h| h.0 as isize).unwrap_or(0);
    drop(window);
    offload("save dialog", move || media::pick_save_path_dialog(hwnd, &title, &suggested, &ext)).await
}

#[tauri::command]
async fn media_scan_folder(path: String) -> Result<Value, String> {
    offload("folder scan", move || Ok(Value::Array(media::scan_folder(&path)?))).await
}

#[tauri::command(async)]
fn paths_exist(paths: Vec<String>) -> Vec<bool> {
    paths.iter().map(|p| std::path::Path::new(p).is_file()).collect()
}

#[tauri::command]
async fn media_probe(app: AppHandle, path: String) -> Result<Value, String> {
    offload("probe", move || media::probe(&app, &path)).await
}

#[tauri::command]
async fn media_thumb(app: AppHandle, path: String, time: Option<f64>) -> Result<Option<String>, String> {
    offload("thumbnail", move || media::thumbnail(&app, &path, time)).await
}

#[tauri::command]
fn clear_thumbs_all(app: AppHandle) -> Result<(), String> {
    media::clear_thumbs_all(&app)
}

#[tauri::command]
fn clear_thumbs_paths(app: AppHandle, paths: Vec<String>) -> Result<(), String> {
    media::clear_thumbs_paths(&app, &paths)
}

#[tauri::command]
fn prune_thumbs(app: AppHandle) -> Result<(), String> {
    media::prune_thumbs(&app)
}

#[tauri::command(async)]
fn default_snapshot_dir() -> String {
    media::default_snapshot_dir()
}

#[tauri::command(async)]
fn default_recordings_dir() -> String {
    tools::default_recordings_dir()
}

#[tauri::command(async)]
fn default_downloads_dir() -> String {
    tools::default_downloads_dir()
}

#[tauri::command(async)]
fn app_version() -> String {
    env!("CARGO_PKG_VERSION").to_string()
}

#[tauri::command(async)]
fn open_in_explorer(path: String) -> Result<(), String> {
    media::open_in_explorer(&path)
}

/// Paths passed on the command line (file association / Open with / drag on exe).
fn startup_files_raw() -> Vec<String> {
    std::env::args()
        .skip(1)
        .filter(|a| !a.starts_with('-'))
        .filter(|a| std::path::Path::new(a).is_file())
        .collect()
}

#[tauri::command(async)]
fn startup_files() -> Vec<String> {
    // After an in-app update the installer reopens the app with the old
    // command line. Consume that marker once so every update lands on Home.
    if take_update_relaunch_flag() {
        return Vec::new();
    }
    startup_files_raw()
}

/// Named-mutex single-instance guard. Must be called unconditionally near the
/// start of `run()` so the first instance owns the mutex for its whole
/// lifetime; later launches get `ERROR_ALREADY_EXISTS` and hand off instead of
/// starting a second app. `--new-window` opts out of this check.
#[cfg(windows)]
fn another_instance_is_running() -> bool {
    use windows_sys::Win32::Foundation::{GetLastError, ERROR_ALREADY_EXISTS};
    use windows_sys::Win32::System::Threading::CreateMutexW;
    let name: Vec<u16> = "Local\\ReynaSingleInstance\0".encode_utf16().collect();
    let handle = unsafe { CreateMutexW(std::ptr::null(), 0, name.as_ptr()) };
    let last_error = unsafe { GetLastError() };
    if handle.is_null() {
        return false;
    }
    // The handle is intentionally never closed: the mutex lives as long as the process.
    last_error == ERROR_ALREADY_EXISTS
}

#[cfg(windows)]
fn focus_running_window() {
    use windows_sys::Win32::UI::WindowsAndMessaging::{
        FindWindowW, IsIconic, SetForegroundWindow, ShowWindow, SW_SHOW, SW_RESTORE,
    };
    let title: Vec<u16> = "Reyna\0".encode_utf16().collect();
    unsafe {
        let hwnd = FindWindowW(std::ptr::null(), title.as_ptr());
        if !hwnd.is_null() {
            if IsIconic(hwnd) != 0 { ShowWindow(hwnd, SW_RESTORE); } else { ShowWindow(hwnd, SW_SHOW); }
            SetForegroundWindow(hwnd);
        }
    }
}

/// Directory where a second instance drops file-open requests for the running app.
fn handoff_dir() -> Result<PathBuf, String> {
    let appdata = std::env::var("APPDATA").map_err(|_| "APPDATA is not set".to_string())?;
    Ok(PathBuf::from(appdata).join("Reyna").join("handoff"))
}

/// Queue file paths from a second instance so the running app can open them.
fn forward_files_to_running_instance(files: &[String]) {
    if files.is_empty() {
        return;
    }
    let Ok(dir) = handoff_dir() else { return; };
    if std::fs::create_dir_all(&dir).is_err() {
        return;
    }
    let stamp = std::time::SystemTime::now()
        .duration_since(std::time::UNIX_EPOCH)
        .map(|d| d.as_nanos())
        .unwrap_or(0);
    let path = dir.join(format!("open-{}-{stamp}.json", std::process::id()));
    let tmp = path.with_extension("json.tmp");
    let Ok(payload) = serde_json::to_string(files) else { return; };
    if std::fs::write(&tmp, payload.as_bytes()).is_err() {
        return;
    }
    let _ = std::fs::rename(&tmp, &path);
}

/// Poll the handoff directory and forward queued file paths to the frontend.
fn spawn_handoff_watcher(app: AppHandle) {
    std::thread::spawn(move || {
        std::thread::sleep(std::time::Duration::from_millis(600));
        loop {
            if let Ok(dir) = handoff_dir() {
                if let Ok(entries) = std::fs::read_dir(&dir) {
                    let mut paths: Vec<PathBuf> = entries
                        .filter_map(|entry| entry.ok().map(|e| e.path()))
                        .filter(|path| path.extension().and_then(|e| e.to_str()) == Some("json"))
                        .collect();
                    paths.sort();
                    for path in paths {
                        let Ok(text) = std::fs::read_to_string(&path) else { continue; };
                        let _ = std::fs::remove_file(&path);
                        if let Ok(files) = serde_json::from_str::<Vec<String>>(&text) {
                            let files: Vec<String> = files
                                .into_iter()
                                .filter(|file| std::path::Path::new(file).is_file())
                                .collect();
                            if !files.is_empty() {
                                let _ = app.emit("single-instance-open", files);
                            }
                        }
                    }
                }
            }
            std::thread::sleep(std::time::Duration::from_millis(250));
        }
    });
}

/// Settings file location: %APPDATA%\Reyna\settings.json.
fn startup_language() -> String {
    let path = match settings_file_path() {
        Ok(p) => p,
        Err(_) => return "en".to_string(),
    };
    let text = match std::fs::read_to_string(path) {
        Ok(t) => t,
        Err(_) => return "en".to_string(),
    };
    serde_json::from_str::<Value>(&text)
        .ok()
        .and_then(|v| v.get("language").and_then(|l| l.as_str()).map(|s| s.to_string()))
        .unwrap_or_else(|| "en".to_string())
}

fn settings_file_path() -> Result<PathBuf, String> {
    let appdata = std::env::var("APPDATA").map_err(|_| "APPDATA is not set".to_string())?;
    Ok(PathBuf::from(appdata).join("Reyna").join("settings.json"))
}

/// One-shot marker written just before the updater launches its installer.
/// Its presence tells the relaunched app to ignore inherited file arguments
/// and open the Home screen.
fn update_relaunch_flag_path() -> Result<PathBuf, String> {
    Ok(settings_file_path()?.with_file_name("update-relaunch.flag"))
}

fn write_update_relaunch_flag() {
    if let Ok(path) = update_relaunch_flag_path() {
        if let Some(parent) = path.parent() {
            let _ = std::fs::create_dir_all(parent);
        }
        let _ = std::fs::write(&path, b"1");
    }
}

fn take_update_relaunch_flag() -> bool {
    let Ok(path) = update_relaunch_flag_path() else {
        return false;
    };
    if path.is_file() {
        let _ = std::fs::remove_file(&path);
        true
    } else {
        false
    }
}

/// Return the stored settings JSON string, or null when no file exists yet.
#[tauri::command(async)]
fn load_settings_file() -> Result<Option<String>, String> {
    let path = settings_file_path()?;
    match std::fs::read_to_string(&path) {
        Ok(text) => Ok(Some(text)),
        Err(e) if e.kind() == std::io::ErrorKind::NotFound => Ok(None),
        Err(e) => Err(format!("cannot read settings: {e}")),
    }
}

/// Persist the settings JSON value string to %APPDATA%\Reyna\settings.json.
#[tauri::command(async)]
fn save_settings_file(json: String) -> Result<(), String> {
    serde_json::from_str::<Value>(&json).map_err(|e| format!("settings must be valid JSON: {e}"))?;
    let path = settings_file_path()?;
    if let Some(parent) = path.parent() {
        std::fs::create_dir_all(parent)
            .map_err(|e| format!("cannot create settings folder: {e}"))?;
    }
    let tmp = path.with_extension("json.tmp");
    std::fs::write(&tmp, json.as_bytes()).map_err(|e| format!("cannot write settings: {e}"))?;
    std::fs::rename(&tmp, &path).map_err(|e| format!("cannot save settings: {e}"))?;
    Ok(())
}

pub fn run() {
    #[cfg(windows)]
    {
        // Always create/open the mutex first so even a normal launch with no
        // file args claims it; the handle stays alive for the process lifetime.
        let another_instance = another_instance_is_running();
        let explicit_new_window = std::env::args().any(|a| a == "--new-window");
        let files = startup_files_raw();
        // Launching Reyna itself (no file arguments) always opens another full app
        // window so multiple sessions can run side by side. Only media-file handoff
        // from Explorer or another app is forwarded to the running instance.
        if !explicit_new_window && another_instance && !files.is_empty() {
            forward_files_to_running_instance(&files);
            focus_running_window();
            std::process::exit(0);
        }
    }
    tauri::Builder::default()
        .plugin(tauri_plugin_updater::Builder::new().build())
        .manage(AppState {
            mpv: Mutex::new(None),
            close_to_tray: AtomicBool::new(false),
        })
        .setup(|app| {
            if let Some(main) = app.get_window("main") {
                let _ = main.set_background_color(Some(tauri::window::Color(7, 6, 13, 255)));
            }
            #[cfg(windows)]
            if let Some(main) = app.get_webview_window("main") {
                if let Ok(h) = tauri_window_hwnd(&main) {
                    miniwin::install(h);
                }
            }
            if let Some(icon) = app.default_window_icon().cloned() {
                let lang = startup_language();
                let show_label = match lang.as_str() { "en" => "Show Reyna", "pl" => "Pokaż Reyna", _ => "Показати Reyna" };
                let quit_label = match lang.as_str() { "en" => "Quit", "pl" => "Zakończ", _ => "Вийти" };
                let show = MenuItem::with_id(app, "show", show_label, true, None::<&str>)?;
                let quit = MenuItem::with_id(app, "quit", quit_label, true, None::<&str>)?;
                let menu = Menu::with_items(app, &[&show, &quit])?;
                let _ = TrayIconBuilder::new()
                    .icon(icon)
                    .tooltip("Reyna")
                    .menu(&menu)
                    .show_menu_on_left_click(false)
                    .on_menu_event(|app, event| match event.id.as_ref() {
                        "show" => {
                            if let Some(w) = app.get_webview_window("main") {
                                let _ = w.show();
                                let _ = w.unminimize();
                                let _ = w.set_focus();
                            }
                        }
                        "quit" => app.exit(0),
                        _ => {}
                    })
                    .on_tray_icon_event(|tray, event| {
                        if let TrayIconEvent::Click { button: MouseButton::Left, button_state: MouseButtonState::Up, .. } = event {
                            let app = tray.app_handle();
                            if let Some(w) = app.get_webview_window("main") {
                                let _ = w.show();
                                let _ = w.unminimize();
                                let _ = w.set_focus();
                            }
                        }
                    })
                    .build(app);
            }
            spawn_handoff_watcher(app.handle().clone());
            Ok(())
        })
        .on_window_event(|window, event| {
            if let tauri::WindowEvent::CloseRequested { api, .. } = event {
                if window.label() != "main" {
                    return;
                }
                if let Some(state) = window.try_state::<AppState>() {
                    if state.close_to_tray.load(Ordering::Relaxed) {
                        api.prevent_close();
                        let _ = window.hide();
                    }
                }
                return;
            }
            #[cfg(windows)]
            if window.label() == "main" {
                if let tauri::WindowEvent::Focused(true) = event {
                    if let Some(main) = window.app_handle().get_webview_window("main") {
                        if let Ok(h) = tauri_window_hwnd(&main) {
                            mainz::on_activated(h);
                        }
                    }
                }
            }
            #[cfg(windows)]
            if window.label() == "pip" {
                let app = window.app_handle();
                match event {
                    tauri::WindowEvent::Resized(_) => {
                        if let Some(pip) = app.get_webview_window("pip") {
                            if let Ok(h) = tauri_window_hwnd(&pip) {
                                if let Some(child) = pipwin::find_mpv_child(h) {
                                    let _ = pipwin::refit_child(child, h);
                                }
                            }
                        }
                    }
                    tauri::WindowEvent::Destroyed => {
                        if let Some(main) = app.get_webview_window("main") {
                            if let Some(child) = find_mpv_child_in(app, &["main", "pip"]) {
                                if let Ok(target) = tauri_window_hwnd(&main) {
                                    let _ = pipwin::set_parent_fill(child, target);
                                }
                            }
                        }
                        let _ = app.emit("pip-closed", ());
                    }
                    _ => {}
                }
            }
            // Main window resize: mpv hooks the parent thread and follows
            // WM_WINDOWPOSCHANGED asynchronously itself. Do not refit the
            // cross-process child from Tauri's resize handler. In mini mode
            // the subclass in miniwin refreshes the rounded clip region.
        })
        .invoke_handler(tauri::generate_handler![
            mpv_start,
            mpv_load,
            mpv_toggle_pause,
            mpv_seek,
            mpv_set_volume,
            mpv_set_mute,
            mpv_set_speed,
            mpv_set_track,
            mpv_set_prop,
            mpv_simple_command,
            set_close_to_tray,
            set_main_topmost,
            set_window_aspect,
            fit_video_child,
            open_new_instance,
            copy_image_to_clipboard,
            copy_frame_to_clipboard,
            quit_app,
            mpv_stop,
            mpv_get_info,
            mpv_add_subtitle,
            mpv_snapshot,
            dialog_open_media,
            dialog_open_folder,
            dialog_open_subtitle,
            profile_export_dialog,
            profile_import_dialog,
            pick_save_path,
            media_scan_folder,
            paths_exist,
            media_probe,
            media_thumb,
            clear_thumbs_all,
            clear_thumbs_paths,
            prune_thumbs,
            default_snapshot_dir,
            default_recordings_dir,
            default_downloads_dir,
            app_version,
            open_in_explorer,
            startup_files,
            load_settings_file,
            save_settings_file,
            delete_to_recycle_bin,
            open_settings_window,
            settings_to_main,
            set_main_backdrop,
            show_main_window,
            set_wallpaper,
            check_update,
            install_update,
            enter_pip,
            exit_pip,
            tools::tool_trim,
            tools::tool_gif,
                tools::tool_mp3,
            tools::tool_transcribe,
            tools::tool_youtube_download,
            tools::tool_cancel,
            tools::ytdl_info,
            tools::ytdl_search,
            tools::ytdl_channel_avatar,
            tools::ytdl_resolve,
            tools::ytdl_subtitle_fetch,
            tools::ytdl_dislikes,
            tools::ytdl_channel,
            tools::recording_path,
            tools::finalize_recording
        ])
        .build(tauri::generate_context!())
        .expect("error while building the Tauri application")
        .run(|app_handle, event| {
            if let tauri::RunEvent::Exit = event {
                if let Some(state) = app_handle.try_state::<AppState>() {
                    if let Ok(mut guard) = state.mpv.lock() {
                        // Dropping the controller sends quit and closes the Job Object.
                        let _ = guard.take();
                    }
                }
            }
        });
}
