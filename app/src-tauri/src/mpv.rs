//! mpv sidecar controller: spawns the bundled `mpv.exe` with `--wid=<HWND>`
//! and a per-session JSON IPC named pipe, attaches it to a kill-on-close
//! Windows Job Object, and exposes a small request/response client.
//!
//! The frontend never talks to mpv directly: only the typed Tauri commands in
//! `lib.rs` may send whitelisted JSON IPC commands.

use std::collections::HashMap;
use std::fs::{File, OpenOptions};
use std::io::{BufRead, BufReader, Write};
use std::path::{Path, PathBuf};
use std::process::{Child, Command, Stdio};
use std::sync::atomic::{AtomicU64, Ordering};
use std::sync::{mpsc, Arc, Mutex};
use std::thread;
use std::time::{Duration, Instant, SystemTime, UNIX_EPOCH};

use serde_json::{json, Value};
use tauri::{AppHandle, Emitter, Manager};

#[cfg(windows)]
use std::os::windows::io::AsRawHandle;
#[cfg(windows)]
use std::os::windows::process::CommandExt;

#[cfg(windows)]
use windows_sys::Win32::Foundation::{CloseHandle, HANDLE};
#[cfg(windows)]
use windows_sys::Win32::System::JobObjects::{
    AssignProcessToJobObject, CreateJobObjectW, JobObjectExtendedLimitInformation,
    SetInformationJobObject, JOBOBJECT_EXTENDED_LIMIT_INFORMATION,
    JOB_OBJECT_LIMIT_KILL_ON_JOB_CLOSE,
};

#[cfg(windows)]
const CREATE_NO_WINDOW: u32 = 0x0800_0000;

/// Properties the UI cares about (see docs/research/tech-stack.md §6.1).
pub const OBSERVED_PROPERTIES: &[&str] = &[
    "pause",
    "time-pos",
    "duration",
    "eof-reached",
    "speed",
    "volume",
    "mute",
    "aid",
    "sid",
    "vid",
    "track-list/count",
    "chapter-list/count",
    "chapter-list",
    "metadata",
    "media-title",
    "path",
    "playlist-pos",
    "playlist-count",
    "paused-for-cache",
    "hwdec-current",
    "video-params",
    "dwidth",
    "dheight",
    "video-rotate",
    "current-tracks/audio",
    "current-tracks/sub",
    "current-tracks/video",
];

/// Windows Job Object wrapper with KILL_ON_JOB_CLOSE so mpv never outlives the app.
#[cfg(windows)]
struct JobObject {
    handle: HANDLE,
}

#[cfg(windows)]
unsafe impl Send for JobObject {}
#[cfg(windows)]
unsafe impl Sync for JobObject {}

#[cfg(windows)]
impl JobObject {
    fn new() -> Result<Self, String> {
        unsafe {
            let handle = CreateJobObjectW(std::ptr::null(), std::ptr::null());
            if handle.is_null() {
                return Err("CreateJobObjectW failed".into());
            }
            let job = JobObject { handle };
            let mut info: JOBOBJECT_EXTENDED_LIMIT_INFORMATION = std::mem::zeroed();
            info.BasicLimitInformation.LimitFlags = JOB_OBJECT_LIMIT_KILL_ON_JOB_CLOSE;
            let ok = SetInformationJobObject(
                job.handle,
                JobObjectExtendedLimitInformation,
                &info as *const _ as *const std::ffi::c_void,
                std::mem::size_of::<JOBOBJECT_EXTENDED_LIMIT_INFORMATION>() as u32,
            );
            if ok == 0 {
                return Err("SetInformationJobObject failed".into());
            }
            Ok(job)
        }
    }

    fn assign(&self, child: &Child) -> Result<(), String> {
        unsafe {
            let raw = child.as_raw_handle() as HANDLE;
            if AssignProcessToJobObject(self.handle, raw) == 0 {
                return Err("AssignProcessToJobObject failed".into());
            }
        }
        Ok(())
    }
}

#[cfg(windows)]
impl Drop for JobObject {
    fn drop(&mut self) {
        unsafe {
            CloseHandle(self.handle);
        }
    }
}

/// Line-delimited JSON IPC client for `--input-ipc-server`.
struct IpcJob {
    id: u64,
    line: String,
    expect_reply: bool,
}

struct IpcClient {
    jobs: Mutex<mpsc::Sender<IpcJob>>,
    pending: Arc<Mutex<HashMap<u64, mpsc::Sender<Value>>>>,
    next_id: AtomicU64,
    pipe_name: String,
}

fn open_pipe(pipe_name: &str, deadline: Instant) -> Result<File, String> {
    loop {
        match OpenOptions::new().read(true).write(true).open(pipe_name) {
            Ok(f) => return Ok(f),
            Err(err) => {
                if Instant::now() >= deadline {
                    return Err(format!("IPC pipe not available ({pipe_name}): {err}"));
                }
                thread::sleep(Duration::from_millis(50));
            }
        }
    }
}

impl IpcClient {
    fn connect(app: AppHandle, pipe_name: &str) -> Result<Arc<Self>, String> {
        let deadline = Instant::now() + Duration::from_secs(10);
        // Two separate client connections: one is dedicated to events, one to
        // command writes and their replies. A blocking ReadFile and a WriteFile
        // on the same synchronous Windows pipe handle deadlock once mpv goes
        // idle at the end of a file; separate connections remove that entirely.
        let mut read_file = open_pipe(pipe_name, deadline)?;
        for (idx, prop) in OBSERVED_PROPERTIES.iter().enumerate() {
            let msg = json!({ "command": ["observe_property", idx + 1, prop] });
            let mut line = msg.to_string();
            line.push('\n');
            read_file
                .write_all(line.as_bytes())
                .map_err(|e| format!("failed to send observe commands: {e}"))?;
        }
        let _ = read_file.flush();

        let pending: Arc<Mutex<HashMap<u64, mpsc::Sender<Value>>>> =
            Arc::new(Mutex::new(HashMap::new()));
        let pending_reader = Arc::clone(&pending);

        thread::Builder::new()
            .name("mpv-ipc-events".into())
            .spawn(move || {
                let mut buf_reader = BufReader::new(read_file);
                let mut line = String::new();
                loop {
                    line.clear();
                    match buf_reader.read_line(&mut line) {
                        Ok(0) => {
                            let _ = app.emit("mpv-disconnected", json!({ "reason": "ipc-eof" }));
                            break;
                        }
                        Ok(_) => {
                            let trimmed = line.trim();
                            if trimmed.is_empty() {
                                continue;
                            }
                            let value: Value = match serde_json::from_str(trimmed) {
                                Ok(v) => v,
                                Err(_) => continue,
                            };
                            if value.get("event").is_some() {
                                let _ = app.emit("mpv-event", &value);
                                if value.get("event").and_then(Value::as_str) == Some("queue-overflow") {
                                    let _ = app.emit("mpv-queue-overflow", ());
                                }
                                continue;
                            }
                            if let Some(req_id) = value.get("request_id").and_then(Value::as_u64) {
                                if let Some(tx) = pending_reader
                                    .lock()
                                    .ok()
                                    .and_then(|mut map| map.remove(&req_id))
                                {
                                    let _ = tx.send(value);
                                }
                            }
                        }
                        Err(_) => {
                            let _ = app.emit("mpv-disconnected", json!({ "reason": "ipc-read-error" }));
                            break;
                        }
                    }
                }
                if let Ok(mut map) = pending_reader.lock() {
                    for (_, tx) in map.drain() {
                        let _ = tx.send(json!({ "error": "ipc-disconnected" }));
                    }
                }
            })
            .map_err(|e| format!("failed to start IPC reader thread: {e}"))?;

        let write_file = open_pipe(pipe_name, Instant::now() + Duration::from_secs(10))?;
        let (job_tx, job_rx) = mpsc::channel::<IpcJob>();
        let pending_worker = Arc::clone(&pending);
        thread::Builder::new()
            .name("mpv-ipc-writer".into())
            .spawn(move || {
                let mut reader = BufReader::new(write_file);
                let mut line = String::new();
                while let Ok(job) = job_rx.recv() {
                    if let Err(err) = reader
                        .get_mut()
                        .write_all(job.line.as_bytes())
                        .and_then(|_| reader.get_mut().flush())
                    {
                        if let Some(tx) = pending_worker
                            .lock()
                            .ok()
                            .and_then(|mut map| map.remove(&job.id))
                        {
                            let _ = tx.send(json!({ "error": format!("IPC write failed: {err}") }));
                        }
                        continue;
                    }
                    if !job.expect_reply {
                        continue;
                    }
                    loop {
                        line.clear();
                        match reader.read_line(&mut line) {
                            Ok(0) => {
                                if let Some(tx) = pending_worker
                                    .lock()
                                    .ok()
                                    .and_then(|mut map| map.remove(&job.id))
                                {
                                    let _ = tx.send(json!({ "error": "ipc-disconnected" }));
                                }
                                break;
                            }
                            Ok(_) => {
                                let trimmed = line.trim();
                                if trimmed.is_empty() {
                                    continue;
                                }
                                let value: Value = match serde_json::from_str(trimmed) {
                                    Ok(v) => v,
                                    Err(_) => continue,
                                };
                                if let Some(req_id) = value.get("request_id").and_then(Value::as_u64) {
                                    if let Some(tx) = pending_worker
                                        .lock()
                                        .ok()
                                        .and_then(|mut map| map.remove(&req_id))
                                    {
                                        let _ = tx.send(value);
                                    }
                                    if req_id == job.id {
                                        break;
                                    }
                                }
                            }
                            Err(_) => {
                                if let Some(tx) = pending_worker
                                    .lock()
                                    .ok()
                                    .and_then(|mut map| map.remove(&job.id))
                                {
                                    let _ = tx.send(json!({ "error": "ipc-disconnected" }));
                                }
                                break;
                            }
                        }
                    }
                }
            })
            .map_err(|e| format!("failed to start IPC writer thread: {e}"))?;

        Ok(Arc::new(IpcClient {
            jobs: Mutex::new(job_tx),
            pending,
            next_id: AtomicU64::new(1),
            pipe_name: pipe_name.to_string(),
        }))
    }

    /// Send one JSON IPC command without waiting for a reply.
    fn send(&self, command: Value) -> Result<(), String> {
        let msg = json!({ "command": command });
        let mut line = msg.to_string();
        line.push('\n');
        self.jobs
            .lock()
            .map_err(|_| "IPC job channel poisoned".to_string())?
            .send(IpcJob { id: 0, line, expect_reply: false })
            .map_err(|_| "IPC writer stopped".to_string())
    }

    /// Send one JSON IPC command and wait for its correlated reply.
    fn request(&self, command: Value) -> Result<Value, String> {
        let id = self.next_id.fetch_add(1, Ordering::SeqCst);
        let (tx, rx) = mpsc::channel::<Value>();
        self.pending
            .lock()
            .map_err(|_| "IPC pending map poisoned".to_string())?
            .insert(id, tx);
        let msg = json!({ "command": command, "request_id": id });
        let mut line = msg.to_string();
        line.push('\n');
        let sent = self
            .jobs
            .lock()
            .map_err(|_| "IPC job channel poisoned".to_string())?
            .send(IpcJob { id, line, expect_reply: true });
        if sent.is_err() {
            if let Ok(mut map) = self.pending.lock() {
                map.remove(&id);
            }
            return Err("IPC writer stopped".into());
        }
        match rx.recv_timeout(Duration::from_secs(10)) {
            Ok(reply) => {
                if let Some(err) = reply.get("error").and_then(Value::as_str) {
                    if err != "success" {
                        return Err(format!("mpv error: {err}"));
                    }
                }
                Ok(reply)
            }
            Err(_) => {
                if let Ok(mut map) = self.pending.lock() {
                    map.remove(&id);
                }
                Err("timed out waiting for mpv IPC reply".into())
            }
        }
    }

    fn command_strs(&self, args: &[&str]) -> Result<Value, String> {
        self.request(json!(args))
    }
}
pub struct MpvController {
    child: Mutex<Child>,
    _job: JobObject,
    ipc: Arc<IpcClient>,
    mpv_path: PathBuf,
    hwnd: u32,
    pid: u32,
}

impl MpvController {
    /// Spawn mpv embedded into `hwnd` (the Tauri top-level HWND as u32).
    pub fn spawn(app: &AppHandle, hwnd: u32, mpv_path: &Path) -> Result<Self, String> {
        if !mpv_path.is_file() {
            return Err(format!("mpv.exe not found at {}", mpv_path.display()));
        }
        if hwnd == 0 {
            return Err("invalid window handle (0) for --wid".into());
        }

        let nanos = SystemTime::now()
            .duration_since(UNIX_EPOCH)
            .map(|d| d.as_nanos())
            .unwrap_or(0);
        // Pipe name must be explicit and unique per app run (never exposed to the UI).
        let pipe_name = format!(
            r"\\.\pipe\reyna-{}-{}",
            std::process::id(),
            nanos
        );

        let log_dir = app
            .path()
            .app_log_dir()
            .unwrap_or_else(|_| std::env::temp_dir().join("reyna-logs"));
        let _ = std::fs::create_dir_all(&log_dir);
        let log_file = std::fs::File::create(log_dir.join("mpv.log")).ok();
        let stderr = match log_file {
            Some(f) => Stdio::from(f),
            None => Stdio::null(),
        };

        let wid_arg = format!("--wid={hwnd}");
        let ipc_arg = format!("--input-ipc-server={pipe_name}");

        let ytdlp = crate::tools::resolve_ytdlp(app);
        let mut args: Vec<String> = vec![
            "--no-config".into(),
            "--idle=yes".into(),
            "--force-window=yes".into(),
            // keep-open=always freezes this mpv build's JSON IPC client at EOF;
            // keep-open=no lets end-file fire and mpv stay idle for the next loadfile.
            "--keep-open=no".into(),
            "--no-osc".into(),
            "--osd-level=0".into(),
            "--ytdl=yes".into(),
            "--input-default-bindings=no".into(),
            "--input-builtin-bindings=no".into(),
            "--input-vo-keyboard=no".into(),
            "--vo=gpu-next".into(),
            "--gpu-api=d3d11".into(),
            "--gpu-context=d3d11".into(),
            "--auto-window-resize=no".into(),
            "--hwdec=auto-safe".into(),
            "--volume-max=200".into(),
            "--sub-auto=fuzzy".into(),
            "--embeddedfonts=yes".into(),
            "--audio-display=no".into(),
            "--screenshot-high-bit-depth=no".into(),
            "--screenshot-png-compression=3".into(),
            wid_arg,
            ipc_arg,
        ];
        if let Some(ref ytdlp_path) = ytdlp {
            args.push(format!("--script-opts=ytdl_hook-ytdl_path={}", ytdlp_path.display()));
        }

        let mut cmd = Command::new(mpv_path);
        cmd.args(&args)
            .stdin(Stdio::null())
            .stdout(Stdio::null())
            .stderr(stderr);
        // Make the bundled yt-dlp visible to mpv's ytdl_hook.
        if let Some(ytdlp_path) = ytdlp {
            if let Some(dir) = ytdlp_path.parent() {
                let old = std::env::var("PATH").unwrap_or_default();
                cmd.env("PATH", format!("{};{}", dir.display(), old));
            }
        }
        #[cfg(windows)]
        cmd.creation_flags(CREATE_NO_WINDOW);

        let child = cmd
            .spawn()
            .map_err(|e| format!("failed to spawn mpv at {}: {e}", mpv_path.display()))?;
        let pid = child.id();

        let job = JobObject::new()?;
        if let Err(err) = job.assign(&child) {
            let mut child = child;
            let _ = child.kill();
            return Err(err);
        }

        let ipc = match IpcClient::connect(app.clone(), &pipe_name) {
            Ok(client) => client,
            Err(err) => {
                // Dropping `job` below terminates mpv.
                return Err(err);
            }
        };

        let controller = Self {
            child: Mutex::new(child),
            _job: job,
            ipc,
            mpv_path: mpv_path.to_path_buf(),
            hwnd,
            pid,
        };


        Ok(controller)
    }

    pub fn command_strs(&self, args: &[&str]) -> Result<Value, String> {
        self.ipc.command_strs(args)
    }

    pub fn request(&self, command: Value) -> Result<Value, String> {
        self.ipc.request(command)
    }

    pub fn status_json(&self) -> Value {
        json!({
            "running": true,
            "pid": self.pid,
            "hwnd": self.hwnd,
            "pipe": self.ipc.pipe_name,
            "mpvPath": self.mpv_path.to_string_lossy(),
        })
    }
}

impl Drop for MpvController {
    fn drop(&mut self) {
        // Best-effort graceful quit; closing the Job Object guarantees termination.
        let _ = self.ipc.command_strs(&["quit"]);
        if let Ok(mut child) = self.child.lock() {
            let _ = child.kill();
            let _ = child.wait();
        }
    }
}
