//! Native helpers for the Reyna frontend: media pickers, folder scanning,
//! ffprobe metadata, ffmpeg thumbnails and Explorer shortcuts.

use std::collections::hash_map::DefaultHasher;
use std::hash::{Hash, Hasher};
use std::path::{Path, PathBuf};
use std::process::{Command, Stdio};
use std::os::windows::process::CommandExt;
use std::time::{Duration, Instant, SystemTime, UNIX_EPOCH};

use serde_json::{json, Value};
use tauri::{AppHandle, Manager};

#[cfg(windows)]
const CREATE_NO_WINDOW: u32 = 0x0800_0000;
#[cfg(windows)]
const BELOW_NORMAL_PRIORITY_CLASS: u32 = 0x0000_4000;

pub const VIDEO_EXTS: &[&str] = &[
    "mp4", "mkv", "avi", "mov", "wmv", "webm", "gif", "m4v", "flv", "mpg", "mpeg", "ts", "m2ts",
    "mts", "3gp", "ogv", "vob", "asf", "rmvb", "divx",
];
pub const AUDIO_EXTS: &[&str] = &[
    "mp3", "flac", "wav", "aac", "m4a", "ogg", "opus", "wma", "ape", "mka", "alac", "aiff",
    "aif", "wv", "tta", "dsf",
];

pub fn kind_for_path(path: &str) -> Option<&'static str> {
    let ext = Path::new(path)
        .extension()
        .and_then(|e| e.to_str())
        .map(|e| e.to_ascii_lowercase())?;
    if VIDEO_EXTS.contains(&ext.as_str()) {
        Some("video")
    } else if AUDIO_EXTS.contains(&ext.as_str()) {
        Some("audio")
    } else {
        None
    }
}

fn mpv_path(app: &AppHandle) -> Option<PathBuf> {
    if let Ok(override_path) = std::env::var("MEDIAPLAYER_MPV_PATH") {
        let p = PathBuf::from(override_path);
        if p.is_file() {
            return Some(p);
        }
    }
    let mut candidates: Vec<PathBuf> = Vec::new();
    if let Ok(dir) = app.path().resource_dir() {
        candidates.push(dir.join("resources").join("mpv").join("mpv.exe"));
        candidates.push(dir.join("mpv").join("mpv.exe"));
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
    candidates.into_iter().find(|p| p.is_file())
}

/// Run a command with captured stdout/stderr and a hard timeout. Returns `None`
/// on spawn error or timeout (the child is killed on timeout).
pub(crate) fn run_with_timeout(cmd: &mut Command, timeout: Duration) -> Option<std::process::Output> {
    cmd.stdin(Stdio::null()).stdout(Stdio::piped()).stderr(Stdio::piped());
    let mut child = cmd.spawn().ok()?;
    let mut out_pipe = child.stdout.take()?;
    let mut err_pipe = child.stderr.take()?;
    let out_thread = std::thread::spawn(move || {
        let mut buf = Vec::new();
        let _ = std::io::Read::read_to_end(&mut out_pipe, &mut buf);
        buf
    });
    let err_thread = std::thread::spawn(move || {
        let mut buf = Vec::new();
        let _ = std::io::Read::read_to_end(&mut err_pipe, &mut buf);
        buf
    });
    let deadline = Instant::now() + timeout;
    let status = loop {
        match child.try_wait() {
            Ok(Some(status)) => break Some(status),
            Ok(None) => {
                if Instant::now() >= deadline {
                    let _ = child.kill();
                    let _ = child.wait();
                    break None;
                }
                std::thread::sleep(Duration::from_millis(15));
            }
            Err(_) => {
                let _ = child.kill();
                let _ = child.wait();
                break None;
            }
        }
    };
    let stdout = out_thread.join().unwrap_or_default();
    let stderr = err_thread.join().unwrap_or_default();
    Some(std::process::Output {
        status: status?,
        stdout,
        stderr,
    })
}

#[cfg(windows)]
mod win {
    use super::*;
    use windows_sys::Win32::Foundation::{BOOL, HWND};
    use windows_sys::Win32::System::Com::{CoInitializeEx, CoTaskMemFree, COINIT_APARTMENTTHREADED};
    use windows_sys::Win32::UI::Controls::Dialogs::{
        GetOpenFileNameW, GetSaveFileNameW, OPENFILENAMEW, OFN_ALLOWMULTISELECT, OFN_EXPLORER,
        OFN_FILEMUSTEXIST, OFN_HIDEREADONLY, OFN_NOCHANGEDIR, OFN_OVERWRITEPROMPT,
        OFN_PATHMUSTEXIST,
    };
    use windows_sys::Win32::UI::Shell::{
        SHBrowseForFolderW, SHGetPathFromIDListW, BIF_NEWDIALOGSTYLE, BIF_RETURNONLYFSDIRS,
        BROWSEINFOW,
    };

    fn wide(s: &str) -> Vec<u16> {
        s.encode_utf16().chain(std::iter::once(0)).collect()
    }

    fn parse_multi(buf: &[u16]) -> Vec<String> {
        let mut parts: Vec<String> = Vec::new();
        let mut start = 0usize;
        let mut i = 0usize;
        while i < buf.len() {
            if buf[i] == 0 {
                if i == start {
                    break;
                }
                parts.push(String::from_utf16_lossy(&buf[start..i]));
                if i + 1 < buf.len() && buf[i + 1] == 0 {
                    break;
                }
                start = i + 1;
            }
            i += 1;
        }
        if parts.len() <= 1 {
            return parts;
        }
        let dir = parts.remove(0);
        parts
            .into_iter()
            .map(|f| Path::new(&dir).join(f).to_string_lossy().into_owned())
            .collect()
    }

    pub fn open_media(hwnd: isize) -> Result<Vec<String>, String> {
        let filter = "All media\0*.mp4;*.mkv;*.avi;*.mov;*.wmv;*.webm;*.gif;*.m4v;*.flv;*.mpg;*.mpeg;*.ts;*.m2ts;*.mts;*.3gp;*.ogv;*.vob;*.asf;*.rmvb;*.divx;*.mp3;*.flac;*.wav;*.aac;*.m4a;*.ogg;*.opus;*.wma;*.ape;*.mka;*.alac;*.aiff;*.aif\0Video files\0*.mp4;*.mkv;*.avi;*.mov;*.wmv;*.webm;*.gif;*.m4v;*.flv;*.mpg;*.mpeg;*.ts;*.m2ts;*.mts;*.3gp;*.ogv\0Audio files\0*.mp3;*.flac;*.wav;*.aac;*.m4a;*.ogg;*.opus;*.wma;*.ape;*.mka\0All files\0*.*\0";
        let filter_w: Vec<u16> = filter.encode_utf16().collect();
        let title = wide("Open media");
        let mut buf = vec![0u16; 65535];
        let mut ofn: OPENFILENAMEW = unsafe { std::mem::zeroed() };
        ofn.lStructSize = std::mem::size_of::<OPENFILENAMEW>() as u32;
        ofn.hwndOwner = hwnd as HWND;
        ofn.lpstrFilter = filter_w.as_ptr();
        ofn.nFilterIndex = 1;
        ofn.lpstrFile = buf.as_mut_ptr();
        ofn.nMaxFile = buf.len() as u32;
        ofn.lpstrTitle = title.as_ptr();
        ofn.Flags = OFN_EXPLORER
            | OFN_FILEMUSTEXIST
            | OFN_PATHMUSTEXIST
            | OFN_ALLOWMULTISELECT
            | OFN_NOCHANGEDIR
            | OFN_HIDEREADONLY;
        let ok: BOOL = unsafe { GetOpenFileNameW(&mut ofn) };
        if ok == 0 {
            return Ok(Vec::new());
        }
        Ok(parse_multi(&buf))
    }

    pub fn open_subtitle(hwnd: isize) -> Result<Vec<String>, String> {
        let filter = "Subtitle files\0*.srt;*.ass;*.ssa;*.vtt;*.sub;*.sup\0All files\0*.*\0";
        let filter_w: Vec<u16> = filter.encode_utf16().collect();
        let title = wide("Add subtitle file");
        let mut buf = vec![0u16; 4096];
        let mut ofn: OPENFILENAMEW = unsafe { std::mem::zeroed() };
        ofn.lStructSize = std::mem::size_of::<OPENFILENAMEW>() as u32;
        ofn.hwndOwner = hwnd as HWND;
        ofn.lpstrFilter = filter_w.as_ptr();
        ofn.nFilterIndex = 1;
        ofn.lpstrFile = buf.as_mut_ptr();
        ofn.nMaxFile = buf.len() as u32;
        ofn.lpstrTitle = title.as_ptr();
        ofn.Flags = OFN_EXPLORER | OFN_FILEMUSTEXIST | OFN_PATHMUSTEXIST | OFN_NOCHANGEDIR | OFN_HIDEREADONLY;
        let ok: BOOL = unsafe { GetOpenFileNameW(&mut ofn) };
        if ok == 0 {
            return Ok(Vec::new());
        }
        let len = buf.iter().position(|&c| c == 0).unwrap_or(0);
        if len == 0 {
            return Ok(Vec::new());
        }
        Ok(vec![String::from_utf16_lossy(&buf[..len])])
    }

    pub fn save_profile(hwnd: isize, json: &str, suggested: &str) -> Result<Option<String>, String> {
        let filter = "Reyna profile\0*.rprf\0All files\0*.*\0";
        let filter_w: Vec<u16> = filter.encode_utf16().collect();
        let title = wide("Save Reyna profile");
        let ext = wide("rprf");
        let mut buf = vec![0u16; 1024];
        let name_utf16: Vec<u16> = suggested.encode_utf16().take(900).collect();
        for (i, c) in name_utf16.iter().enumerate() { buf[i] = *c; }
        let mut ofn: OPENFILENAMEW = unsafe { std::mem::zeroed() };
        ofn.lStructSize = std::mem::size_of::<OPENFILENAMEW>() as u32;
        ofn.hwndOwner = hwnd as HWND;
        ofn.lpstrFilter = filter_w.as_ptr();
        ofn.nFilterIndex = 1;
        ofn.lpstrFile = buf.as_mut_ptr();
        ofn.nMaxFile = buf.len() as u32;
        ofn.lpstrTitle = title.as_ptr();
        ofn.lpstrDefExt = ext.as_ptr();
        ofn.Flags = OFN_EXPLORER | OFN_PATHMUSTEXIST | OFN_OVERWRITEPROMPT | OFN_NOCHANGEDIR | OFN_HIDEREADONLY;
        let ok: BOOL = unsafe { GetSaveFileNameW(&mut ofn) };
        if ok == 0 {
            return Ok(None);
        }
        let len = buf.iter().position(|&c| c == 0).unwrap_or(0);
        if len == 0 {
            return Ok(None);
        }
        let path = String::from_utf16_lossy(&buf[..len]);
        std::fs::write(&path, json.as_bytes()).map_err(|e| format!("cannot save profile: {e}"))?;
        Ok(Some(path))
    }

    pub fn pick_save_path(hwnd: isize, title: &str, suggested: &str, ext: &str) -> Result<Option<String>, String> {
        let ext_clean = ext.trim_start_matches('.').to_string();
        let label = if ext_clean.is_empty() { "Output file".to_string() } else { format!("{ext_clean} file") };
        let filter = format!("{label}\0*.{ext_clean}\0All files\0*.*\0");
        let filter_w: Vec<u16> = filter.encode_utf16().collect();
        let title_w = wide(if title.trim().is_empty() { "Save file" } else { title });
        let ext_w = wide(&ext_clean);
        let mut buf = vec![0u16; 1024];
        let name_utf16: Vec<u16> = suggested.encode_utf16().take(900).collect();
        for (i, c) in name_utf16.iter().enumerate() { buf[i] = *c; }
        let mut ofn: OPENFILENAMEW = unsafe { std::mem::zeroed() };
        ofn.lStructSize = std::mem::size_of::<OPENFILENAMEW>() as u32;
        ofn.hwndOwner = hwnd as HWND;
        ofn.lpstrFilter = filter_w.as_ptr();
        ofn.nFilterIndex = 1;
        ofn.lpstrFile = buf.as_mut_ptr();
        ofn.nMaxFile = buf.len() as u32;
        ofn.lpstrTitle = title_w.as_ptr();
        ofn.lpstrDefExt = ext_w.as_ptr();
        ofn.Flags = OFN_EXPLORER | OFN_PATHMUSTEXIST | OFN_OVERWRITEPROMPT | OFN_NOCHANGEDIR | OFN_HIDEREADONLY;
        let ok: BOOL = unsafe { GetSaveFileNameW(&mut ofn) };
        if ok == 0 { return Ok(None); }
        let len = buf.iter().position(|&c| c == 0).unwrap_or(0);
        if len == 0 { return Ok(None); }
        Ok(Some(String::from_utf16_lossy(&buf[..len])))
    }

    pub fn open_profile(hwnd: isize) -> Result<Option<String>, String> {
        let filter = "Reyna profile\0*.rprf;*.rypf;*.reyna;*.reyna-profile;*.reyna-profile.json;*.json\0All files\0*.*\0";
        let filter_w: Vec<u16> = filter.encode_utf16().collect();
        let title = wide("Open Reyna profile");
        let mut buf = vec![0u16; 4096];
        let mut ofn: OPENFILENAMEW = unsafe { std::mem::zeroed() };
        ofn.lStructSize = std::mem::size_of::<OPENFILENAMEW>() as u32;
        ofn.hwndOwner = hwnd as HWND;
        ofn.lpstrFilter = filter_w.as_ptr();
        ofn.nFilterIndex = 1;
        ofn.lpstrFile = buf.as_mut_ptr();
        ofn.nMaxFile = buf.len() as u32;
        ofn.lpstrTitle = title.as_ptr();
        ofn.Flags = OFN_EXPLORER | OFN_FILEMUSTEXIST | OFN_PATHMUSTEXIST | OFN_NOCHANGEDIR | OFN_HIDEREADONLY;
        let ok: BOOL = unsafe { GetOpenFileNameW(&mut ofn) };
        if ok == 0 {
            return Ok(None);
        }
        let len = buf.iter().position(|&c| c == 0).unwrap_or(0);
        if len == 0 {
            return Ok(None);
        }
        let path = String::from_utf16_lossy(&buf[..len]);
        let meta = std::fs::metadata(&path).map_err(|e| format!("cannot read profile: {e}"))?;
        if meta.len() > 1_524_288 {
            return Err("profile file is too large".into());
        }
        let text = std::fs::read_to_string(&path).map_err(|e| format!("cannot read profile: {e}"))?;
        Ok(Some(text))
    }

    pub fn open_folder(hwnd: isize) -> Result<Option<String>, String> {
        unsafe {
            CoInitializeEx(std::ptr::null(), COINIT_APARTMENTTHREADED as u32);
        }
        let title = wide("Choose a folder");
        let mut display = vec![0u16; 520];
        let mut bi: BROWSEINFOW = unsafe { std::mem::zeroed() };
        bi.hwndOwner = hwnd as HWND;
        bi.pszDisplayName = display.as_mut_ptr();
        bi.lpszTitle = title.as_ptr();
        bi.ulFlags = BIF_RETURNONLYFSDIRS | BIF_NEWDIALOGSTYLE;
        let pidl = unsafe { SHBrowseForFolderW(&bi) };
        let mut result: Option<String> = None;
        if !pidl.is_null() {
            let mut path_buf = vec![0u16; 32768];
            let ok = unsafe { SHGetPathFromIDListW(pidl, path_buf.as_mut_ptr()) };
            if ok != 0 {
                let len = path_buf.iter().position(|&c| c == 0).unwrap_or(0);
                if len > 0 {
                    result = Some(String::from_utf16_lossy(&path_buf[..len]));
                }
            }
            unsafe { CoTaskMemFree(pidl as *const core::ffi::c_void) };
        }
        unsafe { windows_sys::Win32::System::Com::CoUninitialize() };
        Ok(result)
    }
}

#[cfg(not(windows))]
mod win {
    pub fn open_media(_hwnd: isize) -> Result<Vec<String>, String> {
        Err("native dialogs are implemented for Windows only".into())
    }
    pub fn open_folder(_hwnd: isize) -> Result<Option<String>, String> {
        Err("native dialogs are implemented for Windows only".into())
    }
    pub fn open_subtitle(_hwnd: isize) -> Result<Vec<String>, String> {
        Err("native dialogs are implemented for Windows only".into())
    }
    pub fn save_profile(_hwnd: isize, _json: &str, _suggested: &str) -> Result<Option<String>, String> {
        Err("native dialogs are implemented for Windows only".into())
    }
    pub fn open_profile(_hwnd: isize) -> Result<Option<String>, String> {
        Err("native dialogs are implemented for Windows only".into())
    }
    pub fn pick_save_path(_hwnd: isize, _title: &str, _suggested: &str, _ext: &str) -> Result<Option<String>, String> {
        Err("native dialogs are implemented for Windows only".into())
    }
}

pub fn open_file_dialog(hwnd: isize) -> Result<Vec<String>, String> {
    win::open_media(hwnd)
}

pub fn open_folder_dialog(hwnd: isize) -> Result<Option<String>, String> {
    win::open_folder(hwnd)
}

pub fn open_subtitle_dialog(hwnd: isize) -> Result<Vec<String>, String> {
    win::open_subtitle(hwnd)
}

pub fn save_profile_dialog(hwnd: isize, json: &str, suggested: &str) -> Result<Option<String>, String> {
    win::save_profile(hwnd, json, suggested)
}

pub fn open_profile_dialog(hwnd: isize) -> Result<Option<String>, String> {
    win::open_profile(hwnd)
}

pub fn pick_save_path_dialog(hwnd: isize, title: &str, suggested: &str, ext: &str) -> Result<Option<String>, String> {
    win::pick_save_path(hwnd, title, suggested, ext)
}

fn collect_media(dir: &Path, depth: u32, out: &mut Vec<Value>, limit: usize) {
    if out.len() >= limit || depth > 4 {
        return;
    }
    let entries = match std::fs::read_dir(dir) {
        Ok(e) => e,
        Err(_) => return,
    };
    let mut items: Vec<PathBuf> = entries.filter_map(|e| e.ok().map(|e| e.path())).collect();
    items.sort_by_key(|p| p.file_name().map(|n| n.to_string_lossy().to_ascii_lowercase()).unwrap_or_default());
    for p in items {
        if out.len() >= limit {
            return;
        }
        let name = p.file_name().map(|n| n.to_string_lossy().to_string()).unwrap_or_default();
        if name.starts_with('.') {
            continue;
        }
        if p.is_dir() {
            collect_media(&p, depth + 1, out, limit);
            continue;
        }
        let path_str = p.to_string_lossy().to_string();
        if kind_for_path(&path_str).is_none() {
            continue;
        }
        let meta = std::fs::metadata(&p).ok();
        let size = meta.as_ref().map(|m| m.len()).unwrap_or(0);
        if size < 16 * 1024 {
            continue;
        }
        out.push(json!({
            "path": path_str,
            "name": name,
            "kind": kind_for_path(&path_str).unwrap_or("video"),
            "size": size,
            "folder": p.parent().map(|d| d.to_string_lossy().to_string()).unwrap_or_default(),
        }));
    }
}

pub fn scan_folder(path: &str) -> Result<Vec<Value>, String> {
    let dir = Path::new(path);
    if !dir.is_dir() {
        return Err(format!("not a folder: {path}"));
    }
    let mut out: Vec<Value> = Vec::new();
    collect_media(dir, 0, &mut out, 3000);
    Ok(out)
}

pub fn probe(app: &AppHandle, path: &str) -> Result<Value, String> {
    if !Path::new(path).is_file() {
        return Err(format!("file does not exist: {path}"));
    }
    let exe = mpv_path(app).ok_or_else(|| "mpv.exe not found".to_string())?;
    const TRACK_SLOTS: usize = 16;
    const SEP: char = '\u{1f}';
    const MARK: &str = "REYNA_PROBE:";
    let mut fields: Vec<String> = vec![
        "${=duration}".to_string(),
        "${=width}".to_string(),
        "${=height}".to_string(),
        "${=file-size}".to_string(),
        "${file-format}".to_string(),
        "${=audio-params/channel-count}".to_string(),
        "${=audio-params/samplerate}".to_string(),
    ];
    for i in 0..TRACK_SLOTS {
        fields.push(format!("${{track-list/{i}/type}}"));
        fields.push(format!("${{track-list/{i}/codec}}"));
        fields.push(format!("${{=track-list/{i}/demux-fps}}"));
        fields.push(format!("${{=track-list/{i}/demux-bitrate}}"));
    }
    let template = format!("{MARK}{}", fields.join(&SEP.to_string()));
    let mut cmd = Command::new(exe);
    cmd.args(["--no-config", "--vo=null", "--ao=null", "--frames=1"]);
    cmd.arg(format!("--term-playing-msg={template}"));
    cmd.arg(path);
    #[cfg(windows)]
    cmd.creation_flags(CREATE_NO_WINDOW | BELOW_NORMAL_PRIORITY_CLASS);
    let output = run_with_timeout(&mut cmd, Duration::from_secs(20))
        .ok_or_else(|| "mpv probe timed out".to_string())?;
    if !output.status.success() {
        return Err("mpv could not read this file".into());
    }
    let text = String::from_utf8_lossy(&output.stdout);
    let line = text
        .lines()
        .find_map(|l| l.strip_prefix(MARK))
        .ok_or_else(|| "mpv probe produced no metadata".to_string())?;
    let vals: Vec<&str> = line.split(SEP).collect();
    let get = |i: usize| -> &str { vals.get(i).copied().unwrap_or("").trim() };
    let num_f64 = |s: &str| -> f64 { s.parse::<f64>().unwrap_or(0.0) };
    let num_u64 = |s: &str| -> u64 { s.parse::<u64>().unwrap_or(0) };

    let duration = num_f64(get(0)).max(0.0);
    let width = num_u64(get(1));
    let height = num_u64(get(2));
    let mut size = num_u64(get(3));
    if size == 0 {
        size = std::fs::metadata(path).map(|m| m.len()).unwrap_or(0);
    }
    let container = get(4).to_string();
    let channels = num_u64(get(5));
    let sample_rate = num_u64(get(6));

    let mut vcodec = String::new();
    let mut acodec = String::new();
    let mut fps = 0.0f64;
    let mut track_bitrate = 0u64;
    let mut have_video = false;
    let mut have_audio = false;
    for i in 0..TRACK_SLOTS {
        let base = 7 + i * 4;
        let kind = get(base);
        let codec = get(base + 1);
        if kind == "video" && !have_video {
            have_video = true;
            vcodec = codec.to_string();
            let rate = num_f64(get(base + 2));
            if rate > 0.0 {
                fps = (rate * 100.0).round() / 100.0;
            }
            let br = num_u64(get(base + 3));
            if track_bitrate == 0 && br > 0 {
                track_bitrate = br;
            }
        } else if kind == "audio" && !have_audio {
            have_audio = true;
            acodec = codec.to_string();
            let br = num_u64(get(base + 3));
            if track_bitrate == 0 && br > 0 {
                track_bitrate = br;
            }
        }
    }
    let bitrate = if duration > 0.0 && size > 0 {
        ((size as f64 * 8.0) / duration) as u64
    } else {
        track_bitrate
    };
    Ok(json!({
        "duration": duration,
        "width": width,
        "height": height,
        "videoCodec": vcodec,
        "audioCodec": acodec,
        "fps": fps,
        "channels": channels,
        "sampleRate": sample_rate,
        "bitrate": bitrate,
        "size": size,
        "container": container,
    }))
}

fn b64(data: &[u8]) -> String {
    const T: &[u8; 64] = b"ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
    let mut out = String::with_capacity((data.len() + 2) / 3 * 4);
    for chunk in data.chunks(3) {
        let b0 = chunk[0];
        let b1 = *chunk.get(1).unwrap_or(&0);
        let b2 = *chunk.get(2).unwrap_or(&0);
        out.push(T[(b0 >> 2) as usize] as char);
        out.push(T[(((b0 & 3) << 4) | (b1 >> 4)) as usize] as char);
        if chunk.len() > 1 {
            out.push(T[(((b1 & 15) << 2) | (b2 >> 6)) as usize] as char);
        } else {
            out.push('=');
        }
        if chunk.len() > 2 {
            out.push(T[(b2 & 63) as usize] as char);
        } else {
            out.push('=');
        }
    }
    out
}

fn thumbs_root(app: &AppHandle) -> PathBuf {
    app.path()
        .app_cache_dir()
        .unwrap_or_else(|_| std::env::temp_dir().join("reyna-cache"))
        .join("thumbs2")
}

fn path_hash(path: &str) -> String {
    let mut hasher = DefaultHasher::new();
    path.hash(&mut hasher);
    format!("{:016x}", hasher.finish())
}

pub fn clear_thumbs_all(app: &AppHandle) -> Result<(), String> {
    let root = thumbs_root(app);
    if root.exists() {
        std::fs::remove_dir_all(&root).map_err(|e| e.to_string())?;
    }
    if let Some(base) = root.parent() {
        let _ = std::fs::remove_dir_all(base.join("thumbs"));
    }
    Ok(())
}

pub fn clear_thumbs_paths(app: &AppHandle, paths: &[String]) -> Result<(), String> {
    let root = thumbs_root(app);
    for path in paths {
        let dir = root.join(path_hash(path));
        if dir.exists() {
            let _ = std::fs::remove_dir_all(dir);
        }
    }
    Ok(())
}

/// Drops legacy flat thumbnails, thumbnails older than 30 days, and the oldest
/// files while the cache is over 50 MB.
pub fn prune_thumbs(app: &AppHandle) -> Result<(), String> {
    let root = thumbs_root(app);
    if let Some(base) = root.parent() {
        let _ = std::fs::remove_dir_all(base.join("thumbs"));
    }
    if !root.is_dir() {
        return Ok(());
    }
    let max_age = Duration::from_secs(30 * 24 * 60 * 60);
    let limit: u64 = 50 * 1024 * 1024;
    let now = SystemTime::now();
    let mut files: Vec<(PathBuf, u64, SystemTime)> = Vec::new();
    let mut stack = vec![root.clone()];
    while let Some(dir) = stack.pop() {
        let Ok(entries) = std::fs::read_dir(&dir) else { continue };
        for entry in entries.flatten() {
            let path = entry.path();
            let Ok(meta) = entry.metadata() else { continue };
            if meta.is_dir() {
                stack.push(path);
            } else if path.extension().and_then(|e| e.to_str()) == Some("jpg") {
                let modified = meta.modified().unwrap_or(UNIX_EPOCH);
                files.push((path, meta.len(), modified));
            }
        }
    }
    let mut kept: Vec<(PathBuf, u64, SystemTime)> = Vec::new();
    for (path, size, modified) in files {
        let stale = now.duration_since(modified).map(|d| d > max_age).unwrap_or(false);
        if stale {
            let _ = std::fs::remove_file(&path);
        } else {
            kept.push((path, size, modified));
        }
    }
    let mut total: u64 = kept.iter().map(|(_, size, _)| *size).sum();
    if total > limit {
        kept.sort_by_key(|(_, _, modified)| *modified);
        for (path, size, _) in kept {
            if total <= limit {
                break;
            }
            if std::fs::remove_file(&path).is_ok() {
                total = total.saturating_sub(size);
            }
        }
    }
    let Ok(dirs) = std::fs::read_dir(&root) else { return Ok(()) };
    for entry in dirs.flatten() {
        let path = entry.path();
        if path.is_dir() {
            if let Ok(mut items) = std::fs::read_dir(&path) {
                if items.next().is_none() {
                    let _ = std::fs::remove_dir(path);
                }
            }
        }
    }
    Ok(())
}

pub fn thumbnail(app: &AppHandle, path: &str, time: Option<f64>) -> Result<Option<String>, String> {
    let p = Path::new(path);
    if !p.is_file() {
        return Ok(None);
    }
    let exe = match mpv_path(app) {
        Some(e) => e,
        None => return Ok(None),
    };
    let cache_dir = thumbs_root(app);
    let _ = std::fs::create_dir_all(&cache_dir);

    let meta = std::fs::metadata(p).ok();
    let mtime = meta
        .as_ref()
        .and_then(|m| m.modified().ok())
        .and_then(|t| t.duration_since(UNIX_EPOCH).ok())
        .map(|d| d.as_secs())
        .unwrap_or(0);
    let size = meta.as_ref().map(|m| m.len()).unwrap_or(0);
    let resume = time.filter(|t| t.is_finite() && *t > 0.0);
    let mut hasher = DefaultHasher::new();
    path.hash(&mut hasher);
    mtime.hash(&mut hasher);
    size.hash(&mut hasher);
    if let Some(t) = resume {
        ((t * 1000.0).round() as u64).hash(&mut hasher);
    }
    let key = format!("{:016x}", hasher.finish());
    let out_dir = cache_dir.join(path_hash(path));
    let _ = std::fs::create_dir_all(&out_dir);
    let out_path = out_dir.join(format!("{key}.jpg"));

    if !out_path.is_file() {
        static JOB_SEQ: std::sync::atomic::AtomicU64 = std::sync::atomic::AtomicU64::new(0);
        let seq = JOB_SEQ.fetch_add(1, std::sync::atomic::Ordering::SeqCst);
        let stamp = std::time::SystemTime::now()
            .duration_since(UNIX_EPOCH)
            .map(|d| d.as_nanos())
            .unwrap_or(0);
        let job_dir = cache_dir.join(format!("job-{key}-{}-{stamp}-{seq}", std::process::id()));
        let mut made = false;
        let mut seeks: Vec<String> = Vec::new();
        if let Some(t) = resume {
            seeks.push(format!("{t:.3}"));
        }
        for s in ["6", "1", "0"] {
            if !seeks.iter().any(|x| x == s) {
                seeks.push(s.to_string());
            }
        }
        for seek in seeks {
            let _ = std::fs::remove_dir_all(&job_dir);
            if std::fs::create_dir_all(&job_dir).is_err() {
                break;
            }
            let mut cmd = Command::new(&exe);
            cmd.args([
                "--no-config",
                "--vo=image",
                "--ao=null",
                "--frames=1",
                "--vf=scale=320:-2",
                "--vo-image-format=jpg",
                "--vo-image-jpeg-quality=82",
            ]);
            cmd.arg(format!("--start={seek}"));
            cmd.arg(format!("--vo-image-outdir={}", job_dir.display()));
            cmd.arg(path);
            #[cfg(windows)]
            cmd.creation_flags(CREATE_NO_WINDOW | BELOW_NORMAL_PRIORITY_CLASS);
            let ok = run_with_timeout(&mut cmd, Duration::from_secs(15))
                .map(|o| o.status.success())
                .unwrap_or(false);
            let produced = job_dir.join("00000001.jpg");
            if ok && produced.is_file() && std::fs::rename(&produced, &out_path).is_ok() {
                made = true;
                break;
            }
        }
        let _ = std::fs::remove_dir_all(&job_dir);
        if !made {
            return Ok(None);
        }
    }

    let bytes = std::fs::read(&out_path).map_err(|e| format!("thumb read: {e}"))?;
    Ok(Some(format!("data:image/jpeg;base64,{}", b64(&bytes))))
}

pub fn default_snapshot_dir() -> String {
    match std::env::var("USERPROFILE") {
        Ok(profile) if !profile.is_empty() => {
            Path::new(&profile)
                .join("Pictures")
                .join("Reyna")
                .join("Snapshots")
                .to_string_lossy()
                .into_owned()
        }
        _ => "Pictures\\Reyna\\Snapshots".to_string(),
    }
}

pub fn open_in_explorer(path: &str) -> Result<(), String> {
    let p = Path::new(path);
    let target = if p.is_dir() {
        p.to_path_buf()
    } else if p.is_file() {
        p.parent().map(|d| d.to_path_buf()).unwrap_or_else(|| p.to_path_buf())
    } else if let Some(parent) = p.parent() {
        if parent.is_dir() {
            parent.to_path_buf()
        } else {
            return Err(format!("path does not exist: {path}"));
        }
    } else {
        return Err(format!("path does not exist: {path}"));
    };
    Command::new("explorer.exe")
        .arg(&target)
        .spawn()
        .map_err(|e| format!("explorer failed: {e}"))?;
    Ok(())
}
