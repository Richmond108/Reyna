//! Extra tools: lossless trim, compress, MP3 extraction, transcription and the
//! shared FFmpeg / yt-dlp / whisper helpers. Long jobs emit `tool-progress`
//! events with a job id and can be cancelled from the UI.

use std::collections::HashMap;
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
    let _ = app.emit(
        "tool-progress",
        json!({ "jobId": job_id, "percent": percent.round() as i64, "text": text }),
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
        if let Some(arr) = parsed.as_array() {
            for f in arr {
                let vcodec = f.get("vcodec").and_then(|v| v.as_str()).unwrap_or("");
                if vcodec.is_empty() || vcodec == "none" {
                    continue;
                }
                if let Some(h) = f.get("height").and_then(|v| v.as_u64()) {
                    if (YTDL_QUALITY_MIN..=YTDL_QUALITY_MAX).contains(&h) {
                        heights.push(h as u32);
                    }
                }
            }
        }
        heights.sort_unstable_by(|a, b| b.cmp(a));
        heights.dedup();
        if heights.is_empty() {
            return Err("no video qualities found".into());
        }
        let title = meta.get("title").and_then(|v| v.as_str()).unwrap_or("").trim().to_string();
        let duration = meta.get("duration").and_then(|v| v.as_f64()).unwrap_or(0.0);
        let thumbnail = meta.get("thumbnail").and_then(|v| v.as_str()).unwrap_or("").to_string();
        let id = meta.get("id").and_then(|v| v.as_str()).unwrap_or("").to_string();
        Ok(json!({
            "heights": heights,
            "title": title,
            "duration": duration,
            "thumbnail": thumbnail,
            "id": id,
        }))
    })
    .await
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
        wait_stream_urls_ready(&urls, &headers);
        Ok(json!({
            "urls": urls,
            "kinds": kinds,
            "meta": metas,
            "duration": duration,
            "headers": serde_json::Value::Object(headers),
        }))
    })
    .await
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
            for line in BufReader::new(out).lines().flatten() {
                if let Some(v) = line.strip_prefix("out_time_us=").or_else(|| line.strip_prefix("out_time_ms=")) {
                    if let Ok(us) = v.trim().parse::<f64>() {
                        let secs = us / 1_000_000.0;
                        let pct = if total_secs > 0.0 { (secs / total_secs * 100.0).min(99.0) } else { 0.0 };
                        emit_progress(&app_out, &job_out, pct, &format!("{pct:.0}%"));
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
        let detail = err_lines.join("\n");
        if detail.trim().is_empty() {
            return Err("ffmpeg failed".to_string());
        }
        return Err(detail);
    }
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
        let detail = err_lines.join("\n");
        if detail.trim().is_empty() {
            return Err("ffmpeg failed".to_string());
        }
        return Err(detail);
    }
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
pub async fn tool_compress(
    app: AppHandle,
    path: String,
    quality: String,
    fps: Option<u32>,
    duration: Option<f64>,
    out_path: Option<String>,
    job_id: String,
) -> Result<String, String> {
    offload("compress", move || {
        tool_compress_blocking(app, path, quality, fps, duration, out_path, job_id)
    })
    .await
}

fn tool_compress_blocking(
    app: AppHandle,
    path: String,
    quality: String,
    fps: Option<u32>,
    duration: Option<f64>,
    out_path: Option<String>,
    job_id: String,
) -> Result<String, String> {
    let src = check_source(&path)?;
    let ffmpeg = resolve_ffmpeg(&app)?;
    let (dir, stem) = stem_and_parent(&src);
    let out = output_path(&src, out_path, &dir, &stem, "_compressed", ".mp4")?;
    let crf = match quality.as_str() {
        "high" => "18",
        "small" => "28",
        _ => "23",
    };
    let mut args: Vec<String> = vec![
        "-hide_banner".into(), "-y".into(), "-loglevel".into(), "error".into(),
        "-progress".into(), "pipe:1".into(), "-nostats".into(),
        "-i".into(), path.clone(),
        "-c:v".into(), "libx264".into(), "-preset".into(), "medium".into(),
        "-crf".into(), crf.into(),
    ];
    if let Some(rate) = fps.filter(|v| *v > 0) {
        args.extend(["-vf".into(), format!("fps={rate}")]);
    }
    args.extend([
        "-c:a".into(), "aac".into(), "-b:a".into(), "160k".into(),
        "-movflags".into(), "+faststart".into(),
        out.to_string_lossy().to_string(),
    ]);
    run_ffmpeg(&app, &job_id, &ffmpeg, &args, duration.unwrap_or(0.0), &out)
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
    let suffix = match language.as_str() { "uk" => "_uk", "en" => "_en", "pl" => "_pl", _ => "_transcript" };
    let base_out = match out_path.filter(|p| !p.trim().is_empty()) {
        Some(raw) => {
            let p = PathBuf::from(raw.trim());
            let parent = p.parent().map(|x| x.to_path_buf()).unwrap_or_else(|| dir.clone());
            let name = p.file_stem().map(|x| x.to_string_lossy().to_string()).unwrap_or_else(|| format!("{stem}{suffix}"));
            parent.join(name)
        }
        None => unique_file(&dir, &stem, suffix, ""),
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
    let lang = match language.as_str() { "uk" => "uk", "en" => "en", "pl" => "pl", _ => "auto" };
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

/// Output path inside Videos\Reyna Recordings for mpv stream-record.
#[tauri::command(async)]
pub fn recording_path(stem: String) -> Result<String, String> {
    let home = std::env::var("USERPROFILE").map_err(|_| "USERPROFILE is not set".to_string())?;
    let dir = Path::new(&home).join("Videos").join("Reyna Recordings");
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