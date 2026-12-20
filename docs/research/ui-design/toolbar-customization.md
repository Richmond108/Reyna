# Toolbar Customization: Research and Proposal for Settings › Controls

**Project:** MediaPlayer (working title)
**Date:** 2026-12-19
**Question:** How should control-bar customization work under Settings › Controls? Are buttons and icons customizable, which buttons can be placed, can presets be saved, where are they stored, and how do we keep the bar clean and hard to break?
**Companions:** [control-buttons.md](control-buttons.md) (Clean vs Bubbly, hit targets, toggle states), [player-teardown.md](player-teardown.md) (measured player bars), [settings-ia.md](settings-ia.md) (Controls page shell), [settings-research.md](settings-research.md) (Settings layout), [design.md](../design.md) (player chrome), [tech-stack.md](../tech-stack.md) (Tauri 2 + mpv).

Tags: **[S]** shipped source or live CSS read directly · **[D]** official docs, release notes or blog · **[C]** community documentation, how-to or forum (not official) · **[P]** platform / standards documentation · **[R]** our recommendation. Exact links are in §9.

---

## 0. Answers for Richard

| Question | Short answer |
| --- | --- |
| **Can buttons be customized?** | **Yes — the secondary buttons only.** The five transport controls, volume, More and Fullscreen are pinned so the bar cannot be made unusable. Users can show, hide, reorder and move optional buttons between the **left** and **right** clusters. |
| **Can icons be customized?** | **Not in v1.** Visibility, order and cluster only; one consistent app icon set (same as Clean/Bubbly control style, which this setting does not replace). No arbitrary PNG/ICO icon packs, colors or sizes. |
| **Which buttons can be placed?** | V1 palette: **Queue, Tracks, Speed, Snapshot**, plus **Bookmark** (when it ships) and optional bar shortcuts for **Mini player, Picture in picture, Loop, Media information** (which live in More by default). Nothing else. Stop, Open file, Shuffle, Settings, Zoom, Record, A-B loop and frame-step stay off the bar. |
| **Can presets be saved?** | **Yes.** Built-in **Default, Minimal, Compact** are read-only code constants. **Custom** is the single editable preset and saves automatically. Named custom presets, clone/rename/delete and import/export are **v2**. |
| **Where are presets stored?** | Windows **Roaming** app config: **`%APPDATA%\<bundle-id>\settings.json`** via Tauri `app_config_dir()`. Built-in presets are not stored. `%LOCALAPPDATA%` holds caches, logs, WebView data and thumbnails — not toolbar presets. |
| **How many slots fit?** | Default bar = **12 controls** (Queue, Tracks, Volume · five transport · Speed, Snapshot, More, Fullscreen). It fits completely down to the **800 px** minimum window. At **1280 px** there are **11 spare icon slots** (5 left, 6 right); at 960 px, 5; at 800 px, 1. Extra configured items collapse into More at narrower widths; overflow is never destructive. |
| **Backup / reset?** | Automatic one-generation **`.bak`** plus corrupt-file quarantine; **Reset to Default** lives inside the Customize dialog (with confirmation) and resets only the toolbar. Manual export/import is v2. |

**One-line rule for reviews:** *Pinned transport, volume, More and fullscreen; presets for casual users; drag for tinkerers; overflow into More, never squeeze the bar.*

---

## 1. What the players actually ship

Desktop media players split into three families:

1. **Layout editors** — VLC and IINA let users pick from an approved pool of buttons and drag them into a preview. Both keep the core playback controls outside the editable set.
2. **Skin systems** — PotPlayer, KMPlayer and Winamp customize by replacing artwork/layout files. They can change everything, but usually require editing XML or installing a skin rather than toggling a button in Preferences.
3. **Config-first systems** — mpv OSC/uosc and foobar2000 expose layouts as scripts/configuration or dialogs with custom icons. Very capable; easy to make ugly or inconsistent.

### 1.1 Comparison

| App (evidence) | What the user can change | UI shape | Presets / profiles | Icons | Where it is stored |
| --- | --- | --- | --- | --- | --- |
| **VLC 3.x** [S][C] | Main toolbar **Line 1 / Line 2**, Time toolbar, Advanced Widget, Fullscreen Controller; toolbar above/below video. Elements include buttons, **Spacer, Expanding Spacer, Splitter**. | Modal **Customize Interface** dialog: profile row, tabs, preview rows, palette of toolbar elements, drag between palette and rows. | Profile dropdown with **New / Delete**; several built-in styles (Minimalist etc.). | Built-in icon set only. | `%APPDATA%\vlc\vlc-qt-interface.ini`: profiles in `[ToolbarProfiles]`, active layout in `[MainWindow]`. |
| **VLC 4 master** [S] | Per player model — **Video player, Audio player, Mini player** — separate **Left / Center / Right** zones. Spacers; no arbitrary separators beyond spacer widgets. | QML **Toolbar Editor** (825 px wide, 600 px tall, 400 px minimum height): profile combo, **Clone / New / Delete**, player tabs, three lanes, palette below (“Drag items below to add them above”). | Built-in **Default, Minimalist, One-liner, Simplest, Classic**; Empty template; clone/new/delete; deleting all profiles restores defaults. | Built-in icon set only. | `QSettings` profiles array (`Name`, `Model`) + `SelectedProfile`, in VLC's Qt interface settings (`vlc-qt-interface.ini` on Windows). |
| **IINA 1.5 / develop** [S][D] | One secondary OSC toolbar only: drag from **Available** into **Current**, reorder, drag out to remove. **Max 5 icons.** Core transport/volume/seek stay fixed. 1.5 adds Layout pane / Compact Interface. | Settings › UI › On Screen Controller › **Customize** sheet: current row, available row, **Restore Defaults**, OK / Cancel. Dropping outside “poofs” the icon. | **No named presets.** Default toolbar = Plugins, PiP, Playlist, Settings. | Fixed SF Symbols set; no user icons. | macOS `UserDefaults`, key `controlBarToolbarButtons` (array of enum ints; unknown values dropped on load). |
| **PotPlayer** [C] | Skin-driven: layout, buttons, sliders, sprite images. Hiding or adding a button means editing the skin's XML (`VideoSkin.xml`, `BottomVideo.txt`, `CmdID` entries) and repacking. No built-in drag-drop toolbar editor documented. | Skins menu / Preferences › General › Skins; **Open Skin Folder**; skin authoring via zip + XML + PNG. | No user toolbar presets; the skin *is* the preset. | Skin artwork (PNG sprite sheets) — fully custom, but manual. | Skin files (`*.dsf`, zip archives) in `Skins` under the PotPlayer install folder. |
| **KMPlayer desktop** [D][C] | Skin/theme selection; button placement baked into the skin. Official desktop guidance shows Skins › Color Themes, `touch.ksf`, Built-in Skin. No desktop per-button editor documented. | Right-click › Skins / Color Themes. The 2021 official “Quick Button” editor (pick, reorder) is **KMPlayer mobile app**, not desktop. | No desktop toolbar presets; skin packages (`.ksf`). | Skin artwork; swappable via skins. | Skins folder under the KMPlayer install directory; selected skin in app settings. |
| **Winamp 5** [D][C] | No user-level button customization. Classic skins are fixed 275×116 sprite sheets (`.wsz`); Modern/Bento skins are freeform `.wal` XML + PNG + optional MAKI scripting. Users choose skins, color themes and touch skin. | Options › Skins or Preferences › Skins (installed skins, skins directory, random skin, rename/uninstall); skin authored externally. | No toolbar presets; skin = full look. | Skin bitmaps; entirely skinner-controlled. | `.wsz` / `.wal` files in the Skins folder; preferences select the current skin. |
| **mpv built-in OSC** [S] | Layout (`bottombar`, `topbar`, `box`, `slimbox`, floating variants), visibility, scale, colors, seekbar style, **`icon_style` = layout / classic / fluent**, custom buttons via `custom_button_N_content` + commands. | Text config: `script-opts/osc.conf` in mpv's user directory or `--script-opts`; no GUI editor. | No named presets; swap config files/flags. | Three bundled sets in the mpv OSD font; no arbitrary icon packs. | `script-opts/osc.conf` in mpv config directory (Windows installer uses AppData). |
| **uosc** (mpv script) [S] | Configurable controls bar as a comma list: shorthands, `command:` / `toggle:` / `cycle:` buttons, **`gap`**, **`space`**, conditional visibility (`<video,audio>subtitles`, etc.), badges, tooltips; volume left/right/none; top bar. | Text config `uosc.conf`; menu built by commenting `input.conf`. | No named UI presets. | Material Icons (Rounded) by icon name; fixed meaning per chosen icon. | `script-opts/uosc.conf` in mpv config directory. |
| **foobar2000 Default UI** [C] | Toolbar buttons via right-click toolbar › **Customize Buttons**: choose from Available Commands, add/remove, layout/icons; custom `.ico` per button; whole-window **Layout Editing Mode** adds toolbar headers, panels, splitters. | Right-click context dialogs + WYSIWYG layout editing mode; no drag palette. | Theme export/import `.fth` (can include toolbar layout); Quick Appearance presets. | Per-button custom `.ico` (community reports 16–32 px; 16 px safest). | Theme export `.fth`; working layout `theme.fth` in install folder; UI settings in foobar2000 profile. |
| **foobar2000 Columns UI** [C] | Buttons toolbar: Add / Remove / Move Up / Move Down; command picker includes **Separator**, blanking button, main-menu items; per-button image/hot image/text; image or text+image display; layout presets. | Context menu › Customize: list, details, Tools. Add-command picker is searchable in 3.7 beta. | **Save to file / Load from file / Add from file** (`.fcb`, embedded images or paths); layout presets. | Custom BMP/PNG per button, all images same size (default 16×16); normal + hot state. | `.fcb` files for button sets; FCL for full layout. |
| **YouTube web** (reference, not customizable) [S] | Fixed bar. No user toolbar editor. | Left: play/prev-next, time pill (elapsed/total, click toggles). Right capsule: autoplay/captions/settings/theatre/fullscreen/miniplayer/overflow as available. Small mode: 32 px buttons, prev/next hidden. | None. | Fixed 24 px SVG glyphs. | N/A. |

### 1.2 What each reference teaches

- **VLC 3 is the cautionary tale and the proof of demand.** It proves users want to add Snapshot, remove clutter and save layouts; it also shows the cost of a full editor: two toolbar lines + four tab types + spacers/expanding spacers/splitters + profile management, and a dialog that looks like a desktop publishing tool. VLC Help still has to warn users to save a profile first in case they “mess it all up”. ([VLC Help][vlc-help], [VLC 3 source][vlc3-src])
- **VLC 4 is the best modern layout model — but heavier than our v1 needs.** Three zones per player model (left/center/right) matches our own three-zone grid, and per-player tabs solve video vs audio vs mini player cleanly. But it also exposes 30+ controls and spacer widgets, with separate profiles per player model. It is the right **v2** reference, not the v1 screen. ([ToolbarEditor.qml][vlc4-editor], [profile model][vlc4-model])
- **IINA is the closest match to a casual player.** One fixed transport, one small editable secondary toolbar, max 5 icons, drag reorder/add/remove, Restore Defaults, no named presets, no separators. Its current source lists 9 available buttons but defaults to only 4. That is a strong precedent for a capped, opinionated palette. ([IINA toolbar sheet][iina-sheet], [IINA preferences][iina-pref])
- **Skin systems give unlimited freedom and almost no usable customization for a casual watcher.** PotPlayer, KMPlayer and Winamp users pick skins; changing a button means editing XML/sprite sheets or installing a different skin. Winamp Modern skins are essentially small applications (XML + MAKI), not a toolbar preference. Winamp/PotPlayer also store skins inside the install or a user-chosen Skins folder — an anti-pattern for per-user preferences. ([PotPlayer SuperUser][pot-superuser], [PotPlayer skins][pot-vh], [Winamp Help][winamp-help], [Winamp skinning guide][winamp-guide])
- **mpv/uosc is the power-user ceiling.** uosc's `controls=` string — ordered list with explicit `gap`, `space`, conditional visibility and per-button commands — is close to how a toolbar model should be shaped internally, but it is configured by hand in a text file. Our Settings UI should generate that kind of model, not ask users to edit config. ([uosc.conf][uosc-conf], [mpv OSC manual][mpv-osc])
- **foobar2000 proves icon and separator demand exists, and that it fragments consistency.** DUI and Columns UI both allow custom bitmap icons; Columns UI also has a Separator command and `.fcb` import/export. The result is a toolkit where every button can look different. It also shows the value of a real export file (`.fth`, `.fcb`) for backup. ([Columns UI buttons][cui-buttons], [DUI wiki][dui-wiki], [fb2k_icons][fb2k-icons], [foobar layout][foobar-layout])
- **YouTube shows what a default bar should feel like.** Core transport and volume are visible without configuration, utilities live on the right, fullscreen sits at the far right, and low-frequency actions go to overflow. It is not customizable, so it is a reference for **defaults and grouping**, not for an editor. ([player-teardown.md](player-teardown.md) §2.1, [control-buttons.md](control-buttons.md) §1)
- **Mass-market modern players mostly do not offer toolbar customization at all.** YouTube, Netflix, Spotify desktop, Plex, Jellyfin, Windows 11 Media Player and Apple TV ship fixed bars ([player-teardown.md](player-teardown.md) §2). The modern exceptions are desktop-leaning: IINA 1.5 (capped secondary toolbar), VLC 4 (structured profile editor) and mpv/uosc (config). That is why v1 should lead with **presets, safe defaults and a small Custom slot**, not an editor-first screen.

---

## 2. How customization UI is usually structured

### 2.1 The established pattern

Every real layout editor in this survey follows the same skeleton:

1. **A dedicated modal or sheet, not a cramped settings row.** VLC uses a Toolbar Editor window; IINA uses a sheet opened from Settings › UI; foobar2000 opens a dialog from the toolbar context menu. The editor is bigger than the settings control that launches it.
2. **A current-items area and an available-items palette.** IINA calls them Current / Available; VLC shows lanes with “Drag items below to add them above”; foobar2000 shows a button list plus an Available Commands picker. Hidden items should appear only in the palette, not be duplicated.
3. **Direct manipulation plus a simple alternative.** Drag from palette to bar, drag within the bar to reorder, drag out (or a remove control) to hide. IINA shows a placeholder and animates neighbors; VLC 4 has a dragged ghost and auto-scroll. None of them force drag-only operation: lists/buttons exist alongside.
4. **A live preview.** VLC 3 has a Preview panel; IINA shows the toolbar row as it will appear; VLC 4's editing lanes *are* the preview. Users should never have to close the dialog to see whether a button fits.
5. **A small set of presets plus one custom slot.** VLC has built-in styles and user profiles. IINA has no named presets, only default/current + Restore Defaults. For a casual app, 3 built-ins + 1 auto-saved Custom gives the benefit without profile management.
6. **Restore Defaults, Done and Cancel.** IINA's sheet has Restore Defaults / OK / Cancel; VLC 4 explicitly restores built-in styles when profiles are deleted; VLC 3 has Close/Cancel and expects users to save a profile before experimenting. A reset must be obvious and scoped.

### 2.2 Reorder, visibility, separators, left/right clusters

| Mechanism | What references do | Recommendation for us |
| --- | --- | --- |
| **Toggle visibility** | IINA: drag into Current to show, drag out to hide. VLC: add/remove widgets in lanes. uosc: add/remove IDs from `controls=`. | Keep a **palette of hidden buttons**; dragging in shows, dragging out hides. Every bar chip also has a context/remove action (“Hide from bar”), and the palette item has an “Add” action. Visibility is never drag-only. |
| **Drag to reorder** | IINA: insertion placeholder, 0.25 s neighbor shift; VLC 4: ghost + placeholder + auto-scroll. | Yes, within and between Left and Right lanes: 2 px accent insertion caret, dragged chip at ~75% opacity, neighbors shift 140–160 ms; instant under reduced motion. Also provide “Move earlier / later” and “Move to left / right cluster” context actions. |
| **Separators / spacers** | VLC has Spacer (fixed gap), Expanding Spacer (pushes groups apart) and Splitter (vertical line); Columns UI has a Separator command; foobar2000 DUI uses splitters in Layout Editing Mode. uosc has `gap` and `space`. | **No in v1; not in the default palette in v2 either.** Our three-zone grid already provides grouping: 8 px around the transport, 4 px inside clusters, locked anchors. YouTube's fragmented capsule bar is the cautionary example of adding containers/dividers until the bar reads as separate islands ([control-buttons.md](control-buttons.md) §2.2). If testing later demands a divider, the most we would allow is one 1 px hairline **between optional items inside a cluster**, never an expanding spacer (the grid owns edge/center alignment). |
| **Left / right clusters** | VLC 4 splits each player model into Left / Center / Right zones; our own bar already uses a 1fr / auto / 1fr grid with a centered transport. | Expose **Left and Right lanes** in the editor. Center stays fixed and visibly locked. Left cluster = `[optional items, left→right][Volume]`; right cluster = `[optional items, left→right][More][Fullscreen]`. Optional items can move between Left and Right; they cannot be dropped after Volume, between More and Fullscreen, or into the center. |

### 2.3 Accessibility and error prevention

- WCAG 2.2 SC 2.5.7 (Dragging Movements, AA) requires a single-pointer alternative for any function that uses dragging. Every drag action in our editor therefore has a non-drag equivalent: palette “Add” / “Add to…” menu, chip context menu with **Move earlier / Move later / Move to Left / Move to Right / Hide from bar**, and Enter/Space/Delete on a focused chip. ([WCAG 2.5.7][wcag-drag])
- Chips must be real buttons/list items with accessible names (“Snapshot, right cluster, 2 of 4”); the live preview is `aria-hidden` and pointer-events off, like the existing style and theme preview tiles in [settings-ia.md](settings-ia.md).
- The editor cannot empty the bar: pinned anchors are not in the palette and have no remove action.
- Two escape hatches exist for any hidden optional action: keyboard shortcuts (where defined) and the **More** menu fallback (§3.2). Hiding Tracks, for example, never makes it unreachable by mouse.

### 2.4 What not to copy

- **Do not copy VLC 3's two-line main toolbar.** Our overlay band is 112 px total with one 72 px control row; two rows would double chrome and cover video.
- **Do not copy VLC 4's per-player profile management in v1.** Video, audio-only, mini player and PiP should not each need a separate profile; that is a v2 advanced option at most.
- **Do not copy PotPlayer/KMPlayer/Winamp skin-level button editing.** We ship one product design and icon style; skin XML is a separate product, not a settings feature.
- **Do not copy foobar2000/Columns UI custom bitmap icons or separators.** They are the main sources of visual inconsistency in those UIs.
- **Do not copy IINA's hardest constraint literally (“5 icons” with no clusters).** Our bar has room for 7 left-cluster icons plus the volume widget and 10 right-cluster controls at 1280 px; a cap of 6 optional items per cluster plus overflow gives room without unbounded sprawl. IINA's *spirit* — fixed core, small palette, default only 4 — is right.

---

## 3. Proposed Settings › Controls

### 3.1 Scope and mental model

Three independent choices, on three surfaces:

| Choice | Where | Examples | What it changes |
| --- | --- | --- | --- |
| **Control style** | Settings › Controls (existing card) | Clean / Bubbly | Rest/hover/pressed treatment of buttons. |
| **Toolbar preset + layout** | Settings › Controls (new card) + Customize dialog | Default / Minimal / Compact / Custom | Which secondary buttons appear, and in which cluster/order. |
| **Theme / opacity** | Settings › Appearance | Ion Prism, Violet Arc, etc. | Colors, surfaces, glass. |

- Customization applies to the **main player control bar**, in both windowed and fullscreen playback. Same layout in fullscreen; we do not ship the separate VLC-style “Fullscreen Controller” editor in v1.
- The **mini player** and **PiP** keep their own small fixed control sets; they are not configured here.
- **Preset changes** in the Controls card apply immediately to the player. **Edits inside the Customize dialog** are staged in a draft and committed on **Done**; **Cancel / Esc / X** discards them, matching IINA/VLC modal behavior. The draft only ever writes to Custom; a built-in selected before opening is copied, never modified.

### 3.2 Bar anatomy: pinned anchors vs optional slots

Default bar, left to right:

```text
LEFT CLUSTER                 CENTER (fixed)                       RIGHT CLUSTER
[optional Left items] [Volume]   [−10] [Prev] (Play) [Next] [+10]   [optional Right items] [More] [Fullscreen]
                                  40    40    64     40    40
Queue  Tracks   mute+slider      skip prev play next skip          Speed(1× pill) Snapshot   ⋯      ⛶
```

**Pinned anchors (never in the palette, never removed, never overflowed):**

| Anchor | Position / size | Why pinned |
| --- | --- | --- |
| **Transport core** — Skip back, Previous, Play/Pause, Next, Skip forward | Center; 40 / 40 / 64 / 40 / 40, 8 px gaps. Skip glyphs carry the dynamic step number. | Primary job of a player; centered relative to the window, not relative to clusters. |
| **Volume** — mute button + slider | End (right edge) of Left cluster; 40 px icon + 4 px gap + slider 96 / 80 / 72 px. | YouTube/Windows convention moved volume next to playback; keeps the bar usable for mouse-only users. Slider width adapts automatically; no user size setting. |
| **More** — `…` | Immediately left of Fullscreen; 40 px. | Single secondary menu and the overflow target; replaces a second overflow chevron. |
| **Fullscreen** | Far right; 40 px. | Essential window action and edge target (same far-right placement as YouTube). Icon reflects state. |

**More menu structure (stable, never empty):**

1. **Mini player**
2. **Picture in picture**
3. **Loop**
4. **Media information**

Then, only when applicable, a divider and the fallback items for optional buttons that are currently **hidden** or **overflowed**: Playback speed submenu, Save snapshot, Toggle Bookmark, Playqueue, Tracks. Optional items pinned to the bar are *also* allowed to stay in More's four fixed entries (duplicates are intentional; More stays predictable). The palette labels in the editor mirror the tooltip labels used on the bar.

### 3.3 Button catalog

**Configurable items (the entire v1 palette):**

| ID | Tooltip / label | Type & width | Default location | Action / state | If hidden or overflowing, in More |
| --- | --- | --- | --- | --- | --- |
| `queue` | Playqueue | 40 px icon | Left | Toggles right Playqueue drawer; active accent. | “Playqueue” toggles the drawer. |
| `tracks` | Tracks | 40 px icon | Left | Toggles Tracks drawer (`T`); active accent. | “Tracks” toggles the drawer. |
| `speed` | Playback speed (`1×`) | **48 px text pill**, 32 px tall | Right | Opens speed menu (0.25×–5×; `[` `]` step). Accent text/dot when ≠ 1×. Not an icon slot. | “Playback speed” submenu with the same presets + check mark. |
| `snapshot` | Snapshot | 40 px camera icon | Right | Click saves original-size frame (`S`); chevron/right-click offers Save frame / Copy frame. Toast confirms. | “Save snapshot”. |
| `bookmark` | Bookmark | 40 px icon | Hidden (off) | Toggles bookmark at current time (`B`); accent when active. **Only in palette once the Bookmark feature ships** (already called an optional future toolbar item in `to-do.md`). | “Bookmark” toggle. |
| `mini-player` | Mini player | 40 px icon | More | Switches to mini player. | Already in More (fixed). |
| `pip` | Picture in picture | 40 px icon | More | Toggles OS PiP. | Already in More (fixed). |
| `loop` | Loop | 40 px icon | More | Cycles/sets loop state; accent when active. | Already in More (fixed). |
| `media-info` | Media information | 40 px icon | More | Opens Media information dialog. | Already in More (fixed). |

**Deliberately not in the palette (v1):**

| Control | Why it stays out |
| --- | --- |
| Play/Pause, Previous, Next, Skip ± step | Pinned core; removing them would defeat a player built for casual watching. |
| Volume / slider, Fullscreen, More | Pinned anchors; volume width is responsive, fullscreen and More are never hidden. |
| Stop | Play/Pause already toggles; YouTube and modern players do not show Stop. |
| Open file / Open folder | Home screen and drag-drop own this action. |
| Shuffle | Lives in the Playqueue panel next to sort/loop; adding it to the bar duplicates queue state. |
| Separate Subtitles / Audio icons | Tracks covers audio, subtitle and video tracks in one drawer; split icons would clutter the bar. |
| Settings gear | Settings is not a playback surface; tray/menu/shortcut is enough. |
| Record, A-B loop, frame-step, Trickplay, zoom/fit/aspect, Stop-after | Advanced VLC/power-user clutter; not built for the casual target. |
| Comments / Notes | No local comment thread exists; a speech-bubble icon reads as captions. |

**Rules for optional items:**

- Each item may appear **at most once** in the bar (dedupe on load: first occurrence wins, left before right).
- **Speed** and **Volume** are controls, not icons: Speed is a 48 px pill; Volume is a composite icon + slider anchor. The editor drags them as single units; all other items are 40 × 40 targets with 20 px glyphs.
- Stateful toggles (Queue, Tracks, Bookmark, Loop) keep the existing Clean/Bubbly toggle spec: accent filled glyph + 6 px dot, `aria-pressed`, never color alone ([control-buttons.md](control-buttons.md) §4.2).
- Speed pill, Queue, Tracks, Snapshot and any optional utility use the same 40 px hit target and 4 px cluster gap as today; no item gets a custom width, label or color.

### 3.4 Presets

| Preset | Left optional | Right optional | Controls visible | Fit at 800 px? | When to use |
| --- | --- | --- | --- | --- | --- |
| **Default** (ship default) | Queue, Tracks | Speed, Snapshot | 12 controls: Volume, Queue, Tracks · transport · Speed, Snapshot, More, Fullscreen | Yes (left 204 ≤ 232, right 180 ≤ 232) | Balanced full bar; matches the approved Clean layout. |
| **Minimal** | — | — | 8 controls: Volume · transport (5) · More, Fullscreen | Yes (116 / 84) | Distraction-free viewing; panels and tools stay reachable from More and shortcuts. |
| **Compact** | — | Speed, Snapshot | 10 controls: Volume · transport (5) · Speed, Snapshot, More, Fullscreen | Yes (left 116; right 180) | Small windows / focus on playback tools; drops the two panel toggles. |
| **Custom** | User-defined | User-defined | User-defined | Depends; overflow handles narrowing | Any edit. Created automatically on first **Done** in Customize; starts as a copy of the preset that was active when Customize was opened. |

**Preset rules:**

- Default, Minimal and Compact are **code constants**, read-only in the UI. They are never written to disk, so app updates can improve them without breaking users (VLC stores defaults in code and uses them as restore targets; [profile model][vlc4-model]).
- Selecting a built-in applies immediately and leaves Custom untouched. Selecting Custom returns to the last saved Custom layout (or a Default copy if none has been saved yet).
- Opening **Customize toolbar…** while a built-in is active edits a *draft copy*; the editor displays a short line: **“Saves as your Custom preset. Default stays unchanged.”** (substitute the active preset name). Done saves the draft to Custom and makes Custom active. Cancel leaves the active preset as it was.
- Custom may end up identical to Default; that is fine. It is still the user's saved slot until Reset or until they edit again.
- No automatic preset switching based on window width in v1. Narrow widths are handled by responsive volume-slider width and overflow into More; switching presets behind the user's back would make buttons move unexpectedly.

### 3.5 Controls page layout

The current Controls page ([settings-ia.md](settings-ia.md) §4.3) has one full-width Control style card with two 448 px live tiles, then the Keyboard shortcuts card. Adding a third full-width card would push the page well past the 672 px Settings window. Recommended layout: **two equal cards in row 1** (Toolbar + compact Control style), then the full-width Keyboard shortcuts card. At the 1120×672 shell the content is 820 px wide, so each row-1 card is ~398 px (24 px gutter).

```text
Controls
┌─ Toolbar ───────────────────────────┐  ┌─ Control style ─────────────────────┐
│ [ live mini player bar preview ]    │  │ ┌────────────┐ ┌────────────┐       │
│                                     │  │ │ preview    │ │ preview    │       │
│ Preset                              │  │ │ Clean      │ │ Bubbly     │       │
│ [Default][Minimal][Compact][Custom] │  │ └────────────┘ └────────────┘       │
│ [ Customize toolbar…            ]   │  │ ◉ Clean   ○ Bubbly                  │
└─────────────────────────────────────┘  └─────────────────────────────────────┘
┌─ Keyboard shortcuts ──────────────────────────────────────────────────────────┐
│  Two-column reference, unchanged                                              │
└───────────────────────────────────────────────────────────────────────────────┘
```

- **Toolbar card:** heading; real bar preview (~84–96 px tall) rendered by the same player-bar component in the current theme/style, static and `pointer-events: none`; 40 px four-option segmented control **Default | Minimal | Compact | Custom** (single-select radio semantics); full-width secondary button **Customize toolbar…**.
- The preview updates immediately when a preset is selected and when Customize is committed. If the current window width would overflow the custom layout, the preview shows the collapsed state and a one-line caption beneath it: **“Extra buttons move to More in narrow windows.”** (no warning banner, no modal).
- **Control style card:** two compact live tiles side by side instead of one full-width pair; Clean selected by default, Bubbly optional, same radio behavior as today. This keeps the row height near the Toolbar card (~260 px) and the whole page inside the 672 px shell. If the team keeps the existing 448 px tiles, let the pane scroll; do not remove the Toolbar card to preserve the height.
- **Keyboard shortcuts card:** remains read-only. Do not add a “Reset toolbar” button on the page; reset lives in the Customize dialog (and is confirmed there) to avoid destructive clutter in the card.
- At narrow window widths the two row-1 cards collapse to one column and the pane scrolls, consistent with [settings-research.md](settings-research.md).

### 3.6 Customize toolbar dialog

Inside the Settings window as a centered modal overlay (scrim over Settings content), target ~720 × 520 px, radius 16, `surface`/`elevated` tokens, focus trapped, Esc = Cancel. At the 800×500 minimum the dialog fills `calc(100% - 48px)` with internal scroll. Not a separate OS window.

```text
┌ Customize toolbar ────────────────────────────────────────────────────── × ┐
│ Saves as your Custom preset. Default stays unchanged.                       │
│                                                                            │
│ ┌ Live preview · 1280 px ─────────────────────────────────────────────────┐ │
│ │ [Queue][Tracks][Vol ────] | [−10][Prev][▶][Next][+10] | [Speed][Snap][⋯][⛶] │ │
│ └──────────────────────────────────────────────────────────────────────────┘ │
│                                                                            │
│  LEFT CLUSTER                                  RIGHT CLUSTER                │
│ ┌ drag items here ─────────────────────────┐  ┌ drag items here ─────────┐  │
│ │ [Queue ×] [Tracks ×]     🔒 Volume        │  │ [Speed ×] [Snapshot ×]    │  │
│ └───────────────────────────────────────────┘  └───────────────────────────┘  │
│  CENTER · locked:  [−10] [Prev] [Play] [Next] [+10]      [More][Fullscreen]🔒│
│                                                                            │
│  Available buttons                                                          │
│  [Bookmark]  [Mini player]  [Picture in picture]  [Loop]  [Media information]│
│                                                                            │
│  Reset to Default                                          [ Cancel ] [Done ]│
└────────────────────────────────────────────────────────────────────────────┘
```

**Interaction spec:**

- **Lanes:** Left and Right are drop targets showing the ordered chips. Locked anchors are rendered as ghosted chips with a lock icon: Volume at the right end of the Left lane; More and Fullscreen as a locked pair to the right of the Right lane. Center is a static locked strip below the lanes, not a drop target. Dropping over Center/anchors shows a forbidden cursor and no placeholder.
- **Add / reorder:** dragging a palette chip over a lane inserts a 2 px accent caret between chips and pushes neighbors aside; dropping places it there. Dropping a lane chip outside a valid lane returns it to its previous position. Reordering within a lane and moving a chip across lanes both work.
- **Hide:** dragging a chip back to Available removes it from the bar; chip context menu, Delete key when focused, or the chip's small × button also hides it. Hidden chips appear in Available in their canonical palette order, not in their old slot.
- **Non-drag path:** each chip is a focusable button. Enter/Space opens a menu with **Move earlier**, **Move later**, **Move to Left cluster / Right cluster**, **Hide from bar**. Each palette item has an Add action/default placement plus **Add to Left / Add to Right** in its menu. Keyboard and screen-reader users can complete every layout change without dragging ([WCAG 2.5.7][wcag-drag]).
- **Limits:** maximum **6 optional items per cluster** (counting Speed/Snapshot etc., not anchors). At the cap, additional drops into that lane are refused and a short inline line under the lane reads **“Left cluster is full (6 optional buttons). Move one out first.”** Total palette is 9 items in v1 including bookmark.
- **Live preview:** renders the draft at a representative wide width (~1280) and updates on every change. Optional compact indicator under the preview if the user has added more than the Default set is unnecessary; overflow is explained on the Controls card. Do not add a width slider.
- **Done:** validate/dedupe, save Custom = draft, set `activePreset = "custom"`, apply to the player, close. **Cancel / Esc / X:** discard draft, close, active preset unchanged. **Reset to Default:** destructive action in the footer left, active when the active preset is not Default or Custom differs from Default; opens a small confirm: **“Reset toolbar to Default? Your Custom layout will be replaced.”** Confirm resets saved Custom to the Default copy and sets active Default, applies, and closes the modal. It does not touch any other setting.
- **What the modal does not show:** no toolbar position (top/bottom), no line count, no opacity/colors, no button size, no icon picker, no separator palette, no script box, no per-file rules. This is deliberate scope protection.

### 3.7 Default vs advanced configuration

| Tier | What is configurable | Where |
| --- | --- | --- |
| **Everyday (v1)** | Preset; show/hide optional buttons; drag reorder within Left/Right; move between Left and Right; Reset to Default. | Settings › Controls › Toolbar + Customize modal. |
| **Pinned / automatic (never exposed)** | Transport core, Volume + slider width, More and Fullscreen anchors, overflow into More, hit targets, gaps, toggle colors, keyboard shortcuts. | Code. |
| **Advanced (v2 candidates)** | Named custom presets (save as/clone/rename/delete), export/import JSON, optional per-mode layouts (main vs mini player vs audio-only), optional separator item if user tests demand it, curated alternate icon set. | v2 Customize dialog “Advanced” disclosure or preset menu. |
| **Rejected for now** | Skin/XML editing, arbitrary bitmap icon packs, two-line toolbars, top/bottom toolbar position, custom button size/color/opacity, scriptable actions, per-file toolbar rules. | Not planned; revisit only with evidence. |

---

## 4. Slot budget and responsive behavior

### 4.1 Geometry constants (current clean bar)

- Control row height **72 px** inside the 112 px overlay band; outer row padding **24 px** each side; grid `1fr auto 1fr` with **16 px** column gaps ([design.md](../design.md) §4.3).
- **Center** = four 40 px icon controls + one 64 px Play/Pause + four 8 px gaps = **256 px**.
- **Side budget per cluster** at window width `W`: `(W − 48 − 256 − 32) / 2 = (W − 336) / 2` px.
- **Left cluster gap** 4 px; **Right cluster gap** 4 px.
- Widths: ordinary optional icon **40 px**; **Speed pill 48 px** (32 px tall); **Volume** composite = 40 px icon + 4 px internal gap + slider **96 px** at ≥1200 px, **80 px** at 960–1199 px, **72 px** at 800–959 px = **140 / 124 / 116 px**; **More 40 px**; **Fullscreen 40 px**.
- Adding one more icon to a cluster costs **44 px** (4 px gap + 40 px width). A Speed pill costs 52 px in a cluster that does not already contain it, i.e. **4 px more than an icon**.

### 4.2 How many slots fit

| Window width | Side budget (each) | Default Left width | Spare Left slots | Default Right width | Spare Right slots | **Spare icon slots beyond Default** | Max controls if all slots filled (including anchors) |
| --- | --- | --- | --- | --- | --- | --- | --- |
| **1280 px** (default) | 472 px | 228 px (96 slider) | **5** | 180 px | **6** | **11** | 23 controls (12 default + 11) |
| **1200 px** | 432 px | 228 px (96 slider) | **4** | 180 px | **5** | **9** | 21 |
| **960 px** | 312 px | 212 px (80 slider) | **2** | 180 px | **3** (exactly 312) | **5** | 17 |
| **800 px** (minimum) | 232 px | 204 px (72 slider) | **0** | 180 px | **1** | **1** | 13 |

- **Default fits at every supported width** with no overflow: at 800 px, Left uses 204 of 232 px and Right uses 180 of 232 px. Minimal and Compact also fit.
- At 1280 px, **Default leaves room for 5 extra optional items on the left and 6 on the right**. That is plenty for the entire v1 palette even without relying on overflow; the cap of 6 per cluster exists to keep the editor and bar from becoming a VLC-style toolkit, not because 1280 px cannot fit more.
- These counts are for the main window/fullscreen bar at the listed CSS widths. Fullscreen on wider displays has more room; the minimum-window behavior is governed by the same rules. The preview should evaluate overflow at an actual reference width (use the player's real width), not hard-coded breakpoints.

### 4.3 Responsive overflow into More

When a cluster's optional items plus anchors exceed its side budget at the current window width, remove optional items from display **from the outside inward** and append them to the More menu fallback list:

- **Left cluster:** optional order is outer → inner (e.g. `Queue, Tracks, [new item], Volume`). The item farthest from the transport — `left[0]` first, then `left[1]`, etc. — overflows first. This keeps the buttons nearest the transport (Tracks/Volume) stable.
- **Right cluster:** optional order runs inner → outer from left to right (`Speed, Snapshot, [new item], More, Fullscreen`); the farthest from the transport is the **last** element of `right[]`, so `Snapshot` overflows before `Speed`, and a newly appended item overflows first. Anchors More and Fullscreen stay.
- Overflow happens at runtime only. Resizing **never rewrites** the saved Custom layout; widening the window brings items back from More.
- If both a hidden item and an overflow item are in More, keep a deterministic order: hidden items first in palette order, then overflow items in overflow order. Submenus apply to Speed; a direct action applies to Snapshot/Bookmark/Queue/Tracks.
- **Do not** solve narrow widths by shrinking the transport below 40 px targets, overlapping side clusters, hiding Play, or scaling the 64 px Play button. If an impossible state is loaded from hand-edited JSON, drop optional items until each cluster fits.
- Default bar at 800 px needs no overflow. A Custom layout with many right-cluster items overflows gracefully at 800 and returns at 1280.

---

## 5. Icons, presets and persistence

### 5.1 Are icons customizable? Recommendation: visibility and order only in v1

**V1 ships no icon picker and no icon packs.** Reasons:

- Our design canon requires **one consistent icon style and our own icons** (`to-do.md`: “One consistent icon style; our own icons”). Letting users assign arbitrary bitmap/ICO/PNG icons produces the foobar2000/Columns UI/old Winamp look — mismatched optical sizes, hover sprites missing, inconsistent active states, and poor contrast in dark mode.
- Every optional button except Bookmark already has a fixed, stateful meaning and icon. A picker would mostly invite users to break semantics (e.g. a camera icon on Queue) and creates accessibility problems (tooltip/icon mismatch).
- IINA uses a fixed SF Symbols set, VLC uses its own set, and even mpv offers only complete bundled sets (`layout`, `classic`, `fluent`) rather than per-button arbitrary files. The “choice” users value in mpv's `icon_style` is a coherent family, not a per-button craft project. ([IINA preferences][iina-pref], [mpv OSC manual][mpv-osc])
- Clean vs Bubbly already covers the visual taste users ask for at rest; icon packs would multiply QA and licensing work for little gain.

**Where icons could go next (v2, evidence-gated):**

- A **curated alternate icon set** shipped complete by us (every bar/More/state glyph, same 20 px grid, same optical weight), selectable as e.g. “App default / Filled” — never per-button uploads. This is the mpv `icon_style` model at small scale.
- If plugin-contributed toolbar buttons ever ship, restrict them to our app icon font / approved symbol set, one button per plugin, opt-in by dragging into the bar — the same guardrails proposed for IINA plugins ([IINA issue #6208][iina-plugins]).
- Custom bitmap uploads: not planned.

### 5.2 Can presets be saved?

- **V1:** built-in three + **Custom** (single auto-saved editable slot). Custom is saved automatically on Done; no name field, no Save button, no profile dropdown. Built-ins cannot be overwritten. Reset to Default replaces Custom; Cancel never writes.
- **Why not named profiles in v1:** IINA has no named presets and is the closest modern reference; VLC's profile management is powerful but brings clone/new/delete/dirty-state UI and profile drift. For one user on one Windows PC, three built-ins + one Custom covers “simple” and “my setup” without profile management.
- **V2:** add a preset menu in the Customize dialog: **Save as new preset…**, **Clone**, **Rename**, **Delete**, with unique-name handling (VLC appends ` (n)` automatically; [profile model][vlc4-model]); plus **Export presets… / Import presets…** to a JSON file for sharing/backup. Keep at most, say, 8 custom presets; built-ins remain read-only. Do not allow deleting the last custom preset or editing built-ins in place.

### 5.3 Where a Tauri app should store this on Windows

Windows has two per-user app-data roots: **Roaming** (`%APPDATA%` = `%USERPROFILE%\AppData\Roaming`, known folder `FOLDERID_RoamingAppData`) for application-specific data that can roam with a user profile, and **Local** (`%LOCALAPPDATA%` = `%USERPROFILE%\AppData\Local`, `FOLDERID_LocalAppData`) for local, non-roaming data. ([Microsoft CSIDL][ms-csidl], [KNOWNFOLDERID][ms-known])

Tauri 2 resolves the roots as follows ([Tauri path API][tauri-path], [PathResolver source][tauri-pathsrc]):

| Tauri API | Windows resolution | What we use it for |
| --- | --- | --- |
| `app_config_dir()` | `${FOLDERID_RoamingAppData}\<bundle-id>` → **`%APPDATA%\<bundle-id>`** | **`settings.json`** — all preferences, including `toolbar` (active preset + Custom). |
| `app_data_dir()` | `${FOLDERID_RoamingAppData}\<bundle-id>` → **`%APPDATA%\<bundle-id>`** | Same root; fine if the app treats data and config as one roaming folder. Do not put large files here. |
| `app_local_data_dir()` | `${FOLDERID_LocalAppData}\<bundle-id>` → **`%LOCALAPPDATA%\<bundle-id>`** | WebView2 user data (Tauri's default on Windows/Linux), caches, downloaded thumbnail cache, crash/local state. |
| `app_cache_dir()` | `${FOLDERID_LocalAppData}\<bundle-id>` → **`%LOCALAPPDATA%\<bundle-id>`** | Cache subfolder (e.g. thumbnails, snapshot preview cache); on Windows this shares the Local root with `app_local_data_dir()` unless `appDirectoriesOverride` is configured. |
| `app_log_dir()` | `${FOLDERID_LocalAppData}\<bundle-id>\logs` | Logs only. |

- `<bundle-id>` is the **`identifier`** from `tauri.conf.json` (e.g. `com.richmond108.<appname>`), not the display name. Pick it before Alpha 1: renaming it later moves `%APPDATA%\<id>` and orphans users' settings.
- **Roaming is right for toolbar presets:** the file is tiny, user-authored, and should follow a Windows user across domain machines. **Local is right for caches/logs/WebView data:** they are machine-specific, large, and regenerable.
- **Do not** store presets in `Program Files`/the install directory (read-only under normal installs; Winamp/PotPlayer skin-in-install is a legacy pattern), in the registry (harder to back up/reset), or in `%LOCALAPPDATA%` (won't roam; semantically wrong for preferences).
- **If using `tauri-plugin-store`:** relative store paths resolve against `BaseDirectory::AppData`, so `load('settings.json')` already lands in `%APPDATA%\<bundle-id>\settings.json`. That matches the recommendation. Caveat: its `Store::save()` writes with a direct `fs::write` (not atomic temp-file + rename) and auto-saves after a debounce; a crash/power loss during write can truncate the file. Either manage the settings file in Rust with atomic write + backup, or use the store plugin but keep the `.bak` recovery below. ([Store docs][tauri-store], [store source][tauri-storesrc])

### 5.4 Proposed settings schema (v1)

```json
{
  "schemaVersion": 1,
  "toolbar": {
    "activePreset": "default",
    "custom": {
      "left": ["queue", "tracks"],
      "right": ["speed", "snapshot"]
    }
  }
}
```

- `activePreset`: `"default" | "minimal" | "compact" | "custom"`.
- `left` / `right`: ordered arrays of optional item IDs in **visual left-to-right order** (left cluster sits before the locked Volume anchor; right cluster sits before the locked More + Fullscreen pair). Anchors are never stored. Absent arrays default to the Default layout.
- Built-in layouts are **not** stored: `default = {left:[queue,tracks], right:[speed,snapshot]}`, `compact = {left:[], right:[speed,snapshot]}`, `minimal = {left:[], right:[]}`. `custom` is initialized to a copy of Default if absent.
- Use **stable string IDs**, not enum integers (IINA maps raw ints back to cases and silently drops unknown values; strings make migrations and export files self-describing; [IINA preferences][iina-pref]).
- Load defensively: reject files over a small size cap (e.g. 256 KB); ignore unknown IDs; dedupe (first wins, left before right); cap each array at 6; if `activePreset` is invalid or points to a missing custom, fall back to `"default"`; if `custom` is malformed, replace it with the Default copy. A malformed toolbar section must never crash the player or empty the bar.
- JSON is UTF-8, no BOM. Keep file human-readable so power users and support can inspect it.

**V2 extension (compatible with v1):** bump `schemaVersion` to 2 and add `toolbar.presets: [{ "id": "…", "name": "My setup", "left": [...], "right": [...] }]`, optional mode layouts (`"modes": { "main": …, "mini": … }`), and optional `"iconSet": "default"`. V1 files migrate by wrapping `custom` into the `presets` list and keeping `activePreset`. Unknown future fields should be preserved on write when practical.

### 5.5 Backup, corruption and reset behavior

| Event | Behavior |
| --- | --- |
| **Normal save** | Atomic write: serialize to `settings.json.tmp` in the same directory, flush, then replace `settings.json`; keep the previous valid file as `settings.json.bak` (one generation). If the chosen implementation uses `tauri-plugin-store`, still rotate a `.bak` copy before/after saves because the plugin's own save is a direct write. |
| **App launch** | Read `settings.json`; on parse/validation failure, try `settings.json.bak`; if that fails, rename the bad file to `settings.json.corrupt-<timestamp>` (do not delete it), start from defaults, and log a non-fatal diagnostic. The UI shows Default toolbar; no blocking error dialog. |
| **Reset to Default** | Inside the Customize dialog footer (and only there), active only when `activePreset != "default"` or `custom != defaultCopy`. Confirmation names the consequence: “Reset toolbar to Default? Your Custom layout will be replaced.” On confirm: `custom = defaultCopy`, `activePreset = "default"`, apply immediately, close dialog. Other settings, theme and Control style are untouched. |
| **Selecting Default preset** | Non-destructive: switches `activePreset` to Default, keeps saved Custom for later. Selecting Custom later restores it. |
| **Cancel in editor** | Never writes; if the original active preset was a built-in, it remains active and unchanged. |
| **Export / Import** | **V2.** Export the toolbar object (built-in + custom presets in v2) as a single human-readable `.json` via the OS save dialog; import validates IDs/limits and shows a summary before applying. V1 relies on automatic `.bak` + `%APPDATA%` roaming; no extra UI needed for a four-button layout. |
| **App update** | `schemaVersion` drives migrations. Built-ins are read from code, so they stay canonical; saved Custom keeps stable IDs; removed/renamed actions are dropped safely and reported only in logs. |
| **Uninstall** | Tauri/NSIS uninstaller should not delete `%APPDATA%\<bundle-id>` unless the user opts into removing personal data; document the folder in About/Help if a “where are my settings?” question appears. |

### 5.6 Where the reference apps store toolbar data

| App | Location / format | Named presets? | Export? |
| --- | --- | --- | --- |
| VLC 3 | `%APPDATA%\vlc\vlc-qt-interface.ini`, `[ToolbarProfiles]` + active layout under `[MainWindow]` | Yes (profile dropdown) | Copying the INI (community backup guide) |
| VLC 4 master | `QSettings` group `ControlbarProfileModel`: `SelectedProfile`, `Profiles` array with `Name` + serialized `Model` | Yes (built-ins + clone/new) | No dedicated toolbar export found |
| IINA | macOS `UserDefaults`, `controlBarToolbarButtons` integer array | No | No |
| mpv / uosc | `script-opts/osc.conf`, `script-opts/uosc.conf` in mpv config dir; uosc installer notes `AppData` on Windows | No (files) | Copy config files |
| foobar2000 DUI | `theme.fth` in install folder; exports `.fth` | Themes / Quick Appearance | **Yes, `.fth`** |
| foobar2000 Columns UI | `.fcb` button-set files; FCL for full layout | Layout presets | **Yes, `.fcb` / FCL** |
| PotPlayer | `Skins\*.dsf` under install folder | Skin files | Share skin |
| KMPlayer | `Skins\*.ksf`; selected skin in app settings | Skin files | Share skin |
| Winamp | `Skins` folder (`.wsz` / `.wal`); configurable skins directory | Skin files | Share skin |

---

## 6. V1 recommendation (ship this)

1. **Ship the pinned-core model.** Transport core, Volume, More and Fullscreen are fixed. Only secondary actions are configurable. Center transport is a locked strip in the editor.
2. **Ship four presets:** Default (Queue, Tracks | Speed, Snapshot), Minimal (no optional), Compact (Speed, Snapshot; no panel toggles), Custom (auto-saved editable slot; draft copy on open; Done saves, Cancel discards). Built-ins are read-only code constants; selecting them applies immediately.
3. **Add a Toolbar card to Settings › Controls:** compact live preview, four-option segmented preset picker, **Customize toolbar…** button. Restructure row 1 as Toolbar + compact Control style to keep the page inside the 672 px shell.
4. **Ship the Customize modal:** Left / Right lanes with locked Volume / More+Fullscreen anchors, palette of 5–9 hidden/secondary buttons, drag add/reorder/remove plus context-menu and keyboard alternatives, 6-per-cluster cap, live preview, Reset to Default with confirmation, Cancel / Done.
5. **Palette v1:** `queue`, `tracks`, `speed`, `snapshot`; `mini-player`, `pip`, `loop`, `media-info` as optional pins while remaining in More; `bookmark` only when the feature exists. Nothing else.
6. **No icon packs, no separators, no spacers, no toolbar position/line settings, no per-mode layouts, no named profiles, no custom sizes/colors in v1.**
7. **Persist** in `%APPDATA%\<bundle-id>\settings.json` under `toolbar`, using Tauri `app_config_dir()`, atomic write, previous-valid `.bak`, corrupt quarantine, stable string IDs, defensive load, schemaVersion. Keep cache/log/WebView data in `%LOCALAPPDATA%\<bundle-id>`.
8. **Overflow:** drop optional items from outside inward into More at runtime; never mutate the saved layout; More's fixed four utilities keep the menu non-empty; hidden items also appear in More.

**Acceptance checks for v1:**

- [ ] Default bar renders Queue, Tracks, Volume · transport · Speed, Snapshot, More, Fullscreen, and fits at 1280, 1200, 960 and 800 px widths with no overlap and no overflow.
- [ ] Minimal shows Volume · transport · More, Fullscreen only; Compact shows Volume · transport · Speed, Snapshot, More, Fullscreen only.
- [ ] Selecting a built-in applies immediately; Custom remains saved; editing a built-in opens a draft that saves only to Custom on Done; Cancel leaves the active preset unchanged.
- [ ] Every palette item can be added, reordered within a cluster, moved between clusters, and hidden using pointer drag **and** using only the keyboard/context menu.
- [ ] Volume, More and Fullscreen cannot be removed, hidden, moved or dropped onto; center transport rejects drops.
- [ ] At 800 px, an overfull Custom layout moves outermost optional items into More, restores them when widened, and leaves the saved `toolbar` JSON unchanged.
- [ ] Hidden optional actions remain reachable from More (Speed as a submenu); More always shows its four fixed utilities.
- [ ] Icons come from the single app set; no custom file picker, image upload, separator or spacer exists in the dialog.
- [ ] Reset to Default only changes `toolbar.custom`/`activePreset` after confirmation; other settings survive.
- [ ] Corrupt `settings.json` recovers from `.bak` or falls back to Default, preserves a `corrupt-<timestamp>` copy, and never crashes.
- [ ] On Windows the settings file is written under `%APPDATA%\<bundle-id>\`, not `%LOCALAPPDATA%`, `Program Files`, or the registry.

---

## 7. Future v2 (only after v1 usage data)

| Area | V2 proposal | Trigger / guardrail |
| --- | --- | --- |
| **Named custom presets** | “Save as new preset…”, clone, rename, delete, max 8; active preset ID; built-ins stay read-only; unique names auto-suffixed like VLC. | Users ask to keep more than one custom layout (e.g. “movies” vs “music”). |
| **Export / import** | Export all presets (and optionally built-ins) to a versioned `.json`; import with validation + preview; maybe drag-drop file onto dialog. | Sharing/backup requests; settings-sync users. |
| **Per-mode layouts** | Separate layouts for main player, audio-only screen, mini player (VLC 4's per-player tabs). Keep the editor simple: a “When” selector at top only when per-mode is enabled. | Only if mini player/audio-only bars become large enough to need customization. |
| **Separators** | Optional 1 px hairline “Divider” item, allowed only between optional items inside a cluster, max 2 total; no expanding spacers. | Only if user tests show a real grouping need after using clusters. |
| **Icon sets** | Curated, complete alternate app icon set(s), chosen globally in Appearance/Controls, never per-button uploads; plugin buttons limited to approved symbols. | Only if a second complete set is designed and contrast-tested. |
| **Position/density** | Dock/top-bar or compact density belongs to Appearance/Layout (IINA 1.5 Layout pane, Compact Interface), not this editor. | Keep separate from toolbar contents. |
| **Plugins** | One optional toolbar button per plugin from the approved icon set, dragged in by the user; no plugin-defined layout or arbitrary image. | Only if a plugin system exists (IINA's open proposal shows a conservative model). |
| **Sync** | Rely on Windows Roaming `%APPDATA%`; no custom cloud sync. | None planned. |

---

## 8. Open questions for Richard (small, not blocking v1)

1. **Keep the Speed pill customizable or pin it?** This proposal treats it as configurable so Minimal can be truly minimal; it always remains in More as a submenu. If Speed should never disappear from the bar, move it to the pinned right cluster next to More and reduce the optional palette to Queue, Tracks, Snapshot, Bookmark, utilities.
2. **Should Mini player / PiP / Loop / Media information be pinnable in v1, or More-only?** This proposal makes them optional pins as well as fixed More entries; the simpler alternative is More-only, leaving the v1 palette at Queue, Tracks, Speed, Snapshot, Bookmark.
3. **Is one Custom preset enough for v1?** This proposal says yes; if multiple named presets are required at launch, move the v2 preset menu into v1 and budget an extra row in the dialog.

---

## 9. Sources

### Local project companions

- [control-buttons.md](control-buttons.md) — Clean/Bubbly evidence, target sizes, hover/pressed/toggle specs, YouTube Delhi analysis.
- [player-teardown.md](player-teardown.md) — measured YouTube desktop bar (§2.1), VLC, mpv, IINA, and other player bars.
- [settings-ia.md](settings-ia.md) — five Settings pages, current Controls layout, instant-apply rules.
- [settings-research.md](settings-research.md) — Settings shell geometry, bounded content widths, short-page guidance.
- [design.md](../design.md) — 112 px bottom band, 72 px control row, three-zone grid.
- [tech-stack.md](../tech-stack.md) — Tauri 2, JSON/SQLite state, mpv sidecar.

### VLC

- VLC 3.0.23 `toolbar.cpp` source (tabs: Main Toolbar, Time Toolbar, Advanced Widget, Fullscreen Controller; `ToolbarProfiles`; `WIDGET_SPACER`, `WIDGET_SPACER_EXTEND`, `SPLITTER`) — https://fossies.org/dox/vlc-3.0.23/toolbar_8cpp_source.html **[S]**
- VLC Help, “How to Customize VLC Media Player Interface” (drag from Toolbar Elements, profiles, Close/Cancel, save a profile first) — https://www.vlchelp.com/how-to-customize-interface/ **[C]**
- VLC 4 master `ToolbarEditorDialog.qml` (profile combo, Clone/New/Delete, delete-all restores defaults, OK/Cancel save/reload) — https://github.com/videolan/vlc/blob/master/modules/gui/qt/dialogs/toolbar/qml/ToolbarEditorDialog.qml **[S]**
- VLC 4 master `ToolbarEditor.qml` (player tabs, Left/Center/Right lanes, palette “Drag items below to add them above”) — https://github.com/videolan/vlc/blob/master/modules/gui/qt/dialogs/toolbar/qml/ToolbarEditor.qml **[S]**
- VLC 4 master `controlbar_profile_model.cpp` (built-in Default / Minimalist / One-liner / Simplest / Classic / Empty styles; per-model left/center/right; QSettings `SelectedProfile` + `Profiles` with `Name` / `Model`; unique-name ` (n)` generation) — https://github.com/videolan/vlc/blob/master/modules/gui/qt/dialogs/toolbar/controlbar_profile_model.cpp **[S]**
- VLC commits, “qt: add empty style to ControlbarProfileModel” (clone profile button, new blank profile, built-in styles) — https://mailman.videolan.org/pipermail/vlc-commits/2024-August/070325.html **[S]**
- VLC forum, “Saving changes to toolbar; Using Toolbar profiles” (`vlc-qt-interface.ini`, `[ToolbarProfiles]`, `[MainWindow]`) — https://forum.videolan.org/viewtopic.php?t=91042 **[C]**
- VLC mailing list, 30 Sep 2009 (Windows path `%APPDATA%\vlc\vlc-qt-interface.ini`) — https://mailman.videolan.org/pipermail/vlc/2009-September/017709.html **[C]**
- VLC Help, “How to Backup and Restore VLC Preferences and Interface?” (`%appdata%\vlc\`, `vlcrc`, `vlc-qt-interface.ini`) — https://www.vlchelp.com/how-to-backup-and-restore-preferences/ **[C]**
- VLC usage notes (Japanese; `[ToolbarProfiles]` in `vlc-qt-interface.ini`, toolbar element list) — https://so-zou.jp/software/usage/video/vlc/ **[C]**

### IINA

- IINA `develop` source, `PrefOSCToolbarSettingsSheetController.swift` (Current/Available views, drag/drop placeholder, max 5, Restore Defaults, OK/Cancel, available button types) — https://github.com/iina/iina/blob/develop/iina/PrefOSCToolbarSettingsSheetController.swift **[S]**
- IINA `develop` source, `Preference.swift` (`controlBarToolbarButtons` key, `ToolBarButton` cases, default `[plugins, pip, playlist, settings]`, integer raw values, SF Symbols) — https://github.com/iina/iina/blob/develop/iina/Preference.swift **[S]**
- IINA release 1.5.0 (new Settings window, Layout pane, OSC/titlebar docking, Compact Interface, stateful OSC toolbar buttons) — https://github.com/iina/iina/releases/tag/v1.5.0 **[D]**
- IINA Blog, “IINA 1.5.0 is Released” (sidebars/titlebar/OSC docked; Compact Interface) — https://iina.io/blog/150-release **[D]**
- IINA 1.5.0 release notes — https://www.iina.io/release-note/1.5.0.html **[D]**
- IINA PR #4165, “Fixes & improvements to Settings > UI > OSC toolbar preview & drag/drop” (available/current/drag visuals, poof animation) — https://github.com/iina/iina/pull/4165 **[S]**
- IINA issue #6208, “design proposal: let plugins contribute a button to the OSC toolbar” (one button per plugin, SF Symbols only, opt-in; open) — https://github.com/iina/iina/issues/6208 **[D/C]**

### PotPlayer, KMPlayer, Winamp

- Super User, “PotPlayer (Default skin): Can I hide unnecessary buttons from controls?” (`.dsf` is a zip, edit `BottomVideo.txt` / XML + PNG, repack) — https://superuser.com/questions/1223390/potplayer-default-skin-can-i-hide-unnecessary-buttons-from-controls **[C]**
- VideoHelp, “DAUM PotPlayer skin customizations” (`VideoSkin.xml`, `CmdID`, coordinates, image rects, SkinSupport.txt; “no program that would make this easy”) — https://forum.videohelp.com/threads/365679-DAUM-PotPlayer-skin-customizations **[C]**
- VideoHelp, “Potplayer [+] skins” (`dsf` = zip with XML + PNG, sprite states, coordinates) — https://forum.videohelp.com/threads/351386-Potplayer-%5B-%5D-skins **[C]**
- PotPlayer Japanese Wiki, FAQ (skin `.dsf` copied to install `Skins` folder; Preferences › General › Skin; unpack/edit/repack) — https://wikiwiki.jp/potplayer/%E3%82%88%E3%81%8F%E3%81%82%E3%82%8B%E8%B3%AA%E5%95%8F **[C]**
- KMPlayer official blog, “How to change skins on KMPlayer” (right-click Skins › Color Themes, `touch.ksf`, Built-in Skin; desktop UI) — https://kmplayerofficial.blogspot.com/2016/04/how-to-change-skins-on-kmplayer.html **[D]**
- KMPlayer official blog, “나만의 KMP 스킨을 만들어보자 1” (2008; skins folder, `.ksf` package, `skin.ini`; desktop skin authoring) — https://thekmplayer.tistory.com/entry/%EB%82%98%EB%A7%8C%EC%9D%98-KMP-%EC%8A%A4%ED%82%A8%EC%9D%84-%EB%A7%8C%EB%93%A4%EC%96%B4%EB%B3%B4%EC%9E%90-1 **[D]**
- KMPlayer official blog, “[KMPlayer APP] 퀵버튼 설정…” (2021; mobile quick-button pick/reorder — not desktop) — https://thekmplayer.tistory.com/entry/KMPlayer-APP-%ED%80%B5%EB%B2%84%ED%8A%BC-%EC%84%A4%EC%A0%95%EC%9C%BC%EB%A1%9C-%EB%82%B4-%EC%86%90%EC%97%90-%EA%B0%80%EC%9E%A5-%ED%8E%B8%ED%95%9C-%EB%B9%84%EB%94%94%EC%98%A4-%ED%94%8C%EB%A0%88%EC%9D%B4%EC%96%B4-%EB%A7%8C%EB%93%A4%EA%B8%B0 **[D]**
- Winamp Help Center, “Winamp Desktop Player for Windows” (Skins preferences: installed skins, skins directory, random skin, Classic vs Modern prefs, color themes, Bento) — https://support.winamp.com/winamp-desktop-player-for-windows **[D]**
- walkit, “Winamp Skinning Guide” (Classic `.wsz` fixed 275×116 sprites; Modern `.wal` XML + PNG + MAKI, resizable layouts, gamma themes) — https://mattijsf.github.io/walkit/skinning/ **[C]**
- Paweł Porwisz, “Winamp” (Classic vs Modern skin formats, docked toolbar/scripting) — https://pawelporwisz.pl/winamp/winamp.php **[C]**

### mpv / uosc

- mpv manual, “On Screen Controller” (OSC): layouts, options, `custom_button_N_content` + commands, `icon_style` layout/classic/fluent, colors, visibility — https://github.com/mpv-player/mpv/blob/master/DOCS/man/osc.rst **[S]**
- uosc README (configurable controls bar, proximity UI, install paths, script-opts config) — https://github.com/tomasklaen/uosc **[S]**
- uosc default config (`controls=`, shorthands, `gap`, `space`, conditional visibility, Material Icons, volume left/right/none, tooltips/badges) — https://github.com/tomasklaen/uosc/blob/main/src/uosc.conf **[S]**

### foobar2000

- Hydrogenaudio Knowledgebase, “Foobar2000:Preferences:Default User Interface” (Quick Setup, Import/Export Theme `.fth`, Layout Editing Mode) — https://wiki.hydrogenaudio.org/index.php?title=Foobar2000%3APreferences%3ADefault_User_Interface **[C]**
- Hydrogenaudio Knowledgebase, “Foobar2000:Layout Editing Mode” (elements, splitters, WYSIWYG, `.fth` theme import/export incl. toolbar layout) — https://wiki.hydrogenaudio.org/index.php?title=Foobar2000%3ALayout_Editing_Mode **[C]**
- Hydrogenaudio forum, “Discussion of Default UI Gallery” (right-click toolbar › Customize Buttons; Available Commands; custom `.ico` 16–32 px) — https://hydrogenaudio.org/index.php/topic,58686.575.html **[C]**
- Hydrogenaudio forum, “How to - Add extra buttons to foobar?” (Customize buttons, toolbar buttons row, `.ico` limits) — https://hydrogenaudio.org/index.php/topic,116378.0.html **[C]**
- `fb2k_icons` README (DUI toolbar icon pack; Customize Buttons › Change Icon workflow) — https://github.com/phurtive/fb2k_icons **[C]**
- Columns UI wiki, “Customizable buttons toolbar” (command, image/hot image, masks, text modes; images same dimensions; default 16×16) — https://wiki.yuo.be/columns_ui:config:buttons **[C]**
- Columns UI wiki, “Customising the appearance of Columns UI” (toolbars, buttons context menu) — https://wiki.yuo.be/columns_ui:customising **[C]**
- Columns UI changelog 3.7 beta (searchable command picker, keyboard reorder with Ctrl+Shift, separators) — https://columns-ui.readthedocs.io/en/latest/changelog.html **[C]**
- foobar2000 layout usage (Japanese; `theme.fth` in install folder, toolbar buttons via Customize Buttons, missing default icons) — https://so-zou.jp/software/usage/audio/foobar2000/layout/ **[C]**

### YouTube reference

- [player-teardown.md](player-teardown.md) §2.1 “YouTube desktop player” (live CSS measurements of Delhi and legacy bars; right capsule contents; small-width hiding).
- [control-buttons.md](control-buttons.md) §1–2 (Delhi vs legacy, reception, grouping lessons).
- YouTube live player stylesheet read 2026-12-19 — https://www.youtube.com/s/player/32ecd6ef/www-player.css **[S]** (hash changes over time).

### Windows and Tauri platform docs

- Tauri 2 path API, `appConfigDir`, `appDataDir`, `appLocalDataDir`, `appCacheDir`, `appLogDir`, `BaseDirectory` — https://v2.tauri.app/reference/javascript/api/namespacepath/ **[P]**
- Tauri source, `crates/tauri/src/path/desktop.rs` (`config_dir`/`data_dir` → `FOLDERID_RoamingAppData`, `local_data_dir`/`cache_dir` → `FOLDERID_LocalAppData`, `<dir>/<identifier>`, logs in `<local>/<identifier>/logs`, webview default local data on Windows/Linux) — https://github.com/tauri-apps/tauri/blob/dev/crates/tauri/src/path/desktop.rs **[S]**
- Tauri Store plugin docs (usage, auto-save, `store:default`, file path semantics) — https://v2.tauri.app/plugin/store/ **[D]**
- Tauri Store source (`resolve_store_path` uses `BaseDirectory::AppData`; `save()` uses `fs::write`; 100 ms auto-save debounce) — https://github.com/tauri-apps/plugins-workspace/blob/v2/plugins/store/src/store.rs **[S]**
- Microsoft Learn, “CSIDL (Shlobj.h)” (`CSIDL_APPDATA`/`FOLDERID_RoamingAppData` common app-specific repository; `CSIDL_LOCAL_APPDATA`/`FOLDERID_LocalAppData` local, non-roaming) — https://learn.microsoft.com/en-us/windows/win32/shell/csidl **[P]**
- Microsoft Learn, “KNOWNFOLDERID” (`FOLDERID_RoamingAppData` default `%APPDATA%` = `%USERPROFILE%\AppData\Roaming`; `FOLDERID_LocalAppData` default `%LOCALAPPDATA%` = `%USERPROFILE%\AppData\Local`) — https://learn.microsoft.com/en-us/windows/win32/shell/knownfolderid **[P]**

### Standards

- WCAG 2.2 Understanding SC 2.5.7, “Dragging Movements (Minimum)” — https://www.w3.org/WAI/WCAG22/Understanding/dragging-movements.html **[P]**
- WCAG 2.2 Understanding SC 2.5.8, “Target Size (Minimum)” — https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html **[P]**

[vlc-help]: https://www.vlchelp.com/how-to-customize-interface/
[vlc3-src]: https://fossies.org/dox/vlc-3.0.23/toolbar_8cpp_source.html
[vlc4-editor]: https://github.com/videolan/vlc/blob/master/modules/gui/qt/dialogs/toolbar/qml/ToolbarEditor.qml
[vlc4-model]: https://github.com/videolan/vlc/blob/master/modules/gui/qt/dialogs/toolbar/controlbar_profile_model.cpp
[iina-sheet]: https://github.com/iina/iina/blob/develop/iina/PrefOSCToolbarSettingsSheetController.swift
[iina-pref]: https://github.com/iina/iina/blob/develop/iina/Preference.swift
[iina-plugins]: https://github.com/iina/iina/issues/6208
[pot-superuser]: https://superuser.com/questions/1223390/potplayer-default-skin-can-i-hide-unnecessary-buttons-from-controls
[pot-vh]: https://forum.videohelp.com/threads/365679-DAUM-PotPlayer-skin-customizations
[winamp-help]: https://support.winamp.com/winamp-desktop-player-for-windows
[winamp-guide]: https://mattijsf.github.io/walkit/skinning/
[uosc-conf]: https://github.com/tomasklaen/uosc/blob/main/src/uosc.conf
[mpv-osc]: https://github.com/mpv-player/mpv/blob/master/DOCS/man/osc.rst
[cui-buttons]: https://wiki.yuo.be/columns_ui:config:buttons
[dui-wiki]: https://wiki.hydrogenaudio.org/index.php?title=Foobar2000%3APreferences%3ADefault_User_Interface
[fb2k-icons]: https://github.com/phurtive/fb2k_icons
[foobar-layout]: https://so-zou.jp/software/usage/audio/foobar2000/layout/
[wcag-drag]: https://www.w3.org/WAI/WCAG22/Understanding/dragging-movements.html
[tauri-path]: https://v2.tauri.app/reference/javascript/api/namespacepath/
[tauri-pathsrc]: https://github.com/tauri-apps/tauri/blob/dev/crates/tauri/src/path/desktop.rs
[tauri-store]: https://v2.tauri.app/plugin/store/
[tauri-storesrc]: https://github.com/tauri-apps/plugins-workspace/blob/v2/plugins/store/src/store.rs
[ms-csidl]: https://learn.microsoft.com/en-us/windows/win32/shell/csidl
[ms-known]: https://learn.microsoft.com/en-us/windows/win32/shell/knownfolderid
