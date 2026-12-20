# Settings Information Architecture

**Project:** casual-watcher Windows media player (working folder `E:\MediaPlayer`)
**Date:** 2026-12-19
**Scope:** the complete Settings window: sidebar pages, exact rows, controls, defaults, helper copy, and how each page fills a 1280 × 720 window without empty voids.
**Sources:** `E:\MediaPlayer\to-do.md` and the six research files in `E:\MediaPlayer\docs\research\ui-design\` (`ui-principles.md`, `typography-icons.md`, `color.md`, `control-buttons.md`, `player-teardown.md`, `naming-normal.md`).

---

## 1. Decision

**Five sidebar pages, in this order:**

1. **General**
2. **Playback**
3. **Controls**
4. **Appearance**
5. **About**

- **No Language page.** Language is one card at the top of **General**: one searchable MarkIt-style dropdown (flag, native name, English name, search field). There is no second selector and no "Available now" card grid.
- **Five is the smallest clean split.** Folding Language into General removes the sixth page. Merging Controls into Appearance or Playback would mix unrelated jobs and push the page past 720 px into scrolling; keeping Language separate duplicates a single dropdown across a whole page. Each of the five pages has one job and fits at 1280 × 720 without scrolling.
- **Settings is opaque and flat.** Window background is flat `--bg` (no gradient, no glow, no blur). Cards are `surface`; inputs, segmented tracks and selected rows use `elevated`. Depth comes from the surface ladder, not shadows (`color.md` §7.1, §7.5: Settings is 100 % opaque).
- **Everything applies immediately and persists.** No Save/Cancel buttons. No per-page "Reset to defaults" clutter. No filler hint strips, taglines, info banners or "Available now" panels; helpers exist only where the table below lists them.
- **No PlayAria.** Until the name is chosen the About page uses the neutral placeholder **Media Player**.
- **No invented settings.** Live player controls (tracks, speed, loop/shuffle, queue actions, Home filters, fullscreen) stay where they are used and are not repeated here.

---

## 2. Page Map

| # | Page | Single job | Setting controls | Preview / reference content | Natural window height at 1280 wide |
| --- | --- | --- | --- | --- | --- |
| 1 | **General** | Language, opening files, window and tray | 4 | — | 564 px |
| 2 | **Playback** | Resume, skip, volume and queue-end behaviour | 6 | — | 620 px |
| 3 | **Controls** | How the transport looks + key reference | 1 | 2 live control-style sample tiles; 12 shortcut rows | 712 px |
| 4 | **Appearance** | Theme, opacity, mini player | 4 | 4 theme mini-player previews | 709 px |
| 5 | **About** | Version, updates, licences | 1 button | App identity block; credits | 500 px (min clamp) |

Sidebar items: **General** (`gear-six`), **Playback** (`play-circle`), **Controls** (`faders`), **Appearance** (`palette`), **About** (`info`), Phosphor Bold 20 px. Active item = `elevated` fill + `accent` icon + 600 label; no accent bar decoration needed beyond the icon/label state.

---

## 3. Window, Grid and Interaction Rules

### 3.1 Window

| Property | Value |
| --- | --- |
| Width | 1280 px default; resizable down to 960 px; width remembered |
| Height | **Sizes to content**: 56 title bar + 32 top padding + 56 heading block + tallest column + 32 bottom padding, clamped to 500…work-area height |
| Page switch | Window height adjusts to the new page's content height (160 ms ease-out, top edge fixed; instant under `prefers-reduced-motion`) |
| Chrome | 56 px top drag bar with native Windows caption buttons (46 × 32), no duplicate "Settings" heading there |
| Sidebar | 248 px wide, `background` fill, 1 px hairline `hover` at 60 % on its right edge; nav starts 24 px from the top; 48 px item height, 8 px radius, 4 px gap |
| Content | Remaining 1032 px; 32 px side padding → **968 px inner width** |
| Minimum height | 500 px; below 1160 px window width the two-column grid collapses to one column and the content scrolls |
| Background | Flat `--bg`; cards `--surface`, radius 12 px, 1 px `--border` hairline; no glass, no gradient |

### 3.2 Grid and type

- **Two columns at 1280:** 472 px each, 24 px gutter, 24 px row gap inside a column. Cards keep natural content height; they never stretch to fill a column.
- **Card metrics:** 24 px padding; card heading 14/20 600 `text`; 16 px gap below heading. Row title 14/20 600; helper 12/16 `muted`; option labels 13/18 600; numeric values tabular.
- **Page heading:** 24/32 700 `text`, 24 px bottom margin (56 px block). No page subtitle.
- **Row heights:** toggle/radio row with helper 64 px; title + helper block 40 px inside compact cards; segmented control 40 px tall (radius 8 px; selected = `elevated` + `accent` check or accent fill with `ink` label); dropdown trigger 44 px; switch 40 × 24 px visual inside a 40 px hit row; sliders use a 24 px hit row around a 4 px rail with a 14 px thumb.
- **Separators:** 1 px `hover` at 60 % between rows inside a card; no borders around every control.
- **Focus:** 2 px `accent` ring with 2 px `background` gap on `:focus-visible`; radio groups use `role="radiogroup"` / `aria-checked`; switches use `role="switch"` / `aria-checked`; sliders `aria-valuetext` includes `%`.
- **No layout shift:** changing a value updates only its own control/value text; toggles never reflow the row.

### 3.3 Content rules

- Apply instantly; there is no Save step.
- Previews (theme tiles, control-style tiles) are real renderer output in a static state with `pointer-events: none` and `aria-hidden="true"`; the whole tile is the radio target, so a preview never duplicates player controls.
- All UI strings live in the locale file; switching language re-renders the Settings window in place.
- No hint strips, no "Both styles use the same buttons" footers, no "Flags show the language" notes, no app taglines, no "Applies instantly" chips, no per-page Reset buttons.

---

## 4. Pages

Notation in row tables: **Default** is the shipped initial value. Helper text is the exact string; "—" means no helper is shown.

### 4.1 General

**Layout at 1280 px**

```text
General                                        (heading 56)
┌───────────────────────────┐ ┌───────────────────────────┐
│ Language                  │ │ Open files                │
│ [ flag  English       ▾ ] │ │ [ Same window | New window]│
│ Applies immediately.      │ │ Where the next file ...   │
└───────────────────────────┘ └───────────────────────────┘
┌─────────────────────────────────────────────────────────┐
│ Window and tray                                         │
│ Close to system tray                            [switch]│
│ Remember window size and position               [switch]│
└─────────────────────────────────────────────────────────┘
```

| Card | Row | Control | Default | Helper text |
| --- | --- | --- | --- | --- |
| Language | Language | Searchable dropdown (see 4.1.1) | English | Applies immediately. |
| Open files | — | Segmented single-select: **Same window** / **New window** | Same window | Where the next file you open starts playing. |
| Window and tray | Close to system tray | Switch | Off | The close button keeps playback running in the tray; quit from the tray icon. |
| Window and tray | Remember window size and position | Switch | On | Reopens at the same size and on the same screen. |

#### 4.1.1 Language dropdown

- **Trigger:** 44 px tall, `elevated` fill, 8 px radius; 20 × 14 px flag, native name 14/20 600, `caret-down` 16 px at right. 424 px wide inside the card.
- **Popover:** opens inside the window below the trigger, 320 px wide (or trigger width), `elevated` surface, 12 px radius, 1 px `hover` 60 % border, shadow. Contents top to bottom:
  1. Search input, 40 px tall, `magnifying-glass` 16 px, placeholder **Search languages**, filters on native and English names as you type.
  2. Two option rows, 52 px each: flag 20 × 14 px; native name 14/20 600; English name 12/16 `muted` next to or under it; `check` 16 px `accent` on the selected row only.
     - English flag · **English** · English
     - Ukrainian flag · **Українська** · Ukrainian
- **Behavior:** ↑/↓ moves, Enter selects, Esc closes without change; typing filters immediately; selecting applies the language to the whole app on the same frame and closes the popover. No restart, no confirmation, no second control.
- **Not present:** "Available now" cards, language count, flag-explanation strip.

**Column budget:** left/right row 1 max(152, 148) = 152; + 24 gap + Window and tray 212 = **388 px**. Window height = 56 + 32 + 56 + 388 + 32 = **564 px**.

---

### 4.2 Playback

**Layout at 1280 px**

```text
Playback                                       (heading 56)
┌───────────────────────────┐ ┌───────────────────────────┐
│ Continue playback         │ │ Skip step                 │
│  ○ Ask every time         │ │ [5|10|15|20|30|60|120 s]  │
│  ○ Always resume          │ │ How far the skip buttons… │
│  ○ Never                  │ └───────────────────────────┘
└───────────────────────────┘ ┌───────────────────────────┐
┌───────────────────────────┐ │ Volume                    │
│ Speed                     │ │ Allow up to 200%  [switch]│
│ Reset speed on new file   │ └───────────────────────────┘
└───────────────────────────┘ ┌───────────────────────────┐
                              │ End of queue              │
                              │ Quit when queue ends [sw] │
                              └───────────────────────────┘
```

| Card | Row | Control | Default | Helper text |
| --- | --- | --- | --- | --- |
| Continue playback | Ask every time | Radio row (full-width row, 64 px) | **Selected** | Offer to resume when a saved file reopens. |
| Continue playback | Always resume | Radio row | — | Start from the saved position without asking. |
| Continue playback | Never | Radio row | — | Start every file from 00:00. |
| Speed | Reset speed on a new file | Switch | On | Every file starts at 1×. |
| Skip step | Jump distance | Segmented single-select: **5 s**, **10 s**, **15 s**, **20 s**, **30 s**, **60 s**, **120 s** | 10 s | How far the skip-back and skip-forward buttons jump. |
| Volume | Allow up to 200% | Switch | On | Lets the slider boost quiet files above 100%. |
| End of queue | Quit when the queue ends | Switch | Off | Closes the player after the last item finishes. |

- **Continue playback:** choosing Ask keeps the prompt behaviour from `to-do.md` Home/Continue Watching; the popup itself stays a player dialog, not a Settings control.
- **Skip step:** seven options fit one row in a 424 px card interior (≈ 57 px each with 4 px gaps). Selecting an option updates the player's skip buttons immediately; skip tooltips and OSD reflect the new step.
- **Volume:** when off, the player slider and wheel clamp at 100 % and the 100 % tick remains; the setting itself never moves the current volume.

**Column budget:** left = Continue playback 276 + 24 + Speed 124 = **424 px**. Right = Skip step 148 + 24 + Volume 124 + 24 + End of queue 124 = **444 px**. Window height = 56 + 32 + 56 + 444 + 32 = **620 px**.

---

### 4.3 Controls

**Layout at 1280 px**

```text
Controls                                       (heading 56)
┌─────────────────────────────────────────────────────────┐
│ Control style                                           │
│ ┌─────────────────────────┐ ┌─────────────────────────┐ │
│ │  [ live sample: Clean ] │ │ [ live sample: Bubbly ] │ │
│ │  ◉ Clean                │ │ ○ Bubbly                │ │
│ │  Bare white glyphs …    │ │ A frosted circle …      │ │
│ └─────────────────────────┘ └─────────────────────────┘ │
└─────────────────────────────────────────────────────────┘
┌─────────────────────────────────────────────────────────┐
│ Keyboard shortcuts                                      │
│ Space / K   Play or pause     │ F            Fullscreen │
│ … 6 rows per column, 2 columns                          │
└─────────────────────────────────────────────────────────┘
```

| Card | Row | Control | Default | Helper text |
| --- | --- | --- | --- | --- |
| Control style | Control style | Two selectable preview tiles (radio group, 448 × 176 px each, 24 px gap) | Clean | per tile below |

**Control style tiles**

| Tile | Title | Helper text (in tile footer) | Sample preview (448 × 120 px, static, `aria-hidden`) |
| --- | --- | --- | --- |
| Clean (default) | Clean | Bare white glyphs, soft plate on hover. | Real player bar over a sample video still: 64 px gradient Play, bare 20 px skip-back / prev / next / skip-forward glyphs on the glass overlay band, slim seekbar with gradient progress, time, volume, fullscreen. Rest state only; no hover plate drawn. |
| Bubbly | Bubbly | A frosted circle behind every transport glyph. | Same sample still and same bar layout, but each transport glyph sits in a 40 px frosted circle (Play stays the 64 px gradient circle). Uses the approved glass tint, not a lighter one. |

- **Selected state:** 1 px `accent` outline around the tile, `elevated` preview footer, accent radio/check + 600 title. Radio semantics.
- **Defaults:** Clean. `control-buttons.md` found per-icon bubbles hurt precision and contrast; Bubbly stays available because Richard asked for both styles, not because it is recommended.
- **No third option, no sliders for icon size, no footer strip.**

**Keyboard shortcuts card** (reference only, not editable)

Two columns × 6 rows, 28 px per row. Keycaps: 24 px tall, `elevated` fill, 1 px `border`, 6 px radius, 12/16 600 tabular, separated by `/`. Action text 14/20 400.

| Left column keys | Action | Right column keys | Action |
| --- | --- | --- | --- |
| Space / K | Play or pause | F | Fullscreen |
| J / L | Skip back or forward | Esc | Leave fullscreen or close panel |
| ← / → | Seek 5 seconds | T | Tracks |
| ↑ / ↓ | Volume ±5% | Shift+P / Shift+N | Previous / next in queue |
| M | Mute | [ / ] | Previous / next speed |
| S | Save snapshot | 0–9 | Jump to 0–90% |

**Column budget:** Control style 260 + 24 + Keyboard shortcuts (84 + 6 × 28 = 252) = **536 px**. Window height = 56 + 32 + 56 + 536 + 32 = **712 px**. Fits 720 with 8 px to spare.

---

### 4.4 Appearance

**Layout at 1280 px**

```text
Appearance                                     (heading 56)
┌─────────────────────────────────────────────────────────┐
│ Theme                                                   │
│ ┌────────┐ ┌────────┐ ┌────────┐ ┌────────┐             │
│ │ mini   │ │ mini   │ │ mini   │ │ mini   │             │
│ │ player │ │ player │ │ player │ │ player │             │
│ │ Ion ✓  │ │ Violet │ │ Orchid │ │ Cobalt │             │
│ └────────┘ └────────┘ └────────┘ └────────┘             │
└─────────────────────────────────────────────────────────┘
┌─────────────────────────────────────────────────────────┐
│ Opacity and mini player                                 │
│ Controls over video 100%     Mini player window 100%    │
│ ━━━━━━━━━━━━━━━━━●           ━━━━━━━━━━━━━━━━━●         │
│ helper                       helper                     │
│ ─────────────────────────────────────────────────────── │
│ Mini player always on top                       [switch]│
└─────────────────────────────────────────────────────────┘
```

| Card | Row | Control | Default | Helper text |
| --- | --- | --- | --- | --- |
| Theme | Theme | Four selectable mini-player preview tiles (radio group; 218 × 176 px each, 16 px gap) | Ion Prism | descriptors below |
| Opacity and mini player | Controls over video | Slider, 80–100 %, step 1, value shown right-aligned (`100%`, tabular) | 100% | 80% is the most see-through the glass band goes while text stays readable. |
| Opacity and mini player | Mini player window | Slider, 50–100 %, step 1, value shown right-aligned | 100% | Fades the whole floating mini player. |
| Opacity and mini player | Mini player always on top | Switch | On | Keeps the mini player above other windows. |

**Theme tiles** (each = 218 × 120 px mini-player preview using that palette's real tokens + 56 px footer with name 14/20 600 and descriptor 12/16 `muted`)

| Theme | Descriptor | Default | Preview tokens |
| --- | --- | --- | --- |
| **Ion Prism** | Violet + azure | **Selected** | `#070613` / `#111026` / `#1B193C`, accent `#A78BFF`, play gradient `#5DCCFF → #9390FF → #FF7BCB` |
| Violet Arc | Lavender + pink | — | `#0A0614` / `#130D22` / `#1D1533`, accent `#B69CFF`, play gradient `#7F9BFF → #B882FF → #FF72C2` |
| Orchid Static | Orchid pink + violet | — | `#120713` / `#1D0D20` / `#2A1430`, accent `#FF7AC8`, play gradient `#FF7BC0 → #E56BFF → #A28BFF` |
| Cobalt Horizon | Azure + violet | — | `#050B1A` / `#0B152A` / `#12213F`, accent `#6DB8FF`, play gradient `#56C8FF → #8A96FF → #E77FD8` |

- **Mini-player preview:** rounded 12 px card showing a 2-line title stub, a thin progress rail with gradient fill, three transport dots and a small gradient Play circle — enough to show background, surface, accent and both gradients without text-heavy mockups. Pointer events off. Selecting a theme applies it live to the whole app (including this preview grid) and persists.
- **Default theme:** Ion Prism, per Richard's round-3 decision. `color.md` recommends Violet Arc as the palette default; if engineering follows that recommendation instead, only the selected tile and default value change — the four-card layout stays. Neutral-surface experiments from round 6 are not extra cards unless a neutral palette is adopted into `color.md`.
- **Overlay slider:** 100 % = opaque `--bg` band; moving toward 80 % increases translucency only down to the contrast-safe Tier A floor (78 % `bg` tint + 24 px blur from `color.md` §7). Never below 80 %. Applies to the player overlay band over video, not to Settings.
- **Mini player slider:** real window opacity of the floating mini player only (50–100 %). It does not affect the main window or Settings. Text inside the mini player keeps its scrims.
- **Always on top:** applies to the mini player window; PiP has its own OS-level behaviour and is not tied to this switch.

**Column budget:** Theme 260 + 24 + Opacity and mini player (84 + 76 + 24 + 1 + 24 + 40 = 249) = **533 px**. Window height = 56 + 32 + 56 + 533 + 32 = **709 px**. Fits 720 with 11 px to spare.

---

### 4.5 About

**Layout at 1280 px** (two columns; window height clamps to 500 px minimum)

```text
About                                          (heading 56)
┌───────────────────────────┐ ┌───────────────────────────┐
│ Media Player  [mark]      │ │ Licences and credits      │
│ Alpha 1 · build 2026.12.19│ │ Third-party licences [View]│
└───────────────────────────┘ │ Built with mpv · FFmpeg   │
┌───────────────────────────┐ │                           │
│ Updates                   │ │                           │
│ Alpha 1 · Up to date      │ │                           │
│ [ Check for updates ]     │ │                           │
│ Downloads from GitHub …   │ │                           │
└───────────────────────────┘ └───────────────────────────┘
```

| Card | Row | Control | Default | Helper text |
| --- | --- | --- | --- | --- |
| App | Identity | Static block: dot-plus-play logo mark 56 px in accent, product name (neutral placeholder **Media Player**), version line (`Alpha 1 · build YYYY.MM.DD`) | — | — |
| Updates | Updates | Status line (`Alpha 1 · Up to date`, or `Update available · Alpha 1.1`) + button **Check for updates** | — | Downloads from GitHub Releases. |
| Licences and credits | Third-party licences | Secondary button **View licences** → opens modal dialog with scrollable licence texts (Inter OFL, Phosphor MIT, mpv/FFmpeg licences, yt-dlp only if shipped) | — | — |
| Licences and credits | Built with | Static text: `mpv · FFmpeg` (add `yt-dlp` only when online video ships) | — | — |

- **Updates behaviour:** button shows a small inline spinner in place while checking; success updates the status line to "Up to date · checked just now"; an available update promotes the button to the gradient primary **Install update** (with release notes link in the dialog), then **Restart to update**. Errors appear inline under the status line in plain language with a **Try again** affordance, never a bare OK dialog.
- **Removed from the old mockup:** the tagline "A calm, focused media player for your movies and music", the old app name, and any credits/version text that was not real.

**Column budget:** left = App 140 + 24 + Updates 148 = **312 px**; right = Licences and credits ≈ 196 px. Natural window height = 56 + 32 + 56 + 312 + 32 = **488 px**, clamped to **500 px** minimum.

---

## 5. Filling 1280 × 720 Without Empty Voids

The old Settings pages felt empty because a fixed 1280 × 720 window held a single narrow column of short rows. Five rules fix that without adding toggles:

1. **Window sizes to content.** Width is 1280; height is computed from the tallest column (table below). General opens at 564 px, Playback at 620 px, About at the 500 px minimum; only Controls (712 px) and Appearance (709 px) need the full 720 px. Switching pages resizes the window height instead of showing a 720 px shell with 200 px of dead space. The window still resizes and remembers its size, clamped to the work area; if the user makes it taller than content, cards stay top-aligned on the flat background rather than stretching.
2. **Two columns at 1280.** Content width is 968 px: two 472 px columns with a 24 px gutter. Within each page, cards are assigned to balance column heights, not row counts.
3. **Sample previews earn their space.** Only Controls and Appearance use previews, because those are the two choices a casual watcher cannot judge from a label: two live control-style tiles (Clean vs Bubbly) and four mini-player theme tiles. They are real component renders, non-interactive, and replace what would otherwise be decorative illustration or filler copy. No other page gets a preview just to take up space.
4. **Full-size controls, not inflated padding.** Rows use comfortable 64 px targets, 44 px fields and 40 px segmented controls with one 24 px card padding — the same density as the rest of the app. No 28 px micro-rows, no oversized empty cards, no extra "Reset" or footer controls to pad height.
5. **Strict content budget.** A page that only needs 388 px of cards opens at 564 px, not 720 px. Nothing is added to General, Playback or About merely to reach 720 px.

### Height budget at 1280 px width (title bar 56 + top pad 32 + heading block 56 + grid + bottom pad 32)

| Page | Left column | Right column | Grid height | Window height | At 720 px |
| --- | --- | --- | --- | --- | --- |
| General | Language 152 + 24 + Open files 148 = 324 (row 1) | (same row) | row 1 152 + 24 + Window and tray 212 = **388** | **564** | Opens at 564 (content-fit), no void |
| Playback | Continue playback 276 + 24 + Speed 124 = **424** | Skip step 148 + 24 + Volume 124 + 24 + End of queue 124 = **444** | **444** | **620** | Opens at 620 (content-fit) |
| Controls | full-width Control style **260** + 24 + full-width Keyboard shortcuts **252** | — | **536** | **712** | Fills 720; 8 px spare |
| Appearance | full-width Theme **260** + 24 + full-width Opacity and mini player **249** | — | **533** | **709** | Fills 720; 11 px spare |
| About | App 140 + 24 + Updates 148 = **312** | Licences and credits ≈ **196** | **312** | **500** (min clamp; natural 488) | Opens at 500 (content-fit) |

Card heights include 24 px top/bottom padding, 20 px heading and 16 px heading gap. At window widths below 1160 px both columns collapse to one 472…600 px column and the window scrolls vertically; window height stops auto-shrinking while a scrollbar is present.

---

## 6. Coverage: Every Requested Setting → Destination

| Requested item (source) | Destination | Control / note |
| --- | --- | --- |
| Language: English + Ukrainian, flag, native name, English name, search (to-do Settings; decisions) | General › Language | One searchable dropdown; default English; no Language page, no second selector, no cards |
| Open in same window or new window (to-do Playqueue; General mockup) | General › Open files | Segmented: Same window (default) / New window |
| Close to system tray (to-do Settings "tray"; General mockup) | General › Window and tray | Switch, default Off |
| Remember window size and position (to-do Window and modes) | General › Window and tray | Switch, default On |
| Continue playback: Ask / Always / Never (to-do Home) | Playback › Continue playback | 3 radio rows; Ask every time default |
| Skip step: 5 / 10 / 15 / 20 / 30 / 60 / 120 s (to-do Settings) | Playback › Skip step | 7-option segmented; default 10 s |
| Reset speed on a new file (Playback mockup; to-do speed) | Playback › Speed | Switch, default On |
| Volume up to 200 % (to-do Main player layout; Playback mockup) | Playback › Volume | Switch "Allow up to 200%", default On |
| Quit at the end of the queue (General mockup) | Playback › End of queue | Switch, default Off |
| Control style: Clean / Bubbly (to-do round 3) | Controls › Control style | 2 selectable live-preview tiles; Clean default |
| Keyboard shortcuts (to-do Settings) | Controls › Keyboard shortcuts | Read-only 2-column reference; no duplicated editing |
| Theme picker (to-do Settings; `color.md`) | Appearance › Theme | 4 mini-player preview tiles; Ion Prism selected by default |
| Opacity setting for the player (to-do Window and modes) | Appearance › Opacity and mini player | "Controls over video" 80–100 %, floor keeps contrast |
| Mini player adjustable opacity (to-do Window and modes) | Appearance › Opacity and mini player | "Mini player window" 50–100 % |
| Mini player always on top (to-do Window and modes) | Appearance › Opacity and mini player | Switch, default On |
| Updates: in-app update button, version (to-do Workflow; About mockup) | About › Updates | Check for updates / Install update + version line |
| Licences and credits (About mockup; font/icon licences) | About › Licences and credits | View licences dialog; built-with line |

### Intentionally not Settings rows

| Item | Why / where it stays |
| --- | --- |
| Fullscreen toggle, restore window bounds, PiP, rounded corners, mini-player resize | Fixed behaviour and window controls, not preferences |
| Tracks (subtitle / audio / video), speed pill, loop / shuffle, queue clear / reorder, volume boost readout | Live player and playqueue controls; repeating them in Settings would duplicate controls |
| Continue Watching list, Clear, Recent list, List / Grid toggle | Home screen controls, not preferences |
| Delete file: Recycle Bin with confirmation | Fixed safe behaviour (`ui-principles.md` M5); no hard-delete switch |
| Video research: zoom, aspect ratio, crop, fit, deinterlace, 3D output, wallpaper | Research/skip list for the casual player; not v1 settings |
| Audio research: audio output device, stereo mode, visualizations | Research only; not v1 settings |
| Extras: YouTube URL, trim/cut, compress, extract audio, transcribe | Not built. If shipped later, each is a tool surface, not a switch on an existing page |
| Neutral black surface experiments (round 6) | Mockup experiments on Settings surfaces; only become theme cards if adopted into `color.md` |
| Interface font Segoe / Inter swap (`typography-icons.md` optional) | Not exposed; the system stack already picks the right face per Windows version |
