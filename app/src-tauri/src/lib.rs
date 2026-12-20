//! Tauri 2 shell for the Windows video/audio player.
//!
//! Phase 0/1 scaffold: transparent frameless window (mpv's child HWND renders
//! beneath the WebView2 layer), mpv sidecar lifecycle, JSON IPC controller and
//! a small whitelist of typed commands. No arbitrary mpv/shell passthrough.

mod media;
mod mpv;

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

fn with_mpv<F>(state: &State<'_, AppState>, f: F) -> Result<Value, String>
where
    F: FnOnce(&MpvController) -> Result<Value, String>,
{
    let controller = {
        let guard = state
            .mpv
            .lock()
            .map_err(|_| "mpv state lock poisoned".to_string())?;
        guard.clone()
    };
    let controller = controller.ok_or_else(|| "mpv sidecar is not running".to_string())?;
    f(&controller)
}

#[tauri::command(async)]
fn mpv_start(
    app: AppHandle,
    window: WebviewWindow,
    state: State<'_, AppState>,
) -> Result<Value, String> {
    let mut guard = state
        .mpv
        .lock()
        .map_err(|_| "mpv state lock poisoned".to_string())?;
    if let Some(existing) = guard.as_ref() {
        return Ok(existing.status_json());
    }

    let mpv_path = resolve_mpv_path(&app)?;
    let hwnd = window_hwnd_u32(&window)?;
    let controller = Arc::new(MpvController::spawn(&app, hwnd, &mpv_path)?);
    let status = controller.status_json();
    *guard = Some(controller);
    Ok(status)
}

#[tauri::command(async)]
fn mpv_load(
    state: State<'_, AppState>,
    file: String,
    start: Option<f64>,
    paused: Option<bool>,
) -> Result<Value, String> {
    let is_url = file.starts_with("http://") || file.starts_with("https://");
    if !is_url && !std::path::Path::new(&file).is_file() {
        return Err(format!("file does not exist: {file}"));
    }
    with_mpv(&state, |controller| {
        let mut command = vec![
            serde_json::Value::String("loadfile".into()),
            serde_json::Value::String(file),
            serde_json::Value::String("replace".into()),
        ];
        if let Some(start_at) = start.filter(|s| s.is_finite() && *s >= 0.0) {
            command.push(json!(0));
            command.push(json!({ "start": format!("{start_at:.3}") }));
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
    with_mpv(&state, |c| {
        c.command_strs(&[
            "set_property",
            "mute",
            if mute { "yes" } else { "no" },
        ])
    })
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

#[tauri::command(async)]
fn copy_image_to_clipboard(path: String) -> Result<(), String> {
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
    let status = cmd.output().map_err(|e| e.to_string())?;
    if !status.status.success() {
        return Err("clipboard copy failed".into());
    }
    Ok(())
}

#[tauri::command(async)]
fn delete_to_recycle_bin(path: String) -> Result<(), String> {
    let target = std::path::Path::new(&path);
    if !target.is_file() {
        return Err(format!("file does not exist: {path}"));
    }
    let script = "Add-Type -AssemblyName Microsoft.VisualBasic; [Microsoft.VisualBasic.FileIO.FileSystem]::DeleteFile($env:REYNA_RECYCLE_PATH, [Microsoft.VisualBasic.FileIO.UIOption]::DoNothing, [Microsoft.VisualBasic.FileIO.RecycleOption]::SendToRecycleBin, [Microsoft.VisualBasic.FileIO.UICancelOption]::ThrowException)";
    let mut cmd = std::process::Command::new("powershell.exe");
    cmd.args(["-NoProfile", "-NonInteractive", "-Command", script]);
    cmd.env("REYNA_RECYCLE_PATH", &path);
    #[cfg(windows)]
    {
        use std::os::windows::process::CommandExt;
        cmd.creation_flags(0x0800_0000);
    }
    let output = cmd.output().map_err(|e| format!("cannot run recycle bin helper: {e}"))?;
    if !output.status.success() {
        let stderr = String::from_utf8_lossy(&output.stderr);
        let detail = stderr.trim();
        return Err(if detail.is_empty() {
            "failed to send file to recycle bin".to_string()
        } else {
            format!("failed to send file to recycle bin: {detail}")
        });
    }
    if target.exists() {
        return Err(format!("file is still present after recycle bin request: {path}"));
    }
    Ok(())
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
        "dwidth",
        "dheight",
        "track-list",
        "current-tracks/sub",
        "current-tracks/audio",
        "current-tracks/video",
        "eof-reached",
        "paused-for-cache",
    ];
    with_mpv(&state, |controller| {
        let mut out = serde_json::Map::new();
        for prop in INFO_PROPS {
            if let Ok(reply) = controller.command_strs(&["get_property", prop]) {
                if let Some(data) = reply.get("data") {
                    out.insert((*prop).to_string(), data.clone());
                }
            }
        }
        Ok(Value::Object(out))
    })
}

#[tauri::command(async)]
fn mpv_add_subtitle(state: State<'_, AppState>, path: String) -> Result<Value, String> {
    if !std::path::Path::new(&path).is_file() {
        return Err(format!("subtitle file does not exist: {path}"));
    }
    with_mpv(&state, |c| c.request(serde_json::json!(["sub-add", path, "select"])))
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

#[tauri::command(async)]
fn dialog_open_media(window: WebviewWindow) -> Result<Vec<String>, String> {
    let hwnd = window.hwnd().map(|h| h.0 as isize).unwrap_or(0);
    media::open_file_dialog(hwnd)
}

#[tauri::command(async)]
fn dialog_open_folder(window: WebviewWindow) -> Result<Option<String>, String> {
    let hwnd = window.hwnd().map(|h| h.0 as isize).unwrap_or(0);
    media::open_folder_dialog(hwnd)
}

#[tauri::command(async)]
fn dialog_open_subtitle(window: WebviewWindow) -> Result<Vec<String>, String> {
    let hwnd = window.hwnd().map(|h| h.0 as isize).unwrap_or(0);
    media::open_subtitle_dialog(hwnd)
}

#[tauri::command(async)]
fn media_scan_folder(path: String) -> Result<Value, String> {
    Ok(Value::Array(media::scan_folder(&path)?))
}

#[tauri::command(async)]
fn media_probe(app: AppHandle, path: String) -> Result<Value, String> {
    media::probe(&app, &path)
}

#[tauri::command(async)]
fn media_thumb(app: AppHandle, path: String) -> Result<Option<String>, String> {
    media::thumbnail(&app, &path)
}

#[tauri::command(async)]
fn default_snapshot_dir() -> String {
    media::default_snapshot_dir()
}

#[tauri::command(async)]
fn open_in_explorer(path: String) -> Result<(), String> {
    media::open_in_explorer(&path)
}

/// Paths passed on the command line (file association / Open with / drag on exe).
#[tauri::command(async)]
fn startup_files() -> Vec<String> {
    std::env::args()
        .skip(1)
        .filter(|a| !a.starts_with('-'))
        .filter(|a| std::path::Path::new(a).is_file())
        .collect()
}

/// Named-mutex single-instance guard. Launching the exe again (file association,
/// Open with) focuses the running window and exits; `--new-window` opts out.
#[cfg(windows)]
fn another_instance_is_running() -> bool {
    use windows_sys::Win32::Foundation::{GetLastError, ERROR_ALREADY_EXISTS};
    use windows_sys::Win32::System::Threading::CreateMutexW;
    let name: Vec<u16> = "Local\\ReynaSingleInstance\0".encode_utf16().collect();
    // The handle is intentionally never closed: the mutex lives as long as the process.
    let handle = unsafe { CreateMutexW(std::ptr::null(), 0, name.as_ptr()) };
    if handle.is_null() {
        return false;
    }
    unsafe { GetLastError() == ERROR_ALREADY_EXISTS }
}

#[cfg(windows)]
fn focus_running_window() {
    use windows_sys::Win32::UI::WindowsAndMessaging::{
        FindWindowW, SetForegroundWindow, ShowWindow, SW_RESTORE,
    };
    let title: Vec<u16> = "Reyna\0".encode_utf16().collect();
    unsafe {
        let hwnd = FindWindowW(std::ptr::null(), title.as_ptr());
        if !hwnd.is_null() {
            ShowWindow(hwnd, SW_RESTORE);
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
fn settings_file_path() -> Result<PathBuf, String> {
    let appdata = std::env::var("APPDATA").map_err(|_| "APPDATA is not set".to_string())?;
    Ok(PathBuf::from(appdata).join("Reyna").join("settings.json"))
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
        let explicit_new_window = std::env::args().any(|a| a == "--new-window");
        if !explicit_new_window && another_instance_is_running() {
            let files = startup_files();
            forward_files_to_running_instance(&files);
            focus_running_window();
            std::process::exit(0);
        }
    }
    tauri::Builder::default()
        .manage(AppState {
            mpv: Mutex::new(None),
            close_to_tray: AtomicBool::new(false),
        })
        .setup(|app| {
            if let Some(icon) = app.default_window_icon().cloned() {
                let show = MenuItem::with_id(app, "show", "Show Reyna", true, None::<&str>)?;
                let quit = MenuItem::with_id(app, "quit", "Quit", true, None::<&str>)?;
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
                if let Some(state) = window.try_state::<AppState>() {
                    if state.close_to_tray.load(Ordering::Relaxed) {
                        api.prevent_close();
                        let _ = window.hide();
                    }
                }
            }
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
            open_new_instance,
            copy_image_to_clipboard,
            quit_app,
            mpv_stop,
            mpv_get_info,
            mpv_add_subtitle,
            mpv_snapshot,
            dialog_open_media,
            dialog_open_folder,
            dialog_open_subtitle,
            media_scan_folder,
            media_probe,
            media_thumb,
            default_snapshot_dir,
            open_in_explorer,
            startup_files,
            load_settings_file,
            save_settings_file,
            delete_to_recycle_bin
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
