# Resize smoothness in Reyna: Tauri 2 + WebView2 + mpv on Windows

_Research report, 2026-12-20. Scope: the main Reyna window (target 1280x800, minimum 960x600, 60 fps) and the embedded mpv video surface. This report only reads application sources; no application source was changed._

---

## 1. Executive summary

Reyna's resize lag is not one bug. It is the overlap of four things that run on different clocks:

1. **The Win32 window frame**, moved by Windows/the mouse.
2. **The Tauri UI thread**, which receives `WM_SIZE` and currently does a **synchronous cross-process `SetWindowPos` on the mpv child** on every `Resized` event.
3. **WebView2**, which sets new bounds asynchronously and lays out, paints, rasterises, and composites the page one or more frames later.
4. **mpv**, a separate process owning its own child HWND and D3D11 swapchain, which resizes asynchronously and presents video even later.

Windows does not provide a way to make the window frame, Chromium's content, and a separate swapchain atomic. Chromium graphics engineers state this directly, and Electron's maintainers say Chrome's layout engine cannot fully synchronise window resize with page layout ([Chromium #376296999](https://issues.chromium.org/issues/376296999), [Electron #36280](https://github.com/electron/electron/issues/36280)). The practical goal is therefore: **unblock the Tauri UI thread, make each WebView2 frame cheap, remove unnecessary native/composition work, and make the unavoidable 1–2 frame gaps dark instead of white or transparent.**

### Priority order (low effort first)

| Priority | Change | Effort | Expected effect | Confidence |
| --- | --- | --- | --- | --- |
| **P0** | **Stop resizing the mpv child synchronously from Tauri's `Resized` handler.** Let mpv's own parent hook follow `WM_WINDOWPOSCHANGED`; if an explicit refit is needed, use `SWP_ASYNCWINDOWPOS`, drop `HWND_BOTTOM`/`SWP_SHOWWINDOW` from live resize, and coalesce. Keep an explicit fit only when reparenting to/from PiP. | Low | Removes a per-frame main-thread stall that can be as slow as mpv's swapchain resize. Directly targets "resizing the whole video window". Also applies to PiP. | High |
| **P0** | **Remove `backdrop-filter` from persistent player chrome and remove `filter: drop-shadow()` from icon SVGs.** Do not rely on `html.is-resizing` to hide them. | Low | Removes per-frame blur/readback work and layer churn in WebView2; the biggest frontend win. | High |
| **P1** | **Set `"shadow": false` on the transparent frameless windows** while keeping `transparent: true` and `noRedirectionBitmap: true`. Use square corners or CSS-drawn corners, and a subtle CSS border. | Low | Removes Tauri/tao's hidden native frame from the transparent window (`undecorated_with_shadows`), a combination with a long history of transparency/rounded-corner bugs. Test visual trade-off. | Medium–High |
| **P1** | **Keep every pixel opaque except the video hole and corner radius:** opaque root/app backgrounds, and paint the video surface solid black while `is-resizing`. Avoid see-through gaps during resize. | Low–Medium | Hides WebView2/mpv frame lag behind black instead of showing desktop, white, or stale pixels; reduces generic alpha blending. | Medium–High |
| **P2** | Replace the partial `html.is-resizing *` rule with permanent CSS cleanup; if resize suppression stays, scope it, cover every blur/filter, and avoid a universal selector. | Low–Medium | Avoids whole-document style invalidation at drag start/end and still-active blurs on `.resume-note`, `.toast`, cards, etc. | Medium–High |
| **P2** | Add `contain: layout paint`/`content-visibility: auto` to independent, mostly off-screen home sections; remove forced layout reads from resize paths; resize canvas backing stores only after resize settles. | Medium | Narrows WebView2 layout/paint scope; helps Home and big player overlays. | Medium |
| **P2** | Keep mpv on `gpu-next` + `d3d11`; avoid `d3d11-flip=no` and Vulkan; disable `target-colorspace-hint` if HDR; add `--auto-window-resize=no`. | Low | Avoids known mpv resize flicker/freeze/reset paths; does not remove the separate-HWND clock mismatch. | Medium (conditional) |
| **P3** | Hide/freeze video behind an opaque black cover during live drag, then resize/show mpv at drag end. Or move to libmpv's D3D11 render API in an app-owned texture. | High | Removes mpv swapchain work from the interactive loop, or removes the child-HWND architecture. Potential large win, but new failure modes or major rewrite. | Medium / speculative |

### Things that are already done or will not help

- **Upgrading Tauri for the "progressive undecorated resize slowdown": already done.** The tree is on `tauri 2.13.1`, `tauri-runtime-wry 2.14.0`, `wry 0.58.2`, `tao 0.38.0` (`app/src-tauri/Cargo.lock`). The bug in [tauri#15569](https://github.com/tauri-apps/tauri/issues/15569) was an `HDC` leak in the DPI helper, fixed in [tauri#15614](https://github.com/tauri-apps/tauri/pull/15614) and shipped in `tauri-runtime-wry 2.11.4` ([release](https://tauri.app/release/tauri-runtime-wry/v2.11.4/)). Do not chase that bug on this tree. The per-frame `SetWindowRgn` still exists, but the measured progressive degradation does not apply to this build.
- **`backgroundThrottling`:** documented as unsupported on Windows (macOS/iOS only), so it is a no-op here ([Tauri config](https://v2.tauri.app/reference/config/#backgroundthrottling)).
- **Chromium flags** such as `--disable-background-timer-throttling`, `--disable-renderer-backgrounding`, or `--disable-backgrounding-occluded-windows`: not a documented WebView2 resize fix, and passing `additionalBrowserArgs` replaces wry's defaults. Do not cargo-cult them.
- **Custom DPI-awareness code:** Tauri/tao already sets Per-Monitor V2 at process start. There is no missing DPI switch to turn on.

---

## 2. What the current tree actually does

### 2.1 Window and runtime versions

From `app/src-tauri/Cargo.toml` and `Cargo.lock`:

| Component | Version |
| --- | --- |
| `tauri` | 2.13.1 |
| `tauri-runtime-wry` | 2.14.0 |
| `wry` | 0.58.2 |
| `tao` | 0.38.0 |
| `webview2-com` | 0.39.1 |
| Bundled `mpv.exe` | `v0.42.0-269-gafd386480` (built 2026-12-10) |

The main window config (`app/src-tauri/tauri.conf.json`) is `decorations: false`, `transparent: true`, `shadow: true`, `noRedirectionBitmap: true`, `resizable: true`, 1280x800, minimum 960x600, no explicit `backgroundColor`.

### 2.2 Native path on every resize

**Tauri's undecorated resize helper.** With `decorations: false`, `tauri-runtime-wry` creates a child window of class `TAURI_DRAG_RESIZE_BORDERS` covering the client area, cuts a hole in its window region so the WebView2 receives mouse input in the middle, and turns hits on the border strips into `WM_NCLBUTTONDOWN` on the parent, which enters the normal Win32 resize loop ([`undecorated_resizing.rs`](https://github.com/tauri-apps/tauri/blob/dev/crates/tauri-runtime-wry/src/undecorated_resizing.rs)). On every parent `WM_SIZE` it:

- calls `SetWindowPos(child, ..., SWP_ASYNCWINDOWPOS | SWP_NOACTIVATE | SWP_NOOWNERZORDER | SWP_NOMOVE)` to match the parent size, and
- calls `CreateRectRgn` + `CombineRgn` + `SetWindowRgn` to rebuild the cutout.

When `shadow: true` and `decorations: false`, tao treats the window as `undecorated_with_shadows`: it keeps hidden native frame styles, subtracts frame insets in `WM_NCCALCSIZE`, and the Tauri helper only participates in the **top** border; side/bottom resizing uses the hidden native frame ([tao event loop](https://github.com/tauri-apps/tao/blob/dev/src/platform_impl/windows/event_loop.rs), [tao window state](https://github.com/tauri-apps/tao/blob/dev/src/platform_impl/windows/window_state.rs)). With `shadow: false`, the helper's hit test handles all edges.

**WebView2 resize.** wry subclasses the parent and on `WM_SIZE` calls `ICoreWebView2Controller::SetBounds(...)` and then `SetWindowPos(webview_container, ..., SWP_ASYNCWINDOWPOS | SWP_NOACTIVATE | SWP_NOZORDER)` ([wry `webview2/mod.rs`](https://github.com/tauri-apps/wry/blob/dev/src/webview2/mod.rs)). WebView2 then notifies its browser/renderer/GPU processes; layout, paint, raster, and presentation happen after the Win32 frame has already moved. The measured analysis in [tauri#13270](https://github.com/tauri-apps/tauri/issues/13270) describes those three independent schedules explicitly: tao moves the window, wry resizes the container asynchronously, and "WebView2 draws the new size in its own process a frame or more later".

**Transparent setup.** Because `transparent: true` is set:

- tao sets `WS_EX_NOREDIRECTIONBITMAP` on the top-level window when `noRedirectionBitmap: true`; without that flag, tao uses the legacy `DwmEnableBlurBehindWindow` empty-region trick instead ([tao `window.rs`](https://github.com/tauri-apps/tao/blob/dev/src/platform_impl/windows/window.rs)).
- wry forces the WebView2 default background to transparent (`R=G=B=A=0`) and ignores the configured `backgroundColor` for the WebView2 layer while `transparent` is true ([wry `webview2/mod.rs`](https://github.com/tauri-apps/wry/blob/dev/src/webview2/mod.rs)).

**mpv embedding and the per-frame stall (most important app-specific finding).**

- `mpv_start` passes the **top-level Tauri HWND** as `--wid=<u32>` (`app/src-tauri/src/lib.rs:72-84, 107-125`, `mpv.rs:408-435`). mpv creates its own child window in its own process under that HWND.
- Tauri's `on_window_event` handler for the main window handles `WindowEvent::Resized` by calling `find_mpv_child(h)` and then `pipwin::refit_child_if_visible(child, h)` on **every resize event** (`lib.rs:1096-1107`). The PiP window does the same (`lib.rs:1070-1082`).
- `fit_child` calls `GetClientRect(parent)` and then:

  ```rust
  SetWindowPos(
      child,
      HWND_BOTTOM,
      0, 0, w, h,
      SWP_NOACTIVATE | SWP_SHOWWINDOW,   // no SWP_ASYNCWINDOWPOS
  );
  ```

  (`lib.rs:378-397`). The child belongs to **mpv.exe**, not Tauri.

Microsoft's `SetWindowPos` documentation says `SWP_ASYNCWINDOWPOS` exists specifically so a calling thread does not block while another thread/process processes the request ([SetWindowPos](https://learn.microsoft.com/en-us/windows/win32/api/winuser/nf-winuser-setwindowpos)). Without it, the Tauri UI thread can block inside `WM_SIZE`/the `Resized` callback until mpv's UI thread services the window request. mpv's own resize path, by contrast, deliberately uses the async flag:

```c
// mpv/video/out/w32_common.c, resize_child_win()
SetWindowPos(child, NULL, 0, 0, rp.right, rp.bottom,
    SWP_ASYNCWINDOWPOS | SWP_NOACTIVATE | SWP_NOZORDER |
    SWP_NOOWNERZORDER | SWP_NOSENDCHANGING);
```

mpv installs a thread hook on the parent thread for `WM_WINDOWPOSCHANGED` (plus an out-of-context WinEvent hook) and calls that function itself ([mpv `w32_common.c`](https://github.com/mpv-player/mpv/blob/master/video/out/w32_common.c)). In other words: **mpv already follows parent resizes asynchronously, and Reyna additionally forces a synchronous full-window resize from the parent's UI thread on every event.** The extra `HWND_BOTTOM` + `SWP_SHOWWINDOW` also asks Win32 to re-order/re-show the child every frame even though it is already placed.

This is the single most plausible cause of the "whole video window feels delayed" symptom: every mouse move in the resize loop has to wait for the slowest of (Tauri handling, mpv child processing, async WebView2 bounds). Because the call happens in the Tauri main-thread event handler, it also delays wry's own oversized message pipeline and the next frame's drag helper updates.

### 2.3 Current CSS and JS resize work

`app/src/main.js` (`beginResizeFx` and the `onResized`/`window.resize` bindings):

- adds `html.is-resizing` from `appWindow.onResized(beginResizeFx)` and from `window.addEventListener('resize', beginResizeFx)`;
- clears the class 140 ms after the last resize;
- on timeout, runs `applyAudioLayout()`, popover/menu repositioning, `saveWindowBounds()`, fullscreen-state sync, and an `isMaximized()` round-trip.

The 140 ms debounce is appropriate for **non-visual** end-of-drag work. It does not, and cannot, debounce Chromium's per-frame layout/paint.

The resize stylesheet (`app/src/styles.css`, the `html.is-resizing` rules at the end of the player/mini-player sections) disables transitions/animations globally, but its `backdrop-filter` override only names `.speed-ctl`, `.p-osd`, `.mini-dock`, `.mini-glass`, `.mini-seek`, `.controls`. Blur remains on:

- `.resume-note` (visible during playback when a resume prompt is shown),
- `.toast.file-toast`,
- home cards (`.card .card-play`, `.card .card-x`),
- modal/drop overlays (`.modal-back`, `.drop-overlay`),
- `.sp-pv-tag`, `.pip-return`, bubbly-style controls, and `pip.html` `.pip-btn`.

Separately, **`filter` is not disabled at all**. `.tpi` gives every icon SVG a `drop-shadow(0 1px 2px ...)`, and `.mp::before` paints a 64 px `filter: blur(14px)` decorative glow. Hover brightness filters on buttons and SVGs are also `filter` changes.

So the current "resize mode" is a partial mitigation, not a clean frame. Its first frame(s) are unsuppressed because the class is added by JS after the native resize notification; its last frame re-enables every blur at once; and toggling a universal selector on `<html>` invalidates style for the whole tree at both ends.

---

## 3. The four clocks, and what "smooth" can mean

```
mouse drag
   │
   ├─► Win32/DWM window frame  (moves with the mouse; top-level WM_SIZE loop)
   │        │
   │        ├─► Tauri UI thread: wry SetBounds + async container move
   │        │                     Tauri drag-helper resize + SetWindowRgn
   │        │                     Reyna Resized handler → SYNCHRONOUS mpv SetWindowPos  ← stall
   │        │
   │        ├─► WebView2 browser → renderer (layout, paint) → GPU raster → DWM   (1+ frames later)
   │        │
   │        └─► mpv process: hook → async child SetWindowPos → D3D11 swapchain → DWM   (1+ frames later)
   │
   └─► DWM composes frame, old WebView2 surface / new surface, old mpv frame / black
```

Consequences:

- **The top-level border can track the cursor perfectly while the page or video trails.** That is expected and is exactly what Chromium's Windows resize issue describes; on Windows there is no public mechanism for Chromium to wait for the window manager and present atomically ([Chromium #376296999](https://issues.chromium.org/issues/376296999)).
- **A transparent `noRedirectionBitmap` window has no opaque back buffer to cover the gap.** Before WebView2/GPU produces the new frame, DWM has only the old surface or nothing; with per-pixel alpha the exposed region can show the desktop, another window, mpv, black, or white depending on which layer is missing. A redirection surface or dark background turns that into a dark 1–2 frame band.
- **Every extra independent surface or process adds asynchrony.** WebView2 + an mpv child in another process is two asynchronous presenters on top of the async top-level resize. Unblocking the main thread and removing unnecessary native gaps is more valuable than micro-optimising JavaScript timing.
- **Rendering cost scales with physical pixels.** A 1280x800 logical window is 1.02 MP at 100%, 2.30 MP at 150% (1920x1200), and 4.10 MP at 200%. Re-test at each scale; lag that only appears at 150–200% is raster/composition bandwidth, not a 96-DPI bug.

---

## 4. Tauri/Windows window options, one by one

### 4.1 `transparent: true` and `noRedirectionBitmap: true`

**What they do.** `transparent: true` makes the top-level window and the WebView2 controller accept alpha. On Windows, Tauri passes WebView2's `DefaultBackgroundColor` as `{0,0,0,0}`; `noRedirectionBitmap: true` sets `WS_EX_NOREDIRECTIONBITMAP`, which according to Microsoft means the window does not render to a redirection surface and is intended for windows whose visual comes from DirectComposition or another mechanism ([Extended Window Styles](https://learn.microsoft.com/en-us/windows/win32/winmsg/extended-window-styles)). `noRedirectionBitmap` was added to Tauri in 2.12 specifically to avoid the white pre-paint flash on transparent windows ([tauri#15410](https://github.com/tauri-apps/tauri/pull/15410)).

**Why the conflicting reports?**

- [tauri#13270](https://github.com/tauri-apps/tauri/issues/13270) (April 2025) reports that `transparent: true` *improved* resize smoothness and removed black/white bars compared with `transparent: false`. That is a real observation on that setup: an opaque WebView2 window with a DWM redirection surface can show stale/cleared bars while the child WebView2 catches up; a transparent DirectComposition window sidesteps that particular path.
- But transparency is not a free speed switch. With per-pixel alpha, DWM has to blend the window against what is behind it, and every WebView2 frame carries alpha. Microsoft's own rounded-corners documentation notes that windows using per-pixel alpha or window regions "cannot ever be rounded" by DWM ([Apply rounded corners](https://learn.microsoft.com/en-us/windows/apps/desktop/modernize/ui/apply-rounded-corners)).
- There are repeated transparent-window defects under resize: misaligned/overflowing HTML when repeatedly dragging the left border ([tauri#13906](https://github.com/tauri-apps/tauri/issues/13906)); white flash on `show()` with `decorations:false + transparent:true` ([tauri#14831](https://github.com/tauri-apps/tauri/issues/14831), fixed by exposing `noRedirectionBitmap`); and long-lived transparent windows developing black/transparent composition failures ([tauri#15947](https://github.com/tauri-apps/tauri/issues/15947), [tauri#16341](https://github.com/tauri-apps/tauri/issues/16341)).
- A DirectComposition/`WS_EX_NOREDIRECTIONBITMAP` window can also flicker during resize for the same "newly exposed area has nothing yet" reason; see Avalonia's report [Avalonia #9103](https://github.com/AvaloniaUI/Avalonia/issues/9103).

**Recommendation.** Because Reyna's transparent WebView2 is how the mpv child beneath it is seen, removing transparency is not a low-effort change. Keep `transparent: true` + `noRedirectionBitmap: true` for now, but:

1. **Do not treat transparency as a performance fix.** It was not benchmarked against the current Tauri 2.13 stack on this app.
2. **Minimise the transparent area.** Paint opaque backgrounds on every UI surface; keep only the video rectangle and corner radii transparent. During live resize, paint the video rectangle opaque black and drop corner radii (the stylesheet already drops radius for mini mode only).
3. **Do not add `windowEffects`/Mica/acrylic** to chase a visual effect. Tauri's API docs explicitly warn those effects have bad performance when resizing/dragging on Windows 10 1903+ and Windows 11.
4. If an opaque architecture is ever acceptable (video as an owned top-level window above the UI, or a composited render API), test `transparent:false`, `noRedirectionBitmap:false`, and an opaque `backgroundColor`. Expect to lose the transparent corners and the "see mpv under WebView2" composition.

**`noRedirectionBitmap` specifically.** Keep it `true` if you keep transparency, because it is the supported fix for the startup white flash. Its cost is that it removes the GDI redirection backing store; when WebView2 is late, there is no old/new redirection bitmap to cover the gap. A/B `noRedirectionBitmap:false` only as an experiment if resize gaps show the desktop or black strips, and expect the pre-paint white flash to return. `backgroundColor` (below) is a better first knob for gap colour.

### 4.2 `shadow: true` on a transparent frameless window

**What it does.** Tauri's docs say that on Windows, `shadow: true` on an undecorated window makes it have a 1 px white border and rounded corners on Windows 11 ([WindowConfig](https://v2.tauri.app/reference/config/#windowconfig)). It does this by keeping hidden native frame styles and carving the client rect back via `WM_NCCALCSIZE` (`undecorated_with_shadows`). That's why side/bottom resizing with shadows goes through the native frame and only the top strip needs Tauri's drag child.

**Why it is a poor match for `transparent: true`.** Tauri maintainers have repeatedly told users to set `shadow: false` when transparency does not work ([tauri#8308](https://github.com/tauri-apps/tauri/issues/8308), [tauri#8133](https://github.com/tauri-apps/tauri/issues/8133)). Known consequences include:

- transparent windows with `shadow: true` showing opaque/black areas or borders ([tauri#8308](https://github.com/tauri-apps/tauri/issues/8308), [tauri#14657](https://github.com/tauri-apps/tauri/issues/14657));
- a white border/black line at the top or sides, fixed by disabling shadow ([tauri#11088](https://github.com/tauri-apps/tauri/issues/11088), [tauri#11321](https://github.com/tauri-apps/tauri/issues/11321));
- rounded corners working only in some theme/colour combinations ([tauri#13859](https://github.com/tauri-apps/tauri/issues/13859));
- hidden frame insets interacting with minimum size and fractional scaling (tao's `min_inner_size` outer-rect bug at 200%: [tao#1426](https://github.com/tauri-apps/tao/issues/1426), and first-resize client-height growth: [tao#1359](https://github.com/tauri-apps/tao/issues/1359));
- a proposal to "decouple frameless shadows from the native frame" stalled because it changes fundamental window styles ([tauri#16192](https://github.com/tauri-apps/tauri/pull/16192)).

**Recommendation.** Test `"shadow": false` on the main window (the Settings window already uses `shadow:false`). Keep `decorations:false`, `transparent:true`, `noRedirectionBitmap:true`. Expected results:

- the top-level is a plain frameless window (no hidden native frame, no 1 px white border, no native rounded-corner dependency);
- the Tauri drag helper handles **all** edges/corners via its cutout region, not just the top;
- CSS can draw a 1 px border and either square corners or your own small radius.

The visual change is small; the composition simplification is real. There is no evidence that DWM's shadow itself is a major frame cost, so do not expect a 2x speedup from this alone — the benefit is removing the transparent/native-frame conflict and simplifying hit testing/insets.

### 4.3 `decorations: false`, hit testing, and custom resize handles

- Tauri's built-in undecorated resize helper is already native and preferable to a JS resize loop. With `shadow:false`, it tests all edges using `SM_CXFRAME`/`SM_CYFRAME` at the window DPI and posts `WM_NCLBUTTONDOWN` to the parent, which enters the OS resize loop. That part is not the bottleneck; the only app-level cost is recreating the region every `WM_SIZE`, which is small at 60 Hz and is **not** the old HDC leak on this version.
- `window.startResizeDragging('East'|'SouthEast'|...)` is the supported way to start the same native resize loop from a custom HTML grip ([Tauri Window API](https://v2.tauri.app/reference/javascript/api/namespacewindow/#startresizedragging), [Window Customization](https://v2.tauri.app/learn/window-customization/)). It requires `core:window:allow-start-resize-dragging`. It is useful if you want to replace or avoid the native hit-test region, but it adds one IPC round-trip at drag start and is not expected to make the per-frame loop faster. Do not add it on top of the built-in helper without removing/neutralising the helper's border hit testing.
- **Do not set `decorations: true` as a fix**; it changes the product. It is still a useful *diagnostic*: if `decorations:true` removes the lag completely, the problem is in the undecorated helper/transparent-frame path, not WebView2 layout (the same diagnostic pattern used in [tauri#15569](https://github.com/tauri-apps/tauri/issues/15569)).

### 4.4 `backgroundColor`

Tauri's config docs say `backgroundColor` sets the window and WebView2 background; on Windows the window layer's alpha is ignored, and for the WebView2 layer, transparency is only supported as fully transparent or opaque ([Tauri config](https://v2.tauri.app/reference/config/#backgroundcolor)). In the current wry implementation, when `transparent: true`, wry forces the WebView2 default to transparent and does not apply the configured colour to the WebView2 layer. Tauri still applies the colour to the window layer.

**Recommendation.**

- Set an explicit dark `backgroundColor` (e.g. `"#000000"`) for opaque windows and as a gap colour experiment on the main window. With `transparent:true`, this may sit on the window layer behind the transparent WebView2; whether it is visible under the video area depends on how the mpv child is composed, so **test it in both Home and Player**.
- If an opaque `backgroundColor` covers the video, do not use it globally; instead make the page backgrounds opaque in CSS and use a transient opaque `.video-surface` during resize.
- `backgroundColor` mainly fixes white flashes/loading gaps. It does not make WebView2 paint sooner. [tauri#13270](https://github.com/tauri-apps/tauri/issues/13270) notes that setting background colour helps the plain resize case but cannot cover an exposed strip that no surface covers yet.

### 4.5 `windowEffects` / Mica / Acrylic

Not currently configured. Keep it that way for the main player window: Tauri's own docs flag these effects as poor performance when resizing/dragging on Windows 10/11. CSS `backdrop-filter` is the in-page equivalent and has the same sampling cost, usually worse per pixel.

### 4.6 Option comparison

| Option | Removes per-frame work? | Removes visual gaps? | Risk / notes | Verdict |
| --- | --- | --- | --- | --- |
| Remove sync mpv refit | **Yes, large** | Some (main thread no longer stalls) | Low; PiP must be tested | **Do first** |
| Remove CSS blur/filter | **Yes, large** | No | Low; visual design change | **Do first** |
| `shadow:false` | Small (fewer native frame paths) | Some (fewer composition bugs) | Low; loses native shadow/rounded corners | **Do early, A/B** |
| Keep `transparent:true,noRedirectionBitmap:true` | No | No; enables see-through | Necessary for current video compositing; startup flash fix | Keep, but minimise transparent area |
| Opaque during resize (CSS/video) | No | **Yes, hides gaps** | Low; brief visual simplification while dragging | **Do early** |
| `backgroundColor:"#000000"` | No | Some (white → black) | Must test against mpv see-through; alpha only 0/255 | Try |
| `transparent:false,noRedirectionBitmap:false` | No (changes composition path) | Different gaps | Hides sibling mpv if WebView2 is above it; loses corners | Diagnostic / architecture decision |
| `decorations:true` | Avoids Tauri helper | Native frame covers gaps | Product/visual regression | Diagnostic only |
| Custom `startResizeDragging` grips | No | No | Extra IPC; duplicate hit-testing if both active | Only if replacing helper |
| `windowEffects` Mica/acrylic | No; adds cost | No | Explicitly warned as slow on Windows resize | Avoid |
| `backgroundThrottling` | No | No | Unsupported on Windows | Ignore |
| Chromium backgrounding flags | No | No | Undocumented; replaces wry defaults | Avoid |

---

## 5. WebView2 / Chromium rendering

### 5.1 WebView2 async resize is structural

wry's `WM_SIZE` handling is already about as simple as windowed hosting allows: `SetBounds` then an async container `SetWindowPos`. The remaining delay is Chromium's multi-process pipeline. Visual hosting / composition hosting (WebView2 `CoreWebView2CompositionController`) changes how WebView2 output is composed and is recommended for DPI/composition edge cases ([Windowed vs. Visual hosting](https://learn.microsoft.com/en-us/microsoft-edge/webview2/concepts/windowed-vs-visual-hosting)), but it is not exposed by wry/Tauri and does not create a synchronised resize primitive with the OS window or mpv. It is not a low-effort fix.

Wails reached the same conclusion in reverse: it **removed** its optional `ResizeDebounceMS` because delaying WebView2's resize "inherently left newly-exposed areas undrawn for the debounce period", and fixed its `WM_ERASEBKGND` to paint the configured background colour during the gap ([Wails #5596](https://github.com/wailsapp/wails/pull/5596)). That is a good template:

- do **not** debounce or throttle `SetBounds` to "save work" — it lengthens the stale-content interval;
- paint a dark background behind the gap;
- keep the live page cheap enough to commit each frame.

### 5.2 `backdrop-filter` is the expensive effect

`backdrop-filter` reads back and blurs whatever is painted behind the element. When the window resizes, the backdrop region changes every frame (and the element itself is often resized too), so the blur cannot be cached and is recomputed over the element's full area. Chromium has multiple reports of severe cost:

- [Chromium #473056837](https://issues.chromium.org/issues/473056837): with software compositing, backdrop-filter copies the pixel buffer and filters it in software, causing massive stutter when moving/blurred content is involved;
- [Chromium #338730583](https://issues.chromium.org/issues/338730583): many backdrop-filter layers cause checkerboarding/partial raster because rasterisation cannot keep up;
- [Chromium #404285923](https://issues.chromium.org/issues/404285923): backdrop-filter with an SVG filter caused long Commit/paint blocks, scaling with element area.

A concrete production measurement (React dashboard, Chromium, 2026) found its page capped around **17 fps whenever any animation ran with backdrop-filter enabled**, and returned to ~60 fps with backdrop-filter removed ([report](https://github.com/basecubedev/ems-solarflow-api-control/blob/main/reports/dashboard-perf/flow-rendering-investigation.md), summarized in [this write-up](https://burakcnds.dev/d/the-blur-that-costs)). The exact numbers are site-specific, but the direction is consistent: **large blurred glass over a changing or moving region is one of the most expensive things you can put in a resizing WebView2.**

Reyna has blur on player controls, OSD, dock, speed control, resume note, toast, cards, modal backdrops, subtitles panels, PiP return button, and PiP window. During playback resize, even if `.controls`/`.speed-ctl`/`.p-osd`/`.mini-dock` are switched off, `.resume-note`, `.toast.file-toast`, and any bubbly button blur remain active; on Home, card blurs and the blurred modal/drop overlay remain.

**Recommendation (permanent, not resize-only):**

1. **Player chrome / always-visible glass** — replace `backdrop-filter: blur(...)` with a near-opaque solid or gradient (`rgb(10 10 14 / .94)`), no blur. This applies to `.speed-ctl`, `.p-osd`, `.mini-dock`, `.mini-glass`, `.resume-note`, `.toast.file-toast`, `.player.style-bubbly .bare-btn/.vol-btn/.speed-btn`, `.pip-return`, and `pip.html .pip-btn`.
2. **Home cards / hover overlays** — remove blur from `.card .card-play` and `.card .card-x`; they are tiny, and their blur adds layers to every card.
3. **Modals / drop overlay** — either keep as plain dark overlays (`rgb(4 4 8 / .78)`) or remove blur; they are transient, but a resize while a modal is open is still expensive.
4. **`.sp-pv-tag`** — use an opaque tag background.

If the blurred-glass look must stay on a few elements, restrict it to one small, transient popover and keep it off during resize. Do not keep dozens of glass layers.

### 5.3 CSS `filter` (drop-shadow, blur) and `will-change`

`filter: drop-shadow()` on `.tpi` icons is applied to nearly every toolbar/control icon. SVG `drop-shadow` forces an offscreen filter pass for each icon layer; on resize that is extra raster work for no layout benefit. Remove the filter from `.tpi` and draw the shadow into the SVG or use no shadow. The decorative `.mp::before { filter: blur(14px) }` glow should be replaced by a static radial-gradient or removed. Hover-only `filter: brightness(...)` rules are less costly because they run on interaction, not continuous resize, but they still invalidate raster when they change.

`will-change` is **not** a fix for window resize. Resize changes the actual size of every layer, so the compositor has to resize/reallocate textures regardless; permanently promoting many elements with `will-change: transform` just increases GPU memory and layer management. Chrome's guidance is explicit: use it sparingly, only on elements that actually animate, and never as a blanket rule ([Stick to compositor-only properties and manage layer count](https://web.dev/articles/stick-to-compositor-only-properties-and-manage-layer-count), [MDN `will-change`](https://developer.mozilla.org/en-US/docs/Web/CSS/will-change)). If you experiment, apply it only during a specific animation, not globally.

### 5.4 Disabling blur "only while resizing": why the current version under-delivers

The current `html.is-resizing` approach is a reasonable fallback, but has three weaknesses:

1. **Late trigger.** The class is added from Tauri's `onResized` event or the page `resize` event, both delivered after the native resize has started and after the renderer has already handled at least one frame. The first frame(s) still paint blur.
2. **Incomplete coverage.** Only a subset of blurred selectors is turned off; `.resume-note`, `.toast.file-toast`, cards, modal, `.sp-pv-tag`, `.pip-return`, bubbly buttons, PiP window, and all `filter` effects are not.
3. **Toggle cost.** `html.is-resizing *` changes a selector that matches every element, forcing a document-wide style invalidation at the start and end of each drag. Re-enabling many backdrop-filters at the end (140 ms after the last resize) can produce a visible "settle" hitch. Replacing blur with a solid background on resize also causes a one-frame visual pop; doing it permanently avoids both the pop and the toggle.

**If you keep a resize mode** (for example, for a future heavy popover), make it:

- scoped to a wrapper (`.player`, `.home-screen`) instead of `html *`; keep the existing `transition:none`/`animation:none` scoped similarly;
- exhaustive for `backdrop-filter` and expensive `filter` within that wrapper;
- triggered as early as possible, including `pointerdown` on any custom grip, and removed after a short idle delay;
- visual-design consistent: the no-blur state should look close to the normal state, not collapse translucent panels into unreadable ones.

But **permanent removal from always-visible chrome is strictly better** than any resize-only switch.

### 5.5 CSS containment and off-screen work

Reyna's Home screen has many cards and large images; the player has layered overlays. CSS `contain` lets the browser stop layout/paint invalidation at a subtree boundary, and `content-visibility: auto` can skip rendering entirely for off-screen sections ([MDN: Using CSS containment](https://developer.mozilla.org/en-US/docs/Web/CSS/Guides/Containment/Using), [Chrome for Developers performance guidance](https://developer.chrome.com/docs/modern-web-guidance/guides/performance/performance), [web.dev: content-visibility](https://web.dev/articles/content-visibility)).

Good candidates:

- `.player`, `.stage`, `.controls`, `.home-screen` / independent home sections, dialog bodies: `contain: layout paint` (or `contain: content`, which is layout + paint + style). Paint containment clips overflow and creates a containing block/stacking context, so **keep fixed-position resize grips, popovers, and overlays outside** a `contain: paint` ancestor or they will be clipped/re-anchored.
- Long Home sections below the fold: `content-visibility: auto; contain-intrinsic-size: auto <estimated height>;` so off-screen cards/images are not laid out or painted while resizing a visible Home section. Do **not** put `content-visibility:auto` on the player stage or above-the-fold content; it adds overhead there and can cause size jumps if `contain-intrinsic-size` is missing.
- Keep `aspect-ratio`/explicit dimensions on card thumbnails and images so resizing does not trigger image intrinsic-size churn.

Avoid `contain: size` or `contain: strict` unless the element has a definite size from its parent; otherwise it can collapse to 0 height.

### 5.6 JS: `ResizeObserver`, `window.resize`, rAF, and debouncing

- **`window.resize`** only says the viewport changed. If you then read `getBoundingClientRect()`/`offsetWidth` in that handler, you force layout at a moment when the browser is already dirty; doing repeated reads/writes causes layout thrashing ([web.dev: ResizeObserver](https://web.dev/articles/resize-observer), [MDN: Window resize](https://developer.mozilla.org/en-US/docs/Web/API/Window/resize_event)).
- **`ResizeObserver`** reports the new element size in the callback, runs after layout and before paint, is batched to at most once per frame per observed element, and avoids the follow-up `getBoundingClientRect()` read ([MDN: ResizeObserver](https://developer.mozilla.org/en-US/docs/Web/API/ResizeObserver), [CSSWG explainer](https://drafts.csswg.org/resize-observer-1/explainer), [Chrome Blink README](https://chromium.googlesource.com/chromium/src/+/HEAD/third_party/blink/renderer/core/resize_observer/README.md)). Use it for **element-specific** work: visualiser/canvas container, overlay geometry, card sizing logic. It is not a way to make the native window frame or mpv paint sooner.
- **Do not debounce layout-dependent CSS/DOM** during drag. The browser must lay out and paint every frame anyway; a debounce only means your JS-derived dimensions stay stale while CSS has already moved (this is the Wails `ResizeDebounceMS` failure mode). Keep debouncing for persistence, popover repositioning, and other non-visual end-of-drag work — the current 140 ms timeout is the right place for that.
- **For the mpv surface, do not sync from JS at all.** See §6. Calling into Rust from a `ResizeObserver`/`resize` handler adds a WebView → IPC → main-thread → cross-process hop on top of mpv's own async resize.
- **Canvas:** never assign `canvas.width`/`canvas.height` on every resize event. That reallocates and clears the backing store and forces re-rasterisation each frame. During drag, let CSS scale the existing bitmap; after idle (same 140 ms settle or a `ResizeObserver`-driven trailing timer), set the backing store to `cssSize * devicePixelRatio` once.
- **rAF coalescing:** if any resize-driven DOM write remains, batch reads, then schedule writes once in `requestAnimationFrame` (the classic pattern in [web.dev: Debounce your input handlers](https://web.dev/articles/debounce-your-input-handlers)). Do not put heavy work in the `Resized` callback.

### 5.7 `backgroundThrottling` and Chromium flags

`backgroundThrottling` is listed as unsupported on Windows in Tauri's config and JS API docs; it maps to WKWebView's inactive scheduling policy on macOS/iOS. It will not affect an active resize. Likewise, Chromium's `--disable-background-timer-throttling`/`--disable-renderer-backgrounding` flags target a different mechanism (WebView2 throttling is controlled by `ICoreWebView2Controller.IsVisible`), are not documented as a WebView2 resize fix, and setting `additionalBrowserArgs` overrides wry's default feature-disable list unless you reproduce it. Leave them alone.

---

## 6. mpv embedding and the video surface

### 6.1 What `--wid` creates

On Windows, `--wid=<HWND>` tells mpv to create its own window and set the provided HWND as its parent ([mpv manual](https://mpv.io/manual/master/); [mpv `w32_common.c`](https://github.com/mpv-player/mpv/blob/master/video/out/w32_common.c)). mpv scales the video to that window and adds letterbox bars. In Reyna, mpv runs as a separate `mpv.exe`, creates a class-`"mpv"` child window under Tauri's top-level HWND, and is kept at `HWND_BOTTOM` (so the transparent/overlaid WebView2 is above it).

This means:

- **Two UI threads, two input queues, two processes.** Tauri's main thread does not own the mpv child; any synchronous `SetWindowPos`/`SendMessage` to it crosses a process boundary.
- **mpv already handles parent resizing.** It installs a `WH_CALLWNDPROC` hook on the parent thread, watches `WM_WINDOWPOSCHANGED`, and calls `resize_child_win()`; it also installs a WinEvent hook for `EVENT_OBJECT_LOCATIONCHANGE`. `resize_child_win` uses `SWP_ASYNCWINDOWPOS | SWP_NOACTIVATE | SWP_NOZORDER | SWP_NOOWNERZORDER | SWP_NOSENDCHANGING`, i.e., it deliberately does **not** block the parent and does **not** change z-order.
- **The child window is the swapchain owner.** When its size changes, mpv's VO reconfigures/resizes the D3D11 swapchain and starts presenting frames at the new size. That work can easily take longer than one 16.7 ms frame, so even with the parent unblocked, video can trail the UI border by several frames during a fast drag. That is expected; the goal is to remove avoidable stalls and make the gap black.

### 6.2 Fix the synchronous refit

The current `fit_child` is correct for initial placement/reparenting, but not for every `WM_SIZE`:

- Remove the `pipwin::refit_child*` calls from the main and PiP `WindowEvent::Resized` handlers and let mpv's hook follow the parent. Because Tauri runs all windows on its main UI thread, mpv's hook on the original parent thread should also observe `WM_WINDOWPOSCHANGED` for the PiP window after `SetParent`; verify this with a quick test.
- Keep an explicit, **async** fit after `enter_pip`/`exit_pip` (`SetParent` changes the parent; mpv needs an initial size). Use:

  ```rust
  SetWindowPos(
      child,
      None,                    // keep z-order during resize; use HWND_BOTTOM only on initial/reparent fit
      0, 0, w, h,
      SWP_ASYNCWINDOWPOS | SWP_NOACTIVATE | SWP_NOZORDER | SWP_NOOWNERZORDER | SWP_NOSENDCHANGING,
  );
  ```

  (Drop `SWP_SHOWWINDOW` and `HWND_BOTTOM` from the live-resize path; they are only needed when newly reparenting/showing.)
- If a post-resize reconciliation is still needed, coalesce it to at most one call per frame/idle on the Rust side, not one per `WM_SIZE`, and never call it synchronously on the UI thread.

This change costs almost nothing and directly removes the cross-process main-thread wait from every resize frame.

### 6.3 mpv options relevant to resize

Current args (`app/src-tauri/src/mpv.rs:412-437`) are a good modern baseline: `--vo=gpu-next --gpu-api=d3d11 --gpu-context=d3d11 --hwdec=auto-safe --no-config --idle=yes --force-window=yes --no-osc --osd-level=0`.

- **Keep `gpu-next` + `d3d11`.** Avoid `--d3d11-flip=no` and `--gpu-api=vulkan` for resize smoothness: mpv has reports of constant black flicker while resizing with `d3d11-flip=no`/Vulkan ([mpv #12642](https://github.com/mpv-player/mpv/issues/12642)) and multi-second freezes while resizing with Vulkan ([mpv #17074](https://github.com/mpv-player/mpv/issues/17074)). Flip-model D3D11 is the intended composed path. (Some AMD fullscreen/black-video workarounds suggest `d3d11-flip=no`; that is a different fullscreen bug and would trade resize quality, so do not apply it pre-emptively.)
- **HDR:** `--target-colorspace-hint=yes` with HDR on Windows 11 is reported to reset the HDR pipeline and flash the whole screen on every resize/fullscreen transition ([mpv #17570](https://github.com/mpv-player/mpv/issues/17570)). If HDR color hinting is enabled anywhere, test with it off before blaming Tauri.
- **Defensive options:** add `--auto-window-resize=no` so a playlist item with different video dimensions can never ask the parent window to resize ([mpv manual](https://mpv.io/manual/master/)). `--keepaspect-window=no` is usually harmless in `--wid` mode (mpv fills the parent and adds bars), but confirm it does not change your desired aspect behaviour. Neither option addresses the child-HWND clock mismatch.
- **Input:** `--input-default-bindings=no`, `--input-builtin-bindings=no`, `--input-vo-keyboard=no` are already set; no need to tune for resize.

### 6.4 The parent hook's limits

The mpv hook runs in the Tauri process's UI thread (Windows injects the hook callback into the hooked thread). It is lightweight (one `FindWindowExW`, two `GetClientRect`, one `SetWindowPos`), but it is another per-resize callback on the same thread. With the synchronous Reyna refit removed, this is acceptable; do not add additional cross-process work in Tauri's own `WM_SIZE`/`Resized` handlers.

### 6.5 Bigger options (only if P0/P1 are not enough)

1. **Freeze and cover the video during drag (medium effort, moderate risk).**
   - On drag start (visible resize class), paint `.video-surface` opaque black (or a snapshot image) so the area does not depend on mpv being current.
   - Optionally hide the mpv child (`ShowWindow(SW_HIDE)`) or freeze its presentation during the drag, let mpv resize its child asynchronously (or only resize once at drag end), then show/refit mpv when the drag settles.
   - This removes swapchain-resize cost from the interactive frames at the price of a brief black/frozen video while dragging. It must be tested for mpv pause/redraw glitches on show (`ShowWindow` can trigger VO redraw/reinit), and for window shrinking/growing exposing the desktop through transparent areas. Keep it as a prototype, not a default, unless P0/P1 leave a clearly mpv-bound lag.

2. **Video as an owned top-level window (medium–high effort).**
   - A transparent UI window above a separate opaque video window avoids needing a transparent WebView2 over a sibling child HWND. A community write-up for a similar mpv + WebView2 app reports that a child video HWND under windowed WebView2 was painted over regardless of transparency, and switched to two top-level windows with the video window as owner ([Scrim compositing notes](https://github.com/badrshs/scrim/blob/main/docs/compositing.md)). Treat that as a community report, not a Tauri guarantee.
   - The Win32 rule is real: an owned window stays above its owner in z-order ([Tauri `parent` docs](https://v2.tauri.app/reference/javascript/api/namespacewindow/#window)). But then you have two top-level windows to move/resize/resize-min-max in lockstep, which adds its own lag and complexity. Not a quick fix.

3. **libmpv D3D11 render API (high effort, long-term).**
   - mpv 0.42 added `MPV_RENDER_API_TYPE_D3D11`: the host supplies an `ID3D11Device` and an `ID3D11Texture2D` per frame, and owns swapchain/presentation ([mpv `render_d3d11.h`](https://github.com/mpv-player/mpv/blob/master/include/mpv/render_d3d11.h), [mpv #5979](https://github.com/mpv-player/mpv/issues/5979)). mpv's own `render.h` recommends the render API over window embedding because embedding "can cause various issues" ([mpv `render.h`](https://github.com/mpv-player/mpv/blob/master/include/mpv/render.h)).
   - This would eliminate the mpv child HWND and the cross-process window nesting: you would decode/render inside libmpv and present from the application's own compositor/swapchain. But it replaces the `mpv.exe` sidecar with `libmpv`, and requires owning a D3D11 device, render thread, swapchain, resizing, focus/input routing, and all IPC replaced by the client API. That is a major rewrite, not a low-effort fix, and it still does not make WebView2 and the video swapchain atomically resize — it only removes one asynchronous participant.

---

## 7. Windows DPI awareness

**No change is needed to process awareness.** tao sets `DPI_AWARENESS_CONTEXT_PER_MONITOR_AWARE_V2` at startup (falling back to Per-Monitor V1/System aware on older Windows) ([tao `dpi.rs`](https://github.com/tauri-apps/tao/blob/dev/src/platform_impl/windows/dpi.rs)). Microsoft recommends Per-Monitor V2 and manifest/API configuration before any HWND exists ([Set default DPI awareness](https://learn.microsoft.com/en-us/windows/win32/hidpi/setting-the-default-dpi-awareness-for-a-process)). Do not call `SetProcessDpiAwareness*` later; it fails once windows exist.

WebView2 has its own `ShouldDetectMonitorScaleChanges` and `RasterizationScale` handling for monitor DPI/text scale changes; windowed hosting inherits DPI behavior from the parent HWND, which is normally what you want ([WebView2 RasterizationScale spec](https://github.com/MicrosoftEdge/WebView2Feedback/blob/main/specs/RasterizationScale.md), [Windowed vs. Visual hosting](https://learn.microsoft.com/en-us/microsoft-edge/webview2/concepts/windowed-vs-visual-hosting)). Tauri/wry uses physical pixel bounds from the parent's client rect for `SetBounds`; keep the mpv child sizing in physical pixels too (`GetClientRect` as `fit_child` does). Do not add logical-to-physical scaling in one layer only.

What to watch:

- **Fractional scaling amplifies cost.** At 150% the window is 1920x1200 physical; at 200% it is 2560x1600. Test the same drag at 100/150/200% on a 60 Hz display. If only high-scale resize lags, focus on raster/GPU cost (blur removal, containment, opaque surfaces), not DPI plumbing.
- **Cross-monitor moves** trigger `WM_DPICHANGED` and resize/re-raster; separate from live edge dragging. Tauri/tao and WebView2 handle this, though windowed WebView2 has known DPI edge cases. If the app has a reproducible misalignment only after crossing monitors, test with the WebView2 window-to-visual hosting mode or capture `GetDpiForWindow`/`devicePixelRatio` before changing anything.
- **`shadow:true` + fractional DPI** interacts with the hidden frame insets (tao minimum-size bugs above); another reason to test `shadow:false`.

---

## 8. Recommended sequence and test plan

### 8.1 Baseline measurement (30–60 minutes)

You cannot tell which clock is slow by feel alone. Record a 60 fps screen capture (OBS/Game Bar) of edge drags and inspect frame-by-frame:

1. Cursor vs. outer window border (top-level responsiveness).
2. Cursor vs. UI control edge (WebView2 content lag).
3. Cursor vs. video frame edge / black bars (mpv swapchain lag).
4. Duration after mouse-up until page/video settles.

Run each case on **Home** and **Player**, on **right edge** and **left edge**, and at **100% and 150%**. Record for 5–10 seconds, then again after 60 seconds of continuous back-and-forth dragging. Also watch:

- WebView2 DevTools Performance (in a dev build) for `Recalculate Style`, `Layout`, `Paint`, `Commit`, `Raster` durations and forced reflow warnings;
- Task Manager/GPU tab or PresentMon for WebView2/`msedgewebview2.exe` and `mpv.exe` GPU/CPU during drag;
- optionally temporary `Instant::now()` timing around the Tauri `Resized` handler, logged only if >2 ms, to prove the sync-refit stall.

Interpretation:

| Observation | Likely clock |
| --- | --- |
| Outer border lags cursor, both UI and video trail together | Tauri UI thread stall (sync mpv refit or other handler work) |
| Outer border and cursor agree; UI chrome trails but video leads/follows separately | WebView2 layout/paint vs mpv swapchain; CSS and separate-HWND effects |
| Home is smooth, Player lags | mpv refit/swapchain/composition, or player CSS (blur/toast/resume note), not general Tauri frame path |
| Both Home and Player lag, worse over 30–60 s continuous drag | Historically Tauri HDC leak (already fixed here); otherwise continuous GC/layer/memory issue — profile |
| Only left-edge drag misaligns HTML | Transparent-window left-origin race ([tauri#13906](https://github.com/tauri-apps/tauri/issues/13906)) |
| Only 150–200% scaling lags | Physical-pixel raster/compositing cost |

### 8.2 Step 1 — P0 changes

1. **Remove per-resize mpv refit** and make the remaining reparent/initial fit async (`lib.rs` only; no frontend changes). Verify main resize still fills mpv correctly; verify PiP entry/exit and PiP resizing. If PiP no longer follows, keep a coalesced async refit only for PiP.
2. **Permanent CSS cleanup:** remove `backdrop-filter` from always-visible player chrome and PiP, remove `.tpi` drop-shadow and decorative blur, then re-test. Do not add new blur to compensate.
3. Keep the 140 ms idle work for persistence/popovers, but check that its first action after removing blur is not a layout-heavy burst.

### 8.3 Step 2 — P1 experiments (config/CSS only)

Run these one at a time and record the same clips:

| Variant | Main window config / CSS | What it isolates |
| --- | --- | --- |
| A (baseline) | current config, P0 changes applied | Remaining gap |
| B (`shadow:false`) | `shadow:false`, keep transparent + noRedirectionBitmap | Hidden native frame / transparent-shadow conflict |
| C (opaque resize) | on `is-resizing`: `.video-surface` black opaque, root backgrounds opaque, `border-radius:0` in player/home | Gap visibility and alpha blending |
| D (background colour) | `backgroundColor:"#000000"` in config | Window-layer gap colour; check whether video gets covered |
| E (diagnostic only) | `decorations:true` or `transparent:false/noRedirectionBitmap:false` | Proves whether Tauri's undecorated/transparent path is responsible |

Expected best default for Reyna if the video-under-WebView architecture stays: **B + C** (shadow off, opaque during drag, blur removed everywhere persistent). Re-evaluate B's visual impact (no native shadow/rounded corners) and decide whether to draw a subtle CSS frame.

### 8.4 Step 3 — P2 polish

- Scope containment (`contain: layout paint` / `contain: content`) on independent regions; add `content-visibility:auto` + `contain-intrinsic-size` only to below-the-fold Home sections. Keep fixed handles and popovers outside paint containment.
- If a resize-mode class remains, scope it, cover all blur/filter, include PiP, and trigger from an edge `pointerdown` where possible.
- Check any canvas/visualiser: move backing-store resizes to idle; use `ResizeObserver` for element-specific geometry; no forced layout reads in resize handlers.
- Audit Home images for fixed aspect-ratio containers so resizing does not trigger image layout churn.

### 8.5 Step 4 — only if still MPV-bound

- Prototype the opaque-black-cover + hide/refit-mpv-at-idle approach behind a flag; measure whether video-in-drag smoothness improves enough to justify a brief frozen picture.
- Evaluate whether the product can tolerate an opaque window (`transparent:false`), which would allow a simpler composition and potentially remove the transparent-overlay costs; this usually requires moving video out of the "beneath WebView2" arrangement.
- Treat libmpv D3D11 render API as a separate architecture project, not a tweak.

---

## 9. Reference list

### Tauri / wry / tao

- Tauri Configuration reference — window options (`transparent`, `shadow`, `noRedirectionBitmap`, `backgroundColor`, `backgroundThrottling`): https://v2.tauri.app/reference/config/
- Tauri JS Window API (`startResizeDragging`, options, platform notes): https://v2.tauri.app/reference/javascript/api/namespacewindow/
- Tauri Window Customization: https://v2.tauri.app/learn/window-customization/
- Tauri JS API windowEffects performance notes: https://v2.tauri.app/reference/javascript/api/namespacewindow/
- Tauri issue #13270 — transparent improves resize, fullscreen measurement: https://github.com/tauri-apps/tauri/issues/13270
- Tauri issue #15569 — progressive undecorated resize degradation: https://github.com/tauri-apps/tauri/issues/15569
- Tauri PR #15614 — fix `HDC` leak that caused #15569: https://github.com/tauri-apps/tauri/pull/15614
- `tauri-runtime-wry` 2.11.4 release: https://tauri.app/release/tauri-runtime-wry/v2.11.4/
- `tauri-runtime-wry` changelog: https://github.com/tauri-apps/tauri/blob/dev/crates/tauri-runtime-wry/CHANGELOG.md
- Tauri PR #15410 — `no_redirection_bitmap` API: https://github.com/tauri-apps/tauri/pull/15410
- Tauri PR #14293 — keep DWM shadow on frameless windows: https://github.com/tauri-apps/tauri/pull/14293
- Tauri PR #16192 — decouple frameless shadows from native frame (closed; discussion): https://github.com/tauri-apps/tauri/pull/16192
- Tauri issue #8308 — transparent not working; disable shadow: https://github.com/tauri-apps/tauri/issues/8308
- Tauri issue #8133 — transparent background and shadows: https://github.com/tauri-apps/tauri/issues/8133
- Tauri issue #14657 — shadow behaviour on Windows: https://github.com/tauri-apps/tauri/issues/14657
- Tauri issue #11088 — borderless top black line; disable shadow: https://github.com/tauri-apps/tauri/issues/11088
- Tauri issue #11321 — transparency/rounded corners on Windows 10: https://github.com/tauri-apps/tauri/issues/11321
- Tauri issue #13859 — rounded corners theme/transparency: https://github.com/tauri-apps/tauri/issues/13859
- Tauri issue #13906 — transparent window HTML misalignment on left-border resize: https://github.com/tauri-apps/tauri/issues/13906
- Tauri issue #14831 — white flash on transparent window creation: https://github.com/tauri-apps/tauri/issues/14831
- Tauri issue #15947 — Windows 10 transparent composition failures: https://github.com/tauri-apps/tauri/issues/15947
- Tauri issue #16341 — Windows 11 long-lived transparent black background: https://github.com/tauri-apps/tauri/issues/16341
- `tauri-runtime-wry` undecorated resize source: https://github.com/tauri-apps/tauri/blob/dev/crates/tauri-runtime-wry/src/undecorated_resizing.rs
- `tauri-runtime-wry` runtime source: https://github.com/tauri-apps/tauri/blob/dev/crates/tauri-runtime-wry/src/lib.rs
- `tao` Windows event loop: https://github.com/tauri-apps/tao/blob/dev/src/platform_impl/windows/event_loop.rs
- `tao` Windows window state: https://github.com/tauri-apps/tao/blob/dev/src/platform_impl/windows/window_state.rs
- `tao` Windows window creation: https://github.com/tauri-apps/tao/blob/dev/src/platform_impl/windows/window.rs
- `tao` Windows DPI: https://github.com/tauri-apps/tao/blob/dev/src/platform_impl/windows/dpi.rs
- `tao` issue #1241 — progressive frameless resize degradation: https://github.com/tauri-apps/tao/issues/1241
- `tao` issue #1426 — min_inner_size with undecorated shadows: https://github.com/tauri-apps/tao/issues/1426
- `tao` issue #1359 — hidden undecorated window first resize height: https://github.com/tauri-apps/tao/issues/1359
- wry Windows WebView2 source (`WM_SIZE`, transparency, background): https://github.com/tauri-apps/wry/blob/dev/src/webview2/mod.rs
- wry 0.52 release note (WebView2 default background colour API): https://v2.tauri.app/release/wry/v0.52.0/

### Microsoft / WebView2 / Chromium / CSS

- Extended Window Styles (`WS_EX_NOREDIRECTIONBITMAP`): https://learn.microsoft.com/en-us/windows/win32/winmsg/extended-window-styles
- `SetWindowPos` (`SWP_ASYNCWINDOWPOS`): https://learn.microsoft.com/en-us/windows/win32/api/winuser/nf-winuser-setwindowpos
- `DwmEnableBlurBehindWindow`: https://learn.microsoft.com/en-us/windows/win32/api/dwmapi/nf-dwmapi-dwmenableblurbehindwindow
- Apply rounded corners in desktop apps: https://learn.microsoft.com/en-us/windows/apps/desktop/modernize/ui/apply-rounded-corners
- WebView2 Windowed vs. Visual hosting: https://learn.microsoft.com/en-us/microsoft-edge/webview2/concepts/windowed-vs-visual-hosting
- WebView2 `DefaultBackgroundColor` spec: https://github.com/MicrosoftEdge/WebView2Feedback/blob/main/specs/BackgroundColor.md
- WebView2 `DefaultBackgroundColor` API remarks: https://learn.microsoft.com/en-us/dotnet/api/microsoft.web.webview2.core.corewebview2controller.defaultbackgroundcolor
- WebView2 `RasterizationScale` spec: https://github.com/MicrosoftEdge/WebView2Feedback/blob/main/specs/RasterizationScale.md
- Chromium issue #376296999 — window resizing jitter / no Windows sync: https://issues.chromium.org/issues/376296999
- Electron issue #36280 — page content resize delay: https://github.com/electron/electron/issues/36280
- Chromium issue #473056837 — backdrop-filter blur performance: https://issues.chromium.org/issues/473056837
- Chromium issue #338730583 — checkerboarding with backdrop-filter layers: https://issues.chromium.org/issues/338730583
- Chromium issue #404285923 — backdrop-filter + SVG filter paint cost: https://issues.chromium.org/issues/404285923
- Production dashboard backdrop-filter measurement report: https://github.com/basecubedev/ems-solarflow-api-control/blob/main/reports/dashboard-perf/flow-rendering-investigation.md
- "The blur that costs is not the one that moves": https://burakcnds.dev/d/the-blur-that-costs
- Wails PR #5596 — remove WebView2 resize debounce, paint background during gaps: https://github.com/wailsapp/wails/pull/5596
- MDN `ResizeObserver`: https://developer.mozilla.org/en-US/docs/Web/API/ResizeObserver
- web.dev — ResizeObserver: https://web.dev/articles/resize-observer
- CSSWG ResizeObserver explainer: https://drafts.csswg.org/resize-observer-1/explainer
- Chromium Blink ResizeObserver README: https://chromium.googlesource.com/chromium/src/+/HEAD/third_party/blink/renderer/core/resize_observer/README.md
- MDN Window `resize` event: https://developer.mozilla.org/en-US/docs/Web/API/Window/resize_event
- web.dev — Debounce your input handlers: https://web.dev/articles/debounce-your-input-handlers
- MDN — Using CSS containment: https://developer.mozilla.org/en-US/docs/Web/CSS/Guides/Containment/Using
- web.dev — content-visibility: https://web.dev/articles/content-visibility
- Chrome for Developers — Modern Web Guidance, Performance: https://developer.chrome.com/docs/modern-web-guidance/guides/performance/performance
- web.dev — Stick to compositor-only properties and manage layer count: https://web.dev/articles/stick-to-compositor-only-properties-and-manage-layer-count
- MDN `will-change`: https://developer.mozilla.org/en-US/docs/Web/CSS/will-change
- Microsoft — Setting default DPI awareness: https://learn.microsoft.com/en-us/windows/win32/hidpi/setting-the-default-dpi-awareness-for-a-process
- Microsoft — High DPI desktop application development: https://learn.microsoft.com/en-us/windows/win32/hidpi/high-dpi-desktop-application-development-on-windows
- Avalonia issue #9103 — flicker with DirectComposition + `WS_EX_NOREDIRECTIONBITMAP`: https://github.com/AvaloniaUI/Avalonia/issues/9103

### mpv

- mpv manual (`--wid`, `--auto-window-resize`, `--keepaspect-window`, D3D11 options): https://mpv.io/manual/master/
- mpv Windows VO source (`resize_child_win`, parent hook, `SWP_ASYNCWINDOWPOS`): https://github.com/mpv-player/mpv/blob/master/video/out/w32_common.c
- mpv issue #12642 — black flicker resizing with `d3d11-flip=no` / Vulkan: https://github.com/mpv-player/mpv/issues/12642
- mpv issue #17074 — video freeze resizing with Vulkan: https://github.com/mpv-player/mpv/issues/17074
- mpv issue #17570 — HDR colours/flicker on resize with `target-colorspace-hint`: https://github.com/mpv-player/mpv/issues/17570
- mpv issue #5979 — D3D11 backend for the Render API (fixed by #17764): https://github.com/mpv-player/mpv/issues/5979
- mpv `render.h` — render API recommended over window embedding: https://github.com/mpv-player/mpv/blob/master/include/mpv/render.h
- mpv `render_d3d11.h`: https://github.com/mpv-player/mpv/blob/master/include/mpv/render_d3d11.h
- Community compositing notes for mpv child HWND + WebView2 (unverified third-party): https://github.com/badrshs/scrim/blob/main/docs/compositing.md
