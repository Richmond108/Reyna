# Modal Dialogs & Play Queue: How Media Players Style Them

**Project:** Windows media player (working title) · `E:\MediaPlayer`
**Date:** 2026-12-19
**Brief:** Richard says our Queue drawer (`docs/designs/queue-ion-clean.png`) is too purple and asks what other media players do. Research how VLC, mpv frontends (IINA, Celluloid), Plex, Jellyfin, Infuse, Stremio, Apple TV, YouTube and Spotify style (1) Resume / Continue playback dialogs and (2) Queue / Up Next panels. Deliver one styling brief that re-skins the resume popup, the Media information dialog and the queue drawer onto the **Neutral B** palette from `docs/designs/src/settings2-general.html`, with a gradient B top glow where appropriate.
**Companions:** [color.md](color.md) (Ion Prism gradient / glow / glass rules) · [settings-background.md](settings-background.md) (Neutral B surfaces and the palette contrast tables) · [control-buttons.md](control-buttons.md) (control language) · [ui-principles.md](ui-principles.md) (A7, A12, M4, M20) · mockups: `docs/designs/src/resume-popup.html`, `media-info-neutral.html`, `queue-ion-clean.html`, `settings2-general.html`.
**Method:** Source and design-system statements are quoted from shipped code, official support pages or dated third-party extraction. Contrast ratios use the WCAG 2.x relative-luminance formula on sRGB hex values, rounded to two decimals (the same method as `settings-background.md`). Closed-source values are dated 2026-12-19 and can vary by build and platform.
**Tags:** `[D]` official docs/support · `[S]` shipped source or token file · `[E]` third-party measurement / token extraction · `[O]` visual / behaviour report · `[R]` recommendation in this document.

---

## 0. Verdict

**Dialogs and queue panels are neutral charcoal; colour is a spotlight inside them, not the room they live in.**

1. **Resume popup → Neutral B charcoal card.** Backdrop: neutral black scrim `rgb(6 6 7 / .64)` + 10–12 px blur, no indigo tint. Panel: `#18181B` elevated surface, 1 px `#2A2A2F` border, black shadow, optional gradient B top sheen `#222429 → #18181B` over the top 96 px. Keep the play gradient **only** on the single primary **Continue** button. Secondary **Start from beginning** is a neutral `#0F0F11` button with a `#2A2A2F` border and a `muted` icon. Wording: `Continue from 12:34` / file name / `Continue` / `Start from beginning` / `Esc to dismiss`.
2. **Media information → already Neutral B; polish, don't redesign.** Keep the dialog `#18181B` with `#0F0F11` panels, `#2A2A2F` hairlines, `#F5F5F7` values and `#A9A9B4` labels. Normalise `--muted` to `#A9A9B4`; add the gradient B glow to the backdrop canvas (or a 96 px header sheen), never to the content panels. `Copy details` stays a neutral tonal button with an accent icon — it is a utility action, not a hero CTA, so no gradient.
3. **Queue drawer → Neutral B shell with colour only where state lives.** Shell `#18181B`, header sheen `#222429 → #18181B` over the 64–96 px header, rows flat, hairline `#2A2A2F`, hover `#202024`. Purple is reduced to: 3 px active bar, the `Now` pill (`#A78BFF` fill, `#060607` ink), active-row duration, active toggle glyph + 4 px dot, and focus rings. Real thumbnails bring the only large colour; placeholder art must not be purple-washed.
4. **Gradient B is a top-light, not a fill.** The full ramp `#222429 → #060607` belongs to `#060607` canvases (modal backdrop / empty canvas). On floating `#18181B` surfaces, truncate the same glow to `#222429 → #18181B` over the top 64–96 px of the shell's header. Never run the full ramp down a dialog or drawer: it ends darker than the component's own `#18181B` surface and inverts elevation.
5. **Gradient accents belong in four places only:** the Play/Pause FAB and logo mark, the resume popup's **Continue** primary CTA, the played portion of seek / queue progress, and the logo mark. Not on dialog fills, drawer fills, cards, rows, badges, secondary buttons, icons, text or scrollbars, and no violet drop-glow bleeding onto neutral chrome.

**One-line rule:** *The panel stays charcoal; the artwork and the one primary action carry the colour.*

---

## 1. What the field actually ships

### 1.1 Resume / Continue playback dialogs and prompts

| Product | How resume is surfaced | Palette / surface | Wording and button hierarchy | Takeaway |
| --- | --- | --- | --- | --- |
| **VLC** (Qt; 3.0.x panel + 4.x Qt Quick theme) `[S]` `[D]` | Not a centered purple modal. A slim **non-modal resume panel** is docked into the main window (`createResumePanel`), auto-hides after 6 s, with a help/question icon, a label, an **OK/Continue** `QPushButton` and an auto-raised `X` cancel. Preferences expose `Continue playback?` as Never / Ask / Always. | Native Qt palette / platform theme; VLC 4 uses a neutral dark system palette (`SystemPalette::makeDarkPalette`) with its own accent colour used only for current indicators, slider fill, accent buttons, focus and highlight. Neutral dark surfaces, no decorative gradient. | Label: `Do you want to restart the playback where left off?`; action: `Continue`; cancel: `X`. Default is Ask; Always resumes silently. | The prompt is a quiet, neutral question with **one affirmative action**. Accent appears on the action/current item, not as a wash. |
| **IINA** (macOS, mpv frontend) `[S]` `[D]` | **No resume dialog.** `Resume last playback position` (on by default) enables mpv Watch Later and restarts automatically; pause/resume shows an OSD word `Resume`. | Fully native macOS: `NSTableView` on `.sidebarTableBackground`, system label colours, `controlAccentColor` for active toggles and progress. IINA 1.5.0's redesign added more spacing while retaining a Compact option. | Wording is direct: `Resume` in the menu/OSD; no question prompt. | Automatic resume removes the modal entirely; when a prompt is needed it should look like native system chrome, not brand paint. |
| **Celluloid** (GTK4 + libadwaita, mpv frontend) `[S]` | No custom resume chooser in the player; dialogs are libadwaita `AdwDialog` / `AdwPreferencesDialog` and follow the system/GTK dark theme (`dark-theme-enable`). | Adwaita neutral surfaces and system accent; no game-style gradient. | System dialog buttons; playlist controls are icon buttons with tooltips. | Platform-native dialog styling is the baseline expectation; novelty should live in content, not the shell. |
| **Plex** (Web/mobile/TV) `[D]` `[E]` | If an item has a resume point, Plex offers **resume or start from the beginning** when playback begins (the exact surface varies by client: in-player choice or pre-play). Post-play uses a separate full-screen Up Next screen with countdown. | Dark-first cool charcoal canvas `#1F2326`, surfaces `#282C30` / `#32373B` / `#3C4146`, hairline `#34393D`. One accent, **Plex Yellow `#E5A00D`**, with dark ink `#1A1304` on yellow fills; yellow restricted to Play, active tab, On Deck progress, unwatched dot, selected check. Flat surfaces, no heavy shadows/gradients. | `Resume` vs play from beginning; direct action labels, not a question sentence. Primary action uses flat yellow + dark ink, never white on yellow. | Even a strongly brand-coloured player keeps the dialog/pre-play surface charcoal and puts its single accent on the primary action and progress. |
| **Jellyfin** `[S]` `[E]` | Playback resume is part of the item pre-play/OSD; Up Next is a separate bottom-right panel. | Dark theme: base `#101010`, app bar `#202020`, raised `#303030`, cards `#363636`; accent `#00A4DC` (logo purple `#AC5CC3` used sparingly); modal backdrop `rgba(0,0,0,.86)`. | Flat accent buttons (`#00a4dc`), neutral raised secondary buttons (`#303030`); Up Next countdown text uses accent; Up Next panel buttons `#404040`. | Neutral graphite + one cool accent. Purple is brand/logo only, never the dialog surface. |
| **Infuse** (Apple platforms) `[D]` `[O]` | Resume lives on the **pre-play screen** for the selected episode/movie (a normal detail view with artwork), not a separate branded pop-up over playback. Continue Watching and Up Next are home-row models; Up Next can be set to Watching Only. | Artwork-led dark interface following Apple platform chrome; no published token sheet and no evidence of a purple dialog wash. | Actions are standard Apple-style labels (Resume / play); the pre-play screen is where context (season, episode, artwork) lives. | On Apple-style apps, resume is contextual to the artwork/detail surface; colour is supplied by the poster/backdrop image. |
| **Stremio** (Web/desktop) `[S]` `[O]` | Resume is a **primary action on the details/Continue Watching surface**, not a modal: `usePrimaryAction` returns label `LIBRARY_RESUME` with a `CONTINUE_WATCHING_TIME_LEFT` sublabel (minutes left) and deep-links straight into the player. Continue Watching is a library-derived list. | Dark web player chrome (observation); the primary action uses the product accent, while the rest of the surface is neutral. | Explicit `Resume` label plus contextual “N min left” sublabel; no ambiguous “Start over” wording. | Putting the timestamp/time-left in the label removes doubt about what Resuming will do. |
| **Apple TV / tvOS AVKit** `[D]` `[O]` | Swipe down in the system player opens the info panel; AVKit's Info tab supplies the system **From Beginning** action (and apps may add actions), and an Up Next tab/queue can be appended. Up Next also lives as the top row in the TV app. | System material / dark translucent player chrome and focus-driven highlight; no app-specific purple gradient. Apple HIG materials provide depth via system blur/tint, not decorative cards. | System wording is **From Beginning**, not “Start over”; Up Next is the queue label used across the TV app. | Use explicit, directional phrasing (`From Beginning`) and system-level restraint; the focus highlight is the only loud state. |
| **YouTube / YouTube Music** `[D]` `[O]` | No resume-confirm modal for ordinary playback; resume position is handled directly (progress bars on cards/thumbnails; player seekbar). | Watch/queue surfaces are neutral near-black; colour comes from thumbnails and YouTube red for brand/progress. No tinted panel fill. | `Play next in queue`, `Play last in queue`, `Add to queue`, `Clear queue`, `Save to playlist`. | Utility queues use plain action verbs and neutral panels; thumbnails do the decorating. |
| **Spotify** `[E]` `[D]` | Not a video-resume prompt; Spotify's dialogs are neutral dark overlays with green/white primary actions. | Canvas `#000` / `#121212`, cards `#181818`, interactive fills `#1f1f1f`, hover/selected `#282828`–`#2a2a2a`, secondary text `#b3b3b3`. Green `#1ED760` is the only accent and is reserved for play/active/CTA (black or dark ink on green). Dialog fills are neutral `#181818`. | Primary CTA is flat (green or white pill), never a gradient dialog. | The canonical proof that a branded, colour-forward media app can keep dialogs near-black and still feel unmistakably branded. |

### 1.2 Queue / Up Next panels

| Product | Shell and layout | Active row / progress / state colour | Row metrics and controls | Takeaway for our drawer |
| --- | --- | --- | --- | --- |
| **VLC** `[S]` | Right-side **Play Queue** pane (`PlaylistPane.qml`, accessible name `Play Queue`), themed with `ColorContext.Item`. | Current item gets a `Widgets.CurrentIndicator` in `Theme.accent`; selected row uses highlight background; playing/paused glyph is accent; non-current hover reveals a neutral indicator. Weekday/artwork is its own thumbnail. | Compact list rows with artwork, title, duration; drag item for reordering; empty-state icon + “No content yet”. | Active row = accent indicator + state glyph, not a fully coloured row. |
| **IINA** `[S]` `[O]` | Native macOS sidebar (playlist and chapters tabs), optionally leading/trailing and docked; `NSTableView` with `.sidebarTableBackground`, no header. | Current video marked by a triangle in the leading 16 px column; a **3 px progress bar** at the bottom of a row uses `NSColor.controlAccentColor` blended with 20% white. Active loop/shuffle buttons tint `controlAccentColor`. | Row height **30 px regular / 26 px compact**; 4 px intercell width, 2 px height; title + secondary metadata/duration with monospaced digits; drag-and-drop with drop-above indicator; bottom toolbar: loop, shuffle, sort, total length, add, remove, delete. | Dense native lists can be 26–30 px because they have no thumbnails. The progress bar lives at the row's bottom edge in accent colour. |
| **Celluloid** `[S]` `[E]` | Playlist is a full-height right-side overlay sidebar (`AdwOverlaySplitView`, collapses on top of video), with header bar: collapse, title “Playlist”, file count, search toggle; bottom toolbar with repeat modes and shuffle. Empty state is an `AdwStatusPage` (“Playlist is Empty”). | GTK `.navigation-sidebar` selection treatment (system accent/selection); current item title gets `.heading`; duration uses `.dim-label`; all other chrome neutral. | Rows are a title + optional duration (vertical box, 6 px gap, 12 px top/bottom margins), middle-ellipsised; `GtkDragSource`/`GtkDropTarget` reorder; `show-durations-in-playlist` preference. | A neutral sidebar with **one active title emphasis** and dim durations; drag-reorder is first-class. |
| **Plex** `[D]` `[E]` | Play Queue opens from the player controls; Up Next appears as a Post-Play screen (previous item, main Playing Next with countdown, related content). Queue can reorder, remove, add, shuffle and save as playlist. | Plex yellow only on active chrome/progress cues and primary actions; rest of queue surface charcoal with neutral list rows. | Large artwork-led cards; Post Play countdown auto-advances unless the user opts out; queue actions are explicit. | Up Next can be a first-class surface with artwork, but still uses one accent and charcoal chrome. |
| **Jellyfin** `[S]` `[E]` | Remote-control/Now Playing playlist shares the dialog background `#101010`; Up Next dialog is a **30 em bottom-right panel** with `rgba(0,0,0,.7)` background, white text and `#404040` secondaries. | Countdown text and playback highlights use the single accent `#00A4DC`; no row-wide accent fills. | Up Next panel is compact, right-aligned buttons, ellipsised title, landscape layout switches row direction; OSD/played track uses neutral `#333333`. | Translucent black panels over video are acceptable; they are still neutral, not tinted. |
| **Infuse** `[D]` `[O]` | Up Next / Continue Watching are artwork-led **horizontal rows of episode cards** (background, season/episode name); Jellyfin “On Deck” appears as a poster section. Settings let users pick Watching Only or include recently added. | Progress/resume is shown on the card artwork; card colour comes from the episode image. | Cards are glanceable, not editable lists; queue management is lightweight (select another card to jump). | Colour belongs in the artwork/cards; the queue chrome stays quiet. |
| **Apple TV** `[D]` `[O]` | AVKit player info panel opens from the top via swipe down; **Up Next** is a tab beside Info listing queued cards (up to 30 in the third-party example), picking a card jumps playback. The TV app's Up Next is a horizontal row of tiles with a progress line. | System focus highlight is the primary state cue; partially watched tiles carry a thin progress indicator. No tinted panel. | Horizontal card rail in the OS player; one focus target at a time; large type and artwork. | “Up Next” is familiar user wording; active/current state should be unmistakable without a coloured wash. |
| **YouTube / YouTube Music** `[D]` `[O]` | Desktop: “Up next” queue/playlist panel beside the watch page; mobile: queue accessed from the player; YouTube Music 2025–26 added an Up Next split-view pane opened by a drag handle / swipe, with a “Now playing” anchor above the queue. | Neutral near-black surfaces; selected/playing item and progress use brand red sparingly; thumbnails supply colour. | `Play next in queue` / `Play last in queue` / `Add to queue` / `Clear queue`; queue row = thumbnail + title + channel/meta + overflow; drag handle is an explicit affordance; mobile Premium gets queue editing. | Up Next works as a half-sheet/drawer anchored to the player; the drag handle is visible and understood. |
| **Spotify** `[D]` `[E]` | Desktop/web: Play Queue opens in the **right sidebar** (can browse the main area while watching what plays next). Sections: **Now playing**, **Next from**, **Next in queue** (manual, highest priority), **Next up** (autoplay). Mobile: queue in Now Playing view with a drag handle on the right of each item and Edit → Move up. | Neutral `#121212`/`#181818` panel; green `#1ED760` is reserved for the playing/active cue and play controls; secondary text `#b3b3b3`; hover `#1f1f1f`, selected `#2a2a2a`. | Dense rows (~56 px) with 40 px art, title + artist, duration, three-dot menu; drag with handle or drag row; right-click Remove; Clear queue with confirmation; keyboard Backspace/Ctrl/Shift multi-select on desktop. | The closest model to our drawer: neutral shell, sparse green/active accent, clear section hierarchy, quiet drag handle, explicit Clear queue. |

### 1.3 What repeats across every product

1. **No reviewed player paints a dialog or queue panel purple.** Even Plex (yellow), Jellyfin (sky blue + purple logo), Spotify (green) and Stremio (brand accent) keep the **container** charcoal or near-black. Saturation is spent on one primary action, active state, progress, badge, or the artwork itself.
2. **Backdrops are neutral black dims, not tinted glass.** Jellyfin dims to `rgba(0,0,0,.86)` behind dialogs, its Up Next uses `rgba(0,0,0,.7)`, Plex uses flat charcoal, Spotify uses near-black surfaces. Blur belongs to chrome over video; when used, the scrim under it is still neutral.
3. **One primary action per dialog, with flat or single-brand treatment.** VLC/Jellyfin/Plex/Spotify use flat fills. Our product already has a sanctioned exception: the play gradient on the Play button and primary CTA ([color.md](color.md) §1). A resume dialog's **Continue** is the one place a gradient CTA is defensible; a utility dialog such as Media information has none.
4. **Explicit wording beats clever wording.** `Continue from 12:34` + `Continue` is clear; the alternative action reads best as **Start from beginning** / **From Beginning** (Kodi, Plex, Apple), not vague “Start over”. Stremio and Kodi put the time or time-left next to the label.
5. **Queues are neutral lists with state in small places.** VLC: accent current indicator + state glyph. IINA: triangle + 3 px accent row-bottom progress. Celluloid: `.heading` current title + `.dim-label` durations. Spotify: active cue + green on the playing item only. No queue uses a saturated row-wide gradient or a purple-tinted thumbnail grid.
6. **Density depends on media type.** Text-only native playlists are 26–30 px (IINA), standard music rows are ~44–56 px (Adwaita/Spotify), and 16:9 thumbnail rows are ~56–72 px (YouTube/Plex/our design). Our 96×54 thumbnail rows belong in the **64–72 px** band.
7. **Drag handles are quiet until needed.** Spotify puts a handle at the row edge (desktop/mobile), YouTube hides reorder affordances behind an explicit handle/edit mode, VLC/Celluloid/IINA use drag source + clear drop indicator. None paints the grip accent at rest.
8. **Quiet secondary text is still readable.** Spotify's `#b3b3b3` on `#121212` is ~9:1; our `#A9A9B4` on `#18181B` is 7.61:1. De-emphasise with a muted token, **not** by lowering opacity on the whole row.

---

## 2. Neutral B tokens for dialogs and the queue

Base tokens come from `docs/designs/src/settings2-general.html` (`data-theme="neutral-ion-b"`). Use these names in every component so the re-skin is a token swap, not a new palette.

| Role | Token | Value | Use in dialogs / queue | Notes |
| --- | --- | --- | --- | --- |
| Canvas | `--bg` | `#060607` | Backdrop canvas; full-ramp gradient B base | Never a floating panel on top of video |
| Surface | `--surface` | `#0F0F11` | Secondary buttons, inputs, info panels, icon tiles, footer bar | Opaque |
| Elevated | `--elevated` | `#18181B` | Dialog card, drawer shell | Opaque; the worst-case text surface |
| Hover | `--hover` | `#202024` | Row hover, active row fill, icon-button hover, active secondary button | State is never hover-fill alone |
| Border | `--border` | `#2A2A2F` | 1 px panel/card/input borders, header/footer hairlines | Grouping only |
| Border strong | `--border-strong` | `#33333A` | Dialog outer edge, input hover, switch outline, panel-head divider | Optional lift if grouping reads faint |
| Text | `--text` | `#F5F5F7` | Titles, values, row titles, icons on hover | Off-white, not `#FFF` |
| Muted | `--muted` | `#A9A9B4` | Labels, filenames, tab rest, durations rest, helper text, kbd labels | Clears AAA on `#18181B` (7.61:1) |
| Accent | `--accent` | `#A78BFF` | Active tab underline, focus ring, active row bar, `Now` badge, active duration, icon accents, active toggle glyph/dot | Functional state only |
| Accent 2 | `--accent2` | `#5FCCFF` | Small secondary functional highlight; optional paired micro-accent | Not a second wash; not needed in the queue |
| Danger | `--danger` | `#FF587A` | Clear-queue hover / destructive label with icon | Never glow |
| Success | `--success` | `#5FE07A` | Confirmations only (not needed here) | Always with icon + label |
| Ink | `--ink` | `#060607` | Text/glyph on accent fills and the play gradient | 7.50:1 on `#A78BFF`; 11.16:1 on `#5FCCFF` |
| Track (neutral) | `--queue-track` | `#33333A` | Unplayed progress track in queue rows | Do **not** reuse the purple `#6863AB` seekbar track inside the neutral drawer |
| Scrim | `--scrim` | `rgb(6 6 7 / .64)` | Modal backdrop over video | Blur 10–12 px on the backdrop only |
| Gradient B (full) | `--grad-b-top` | `linear-gradient(180deg, #222429 0%, #121214 36%, #060607 70%, #060607 100%)` | `#060607` canvas / backdrop only | Peak `#222429` → `#060607` by 70% |
| Gradient B (sheen) | `--grad-b-sheen` | `linear-gradient(180deg, #222429 0%, #18181B 96px)` | Top 64–96 px of `#18181B` dialog/drawer shell | Same peak, truncated at the elevated base |
| Play gradient | `--grad-play` | `linear-gradient(135deg, #5DCCFF 0%, #9390FF 50%, #FF7BCB 100%)` | Play/Pause FAB, logo mark, resume popup primary CTA only | Ink `#060607` on top; never white text |
| Progress gradient | `--grad-progress` | `linear-gradient(90deg, #7AE0FF 0%, #D0C0FF 50%, #FFB3DF 100%)` | Seekbar played fill and active queue-row progress | Not for tracks or borders |

```css
:root {
  --bg: #060607;
  --surface: #0F0F11;
  --elevated: #18181B;
  --hover: #202024;
  --border: #2A2A2F;
  --border-strong: #33333A;
  --text: #F5F5F7;
  --muted: #A9A9B4;
  --accent: #A78BFF;
  --accent2: #5FCCFF;
  --danger: #FF587A;
  --success: #5FE07A;
  --ink: #060607;
  --queue-track: #33333A;
  --scrim: rgb(6 6 7 / .64);

  --grad-b-top: linear-gradient(180deg, #222429 0%, #121214 36%, #060607 70%, #060607 100%);
  --grad-b-sheen: linear-gradient(180deg, #222429 0%, #18181B 96px);
  --grad-play: linear-gradient(135deg, #5DCCFF 0%, #9390FF 50%, #FF7BCB 100%);
  --grad-progress: linear-gradient(90deg, #7AE0FF 0%, #D0C0FF 50%, #FFB3DF 100%);
}
```

### 2.1 Contrast check (Neutral B, WCAG 2.x)

| Surface | `text #F5F5F7` | `muted #A9A9B4` | `accent #A78BFF` | `accent2 #5FCCFF` | `danger #FF587A` |
| --- | --- | --- | --- | --- | --- |
| Canvas `#060607` | 18.60 | 8.70 | 7.50 | 11.16 | 6.68 |
| Surface `#0F0F11` | 17.59 | 8.23 | 7.09 | 10.55 | 6.32 |
| Elevated `#18181B` | 16.27 | 7.61 | 6.56 | 9.76 | 5.85 |
| Hover / active `#202024` | 14.91 | 6.97 | 6.01 | 8.94 | 5.36 |
| Gradient B peak `#222429` | 14.26 | 6.67 | 5.75 | 8.55 | 5.12 |
| Gradient B mid `#121214` | 17.18 | 8.04 | 6.93 | 10.31 | 6.17 |

- **All text tokens clear AA on every surface, including the `#222429` peak.** `text` and `muted` lose AAA only at the exact peak (muted 6.67:1 vs 7:1 needed), so do not place small muted metadata in the first ~20 px of the gradient; keep titles at least 20–24 px below the top edge or let the gradient reach `#18181B` before the title baseline. Body rows sit on flat `#18181B` / `#0F0F11`, never on the sheen.
- `ink #060607` on `accent #A78BFF` is **7.50:1**; on `accent2 #5FCCFF` is **11.16:1**. White on any play-gradient stop is only **1.82–2.74:1** and fails — always `ink` on the gradient.
- Focus ring: 2 px `#A78BFF` with 2 px offset; on an accent-filled element use a 2 px `#F5F5F7` outer ring or a 2 px `#060607` gap + accent ring. Never rely on fill change alone.
- `muted` on `#18181B` = 7.61:1; on `#202024` = 6.97:1. Both pass AA and remain legible in dim rooms; do not dim further with opacity.

### 2.2 Gradient B: exact placement rules

| Surface | Recipe | Where it goes | Where it must not go |
| --- | --- | --- | --- |
| **Canvas / backdrop** (`#060607`) | `background: #060607 var(--grad-b-top) no-repeat;` — peak `#222429` at top, `#121214` at 36%, `#060607` at 70% | Standalone neutral canvases: the stage behind the Media information dialog, the empty base behind a `#060607` window pane, optional full-screen modal backdrop when the underlying content is not video | Behind text in a list; under opaque cards (they cover it anyway); over video (video uses the neutral black scrim, not a painted gradient) |
| **Dialog shell** (`#18181B`) | `background: #18181B var(--grad-b-sheen) no-repeat;` or apply the sheen to the top 96 px of `.dialog`; the gradient stops at `#18181B` | Resume popup and Media information dialog: a top-lit header band behind the icon, title and file name; all content below stays flat `#18181B` | Running the full ramp to `#060607` down the dialog; applying it behind tabs, panels, rows or footer |
| **Drawer shell** (`#18181B`) | `background: #18181B var(--grad-b-sheen) no-repeat;`, scoped to the 64 px header (stops at `#18181B` at bottom) | Queue drawer header behind “Play queue” + count + search | Behind queue rows, active row, footer or scrollbar; use the full ramp on a floating drawer |

```css
/* Full ramp: #060607 canvases only */
.canvas-b {
  background-color: #060607;
  background-image: linear-gradient(180deg, #222429 0%, #121214 36%, #060607 70%, #060607 100%);
  background-repeat: no-repeat;
}

/* Truncated sheen: #18181B dialog/drawer shells */
.dialog,
.drawer {
  background-color: #18181B;
  background-image: linear-gradient(180deg, #222429 0%, #18181B 96px);
  background-repeat: no-repeat;
  border: 1px solid #2A2A2F;
  box-shadow: 0 32px 80px rgb(0 0 0 / .70), 0 10px 28px rgb(0 0 0 / .52),
              inset 0 1px 0 rgb(255 255 255 / .05);
}
```

**Why truncate on elevated shells:** `#18181B` is a lighter elevation than `#060607`. If a floating dialog ran `#222429 → #060607` top-to-bottom, its bottom half would become darker than the tonal base it is supposed to sit on, making footer buttons and hints look sunken and breaking the four-step Neutral B ladder (`#060607 → #0F0F11 → #18181B → #202024`). The full ramp is for the canvas step; the top of the same ramp (`#222429`) is the sheen for elevated shells.

---

## 3. Resume popup re-skin (`docs/designs/resume-popup.png`)

### 3.1 What is too much in the current design

| Element | Current (`resume-popup.html`, Ion Prism) | Change to Neutral B | Why |
| --- | --- | --- | --- |
| Backdrop | `rgb(7 6 19 / .62)` + 12 px blur — indigo-tinted dim | `rgb(6 6 7 / .64)` + 10–12 px blur; fallback flat `rgb(0 0 0 / .68)` | Neutral dim; keeps the video visible without violet cast |
| Dialog shell | `#1B193C`, border `#373063` | `#18181B`, 1 px `#2A2A2F`; gradient B sheen `#222429 → #18181B` over the top 96 px; black shadow only | Removes the purple page and adds subtle top light |
| Icon plate | `#111026`, border `#2C264D`, accent icon | `#0F0F11`, border `#2A2A2F`, accent icon `#A78BFF` | Small functional accent; neutral plate |
| Title / timestamp | `#F5F4FF`; stamp `#A78BFF` | `#F5F5F7`; stamp `#A78BFF` tabular | Same hierarchy, neutral text |
| File name | `#B4B0D4` tinted muted | `#A9A9B4` | Neutral muted, 7.61:1 on `#18181B` |
| Primary button | Full-width play gradient + violet glow | Keep `--grad-play` + `ink #060607`; **remove violet drop-glow** (use a neutral `0 8px 20px rgb(0 0 0 / .35)` or none); 2 px inset top highlight only | The gradient is the single brand moment; no purple halo bleeding onto charcoal |
| Secondary button | `#111026`, border `#2C264D`, accent icon | `#0F0F11`, border `#2A2A2F`, text `#F5F5F7`, icon `#A9A9B4`; hover fill `#202024`, border `#33333A`; active fill `#18181B` | Quiet alternative; colour does not compete with Continue |
| `Esc` hint / `kbd` | Tinted surface/border | `#0F0F11` / `#2A2A2F` / `#A9A9B4` | Neutral chrome |

### 3.2 Wording and hierarchy

Keep the product's existing structure; tighten two labels.

| Element | Recommended copy | Reason |
| --- | --- | --- |
| Headline | **Continue from 12:34** | Names the action and the exact timestamp; matches Stremio/Kodi practice of putting the time at the decision point |
| Subline | `Autumn.in.the.Carpathians.2024.1080p.mkv` (muted, 1-line ellipsis) | Confirms which file is resuming; never accent-coloured |
| Primary button | **Continue** (play glyph) | One affirmative verb; matches VLC's `Continue` and the headline |
| Secondary button | **Start from beginning** (restart glyph) | Unambiguous; aligns with Plex's “start from beginning”, Kodi's “Play from beginning”, Apple's “From Beginning”. Keep “Start over” only if width/translation constraints require it |
| Dismiss hint | `Esc` `to dismiss` | Keep; add that clicking the scrim dismisses if implemented |

**Button order:** Primary on top (full width, 46 px) then secondary beneath (46 px), 10 px gap, exactly as today. Do not place two equal-weight buttons side by side; VLC, Plex, Jellyfin and Spotify all make the resume/confirm action visually dominant. Do not add a third “Close” button — the Esc hint and scrim click handle dismissal. Default focus goes to **Continue**.

### 3.3 CSS recipe

```css
.dialog-scrim {
  position: absolute; inset: 0; z-index: 20;
  background: rgb(6 6 7 / .64);
  -webkit-backdrop-filter: blur(12px);
  backdrop-filter: blur(12px);
}

.resume {
  width: 420px;
  padding: 28px;
  border-radius: 16px;
  background-color: var(--elevated);                 /* #18181B */
  background-image: linear-gradient(180deg, #222429 0%, #18181B 96px);
  background-repeat: no-repeat;
  border: 1px solid var(--border);                   /* #2A2A2F */
  box-shadow:
    0 32px 80px rgb(0 0 0 / .62),
    0 10px 28px rgb(0 0 0 / .48),
    inset 0 1px 0 rgb(255 255 255 / .05);
}

.resume-icon {
  width: 48px; height: 48px; border-radius: 14px;
  background: var(--surface);                        /* #0F0F11 */
  border: 1px solid var(--border);
  color: var(--accent);                              /* #A78BFF, 6.56:1 on #18181B */
}

.resume-text h1 { color: var(--text); }              /* 20/26 600 */
.resume-text h1 .stamp { color: var(--accent); font-variant-numeric: tabular-nums lining-nums; }
.filename { color: var(--muted); }                   /* 13/18, 7.61:1 */

.actions { display: flex; flex-direction: column; gap: 10px; }

.btn {
  width: 100%; height: 46px; border-radius: 12px;
  display: inline-flex; align-items: center; justify-content: center; gap: 8px;
  font: 600 13px/18px var(--font-ui);
}

.btn.primary {
  background: var(--grad-play);                      /* 135deg #5DCCFF → #9390FF → #FF7BCB */
  color: var(--ink);                                 /* #060607 */
  border: 0;
  box-shadow: inset 0 1px 0 rgb(255 255 255 / .32);  /* no violet outer glow */
}
.btn.primary:hover { filter: brightness(1.04); }
.btn.primary:active { filter: brightness(.97); }
.btn.primary:focus-visible { outline: 2px solid var(--text); outline-offset: 3px; }

.btn.secondary {
  background: var(--surface);                        /* #0F0F11 */
  color: var(--text);
  border: 1px solid var(--border);                   /* #2A2A2F */
  box-shadow: inset 0 1px 0 rgb(255 255 255 / .04);
}
.btn.secondary .ic { color: var(--muted); }
.btn.secondary:hover { background: var(--hover); border-color: var(--border-strong); }
.btn.secondary:active { background: var(--elevated); }
.btn.secondary:focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; }

.esc-hint { color: var(--muted); }
kbd { background: var(--surface); border: 1px solid var(--border); color: var(--muted); }
```

**Optional stricter-neutral fallback:** if review still finds the gradient CTA too colourful inside a neutral dialog, switch `.btn.primary` to flat `background: var(--accent); color: var(--ink);` (7.50:1). Keep the gradient on the player's Play FAB. Do not keep the gradient and also add violet glow to the card, icon plate or secondary button.

**Contrast of the re-skin:** title 16.27:1, filename 7.61:1, timestamp 6.56:1, secondary label 17.59:1 on `#0F0F11`, `ink` on play stops 7.40–11.14:1. The `#222429` top sheen keeps title/muted above AA (14.26 / 6.67) if any element sits at the very top edge.

---

## 4. Media information dialog re-skin (`docs/designs/media-info-neutral.png`)

The existing `media-info-neutral.html` is already ~90% on-target: `#060607` backdrop, `#18181B` dialog, `#0F0F11` panels, `#2A2A2F` borders and `#A78BFF` tab underline/icon. The job here is normalisation and adding the gradient B glow in the right layer, not a visual overhaul.

### 4.1 Changes

| Element | Current | Recommended Neutral B | Note |
| --- | --- | --- | --- |
| Backdrop | Dark neutral linear/barely-blue radial (`#18181C` centre) + `rgb(6 6 7 / .42)` scrim + 4 px blur | If the dialog is over a **video**: neutral scrim `rgb(6 6 7 / .64)` + 10–12 px blur (same as resume). In the **standalone neutral mockup**: `#060607` canvas with full gradient B `#222429 → #121214 → #060607` top glow | Gradient B lives on the backdrop canvas, not on the dialog |
| Dialog shell | `#18181B`, border `#33333A`, shadow | Keep; add optional 96 px header sheen `#222429 → #18181B` (only if the backdrop gradient is not already doing the lighting) | Do not add both a bright backdrop glow and a strong header sheen in the same composition; one top-light per scene |
| Icon tile | `#0F0F11` / `#2A2A2F` / accent | Keep; verify icon `#A78BFF` on `#0F0F11` = 7.09:1 | Already correct |
| Close button | Muted glyph, no hover state defined | `#A9A9B4` rest; hover `#202024` fill + `#F5F5F7`; 40×40, radius 10; focus ring accent 2 px | Stateful hover/focus required |
| Tabs | Active `#F5F5F7` + 2 px accent underline; rest `#A9A9B4` | Keep; add hover text `#F5F5F7` and subtle `#202024` rounded top hover plate (8 px 8 px 0 0); 2 px accent underline remains the state cue | Underline color is functional accent |
| Content panels | `#0F0F11`, border `#2A2A2F`, panel head same fill | Keep body `#0F0F11`; make panel head `#18181B` with bottom hairline `#2A2A2F` to clarify grouping; radius 12 | If current flat heads look fine, the panel-head change is optional — either way panels are opaque and cover gradient |
| Labels / values | Muted `#A8A8B0`; values `#F5F5F7` 600 13/18 | Use exact `--muted: #A9A9B4`; values `#F5F5F7`; keep 108 px label column, 30 px rows, tabular numerals for size/duration/bitrate/resolution | Token drift fix |
| Footer | Border `#33333A`; Esc hint muted; `Copy details` neutral `#0F0F11`/`#2A2A2F` with accent icon | Keep neutral; hover `#202024`, border `#33333A`; active `#18181B`; focus ring accent 2 px; no gradient on this utility action | Only the icon is accent; label stays `#F5F5F7` |
| Scrollbars / overflow | Not specified | Thin neutral `#33333A` thumb, transparent track; no purple | Only if content scrolls at small window sizes |

### 4.2 CSS deltas

```css
/* Standalone neutral backdrop canvas: gradient B belongs here */
.backdrop-b {
  position: absolute; inset: 0;
  background-color: var(--bg);
  background-image: linear-gradient(180deg, #222429 0%, #121214 36%, #060607 70%, #060607 100%);
  background-repeat: no-repeat;
}

/* Over video instead: neutral scrim only, no painted gradient */
.dialog-scrim {
  background: rgb(6 6 7 / .64);
  -webkit-backdrop-filter: blur(12px);
  backdrop-filter: blur(12px);
}

.dialog {
  background-color: var(--elevated);                 /* #18181B */
  /* optional header sheen, only if .backdrop-b is not used:
  background-image: linear-gradient(180deg, #222429 0%, #18181B 96px);
  background-repeat: no-repeat; */
  border: 1px solid var(--border-strong);            /* #33333A */
  border-radius: 16px;
  box-shadow: 0 32px 80px rgb(0 0 0 / .70), 0 10px 28px rgb(0 0 0 / .52),
              inset 0 1px 0 rgb(255 255 255 / .05);
}

.dialog-icon { background: var(--surface); border: 1px solid var(--border); color: var(--accent); }
.close-btn { color: var(--muted); }
.close-btn:hover { background: var(--hover); color: var(--text); }
.close-btn:focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; }

.tab:hover { color: var(--text); background: rgb(32 32 36 / .60); border-radius: 8px 8px 0 0; }
.tab.active { color: var(--text); }
.tab.active::after { background: var(--accent); }

.panel { background: var(--surface); border: 1px solid var(--border); }
.panel-head { background: var(--elevated); border-bottom: 1px solid var(--border); }
.row dt { color: var(--muted); }
.row dd { color: var(--text); font-variant-numeric: tabular-nums lining-nums; }

.copy-btn {
  background: var(--surface); color: var(--text);
  border: 1px solid var(--border);
}
.copy-btn .ic { color: var(--accent); }
.copy-btn:hover { background: var(--hover); border-color: var(--border-strong); }
.copy-btn:focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; }
```

**Gradient rule for this dialog:** zero gradient on the dialog itself, tabs, panels, buttons or text. The only gradient in the scene is the top glow on the `#060607` backdrop canvas (or the optional subtle header sheen). `Copy details` keeps its neutral tonal treatment.

---

## 5. Queue drawer re-skin (`docs/designs/queue-ion-clean.png`)

### 5.1 Why the current drawer reads purple

In `queue-ion-clean.html` the purple is structural, not just an accent:

- Drawer shell `--elevated: #1B193C`, border `#2C264D`, active row `--hover: #272356` (the whole 590 px × 500 px panel is indigo).
- Headline, subline, titles use lavender-tinted dark text tokens.
- All four placeholder thumbnails are painted from purple/navy SVG palettes (`t-sky1..4`).
- Active state layers four purple cues at once: `#272356` fill, accent border, 3 px accent bar, accent `Now` badge, accent duration, plus active footer toggles with dots.

Result: no neutral surface anywhere for the eye to rest on, so the purple accents no longer read as state. The fix is to neutralise ~90% of the painted area and keep purple only as small state signals.

### 5.2 Drawer anatomy and metrics

| Element | Spec | Notes |
| --- | --- | --- |
| Placement | Keep current footprint: top 64, right 8, bottom 158, width 590; radius 16 | Does not cover top bar or control row ([design.md](../design.md) / [ui-principles.md](ui-principles.md)) |
| Shell | Opaque `#18181B`; `border: 1px solid #2A2A2F`; header sheen `linear-gradient(180deg, #222429 0%, #18181B 96px)` scoped to the top; shadow `0 16px 48px rgb(0 0 0 / .55)` + `inset 0 1px 0 rgb(255 255 255 / .05)` | Never translucent over video; no purple shadow |
| Header | Height 64 px; padding `0 8px 0 20px`; bottom hairline `1px solid #2A2A2F`; title 18/26 600 `#F5F5F7`; subline 12/16 `#A9A9B4` tabular; search 164×32 pill `#0F0F11` / border `#2A2A2F`; close 40×40 | Search focus: border `#A78BFF` + 2 px ring `rgb(167 139 255 / .28)`; no glow blur. Header copy: prefer **Play queue** (two words) or **Up next**; avoid one-word “Playqueue” |
| List | Padding `12px 8px`; row gap `4px`; rows 72 px tall (range 68–74); no global row dividers; thin neutral scrollbar `#33333A` | 72 px fits a 96×54 thumb with 9 px vertical breathing room; current 80 px is acceptable but 72 px is tighter without cramping |
| Row layout | Height 72; padding `0 14px 0 10px`; horizontal gap 12; grip 20×32 → thumb 96×54 (16:9, radius 8) → flexible title (+ optional meta + `Now` pill) → right-aligned duration width 62 | Rounded row radius 12; all rows same metrics; click target is the full row |
| Grip / drag handle | 2×3 dots of 4 px with 3 px gaps; rest colour `#6F6F7A` (or `#A9A9B4` at 65% — use a solid neutral, not accent); hover-row `#F5F5F7`; cursor `grab` / `grabbing`; 20×32 visible, 24×40 hit area | Always visible but quiet; `aria-label="Reorder"`; keyboard `Alt+↑/↓` reorder with live-region announcement; focus-visible ring around row/grip |
| Rest row | Transparent background; title 14/20 600 `#F5F5F7`; duration 13/18 600 `#A9A9B4` tabular; optional episode/meta line 12/16 `#A9A9B4`; artwork true colour with 1 px inset `rgb(255 255 255 / .10)` ring | Do not lower whole-row opacity; dim via `muted` on secondary info/duration only |
| Hover row (non-active) | Background `#202024`; grip `#F5F5F7`; duration `#F5F5F7`; title stays `#F5F5F7`; no accent border | Hover is neutral; accent stays reserved for current/active/focus |
| Active row | Background `#202024`; `box-shadow: inset 0 0 0 1px rgb(167 139 255 / .34)`; 3 px × 36 px accent bar at left edge, radius 3, vertically centred; `Now` pill: height 20, padding 0 8, radius 999, bg `#A78BFF`, text `#060607` 12/16 600, inset top highlight `rgb(255 255 255 / .26)`; duration `#A78BFF`; title `#F5F5F7`; grip neutral | State carried by bar + border + pill + duration — never by fill alone. Optional 3 px `--grad-progress` bar pinned to the bottom of the active thumbnail (played portion) with track `rgb(255 255 255 / .18)` |
| Drag / drop state | Dragged row: bg `#202024`, 1 px accent border, shadow `0 12px 28px rgb(0 0 0 / .45)`, no scale blur; drop target: 2 px `#A78BFF` rounded line between rows; cursor `grabbing` | No coloured glow; keep row opaque |
| Footer | Height 56 px; background `#0F0F11`; top hairline `#2A2A2F`; padding `0 8px`; buttons 40×40 radius 999; icon 22 px; rest `#A9A9B4`; hover bg `#202024` + icon `#F5F5F7`; active (`is-on`) icon `#A78BFF` + 4 px dot at bottom 5; clear at right | Active toggles keep glyph + dot (not colour alone). Clear icon hover can use `#FF587A` with tooltip but no red fill/glow. Focus-visible: 2 px accent ring, 2 px offset |
| Thumbnails / placeholders | Real artwork full colour; neutral placeholder `#0F0F11` with muted film/play glyph; no purple wash across all art | The thumbnails are the main colour source in the panel; never tint UI chrome from them |
| Empty state | Centered 48 px neutral icon plate `#0F0F11` + border `#2A2A2F` + muted icon; title “Queue is empty” 16/22 600 `#F5F5F7`; helper “Add videos from Home or the player menu.” 13/18 `#A9A9B4`; no gradient fill, no purple | If the drawer were ever re-based to a `#060607` empty canvas, the full gradient B ramp would be allowed there — not on the populated list |

### 5.3 CSS recipe

```css
.drawer {
  position: absolute; top: 64px; right: 8px; bottom: 158px; width: 590px; z-index: 30;
  display: flex; flex-direction: column; overflow: hidden;
  background-color: var(--elevated);                 /* #18181B */
  background-image: linear-gradient(180deg, #222429 0%, #18181B 96px);
  background-repeat: no-repeat;
  border: 1px solid var(--border);                   /* #2A2A2F */
  border-radius: 16px;
  box-shadow: 0 16px 48px rgb(0 0 0 / .55), inset 0 1px 0 rgb(255 255 255 / .05);
}

.drawer-head {
  height: 64px; flex: none; display: flex; align-items: center; gap: 10px;
  padding: 0 8px 0 20px; border-bottom: 1px solid var(--border);
}
.drawer-head h2 { color: var(--text); font: 600 18px/26px var(--font-display); }
.qsub { color: var(--muted); font-size: 12px; line-height: 16px; font-variant-numeric: tabular-nums lining-nums; }

.qsearch {
  margin-left: auto; width: 164px; height: 32px; border-radius: 999px;
  background: var(--surface); border: 1px solid var(--border);
}
.qsearch:focus-within { border-color: var(--accent); box-shadow: 0 0 0 2px rgb(167 139 255 / .28); }
.qsearch .ic { color: var(--muted); }
.qsearch input { color: var(--text); }
.qsearch input::placeholder { color: var(--muted); opacity: 1; }

.drawer-head .bare-btn { color: var(--text); border-radius: 50%; }
.drawer-head .bare-btn:hover { background: var(--hover); }
.drawer-head .bare-btn:focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; }

.qlist {
  flex: 1; min-height: 0; padding: 12px 8px;
  display: flex; flex-direction: column; gap: 4px;
}

.qrow {
  position: relative; height: 72px; flex: none; border-radius: 12px;
  display: flex; align-items: center; gap: 12px; padding: 0 14px 0 10px;
  background: transparent;
}
.qrow:not(.is-active):hover { background: var(--hover); }

.qrow.is-active {
  background: var(--hover);                          /* #202024 */
  box-shadow: inset 0 0 0 1px rgb(167 139 255 / .34);
}
.qrow .bar {
  position: absolute; left: 0; top: 50%; width: 3px; height: 36px; border-radius: 3px;
  background: var(--accent); transform: translateY(-50%); display: none;
}
.qrow.is-active .bar { display: block; }

.grip {
  width: 20px; height: 32px; flex: none; cursor: grab;
  display: grid; grid-template-columns: repeat(2, 4px); grid-template-rows: repeat(3, 4px);
  gap: 3px; place-content: center;
}
.grip i { width: 4px; height: 4px; border-radius: 50%; background: #6F6F7A; }
.qrow:hover .grip i, .qrow.is-dragging .grip i { background: var(--text); }
.qrow.is-dragging { cursor: grabbing; }

.qthumb {
  position: relative; width: 96px; height: 54px; flex: none; border-radius: 8px;
  overflow: hidden; background: var(--surface);
}
.qthumb::after {
  content: ""; position: absolute; inset: 0; border-radius: 8px; pointer-events: none;
  box-shadow: inset 0 0 0 1px rgb(255 255 255 / .10);
}

.qtitle { color: var(--text); font-size: 14px; line-height: 20px; font-weight: 600; }
.qmeta { color: var(--muted); font-size: 12px; line-height: 16px; }
.now {
  height: 20px; padding: 0 8px; border-radius: 999px;
  display: inline-flex; align-items: center;
  background: var(--accent); color: var(--ink);
  font-size: 12px; line-height: 16px; font-weight: 600;
  box-shadow: inset 0 1px 0 rgb(255 255 255 / .26);
}
.qdur {
  width: 62px; flex: none; text-align: right;
  color: var(--muted); font-size: 13px; line-height: 18px; font-weight: 600;
  font-variant-numeric: tabular-nums lining-nums;
}
.qrow:hover .qdur { color: var(--text); }
.qrow.is-active .qdur { color: var(--accent); }

/* Optional playback progress inside the active row */
.qrow.is-active .qprogress {
  position: absolute; left: 10px; right: 14px; bottom: 4px; height: 3px;
  border-radius: 999px; background: var(--queue-track); overflow: hidden;
}
.qrow.is-active .qprogress > span {
  display: block; height: 100%; width: 35.6%;
  background: var(--grad-progress); border-radius: inherit;
}

.drawer-foot {
  height: 56px; flex: none; display: flex; align-items: center; gap: 4px;
  padding: 0 8px; background: var(--surface); border-top: 1px solid var(--border);
}
.fbtn {
  position: relative; width: 40px; height: 40px; border-radius: 50%; flex: none;
  display: grid; place-items: center; color: var(--muted); background: none; border: 0;
}
.fbtn:hover { background: var(--hover); color: var(--text); }
.fbtn:focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; }
.fbtn.is-on { color: var(--accent); }
.fbtn.is-on::after {
  content: ""; position: absolute; left: 50%; bottom: 5px; width: 4px; height: 4px;
  margin-left: -2px; border-radius: 50%; background: var(--accent);
}
.fbtn.clear:hover { color: var(--danger); }
.fbtn.clear:focus-visible { outline-color: var(--danger); }
```

**Focus management:** Enter opens/activates a row; `Del` removes; `Alt+↑/↓` reorders; `Esc` closes the drawer (after closing any open menu). The active row must expose `aria-current="true"` and the `Now` pill supplies a text label so state is not colour-only. When searching, the same row style applies; “No results” uses the muted empty-state copy.

**Queue copy:** header `Play queue` (or `Up next` if the product aligns with YouTube/Apple naming), subline `4 items · 1 h 38 min`, search placeholder `Search queue`, footer tooltips `Repeat`, `Shuffle`, `Sort queue`, `Clear queue`. Never label a row “Now” and also rely on accent colour alone; keep the pill text.

---

## 6. Where gradient accents belong (and where they do not)

| Element | Gradient? | Recipe | Notes |
| --- | --- | --- | --- |
| Player Play/Pause FAB | **Yes — play gradient** | `--grad-play` (`#5DCCFF → #9390FF → #FF7BCB` 135°), ink `#060607` | Existing rule; may keep functional glow/inset highlight |
| Logo mark (26–32 px) | **Yes — play gradient** | `--grad-play`, ink glyph | Small brand spark |
| Resume popup primary **Continue** | **Yes — play gradient** (single exception) | `--grad-play`, ink `#060607`, neutral/black shadow (no violet glow) | It is the same decision as pressing Play; the only gradient in the dialog |
| Seekbar played portion | **Yes — progress gradient** | `--grad-progress` (`#7AE0FF → #D0C0FF → #FFB3DF` 90°) | Already in the player |
| Active queue-row progress (optional) | **Yes — progress gradient** | `--grad-progress` on neutral `#33333A` track | Thin 3 px bar inside active thumbnail/row |
| Gradient B canvas backdrop | **Yes — canvas only** | `#222429 → #121214 → #060607` (70% stop) | Media info standalone scene / neutral `#060607` canvas |
| Gradient B shell sheen | **Yes — header band only** | `#222429 → #18181B` over top 96 px | Resume popup, Media info header, Queue header; single source of top light |
| Dialog / drawer shell fill | **No** | Flat `#18181B` + sheen | Never run full ramp down an elevated panel |
| Secondary buttons, `Copy details` | **No** | Flat `#0F0F11` + `#2A2A2F` border | Accent icon only |
| Rows, active row, hover | **No** | Flat `#202024`; accent bar/border/badge | No row-wide gradient or purple wash |
| `Now` badge, tabs, toggles | **No** | Flat `#A78BFF`, ink text / accent glyph+dot | Small flat accents; not gradient |
| Text, icons, scrollbars, borders | **No** | Token colours | Gradient text is banned; no violet glow shadows on panels |

**Single top-light per scene:** on the Media information standalone mockup, choose either the gradient B backdrop canvas *or* the header sheen — not both at full strength. In the player, the resume popup sits over video and uses the neutral black scrim, so its 96 px header sheen is the only top light. The queue drawer sits over video too; its header sheen is the only gradient B in that scene.

---

## 7. Contrast, accessibility and motion guardrails

- **Text:** all title/body text on `#18181B`, `#0F0F11`, and `#202024` clears AA and nearly all clears AAA (`muted` on `#202024` 6.97:1 is AA). Keep small muted text off the very top of the `#222429` peak; use `#F5F5F7` for anything that must sit there.
- **No colour-only state:** active row = accent bar + inset accent border + `Now` pill + accent duration; focus = 2 px ring with offset; active toggles = accent glyph + 4 px dot; selected tabs = text weight/colour + 2 px underline. This matches WCAG 1.4.1 and the Neutral B settings rules.
- **Hit targets:** queue rows full-row clickable; icon buttons 40×40; drag grip hit area at least 24×40 even if the visible dots are 20×32; search 32 px tall (40 px hit padding if needed).
- **Keyboard:** focus trap in modal dialogs; `Esc` dismisses; `Tab` cycles Continue → Start from beginning → dismiss; queue reorder via `Alt+↑/↓`; search input labelled `Search queue`.
- **Motion:** hover/press colour changes 120–160 ms ease; dialog enter/exit 180–220 ms ease-out fade + 4–6 px rise; drag lift no bounce; no pulsing glow, breathing gradient or animated grain. Respect `prefers-reduced-motion` (fade only, no transform).
- **Backdrop blur:** only the modal backdrop over video uses `backdrop-filter`; dialog and drawer surfaces stay 100% opaque. Provide opaque fallback for transparency-disabled / `forced-colors` environments: scrim `rgb(0 0 0 / .72)`, disable background images, use `Canvas` / `CanvasText` / `Highlight` system colours.
- **Banding:** gradient B's ramp is only 10–14 code values per channel from `#222429` to `#060607` across a large canvas; if banding appears on 6-bit/FRC laptop panels or OLED near-black, add a **static** 2–3% monochrome dither/grain overlay or flatten the canvas to `#060607` (which is also the recommended fallback in [settings-background.md](settings-background.md) §5). Never raise the `#222429` peak to make it more visible; keep the sheen confined to headers on elevated shells where the visible ramp is shorter.

---

## 8. Implementation checklist

- [ ] Neutral B tokens defined once; `--muted` is `#A9A9B4` (replace `#B4B0D4` / `#A8A8B0` usages); no indigo token (`#1B193C`, `#272356`, `#2C264D`, `#373063`, `#111026`) remains in dialog (non-settings) CSS.
- [ ] Modal backdrop is `rgb(6 6 7 / .64)` + blur (or opaque fallback), never `rgb(7 6 19 / …)`.
- [ ] Resume popup shell `#18181B` with optional 96 px `#222429 → #18181B` sheen; primary button is the only gradient; secondary icon is muted; wording reads `Continue from 12:34`, `Continue`, `Start from beginning`, `Esc to dismiss`.
- [ ] Media info dialog keeps `#18181B` + `#0F0F11` panels; gradient B appears only on backdrop or header sheen; `Copy details` remains neutral with accent icon.
- [ ] Queue drawer shell `#18181B`, 590 px footprint, 64 px header, 72 px rows, 96×54 thumbs, 20×32 grip, footer `#0F0F11` 56 px; header sheen `#222429 → #18181B`; no full ramp down the panel.
- [ ] Active queue row uses `#202024` + accent bar + inset border + `Now` pill + accent duration; hover is neutral `#202024`; rest rows keep `#F5F5F7` titles and `#A9A9B4` durations (no whole-row opacity dim).
- [ ] Placeholder artwork is neutral, not purple; real artwork is un-tinted with 1 px white-10% inner ring.
- [ ] No violet shadow/glow on dialog cards, badges, search fields or rows; shadows are black.
- [ ] Focus-visible rings, keyboard reorder, `aria-current`, `forced-colors` fallback and reduced-motion verified at 800×500 and 125–150% scaling.
- [ ] Test gradient B on a 6-bit/FRC panel and OLED at low brightness; flatten if banding is visible.

---

## 9. Sources

**VLC**
- [VLC commit — Qt: better wording for the resume playback code (resume panel, Continue/X wording)](https://mailman.videolan.org/pipermail/vlc-commits/2014-December/028416.html)
- [VLC 3.0.23 `main_interface.cpp` source — `createResumePanel`, 6 s timer, `Continue`](https://fossies.org/dox/vlc-3.0.23/main__interface_8cpp_source.html)
- [VLC commit — `Continue playback?` Never/Ask/Always preference](https://mailman.videolan.org/pipermail/vlc-commits/2016-December/038922.html)
- [VLC `modules/gui/qt/style/systempalette.cpp` — dark palette, accent roles](https://github.com/videolan/vlc/blob/master/modules/gui/qt/style/systempalette.cpp)
- [VLC `modules/gui/qt/playlist/qml/PlaylistDelegate.qml` — current indicator accent, selected item background, drag/artwork](https://github.com/videolan/vlc/blob/master/modules/gui/qt/playlist/qml/PlaylistDelegate.qml)
- [VLC `modules/gui/qt/playlist/qml/PlaylistPane.qml` — “Play Queue” pane, empty state](https://github.com/videolan/vlc/blob/master/modules/gui/qt/playlist/qml/PlaylistPane.qml)

**mpv frontends — IINA and Celluloid**
- [IINA `SidebarPlaylistPane.swift` — row heights 30/26 px, sidebar table, current triangle, 3 px controlAccentColor progress bar, drag/drop, toolbar](https://github.com/iina/iina/blob/develop/iina/SidebarPlaylistPane.swift)
- [IINA `Localizable.strings` — `Resume`, `Resume last playback position`, `Show Playlist Panel`](https://github.com/iina/iina/blob/develop/iina/en.lproj/Localizable.strings)
- [IINA issue #5408 — Resume last playback position controls mpv Watch Later (automatic, no prompt)](https://github.com/iina/iina/issues/5408)
- [IINA 1.5.0 release notes — interface redesign, spacing, Compact Interface, docked sidebars](https://iina.io/blog/150-release)
- [IINA PR #5516 — playlist progress view redesigned to taller accent-coloured bar](https://github.com/iina/iina/pull/5516)
- [Celluloid `celluloid-playlist-widget.c` — playlist header/search/toolbar, `.navigation-sidebar`, `.heading` current title, `.dim-label` duration, drag source/target, empty state](https://github.com/celluloid-player/celluloid/blob/master/src/celluloid-playlist-widget.c)
- [Celluloid `celluloid-preferences-dialog.c` — libadwaita preferences dialog, dark-theme-enable](https://github.com/celluloid-player/celluloid/blob/master/src/celluloid-preferences-dialog.c)
- [Celluloid repository/README — F9 playlist, drag-and-drop reorder](https://github.com/celluloid-player/celluloid)
- [UbuntuHandbook — Celluloid 0.28 redesigned playlist as full-height semi-transparent sidebar](https://ubuntuhandbook.org/index.php/2025/04/celluloid-player-0-28-added-lua-modules-support-redesigned-ui/)
- [DeepWiki — Celluloid Main Window: AdwOverlaySplitView right-side overlay sidebar](https://deepwiki.com/celluloid-player/celluloid/4.1-main-window)

**Plex**
- [Plex Support — Plex Web App Player: resume or start from the beginning, Play Queue control](https://support.plex.tv/articles/200392226-plex-web-app-player)
- [Plex Support — Play Queues: reorder, remove, add, Play Next / Add to Up Next, save as playlist](https://support.plex.tv/articles/202188298-play-queues)
- [Plex Support — Play Queue Post-Play Screen: Playing Next countdown, previous item, auto-advance](https://support.plex.tv/articles/202605013-play-queue-post-play-screen)
- [Plex UI design extraction (third-party) — charcoal surfaces, Plex Yellow #E5A00D, dark ink #1A1304, yellow role list](https://github.com/Meliwat/awesome-ios-design-md/blob/main/design-md/video/plex/DESIGN.md)

**Jellyfin**
- [Jellyfin Web dark theme overrides (`theme.scss`)](https://github.com/jellyfin/jellyfin-web/blob/master/src/themes/dark/theme.scss)
- [Jellyfin Web `upnextdialog.scss` — 30 em bottom-right panel, `rgba(0,0,0,.7)`, `#404040` buttons](https://github.com/jellyfin/jellyfin-web/blob/master/src/components/upnextdialog/upnextdialog.scss)
- [Jellyfin Web `upnextdialog.js` — Up Next countdown/show logic](https://github.com/jellyfin/jellyfin-web/blob/master/src/components/upnextdialog/upnextdialog.js)
- [Jellyfin Web PR #7277 — CSS variables for dark theme](https://github.com/jellyfin/jellyfin-web/pull/7277)
- [Jellyfin design token extraction (third-party) — #101010 / #202020 / #363636, #00A4DC, #AC5CC3, backdrops and OSD scrims](https://www.getappdesign.md/designs/jellyfin)
- [Jellyfin Web legacy dark theme mirror — `.dialog`, `.nowPlayingPlaylist`, `.backgroundContainer.withBackdrop`, `#00a4dc` buttons, `#303030` raised, `#404040`](https://git.uninsane.org/shelvacu-mirrors/jellyfin-web/blame/commit/1161cefe88e48e640b26660b8024bcb2acd81727/src/themes/dark/theme.scss)

**Infuse**
- [Firecore Support — Infuse Settings Overview: Up Next List option (Watching Only/On)](https://support.firecore.com/hc/en-us/articles/360015608854-Settings-Overview)
- [Firecore Community — Continue Watching vs Next Up, Plex merged lists, Infuse top row](https://community.firecore.com/t/jellyfin-pms-and-jellyfin-continue-watching-only-for-pms/59923)
- [Firecore Community — pre-play screen from Continue Watching items (Apple TV, Direct Mode)](https://community.firecore.com/t/unable-to-navigate-seasons-from-continue-watching-items-direct-mode/48496)
- [Firecore Community — Infuse Up Next cards vs Jellyfin On Deck sections](https://community.firecore.com/t/jellyfin-merge-continue-watching-and-up-next/39898)

**Stremio**
- [Stremio Web `usePrimaryAction.ts` — `LIBRARY_RESUME` primary action with `CONTINUE_WATCHING_TIME_LEFT` sublabel](https://github.com/Stremio/stremio-web/blob/development/src/routes/Details/usePrimaryAction.ts)
- [Stremio Core `continue_watching_preview.rs` — Continue Watching list model](https://github.com/Stremio/stremio-core/blob/development/src/models/continue_watching_preview.rs)
- [Stremio Web repository — player and UI overview](https://github.com/Stremio/stremio-web)
- [Stremio Video — player abstraction layer](https://github.com/Stremio/stremio-video)

**Apple TV / tvOS**
- [Apple Developer — Customizing the tvOS playback experience: AVKit player, Info View Actions, play from beginning](https://developer.apple.com/documentation/avkit/customizing-the-tvos-playback-experience)
- [Apple HIG — Materials](https://developer.apple.com/design/human-interface-guidelines/materials)
- [Apple HIG — Dark Mode](https://developer.apple.com/design/human-interface-guidelines/dark-mode)
- [Keiver Hernandez — Up Next on Apple TV with AVContentProposal: AVKit Info tab, From Beginning action, Up Next tab cards](https://keiver.dev/lab/up-next-apple-tv-avcontentproposal)
- [9to5Mac — tvOS 15.4 adds Up Next queue to Apple TV video player](https://9to5mac.com/2022/01/27/tvos-15-4-beta-adds-up-next-queue-to-apple-tv-video-player)
- [Apple Discussions — Up Next partially watched row progress indicator line](https://discussions.apple.com/thread/255042590)

**YouTube / YouTube Music**
- [YouTube Help — Queue videos: Add to queue, Play next/last in queue, Clear queue, Save to playlist](https://support.google.com/youtube/answer/9546304)
- [YouTube Blog — 2019 desktop/tablet redesign: customizable queue on desktop](https://blog.youtube/news-and-events/introducing-fresh-new-look-for-youtube)
- [9to5Google — YouTube Music 2025 Now Playing redesign: Up Next handle and dual-pane queue](https://9to5google.com/2025/09/11/youtube-now-playing-2025-redesign)
- [9to5Google — YouTube Music April 2026 split-view Now Playing / Up Next redesign](https://9to5google.com/2026/04/23/youtube-music-split-now-playing-redesign)
- [Android Authority — YouTube Music split-screen Now Playing / Up Next](https://www.androidauthority.com/youtube-music-now-playing-redesign-split-screen-3657648/)

**Spotify**
- [Spotify Support — Play Queue: desktop/web access, Now Playing / Next from / Next in queue / Next up, drag to reorder, clear queue](https://support.spotify.com/us/article/play-queue)
- [Spotify Community — How does the Play Queue work? Section descriptions, mobile drag handle on right, Edit → Move up](https://community.spotify.com/t5/FAQs/How-does-the-Play-Queue-work/ta-p/1308142)
- [Spotify Community — Desktop Jam: Queue opens in right sidebar while browsing main area](https://community.spotify.com/t5/Desktop-Windows/Desktop-Jam-now-available/td-p/5934033)
- [Spotify design tokens (third-party) — #121212 / #181818 / #1f1f1f / #282828, #1ED760 only on play/active/CTA, #b3b3b3 secondary text](https://www.shadcn.io/design/spotify/raw)
- [Spotify CSS extraction (third-party) — neutral grays on black, green on the thing being played; hover/selected values](https://github.com/benjitaylor/skills/blob/main/stageshow/examples/spotify/spotify.css)
- [Spotify design-system specimen (third-party) — surface ladder and accent roles](https://specimen.nexonauts.com/style/1514a95f-878c-4d4d-bb14-99d1b83f6227)

**Project references**
- [color.md](color.md) — Ion Prism tokens; gradient/glow/glass rules
- [settings-background.md](settings-background.md) — Neutral B contrast tables and gradient/glow cautions
- [ui-principles.md](ui-principles.md) — drawer/dialog layering, focus, Esc order, no ambient accent
- [control-buttons.md](control-buttons.md) — active toggle glyph + dot language
- `docs/designs/src/settings2-general.html` — source of the Neutral B token block
- `docs/designs/src/resume-popup.html`, `media-info-neutral.html`, `queue-ion-clean.html` — current mockup implementations
- `docs/designs/resume-popup.png`, `media-info-neutral.png`, `queue-ion-clean.png` — current renders
