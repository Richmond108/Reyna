# UI Design Canon: 40 Practical Rules for a Dark Windows Media Player

**Project:** Windows desktop media player (dark, frameless, overlay-driven, custom seekbar)
**Date:** 2026-12-19
**Status:** Design canon / review checklist
**Companions:** [design.md](../design.md) (tokens, layout spec, motion, shortcuts) · mockups in `docs/designs/src/` (`player-mint.html`, `tracks-mint.html`, `home-mint.html`)

This is the working canon for evaluating any player, Tracks, Home, or Settings mockup and implementation. It condenses Nielsen's 10 heuristics, Laws of UX, Gestalt, visual hierarchy, spacing systems, WCAG 2.2, Fluent 2 / Windows, Apple HIG, Material 3, and Refactoring UI into **20 MUST rules** and **20 AVOID rules**. Each rule is testable and cites its sources.

- **MUST (M1–M20):** required behavior. A design or build missing any MUST item is not ready for review.
- **AVOID (A1–A20):** known failure modes. Finding any of these is a review defect; the rule states what to do instead.
- Project values (56 px top bar, 112 px bottom overlay, 64 px play button, 12 px radius, Mint Condition tokens, Mint/others palettes) come from [design.md](../design.md). Where a general guideline conflicts with Windows conventions, **Fluent 2 / Windows wins** (see M4, A16–A18).

---

## 1. MUST — 20 rules to build in

### M1. Visibility of system status: acknowledge every action on the same frame

Swap the Play/Pause glyph immediately on click, `Space`, or `K`, even while the engine is still starting. Stateful controls (Tracks, Bookmark, Mute, active speed ≠ 1×, fullscreen) turn `accent` with a pressed icon; the seekbar distinguishes unplayed, buffered, and played ranges; snapshot shows a toast (`Snapshot saved · Open folder · Copy`). Never leave a click with no visible result.
**Source:** [NN/g #1 Visibility of System Status](https://www.nngroup.com/articles/ten-usability-heuristics/) · [IINA 1.5 stateful toolbar buttons](https://www.iina.io/release-note/1.5.0.html)

### M2. Match the real world and Windows conventions

Use native caption buttons (46 × 32), Snap Layouts on maximize hover, close-hover in semantic red, a top-left back arrow that returns to Home, and familiar player keys (`Space`/`K`, `J`/`L` ±10 s, `←`/`→` ±5 s, `M`, `F`, `Esc`, `0`–`9`, `?`). Express state with media vocabulary users already know: timecode, speed pill `1×`, buffered bar, chapter ticks. Tooltips name the action **and** its shortcut (`Play (K)`).
**Source:** [NN/g #2 Match System and Real World](https://www.nngroup.com/articles/match-system-real-world/) · [Microsoft: Title bar design](https://learn.microsoft.com/en-us/windows/apps/design/basics/titlebar-design) · [YouTube shortcut conventions](https://support.google.com/youtube/answer/7631406?hl=en)

### M3. User control and freedom: `Esc` always exits the current layer

`Esc` closes the topmost layer in order: tooltip/menu → dialog → Tracks/Playqueue drawer → fullscreen. Leave fullscreen back to the exact prior windowed bounds, never a borderless maximized substitute. The overlay stays visible while paused, dragging, hovering a control, or while a panel/menu is open, and hides only after 2.5 s of idle playback when the pointer leaves the controls. Drawers never auto-open; only one right-side drawer exists at a time. Return from the player restores Home scroll, active tab, and focused item.
**Source:** [NN/g #3 User Control and Freedom](https://www.nngroup.com/articles/user-control-and-freedom/) · [mpv OSC behavior reference](https://github.com/mpv-player/mpv/blob/master/DOCS/man/osc.rst)

### M4. Consistency and standards: one token system, Fluent 2 first, HIG and M3 as craft references

Drive every surface from the theme tokens (`background < surface < elevated`, `text`, `muted`, `hover`, `accent`, `ink`) and shared radii (8 small, 12 base, 16 large, pill/circle). The app stays dark regardless of Windows light mode. Follow **Fluent 2 / Windows** for native chrome, Segoe UI Variable (`Segoe UI` fallback), Snap Layouts, and theming. Borrow principles from **Apple HIG** (content first, legibility, clarity, deference) and **Material 3** (state layers, spacing scale, motion tokens, color-role thinking) — never their platform-specific components. Same grammar across Home, player, and drawers: section header left, item count in `muted`, actions right.
**Source:** [Fluent 2 design system](https://fluent2.microsoft.design/) · [Windows design principles](https://learn.microsoft.com/en-us/windows/apps/design/signature-experiences/design-principles) · [Apple HIG — Accessibility](https://developer.apple.com/design/human-interface-guidelines/accessibility) · [Material 3 — Color system](https://m3.material.io/styles/color/system/overview)

### M5. Error prevention: make invalid states unreachable or visibly disabled

Disable Previous/Next at 0.38 opacity when the queue has one item instead of silently doing nothing; clicking an already-selected track row is a no-op; seek targets are clamped to `[0, duration]`; the Tracks drawer uses one `radiogroup` per column so at most one track is active per column. Destructive actions (Clear Continue Watching, delete file) require a short confirmation with the safe option as default; deleting uses the Recycle Bin. Validate Continue Watching entries on Home load and window focus and prune missing files before rendering.
**Source:** [NN/g #5 Error Prevention](https://www.nngroup.com/articles/ten-usability-heuristics/) · [NN/g error message guidelines](https://www.nngroup.com/articles/error-message-guidelines/)

### M6. Recognition rather than recall: every important action is visible or one obvious step away

Expose Play/Pause, skip, previous/next, volume, bookmark, playqueue, tracks, speed, snapshot, and fullscreen directly in the control row or the always-visible `⋯` menu. Keep `⋯` and Play visible in every list row (never hover-only). Every button has a 500 ms tooltip with name + shortcut; focus-visible shows it immediately; `?` opens the full cheat sheet. Track columns are always labeled (`SUBTITLE | AUDIO | VIDEO`) even when a column is empty. Secondary actions live behind an explicit chevron or context menu, never behind undocumented mouse chords.
**Source:** [NN/g #6 Recognition Rather Than Recall](https://www.nngroup.com/articles/recognition-and-recall/) · [NN/g: Ten heuristics](https://www.nngroup.com/articles/ten-usability-heuristics/) · [WAI-ARIA Tooltip pattern](https://www.w3.org/WAI/ARIA/apg/patterns/tooltip/)

### M7. Flexibility and efficiency of use: accelerators for regulars, visible paths for everyone

Support the full shortcut set (`K`/`Space`, `J`/`L`, arrows, `Shift+P`/`Shift+N`, `M`, `F`, `T`, `C`, `B`, `S`, `[`/`]`, `0`–`9`, `Ctrl+O`, `?`), keyboard seeking from a focused seekbar (arrows ±5 s, `Home`/`End`, `0`–`9`), a 120 ms hover preview with thumbnail + timestamp + chapter title, right-click context menus, drag-and-drop, and the focus-visible shortcut tooltip. Shortcuts augment visible controls; they never replace them. Do not fire shortcuts while focus is in a text field.
**Source:** [NN/g #7 Flexibility and Efficiency of Use](https://www.nngroup.com/articles/flexibility-efficiency-heuristic/) · [W3C WCAG 2.2 — Keyboard (2.1.1)](https://www.w3.org/TR/WCAG22/)

### M8. Aesthetic and minimalist design: the video is the interface

Keep the stage pure `#000`, letterboxed, with nothing over it except scrims, title/meta, subtitles, and the overlay band. Reserve `accent` for functional UI only: play fill, played range, check marks, active tab indicator, progress fill, focus ring, and the primary action. Chrome earns its place: one overlay band, one right drawer, no recommendations, no social features, no Discover or Browse tabs. Home has one job (Continue Watching + Library); the player has one job (playback).
**Source:** [NN/g #8 Aesthetic and Minimalist Design](https://www.nngroup.com/articles/aesthetic-minimalist-design/) · [YouTube Help — dark theme](https://support.google.com/youtube/answer/7385323?hl=en)

### M9. Help users recognize, diagnose, and recover from errors

Write errors in plain language, name the object, and offer the next action inline: `Snapshot saved · Open folder · Copy`, `1 missing file removed from Continue Watching` with `role="status"`. If a file fails to open or a subtitle fails to load, say what failed and what to try (e.g., “Load subtitle…” remains available). Never leave a deleted or missing file as a card or queue entry. Dismissible toasts auto-expire; errors that need a decision use a dialog with a clear primary and `Esc` (= safe default).
**Source:** [NN/g #9 Help Users Recognize, Diagnose, and Recover from Errors](https://www.nngroup.com/articles/ten-usability-heuristics/) · [NN/g error message guidelines](https://www.nngroup.com/articles/error-message-guidelines/)

### M10. Help and documentation in context

Tooltips (500 ms delay, 12 px, `elevated` surface, 8 px radius, name + shortcut) are the first line of help; `?` opens the complete keyboard cheat sheet; Settings contains shortcuts and explains non-obvious behavior (speed presets, volume up to 200 %, subtitle delay). Help is searchable or scannable by task, not a wall of checkboxes. First-run or empty states explain the next step (“Drop a video here” + `Open File` / `Open Folder`).
**Source:** [NN/g #10 Help and Documentation](https://www.nngroup.com/articles/help-and-documentation/) · [NN/g: Progressive Disclosure](https://www.nngroup.com/articles/progressive-disclosure/)

### M11. Fitts's Law: big targets where the pointer naturally lands

Make Play/Pause a 64 px circle with an `ink` icon (not white), geometrically centered via a `1fr auto 1fr` grid so it never drifts with side-cluster width. Minimum target is 40 × 40 DIP for every icon button (the 28 × 28 alphabet rail is a secondary index only, with scroll and type-to-jump alternatives); primary list rows are 72 px and track rows at least 52 px. Give the seekbar a 24 px hit row around a 4 px track that grows to 8 px on hover/drag, with a 14 px handle. Keep volume at 96 px (80 px under 1200 px, 72 px under 960 px). Gap between the Play button and skip controls is 8 px. Collapse secondary buttons (Bookmark, Playqueue) into `More` below 960 px instead of squeezing the transport.
**Source:** [Laws of UX — Fitts's Law](https://lawsofux.com/fittss-law/) · [Microsoft: Targeting](https://learn.microsoft.com/en-us/windows/apps/design/input/guidelines-for-targeting) · [WCAG 2.2 SC 2.5.8 Target Size (Minimum)](https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html)

### M12. Hick's Law: fewer choices per decision, advanced depth on demand

The transport shows five controls (skip back, previous, Play, next, skip forward); speed is a compact preset list (`0.25×`–`5×`, grouped by a divider); each Tracks column is a single radio choice; Home has three tabs at most (`Home`, `Video`, `Music`). Collapse secondary actions at narrow widths, put rarely used actions in the `⋯` menu or Settings, and group long lists by first letter. Do not add a button for every feature; each new control raises decision time for Play.
**Source:** [Laws of UX — Hick's Law](https://lawsofux.com/hicks-law/) · [NN/g: Progressive Disclosure](https://www.nngroup.com/articles/progressive-disclosure/)

### M13. Miller's Law: chunk controls, data, and settings into small meaningful groups

Organize the control row into three zones (left: time + toggles + speed; center: transport; right: audio + window); keep 4 px gaps inside clusters and 16 px column gaps between zones, with 8 px between the five transport buttons. Tracks always uses three columns with independent scroll. Settings has a few grouped pages, not dozens of flat toggles. Cap Continue Watching at 12 entries. Chunk metadata with `·` separators (`2024 · 1 h 52 min · 1080p · MKV`) instead of a long sentence.
**Source:** [Laws of UX — Miller's Law](https://lawsofux.com/millers-law/)

### M14. Jakob's Law: users arrive knowing YouTube, VLC, mpv, and Windows

Borrow the established media-player mental model: seekbar above transport; Play at the bottom center; time at the far edges; volume at bottom right; fullscreen at bottom right; back arrow top left; caption buttons top right; `Space`/`K` plays; `←`/`→` seeks; `F` toggles fullscreen; `Esc` exits. Put the file title over the video (top-left, below the top bar, not in the title bar) so it matches the player mental model instead of an Explorer window. Preserve learned locations (M3 stability) so users do not have to re-learn the chrome.
**Source:** [Laws of UX — Jakob's Law](https://lawsofux.com/jakobs-law/) · [Microsoft: Navigation history and backwards navigation](https://learn.microsoft.com/en-us/windows/apps/design/basics/navigation-history-and-backwards-navigation)

### M15. Aesthetic-Usability Effect: earn trust with polish, then verify with usability

Apply the design system without exception: 4 px base grid with only 8 / 12 / 16 / 24 / 32 px spacing steps; 12 px radius on cards, menus, thumbnails, and the windowed stage; 16 px on the drawer and dialogs; pill/circle on sliders, chips, and the play button; a strict type scale (24/32 700 sections, 20/26 600 file title, 18/26 600 panel titles, 14/20 body, 13/18 buttons, 12/16 metadata). Visually polished products are perceived as more usable, so pair every polish pass with task-based checks (seek accuracy, target reach, readability) — attractive does not mean usable.
**Source:** [Laws of UX — Aesthetic-Usability Effect](https://lawsofux.com/aesthetic-usability-effect/) · [NN/g — The Aesthetic-Usability Effect](https://www.nngroup.com/articles/aesthetic-usability-effect/) · [Refactoring UI](https://www.refactoringui.com/)

### M16. Doherty Threshold: keep every response under ~400 ms and make latency feel instant

Swap Play/Pause glyph and toggle states on the same frame as input; hover states within 120 ms; seekbar focus ring and tooltip on focus-visible immediately; hover preview after 120 ms; card lift 160 ms; overlay fade 200 ms; drawer slide 220 ms ease-out, all with `prefers-reduced-motion` fallbacks. Show a pressed state (scale 0.96 on Play) at pointer-down. If opening a file, probing tracks, or scanning a folder takes longer than ~300–400 ms, show an in-context status/progress indicator instead of a frozen UI; keep the UI thread free.
**Source:** [Laws of UX — Doherty Threshold](https://lawsofux.com/doherty-threshold/) · [Microsoft: Timing and easing](https://learn.microsoft.com/en-us/windows/apps/design/motion/timing-and-easing) · [Material 3 — Easing and duration](https://m3.material.io/styles/motion/easing-and-duration/tokens-specs)

### M17. Gestalt: grouping must be visible without reading labels

Use **proximity** (4 px inside clusters, 16 px between control zones, 16 px gap between rail cards, 8 px gap between title and meta) and **common region** (the bottom scrims hold the title and controls; drawers are opaque bordered surfaces over video; the three Tracks columns share one drawer card with hairline dividers). Use **similarity** (20 px outline icons at 1.8 stroke, consistent circular icon buttons, `accent` always means active/played/selected) and **continuity** (the seekbar is one horizontal pill with ticks for chapters). Elements that do different jobs must not look alike; elements that do the same job must match.
**Source:** [Interaction Design Foundation — Gestalt Principles](https://www.interaction-design.org/literature/topics/gestalt-principles) · [NN/g — Gestalt Proximity](https://www.nngroup.com/articles/gestalt-proximity/) · [NN/g — Law of Common Region](https://www.nngroup.com/articles/common-region/) · [NN/g — Gestalt Similarity](https://www.nngroup.com/articles/gestalt-similarity/)

### M18. Visual hierarchy: one primary thing per view, ranked by size, weight, and color

Over the video: file title 20/26 600 `#FFFFFF` with text-shadow, metadata 12/16 `rgba(255,255,255,.78)`; subtitles 24/30 600 centered, bottom at 236 px when the overlay is visible (48 px safe margin when hidden). In panels: panel title 18/26 600 > row primary 14/20 600 > row secondary 12/16 `muted`. Use tabular numerals (`font-variant-numeric: tabular-nums`) with fixed minimum widths (elapsed 60 px, total 68 px) so timecodes never jitter. One filled accent button per view (Home: `Open File`; Player: Play). De-emphasize secondary text with `muted`, not by shrinking it below 12 px.
**Source:** [Interaction Design Foundation — Visual Hierarchy](https://www.interaction-design.org/literature/topics/visual-hierarchy) · [Refactoring UI — 7 Practical Tips for Cheating at Design](https://medium.com/refactoring-ui/7-practical-tips-for-cheating-at-design-40c736799748) · [Microsoft: Typography in Windows](https://learn.microsoft.com/en-us/windows/apps/design/signature-experiences/typography)

### M19. Spacing scale: use tokens, not one-off margins

Everything sits on a 4 px base and uses only the scale 4 / 8 / 12 / 16 / 24 / 32 px, exposed as CSS custom properties. Anchor geometry: 56 px top bar; windowed stage inset 8 px; bottom overlay band 112 px = 8 px top padding + 24 px seek row + 8 px gap + 72 px control row; 24 px horizontal padding in the control row and seek row; 16 px within drawer columns; 32 px Home page side padding (card rail and section headers); 16 px between Continue Watching cards. Inside a control, spacing is controlled by the 40 px hit box, not extra padding. Prefer more whitespace over borders.
**Source:** [Microsoft Learn — Spacing in Windows apps](https://learn.microsoft.com/en-us/windows/apps/design/style/spacing) · [Material 3 — Grids and spacing](https://m3.material.io/foundations/layout/understanding-layout/spacing) · [Refactoring UI](https://www.refactoringui.com/)

### M20. Contrast and accessibility mechanics: WCAG 2.2 is the floor, not the goal

Text on `background`/`surface`/`elevated` must meet 4.5:1 (large 3:1) and non-text UI (icons, seek track, focus ring, check marks, dividers that carry meaning) 3:1. Use `ink` (not white) for glyphs on `accent`; all five themes already pass (accent/background ≥ 6.52:1; ink/accent ≥ 6.59:1; muted/elevated ≥ 6.26:1). Focus is visible: 2 px `accent` ring with a 2 px `background` gap on `:focus-visible`, never obscured by overlays (2.4.11) and never removed. Targets meet WCAG 2.5.8's 24 × 24 CSS px minimum (the project targets 40 × 40 DIP), and the seekbar has a non-drag path: click a point or chapter tick, arrows / `Home` / `End` / `0`–`9` while focused. Hover preview is hoverable and dismissible; auto-hiding chrome can be temporarily paused (pause keeps it visible); twinkle-free tooltips avoid timing traps. Respect `prefers-reduced-motion`, support Windows contrast themes, and use semantic roles: `role="slider"` with `aria-valuetext` for the seekbar, `radiogroup` per tracks column, `role="status"` for toasts, modal focus trap + restore for dialogs, `aria-label` + `aria-pressed` on toggle buttons.
**Source:** [W3C WCAG 2.2](https://www.w3.org/TR/WCAG22/) · [1.4.3 Contrast (Minimum)](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html) · [1.4.11 Non-text Contrast](https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast.html) · [2.4.13 Focus Appearance](https://www.w3.org/WAI/WCAG22/Understanding/focus-appearance.html) · [2.4.11 Focus Not Obscured](https://www.w3.org/WAI/WCAG22/Understanding/focus-not-obscured-minimum.html) · [2.5.7 Dragging Movements](https://www.w3.org/WAI/WCAG22/Understanding/dragging-movements.html) · [2.5.8 Target Size](https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html) · [1.4.13 Content on Hover or Focus](https://www.w3.org/WAI/WCAG22/Understanding/content-on-hover-or-focus.html) · [2.3.3 Animation from Interactions](https://www.w3.org/WAI/WCAG22/Understanding/animation-from-interactions.html) · [WAI-ARIA Slider pattern](https://www.w3.org/WAI/ARIA/apg/patterns/slider/) · [Windows contrast themes](https://learn.microsoft.com/en-us/windows/apps/design/accessibility/high-contrast-themes)

---

## 2. AVOID — 20 defects to reject on sight

### A1. Mystery-meat icons, hidden mouse chords, config-only features

Do not ship an icon-only button whose meaning depends on hover text that never appears, and never make left-click, Shift+click, middle-click, and right-click on the same control perform different actions (the mpv OSC/`osc.conf` trap). Do not hide important behavior in config files or undocumented gestures. Every visible button does what its icon and tooltip say; secondary actions get an explicit `⋯`, chevron, or menu.
**Instead:** visible labeled-on-hover buttons, `⋯` menus, shortcut hints in tooltips, a `?` cheat sheet.
**Source:** [mpv On Screen Controller manual](https://github.com/mpv-player/mpv/blob/master/DOCS/man/osc.rst) · [NN/g #6 Recognition Rather Than Recall](https://www.nngroup.com/articles/recognition-and-recall/)

### A2. Silent failures, dead controls, and unhandled missing files

Do not let Previous/Next do nothing; do not show `-1 ms` or raw negative timestamps as remaining time; do not render cards for deleted or moved files; do not show an error dialog with only “OK”; do not claim success before a snapshot is written. Silence reads as breakage.
**Instead:** visibly disable unavailable actions, prune missing entries with one status toast, give errors an inline recovery action, confirm completion with a toast.
**Source:** [NN/g #9 Error Recovery](https://www.nngroup.com/articles/ten-usability-heuristics/) · [NN/g error message guidelines](https://www.nngroup.com/articles/error-message-guidelines/) · [W3C Status Messages (4.1.3)](https://www.w3.org/WAI/WCAG22/Understanding/status-messages.html)

### A3. Self-opening panels, competing sidebars, duplicated information

Do not auto-open the Tracks or Playqueue drawer on playback start, file switch, or app launch. Do not keep a permanent sidebar, do not open both drawers at once, and do not repeat the same title/track metadata in several panes. Drawers start closed and open only on `T`, the sliders button, or an explicit click; `Esc` closes them.
**Instead:** one right drawer at a time, closed by default, with a stable top bar that does not shift when it opens.
**Source:** [Spotify Community — Now Playing View sidebar](https://community.spotify.com/forum/en/discussion/5600889/desktop-new-now-playing-view-sidebar) · [IINA UX audit #6540](https://github.com/iina/iina/issues/6540) · [NN/g #3 User Control and Freedom](https://www.nngroup.com/articles/user-control-and-freedom/)

### A4. Control and menu overload

Do not crowd the player with every feature, do not add Discover, Browse, recommendations, social, or disc menus, and do not mirror PotPlayer's sprawling options or long context menus. A cluster of 8+ icon buttons, a settings page of 40 checkboxes, or nested right-click trees turns playback into a hunt.
**Instead:** keep 5 transport controls, one `More` overflow for secondary actions, short grouped context menus (≤ 8 items with dividers), and few grouped Settings pages.
**Source:** [Laws of UX — Hick's Law](https://lawsofux.com/hicks-law/) · [Laws of UX — Miller's Law](https://lawsofux.com/millers-law/) · [MakeUseOf — PotPlayer review](https://www.makeuseof.com/tag/does-your-media-player-suck-try-a-unique-alternative-daum-potplayer-windows/) · [NN/g — Progressive Disclosure](https://www.nngroup.com/articles/progressive-disclosure/)

### A5. Tiny, crowded, hover-only, or moving targets

Do not shrink icon buttons below 40 × 40 DIP, do not make `⋯`/Play/context actions appear only on hover, do not place Play within a few pixels of Next (keep the 8 px center gap), do not use the 32 px alphabet rail as the only navigation, and do not let the transport drift when the left/right clusters change width. Do not require a hover to discover a primary action.
**Instead:** 64 px Play, 40 × 40 icon buttons, 24 px seek hit row, centered 1fr/auto/1fr transport, always-visible secondary menu, keyboard/scroll alternatives for the letter rail.
**Source:** [Laws of UX — Fitts's Law](https://lawsofux.com/fittss-law/) · [WCAG 2.2 SC 2.5.8](https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html) · [Microsoft: Targeting](https://learn.microsoft.com/en-us/windows/apps/design/input/guidelines-for-targeting)

### A6. Reinventing media-player interaction

Do not reverse seek direction, bind seek to the mouse wheel over the whole video, make double-click do anything other than fullscreen, make a single click on the video do anything other than play/pause, or treat `Back` as browser history. Do not truncate filenames by character count (mpv's `boxmaxchars`); truncate by measured pixel width with a 2-line clamp and a tooltip. Do not replace standard captions with custom chunky floating buttons that ignore Snap Layouts.
**Instead:** follow Windows/YouTube/mpv conventions, use pixel-measured ellipsis, keep `Home` as the single back destination, and use native caption behavior.
**Source:** [Laws of UX — Jakob's Law](https://lawsofux.com/jakobs-law/) · [mpv manual — `boxmaxchars`](https://github.com/mpv-player/mpv/blob/master/DOCS/man/osc.rst) · [Microsoft: Title bar design](https://learn.microsoft.com/en-us/windows/apps/design/basics/titlebar-design)

### A7. Decorative accent, glow, glass, and ambient effects

Do not use `accent` as body text, a large panel fill, or decoration; do not add colored glows behind the Play button, ambient color spill sampled from the video, blurred video behind panels, glassmorphism, or neon drop shadows. The stage stays `#000`; overlays use neutral black scrims. Do not place palette `surface` fills directly on top of moving footage. Attractive motion effects never justify reduced readability or distraction.
**Instead:** neutral scrims (`rgba(0,0,0,.72)` top; `.90→.58→0` bottom), opaque `surface` panels, one functional accent, surface-lightness for elevation.
**Source:** [YouTube Help — ambient mode](https://support.google.com/youtube/answer/12827017?hl=en) · [YouTube Help — dark theme](https://support.google.com/youtube/answer/7385323?hl=en) · [Refactoring UI — Building Your Color Palette](https://www.refactoringui.com/previews/building-your-color-palette) · [NN/g #8 Aesthetic and Minimalist Design](https://www.nngroup.com/articles/aesthetic-minimalist-design/)

### A8. Laggy feedback and blocking work on the UI thread

Do not wait for the playback engine to confirm before swapping the Play icon; do not debounce hover previews beyond ~120 ms; do not fire an unthrottled seek on every pointer-move event, do not run folder scans or metadata extraction on the UI thread, and do not show a frozen window while a file opens. Anything that can exceed the Doherty threshold needs a perceived-performance plan.
**Instead:** instant optimistic UI state, throttled previews/seeks (one per animation frame), async probing with a visible status, and a 200 ms overlay fade/120 ms hover motion budget.
**Source:** [Laws of UX — Doherty Threshold](https://lawsofux.com/doherty-threshold/) · [Microsoft: Timing and easing](https://learn.microsoft.com/en-us/windows/apps/design/motion/timing-and-easing)

### A9. Ambiguous grouping and mixed visual languages

Do not space every gap equally (which erases grouping), float controls between zones, mix filled, outline, and multicolored icons, use the same treatment for toggles and one-shot actions, or stack title, subtitles, seek preview, toasts, and controls in the same region without separation. Do not place a control visually inside a group it does not belong to.
**Instead:** proximity (4 px in cluster / 16 px between zones), common region (scrims and drawer cards), similarity (one icon family, accent = active), and the documented z-order (`video → subtitles → scrims → title → seekbar/controls → drawer → menus → tooltips/toasts`).
**Source:** [Interaction Design Foundation — Gestalt Principles](https://www.interaction-design.org/literature/topics/gestalt-principles) · [NN/g — Law of Common Region](https://www.nngroup.com/articles/common-region/) · [NN/g — Gestalt Similarity](https://www.nngroup.com/articles/gestalt-similarity/)

### A10. Flat hierarchy and competing focal points

Do not make every heading bold, bright, and 24 px; do not bold whole paragraphs or use `accent` on every control so nothing stands out; do not let the filename overlay collide with subtitles or the control row; do not use faint muted metadata for information users need to act on. On the flip side, do not make everything faint to look “subtle” — primary text must stay at full `text` token (17.4:1 minimum contrast).
**Instead:** one dominant element per view, de-emphasize with `muted` color rather than shrinking below 12 px, reserve accent for the primary action/state, keep subtitles ≥ 128 px above the visible overlay or 48 px safe margin when hidden.
**Source:** [Interaction Design Foundation — Visual Hierarchy](https://www.interaction-design.org/literature/topics/visual-hierarchy) · [Refactoring UI — 7 Practical Tips](https://medium.com/refactoring-ui/7-practical-tips-for-cheating-at-design-40c736799748)

### A11. Arbitrary spacing and one-off magic numbers

Do not write `margin: 13px`, `padding: 17px 22px`, or hand-tuned gaps outside the 4 px grid; do not mix side paddings (16 px in one section, 32 px in the next) or let a layout drift off the documented constants. Inconsistent spacing reads as a different component even when colors match.
**Instead:** spacing tokens only (4 / 8 / 12 / 16 / 24 / 32 px), shared component padding, 24 px control/seek padding, 32 px Home gutters, 8 px stage inset, 112 px bottom band (8 + 24 + 8 + 72).
**Source:** [Microsoft: Spacing](https://learn.microsoft.com/en-us/windows/apps/design/style/spacing) · [Material 3 — Grids and spacing](https://m3.material.io/foundations/layout/understanding-layout/spacing) · [Refactoring UI](https://www.refactoringui.com/)

### A12. Dark-theme color mistakes (Refactoring UI / WCAG)

Do not use pure `#FFFFFF` body text on pure `#000` app chrome, do not plaster the accent over large fills, do not introduce extra hues or a second accent, do not rely on color alone to mark selected/active/error states (add a check mark, icon, weight change, or label), and do not use hairline borders with sub-3:1 contrast as the only boundary of a meaningful control. Do not use pure black shadows as the only depth cue in a dark UI.
**Instead:** near-black tinted canvas + `surface`/`elevated` steps, off-white `text` token, one accent hue with `ink` glyphs, selected = `elevated` fill + `accent` check mark, hairline dividers at 60 % `hover` plus surface contrast; pair hue with icon/shape/text.
**Source:** [Refactoring UI — Building Your Color Palette](https://www.refactoringui.com/previews/building-your-color-palette) · [Refactoring UI — 7 Practical Tips](https://medium.com/refactoring-ui/7-practical-tips-for-cheating-at-design-40c736799748) · [WCAG 2.2 SC 1.4.1 Use of Color](https://www.w3.org/WAI/WCAG22/Understanding/use-of-color.html) · [SC 1.4.11 Non-text Contrast](https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast.html)

### A13. Overbuilt elevation: heavy shadows, glass, and border-plus-shadow on everything

Do not give every card, button, and row a drop shadow; do not blur the backdrop behind panels; do not combine a visible border and a large shadow on static surfaces. Dark UIs read depth primarily from lighter surface tone, not from black shadows.
**Instead:** depth ladder `background < surface < elevated`; drawers and menus get a 1 px hairline plus one soft shadow (`0 16px 48px rgba(0,0,0,.55)`), the floating rail button gets a small shadow, static cards get no shadow. Keep z-index layers exactly as specified.
**Source:** [Refactoring UI](https://www.refactoringui.com/) · [Material 3 — Elevation](https://m3.material.io/styles/elevation/overview) · [Microsoft: Materials used in Windows apps](https://learn.microsoft.com/en-us/windows/apps/design/signature-experiences/materials)

### A14. Text and controls that fail contrast over video or inside panels

Do not place white text directly on raw footage without a scrim and text shadow; do not put white glyphs on the `accent` fill (use `ink`); do not remove focus outlines or make the focus ring low-contrast; do not use disabled text so faint it becomes unreadable (use 0.38 opacity only for clearly unavailable icons, not essential copy); do not set body text below 12 px or timecodes below 13 px. Do not use the accent token as small body copy against dark surfaces without checking 4.5:1 (it is designed for fills/indicators, not running text).
**Instead:** contrast-checked token pairs only (all five themes already pass 4.5:1 text, 3:1 non-text; 6.5:1+ accent/background), 2 px `accent` focus ring with 2 px background offset, ≥ 12 px text, and scrims under every overlay label.
**Source:** [WCAG 2.2 SC 1.4.3 Contrast (Minimum)](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html) · [SC 1.4.11 Non-text Contrast](https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast.html) · [SC 2.4.7 Focus Visible](https://www.w3.org/WAI/WCAG22/Understanding/focus-visible.html) · [Spotify Design — Better in Black](https://medium.com/spotify-design/better-in-black-rethinking-our-most-important-buttons-fec71d48a190)

### A15. Drag-only, hover-only, focus-trapping, or motion-forcing interactions

Do not make the seekbar usable only by dragging (WCAG 2.5.7); do not require precisely grabbing the 14 px handle (the whole 24 px row is the target and click-to-seek works); do not create hover previews that cannot be hovered, dismissed, or made persistent (1.4.13); do not auto-hide the overlay while the pointer is on a control, paused, dragging, in a menu, or while focus is on an overlay control; do not bury focused controls under the drawer or title block (2.4.11); do not ignore `prefers-reduced-motion` (2.3.3); do not auto-focus or auto-change context in ways that surprise (3.2.1).
**Instead:** click/keyboard/tick seek alternatives, dismissible previews, pause-aware auto-hide, focus-visible-aware overlay reveal, reduced-motion variants, and focus management that traps focus only in modal dialogs and restores it on close.
**Source:** [WCAG 2.2 SC 2.5.7](https://www.w3.org/WAI/WCAG22/Understanding/dragging-movements.html) · [1.4.13](https://www.w3.org/WAI/WCAG22/Understanding/content-on-hover-or-focus.html) · [2.4.11](https://www.w3.org/WAI/WCAG22/Understanding/focus-not-obscured-minimum.html) · [2.3.3](https://www.w3.org/WAI/WCAG22/Understanding/animation-from-interactions.html) · [3.2.1 On Focus](https://www.w3.org/WAI/WCAG22/Understanding/on-focus.html) · [2.2.2 Pause, Stop, Hide](https://www.w3.org/WAI/WCAG22/Understanding/pause-stop-hide.html)

### A16. Fluent 2 / Windows platform anti-patterns

Do not fake caption buttons with wrong sizes or behaviours, ignore Snap Layouts, hard-code theme colors instead of tokens, ignore Windows contrast themes or text scaling at 125–150 %, use sharp-cornered legacy boxes or over-rounded 24 px bubbles for standard controls, or ship hover motion that violates Windows timing guidance. Do not force a light theme when Windows is in light mode — the product stays dark-first — but do honor system accessibility settings.
**Instead:** native caption buttons (46 × 32), 8 px small / 12 px base / 16 px large radii, dark-first token themes, Segoe UI Variable, Windows contrast-theme support, per-monitor DPI awareness, and 800 × 500 minimum layout.
**Source:** [Fluent 2](https://fluent2.microsoft.design/) · [Microsoft: Title bar design](https://learn.microsoft.com/en-us/windows/apps/design/basics/titlebar-design) · [Microsoft: Color in Windows](https://learn.microsoft.com/en-us/windows/apps/design/signature-experiences/color) · [Microsoft: Geometry in Windows](https://learn.microsoft.com/en-us/windows/apps/design/signature-experiences/geometry) · [Windows contrast themes](https://learn.microsoft.com/en-us/windows/apps/design/accessibility/high-contrast-themes)

### A17. Misapplying Apple HIG to Windows

Do not copy macOS traffic lights, translucent Liquid Glass materials, SF fonts, floating macOS sidebars, or 44 pt-only sizing into this Windows app. HIG is a reference for craft principles (clarity, deference to content, legibility, don't hide critical controls, test with real content), not a skin. Borrowing literal macOS chrome breaks Jakob's Law for Windows users.
**Instead:** Fluent 2 chrome and Windows controls at native sizes; HIG principles expressed through the Segoe UI / Fluent tokens.
**Source:** [Apple HIG — Materials](https://developer.apple.com/design/human-interface-guidelines/materials) · [Apple HIG — Color](https://developer.apple.com/design/human-interface-guidelines/color) · [Apple HIG — Buttons](https://developer.apple.com/design/human-interface-guidelines/buttons) · [Laws of UX — Jakob's Law](https://lawsofux.com/jakobs-law/)

### A18. Misapplying Material 3 components

Do not drop Material 3 FABs, ink ripples, Roboto typography, bottom navigation bars, tonal purple surfaces, or M3 elevation shadows into the Fluent player; do not treat M3's tonal palette as a reason to add more hues. Borrow only what maps cleanly: the spacing scale, state-layer thinking (hover/focus/pressed/selected), motion easing/duration tokens, and color-role discipline (accent/on-accent/container roles).
**Instead:** map M3 concepts onto the existing tokens — `accent` → primary/play/played, `ink` → on-accent, `elevated` → selected state, 4 px grid spacing, 120/160/200/220 ms easing budget.
**Source:** [Material 3 — States](https://m3.material.io/foundations/interaction/states/overview) · [Material 3 — Sliders](https://m3.material.io/components/sliders/overview) · [Material 3 — Motion](https://m3.material.io/styles/motion/easing-and-duration/tokens-specs) · [Material 3 — Accessibility](https://m3.material.io/foundations/accessible-design/overview)

### A19. Motion excess and under-explained timing

Do not use endless or looping animations, parallax, bouncing icons, colored glows, or fades longer than ~220 ms; do not animate `width`/`height`/layout-affecting properties when transforms/opacity will do; do not hide the overlay after 0.5 s (mpv's `hidetimeout`) or while the user is still engaging; do not hide the cursor while a panel, menu, or tooltip is open; do not ignore `prefers-reduced-motion`.
**Instead:** 120 ms hover, 160 ms card lift, 200 ms overlay fade, 220 ms drawer slide, 2.5 s idle hide, 2 s cursor hide; instant state changes under reduced motion.
**Source:** [WCAG 2.2 SC 2.3.3 Animation from Interactions](https://www.w3.org/WAI/WCAG22/Understanding/animation-from-interactions.html) · [Microsoft: Motion in Windows](https://learn.microsoft.com/en-us/windows/apps/design/signature-experiences/motion) · [Apple HIG — Motion](https://developer.apple.com/design/human-interface-guidelines/motion) · [mpv OSC manual](https://github.com/mpv-player/mpv/blob/master/DOCS/man/osc.rst)

### A20. Fixed layouts, clipping, and hidden paths at real window sizes

Do not design only at 1280 × 720 and let controls clip or overlap at 800 × 500, at 1040/960/900/1100 breakpoints, or at 125–150 % display scaling; do not hide Bookmark/Playqueue without an overflow path; do not let the Tracks drawer cover the control row or top bar (it must stop 8 px above the overlay band); do not let subtitles sit behind the seekbar; do not ship grids with fixed column counts that produce horizontal scrolling or orphan cards. Do not truncate Cyrillic titles differently from Latin ones — measure pixel width with the same font stack (`Segoe UI Variable`/`Segoe UI`), test `Їжак і ґанок` and long Latin names.
**Instead:** enforce 800 × 500 minimum; responsive rules (width ≥ 1200, 960–1199, 800–959) that shrink volume to 80/72 px, collapse secondary controls into `More` below 960, hide title metadata below 960, switch the Tracks drawer to tabs below 1040, and clamp the drawer above the overlay; test at 125 % and 150 %.
**Source:** [WCAG 2.2 SC 1.4.10 Reflow](https://www.w3.org/WAI/WCAG22/Understanding/reflow.html) · [Microsoft: Spacing](https://learn.microsoft.com/en-us/windows/apps/design/style/spacing) · [IINA UX audit #6540](https://github.com/iina/iina/issues/6540)

---

## 3. Canon coverage map

| Canon source | Must rules | Avoid rules | One-line takeaway for this player |
| --- | --- | --- | --- |
| Nielsen's 10 heuristics | M1–M10 | A1–A4, A14, A20 | State is visible, controls are visible, `Esc` works, errors recover, help is in tooltips/`?`. |
| Fitts's Law | M11 | A5 | 64 px Play, 40 × 40 targets, 24 px seek hit row, centered transport. |
| Hick's Law | M12 | A4 | Five transport controls, few tabs, progressive disclosure for the rest. |
| Miller's Law | M13 | A4, A9 | Three control zones, three Tracks columns, grouped settings, capped rail. |
| Jakob's Law | M14 | A6, A17 | Standard player keys/placement and native Windows chrome. |
| Aesthetic-Usability Effect | M15 | A7, A10 | Coherent tokens and polish, validated by task testing. |
| Doherty Threshold | M16 | A8 | Instant glyph/state feedback, 120–220 ms motion, no blocked UI. |
| Gestalt (proximity, similarity, common region, continuity) | M17 | A9, A10 | Spacing and shared containers show what belongs together. |
| Visual hierarchy | M18 | A10, A14 | Size/weight/color rank title > metadata, one primary CTA per view. |
| Spacing scale | M19 | A11, A20 | 4 px base; only 4/8/12/16/24/32; fixed anchor geometry. |
| Refactoring UI | M15, M18, M19 | A7, A12, A13 | Surface ladder, one accent hue, hierarchy by de-emphasis, tokens not magic numbers. |
| WCAG 2.2 | M20 | A12, A14, A15, A20 | 4.5:1 text / 3:1 non-text, visible focus, non-drag seek, hoverable previews, reduced motion. |
| Fluent 2 / Windows | M2, M4, M19 | A6, A16, A19 | Native caption behaviour, Segoe UI Variable, dark-first tokens, Windows motion and contrast themes. |
| Apple HIG | M4, M15 | A17 | Borrow clarity/deference/legibility principles; never copy macOS chrome. |
| Material 3 | M4, M16, M19 | A13, A18 | Borrow state layers, spacing, motion and color-role discipline; never copy M3 components. |

---

## 4. Player constants cheat sheet (single source of truth)

| Area | Value |
| --- | --- |
| Spacing scale | 4 px base; 4 / 8 / 12 / 16 / 24 / 32 px only |
| Top bar / Home top bar | 56 px / 64 px, fixed, never shifts when drawers open |
| Windowed stage | Inset 8 px left/right/bottom, 12 px radius, `#000`; fullscreen 0 radius |
| Bottom overlay band | 112 px = 8 px top padding + 24 px seek hit row + 8 px gap + 72 px control row |
| Seekbar | Track 4 px at rest → 8 px on hover/drag; played = `accent`; buffered `.42`; unplayed `.22`; handle 14 px; chapter ticks 2 × 8 px; preview 160 × 90 px after 120 ms |
| Control targets | Icon buttons 40 × 40; Play 64 px circle (`accent` fill, `ink` glyph, pressed scale 0.96, hover 68 px); list rows 72 px; track rows 52 px |
| Control row grid | `grid-template-columns: 1fr auto 1fr`, 16 px column gap, 8 px center gap, 24 px side padding |
| Volume | Slider 96 px (80 px < 1200 px, 72 px < 960 px), range 0–200 %, default 100 %; fill/handle = `text`, not `accent` |
| Radius | 8 px small controls/tooltips; 12 px cards, thumbnails, menus, windowed stage; 16 px drawer, dialogs; pill/circle for sliders, chips, play, icon buttons |
| Typography | Segoe UI Variable Text/Display → Segoe UI fallback; section 24/32 700; file title 20/26 600; panel title 18/26 600; body 14/20; button 13/18 600; meta 12/16; timecode 13/16 600 tabular; min body 12 px, min timecode 13 px |
| Timestamps | `tabular-nums`; elapsed min-width 60 px; total/remaining min-width 68 px; remaining formatted like `12 min left` or `-01:16` |
| Palette contrast | Text/bg ≥ 17.40:1; muted/elevated ≥ 6.26:1; accent/bg ≥ 6.52:1; ink/accent ≥ 6.59:1 (all five themes pass AA/AAA) |
| Focus | 2 px `accent` ring + 2 px `background` gap, `:focus-visible` only; never obscured, never removed |
| Motion | Hover 120 ms; card lift 160 ms; overlay fade 200 ms; drawer slide 220 ms ease-out; overlay hides 2.5 s after idle playback; cursor hides after 2 s; hover preview 120 ms; reduced-motion = instant |
| Scrims | Top `linear-gradient(180deg, rgba(0,0,0,.72), transparent)`; bottom `linear-gradient(0deg, rgba(0,0,0,.90), rgba(0,0,0,.58) 48%, transparent)`; title/subtitles use white + text-shadow |
| Drawers | Never auto-open; max one open; right side; windowed `top:64px; right:8px; bottom:120px`; fullscreen `top:16px; right:16px; bottom:128px`; columns `clamp(560px, 46vw, 720px)`; tabbed fallback < 1040 px |
| Layers (bottom → top) | video → subtitles → scrims → title block → seekbar/control row → drawer → context menus/popovers → tooltips/toasts |
| Min window / scaling | 800 × 500 DIP; breakpoints 1200 / 1100 / 960 / 1040 / 900; test 125 % and 150 % scaling |

---

## 5. Source index

**Nielsen Norman Group — heuristics and usability**
- [10 Usability Heuristics for User Interface Design](https://www.nngroup.com/articles/ten-usability-heuristics/)
- [Match Between the System and the Real World (#2)](https://www.nngroup.com/articles/match-system-real-world/)
- [User Control and Freedom (#3)](https://www.nngroup.com/articles/user-control-and-freedom/)
- [Consistency and Standards (#4)](https://www.nngroup.com/articles/consistency-and-standards/)
- [Recognition Rather Than Recall (#6)](https://www.nngroup.com/articles/recognition-and-recall/)
- [Flexibility and Efficiency of Use (#7)](https://www.nngroup.com/articles/flexibility-efficiency-heuristic/)
- [Aesthetic and Minimalist Design (#8)](https://www.nngroup.com/articles/aesthetic-minimalist-design/)
- [Help and Documentation (#10)](https://www.nngroup.com/articles/help-and-documentation/)
- [Error Message Guidelines](https://www.nngroup.com/articles/error-message-guidelines/)
- [Progressive Disclosure](https://www.nngroup.com/articles/progressive-disclosure/)
- [The Aesthetic-Usability Effect](https://www.nngroup.com/articles/aesthetic-usability-effect/)
- [Fitts's Law and Its Applications in UX](https://www.nngroup.com/articles/fitts-law/)
- [Gestalt Proximity](https://www.nngroup.com/articles/gestalt-proximity/) · [Law of Common Region](https://www.nngroup.com/articles/common-region/) · [Gestalt Similarity](https://www.nngroup.com/articles/gestalt-similarity/)

**Laws of UX**
- [Fitts's Law](https://lawsofux.com/fittss-law/) · [Hick's Law](https://lawsofux.com/hicks-law/) · [Miller's Law](https://lawsofux.com/millers-law/) · [Jakob's Law](https://lawsofux.com/jakobs-law/) · [Aesthetic-Usability Effect](https://lawsofux.com/aesthetic-usability-effect/) · [Doherty Threshold](https://lawsofux.com/doherty-threshold/)

**Gestalt and visual hierarchy**
- [Interaction Design Foundation — Gestalt Principles](https://www.interaction-design.org/literature/topics/gestalt-principles)
- [Interaction Design Foundation — Visual Hierarchy](https://www.interaction-design.org/literature/topics/visual-hierarchy)

**Refactoring UI**
- [Refactoring UI](https://www.refactoringui.com/)
- [7 Practical Tips for Cheating at Design](https://medium.com/refactoring-ui/7-practical-tips-for-cheating-at-design-40c736799748)
- [Building Your Color Palette](https://www.refactoringui.com/previews/building-your-color-palette)

**Platform guidelines**
- [Fluent 2](https://fluent2.microsoft.design/)
- [Windows design principles](https://learn.microsoft.com/en-us/windows/apps/design/signature-experiences/design-principles)
- [Spacing in Windows apps](https://learn.microsoft.com/en-us/windows/apps/design/style/spacing)
- [Typography in Windows](https://learn.microsoft.com/en-us/windows/apps/design/signature-experiences/typography)
- [Color in Windows](https://learn.microsoft.com/en-us/windows/apps/design/signature-experiences/color)
- [Geometry in Windows](https://learn.microsoft.com/en-us/windows/apps/design/signature-experiences/geometry)
- [Motion in Windows](https://learn.microsoft.com/en-us/windows/apps/design/signature-experiences/motion)
- [Timing and easing](https://learn.microsoft.com/en-us/windows/apps/design/motion/timing-and-easing)
- [Materials used in Windows apps](https://learn.microsoft.com/en-us/windows/apps/design/signature-experiences/materials)
- [Title bar design](https://learn.microsoft.com/en-us/windows/apps/design/basics/titlebar-design)
- [Navigation history and backwards navigation](https://learn.microsoft.com/en-us/windows/apps/design/basics/navigation-history-and-backwards-navigation)
- [Targeting](https://learn.microsoft.com/en-us/windows/apps/design/input/guidelines-for-targeting)
- [Accessibility overview](https://learn.microsoft.com/en-us/windows/apps/design/accessibility/accessibility)
- [Contrast themes](https://learn.microsoft.com/en-us/windows/apps/design/accessibility/high-contrast-themes)
- [Apple HIG — Accessibility](https://developer.apple.com/design/human-interface-guidelines/accessibility)
- [Apple HIG — Color](https://developer.apple.com/design/human-interface-guidelines/color)
- [Apple HIG — Buttons](https://developer.apple.com/design/human-interface-guidelines/buttons)
- [Apple HIG — Layout](https://developer.apple.com/design/human-interface-guidelines/layout)
- [Apple HIG — Motion](https://developer.apple.com/design/human-interface-guidelines/motion)
- [Apple HIG — Materials](https://developer.apple.com/design/human-interface-guidelines/materials)
- [Apple HIG — Typography](https://developer.apple.com/design/human-interface-guidelines/typography)
- [Apple HIG — Playing audio](https://developer.apple.com/design/human-interface-guidelines/playing-audio)
- [Material 3 — Color system](https://m3.material.io/styles/color/system/overview)
- [Material 3 — Typography](https://m3.material.io/styles/typography/overview)
- [Material 3 — Elevation](https://m3.material.io/styles/elevation/overview)
- [Material 3 — States](https://m3.material.io/foundations/interaction/states/overview)
- [Material 3 — Grids and spacing](https://m3.material.io/foundations/layout/understanding-layout/spacing)
- [Material 3 — Motion easing and duration](https://m3.material.io/styles/motion/easing-and-duration/tokens-specs)
- [Material 3 — Sliders](https://m3.material.io/components/sliders/overview)
- [Material 3 — Accessible design](https://m3.material.io/foundations/accessible-design/overview)

**WCAG 2.2 and WAI-ARIA**
- [W3C WCAG 2.2 Recommendation](https://www.w3.org/TR/WCAG22/) · [What's New in WCAG 2.2](https://www.w3.org/WAI/standards-guidelines/wcag/new-in-22/)
- [1.4.1 Use of Color](https://www.w3.org/WAI/WCAG22/Understanding/use-of-color.html)
- [1.4.3 Contrast (Minimum)](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html) · [1.4.6 Contrast (Enhanced)](https://www.w3.org/WAI/WCAG22/Understanding/contrast-enhanced.html)
- [1.4.11 Non-text Contrast](https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast.html)
- [1.4.13 Content on Hover or Focus](https://www.w3.org/WAI/WCAG22/Understanding/content-on-hover-or-focus.html)
- [1.4.10 Reflow](https://www.w3.org/WAI/WCAG22/Understanding/reflow.html)
- [2.2.2 Pause, Stop, Hide](https://www.w3.org/WAI/WCAG22/Understanding/pause-stop-hide.html)
- [2.3.3 Animation from Interactions](https://www.w3.org/WAI/WCAG22/Understanding/animation-from-interactions.html)
- [2.4.7 Focus Visible](https://www.w3.org/WAI/WCAG22/Understanding/focus-visible.html)
- [2.4.11 Focus Not Obscured (Minimum)](https://www.w3.org/WAI/WCAG22/Understanding/focus-not-obscured-minimum.html)
- [2.4.13 Focus Appearance](https://www.w3.org/WAI/WCAG22/Understanding/focus-appearance.html)
- [2.5.7 Dragging Movements](https://www.w3.org/WAI/WCAG22/Understanding/dragging-movements.html)
- [2.5.8 Target Size (Minimum)](https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html)
- [3.2.1 On Focus](https://www.w3.org/WAI/WCAG22/Understanding/on-focus.html)
- [4.1.3 Status Messages](https://www.w3.org/WAI/WCAG22/Understanding/status-messages.html)
- [WAI-ARIA Slider pattern](https://www.w3.org/WAI/ARIA/apg/patterns/slider/) · [Dialog (Modal) pattern](https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/) · [Tooltip pattern](https://www.w3.org/WAI/ARIA/apg/patterns/tooltip/) · [Menu Button pattern](https://www.w3.org/WAI/ARIA/apg/patterns/menu-button/) · [Developing a Keyboard Interface](https://www.w3.org/WAI/ARIA/apg/practices/keyboard-interface/)

**Player precedent and evidence (from design.md)**
- [mpv — On Screen Controller manual (`osc.rst`)](https://github.com/mpv-player/mpv/blob/master/DOCS/man/osc.rst)
- [IINA 1.5.0 release notes](https://www.iina.io/release-note/1.5.0.html) · [IINA 1.5.0 release blog](https://iina.io/blog/150-release/) · [Reimagining IINA — UX/UI overhaul, issue #6540](https://github.com/iina/iina/issues/6540)
- [PotPlayer official site](https://potplayer.tv/) · [MakeUseOf — Daum PotPlayer review](https://www.makeuseof.com/tag/does-your-media-player-suck-try-a-unique-alternative-daum-potplayer-windows/) · [Wikipedia — PotPlayer reception](https://en.wikipedia.org/wiki/PotPlayer)
- [YouTube Help — Watch YouTube in dark theme](https://support.google.com/youtube/answer/7385323?hl=en) · [Keyboard shortcuts](https://support.google.com/youtube/answer/7631406?hl=en) · [Ambient mode](https://support.google.com/youtube/answer/12827017?hl=en)
- [Spotify Design — Better in Black](https://medium.com/spotify-design/better-in-black-rethinking-our-most-important-buttons-fec71d48a190) · [Spotify Community — Now Playing View sidebar feedback](https://community.spotify.com/forum/en/discussion/5600889/desktop-new-now-playing-view-sidebar)
- [Microsoft Learn — Segoe UI font family](https://learn.microsoft.com/en-us/typography/font-list/segoe-ui)
