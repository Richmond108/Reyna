//! mpv sidecar controller: spawns the bundled `mpv.exe` with `--wid=<HWND>`
//! and a per-session JSON IPC named pipe, attaches it to a kill-on-close
//! Windows Job Object, and exposes a small request/response client.
//!
//! The frontend never talks to mpv directly: only the typed Tauri commands in
//! `lib.rs` may send whitelisted JSON IPC commands.

use std::collections::HashMap;
use std::fs::{File, OpenOptions};
use std::io::{BufRead, BufReader, Read, Write};
use std::path::{Path, PathBuf};
use std::process::{Child, Command, Stdio};
use std::sync::atomic::{AtomicBool, AtomicU64, Ordering};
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
#[link(name = "kernel32")]
extern "system" {
    fn PeekNamedPipe(
        h_named_pipe: HANDLE,
        lp_buffer: *mut core::ffi::c_void,
        n_buffer_size: u32,
        lp_bytes_read: *mut u32,
        lp_total_bytes_avail: *mut u32,
        lp_bytes_left_this_message: *mut u32,
    ) -> i32;
}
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
    "cache-buffering-state",
    "hwdec-current",
    "video-params",
    "width",
    "height",
    "video-rotate",
    "current-tracks/audio",
    "current-tracks/sub",
    "current-tracks/video",
];

/// Minimum interval between `time-pos` property-change emissions. Playback
/// produces many position updates per second; the UI only needs a smooth
/// progress bar, so intermediate values are coalesced. State-changing events
/// (pause, tracks, file-loaded, ...) are still emitted immediately.
const TIME_POS_EMIT_INTERVAL: Duration = Duration::from_millis(150);

/// Coalesces high-frequency `time-pos` property-change events while passing
/// every other mpv event through unchanged.
struct EventThrottle {
    last_time_pos_emit: Option<Instant>,
    pending_time_pos: Option<Value>,
}

impl EventThrottle {
    fn new() -> Self {
        Self {
            last_time_pos_emit: None,
            pending_time_pos: None,
        }
    }

    fn emit(&mut self, app: &AppHandle, value: Value) {
        let event = value.get("event").and_then(Value::as_str);
        let is_time_pos = event == Some("property-change")
            && value.get("name").and_then(Value::as_str) == Some("time-pos");
        if is_time_pos {
            let due = self
                .last_time_pos_emit
                .map_or(true, |last| last.elapsed() >= TIME_POS_EMIT_INTERVAL);
            if due {
                self.pending_time_pos = None;
                self.last_time_pos_emit = Some(Instant::now());
                let _ = app.emit("mpv-event", &value);
            } else {
                // Keep only the latest suppressed position. It is emitted on
                // the next due update or flushed before a state change below.
                self.pending_time_pos = Some(value);
            }
            return;
        }

        match event {
            // A new item/position starts: drop the stale pending position and
            // let the next time-pos through immediately.
            Some("file-loaded") | Some("seek") => {
                self.pending_time_pos = None;
                self.last_time_pos_emit = None;
            }
            // Preserve the final position before the frontend sees EOF.
            Some("end-file") => {
                if let Some(pending) = self.pending_time_pos.take() {
                    let _ = app.emit("mpv-event", &pending);
                }
                self.last_time_pos_emit = None;
            }
            // Deliver any suppressed final position before a state change
            // (pause/unpause, duration, tracks, cache, ...).
            _ => {
                if let Some(pending) = self.pending_time_pos.take() {
                    let _ = app.emit("mpv-event", &pending);
                    self.last_time_pos_emit = Some(Instant::now());
                }
            }
        }
        // Pause/unpause must not leave the next position update waiting.
        if event == Some("property-change")
            && value.get("name").and_then(Value::as_str) == Some("pause")
        {
            self.last_time_pos_emit = None;
        }
        let _ = app.emit("mpv-event", &value);
        if event == Some("queue-overflow") {
            let _ = app.emit("mpv-queue-overflow", ());
        }
    }
}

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

/// A request without a reply for this long is abandoned by the writer so
/// later queued commands (and a fresh `mpv_start`) are never wedged behind it.
const IPC_REPLY_TIMEOUT: Duration = Duration::from_secs(10);
/// Extra time a caller waits after the writer's deadline so the writer's
/// timeout error is normally delivered first.
const IPC_REQUEST_GRACE: Duration = Duration::from_secs(1);
const IPC_QUEUE_CAPACITY: usize = 64;
const IPC_MAX_PENDING: usize = 128;

/// Line-delimited JSON IPC client for `--input-ipc-server`.
struct IpcJob {
    id: u64,
    line: String,
    /// Absolute deadline by which the writer must have seen this job's reply.
    deadline: Instant,
}

struct PendingEntry {
    tx: mpsc::Sender<Value>,
    expires_at: Instant,
}

type PendingMap = Arc<Mutex<HashMap<u64, PendingEntry>>>;

struct IpcClient {
    jobs: Mutex<mpsc::SyncSender<IpcJob>>,
    pending: PendingMap,
    next_id: AtomicU64,
    pipe_name: String,
    connected: Arc<AtomicBool>,
}

fn fail_pending_entry(pending: &PendingMap, id: u64, reply: Value) {
    let entry = pending.lock().ok().and_then(|mut map| map.remove(&id));
    if let Some(entry) = entry {
        let _ = entry.tx.send(reply);
    }
}

fn fail_all_pending(pending: &PendingMap, reply: &Value) {
    if let Ok(mut map) = pending.lock() {
        for (_, entry) in map.drain() {
            let _ = entry.tx.send(reply.clone());
        }
    }
}

fn fail_queued_jobs(job_rx: &mpsc::Receiver<IpcJob>, pending: &PendingMap, message: &str) {
    while let Ok(job) = job_rx.try_recv() {
        fail_pending_entry(pending, job.id, json!({ "error": message }));
    }
}

/// Drop pending entries whose callers can no longer be waiting (e.g. a
/// request thread panicked or double-timed out).
fn sweep_expired_pending(pending: &PendingMap) {
    let now = Instant::now();
    let mut expired = Vec::new();
    if let Ok(mut map) = pending.lock() {
        let ids: Vec<u64> = map
            .iter()
            .filter(|(_, entry)| entry.expires_at <= now)
            .map(|(id, _)| *id)
            .collect();
        for id in ids {
            if let Some(entry) = map.remove(&id) {
                expired.push(entry);
            }
        }
    }
    for entry in expired {
        let _ = entry.tx.send(json!({ "error": "timed out waiting for mpv IPC reply" }));
    }
}

#[cfg(windows)]
fn pipe_bytes_available(file: &File) -> std::io::Result<u32> {
    let mut avail: u32 = 0;
    let ok = unsafe {
        PeekNamedPipe(
            file.as_raw_handle() as HANDLE,
            std::ptr::null_mut(),
            0,
            std::ptr::null_mut(),
            &mut avail,
            std::ptr::null_mut(),
        )
    };
    if ok == 0 {
        return Err(std::io::Error::last_os_error());
    }
    Ok(avail)
}

/// Non-blocking line reader for the reply pipe: only reads bytes reported
/// available by `PeekNamedPipe`, so waiting for a reply can always time out.
struct PipeLineReader {
    buf: Vec<u8>,
}

impl PipeLineReader {
    fn new() -> Self {
        Self { buf: Vec::new() }
    }

    fn poll_lines(&mut self, file: &File) -> std::io::Result<Vec<String>> {
        let avail = pipe_bytes_available(file)?;
        if avail == 0 {
            return Ok(Vec::new());
        }
        let mut tmp = [0u8; 4096];
        let want = (avail as usize).min(tmp.len());
        let mut handle = file;
        let n = handle.read(&mut tmp[..want])?;
        if n == 0 {
            return Err(std::io::Error::new(
                std::io::ErrorKind::UnexpectedEof,
                "pipe closed",
            ));
        }
        self.buf.extend_from_slice(&tmp[..n]);
        let mut lines = Vec::new();
        while let Some(pos) = self.buf.iter().position(|&b| b == b'\n') {
            let raw: Vec<u8> = self.buf.drain(..=pos).collect();
            let text = String::from_utf8_lossy(&raw[..pos]).trim().to_string();
            if !text.is_empty() {
                lines.push(text);
            }
        }
        Ok(lines)
    }
}

enum WaitOutcome {
    Replied,
    TimedOut,
    Disconnected,
}

fn wait_for_reply(
    file: &File,
    pending: &PendingMap,
    connected: &Arc<AtomicBool>,
    job_id: u64,
    deadline: Instant,
    pipe: &mut PipeLineReader,
) -> WaitOutcome {
    loop {
        if !connected.load(Ordering::Acquire) {
            return WaitOutcome::Disconnected;
        }
        match pipe.poll_lines(file) {
            Ok(lines) => {
                for line in lines {
                    let value: Value = match serde_json::from_str(&line) {
                        Ok(v) => v,
                        Err(_) => continue,
                    };
                    if let Some(req_id) = value.get("request_id").and_then(Value::as_u64) {
                        if let Some(entry) = pending
                            .lock()
                            .ok()
                            .and_then(|mut map| map.remove(&req_id))
                        {
                            let _ = entry.tx.send(value);
                        }
                        if req_id == job_id {
                            return WaitOutcome::Replied;
                        }
                    }
                }
            }
            Err(_) => return WaitOutcome::Disconnected,
        }
        let now = Instant::now();
        if now >= deadline {
            return WaitOutcome::TimedOut;
        }
        let sleep_for = Duration::from_millis(10).min(deadline - now);
        thread::sleep(sleep_for);
    }
}

/// Clear `AppState::mpv` only when it still points at this exact client, so a
/// late disconnect from an old mpv can never remove a freshly spawned one.
fn clear_app_controller(app: &AppHandle, client: &Arc<IpcClient>) {
    let Some(state) = app.try_state::<crate::AppState>() else {
        return;
    };
    let stale = match state.mpv.lock() {
        Ok(mut guard) => {
            let same = guard
                .as_ref()
                .map_or(false, |controller| Arc::ptr_eq(&controller.ipc, client));
            if same {
                guard.take()
            } else {
                None
            }
        }
        Err(_) => None,
    };
    // Drop the stale controller outside the state lock; it must not keep
    // reporting as running and must release its Job Object/child resources.
    drop(stale);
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

        // Share one overall deadline for both pipes so a slow or failed
        // mpv start cannot poll for 20 s total.
        let mut write_file = open_pipe(pipe_name, deadline)?;

        let pending: PendingMap = Arc::new(Mutex::new(HashMap::new()));
        let connected = Arc::new(AtomicBool::new(true));
        let (job_tx, job_rx) = mpsc::sync_channel::<IpcJob>(IPC_QUEUE_CAPACITY);

        let client = Arc::new(IpcClient {
            jobs: Mutex::new(job_tx),
            pending: Arc::clone(&pending),
            next_id: AtomicU64::new(1),
            pipe_name: pipe_name.to_string(),
            connected: Arc::clone(&connected),
        });

        let pending_worker = Arc::clone(&pending);
        let connected_worker = Arc::clone(&connected);
        thread::Builder::new()
            .name("mpv-ipc-writer".into())
            .spawn(move || {
                let mut pipe = PipeLineReader::new();
                while let Ok(job) = job_rx.recv() {
                    sweep_expired_pending(&pending_worker);
                    if !connected_worker.load(Ordering::Acquire) {
                        fail_pending_entry(
                            &pending_worker,
                            job.id,
                            json!({ "error": "ipc-disconnected" }),
                        );
                        fail_queued_jobs(&job_rx, &pending_worker, "ipc-disconnected");
                        break;
                    }
                    let still_pending = pending_worker
                        .lock()
                        .map(|map| map.contains_key(&job.id))
                        .unwrap_or(false);
                    if !still_pending {
                        // Caller already timed out and removed this request.
                        continue;
                    }
                    if Instant::now() >= job.deadline {
                        fail_pending_entry(
                            &pending_worker,
                            job.id,
                            json!({ "error": "timed out waiting for mpv IPC reply" }),
                        );
                        fail_queued_jobs(
                            &job_rx,
                            &pending_worker,
                            "mpv IPC timed out; queued command discarded",
                        );
                        continue;
                    }
                    if let Err(err) = write_file
                        .write_all(job.line.as_bytes())
                        .and_then(|_| write_file.flush())
                    {
                        connected_worker.store(false, Ordering::Release);
                        fail_pending_entry(
                            &pending_worker,
                            job.id,
                            json!({ "error": format!("IPC write failed: {err}") }),
                        );
                        fail_all_pending(
                            &pending_worker,
                            &json!({ "error": "ipc-disconnected" }),
                        );
                        fail_queued_jobs(&job_rx, &pending_worker, "ipc-disconnected");
                        break;
                    }
                    match wait_for_reply(
                        &write_file,
                        &pending_worker,
                        &connected_worker,
                        job.id,
                        job.deadline,
                        &mut pipe,
                    ) {
                        WaitOutcome::Replied => {}
                        WaitOutcome::Disconnected => {
                            fail_pending_entry(
                                &pending_worker,
                                job.id,
                                json!({ "error": "ipc-disconnected" }),
                            );
                            fail_all_pending(
                                &pending_worker,
                                &json!({ "error": "ipc-disconnected" }),
                            );
                            fail_queued_jobs(&job_rx, &pending_worker, "ipc-disconnected");
                            break;
                        }
                        WaitOutcome::TimedOut => {
                            // Abandon the unanswered in-flight job and clear
                            // queued work so later commands are not stuck
                            // behind a reply that will never arrive.
                            fail_pending_entry(
                                &pending_worker,
                                job.id,
                                json!({ "error": "timed out waiting for mpv IPC reply" }),
                            );
                            fail_queued_jobs(
                                &job_rx,
                                &pending_worker,
                                "mpv IPC timed out; queued command discarded",
                            );
                            sweep_expired_pending(&pending_worker);
                        }
                    }
                }
                // Writer exiting for any reason must never leave callers
                // waiting on a reply that can no longer be read.
                fail_all_pending(&pending_worker, &json!({ "error": "ipc-disconnected" }));
                while job_rx.try_recv().is_ok() {}
            })
            .map_err(|e| format!("failed to start IPC writer thread: {e}"))?;

        let pending_reader = Arc::clone(&pending);
        let connected_reader = Arc::clone(&connected);
        let app_reader = app.clone();
        let client_weak = Arc::downgrade(&client);
        thread::Builder::new()
            .name("mpv-ipc-events".into())
            .spawn(move || {
                let mut buf_reader = BufReader::new(read_file);
                let mut line = String::new();
                let mut throttle = EventThrottle::new();
                let reason = loop {
                    line.clear();
                    match buf_reader.read_line(&mut line) {
                        Ok(0) => break "ipc-eof",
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
                                throttle.emit(&app_reader, value);
                                continue;
                            }
                            if let Some(req_id) = value.get("request_id").and_then(Value::as_u64)
                            {
                                if let Some(entry) = pending_reader
                                    .lock()
                                    .ok()
                                    .and_then(|mut map| map.remove(&req_id))
                                {
                                    let _ = entry.tx.send(value);
                                }
                            }
                        }
                        Err(_) => break "ipc-read-error",
                    }
                };
                connected_reader.store(false, Ordering::Release);
                fail_all_pending(&pending_reader, &json!({ "error": "ipc-disconnected" }));
                if let Some(client) = client_weak.upgrade() {
                    clear_app_controller(&app_reader, &client);
                }
                let _ = app_reader.emit("mpv-disconnected", json!({ "reason": reason }));
            })
            .map_err(|e| format!("failed to start IPC reader thread: {e}"))?;

        Ok(client)
    }

    fn is_connected(&self) -> bool {
        self.connected.load(Ordering::Acquire)
    }

    /// Send one JSON IPC command and wait for its correlated reply.
    fn request(&self, command: Value) -> Result<Value, String> {
        if !self.is_connected() {
            return Err("mpv sidecar is not running (IPC disconnected)".into());
        }
        let id = self.next_id.fetch_add(1, Ordering::SeqCst);
        let created = Instant::now();
        let job_deadline = created + IPC_REPLY_TIMEOUT;
        let pending_deadline = job_deadline + IPC_REQUEST_GRACE;
        let (tx, rx) = mpsc::channel::<Value>();
        {
            let mut map = self
                .pending
                .lock()
                .map_err(|_| "IPC pending map poisoned".to_string())?;
            if map.len() >= IPC_MAX_PENDING {
                return Err("too many pending mpv IPC requests".into());
            }
            map.insert(
                id,
                PendingEntry {
                    tx,
                    expires_at: pending_deadline,
                },
            );
        }
        let msg = json!({ "command": command, "request_id": id });
        let mut line = msg.to_string();
        line.push('\n');
        let send_result = self
            .jobs
            .lock()
            .map_err(|_| "IPC job channel poisoned".to_string())?
            .try_send(IpcJob {
                id,
                line,
                deadline: job_deadline,
            });
        match send_result {
            Ok(()) => {}
            Err(mpsc::TrySendError::Full(_)) => {
                if let Ok(mut map) = self.pending.lock() {
                    map.remove(&id);
                }
                return Err("mpv IPC queue is full; command dropped".into());
            }
            Err(mpsc::TrySendError::Disconnected(_)) => {
                if let Ok(mut map) = self.pending.lock() {
                    map.remove(&id);
                }
                return Err("IPC writer stopped (mpv sidecar disconnected)".into());
            }
        }
        // If the sidecar died right as we queued the job, don't sit in
        // recv_timeout; unless a reply was already routed to us.
        if !self.is_connected() {
            let removed = self.pending.lock().ok().and_then(|mut map| map.remove(&id));
            if removed.is_some() {
                return Err("mpv sidecar is not running (IPC disconnected)".into());
            }
        }
        let wait = pending_deadline.saturating_duration_since(Instant::now());
        match rx.recv_timeout(wait) {
            Ok(reply) => {
                if let Some(err) = reply.get("error").and_then(Value::as_str) {
                    if err != "success" {
                        if err == "ipc-disconnected" {
                            return Err("mpv sidecar disconnected".into());
                        }
                        return Err(format!("mpv error: {err}"));
                    }
                }
                Ok(reply)
            }
            Err(mpsc::RecvTimeoutError::Timeout) => {
                if let Ok(mut map) = self.pending.lock() {
                    map.remove(&id);
                }
                Err("timed out waiting for mpv IPC reply".into())
            }
            Err(mpsc::RecvTimeoutError::Disconnected) => {
                if let Ok(mut map) = self.pending.lock() {
                    map.remove(&id);
                }
                Err("mpv sidecar disconnected".into())
            }
        }
    }

    fn command_strs(&self, args: &[&str]) -> Result<Value, String> {
        self.request(json!(args))
    }

    /// Read several properties on the calling thread. The IPC writer handles
    /// one job at a time anyway, so per-property threads only added thread
    /// spawn/join overhead and pending-map churn.
    fn get_properties(&self, props: &[&str]) -> Value {
        let mut out = serde_json::Map::with_capacity(props.len());
        for prop in props {
            if let Ok(mut reply) = self.command_strs(&["get_property", prop]) {
                if let Some(data) = reply.get_mut("data").map(|value| value.take()) {
                    out.insert((*prop).to_string(), data);
                }
            }
        }
        Value::Object(out)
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
        let log_path = log_dir.join("mpv.log");
        let prev_log_path = log_dir.join("mpv.prev.log");
        if log_path.exists() {
            let _ = std::fs::remove_file(&prev_log_path);
            let _ = std::fs::rename(&log_path, &prev_log_path);
        }
        let log_arg = format!("--log-file={}", log_path.display());
        let stderr = Stdio::null();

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
            "--ytdl-format=bestvideo[height<=?1080][vcodec^=avc1]+bestaudio[acodec^=mp4a]/bestvideo[height<=?1080]+bestaudio/best[height<=?1080]/best".into(),
            "--input-default-bindings=no".into(),
            "--input-builtin-bindings=no".into(),
            "--input-vo-keyboard=no".into(),
            "--vo=gpu-next".into(),
            "--gpu-api=d3d11".into(),
            "--gpu-context=d3d11".into(),
            "--auto-window-resize=no".into(),
            "--hwdec=auto-safe".into(),
            "--volume-max=200".into(),
            "--curl-http-version=2".into(),
            "--curl-max-request-size=10485760".into(),
            "--stream-lavf-o=request_size=10485760".into(),
            "--msg-level=all=info,cplayer=debug,curl=debug,timeline=v".into(),
            "--sub-auto=fuzzy".into(),
            "--embeddedfonts=yes".into(),
            "--audio-display=no".into(),
            "--screenshot-high-bit-depth=no".into(),
            "--screenshot-png-compression=3".into(),
            wid_arg,
            ipc_arg,
            log_arg,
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

    pub fn get_properties(&self, props: &[&str]) -> Value {
        self.ipc.get_properties(props)
    }

    /// True only while the mpv child is still running and its IPC pipe is
    /// connected. `try_wait` also reaps a crashed child promptly.
    pub fn is_alive(&self) -> bool {
        if !self.ipc.is_connected() {
            return false;
        }
        match self.child.lock() {
            Ok(mut child) => matches!(child.try_wait(), Ok(None)),
            Err(_) => false,
        }
    }

    pub fn status_json(&self) -> Value {
        let running = self.is_alive();
        json!({
            "running": running,
            "pid": self.pid,
            "hwnd": self.hwnd,
            "pipe": self.ipc.pipe_name,
            "mpvPath": self.mpv_path.to_string_lossy(),
        })
    }
}

impl Drop for MpvController {
    fn drop(&mut self) {
        let already_exited = match self.child.lock() {
            Ok(mut child) => matches!(child.try_wait(), Ok(Some(_))),
            Err(_) => true,
        };
        // Best-effort graceful quit only if mpv is still connected; a crashed
        // or hung sidecar must not delay clearing/replacing the controller.
        if !already_exited && self.ipc.is_connected() {
            let _ = self.ipc.command_strs(&["quit"]);
        }
        if let Ok(mut child) = self.child.lock() {
            let _ = child.kill();
            let _ = child.wait();
        }
    }
}
