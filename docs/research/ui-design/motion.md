# Motion Design Canon: A Premium Windows Media Player and Settings

**Project:** Windows desktop media player (working title) — `E:\MediaPlayer`
**Date:** 2026-12-19
**Status:** Research / v1 implementation spec
**Companions:** [design.md](../design.md) (§4.3–§4.7, existing motion budget) × [color.md](color.md) (§5–§7 gradients, glow, glass) × [ui-principles.md](ui-principles.md) (M1, M8, M11, M15–M16, M20, A6–A8) × [settings-background.md](settings-background.md) (Settings stays flat and static) × [tech-stack.md](../tech-stack.md) (§9 Phase 0 compositor spike) × [player-teardown.md](player-teardown.md) (product measurements)

**Skills run before research:** `skill_search.py "motion design animation UI accessibility performance webview"` → loaded `design-research-first`, `motion-craft`, `design-effects`, `design-anti-patterns`, `research-accuracy`, `research-protocol`, `workflow-web-search`, `personal-research-rules`.

**Method.** Platform guidance was read from primary documentation and shipped token files. Consumer-product findings come from shipped CSS bundles where the product is a web app (dated below) and from official release notes/blog posts where the product is native; closed-source internal values are explicitly marked as gaps rather than guessed. Local runtime checks used Microsoft Edge/WebView2 Runtime **159.0.4402.55** (the same Chromium 159 engine that WebView2 uses on this machine), not a finished Tauri build — none exists yet.

**Evidence tags:** `[D]` official documentation or official engineering post · `[S]` shipped source/CSS/token file read on 2026-12-19 · `[E]` third-party measurement/reverse engineering · `[O]` local runtime observation on this machine · `[R]` recommendation/design decision in this document.

---

## 0. Verdict

> **Make it feel alive with speed, hierarchy and a few authored moments — not with long or constant motion.** Richard asked for rich, not flat. The premium result comes from five things: same-frame acknowledgement, origin-aware entrances, interruptible movement, fast exits, and 3–4 signature moments done exceptionally well. Everything else stays still.

### The five jobs of motion

| Job | What it looks like here | Rule |
| --- | --- | --- |
| **Acknowledge** | Play glyph swaps on click; press scale; hover plate; toggle thumb | First visible response on the same frame as input; ≤120 ms to read as instant |
| **Explain change** | Tabs glide; content crossfades; a menu grows from its trigger corner | Motion shows where something came from and where it went |
| **Preserve context** | Drawer slides 24 px from the right edge; Settings page only crossfades | Nothing should fly across the screen if it does not need to |
| **Cover latency** | Thumbnail fades from a real placeholder; buffering spinner after 1 s | Never fake speed with a slow animation; animate only after the UI has already accepted input |
| **Delight, briefly** | Play/Pause dual-glyph morph, seekbar thumb growth + preview, resume dialog, snapshot ring | One focal point at a time; one-shot only; never on a loop |

### What ships in v1

- **Player gets the authored moments:** Play/Pause disc press + dual-glyph morph (200 ms in / 100 ms out), fixed-thin 4 px seekbar rail with thumb growth via `scale` (14→18 px; Richard wants the rail to stay thin, only the thumb grows), transform-only scrubber and progress, 150 ms hover-preview card, origin-aware menus, 220 ms floating drawers, 240 ms resume dialog, 160 ms pin state, 180 ms capped snapshot flash, 200 ms mini-player content reveal.
- **Home gets continuity, not decoration:** thumbnail fade-in only after decode (200 ms), 2 px card lift (160 ms), a gliding tab indicator (220 ms), and a 200 ms content crossfade. No card entrances on every visit, no staggered grids, no parallax, no ambient background motion.
- **Settings stays calm and native:** 200 ms toggle, 220 ms segmented thumb, 120 ms hover, 90 ms press, 140 ms check badge, instant focus, 200 ms in-place page crossfade. **No page slide, no card lift, no blur, no glow pulse, no spring bounce, no animated background, no per-row entrance.**
- **One motion grammar:** `out = cubic-bezier(0.10, 0.90, 0.20, 1.00)` for entrances, `in = cubic-bezier(0.90, 0.10, 1.00, 0.20)` for exits, `move = cubic-bezier(0.80, 0.00, 0.20, 1.00)` for elements already on screen, `linear` only for continuous progress/rotation/flash keyframes. No `ease`, no `ease-in-out` defaults on entrances, no `transition: all`, no elastic bounce.
- **Performance is the gate:** at least 95% of animated properties are `transform` and/or `opacity`; the only non-compositor motions are one-time paints (focus ring, a small border/plate if not layered). Never animate width, height, top, left, margin, padding, `background-position`, SVG path `d`, stroke-dashoffset, blur radius, `backdrop-filter`, or box-shadow blur radius. Blur is static Tier-A chrome only; no blur on drawers, menus, dialogs, cards, Home or Settings.
- **Accessibility is built in:** `prefers-reduced-motion: reduce` is honored, plus an in-app **Animation effects: System / On / Off** control whose default follows Windows. Reduced mode removes spatial motion and replaces it with opacity crossfades or instant state changes; focus rings, state colors, labels and `aria-*` semantics never depend on motion.

### One-screen decision table

| Surface | Feel | Primary duration | Signature motion | Explicitly not doing |
| --- | --- | --- | --- | --- |
| **Player controls / seekbar** | Precise, tactile, immediate | 90–200 ms | Play/Pause morph; seekbar thumb growth + preview | Bouncy Play button; animated glow; width-based volume panel; thickening seekbar rail |
| **Player overlays (drawer, menus, resume)** | Directional, grounded | 150–240 ms | 24 px drawer slide; origin-aware menu scale; dialog rise | Full-screen slide from off-screen; blur tweens; cross-window morphs |
| **Home / library** | Content first, alive when touched | 120–220 ms | Thumbnail fade; 2 px lift; tab indicator glide | Staggered card entrances on every visit; perpetual shimmer; parallax |
| **Settings** | Quiet, native, confident | 0–220 ms | Toggle thumb; sliding segment; selected-option check | Page slide; card lift; springs; blur; background animation |

---

## 1. Evidence, scope, and local verification

### 1.1 What “verified” means here

| Claim type | Evidence used | Confidence |
| --- | --- | --- |
| Platform durations/easings | Official Apple, Material 3, Fluent 2, Microsoft Learn and Fluent UI token files read live | **Confirmed** |
| Shipped product tokens | Actual CSS served by Spotify web player, YouTube player, Plex web app, Apple Music web app on 2026-12-19; hashes/URLs listed in §9 | **Confirmed for the web build tested**; desktop/native clients may differ |
| Native product behaviour (Linear, Arc, Raycast, Infuse, Apple Music) | Official posts/release notes; one third-party reverse-engineering document for Arc; no internal ms tables for most | **Likely / qualitative**, gaps listed in §8 |
| WebView2 capability | Microsoft docs + local Edge/WebView2 159.0.4402.55 checks | **Confirmed on this machine**; evergreen runtime can differ on older machines |
| No blur/backdrop-filter over moving video in our Tauri stack | Vendor caution + Chromium rendering model + architecture-specific risk; not yet measured inside a Tauri+mpv build | **Likely / engineering risk**, must be validated in the Phase 0 spike |
| Every number in the §5 v1 table | A design decision `[R]` anchored to §2–§4 and §7, not a claim that a vendor ships that exact value | **Confirmed as project spec** |

### 1.2 Local runtime checks `[O]`

- Installed **WebView2 Runtime 159.0.4402.55** and **Edge 159.0.4402.55**. Microsoft documents that the WebView2 Runtime “generally provides the same web platform capabilities and update release cadence as the Stable channel of the Microsoft Edge browser”; Tauri’s default Windows install mode uses the WebView2 bootstrapper or the OS-provided Evergreen runtime.
- Edge 159 supports the APIs this spec relies on: Web Animations API (`Element.animate`), CSS transitions/`@starting-style`, `transition-behavior: allow-discrete`, the Popover API (`showPopover`), individual `translate`/`scale`/`rotate`, `linear()` easing, `backdrop-filter`, `prefers-reduced-transparency`, `view-transition-name` / `document.startViewTransition`, and `prefers-reduced-motion`. Emulating reduced motion switched `matchMedia('(prefers-reduced-motion: reduce)')` from `false` to `true`.
- Local layout/paint trace results are in §7.2. They compare compositor-only animations with layout/paint-based equivalents; they are a smoke test on an RTX 3080, **not** a low-end GPU benchmark and **not** a Tauri+mpv frame-time measurement.

### 1.3 What is not covered here

- No actual Tauri app, mpv overlay, or release build exists in `E:\MediaPlayer` yet, so real WebView2 + native mpv frametimes, blur fill-rate, 4K playback cost and 120 Hz behaviour are Phase 0 / Phase 8 work.
- Windows 11 “Animation effects” was not toggled at OS level during this pass; the media query and emulation were verified. The real-build acceptance test is listed in §8.
- Consumer products that are closed-source or native do not publish a motion-token table. Their sections describe verified public evidence and say so where values are absent.

---

## 2. Motion tokens (v1)

### 2.1 Durations

| Token | Value | Role | Why this value |
| --- | --- | --- | --- |
| `--m-instant` | `0ms` | Reduced-motion swap, focus ring | State must not wait for an animation |
| `--m-press` | `90ms` | Pointer-down scale, grab state | Faster than hover; press must read as contact, not transition |
| `--m-fast` | `100ms` | Exits, outgoing glyph, tooltip/menu close | Fluent `durationFaster`; exits should feel quicker than entrances |
| `--m-hover` | `120ms` | Hover plate, thumb growth and reveal; also the hover-intent delay before a seek preview is requested (a timer, not an animation) | Existing canon hover 120 ms; sits between Fluent 100/150 and Material short 100/150 |
| `--m-quick` | `150ms` | Menu/dropdown open, seek preview and HUD entrances, drawer/dialog/toast exits, spinner and skeleton fades | Fluent `durationFast`, Material effect-fast 150 ms, Spotify shortest-3 150 ms |
| `--m-lift` | `160ms` | Card lift and Play hover growth, pin transition | Existing canon 160 ms; short enough to feel attached to the pointer |
| `--m-flash` | `180ms` | Snapshot flash total | One short exposure, not a strobe |
| `--m-base` | `200ms` | Toggle, tab/page content fade (incoming), chrome hide, Play/Pause incoming glyph, thumbnail fade, mini-player reveal, resume scrim, toast entrance | Fluent `durationNormal`; Material effect-default 200 ms; Spotify shortest-4 200 ms |
| `--m-panel` | `220ms` | Drawer slide-in, tab/segmented indicator glide | Existing canon drawer 220 ms; within Fluent 200–250 and Windows 167–250 band |
| `--m-dialog` | `240ms` | Resume dialog entrance | Largest one-off surface; still below Windows 250 ms and far below Material long transitions |
| Loop values | `900ms` / `1400ms` | Spinner rotation / skeleton opacity pulse | Functional loops only; never used for hover, page or entrance motion |

**No v1 UI transition exceeds 240 ms.** 300 ms is the hard ceiling if a future full-window transition is added; 400–600 ms “expressive” transitions are rejected for this desktop utility.

### 2.2 Easing curves

All curves are CSS `cubic-bezier(x1, y1, x2, y2)`.

| Token | Curve | Fluent 2 origin | Use |
| --- | --- | --- | --- |
| `--ease-out` | `cubic-bezier(0.10, 0.90, 0.20, 1.00)` | `curveDecelerateMax` | Entrances, hover/press release, toggles, expansion, reveals — fast start, soft landing |
| `--ease-in` | `cubic-bezier(0.90, 0.10, 1.00, 0.20)` | `curveAccelerateMax` | Exits, outgoing layers, hide transitions — leaves without lingering |
| `--ease-move` | `cubic-bezier(0.80, 0.00, 0.20, 1.00)` | `curveEasyEaseMax` | Elements already on screen: tab/segment indicator, skeleton pulse, optional FLIP reorder |
| `--ease-linear` | `linear` | `curveLinear` | Playback progress, spinner rotation, flash opacity keyframes only |

**Rules**

- Entrances use `out`; exits use `in`; an element that stays on screen and changes position uses `move`; linear is never used for an element that starts from rest and stops (Fluent: linear “can feel unnatural; use it only in cases that need a consistent rate, like rotations”).
- Entrances and exits are asymmetric: **in slower than out** (for example 200/100, 150/100, 240/150, 220/150). This makes the UI feel responsive and avoids making people wait for an exit.
- No overshoot, no elastic, no back easing in v1. A toggle, button, card, pin or dialog has zero gesture momentum at release; Apple’s own fluid-interface guidance starts with 100% damping and reserves bounce for gestures that carry momentum (the Music Now Playing swipe uses 80% damping; the tap uses 100%).
- `cubic-bezier(0.05, 0.7, 0.1, 1.0)` (Material 3 emphasized-decelerate) and Fluent durations 250/300/400/500 remain valid references, but our smaller token set is enough and easier to test consistently.

### 2.3 Springs and interruption

Apple’s WWDC18 “Designing Fluid Interfaces” defines springs by **response** (how quickly the value reaches the target) and **damping** (overshoot), deliberately avoids “duration” for elastic behaviours, and stresses instant response, interruption and redirection. We keep the principles and implement them with retargetable curves in v1:

- **Taps, clicks, hovers, toggles:** no spring. They use the `out`/`in`/`move` tokens above. A critically damped spring with zero initial velocity is visually close to a well-tuned 150–240 ms ease-out, without nondeterministic settle time or extra JS.
- **Interruptibility:** use CSS transitions on the final properties so a reversal starts from the current computed value; use WAAPI only where two independent animations must coordinate (tab indicator FLIP, optional FLIP reorder). Never block input while an animation completes, and never queue a second animation behind the first.
- **Gesture-driven drag/drop (if Playqueue reorder ships after v1):** that is the one place a real spring is justified — pointer-driven position has velocity, siblings shift with `move`/FLIP, and drop can use damping ratio ≈ 0.9 and response ≈ 0.3 s. Not part of the v1 table.
- **Future single-window morph (mini player → full player):** if Phase 0 rejects a second native window, use a FLIP transform (280 ms, `move`) with the compact end state clamped to the window; do not animate native window bounds per frame via IPC.

### 2.4 Reference CSS

```css
:root {
  /* durations */
  --m-instant: 0ms;
  --m-press: 90ms;
  --m-fast: 100ms;
  --m-hover: 120ms;
  --m-quick: 150ms;
  --m-lift: 160ms;
  --m-flash: 180ms;
  --m-base: 200ms;
  --m-panel: 220ms;
  --m-dialog: 240ms;

  /* easings */
  --ease-out: cubic-bezier(0.10, 0.90, 0.20, 1.00);
  --ease-in: cubic-bezier(0.90, 0.10, 1.00, 0.20);
  --ease-move: cubic-bezier(0.80, 0.00, 0.20, 1.00);
  --ease-linear: linear;
}

/* Pattern: never transition all. Name only compositor properties. */
.ctl-icon::before {
  content: ""; position: absolute; inset: 4px; border-radius: inherit;
  background: rgb(255 255 255 / .10); opacity: 0;
  transition: opacity var(--m-hover) var(--ease-out);
}
.ctl-icon:hover::before { opacity: 1; }
.ctl-icon:active { transform: scale(.94); transition: transform var(--m-press) var(--ease-out); }
```

---

## 3. What the platform guidelines actually specify

| System / source | Verified facts (primary source) | What we take | What we reject or adapt |
| --- | --- | --- | --- |
| **Apple HIG — Motion** `[D]` | “Add motion purposefully, supporting the experience without overshadowing it.” “Make motion optional.” “Aim for brevity and precision in feedback animations.” “In apps, generally avoid adding motion to UI interactions that occur frequently.” “Let people cancel motion.” Motion page change log: updated Sep 9, 2025 for Liquid Glass. | Motion as feedback/instruction, not decoration; no animation that blocks the next action; frequent controls get subtle/fast treatment. | Haptics are irrelevant on Windows desktop; Apple’s platform components are not copied. |
| **Apple HIG — Accessibility** `[D]` | With Reduce Motion active, “ensure your app or game responds by reducing automatic and repetitive animations, including zooming, scaling, and peripheral motion.” Listed techniques: tighten animation springs; track gestures directly; avoid depth changes; **replace x/y/z transitions with fades**; avoid animating into/out of blurs. | Reduced mode removes spatial transforms, rotations, scaling, repeating pulses and flash; crossfade or instant swap instead. Never animate blur at all. | A blanket “no motion” that removes state feedback is not acceptable; keep semantics and non-motion cues. |
| **Apple — Designing Fluid Interfaces (WWDC18 803)** `[D]` | Response and interruption: people are “really, really sensitive to latency”; interfaces should be “always responding,” interruptible and redirectable. Springs: start with **100% damping (no overshoot)**; bounce is for gestures that already have momentum. The Music app’s Now Playing bar uses 100% damping on tap, **80% damping** on swipe-to-dismiss. “We actually like to avoid using duration when we’re describing elastic behaviours.” | Same-frame response; reversal from current state; no bounce on taps; continuity from mini-player to full player; spring only for momentum gestures. | We use fixed-duration curves for taps/toggles so they are testable and deterministic; bounce is not a brand default. |
| **Apple — Visual Design and Accessibility (WWDC19 244)** `[D]` | When Reduce Motion is on, the optional “Prefer Cross-Fade Transitions” setting turns lateral slides into “dissolved transitions.” An in-app motion setting can mirror the global setting as its default while allowing customization. | Reduced mode turns slides into fades; our in-app Animation effects defaults to System and may be overridden by the user. | Do not use Reduce Motion as an excuse to ship broken or invisible state changes. |
| **Material 3 — legacy easing & duration** `[D]` | Official note: the easing/duration system is “still used for transitions” but “no longer maintained” after the Expressive spring system. Durations: short1–4 = 50/100/150/200 ms; medium1–4 = 250/300/350/400; long1–4 = 450/500/550/600. Suggested pairs: emphasized 500 (begin/end on screen), emphasized decelerate **400** (enter), emphasized accelerate **200** (exit); standard 300 begin/end, standard decelerate 250 enter, standard accelerate 200 exit. Web fallback for emphasized easing is the standard curve. | 100–200 ms for small controls; exits shorter than entrances; “effects” (color/opacity) use short curves. | 300–500 ms for in-app panels/pages is too slow for repeated desktop use; 400 ms enter is rejected. |
| **Material 3 Expressive — motion physics (May 2025)** `[D/S]` | Springs have stiffness, damping and initial velocity. **Spatial** springs move position/rotation/size and may overshoot; **effects** springs animate color/opacity and must not overshoot. Web conversion table: fast/default/slow **effects** = 150 ms `cubic-bezier(0.31, 0.94, 0.34, 1.00)`, 200 ms `(0.34, 0.80, 0.34, 1.00)`, 300 ms `(0.34, 0.88, 0.34, 1.00)`; fast/default/slow **spatial** = 350/500/650 ms. Material-web token file confirms effects spring stiffness 3800/1600/800, damping 1; spatial stiffness 1400/700/300, damping 0.9. | Effects are short and must not overshoot; only one expressive movement at a time; springs are good for interruption. | No spatial overshoot (`cubic-bezier(0.42, 1.67, 0.21, 0.90)` etc.) on desktop controls; no 500 ms default spatial transition. Our `out`/`move` curves are monotonic. |
| **Fluent 2 — Motion** `[D]` | Principles: Functional, Natural, Consistent, Appealing. “Give larger elements more time to animate than smaller elements. Aim for a fast and smooth motion without making people wait.” Linear only for constant-rate motion. Top-level page transitions: “use a quick fade transition instead of moving or sliding UI elements around on and off the screen.” Accessible motion: include a “no motion” setting, avoid flashes/jarring movement, keep motion constrained to the focused element. | Quick fade for Settings pages and tab content; motion scale by element size; no motion setting; one focal element at a time. | Fluent’s “for most scenarios, a staggered animation is preferred” is not applied to every page load; repeated navigation staggering makes the app slower (see §6.1). |
| **Fluent UI React tokens** `[S]` | Durations: ultraFast 50, faster 100, fast 150, normal 200, gentle 250, slow 300, slower 400, ultraSlow 500 ms. Curves: AccelerateMax `(0.9,0.1,1,0.2)`, AccelerateMid `(1,0,1,1)`, AccelerateMin `(0.8,0,0.78,1)`, DecelerateMax `(0.1,0.9,0.2,1)`, DecelerateMid `(0,0,0,1)`, DecelerateMin `(0.33,0,0.1,1)`, EasyEaseMax `(0.8,0,0.2,1)`, EasyEase `(0.33,0,0.67,1)`. | Our `out`, `in`, `move` curves come directly from the official Fluent token file. Core range 100–250 ms. | 300–500 ms tokens are reserved for rare large events, not in v1; AccelerateMid `(1,0,1,1)` is too abrupt for our exits. |
| **Microsoft Learn — Motion in Windows / Timing and easing / Motion in practice** `[D]` | Windows animation table: Direct Entrance `(0,0,0,1)` at 167/250/333 ms; Existing Elements point-to-point `(0.55,0.55,0,1)` at 167/250/333 ms; Direct Exit `(0,0,0,1)` 167 ms and “ALWAYS combine with fade out”; Gentle Exit `(1,0,1,1)` 167 ms; bare-minimum fade `linear` 83 ms. Motion in practice: forward in slide 300 ms decelerate, forward out 150 ms accelerate; expand 300 ms standard, contract 150 ms accelerate. WinUI named durations: 250 ms normal, 167 ms fast, 83 ms faster. Connected animation back navigation: direct, 150 ms, decelerate. | Windows’ fast band is 83–250 ms; exits are ~150 ms; expanding is slower than contracting; when in doubt, fade plus a tiny movement. | Our app is not WinUI/XAML, so WinUI named animations are reference only; we reproduce the timing grammar in CSS/WAAPI. |
| **Fluent 2 — Wait UX** `[D]` | “For short waits under one second, don’t show any animation—doing so may confuse users.” Timing thresholds: “If the wait is less than one second, don’t show an indicator… For waits between one and three seconds, a spinner is appropriate. If the wait exceeds three seconds, switch to a progress bar or display a content string.” Avoid multiple competing indicators. | Animated spinner/skeleton appear only after 1 s; 1–3 s spinner; >3 s determinate progress/label. Keep one indicator tied to the content. | Do not flash a spinner on every local file open or tab switch; local SQLite/library loads should normally finish before 1 s and show nothing. |
| **W3C WCAG 2.2 — SC 2.3.3 Animation from Interactions (AAA)** `[D]` | “Motion animation triggered by interaction can be disabled, unless the animation is essential to the functionality or the information being conveyed.” Sufficient techniques include `prefers-reduced-motion` in CSS/JS or an app preference. | Disable non-essential interaction motion; keep an in-app override; essential drag tracking is allowed. | Reduced motion does not mean removing functional progress feedback; replace it with non-moving indicators. |
| **W3C WCAG 2.2 — SC 2.3.1 Three Flashes** `[D]` | Content must not flash more than three times in any one-second period or must be below the general/red flash thresholds. Flashing can cause seizures; red flashes are more sensitive. | Snapshot flash is a single, low-amplitude, non-red exposure; never a strobe; off under reduced motion. | No full-white full-screen flash, no repeated flash on burst snapshots, no decorative rapid pulses. |

**Triangulation:** Apple, Material 3, Fluent/Windows and the products in §4 all converge on the same usable desktop band: **micro feedback 50–150 ms; hover/press base 100–200 ms; entrances 150–250 ms; exits 100–200 ms; on-screen indicator moves 150–250 ms; repeated UI never 400–600 ms.** Our tokens sit inside that intersection (90/100/120/150/160/200/220/240 ms), and the longest v1 moment is the one-off resume dialog at 240 ms.

---

## 4. What the best products actually ship

All shipped-CSS values below were read from live bundles on **2026-12-19**; bundle URLs are in §9. They describe the web build, not a promise about native desktop builds.

| Product / evidence | Verified motion behaviour | What to steal | What not to copy |
| --- | --- | --- | --- |
| **Linear** `[D]` — official posts and changelog; 2026 designer interviews | Official post on contextual menus: a triangular pointer “safe area” lets the cursor travel diagonally into a submenu without it closing — “One small thing that you won’t see or think about but will hopefully *feel*.” The 2025 Liquid Glass post describes touch-lift feedback, slight edge distortion while dragging past bounds, variable scroll-edge blur, and deliberately rejecting refraction because it hurts dense-interface legibility. The 2026 UI refresh is framed as “A calmer interface for a product in motion”; “Don’t compete for attention you haven’t earned.” In 2026 interviews the Linear design-engineer guests stress that knowing what **not** to animate matters more than animating everything, that frequent keyboard-initiated actions should appear instantly, and that menus should grow from the trigger’s direction. No official duration table is published. | Invisible details that reduce pointer effort (safe submenu travel); direction/origin-aware popovers; restraint — most of the UI stays still; speed as a feature. | Copying GPU shader materials or Liquid Glass lighting into WebView2 is an unnecessary fill-rate cost for a dense Windows utility; do not animate every icon; no public timing values are claimed here. |
| **Arc** `[E]/[D]` — release notes + third-party reverse engineering; note: Arc is being sunset **Dec 22, 2026** per `arc.net/blog` fetched 2026-12-19 | Official release notes record repeated polish: “Speed and animation improvements the Sidebar,” “New animations for the plus and close tab buttons,” “Additional updates to button animations,” “Improved Peek animation performance and a new interactive dismiss gesture.” Third-party reverse engineering (Arc 1.171, Oct 2026, measured from screen recordings/disassembly) reports: space switch ≈ **0.17 s** of visible motion; sidebar hide starts within **2 frames (≈33 ms)** and settles over **≈150 ms**; Command Bar appears and disappears in a **single frame** (no entrance animation); sidebar row press uses a `CASpringAnimation` to scale **0.992**, response 0.2, damping ratio 0.5, held while pressed; Command Bar scope enter/leave adds a `CASpringAnimation` bounce (damping 0.9, response 0.7, cut to 0.1 s, autoreverses, ≤0.2 s) and a ≈1.2 s ease-out site-colour haze. | Command bars/launchers should appear in one frame; keep press feedback tiny per local target; fix animation performance when adding gestures (Peek); fast space/sidebar transitions. | Do not import a 0.5-damping spring, double-bounce scope transition or 1.2 s splash haze into a frequently used media player; desktop controls get 90 ms press scale and no bounce. |
| **Raycast** `[D]` — official Raycast 2.0 launch + engineering deep dive (May 2026); relevant because Raycast 2.0 runs a shared React/TypeScript UI inside **WebView2 on Windows** with a native shell | “If anything feels off – a wrong animation, a hover state that doesn’t belong, a popover that clips at the window edge – we haven’t done our job.” Their desktop conventions: “No hover highlights on most controls” (macOS-native style), “Settings open in a separate native window,” “Popovers and tooltips render as native windows, not as DOM elements inside the WebView,” and “No flickering when views appear or transition” — they did extensive work to eliminate it. On Windows they note WebView2/Chromium has its own throttling and process model, and that careful initialization avoids the common white-rectangle flash; each window needs its own WebView2 environment. They deliberately reject web-style hover highlights on most controls in favour of native behaviour. | Treat a wrong/clipped animation as a bug; prefer native-feeling restraint; do not delay first usable frame; pre-render one frame before showing a new window; clamp every in-app popover to the window; measure window-creation flash. | Our player is a media-overlay UI, not a launcher: controls need visible hover/pressed feedback. We cannot cheaply replicate native-window tooltips/popovers everywhere in a Tauri app; use in-app Popover-API menus that cannot clip, and keep them opaque and fast. Do not copy “no hover” literally. |
| **Apple Music** `[D]` — Apple HIG + WWDC18 803 (Apple uses the Music app as its worked example) | The Now Playing minibar example: tapping the bar to present Now Playing uses **100% damping** (no overshoot) because a tap has no momentum; swiping Now Playing to dismiss uses **80% damping** for a little bounce because the gesture carries momentum. Reduced Motion replaces lateral slides with crossfades (WWDC19 244). Apple’s system frames/touch behaviors are not available to us; Apple Music web CSS exposes no public player motion-token set. | Continuity between compact and full player; no bounce on clicks/taps; allow bounce only when the user’s gesture has velocity; crossfade under reduced motion. | 80% damping bounce on buttons; 44 pt iOS hit regions; Liquid Glass materials as a default desktop look. |
| **Spotify** `[S]` — shipped web-player CSS build `web-player.38ead97a.css` | Encore tokens in the live bundle: shortest-1…4 = **50 / 100 / 150 / 200 ms**; short-1…2 = **250 / 300 ms**. Curves: productive `cubic-bezier(.3, 0, 0, 1)`, productive-decelerate `cubic-bezier(0, 0, .2, 1)`, productive-accelerate `cubic-bezier(.8, 0, 1, 1)`. Legacy buttons transition over **150 ms** productive, switch to **50 ms** once hovered, hover scale **1.04**, active scale **1**. Menu backdrop fade-in **200 ms**, panel slide-in-right **250 ms** productive, close **200 ms** accelerate. Progress-bar indicator animates `inline-size` for **300 ms** productive. CSS contains View Transition names for the now-playing bar across right-sidebar and cinema-panel transition states. | Hover-in acceleration (once the pointer is already over a control, 50 ms hover feedback feels extremely crisp); hover scale 1.04; exits around 150–200 ms; plain transform/opacity tokens. | Animating `inline-size` on progress (we use `scaleX`); View Transitions on the player bar over video; 300 ms progress fill; keeping transition tokens on `all` properties. |
| **YouTube** `[S]` — shipped `www-player.css` hash `32ecd6ef` | Hover/active plates on Play and buttons: background-color **200 ms** `cubic-bezier(.05, 0, 0, 1)`. Chrome top/bottom autohide: opacity **250 ms** `cubic-bezier(0, 0, .2, 1)`. Scrubber hover: `scale(1.67)` **200 ms** `(.05,0,0,1)`; hovered chapter bar `scaleY(1.4)` **100 ms** `(0,0,.2,1)`. Tooltip: transform+opacity, hidden state **200 ms**, shown state **100 ms** `(.4,0,1,1)`. Popup fade 100 ms in / 100 ms out; animating panels use `transition: all .25s cubic-bezier(.4,0,.2,1)`. Volume panel animates `margin` and `width` for 200 ms. Modern Delhi controls use `backdrop-filter: blur(16px)` on pills, and some control variants also blend backgrounds with `background-blend-mode`. | Scrubber hover as a transform scale; chapter bar growth via `scaleY`; fast tooltip in/out; one consistent 200 ms hover response. | `width`/`margin`/`top` animations (layout); `transition: all`; backdrop blur + blend modes on every pill (costly and contrast-fragile in our overlay); no `left/top` hover preview positioning — use transform. |
| **Infuse** `[D]` — official Firecore posts (Infuse 8, Oct 2024; Infuse 8.1, Feb 2025) | Infuse 8: “Fresh new designs” blending “an inspiring new layout with the minimalistic nature of Infuse”; “The new playback overlay features a contemporary design and has been fine-tuned to provide easy access to commonly used options such as audio/subtitle track selection, volume boost, and playback speed”; browsing infrastructure rebuilt for “significantly better app performance and faster loading of lists and items.” Infuse 8.1: browsing rebuilt for performance, quick alphabet jump; on Apple TV the letter bar is hidden initially and “will appear automatically when scrolling quickly through a list of videos.” No official micro-interaction duration spec is published. | Content-first minimal player overlay; performance work on large libraries is part of design; controls that appear only when the user is already scrolling fast. | tvOS focus/tilt/remote animations; assuming Apple platform springs map to a Windows desktop. Exact timings: gap. |
| **Plex** `[S]` — Plex web app CSS bundles 4.163.0 (main + desktop) + companion teardown | Tokens in the web-app CSS: `--duration-fast: 0.1s`, `--duration-slow: 0.3s`, `--duration-very-slow: 0.6s`. An overshoot curve `cubic-bezier(.6, .4, .2, 1.4)` appears **26 times** in the bundles. `.player-slider-thumb` reveals with `opacity .2s`. The live bundle is the web app shell, not the new native player; companion teardown documents the player overlay as a 100 px translucent bar with 30 px controls and only Play on a disc. | 100 ms fast feedback; 200 ms thumb reveal; restraint with circular containers (only Play is circled). | The 1.4-overshoot curve on dense desktop controls; 600 ms transitions; treating web-shell CSS as proof of the native player’s timings. |

**Cross-product conclusion.** The premium apps that feel “alive” are not the ones with the longest animations. They are the ones that (1) answer input instantly, (2) keep most surfaces still, (3) animate one or two elements with origin, direction and continuity, (4) treat hover/press as physical but tiny, and (5) make command-like surfaces (menus, a launcher, a Play glyph) appear fast. Our signature moments should therefore live in the player and in navigation feedback, not in decorative page-load choreography.

---

## 5. v1 Animation Table (single source of truth)

**How to read:** `out` = `cubic-bezier(0.10, 0.90, 0.20, 1.00)`; `in` = `cubic-bezier(0.90, 0.10, 1.00, 0.20)`; `move` = `cubic-bezier(0.80, 0.00, 0.20, 1.00)`; `linear` = `linear`. All durations are milliseconds. `Transform-only?` = **Yes** only when the animated properties are exclusively `transform` and/or `opacity` (compositor properties); **No** means paint/layout work is involved. Where a cell lists two timings, the first is for the named state and the second for the opposite/release state. GPU cost assumes a normal Windows laptop iGPU at 1080p–1440p; “Low” still needs the Phase 0 spike when it overlaps playing video.

| Element | Trigger | Property animated | Duration (ms) | Easing | Transform-only? | GPU cost | v1? |
| --- | --- | --- | --- | --- | --- | --- | --- |
| **Micro · Hover plate** (icon buttons, list/menu rows) | Pointer enter/leave | `opacity` of a pre-painted `::before` plate (10% white on video, `hover` token on surfaces) | 120 | `out` (0.10, 0.90, 0.20, 1.00) | **Yes** — opacity | Very low | **Yes** |
| **Micro · Press feedback** (icon buttons, cards, control hit areas) | Pointerdown / `:active`; release | `transform: scale()` — .94 icons, .985 cards, .96 Play disc | 90 down / 150 up | `out` (0.10, 0.90, 0.20, 1.00) | **Yes** — transform | Very low | **Yes** |
| **Focus ring** | `:focus-visible` from keyboard/AT | `outline` + `outline-offset` painted immediately; no tween | 0 | none / `linear` | No — one-time paint, negligible | Negligible | **Yes (required)** |
| **Tooltip** | Hover intent 500 ms; focus-visible immediate; leave | `opacity`; `transform: translateY(2px → 0)` | 120 in / 100 out | `out` / `in` | **Yes** — transform + opacity | Very low | **Yes** |
| **Player · Chrome overlay show/hide** | Pointer move; pause, drag, menu or hover keeps it; idle while playing hides | `opacity` of chrome layers; `visibility` switches discretely after hide; never blur radius | 120 show / 200 hide | `out` show / `in` hide | **Yes** — opacity | Low (large layer over video; no blur tween) | **Yes** |
| **Page/tab content change** (Home tabs; Settings pages) | Tab click / route switch | Outgoing `opacity 1 → 0`; incoming `opacity 0 → 1`; Home only adds `translateY(4px → 0)`, Settings opacity only | 100 out / 200 in, overlapping = 200 total | `in` out / `out` in | **Yes** — opacity (+ transform on Home) | Low | **Yes** |
| **Tab indicator** (Home top tabs, Settings sidebar, Tracks narrow tabs) | Active tab changes | `transform: translate3d(x, 0, 0)` (equal widths) or FLIP `translate3d + scaleX` for unequal widths | 220 | `move` (0.80, 0.00, 0.20, 1.00) | **Yes** — transform | Very low | **Yes** |
| **Drawer / floating panel slide** (Tracks, Playqueue) | Open via button/`T`; close via same, `Esc`, or opening the other | `transform: translate3d(24px → 0, 0, 0)` + `opacity 0 → 1`; close to `translate3d(16px, 0, 0)` + `opacity 0`; `visibility` discrete | 220 open / 150 close | `out` / `in` | **Yes** — transform + opacity | Low (720 × ~536 max layer) | **Yes** |
| **Menu / dropdown open + close** (Speed, More, context menus, language picker) | Trigger click, right-click or keyboard; close via `Esc`, outside click, selection, or parent close | `transform-origin` at trigger corner; translate away from trigger by 4 px + `scale(.96 → 1)` + `opacity 0 → 1`; exit reverses to 4 px + `scale(.98)` + opacity 0 | 150 open / 100 close | `out` / `in` | **Yes** — transform + opacity | Low (small layer) | **Yes** |
| **Settings · Toggle switch** | Click, `Space`/keyboard; state/`aria-checked` updates same frame | Thumb `transform: translate3d(0 → 18px, 0, 0)`; track is two pre-painted fills crossfading by `opacity` | 200 | `out` (0.10, 0.90, 0.20, 1.00) | **Yes** — transform + opacity | Very low | **Yes** |
| **Settings · Segmented control indicator** (List/Grid, skip step, theme mode) | Select segment by click or arrow keys | Indicator `transform: translate3d(index × 100%, 0, 0)` on equal segments, or FLIP `translate3d + scaleX` if widths differ; label colors change immediately or via 120 ms opacity | 220 | `move` (0.80, 0.00, 0.20, 1.00) | **Yes** — transform (indicator) | Very low | **Yes** |
| **Sliders · Pointer drag and playback progress** (seekbar, volume) | Pointerdown + move; playback clock tick | Fill `transform: scaleX(p)` (origin left); thumb `translate3d(px, 0, 0)` via `--seek-px`; updates coalesced in one rAF; 1:1 with pointer, no easing lag | 0 direct | `linear` | **Yes** — transform | Very low | **Yes** |
| **Seekbar · Hover thumb growth and reveal** | Hover or `:focus-visible` on 24 px hit row; leave | Rail stays a fixed 4 px at all times (no growth on hover/focus/drag); thumb `opacity 0 → 1` + `scale(.7 → 1.2857)` (14→18 px) | 120 | `out` (0.10, 0.90, 0.20, 1.00) | **Yes** — transform + opacity | Very low | **Yes** |
| **Sliders · Keyboard/click step + Volume HUD** | Arrow keys, clicking rail, wheel step; volume change | Fill/thumb transform to new value; HUD chip `opacity` + `translateY(4px → 0)`; HUD auto-hides after 1.2 s | 120 step; HUD 150 in / 100 out | `out` / `in` | **Yes** — transform + opacity | Very low | **Yes** |
| **Seekbar · Hover preview** (real thumbnail + timestamp + chapter title) | Hover timeline: 120 ms delay; once open, moving updates immediately; leave closes | `opacity 0 → 1`; `translateY(4px → 0)`; `scale(.98 → 1)`; placement via `translate3d()`; image decoded before reveal | 150 in / 100 out | `out` / `in` | **Yes** — transform + opacity | Low (one 160 × 90 preview layer) | **Yes** |
| **Seekbar · Drag grab state** | Pointerdown on rail/thumb; release | Thumb `scale(.7 → 1.2857)` on grab (14→18 px; rail stays 4 px); preview stays pinned and follows pointer; release returns thumb to its resting/hover scale; no seek “catch-up” animation | 90 grab / 120 release | `out` (0.10, 0.90, 0.20, 1.00) | **Yes** — transform | Very low | **Yes** |
| **Player · Play/Pause hover and press** | Hover on 64 px button; pointerdown; release | Disc `transform: scale(1 → 1.0625)` (64 → 68 px visual, layout box stays 64); press `scale(.96)`; release back to hover/rest | 160 hover / 90 press / 150 release | `out` (0.10, 0.90, 0.20, 1.00) | **Yes** — transform | Very low | **Yes** |
| **Player · Play/Pause glyph morph** | Click, `Space`, `K`; `aria-pressed`/state flips immediately | Two stacked glyph layers inside the disc: incoming `opacity 0 → 1`, `rotate(±60° → 0)`, `scale(.7 → 1)`; outgoing `opacity → 0`, `rotate(0 → ±60°)`, `scale(1 → .7)` (mirrored signs for Play→Pause vs Pause→Play) | 200 in / 100 out | `out` / `in` | **Yes** — transform + opacity | Very low | **Yes** |
| **Player · Playback-start bloom** (optional) | First confirmed playing frame after pressing Play | Pre-painted halo pseudo-element `opacity 0 → .55 → 0` and `scale(.92 → 1.06 → 1)`; never animate `box-shadow` or `filter` | 200 | `out` (0.10, 0.90, 0.20, 1.00) | **Yes** — transform + opacity | Very low | **Optional** — one-shot only; off under reduced motion |
| **Home · Thumbnail fade-in** | Thumbnail decoded (`img.decode()`); cache hit shows immediately | `opacity 0 → 1` on a static surface placeholder; no blur, no scale, no translate | 200 | `out` (0.10, 0.90, 0.20, 1.00) | **Yes** — opacity | Very low | **Yes** |
| **Home · Card hover lift** (grid cards, Continue Watching) | Hover / `:focus-visible`; not used in Settings | `transform: translate3d(0, -2px, 0)`; pre-painted elevation/border overlay `opacity 0 → 1`; hover play badge `opacity` + `scale(.9 → 1)` | 160 | `out` (0.10, 0.90, 0.20, 1.00) | **Yes** — transform + opacity | Low (one hovered card) | **Yes** |
| **Settings · Option card select** (theme tiles, option cards) | Click / keyboard | Border/elevation overlay `opacity 0 → 1`; check badge `opacity 0 → 1` + `scale(.8 → 1)`; card does **not** lift or resize | 120 border / 140 badge | `out` (0.10, 0.90, 0.20, 1.00) | **Yes** — opacity + transform on pseudo layers | Very low | **Yes** |
| **Player · Resume popup entrance** | Open file with saved progress; dismiss via Continue, Start over, `Esc` | Scrim `opacity 0 → 1`; dialog `opacity 0 → 1` + `translateY(6px → 0)` + `scale(.97 → 1)`; close `opacity → 0` + `translateY(4px)` + `scale(.985)` | 200 scrim / 240 dialog; 150 close | `out`; close `in` | Scrim opacity; dialog transform + opacity | Low | **Yes** |
| **Window · Mini player open / close** | More → Mini player or shortcut; close/restore | New compact WebView window shown at final bounds: shell `opacity 0 → 1` + `scale(.985 → 1)`. Close is a native window swap: mini hides and main restores same frame; no bounds tween, no cross-window FLIP | 200 reveal; 0 close | `out` (0.10, 0.90, 0.20, 1.00) | **Yes** inside the page — transform + opacity; native show is separate | Low in page; window-creation cost measured separately | **Yes** (reveal only) |
| **Mini player · Always-on-top pin** | Click / shortcut on 40 px pin button | Filled pin layer `opacity 0 → 1` + `rotate(-25° → 0)` + `scale(.85 → 1)`; unfilled layer fades out; accent + `aria-pressed` carry state | 160 | `out` (0.10, 0.90, 0.20, 1.00) | **Yes** — transform + opacity | Very low | **Yes** |
| **Player · Snapshot flash** | Click snapshot / `S` | Full-frame white overlay `opacity 0 → .10 → 0`; snapshot button ring `scale(.9 → 1.35)` + `opacity .5 → 0`; toast enters separately | 180 flash; 240 ring | `linear` (flash) / `out` (ring) | **Yes** — opacity + transform | Low (one full-frame quad, one-shot) | **Yes, capped** — peak alpha ≤ .10; never 100% white; never repeat; off in reduced motion |
| **Overlay · Toast** (“Snapshot saved · Open folder · Copy”, errors, prune notice) | Snackbar appears; auto-dismiss after 3 s; manual dismiss | `opacity` + `translateY(6px → 0)`; exit `opacity → 0` + `translateY(4px)` | 200 in / 150 out | `out` / `in` | **Yes** — transform + opacity | Very low | **Yes** |
| **Loading · Buffering spinner** | Engine waiting after 1,000 ms; only one indicator | `transform: rotate(0 → 360deg)` infinite on a small SVG; container `opacity` fade in/out | 900 per turn; 1,000 delay; 150 fade | rotation `linear`; fade `out` | **Yes** — transform + opacity | Very low | **Yes** — delayed ≥ 1 s; show 1–3 s; static label under reduced motion |
| **Loading · Skeleton pulse** | Library/Home content expected to exceed 1 s; after 1,000 ms delay | One container `opacity .55 ↔ .85` pulsing over static blocks; content crossfades in/out; no gradient sweep, no per-card layers | 1,400 cycle; 200 in / 150 out | pulse `move` (0.80, 0.00, 0.20, 1.00); fades `out` | **Yes** — opacity | Very low (one layer) | **Yes** — no shimmer sweep, no stagger |
| **All · Reduced motion** | System `prefers-reduced-motion: reduce` or in-app Animation effects = Off/Reduce | Spatial transforms, rotation, scale, pulses and flash removed; `opacity` crossfades 0–100 ms or instant state swaps; functional drag tracking unchanged | 0–100 | `linear` or `out` | **Yes** — opacity only | Lower than default | **Required** |

---

## 6. Implementation recipes and rules

### 6.1 Global grammar

1. **Acknowledge on the input frame.** Toggle `data-state`, `aria-pressed`/`aria-checked`, the Play/Pause glyph, toggle thumb movement and menu highlight synchronously in the event handler. Animations describe the state change; they never delay it. If the engine or OS rejects the command (e.g. `setAlwaysOnTop` fails), revert optimistically changed state and show a toast.
2. **One focal motion per interaction.** Two or more unrelated elements must not perform competing entrances. A menu open may animate only the menu layer (items are immediately present). A drawer open animates only the drawer layer. A tab switch may run the 220 ms indicator and the 200 ms content crossfade; those are one spatial cue + one fade, not a stagger.
3. **Origin and direction.** Menus/popovers scale from the trigger corner and translate *away from the trigger* (downward for a trigger above, upward for a trigger below, rightward for a trigger on the left). Drawers enter from the edge they occupy and leave toward where they came from. Pages fade in place (Fluent top-level guidance), never slide horizontally like a phone tab bar.
4. **Enter slower than exit.** In/out asymmetry is mandatory: `--ease-out` and a longer duration for entering/expanding; `--ease-in` and a shorter duration for exiting/contracting. CSS transitions must assign different durations on the open and closed states (the transition declared on the target state applies when entering that state).
5. **No entrance animation on keyboard-initiated, repeated surfaces.** Menus and dropdowns still use their 150/100 ms transform because origin is useful on mouse; a command palette/quick overlay, if added later, should appear in one frame. Tooltips on keyboard focus appear immediately (no 500 ms delay).
6. **Stagger is not a default.** Fluent 2 lists staggering as a tool to soften large entrances, but Apple HIG warns against adding motion to frequent interactions and Linear’s design team stresses that what you do not animate matters more. Therefore no staggered card/list entrance on Home tabs, Settings pages, library scroll or reopening the window. If a one-time first-run/onboarding reveal is ever added, cap it at 6 items × 15–20 ms offsets and total ≤ 250 ms; do not put it in the main player or Settings.
7. **No perpetual decorative motion.** Only functional loops are allowed: buffering rotation, skeleton opacity pulse (and the spinner stops/fades once data arrives). No breathing glow, gradient shift, floating cards, parallax, animated grain, auto-playing album-art motion unrelated to playback state, or cursor-following glow.
8. **No animation libraries in v1.** CSS transitions + WAAPI cover every row in §5. GSAP/Framer Motion/Lottie add bundle weight, a second scheduling model and often JS-driven style writes. Use WAAPI only for FLIP/coordination; use CSS for everything state-based.

### 6.2 Player chrome and Play/Pause

**Chrome overlay**

- Show on pointer move or any control interaction with 120 ms opacity `out`. While paused, dragging, hovering a control, or while a drawer/menu/dialog is open, force the overlay visible and cancel the idle timer.
- Hide only while playing after 2.5 s idle with the pointer away: 200 ms opacity `in`. Set `pointer-events: none` and `visibility: hidden` after the transition ends (or use `transition-behavior: allow-discrete` on `visibility`). Do not unmount/remount controls on every hide — that would re-create layers, lose focus and cause flicker.
- The top title strip and bottom control band fade together as one overlay layer; do not stagger title/meta/time/buttons. In the hidden state use `visibility: hidden` so the chrome leaves the tab order and accessibility tree; player shortcuts still work globally. If the user presses `Tab` while the stage has focus and the chrome is hidden, show the chrome immediately (0 ms) and focus its first control; any control focus, pause, drag, hover over a control, or open drawer/menu/dialog also forces the chrome visible.
- **Blur:** the existing Tier-A chrome tint (`bg` 78% + static `blur(24px) saturate(140%)` per `color.md`) is the only default blur in the player. Animate only the overlay's opacity; never transition `backdrop-filter`, blur radius or saturation. When hidden, ensure the blurred element is `visibility: hidden` so Chromium is not compositing a blur layer under the whole stage. If Phase 0 or low-end GPU tests show a frame-time problem, ship a tint-only fallback (no backdrop-filter) — tint opacity already carries contrast. V1 tightening: no blur on the drawer, text-menu/popover surfaces, resume dialog, preview card, toast, or any Settings/Home surface; a tiny Tier-B pill (for example a volume HUD chip) remains optional only if Phase 0 proves it cheap, otherwise use an opaque `elevated`/`surface` chip.

**Play/Pause button (signature moment)**

- The hit box and layout cell stay **64 × 64**. Scale the inner disc (hover 64 → 68 = `scale(1.0625)` in 160 ms `out`; press `scale(.96)` in 90 ms `out`). The focus ring is drawn on the fixed hit box and must not scale or move.
- Two absolutely positioned glyph layers (Play and Pause) are stacked inside the disc, each centered optically. Do **not** morph an SVG `d` path or animate stroke dash offsets: that repaints every frame. The dual-layer opacity/rotate/scale recipe in §5 is entirely compositor-driven.
- State flips on the same frame as click/`Space`/`K`; CSS keyed on `[data-state="playing"]` animates the two layers. On rapid repeated presses, transitions reverse from their current values; do not queue animations and do not lock the button.
- Reduced motion: plain 80–100 ms opacity crossfade (or instant swap) with no rotation or scale; the disc still changes state; no bloom.
- If buffering occurs, do not replace the Play glyph with an animated spinner inside the 64 px disc. Show the single buffering indicator near the stage/seekbar after 1 s; the transport remains answerable.

```css
.play { width: 64px; height: 64px; display: grid; place-items: center; position: relative; }
.play__disc {
  width: 64px; height: 64px; border-radius: 50%;
  display: grid; place-items: center; position: relative;
  transition: transform var(--m-lift) var(--ease-out);
}
.play:hover .play__disc { transform: scale(1.0625); }
.play:active .play__disc { transform: scale(.96); transition-duration: var(--m-press); }

.play__glyph {
  position: absolute; inset: 0; margin: auto; display: grid; place-items: center;
  transition: opacity var(--m-fast) var(--ease-in),
              transform var(--m-fast) var(--ease-in);
}
.play[data-state="playing"] .play__glyph--play,
.play[data-state="paused"] .play__glyph--pause {
  opacity: 0; transform: rotate(60deg) scale(.7); pointer-events: none;
}
.play[data-state="playing"] .play__glyph--pause,
.play[data-state="paused"] .play__glyph--play {
  opacity: 1; transform: rotate(0) scale(1);
  transition: opacity var(--m-base) var(--ease-out),
              transform var(--m-base) var(--ease-out);
}
@media (prefers-reduced-motion: reduce) {
  .play__glyph, .play[data-state] .play__glyph { transform: none !important; transition-duration: var(--m-fast) !important; }
}
```

### 6.3 Seekbar and sliders (signature moment)

**Structure and timing**

- Hit row: 24 px tall (`padding`/pseudo hit area), visual rail: a fixed **4 px-tall** rail at all times — **do not thicken on hover, focus-visible or drag**. Richard wants the rail to stay thin; only the thumb grows. Never animate `height` or `scaleY` on the rail.
- Track layers: unplayed, buffered, played each as an absolutely positioned full-width pill using `transform: scaleX(var(--p)); transform-origin: left center;` for `p=0..1`. Played fill updates with the playback clock at most once per rAF, with no CSS transition (direct), so the handle and fill never lag behind each other.
- Thumb: 14 px handle with opaque 2 px `background` ring + allowed glow token (static). Its travel is `transform: translate3d(var(--seek-px), 0, 0)` where JS sets `--seek-px = progress × railWidthPx` from a ResizeObserver-cached rail width. Do not animate `left`, `margin-left` or width. Thumb is `opacity: 0; transform: scale(.7)` at rest and appears on hover/focus-visible/drag in 120 ms `out`, growing to `scale(1.2857)` (14→18 px) via transform only; the rail itself stays 4 px.
- Drag: `setPointerCapture` on pointerdown; store the latest pointer X, perform **one** rAF update of `--p`/`--seek-px` and preview position; commit seek to the engine at pointerup (or throttled preview seeks only if the engine remains responsive) and reconcile from the engine's confirmed time when not dragging. The UI must follow the pointer, not engine echo latency, or scrubbing feels rubbery.
- Hover preview: timer starts on first hover over the 24 px row; after 120 ms show; once shown, pointer movement updates content and `translate3d` position immediately with no re-delay. The card is `position: fixed/absolute` with `top:0; left:0; transform: translate3d(x, y, 0)` after clamping to the stage; never animate `left`/`top` like YouTube's tooltip CSS. Build the thumbnail offscreen, `await img.decode()`, then reveal with the 150 ms opacity/translate/scale transition. Leaving fades 100 ms `in` and sets `visibility: hidden` (no layout removal). During drag the preview stays visible and pinned above the pointer; it must not close on pointerleave while captured.
- Keyboard/focus: `:focus-visible` shows the thumb and preview immediately (0 ms delay); arrow/Home/End/0–9 steps use 120 ms `out` on fill/thumb only; no animation delays the value change itself. `role="slider"`, `aria-valuetext` and focus handling follow `ui-principles.md` M20.
- Volume slider: 96 px (80/72 responsive) with 4 px rail, fill `scaleX`, thumb opacity/scale on hover/focus, direct drag, 120 ms keyboard steps. Volume HUD chip (top-right) enters 150 ms `out` (`opacity` + 4 px translate), stays while adjusting, holds 1.2 s, exits 100 ms `in`. No width/margin expansion like YouTube's volume panel.

```css
.seek__rail { position: relative; height: 4px; } /* fixed 4 px: never thickens on hover/focus/drag */
.seek__fill { position: absolute; inset: 0; border-radius: inherit; transform-origin: left center;
  transform: scaleX(var(--p, 0)); }
.seek__thumb { position: absolute; left: 0; top: 50%; translate: 0 -50%;
  transform: translate3d(var(--seek-px, 0px), 0, 0) scale(.7); }
.seek:hover .seek__thumb, .seek:focus-within .seek__thumb,
.seek[data-dragging="true"] .seek__thumb {
  transform: translate3d(var(--seek-px, 0px), 0, 0) scale(1.2857); /* 14 → 18 px thumb only */
}
```

### 6.4 Drawers, menus/dropdowns, and resume popup

**Drawer / floating panel (Tracks, Playqueue)**

- Position is already final in layout (`top: 64px; right: 8px; bottom: 120px` windowed, etc. per `design.md` §4.4). Animate only `transform: translate3d(24px, 0, 0) → translate3d(0,0,0)` and `opacity`; close reverses toward +16 px and fades. Using 24 px (not 100% of 720 px) keeps the animation crisp, keeps the panel feeling anchored to the right edge, and avoids moving a huge texture across the video stage; if a future edge-to-edge sheet ships, `translate3d(100% → 0)` at 240 ms `out` is the only alternative.
- `visibility` is discrete: hidden before open, hidden after close. When closed, the element must not keep a compositor layer. No `backdrop-filter`, no blur, no `box-shadow` tween; the drawer's static shadow/border is painted once. The drawer surface is opaque per `color.md`.
- Only one drawer exists at a time: if Tracks is open and Playqueue is requested, close Tracks with the 150 ms exit while Playqueue opens (one open layer + one exiting layer — acceptable), or cross-swap in the same 220 ms. Never animate both open simultaneously with a layout push; the player content never reflows when a drawer opens (overlay, not layout column).
- Do not animate drawer width, `right`, or `flex-basis`; do not animate the 3-column grid; when narrow fallback switches columns to segmented tabs, do it as a state change without height morph (the drawer uses its final height).

**Menus and dropdowns (Speed, More, row ⋯, context menu, language picker)**

- Use the native **Popover API** inside the WebView (`popover="auto"` + `showPopover()`/`hidePopover()`), positioned with `position: fixed` and clamped to the app viewport; this gives top-layer rendering (never clipped by card `overflow`), `Esc` and light-dismiss for free, and keeps the menu inside the window like VLC's desired in-app three-dot menu. It is supported in Edge/WebView2 159 (verified locally). Fallback if needed: absolutely positioned element in a root overlay layer with manual outside-click/Esc handling.
- Compute placement from the trigger's `getBoundingClientRect()`: prefer below/right-aligned to the trigger, flip above when close to the bottom, clamp x/y with 8 px margin. Set `transform-origin` to the trigger-side corner (`top left`, `top right`, `bottom left`, `bottom right`). Enter from `translateY(-4px) scale(.96)` (or opposite sign when flipping up) to none + opacity 1 in 150 ms `out`; exit to `translateY(-2px) scale(.98)` + opacity 0 in 100 ms `in`. Do not animate item entrances; items are visible as the surface opens. Do not grow menus from `scale(0)`; 0.96 keeps text crisp.
- Speed menu/dropdown with search (language picker): same 150/100 ms; the search field and list are laid out at final size; no accordion/height animation. Check-mark state changes immediately; if a badge animates use 140 ms opacity/scale of a check layer, not an SVG path draw.
- Context-menu items use the 120 ms hover plate; no press scale on menu rows (only opacity plate + selection highlight) to avoid row wobble. If nested submenus are added later, implement a Linear-style triangular safe travel corridor between parent item and submenu so diagonal pointer movement never dismisses the submenu; do not add nested submenus to Speed v1.

```css
/* Menus: top-layer popover, entry/exit via @starting-style + allow-discrete. */
.menu[popover] {
  position: fixed; inset: auto; margin: 0; /* JS sets top/left from trigger rect + clamping */
  padding: 6px; border-radius: 12px; border: 1px solid var(--hair);
  background: var(--elevated); color: var(--text);
  opacity: 0; transform: translateY(-4px) scale(.96);
  transition: opacity var(--m-fast) var(--ease-in),
              transform var(--m-fast) var(--ease-in),
              overlay var(--m-fast) allow-discrete,
              display var(--m-fast) allow-discrete;
}
.menu[popover]:popover-open {
  opacity: 1; transform: none;
  transition: opacity var(--m-quick) var(--ease-out),
              transform var(--m-quick) var(--ease-out),
              overlay var(--m-quick) allow-discrete,
              display var(--m-quick) allow-discrete;
}
@starting-style {
  .menu[popover]:popover-open { opacity: 0; transform: translateY(-4px) scale(.96); }
}
```

**Resume popup (Continue from 12:34?)**

- Scrim: a plain `background` layer (`rgb(bg / .62)`), opacity 0 → 1 in 200 ms `out`; no animated blur and no `backdrop-filter: blur(12px)` in v1 (the dialog is opaque and the video may be starting behind it; skipping a static 12 px blur avoids a full-stage blur layer for a single dialog).
- Dialog: opaque `elevated` surface; enter `opacity 0 → 1`, `translateY(6px → 0)`, `scale(.97 → 1)` in 240 ms `out`. Exit 150 ms `in` back to `opacity 0`, `translateY(4px)`, `scale(.985)`. No spring bounce; this is a decision prompt, not a reward celebration.
- Focus moves to the primary **Continue** button on open; `Esc` equals Continue (per `design.md`); focus returns to the invoking element if the popup is dismissed without a choice. Enter/Space on the focused button is never delayed by animation. Under reduced motion, scrim and dialog crossfade 100 ms with no scale/translate.
- Do not play a separate “shutter” or loading animation before the dialog; the video stage/chrome should render immediately and the dialog rises once over it. If the dialog is shown while playback is already advancing, do not continuously animate its shadow/glow.

### 6.5 Mini player, always-on-top pin, snapshot flash, toast

**Mini player open/close**

- In the Tauri architecture, mini player is its own compact, resizable, always-on-top window; the main window's video surface must not be shrunk inside the DOM as a fake animation. Never tween native window size/position via JS or IPC per frame — it relayouts the WebView, resizes the video surface and risks black frames/stale textures, especially with mpv attached.
- **Open:** create (or show, if a measured pre-warm is justified) the mini window at its final compact bounds with `alwaysOnTop: true`. Wait for its first painted frame (for example, a `requestAnimationFrame` round-trip acknowledged over IPC before calling `show()`), then show the window and run a 200 ms `out` reveal on the shell (`opacity 0 → 1`, `scale(.985 → 1)`). Hide the main window only after the mini window is visible, or hide main first and show mini immediately behind it if both transitions would overlap; do not crossfade two video surfaces (two video outputs composited together look like a ghost).
- **Close:** restore/show the main window at its recorded bounds and hide the mini window in the same native action; the player's overlay state is restored. A 100 ms fade on the mini window before hiding is optional only if it does not delay main restoration; the table treats close as 0 ms native swap. No FLIP from mini bounds to main bounds in v1.
- If cold window creation is visibly slow, options are (a) pre-create a hidden mini window at startup (faster first open, more baseline memory — Raycast's 2026 engineering post documents the WebView memory trade-off), or (b) show the native window immediately with a static mini shell and start the 200 ms content reveal on the first painted frame. Measure both in the Phase 0 vertical slice; do not hide latency behind a longer animation.
- Always-on-top: `setAlwaysOnTop(true)` is native, synchronous-feeling and does not need a motion transition on the window itself. The pin icon provides the visual feedback (below).

**Always-on-top pin**

- 40 × 40 hit box. When `aria-pressed` becomes true, the filled pin layer fades in while rotating from −25° to 0° and scaling .85 → 1 in 160 ms `out`; the outline layer fades out. On unpin, reverse quickly (120–160 ms `out`); no bounce, no continuous wink.
- State is expressed by filled pin + `accent` + a small dot/label, never motion alone. Call `setAlwaysOnTop(next)` immediately and optimistically update the icon; on rejection revert state and show an error toast. In the mini player, the control tooltip reads “Always on top” with its pressed state exposed via `aria-pressed`.

**Snapshot flash and toast**

- The flash overlay is a full-window `position: fixed; inset: 0; background: #fff; pointer-events: none; opacity: 0` layer above the stage but below toasts/dialogs. On snapshot trigger, WAAPI animates `opacity: [0, .10, 0]` over 180 ms `linear` (or `out` for a slightly faster falloff). At the same time, a pre-painted ring around the snapshot icon animates `transform: scale(.9 → 1.35)` and `opacity: .5 → 0` in 240 ms `out`.
- **Cap:** peak overlay opacity **≤ 0.10** and one-shot only. Do not ship a 100% white full-screen flash, do not flash red, and do not fire multiple flashes for burst snapshots — repeated bright full-area changes are both uncomfortable and a WCAG 2.3.1 risk. Under reduced motion or Windows “Animation effects” off, skip the full-frame flash and ring entirely; show the toast and a static “saved” icon change instead. The primary confirmation is still the toast (“Snapshot saved · Open folder · Copy”, `role="status"`), which enters 200 ms `out` (opacity + 6 px rise), remains 3 s, and exits 150 ms `in`.
- Do not animate a real camera-shutter graphic, cross-fade the video frame, or animate the video brightness; the snapshot itself must be the exact engine frame, not the UI-flashed frame.

### 6.6 Home, library, tabs, and Settings

**Thumbnails**

- Reserve the final image box immediately with a static `surface` placeholder (16:9 radius 12 on cards, 96 × 54 radius 8 in list rows). When the real thumbnail arrives, decode it offscreen (`img.decode()`), swap the `src`, then transition `opacity 0 → 1` over 200 ms `out`. Cache-hit images start at opacity 1 with no transition. Never crossfade `background-image`, blur the thumbnail up from a tiny placeholder, or animate `filter`. If a thumbnail is missing, show a neutral surface with title/meta — never a logo or app icon overlay.
- Do not use skeleton shimmer per thumbnail; a row can render immediately with title/meta and let its real thumbnail fade in when generated. This avoids dozens of simultaneous skeleton layers and matches the product's “real thumbnails, never fake icons” rule.

**Cards**

- Continue Watching cards and grid cards: hover/focus-visible lifts the card content by exactly 2 px (`translate3d(0,-2px,0)`, 160 ms `out`), while the hover elevation/border is a pre-painted pseudo-element whose `opacity` fades 0 → 1 in 120–160 ms. Hover play badge (44 px accent circle) fades in with `scale(.9 → 1)` 140–160 ms `out`; it is an additional discoverability cue, not the only signifier (the card is clickable and its `⋯`/Play affordances remain visible where required).
- On pointer leave, the lift returns in the same 160 ms `out` (or 120 ms); release from `:active` uses the 90 ms press scale `.985` with a 150 ms return. Do not move neighbouring cards, reflow the grid, or animate card width/height. No entrance stagger and no scroll-triggered pop-in.
- Settings option cards deliberately do **not** lift: selecting a theme/skip-step option only crossfades the border/elevation overlay (120 ms) and pops the check badge (`opacity` + `scale(.8 → 1)`, 140 ms `out`). A selected card shows accent border + check badge/text; motion is not the state indicator.

**Tabs, segmented controls, and Settings pages**

- Tab indicator: make the active indicator an absolutely positioned element (2 px accent underline on Home, filled rounded pill/bar on Settings sidebar, underline on narrow Tracks tabs). For equal-width tabs use `translate3d(index × 100%, 0, 0)` with `transition: transform 220ms var(--ease-move)`. For unequal widths, measure old/new `offsetLeft`/`offsetWidth` once on activation, animate the indicator with WAAPI from `translate3d(oldX,0,0) scaleX(oldW/newW)` to `translate3d(newX,0,0) scaleX(1)` with `transform-origin: left center`, and commit the final style; never animate `left`/`width`. Cache measurements on resize; do not read layout inside pointer handlers.
- Segmented control uses the same 220 ms `move` glide; the active label color may change immediately or via 120 ms opacity crossfade. The control's own width/height never changes; a 7-option skip-step control should be equal-width segments or fall back to a dropdown at narrow widths rather than animating unequal widths.
- Content: run a 200 ms overlapping fade — outgoing layer `opacity → 0` in 100 ms `in`, incoming layer `opacity 0 → 1` in 200 ms `out` (Home may add a 4 px rise; Settings uses opacity only). Both layers are absolutely stacked for the crossfade or the old layer is, so no layout shift occurs. `aria-selected`/route state and focus update immediately; keyboard users can continue interacting during the crossfade (no pointer-events lock). Do not slide Home/Settings content horizontally or use View Transitions API in v1.
- Settings pages are deliberately the calmest surface in the product: no page slide, no background/glow animation, no blur, no entrance of individual rows/cards, no hover lift. The only motion is the 120 ms hover plate, 90 ms press, 200 ms toggle, 220 ms segment/indicator, 120 ms slider step, 140 ms check badge and 200 ms in-place page fade. Hover/press feedback must not move the card's border box or shift label baselines.
- Option card / toggle / segment semantics are updated in the same event as motion; under reduced motion the thumb/indicator jumps to its new position instantly (no slide) while color/label/check state still changes.

### 6.7 Loading and skeleton

- **Thresholds (Fluent Wait UX):** show no animated indicator for waits expected under 1 s. Keep the window shell, page header, labels, and enabled controls painted immediately; if load takes longer than 1 s, fade in a single indicator (150–200 ms `out`). From 1–3 s use a spinner (or skeleton for content regions); after 3 s switch to a determinate progress bar or a descriptive status string (“Reading folder…”, “Generating thumbnails… 40%”) with real values where available. Local file probing/library queries should usually resolve before any indicator appears.
- **Spinner:** one small 20–24 px buffering spinner near the stage/seekbar or one in the loading region; never per-row or per-button. Rotate with `rotate(0 → 360deg)` over 900 ms `linear` infinite; fade container in over 150 ms and out over 150 ms. When playback resumes or data arrives, stop the animation and remove the element so no hidden loop keeps ticking. Under reduced motion, replace rotation with a static “Buffering…” label + static icon (and a determinate bar if >3 s).
- **Skeleton:** static blocks matching final geometry (16:9 thumbnail, two text bars) with no gradient background, no shimmer, no per-block animation. Animate only the container's `opacity` between .55 and .85 over a 1,400 ms cycle with `--ease-move`; fade the skeleton in over 200 ms after the 1 s delay and fade content in (or skeleton out) over 150–200 ms. This is one composited layer regardless of how many blocks exist. No `background-position` sweep, no `linear-gradient` shimmer, no stagger. If a later high-end shimmer is attempted, it must be a single transform-only clipped highlight per skeleton group, disabled under reduced motion and on battery/low-end; v1 does not ship it.
- Do not show a skeleton while data is already available in cache or arrives in under 1 s; do not fade skeleton blocks one by one as rows resolve. Swap the region once: skeleton out / content in.

### 6.8 Reduced motion and the in-app setting

**Detection and control**

- CSS: `@media (prefers-reduced-motion: reduce)`. On Windows 11 this maps to **Settings → Accessibility → Visual effects → Animation effects** (off); Windows 10 maps to Settings → Ease of Access → Display → Show animations in Windows (MDN lists both). WebView2 is Chromium-based and exposes the media feature (local emulation verified).
- Add an in-app **Appearance → Animation effects** control with `System (default)` / `On` / `Off` (labels localized). “System” resolves to the media query; “On”/“Off” override it and are persisted. Listen for media-query changes and update live. This follows Apple’s WWDC19 advice to mirror the system default while letting people customize, and Fluent’s guidance to include a “no motion” setting with alternatives such as ARIA live regions.
- Apply a root attribute (e.g. `data-motion="reduce"`) so both CSS and WAAPI-driven effects (tab FLIP, snapshot overlay, preview, spinner) check one source of truth. Animations created via WAAPI must be skipped or replaced with short opacity-only animations under reduced motion; do not rely on the media query only in CSS.
- Do not use a blanket `* { transition: none !important; animation: none !important; }` as the only strategy: it removes functional indicators and makes focus/state cues inconsistent. Use explicit per-component reduced rules (the table below) and keep spinners replaced with static text instead of removing loading feedback entirely.

**Exact reduced-motion mapping**

| Element | Default | Reduced mode (System reduce or Off) |
| --- | --- | --- |
| Hover plate | opacity 120 ms | opacity 80–120 ms (no scale/translate) |
| Press feedback | scale .94–.985, 90 ms | no scale; plate/opacity change instant |
| Focus ring | 0 ms | **unchanged, 0 ms** — never remove or delay |
| Tooltip | opacity + 2 px translate, 120/100 ms | opacity only, 100 ms; 0 ms delay on focus-visible still applies |
| Chrome overlay | opacity 120/200 ms | opacity 100 ms or instant; no blur added |
| Page/tab content | opacity crossfade 100/200 ms (+ 4 px rise on Home) | instant swap or 100 ms equality crossfade; no translate |
| Tab/segment indicator | transform glide 220 ms | **instant jump** to new position (no slide) |
| Drawer/panel | 24 px slide + fade, 220/150 ms | opacity 100 ms only, or instant; no translate |
| Menu/dropdown | 4 px translate + scale .96, 150/100 ms | opacity 80–100 ms only; no scale/translate; still `Esc`/light-dismiss |
| Toggle switch | thumb translate 200 ms | thumb jumps to new position; track crossfade 0–100 ms |
| Sliders | direct drag 0 ms; hover thumb growth 120 ms; step 120 ms | drag stays 1:1 direct (essential); no hover thumb growth animation; rail stays fixed 4 px; steps jump/0 ms; HUD fades only/instant |
| Play/Pause | disc hover/press scale; glyph rotate/scale 200/100 ms | no disc scale on hover; glyph opacity crossfade 80–100 ms or instant; no rotate/scale; no bloom |
| Seekbar preview | fade + translate + scale, 150/100 ms | fade 80–100 ms only; no translate/scale; updates still immediate |
| Card hover lift | −2 px + shadow overlay, 160 ms | no lift, no translate; border/overlay color cue changes instantly |
| Settings option card | border overlay + check scale, 120/140 ms | border/check state changes instantly; no scale |
| Resume popup | scrim fade 200 ms; dialog fade + 6 px rise + scale .97, 240 ms | scrim/dialog instant or 100 ms opacity; no scale/translate |
| Mini player | 200 ms shell fade/scale reveal | instant show or 80 ms opacity only; no scale |
| Always-on-top pin | rotate/scale/fade 160 ms | instant icon swap (filled pin + accent + `aria-pressed`) |
| Snapshot flash | ≤10% white overlay 180 ms + ring 240 ms | **no full-frame flash, no ring expansion**; static button state + toast only |
| Toast | fade + 6 px rise, 200/150 ms | opacity only 100 ms/instant; timing/readability unchanged |
| Buffering spinner | 900 ms linear rotation loop | static icon + “Buffering…” label (and determinate bar if >3 s); no rotation |
| Skeleton | 1,400 ms opacity pulse | static blocks at one opacity; content swaps instantly or 100 ms fade |

---

## 7. WebView2 / Tauri performance

### 7.1 What the browser engine actually guarantees

- **Compositor-only properties are `transform` and `opacity`.** web.dev: “The best-performing version of the pixel pipeline avoids both layout and paint, and only requires compositing changes”; “Today there are only two properties for which that is true — `transform`s and `opacity`” — provided the element is on its own compositor layer. Chrome Lighthouse similarly defines non-composited animations as any animation that triggers Style, Layout or Paint; they “perform worse because they force the browser to do more work” and can increase CLS. This is the basis for the “Transform-only?” column.
- **Layers cost memory.** “Every layer you create requires memory and management… Every layer’s textures needs to be uploaded to the GPU.” Do not put `will-change` or `translateZ(0)` on every card/row globally. Promote only an element that is actively animating (e.g. add a class for the 220 ms drawer transition and remove it on `transitionend`), or rely on Chromium’s automatic promotion for active transform/opacity animations. Target is a small number of simultaneous composited layers (see budget below), not zero.
- **Anything else is a warning sign.** Width/height/inset/margin/padding/grid/flex changes force layout (style → layout → paint → composite). `background-color`, `border-color`, `box-shadow`, `filter`, `background-position`, SVG geometry and `backdrop-filter` require paint/raster or GPU filter work; they are fine for tiny, one-time or low-frequency effects, not for large areas or every frame. web.dev’s animation guide: “Avoid any property that triggers layout or paint unless it’s absolutely necessary… If you must use a property that triggers layout or paint, you probably won’t be able to keep the animation smooth or high-performing.”
- **Backdrop blur is the biggest trap over video.** web.dev’s `backdrop-filter` guide carries a direct caution: “`backdrop-filter` may harm performance. Test it before deploying.” `backdrop-filter` is not a compositor-only animated property; blurring a live backdrop requires sampling and filtering changing pixels, and on our architecture the backdrop can be a continuously updating native video surface underneath a transparent WebView2. That is a different workload from blurring a static settings window. Keep blur static, small in area, and optional; never animate blur radius or attach it to moving/dynamic layers.
- **WebView2 is Evergreen Chromium.** Microsoft documents the WebView2 Runtime as generally matching Edge Stable web-platform capabilities and update cadence; Tauri’s installer installs the bootstrapper or uses the OS-provided Evergreen runtime, while a fixed runtime is ~180 MB extra. Do not rely on a feature that is absent from the minimum WebView2 version you enforce in `tauri.conf.json`; the features used here (Popover API, `@starting-style`, `allow-discrete`, individual transforms, WAAPI, `prefers-reduced-motion`) are all present in current Edge/WebView2 159, verified locally. If the app supports older WebView2 builds, set `minimumWebview2Version` or feature-detect Popover/`@starting-style` and fall back to a class-toggled `hidden` panel with JS timers.

### 7.2 Local Edge 159 trace smoke test `[O]`

**Setup.** Headless Edge 159.0.4402.55 (same version as the installed WebView2 Runtime), 1280 × 720 viewport, GPU compositing enabled (`ANGLE NVIDIA GeForce RTX 3080 Direct3D11`), CDP trace categories `devtools.timeline, blink, cc, disabled-by-default-devtools.timeline`, Performance metrics enabled. Each synthetic page ran its stress loop automatically for ~3.2 s. Values are event counts and summed main-thread durations from the trace, **not** visual FPS; counts include initial page construction, so compare within each pair.

| Stress scenario (same geometry/content per pair) | Layout events | Paint events | RasterTask events | What it confirms |
| --- | --- | --- | --- | --- |
| 24 cards, `transform`/`opacity` keyframes, 600 ms × 5, 8 ms stagger | 24 (initial) | 73 (initial) | 40 (initial) | Animation adds no layout; nearly no paint/raster after setup |
| 24 cards, same 600 ms × 5 animation on `width` | **460** | **919** | **1,335** | Layout animation re-lays out and repaints/rasterizes the grid every frame |
| 720 × 536 drawer, 8 open/close cycles via `translateX` + `opacity` (220/150 ms) | 0 | 53 (initial) | 102 (initial) | Compositor-only drawer runs without layout after initial paint |
| Same drawer, 8 open/close cycles animating `width: 0 → 720px` | **433** | **850** | **1,275** | Panel “slide” via width is a layout/paint catastrophe by comparison |
| 16 progress fills, `scaleX` linear 900 ms × 4 | 0 | 17 (initial) | 5 (initial) | Seek/progress fill can run at 0 layout cost |
| Same 16 fills animating `width` linear 900 ms × 4 | **519** | **8,823** | not recorded by trace | Percentage-width progress repaints every bar; use `scaleX` |
| 24 cards, `box-shadow` blur animation 600 ms × 5 | 0 | **661** | **983** | Shadow-blur tweens trigger per-frame paint/raster; fade a pre-painted shadow layer instead |
| Single button, `background-color` keyframes 120 ms × 16 | 0 | 4 | **285** | Even tiny color tweens create raster work every frame; pre-paint a plate and animate `opacity` |

**Interpretation.** These results validate the main rule (transform/opacity vs layout/paint) on the exact Chromium version installed here. They do **not** tell us the frame cost of `backdrop-filter: blur(24px)` over live 4K video, nor performance on an Intel UHD/AMD iGPU laptop; those need a real Tauri + mpv measurement. Treat the trace as a guardrail, not a substitute for Phase 0.

### 7.3 Where blur and layout animation hurt — concrete warnings

| Technique | Why it hurts | Where it appears in the wild | Verdict for this app |
| --- | --- | --- | --- |
| **Animating `width`, `height`, `top/left/right/bottom`, `margin`, `padding`, `flex-basis`, `grid-template-*`** | Forces style + layout + paint (+ raster) for the animated element and often its siblings; invalidates layers; can cause CLS. In our trace, drawer-width added 433 layouts and 1,275 raster tasks vs 0/102 for transform. | YouTube volume panel animates `margin` + `width` 200 ms; YouTube menu panels use `transition: all .25s`; many accordions animate `max-height`. | **Never in v1.** Drawer/menu/tab/slider/preview all use transform/opacity; dropdowns and popovers render at final size; no `max-height` accordion animation. If a list must reflow (future drag reorder), use FLIP transforms, not animated height. |
| **Layout-triggering progress fills (`width`/`inline-size`)** | Repaints/rasters each bar; 16 fills produced 519 layouts and 8,823 paints in our trace. | Spotify’s `.progress-bar__indicator { transition-property: inline-size; 300 ms }`. | **Never.** Played/buffered/volume/slider fills use `transform: scaleX(var(--p))` with origin left, updated directly (no transition) while playing/dragging. |
| **Animated `box-shadow` / colored glow radius** | Shadow blur is painted/rasterized each frame over the shadowed area; 24 cards produced 661 paint / 983 raster events. Large blur radius is fill-rate heavy. | Hover cards, glowing buttons, dialog shadows. | Small 64 px Play button may keep the existing tiny `box-shadow` state change if measured negligible, but cards, rows, dialogs, drawer and tabs fade pre-painted shadow/border pseudo-layers by `opacity`; never animate large blur/glow radius or spread. Existing `color.md` glow intensities stay static; only opacity/transform animate. |
| **Animating `filter: blur()`, `drop-shadow()`, `backdrop-filter`, or blur radius** | Filters are non-composited paint/raster operations (web.dev lists only transform/opacity as compositor-only); backdrop blur additionally samples everything behind the element and must be redone whenever the backdrop changes (e.g. every video frame). HIG also warns against animating into/out of blurs. | Frosted glass cards/menus; “blur-in” thumbnail reveals; animated glass drawers; YouTube’s blur(16px) pills + blend modes. | **Never animate.** Static Tier-A chrome blur is the only default blur on video and should be treated as optional/measured with a tint-only fallback; apart from a Phase-0-approved tiny Tier-B pill, no blur on drawers, text menus, dialogs, previews, cards, Settings, toasts or hover states. No blur-in thumbnail reveals. |
| **Per-pill / glass-on-glass backdrop filters** | Each translucent blurred layer samples backdrop and adds overdraw; stacking blurred layers multiplies fill-rate cost; blur plus low tint opacity lowers contrast. | YouTube Delhi right-control capsule and Play pill use `backdrop-filter: blur(16px)`; many “glassmorphism” cards. | One shared static chrome band at most, with the existing 78% tint so contrast is carried by opacity; never blur individual controls or stack blur on blur; v1 tightens `color.md` Tier B by using opaque `elevated` for text-list menus/popovers over video, leaving Tier-B blur only for tiny temporary pills if Phase 0 proves them cheap. |
| **Gradient shimmer (`background-position`, large `linear-gradient` layers)** | Repaints/rasterizes the gradient and clipped area every frame; many skeleton cards multiply the cost. | Skeleton cards with moving gradients; animated text gradients. | Not in v1. Skeleton uses one container `opacity` pulse; if a later shimmer is approved, one transform-only clipped highlight per skeleton group, never per card. |
| **SVG path `d` morph, `stroke-dashoffset`, Lottie/icon micro-animators** | Geometry/stroke animation repaints the SVG each frame; Lottie runs another renderer/JS loop; importing it for a Play/Pause icon is overkill. | Animated checkmarks, play/pause morph libraries, confetti, animated onboarding illustrations. | No path morph/stroke-draw animations in v1; Play/Pause is two transformed layers; check badges use opacity/scale; no Lottie in the app shell. |
| **View Transitions API on player/page regions** | Snapshots old/new DOM regions into images, can capture large surfaces, requires pseudo-element overlays; over video it adds full-region raster/paint risk and complicates focus/interruption. Supported in Edge 159, but support is not a reason to use it. | Spotify web-player CSS uses `view-transition-name` for the now-playing bar in right-sidebar and cinema-panel transition states. | Skip in v1. Use stacked-layer 200 ms opacity crossfade for Home/Settings and transform/opacity for drawers/menus. Revisit only for a single non-video hero morph if profiling proves it cheap. |
| **Native window bounds/size tweens via Tauri IPC** | Each frame triggers WebView relayout and native video surface resize; likely jank, black frames, stale buffers, especially with `mpv --wid` embedding. | Some Electron/Tauri apps fake “morph to mini player” by resizing window per frame. | Never. Mini player is created/shown at final compact size; no per-frame window animation; content reveal only. |
| **Permanent `will-change` / layer explosions** | Every promoted layer allocates GPU texture memory and management work; web.dev warns layer cost can outweigh benefits on memory-limited devices. | `* { will-change: transform }`, permanent `translateZ(0)` on every card/row. | Only active animating elements (drawer/menu/dialog during transition) may be promoted, or rely on automatic promotion; no global will-change; remove after animation; hidden overlays must not leave compositor layers. |
| **JS rAF style writes for routine transitions; layout reads in pointer loops** | Forces main-thread work every frame, can miss frames when IPC/thumbnail generation runs; reading `getBoundingClientRect` inside pointermove causes layout thrash. | Hand-rolled easing loops, parallax libs, drag handlers that read + write layout each move. | CSS transitions for 90% of the table; WAAPI for FLIP; rAF only to coalesce pointer drag into one style write, with geometry cached from ResizeObserver; use `transform`/`opacity` only. |

### 7.4 Performance budget and release gates

| Gate | Target | How to verify |
| --- | --- | --- |
| **Input → first visual response** | Same frame for state/click/keys; no artificial delay; hover plate completes within 120 ms | Manual interaction capture at 60 Hz / 120 Hz; ensure event handler toggles state synchronously; no `setTimeout` before state flip |
| **Layout/paint during compositor-only rows** | 0 layout events and no per-frame paint/raster caused by the animation itself after initial paint | Chrome/WebView2 DevTools Performance + Layers; Lighthouse “Avoid non-composited animations” where applicable; compare like our §7.2 pairs |
| **Frame pacing during player motion** | No long frame > 50 ms while opening/closing drawer, scrubbing, opening menu or popup; aim for 60 fps on integrated GPUs at 1080p and 120 fps where display supports it. Compositing work should stay near or below the 4–5 ms guide from web.dev. | Real Tauri build + playing test videos (H.264 1080p60, HEVC 4K, AV1 if supported); record DevTools trace while performing each §5 action; watch video frame-drop statistics |
| **Video untouched by UI motion** | Dropped frames reported by mpv do not increase during overlay/drawer/menu/preview animations; no black/stale stage frames on mini-player swap or resume popup | Compare 60 s playback baseline vs 60 s with repeated UI actions; Phase 0/8 test on Windows 10 and 11 |
| **Concurrency limit** | At most one spatial entrance + one fade at once; ≤ 8 animating composited layers in normal use (drawer, scrim, dialog, indicator, toast, preview, spinner, skeleton are not all active together); zero perpetual loops when idle/not loading | DevTools Layers + Performance; code review checklist |
| **Blur policy** | `backdrop-filter` exists only on the static chrome band (optional default) or a Phase-0-approved tiny Tier-B pill; zero backdrop/filter animation; hidden overlay releases its layer; tint-only fallback tested | CSS audit (`grep backdrop-filter`), Layers panel when overlay hidden, low-end GPU test |
| **Reduced motion** | Every table row matches §6.8; no WAAPI/flash/spinner loop runs under reduce; state cues remain visible; in-app setting persists and updates live | Emulated `prefers-reduced-motion` + real Windows Animation effects off test; keyboard-only walkthrough of Player, Home, mini player, Settings |
| **Scaling / refresh / monitors** | No blurry popover text during 0.96→1 scale at 100/125/150/200% DPI; no layout jump on multi-monitor DPI change; smooth at 60 Hz and 120/144 Hz | Test at 100/125/150% scaling, multi-monitor mixed DPI, 60 and 120+ Hz displays |

**Additional guardrails**

- Animate only `transform` and `opacity` unless this document explicitly marks a small one-time paint (focus ring) or a tiny layered border/plate. If a new interaction needs another property, it must be added here with a measured reason.
- Never combine a 200 ms spatial entrance with a second large spatial move. Do not delay hiding the old view to wait for the new one; crossfade them in parallel and release focus/ARIA state immediately.
- Do not animate while the window is minimised/hidden. CSS animations may be throttled by Chromium; more importantly, stop spinners/pulses/timers when the window is hidden so a background window is not waking the compositor. Raycast’s engineering post documents WebView throttling and window-visibility workarounds; our app should do the simple version — pause non-essential loops on `visibilitychange` and resume/recompute on show.
- Keep the mini player and main window on the same frontend bundle but separate WebView windows; avoid hidden video duplication and verify memory/first-paint cost before pre-warming any hidden window.

### 7.5 Reconciliation with existing project canon

| Existing rule | Motion spec decision |
| --- | --- |
| `design.md` §4.7: hover 120 ms ease-out; overlay fade 200 ms; drawer slide 220 ms ease-out; card lift 160 ms | **Preserved.** Hover 120, overlay hide 200 (show is faster at 120), drawer open 220 `out` / close 150 `in`, card lift 160 `out`. |
| `design.md` §4.7: reduced motion replaces fades/slides/lifts with instant state changes | **Refined.** Remove spatial motion and loops; allow 0–100 ms opacity crossfades where they preserve comprehension, or instant swaps. Never delay or hide state; focus ring stays immediate. |
| `design.md` §4.3: seekbar track 4 px grows to 8 px on hover/drag; thumb appears | **Superseded by Richard's direction:** the rail stays a fixed thin 4 px at all times (no hover/focus/drag thickening); only the thumb grows 14→18 px via `transform: scale(1.2857)` + opacity reveal in 120 ms `out`. No height/width/scaleY animation on the rail. |
| `color.md` §6: sample `.play-btn`/`.cta-primary` transition `transform` and `box-shadow` over `140 ms ease-out` with hover `translateY(-1px)` and press `scale(.98)`; `design.md` §4.3 specifies Play hover 64→68 px and press `.96` | Our table follows `design.md` for the Play disc: fixed 64 px hit box, `scale(1.0625)` hover in 160 ms, `scale(.96)` press in 90 ms, using a static glow/one-shot halo; a small Play-button shadow transition may remain only if profiled. For cards, rows and dialogs, elevation is a pre-painted `::after` pseudo-layer whose `opacity` fades, not a shadow-blur tween. No looping glow. |
| `color.md` §7: blur tiers A (chrome band 24 px), B (small temporary pill or menu over video 20 px), C (modal scrim 12 px) | **Constrained + one deliberate tightening:** Tier A remains default and static only; never animate blur. **V1 tightening:** text-list menus/popovers over video, drawers, dialogs and cards use opaque `elevated`/`surface`; Tier-B blur is optional only for tiny transient pills (e.g. a HUD chip) if Phase 0 proves it cheap, because 80% tint + 20 px blur is both fill-rate- and contrast-fragile over moving video. Tier C blur is skipped in v1 (scrim is a plain opacity layer); revisit only if measured free. |
| `settings-background.md`: no animated gradient/glow/breathing/parallax; no blur in Settings | **Aligned.** Settings motion is limited to control feedback and in-place page fade. |
| `ui-principles.md` M1: acknowledge every action on the same frame | **Reinforced.** State/ARIA/glyph/toggle timing starts synchronously; animations never gate state or input. |

---

## 8. Gaps, confidence, and what still needs testing

**Overall confidence:** high (≈95% of platform and shipped-CSS claims were read from primary sources or live bundles; the v1 table itself is a design decision, not a prediction). The main uncertainty is not timing values — it is **real-world WebView2 + mpv performance**, especially blur over video and window creation for the mini player.

### Gaps / unverified items

1. **No Tauri + mpv runtime exists yet.** All performance guidance is based on Chromium/Edge 159 traces and vendor documentation, not the actual transparent WebView2 + `mpv --wid` surface. Phase 0 must measure: blurred static chrome band over 1080p60/4K video, drawer/menu open during playback, resume popup during playback start, and mini-player window open latency/flash. Fallback for blur is a tint-only overlay; fallback for mini-player flicker is show-after-first-frame / pre-warmed window.
2. **Windows “Animation effects” OS toggle** was not flipped during research; Chromium `prefers-reduced-motion` and emulation were verified. Real-build acceptance must toggle it and confirm live updates in WebView2 159 (and the minimum WebView2 version enforced by the installer).
3. **Low-end GPU / high-refresh measurements** were not taken. The trace machine has an RTX 3080 in headless Edge; no FPS claim is made for integrated graphics, 4K, or 120/144 Hz. Add a 60/120 Hz and iGPU test pass.
4. **Native consumer apps lack public motion tables.** Linear desktop, Arc (native portions), Raycast, Apple Music, Infuse and Plex’s new native player do not publish durations/curves. Evidence for those rows is official prose, shipped web CSS where applicable, third-party measurements (Arc) and observation; internal values are **not** stated as fact. Linear’s 2026 interview claims are from indexed transcript excerpts plus the public video; only qualitative points are used.
5. **Spotify/Plex/YouTube/Apple Music web CSS is build-specific.** Timings are dated 2026-12-19 with bundle hashes/URLs. Desktop Spotify or native Plex/Apple Music builds may use different values. Apple Music’s web CSS exposes no comparable player motion-token set, so its row rests on Apple’s HIG/WWDC guidance and the Music Now Playing example.
6. **`linear()` spring approximation / drag-reorder spring** is intentionally deferred; if Playqueue drag reorder is scheduled, design and test it separately (FLIP + pointer velocity, no layout animation).
7. **View Transitions on non-video hero surfaces** is not investigated beyond capability and shipped-CSS presence; not needed for v1.
8. **Local trace artifacts** were recorded in the session temp folder (`motion-research/bench.html`, `trace.js`) and are not committed to the repo; the §7.2 table is the reproducible summary. If the team wants permanent regression benchmarks, move the harness into the app repo after the Tauri shell exists.

### Self-verification gate

- Every substantive platform/product claim in §3–§4 has a source link or is explicitly marked as a gap/third-party/observation.
- Every recommendation in §5 has a defined duration, easing, transform-only status, GPU cost and v1 decision; reduced motion is specified for every non-trivial class of motion.
- Internal contradictions checked: existing 120/160/200/220 ms canon values are preserved; overlay show is 120 ms while hide stays 200 ms; reduced motion now permits short opacity crossfades instead of requiring blanket instant removal; blur policy is tightened operationally without changing the visual token values in `color.md`.
- Unverified/low-confidence claims are isolated in §1.3 and §8, not presented as confirmed vendor facts.

---

## 9. Sources

### 9.1 Platform guidelines and token files

- Apple Human Interface Guidelines — Motion (including change log; `.md` version read): https://developer.apple.com/design/human-interface-guidelines/motion · https://developer.apple.com/design/human-interface-guidelines/motion.md
- Apple Human Interface Guidelines — Accessibility (Reduce Motion guidance): https://developer.apple.com/design/human-interface-guidelines/accessibility
- Apple Worldwide Developers Conference 2018, Session 803 — “Designing Fluid Interfaces” (transcript and video): https://developer.apple.com/videos/play/wwdc2018/803/
- Apple Worldwide Developers Conference 2019, Session 244 — “Visual Design and Accessibility” (transcript: Reduce Motion, Prefer Cross-Fade Transitions, in-app mirroring): https://developer.apple.com/videos/play/wwdc2019/244/
- Material Design 3 — Easing and duration, tokens and specs: https://m3.material.io/styles/motion/easing-and-duration/tokens-specs
- Material Design 3 — Motion physics system, specs (web spring-to-curve conversion table): https://m3.material.io/styles/motion/overview/specs
- Material Design 3 — How motion works (springs, expressive vs standard, spatial vs effects): https://m3.material.io/styles/motion/overview/how-it-works
- Material Web — generated motion token SCSS (durations, curves, springs; v34.0.21): https://raw.githubusercontent.com/material-components/material-web/main/tokens/versions/latest/sass/_md-sys-motion.scss
- Fluent 2 Design System — Motion (principles, duration/easing, transitions, choreography, accessible motion): https://fluent2.microsoft.design/motion/
- Fluent 2 Design System — Wait UX (timing thresholds, spinner/progress/skeleton guidance): https://fluent2.microsoft.design/wait-ux/
- Fluent UI React — global duration tokens: https://raw.githubusercontent.com/microsoft/fluentui/master/packages/tokens/src/global/durations.ts
- Fluent UI React — global curve tokens: https://raw.githubusercontent.com/microsoft/fluentui/master/packages/tokens/src/global/curves.ts
- Microsoft Learn — Timing and easing: https://learn.microsoft.com/en-us/windows/apps/design/motion/timing-and-easing
- Microsoft Learn — Motion in Windows (principles, purpose/timing/easing table, animated icons/page transitions): https://learn.microsoft.com/en-us/windows/apps/design/signature-experiences/motion
- Microsoft Learn — Motion in practice (forward/back transitions, expand/contract timings): https://learn.microsoft.com/en-us/windows/apps/develop/motion/motion-in-practice
- Microsoft Learn — Connected animation (Direct configuration ≈150 ms decelerate for back navigation): https://learn.microsoft.com/en-us/windows/apps/develop/motion/connected-animation

### 9.2 Web rendering performance and accessibility

- web.dev — “Stick to compositor-only properties and manage layer count” (Paul Lewis): https://web.dev/articles/stick-to-compositor-only-properties-and-manage-layer-count
- web.dev — “High-performance animations” (animations guide): https://web.dev/articles/animations-guide
- Chrome for Developers — Lighthouse “Avoid non-composited animations”: https://developer.chrome.com/docs/lighthouse/performance/non-composited-animations
- web.dev — “Create OS-style backgrounds with backdrop-filter” (performance caution): https://web.dev/articles/backdrop-filter
- MDN — `prefers-reduced-motion` (Windows 10/11 setting paths, syntax, examples): https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/At-rules/@media/prefers-reduced-motion
- W3C WAI — Understanding SC 2.3.3 Animation from Interactions (AAA): https://www.w3.org/WAI/WCAG22/Understanding/animation-from-interactions.html
- W3C WAI — Understanding SC 2.3.1 Three Flashes or Below Threshold (A): https://www.w3.org/WAI/WCAG22/Understanding/three-flashes-or-below-threshold.html

### 9.3 Tauri / WebView2 runtime

- Microsoft Learn — Distribute your app and the WebView2 Runtime (Evergreen vs Fixed Version; platform parity with Edge Stable): https://learn.microsoft.com/en-us/microsoft-edge/webview2/concepts/distribution
- Tauri v2 — Windows Installer / WebView2 installation options: https://v2.tauri.app/distribute/windows-installer/
- Tauri v2 — JavaScript Window API (`setAlwaysOnTop`, `show`, `setSize`, window options): https://v2.tauri.app/reference/javascript/api/namespacewindow/

### 9.4 Product evidence

**Linear**
- “Invisible details — Building contextual menus” (Sep 17, 2020; submenu safe-area triangle): https://linear.app/now/invisible-details
- “How we redesigned the Linear UI (part II)” (Mar 28, 2024): https://linear.app/now/how-we-redesigned-the-linear-ui
- Changelog — “Welcome to the new Linear” (Mar 27, 2024): https://linear.app/changelog/2024-03-20-new-linear-ui
- “A calmer interface for a product in motion” (Mar 12, 2026): https://linear.app/now/behind-the-latest-design-refresh
- “A Linear spin on Liquid Glass” (Oct 21, 2025; lift, edge distortion, variable blur, refraction rejected): https://linear.app/now/linear-liquid-glass
- “Behind The Scenes Of Linear’s INSANE Design (w. Linear Team)” (YouTube, Nov 2026; qualitative interview corroboration only): https://www.youtube.com/watch?v=icRjQePEa_A
- “The Ridiculous Engineering Of Animations” (YouTube, Oct 2026; interview with Emil Kowalski, Linear): https://www.youtube.com/watch?v=z3Lo5QT7nME

**Arc**
- Arc release notes (official changelog; animation/sidebar/Peek entries): https://start.arc.net/release-notes
- “cra — Arc reverse-engineering notes” (third-party; animation timing section and `arc_commandBarBounce`/`SidebarBouncyClickCell` measurements, Arc 1.171, Oct 2026): https://github.com/VictorKildahl/cra/blob/main/docs/arc-reverse-engineering.md
- Arc blog entry point, served the farewell/sunset notice on 2026-12-19 (“Arc for macOS and Windows will remain available until December 22, 2026”): https://arc.net/blog

**Raycast**
- “A fresh look and feel” (Jul 19, 2022; design principles, action bar, compact mode): https://www.raycast.com/blog/a-fresh-look-and-feel
- “The New Raycast” (May 14, 2026): https://www.raycast.com/blog/the-new-raycast
- “A Technical Deep Dive Into the New Raycast” (May 14, 2026; WebView2 on Windows, native-feel checklist, no flicker, WebView throttling/memory): https://www.raycast.com/blog/a-technical-deep-dive-into-the-new-raycast

**Spotify**
- Shipped web-player CSS bundle read 2026-12-19 (Encore durations/easings, hover scale, progress inline-size, menu animations, view-transition names): https://open.spotifycdn.com/cdn/build/web-player/web-player.38ead97a.css

**YouTube**
- Shipped player CSS read 2026-12-19 (`www-player.css` hash `32ecd6ef`; hover plates, chrome fade, scrubber scale, tooltips, popup/menu transitions, volume panel, frosted-glass controls): https://www.youtube.com/s/player/32ecd6ef/www-player.css

**Apple Music**
- Apple HIG / WWDC18 803 Music Now Playing damping example and WWDC19 244 reduced-motion crossfade (links in §9.1).
- Apple Music web CSS inspected 2026-12-19 for motion tokens (no comparable public player timing table found): https://music.apple.com/assets/index~BMg_p8PBP1.css

**Infuse**
- Firecore — “Infuse 8 — Now Available” (Oct 15, 2024; refreshed designs, new player controls, browsing performance): https://firecore.com/blog/infuse-8-now-available
- Firecore — “Infuse 8.1 — New Foundations” (Feb 18, 2025; alphabet scrollbars, fast-scroll auto-reveal, browsing rebuild): https://firecore.com/blog/infuse-81-new-foundations

**Plex**
- Plex web app CSS bundles read 2026-12-19 (version 4.163.0; duration tokens, overshoot curve, slider thumb opacity): https://app.plex.tv/desktop/main-8792-0fadf59092c873ab638b-plex-4.163.0-8246fd2.css · https://app.plex.tv/desktop/9054-9054-65a669ed61de90f41431-plex-4.163.0-8246fd2.css
- Plex web app entry point: https://app.plex.tv/desktop/

**Project documents**
- [design.md](../design.md) — tokens, layout, §4.3 seekbar/chrome, §4.7 existing motion/reduced-motion budget.
- [color.md](color.md) — Ion Prism tokens, §5 gradients, §6 glow recipes, §7 glass/blur tiers.
- [ui-principles.md](ui-principles.md) — M1, M8, M15–M16, M20; A6–A8; review checklist.
- [settings-background.md](settings-background.md) — Settings flat/static rule, no blur or animated background.
- [player-teardown.md](player-teardown.md) — measured player controls for YouTube/Spotify/Plex/Apple TV/Infuse-class references.
- [tech-stack.md](../tech-stack.md) — Tauri/WebView2 + mpv architecture, Phase 0 compositor spike and risk register.
