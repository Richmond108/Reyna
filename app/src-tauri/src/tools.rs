//! Extra tools: lossless trim, compress, MP3 extraction, transcription and the
//! shared FFmpeg / yt-dlp / whisper helpers. Long jobs emit `tool-progress`
//! events with a job id and can be cancelled from the UI.

use std::collections::{HashMap, HashSet};
use std::io::{BufRead, BufReader};
use std::path::{Path, PathBuf};
use std::process::{Command, Stdio};
use std::sync::{Mutex, OnceLock};
use std::time::{Duration, Instant, SystemTime, UNIX_EPOCH};

use serde_json::json;
use tauri::{AppHandle, Emitter, Manager};

#[cfg(windows)]
use std::os::windows::process::CommandExt;

#[cfg(windows)]
const CREATE_NO_WINDOW: u32 = 0x0800_0000;

static JOBS: OnceLock<Mutex<HashMap<String, u32>>> = OnceLock::new();
fn jobs() -> &'static Mutex<HashMap<String, u32>> {
    JOBS.get_or_init(|| Mutex::new(HashMap::new()))
}
static CANCELLED: OnceLock<Mutex<HashSet<String>>> = OnceLock::new();
fn cancelled_jobs() -> &'static Mutex<HashSet<String>> {
    CANCELLED.get_or_init(|| Mutex::new(HashSet::new()))
}
fn was_cancelled(job_id: &str) -> bool {
    if let Ok(mut set) = cancelled_jobs().lock() {
        set.remove(job_id)
    } else {
        false
    }
}

/// Run blocking work (process spawns, downloads, media encoding) on Tauri's
/// blocking pool so Tokio async workers stay free for other commands.
async fn offload<T, F>(label: &'static str, work: F) -> Result<T, String>
where
    T: Send + 'static,
    F: FnOnce() -> Result<T, String> + Send + 'static,
{
    tauri::async_runtime::spawn_blocking(work)
        .await
        .map_err(|e| format!("{label} task failed: {e}"))?
}

fn emit_progress(app: &AppHandle, job_id: &str, percent: f64, text: &str) {
    emit_progress_full(app, job_id, percent, text, "", None);
}

fn emit_progress_full(
    app: &AppHandle,
    job_id: &str,
    percent: f64,
    text: &str,
    phase: &str,
    eta: Option<f64>,
) {
    let _ = app.emit(
        "tool-progress",
        json!({
            "jobId": job_id,
            "percent": percent.round() as i64,
            "text": text,
            "phase": phase,
            "eta": eta,
        }),
    );
}

fn hide_window(cmd: &mut Command) {
    #[cfg(windows)]
    {
        cmd.creation_flags(CREATE_NO_WINDOW);
    }
}

/// Locate a bundled helper: resource dir, executable dir, dev manifest dir.
fn find_bundled(app: &AppHandle, rel: &str) -> Option<PathBuf> {
    let mut candidates: Vec<PathBuf> = Vec::new();
    if let Ok(dir) = app.path().resource_dir() {
        candidates.push(dir.join("resources").join(rel));
        candidates.push(dir.join(rel));
    }
    if let Ok(exe) = std::env::current_exe() {
        if let Some(dir) = exe.parent() {
            candidates.push(dir.join("resources").join(rel));
            candidates.push(dir.join(rel));
        }
    }
    candidates.push(PathBuf::from(env!("CARGO_MANIFEST_DIR")).join("resources").join(rel));
    candidates.into_iter().find(|p| p.is_file())
}

pub fn resolve_ffmpeg(app: &AppHandle) -> Result<PathBuf, String> {
    if let Some(p) = find_bundled(app, "ffmpeg/ffmpeg.exe") {
        return Ok(p);
    }
    Ok(PathBuf::from("ffmpeg.exe"))
}

pub fn resolve_ytdlp(app: &AppHandle) -> Option<PathBuf> {
    find_bundled(app, "ytdlp/yt-dlp.exe")
}

fn curl_exe() -> PathBuf {
    let sys = std::env::var_os("SystemRoot")
        .map(PathBuf::from)
        .unwrap_or_else(|| PathBuf::from("C:\\Windows"));
    let p = sys.join("System32").join("curl.exe");
    if p.is_file() {
        p
    } else {
        PathBuf::from("curl.exe")
    }
}

fn probe_stream_url(
    curl: &Path,
    url: &str,
    headers: &serde_json::Map<String, serde_json::Value>,
) -> Option<u16> {
    let mut cmd = Command::new(curl);
    cmd.args([
        "-s",
        "-o",
        "NUL",
        "-w",
        "%{http_code}",
        "--max-time",
        "4",
        "--range",
        "0-1023",
    ]);
    for key in ["User-Agent", "Cookie", "Referer", "X-Forwarded-For"] {
        if let Some(v) = headers.get(key).and_then(|v| v.as_str()) {
            if !v.is_empty() {
                if key == "User-Agent" {
                    cmd.arg("-A").arg(v);
                } else {
                    cmd.arg("-H").arg(format!("{key}: {v}"));
                }
            }
        }
    }
    cmd.arg("--").arg(url);
    cmd.stdin(Stdio::null())
        .stdout(Stdio::piped())
        .stderr(Stdio::null());
    hide_window(&mut cmd);
    let out = cmd.output().ok()?;
    String::from_utf8_lossy(&out.stdout)
        .trim()
        .parse::<u16>()
        .ok()
}

/// Fresh YouTube DASH audio URLs answer HTTP 403 for the first ~2 s after
/// yt-dlp exits, then switch to 206. mpv would play silent video if the audio
/// entry fails, so poll the URLs with a tiny range request until they answer.
fn wait_stream_urls_ready(
    urls: &[String],
    headers: &serde_json::Map<String, serde_json::Value>,
) {
    let curl = curl_exe();
    if !curl.is_file() {
        std::thread::sleep(Duration::from_millis(1900));
        return;
    }
    let deadline = Instant::now() + Duration::from_millis(5000);
    let mut pending: Vec<usize> = (0..urls.len()).collect();
    while !pending.is_empty() {
        pending.retain(|&i| {
            !matches!(probe_stream_url(&curl, &urls[i], headers), Some(200) | Some(206))
        });
        if pending.is_empty() || Instant::now() >= deadline {
            break;
        }
        std::thread::sleep(Duration::from_millis(250));
    }
}

fn codec_rank(vcodec: &str) -> u8 {
    let c = vcodec.to_ascii_lowercase();
    if c.starts_with("av01") {
        7
    } else if c.starts_with("vp09") || c.starts_with("vp9") {
        6
    } else if c.starts_with("avc") || c.starts_with("h264") {
        5
    } else if c.starts_with("hev") || c.starts_with("hvc") || c.starts_with("h265") {
        4
    } else if c.starts_with("vp8") {
        3
    } else {
        2
    }
}

fn codec_label(vcodec: &str) -> String {
    let c = vcodec.to_ascii_lowercase();
    if c.starts_with("av01") {
        "AV1".into()
    } else if c.starts_with("vp09") || c.starts_with("vp9") {
        "VP9".into()
    } else if c.starts_with("avc") || c.starts_with("h264") {
        "H.264".into()
    } else if c.starts_with("hev") || c.starts_with("hvc") || c.starts_with("h265") {
        "H.265".into()
    } else if c.starts_with("vp8") {
        "VP8".into()
    } else {
        vcodec.split('.').next().unwrap_or(vcodec).to_uppercase()
    }
}

/// Ask yt-dlp for link metadata and the video heights a link actually offers.
/// Prints a small JSON object for the title and duration plus a compact JSON
/// array of formats so the lookup stays light.
#[tauri::command(async)]
pub async fn ytdl_info(app: AppHandle, url: String) -> Result<serde_json::Value, String> {
    let url = url.trim().to_string();
    if !(url.starts_with("http://") || url.starts_with("https://")) {
        return Err("invalid URL".into());
    }
    offload("ytdl_info", move || {
        let exe = resolve_ytdlp(&app).ok_or_else(|| "yt-dlp not found".to_string())?;
        let mut cmd = Command::new(exe);
        cmd.args([
            "--no-playlist",
            "--skip-download",
            "--no-warnings",
            "--socket-timeout",
            "15",
            "--retries",
            "1",
            "--extractor-retries",
            "2",
            "--print",
            "%(.{id,title,duration,thumbnail})j",
            "--print",
            "%(formats.:.{height,vcodec,acodec})j",
            &url,
        ])
        .stdin(Stdio::null())
        .stdout(Stdio::piped())
        .stderr(Stdio::piped());
        hide_window(&mut cmd);
        let out = cmd
            .output()
            .map_err(|e| format!("cannot start yt-dlp: {e}"))?;
        if !out.status.success() {
            let detail = String::from_utf8_lossy(&out.stderr).trim().to_string();
            return Err(if detail.is_empty() {
                "yt-dlp failed".to_string()
            } else {
                detail
            });
        }
        let text = String::from_utf8_lossy(&out.stdout);
        let mut lines = text.lines().map(str::trim).filter(|line| !line.is_empty());
        let meta_line = lines
            .next()
            .ok_or_else(|| "yt-dlp returned no metadata".to_string())?;
        let formats_line = lines
            .next()
            .ok_or_else(|| "yt-dlp returned no formats".to_string())?;
        let meta: serde_json::Value =
            serde_json::from_str(meta_line).map_err(|e| format!("parse metadata failed: {e}"))?;
        let parsed: serde_json::Value =
            serde_json::from_str(formats_line).map_err(|e| format!("parse qualities failed: {e}"))?;
        let mut heights: Vec<u32> = Vec::new();
        let mut avc_heights: Vec<u32> = Vec::new();
        let mut best: std::collections::HashMap<u32, (f64, u8, f64, String)> =
            std::collections::HashMap::new();
        if let Some(arr) = parsed.as_array() {
            for f in arr {
                let vcodec = f.get("vcodec").and_then(|v| v.as_str()).unwrap_or("");
                if vcodec.is_empty() || vcodec == "none" {
                    continue;
                }
                if let Some(h) = f.get("height").and_then(|v| v.as_u64()) {
                    if (YTDL_QUALITY_MIN..=YTDL_QUALITY_MAX).contains(&h) {
                        let h = h as u32;
                        heights.push(h);
                        if vcodec.to_ascii_lowercase().starts_with("avc") {
                            avc_heights.push(h);
                        }
                        let fps = f.get("fps").and_then(|v| v.as_f64()).unwrap_or(0.0);
                        let rank = codec_rank(vcodec);
                        let tbr = f
                            .get("tbr")
                            .and_then(|v| v.as_f64())
                            .or_else(|| f.get("vbr").and_then(|v| v.as_f64()))
                            .unwrap_or(0.0);
                        let label = codec_label(vcodec);
                        let better = match best.get(&h) {
                            None => true,
                            Some((bfps, brank, bbr, _)) => {
                                if (fps - *bfps).abs() > 0.01 {
                                    fps > *bfps
                                } else if rank != *brank {
                                    rank > *brank
                                } else {
                                    tbr > *bbr
                                }
                            }
                        };
                        if better {
                            best.insert(h, (fps, rank, tbr, label));
                        }
                    }
                }
            }
        }
        heights.sort_unstable_by(|a, b| b.cmp(a));
        heights.dedup();
        avc_heights.sort_unstable_by(|a, b| b.cmp(a));
        avc_heights.dedup();
        if heights.is_empty() {
            return Err("no video qualities found".into());
        }
        let mut codecs = serde_json::Map::new();
        for h in &heights {
            if let Some((_, _, _, label)) = best.get(h) {
                codecs.insert(h.to_string(), json!(label));
            }
        }
        let title = meta.get("title").and_then(|v| v.as_str()).unwrap_or("").trim().to_string();
        let duration = meta.get("duration").and_then(|v| v.as_f64()).unwrap_or(0.0);
        let thumbnail = meta.get("thumbnail").and_then(|v| v.as_str()).unwrap_or("").to_string();
        let id = meta.get("id").and_then(|v| v.as_str()).unwrap_or("").to_string();
        Ok(json!({
            "heights": heights,
            "codecs": serde_json::Value::Object(codecs),
            "h264": avc_heights,
            "title": title,
            "duration": duration,
            "thumbnail": thumbnail,
            "id": id,
        }))
    })
    .await
}

fn url_encode(s: &str) -> String {
    let mut out = String::new();
    for b in s.as_bytes() {
        let c = *b;
        if c.is_ascii_alphanumeric() || matches!(c, b'-' | b'_' | b'.' | b'~') {
            out.push(c as char);
        } else {
            out.push_str(&format!("%{c:02X}"));
        }
    }
    out
}

fn extract_published(html: &str, video_id: &str) -> Option<String> {
    let needle = format!("\"videoId\":\"{video_id}\"");
    let start = html.find(&needle)?;
    let rest = &html[start + needle.len()..];
    let end = rest
        .find("\"videoId\":\"")
        .unwrap_or(rest.len())
        .min(12000);
    let scope = &rest[..end];
    for key in [
        "\"publishedTimeText\":{\"simpleText\":\"",
        "\"publishedTimeText\":{\"runs\":[{\"text\":\"",
    ] {
        if let Some(p) = scope.find(key) {
            let tail = &scope[p + key.len()..];
            if let Some(e) = tail.find('"') {
                let text = tail[..e].trim().to_string();
                if !text.is_empty() {
                    return Some(text);
                }
            }
        }
    }
    None
}

/// Search YouTube through yt-dlp and return compact result cards data.
/// Results stay in process memory; thumbnails are loaded from YouTube.
#[tauri::command(async)]
pub async fn ytdl_search(
    app: AppHandle,
    query: String,
    limit: Option<u32>,
    lang: Option<String>,
) -> Result<serde_json::Value, String> {
    let query = query.trim().to_string();
    if query.is_empty() {
        return Err("empty query".into());
    }
    let count = limit.unwrap_or(24).clamp(1, 40);
    offload("ytdl_search", move || {
        let exe = resolve_ytdlp(&app).ok_or_else(|| "yt-dlp not found".to_string())?;
        let target = format!("ytsearch{count}:{query}");
        let mut cmd = Command::new(exe);
        cmd.args([
            "--flat-playlist",
            "--skip-download",
            "--no-warnings",
            "--no-cache-dir",
            "--socket-timeout",
            "15",
            "--retries",
            "2",
            "--extractor-retries",
            "2",
            "--dump-single-json",
            &target,
        ])
        .stdin(Stdio::null())
        .stdout(Stdio::piped())
        .stderr(Stdio::piped());
        hide_window(&mut cmd);
        let out = cmd
            .output()
            .map_err(|e| format!("cannot start yt-dlp: {e}"))?;
        if !out.status.success() {
            let detail = String::from_utf8_lossy(&out.stderr).trim().to_string();
            return Err(if detail.is_empty() {
                "yt-dlp search failed".to_string()
            } else {
                detail
            });
        }
        let info: serde_json::Value = serde_json::from_slice(&out.stdout)
            .map_err(|e| format!("parse search failed: {e}"))?;
        let mut results: Vec<serde_json::Value> = Vec::new();
        if let Some(entries) = info.get("entries").and_then(|v| v.as_array()) {
            for entry in entries {
                let id = entry.get("id").and_then(|v| v.as_str()).unwrap_or("").trim();
                if id.is_empty() {
                    continue;
                }
                let title = entry
                    .get("title")
                    .and_then(|v| v.as_str())
                    .unwrap_or("")
                    .trim()
                    .to_string();
                let channel = entry
                    .get("channel")
                    .or_else(|| entry.get("uploader"))
                    .and_then(|v| v.as_str())
                    .unwrap_or("")
                    .trim()
                    .to_string();
                let channel_id = entry
                    .get("channel_id")
                    .and_then(|v| v.as_str())
                    .unwrap_or("")
                    .trim()
                    .to_string();
                let duration = entry.get("duration").and_then(|v| v.as_f64()).unwrap_or(0.0);
                let views = entry.get("view_count").and_then(|v| v.as_f64()).unwrap_or(0.0);
                let live = entry
                    .get("live_status")
                    .and_then(|v| v.as_str())
                    .map(|s| s == "is_live" || s == "is_upcoming")
                    .unwrap_or(false);
                let thumb = format!("https://i.ytimg.com/vi/{id}/hq720.jpg");
                results.push(json!({
                    "id": id,
                    "url": format!("https://www.youtube.com/watch?v={id}"),
                    "title": title,
                    "channel": channel,
                    "channel_id": channel_id,
                    "duration": duration,
                    "views": views,
                    "live": live,
                    "thumb": thumb,
                }));
            }
        }
        if !results.is_empty() {
            let hl_raw: String = lang
                .unwrap_or_default()
                .chars()
                .filter(|c| c.is_ascii_alphanumeric() || *c == '-')
                .take(10)
                .collect();
            let hl = if hl_raw.is_empty() {
                "en".to_string()
            } else {
                hl_raw
            };
            let page_url = format!(
                "https://www.youtube.com/results?search_query={}&hl={}",
                url_encode(&query),
                url_encode(&hl)
            );
            let accept_lang = format!("Accept-Language: {hl},en;q=0.8");
            let mut cmd = Command::new(curl_exe());
            cmd.args([
                "-sL",
                "--compressed",
                "-A",
                "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36",
                "-H",
                accept_lang.as_str(),
                "--max-time",
                "12",
                "--",
                &page_url,
            ])
            .stdin(Stdio::null())
            .stdout(Stdio::piped())
            .stderr(Stdio::null());
            hide_window(&mut cmd);
            if let Ok(out) = cmd.output() {
                if out.status.success() {
                    let html = String::from_utf8_lossy(&out.stdout);
                    for v in results.iter_mut() {
                        if let Some(obj) = v.as_object_mut() {
                            let id = obj
                                .get("id")
                                .and_then(|x| x.as_str())
                                .unwrap_or("")
                                .to_string();
                            if let Some(p) = extract_published(&html, &id) {
                                obj.insert("published".to_string(), json!(p));
                            }
                        }
                    }
                }
            }
        }
        Ok(json!({ "results": results }))
    })
    .await
}

/// Extract a channel avatar URL from a YouTube channel page HTML.
fn parse_youtube_avatar(html: &str) -> Option<String> {
    let key = "property=\"og:image\" content=\"";
    let start = html.find(key)? + key.len();
    let rest = &html[start..];
    let end = rest.find('"')?;
    let url = &rest[..end];
    if !url.starts_with("https://") {
        return None;
    }
    if !url.contains("googleusercontent.com") && !url.contains("ytimg.com") && !url.contains("ggpht.com") {
        return None;
    }
    let sized = match url.rfind("=s") {
        Some(pos) => format!("{}=s88-c-k-c0x00ffffff-no-rj", &url[..pos]),
        None => url.to_string(),
    };
    Some(sized)
}

fn ytdl_channel_avatar_blocking(app: &AppHandle, channel_id: &str) -> Result<String, String> {
    let id = channel_id.trim().to_string();
    let valid = id.starts_with("UC")
        && (12..=40).contains(&id.len())
        && id.chars().all(|c| c.is_ascii_alphanumeric() || c == '_' || c == '-');
    if !valid {
        return Err("invalid channel id".into());
    }
    let dir = app
        .path()
        .app_cache_dir()
        .unwrap_or_else(|_| std::env::temp_dir().join("reyna-cache"))
        .join("avatars");
    let file = dir.join(format!("{id}.txt"));
    if let Ok(meta) = std::fs::metadata(&file) {
        let fresh = meta
            .modified()
            .ok()
            .and_then(|m| m.elapsed().ok())
            .map(|d| d.as_secs() < 7 * 24 * 3600)
            .unwrap_or(false);
        if fresh && meta.len() > 0 {
            if let Ok(s) = std::fs::read_to_string(&file) {
                let s = s.trim().to_string();
                if s.starts_with("https://") {
                    return Ok(s);
                }
            }
        }
    }
    let url = format!("https://www.youtube.com/channel/{id}");
    let mut cmd = Command::new(curl_exe());
    cmd.args([
        "-sL",
        "--compressed",
        "-A",
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36",
        "-H",
        "Accept-Language: en-US,en;q=0.9",
        "--max-time",
        "15",
        "--",
        &url,
    ])
    .stdin(Stdio::null())
    .stdout(Stdio::piped())
    .stderr(Stdio::null());
    hide_window(&mut cmd);
    let out = cmd.output().map_err(|e| format!("cannot start curl: {e}"))?;
    if !out.status.success() {
        return Err("channel page request failed".into());
    }
    let html = String::from_utf8_lossy(&out.stdout);
    let avatar = parse_youtube_avatar(&html).ok_or_else(|| "avatar not found".to_string())?;
    let _ = std::fs::create_dir_all(&dir);
    let _ = std::fs::write(&file, &avatar);
    Ok(avatar)
}

/// Channel avatar URL for a YouTube channel id, cached on disk for 7 days.
#[tauri::command]
pub async fn ytdl_channel_avatar(app: AppHandle, channel_id: String) -> Result<String, String> {
    offload("ytdl_channel_avatar", move || {
        ytdl_channel_avatar_blocking(&app, &channel_id)
    })
    .await
}


fn extract_yt_initial_data(html: &str) -> Option<serde_json::Value> {
    let key = "var ytInitialData = ";
    let start = html.find(key)? + key.len();
    let bytes = html.as_bytes();
    let mut depth = 0i32;
    let mut in_str = false;
    let mut esc = false;
    let mut end = None;
    for (i, &b) in bytes[start..].iter().enumerate() {
        let c = b as char;
        if in_str {
            if esc {
                esc = false;
            } else if c == '\\' {
                esc = true;
            } else if c == '"' {
                in_str = false;
            }
            continue;
        }
        match c {
            '"' => in_str = true,
            '{' => depth += 1,
            '}' => {
                depth -= 1;
                if depth == 0 {
                    end = Some(start + i + 1);
                    break;
                }
            }
            _ => {}
        }
    }
    let slice = &html[start..end?];
    serde_json::from_str(slice).ok()
}

fn collect_nodes<'a>(v: &'a serde_json::Value, key: &str, out: &mut Vec<&'a serde_json::Value>) {
    match v {
        serde_json::Value::Object(map) => {
            for (k, val) in map {
                if k == key {
                    out.push(val);
                }
                collect_nodes(val, key, out);
            }
        }
        serde_json::Value::Array(arr) => {
            for val in arr {
                collect_nodes(val, key, out);
            }
        }
        _ => {}
    }
}

fn jstr(v: &serde_json::Value, path: &[&str]) -> String {
    let mut cur = v;
    for k in path {
        cur = match cur.get(*k) {
            Some(x) => x,
            None => return String::new(),
        };
    }
    cur.as_str().unwrap_or("").trim().to_string()
}

fn yt_accept_language(lang: Option<&str>) -> String {
    let l = lang.unwrap_or("en").trim();
    match l {
        "uk" => "uk-UA,uk;q=0.9,en;q=0.8".to_string(),
        "en" | "" => "en-US,en;q=0.9".to_string(),
        other => format!("{other},{other};q=0.9,en;q=0.8"),
    }
}

fn curl_text(url: &str, lang: Option<&str>, max_time: &str) -> Result<String, String> {
    let mut cmd = Command::new(curl_exe());
    let accept = format!("Accept-Language: {}", yt_accept_language(lang));
    cmd.args([
        "-sL",
        "--compressed",
        "-A",
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36",
        "-H",
        &accept,
        "--max-time",
        max_time,
        "--",
        url,
    ])
    .stdin(Stdio::null())
    .stdout(Stdio::piped())
    .stderr(Stdio::null());
    hide_window(&mut cmd);
    let out = cmd.output().map_err(|e| format!("cannot start curl: {e}"))?;
    if !out.status.success() {
        return Err("page request failed".into());
    }
    Ok(String::from_utf8_lossy(&out.stdout).to_string())
}

fn normalize_channel_url(url: &str) -> Result<String, String> {
    let mut u = url.trim().to_string();
    if !(u.starts_with("https://") || u.starts_with("http://")) {
        if u.starts_with('@') || u.starts_with("channel/") || u.starts_with("c/") || u.starts_with("user/") {
            u = format!("https://www.youtube.com/{}", u.trim_start_matches('/'));
        } else {
            return Err("invalid channel URL".into());
        }
    }
    if !u.contains("youtube.com/") && !u.contains("youtu.be/") {
        return Err("invalid channel URL".into());
    }
    let u = u.split(['?', '#']).next().unwrap_or("").trim_end_matches('/').to_string();
    let suffixes = ["/featured", "/videos", "/shorts", "/streams", "/playlists", "/podcasts", "/posts", "/search"];
    let mut base = u;
    loop {
        let mut cut = false;
        for suf in suffixes {
            if base.ends_with(suf) {
                base.truncate(base.len() - suf.len());
                cut = true;
            }
        }
        if !cut {
            break;
        }
    }
    Ok(base.trim_end_matches('/').to_string())
}

fn parse_channel_header(initial: &serde_json::Value) -> serde_json::Value {
    let mut hdrs = Vec::new();
    collect_nodes(initial, "pageHeaderViewModel", &mut hdrs);
    let ph = hdrs.first().copied().unwrap_or(&serde_json::Value::Null);
    let name = jstr(ph, &["title", "dynamicTextViewModel", "text", "content"]);
    let mut handle = String::new();
    let mut subs = String::new();
    if let Some(rows) = ph
        .get("metadata")
        .and_then(|v| v.get("contentMetadataViewModel"))
        .and_then(|v| v.get("metadataRows"))
        .and_then(|v| v.as_array())
    {
        let mut parts: Vec<&serde_json::Value> = Vec::new();
        for r in rows {
            if let Some(arr) = r.get("metadataParts").and_then(|v| v.as_array()) {
                for p in arr {
                    parts.push(p);
                }
            }
        }
        for (i, p) in parts.iter().enumerate() {
            let txt = jstr(p, &["text", "content"]);
            if i == 0 && txt.starts_with('@') {
                handle = txt;
                continue;
            }
            if txt.is_empty() {
                continue;
            }
            let acc = jstr(p, &["accessibilityLabel"]);
            let mut val = acc.clone();
            if let Some(pos) = val.find(", ") {
                val.truncate(pos);
            }
            if val.is_empty() || !acc.is_empty() {
                // keep the accessibility label first part when present
            }
            let chosen = if !val.is_empty() { val } else { txt };
            if subs.is_empty() {
                subs = chosen;
            }
        }
    }
    let desc = jstr(
        ph,
        &["description", "descriptionPreviewViewModel", "description", "content"],
    );
    let mut avatar = String::new();
    if let Some(srcs) = ph
        .get("image")
        .and_then(|v| v.get("decoratedAvatarViewModel"))
        .and_then(|v| v.get("avatar"))
        .and_then(|v| v.get("avatarViewModel"))
        .and_then(|v| v.get("image"))
        .and_then(|v| v.get("sources"))
        .and_then(|v| v.as_array())
    {
        if let Some(u) = srcs
            .iter()
            .rev()
            .filter_map(|x| x.get("url").and_then(|s| s.as_str()))
            .find(|s| s.starts_with("https://"))
        {
            avatar = u.to_string();
        }
    }
    json!({ "name": name, "handle": handle, "subs": subs, "desc": desc, "avatar": avatar })
}

fn parse_channel_tabs(initial: &serde_json::Value) -> Vec<serde_json::Value> {
    let mut tabs = Vec::new();
    let mut nodes = Vec::new();
    collect_nodes(initial, "tabRenderer", &mut nodes);
    for t in nodes {
        let title = t
            .get("title")
            .and_then(|v| v.as_str().map(|s| s.to_string()).or_else(|| v.get("content").and_then(|c| c.as_str()).map(|s| s.to_string())))
            .unwrap_or_default();
        let url = jstr(t, &["endpoint", "commandMetadata", "webCommandMetadata", "url"]);
        let id = if url.ends_with("/videos") {
            "videos"
        } else if url.ends_with("/shorts") {
            "shorts"
        } else if url.ends_with("/streams") {
            "live"
        } else if url.ends_with("/playlists") {
            "playlists"
        } else {
            continue;
        };
        let label = if title.is_empty() { id.to_string() } else { title };
        tabs.push(json!({ "id": id, "label": label, "selected": t.get("selected").and_then(|v| v.as_bool()).unwrap_or(false) }));
    }
    tabs
}

fn parse_channel_lockups(initial: &serde_json::Value) -> std::collections::HashMap<String, serde_json::Value> {
    let mut map = std::collections::HashMap::new();
    let mut nodes = Vec::new();
    collect_nodes(initial, "lockupViewModel", &mut nodes);
    for l in nodes {
        let id = match l.get("contentId").and_then(|v| v.as_str()) {
            Some(x) if !x.is_empty() => x.to_string(),
            _ => continue,
        };
        let title = jstr(l, &["metadata", "lockupMetadataViewModel", "title", "content"]);
        let mut views_text = String::new();
        let mut date_text = String::new();
        if let Some(rows) = l
            .get("metadata")
            .and_then(|v| v.get("lockupMetadataViewModel"))
            .and_then(|v| v.get("metadata"))
            .and_then(|v| v.get("contentMetadataViewModel"))
            .and_then(|v| v.get("metadataRows"))
            .and_then(|v| v.as_array())
        {
            let mut parts: Vec<&serde_json::Value> = Vec::new();
            for r in rows {
                if let Some(arr) = r.get("metadataParts").and_then(|v| v.as_array()) {
                    for p in arr {
                        parts.push(p);
                    }
                }
            }
            for (i, p) in parts.iter().enumerate() {
                let txt = jstr(p, &["text", "content"]);
                if txt.is_empty() {
                    continue;
                }
                let is_views = p
                    .get("leadingIcon")
                    .and_then(|v| v.get("name"))
                    .and_then(|v| v.as_str())
                    .map(|n| n.contains("PLAY"))
                    .unwrap_or(false);
                if is_views && views_text.is_empty() {
                    views_text = txt;
                    continue;
                }
                if i + 1 == parts.len() && date_text.is_empty() {
                    date_text = txt;
                }
            }
        }
        let mut thumb = String::new();
        if let Some(srcs) = l
            .get("contentImage")
            .and_then(|v| v.get("thumbnailViewModel"))
            .and_then(|v| v.get("image"))
            .and_then(|v| v.get("sources"))
            .and_then(|v| v.as_array())
        {
            if let Some(u) = srcs
                .iter()
                .rev()
                .filter_map(|x| x.get("url").and_then(|s| s.as_str()))
                .find(|s| s.starts_with("https://"))
            {
                thumb = u.to_string();
            }
        }
        map.insert(
            id,
            json!({ "title": title, "views_text": views_text, "date": date_text, "thumb": thumb }),
        );
    }
    map
}

fn ytdl_channel_blocking(
    app: &AppHandle,
    url: &str,
    tab: Option<String>,
    start: u32,
    end: u32,
    lang: Option<String>,
) -> Result<serde_json::Value, String> {
    let base = normalize_channel_url(url)?;
    let exe = resolve_ytdlp(app).ok_or_else(|| "yt-dlp not found".to_string())?;

    // First fetch the tab page HTML for header, tabs and localized dates.
    let mut path = match tab.as_deref() {
        Some("shorts") => "shorts",
        Some("live") => "streams",
        Some("playlists") => "playlists",
        _ => "videos",
    };
    let mut page_url = format!("{base}/{path}");
    let mut html = curl_text(&page_url, lang.as_deref(), "20").unwrap_or_default();
    let mut initial = extract_yt_initial_data(&html);
    if initial.is_none() {
        // Retry the bare channel URL if the tab page returned no data.
        html = curl_text(&base, lang.as_deref(), "20")?;
        initial = Some(extract_yt_initial_data(&html).ok_or_else(|| "channel page parse failed".to_string())?);
    }
    let initial = initial.unwrap();
    let channel = parse_channel_header(&initial);
    let mut tabs = parse_channel_tabs(&initial);
    if lang.as_deref() == Some("uk") {
        for t in tabs.iter_mut() {
            if t.get("id").and_then(|v| v.as_str()) == Some("live") {
                t["label"] = json!("Наживо");
            }
        }
    }
    let mut lockups = parse_channel_lockups(&initial);

    let requested_tab = tab.as_deref().unwrap_or("videos");
    let mut used_tab = requested_tab.to_string();
    if !tabs.is_empty() {
        let has_req = tabs
            .iter()
            .any(|t| t.get("id").and_then(|v| v.as_str()) == Some(requested_tab));
        if !has_req {
            let first = tabs
                .iter()
                .filter_map(|t| t.get("id").and_then(|v| v.as_str()))
                .find(|id| *id == "videos")
                .or_else(|| tabs.iter().filter_map(|t| t.get("id").and_then(|v| v.as_str())).next());
            if let Some(f) = first {
                if tab.is_some() {
                    return Ok(json!({ "missing": true, "tab": requested_tab, "channel": channel, "tabs": tabs, "entries": [], "hasMore": false }));
                }
                used_tab = f.to_string();
                path = match used_tab.as_str() {
                    "shorts" => "shorts",
                    "live" => "streams",
                    "playlists" => "playlists",
                    _ => "videos",
                };
                page_url = format!("{base}/{path}");
                if let Ok(h2) = curl_text(&page_url, lang.as_deref(), "20") {
                    if let Some(i2) = extract_yt_initial_data(&h2) {
                        lockups = parse_channel_lockups(&i2);
                    }
                }
            }
        }
    }

    let count = end.saturating_sub(start) + 1;
    let mut cmd = Command::new(exe);
    cmd.args([
        "--flat-playlist",
        "--skip-download",
        "--no-warnings",
        "--no-cache-dir",
        "--socket-timeout",
        "15",
        "--retries",
        "2",
        "--extractor-retries",
        "2",
        "--playlist-start",
        &(start + 1).to_string(),
        "--playlist-end",
        &(start + count).to_string(),
        "--dump-single-json",
        &page_url,
    ])
    .stdin(Stdio::null())
    .stdout(Stdio::piped())
    .stderr(Stdio::piped());
    hide_window(&mut cmd);
    let out = cmd.output().map_err(|e| format!("cannot start yt-dlp: {e}"))?;
    if !out.status.success() {
        let detail = String::from_utf8_lossy(&out.stderr).trim().to_string();
        if detail.to_ascii_lowercase().contains("does not have") {
            return Ok(json!({ "missing": true, "tab": used_tab, "channel": channel, "tabs": tabs, "entries": [], "hasMore": false }));
        }
        return Err(if detail.is_empty() { "yt-dlp failed".to_string() } else { detail });
    }
    let info: serde_json::Value = serde_json::from_slice(&out.stdout)
        .map_err(|e| format!("parse channel failed: {e}"))?;
    let mut entries_out: Vec<serde_json::Value> = Vec::new();
    if let Some(entries) = info.get("entries").and_then(|v| v.as_array()) {
        for e in entries {
            let id = e.get("id").and_then(|v| v.as_str()).unwrap_or("").trim();
            if id.is_empty() {
                continue;
            }
            let title = e.get("title").and_then(|v| v.as_str()).unwrap_or("").trim().to_string();
            let lk = lockups.get(id);
            let duration = e.get("duration").and_then(|v| v.as_f64()).unwrap_or(0.0);
            let views = e.get("view_count").and_then(|v| v.as_f64()).unwrap_or(0.0);
            let mut thumb = e
                .get("thumbnails")
                .and_then(|v| v.as_array())
                .and_then(|a| {
                    a.iter()
                        .rev()
                        .filter_map(|t| t.get("url").and_then(|u| u.as_str()))
                        .find(|u| u.starts_with("https://"))
                })
                .unwrap_or("")
                .to_string();
            let views_text = lk.and_then(|l| l.get("views_text")).and_then(|v| v.as_str()).unwrap_or("").to_string();
            let date = lk.and_then(|l| l.get("date")).and_then(|v| v.as_str()).unwrap_or("").to_string();
            if thumb.is_empty() {
                thumb = lk.and_then(|l| l.get("thumb")).and_then(|v| v.as_str()).unwrap_or("").to_string();
            }
            let mut entry_url = e.get("url").and_then(|v| v.as_str()).unwrap_or("").to_string();
            if entry_url.is_empty() || entry_url.starts_with('/') {
                entry_url = match used_tab.as_str() {
                    "shorts" => format!("https://www.youtube.com/shorts/{id}"),
                    "playlists" => format!("https://www.youtube.com/playlist?list={id}"),
                    _ => format!("https://www.youtube.com/watch?v={id}"),
                };
            }
            entries_out.push(json!({
                "id": id,
                "title": title,
                "url": entry_url,
                "duration": duration,
                "views": views,
                "views_text": views_text,
                "published": date,
                "thumb": thumb,
            }));
        }
    }
    let has_more = entries_out.len() as u32 >= count;
    Ok(json!({
        "missing": false,
        "tab": used_tab,
        "channel": channel,
        "tabs": tabs,
        "entries": entries_out,
        "hasMore": has_more,
    }))
}

#[tauri::command(async)]
pub async fn ytdl_channel(
    app: AppHandle,
    url: String,
    tab: Option<String>,
    start: Option<u32>,
    end: Option<u32>,
    lang: Option<String>,
) -> Result<serde_json::Value, String> {
    let start = start.unwrap_or(0);
    let end = end.unwrap_or(start.saturating_add(23));
    offload("ytdl_channel", move || {
        ytdl_channel_blocking(&app, &url, tab, start, end, lang)
    })
    .await
}

#[cfg(test)]
mod avatar_tests {
    use super::parse_youtube_avatar;

    #[test]
    fn parses_og_image_avatar() {
        let html = "<meta property=\"og:image\" content=\"https://yt3.googleusercontent.com/AAA=s900-c-k-c0x00ffffff-no-rj\">";
        assert_eq!(
            parse_youtube_avatar(html).as_deref(),
            Some("https://yt3.googleusercontent.com/AAA=s88-c-k-c0x00ffffff-no-rj")
        );
        assert_eq!(parse_youtube_avatar("<html></html>"), None);
    }
}

const YTDL_QUALITY_MIN: u64 = 144;
const YTDL_QUALITY_MAX: u64 = 4320;

/// Resolve a YouTube page through yt-dlp with the same format selector that
/// mpv's ytdl hook uses, returning the direct media URL(s) and request headers.
/// The caller keeps the result in process memory only; nothing is written to disk.
#[tauri::command(async)]
pub async fn ytdl_resolve(
    app: AppHandle,
    url: String,
    quality: Option<String>,
) -> Result<serde_json::Value, String> {
    let url = url.trim().to_string();
    if !(url.starts_with("http://") || url.starts_with("https://")) {
        return Err("invalid URL".into());
    }
    offload("ytdl_resolve", move || {
        let exe = resolve_ytdlp(&app).ok_or_else(|| "yt-dlp not found".to_string())?;
        let format = crate::ytdl_format_for(Some(quality.as_deref().unwrap_or("1080")));
        let mut cmd = Command::new(exe);
        cmd.args([
            "--no-playlist",
            "--skip-download",
            "--no-warnings",
            "--no-cache-dir",
            "--socket-timeout",
            "15",
            "--retries",
            "2",
            "--extractor-retries",
            "2",
            "--format",
            &format,
            "--dump-single-json",
            &url,
        ])
        .stdin(Stdio::null())
        .stdout(Stdio::piped())
        .stderr(Stdio::piped());
        hide_window(&mut cmd);
        let out = cmd
            .output()
            .map_err(|e| format!("cannot start yt-dlp: {e}"))?;
        if !out.status.success() {
            let detail = String::from_utf8_lossy(&out.stderr).trim().to_string();
            return Err(if detail.is_empty() {
                "yt-dlp failed".to_string()
            } else {
                detail
            });
        }
        let info: serde_json::Value = serde_json::from_slice(&out.stdout)
            .map_err(|e| format!("parse stream info failed: {e}"))?;
        let requested = info
            .get("requested_formats")
            .or_else(|| info.get("requested_downloads"))
            .and_then(|v| v.as_array());
        let mut urls: Vec<String> = Vec::new();
        let mut kinds: Vec<String> = Vec::new();
        let mut metas: Vec<serde_json::Value> = Vec::new();
        let kind_of = |f: &serde_json::Value| -> String {
            let vcodec = f.get("vcodec").and_then(|v| v.as_str()).unwrap_or("");
            let acodec = f.get("acodec").and_then(|v| v.as_str()).unwrap_or("");
            let has_v = !vcodec.is_empty() && vcodec != "none";
            let has_a = !acodec.is_empty() && acodec != "none";
            let kind = if has_v && has_a {
                "av"
            } else if has_v {
                "video"
            } else if has_a {
                "audio"
            } else {
                ""
            };
            kind.to_string()
        };
        let meta_of = |f: &serde_json::Value| -> serde_json::Value {
            let mut m = serde_json::Map::new();
            let vcodec = f.get("vcodec").and_then(|v| v.as_str()).unwrap_or("");
            let acodec = f.get("acodec").and_then(|v| v.as_str()).unwrap_or("");
            let has_v = !vcodec.is_empty() && vcodec != "none";
            let has_a = !acodec.is_empty() && acodec != "none";
            let codec = if has_v {
                vcodec
            } else if has_a {
                acodec
            } else {
                ""
            };
            if !codec.is_empty() && codec != "none" {
                m.insert("codec".into(), json!(codec));
            }
            if has_v {
                for key in ["width", "height", "fps"] {
                    if let Some(v) = f.get(key).and_then(|v| v.as_f64()) {
                        if v > 0.0 {
                            m.insert(key.into(), json!(v));
                        }
                    }
                }
            }
            if has_a {
                let sr = f
                    .get("samplerate")
                    .and_then(|v| v.as_f64())
                    .or_else(|| f.get("asr").and_then(|v| v.as_f64()));
                if let Some(v) = sr {
                    if v > 0.0 {
                        m.insert("samplerate".into(), json!(v));
                    }
                }
            }
            serde_json::Value::Object(m)
        };
        if let Some(formats) = requested {
            for f in formats {
                if let Some(u) = f.get("url").and_then(|v| v.as_str()) {
                    if !u.is_empty() {
                        urls.push(u.to_string());
                        kinds.push(kind_of(f));
                        metas.push(meta_of(f));
                    }
                }
            }
        }
        if urls.is_empty() {
            if let Some(u) = info.get("url").and_then(|v| v.as_str()) {
                if !u.is_empty() {
                    urls.push(u.to_string());
                    kinds.push(kind_of(&info));
                    metas.push(meta_of(&info));
                }
            }
        }
        if urls.is_empty() {
            return Err("no stream URL returned".into());
        }
        if urls.len() > 2 {
            return Err("unexpected stream count".into());
        }
        let headers_src = requested
            .and_then(|arr| arr.first())
            .and_then(|f| f.get("http_headers"))
            .or_else(|| info.get("http_headers"));
        let mut headers = serde_json::Map::new();
        if let Some(obj) = headers_src.and_then(|v| v.as_object()) {
            for key in ["User-Agent", "Cookie", "Referer", "X-Forwarded-For"] {
                if let Some(v) = obj.get(key).and_then(|v| v.as_str()) {
                    if !v.is_empty() {
                        headers.insert(key.to_string(), serde_json::Value::String(v.to_string()));
                    }
                }
            }
        }
        let duration = info.get("duration").and_then(|v| v.as_f64()).unwrap_or(0.0);
        let audio_lang = requested
            .and_then(|arr| {
                arr.iter().find(|f| {
                    let v = f.get("vcodec").and_then(|v| v.as_str()).unwrap_or("");
                    let a = f.get("acodec").and_then(|v| v.as_str()).unwrap_or("");
                    let has_v = !v.is_empty() && v != "none";
                    let has_a = !a.is_empty() && a != "none";
                    has_a && !has_v
                })
            })
            .and_then(|f| f.get("language").and_then(|v| v.as_str()))
            .map(|v| v.trim().to_string())
            .unwrap_or_else(|| {
                info.get("language")
                    .and_then(|v| v.as_str())
                    .unwrap_or("")
                    .trim()
                    .to_string()
            });
        wait_stream_urls_ready(&urls, &headers);
        Ok(json!({
            "urls": urls,
            "kinds": kinds,
            "meta": metas,
            "duration": duration,
            "headers": serde_json::Value::Object(headers),
            "subtitles": collect_yt_subtitles(&info),
            "audio_tracks": collect_yt_audio(&info),
            "audio_lang": audio_lang,
            "like_count": info.get("like_count").and_then(|v| v.as_f64()).unwrap_or(0.0),
        }))
    })
    .await
}

fn yt_lang_base(code: &str) -> String {
    code.trim().to_ascii_lowercase().split('-').next().unwrap_or("").to_string()
}

fn collect_yt_subtitles(info: &serde_json::Value) -> Vec<serde_json::Value> {
    let mut out = Vec::new();
    let first_name = |val: &serde_json::Value| -> String {
        val.as_array()
            .and_then(|a| a.first())
            .or_else(|| if val.is_object() { Some(val) } else { None })
            .and_then(|f| f.get("name"))
            .and_then(|n| n.as_str())
            .unwrap_or("")
            .trim()
            .to_string()
    };
    let mut manual_bases: Vec<String> = Vec::new();
    if let Some(obj) = info.get("subtitles").and_then(|v| v.as_object()) {
        for (lang, val) in obj {
            let lang = lang.trim();
            if lang.is_empty() || lang == "live_chat" {
                continue;
            }
            manual_bases.push(yt_lang_base(lang));
            let name = first_name(val);
            out.push(json!({
                "lang": lang,
                "name": if name.is_empty() { lang.to_string() } else { name },
                "auto": false,
            }));
        }
    }
    // Automatic captions: only the video original language track, and only when
    // no manual track covers that language.
    let mut original = info
        .get("language")
        .and_then(|v| v.as_str())
        .unwrap_or("")
        .trim()
        .to_ascii_lowercase();
    let autos = match info.get("automatic_captions").and_then(|v| v.as_object()) {
        Some(o) => o,
        None => return out,
    };
    if original.is_empty() {
        for key in autos.keys() {
            let k = key.trim().to_ascii_lowercase();
            if let Some(base) = k.strip_suffix("-orig") {
                original = base.to_string();
                break;
            }
        }
    }
    if original.is_empty() {
        return out;
    }
    let orig_base = yt_lang_base(&original);
    if manual_bases.iter().any(|b| b == &orig_base) {
        return out;
    }
    let mut chosen: Option<(&String, &serde_json::Value)> = None;
    for (lang, val) in autos {
        let key = lang.trim().to_ascii_lowercase();
        if key.is_empty() || key == "live_chat" {
            continue;
        }
        if key == format!("{original}-orig") {
            chosen = Some((lang, val));
            break;
        }
        if key == original && chosen.is_none() {
            chosen = Some((lang, val));
        }
    }
    if let Some((lang, val)) = chosen {
        let lang = lang.trim();
        let name = first_name(val);
        out.push(json!({
            "lang": lang,
            "name": if name.is_empty() { lang.to_string() } else { name },
            "auto": true,
        }));
    }
    out
}

/// YouTube multi-language audio tracks: one best audio-only format per language,
/// original audio first. Each entry carries its own direct URL so the player can
/// swap only the audio stream without asking yt-dlp again.
fn collect_yt_audio(info: &serde_json::Value) -> Vec<serde_json::Value> {
    let formats = match info.get("formats").and_then(|v| v.as_array()) {
        Some(a) => a,
        None => return Vec::new(),
    };
    let mut best: Vec<(String, f64, serde_json::Value)> = Vec::new();
    for f in formats {
        let vcodec = f.get("vcodec").and_then(|v| v.as_str()).unwrap_or("");
        let acodec = f.get("acodec").and_then(|v| v.as_str()).unwrap_or("");
        let has_v = !vcodec.is_empty() && vcodec != "none";
        let has_a = !acodec.is_empty() && acodec != "none";
        if has_v || !has_a {
            continue;
        }
        let url = match f.get("url").and_then(|v| v.as_str()) {
            Some(u) if u.starts_with("http://") || u.starts_with("https://") => u,
            _ => continue,
        };
        let lang = f
            .get("language")
            .and_then(|v| v.as_str())
            .unwrap_or("")
            .trim()
            .to_string();
        if lang.is_empty() {
            continue;
        }
        let note = f
            .get("format_note")
            .and_then(|v| v.as_str())
            .unwrap_or("")
            .trim()
            .to_string();
        let name = note.split(',').next().unwrap_or("").trim().to_string();
        let lower = note.to_ascii_lowercase();
        let original = lower.contains("original");
        let drc = lower.contains("drc");
        let protocol = f.get("protocol").and_then(|v| v.as_str()).unwrap_or("");
        let abr = f
            .get("abr")
            .and_then(|v| v.as_f64())
            .or_else(|| f.get("tbr").and_then(|v| v.as_f64()))
            .unwrap_or(0.0);
        let mut score = abr;
        if protocol.contains("m3u8") {
            score -= 30.0;
        }
        if drc {
            score -= 20.0;
        }
        let entry = json!({
            "lang": lang,
            "name": name,
            "original": original,
            "url": url,
            "codec": acodec,
            "abr": abr,
            "channels": f.get("audio_channels").and_then(|v| v.as_f64()).unwrap_or(0.0),
            "format_id": f.get("format_id").and_then(|v| v.as_str()).unwrap_or(""),
        });
        let key = lang.to_ascii_lowercase();
        if let Some(slot) = best.iter_mut().find(|(k, _, _)| *k == key) {
            if score > slot.1 {
                slot.1 = score;
                slot.2 = entry;
            }
        } else {
            best.push((key, score, entry));
        }
    }
    let mut out: Vec<serde_json::Value> = best.into_iter().map(|(_, _, v)| v).collect();
    out.sort_by(|a, b| {
        let oa = !a.get("original").and_then(|v| v.as_bool()).unwrap_or(false);
        let ob = !b.get("original").and_then(|v| v.as_bool()).unwrap_or(false);
        let la = a.get("lang").and_then(|v| v.as_str()).unwrap_or("");
        let lb = b.get("lang").and_then(|v| v.as_str()).unwrap_or("");
        oa.cmp(&ob).then_with(|| la.cmp(lb))
    });
    if out.len() <= 1 {
        return Vec::new();
    }
    out
}

fn hash_url(url: &str) -> String {
    use std::collections::hash_map::DefaultHasher;
    use std::hash::{Hash, Hasher};
    let mut h = DefaultHasher::new();
    url.hash(&mut h);
    format!("{:x}", h.finish())
}

fn ytdl_subtitle_fetch_blocking(app: &AppHandle, url: &str, lang: &str, auto: bool) -> Result<String, String> {
    let url = url.trim();
    if !(url.starts_with("http://") || url.starts_with("https://")) {
        return Err("invalid URL".into());
    }
    let lang = lang.trim();
    if lang.is_empty() || lang.len() > 20 || !lang.chars().all(|c| c.is_ascii_alphanumeric() || c == '_' || c == '-') {
        return Err("invalid subtitle language".into());
    }
    let exe = resolve_ytdlp(app).ok_or_else(|| "yt-dlp not found".to_string())?;
    let dir = app
        .path()
        .app_cache_dir()
        .unwrap_or_else(|_| std::env::temp_dir().join("reyna-cache"))
        .join("subs");
    std::fs::create_dir_all(&dir).map_err(|e| format!("cannot create subtitle cache: {e}"))?;
    let stem = format!("{}_{}_{}", hash_url(url), lang, if auto { "auto" } else { "manual" });
    let find_existing = || -> Option<PathBuf> {
        let rd = std::fs::read_dir(&dir).ok()?;
        let prefix = format!("{stem}.");
        for e in rd.flatten() {
            let p = e.path();
            if !p.is_file() {
                continue;
            }
            if let Some(n) = p.file_name().and_then(|x| x.to_str()) {
                if n.starts_with(&prefix) && (n.ends_with(".vtt") || n.ends_with(".srt") || n.ends_with(".ass")) {
                    if std::fs::metadata(&p).map(|m| m.len() > 0).unwrap_or(false) {
                        return Some(p);
                    }
                }
            }
        }
        None
    };
    if let Some(p) = find_existing() {
        return Ok(p.to_string_lossy().to_string());
    }
    let base = dir.join(&stem);
    let base_s = base.to_string_lossy().to_string();
    let mut cmd = Command::new(exe);
    cmd.args([
        "--no-playlist",
        "--skip-download",
        "--no-warnings",
        "--no-cache-dir",
        "--socket-timeout",
        "15",
        "--retries",
        "2",
        "--extractor-retries",
        "2",
        "--sub-langs",
        lang,
        "--sub-format",
        "vtt/srt/best",
        "--output",
        base_s.as_str(),
    ]);
    if auto {
        cmd.arg("--write-auto-subs");
    } else {
        cmd.arg("--write-subs");
    }
    cmd.arg(url);
    cmd.stdin(Stdio::null()).stdout(Stdio::piped()).stderr(Stdio::piped());
    hide_window(&mut cmd);
    let out = cmd.output().map_err(|e| format!("cannot start yt-dlp: {e}"))?;
    if !out.status.success() {
        let detail = String::from_utf8_lossy(&out.stderr).trim().to_string();
        return Err(if detail.is_empty() {
            "subtitle download failed".to_string()
        } else {
            detail
        });
    }
    if let Some(p) = find_existing() {
        return Ok(p.to_string_lossy().to_string());
    }
    let err_text = String::from_utf8_lossy(&out.stderr).to_ascii_lowercase();
    if err_text.contains("no subtitles") {
        return Err("no subtitles for the requested language".to_string());
    }
    Err("subtitle file not written".to_string())
}

#[tauri::command(async)]
pub async fn ytdl_subtitle_fetch(
    app: AppHandle,
    url: String,
    lang: String,
    auto: Option<bool>,
) -> Result<String, String> {
    offload("ytdl_subtitle_fetch", move || {
        ytdl_subtitle_fetch_blocking(&app, &url, &lang, auto.unwrap_or(false))
    })
    .await
}

fn ytdl_dislikes_blocking(app: &AppHandle, video_id: &str) -> Result<serde_json::Value, String> {
    let id = video_id.trim().to_string();
    let valid = (6..=20).contains(&id.len())
        && id.chars().all(|c| c.is_ascii_alphanumeric() || c == '_' || c == '-');
    if !valid {
        return Err("invalid video id".into());
    }
    let dir = app
        .path()
        .app_cache_dir()
        .unwrap_or_else(|_| std::env::temp_dir().join("reyna-cache"))
        .join("ryd");
    let file = dir.join(format!("{id}.json"));
    if let Ok(meta) = std::fs::metadata(&file) {
        let fresh = meta
            .modified()
            .ok()
            .and_then(|m| m.elapsed().ok())
            .map(|d| d.as_secs() < 6 * 3600)
            .unwrap_or(false);
        if fresh && meta.len() > 0 {
            if let Ok(txt) = std::fs::read_to_string(&file) {
                if let Ok(v) = serde_json::from_str::<serde_json::Value>(&txt) {
                    if v.get("dislikes").is_some() {
                        return Ok(v);
                    }
                }
            }
        }
    }
    let url = format!("https://returnyoutubedislikeapi.com/votes?videoId={id}");
    let mut cmd = Command::new(curl_exe());
    cmd.args(["-sL", "-H", "Accept: application/json", "--max-time", "8", "--", &url])
        .stdin(Stdio::null())
        .stdout(Stdio::piped())
        .stderr(Stdio::null());
    hide_window(&mut cmd);
    let out = cmd.output().map_err(|e| format!("cannot start curl: {e}"))?;
    if !out.status.success() {
        return Err("ratings request failed".into());
    }
    let raw: serde_json::Value = serde_json::from_slice(&out.stdout)
        .map_err(|_| "ratings response not json".to_string())?;
    let num = |k: &str| raw.get(k).and_then(|v| v.as_f64()).unwrap_or(0.0);
    let likes = num("likes");
    let dislikes = num("dislikes");
    if dislikes <= 0.0 && likes <= 0.0 {
        return Err("ratings not available".into());
    }
    let res = json!({
        "likes": likes,
        "dislikes": dislikes,
        "views": num("viewCount"),
    });
    let _ = std::fs::create_dir_all(&dir);
    let _ = std::fs::write(&file, res.to_string());
    Ok(res)
}

#[tauri::command(async)]
pub async fn ytdl_dislikes(app: AppHandle, video_id: String) -> Result<serde_json::Value, String> {
    offload("ytdl_dislikes", move || ytdl_dislikes_blocking(&app, &video_id)).await
}

fn stem_and_parent(path: &Path) -> (PathBuf, String) {
    let parent = path.parent().map(|p| p.to_path_buf()).unwrap_or_else(|| PathBuf::from("."));
    let stem = path
        .file_stem()
        .map(|s| s.to_string_lossy().to_string())
        .unwrap_or_else(|| "media".to_string());
    (parent, stem)
}

/// Normalize a path so two spellings of the same location compare equal:
/// resolve symlinks, `.`/`..`, case and verbatim prefixes via `canonicalize`
/// on the longest existing ancestor, then re-append any not-yet-existing
/// trailing components.
fn normalize_for_compare(path: &Path) -> PathBuf {
    let abs = if path.is_absolute() {
        path.to_path_buf()
    } else {
        std::env::current_dir()
            .map(|cwd| cwd.join(path))
            .unwrap_or_else(|_| path.to_path_buf())
    };
    if let Ok(canon) = std::fs::canonicalize(&abs) {
        return canon;
    }
    let comps: Vec<std::path::Component<'_>> = abs.components().collect();
    let mut base: Option<PathBuf> = None;
    let mut split = 0usize;
    for k in (1..=comps.len()).rev() {
        let mut prefix = PathBuf::new();
        for comp in &comps[..k] {
            prefix.push(comp.as_os_str());
        }
        if let Ok(canon) = std::fs::canonicalize(&prefix) {
            base = Some(canon);
            split = k;
            break;
        }
    }
    let Some(mut out) = base else {
        return abs;
    };
    for comp in &comps[split..] {
        match comp {
            std::path::Component::CurDir => {}
            std::path::Component::ParentDir => {
                out.pop();
            }
            other => out.push(other.as_os_str()),
        }
    }
    out
}

fn path_key(path: &Path) -> String {
    let text = path.to_string_lossy().to_string();
    #[cfg(windows)]
    {
        let mut s = text.replace('/', "\\");
        if let Some(rest) = s.strip_prefix(r"\\?\UNC\") {
            s = format!(r"\\{rest}");
        } else if let Some(rest) = s.strip_prefix(r"\\?\") {
            s = rest.to_string();
        }
        s.to_lowercase()
    }
    #[cfg(not(windows))]
    {
        text
    }
}

fn paths_equal(a: &Path, b: &Path) -> bool {
    path_key(&normalize_for_compare(a)) == path_key(&normalize_for_compare(b))
}

fn reject_source_overwrite(src: &Path, out: &Path) -> Result<(), String> {
    if paths_equal(src, out) {
        return Err(format!(
            "output path would overwrite the source file: {}",
            out.display()
        ));
    }
    Ok(())
}

fn reject_transcript_overwrite(src: &Path, base_out: &Path) -> Result<(), String> {
    // whisper-cli writes "<base>.srt" and "<base>.txt"; neither may replace the source.
    let base = base_out.to_string_lossy();
    for ext in [".srt", ".txt"] {
        reject_source_overwrite(src, &PathBuf::from(format!("{base}{ext}")))?;
    }
    Ok(())
}

fn output_path(src: &Path, out_path: Option<String>, dir: &Path, stem: &str, suffix: &str, ext: &str) -> Result<PathBuf, String> {
    if let Some(raw) = out_path {
        let raw = raw.trim();
        if !raw.is_empty() {
            let mut p = PathBuf::from(raw);
            let clean_ext = ext.trim_start_matches('.');
            if p.extension().is_none() && !clean_ext.is_empty() {
                p.set_extension(clean_ext);
            }
            reject_source_overwrite(src, &p)?;
            if let Some(parent) = p.parent() {
                if !parent.as_os_str().is_empty() {
                    std::fs::create_dir_all(parent).map_err(|e| format!("cannot create output folder: {e}"))?;
                }
            }
            return Ok(p);
        }
    }
    let out = unique_file(dir, stem, suffix, ext);
    reject_source_overwrite(src, &out)?;
    Ok(out)
}

fn unique_file(dir: &Path, stem: &str, suffix: &str, ext: &str) -> PathBuf {
    let mut n = 1;
    loop {
        let name = if n == 1 {
            format!("{stem}{suffix}{ext}")
        } else {
            format!("{stem}{suffix}_{n}{ext}")
        };
        let candidate = dir.join(name);
        if !candidate.exists() {
            return candidate;
        }
        n += 1;
    }
}

fn run_ffmpeg(
    app: &AppHandle,
    job_id: &str,
    ffmpeg: &Path,
    args: &[String],
    total_secs: f64,
    out: &Path,
) -> Result<String, String> {
    emit_progress(app, job_id, 0.0, "0%");
    let mut cmd = Command::new(ffmpeg);
    cmd.args(args)
        .stdin(Stdio::null())
        .stdout(Stdio::piped())
        .stderr(Stdio::piped());
    hide_window(&mut cmd);
    let mut child = cmd
        .spawn()
        .map_err(|e| format!("cannot start ffmpeg: {e}"))?;
    let pid = child.id();
    if let Ok(mut map) = jobs().lock() {
        map.insert(job_id.to_string(), pid);
    }
    let stdout = child.stdout.take();
    let stderr = child.stderr.take();
    let app_out = app.clone();
    let job_out = job_id.to_string();
    let out_thread = std::thread::spawn(move || {
        if let Some(out) = stdout {
            let mut speed = 0.0f64;
            let mut secs = 0.0f64;
            for line in BufReader::new(out).lines().flatten() {
                let line = line.trim();
                if let Some(v) = line.strip_prefix("speed=") {
                    let v = v.trim().trim_end_matches('x');
                    if let Ok(s) = v.parse::<f64>() {
                        if s > 0.0 {
                            speed = s;
                        }
                    }
                    continue;
                }
                if let Some(v) = line
                    .strip_prefix("out_time_us=")
                    .or_else(|| line.strip_prefix("out_time_ms="))
                {
                    if let Ok(us) = v.trim().parse::<f64>() {
                        secs = us / 1_000_000.0;
                        let pct = if total_secs > 0.0 {
                            (secs / total_secs * 100.0).min(99.0)
                        } else {
                            0.0
                        };
                        let eta = if speed > 0.0 && total_secs > secs {
                            Some((total_secs - secs) / speed)
                        } else {
                            None
                        };
                        emit_progress_full(
                            &app_out,
                            &job_out,
                            pct,
                            &format!("{pct:.0}%"),
                            "encode",
                            eta,
                        );
                    }
                }
            }
        }
    });
    let err_thread = std::thread::spawn(move || {
        let mut lines: Vec<String> = Vec::new();
        if let Some(err) = stderr {
            for line in BufReader::new(err).lines().flatten() {
                if line.trim().is_empty() {
                    continue;
                }
                lines.push(line);
                if lines.len() > 40 {
                    lines.remove(0);
                }
            }
        }
        lines
    });
    let status = child.wait().map_err(|e| format!("ffmpeg wait failed: {e}"))?;
    let _ = out_thread.join();
    let err_lines = err_thread.join().unwrap_or_default();
    if let Ok(mut map) = jobs().lock() {
        map.remove(job_id);
    }
    if !status.success() {
        let cancelled = was_cancelled(job_id);
        let _ = std::fs::remove_file(out);
        if cancelled {
            return Err("cancelled".to_string());
        }
        let detail = err_lines.join("\n");
        if detail.trim().is_empty() {
            return Err("ffmpeg failed".to_string());
        }
        return Err(detail);
    }
    let _ = was_cancelled(job_id);
    emit_progress(app, job_id, 100.0, "100%");
    Ok(out.to_string_lossy().to_string())
}

fn run_whisper(
    app: &AppHandle,
    job_id: &str,
    exe: &Path,
    args: &[String],
) -> Result<(), String> {
    let mut cmd = Command::new(exe);
    cmd.args(args)
        .stdin(Stdio::null())
        .stdout(Stdio::piped())
        .stderr(Stdio::piped());
    hide_window(&mut cmd);
    let mut child = cmd.spawn().map_err(|e| format!("cannot start whisper: {e}"))?;
    let pid = child.id();
    if let Ok(mut map) = jobs().lock() {
        map.insert(job_id.to_string(), pid);
    }
    let stdout = child.stdout.take();
    let stderr = child.stderr.take();
    let app_p = app.clone();
    let job_p = job_id.to_string();
    let out_thread = std::thread::spawn(move || {
        if let Some(out) = stdout {
            for _ in BufReader::new(out).lines().flatten() {}
        }
    });
    let err_thread = std::thread::spawn(move || {
        let mut lines: Vec<String> = Vec::new();
        if let Some(err) = stderr {
            for line in BufReader::new(err).lines().flatten() {
                if line.trim().is_empty() {
                    continue;
                }
                if let Some(idx) = line.find("progress =") {
                    let rest = line[idx + "progress =".len()..].trim();
                    let token: String = rest.chars().take_while(|c| c.is_ascii_digit() || *c == '.' || *c == '%').collect();
                    if let Ok(v) = token.trim_end_matches('%').parse::<f64>() {
                        emit_progress(&app_p, &job_p, v, &format!("{v:.0}%"));
                    }
                }
                lines.push(line);
                if lines.len() > 30 {
                    lines.remove(0);
                }
            }
        }
        lines
    });
    let status = child.wait().map_err(|e| format!("whisper wait failed: {e}"))?;
    let _ = out_thread.join();
    let err_lines = err_thread.join().unwrap_or_default();
    if let Ok(mut map) = jobs().lock() {
        map.remove(job_id);
    }
    if !status.success() {
        let detail = err_lines.join("\n");
        return Err(if detail.trim().is_empty() { "whisper failed".to_string() } else { detail });
    }
    Ok(())
}

fn check_source(path: &str) -> Result<PathBuf, String> {
    let p = PathBuf::from(path);
    if !p.is_file() {
        return Err(format!("file does not exist: {path}"));
    }
    Ok(p)
}

/// Lossless stream copy cut, or a precise re-encode when lossless is false.
#[tauri::command]
pub async fn tool_trim(
    app: AppHandle,
    path: String,
    start: f64,
    end: f64,
    lossless: bool,
    out_path: Option<String>,
    job_id: String,
) -> Result<String, String> {
    offload("trim", move || {
        tool_trim_blocking(app, path, start, end, lossless, out_path, job_id)
    })
    .await
}

fn tool_trim_blocking(
    app: AppHandle,
    path: String,
    start: f64,
    end: f64,
    lossless: bool,
    out_path: Option<String>,
    job_id: String,
) -> Result<String, String> {
    let src = check_source(&path)?;
    let ffmpeg = resolve_ffmpeg(&app)?;
    let start = start.max(0.0);
    if !(end > start) {
        return Err("the end time must be after the start time".into());
    }
    let (dir, stem) = stem_and_parent(&src);
    let out = output_path(&src, out_path, &dir, &stem, "_cut", if lossless { ".mkv" } else { ".mp4" })?;
    let mut args: Vec<String> = vec![
        "-hide_banner".into(), "-y".into(), "-loglevel".into(), "error".into(),
        "-progress".into(), "pipe:1".into(), "-nostats".into(),
        "-ss".into(), format!("{start:.3}"),
        "-i".into(), path.clone(),
        "-t".into(), format!("{:.3}", end - start),
    ];
    if lossless {
        args.extend(["-map".into(), "0".into(), "-c".into(), "copy".into(), "-avoid_negative_ts".into(), "make_zero".into()]);
    } else {
        args.extend(["-c:v".into(), "libx264".into(), "-preset".into(), "medium".into(), "-crf".into(), "20".into(), "-c:a".into(), "aac".into(), "-b:a".into(), "192k".into(), "-movflags".into(), "+faststart".into()]);
    }
    args.push(out.to_string_lossy().to_string());
    run_ffmpeg(&app, &job_id, &ffmpeg, &args, end - start, &out)
}

fn run_ffmpeg_quiet(
    _app: &AppHandle,
    job_id: &str,
    ffmpeg: &Path,
    args: &[String],
) -> Result<(), String> {
    let mut cmd = Command::new(ffmpeg);
    cmd.args(args)
        .stdin(Stdio::null())
        .stdout(Stdio::null())
        .stderr(Stdio::piped());
    hide_window(&mut cmd);
    let mut child = cmd
        .spawn()
        .map_err(|e| format!("cannot start ffmpeg: {e}"))?;
    let pid = child.id();
    if let Ok(mut map) = jobs().lock() {
        map.insert(job_id.to_string(), pid);
    }
    let stderr = child.stderr.take();
    let err_thread = std::thread::spawn(move || {
        let mut lines: Vec<String> = Vec::new();
        if let Some(err) = stderr {
            for line in BufReader::new(err).lines().flatten() {
                if line.trim().is_empty() {
                    continue;
                }
                lines.push(line);
                if lines.len() > 30 {
                    lines.remove(0);
                }
            }
        }
        lines
    });
    let status = child.wait().map_err(|e| format!("ffmpeg wait failed: {e}"))?;
    let err_lines = err_thread.join().unwrap_or_default();
    if let Ok(mut map) = jobs().lock() {
        map.remove(job_id);
    }
    if !status.success() {
        let cancelled = was_cancelled(job_id);
        if cancelled {
            return Err("cancelled".to_string());
        }
        let detail = err_lines.join("\n");
        if detail.trim().is_empty() {
            return Err("ffmpeg failed".to_string());
        }
        return Err(detail);
    }
    let _ = was_cancelled(job_id);
    Ok(())
}

/// Silent looping GIF from a short clip, two-pass palette for clean colours.
#[tauri::command]
pub async fn tool_gif(
    app: AppHandle,
    path: String,
    start: f64,
    length: f64,
    width: u32,
    fps: u32,
    out_path: Option<String>,
    job_id: String,
) -> Result<String, String> {
    offload("gif", move || {
        tool_gif_blocking(app, path, start, length, width, fps, out_path, job_id)
    })
    .await
}

fn tool_gif_blocking(
    app: AppHandle,
    path: String,
    start: f64,
    length: f64,
    width: u32,
    fps: u32,
    out_path: Option<String>,
    job_id: String,
) -> Result<String, String> {
    let src = check_source(&path)?;
    let ffmpeg = resolve_ffmpeg(&app)?;
    let start = if start.is_finite() { start.max(0.0) } else { return Err("invalid GIF start time".into()); };
    if !length.is_finite() || !(0.5..=20.0).contains(&length) {
        return Err("GIF clip length must be between 0.5 and 20 seconds".into());
    }
    let width = width.clamp(160, 800);
    let fps = fps.clamp(5, 30);
    let (dir, stem) = stem_and_parent(&src);
    let out = output_path(&src, out_path, &dir, &stem, "_gif", ".gif")?;
    let safe_job: String = job_id
        .chars()
        .map(|c| if c.is_ascii_alphanumeric() || c == '_' { c } else { '_' })
        .collect();
    let palette = std::env::temp_dir().join(format!("reyna-gif-{}-{}.png", std::process::id(), safe_job));
    emit_progress(&app, &job_id, 0.0, "0%");
    let palette_chain = format!(
        "fps={fps},scale=w='min({width},iw)':h=-2:flags=lanczos,palettegen=stats_mode=diff"
    );
    let args1: Vec<String> = vec![
        "-hide_banner".into(), "-y".into(), "-loglevel".into(), "error".into(), "-nostats".into(),
        "-ss".into(), format!("{start:.3}"),
        "-t".into(), format!("{length:.3}"),
        "-i".into(), path.clone(),
        "-vf".into(), palette_chain,
        "-an".into(), "-frames:v".into(), "1".into(), "-update".into(), "1".into(),
        palette.to_string_lossy().to_string(),
    ];
    let result = (|| -> Result<String, String> {
        run_ffmpeg_quiet(&app, &job_id, &ffmpeg, &args1)?;
        let filter = format!(
            "[0:v]fps={fps},scale=w='min({width},iw)':h=-2:flags=lanczos[x];[x][1:v]paletteuse=dither=sierra2_4a:diff_mode=rectangle"
        );
        let args2: Vec<String> = vec![
            "-hide_banner".into(), "-y".into(), "-loglevel".into(), "error".into(),
            "-progress".into(), "pipe:1".into(), "-nostats".into(),
            "-ss".into(), format!("{start:.3}"),
            "-t".into(), format!("{length:.3}"),
            "-i".into(), path.clone(),
            "-i".into(), palette.to_string_lossy().to_string(),
            "-lavfi".into(), filter,
            "-an".into(), "-loop".into(), "0".into(),
            out.to_string_lossy().to_string(),
        ];
        run_ffmpeg(&app, &job_id, &ffmpeg, &args2, length, &out)
    })();
    let _ = std::fs::remove_file(&palette);
    if result.is_err() {
        let _ = std::fs::remove_file(&out);
    }
    result
}

#[tauri::command]
pub async fn tool_mp3(
    app: AppHandle,
    path: String,
    quality: String,
    duration: Option<f64>,
    out_path: Option<String>,
    job_id: String,
) -> Result<String, String> {
    offload("mp3", move || {
        tool_mp3_blocking(app, path, quality, duration, out_path, job_id)
    })
    .await
}

fn tool_mp3_blocking(
    app: AppHandle,
    path: String,
    quality: String,
    duration: Option<f64>,
    out_path: Option<String>,
    job_id: String,
) -> Result<String, String> {
    let src = check_source(&path)?;
    let ffmpeg = resolve_ffmpeg(&app)?;
    let (dir, stem) = stem_and_parent(&src);
    let out = output_path(&src, out_path, &dir, &stem, "", ".mp3")?;
    let mut args: Vec<String> = vec![
        "-hide_banner".into(), "-y".into(), "-loglevel".into(), "error".into(),
        "-progress".into(), "pipe:1".into(), "-nostats".into(),
        "-i".into(), path.clone(),
        "-vn".into(), "-c:a".into(), "libmp3lame".into(),
    ];
    match quality.as_str() {
        "v0" => args.extend(["-q:a".into(), "0".into()]),
        "320" => args.extend(["-b:a".into(), "320k".into()]),
        "128" => args.extend(["-b:a".into(), "128k".into()]),
        _ => args.extend(["-b:a".into(), "192k".into()]),
    }
    args.push(out.to_string_lossy().to_string());
    run_ffmpeg(&app, &job_id, &ffmpeg, &args, duration.unwrap_or(0.0), &out)
}

fn parse_download_percent(line: &str) -> Option<f64> {
    let p = line.find('%')?;
    let head = &line[..p];
    let tok = head.split_whitespace().last()?;
    tok.parse::<f64>().ok()
}

fn run_ytdlp_download(
    app: &AppHandle,
    job_id: &str,
    exe: &Path,
    args: &[String],
) -> Result<(), String> {
    emit_progress(app, job_id, 0.0, "0%");
    let mut cmd = Command::new(exe);
    cmd.args(args)
        .stdin(Stdio::null())
        .stdout(Stdio::piped())
        .stderr(Stdio::piped());
    hide_window(&mut cmd);
    let mut child = cmd
        .spawn()
        .map_err(|e| format!("cannot start yt-dlp: {e}"))?;
    let pid = child.id();
    if let Ok(mut map) = jobs().lock() {
        map.insert(job_id.to_string(), pid);
    }
    let stdout = child.stdout.take();
    let stderr = child.stderr.take();
    let app_out = app.clone();
    let job_out = job_id.to_string();
    let out_thread = std::thread::spawn(move || {
        if let Some(out) = stdout {
            for line in BufReader::new(out).lines().flatten() {
                if line.contains("[download]") {
                    if let Some(pct) = parse_download_percent(&line) {
                        let pct = pct.min(99.0);
                        let eta = parse_download_eta(&line);
                        emit_progress_full(
                            &app_out,
                            &job_out,
                            pct,
                            &format!("{pct:.0}%"),
                            "download",
                            eta,
                        );
                    }
                }
            }
        }
    });
    let err_thread = std::thread::spawn(move || {
        let mut lines: Vec<String> = Vec::new();
        if let Some(err) = stderr {
            for line in BufReader::new(err).lines().flatten() {
                if line.trim().is_empty() {
                    continue;
                }
                lines.push(line);
                if lines.len() > 40 {
                    lines.remove(0);
                }
            }
        }
        lines
    });
    let status = child
        .wait()
        .map_err(|e| format!("yt-dlp wait failed: {e}"))?;
    let _ = out_thread.join();
    let err_lines = err_thread.join().unwrap_or_default();
    if let Ok(mut map) = jobs().lock() {
        map.remove(job_id);
    }
    if !status.success() {
        let cancelled = was_cancelled(job_id);
        if cancelled {
            return Err("cancelled".to_string());
        }
        let detail = err_lines.join("\n");
        return Err(if detail.trim().is_empty() {
            "yt-dlp failed".to_string()
        } else {
            detail
        });
    }
    let _ = was_cancelled(job_id);
    Ok(())
}

fn parse_download_eta(line: &str) -> Option<f64> {
    let idx = line.find("ETA ")?;
    let tok = line[idx + 4..].split_whitespace().next()?;
    if tok.eq_ignore_ascii_case("unknown") {
        return None;
    }
    let parts: Vec<&str> = tok.split(':').collect();
    let mut secs = 0.0f64;
    for p in parts {
        let v: f64 = p.parse().ok()?;
        secs = secs * 60.0 + v;
    }
    if secs > 0.0 {
        Some(secs)
    } else {
        None
    }
}

fn find_temp_output(dir: &Path) -> Option<PathBuf> {
    let entries = std::fs::read_dir(dir).ok()?;
    let mut best: Option<(u64, PathBuf)> = None;
    for entry in entries.flatten() {
        let p = entry.path();
        if !p.is_file() {
            continue;
        }
        if let Some(name) = p.file_name().and_then(|n| n.to_str()) {
            if name.ends_with(".part") || name.starts_with('.') {
                continue;
            }
        }
        let len = entry.metadata().map(|m| m.len()).unwrap_or(0);
        if best.as_ref().map(|(l, _)| len > *l).unwrap_or(true) {
            best = Some((len, p));
        }
    }
    best.map(|(_, p)| p)
}

#[tauri::command]
pub async fn tool_youtube_download(
    app: AppHandle,
    url: String,
    mode: String,
    height: Option<u32>,
    bitrate: Option<String>,
    duration: Option<f64>,
    out_path: Option<String>,
    native_h264: Option<bool>,
    job_id: String,
    section_start: Option<f64>,
    section_end: Option<f64>,
) -> Result<String, String> {
    offload("youtube_download", move || {
        tool_youtube_download_blocking(
            app,
            url,
            mode,
            height,
            bitrate,
            duration,
            out_path,
            native_h264,
            job_id,
            section_start,
            section_end,
        )
    })
    .await
}

fn ytdlp_time_arg(sec: f64) -> String {
    let total = sec.max(0.0).round() as u64;
    format!("{}:{:02}:{:02}", total / 3600, (total % 3600) / 60, total % 60)
}

fn tool_youtube_download_blocking(
    app: AppHandle,
    url: String,
    mode: String,
    height: Option<u32>,
    bitrate: Option<String>,
    duration: Option<f64>,
    out_path: Option<String>,
    native_h264: Option<bool>,
    job_id: String,
    section_start: Option<f64>,
    section_end: Option<f64>,
) -> Result<String, String> {
    let url = url.trim().to_string();
    if !(url.starts_with("http://") || url.starts_with("https://")) {
        return Err("invalid URL".into());
    }
    let raw_out = out_path.unwrap_or_default();
    if raw_out.trim().is_empty() {
        return Err("missing output path".into());
    }
    let out = PathBuf::from(raw_out.trim());
    if let Some(parent) = out.parent() {
        if !parent.as_os_str().is_empty() {
            std::fs::create_dir_all(parent)
                .map_err(|e| format!("cannot create output folder: {e}"))?;
        }
    }
    let ytdlp = resolve_ytdlp(&app).ok_or_else(|| "yt-dlp not found".to_string())?;
    let ffmpeg = resolve_ffmpeg(&app)?;
    let ffmpeg_s = ffmpeg.to_string_lossy().to_string();
    let out_s = out.to_string_lossy().to_string();
    let section_arg = match (section_start, section_end) {
        (Some(a), Some(b)) if a.is_finite() && b.is_finite() && a >= 0.0 && b > a + 0.5 => {
            Some(format!("*{}-{}", ytdlp_time_arg(a), ytdlp_time_arg(b)))
        }
        _ => None,
    };
    match mode.as_str() {
        "mp3" => {
            let br = match bitrate.as_deref() {
                Some("128") => "128K",
                Some("192") => "192K",
                _ => "320K",
            };
            let base = out.with_extension("");
            let template = format!("{}.%(ext)s", base.to_string_lossy());
            let mut args: Vec<String> = vec![
                "--no-playlist".into(),
                "--no-warnings".into(),
                "--newline".into(),
                "-x".into(),
                "--audio-format".into(),
                "mp3".into(),
                "--audio-quality".into(),
                br.into(),
                "--ffmpeg-location".into(),
                ffmpeg_s,
            ];
            if let Some(sec) = &section_arg {
                args.push("-f".into());
                args.push("bestaudio[ext=m4a]/bestaudio".into());
                args.push("--download-sections".into());
                args.push(sec.clone());
            }
            args.push("-o".into());
            args.push(template);
            args.push(url);
            let base_name = base
                .file_name()
                .and_then(|n| n.to_str())
                .unwrap_or("")
                .to_string();
            let parent_dir = out.parent().map(Path::to_path_buf);
            let before: HashSet<String> = match &parent_dir {
                Some(d) => std::fs::read_dir(d)
                    .map(|rd| {
                        rd.flatten()
                            .filter_map(|e| e.file_name().into_string().ok())
                            .collect()
                    })
                    .unwrap_or_default(),
                None => HashSet::new(),
            };
            if let Err(err) = run_ytdlp_download(&app, &job_id, &ytdlp, &args) {
                if let Some(d) = &parent_dir {
                    if let Ok(rd) = std::fs::read_dir(d) {
                        for e in rd.flatten() {
                            let p = e.path();
                            if !p.is_file() {
                                continue;
                            }
                            if let Some(n) = p.file_name().and_then(|x| x.to_str()) {
                                if n.starts_with(&base_name) && !before.contains(n) {
                                    let _ = std::fs::remove_file(&p);
                                }
                            }
                        }
                    }
                }
                return Err(if err == "cancelled" { err } else { format!("download|{err}") });
            }
            let final_mp3 = out.with_extension("mp3");
            if !final_mp3.is_file() {
                return Err("download|yt-dlp finished without an MP3 file".into());
            }
            emit_progress(&app, &job_id, 100.0, "100%");
            Ok(final_mp3.to_string_lossy().to_string())
        }
        "mp4" | "mp4h264" | "mkv" => {
            let h = height.unwrap_or(0).min(4320);
            let want_native = mode == "mp4h264" && native_h264.unwrap_or(false);
            let selector = if want_native {
                if h > 0 {
                    format!("bestvideo[height<=?{h}][vcodec^=avc1]+bestaudio[acodec^=mp4a]/bestvideo[height<=?{h}][vcodec^=avc1]+bestaudio/best[height<=?{h}][vcodec^=avc1]")
                } else {
                    "bestvideo[vcodec^=avc1]+bestaudio[acodec^=mp4a]/bestvideo[vcodec^=avc1]+bestaudio/best[vcodec^=avc1]".to_string()
                }
            } else if h > 0 {
                format!("bestvideo[height<=?{h}]+bestaudio/best[height<=?{h}]/best")
            } else {
                "bestvideo+bestaudio/best".to_string()
            };
            let tag: String = job_id
                .chars()
                .map(|c| if c.is_ascii_alphanumeric() { c } else { '_' })
                .collect();
            let tmp_dir = std::env::temp_dir()
                .join(format!("reyna-ytdl-{}-{}", std::process::id(), tag));
            let _ = std::fs::remove_dir_all(&tmp_dir);
            std::fs::create_dir_all(&tmp_dir)
                .map_err(|e| format!("cannot create temp folder: {e}"))?;
            let template = tmp_dir.join("source.%(ext)s").to_string_lossy().to_string();
            let merge = if mode == "mkv" || (mode == "mp4h264" && !want_native) { "mkv" } else { "mp4" };
            let mut args: Vec<String> = vec![
                "--no-playlist".into(),
                "--no-warnings".into(),
                "--newline".into(),
                "-f".into(),
                selector,
                "--merge-output-format".into(),
                merge.into(),
                "--ffmpeg-location".into(),
                ffmpeg_s,
            ];
            if let Some(sec) = &section_arg {
                args.push("--download-sections".into());
                args.push(sec.clone());
            }
            args.push("-o".into());
            args.push(template);
            args.push(url);
            if let Err(err) = run_ytdlp_download(&app, &job_id, &ytdlp, &args) {
                let _ = std::fs::remove_dir_all(&tmp_dir);
                return Err(if err == "cancelled" { err } else { format!("download|{err}") });
            }
            let src = match find_temp_output(&tmp_dir) {
                Some(p) => p,
                None => {
                    let _ = std::fs::remove_dir_all(&tmp_dir);
                    return Err("yt-dlp finished without a media file".into());
                }
            };
            if mode == "mp4h264" && !want_native {
                let fargs: Vec<String> = vec![
                    "-hide_banner".into(),
                    "-y".into(),
                    "-loglevel".into(),
                    "error".into(),
                    "-progress".into(),
                    "pipe:1".into(),
                    "-nostats".into(),
                    "-i".into(),
                    src.to_string_lossy().to_string(),
                    "-c:v".into(),
                    "libx264".into(),
                    "-preset".into(),
                    "medium".into(),
                    "-crf".into(),
                    "20".into(),
                    "-c:a".into(),
                    "aac".into(),
                    "-b:a".into(),
                    "192k".into(),
                    "-movflags".into(),
                    "+faststart".into(),
                    out_s.clone(),
                ];
                let res = run_ffmpeg(&app, &job_id, &ffmpeg, &fargs, duration.unwrap_or(0.0), &out);
                let _ = std::fs::remove_dir_all(&tmp_dir);
                res.map_err(|e| if e == "cancelled" { e } else { format!("encode|{e}") })?;
                return Ok(out_s);
            }
            let moved = if std::fs::rename(&src, &out).is_ok() {
                Ok(())
            } else {
                match std::fs::copy(&src, &out) {
                    Ok(_) => {
                        let _ = std::fs::remove_file(&src);
                        Ok(())
                    }
                    Err(e) => Err(e),
                }
            };
            let _ = std::fs::remove_dir_all(&tmp_dir);
            match moved {
                Ok(()) => {
                    emit_progress(&app, &job_id, 100.0, "100%");
                    Ok(out_s)
                }
                Err(e) => Err(format!("cannot save download: {e}")),
            }
        }
        _ => Err("unknown download mode".into()),
    }
}

fn find_file_recursive(dir: &Path, name: &str, depth: u32) -> Option<PathBuf> {
    if depth > 3 || !dir.is_dir() {
        return None;
    }
    if let Ok(entries) = std::fs::read_dir(dir) {
        for entry in entries.flatten() {
            let p = entry.path();
            if p.is_file() && p.file_name().and_then(|n| n.to_str()) == Some(name) {
                return Some(p);
            }
            if p.is_dir() {
                if let Some(found) = find_file_recursive(&p, name, depth + 1) {
                    return Some(found);
                }
            }
        }
    }
    None
}

fn tools_base() -> PathBuf {
    let local = std::env::var("LOCALAPPDATA").unwrap_or_else(|_| std::env::temp_dir().to_string_lossy().to_string());
    PathBuf::from(local).join("Reyna").join("tools").join("whisper")
}

fn run_curl_download(app: &AppHandle, job_id: &str, url: &str, dest: &Path, label: &str) -> Result<(), String> {
    emit_progress(app, job_id, 0.0, label);
    let mut cmd = Command::new("curl.exe");
    cmd.args(["-sL", "--fail", "--retry", "2", "--max-time", "3600", "-o"])
        .arg(dest)
        .arg(url)
        .stdin(Stdio::null())
        .stdout(Stdio::null())
        .stderr(Stdio::null());
    hide_window(&mut cmd);
    let status = cmd.status().map_err(|e| format!("cannot run curl: {e}"))?;
    if !status.success() {
        let _ = std::fs::remove_file(dest);
        return Err(format!("download failed: {url}"));
    }
    Ok(())
}

fn ensure_whisper(app: &AppHandle, job_id: &str) -> Result<PathBuf, String> {
    let base = tools_base();
    if let Some(found) = find_file_recursive(&base, "whisper-cli.exe", 0) {
        return Ok(found);
    }
    std::fs::create_dir_all(&base).map_err(|e| format!("cannot create tools folder: {e}"))?;
    let zip = base.join("whisper-bin-x64.zip");
    run_curl_download(
        app,
        job_id,
        "https://github.com/ggml-org/whisper.cpp/releases/download/b5907/whisper-bin-x64.zip",
        &zip,
        "whisper engine",
    )?;
    let mut tar = Command::new("tar.exe");
    tar.arg("-xf").arg(&zip).arg("-C").arg(&base);
    hide_window(&mut tar);
    let status = tar.status().map_err(|e| format!("cannot extract whisper engine: {e}"))?;
    let _ = std::fs::remove_file(&zip);
    if !status.success() {
        return Err("cannot extract whisper engine".into());
    }
    find_file_recursive(&base, "whisper-cli.exe", 0).ok_or_else(|| "whisper-cli.exe was not found after extraction".to_string())
}

fn ensure_model(app: &AppHandle, job_id: &str, model: &str) -> Result<PathBuf, String> {
    let base = tools_base().join("models");
    std::fs::create_dir_all(&base).map_err(|e| format!("cannot create model folder: {e}"))?;
    let name = format!("ggml-{model}.bin");
    let dest = base.join(&name);
    if dest.is_file() && std::fs::metadata(&dest).map(|m| m.len() > 1_000_000).unwrap_or(false) {
        return Ok(dest);
    }
    let tmp = base.join(format!("{name}.part"));
    let url = format!("https://huggingface.co/ggerganov/whisper.cpp/resolve/main/{name}");
    run_curl_download(app, job_id, &url, &tmp, &format!("model {model}"))?;
    std::fs::rename(&tmp, &dest).map_err(|e| format!("cannot save model: {e}"))?;
    Ok(dest)
}

#[tauri::command]
pub async fn tool_transcribe(
    app: AppHandle,
    path: String,
    language: String,
    model: String,
    out_path: Option<String>,
    job_id: String,
) -> Result<String, String> {
    offload("transcribe", move || {
        tool_transcribe_blocking(app, path, language, model, out_path, job_id)
    })
    .await
}

fn tool_transcribe_blocking(
    app: AppHandle,
    path: String,
    language: String,
    model: String,
    out_path: Option<String>,
    job_id: String,
) -> Result<String, String> {
    let src = check_source(&path)?;
    let ffmpeg = resolve_ffmpeg(&app)?;
    let (dir, stem) = stem_and_parent(&src);
    let lang_code = match language.as_str() {
        "uk" | "en" | "pl" | "de" | "fr" | "es" | "it" | "pt" | "nl" | "tr" | "ar" | "ja" | "ko" | "zh" => {
            language.as_str()
        }
        _ => "auto",
    };
    let suffix = if lang_code == "auto" {
        "_transcript".to_string()
    } else {
        format!("_{lang_code}")
    };
    let base_out = match out_path.filter(|p| !p.trim().is_empty()) {
        Some(raw) => {
            let p = PathBuf::from(raw.trim());
            let parent = p.parent().map(|x| x.to_path_buf()).unwrap_or_else(|| dir.clone());
            let name = p.file_stem().map(|x| x.to_string_lossy().to_string()).unwrap_or_else(|| format!("{stem}{suffix}"));
            parent.join(name)
        }
        None => unique_file(&dir, &stem, &suffix, ""),
    };
    reject_transcript_overwrite(&src, &base_out)?;
    let whisper = ensure_whisper(&app, &job_id)?;
    let model = if model == "small" { "small" } else { "base" };
    let model_path = ensure_model(&app, &job_id, model)?;
    let wav = std::env::temp_dir().join(format!("reyna-whisper-{}-{}.wav", std::process::id(), job_id.replace(|c: char| !c.is_ascii_alphanumeric(), "_")));
    let args: Vec<String> = vec![
        "-hide_banner".into(), "-y".into(), "-loglevel".into(), "error".into(),
        "-i".into(), path.clone(), "-vn".into(), "-ac".into(), "1".into(), "-ar".into(), "16000".into(),
        "-c:a".into(), "pcm_s16le".into(), wav.to_string_lossy().to_string(),
    ];
    run_ffmpeg(&app, &job_id, &ffmpeg, &args, 0.0, &wav)?;
    if let Some(parent) = base_out.parent() {
        if !parent.as_os_str().is_empty() { let _ = std::fs::create_dir_all(parent); }
    }
    let out_base = base_out.to_string_lossy().to_string();
    let lang = lang_code;
    let wargs: Vec<String> = vec![
        "-m".into(), model_path.to_string_lossy().to_string(),
        "-f".into(), wav.to_string_lossy().to_string(),
        "-l".into(), lang.into(),
        "-otxt".into(), "-osrt".into(),
        "-of".into(), out_base.clone(),
        "-pp".into(),
    ];
    let res = run_whisper(&app, &job_id, &whisper, &wargs);
    let _ = std::fs::remove_file(&wav);
    res?;
    let srt = PathBuf::from(format!("{out_base}.srt"));
    if !srt.is_file() {
        return Err("whisper finished without an SRT file".into());
    }
    emit_progress(&app, &job_id, 100.0, "100%");
    Ok(srt.to_string_lossy().to_string())
}

/// Default folder for stream recordings: %USERPROFILE%\Videos\Reyna Recordings.
pub fn default_recordings_dir() -> String {
    match std::env::var("USERPROFILE") {
        Ok(profile) if !profile.is_empty() => Path::new(&profile)
            .join("Videos")
            .join("Reyna Recordings")
            .to_string_lossy()
            .into_owned(),
        _ => "Videos\\Reyna Recordings".to_string(),
    }
}

/// Default folder for YouTube downloads: %USERPROFILE%\Downloads\Reyna.
pub fn default_downloads_dir() -> String {
    match std::env::var("USERPROFILE") {
        Ok(profile) if !profile.is_empty() => Path::new(&profile)
            .join("Downloads")
            .join("Reyna")
            .to_string_lossy()
            .into_owned(),
        _ => "Downloads\\Reyna".to_string(),
    }
}

/// Output path inside the recordings folder for mpv stream-record.
#[tauri::command(async)]
pub fn recording_path(stem: String, dir: Option<String>) -> Result<String, String> {
    let dir = match dir.map(|d| d.trim().to_string()).filter(|d| !d.is_empty()) {
        Some(d) => PathBuf::from(d),
        None => PathBuf::from(default_recordings_dir()),
    };
    std::fs::create_dir_all(&dir).map_err(|e| format!("cannot create recordings folder: {e}"))?;
    let clean: String = stem
        .chars()
        .map(|c| if c.is_control() || "<>:\"/\\|?*".contains(c) { '_' } else { c })
        .collect();
    let clean = clean.trim().trim_matches('.').to_string();
    let clean = if clean.is_empty() { "stream".to_string() } else { clean.chars().take(80).collect() };
    let out = unique_file(&dir, &clean, "_record", ".mp4");
    Ok(out.to_string_lossy().to_string())
}

fn iso_utc_from_secs(secs: u64) -> String {
    let days = (secs / 86_400) as i64;
    let rem = (secs % 86_400) as u64;
    let hour = rem / 3_600;
    let minute = (rem % 3_600) / 60;
    let second = rem % 60;
    let z = days + 719_468;
    let era = if z >= 0 { z } else { z - 146_096 } / 146_097;
    let doe = z - era * 146_097;
    let yoe = (doe - doe / 1_460 + doe / 36_524 - doe / 146_096) / 365;
    let mut year = yoe + era * 400;
    let doy = doe - (365 * yoe + yoe / 4 - yoe / 100);
    let mp = (5 * doy + 2) / 153;
    let day = doy - (153 * mp + 2) / 5 + 1;
    let month = if mp < 10 { mp + 3 } else { mp - 9 };
    if month <= 2 {
        year += 1;
    }
    format!("{year:04}-{month:02}-{day:02}T{hour:02}:{minute:02}:{second:02}.000000Z")
}

fn iso_utc_now() -> String {
    let secs = SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .map(|d| d.as_secs())
        .unwrap_or(0);
    iso_utc_from_secs(secs)
}

/// Copy source metadata into a finished MP4 recording. Streams are copied
/// without re-encoding; date fields become the recording time and comment is
/// dropped. The temp file replaces the original on success.
#[tauri::command(async)]
pub async fn finalize_recording(
    app: AppHandle,
    recording: String,
    original: Option<String>,
) -> Result<String, String> {
    offload("recording metadata", move || -> Result<String, String> {
        let rec = PathBuf::from(&recording);
        if !rec.is_file() {
            return Err(format!("recording file does not exist: {recording}"));
        }
        let orig = original
            .as_deref()
            .map(PathBuf::from)
            .filter(|p| p.is_file());
        let Some(orig) = orig else {
            return Ok(recording);
        };
        let ffmpeg = resolve_ffmpeg(&app)?;
        let parent = rec
            .parent()
            .map(|p| p.to_path_buf())
            .unwrap_or_else(|| PathBuf::from("."));
        let stem = rec
            .file_stem()
            .map(|s| s.to_string_lossy().to_string())
            .unwrap_or_else(|| "recording".to_string());
        let tmp = unique_file(&parent, &stem, "_meta", ".mp4");
        let stamped = iso_utc_now();
        let stamped_day = stamped.get(..10).unwrap_or(&stamped).to_string();
        let mut cmd = Command::new(&ffmpeg);
        cmd.args(["-y", "-hide_banner", "-loglevel", "error", "-i"])
            .arg(&rec)
            .arg("-i")
            .arg(&orig)
            .args([
                "-map",
                "0",
                "-map_metadata",
                "1",
                "-c",
                "copy",
                "-copyinkf",
                "-movflags",
                "+faststart",
                "-metadata",
            ])
            .arg(format!("date={stamped_day}"))
            .arg("-metadata")
            .arg(format!("creation_time={stamped}"))
            .arg("-metadata")
            .arg("comment=")
            .arg(&tmp)
            .stdin(Stdio::null())
            .stdout(Stdio::null())
            .stderr(Stdio::piped());
        hide_window(&mut cmd);
        let out = cmd
            .output()
            .map_err(|e| format!("cannot start ffmpeg: {e}"))?;
        if !out.status.success() {
            let _ = std::fs::remove_file(&tmp);
            let detail = String::from_utf8_lossy(&out.stderr).trim().to_string();
            return Err(if detail.is_empty() {
                "ffmpeg metadata copy failed".to_string()
            } else {
                detail
            });
        }
        let backup = unique_file(&parent, &stem, "_orig", ".mp4");
        std::fs::rename(&rec, &backup).map_err(|e| format!("cannot replace recording: {e}"))?;
        if let Err(e) = std::fs::rename(&tmp, &rec) {
            let _ = std::fs::rename(&backup, &rec);
            let _ = std::fs::remove_file(&tmp);
            return Err(format!("cannot replace recording: {e}"));
        }
        let _ = std::fs::remove_file(&backup);
        Ok(rec.to_string_lossy().to_string())
    })
    .await
}

#[tauri::command]
pub async fn tool_cancel(job_id: String) -> Result<(), String> {
    offload("cancel", move || -> Result<(), String> {
        if let Ok(mut set) = cancelled_jobs().lock() {
            set.insert(job_id.clone());
        }
        let pid = jobs().lock().ok().and_then(|mut map| map.remove(&job_id));
        if let Some(pid) = pid {
            let mut cmd = Command::new("taskkill.exe");
            cmd.args(["/PID", &pid.to_string(), "/T", "/F"]).stdin(Stdio::null()).stdout(Stdio::null()).stderr(Stdio::null());
            hide_window(&mut cmd);
            let _ = cmd.status();
        }
        Ok(())
    })
    .await
}

#[cfg(test)]
mod path_safety_tests {
    use super::*;

    fn scratch_dir(tag: &str) -> PathBuf {
        let dir = std::env::temp_dir().join(format!(
            "reyna-tools-test-{}-{}-{}",
            std::process::id(),
            tag,
            std::time::SystemTime::now()
                .duration_since(std::time::UNIX_EPOCH)
                .map(|d| d.as_nanos())
                .unwrap_or(0)
        ));
        std::fs::create_dir_all(&dir).unwrap();
        dir
    }

    #[test]
    fn output_path_rejects_same_file_with_other_spelling() {
        let dir = scratch_dir("reject");
        let src = dir.join("clip.mp4");
        std::fs::write(&src, b"source").unwrap();

        // Exact source path, and source path without extension (ext gets appended).
        for raw in [src.to_string_lossy().to_string(), dir.join("clip").to_string_lossy().to_string()] {
            let err = output_path(&src, Some(raw), &dir, "clip", "_cut", ".mp4").unwrap_err();
            assert!(err.contains("source"), "unexpected error: {err}");
        }
        #[cfg(windows)]
        {
            let upper = src.to_string_lossy().to_uppercase();
            assert!(output_path(&src, Some(upper), &dir, "clip", "_cut", ".mp4").is_err());
        }
        // Lexical `missing\..` collapse for a not-yet-existing intermediate folder.
        let dotted = dir.join("missing").join("..").join("clip.mp4");
        assert!(output_path(&src, Some(dotted.to_string_lossy().to_string()), &dir, "clip", "_cut", ".mp4").is_err());
        assert_eq!(std::fs::read(&src).unwrap(), b"source");

        let _ = std::fs::remove_dir_all(&dir);
    }

    #[test]
    fn output_path_allows_other_files_in_same_folder() {
        let dir = scratch_dir("allow");
        let src = dir.join("clip.mp4");
        std::fs::write(&src, b"source").unwrap();

        let sibling = dir.join("clip_cut.mkv");
        assert_eq!(
            output_path(&src, Some(sibling.to_string_lossy().to_string()), &dir, "clip", "_cut", ".mkv").unwrap(),
            sibling
        );
        let near_name = dir.join("clip.mp4.bak");
        assert_eq!(
            output_path(&src, Some(near_name.to_string_lossy().to_string()), &dir, "clip", "_compressed", ".mp4").unwrap(),
            near_name
        );
        let child = dir.join("exports").join("clip.mp4");
        assert_eq!(
            output_path(&src, Some(child.to_string_lossy().to_string()), &dir, "clip", "_compressed", ".mp4").unwrap(),
            child
        );
        assert!(src.is_file());

        let _ = std::fs::remove_dir_all(&dir);
    }

    #[test]
    fn transcript_outputs_cannot_replace_source() {
        let dir = scratch_dir("transcribe");
        let srt_src = dir.join("talk.srt");
        let txt_src = dir.join("notes.txt");
        let media_src = dir.join("talk.mp4");
        for p in [&srt_src, &txt_src, &media_src] {
            std::fs::write(p, b"x").unwrap();
        }

        assert!(reject_transcript_overwrite(&srt_src, &dir.join("talk")).is_err());
        assert!(reject_transcript_overwrite(&txt_src, &dir.join("notes")).is_err());
        assert!(reject_transcript_overwrite(&media_src, &dir.join("talk")).is_ok());
        assert!(reject_transcript_overwrite(&srt_src, &dir.join("talk_uk")).is_ok());
        #[cfg(windows)]
        assert!(reject_transcript_overwrite(&srt_src, &dir.join("TALK")).is_err());

        let _ = std::fs::remove_dir_all(&dir);
    }

    #[test]
    fn utc_date_format_matches_known_times() {
        assert_eq!(iso_utc_from_secs(0), "1970-01-01T00:00:00.000000Z");
        assert_eq!(iso_utc_from_secs(1_700_000_000), "2023-11-14T22:13:20.000000Z");
        assert_eq!(iso_utc_from_secs(1_709_164_800), "2024-02-29T00:00:00.000000Z");
    }
}