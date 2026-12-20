# Design Research: Dark Themes, Typography, and Layout

**Project:** Windows video player (working title; the final app name is still open)  
**Date:** 2026-12-19  
**Scope:** five dark palettes, radius and type recommendations, the player / tracks / home layout, and a UI-pattern study of YouTube, mpv, IINA, PotPlayer, and Spotify.  
**Constraints:** accent must not be VLC orange or blue; Windows desktop; English + Ukrainian UI; no clutter, no social or discovery features.

## 1. Decision Summary

- **Default palette:** *Mint Condition* (`#0E1110` background, `#3DDC97` accent). Four alternatives cover rose, violet, lime, and yellow-gold; none is blue or VLC orange.
- **Corner radius:** **12 px** base. 8 px for small controls, 12 px for cards / menus / the video stage, 16 px for drawers and dialogs, full pill or circle for the play button, icon buttons, chips, and sliders.
- **Font:** **Segoe UI** (Segoe UI Variable first on Windows 11, automatic fallback to Segoe UI on Windows 10). It ships with Windows and covers Latin and Cyrillic, including Ukrainian `Є`, `І`, `Ї`, `Ґ`.
- **Player chrome:** fixed 56 px top bar (back arrow + logo + window controls); filename as an overlay at the top-left of the video; a 112 px bottom overlay band (24 px seekbar hit row + 72 px three-zone control row + padding) whose transport is geometrically centered.
- **Tracks panel:** right-side drawer with three real columns — **Subtitle | Audio | Video** — each with its own list and check mark.
- **Home:** visible **Open File / Open Folder** actions, a **Continue Watching** rail with real remaining time, and a library grouped by first letter using locale-aware sorting (Latin A–Z and Ukrainian А–Я both work).

---

## 2. Five Dark Palettes

All five are dark-first. `accent` is for functional UI only; `ink` is the extra supporting token for glyphs drawn *on* an accent fill (the play icon, check marks inside a filled chip, text on the primary button). The requested eight tokens are in the main columns.

| Theme | Background | Surface | Elevated | Accent | Text | Muted | Hover | Vibe (one line) |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| **Mint Condition** | `#0E1110` | `#161B19` | `#1F2623` | `#3DDC97` | `#F2F7F4` | `#9BA8A2` | `#27312D` | Calm, cinema-dark graphite with a fresh mint pulse. |
| **Rosewood Noir** | `#120E11` | `#1B1519` | `#261D23` | `#FF5C8A` | `#FAF2F5` | `#B3A3AA` | `#30232B` | Warm plum-black theater with a confident rose spotlight. |
| **Ultraviolet** | `#100D18` | `#191424` | `#241D33` | `#B794FF` | `#F5F1FF` | `#ADA3C2` | `#2E2541` | Moody midnight-violet with a soft neon afterglow. |
| **Citron Cut** | `#0E100C` | `#171B13` | `#22281B` | `#D6F25A` | `#F5F8EC` | `#A4AD92` | `#2C3422` | Editorial obsidian with an electric lime highlighter. |
| **Gilded Olive** | `#12100C` | `#1B1812` | `#27221A` | `#F2C14E` | `#FAF6EC` | `#B5AB96` | `#322B20` | Lamp-lit archive with a soft cinema-gold accent. |

> **Color guardrails.** None of the accents is blue. *Gilded Olive* is yellow-gold (`#F2C14E`, hue ≈ 42°), deliberately far from the orange of VLC's cone and brand accent. Keep error/destructive states on a separate semantic red; never reuse red or the accent for large decorative backgrounds.

### Supporting “ink on accent” token and contrast check

| Theme | Ink on accent | Text / Background | Muted / Elevated (weakest muted pairing) | Accent / Background | Ink / Accent |
| --- | --- | --- | --- | --- | --- |
| Mint Condition | `#08130E` | 17.52 : 1 | 6.26 : 1 | 10.74 : 1 | 10.71 : 1 |
| Rosewood Noir | `#1B0710` | 17.40 : 1 | 6.81 : 1 | 6.52 : 1 | 6.59 : 1 |
| Ultraviolet | `#130B24` | 17.30 : 1 | 6.77 : 1 | 7.96 : 1 | 7.90 : 1 |
| Citron Cut | `#121605` | 17.78 : 1 | 6.47 : 1 | 15.22 : 1 | 14.62 : 1 |
| Gilded Olive | `#1A1304` | 17.61 : 1 | 6.94 : 1 | 11.32 : 1 | 10.99 : 1 |

Ratios use WCAG 2.x relative luminance. Every theme passes AA and AAA for normal text in all tested pairings. The play glyph on the accent button must use `ink`, never white — this is also the accessibility lesson from Spotify Design's play-button work ([source](https://medium.com/spotify-design/better-in-black-rethinking-our-most-important-buttons-fec71d48a190)). The focus ring is 2 px `accent` with a 2 px `background` gap; accent-to-background contrast is at least 6.5 : 1.

### Token roles

| Token | Use |
| --- | --- |
| `background` | App canvas, Home page, empty space around cards, letter headers, the dark base behind the stage. |
| `surface` | Top bar (windowed), Home cards, Tracks drawer, context menus, popovers, Continue Watching cards. |
| `elevated` | Selected track row, dialogs, nested panels, thumbnail placeholder, hovered card lift, secondary buttons. |
| `accent` | Play-button fill, seekbar played range, active check mark, selected tab indicator, Continue Watching progress fill, focus ring, primary “Open File” button on Home. Never body text, never decorative wallpaper, never large panels. |
| `text` | Primary text and primary icons on `background` / `surface` / `elevated`. |
| `muted` | Metadata, inactive toolbar icons, secondary labels, inactive tab text, timestamps. Not for disabled body copy alone; disabled uses `muted` at 45 % opacity. |
| `hover` | Hover background for ghost buttons, icon buttons, list rows, and card surfaces; also hairline dividers at 60 % opacity. |
| `ink` (support) | Glyph on an `accent` fill: play/pause icon, check mark in a filled chip, text on the primary CTA. |

### Default theme tokens

```css
:root[data-theme="mint"] {
  --bg: #0E1110;
  --surface: #161B19;
  --elevated: #1F2623;
  --accent: #3DDC97;
  --text: #F2F7F4;
  --muted: #9BA8A2;
  --hover: #27312D;
  --ink: #08130E;

  --radius-sm: 8px;    /* inputs, tooltips, small controls */
  --radius-md: 12px;   /* base: cards, menus, video stage, toasts */
  --radius-lg: 16px;   /* Tracks drawer, dialogs */
  --radius-pill: 999px;
  --font-ui: "Segoe UI Variable Text", "Segoe UI", system-ui, sans-serif;
  --font-display: "Segoe UI Variable Display", "Segoe UI", system-ui, sans-serif;
}
```

For the video-stage overlays, do **not** place palette surfaces over moving footage. Use neutral scrims so any video and any of the five palettes stay readable:

```css
--scrim-top: linear-gradient(180deg, rgba(0,0,0,.72) 0%, rgba(0,0,0,0) 100%);
--scrim-bottom: linear-gradient(0deg, rgba(0,0,0,.90) 0%, rgba(0,0,0,.58) 48%, rgba(0,0,0,0) 100%);
--on-video-text: #FFFFFF;
--on-video-muted: rgba(255,255,255,.78);
```

The theme picker in Settings shows five miniature player previews (side by side or in a 2-column grid), applies a selection live, and persists it. The app stays dark; it does not switch to a light theme when Windows is in light mode.

---

## 3. Corner Radius and Typography

### Radius scale

| Element | Radius |
| --- | --- |
| Inputs, tooltips, small buttons, menu rows, badges with labels | 8 px |
| **Base:** Home cards, thumbnails, context menus, toasts, thumbnails inside Continue Watching, windowed video stage | **12 px** |
| Tracks drawer, dialogs, fullscreen sheets, large popovers | 16 px |
| Chips, speed pill, slider tracks, progress bars, scrollbar thumbs | 999 px |
| Big round play button, icon buttons, avatar, radio/check targets | 50 % (circle) |

Rationale: 12 px reads as modern Windows without turning every surface into a bubble; 16 px is reserved for large floating surfaces. Nothing is a sharp rectangle except fullscreen video at the physical screen edge and 1 px dividers. The play button and progress bars borrow the “circle + pill” geometry Spotify uses for playback ([analysis](https://opendesignmd.com/designs/spotify)).

### Font

**Primary:** `Segoe UI` — Microsoft's screen UI face, included with Windows, designed for labels, captions, and subtitles. Microsoft documents support for Latin, Greek, and **Cyrillic** (code page 1251, script tag `Cyrl`) ([Microsoft Learn](https://learn.microsoft.com/en-us/typography/font-list/segoe-ui)). On Windows 11 use `Segoe UI Variable Text` / `Segoe UI Variable Display` first; fall back to `Segoe UI` on Windows 10. Do not bundle Segoe UI files with the installer unless the font license is explicitly cleared; calling the installed family is enough.

Test strings for QA: `Їжак і ґанок`, `Єдність`, `Історія`, `ПЛЕЙЛИСТ`, `Швидкість 1,5×`, `Назва фільму (2024)`, plus long Latin and Cyrillic filenames at 125 % and 150 % display scaling.

| Role | Font / weight | Size / line-height | Notes |
| --- | --- | --- | --- |
| Home hero / section | Segoe UI Variable Display, 700 | 24 / 32 px | “Continue Watching”, “Library” |
| File title over video | Segoe UI Variable Display, 600 | 20 / 26 px | 2-line clamp; full name on hover/Media information |
| Panel title | Segoe UI Variable Display, 600 | 18 / 26 px | “Tracks”, dialog titles |
| Body / track label | Segoe UI Variable Text, 400–600 | 14 / 20 px | Default UI text |
| Button / tab label | Segoe UI Variable Text, 600 | 13 / 18 px | No uppercase but Home tabs and section labels may use 12 px caps |
| Metadata / caption | Segoe UI Variable Text, 400 | 12 / 16 px | Muted; year, duration, codec, remaining time |
| Timecode | Segoe UI Variable Text, 600 | 13 / 16 px | **Tabular numerals**, fixed min-width so digits never jitter |
| Tooltip | Segoe UI Variable Text, 600 | 12 / 16 px | Shows name + shortcut, e.g. “Full screen (F)” |

Use `font-variant-numeric: tabular-nums` on elapsed/total/remaining time and volume percentages. Body text never goes below 12 px; timecodes never below 13 px. Long titles wrap to two lines or truncate with a pixel-measured ellipsis — never a fixed character count (see Avoid #4).

---

## 4. Layout Specification

### 4.1 Window shell and overlay behavior

| Property | Value |
| --- | --- |
| Default player window | 1280 × 720 DIP (16:9); remember size, position, maximized state |
| Minimum player window | 800 × 500 DIP |
| Default Home window | 1200 × 760 DIP; minimum 900 × 600 |
| Spacing grid | 4 px base; use 8 / 12 / 16 / 24 / 32 px |
| DPI | Per-monitor DPI aware; all metrics in DIPs; primary hit targets are at least 40 × 40 DIP (the alphabet index rail is the one compact secondary index, 32 px wide, with type-to-jump and list scrolling as alternatives) |
| Bottom overlay band | 112 px total: 8 px top padding + 24 px seekbar hit row + 8 px gap + 72 px control row |
| Windowed player | Top bar fixed; video stage inset 8 px left/right/bottom with 12 px radius, black behind it |
| Fullscreen player | No gutters or radius; all chrome and the pointer auto-hide during idle playback; `Esc` leaves fullscreen and restores the real windowed size |
| Controls state | `overlay` layer = top bar (fullscreen only), title block, scrims, seekbar, control row. It fades in on pointer movement, keyboard focus, pause, panel open, or track change |
| Auto-hide | While playing, hide overlay 2.5 s after the pointer stops outside the controls; 200 ms fade; never hide while paused, dragging, hovering a control, or while a menu / Tracks drawer is open |
| Pointer | Hide the cursor after 2 s of playback idle; restore on movement |

**Overlay z-order (bottom → top):** video → subtitles → top/bottom scrims → title block → seekbar and control row → Tracks/Playqueue drawer → context menus and popovers → tooltips/toasts.

### 4.2 Player view: top bar, title, stage

```text
┌──────────────────────────────────────────────────────────────────────┐
│  ←   [logo]              drag region                    ─   □   ×    │  56 px, fixed
├──────────────────────────────────────────────────────────────────────┤
│  FILENAME.mkv · 2024 · 1 h 52 min              ┌──────────────────┐  │  title over video
│                                                 │ Tracks drawer    │  │  (3 columns)
│                  VIDEO STAGE                    │ Sub │ Aud │ Vid │  │
│               letterboxed, 12 px radius         └──────────────────┘  │
│                                                                      │
│  ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━●──────────────────────  │  seekbar
│  00:42  [Bookmark] [Queue] [Tracks] [1×]   [«10] [◀] (▶) [▶] [10»]   🔊 ──────  [Snap] [⛶]  01:58 │
└──────────────────────────────────────────────────────────────────────┘  72 px control row
```

#### Top bar (56 px)

- **Background:** `surface` in windowed mode; transparent over the top scrim in fullscreen. Bottom hairline is `hover` at 60 % opacity.
- **Left (16 px padding):** back arrow icon button, 40 × 40, 20 px icon; 8 px gap; logo mark 28 × 28, rounded 8 px, in `accent` / `ink` or a neutral mark. Wordmark appears on Home, not in the player top bar.
- **Back behavior:** returns to Home and restores the previous scroll position, active tab, and focused media item. It is never a browser-like history stack.
- **Center:** empty drag region; double-click toggles maximize, except on interactive children.
- **Right:** native Windows caption buttons (minimize, maximize/restore, close), each 46 × 32; close hover uses semantic red. Respect Windows Snap Layouts on hover of maximize. In fullscreen, caption buttons are hidden; the back arrow and logo appear only when the overlay is revealed.
- **Stability:** top bar height and content positions never change when the Tracks drawer opens or when the filename changes. This directly avoids the title-bar jumping described in IINA's UX audit ([source](https://github.com/iina/iina/issues/6540)).

#### File title over the video

- Placed on the **video stage**, not in the top bar: `top: 16 px` below the top bar (72 px from the window top), `left: 24 px` (32 px on wide windows), `max-width: min(60%, 720px)`.
- Line 1: filename without extension, 20 / 26 px, weight 600, `on-video-text`, 2-line clamp, pixel-width ellipsis when clamped; full filename is available by tooltip and in Media information. Line 2: metadata (`2024 · 1 h 52 min · 1080p · MKV`), 12 / 16 px, `on-video-muted`; hide line 2 below 960 px width.
- Sits on `--scrim-top` with `text-shadow: 0 1px 3px rgba(0,0,0,.8)`. In windowed mode it fades with the overlay after the idle delay; while paused it stays visible. In fullscreen it appears with the overlay.
- **Drawer coordination:** at ≥ 1040 px, opening the Tracks drawer shrinks the title block's `max-width` so it ends 16 px before the drawer's left edge (no overlap, no reflow of the top bar). Below 1040 px the full-width tabbed fallback drawer has an opaque `surface` background and covers the title block while open; the title returns when the drawer closes.
- On narrow windows the metadata line drops first; the title truncates at two lines rather than colliding with the controls.

#### Video stage and subtitles

- The stage fills the window behind the top bar; video is letterboxed (`contain`) on pure `#000` with no colored ambient glow. In windowed mode the stage wrapper is inset 8 px and clipped to 12 px; in fullscreen it fills the screen with 0 radius.
- Subtitles are centered horizontally on the stage. When the bottom overlay is visible, the subtitle baseline clears the overlay by at least 128 px; when hidden it drops to a 48 px safe margin. The player must keep subtitles clear of the seekbar and control row.

### 4.3 Seekbar and bottom control row

#### Seekbar

- Full-width row above the control row, side padding 24 px. **Hit target height 24 px**; visual track 4 px, growing to 8 px on hover/drag (pill radius).
- Track layers: unplayed `rgba(255,255,255,.22)`, buffered `rgba(255,255,255,.42)`, played `accent`. A 14 px handle appears on hover, drag, or keyboard focus.
- Chapter boundaries are 2 × 8 px ticks; clicking a tick seeks to the chapter start. Click / drag seeks; keyboard focus enables arrows (±5 s), Home / End, and 0–9 jumps.
- **Hover preview:** after 120 ms hovering the timeline, show a 160 × 90 px thumbnail (8 px radius) above the pointer with a timestamp bubble and chapter title, clamped inside the window. Once shown, moving along the bar updates it without re-delaying; leaving fades it after 150 ms. This follows mpv's OSC preview API and IINA's chapter-label-on-slider pattern ([mpv docs](https://github.com/mpv-player/mpv/blob/master/DOCS/man/osc.rst), [IINA 1.5 notes](https://www.iina.io/release-note/1.5.0.html)).

#### Bottom control row (72 px)

Use a three-zone CSS grid so the transport is centered relative to the window, not relative to the two side clusters:

```css
.control-row {
  display: grid;
  grid-template-columns: 1fr auto 1fr;
  align-items: center;
  column-gap: 16px;
  height: 72px;
  padding: 0 24px;
}
.control-row__left  { justify-self: start; display: flex; align-items: center; gap: 4px; }
.control-row__center{ justify-self: center; display: flex; align-items: center; gap: 8px; }
.control-row__right { justify-self: end; display: flex; align-items: center; gap: 4px; }
```

| Zone | Contents, in order | Sizes / behavior |
| --- | --- | --- |
| **Left** | Elapsed time → Bookmark → Playqueue → Tracks (sliders) → Speed | Elapsed button ≈ 60 px, 13 px semibold, tabular; icon buttons 40 × 40 with 20 px icons; speed is a pill `1×` (min-width 48 px, 32 px tall). |
| **Center** | Skip back 10 s → Previous → **Play / Pause** → Next → Skip forward 10 s | Four 40 × 40 icon buttons; play/pause is a **64 px circle**, `accent` fill, `ink` icon, hover lifts to 68 px (no glow), pressed scales to 0.96. Play triangle is optically shifted 1–2 px right. Previous/Next disable at 0.38 opacity when the queue has only one item. |
| **Right** | Volume icon + slider → Snapshot → Fullscreen → Total / remaining time | Volume icon 40 × 40, slider 96 px (72 px on narrow windows), 4 px track. Snapshot and fullscreen 40 × 40. Right timestamp min-width 68 px, 13 px semibold, tabular. |

**Left-side details**

- **Comment icon — intentionally omitted in v1.** A local player has no comment thread, and a speech-bubble icon reads as subtitles/captions. If timestamped notes are added later, insert a Comment/Notes icon between Bookmark and Playqueue and store notes locally per file and timecode.
- **Bookmark:** toggles a bookmark at the current time; active state fills the icon with `accent`; tooltip “Bookmark (B)”. Existing bookmarks appear as small diamond markers on the seekbar; right-click or long-press opens “Remove bookmark” / “Bookmarks list”.
- **Playqueue:** list icon toggles the right-side Playqueue drawer (mutually exclusive with Tracks). Active state uses `accent`.
- **Tracks:** sliders icon toggles the Tracks drawer (`T`). Active state uses `accent`; the same icon closes it.
- **Speed pill:** shows current rate (`1×`, `1.25×`, `1.5×`, `2×`). Opens a 168 px menu with radio check marks: `0.25×, 0.5×, 0.75×, 1×, 1.25×, 1.5×, 1.75×, 2×`, then a divider and `3×, 4×, 5×`. `[` / `]` step to the previous/next preset. The pill turns `accent` text when speed ≠ 1× so an altered speed is always noticeable.

**Transport details**

- Play/Pause toggles on click, `Space`, or `K`; the icon swaps immediately even while the engine is still starting.
- Skip back / forward seek 10 s (configurable 5/10/15/20/30/60/120 s in Settings). Previous / Next move through the queue (`Shift+P` / `Shift+N`). If the current file is the first item in the queue, Previous restarts it from 0:00; if the queue has only one item, Previous and Next are visibly disabled rather than silently doing nothing.
- Double-click on the video toggles fullscreen; single click on the video toggles play/pause. Pointer movement only reveals the overlay; it never changes playback state.

**Right-side details**

- **Volume:** click the speaker icon to mute/unmute (`M`). Slider range 0–200 %; 100 % default with a subtle tick at 100 %; fill and handle use `text` (white), not `accent`, so the play button remains the only filled accent control. Mouse wheel over the volume icon or slider changes volume by 5 % and clamps at 0–200 %; do **not** bind wheel-seek or global wheel-volume over the whole video. While adjusting, show a pill “Volume: 100 %” in the top-right of the video (not over the slider) for 1.2 s. Above 100 %, the speaker icon gains a small “+” mark and the overlay reads “Volume: 125 %”.
- **Snapshot:** single click saves the current frame at source resolution to the configured snapshot folder and shows a toast “Snapshot saved · Open folder · Copy”. A small chevron/right-click menu offers “Save frame (original size)” and “Copy frame to clipboard”. Shortcut `S`.
- **Fullscreen:** toggles true fullscreen (`F`; `Esc` also exits). The icon reflects state. When leaving fullscreen, restore the exact prior windowed bounds, not a borderless maximized window.
- **Elapsed / total time:** elapsed sits at the far left of the control row; total sits at the far right. Clicking either timestamp toggles the right-hand readout between total (`01:58`) and remaining (`-01:16`), like the YouTube-style toggle noted in `to-do.md`; the left readout remains elapsed. Both use fixed minimum widths and tabular numerals so digits do not shift.

**Tooltips:** delayed 500 ms, 12 px, `elevated` background with 1 px `hover` border, 8 px radius; they include the shortcut: “Play (K)”, “Mute (M)”, “Fullscreen (F)”, “Tracks (T)”. Focus-visible buttons show the tooltip immediately.

### 4.4 Tracks panel (Subtitle | Audio | Video columns)

```text
┌──────────────────────────────────────────────────────────────┐
│  Tracks   FILENAME.mkv                                  [×] │  56 px header
├───────────────────┬──────────────────┬───────────────────────┤
│  SUBTITLE    3    │  AUDIO       2   │  VIDEO            1   │  column heads
├───────────────────┼──────────────────┼───────────────────────┤
│  ✓ Off            │  ✓ English 5.1   │  ✓ 1080p H.264        │
│    Українська  ✓  │    Українська    │    Off (audio only)   │
│    English (ASS)  │    Commentary    │                       │
│    + Load subtitle│                  │                       │
│  Delay  −0.5 +0.5 │                  │                       │
└───────────────────┴──────────────────┴───────────────────────┘
```

- **Placement:** right-side drawer floating over the video but **inside the control-safe area**, so it never covers the bottom control row or top bar. Windowed: `top: 64px` (8 px gap below the 56 px top bar), `right: 8px`, `bottom: 120px` (8 px gap above the 112 px bottom band), `width: clamp(560px, 46vw, 720px)`. Fullscreen: `top: 16px`, `right: 16px`, `bottom: 128px`. Radius 16 px; `surface`; 1 px border `hover` at 60 %; shadow `0 16px 48px rgba(0,0,0,.55)`.
- **Header (56 px):** title “Tracks” 18 / 26 px 600; current filename next to it in `muted`, one-line ellipsis; 40 × 40 close button at right. `Esc` closes the panel; `T` or the sliders button toggles it.
- **Three real columns:** equal `1fr` widths, 1 px vertical dividers (`hover` at 60 %), 16 px inner padding. Column header: label in 12 px 700 uppercase with 0.06 em tracking, `muted`, plus a small count pill. Each column scrolls independently; a fade at the bottom indicates more rows.
- **Track rows:** minimum 52 px tall, 10 px radius, full-column width. Two text lines: primary label 14 px 600 (`Українська`, `English 5.1`, `1080p`), secondary 12 px `muted` (`ASS · Full`, `AAC · 5.1 · Default`, `H.264 · 8-bit`). Hover background `hover`; selected background `elevated`; **check mark** at the row's right edge in `accent` — one check per column. The check moves immediately on click and selection never closes the panel. Clicking an already selected row does nothing (use the “Off” row to disable).
- **Subtitle column:** `Off`; embedded subtitle tracks; external subtitle files loaded from disk; a “Load subtitle…” button at the bottom with a 40 px height; delay stepper `−0.5 s` / `+0.5 s` with the current value shown and reset on click. Show format badges (`ASS`, `SRT`, `PGS`, `VobSub`) and `Forced` / `SDH` when known. Supports the formats PotPlayer advertises: SRT/SMI text subtitles, VobSub, Blu-ray/PGS, and ASS/SSA ([PotPlayer](https://potplayer.tv/)).
- **Audio column:** `Off (mute)` plus every audio track, labeled with language, channel layout, codec, and a `Default` badge where applicable.
- **Video column:** `Off (audio only)` plus every video track, labeled with resolution, codec, and HDR/SDR where known.
- **Empty states:** “No embedded subtitles — Load subtitle…” with the load button; “No alternate audio tracks”; “No alternate video tracks”. Never hide the column entirely, so the three-column structure stays predictable.
- **Narrow fallback:** when the player window is narrower than 1040 px, the drawer expands to `left: 16px; right: 16px` and the columns become a segmented tab bar (`Subtitle | Audio | Video`, active tab underlined in `accent`). Check marks, row content, and single-selection rules are unchanged.
- **Accessibility:** each column is a `radiogroup` with `aria-label="Subtitle tracks"` etc.; arrow keys move selection, check mark + selected state are announced (“Subtitle: Українська, ASS, selected”).
- **Never auto-open.** The drawer starts closed on every new file and on app launch; only a user action opens it. Tracks and Playqueue share the same right-side region and only one can be open at a time.

### 4.5 Home screen

```text
┌──────────────────────────────────────────────────────────────────────────┐
│ [logo] App name     Home   Video   Music          [Open File] [Open Folder]   ─ □ × │ 64 px
├──────────────────────────────────────────────────────────────────────────┤
│  Continue Watching                                             Clear      │
│  ┌───────────────┐  ┌───────────────┐  ┌───────────────┐                 │
│  │ 16:9 thumbnail│  │ 16:9 thumbnail│  │ 16:9 thumbnail│   →             │
│  │ ━━━━━━━━░░░░  │  │ ━━━░░░░░░░░░░ │  │ ━━━━━━━━░░░░  │                 │
│  └───────────────┘  └───────────────┘  └───────────────┘                 │
│  Title              Title              Title                             │
│  12 min left        4 min left         31 min left                       │
│                                                                          │
│  Library        128 items                              [List | Grid]     │
│  A ───────────────────────────────────────────────────────────────  A    │
│  [thumb] Title of the film           2024 · 1 h 52 min     ▶   ⋯    │
│  [thumb] Another film                2023 · 48 min         ▶   ⋯    │
│  B ───────────────────────────────────────────────────────────────  B    │
│  ...                                                                     │
│  А ───────────────────────────────────────────────────────────────  А    │  Cyrillic groups
│  [thumb] Назва фільму                2024 · 1 год 52 хв    ▶   ⋯    │  follow locale order
└──────────────────────────────────────────────────────────────────────────┘
```

#### Home top bar (64 px)

- **Left:** logo 28 px + wordmark (from the final app name); tabs **Home**, **Video**, **Music** (Music appears when music library is in scope). Active tab uses `text` + 2 px `accent` bottom indicator; inactive uses `muted` and hover `hover`.
- **Right:** `Open File` (accent fill, `ink` label, 36 px tall, 12 px radius) and `Open Folder` (`elevated` fill, `text` label), then native caption buttons. Both open actions are always visible on Home; drag-and-drop works anywhere on the window. No Open Disc, Browse, Discover, or network-stream entries.
- **Center:** drag region.

#### Continue Watching

- Placed first, directly under the top bar. Section header: “Continue Watching” 24 / 32 px 700, item count in `muted`, and a text button “Clear” aligned right. `Clear` removes all Continue Watching entries after a small confirmation popover; it does not delete files, recent files, or bookmarks.
- **Card rail:** horizontal scroll with `scroll-snap-type: x proximity`, 16 px gap, 32 px page side padding. Card width 280 px (256 px below 1100 px), 16:9 thumbnail (157.5 px tall) with 12 px radius, `surface` text area. Overflow chevron (40 × 40) sits at the rail's right edge when more cards exist.
- **Thumbnail layers:** generated frame at ~20 % or last position; bottom 4 px progress track `rgba(255,255,255,.22)` with `accent` fill; on hover/focus, a 44 px `accent` round button with `ink` play icon appears centered and the thumbnail lifts 2 px. Card title 14 / 20 px 600, 1 line with tooltip; meta 12 / 16 px `muted`: **real remaining time** (`12 min left`) + resolution or `S1 E4`. Never display `-1 ms` or raw negative timestamps.
- **Behavior:** click card or press `Enter` resumes at the saved position. If a file is opened from Explorer/Open File and has saved progress, show a small in-player dialog: “Continue from 12:34?” with `Continue` (primary) / `Start over`; the dialog is dismissible with `Esc` (= Continue). Progress is saved every 5 s during playback, on pause, on seek, on close, and on file switch.
- **Hygiene:** entries with progress below 1 % or within 30 s of the end do not appear; completed items leave the rail and are marked watched. On Home load and on window focus, validate every entry's file; prune missing/deleted files silently from the rail and show one unobtrusive toast if any were removed (“1 missing file removed from Continue Watching”). Never show deleted or missing files as cards.
- **Per-card menu (⋯ or right-click):** Resume, Play from start, Remove from Continue Watching, Mark as watched, Media information. “Remove from Continue Watching” does not delete the file.
- **Empty state:** if there are no entries, hide the section and show the drop zone instead: dashed 1 px `hover` border, 16 px radius, “Drop a video here” + `Open File` / `Open Folder`. Never show an empty black rail.
- **Capacity:** show the 12 most recently watched items; older entries remain in history until cleared.

#### Library and A–Z grouping

- **Header:** “Library” 24 / 32 px 700 with item count in `muted`; right side has a segmented List / Grid toggle (List default, choice remembered). Sort defaults to title ascending; optional sort menu may sit beside the toggle.
- **Collation:** group by the first base character after Unicode normalization, using `Intl.Collator(uiLocale, { numeric: true, sensitivity: 'base' })` with `uiLocale` equal to `uk` or `en`. Latin sorts A–Z in English; Cyrillic sorts by Ukrainian collation (А, Б, В, Г, Ґ, Д, Е, Є, Ж, З, И, І, Ї, Й, К, …) in Ukrainian. Digits and symbols go to a `#` group placed before `A`/`А`. Never sort by raw code point — that breaks `Є`, `І`, `Ї`, `Ґ` placement. Empty letters are omitted from both the list and the letter rail.
- **Group header:** sticky inside the scroll container at 36 px tall, `background` at 96 % opacity, letter 16 px 700, count in `muted` 12 px, 1 px `hover` rule. While scrolling, the current letter replaces the previous one.
- **Letter rail:** 32 px wide, pinned to the right edge of the content area, vertically centered; secondary index buttons 28 × 28 px at a 30 px pitch, 12 px 600, with a 12 px gap before the scrollbar. Present letters only, plus `#` if needed. Hover uses `hover`; the active letter uses `accent` text. Clicking jumps to the group header; `Tab` reaches the rail after the list. Because it is narrower than a primary control, typing a letter and ordinary scrolling must always work without using the rail.
- **List view row (default, 72 px):** `[96 × 54 thumbnail, 8 px radius] [title 14/20 600 + meta 12/16 muted] [duration tabular 60 px] [play icon button 40] [⋯ 40]`. Row background goes to `hover` with 10 px radius; the ⋯ button is always visible (not hover-only). A Play-as-audio / Enqueue / context menu follows the `to-do.md` list: Play, Play as audio, Enqueue, Add to favorites, Add to video-only playlist, Add to playlist, Mark as unseen, Open containing folder, Delete file from system (confirmation, Recycle Bin by default), Media information. Context menus open **inside** the window, anchored to the ⋯ button, 12 px radius, `surface` / `elevated`, shadow, and flip above the button near the bottom edge.
- **Grid view:** cards 16:9 thumbnail (12 px radius), title 2-line clamp, meta line; same letter headers and sticky behavior. 5 columns ≥ 1400 px, 4 columns ≥ 1100 px, 3 columns ≥ 900 px, 2 columns below. Hover/focus reveals the play button in the thumbnail corner; ⋯ stays visible.
- **Keyboard:** `↑` / `↓` move row focus, `Enter` plays, `Backspace` returns from the player to the last focused item, `Home` / `End` jump to the first/last item, typing a letter jumps to that group.
- **One tab, one job:** Home = Continue Watching + library; Video and Music are filtered library views with the same row/card grammar. No recommendations, no Discover, no Browse.

### 4.6 Keyboard shortcuts

| Keys | Action |
| --- | --- |
| `Space`, `K` | Play / pause |
| `J`, `L` | Seek −10 s / +10 s |
| `←`, `→` | Seek −5 s / +5 s |
| `Shift+P`, `Shift+N` | Previous / next in queue |
| `↑`, `↓` | Volume +5 % / −5 % |
| `M` | Mute / unmute |
| `F` | Fullscreen; `Esc` exits fullscreen, closes drawer, or closes dialog |
| `T` | Toggle Tracks drawer |
| `C` | Toggle subtitle visibility on/off (last selected subtitle track) |
| `B` | Toggle bookmark at current time |
| `S` | Save snapshot |
| `[`, `]` | Previous / next speed preset |
| `0`–`9` | Seek to 0 %–90 % of duration |
| `?` | Shortcut cheat sheet overlay |
| `Ctrl+O` | Open File dialog |

Shortcut hints follow YouTube's pattern: tooltips name the key, and `?` opens the full list ([YouTube Help](https://support.google.com/youtube/answer/7631406?hl=en)). Do not bind shortcuts while focus is inside a text field.

### 4.7 Responsive rules, accessibility, and motion

- **Width ≥ 1200 px:** full layout as drawn.
- **960–1199 px:** volume slider 80 px; rail cards 256 px; title metadata may stay; left cluster keeps all four icons.
- **800–959 px:** volume slider 72 px; Bookmark and Playqueue collapse into a “More” overflow menu (40 px) to protect the centered transport; title metadata line hides. The Tracks drawer keeps three columns at ≥ 1040 px and switches to segmented tabs below 1040 px (see 4.4).
- **Panels stay out of the controls' way:** Tracks and Playqueue end above the control row; open panels force the overlay to stay visible. The transport remains centered at every width.
- **Focus:** 2 px `accent` ring, 2 px offset in `background` color; visible on keyboard focus only (`:focus-visible`). Never remove focus outlines.
- **Hit targets:** icon buttons 40 × 40, play 64 × 64, list rows full-width ≥ 72 px tall, check rows ≥ 52 px; the 32 px alphabet rail is a secondary index with keyboard and scroll alternatives. Everything critical has a non-hover path (keyboard, context menu, or visible ⋯).
- **Reduced motion:** honor `prefers-reduced-motion: reduce`; replace overlay fades, drawer slides, and card lifts with instant state changes.
- **Motion budget:** hover 120 ms ease-out; overlay fade 200 ms; drawer slide 220 ms ease-out; card lift 160 ms; no endless animations, no colored glow, no parallax.
- **Screen readers:** icon buttons have `aria-label` and `aria-pressed` where toggles; the seekbar is a slider with `aria-valuetext="1 minute 12 seconds of 4 minutes 5 seconds"`; toasts use `role="status"`; dialogs trap focus and restore it on close.

---

## 5. What Each App Taught Us

| App | Pattern worth understanding | What it means for this player |
| --- | --- | --- |
| **YouTube** | Dark theme reduces glare and puts video first; keyboard shortcuts are surfaced in button tooltips; autoplay and ambient glow are engagement effects, not playback necessities. | Copy the dark, video-first stage and shortcut-rich tooltips; leave autoplay recommendations and colored glow out. |
| **mpv** | A minimal on-screen controller appears on pointer movement and fades away; seek previews, chapter labels, and title/volume/time states are all supported. Its power is also its warning: many actions hide behind mouse chords and config keys. | Copy the auto-hiding OSC and hover preview; make every important action visible and click-simple instead of config-first. |
| **IINA** | A native-feeling dark UI with stateful toolbar buttons, a stable title bar, resizable sidebars, and controls that stay reachable when panels open. | Copy the stateful icons and the rule that panels never cover the OSC or shift the top bar; do not copy macOS-only glass or traffic lights. |
| **PotPlayer** | Snapshots, scene bookmarks, and deep subtitle-format support are first-class features for Windows users. Its long-standing critiques are menu overload and checkbox sprawl. | Copy snapshot/bookmark quick actions and real subtitle track support; keep settings focused and avoid click modifiers and bundleware. |
| **Spotify** | Near-black surfaces, one functional accent, a circular high-contrast play button, and a persistent compact now-playing bar. Its desktop sidebar feedback shows what happens when panels open themselves. | Copy the single accent, accessible play button, and persistent controls; never auto-open side panels or duplicate the same information in several panes. |

---

## 6. Ten Things to Copy

1. **Dark, content-first stage.** Use near-black canvases and near-neutral surfaces so the video (and artwork on the music screen) supplies the color; keep accent for functional UI.  
   *Application:* `background` / `surface` / `elevated` hierarchy, neutral `#000` video stage, no colored ambient wash.  
   *Source:* [YouTube Help — Watch YouTube in Dark theme](https://support.google.com/youtube/answer/7385323?hl=en)

2. **Keyboard shortcuts surfaced in tooltips.** Standard player keys (`K`/`Space`, `J`/`L`, `M`, `F`, `C`, `0`–`9`, `?`) plus the key name in every button tooltip.  
   *Application:* tooltip text “Play (K)”, “Fullscreen (F)”; `?` opens a cheat sheet.  
   *Source:* [YouTube Help — Keyboard shortcuts for YouTube](https://support.google.com/youtube/answer/7631406?hl=en)

3. **An on-screen controller that appears when needed and fades when not.** mpv shows its OSC on pointer movement, hides it after a mouse-idle timeout, and fades over 200 ms.  
   *Application:* 2.5 s idle hide during playback, 200 ms fade, always visible while paused/hovering/panel open.  
   *Source:* [mpv manual — On Screen Controller (`osc.rst`)](https://github.com/mpv-player/mpv/blob/master/DOCS/man/osc.rst)

4. **Seek preview with thumbnail, time, and chapter context.** mpv's OSC exposes a preview API for hover thumbnails, and its title area can show chapter names while hovering the seekbar.  
   *Application:* 160 × 90 px preview after 120 ms, timestamp bubble, chapter title, clamped to the window.  
   *Source:* [mpv manual — OSC Preview API](https://github.com/mpv-player/mpv/blob/master/DOCS/man/osc.rst)

5. **Stateful toolbar buttons.** IINA 1.5 made its OSC toolbar buttons reflect the current state instead of waiting for a separate confirmation.  
   *Application:* Tracks, Playqueue, Bookmark, Mute, and Fullscreen buttons show `accent` + pressed icon immediately when active; the speed pill highlights when ≠ 1×.  
   *Source:* [IINA 1.5.0 release notes](https://www.iina.io/release-note/1.5.0.html)

6. **Stable title bar and panels that never block the controls.** IINA's 1.5 redesign treats the title bar, sidebars, and on-screen controller as a coordinated layout; the follow-up UX audit specifically calls out title-bar shifting and cramped small windows as problems to eliminate.  
   *Application:* fixed 56 px top bar; Tracks drawer sits above the control row; transport stays centered; 800 × 500 minimum size with clean overflow.  
   *Sources:* [IINA 1.5.0 release blog](https://iina.io/blog/150-release/), [IINA UX audit #6540](https://github.com/iina/iina/issues/6540)

7. **Snapshot and scene bookmark as one-click tools.** PotPlayer advertises snapshot previews and bookmarking favorite scenes or chapters as headline features.  
   *Application:* camera and bookmark buttons in the bottom bar; snapshot saves original size with copy/open-folder actions; bookmark marks the current time and appears on the seekbar.  
   *Source:* [PotPlayer official site](https://potplayer.tv/)

8. **Real subtitle track depth exposed simply.** PotPlayer supports SMI/SRT text subtitles, VobSub, Blu-ray subtitles, and ASS/SSA animation.  
   *Application:* Subtitle column lists embedded and external tracks with format badges, “Off”, “Load subtitle…”, and a delay stepper; never hide the column when empty.  
   *Source:* [PotPlayer official site](https://potplayer.tv/)

9. **One functional accent and a high-contrast play button.** Spotify's dark UI reserves its green for play, active, and primary actions; Spotify Design reworked its play button specifically for accessibility and contrast.  
   *Application:* `accent` only for play fill, progress, checks, active tab, focus ring, and Open File; `ink` glyph on accent; no accent decoration.  
   *Sources:* [Spotify Design — Better in Black (Medium reprint)](https://medium.com/spotify-design/better-in-black-rethinking-our-most-important-buttons-fec71d48a190), [OpenDesignMD — Spotify design analysis](https://opendesignmd.com/designs/spotify)

10. **Compact, persistent playback controls with consistent headers.** Spotify's redesign made its now-playing bar float and shrink so more room goes to content, while aligning home/search/library header typography and action placement.  
    *Application:* one slim bottom control row that never scrolls away; matching section headers and action placement across Home, Video, and Music; title/count/actions aligned the same way everywhere.  
    *Source:* [Spotify Design — Small but Mighty: Now Playing Bar changes (archived)](https://web.archive.org/web/20260122063222/https://spotify.design/article/small-but-mighty-weve-rolled-out-changes-to-the-now-playing-bar)

---

## 7. Ten Things to Avoid

1. **Autoplay of a recommended “next” video.** YouTube's autoplay starts another related video automatically when the current one ends; users who want control must find and turn it off.  
   *Our rule:* never autoplay recommendations. When a file ends, hold on the final frame with Replay / Next in queue; loop is explicit.  
   *Source:* [YouTube Help — Autoplay videos](https://support.google.com/youtube/answer/6327615?hl=en)

2. **Ambient glow and automatic color spill from the video.** YouTube's Ambient mode is switched on automatically with dark theme and casts colors sampled from the video into the background.  
   *Our rule:* no Ambient mode, no accent glow, no blurred video sampled behind the UI; the stage stays `#000`, the theme accent stays on controls only.  
   *Source:* [YouTube Help — Watch YouTube in ambient mode](https://support.google.com/youtube/answer/12827017?hl=en)

3. **Hidden mouse chords and config-file-only discoverability.** mpv's OSC binds different actions to left-click, Shift+click, middle-click, and right-click on the same buttons, with much behavior living in `osc.conf`/`input.conf`.  
   *Our rule:* one primary action per click; secondary actions live in a visible chevron, an in-window context menu, or the Tracks panel; every shortcut is listed in tooltips and `?`.  
   *Source:* [mpv manual — On Screen Controller](https://github.com/mpv-player/mpv/blob/master/DOCS/man/osc.rst)

4. **Character-count title truncation and a 500 ms vanish.** mpv limits the OSC title by character count (`boxmaxchars`, default 80) and hides its controller after 0.5 s of mouse inactivity, with a default dead zone covering most of the window.  
   *Our rule:* truncate by measured pixel width with 2-line wrap for the over-video title; hide the overlay after 2.5 s and never while the pointer is over the controls, paused, or a panel is open.  
   *Source:* [mpv manual — `boxmaxchars`, `hidetimeout`, `deadzone`](https://github.com/mpv-player/mpv/blob/master/DOCS/man/osc.rst)

5. **macOS-only chrome and glass effects on Windows.** IINA is designed exclusively for macOS and added Liquid Glass effects for the OSD, OSC, and sidebars on recent macOS versions.  
   *Our rule:* use native Windows caption buttons, opaque `surface` panels, and solid contrast; any opacity setting is optional, off by default, and never placed behind text controls.  
   *Source:* [IINA official site](https://iina.io/), [IINA 1.5.0 release blog](https://iina.io/blog/150-release/)

6. **A title bar that moves with panels and a window that gets too small to control.** IINA's 1.5 redesign drew feedback that opening sidebars could shift the title bar, make the filename hard to read, and crowd the OSC at tiny sizes; the audit shows the old 285 × 120 pt minimum versus a 400 × 225 pt usable minimum for the floating controller.  
   *Our rule:* top bar never moves; overlay controls never fall below 40 px targets; enforce an 800 × 500 minimum and collapse secondary tools instead of squeezing the transport.  
   *Source:* [GitHub — Reimagining IINA, issue #6540](https://github.com/iina/iina/issues/6540)

7. **Left/right/middle-click roulette and sprawling right-click trees.** A long-standing PotPlayer review describes buttons whose left- and right-click do different things and menus hidden behind seemingly simple controls.  
   *Our rule:* icon buttons do exactly what their icon and tooltip say; advanced actions live behind an explicit `⋯` or “More” button; context menus are short, grouped, and open inside the window.  
   *Source:* [MakeUseOf — Daum PotPlayer review](https://www.makeuseof.com/tag/does-your-media-player-suck-try-a-unique-alternative-daum-potplayer-windows/)

8. **Checkbox-laden settings sprawl, bundled offers, and ads.** PotPlayer's reception has criticised its overwhelming options menu; some 2019 installers bundled third-party software and the player showed corner ads (both discontinued as of 2021, but the caution remains).  
   *Our rule:* Settings contains only player/playback/appearance/language/shortcuts in a small number of grouped pages; no ads, no bundled offers, no telemetry, no feature checkboxes that are not wired to a visible control.  
   *Source:* [Wikipedia — PotPlayer, Reception](https://en.wikipedia.org/wiki/PotPlayer)

9. **Side panels that auto-open on playback.** Spotify's Now Playing View sidebar opens by default when playback starts, requires an option to disable, and drew sustained complaints from desktop users in the official community thread.  
   *Our rule:* Tracks and Playqueue start closed, open only from a click or shortcut, close with `Esc`, and never reopen on file switch or playback start. If a panel is open, switching files does not change that choice unless the user set it.  
   *Source:* [Spotify Community — Desktop: New “Now Playing View” sidebar](https://community.spotify.com/forum/en/discussion/5600889/desktop-new-now-playing-view-sidebar)

10. **Duplicated information and competing stacked sidebars.** In the same Spotify thread, users report the same track information appearing in both the bottom bar and the right rail, and competing panes (Now Playing vs. Friend Activity / queue) replacing one another with no way to hide sections.  
    *Our rule:* one right-side drawer at a time, no permanent sidebar; title/track info lives in the title block and the bottom bar only; the Playqueue holds queue items and the Tracks panel holds track columns, with no duplicated summary panel.  
    *Source:* [Spotify Community — user feedback on the Now Playing View sidebar](https://community.spotify.com/forum/en/discussion/5600889/desktop-new-now-playing-view-sidebar)

---

## 8. Source Index

- YouTube Help — [Watch YouTube in Dark theme](https://support.google.com/youtube/answer/7385323?hl=en)
- YouTube Help — [Keyboard shortcuts for YouTube](https://support.google.com/youtube/answer/7631406?hl=en)
- YouTube Help — [Autoplay videos](https://support.google.com/youtube/answer/6327615?hl=en)
- YouTube Help — [Watch YouTube in ambient mode](https://support.google.com/youtube/answer/12827017?hl=en)
- mpv — [On Screen Controller manual (`DOCS/man/osc.rst`)](https://github.com/mpv-player/mpv/blob/master/DOCS/man/osc.rst)
- IINA — [Official site](https://iina.io/)
- IINA — [IINA 1.5.0 is Released (blog)](https://iina.io/blog/150-release/)
- IINA — [1.5.0 release notes](https://www.iina.io/release-note/1.5.0.html)
- IINA — [Reimagining IINA — UX/UI overhaul, issue #6540](https://github.com/iina/iina/issues/6540)
- PotPlayer — [Official site](https://potplayer.tv/)
- MakeUseOf — [Daum PotPlayer review](https://www.makeuseof.com/tag/does-your-media-player-suck-try-a-unique-alternative-daum-potplayer-windows/)
- Wikipedia — [PotPlayer (Reception)](https://en.wikipedia.org/wiki/PotPlayer)
- Spotify Design — [Better in Black: Rethinking our Most Important Buttons (Medium reprint)](https://medium.com/spotify-design/better-in-black-rethinking-our-most-important-buttons-fec71d48a190)
- Spotify Design — [Small but Mighty: We've Rolled out Changes to the Now Playing Bar (Wayback archive)](https://web.archive.org/web/20260122063222/https://spotify.design/article/small-but-mighty-weve-rolled-out-changes-to-the-now-playing-bar)
- Spotify Community — [Desktop: New “Now Playing View” sidebar](https://community.spotify.com/forum/en/discussion/5600889/desktop-new-now-playing-view-sidebar)
- OpenDesignMD — [Spotify design analysis](https://opendesignmd.com/designs/spotify)
- Microsoft Learn — [Segoe UI font family](https://learn.microsoft.com/en-us/typography/font-list/segoe-ui)
