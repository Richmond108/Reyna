# Phase 0/1 scaffold status — 19 December 2026

**Scope:** Real desktop-app scaffold started from `docs/research/tech-stack.md` (Tauri 2 + separate `mpv.exe` sidecar using `--wid` + JSON IPC) and `docs/research/design.md` (neutral dark "Mint Condition" placeholder tokens).
**Hard rule respected:** No visible window was opened. `tauri dev` was not run. Neither the built app nor `mpv.exe` was started with a window. Only compile/inspect commands and console `--version` queries were executed.

---

## 1. Where the scaffold lives

```
E:\MediaPlayer\app\
  package.json                    # @tauri-apps/cli 2.13.1, @tauri-apps/api 2.13.0
  package-lock.json
  README.md
  THIRD-PARTY-NOTICES.md
  .gitignore
  src\
    index.html                    # opaque dark Home placeholder + player control shell
    styles.css                    # Mint Condition tokens; transparent only when html[data-mode="player"]
    main.js                       # status query, mpv-event listener, console-only mediaplayer.* helpers
  src-tauri\
    Cargo.toml / Cargo.lock       # tauri =2.13.1, tauri-build =2.8.1, windows-sys 0.59
    build.rs
    tauri.conf.json               # transparent, decorations:false, noRedirectionBitmap:true, CSP, NSIS, resources
    capabilities\default.json     # core:default only (least privilege)
    icons\                        # generated from a simple dark/mint play icon (Windows icon sets kept)
    src\main.rs
    src\lib.rs                    # resource resolution, HWND cast, typed Tauri commands
    src\mpv.rs                    # mpv spawn (--wid, IPC), Job Object, line-delimited JSON IPC client
    resources\mpv\mpv.exe         # pinned sidecar (plus mpv.com, d3dcompiler_43.dll)
    resources\tools\ffmpeg.exe    # pinned optional FFmpeg tool
    resources\tools\ffprobe.exe
```

The doc does not prescribe a JS framework; plain HTML/CSS/JS was used (no bundler, `frontendDist: "../src"`, `withGlobalTauri: true`). `E:\MediaPlayer\app` was used as the app folder; the docs folder remains at `E:\MediaPlayer\docs`.

---

## 2. Tool versions on this machine

| Tool | Version |
|---|---|
| Windows | 10.0.26300 x86_64 |
| WebView2 Runtime | 159.0.4402.55 |
| MSVC | Visual Studio Build Tools 2022 (`C:\Program Files (x86)\Microsoft Visual Studio\2022\BuildTools`) |
| rustc / cargo | 1.98.1 (`stable-x86_64-pc-windows-msvc`), rustup 1.29.1 |
| Node / npm | 24.16.0 / 11.13.0 |
| @tauri-apps/cli | 2.13.1 |
| @tauri-apps/api | 2.13.0 |
| tauri (Rust) | 2.13.1 |
| tauri-build | 2.8.1 |
| wry / tao | 0.58.2 / 0.38.0 |
| 7-Zip | 26.01 |
| Git | 2.46.0.windows.1 |
| mpv sidecar | `mpv v0.42.0-269-gafd386480`, built Dec 10 2026, libplacebo v7.414.0, FFmpeg N-129782-ga08586ab6 (shinchiro 20261210) |
| FFmpeg / FFprobe | `n8.1.4-43-gfc652537fd-20261219` (BtbN GPL build) |

---

## 3. Pinned sidecar downloads (done)

Downloaded directly into `E:\MediaPlayer\app\src-tauri\resources\`:

| File | Size (bytes) | SHA-256 |
|---|---|---|
| `mpv\mpv.exe` | 123,271,680 | `96339a3869bdbaebdde87bd38bada73dfdd7ac36a9b8b3139a27d947e5dc1f0` |
| `mpv\mpv.com` | 3,584 | `2587cfea77a0ddc3cf244e4be84a71e6e2d8d046f7c6adcfc2654a380a208590` |
| `mpv\d3dcompiler_43.dll` | 4,481,992 | `4b074a3976399dc735484f5d43d04b519b7bdee8ac719d9ab8ed6bd4e6be0345` |
| `tools\ffmpeg.exe` | 167,575,040 | `639a0e6acd74cb423631ae2acfc7e6bb16ae9fdf817689dc0b6c01782c327f36` |
| `tools\ffprobe.exe` | 167,370,240 | `917f38dc9a94b53387d63e220c17365462026fb9c6691a70617803febc518527` |

Sources and archive hashes:

- mpv: `https://github.com/shinchiro/mpv-winbuild-cmake/releases/download/20261210/mpv-x86_64-20261210-git-afd386480c.7z`
  - Archive SHA-256: `f91b579ecbbf620c7dcd4de100e5a79589fb5ea224e9d2e95c78c792d5eea63a`
  - Extracted `mpv.exe`, `mpv.com`, `d3dcompiler_43.dll`; full build, GPLv3-family. Doc calls for mpv 0.42.x; this build reports v0.42.0-269 (0.42 line plus upstream commits).
- FFmpeg: `https://github.com/BtbN/FFmpeg-Builds/releases/download/autobuild-2026-12-19-13-21/ffmpeg-n8.1.4-43-gfc652537fd-win64-gpl-8.1.zip`
  - Archive SHA-256: `d0369dcb8b6aa43ca2cc98f3410a4c2d8c239931ebc34127e86d6370a0526838` (matches BtbN `checksums.sha256`)
  - Extracted `bin/ffmpeg.exe` and `bin/ffprobe.exe`.

Sidecars are unmodified separate executables (not linked); notices and checksums are recorded in `E:\MediaPlayer\app\THIRD-PARTY-NOTICES.md`. GPLv3 text was not yet added as a standalone `LICENSE`/`licenses/` folder — only the notices file exists.

---

## 4. What the Rust scaffold implements

- **Window config** (`tauri.conf.json`): 1280×800, `transparent: true`, `decorations: false`, `shadow: false`, `noRedirectionBitmap: true` (Tauri 2.12+ path), min 960×600, CSP restricting sources to self/IPC/asset and no `unsafe-eval`; capability only `core:default`.
- **mpv launch** (`src/mpv.rs`): resolves `resources/mpv/mpv.exe` (override `MEDIAPLAYER_MPV_PATH`, Tauri resource dir, exe-relative fallbacks, dev tree fallback), obtains the Tauri top-level HWND and casts it to unsigned 32-bit `--wid=<u32>`, creates a per-run random pipe `\\.\pipe\mediaplayer-<pid>-<nanos>`, spawns with `--no-config --idle=yes --force-window=yes --keep-open=always --no-osc --osd-level=0 --input-default-bindings=no --input-builtin-bindings=no --input-vo-keyboard=no --vo=gpu-next --gpu-api=d3d11 --gpu-context=d3d11 --hwdec=auto-safe --volume-max=200 --sub-auto=fuzzy --embeddedfonts=yes --audio-display=no --screenshot-high-bit-depth=no --screenshot-png-compression=3`, `CREATE_NO_WINDOW` (console suppression only), stderr to app log dir `mpv.log`.
- **Lifecycle:** kill-on-close Windows Job Object; graceful `quit` + terminate on drop; `RunEvent::Exit` takes and drops the controller. Note: if `AssignProcessToJobObject` fails because the app itself is already in a non-breakaway job, spawn returns an error (untested at runtime).
- **IPC client:** connects to the pipe with 50 ms retries up to 10 s; writer sends `{"command":[...],"request_id":N}` lines; reader thread resolves pending replies by `request_id`, emits mpv events as Tauri `mpv-event`, emits `mpv-disconnected` on EOF/error. Observes only the properties listed in the doc (`pause`, `time-pos`, `duration`, `eof-reached`, `speed`, `volume`, `mute`, `aid`, `sid`, `vid`, track/chapter counts, `metadata`, `media-title`, `path`, playlist pos/count, `paused-for-cache`, `hwdec-current`, `video-params`, `dwidth`, `dheight`, `video-rotate`, `current-tracks/*`).
- **Typed commands only** (`src/lib.rs`): `mpv_get_status`, `mpv_start`, `mpv_load` (local path validation or http/https, optional `start=`, forces `pause=no` unless requested), `mpv_set_pause`, `mpv_toggle_pause`, `mpv_seek`, `mpv_set_volume` (clamped 0–200), `mpv_set_mute`, `mpv_set_speed` (clamped 0.25–5), `mpv_set_track` (`audio`/`sub`/`video`, numeric id or `"no"`), `mpv_stop`, `mpv_screenshot` (`screenshot-to-file ... video`), `mpv_get_info` (read-only property whitelist), `mpv_shutdown`. No generic command, `run`, or shell passthrough exists.
- **Frontend placeholder:** opaque `#0E1110` Home shell with top bar, centered placeholder card, disabled transport controls; `html[data-mode="player"]` makes body/shell transparent for the future video route. Queries `mpv_get_status` on load and updates an engine pill from `mpv-event`. No action button launches mpv yet; console helpers `window.mediaplayer.start()/load(file, start, paused)/pause()/seek()/volume()/setTrack...` are exposed for the deferred spike (see `src/main.js`).

---

## 5. Exact commands run (and results)

All from `E:\MediaPlayer\app` unless noted. Output logs were written under `C:\Users\<user>\AppData\Local\Temp\opencode\`.

1. Environment probes: `node --version`, `npm --version`, `rustc --version`, `cargo --version`, `git --version`, `rustup show active-toolchain`, `where.exe 7z`, `tar --version`, `npx tauri info`. All OK.
2. Downloads:
   - `curl.exe -sL -o "%TEMP%\mpvdl\mpv.7z" <shinchiro URL>` → HTTP 200, 34,578,079 bytes; `7z e -y -o"E:\MediaPlayer\app\src-tauri\resources\mpv" "%TEMP%\mpvdl\mpv.7z" mpv.exe mpv.com d3dcompiler_43.dll`
   - `curl.exe -sL -o "%TEMP%\mpvdl\ffmpeg.zip" <BtbN URL>` → HTTP 200, 197,022,927 bytes; checksum verified against `checksums.sha256`; extracted `bin/ffmpeg.exe` and `bin/ffprobe.exe` via .NET `ZipFile` into `resources\tools`.
3. `cd E:\MediaPlayer\app; npm install --no-audit --no-fund` → **OK**, "added 3 packages in 1s"; `package-lock.json` created.
4. Icon generation: temp Node PNG generator → `npx tauri icon "%TEMP%\opencode\icon-1024.png"` → **OK**; removed generated `icons/android` and `icons/ios`.
5. `cargo check` (in `src-tauri`) → first **failed**: `windows-sys` imports `CreateJobObjectW` / `JOBOBJECT_EXTENDED_LIMIT_INFORMATION` gated behind `Win32_System_Threading` and `Win32_Security`. Added both features in `Cargo.toml`. Re-run → **OK** (`Finished dev profile`, 3.04 s).
6. `cargo build` (debug, in `src-tauri`) → **OK**, exit 0, `Finished dev profile ... in 1m 05s`. Produced `E:\MediaPlayer\app\src-tauri\target\debug\mediaplayer.exe` (13,511,168 bytes, 19.12.2026 16:38:37). This binary embeds the JS placeholder from before the console-helper addition; Rust code unchanged since that build.
7. `npx tauri info` → WebView2 159.0.4402.55, MSVC, toolchain versions listed above; packages match pins.
8. Console version probes only (no window): `resources\mpv\mpv.com --version`, `resources\tools\ffmpeg.exe -version`, `resources\tools\ffprobe.exe -version` → versions in §2.
9. `npx tauri build` (release + NSIS) → **FAILED**, exit 1. Not a code error: rustc process for `glob` died with `exit code: 0xc000012d` (`STATUS_COMMITMENT_LIMIT`), "memory allocation of ... failed"; system had ~2.9 GB free commit with Premiere Pro/Discord/browser etc. open.
   - Tuned `[profile.release]` to `lto = "thin"`, `codegen-units = 4`, `opt-level = "s"`, `panic = "abort"`, `strip = true`.
   - Retry: `$env:CARGO_BUILD_JOBS='1'; npx tauri build` → **FAILED**: rustc "memory allocation of 2097152 bytes failed" (OOM backtrace); commit free fell to ~2.3 GB.
10. `$env:CARGO_BUILD_JOBS='2'; npx tauri build --debug --no-bundle` → **FAILED**: `rustc-LLVM ERROR: out of memory / Allocation failed` while compiling `mediaplayer` (exit 0xc0000409). Existing debug exe from step 6 remains on disk.
11. Final `cargo check` in `src-tauri` after JS helper edit / profile edit → **OK**, `CHECK_EXIT=0`, 2.30 s.

**No** `tauri dev`, built executable, or `mpv.exe` with a window was run at any point.

---

## 6. Done / blocked

### Done
- Tauri 2 project scaffold on disk at `E:\MediaPlayer\app` with pinned dependency versions and lockfiles.
- Transparent frameless `noRedirectionBitmap` window config, strict CSP, least-privilege capability, NSIS/resource config.
- Rust sidecar architecture (`--wid` u32 HWND, per-run named pipe JSON IPC, Job Object, observe/listen, typed commands only).
- Neutral dark HTML/CSS/JS placeholder shell.
- Pinned mpv/FFmpeg/FFprobe Windows binaries downloaded, checksummed, extracted to `src-tauri\resources`.
- `npm install`, `cargo check` (final exit 0), and debug `cargo build` (exit 0) succeeded. `mediaplayer.exe` debug binary exists.

### Blocked / not yet done
- **Release/NSIS build blocked by host memory commit pressure** (other heavy desktop apps running), not by compile errors. No installer or release binary was produced, so Tauri's bundled resource path layout was not smoke-tested.
- **Visual/composition spike intentionally not run** (hard rule): transparent WebView2 over mpv child, `--wid` embedding, overlay clickability, resize/fullscreen/DPI/multi-monitor, audio playback, pipe connect timing, Job Object assignment, and all IPC commands are compile-checked but **runtime-unverified**.
- **No test media files** were played; codec/subtitle/audio-track matrix from the doc is untouched.
- Only compiled on Windows 10.0.26300 with WebView2 159; oldest supported Windows 10 not tested.
- Not yet added: single-instance/window-state/dialog/opener/fs/updater plugins, updater signing + `latest.json`, GitHub release workflow, file associations, standalone `LICENSE` file and `licenses/` texts, `yt-dlp.exe`/Deno optional sidecar, final app name/branding. `productName`/title are placeholder `MediaPlayer`, identifier `com.richmond108.mediaplayer`.
- `mpv_load` sends an empty fifth `loadfile` argument when `start` is `None`; this should be checked at runtime (may need omitting the argument instead).

---

## 7. Exact next commands

### A. Finish the release/installer build (safe; no window opens) — after freeing RAM or with fewer apps open

```powershell
cd E:\MediaPlayer\app
$env:CARGO_BUILD_JOBS = "2"
npx tauri build
```

If rustc still reports OOM / `0xc0000409`, close heavy apps or increase the Windows pagefile, retry with `$env:CARGO_BUILD_JOBS = "1"`. Output should appear under `E:\MediaPlayer\app\src-tauri\target\release\bundle\nsis\`.

### B. Deferred visible spike — ONLY after Richard confirms he is away

This opens a visible window and will spawn the bundled `mpv.exe` embedded in it:

```powershell
cd E:\MediaPlayer\app
$env:CARGO_BUILD_JOBS = "2"
npx tauri dev
```

Once the window is visible, open devtools (debug builds allow it) and run in the console:

```js
await window.mediaplayer.start();          // spawns mpv --wid=<HWND> --input-ipc-server=\\.\pipe\mediaplayer-...
await window.mediaplayer.load("E:\\path\\to\\test.mkv");  // H.264/AAC MKV first; then HEVC/AV1/AC-3/DTS/ASS/PGS files
await window.mediaplayer.info();           // mpv/ffmpeg versions, hwdec-current, tracks
```

Then test overlay clicks, resize/maximize/fullscreen, DPI 100/150/200%, and whether the video shows through the transparent WebView or mpv covers the HTML. If a rebuild is unnecessary, the existing debug binary (`E:\MediaPlayer\app\src-tauri\target\debug\mediaplayer.exe`) also opens the visible placeholder window, but it predates the `window.mediaplayer` console helpers.
