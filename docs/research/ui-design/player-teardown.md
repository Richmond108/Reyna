# Player UI Teardown: Modern Media-Player Controls

**Project:** MediaPlayer (working title)
**Date:** 2026-12-19
**Scope:** control layout, timeline geometry, typography, gradients, opacity, icons, and motion for YouTube desktop, VLC 3, VLC 4, mpv OSC, IINA, Plex, Jellyfin, Netflix, Spotify desktop, Apple TV, Windows Media Player, plus a design reconstruction of Mewzy and 15 concrete moves for a compact, futuristic player.

---

## 0. How to read this document

Closed-source players change quietly and vary by account/build. Every value below is tagged so exact numbers are not mixed with measurements:

| Tag | Meaning |
| --- | --- |
| **[S]** | **Source exact** — read from shipped code/CSS or the vendor's live bundle on 2026-12-19. |
| **[D]** | **Official docs** — vendor documentation/developer session; behavior is documented, pixel values often are not. |
| **[E]** | **Extracted/third-party** — a design-token extraction or reverse-engineered style, usually from the public product. |
| **[V]** | **Visual estimate** — measured or estimated from a screenshot/build; treat as ±1–4 px unless re-measured on the target build. |
| **[R]** | **Reconstruction** — designed from a written description (Mewzy); not a claim about shipped code. |

Three naming traps are called out up front:

- **YouTube has two desktop players in the wild:** the long-lived 2015–2025 bar and the 2025+ “Delhi modern” pill/Frosted-Glass player. Section 2.1 covers both; the current live bundle is Delhi.
- **Plex has two players in the wild:** the web/desktop full player (still the classic bottom bar, measured here from `app.plex.tv` build 4.163.0) and the 2025–2026 “Plex Experience” player rolling out on mobile/TV, which moves controls into floating overlays.
- **“Windows Media Player compact bottom bar”** with times left/right above a thin line is the **Windows 11 Media Player** video band (successor to Groove), not Windows Media Player Legacy 12. Both are noted in Section 2.11.

---

## 1. Master comparison

| Player | Controls position | Timeline | Time position | Surface / scrim | Auto-hide | Icon / play sizes |
| --- | --- | --- | --- | --- | --- | --- |
| **YouTube desktop (Delhi, 2026)** [S] | Floating frosted capsules at bottom: play circle left; time pill; right capsule; progress line sits just above at bottom edge | 4 px visible rail, 6 px on hover; full-width; scrubber 12 px, 1.67× on hover | Elapsed + total **inside a pill to the right of play**; click toggles elapsed/remaining | Each pill `rgba(0,0,0,.3)` + `backdrop-filter: blur(16px)`; no default bottom gradient except fullscreen grid | ~3 s idle; fade-out 250 ms | Play 56 px, glyph 24 px; other icons 24 px in 48 px pills |
| **YouTube legacy (2015–2025)** [E]/[V] | Full-width transparent bar at bottom | 5 px line (4 px fullscreen), bottom ~47 px in player | Left, immediately after play; elapsed/total 13 px | 98 px bottom gradient fade, black 0→67%; top gradient | ~3 s idle; opacity transition 250 ms in / 100 ms out | 40 px buttons, 24 px icons; play ~36 px |
| **VLC 3** [S] | Normal: input row above two toolbar rows. Fullscreen: movable/centered 800 px panel, seek row + button row | Native Qt slider, no hover growth | Normal: status bar and ends of input slider. FSC: ends of first row | Native Qt palette; FSC window opacity **0.80** default | FSC: 1 s idle, opacity step 0.02, mouse movement >3 px shows | 26 px buttons / 20 px icons; play 32 px / 26 px icon |
| **VLC 4 (master/4.x)** [S] | Bottom bar (pinned under video in window; floating overlay fullscreen). Three zones; time **above slider** when overlaid, left/right of slider when pinned | 4 px bar; 1.8× = 7.2 px on hover; 12 px handle appears on hover | Overlay: above slider, pinned left and right | Full-frame gradient when controls float (top .8→0; bottom 0→.9) | default 1 s; fade 200 ms (`InSine` out, `OutSine` in) | Play 48 px circle, 28 px glyph; 24 px icon token |
| **mpv OSC** [S] | `bottombar` default (56 px); also `slimbottombar` 25 px, `box` 550×138, `slimbox` 660×70, `floating` 700×90 | 30 px hit height in bar; 15 px box; bar handle 0.6× handle size; buffered ranges inverted thin line | Left elapsed, right remaining by default; 27 px in bar, 20 px in box; right is `-mm:ss` unless `timetotal=yes` | `boxalpha=80` ASS alpha → black at ~69% opacity; backdrop ~13.7% white | Mouse idle **500 ms**; fade **200 ms**, fade-in off; top 75% is dead zone | Big buttons 50 px, bar buttons 28 px, top buttons 18 px, title 18 px, time 27 px |
| **IINA 1.5** [S] | Default **floating** 460 px glass card, drag anywhere; optional bottom full-width bar, top docked bar, or **minimal** separate widgets | Thin `PlaySlider`, knob 3×15 px, bar radius 1.5; A-B loop knobs | Floating/bottom: left elapsed, right remaining/duration, 12 px (compact 11 px) tabular, min width 46 px | macOS 26 Liquid Glass, radius 12 px; older `NSVisualEffectView` `.popover`, radius 6 px | **2.5 s**; fade **0.25 s**; cursor hidden on hide | Play/prev/next **24 px** (minimal: 64 px play, 48 px arrows, 20 px gap); toolbar 14 px symbols |
| **Plex (web/desktop 4.163)** [S] | 100 px bottom bar + 60 px top bar; metadata left, transport center, utilities right; seek line on top edge | 24 px hit area, 4 px rail/fill; 12 px thumb (hidden until hover) | Start/duration in left metadata group (20 px margins); remaining countdown in player controls | Bottom `rgba(35,36,38,.8)`; top `rgba(35,36,38,.45)`; slide 200 ms | Hidden when idle; pause keeps/dims per client; transform 200 ms | Buttons 30×30 px, radius 15, glyph 18 px; primary dark disc |
| **Jellyfin Web** [S] | Full-width bottom gradient; time on slider row, title row above controls | `.mdl-slider`; skip/rating/volume collapse by breakpoint | Start on left, duration on right of slider; optional “ends at” clock | Bottom `linear-gradient(0deg, rgba(16,16,16,.75), transparent)`; top same reversed; 7.5em tall | opacity `.3s ease-out` | Material icons 24 px; default 36–40 px targets; community theme 54 px play / 40 px buttons |
| **Netflix web** [E]/[V] | Invisible until pointer; bottom row; top-left back/title; top-right remaining time and menus | 4 px red progress, lighter buffer, 16 px red playhead scaling to 20 px | **Remaining time only, top right**; title top left | Bottom `linear-gradient(0deg, rgba(0,0,0,.7), transparent)` ~100 px | ~3 s idle; pauses stay visible; center play disc fades out | 24 px white icons at 90%; center play/pause disc ~72–96 px |
| **Spotify desktop** [E]/[V] | Fixed bottom black bar, 3-zone grid 30/40/30; 72 px design spec (80–90 px in some builds) | 4 px rail; fill white at rest, `#1ED760` on hover; 12 px thumb only on hover | Elapsed and total flank the rail in the center, 11–12 px `#A7A7A7`/`#B3B3B3` tabular | Pure black `#000`; no scrim; artwork provides color | Never hides | Transport glyphs 16–20 px; bar play 32 px white circle; expanded play 56 px green |
| **Apple TV (tvOS 15+)** [D]/[V] | Bottom transport bar: title view above; transport controls along trailing side of scrubber; content tabs below; contextual actions bottom-trailing | Full-width scrubber with chapter markers; no knob since tvOS 22 | Elapsed left, remaining right under/around the bar; large title lower-left | Dark-to-transparent gradient over video; focus uses bright pill highlight | Shows on touch/pause; auto-hides during playback | 10-foot targets: focus pills ~64–80 pt tall; glyphs ~24–32 pt |
| **Windows 11 Media Player** [V] | Overlay band on video: title lower-left, transport centered, utilities right; seek row above | 3–4 px rail full width; orange fill; ~16 px ring knob | **Left and right above the rail** (`0:00:02` … `0:00:25`), ~14–16 px semibold | `#0E0E0E` band with soft top fade over video | ~3 s idle; paused persistent; window title bar also fades | Big ring-gradient play ~64 px; row icons ~20 px |
| **Windows Media Player Legacy 12** [D]/[V] | Library bottom bar: seek line directly above transport; album art/info lower left | Classic seek slider; blue fill, thumb appears on hover | Elapsed left of centered transport; duration right of it | Aero light blue/glass; library theme in Win7 | Now Playing controls auto-hide on idle | Flat toolbar glyphs ~16–20 px; glossy circular play in Now Playing |
| **Mewzy** [R] | Fixed floating rounded bottom now-playing card; pill buttons; transport centered around glowing pause | 4–5 px gradient rail (pink→purple), glow; expands on hover | **Above the rail:** `0:13 left` left, `2:33` right | Dark violet gradient app background; `rgba(22,10,42,.78)` glass card + blur 24 + 1px light rim | Should stay while paused; suggested 4 s idle when playing | Pause 64 px glowing circle, 24 px white glyph; secondary 20–22 px |

---

## 2. Player-by-player teardown

### 2.1 YouTube desktop player

#### A. Current “Delhi modern” player (live bundle, December 2026) — [S]

Live CSS read directly from `https://www.youtube.com/s/player/32ecd6ef/www-player.css` (the hash changes; classes are stable). Values below are the CSS fallbacks; the player may set inline `--yt-delhi-*` variables per layout.

**Layout**

```text
┌─────────────────────────────────────────────────────────────────────────┐
│  [Delhi: top gradient & top chrome are mostly hidden until hover]       │
│                                                                         │
│                                      ┌───────────────┐                 │
│                                      │ 0:12 / 0:52   │  time pill       │
│  (●)  ┌──────────────────────────┐   └───────────────┘  ┌───────────┐   │
│  play │ ━━━━━━━━━━━━━━━━━━━━━━━━━ │  ⋮ progress (4 px)  │ ⚙ ⛶ ⋯    │   │
│  56   └──────────────────────────┘                     └───────────┘   │
└─────────────────────────────────────────────────────────────────────────┘
```

- Bottom chrome height: **72 px** normal (`--yt-delhi-bottom-controls-height`), **96 px** fullscreen/big mode, **64 px** xsmall width.
- Pill height: **48 px** normal, **56 px** big mode, **40 px** xsmall; pill top offset **12 px** / **20 px**; all pills use **border-radius 28 px**.
- Play button: **56×56 px**, circular, `margin-top: 8px`; big mode **72×72 px**; compact variant uses pill height (48 px) and pill top (12 px); xsmall **52×52 px**.
- Right capsule: `display:flex`, height 48 px, `margin-top:12px`, `padding: 0 4px`, radius 28 px. It holds autoplay/captions/settings/theatre/fullscreen/miniplayer/overflow as available. Left side holds play, prev/next (playlist), time pill.
- Progress container: `position:absolute; bottom: 72px; height: 6px; width: 100%` (bottom 96 px big mode, 64 px xsmall). The rail itself is scaled to **4 px** idle and **6 px** hover.
- Small-width mode: buttons **32×32 px**, SVG **18×18 px**, play **52 px**, bottom chrome 64 px; prev/next are hidden.
- Content clearance: `.ytp-player-content { bottom: calc(72px + 14px) }` so captions/UI do not collide with chrome.

**Color, glass, opacity**

| Token | Exact value |
| --- | --- |
| Pill fill | `var(--yt-sys-color-baseline--overlay-background-medium-light, rgba(0,0,0,.3))` — default **30% black** |
| Pill blur | `backdrop-filter: blur(16px)` (overridable via `--yt-frosted-glass-backdrop-filter-override`) |
| Text shadow on pills | `0 0 2px #000`; icons get `drop-shadow(0 0 1px rgba(0,0,0,.8))` |
| Hover state | overlay `rgba(255,255,255,.1)` on an `inset:4px` rounded pseudo-element |
| Active state | `rgba(255,255,255,.2)` |
| Hover/active transition | `background-color .2s cubic-bezier(.05,0,0,1)` |
| Progress rail | `rgba(40,40,40,.6)` idle, `scaleY(.667)` → **4 px**; `transform none` → **6 px** on hover |
| Played fill | `linear-gradient(90deg, #f03 80%, #ff2791)` — red `#FF0033` with a pink tail from 80% |
| Scrubber | **12×12 px**, radius 6 px; `top:-3px; left:-6px`; scales **1.67×** (= 20 px) on hover/drag over `200 ms cubic-bezier(.05,0,0,1)` |
| Bottom gradient | **Hidden by default** in Delhi (`display:none`); only enabled for fullscreen grid/peek (`rgba(0,0,0,0)` → `rgba(0,0,0,.85)`). The old always-on gradient is replaced by per-pill frosted glass. |

**Typography and time**

- Time display: `font-size:14px; font-weight:500; line-height:48px` (normal), `16px` and line-height 56 px in big mode.
- Current time: `#fff`, weight 500. Duration and separator: `#fff`, weight **400**.
- Time pill: height 48, radius 28, padding `0 16px`, same glass, clickable to toggle elapsed/remaining.
- Time sits **to the right of the play button**, not at the far right; Settings/fullscreen live at the far right.

**Icons**

- Play glyph: 24 px SVG; normal padding 10 px inside 56 px; compact 24 px glyph + 8 px padding inside 48 px.
- Other icons: 24 px SVG with 12 px padding inside 48 px pill buttons; big mode 24 px SVG in 56 px buttons.
- Right-capsule button hover footprint: `48px × (pill height − 8px)` pill, radius 40 px, inset around each icon.

**Motion and auto-hide** [S]/[V]

- Auto-hide after ~3 s of pointer inactivity while playing (typical measured timeout; paused keeps controls).
- Fade-out **250 ms `cubic-bezier(0,0,.2,1)`**; auto-hide adds `ytp-autohide-fade-transition`; player JS calls its hide timer with 250 ms hide / 100 ms show.
- Hover/active tint: **200 ms `cubic-bezier(.05,0,0,1)`**.
- Progress growth & scrubber scale: **200 ms** same curve.
- Fullscreen grid gradient: opacity **250 ms `cubic-bezier(0,0,.2,1)`**.

#### B. Legacy stable player (2015–2025) — [E]/[V]

- Bottom chrome `height:48px`, `padding-top:3px`, width 100%, z-index 59. Progress container `bottom:47px; height:5px` (8 px in big mode, bottom 52.5 px; small mode bottom 36 px). Progress rail 5 px; played fill same `#f03 → #ff2791` gradient.
- Icon buttons 40×40 px, icons 24 px; play button ~36 px glyph in 40 px area; time just right of play at 13 px (94% scaling in some builds), white `#ddd` with `0 0 2px rgba(0,0,0,.5)`.
- Bottom gradient: PNG strip `1×198 px`, drawn with `height:61px; padding-top:37px` = **98 px visible**, anchored to bottom. Decoding the embedded PNG shows alpha rises monotonically from **0** at the transparent top of the slice to **170/255 ≈ 66.7%** black at the bottom. Top gradient is the mirror. Transition: opacity **.25s `cubic-bezier(0,0,.2,1)`** in, **.1s `cubic-bezier(.4,0,1,1)`** out.
- Autohide: `.ytp-autohide .ytp-chrome-bottom, .ytp-chrome-top { opacity:0; transition: opacity .1s cubic-bezier(.4,0,1,1) }`.

**Takeaway:** steal Delhi's small frosted capsules, 30% black tint + 16 px blur, and pill time wrapper; skip Delhi's full-capsule fragmentation for a 7-button core. If you use a bottom scrim, use the legacy 98 px, 0→67% fade, not a 300 px black wall.

Sources: live [www-player.css](https://www.youtube.com/s/player/32ecd6ef/www-player.css), live [base.js](https://www.youtube.com/s/player/32ecd6ef/player_es6_tcl.vflset/en_US/base.js), [Notebookcheck on the pill redesign](https://www.notebookcheck.net/YouTube-s-controversial-video-player-redesign-is-popping-up-again-and-honestly-it-doesn-t-look-half-bad.1108496.0.html), [Android Police on rollout](https://www.androidpolice.com/new-youtube-web-ui/), [How-To Geek on the first test](https://www.howtogeek.com/youtube-testing-new-video-ui/), [Greasyfork legacy-size reference](https://greasyfork.org/en/scripts/571846-standard-youtube-player/code), [YouTubeCompactControls gist](https://gist.github.com/MuffinTastic/b0ff714320fc15a8b477628f60c4cea7).

---

### 2.2 VLC 3 (Qt interface, 3.0.x) — [S]

**Normal window**

- Structure top to bottom: menu bar → video area → input row → controls row → status bar (name, speed, time). Input row is `TIME_LABEL_ELAPSED` (id 43), `INPUT_SLIDER` (33, stretched 4×), `TIME_LABEL_REMAINING` (44): `43;33-4;44`.
- Main toolbar line 2: play (big, 32×32, icon 26), spacer, previous, stop, next, spacer, fullscreen, extended settings, spacer, playlist, repeat, shuffle, expanding spacer, menu buttons, spacer, volume widget. Icons **20×20 px** in **26×26 px** buttons; play gets `WIDGET_BIG` (32 px button, 26 px icon).
- The track slider is a native `SeekSlider` with chapter ticks and a hover time tooltip; no fixed custom hit height in code (style-dependent).
- Minimal interface (`View → Minimal Interface`, Ctrl+H, setting `qt-minimal-view`): hides **menu bar, controls, input row, and status bar**; the window just shows the video. All control is via keyboard or context menu until Ctrl+H again. This is the “VLC minimal look” most people mean.

**Fullscreen controller (`FullscreenControllerWidget`)**

- Separate `Qt::Tool | FramelessWindowHint` window, minimum **800 px** wide (half-bar, centered at screen bottom) or full screen width when docked; default margin geometry from `FSC_TB_DEFAULT`: play (big), prev, stop, next, menu/teletext, fullscreen, subtitles, volume, time.
- Row 1 (`InputControlsWidget`): elapsed time, stretch slider, total time. Row 2: `play(32/26)`, prev, stop, next, menu, teletext, fullscreen, open subtitle, volume, time label — all other buttons 26×26 with 20 px icons. Layout margins `4, 6, 4, 2`.
- Window opacity `qt-fs-opacity`, default **0.8**. Hiding: 1 s after last mouse movement (default `i_hide_timeout = 1`); if compositing transparency is available, opacity starts stepping down 0.02 per tick at 0.5 s and reaches 0 in roughly 0.75 s total at 0.8. Moving the mouse more than **3 px** (`qt-fs-sensitivity` default 3) restores opacity 0.8 and shows it. Windows builds often disable the opacity fade because of flicker (the source explicitly notes this).
- Color: native Qt/Fusion/platform palette, not a branded token system. Do not copy literal VLC 3 colors; copy the **two-row density and keyboard-first minimal mode**.

Sources: [controller.cpp (3.0.x)](https://github.com/videolan/vlc/blob/3.0.x/modules/gui/qt/components/controller.cpp), [controller.hpp](https://github.com/videolan/vlc/blob/3.0.x/modules/gui/qt/components/controller.hpp), [main_interface.cpp](https://github.com/videolan/vlc/blob/3.0.x/modules/gui/qt/main_interface.cpp), [VLC 3 interface docs](https://laviedegeorge.videolan.me/vlc-user/3.0/en/gettingstarted/interface/index.html), [macOS fullscreen controller patch](https://mailman.videolan.org/pipermail/vlc-devel/2016-October/109775.html).

---

### 2.3 VLC 4 (current master / 4.x) — [S]

VLC 4 is QML. The files read here are `PlayerView.qml`, `ControlBar.qml`, `PlayerControlLayout.qml`, `SliderBar.qml`, `MinimalView.qml`, `FadeControllerStateGroup.qml`, `VLCStyle.qml`, `PlayButton.qml`, `player_controlbar_model.cpp`, `controlbar_profile_model.cpp`.

**Layout**

- Fullscreen/overlay video mode: top bar, bottom `ControlBar` float over video; **time labels sit above the slider**, pinned to left and right edges of the pseudo-row (left and right margins `margin_normal = 16 dp`).
- Pinned/windowed mode (`pinVideoControls`, controls under video): time labels move to the **left and right sides of the slider**; “ends at” text is hidden only when overlay.
- Bottom `ControlBar` padding: left/right `applicationHorizontalMargin`, bottom `applicationVerticalMargin + margin_xsmall (8dp)`. Control row height **64 dp** normal, **32 dp** pinned. Column spacing 8 dp, row spacing 8 dp. Control zones: left, center, right; gap between zones 36 dp (`margin_xxlarge`).
- Default **video player** profile:
  - Left: Language & tracks, Bookmark, Extended panel, Navigation buttons.
  - Center: Skip back, Previous, **Play**, Next, Skip forward.
  - Right: Volume, Renderer/Cast, Fullscreen.
- Default **audio** profile swaps skip buttons for shuffle/loop.
- Slider row margins: 24 dp left/right when time is left/right; time metrics reserve identical width for time and length (e.g. `00--00--00`).
- Minimal View (`MinimalView.qml`): only video plus optional client-side titlebar that auto-hides. Cursor and CSD hide after `mouseHideTimeout`; no playback bar. Good template for a “cinema/clean” mode.

**Timeline**

- Slider bar height **4 dp** (`heightBar_xxsmall`); hover scaling factor **1.8×** → **7.2 dp**.
- Handle size = `barHeight × 3` = **12 dp**, grows to `0.8 × hoverScale × size` ≈ **17.3 dp** on hover; handle only visible on hover/focus/drag.
- Buffered ranges at **opacity 0.4** of neutral color. Chapters shown as small marks/ticks; click near chapter start snaps to chapter.
- Hit area is taller than visual bar; touch handler margin 24 dp.

**Scrim / gradient (exact QML stops over full video area)** when controls float over embedded video and toolbar is fading:

| Position | Color |
| --- | --- |
| 0 | `rgba(0,0,0,.8)` |
| `topBar.height / videoHeight` | `rgba(0,0,0,.2)` |
| `topBar.height * 1.6 / videoHeight` | `rgba(0,0,0,0)` |
| `1 − controlBar.height * 1.3 / videoHeight` | `rgba(0,0,0,0)` |
| `1 − (controlBar.height − sliderY − margin_xxsmall) / videoHeight` | `rgba(0,0,0,.7)` |
| `1 − controlBar.height * 0.3 / videoHeight` | `rgba(0,0,0,.8)` |
| 1 | `rgba(0,0,0,.9)` |

When controls are pinned under the video, the bar has an opaque theme background (`opacity 1.0`), or `0.7` when acrylic/no video. In fullscreen pinned state, `pinOpacity` applies.

**Play button, icons, rings**

- White circular inner fill with **2 dp** margin inside a **48×48 dp** (`icon_medium`) circle; a 2-stop orange ring/gradient sits behind (`#e25b01 → #f89a06`) and a soft hover shadow: blur 9 dp, y-offset 4 dp, accent at **29% opacity**.
- Play glyph size = button height / 1.7 ≈ **28 px** (`icon_play` = 28 dp); glyph is black at rest, accent on hover. Tap/“OK” press scales the whole control to **0.95**.
- Standard control icon token **24 dp**.

**Motion**

- Bar show: **200 ms `OutSine`** opacity + visibility; hide: **200 ms `InSine`** then visibility off (shared `FadeControllerStateGroup`).
- Hover/press tints on controls: **50 ms `InOutSine`** (`duration_veryShort`); tooltip delay ≈ 700 ms (platform setting).
- Idle hide default **1 s** (`mouse-hide-timeout`, exposed in Interface settings; slider 0–10 s in 0.5 s steps in community docs), keyboard interaction doubles the timeout in video mode (`timeoutDuration * 2`).
- Auto-hide is locked while pointer hovers the control bar, while a menu/popup is open, or while playlist is visible.

Sources: [PlayerView.qml](https://github.com/videolan/vlc/blob/master/modules/gui/qt/player/qml/PlayerView.qml), [ControlBar.qml](https://github.com/videolan/vlc/blob/master/modules/gui/qt/player/qml/ControlBar.qml), [SliderBar.qml](https://github.com/videolan/vlc/blob/master/modules/gui/qt/player/qml/SliderBar.qml), [PlayButton.qml](https://github.com/videolan/vlc/blob/master/modules/gui/qt/player/qml/controlbarcontrols/PlayButton.qml), [FadeControllerStateGroup.qml](https://github.com/videolan/vlc/blob/master/modules/gui/qt/util/qml/FadeControllerStateGroup.qml), [VLCStyle.qml](https://github.com/videolan/vlc/blob/master/modules/gui/qt/style/qml/VLCStyle.qml), [controlbar_profile_model.cpp](https://github.com/videolan/vlc/blob/master/modules/gui/qt/dialogs/toolbar/controlbar_profile_model.cpp), [VLC redesign player docs (third-party, detailed)](https://github-wiki-see.page/m/KuchiSofts/vlc-redesign/wiki/The-Player).

---

### 2.4 mpv OSC (`player/lua/osc.lua`) — [S]

mpv is the reference for a tiny, configurable, ASS-drawn controller.

**Layouts** (all values in script units, scaled by `scalewindowed` / `scalefullscreen`):

| Layout | Box / bar | Geometry |
| --- | --- | --- |
| `box` (default width 550) | 550×138, radius 10, padding 15 | Title row top; big buttons at y+35: chapter prev/next at ±120, skip back/fwd at ±60, play 40×40 at center; seekbar 15 high, 22 above bottom; timecodes 110×18 on bottom row, cache centered |
| `slimbox` | 660×70, radius 10 | Inner bar 560×20, seekbar over full inner width; left/right time 100×20 pinned at inner ends |
| `bottombar` (default) | Full width, **56** high, x = −2, y = H−54+barmargin | Two lines: line 1 y−12 (menu, playlist prev/next, title, cache/right buttons), line 2 y−39 (transport, time, seekbar, track/audio, volume, fullscreen) |
| `slimbottombar` | 25 high | Line 1 only: menu, prev/next, title, fullscreen; no transport row |
| `topbar` / `slimtopbar` | mirror of bottom | Same geometry, top-anchored |
| `floating` | 700×90 (72 without title), radius 14, padding 18, alpha 105 | Modern draggable card |

**Bar layout math (exact defaults):** side pad `padX = 9`; button width `buttonW = 27`; time width `tcW = 110` (170 with ms, scaled by `tcspace%`); track-select width `tsW = 90`; minimum width `(27+9)*5 + (110+9)*4 + (90+9)*2 = 834` (script expands virtual canvas if narrower). Seekbar left = after left time + pad; seekbar right = before audio track − pad; height of seek row = 30; `gap = 2`; `border = 0`; rail `bgbar1` alpha = `min(255, boxalpha + (255−boxalpha)*0.8)` = **220** (≈13.7% white) default.

**Color / typography / opacity**

- Background box: `#000000`; opacity = `(255 − boxalpha)/255` with default `boxalpha = 80` → **68.6% black**.
- Text and icons `#FFFFFF`; held/down `#999999`. Chapter ticks 2×1 px nibbles (or triangles when gap > 1); buffered ranges drawn as 1 px inverted hole (`seekrangestyle=inverted`).
- ASS font sizes: big buttons **50**, small bar buttons **28**, left small **19**, top bar buttons **18**, window-control buttons **24**, bar timecodes **27**, box timecodes **20**, title bar **18**, box title **14**, hover time tooltip **30** with 1 px outline; tooltip border 1, outline black.
- Time: left elapsed, right remaining by default (`timetotal=false`, `remaining_playtime=true`); in the bar the right label is clamped `tcW`; click/drag seekbar shows target time and chapter title (tooltip above slider).
- Volume: scroll wheel ±5; mute click; right-click opens audio device select. Title click opens stats page 5 by default.

**Show/hide and motion**

- `visibility=auto`: shows on mouse movement, hides **500 ms** after last movement or when the mouse leaves the window.
- Fade **200 ms** (`fadeduration=200`), **fade-in disabled** by default (`fadein=false`), so hide fades but show snaps in. Tick updates capped at 1/60 s.
- `deadzonesize=0.75`: the top 75% of the window is dead to showing the OSC; only the bottom 25% wakes it. `boxalpha=80` is 0-opaque to 255-transparent in ASS terms — easy to get backwards.
- Touch timeout uses the same hide timeout; mouse wheel over seekbar = ±10 s, over volume = ±5%; middle-click skip = frame step.

Sources: [osc.lua](https://github.com/mpv-player/mpv/blob/master/player/lua/osc.lua), [osc.rst manual](https://github.com/mpv-player/mpv/blob/master/DOCS/man/osc.rst), [mpv manual mirror](https://rksvc.github.io/mpv-manual/on-screen-controller/).

---

### 2.5 IINA 1.5 (macOS) — [S]

IINA 1.5 is the best “native glass” reference: a compact draggable floating controller by default, with bottom/top docked variants and a newer **minimal** layout of separate glass capsules.

**Floating OSC (default)**

- Width **460 px** preferred (min 200), height ~**67 px**, radius **12 px** on macOS 26 Liquid Glass; **6 px** on older macOS with `NSVisualEffectView` material `.popover`; window-blend within-window.
- Top row padding: top `14 px` (compact 10), horizontal `12 px`; bottom row padding bottom `8 px` (compact 5), horizontal `8 px`; 8 px gap between rows.
- Contents: top row = volume cluster (mute + 70 px slider) on left, transport centered (prev, play, next; spacing **20 px** floating / **16 px** bottom/top), toolbar on right. Bottom row = full-width slider row with labels.
- Transport buttons: **24×24 px**; icons are SF Symbols at **20 pt** (bold on macOS 26, medium on older); play icon `play.fill` / `pause.fill` at 24 pt bold.
- Slider row: time labels **12 px** regular tabular (11 px in compact) monospaced digit system font, minimum width **46 px**, centered, 2 px from slider; slider can grow; slider vertical padding 6 px. Label click toggles elapsed/remaining; right label can be remaining or duration.
- Toolbar symbols: 14 pt medium default; PiP and plugins 13.5 pt; 24 px row height.
- Dragging: sticks to window center within **5 px** with alignment haptic; bounds x=10…W−10, y=0…H−25; remembers relative x/y ratio.

**Bottom OSC**

- Full-width translucent bar pinned between sidebars; padding vertical 12 (compact 8), leading 16 (compact 12), trailing 12 (compact 8). Same components in one row (left controls, slider, right tools/volume). Docked mode pins it under the video instead of overlaying; video area shrinks.
- Titlebar/docked buttons 24 px wide × 24 px high (20 px when five toolbar buttons fit).

**Minimal OSC** (separate glass widgets)

- Progress capsule: radius **24 px** Liquid Glass (12 px older), bottom 10 px, horizontal 12 px; padding vertical 6 (4), horizontal 10 (6).
- Toolbar capsule: radius 24, trailing 12 px, 12 px above progress capsule; padding vertical 8 (6), horizontal 12 (8).
- Playback capsule: true circle radius **32 px**, centered; **64×64 px** play button. Left/right arrow capsules are **48 px** circles, centered vertically with play, **20 px** gap. Icons 24 px; arrows 20 pt. In non-minimal layouts play/arrows are 24 px and gap 16.
- Responsive: hide toolbar capsule when window height < **280 px**; hide progress capsule when < **180 px**.

**Slider drawing**

- Knob **3×15 px**, radius 1, bar radius 1.5; 1 px gap around knob; chapters drawn as 1 px white lines; dark theme draws knob only, light theme adds tiny shadow (blur 1, y −0.5). Dragging pauses playback and resumes if it was playing.

**Show/hide**

- Default timeout **2.5 s** (`controlBarAutoHideTimeout`), fade **0.25 s** (`UIAnimationDuration`) via `NSAnimationContext` alpha 1↔0; hidden by setting `isHidden = true`; cursor hidden with `NSCursor.setHiddenUntilMouseMoves(true)`. Dock mode can keep the bar always visible.
- Hovering any OSC view cancels the timer; moving out hides immediately. OSD (toast) timeout 1 s, animation 0.5 s; screenshot pixel workaround uses an invisible 0.1×0.1 view at 0.01 alpha for HDR.

**Liquid Glass caveat:** the maintainers note “Clear” glass hurts readability over bright content and prefer tinted Liquid Glass; `Reduce Transparency` users fall back to `NSVisualEffectView`. Provide an opaque/dim fallback.

Sources: [OSCFloatingView.swift](https://github.com/iina/iina/blob/develop/iina/OSCFloatingView.swift), [OSCBottomView.swift](https://github.com/iina/iina/blob/develop/iina/OSCBottomView.swift), [OSCMinimalView.swift](https://github.com/iina/iina/blob/develop/iina/OSCMinimalView.swift), [OSCView.swift](https://github.com/iina/iina/blob/develop/iina/OSCView.swift), [PlaySliderCell.swift](https://github.com/iina/iina/blob/develop/iina/PlaySliderCell.swift), [TranslucentView.swift](https://github.com/iina/iina/blob/develop/iina/TranslucentView.swift), [MainWindowController.swift](https://github.com/iina/iina/blob/develop/iina/MainWindowController.swift), [IINA 1.5 release post](https://iina.io/blog/150-release/), [Liquid Glass OSC discussion](https://github.com/iina/iina/discussions/5988).

---

### 2.6 Plex (web/desktop full player, build 4.163.0) — [S]

Read from the live `app.plex.tv` CSS/JS bundles. This is the classic Plex bottom-bar player; the newer Plex Experience apps (2025–2026) use floating middle/bottom controls and are explicitly still changing (episode info moved top-left; Previous/Next returned in 2026.8.0).

**Layout**

| Part | Exact |
| --- | --- |
| Top video bar | Height **60 px**, `background rgba(35,36,38,.45)`, hidden state `top:-60px` + `translateY(60px)` |
| Bottom bar | `background rgba(35,36,38,.8)`, `box-shadow 0 0 4px rgba(0,0,0,.5)`, `position:relative` |
| Controls container | Height **100 px** normally (140 px when wrapped), `padding-top:4px`, `min-width:640px`, column, centered |
| Bar animation | `transition: transform .2s, background .2s`; hidden state removes translateY |
| Left group | Poster/track art when video; metadata container `margin-left:20px`, duration `margin-right:20px`; rating container fades in `opacity 0→1 .2s ease` on hover |
| Center group | Previous, Skip back **10 s**, Play/Pause (primary), Skip forward **30 s**, Next, Close; `margin: 0 20px` |
| Right group | Cast, More, Repeat/Repeat One, Shuffle, Edit, Favorite, Info/photo controls as applicable; `justify-content:flex-end; padding-right:20px` |
| Seek bar | Sits on the bar edge; hit container **24 px** tall at `top:-10px`; rail/fill **4 px** tall |
| Volume | Vertical popover **32×60 px**, `bottom:18px; right:5px`; mute button has `margin-right:12px` |

**Color and state**

- Seek rail: `:before` overlay `rgba(0,0,0,.75)`; on hover of 24 px hit area turns `hsla(0,0%,100%,.15)` with `transition: background-color .6s; transition-delay:.2s`.
- Seek fill: `#cc7b19`; buffer: `rgba(204,123,25,.3)`; ad fill: `#f9be03`.
- Thumb: 12 px circle, `#ddd`, box-shadow `0 0 2px rgba(0,0,0,.35)`, opacity 0 until hover/drag then `#fff`; transitions `left .1s, top .1s, opacity .2s, background-color .2s`. Slider track fill transition `transform .1s`; disabled during drag.
- Volume track `hsla(0,0%,7%,.75)`; volume fill **`#e5a00d`** (Plex amber, brighter than seek fill).
- Scrub preview: tooltip black `#000`, radius 4 px, height 23 px, shadow `0 0 4px rgba(0,0,0,.5)`; thumbnails 60 or 90 px wide, container fades in `.2s cubic-bezier(.6,.4,.2,1.4) .2s`.
- Buttons: `.PlayerIconButton` **30×30 px**, `border-radius:15px`, font-size **18 px**, `margin-left:5px` (0 for first), icon centered. Primary (play/pause) adds `background rgba(0,0,0,.45)`. Hover/active via icon font; disabled color `hsla(0,0%,100%,.15)`.
- Text uses `PlexCircular` then system stack.

**Behavior:** bars show on pointer move and auto-hide after a few seconds; seeking or keyboard seek re-reveals temporarily. Pause state keeps controls. `Plex Experience` note: the 2025 preview moved to floating controls and removed skip/next initially; the web/desktop bundle above remains the stable design to study.

Sources: live [main CSS](https://app.plex.tv/desktop/main-8792-0fadf59092c873ab638b-plex-4.163.0-8246fd2.css), [main JS](https://app.plex.tv/desktop/js/main-8792-0fadf59092c873ab638b-plex-4.163.0-8246fd2.js), [Plex support: Web App Player](https://support.plex.tv/articles/200392226-plex-web-app-player/), [Plex forum: new player bar UI, 2026](https://forums.plex.tv/t/what-happened-to-the-player-bar-ui-missing-skip-etc/937849), [Plex forum: auto-hide](https://forums.plex.tv/t/automatically-hide-player-controls/229654).

---

### 2.7 Jellyfin Web player — [S]

Official `videoosd.scss` + `videoosd` controls.

**Layout and scrim**

- Bottom OSD: `position:fixed; bottom:0; left:0; right:0; display:flex; justify-content:center; background: linear-gradient(0deg, rgba(16,16,16,.75) 0%, rgba(16,16,16,0) 100%); padding-top:7.5em; padding-bottom:1.75em; color:#fff; transition: opacity .3s ease-out; will-change: opacity;`.
- Top header: `background: linear-gradient(180deg, rgba(16,16,16,.75) 0%, rgba(16,16,16,0) 100%); height:7.5em; backdrop-filter:none; color:#eee`; hidden state only fades opacity to 0 over .3s.
- Controls container `.osdControls`: `flex-grow:1; padding: 0 .8em; pointer-events:all`.
- Button row `.videoOsdBottom .buttons`: `padding: .25em 0 0; display:flex; flex-wrap:wrap; align-items:center`.
- Volume cluster: `margin: 0 1em 0 .29em`; volume slider container width **9em**.
- Text stack `.osdTextContainer`: `margin-bottom:.7em; padding-left:.5em`; title `margin-right:1em`; start elapsed `.osdTimeText`: `margin-left:1em; margin-right:auto`. The start time sits at the left of the slider; duration at the right; an “ends at” label (`endsAtText`) sits on the same line and disappears below 75em.

**Responsive collapse** (CSS breakpoints)

| Width | Elements removed |
| --- | --- |
| ≤ 30em | user rating, media info, poster |
| ≤ 33.75em | icon-button margins go to 0 |
| ≤ 43em | volume buttons, media-status text |
| ≤ 50em | fast-forward and rewind buttons |
| ≤ 75em | “ends at” clock |

**Icons/SVGs:** Material icons via `.material-icons`, default button is 36–40 px round; primary overlay sync icon **64 px** (spinner 76 px), secondary 24/28 px. Community “OceanFin” glass-dock theme (not official) is a useful worked example of the modern treatment: 1180 px max-width dock, bottom 18 px, radius 30, `blur(16px) saturate(1.18)`, seek rail 6→8 px on hover, 14 px white thumb with 3 px accent border, 40 px buttons with 1.25 rem icons, 54 px gradient play, 88 px volume slider, time 0.8 rem bold tabular with min-width `6ch`/`6.6ch`.

Sources: [official videoosd.scss](https://github.com/jellyfin/jellyfin-web/blob/master/src/styles/videoosd.scss), [OSD redesign PR #1825](https://github.com/jellyfin/jellyfin-web/pull/1825), [OceanFin community theme CSS](https://gist.github.com/HBIDamian/74a333f776c1ed6aedfb9dd4e91705b2), [Jellyfin forum: progress bar when controls hidden](https://forum.jellyfin.org/t-progress-bar-when-controls-hidden).

---

### 2.8 Netflix (web desktop player) — [E]/[V]

Netflix does not publish pixel specs for the current web player; values below combine Netflix's own redesign write-up, a third-party token extraction, and screenshot measurement. Treat colors as reliable and dimensions as estimates.

**Layout**

- Picture-first full-screen; controls are invisible during clean playback. Pointer movement reveals bottom controls, top-left back arrow + title, and top-right countdown.
- Bottom controls: left group = Play/Pause, Skip Back 10 s, Skip Forward 10 s, Volume; right group = episodes, audio & subtitles, speed/playback settings, more, fullscreen. Top-right shows **remaining time only** (e.g. `42:18`), not elapsed; title top-left.
- Centered large play/pause disc (~72–96 px) appears when paused; clicking the video toggles play/pause.
- Seek bar spans essentially full width just above the button row, with chapter markers and a hover preview thumbnail/time bubble.

**Visual tokens (extracted)**

| Element | Value |
| --- | --- |
| Brand red | `#E50914` |
| Bottom scrim | `linear-gradient(0deg, rgba(0,0,0,.7), transparent)`, ~**100 px** tall |
| Scrubber rail | `rgba(255,255,255,.3)`; buffer slightly lighter neutral; fill `#E50914` |
| Scrubber height | **4 px** (radius 0 in extraction; visually nearly square/2 px) |
| Playhead | `#E50914` **16 px** circle → **20 px** on hover |
| Icons | **24×24 px** SVGs, white `rgba(255,255,255,.9)`; 40–48 px hit targets |
| Top-right time | white/90, ~16 px medium, tabular |
| Focus ring | 2 px white, 4 px offset |

**Motion:** scrim and controls fade ~180–250 ms ease; playhead grows 16→20 over ~150–200 ms; center pause disc fades out on resume; controls hide after ~3 s idle while playing, stay while paused. Disable nonessential animation under `prefers-reduced-motion`.

**Why it feels premium:** only one chromatic accent (red) on a monochrome layer; remaining time only (less cognitive load); huge video area; title/back far from timeline; controls are spatially stable across titles.

Sources: [Netflix Tech Blog: Modernizing the Web Playback UI](https://netflixtechblog.com/modernizing-the-web-playback-ui-1ad2f184a5a0), [UX Planet: Netflix design patterns](https://uxplanet.org/next-episode-the-design-patterns-and-flows-of-netflix-592b63741f89), [webdesignhot Netflix DESIGN.md](https://www.webdesignhot.com/design.md/netflix/), [TechSpot on single-line icon controls](https://www.techspot.com/news/48628-netflix-revamps-web-based-video-player-with-new-look-features.html).

---

### 2.9 Spotify desktop (now-playing bar) — [E]/[V]

**Layout**

- Fixed full-width bar at the bottom, pure black `#000000`; design-system extractions give **72 px** height as the baseline (some desktop/web builds render 80–90 px; 72 px is the current token to design to). Three zones in a **30% / 40% / 30%** grid, 8–16 px side padding.
- Left: 56×56 px cover art (radius 6 px), title 14 px/600–700 white, artist 12–14 px `#B3B3B3`, liked heart and optional “now playing view” icon; truncate with ellipsis.
- Center: transport row (shuffle, previous, play, next, repeat) with **20–24 px** gaps; **32×32 px white circular play** with black glyph in the fixed bar (the expanded Now Playing / card CTA is a 56 px green circle), progress row underneath.
- Right: lyrics/mic, queue, connect device, volume (icon + ~90 px rail), mini-player/fullscreen; 32 px circular icon buttons, icons `#B3B3B3` → `#FFFFFF` on hover.

**Progress row**

- 4 px rail `#4D4D4D` (or `rgba(255,255,255,.3)`), radius 2 px; fill **white** at rest, **`#1ED760`** on hover; 12 px white thumb appears only on hover/drag, transition opacity/scale 150 ms.
- Time labels 11–12 px, `#A7A7A7`/`#B3B3B3`, `font-variant-numeric: tabular-nums`, ~36 px fixed columns, elapsed left, total right, flanking the rail vertically centered (not above it).
- Progress advances per second with a linear transition (`clip-path 1000ms linear`); on hover recolor 150 ms ease. Bar height stays fixed; hover only adds color + knob.
- Volume rail mirrors progress: white fill, 4 px, green on hover, thumb on hover.

**Motion** (Encore-like): buttons `transform 33ms cubic-bezier(.3,0,0,1)`, color/background 150 ms; primary hover `scale(1.04)`, active `scale(1)` opacity .7; active toggles turn `#1ED760` with a 4 px green dot below. Green on-action text is always black.

**Takeaway:** the fixed bar never hides; color lives in artwork and one green accent; the timeline is thin at rest and reveals interaction on hover only.

Sources: [Spotify design tokens/extraction](https://brands.nickharty.com/designs/spotify/DESIGN.md), [Spotify DESIGN.md (webdesignhot)](https://www.webdesignhot.com/design.md/spotify/), [Spotify Design: Better in Black](https://medium.com/spotify-design/better-in-black-rethinking-our-most-important-buttons-fec71d48a190), [Spotify CSS walkthrough](https://denisstritar.com/skills/stageshow/examples/spotify/spotify-css/), [shadcn Spotify breakdown](https://www.shadcn.io/design/spotify).

---

### 2.10 Apple TV (tvOS 15+ AVPlayerViewController) — [D]/[V]

Apple redesigned the tvOS player in tvOS 15 and kept the same structural model since: keep focus on content, attach everything to the transport bar, use content tabs beneath for info.

**Layout (at 1080p / 10-foot UI)**

- **Title view** sits **just above the transport bar** (lower-left area): episode title small above series/show title in large type, plus artwork/meta on the Info tab. A live badge can appear for live streams. `transportBarIncludesTitleView = false` hides it.
- **Transport bar** near the bottom: full-width scrubber above, with **transport controls sitting on/above the scrubber** along its trailing (right) side: subtitles, audio languages, Picture in Picture, plus custom actions (e.g. favorite, speed). On tvOS 15 the play/pause toggle is in the transport cluster; elapsed and remaining times flank the timeline.
- **Content tabs** below: Info (default when metadata exists; restart/play from beginning, description, metadata), InSight (actors/characters/music), Chapters, Continue Watching, custom tabs. Up to two `infoViewActions` on the trailing edge.
- **Contextual actions** (Skip Intro, Recap) appear bottom-trailing only during their time range.
- **Scrubbing:** pause first, then swipe; a preview thumbnail + time floats above the timeline; chapter ticks; in tvOS 16+ the slider knob was removed and the timeline is draggable from anywhere.
- **Remote:** clickpad touch/up shows controls; press play/pause or back hides; skip ±10 s; hold left/right cycles 2×/3×/4×; skip back auto-enables subtitles for 10–30 s.

**Look**

- Dark translucent gradient over video; white type; focus is expressed as a bright rounded pill/highlight behind the focused control (white or near-white fill, dark text, slight scale 1.05–1.1), not an accent border.
- Generous 10-foot spacing: focus pills roughly 64–80 pt tall at 1080p, glyphs 24–32 pt, title 32–44 pt; safe margins ~48–60 pt (exact sizes are Apple-internal, not published).
- Motion: focus transitions ~150–200 ms ease-out; controls fade over ~300 ms; no bouncy springs except subtle focus scale. Scrubbing pauses auto-hide.
- tvOS 15 removed the old swipe-down panel for audio/subtitles and tied those controls directly to the bar, so the overlay never covers the whole screen.

Sources: [WWDC21: Deliver a great playback experience on tvOS](https://developer.apple.com/videos/play/wwdc2021/10191/), [WWDC22: Create a great video playback experience](https://developer.apple.com/videos/play/wwdc2022/10147/), [Apple Developer: Customizing the tvOS playback experience](https://developer.apple.com/documentation/avkit/customizing-the-tvos-playback-experience), [Apple Support: Control video playback on Apple TV 4K](https://support.apple.com/guide/tv/control-video-playback-atvb7944597f/tvos), [9to5Mac tvOS 15 first look](https://9to5mac.com/2021/07/02/tvos-15-introduces-redesigned-video-player-for-apple-tv-app/), [FlatpanelsHD summary](https://www.flatpanelshd.com/news.php?id=1632121915&subaction=showfull).

---

### 2.11 Windows Media Player / Windows 11 Media Player — [V]/[D]

**What the described bar actually is:** the pattern “time top-left and top-right above a thin line, Big play centered, volume cluster on the left/right” is the **Windows 11 Media Player** (2022+, Fluent/Groove successor) **video playback band**. Windows Media Player Legacy 12 (the Aero/Win7 app) has a different layout. Both are covered so the wrong one is not copied.

#### A. Windows 11 Media Player — video mode (observed from 2022 PCMag screenshots, 1884 px window)

- The video fills the window. When controls are shown, a **~165–200 px dark band** (`#0E0E0E`, soft fade into the video) overlays the bottom; windowed mode also shows a fading title bar with back arrow, app icon, “Media Player”, and caption buttons.
- **Seek row:** elapsed time **`0:00:02`** at the far left and total **`0:00:25`** at the far right sit **above** the rail, ~14–16 px semibold white, tabular. Rail spans almost the full width between ~36–60 px margins; **3–4 px** tall; played fill warm orange; unplayed rail gray `#484848`; knob is a small ring: orange fill ring with dark center, ~14–16 px, grows on hover/drag.
- **Control row:** title/file name bottom-left in large type (~24–28 px semibold, truncating); centered transport = shuffle, previous, **skip back 10**, big play/pause, **skip forward 30**, next, repeat; right utilities = subtitles/languages, volume, fullscreen, mini-player, more. This build puts **volume in the right cluster** (as seen in the PCMag screenshot); if your reference has volume on the left, keep the same three-zone grid and move the volume icon + popover to the left cluster.
- **Big play button:** ~**64 px** circular button with a thin multicolor gradient ring (**orange → coral → magenta → violet**) around a dark inner disc and white ~24 px play/pause glyph. It is the only saturated ring in the band; other icons are white/light gray ~20 px in ~40–48 px hit areas.
- Volume click opens a compact vertical slider popover; fullscreen and mini-player sit at far right. Language/subtitles button only appears for video.
- **Motion:** controls fade in on pointer/keyboard and fade out after ~3 s idle while playing; paused keeps them visible; title bar and controls fade together in windowed mode. Hovering icons adds a subtle light hover plate; play button scales slightly on hover/press. Colors of the band follow light/dark app theme (`#0E0E0E` dark).
- **Borrow:** times above rail; thin full-width rail; soft gray/orange palette; one gradient-ring focal button; title lower-left; a **compact variant** should move volume left and drop shuffle/repeat to a single 56 px strip.

#### B. Windows Media Player Legacy 12 — library / Now Playing

- Library bottom bar: wide seek line directly above the transport cluster (art + track info lower-left, elapsed time left of centered transport, total right, blue-filled progress line above); shuffle/repeat/stop/prev/play/next/mute/volume on one row. In Now Playing mode, the same controls float over/under album art and **auto-hide** when the mouse is idle; pause/seek stay visible while interacting. Visuals are Aero blue/glass with a glossy circular play button in Now Playing. Toolbar glyphs 16–20 px.
- **Borrow:** the “slow” library bar idea (seek line above, single transport row below) and auto-hide-off restraint; do not borrow Aero gloss or the 3D orb.

Sources: [PCMag: Windows 11’s New Media Player Brings Big Improvements (screenshots)](https://au.pcmag.com/old-media-streaming-software/93059/windows-11s-new-media-player-brings-big-improvements-to-audio-and-video), [How-To Geek: Windows 11 Media Player video controls](https://www.howtogeek.com/reasons-to-use-windows-11-media-player/), [How-To Geek: Always show playback controls in WMP12 Now Playing](https://www.howtogeek.com/9558/always-show-playback-controls-in-now-playing-mode-on-wmp-12/), [Digital Citizen: WMP12 playback controls](https://www.digitalcitizen.life/how-play-music-windows-media-player-12/), [Microsoft Learn: media players and transport controls](https://learn.microsoft.com/en-us/windows/apps/design/controls/media-playback).

---

### 2.12 Mewzy — design reconstruction from the description — [R]

No public design source was found for a media-player app called Mewzy (search results are unrelated live-chat/cat-tracker apps). The following is therefore a complete, buildable reconstruction of the described look: **dark violet gradient background, pink and purple accents, pill buttons, rounded cards, fixed bottom now-playing bar with a glowing round pause button, time above the seek bar (`0:13 left`, `2:33`), and `9%` volume.** All numeric tokens are proposals designed to reproduce that description consistently.

**Palette tokens**

```css
:root {
  /* base canvas */
  --bg-0: #0B0618;          /* deepest violet-black */
  --bg-1: #1A0F3A;          /* mid violet */
  --bg-2: #2B1557;          /* lifted glow violet */
  --surface: rgba(255,255,255,.055);
  --surface-strong: rgba(24,12,48,.78);
  --stroke: rgba(255,255,255,.11);
  --stroke-strong: rgba(255,255,255,.18);

  /* accents */
  --pink: #FF5FAE;
  --pink-hot: #FF3D9A;
  --violet: #9B5CFF;
  --violet-deep: #6D3BFF;
  --accent-grad: linear-gradient(135deg, #FF6BCB 0%, #C05CFF 48%, #7C4DFF 100%);
  --progress-grad: linear-gradient(90deg, #FF5FAE 0%, #B661FF 55%, #7C6BFF 100%);
  --glow-pink: rgba(255,95,174,.45);
  --glow-violet: rgba(124,77,255,.45);

  /* text */
  --text: #FFFFFF;
  --text-2: #D9CFF2;
  --text-3: #9E92BE;
  --text-on-accent: #1A0824;

  /* shape */
  --r-card: 26px;
  --r-inner: 18px;
  --r-pill: 999px;
  --r-art: 14px;
}
```

**App background (exact proposed gradient stack)**

```css
body {
  background:
    radial-gradient(120% 80% at 12% -8%, rgba(124,77,255,.38) 0%, rgba(124,77,255,0) 55%),
    radial-gradient(90% 70% at 100% 8%, rgba(255,95,174,.22) 0%, rgba(255,95,174,0) 58%),
    radial-gradient(100% 70% at 50% 112%, rgba(109,59,255,.30) 0%, rgba(9,5,20,0) 62%),
    linear-gradient(160deg, #170C33 0%, #0B0618 46%, #120A26 100%);
  background-attachment: fixed;
  color: var(--text);
}
```

An optional subtle grain overlay at 2–3% opacity and a 24 px page gutter keep the “deep space” feel without becoming a gradient mesh cliché. Never place the violet gradient on top of video; for player overlays use neutral black scrims and tinted glass.

**Rounded cards**

- Radius **26 px** for content cards, 22 px for compact tiles, 18 px for nested rows/inputs; no card under 16 px radius.
- Fill `rgba(255,255,255,.055)`, border `1px solid rgba(255,255,255,.11)`, top inner highlight `inset 0 1px 0 rgba(255,255,255,.10)`.
- Hover: background `rgba(255,255,255,.085)`, border `rgba(255,255,255,.18)`, `translateY(-2px)` and shadow `0 18px 40px rgba(5,0,20,.45)`; transition 180 ms `cubic-bezier(.2,.8,.2,1)`.
- Active/playing card: 2 px gradient border via masked pseudo-element (`--accent-grad`), plus a small 3-bar pink→violet equalizer near the title.

**Pill buttons**

- Shape: height **44 px** (large 48, small 36), horizontal padding 20–24 px, radius 999 px, font 14 px/600, icon 18–20 px + 8 px gap.
- Primary pill: `--accent-grad`, text `--text-on-accent` or white with a subtle text shadow; shadow `0 8px 24px rgba(155,92,255,.35)`; hover `filter: brightness(1.08); transform: translateY(-1px) scale(1.02)`; active `scale(.97)`.
- Secondary/glass pill: `rgba(255,255,255,.07)`, 1 px `rgba(255,255,255,.14)` border, text white; hover fill `rgba(255,255,255,.12)`.
- Icon pill: 40×40 px circle, same glass, icon 20 px; active toggle uses gradient fill and glow.
- Focus ring: 2 px white/90 + 2 px offset transparent gap, or 2 px `--pink` ring on dark. Keep pill hit area ≥ 40 px on desktop, 44 px on touch.

**Fixed bottom now-playing bar**

```text
┌──────────────────────────────────────────────────────────────────────────────┐
│  ┌────┐  Neon Skyline           0:13 left   ━━━━━━━━━━━━━━━━━━━━━━  2:33    │
│  │art │  Mira Vale                                 ▁▁▁▁▁ (9% mark)      │
│  └────┘              ⏮   ⏸(glow)   ⏭        ◖ 9%  ▮   ♫  ≡  ⤢          │
└──────────────────────────────────────────────────────────────────────────────┘
```

- Fixed to the bottom, centered, `left/right: 18px; bottom: 16px` (with `env(safe-area-inset-bottom)`), max-width **1180 px**, height **88–96 px**, radius **28 px**.
- Surface:

```css
.now-playing {
  position: fixed; left: 50%; bottom: 16px; transform: translateX(-50%);
  width: min(1180px, calc(100vw - 36px)); min-height: 92px;
  display: grid; grid-template-columns: minmax(190px, 1fr) minmax(320px, 1.5fr) minmax(190px, 1fr);
  align-items: center; gap: 18px; padding: 12px 20px 12px 14px;
  border-radius: 28px;
  background:
    linear-gradient(180deg, rgba(255,255,255,.07), rgba(255,255,255,0) 42%),
    rgba(22,10,42,.78);
  border: 1px solid rgba(255,255,255,.12);
  box-shadow: 0 22px 60px rgba(4,0,16,.55), inset 0 1px 0 rgba(255,255,255,.16);
  backdrop-filter: blur(24px) saturate(1.25);
}
```

- A 1 px top rim light via `::before`: horizontal gradient `transparent → rgba(255,160,225,.55) → rgba(150,110,255,.55) → transparent`.
- Left zone: 56×56 px art (`--r-art`), title 14–15 px/650 white, artist 12–13 px `--text-2`, heart and queue controls as small glass circles.
- Center zone: **timeline block above transport**:
  - Time row: `display:flex; justify-content:space-between; align-items:baseline; padding: 0 2px 6px;` font **12 px**/600 tabular `font-variant-numeric: tabular-nums`; left text `0:13 left` color `var(--text-2)` (remaining) and right text `2:33` color white; click toggles elapsed/remaining. Reserve fixed columns (`min-width: 58px`; right aligned).
  - Seek rail: 4 px idle / 6 px hover-or-drag, radius 999, track `rgba(255,255,255,.12)`; buffer optional `rgba(255,255,255,.20)`; fill `--progress-grad` with `box-shadow: 0 0 12px rgba(255,95,174,.42)`. At `0:13 left` of `2:33`, elapsed = 140 s → fill = **91.5%**.
  - Thumb: 12 px white circle with 3 px ring `rgba(255,255,255,.28)` and glow; hidden at rest, fades/scales in 150 ms on hover/focus/drag. Hit area: 28–32 px tall transparent wrapper; pointer cursor.
  - Transport: shuffle, previous, **pause/play**, next, repeat; 20 px icons in 40 px targets with 10 px gaps; active shuffle/repeat pink with a 4 px pink dot underneath.
- **Glowing round pause button (hero):**

```css
.play-glow {
  width: 64px; height: 64px; border-radius: 50%;
  display: grid; place-items: center;
  color: #fff;
  background: var(--accent-grad);
  border: 1px solid rgba(255,255,255,.28);
  box-shadow:
    0 0 0 6px rgba(255,95,174,.12),
    0 10px 28px rgba(155,92,255,.48),
    0 0 32px rgba(255,95,174,.34),
    inset 0 1px 0 rgba(255,255,255,.38);
  transition: transform 160ms cubic-bezier(.2,.8,.2,1), box-shadow 180ms ease, filter 180ms ease;
}
.play-glow:hover { transform: scale(1.05); filter: brightness(1.06);
  box-shadow: 0 0 0 8px rgba(255,95,174,.15), 0 12px 34px rgba(155,92,255,.55), 0 0 44px rgba(255,95,174,.45), inset 0 1px 0 rgba(255,255,255,.42); }
.play-glow:active { transform: scale(.95); }
.play-glow svg { width: 24px; height: 24px; fill: currentColor; }
@media (prefers-reduced-motion: no-preference) {
  .is-playing .play-glow { animation: glow-breathe 2.6s ease-in-out infinite; }
  @keyframes glow-breathe {
    0%,100% { box-shadow: 0 0 0 6px rgba(255,95,174,.12), 0 10px 28px rgba(155,92,255,.44), 0 0 28px rgba(255,95,174,.30), inset 0 1px 0 rgba(255,255,255,.38); }
    50%     { box-shadow: 0 0 0 9px rgba(255,95,174,.07), 0 12px 34px rgba(155,92,255,.52), 0 0 46px rgba(255,95,174,.46), inset 0 1px 0 rgba(255,255,255,.42); }
  }
}
```

  Use a pause glyph of two **6×20 px** rounded bars (gap 6 px) while playing; a 22 px rounded play triangle while paused. Hover changes only scale/glow, never color (keeps contrast).
- Right zone: volume cluster **with visible percentage** in the described reference (`9%`): speaker icon button (low-volume glyph state), a 64–84 px slim rail showing 9% fill and a `9%` label in a tiny glass pill; click label or hover shows a 160 px horizontal slider (or vertical popover). At 9%, the knob sits at 9% of the track; use `aria-valuetext="9 percent"`. Queue/lyrics/expand icons follow in 40 px glass circles.
- Proposed volume CSS: track 4 px `rgba(255,255,255,.14)`, fill `linear-gradient(90deg, #FF5FAE, #B661FF)` with glow `0 0 10px rgba(255,95,174,.35)`, 10–12 px white thumb; label 12 px/650 `--text-2`, tabular, min-width 34 px, right-aligned so `9%` doesn't shift layout when it becomes `100%`.
- Responsive: under ~900 px, switch to two rows (meta + transport on row 1; time + rail on row 2), height ~112 px; hide shuffle/repeat first, then queue/lyrics; keep play, rail, volume and expand. Under 560 px, use a mini-bar variant: 64 px tall, art + title + play + hairline progress at top edge.

**Motion and interaction summary for Mewzy**

| Event | Motion |
| --- | --- |
| Hover pill/card | 180 ms `cubic-bezier(.2,.8,.2,1)`, translate −1/−2 px + shadow, no bounce |
| Play/pause press | 160 ms scale .95, icon crossfades 120 ms; glow pulse starts when playing |
| Seek rail hover | height 4→6 px 140 ms ease; thumb fade+scale 150 ms; fill glow constant |
| Seek progress | per-second linear 1000 ms (or frame-synced transform); snap exactly while dragging |
| Bar reveal/hide | translateY 10 px + opacity, 220 ms enter, 180 ms exit; suggested 4 s idle while playing, always visible while paused/hovered/dragging |
| Volume change | fill/knob update ≤ 50 ms; percentage pill fades in on hover/focus, no bounce |
| Reduced motion | no breathing loop, no translate hover, durations ≤ 1 ms |

**Scorecard vs. the brief:** dark violet gradient ✔; pink/purple accents ✔; pill buttons ✔; rounded cards ✔; fixed bottom now-playing bar ✔; glowing round pause button ✔; time above seek bar `0:13 left` / `2:33` ✔; `9%` volume ✔. The only invented details are exact hex values, radii and timings.

---

## 3. What the best players have in common

1. **One hero action, everything else quiet.** VLC 4, Windows 11 Media Player, Mewzy and IINA minimal all make play/pause the only large/bright object; secondary controls are monochrome 20–24 px glyphs in 40–48 px targets.
2. **A thin rail with a generous invisible hit area.** Jellyfin/Plex/YouTube/mpv all keep the visual timeline 4–6 px but expose 24–32 px of pointer hit height and grow it on hover. Thin is visual, not interactive.
3. **Times are tabular and spatially fixed.** Every strong implementation reserves width so `0:09` and `0:10` do not shift the rail. YouTube, VLC 4, mpv, IINA and Mewzy all toggle elapsed/remaining by clicking a label.
4. **Frosted pills beat a giant scrim over video — unless the gradient is subtle.** Current YouTube uses 30% black + 16 px blur per capsule and hides the full-width gradient by default. Legacy YouTube's gradient is only 98 px tall with a 0→67% fade. VLC 4 uses a full-frame gradient only in overlay mode, with explicit stops from .8 → 0 → .9.
5. **Auto-hide is asymmetric and state-aware.** Hide takes ~200–250 ms, show takes ~100–150 ms, idle delay 1–3 s. Never hide while paused, hovering a control, dragging, or with a menu open. IINA 2.5 s / 250 ms and VLC 4 1 s / 200 ms are good bookends.
6. **The bar should be one object, not two rows of scattered widgets.** Plex 100 px bar, VLC 4 64 px control row, Spotify 72 px bar, Jellyfin gradient + one control row, IINA 67 px card all read as a single surface. When YouTube Delhi splits every function into a capsule it becomes harder to scan — the lesson is to group, not to fragment.
7. **Compact mode is a real mode.** IINA minimal (separate capsules), mpv `slimbottombar` (25 px, title/play only), VLC 4 minimal (no controls), and Windows Media Player's title/controls auto-fade together. Design the compact state at the same time as the full state.

---

## 4. Fifteen concrete moves for a futuristic, compact player

Each move is implementation-ready and cites its evidence.

1. **Build a floating control dock, not a full-width strip.** Center a card `min(1180px, calc(100vw - 36px))`, `bottom: 16–18px`, radius **26–30 px**, `background: rgba(12,8,24,.72)` (or neutral `rgba(10,10,14,.66)` over video), `backdrop-filter: blur(16–24px) saturate(1.2)`, 1 px light border `rgba(255,255,255,.14)`, `box-shadow: 0 20px 50px rgba(0,0,0,.45), inset 0 1px 0 rgba(255,255,255,.16)`. Pattern: Jellyfin OceanFin dock, IINA floating card, VLC 4 floating layout. — [OceanFin CSS](https://gist.github.com/HBIDamian/74a333f776c1ed6aedfb9dd4e91705b2), [IINA OSCFloatingView.swift](https://github.com/iina/iina/blob/develop/iina/OSCFloatingView.swift), [VLC PlayerView.qml](https://github.com/videolan/vlc/blob/master/modules/gui/qt/player/qml/PlayerView.qml)
2. **Put the time row above the timeline, with elapsed/remaining at the two ends.** 12–13 px semibold, `font-variant-numeric: tabular-nums`, fixed min-width columns; rail directly underneath. This is the exact Windows 11 Media Player/Mewzy/VLC 4-overlay pattern. — [PCMag Windows 11 Media Player screenshots](https://au.pcmag.com/old-media-streaming-software/93059/windows-11s-new-media-player-brings-big-improvements-to-audio-and-video), [VLC 4 ControlBar.qml](https://github.com/videolan/vlc/blob/master/modules/gui/qt/player/qml/ControlBar.qml)
3. **Use a 4 px rail that grows to 6–7 px on hover, with a 28–32 px invisible hit target and a hidden 12 px thumb.** Track `rgba(255,255,255,.14)`; buffer `rgba(255,255,255,.22)`; fill gradient or accent; 12 px white thumb with 3 px colored ring fades/scales in 150 ms. Cite YouTube Delhi (`scaleY(.667)`→1, 12 px scrubber ×1.67), VLC 4 (4→7.2 dp, 12→17.3 dp handle), Plex (24 px hit, 4 px rail, 12 px thumb), Jellyfin theme (6→8 px, 14 px thumb). — [YouTube live CSS](https://www.youtube.com/s/player/32ecd6ef/www-player.css), [VLC SliderBar.qml](https://github.com/videolan/vlc/blob/master/modules/gui/qt/player/qml/SliderBar.qml), [Plex CSS](https://app.plex.tv/desktop/main-8792-0fadf59092c873ab638b-plex-4.163.0-8246fd2.css)
4. **Make play/pause the only saturated object: 56–64 px circle, 24 px glyph, 10 px inner gap.** Give it either a soft ambient glow (`0 10px 28px accent/.45`, `0 0 32px accent/.3`) or a thin gradient ring (Windows 11 orange→magenta→violet; VLC 4 orange ring). Everything else stays white/neutral; hover scales 1.04–1.06, active .95. — [VLC PlayButton.qml](https://github.com/videolan/vlc/blob/master/modules/gui/qt/player/qml/controlbarcontrols/PlayButton.qml), [Windows 11 Media Player screenshots](https://au.pcmag.com/old-media-streaming-software/93059/windows-11s-new-media-player-brings-big-improvements-to-audio-and-video), [Spotify play button tokens](https://brands.nickharty.com/designs/spotify/DESIGN.md)
5. **Use 20–24 px line icons inside 40–48 px hit targets with 8–12 px gaps, grouped in capsules.** Don’t drop below 20 px glyphs on desktop; don’t make every button a separate floating pill like YouTube Delhi — group secondary actions into one trailing capsule (YouTube right capsule 48 px high, radius 28; Plex 30 px buttons; IINA 24 px controls; VLC 4 24 dp icons). — [YouTube live CSS](https://www.youtube.com/s/player/32ecd6ef/www-player.css), [Plex CSS](https://app.plex.tv/desktop/main-8792-0fadf59092c873ab638b-plex-4.163.0-8246fd2.css), [IINA OSCView.swift](https://github.com/iina/iina/blob/develop/iina/OSCView.swift)
6. **Implement asymmetric auto-hide: ~120–150 ms show, 200–250 ms hide, 2.5–3 s idle.** Use `cubic-bezier(.2,0,0,1)` for show and `cubic-bezier(.4,0,1,1)` for hide; hide cursor with the chrome; cancel on pause, hover, drag, focus, or open menu. Sources: YouTube 250/100 ms, VLC 4 200 ms/1 s, IINA 250 ms/2.5 s, mpv 200 ms/500 ms. — [YouTube base.js](https://www.youtube.com/s/player/32ecd6ef/player_es6_tcl.vflset/en_US/base.js), [VLC FadeControllerStateGroup.qml](https://github.com/videolan/vlc/blob/master/modules/gui/qt/util/qml/FadeControllerStateGroup.qml), [IINA MainWindowController.swift](https://github.com/iina/iina/blob/develop/iina/MainWindowController.swift), [mpv osc.rst](https://github.com/mpv-player/mpv/blob/master/DOCS/man/osc.rst)
7. **Prefer 30%-black frosted capsules or a short gradient over a full-screen black wall.** If using glass: `rgba(0,0,0,.30)` + `blur(16px)` + 1 px inner top highlight, hover `rgba(255,255,255,.10)`, active `.20`. If using a gradient: keep the visible fade ≤ ~100–120 px, e.g. legacy YouTube's 98 px 0→67% or VLC 4's 0→.7→.9 bottom stops. — [YouTube live CSS](https://www.youtube.com/s/player/32ecd6ef/www-player.css), [VLC PlayerView.qml](https://github.com/videolan/vlc/blob/master/modules/gui/qt/player/qml/PlayerView.qml), [Jellyfin videoosd.scss](https://github.com/jellyfin/jellyfin-web/blob/master/src/styles/videoosd.scss)
8. **Make time labels click-to-toggle elapsed/remaining and never resize.** Reserve `min-width: 6ch` (or 58–64 px), right-align the right label, use tabular digits; format `m:ss` under 1 h and `h:mm:ss` over. Place the toggle target on the label itself (VLC 4, IINA, YouTube, mpv) and give it a 32 px hit height. — [VLC 4 ControlBar.qml](https://github.com/videolan/vlc/blob/master/modules/gui/qt/player/qml/ControlBar.qml), [IINA OSCView.swift](https://github.com/iina/iina/blob/develop/iina/OSCView.swift), [YouTube Delhi CSS](https://www.youtube.com/s/player/32ecd6ef/www-player.css)
9. **Add a transient top-center HUD for volume/brightness/speed/seek feedback.** A 260–300 px glass pill, top 24–64 px, auto-hides in 1.2–1.5 s: icon 20 px, 4–6 px bar with 40–60% fill, optional `Volume: 120%` text 12 px. IINA's OSD (1 s timeout, 0.5 s animation), Jellyfin `.iconOsd` (300 px pill, top 68 px, blur 16, accent icon glow), VLC's OSD messages. — [IINA Preference.swift](https://github.com/iina/iina/blob/develop/iina/Preference.swift), [Jellyfin OceanFin `.iconOsd`](https://gist.github.com/HBIDamian/74a333f776c1ed6aedfb9dd4e91705b2), [Apple TV Controls overview](https://support.apple.com/guide/tv/control-video-playback-atvb7944597f/tvos)
10. **Turn the slider into an info surface: hover thumbnail, chapter ticks, and a compact time bubble.** Put a 160–240 px preview above the cursor (never cover the rail), show `time · chapter title` in a 24–28 px dark bubble, reveal chapter ticks only on hover, snap within ~8 px of a chapter start. Cite Plex preview (60/90 px thumbs, 23 px black tooltip, radius 4), YouTube chapter bubbles, VLC 4 frame previews/chapters. — [Plex CSS](https://app.plex.tv/desktop/main-8792-0fadf59092c873ab638b-plex-4.163.0-8246fd2.css), [VLC redesign player docs](https://github-wiki-see.page/m/KuchiSofts/vlc-redesign/wiki/The-Player), [YouTube live CSS](https://www.youtube.com/s/player/32ecd6ef/www-player.css)
11. **Derive one accent gradient from the current artwork and keep it to ≤10% of the chrome.** Use a 90–135° two/three-stop gradient from the cover's dominant color to its secondary hue, saturate 1.2; apply only to seek fill, play glow/ring, and active toggles. Mewzy's pink→purple and Windows 11's orange→magenta→violet ring both prove a single gradient focal point reads as “premium” without coloring the whole UI. — [Mewzy brief/reconstruction](#212-mewzy--design-reconstruction-from-the-description--r), [Windows 11 Media Player screenshots](https://au.pcmag.com/old-media-streaming-software/93059/windows-11s-new-media-player-brings-big-improvements-to-audio-and-video), [Spotify now-playing color guidance](https://medium.com/spotify-design/better-in-black-rethinking-our-most-important-buttons-fec71d48a190)
12. **Design a true compact/minimal state: one 56–64 px bar or separate capsules.** At narrow widths or on toggle, collapse to `play + title (optional) + hairline progress + expand`, 56–64 px high, draggable; IINA minimal uses 64 px play, 48 px arrows, 24 px-radius progress capsule, hides toolbar under 280 px height and progress under 180 px; mpv `slimbottombar` is 25 px high; VLC 4 minimal hides controls entirely. — [IINA OSCMinimalView.swift](https://github.com/iina/iina/blob/develop/iina/OSCMinimalView.swift), [mpv osc.rst](https://github.com/mpv-player/mpv/blob/master/DOCS/man/osc.rst), [VLC 4 MinimalView.qml](https://github.com/videolan/vlc/blob/master/modules/gui/qt/player/qml/MinimalView.qml)
13. **Use micro-interactions with short, physical easing, and honor reduced motion.** Hover tint 150–200 ms `cubic-bezier(.05,0,0,1)` or `(.2,.8,.2,1)`; press 160 ms scale .95–.97; thumb 150 ms opacity/scale; play glow breathe 2.4–2.6 s ease-in-out (Mewzy); focus ring 2 px white/accent with 2 px offset; disable pulses/transforms under `prefers-reduced-motion`. — [YouTube Delhi CSS](https://www.youtube.com/s/player/32ecd6ef/www-player.css), [VLC 4 PlayButton.qml](https://github.com/videolan/vlc/blob/master/modules/gui/qt/player/qml/controlbarcontrols/PlayButton.qml), [IINA TranslucentView.swift](https://github.com/iina/iina/blob/develop/iina/TranslucentView.swift), [Spotify DESIGN.md](https://brands.nickharty.com/designs/spotify/DESIGN.md)
14. **Overflow by priority, not by squeezing everything.** Use a 3-zone grid with fixed left/right and flexible center; drop shuffle/repeat first, then queue/extras, then volume slider (keep mute), and hide secondary clusters below ~900 px (Jellyfin breakpoints 30/43/50/75em; IINA visibility priorities; VLC 4 detach order; YouTube xsmall mode hides prev/next). — [Jellyfin videoosd.scss](https://github.com/jellyfin/jellyfin-web/blob/master/src/styles/videoosd.scss), [IINA OSCBottomView.swift](https://github.com/iina/iina/blob/develop/iina/OSCBottomView.swift), [YouTube Delhi CSS](https://www.youtube.com/s/player/32ecd6ef/www-player.css)
15. **Adopt the “times above, line between, controls below” composition as the house layout.** For a 1280 px desktop window: floating dock max 1180 px, bottom 18 px, height 92–96 px, radius 28 px; row 1 = 12 px time labels at the two ends with the 4 px rail between them (under the labels, full width); row 2 = title/art left, transport center, volume/utilities right; glowing 56–64 px play; 9% volume shown as icon + 64 px rail + numeric pill. This merges the Windows 11 Media Player band, Mewzy, and IINA's compact glass card into one futuristic, compact signature. — [Windows 11 Media Player screenshots](https://au.pcmag.com/old-media-streaming-software/93059/windows-11s-new-media-player-brings-big-improvements-to-audio-and-video), [Mewzy reconstruction](#212-mewzy--design-reconstruction-from-the-description--r), [IINA OSCFloatingView.swift](https://github.com/iina/iina/blob/develop/iina/OSCFloatingView.swift), [VLC 4 ControlBar.qml](https://github.com/videolan/vlc/blob/master/modules/gui/qt/player/qml/ControlBar.qml)

---

## 5. Source index

**YouTube desktop**
- Live player CSS: https://www.youtube.com/s/player/32ecd6ef/www-player.css
- Live player JS: https://www.youtube.com/s/player/32ecd6ef/player_es6_tcl.vflset/en_US/base.js
- https://www.notebookcheck.net/YouTube-s-controversial-video-player-redesign-is-popping-up-again-and-honestly-it-doesn-t-look-half-bad.1108496.0.html
- https://www.androidpolice.com/new-youtube-web-ui/
- https://www.howtogeek.com/youtube-testing-new-video-ui/
- https://greasyfork.org/en/scripts/571846-standard-youtube-player/code
- https://gist.github.com/MuffinTastic/b0ff714320fc15a8b477628f60c4cea7
- https://userstyles.world/style/25520

**VLC 3 / VLC 4**
- https://github.com/videolan/vlc/blob/3.0.x/modules/gui/qt/components/controller.cpp
- https://github.com/videolan/vlc/blob/3.0.x/modules/gui/qt/components/controller.hpp
- https://github.com/videolan/vlc/blob/3.0.x/modules/gui/qt/main_interface.cpp
- https://laviedegeorge.videolan.me/vlc-user/3.0/en/gettingstarted/interface/index.html
- https://github.com/videolan/vlc/blob/master/modules/gui/qt/player/qml/PlayerView.qml
- https://github.com/videolan/vlc/blob/master/modules/gui/qt/player/qml/ControlBar.qml
- https://github.com/videolan/vlc/blob/master/modules/gui/qt/player/qml/SliderBar.qml
- https://github.com/videolan/vlc/blob/master/modules/gui/qt/player/qml/MinimalView.qml
- https://github.com/videolan/vlc/blob/master/modules/gui/qt/player/qml/controlbarcontrols/PlayButton.qml
- https://github.com/videolan/vlc/blob/master/modules/gui/qt/util/qml/FadeControllerStateGroup.qml
- https://github.com/videolan/vlc/blob/master/modules/gui/qt/style/qml/VLCStyle.qml
- https://github.com/videolan/vlc/blob/master/modules/gui/qt/dialogs/toolbar/controlbar_profile_model.cpp
- https://github-wiki-see.page/m/KuchiSofts/vlc-redesign/wiki/The-Player

**mpv**
- https://github.com/mpv-player/mpv/blob/master/player/lua/osc.lua
- https://github.com/mpv-player/mpv/blob/master/DOCS/man/osc.rst
- https://rksvc.github.io/mpv-manual/on-screen-controller/

**IINA**
- https://github.com/iina/iina/blob/develop/iina/OSCFloatingView.swift
- https://github.com/iina/iina/blob/develop/iina/OSCBottomView.swift
- https://github.com/iina/iina/blob/develop/iina/OSCMinimalView.swift
- https://github.com/iina/iina/blob/develop/iina/OSCView.swift
- https://github.com/iina/iina/blob/develop/iina/PlaySliderCell.swift
- https://github.com/iina/iina/blob/develop/iina/TranslucentView.swift
- https://github.com/iina/iina/blob/develop/iina/MainWindowController.swift
- https://iina.io/blog/150-release/
- https://github.com/iina/iina/discussions/5988

**Plex**
- https://app.plex.tv/desktop/main-8792-0fadf59092c873ab638b-plex-4.163.0-8246fd2.css
- https://app.plex.tv/desktop/js/main-8792-0fadf59092c873ab638b-plex-4.163.0-8246fd2.js
- https://support.plex.tv/articles/200392226-plex-web-app-player/
- https://forums.plex.tv/t/what-happened-to-the-player-bar-ui-missing-skip-etc/937849
- https://forums.plex.tv/t/automatically-hide-player-controls/229654

**Jellyfin**
- https://github.com/jellyfin/jellyfin-web/blob/master/src/styles/videoosd.scss
- https://github.com/jellyfin/jellyfin-web/pull/1825
- https://gist.github.com/HBIDamian/74a333f776c1ed6aedfb9dd4e91705b2
- https://forum.jellyfin.org/t-progress-bar-when-controls-hidden

**Netflix**
- https://netflixtechblog.com/modernizing-the-web-playback-ui-1ad2f184a5a0
- https://uxplanet.org/next-episode-the-design-patterns-and-flows-of-netflix-592b63741f89
- https://www.webdesignhot.com/design.md/netflix/
- https://www.techspot.com/news/48628-netflix-revamps-web-based-video-player-with-new-look-features.html

**Spotify**
- https://brands.nickharty.com/designs/spotify/DESIGN.md
- https://www.webdesignhot.com/design.md/spotify/
- https://medium.com/spotify-design/better-in-black-rethinking-our-most-important-buttons-fec71d48a190
- https://denisstritar.com/skills/stageshow/examples/spotify/spotify-css/
- https://www.shadcn.io/design/spotify

**Apple TV**
- https://developer.apple.com/videos/play/wwdc2021/10191/
- https://developer.apple.com/videos/play/wwdc2022/10147/
- https://developer.apple.com/documentation/avkit/customizing-the-tvos-playback-experience
- https://support.apple.com/guide/tv/control-video-playback-atvb7944597f/tvos
- https://9to5mac.com/2021/07/02/tvos-15-introduces-redesigned-video-player-for-apple-tv-app/
- https://www.flatpanelshd.com/news.php?id=1632121915&subaction=showfull

**Windows Media Player / Windows 11 Media Player**
- https://au.pcmag.com/old-media-streaming-software/93059/windows-11s-new-media-player-brings-big-improvements-to-audio-and-video
- https://www.howtogeek.com/reasons-to-use-windows-11-media-player/
- https://www.howtogeek.com/9558/always-show-playback-controls-in-now-playing-mode-on-wmp-12/
- https://www.digitalcitizen.life/how-play-music-windows-media-player-12/
- https://learn.microsoft.com/en-us/windows/apps/design/controls/media-playback

**Mewzy**
- No public design source found. All Mewzy values are a reconstruction from the supplied description and are labeled [R] in this document.
