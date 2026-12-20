# Tech stack research: Windows video & audio player (Tauri 2, MarkIt-style)

**Date:** 19 December 2026  
**Scope:** New Windows 10/11 desktop video and audio player, built with the same workflow and Tauri 2 stack as MarkIt. Requirements taken from `E:\MediaPlayer\to-do.md`: MKV, HEVC, AV1, AC-3/E-AC-3/DTS audio, embedded/external subtitles, audio/video track selection, snapshots, 0.25x–5x speed, volume up to 200%, continue watching, queue, mini player/PiP, rounded dark UI, NSIS/MSI installer, GitHub release, in-app updater, optional YouTube and FFmpeg-based extras.

**Status:** Research and recommendation. No application code was written.

---

## 1. Decision in one page

### Recommended stack

| Layer | Choice | Why |
|---|---|---|
| App shell | **Tauri 2** (use **2.12+**), same frontend framework and Rust/NSIS/updater pattern as MarkIt | Keeps MarkIt's development and release workflow; small installer versus Electron; system WebView2 on Windows 10/11 |
| Playback engine | **mpv 0.42.x** full Windows build, bundled as a **separate sidecar `mpv.exe`** (pinned version and SHA-256) | One engine covers MKV, HEVC, AV1, AC-3/E-AC-3/DTS/TrueHD, ASS/PGS subtitles, hardware decode, HDR, speed, 200% volume, snapshots and yt-dlp; no codec work in the app itself |
| Control channel | **mpv JSON IPC over a per-session named pipe** (`--input-ipc-server`) | Stable, documented, line-delimited JSON; commands, property observation and events; no C FFI/ABI, no linking GPL code; mpv crash does not kill the UI |
| Video surface | **mpv child-window embedding**: start `mpv.exe` with `--wid=<Tauri window HWND as uint32>` so mpv draws into a child HWND **beneath the transparent WebView2** in the main Tauri window | HTML/CSS remains the whole UI; video stays on the GPU with zero frame copies; mpv renders ASS/PGS subtitles itself; mpv's child uses `WS_CHILD | WS_VISIBLE` without `WS_CLIPSIBLINGS`, which is the style the D3D-under-WebView2 probes require |
| UI over video | Transparent, frameless Tauri window; HTML top bar, bottom controls, panels, OSD and menus are ordinary DOM overlays; opaque page background on Home, Library and audio-only screens hides the video surface | Matches the proposed design (bars over picture, rounded cards, custom icons, no native chrome) |
| State/history | App-owned SQLite (or JSON for the first prototype): continue watching, recents, favorites, seen/unseen, settings, queue | The "Continue Watching" popup, real remaining time, clearing entries, hiding missing files and "Mark as unseen" are product features; mpv's watch-later alone cannot drive them |
| Media tools (optional) | `ffprobe.exe` + `ffmpeg.exe` sidecars for library metadata/thumbnails and later trim/compress/extract-audio; `yt-dlp.exe` for online URLs | Keeps scanning and editing out of the player process; all are separate executables with their own licence notices |
| Licence | **GPL-3.0-or-later for the app** is the simplest fit if source can be published when binaries are distributed. If the app must stay closed, keep mpv/FFmpeg/yt-dlp as **separate unmodified executables** and ship notices/source links (see §8) | Official mpv/FFmpeg builds are GPLv3-family or LGPLv3; details and the private-repo question are in §8 |

### Why not the obvious alternatives

- **HTML5 `<video>` in WebView2 is not sufficient.** It can play H.264/VP9/AV1/AAC/Opus/FLAC in friendly containers, but has no dependable HEVC (needs the Microsoft HEVC extension and a working hardware path), no usable AC-3/E-AC-3/DTS/TrueHD, no PGS/VobSub/ASS rendering, no general audio-track switching, a hard 100% volume ceiling, and browser-controlled decoding/HDR. MKV is only partially supported. Remuxing/transcoding inside the app would still inherit HEVC/OS codec gaps and add an FFmpeg dependency. See §3.
- **Electron + HTML + libmpv** can make video a real DOM texture with Electron's `sharedTexture` API, but that API is experimental, the libmpv addons are young and ABI-bound to Electron, the bundle is much larger, and it abandons the MarkIt/Tauri workflow. It only trades one hard problem (native video under WebView2) for another (native N-API/GPU-texture addon per Electron upgrade). See §4.2.
- **Native WinUI 3/WPF/Win32 + libmpv/libVLC** is proven (mpv.net does it), but throws away the HTML/CSS UI workflow and the Tauri release pipeline. It is the right answer only if the team decides the UI should be native. See §4.3.
- **In-process `libmpv` via the render API** is the best long-term renderer (own D3D11 texture, DirectComposition visual under WebView2, exact control of composition, opacity and rounded clipping), and mpv 0.42 now has a D3D11 render-API backend. It is also the most native code to write. It is an upgrade path, not the v1 starting point. See §4.1 and §6.5.

### The one risk to retire first

On Windows, WebView2 is a child HWND and mpv is another child HWND. "Video visible under transparent HTML" is ordinary Win32 **airspace/z-order composition**, and real projects report both success and failure with different setups:

- Frame Player, L-MPV, Stremio's shell and AIOStreams ship or document mpv video behind a transparent WebView2; Frame Player's architecture doc describes the whole UI as composited over mpv's child view.
- Scrim tried an app-owned video child under WebView2, forced it to `HWND_BOTTOM`, and got a solid black stage; its working design is a separate borderless video-stage top-level window that **owns** the transparent Tauri window.
- A separate wry/tao probe found that a D3D12 flip-model child **without `WS_CLIPSIBLINGS`** shows through a transparent WebView2, while the same child with `WS_CLIPSIBLINGS` does not.
- Tauri 2.12 added `no_redirection_bitmap` (Windows), which avoids the old redirection-bitmap/blur-behind path and the white flash on transparent windows; wry still hosts WebView2 in windowed mode (there is an open, unmerged DirectComposition hosting PR).

**Therefore:** Phase 0 of the build is a 2–3 day composition spike with the real `mpv.exe` on Windows 10 and 11 (§9). If the single-window model passes the checklist, use it. If it fails on any target machine, keep the entire engine/IPC layer and switch only the compositor to the **two-top-level stage** design (video stage below, transparent Tauri window owned by it). Do not build UI features on an unverified compositor.

---

## 2. Requirements that drive the stack

| Requirement (from to-do) | Stack implication |
|---|---|
| MKV, HEVC, AV1, AC-3/E-AC-3/DTS, TrueHD | Must bundle FFmpeg demuxers/decoders and a renderer; cannot depend on Windows codec packs |
| Subtitles: embedded, external SRT/ASS, PGS/VobSub | libass + FFmpeg subtitle decoders in the engine; mpv handles all of these |
| Audio tracks and video tracks panel | Engine must expose a track list and selectable IDs; `<video>.audioTracks` is not usable in stock Chromium |
| Volume up to 200% via wheel; mute | Engine software gain with a configurable maximum; HTML volume stops at 100% |
| Speed presets 0.25x–5x with pitch preserved | Engine time-stretch; HTML works only in a narrower typical range and is browser-dependent |
| Snapshot original size + copy frame to clipboard | Frame grab from the engine's decoded output (including HDR tone mapping), then native clipboard write |
| Continue watching, popup, real remaining time, clear/missing files | App-owned database and UI; do not depend on mpv's own watch-later store |
| Queue, shuffle, loop, enqueue | App-owned queue is clearer for UI; mpv playlist can be used underneath or replaced with explicit `loadfile` |
| Fullscreen that restores a real window, resize from every edge, mini player, PiP, opacity, rounded corners | Windowing work in Rust/Win32; these are compositor-sensitive and must be in the Phase 0 spike |
| NSIS/MSI installer, GitHub release, in-app updater + `latest.json` | Tauri 2 bundler + updater; identical to MarkIt |
| YouTube URL, trim/compress/extract audio/transcribe | Optional sidecars: yt-dlp, FFmpeg; transcribe needs a separate speech-to-text tool and is not part of the player core |

---

## 3. What HTML5 `<video>` in WebView2 can and cannot do

WebView2 is Chromium/Edge's media stack plus Windows platform decoders. It is excellent at web codecs and poor at being a general-purpose media player.

| Capability | What stock WebView2 does | Consequence for this app |
|---|---|---|
| **MP4/MOV with H.264 + AAC** | Works reliably | Fine for web-style files only |
| **WebM: VP8/VP9 + Opus/Vorbis; AV1** | Works in current Chromium; AV1 software decode is built in, hardware decode depends on GPU/runtime | Good but not enough for a general player |
| **HEVC/H.265** | Conditional. Edge documentation: requires a valid HEVC Video Extension and a working HEVC decoder path; in practice hardware + Microsoft HEVC extension from the Store. No extension/GPU path means no playback. WebView2 follows the Edge platform path; current WebView2 has a Media Foundation hybrid HEVC decoder, but it is not a self-contained guarantee | Cannot rely on it: users should not have to buy/install a Store codec pack, and 10-bit/HDR HEVC is inconsistent |
| **AV1** | Supported in recent Edge/WebView2; hardware decode depends on device; Edge docs list AV1 as supported. Older WebView2 feedback shows AV1/AV1 codec-pack support was inconsistent in the past and needed runtime updates | Works in practice on a current runtime, but still verify the runtime version and test 10-bit/HDR |
| **MKV (Matroska)** | Historically treated as a download; Chromium added Matroska MIME/container recognition in M145 (Dec 2025) and can play some compatible `.mkv` via `<video src>`. The supported codec matrix is narrow (VP8/VP9/AV1, AAC/Opus/FLAC/MP3/Vorbis; AC-3/E-AC-3/DTS only behind platform flags) | Some MKVs play, many do not. No rely-on support for HEVC/AC-3/DTS/PGS |
| **AC-3, E-AC-3, DTS, TrueHD** | Not available to `<video>` in stock Edge/WebView2. Third-party measurement with Edge 155 (Oct 2026): `canPlayType` empty for `ac-3`, `ec-3`, `ac-4`, `dtsc`, `dtsh`, `dtsl`, `mlpa`; video plays silently. Chromium has platform AC-3/E-AC-3 flags, but stock WebView2 does not expose a usable multi-track local-file experience; DTS/TrueHD are absent | Show-stopper. Most WEB-DL/Blu-ray rips are E-AC-3/DTS/TrueHD and would be silent |
| **Subtitles** | `<track>` supports **WebVTT only**. SRT must be converted; ASS/SSA loses styling/positioning/fonts (or needs a JS renderer); PGS/VobSub bitmap subtitles cannot be rendered; embedded Matroska subtitle tracks are not exposed as a usable track picker | Show-stopper for a player that promises "subtitles work" |
| **Multiple audio tracks / video tracks** | `HTMLMediaElement.audioTracks` and `videoTracks` are disabled by default in Chromium/Edge; there is no normal UI to choose among embedded tracks | The Tracks panel cannot be built on HTML media properties |
| **Volume above 100%** | `HTMLMediaElement.volume` is hard-capped at 1.0. Only workaround is routing through Web Audio `MediaElementAudioSourceNode` → `GainNode`, with clipping risk and a separate audio path | Extra complexity for a feature mpv gives natively (`volume-max=200`) |
| **Playback speed** | `playbackRate` + `preservesPitch=true` works well in the usual 0.25x–4x range; extreme rates vary by browser and some engines mute outside a useful range | Usable, but 5x/0.25x quality and behavior are engine-dependent |
| **Snapshot** | `canvas.drawImage(video)` in a 2D canvas, then `toBlob`/clipboard; cross-origin streams can taint the canvas; not the original decoded frame with HDR/tone mapping; no subtitles/OSD unless drawn | Can work only for media the `<video>` can decode; not reliable for URL streams, HDR or external tracks |
| **Hardware decoding/HDR** | Browser chooses decoder; no explicit preference or current-decoder API to show the user; HDR/10-bit behavior is runtime- and device-dependent | Poor control and poor diagnostics versus `hwdec=auto-safe` + `hwdec-current` |
| **Resume, queue, history, mini player** | Application code either way | Not a differentiator |

**Verdict:** HTML5 video is useful for a web page, not for a replacement for VLC/mpv. Its missing codecs are precisely the ones in the target files. Server-side remux/transcode (converting MKV to fMP4, AC-3 to AAC, PGS to VTT on the fly) is a workaround used by some apps, but still leans on WebView2 for HEVC/AV1 or requires full transcode; it adds startup latency, CPU/GPU cost, seek complexity and a bundled FFmpeg anyway. Use a real engine.

---

## 4. Embedding options compared

### 4.1 mpv: three embedding methods (plus two control transports)

`wid` (child window) and JSON IPC are **orthogonal**: `wid` decides where video is drawn, IPC decides how commands reach mpv. A render API replaces `wid`; an in-process `libmpv` build replaces IPC with C function calls.

| Approach | How it works | Pros | Costs / risks | Fit for this app |
|---|---|---|---|---|
| **1. Separate `mpv.exe` + `--wid` child window + JSON IPC** (recommended v1) | Rust spawns bundled mpv with `--wid=<HWND>` and `--input-ipc-server=\\.\pipe\<random>`; mpv creates its own child HWND under the Tauri window, draws with `gpu-next`/D3D11, renders subs; Rust talks JSON over the named pipe | No FFI/ABI; no GPL linking; crash isolation; official full build includes codecs, libass, yt-dlp hook; mpv can be updated by replacing the sidecar; simplest to debug; cross-process `wid` is explicitly handled by mpv (WinEvent hook for parent moves) | One extra process; millisecond IPC round trips; `screenshot-raw` is not usable over IPC (use `screenshot-to-file`); JSON parsing/state mirroring is ours; pipe has no auth (use a random per-session name, never expose the `run` command to the frontend) | **Yes — v1** |
| **2. In-process `libmpv` + `--wid`** | Rust loads `libmpv-2.dll` and calls `mpv_create`/`mpv_initialize`/`mpv_wait_event`; passes HWND via `wid=|raw|` | Lowest latency; direct C API and property observation; real `screenshot-raw`; Frame Player proves this works in Tauri 2 on Windows and macOS | Unsafe FFI/wrapper; Frame Player documents wrapper bugs (`node` format stack corruption, broadcast `script-message` crash), queue overflow and stale mirrors; an mpv crash takes the whole app down; linking obligations if GPL build; must ship/update `libmpv-2.dll` and import lib | Later only if IPC latency or snapshot overhead actually matters |
| **3. In-process `libmpv` + render API** | App owns `ID3D11Device`, creates `mpv_render_context` with `MPV_RENDER_API_TYPE_D3D11` (new in mpv 0.42), renders each frame into an app-owned texture/swapchain, presents it under WebView2 via a child HWND or DirectComposition visual | mpv upstream recommends render API for GUI embedding; direct control of presentation, color, opacity, rounded clipping and overlays; can use advanced control for zero-copy/DRM; no `wid` child-window quirks; same texture can feed future composition hosting | Most native code: D3D11 device/swapchain, D3D11 render-API lifetime, render thread, resize/DPI/HDR, presentation under WebView2. wry does not yet offer DirectComposition WebView2 hosting (PR open). Render API is OpenGL by default on older libmpv builds; D3D11 needs 0.42+ and headers/build support | **Upgrade path** if v1 works but needs seamless opacity/rounded corners/frame-exact presentation; not the first build |
| **4. `mpv.exe` without `wid`** (mpv's own top-level window) | mpv opens its own window; app talks IPC | Trivial to start | No HTML overlays; two separate windows; cannot match the design | No |

**Key facts behind the table**

- `--wid` on Win32 takes an HWND cast to `uint32_t`; mpv explicitly warns that negative values are rejected. A 64-bit HWND that is passed sign-extended can silently make mpv open a **separate decorated window** instead of embedding — Frame Player hit this exact bug (its fix: `hwnd as usize as u32`, then to `i64`). Always pass the 32-bit handle as a non-negative integer, including in the sidecar command line.
- In mpv 0.42's `video/out/w32_common.c`, embedded mode creates the child window with `WS_EX_NOPARENTNOTIFY` and style `WS_CHILD | WS_VISIBLE` (no `WS_CLIPSIBLINGS`), and installs a WinEvent hook if the parent window belongs to another process. That supports the external-sidecar + `wid` route.
- mpv's own docs recommend the render API over window embedding "in general" because window embedding is OS/GUI-toolkit dependent, but also say window embedding is simpler and can be preferable where it works. On Windows/Tauri it is the pragmatic choice; the composition spike is the gate.
- JSON IPC details: commands and responses are single-line JSON separated by `\n`; commands can carry a `request_id` so replies can be matched while events arrive asynchronously; `observe_property` gives `property-change` events; async commands are supported. The manual explicitly warns IPC is insecure (it can run `run`), so it is a local-only channel.

### 4.2 Electron + HTML + libmpv

- Electron renders Chromium, so plain `<video>` has the **same codec/subtitle/audio-track limits** as WebView2. Electron does not solve the codec problem; it must also embed libmpv.
- Electron 37+/40+ exposes `sharedTexture` (`importSharedTexture` → `sendSharedTexture` → renderer `VideoFrame`/WebGPU/WebGL/2D canvas), which can make libmpv frames a real DOM texture and make HTML overlays trivial. Current examples: `electron-libmpv` (N-API, `mpv_render_context`, zero-copy shared NT handle on Windows; pre-1.0), `electron-mpv-video` (shared-texture mode needs Electron 40+, tested against 40.10.5), `sbtlTV/mpv-texture`. IPTVnator documents the older Windows path as a native Node addon + `wid` child HWND, with in-process libmpv risks and Linux symbol conflicts.
- Costs: 100+ MB Electron runtime, higher memory, a native addon rebuilt for each Electron ABI, experimental `sharedTexture` API churn, and leaving the Tauri/MarkIt toolchain and update pipeline. The native addon is as much work as (or more than) Tauri's native surface work.
- **Verdict:** technically interesting, not the most practical for a MarkIt-style Tauri app. It only wins if "video must be a DOM element" becomes a hard requirement.

### 4.3 Native Windows UI + engine

- **WinUI 3 / WPF / WinForms / raw Win32 + libmpv** is how mpv.net works: C# wraps libmpv via P/Invoke, passes the main form HWND as `wid`, and forwards window messages to mpv's child window. It is stable, debuggable in Visual Studio and has first-class Windows integration, but UI iteration is slower than HTML/CSS and none of the Tauri/NSIS/updater work from MarkIt is reused.
- **Native + libVLC** (LibVLCSharp) is the other proven route; VLC handles HWND embedding and has a render-callback API in VLC 4, but mpv has the stronger fit for this feature list (see §5 and §7).
- **Verdict:** choose native only if you decide the app should not be a Tauri app. It is not a better choice for this team merely because video is native.

### 4.4 Comparison summary

| Criterion | WebView2 `<video>` | Tauri 2 + mpv.exe sidecar (`wid` + IPC) | Tauri 2 + in-process libmpv (`wid`) | Tauri 2 + libmpv render API | Electron + HTML + libmpv | Native + libmpv/VLC |
|---|---|---|---|---|---|---|
| MKV/HEVC/AV1/AC-3/E-AC-3/DTS/TrueHD | No to partial | **Yes** (with full mpv build) | **Yes** | **Yes** | Yes, via addon | Yes |
| ASS/PGS/VobSub subtitles | No | **Yes** (mpv/libass) | **Yes** | **Yes** (rendered into frame/texture) | Yes, via addon | Yes |
| Audio/video track picker | No (disabled) | **Yes** | **Yes** | **Yes** | Yes, via addon | Yes |
| Volume to 200% | Workaround only | **Yes** (`volume-max=200`) | Yes | Yes | Yes, via addon | Yes |
| Hardware decode control/status | Browser-only | **Yes** (`hwdec`, `hwdec-current`) | Yes | Yes | Yes, via addon | Yes |
| HTML/CSS UI over video | Native | **Works** (spike-gated; fallback stage window) | Works (same compositor) | Works (best composition, most work) | Natural (DOM texture, experimental) | No (native widgets) |
| Implementation effort | Low, but fails requirements | **Low–medium** | Medium–high (FFI/wrapper pitfalls) | High | High (native addon + new stack) | High (new UI stack) |
| Bundle / memory | Small | Small+ (mpv sidecar) | Small+ | Small+ | Large (Electron) | Small |
| Licence simplicity | Clean | **Cleanest** (separate processes) | Linking GPL/LGPL analysis | Linking GPL/LGPL analysis | Same as libmpv + Electron | Same as engine |
| Reuse of MarkIt workflow | Yes | **Yes** | Yes | Yes | No | No |

### 4.5 Watch list, not v1

- **WebView2 TextureStream** (experimental): `get-air/tauri-video-plugin` uses a GStreamer engine on Windows and presents D3D11 NV12 textures through WebView2's experimental `msWebView2TextureStream` into a **real `<video>` element**, eliminating the native-surface/transparent-WebView dance. It is experimental, GStreamer-based, currently needs a pinned fixed-version WebView2, and is not mpv. If it matures, it could replace the compositor layer.
- **wry WebView2 composition hosting** (`tauri-apps/wry` PR #1762, open as of Dec 2026): would let the webview sit as a DirectComposition visual above a D3D swapchain visual in one window. That is the clean long-term substrate for the render-API path.

---

## 5. How VLC, mpv.net and IINA embed playback

### VLC / libVLC

- VLC is the GUI; **libVLC** is the embeddable engine, licensed LGPLv2.1+ (the VLC app is GPLv2+).
- Classic embedding is window-handle based: `libvlc_media_player_set_hwnd()` gives libVLC an HWND (the manual requires `WS_CLIPCHILDREN` on it). VLC's Win32 video-output modules create a child window under that parent, pump its messages on a dedicated vout thread, and render in it. LibVLCSharp and other bindings wrap this.
- VLC 4 adds `libvlc_video_set_output_callbacks()` with D3D11/OpenGL engines, letting an app supply its own device/swapchain and render into a shared texture (VLC's `doc/libvlc/d3d11_player.cpp` sample). This is still newer than the stable v3 HWND path.
- Lesson: HWND child-window embedding + a separate engine process/library is the industry-standard simple route; custom texture rendering is an advanced option.

### mpv.net

- Windows-only C# player, GPL-2.0, built on **libmpv** (the README says almost all mpv features apply). It requires .NET Desktop Runtime 10.0; recent release notes mention libmpv v0.41.
- `MainPlayer.Init(formHandle, ...)` sets `force-window=yes`, passes the WinForms `Handle` as `wid`, initializes libmpv, then runs event loops on background tasks. `MainForm` finds mpv's child window via `FindWindowEx(Handle, ..., "mpv", ...)` and forwards keyboard/mouse messages to it. The UI is WinForms/WPF; much of the on-screen control behaviour comes from mpv's own OSC and scripts.
- Lesson: a desktop UI + in-process libmpv + `wid` works very well when the UI toolkit is Win32-backed (WinForms/WPF); the same pattern is what Tauri is imitating with a WebView2 layer.

### IINA

- macOS-only Swift/AppKit player, GPLv3, built on **libmpv in-process**. Each window has a `PlayerCore` and one `MPVController`/mpv handle.
- Because macOS has no usable `wid` embedding, IINA uses the **render API**: `mpv_render_context` draws into a `CAOpenGLLayer` (`ViewLayer`) below the AppKit UI, with a display link and a dedicated render queue. A separate queue drains `mpv_wait_event` so the limited event queue does not overflow.
- Lesson: render API is what you graduate to when you need exact composition inside a custom UI; it costs platform-specific graphics code. IINA's model (engine controller separated from UI/window controller) is a good architectural template even when using IPC.

### Modern Tauri 2 references

- **Frame Player** (GPL-3.0): Tauri 2 + in-process libmpv; mpv draws into a child view behind a transparent webview, entire UI in HTML. Documents the hard-won rules: unsigned 32-bit `wid`; never read `node` format through its wrapper; don't broadcast `script-message`; resync mirrors after `queue-overflow`; adapt exact vs keyframe seeks; async screenshots; `keep-open=always`; Windows fullscreen/maximized fixes and a black "veil" window during transitions. Its README confirms Windows x64/ARM64 and macOS builds; Windows is the primary evidence for this pattern.
- **Scrim**: transparent Tauri window + mpv; its `docs/compositing.md` explains why the single-window child-under-WebView failed for them and why a video stage window owning the transparent UI window works. Essential reading for the fallback compositor.
- **SIIISHUB**: Tauri 2 + libmpv; Windows renderer creates a D3D11 texture + composition swapchain and places it under WebView2 with DirectComposition. Shows the more robust (but heavier) one-window texture route.
- **tauri-plugin-mpv** (separate process + JSON IPC) and **tauri-plugin-libmpv** (in-process + wrapper) exist as third-party starting points; Windows is their tested platform. Even if not used directly, they validate both integration styles.

---

## 6. Recommended architecture in detail

### 6.1 Components

```
┌──────────────────────────── Tauri main window (one top-level HWND) ───────────────────────────┐
│  WebView2 child HWND — transparent HTML/CSS/TS UI                                                │
│    top bar (back, logo, title)  ·  bottom controls  ·  tracks/playqueue panels  ·  OSD/menus    │
│  ─────────────────────────────────────────────────────────────────────────────────────────────  │
│  mpv child HWND — video + ASS/PGS subtitles rendered by mpv.exe (vo=gpu-next, D3D11)            │
│  (opaque page screens — Home, Library, audio-only — cover this surface completely)               │
└──────────────────────────────────────────────────────────────────────────────────────────────────┘
        ▲ Tauri commands / events                         ▲ named-pipe JSON IPC
┌───────┴───────────────────────┐              ┌──────────┴──────────────────────────┐
│ Rust core (src-tauri)         │              │ mpv.exe sidecar (pinned full build) │
│  MpvController: spawn, Job    │─────────────▶│  --wid=<Tauri HWND u32>             │
│  Object, IPC client, observe, │  launch      │  --input-ipc-server=\\.\pipe\<rand> │
│  resync, crash restart        │              │  vo=gpu-next, hwdec=auto-safe, etc. │
│  LibraryStore (SQLite/JSON)   │              │  built-in ytdl_hook.lua             │
│  Tools: ffprobe / ffmpeg /    │              └─────────────────────────────────────┘
│  yt-dlp sidecars (optional)   │
└───────────────────────────────┘
```

- **Frontend never talks to mpv directly.** All playback calls go through typed Tauri commands; state arrives as Tauri events from the Rust controller. Capabilities should expose only app commands, not arbitrary shell execution.
- **mpv is configured by the app, not by a user's global `mpv.conf`.** Use `--no-config` (or an app-owned config directory), `--idle=yes`, `--force-window=yes`, `--keep-open=always`, `--no-osc`, `--osd-level=0`, `--input-default-bindings=no`, `--input-builtin-bindings=no`, `--input-vo-keyboard=no`, `--vo=gpu-next`, `--gpu-api=d3d11`, `--gpu-context=d3d11`, `--hwdec=auto-safe`, `--volume-max=200`, `--sub-auto=fuzzy`, `--embeddedfonts=yes`. Keep user preferences in the app and translate them into properties. (`--force-window=yes` creates the vo/window even for audio-only or while idle, which keeps the embedding stable.)
- **IPC profile:** observe only what the UI needs: `pause`, `time-pos`, `duration`, `eof-reached`, `speed`, `volume`, `mute`, `aid`, `sid`, `vid`, `track-list/count` and sub-properties, `chapter-list/count`, `metadata`, `media-title`, `path`, `playlist-pos`, `playlist-count`, `paused-for-cache`, `hwdec-current`, `video-params/*`, `dwidth`, `dheight`, `video-rotate`, `current-tracks/*`. Read list properties through sub-properties (or robust typed parsing); re-read mirrors every second and on `queue-overflow` because mpv can drop property-change events (Frame Player documents stale mirrors and the overflow crash risk). Use `cycle` for toggle-like actions where possible rather than writing `!mirror` back. Always send `request_id`.
- **Process lifetime:** put mpv in a Windows Job Object with kill-on-job-close; terminate cleanly and close the job on app exit; unique named pipe per app run (`\\.\pipe\<app>-<pid>-<random>`); wait/retry for pipe availability after spawn; on mpv crash show a non-fatal error and offer reload at the last known position. Never expose `run` or arbitrary commands from the webview.

### 6.2 Window and compositor

**Primary (single window, spike-gated):**

- Tauri window built from Rust: `transparent(true)`, `decorations(false)`, `no_redirection_bitmap(true)` (Tauri 2.12+; avoids the old redirection bitmap/white flash and uses the DComp-friendly transparent path), optional `shadow(false)` for square glass, and a background color only if not transparent. CSS root/body are transparent only on the playing route; all non-video screens paint an opaque background so nothing behind leaks through.
- Pass the Tauri top-level HWND, cast to `u32` and then a non-negative integer, to `mpv.exe --wid=...`. mpv creates its child view (no `WS_CLIPSIBLINGS`) and fills the client area, letterboxing inside it. HTML overlays sit on top because they are in the WebView2 layer.
- If z-order testing shows the mpv child above the WebView, lower the mpv child (broker-owned HWND) below WebView2 *without* adding `WS_CLIPSIBLINGS` to it, and re-check after window creation. If the WebView still paints over it or the stage is black, fall back immediately.
- Video fills the whole client behind HTML. Bars, title and controls are HTML overlays. Opaque side panels simply cover the picture. Audio-only screens cover the whole client with the app's own artwork/visuals; mpv runs without visible video (`vid=no` or audio-only file and `audio-display=no` for cover-art handling).

**Fallback (two top-level windows, same engine/IPC):**

- A borderless black **video stage** top-level window (`WS_POPUP`, `WS_EX_TOOLWINDOW | WS_EX_NOACTIVATE`, black brush) is passed to mpv as `--wid`; mpv's child fills it.
- The transparent Tauri window is made **owned by** the stage (`GWLP_HWNDPARENT = stage HWND`), so Windows keeps the UI above the video without a global always-on-top. Give the Tauri window `WS_EX_APPWINDOW` if needed for a taskbar button/Alt-Tab entry.
- Rust positions the stage from the UI's stage rectangle (CSS rect × DPR mapped through `ClientToScreen`), and re-applies on `Moved`/`Resized`, DPI changes, minimize/restore, maximize/fullscreen and mini-player transitions. Closing order matters: stop mpv, unhook the owner relationship, then destroy the stage. Scrim's doc covers the verified geometry math.
- This is more moving parts (two windows to carry through fullscreen/minimize, opacity across two surfaces) but deterministic compared with fighting WebView2 airspace.

**Fullscreen / resize specifics:** The VLC "stuck fullscreen" bug is a warning that state transitions must be explicit. Frame Player's notes are a checklist: keep fullscreen and maximized state separate, re-apply a real restored window size when leaving fullscreen, use an opaque shutter/veil during transitions because the webview and video surface do not update on the same frame, and handle DPI/trackbar/work-area quirks. Rounded corners and window-level opacity over a native child surface are **not CSS effects**; either budget native clipping/layering (DWM region/window opacity with video surface constraints) or keep opacity as an overlay/controls effect in v1 and design the default rounded look around Windows 11's DWM frame. Put both in the spike.

### 6.3 Addressing the known single-window conflicts

- Scrim's failure involved an **app-owned** video child explicitly forced to `HWND_BOTTOM`, and its own compositing doc concludes windowed WebView2 cannot reveal a sibling underneath. The wry/tao probe contradicts that for a D3D12 flip-model child **created without `WS_CLIPSIBLINGS`**; mpv's child is created without that flag (and Stremio/Frame Player/L-MPV report the mpv case working). The differences are likely child style/z-order, WebView2 runtime version, and Tauri/Tao transparency path.
- Using Tauri 2.12's `noRedirectionBitmap` and letting mpv itself create the child (instead of creating a custom child with `WS_CLIPSIBLINGS`) gives the best odds. Still treat it as empirical: test on the oldest supported Windows 10 and current Windows 11, at 100%/150%/200% scaling, with the actual WebView2 runtime, not only in a dev VM.

### 6.4 Video quality and engine profile

- `vo=gpu-next` (libplacebo) + D3D11 for scaling, color management, HDR tone mapping and Dolby Vision where supported; `hwdec=auto-safe` for D3D11VA zero-copy where available with software fallback. Show `hwdec-current` and actual video codec in the Media Information dialog.
- mpv 0.42.0 (5 Nov 2026) is current: it added the D3D11 render-API backend, libcurl networking with TLS verification on by default, Dolby Vision Profile 7 enhancement-layer support in gpu-next and many HDR fixes; it requires FFmpeg 6.1+ and libplacebo 7.387+. Pin an exact build and checksum (official CI full build or a trusted Windows build such as shinchiro/zhongfly; official full builds are the most complete).
- HDR: `gpu-next` + D3D11 handles HDR10/HLG/HDR10+ and many Dolby Vision files, with tone mapping to SDR when needed. HDR pass-through depends on Windows HDR/display/GPU; test on an HDR display and keep SDR tone mapping as fallback. Do not promise a specific DV profile set without a test matrix.

### 6.5 If/when to leave `wid` + IPC

- Move from external process to **in-process libmpv** only if IPC latency or process management becomes a measured problem (for ordinary play/pause/seek/track/speed/volume it is not). The UI-facing command/event contract should stay unchanged so the controller can be swapped.
- Move from `wid` to **render API** if the single-window composition cannot deliver the visual requirements (true rounded clipping over video, window-level opacity, overlays that blend with the picture, frame-exact stepping, screen capture). mpv 0.42's D3D11 backend renders into an app-owned `ID3D11Texture2D`; present it via a composition swapchain placed under WebView2 with DirectComposition (SIIISHUB pattern), or via a dedicated child/swapchain. Expect substantial D3D11/threading/DPI/HDR work; keep it as a separate phase.

---

## 7. Feature-by-feature implementation map

### 7.1 Containers and codecs

- Use the **full mpv build**; do not assemble codec DLLs separately. FFmpeg in that build supplies Matroska/MP4/AVI/MPEG-TS/MOV/etc. demuxing and decoding for H.264, HEVC (including 10-bit), AV1 (with dav1d), VP8/VP9, AC-3, E-AC-3, DTS/DTS-HD, TrueHD, AAC, FLAC, Opus, Vorbis, PCM and more.
- FFmpeg's own documentation lists AC-3/E-AC-3/DTS/TrueHD decoders and Matroska support; mpv's manual on `--audio-spdif` notes lossless DTS-HD decoding via FFmpeg's DCA decoder. `audio-spdif` (AC-3/E-AC-3/DTS/DTS-HD/TrueHD passthrough) is optional for HDMI receivers; the default is decoded PCM, which is what laptop/desktop speakers need.
- Verify with real samples: H.264/AAC MKV, HEVC 10-bit MKV, AV1 MKV/MP4, AC-3 5.1, E-AC-3 5.1/Atmos, DTS-HD MA, TrueHD, multi-audio MKV, 4K HDR10, 24/25/60 fps. Include Cyrillic/Unicode paths and long paths.

### 7.2 Track selection (audio/video/subtitles)

- After `file-loaded`, build the Tracks panel from `track-list`: for each track read `id`, `type` (audio/video/sub), `codec`, `lang`, `title`, `default`, `forced`, `selected`, `external`, `external-filename`; for video also resolution via `video-params`/`dwidth`/`dheight`.
- Select audio with `aid=<id>` (or `aid=no`), video with `vid=<id>` (or `vid=no`), subtitles with `sid=<id>` (or `sid=no`). Use `alang`/`slang` for default language preference when a file opens. External audio: `audio-add <path> [select] [title] [lang]`; external subtitles: `sub-add <path> [select] [title] [lang]`; `sub-auto=fuzzy` auto-discovers matching sidecar subtitle files. `secondary-sid` can show a second subtitle track later.
- All audio tracks at once is **not a native mpv feature**. It requires a `lavfi-complex` mixing graph (e.g. `amix`) and complicates selection, filters and hardware paths. Research it later as an advanced option; do not design the audio panel around it.
- Stereo/downmix: mpv/FFmpeg downmixes multichannel to the output device by default; `audio-channels`/`audio-spdif` are advanced settings later. A simple "Stereo" mode toggle is possible but keep it out of v1 clutter.

### 7.3 Subtitles

- Embedded and external SRT/ASS/SSA/VobSub/PGS are handled by mpv/FFmpeg/libass. Keep `sub-ass=yes` (default) for styled ASS, `embeddedfonts=yes` to use fonts attached to MKV/ASS, and optionally a bundled `sub-fonts-dir`.
- Subtitle rendering happens **inside mpv's video surface**, below HTML. That means styled signs/positioning work without a browser renderer. Set subtitle margins/position (`sub-pos`, `sub-margin-*` or equivalent) so subtitles are not hidden by the app's bottom bar; or let controls auto-hide/fade. Also offer subtitle delay (`sub-delay`), scale (`sub-scale`) and visibility later if needed.
- Snapshot `video` flag captures the frame **without** subtitles; `subtitles` includes them. Default Save Frame should use `video`; if users expect subtitles burned into a saved screenshot, offer it as a choice.
- Bitmap subtitles (PGS/VobSub) are fixed-resolution images: mpv can scale them, but they are not restylable text. This is normal for all players.

### 7.4 Playback speed

- mpv property `speed` accepts 0.01–100. With `--audio-pitch-correction=yes` (default), any speed different from 1 inserts the **scaletempo2** audio filter automatically to preserve pitch.
- UI presets from the to-do: 0.25, 0.5, 0.75, 1, 1.25, 1.5, 1.75, 2, 3, 5 (or YouTube-like list). Setting `speed` is enough; show a brief OSD "Speed: 1.5×" and update the button label. 5× video decode may drop frames on weak hardware, and 0.25× audio quality depends on scaletempo2; test.
- Decide whether speed resets to 1× on opening a new file (recommended for predictability) or persists as a setting. Do not persist speed into resume data unless intended.

### 7.5 Volume up to 200% and mute

- Set `--volume-max=200` at startup (default is 130; range is 100–1000). `volume=0..200` is then valid over IPC; 100 = unity gain, 200 = +6 dB. `volume-gain-max` defaults to 12 dB on top of normal volume if a separate gain control is ever added.
- Keep `mute=yes/no` as an mpv property (not volume=0), so unmuting restores the level. Mouse wheel over the window/volume control adjusts by a step (e.g. 5%), the top-right OSD shows "Volume: 150%", and clicking the icon toggles mute. Persist volume/mute as app settings.
- 200% is **digital software gain**: quiet dialogue can be made audible, but already-loud material will clip/distort. That is expected; if it becomes a complaint, add an optional limiter/downward compressor via mpv audio filters later (not in v1).
- Contrast with HTML: `HTMLMediaElement.volume` cannot exceed 1.0; only a Web Audio gain graph can approximate this, with extra latency/clipping complexity.

### 7.6 Snapshots (save original-size frame; copy frame to clipboard)

- **Save frame:** send mpv `screenshot-to-file <absolute path> video` (the `video` flag gives the original-resolution decoded picture without OSD or subtitles; the format is chosen from the file extension). Choose a unique filename from the app (template/metadata/timestamp); add an option to include subtitles if wanted. For PNG, consider `--screenshot-high-bit-depth=no` (8-bit, much smaller/faster) unless preserving HDR/10-bit; `--screenshot-png-compression` can trade time for size (Frame Player measured 4K PNG at default level 7 ≈ 1.46 s vs level 3 ≈ 0.73 s; level 3 is a good default).
- **Copy frame:** there is no reliable image-to-clipboard command over JSON IPC (`update-clipboard` in mpv 0.42 is for text). Use the same screenshot path to a temp file (JPEG or low-compression PNG) and write the image to the Windows clipboard from Rust (e.g. `arboard` or Win32 clipboard APIs). Temp file is deleted after clipboard ownership is set. Do not try `screenshot-raw` over IPC: mpv documents it as client-API/script only and it returns a large raw pixel node.
- **Do not block playback:** run screenshots asynchronously (`async` command flag/request id) and wait for completion/file appearance on a worker. Frame Player measured that a plain 4K JPEG screenshot can drop about one frame per shot while an async command drops none. Debounce repeated clicks and show a small "Saved/Copied" toast.
- **HDR:** `screenshot-to-file` captures what the video output produced (including tone mapping), so saved HDR frames look like the displayed SDR image unless HDR-preserving output is configured. Test on HDR content; do not use a WebView canvas for snapshots (it cannot decode the file and loses HDR/color fidelity).

### 7.7 Resume / Continue Watching

- Build an app-owned store (`watched(path PRIMARY KEY, position, duration, title, updated_at, seen, ...)`) keyed by normalized absolute path; optionally verify file size + mtime before trusting an entry. Update every ~5–10 s while playing, on pause, on seek end and on clean shutdown. This gives the Home screen real metadata and avoids mpv's filename-hash watch-later files.
- On opening a file: if a saved position exists above a small threshold (e.g. ≥ 15 s) and not near the end, pause/start at the position and show the "Continue from hh:mm:ss / Start over" popup. Pass `start=<seconds>` as a per-file option on `loadfile` (or set `start` before loading and reset to `none` afterward). Show **remaining** time as `max(0, duration − position)`; never show negative values. Mark as seen at a high threshold (or by user), and allow "Mark as unseen" to clear it.
- Remove entries for missing/deleted files on Home load and when clearing; "Clear" clears all; clearing one item is a normal DB delete. "Open recent" can be a separate table/list from Continue Watching.
- mpv's own `--save-position-on-quit` / watch-later can be a safety net (`--watch-later-dir` under app data, `--watch-later-options=start` so it does not override volume/tracks), but do **not** make it the source of truth; it does not know about favorites/seen status, stale files, remaining-time formatting or UI popups. If used, disable its automatic resume or reconcile carefully so it does not double-seek.

### 7.8 Queue / playqueue, end-of-file and music

- An **app-owned queue** (SQLite/in-memory list synced to UI) is recommended for the rich Playqueue panel (reorder, remove, shuffle, sort, loop, total duration, search). You can either drive mpv's playlist or issue `loadfile` for each entry; a practical model:
  - Use `keep-open=always` so mpv pauses on the last frame and `eof-reached` fires; the app shows its own end screen/next-item behavior and explicitly unpauses when loading the next file. (Pitfall from Frame Player: `pause=yes` can persist across `loadfile`; always set `pause=no` when starting the next item.) Loop-one can use `loop-file=inf`; loop-all is driven by the app or `loop-playlist=inf`.
  - For audio/music, use mpv's own playlist or `prefetch-playlist=yes` + `gapless-audio=yes` and `audio-display=no`; draw cover art/background in HTML instead of letting embedded cover art become the "video" (Frame Player found that mpv sizes the window to cover art). For long audio (audiobooks/podcasts) keep resume; for short songs skip resume.
- Queue item thumbnails/durations can be filled lazily with ffprobe/ffmpeg; don't scan a 300-item folder synchronously on the UI thread.

### 7.9 Metadata and Media Information

- Quick scan (without opening playback): `ffprobe.exe -v quiet -print_format json -show_format -show_streams <path>` gives duration, size, bitrate, container, per-stream codec, language, channels, resolution. Use it for Home/Playqueue cards and the Media Information dialog; cache by path+mtime+size.
- During playback: read `video-codec`, `audio-codec` / `current-tracks/audio`, `video-params/*`, `audio-params/*`, `container-fps`, `video-bitrate` (rolling average; may be absent at first), `file-size`, `duration`. Hide absent fields rather than showing "—" everywhere.

### 7.10 Hardware decoding, HDR, and media info

- Startup: `vo=gpu-next`, `gpu-api=d3d11`, `gpu-context=d3d11`, `hwdec=auto-safe`. On Windows 8+ `d3d11va` is the supported zero-copy path with gpu/gpu-next + D3D11/ANGLE; `d3d11va-copy` copies frames back to RAM and is a safer fallback if a driver misbehaves. `auto-safe` only picks actively supported hwdecs; `auto` is the first thing to try when diagnosing; `auto-unsafe` is debugging only. Default `hwdec-codecs` covers h264, vc1, hevc, vp8, vp9, av1, prores and others.
- Expose a setting: Automatic (default) / Hardware / Software; reflect `hwdec-current` in Media Information. `Ctrl+H`-style runtime toggle can map to setting `hwdec=no`/`auto`.
- HDR: `gpu-next` + D3D11 is the right pipeline for HDR10/HLG/HDR10+ and Dolby Vision content; tone mapping settings and Windows HDR state determine output. If HDR pass-through misbehaves, SDR tone mapping is the fallback. Do not advertise "all Dolby Vision profiles" without testing; Frame Player claims profiles 5/8 and mpv 0.42 adds profile 7 enhancement-layer support.

### 7.11 YouTube / yt-dlp

- Feasible: mpv has a built-in `ytdl_hook.lua` (`--ytdl=yes` by default) that calls `yt-dlp` for supported sites. Default `--ytdl-format` is `bestvideo*+bestaudio/bestvideo+bestaudio/best`. Point it at a bundled/updated `yt-dlp.exe` with `--script-opts=ytdl_hook-ytdl_path=<absolute path>` (the option name uses an underscore; default names are `yt-dlp`, `yt-dlp_x86`). Playback goes to the extracted media streams, so the YouTube page and its ads are not loaded.
- Practical costs: yt-dlp must be kept current (YouTube changes often), and its README now says full YouTube support needs `yt-dlp-ejs` plus a JavaScript runtime (Deno recommended; Node/Bun/QuickJS alternatives). Budget for an "Update online playback" updater and test; consider shipping Deno only if built-in YouTube fails in practice. The app's Tauri updater does not update sidecars automatically unless you design it to.
- Legal/ToS: downloading/streaming YouTube outside the site can violate YouTube's terms and local law depending on use; keep it optional, do not bundle cookies/DRM bypass, and do not make it a headline feature. yt-dlp source is Unlicense, but its PyInstaller-built `.exe` is GPLv3+ (see §8).

### 7.12 Optional extras (from the to-do list)

- **Lossless trim:** FFmpeg `-c copy` can cut at keyframes without re-encoding; exact cuts require re-encoding or smart rendering. UI must show keyframe limitations and write to a new file. This is a separate feature with its own acceptance tests; do not couple it to the player.
- **Compress / extract audio:** FFmpeg sidecar with explicit presets; encoder availability/licensing depends on the FFmpeg build (GPL builds include x264/x265, etc.). Show progress/cancel and never block playback IPC.
- **Transcribe:** not a player-engine feature; needs a speech model/runtime (e.g. whisper.cpp) and is CPU/GPU heavy. Separate research; skip for v1.

---

## 8. Licensing, especially for a private GitHub repository

> Not legal advice. This is an engineering summary of the projects' stated licences; consult a lawyer before commercial distribution or if a patent/licence question affects revenue.

### 8.1 Component licences (as of Dec 2026)

| Component | Licence / build facts | Practical consequence |
|---|---|---|
| **mpv** | Default: **GPLv2+**. Can be built without GPL-only files (`-Dgpl=false`) to be LGPLv2.1+, but that is not automatically a licence grant and disables some features (mostly Linux/other-platform outputs; Windows playback is largely unaffected). Official **0.42.0 Windows libmpv** builds: GPL build = **GPLv3** (mpv GPL parts + FFmpeg `--enable-gpl --enable-version3`); LGPL build = **LGPLv3** (`-Dgpl=false` + LGPL FFmpeg). Official full `mpv.exe` builds come from the `win64-gpl` build image — treat them as GPLv3-family and verify the notices in the archive. | Linking libmpv into the app pulls the app into GPL/LGPL obligations. Running a separate `mpv.exe` is the clean aggregation route. |
| **FFmpeg** | Core is **LGPLv2.1+** by default. `--enable-gpl` makes it GPLv2+; `--enable-version3` upgrades to GPLv3/LGPLv3; `--enable-nonfree` makes the binary **unredistributable**. External GPL libraries (libx264, libx265, libvidstab, etc.) force GPL. | Playback-only builds can be LGPL. Official mpv full builds are GPL-family; ship their notices/source. Do not build `--enable-nonfree`. |
| **yt-dlp** | Source: **Unlicense** (public domain). PyInstaller-bundled release executables contain GPLv3+ code and the combined binary is **GPLv3+**; bundled yt-dlp-ejs/meriyah/astring are Unlicense/ISC/MIT. | A separate `yt-dlp.exe` sidecar is fine with notices + source offer; if the app itself is GPL-3.0-or-later, there is no friction. |
| **VLC / libVLC** | libVLC engine **LGPLv2.1+** (some modules GPL); VLC app GPLv2+. Not used in the recommended stack; relevant only if comparing engines. | LGPL dynamic linking with relink rights if ever used. |
| **mpv.net / IINA** | mpv.net: GPL-2.0; IINA: GPLv3. Reference implementations, not dependencies. | Do not copy their code into a closed app; their architecture/docs can be learned from. |
| **Tauri / Rust / frontend crates** | Tauri: MIT/Apache-2.0; typical JS libs MIT; WebView2 Runtime is Microsoft-distributed under its own terms (free, normally preinstalled on Win10/11; fixed-version bundling adds ~180 MB and is optional). | Compatible with GPLv3 apps; keep third-party notices. |
| **Codec patents** | Copyright licences (GPL/LGPL) do **not** grant patent licences for HEVC/H.265 (multiple pools), H.264/AVC, AC-3/E-AC-3, DTS/DTS-HD or TrueHD. AV1 is designed royalty-free. VideoLAN's legal FAQ notes some bundled codecs are patented and that free/open-source implementations do not pay royalties. | Free/personal use is the low-risk case; selling or commercially distributing a player with these decoders may require patent licences. Get counsel before charging money. |

### 8.2 What "private GitHub repo" changes

- **Private repo, builds only for yourself:** the GPL's source-sharing obligations trigger on **distribution**, not on private use or private development. You can keep the repo private.
- **You send an installer to anyone (friends, Telegram, testers, users):** that is distribution. Recipients of GPL components must be able to get the corresponding source and licence texts. A private repo does not remove that obligation; GitHub collaborators are not the same as binary recipients. GPL does not require making the repo public, but you must provide source (or a valid written offer) to the people who receive the binaries.
- **App links GPL libmpv in-process:** the app as a whole must be GPL-compatible and distributed under GPL. Since official builds are GPLv3 and Tauri's Apache-2.0 is compatible with GPLv3 (not GPLv2-only), use **GPL-3.0-or-later**, not GPLv2-only. Frame Player is a working example under GPL-3.0-or-later.
- **App stays proprietary, mpv/FFmpeg/yt-dlp are separate executables:** under the usual "separate programs communicating at arm's length / mere aggregation" reading, the app can remain closed, provided the sidecars are unmodified separate programs and you comply with their licences (notices, source link/offer, no GPL code copied into the app). This is the reason the recommended architecture puts mpv in its own process. Get counsel if the app is commercial.
- **LGPL libmpv in-process:** possible (dynamic DLL, notices, allow relinking/reverse engineering for debugging, provide library source), but LGPLv3 adds installation-information/anti-tivoization considerations for user products. For a small Windows app, the external sidecar is simpler than navigating LGPLv3.

### 8.3 Practical compliance checklist for this repo

1. Choose the app licence at repo creation. Recommended: **GPL-3.0-or-later** (simplest, matches the ecosystem and lets you link libmpv later). If the repo must stay proprietary in effect, record the decision to use **separate sidecar processes** and keep that boundary clean.
2. Add `LICENSE`, `THIRD-PARTY-NOTICES.md` and a `licenses/` folder: mpv Copyright + GPL/LGPL texts, FFmpeg licence + `COPYING.*`, yt-dlp licence/third-party notice (if bundled), Tauri/other notices. Ship the notices in the NSIS installer and/or an About → Licences screen.
3. For each bundled sidecar, record upstream project, exact version/tag, source URL, download URL, SHA-256, build provenance, and licence. If you ship GPL binaries, include a source link or written offer and make the corresponding source available for at least as long as the licence requires (and for as long as you distribute the binary).
4. Keep GPL executables as unmodified separate files (e.g. `resources/mpv/mpv.exe`, `resources/tools/yt-dlp.exe`, `resources/tools/ffmpeg.exe`), not linked into the Rust binary. Do not copy GPL code/scripts into app source.
5. Do not use `--enable-nonfree` builds; avoid proprietary codec packs as a dependency.
6. Track codec-patent exposure separately from copyright licences; revisit before monetising.
7. Upstream changes: replacing mpv/FFmpeg with a new build changes the notices/source obligations; treat it like a dependency upgrade with a licence check.

---

## 9. Build-steps outline

### Phase 0 — compositor spike (2–3 days, gate)

1. Create a throwaway Tauri 2.12+ window with `transparent(true)`, `decorations(false)`, `no_redirection_bitmap(true)`; add a transparent HTML page with a few overlay buttons/full-screen bars.
2. Bundle the official `mpv.exe` full build. Spawn it with `--wid=<Tauri HWND as u32>`, `--input-ipc-server`, `--idle=yes`, `--force-window=yes`, `--vo=gpu-next`, `--gpu-api=d3d11`, `--gpu-context=d3d11`, `--hwdec=auto-safe`, `--no-config`.
3. Play real test files: H.264/AAC MKV, HEVC 10-bit MKV, AV1 MKV, E-AC-3 5.1, DTS-HD/TrueHD, ASS/PGS subtitles. Verify overlay buttons are clickable and visible over video.
4. Test on Windows 10 and 11: move, resize from all edges, maximize, enter/exit fullscreen repeatedly (restore a normal-size window), minimize/restore, Alt-Tab/taskbar, DPI 100/125/150/200%, multi-monitor move, HDR on/off, 4K HEVC/AV1 hardware decode (`hwdec-current`).
5. Test rounded look and window-level opacity with the native surface; note what works and what does not.
6. **Acceptance:** no black stage, no mpv child over UI, no stale gaps after resize/fullscreen, no white flash, stable on both OS versions. If not met, implement the two-top-level stage variant from §6.2 and re-test before proceeding. Keep all IPC/engine code independent of which compositor wins.

### Phase 1 — repository and Tauri foundation

1. Create private GitHub repo under Richmond108 (same conventions as MarkIt); add licence and third-party notices from day one; first commit.
2. Scaffold Tauri 2 + the chosen frontend framework + Rust; configure app identifier, icons, dark baseline, CSP (no `csp: null`; restrict `connect-src` to IPC/asset URLs), capabilities with least privilege.
3. Configure NSIS (and MSI if desired) installer, WebView2 install mode (`downloadBootstrapper` default, or offline installer later), file associations (video/audio extensions), single-instance plugin, window-state plugin, dialog/opener/fs plugins (or custom Rust commands).
4. Set up Tauri updater signing keys and `latest.json` endpoint; create a placeholder release workflow matching MarkIt. Establish hourly/small commits.

### Phase 2 — engine adapter and sidecar lifecycle

1. Vendor pinned sidecar binaries under `src-tauri/binaries`/`resources` with checksums and a fetch/update script (not loose binaries in git); wire mpv into Tauri bundle resources or `externalBin` (be aware Tauri appends the target triple to `externalBin` names).
2. Implement `MpvController` in Rust: resolve sidecar path, spawn hidden with app args, attach to a Job Object, unique pipe name, connect with retries, line reader/writer, `request_id` correlation, typed reply/event handling, log capture to a rotating file.
3. Implement typed commands/events for the frontend (load, play/pause, seek, volume/mute, speed, track selection, stop, shutdown) and property observation + periodic resync. Never expose arbitrary mpv commands, `run`, or shell access.
4. Handle mpv missing/failed-to-start/crash/pipe loss gracefully; show a diagnostic screen with log path. Close job and pipe on app exit.

### Phase 3 — playback core and windows

1. Open via file dialog, folder drop, command-line argument/Explorer "Open with", and Home screen buttons. Normalize/validate paths; pass UTF-8 to mpv. Record recents.
2. Controls: play/pause, skip ±N seconds, previous/next, seekbar with scrub preview/landing feedback, elapsed/total/remaining toggle, play/pause state, buffering indicator, end-of-file screen; keyboard shortcuts (Space, arrows, F, M, etc.).
3. End-of-file/queue behavior: `keep-open=always`, explicit next/replay/auto-advance, loop off/all/one; ensure `pause=no` on next load; verify music auto-advance/gapless separately.
4. Frameless window edges resize, fullscreen toggle, window size/position memory, proper restore after leaving fullscreen/maximized; black veil/shutter during transitions if needed.

### Phase 4 — requested player features

1. Tracks panel: Audio / Subtitle / Video columns with checkmarks; language/title/codec; default/forced badges; external subtitle/audio add; "Off" choices.
2. Speed menu (0.25×–5× presets, show current, reset 1× behavior); volume wheel to 200% with OSD, mute, click icon; persist settings.
3. Snapshot: save original frame (choose folder/name, toast), copy to clipboard via temp image + native clipboard; async, debounced, HDR/8-bit settings.
4. Resume store: SQLite schema, periodic save, Continue Watching popup (Continue / Start over), remaining-time display, mark seen/unseen, favorites, clear one/all, purge missing.
5. Media Information dialog from ffprobe + live mpv properties; HDR/hwdec status; diagnostics/log export.

### Phase 5 — Home, library, queue

1. Home: Open File / Open Folder / drag-drop; Continue Watching; Recent; tabs (Home/Video/Music optional); clear buttons; A–Z grouping with headers; list/grid toggle; search/filter.
2. Background metadata/thumbnail pass with ffprobe/ffmpeg (bounded concurrency, cached by path+mtime+size, no UI jank); folder scan rules.
3. Playqueue right panel: count + total duration, thumbnails/titles/durations, reorder/remove, shuffle/sort, loop, clear, add/enqueue/favorite; menu opens inside the app; setting for "open in new window or replace current".
4. Audio-only screen (artwork/logo on dark background) and music mode; cover art handled in HTML.

### Phase 6 — window polish and modes

1. Rounded corners, consistent custom icon set, dark theme + theme picker (no orange/blue by default; follow design task), EN/UK localization.
2. Mini player: small resizable always-on-top window with rounded corners and adjustable opacity; remember main-window size; restore controls/always-on-top on exit. With `wid` embedding, system PiP is not directly available; implement PiP as the mini-player/compact window (as Frame Player does) unless the render-API path is taken.
3. Fullscreen/mini/opacity/rounded-corner acceptance pass using the Phase 0 findings; if the single-window compositor cannot meet the look, either scope v1 (e.g. opacity effect on overlays) or schedule the render-API/DirectComposition upgrade.

### Phase 7 — optional extras

1. yt-dlp integration: bundle `yt-dlp.exe`, pass `ytdl_hook-ytdl_path`, test a few supported sites, add app-managed updater, bundle Deno/yt-dlp-ejs only if required by testing; surface ToS disclaimer.
2. FFmpeg sidecar features (separate milestone): lossless trim with keyframe warnings; compress presets with progress/cancel; extract audio; keep playback independent.
3. Transcribe: research separately (not in v1).

### Phase 8 — hardening, release, update

1. Codec/subtitle/container test matrix on Windows 10/11, NVIDIA/AMD/Intel GPUs and at least one no-dGPU VM (software fallback). Include malformed/partial files, 4K60, HDR, 5.1→stereo, external tracks, Unicode paths, long queues, network streams.
2. Performance checks: startup to first frame, memory with 4K HEVC, idle CPU, snapshot latency, sub/audio switching, fullscreen transitions, mini-player resize.
3. Licence/notices check, About → Licences, installer includes all sidecars; smoke-test installer on clean VM (WebView2 present and absent).
4. Tag release, build/sign NSIS + updater artifacts, publish `latest.json`, verify in-app update from previous version; document rollback and sidecar version in About.

### Suggested acceptance test set

- Plays: H.264/AAC MKV; HEVC 10-bit MKV; AV1 MKV/MP4; AC-3 5.1; E-AC-3 5.1 (incl. JOC/Atmos if available); DTS-HD MA; TrueHD; 4K HDR10.
- Subtitles: embedded ASS (styled, embedded fonts), external SRT, external ASS, PGS bitmap, VobSub; subtitle off; subtitle delay.
- Tracks: multi-audio MKV switching without losing position; video track switching (if multi-angle); external audio.
- Speed 0.25×, 1.5×, 2×, 5× with pitch preserved and correct time display.
- Volume 0–200% via wheel; mute/unmute restores; OSD matches; no crash at 200%.
- Snapshot save (PNG/JPEG original size) and clipboard paste into Paint/Telegram; no visible playback stall.
- Continue Watching: interrupt, close, reopen; continue vs start over; remaining time; missing file removed; clear one/all; mark seen/unseen.
- Fullscreen in/out from normal, maximized, mini; window returns to real size; DPI 150% multi-monitor move; Snap layouts.
- yt-dlp URL (if enabled) and offline behavior when tool missing.
- Update from previous installed version preserves DB, settings and file associations.

---

## 10. Risks and mitigations

| Risk | Likelihood / impact | Mitigation |
|---|---|---|
| Video not visible under transparent WebView2, or mpv covers HTML | Medium / critical | Phase 0 spike; `no_redirection_bitmap`; let mpv create child (no `WS_CLIPSIBLINGS`); fallback to two-top-level stage; last resort render API + DirectComposition |
| Rounded corners/opacity/window effects conflict with native child surface | Medium-high / medium | Test in Phase 0; design v1 around DWM/Win11 corners; treat window-level opacity as native feature or defer to render-API phase |
| Fullscreen/DPI race, stale geometry, "stuck fullscreen" | Medium / high | Explicit state machine in Rust; veil/shutter during transitions; test matrix; Frame Player notes as checklist |
| mpv queue overflow / stale mirrors / property races | Medium / medium | Periodic resync; observe only needed props; `cycle` for toggles; one in-flight seek policy; request ids; resync on queue-overflow |
| mpv sidecar crash or orphaned process | Low-medium / medium | Job Object kill-on-close; random pipe; health check; restart with resume; clear error UI |
| IPC pipe exposed to local processes | Low / medium | Random pipe name per session; no network; no shell/`run` passthrough to frontend; restrict capabilities; keep mpv config `--no-config` |
| yt-dlp breakage / YouTube changes / ToS | High / low-medium | Optional feature; app-managed updater; Deno/yt-dlp-ejs if needed; disclaimer; do not block core player on it |
| HDR/Dolby Vision variance, driver bugs | Medium / medium | gpu-next; test matrix; SDR tone-map fallback; expose `hwdec` toggle; pin known-good mpv build |
| Codec patent/licence exposure | Low for personal use, higher for commercial | §8 checklist; separate sidecars; legal review before selling |
| Installer size / sidecar packaging mistakes | Medium / low | Resolve resource paths at runtime; smoke-test installed build (not just dev); include mpv scripts/fonts and tools |
| Audio clipping at 200% | Certain for loud sources / low | Set expectation; optional limiter later; default 100%, user chooses 200% |

---

## 11. Sources

### WebView2 / Chromium / HTML5

- Microsoft Edge video playback and codec support table: <https://learn.microsoft.com/en-us/troubleshoot/microsoft-edge/development/video-playback-issues>
- Chromium Audio/Video supported codecs and containers: <https://www.chromium.org/audio-video/>
- Chromium Matroska MIME support (M145, Dec 2025): <https://github.com/chromium/chromium/commit/d0813004e27eb2f679dd4a9e26a13baeac4be9f2> and <https://issues.chromium.org/issues/40921769>
- MDN video codec guide (HEVC/AV1 support and patents): <https://developer.mozilla.org/en-US/docs/Web/Media/Guides/Formats/Video_codecs>
- Third-party measurement of stock Edge/WebView2 missing AC-3/E-AC-3/DTS/TrueHD: <https://github.com/torrentplayer/torrentplayer/blob/main/docs/adr/0007-dolby-and-dts-audio.md>
- WebView2Feedback HEVC `<video>` / hybrid decoder note: <https://github.com/MicrosoftEdge/WebView2Feedback/issues/5755>
- WebView2Feedback AV1 history: <https://github.com/MicrosoftEdge/WebView2Feedback/issues/3801> and <https://github.com/MicrosoftEdge/WebView2Feedback/issues/1046>
- HTML media element spec (volume 0..1, playbackRate/preservesPitch, text tracks): <https://html.spec.whatwg.org/multipage/media.html>
- MDN `<track>` / WebVTT only: <https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/track>
- MDN `HTMLMediaElement.audioTracks` and caniuse support (disabled by default in Chromium/Edge): <https://developer.mozilla.org/en-US/docs/Web/API/HTMLMediaElement/audioTracks> and <https://caniuse.com/audiotracks,videotracks>
- MDN Web Audio GainNode / volume boost: <https://developer.mozilla.org/en-US/docs/Web/API/GainNode> and <https://developer.mozilla.org/en-US/docs/Web/API/HTMLMediaElement/volume>

### mpv

- mpv manual (master): <https://mpv.io/manual/master/> — `wid`, `hwdec`, `volume`, `volume-max`, `speed`, `audio-pitch-correction`, `screenshot`, `screenshot-to-file`, `screenshot-raw`, `screenshot-png-compression`, `sub-add`, `audio-add`, `sid`/`aid`/`vid`, `track-list`, `start`, `loadfile`, `keep-open`, `watch-later-*`, `save-position-on-quit`, `resume-playback`, `ytdl`, `ytdl_path`, `input-ipc-server`, JSON IPC.
- mpv 0.42.0 release notes (D3D11 render API, HDR, requirements): <https://github.com/mpv-player/mpv/releases/tag/v0.42.0>
- mpv installation (Windows builds): <https://mpv.io/installation/>
- mpv render API header: <https://github.com/mpv-player/mpv/blob/master/include/mpv/render.h>
- mpv D3D11 render API header: <https://github.com/mpv-player/mpv/blob/master/include/mpv/render_d3d11.h>
- mpv client API header (embedding overview): <https://github.com/mpv-player/mpv/blob/master/include/mpv/client.h>
- mpv Win32 VO source (`wid` child style, cross-process WinEvent hook): <https://github.com/mpv-player/mpv/blob/v0.42.0/video/out/w32_common.c>
- mpv-examples libmpv README (window embedding vs render API): <https://github.com/mpv-player/mpv-examples/blob/master/libmpv/README.md>
- mpv licence/copyright: <https://github.com/mpv-player/mpv/blob/master/Copyright>
- mpv Windows compilation (libmpv build, `-Dgpl=false`): <https://github.com/mpv-player/mpv/blob/master/DOCS/compile-windows.md>

### Tauri / Windows composition

- Tauri config reference (`transparent`, `noRedirectionBitmap`, `backgroundColor`): <https://v2.tauri.app/reference/config/>
- Tauri transparent-window white flash issue and `no_redirection_bitmap` PR (shipped in 2.12.0): <https://github.com/tauri-apps/tauri/issues/14831>, <https://github.com/tauri-apps/tauri/pull/15410>
- Tauri sidecars: <https://v2.tauri.app/develop/sidecar/>
- Tauri updater: <https://v2.tauri.app/plugin/updater/>
- Tauri Windows installer (NSIS/MSI, WebView2 install modes): <https://v2.tauri.app/distribute/windows-installer/>
- Frame Player architecture (Tauri 2 + libmpv behind transparent webview): <https://github.com/risenxxx/frame-player/blob/main/docs/architecture.md>
- Frame Player playback rules (wid cast, queue overflow, screenshots, resume/keep-open pitfalls): <https://github.com/risenxxx/frame-player/blob/main/docs/rules/mpv-playback.md>
- Frame Player window rules (fullscreen/transparent window traps): <https://github.com/risenxxx/frame-player/blob/main/docs/rules/window.md>
- Scrim compositing doc (working two-top-level stage; failed child-under-WebView experiment): <https://github.com/badrshs/scrim/blob/main/docs/compositing.md>
- Windows surface composition probe (D3D12 child without `WS_CLIPSIBLINGS` below transparent WebView2): <https://github.com/mihazs/lazysh/blob/main/docs/architecture/windows-surface-composition-poc.md>
- wry DirectComposition hosting PR (open): <https://github.com/tauri-apps/wry/pull/1762>
- Tauri plugin mpv (process + JSON IPC): <https://github.com/nini22P/tauri-plugin-mpv>
- Tauri plugin libmpv (in-process wrapper): <https://github.com/nini22P/tauri-plugin-libmpv>
- SIIISHUB architecture (D3D11 + DirectComposition under WebView2): <https://github.com/spettrix01/siiishub/blob/main/docs/ARCHITECTURE.md>
- Stremio shell-ng (WebView2 + mpv): <https://github.com/Stremio/stremio-shell-ng>
- L-MPV (Tauri 2 + libmpv): <https://github.com/Menely/L-MPV>
- WebView2 TextureStream experimental plugin: <https://github.com/get-air/tauri-video-plugin/blob/main/docs/windows.md>

### Existing players and Electron

- VLC / libVLC docs and licence: <https://www.videolan.org/vlc/libvlc.html>, <https://code.videolan.org/videolan/vlc>, <https://www.videolan.org/legal.html>
- libVLC `set_hwnd` and player header: <https://github.com/videolan/vlc/blob/master/include/vlc/libvlc_media_player.h>
- VLC 4 D3D11 output-callback sample: <https://github.com/videolan/vlc/blob/master/doc/libvlc/d3d11_player.cpp>
- mpv.net repo, licence and player init: <https://github.com/mpvnet-player/mpv.net>, <https://github.com/mpvnet-player/mpv.net/blob/main/src/MpvNet/Player.cs>
- IINA repo, licence, mpv integration: <https://github.com/iina/iina>, <https://deepwiki.com/iina/iina/2.1-mpv-integration>
- Electron `sharedTexture` docs: <https://www.electronjs.org/docs/latest/api/shared-texture>
- Electron libmpv addons/examples: <https://github.com/REVENGE977/electron-libmpv>, <https://github.com/yscoder/electron-mpv-video>, <https://github.com/4gray/iptvnator/blob/master/docs/architecture/embedded-mpv-native.md>

### FFmpeg / yt-dlp / licensing

- FFmpeg legal page: <https://ffmpeg.org/legal.html>
- FFmpeg `LICENSE.md`: <https://github.com/FFmpeg/FFmpeg/blob/master/LICENSE.md>
- FFmpeg supported formats/codecs: <https://ffmpeg.org/general.html> and <https://ffmpeg.org/ffmpeg-codecs.html>
- yt-dlp repo and licence: <https://github.com/yt-dlp/yt-dlp>, <https://github.com/yt-dlp/yt-dlp/blob/master/LICENSE>
- yt-dlp README licensing and JS runtime notes: <https://github.com/yt-dlp/yt-dlp/blob/master/README.md>
