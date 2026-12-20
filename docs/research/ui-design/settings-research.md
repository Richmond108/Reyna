# Settings Window Research: How Mature Desktop Apps Build Settings (2024–2026)

**Project:** PlayAria · Windows media player  
**Date:** 2026-12-19  
**Status:** Research / decision brief for the Settings mockups  
**Companions:** [ui-principles.md](ui-principles.md) (M13, M15, M19, A4, A11, A16, A20) · [color.md](color.md) (§5 gradients, §6 glow) · [control-buttons.md](control-buttons.md) (2025–26 button climate) · [design.md](../design.md)

**Method.** Source code and official guidelines were preferred over screenshots. Values tagged **[M]** were measured on this machine on 2026-12-19 (Edge 159.0.4402.55, VS Code local CSS) or read directly from shipped source (Chromium main, Telegram Desktop, VLC master, OBS master, Firefox main). **[D]** = official documentation or official blog. **[V]** = visual estimate from an official screenshot or a current app; treat as ±10–20%. Values are logical/CSS pixels at 100% scale. Desktop apps change continuously (Discord is mid-rollout, Edge and Firefox were redesigned in 2025–26), so exact pixel values are evidence, not commandments.

---

## 0. Verdict

> **A fixed 1216 px wide Settings window is wrong as a product specification. It is only acceptable as an artboard crop of a larger screen.**

- At 1280×720 the mock window is **95% of the screen width** and **95.6% of its height** (1216×688). Only 32 px of side margin remains, so it reads as a maximized window with a fake shadow, not a floating window. A real 720p desktop loses ~48 px to the taskbar and ~32 px to the title bar before the app draws anything.
- It cannot fit common real targets: 1366×768 at 125% scaling = **1093×614** logical px; 1920×1080 snapped half = **960 px** wide; a 1024 px display or a snapped quarter is narrower still. Our own canon sets an 800×500 DIP floor (ui-principles A20).
- It is also **too wide for good settings ergonomics**. With a 236 px sidebar and 64 px pane padding, 1216 px leaves **916 px** for settings rows. Mature apps cap settings content at **~664–812 px** and use 220–280 px sidebars. Stretching cards across 916 px makes descriptions and right-aligned controls feel unconnected.
- Recommended shell for this project: **resizable, default `min(1120px, 88vw) × min(672px, 88vh)`**, minimum **800×500**, sidebar **232–236 px**, content column **max 800 px**, centered. On a 1280×720 mockup that is a **1120×672 window at (80, 24)** — or, if Settings is an in-app view, simply fill the 1280×720 frame instead of drawing a floating OS window.
- **Short pages:** shrink the navigation, not the window height. Merge pages with fewer than ~3 real settings; give remaining pages real content (live preview, native language names, version/build metadata, related links); let the pane scroll; accept clean whitespace below the last card. Never add "Did you know?" tips, restated descriptions, decorative cards, or stretched spacing.
- **Language picker:** put it where users look for "interface language": a top-level **Language** (or **Language & region**) page only if it has real substance; otherwise a clearly labelled section inside **Appearance** or **General**. Always show native names (`Українська · Ukrainian`), offer "System default" where possible, and state whether a restart is required.
- **Buttons 2024–26:** native Windows/Fluent stays **flat, compact, 4–8 px radius, solid accent primary, neutral secondary, subtle/ghost tertiary**. Pills and large rounded containers dominate web/Material (Chrome, M3 Expressive); gradient/glass buttons are a brand/hero device, not a Settings convention. Keep the gradient CTA to at most the single About update action or, better, reserve gradients for Home/Player and make Settings buttons solid accent.

---

## 1. The comparison table

| App (version checked) | Window model & size | Navigation | Content max width | Row heights & surfaces | Hints / banners | How short pages handle space | Where the language picker lives |
| --- | --- | --- | --- | --- | --- | --- | --- |
| **Windows 11 Settings** (24H2–26H2 era) | Resizable system window, opens large and centered (~1000–1100 × ~700–760); pane collapses when narrow **[V]** | Left `NavigationView` pane **280 px**, items **36 px**, icon + label, accent selection pill; breadcrumbs on sub-pages **[M/D]** | Settings column constrained **~1000–1100 px** **[D]**; single column, scrollable | `SettingsCard` **min 68 px**, padding **16 px**, icon 20, header + 12 px description + trailing control; card stack gap **4 px**; section header margins 30/6 **[M/D]** | Description inside every card; top "hero"/status and "Recommended" cards; InfoBar only for real state **[V]** | Home uses real status/hero cards; deeper pages end with **Related settings/links** or simply whitespace; window does not shrink **[V]** | Top-level **Time & language → Language & region** (display language, preferred languages, region, formats) **[D]** |
| **Microsoft Edge 159** (Dec 2026, live) | `edge://settings` inside browser content area; fills the viewport, no separate window; nav drops away below ~1100 px **[M]** | Left settings menu zone **380 px** at 1280: items **368×32**, radius **14.4**, 40 px page inset, icons, grouped labels; search top of content **[M]** | **805 px** at 1280, **812 px** max at 1600; starts x=420 at 1280 **[M]** | Single-line rows **48 px**, profile row **88 px**; `edge-card` padding **16**, gap **12**, radius **24 px**, 5% white fill; section headers **48–88 px** **[M]** | Muted section descriptions (up to 2 lines); search-suggestion chips; status/notice cards inside pages **[M/V]** | Directory header + search chips + one card; page simply ends; whitespace below **[V]** | Top-level **Languages** item in the left menu **[M]** (profile is the starting page, language is one click away) |
| **Google Chrome** (Chromium main, Dec 2026) | `chrome://settings` in a browser tab; fills tab **[M]** | Left menu **266 px** (becomes **250 px** under `settings-refresh-2026`); collapses at ≤980 px; toolbar **56 px** **[M]** | Centered sections **max 680 px**, width 96%, min 550; wide windows gain side margins, not wider forms **[M]** | **48 px** single-line, **64 px** two-line, **84 px** three-line; section padding 20; card radius 8; hairline separators **[M]** | Secondary text under primary label; "Learn more" links; managed/policy notices and sync promos only when state demands **[V]** | The 680 px column stays top-aligned; short page = short page; empty space is expected and not decorated **[V]** | Top-level **Languages** item in menu **[V/D]** |
| **VS Code** (local build, Dec 2026) | Settings editor occupies an editor tab inside the workbench, not a dialog **[M]** | Search at top + `User`/`Workspace` scope tabs; split **Table of Contents** pane at wide widths, hidden at narrow; no permanent icon sidebar **[M]** | Editor/header/rows **max 1400 px** including **24 px** side gutters, centered **[M]** | Flat list rows, contents padding **12 top / 14 sides / 18 bottom**; title, description, control below; typical **48–80 px**; no cards; 6 px modified bar **[M]** | Every setting carries its own description; scope, experimental/preview and policy badges; filter syntax hints **[M/D]** | List ends; result count and "no results" message; whitespace below **[V]** | **Not in the Settings editor**: command palette → **Configure Display Language** **[V]** |
| **Discord** (Nov 2025 redesign, still rolling out in 2026) | Floating modal over the app, rounded corners; official screenshot ≈ **82% width × 88% height** of the window; page title + X close **[D/V]** | Left settings directory: profile header, **search**, grouped icon items; typing filters the directory; sidebar ≈18% of modal (~240–280 px) **[D/V]** | Centered column inside the right panel, **~740–820 px** **[V]** | Directory items **~38–40 px**; setting rows **~56–64 px**; grouped rounded cards / subtle fills; neutral secondary buttons, solid accent primary **[V]** | Descriptions under labels; inline state banners (e.g. green "MFA enabled"); field subtext; search is the primary help **[V/D]** | Top-aligned page with one or two groups; remaining panel is empty; no filler **[V]** | **App Settings → Language** (own page); reachable through directory search; applies immediately **[D]** |
| **Spotify Desktop** (2023–26 layout) | In-app full page in the main view (profile → Settings, `Ctrl+P`); not a separate OS window **[D/V]** | No dedicated settings sidebar; one scrolling page with stacked sections (Account, Display, Playback, Language, etc.); global library sidebar not used for settings navigation **[V]** | Centered single column, **~700–800 px** **[V]** | Flat rows **~56–64 px** with hairline group separators; switches/selects right-aligned; no cards **[V]** | One-line subtext under some rows; external "Account" links; few info banners **[V]** | Long single page; a sparse section ends and the next heading follows; bottom whitespace is not filled **[V]** | **Settings → Language** (desktop); official support notes logout/login or restart to apply **[D]** |
| **Telegram Desktop** (5.x, Dec 2026) | Not a separate window: Settings replaces the chat list and chat pane inside the main window. Default **800×600** (big **1024×768**), min **380×480** **[M/D]** | When Settings is open the left column becomes the settings section list; right pane shows selected page; back arrow in top bar **[V]** | Right pane fills remaining width; **no narrow max-width cap** **[V]** | Flat rows **~40–56 px**: icon + title + muted subtitle + chevron/toggle; accent-colored section headers; no cards (except previews) **[M/V]** | Subtitles in rows, small footer notes, explanatory helper text under section headers **[V]** | Top-aligned; empty page background; no filler **[V]** | **Settings → Language** (own page with search and custom packs); applies immediately or asks to restart **[D]** |
| **Obsidian** (1.5–1.11 era) | Centered modal over the vault with dimmed backdrop, rounded corners; ≈**933×583** per community measurement; not user-resizable, does not remember size **[V/D]** | Left vertical tab list (~220–260 px), grouped labels; right content pane **[V]** | Content pane ~650–700 px with 24–32 px padding **[V]** | `.setting-item` rows **~48–64 px**: name + description left, control right; hairline separators; flat lists, no card grid **[V]** | Descriptions under names; external "Learn more"/help links; General/Account pages add info blocks and buttons **[D/V]** | Top-aligned, blank below; General and plugin pages carry real metadata/account blocks instead of filler **[V]** | **Settings → General → Language** dropdown **[D]** |
| **Firefox** (about:preferences; 2026 redesign) | Opens as a **browser tab**, fills viewport **[D]** | Left category list + search at top; June 2026 redesign retires "General" and creates specific pages (Appearance, Accessibility, **Languages**, Tabs and browsing…) **[D]** | Main pane **664 px** (`--page-main-content-width`), centered in available area **[M/D]** | Rows ~48–64; 2026 redesign uses card-like groups/boxes with labels, descriptions and box items (older UI was flat with separators) **[D/V]** | Descriptions and "Learn more" links under labels; infobars for managed browser / restart-required states **[D/V]** | Page header + one or two cards, then whitespace; advanced/rare content moves to sub-pages or dialogs **[D]** | Dedicated top-level **Languages** page (sidebar); previously General → Language **[D]** |
| **VLC** (3.x stable / master 4.x) | Separate modal **Preferences** dialog; default restored size **850×700** (master source), resizable **[M/D]** | `Simple / All / Expert` radio at bottom; Simple has icon category toolbar (48 px icons: Interface, Audio, Video, Subtitles/OSD, Input/Codecs, Hotkeys, Media Library); Advanced uses a tree split **300 / 550** + search **[M/D]** | No width cap; page fills dialog and scrolls **[V]** | Dense Qt group boxes and form rows **~28–36 px**; labels left, controls right; no card language **[V]** | Mostly tooltips and sparse helper labels; modal message boxes for resets/restarts **[M/V]** | Fixed dialog leaves blank area inside the scroll pane; no filler **[V]** | **Interface → Language → Menus language** dropdown; save + restart **[D]** |
| **OBS Studio** (master) | Separate modal `QDialog`: default **981×730**, min **700×512**, resizable with size grip **[M]** | Left list **max 180 px** with icons (General, Stream, Output, Audio, Video, Hotkeys, Accessibility, Advanced); right stacked pages **[M]** | Remaining width (~760 px), scroll area; no content max cap **[M]** | Dense Qt form/group-box rows **~28–36 px**; OK/Cancel/Apply footer **[M/V]** | Tooltips + short group descriptions; warning labels for risky options **[M/V]** | Fixed dialog; short pages have a large blank lower area; no filler **[V]** | **General** (first page) → **Language** dropdown near the top **[V/M]** |

### What the table says in one paragraph

Mature apps split into two families. **Integrated pages** (Edge, Chrome, Firefox, Spotify, Telegram, VS Code) live inside an existing window/tab and use either a 220–380 px sidebar or a top search + table of contents. **Bounded surfaces** (Windows Settings, Discord 2025 modal, Obsidian modal, VLC/OBS dialogs) are windows or modals, but all are resizable or sized as a proportion of the screen except Obsidian (a long-standing user complaint). Across every family, the *form itself* stays narrow: 664–812 px for web-like settings, up to ~1000–1100 px for Windows cards, 1400 px for VS Code's dense developer list. Rows cluster at **48–68 px** when a description is present; dense legacy Qt dialogs are 28–36 px. Cards are not universal: Windows, Edge, Discord 2025 and Firefox 2026 group with cards; Chrome keeps flat section cards; VS Code, Spotify, Telegram, Obsidian and VLC/OBS stay flat. Every mature app shows **whitespace below short pages**; none invents marketing copy to fill a route.

---

## 2. The 1280×720 question, answered with numbers

### 2.1 Why 1216 px is wrong

| Check | 1216×688 (current mock) | 1120×672 (recommended) |
| --- | --- | --- |
| Share of 1280×720 frame | 95.0% × 95.6% | 87.5% × 93.3% |
| Side / top-bottom margins | 32 px / 16 px | 80 px / 24 px |
| Fits 1366×768 at 125% (1093×614 logical) | No | No — requires responsive shell at this size |
| Fits 1920×1080 snapped half (960 px) | No | No — sidebar collapses, shell shrinks |
| Fits minimum 800×500 | No | No — shell must shrink to min 800×500 |
| Pane after 236 px sidebar | 980 px | 884 px |
| Content after 32 px side padding | 916 px | 820 px |
| Compared with a 760–800 px column cap | 116–156 px too wide | 20–60 px slack, or centering with max 800 px |

- **1280×720 is a screen, not a window.** A real 720p Windows desktop has roughly 672 px of usable height after the taskbar. A 688 px-tall window does not actually fit; it only fits because the mockup draws no taskbar and no outer chrome.
- **1216 is a screenshot artifact, not a design constant.** It is what remains after a 32 px inset on a 1280 px artboard. Shipping it as a fixed window makes Settings unusable on a 1093 px logical laptop, in a half-snapped window, or in a quarter tile. Our own canon (ui-principles A20) already forbids fixed layouts that fail at 800×500 and at 125–150% scaling.
- **It stretches the form past the point where label and control still read as one row.** A 916 px inner width is 104–156 px wider than the Windows/Card cap (~1000 total) and 236 px wider than Chrome's 680 px column. Rows with a label on the left and a switch at x=1090 feel disconnected.
- **A floating window should look like it can be moved and resized.** A window that covers 95% of the frame with 16 px of shadow room reads as a maximized panel. Discord's 2025 modal takes ~82% × ~88% of the app; Obsidian uses ~900×600; VLC 850×700; OBS 981×730 on big desktops. None ship 95% of a 1280-wide frame as a fixed size.

### 2.2 Recommended geometry

| Context | Outer size | Sidebar | Pane padding | Content column | Notes |
| --- | --- | --- | --- | --- | --- |
| **1280×720 mockup, floating window** | **1120×672 at (80, 24)**, radius 12, shadow | 232–236 px (keep current visual) | 24–28 px horizontal, 20–24 px vertical | **max 800 px**, centered (`margin-inline: auto`); 820 px available | If no page may scroll at 672 px tall, use **1120×688 at (80, 16)**; accept that real 720p desktops scroll the pane. Prefer 672 + scroll. |
| **1280×720 mockup, in-app page** | 1280×720 full frame | 232–236 px | App top bar 56 px + 24–32 px | max 800 px | This is how Chrome, Edge and Firefox actually treat Settings: a page, not a fake second window. |
| **Production window** | `width: min(1120px, calc(100vw - 96px))`; `height: min(672px, calc(100vh - 48px))`; min **800×500**; remember bounds | 236 px ≥1000 px window; 200 px 800–999 px; hamburger/rail or top back below 800 px | 32 px wide; 24 px top/bottom | max 800 px, single scrolling pane | Never resize the window when switching sections. Discord, Windows, Edge, Chrome, Firefox and VS Code all keep a stable shell. |
| **Very wide screens (≥1600 px)** | ≤1120 px default or user-resized | 236 px | 32 px | max 800 px | Extra width becomes side margin; do not stretch rows. Chrome, Edge, VS Code and Firefox all cap the column. |

**Container-query behaviour.** Base the card grid on the *pane* width, not the window width. With a 1120 px window the content column is 820 px and two 1fr cards are ~400 px each. At the 800 px minimum, sidebar + padding leaves ~540 px; two-column option cards should wrap to one column when the content column is <680 px. This is the same principle as Edge's `SettingsCardWrapThreshold` (476 px) and Discord/Chrome responsive wrapping.

---

## 3. How to shrink or fill short pages without useless filler

The mockups' empty space is not a spacing bug; it is a symptom of **too many routes for the amount of real content**, plus an oversized frame. Fix the information architecture first, then the vertical rhythm, and only then let whitespace remain.

### 3.1 Shrink the routes, not the window

| Page has… | Do this | Mature precedent |
| --- | --- | --- |
| 1–2 real settings and no preview/metadata | **Merge into a neighbouring page** or make it a small sub-page/dialog; remove the nav item | Firefox 2026 moved General content into dedicated pages and pushes rare options into sub-pages; Windows uses `SettingsExpander`; VS Code puts hundreds of settings behind one searchable list |
| 3–4 settings, one of which is visual | Keep the route **if it has a real visual** (live preview, logo/identity, native language names). Otherwise merge | Windows Appearance/Personalization pages justify themselves with previews and status cards; Discord Account page is filled with profile/account content, not tips |
| 5+ settings or a utility job (About, Updates, Licences) | Keep the route; use a **utility-page layout** (hero/metadata grid/related links), not the standard form layout | Windows About/System pages use hero/status/spec cards; Edge profile page uses a profile card + link card |

**Applied to PlayAria's six routes (General, Playback, Appearance, Controls, Language, About):**

- **Language** is the most at-risk page. Windows, Edge, Firefox 2026 and Discord give it a top-level route because they also manage installed language packs, region, formats, translation, spell-check, or 30+ languages. Spotify, Obsidian, OBS and VLC put a single dropdown inside General/Interface. If PlayAria ships only English + Ukrainian as a picker, **fold Language into Appearance** (as a full-width "Interface language" card under Theme) or into General, and use the freed nav slot to reduce sparse-page count. If Language stays top-level, give it real content: a "System default" row, language choices with native names and a search/type-to-filter when the list is long, a real format preview (sample date/time/number via `Intl.DateTimeFormat`), and a restart note only if a restart is actually required.
- **About** should not be a thin form page. Use a hero card (logo, PlayAria, version/channel, one update action), a compact **Version & build** metadata grid (app version, build/commit, runtime/engine versions, OS, licence) using real values, a Licences & credits card, and a copyright/links footer. That is ~450–520 px of genuine content at 1120×672 and looks complete without filler.
- **General / Playback / Controls** are content pages; keep them top-aligned and allow the pane to scroll. If General ends ~60–80 px above the footer after real rows, that is a healthy, composed page.

### 3.2 Legitimate ways to use height (real content)

| Technique | Where it works | Concrete example |
| --- | --- | --- |
| **Live preview** | Appearance, Controls | The mockups' mini-player preview is exactly right; make Appearance's preview reflect theme, controls and density in real time |
| **One-line descriptions that add information** | Every row | "Close to system tray" → "The close button hides PlayAria to the tray instead of quitting." The description adds *what happens*, not a synonym of the title |
| **Generous, consistent row rhythm** | Cards/lists | 64–68 px rows with 16 px padding and a 20 px icon, 12 px section gaps and 24–32 px between sections. Taller rows that carry real descriptions are not filler |
| **Real status / metadata** | About, General footer | "Changes saved automatically" status pinned bottom-left; version + build, licence links, update channel; never fake stats or "system health" |
| **Related settings** | Bottom of General/Playback/Controls | Windows-style "Related" card linking to *Keyboard shortcuts*, *Default apps*, *File associations* — only when those destinations exist and work |
| **Choice richness** | General, Controls, Appearance | Split option cards, segmented skip-step control, theme tiles, concise "Selected" badges — real decisions, not decoration |
| **A pinned footer bar** | All pages | Left: status ("Changes saved automatically"), right: page-level actions (Reset to defaults) or nothing. An anchor at the bottom makes a 40–80 px gap above it read as intentional composition |

### 3.3 Forbidden fillers (reject on sight)

- "Did you know?" / "Tip:" cards, motivational quotes, or marketing copy.
- Restating the section hint inside every row (e.g. section hint "Window and queue", row description "Close button hides the app to the tray" under a title that already says "Close to system tray" is acceptable; a second line repeating the title is not).
- Oversized empty cards, stretched `justify-content: space-between`, or artificially inflated padding just to reach the bottom.
- "Coming soon" cards, placeholder stats, fake activity logs, or duplicate link grids.
- Adding a visible search box to six pages just to occupy the header (search earns its place at roughly 25–40+ settings, not at 30).
- Resizing the window per tab (jumpy), or shrinking the window to the shortest page and leaving other pages scrolling in a tiny viewport.

### 3.4 Page recipes for the 1120×672 frame

- **General:** page header 56 px + two option cards ~84 px + "Window and queue" section header ~32 px + three 68 px rows in one card (204 px) + one contextual note (48 px) + 24 px gaps ≈ **~500 px** inside a ~560 px scroll viewport. The remaining ~60 px sits above the pinned status footer.
- **About:** hero 128 px + metadata grid 96 px + licences/credits card 144 px + footer 40 px + gaps ≈ **~470 px**; natural whitespace below.
- **Controls:** two preview cards (~250–300 px depending on preview aspect) + skip row (~100 px) + theme/language (~90 px) + gaps ≈ **~540–590 px**. At 672 px height this may scroll 20–30 px; either let the pane scroll (correct) or reduce the preview to a 16:9 ~136–144 px thumbnail. Do not clip.
- **Appearance:** two live preview cards + theme tiles naturally fill the pane; this is the page that should carry the visual weight.

---

## 4. Button styles, 2024–2026

### 4.1 What changed

| Period / system | Shape & size | Surface treatment | What it means for Settings |
| --- | --- | --- | --- |
| **Fluent 2 / Windows 11** (2021–2026, unchanged in principle) | Default button height **32 px** (24 / 32 / 40 sizes), radius **4 px** (8 px for large buttons), 1 px border on neutral buttons **[D]** | Primary = **solid accent fill** + on-accent text, no gradient/glow; secondary = neutral fill + subtle border; subtle = transparent until hover; hover/press shift fill only, 2 px focus ring; no size jump **[D]** | The native baseline for a Windows media player. Windows 11 Geometry (updated Feb 2026) still specifies 4 px controls / 8 px surfaces. WPF received a Fluent theme in .NET 9 (Nov 2024), reinforcing the same language |
| **Chromium / Chrome Refresh 2023–2026** | `cr-button` height **32 px**, padding 8×16, **radius 100 px pill**, 14/20 weight 500 **[M]** | Variants: outlined (default), tonal, filled action button; hover/ripple; 2026 Settings refresh also uses pill-shaped nav selection **[M]** | Pill buttons are mainstream on the web/Material side, but Chrome is not native Windows Fluent; do not copy the pill wholesale into a Fluent-first app |
| **Material 3 Expressive** (May 2025) | Default **40 dp**; five sizes **32 / 40 / 56 / 96 / 136 dp**; round default, square optional; press morphs corners; new toggle buttons and standard/connected button groups replace segmented buttons **[D]** | Filled, tonal, outlined, elevated, text; strong color role logic; larger hero sizes for one main action **[D]** | Confirms the broader 2025–26 mood: **contained, rounded, confident primary actions**. The 96/136 dp sizes are hero/mobile moments, not settings-row buttons, and expressive web support was still listed unavailable in M3 docs (Dec 2026) |
| **Apple Liquid Glass** (Jun 2025) | Floating capsule/circle controls, press highlight on every custom button **[D]** | Translucent glass, concentric corners; HIG says use sparingly, never stack glass on glass **[D]** | Not a Windows pattern (ui-principles A17). Our color canon already limits blur to chrome over video; Settings stays opaque |
| **Discord 2025–26 redesign** | ~38–40 px nav, ~32–36 px action buttons, medium radii **[V]** | Dark neutral surfaces, rounded cards (24 px on Edge 2026 cards), solid blurple/primary accent, neutral grey Edit/Add buttons **[V]** | Modern dark apps converge on **neutral secondary + one solid accent**, not gradient multi-action sets |
| **Edge 159 / Firefox 2026 / Spotify** | Edge: 32 px menu items, large pill-ish radii on nav, 24 px cards; Firefox: box buttons + grouped cards; Spotify: pill controls (brand) **[M/D/V]** | Flat/tonal surfaces, brand accent for selected/primary, mostly no decorative shadow **[V]** | "Rounded and flat" is the 2026 norm; "glossy gradient" is not |

### 4.2 Recommendation for PlayAria Settings

PlayAria is a dark, custom-chrome Windows app with a 12 px radius system and bright violet/pink accents. The right synthesis is **Fluent structure + the project's 10–12 px geometry**, not Material pills and not gradient-everything.

| Role | Height / radius | Rest | Hover / press | Rules |
| --- | --- | --- | --- | --- |
| **Primary** (one per page max, e.g. About "Check for updates", confirm dialog confirm) | 40–44 px; radius **10 px**; padding 0 16–18; 13–14 px / 600 | **Solid `accent`** fill + `ink` text; no gradient, no glow in Settings | Hover: slightly lighter accent / 1 px lift optional; press: `scale(.98)` + darker; 120–140 ms | If the brand must show the gradient, allow it on **only** the About update action; never on Reset/Cancel/Close or row controls. Contrast: `ink` on accent is 8.3–11.1:1 in all four palettes |
| **Secondary** (Cancel, View licences, secondary actions) | 36–40 px; radius 10; padding 0 14–16 | `elevated` or `surface` fill, 1 px `border`, `text` label, optional `accent`/`text` icon | Hover: `hover` fill + brighter border; press: `scale(.98)` | No gradient, no glow; 1 px border must be visible against the pane |
| **Ghost / subtle** (Reset to defaults, tertiary links, icon actions) | 36–40 px hit target; radius 10 | Transparent, `muted`/`text` label or 18 px icon | Hover: `hover` fill only; press: 20% plate | Reset to defaults is subtle at rest but must open a confirmation; never the only action on a page |
| **Destructive** (confirm-dialog confirm: Reset, Delete) | 40–44 px; radius 10 | Filled `danger` + `ink` only inside the confirmation dialog; elsewhere a ghost danger-text action | Same state layers as primary/secondary | Always icon + explicit verb ("Reset all settings"), never colour alone |
| **Choice / segmented** (skip step, density, language choice) | Container 44–48 px, radius 12–14; selected pill radius 999 or 10 | Selected: solid `accent` + `ink` + check; rest: transparent, `text` | Hover plate; press scale .98 | This is the legitimate home for pill/capsule geometry |
| **Toggle** (Windows-style switch) | 42×24 px track, 18 px thumb | On = accent, off = neutral track; `role="switch"` | 140 ms ease-out | Keep current mockup switch; it already matches Windows/Telegram/Discord scale |
| **Icon button** (back, close, overflow) | 36–40×36–40 hit; radius 10 or circle | Transparent, 18–20 px glyph | 10% hover plate | Always tooltip; 40 px minimum hit on touch-capable surfaces |

**Do not:** put gradients on routine Settings buttons, add glow to Settings CTAs, wrap every action in a 999 px pill, use glass/blur in Settings, use drop shadows as the primary hierarchy cue, or make a low-emphasis button look like body text. **Do:** keep one visually dominant action per pane, use solid accent for it, and let neutral/ghost buttons be quiet. For the current About mockup, replacing the gradient pill "Check for updates" with a solid accent 10 px-radius button (or at minimum keeping it as the only gradient button in all of Settings) makes the page read as a mature Windows app rather than a landing page.

---

## 5. Fifteen concrete rules for the Settings mockups

1. **Kill the fixed 1216 px window.** Production shell: `width: min(1120px, calc(100vw - 96px))`, `height: min(672px, calc(100vh - 48px))`, min **800×500**, resizable, bounds remembered. On the 1280×720 artboard draw the floating window at **1120×672, x=80, y=24** (use 1120×688 at y=16 only if no page may scroll).
2. **Or make Settings an in-app page.** If PlayAria's Settings opens over its own window, fill 1280×720 (or the real app window) with a normal 56 px app bar; do not draw an OS window inside an OS window. Pick one model and use it consistently: in-app page (Edge/Chrome/Firefox/VS Code/Spotify) or real resizable window (Windows/VLC/OBS) or modal (Obsidian/Discord).
3. **Keep the sidebar 232–236 px and its rows 40 px.** Active row = `hover`/`elevated` fill + accent icon + text/check; 12 px horizontal padding; 20 px icons; 40 px is the hit target. At window width <960 px collapse the sidebar to a 64 px icon rail or a menu button; never squeeze labels or push the pane under 480 px.
4. **Cap the form at 800 px and center it.** Pane padding 24–32 px; `max-width: 800px; margin-inline: auto`. At 1120 px window the pane is 884 px and the content is 820 px, so the column uses nearly all of it; at larger sizes it does not grow. Settings rows wider than ~800 px are a review defect.
5. **Use one page header rhythm:** 24–28 px title, 13–14 px muted subtitle (optional, one line only), 20 px below header, sections separated by **24–32 px**, section title 14/20 600, optional 12 px section hint on the same baseline. The hint must add scope, not repeat the title.
6. **Row anatomy: 64–68 px when there is a description, 48–56 px single-line; 16 px horizontal card padding; trailing control right-aligned; 12 px minimum gap between text and control; descriptions 12/16 `muted`, max 2 lines.** Keep every row in a card the same height unless content truly needs wrapping. At <680 px content width, cards reflow to one column/stacked controls.
7. **Choose cards or hairlines per page — do not mix.** Group related settings in one `surface` card with a 1 px `border`, radius 12, 16 px padding and hairline row dividers; separate cards by 12–16 px and sections by 24–32 px. Full-width "option cards" (mode/theme choices) are fine, but a form list should not alternate between carded and uncarded rows.
8. **Every description must pass the "so what?" test.** Keep or write a description only if it tells the user what changes, where it applies, when it takes effect, or what is at risk. Delete lines that restate the label or the section hint. One helper location per setting: either under the label or in a single contextual note — never both saying the same thing.
9. **Let short pages end.** Top-align content; never stretch cards or use `space-between` to push the last row to the bottom. Do not add tips, "Did you know", coming-soon cards, fake stats, decorative illustrations, or duplicate link grids. Blank pane below the last card is a valid, mature outcome.
10. **Anchor only real footer content.** Keep the "Changes saved automatically" status pinned to the bottom of the pane (24 px inset) and, if useful, a bottom-right `Reset to defaults` ghost action. The footer is the legitimate bottom anchor; reserve its height in the scroll viewport so it never overlaps content.
11. **Merge or upgrade sparse routes.** A page with fewer than ~3 real settings and no preview/metadata should be folded into a neighbour or made a sub-page. If **Language** is only a 2-option dropdown, move it into **Appearance** (full-width card) or **General**; if **About** stays, give it a hero, real version/build metadata, licences and credits so it reads as a utility page, not an empty form.
12. **If Language stays top-level, make it "Language & region" with real substance:** System default, native name + English name (`Українська · Ukrainian`), type-to-search if the list is long, a live date/time/number format preview, and an accurate restart/no-restart note. The same component must also work as an embedded card if merged; do not maintain two visual languages for the picker.
13. **Banners are state, not decoration.** Use an inline notice card only for updater state (update available/downloading/ready), restart required, controlled/restricted settings, or errors: 16 px icon + one-sentence text + one action, `surface`/`elevated` + semantic icon, placed at the top of the relevant card or page. Never use a permanent info banner for general explanation; that belongs in the row description or a "Learn more" link.
14. **Buttons: one solid accent primary per pane; secondary = `elevated` + 1 px border; tertiary = ghost with hover plate; all 36–40 px tall (primary CTA 40–44), radius 10, 13/18 600, 2 px accent focus ring, pressed `scale(.98)`.** Gradient only on the single About update CTA if brand insists; better, make it solid accent and reserve gradients/glow for Home and the Player. No glass, no glow, no per-icon bubbles in Settings. Destructive actions require a confirmation.
15. **Do not add search or new nav chrome at this size.** Six routes and ~30 settings do not justify a search bar; omit it (VS Code, Windows, Edge, Discord and Firefox have 100s of settings; Chrome does not need one in the sidebar for six). If the list later exceeds ~25–30 settings, add a single search field at the top of the sidebar that filters rows and highlights matches, not a decorative placeholder. Likewise, one density for everyone: body 14/20, meta 12/16, no text under 12 px.

---

## 6. Acceptance checklist for the next mockup pass

- [ ] Window is **1120×672** (or in-app full frame), not 1216 fixed; sidebar 236; content column capped at 800 and centered.
- [ ] At 800×500 equivalent width the sidebar collapses and every two-column card stacks without clipping; no text or switch is off-canvas.
- [ ] Every route either has ≥3 real settings, a live preview, or utility metadata. No route exists only to hold one dropdown.
- [ ] No "Did you know", tip, coming-soon, or duplicate-description copy anywhere. Every remaining description adds new information.
- [ ] Bottom status stays pinned; pane scrolls; no card is cut off; no `justify-content: space-between` stretching.
- [ ] Language either sits inside Appearance/General as one full-width card, or is a top-level "Language & region" page with native names, System default, and format preview.
- [ ] At most one solid accent primary per page; no gradient/glow on routine Settings buttons; all controls ≥40 px hit, keyboard focus ring visible, switch has `role="switch"` and `aria-checked`.
- [ ] Text contrast ≥4.5:1 on `background`/`surface`/`elevated` (existing palette tokens already pass).

---

## 7. Sources

**Platform guidelines & design systems**
- Microsoft Learn — Guidelines for app settings (max width ~1000–1100 px, SettingsCard/Expander): https://learn.microsoft.com/en-us/windows/apps/design/app-settings/guidelines-for-app-settings
- Windows Community Toolkit — `SettingsCard.xaml` (min height 68, padding 16, wrap thresholds): https://github.com/CommunityToolkit/Windows/blob/main/components/SettingsControls/src/SettingsCard/SettingsCard.xaml
- Microsoft Learn — Geometry in Windows 11 (4 px controls / 8 px surfaces, updated 2026): https://learn.microsoft.com/en-us/windows/apps/design/signature-experiences/geometry
- Fluent 2 — Shapes (4 px default radius; pills for tags/selection): https://fluent2.microsoft.design/shapes
- Fluent 2 — React Button usage (one primary, neutral/outline/subtle rules): https://fluent2.microsoft.design/components/web/react/core/button/usage
- Fluent 2 — React Nav usage (260 px nav, 48 px compact, overlay at 640): https://fluent2.microsoft.design/components/web/react/core/nav/usage/
- Microsoft Support — Windows 11 Settings overview & Language/Time: https://support.microsoft.com/en-us/windows/experience/exploring-windows-settings · https://support.microsoft.com/en-us/help/4496404
- Windows Central — Settings updates in 24H2/25H2 (hero/spec cards, Home cards): https://www.windowscentral.com/microsoft/windows-11/settings-apps-best-features-available-in-2025-on-windows-11-version-25h2-and-24h2
- Windows Developer Blog — .NET 9 Fluent theme for WPF (Nov 2024): https://blogs.windows.com/windowsdeveloper/2024/11/07/so-whats-new-with-microsoft-native-ux-technologies
- Material Design 3 — Buttons & M3 Expressive update (May 2025): https://m3.material.io/components/buttons · https://m3.material.io/components/buttons/specs
- Material Design 3 — Button groups (replaces segmented buttons, May 2025): https://m3.material.io/components/button-groups
- Chromium — `cr_button.css` (32 px height, pill radius, tonal/action variants): https://github.com/chromium/chromium/blob/main/ui/webui/resources/cr_elements/cr_button/cr_button.css

**Chromium / Chrome**
- `settings_ui.html` (menu width 266/250, centered-card basis, 56 px toolbar, 980 px breakpoint): https://chromium.googlesource.com/chromium/src/+/refs/heads/main/chrome/browser/resources/settings/settings_ui/settings_ui.html
- `settings_menu.html` (2026 refresh: 250 px menu, pill items, padding): https://chromium.googlesource.com/chromium/src/+/refs/heads/main/chrome/browser/resources/settings/settings_menu/settings_menu.html
- `settings_vars_css.html` / shared vars (48 / 64 / 84 px rows, 680 px centered card, min 550, 8 px card radius): https://chromium.googlesource.com/chromium/src/+/52fe3e52f40eb9c0d78d19bbc1c34a0f0c2ad711%5E%21/

**Microsoft Edge**
- Live measurement: Edge **159.0.4402.55**, fresh profile, `edge://settings/profiles`, 1280×720 and 1600×800, 100% scale, 2026-12-19. Observed: sidebar menu zone 380 px, items 368×32 r14.4, content 805 px at 1280 / 812 px at 1600, `edge-card` radius 24 / padding 16 / 5% white, single-line rows 48 px, profile row 88 px.
- Edge Settings language location: left-menu **Languages** item observed live; Edge Settings layout notes: https://www.windowslatest.com/2024/09/15/microsoft-edge-update-could-redesign-settings-to-rival-google-chrome

**VS Code**
- Live local CSS (`workbench.desktop.main.css`, build 07f806f999): `.settings-editor` max-width 1400, header padding 24, `.setting-item-contents` padding 12/14/18, TOC/narrow rules. Docs: https://code.visualstudio.com/docs/configure/settings
- `Configure Display Language` via command palette: VS Code docs, "Display language": https://code.visualstudio.com/docs/configure/locales

**Discord**
- Discord Blog — "A Cornucopia of Updates Make Discord on Desktop Fresher…" (Nov 6, 2025): floating Settings window, search at top of Settings directory, site-wide visual alignment; screenshot 1999×1111 used for proportional estimate (`image6.png`): https://discord.com/blog/a-cornucopia-of-updates-make-discord-on-desktop-fresher-than-a-crisp-fall-breeze
- Discord Patch Notes (Jun 4 / Aug 4, 2026): continuing User Settings redesign, nested Account pages, visual/copy alignment: https://discord.com/blog/discord-patch-notes-june-4-2026 · https://discord.com/blog/discord-patch-notes-august-4-2026
- Discord Support — How can I change Discord's Language (User Settings → Language): https://support.discord.com/hc/en-us/articles/216406447-How-can-I-change-Discord-s-Language

**Spotify**
- Spotify Support — Change the app language (desktop: profile → Settings → Language): https://support.spotify.com/us/article/change-language
- Spotify Newsroom — Desktop redesign (three-column UI, flat dense dark surface): https://newsroom.spotify.com/2023-06-20/spotify-desktop-experience-redesign-your-library-now-playing-views-customize/
- Spotify Community — Settings access, Playback/Display sections and layout changes: https://community.spotify.com/t5/App-Features/Where-are-the-settings-in-the-new-desktop-interface/td-p/5571705 · https://community.spotify.com/t5/Desktop-Windows/I-can-t-find-the-show-advanced-settings-switch-on-desktop/td-p/6369215
- Android Authority (Dec 2026) — upcoming mobile settings reorganization (shows the broader push toward shortcuts above categories; not a desktop spec): https://www.androidauthority.com/spotify-redesigned-settings-page-customizable-shortcuts-apk-teardown-3747466

**Telegram Desktop**
- `window.style` (windowDefaultWidth 800, 1024 big, min 380×480): https://github.com/telegramdesktop/tdesktop/blob/dev/Telegram/SourceFiles/window/window.style
- `settings.style` & `settings/sections/settings_main.cpp` (flat SettingsButton rows, padding 10, icons, subtitles): https://github.com/telegramdesktop/tdesktop/blob/dev/Telegram/SourceFiles/settings/settings.style · https://github.com/telegramdesktop/tdesktop/blob/dev/Telegram/SourceFiles/settings/sections/settings_main.cpp
- Telegram Blog — Telegram 5.0 settings overhaul (mobile-like sectioned Settings, themes, local storage): https://telegram.org/blog/telegram-5-ios?setln=it
- Telegram language via Settings → Language (custom packs, native names): https://translations.telegram.org/en/tdesktop/settings

**Obsidian**
- Obsidian Help — Settings / Language settings (General → Language): https://obsidian.md/help/Settings · https://obsidian.md/help/Language+settings
- Obsidian Forum — default settings modal ≈ 932.667×583.333 in a 2024 workaround; resizable/remember-size feature requests: https://forum-zh.obsidian.md/t/topic/35799?page=2 · https://forum.obsidian.md/t/make-the-settings-window-remember-its-size-and-position/117310
- Obsidian CSS snippet showing `.modal.mod-settings`, `.vertical-tab-header`, `.setting-item` structure: https://github.com/doctorfree/Obsidian-Snippets/blob/main/dmytro-shulha/Settings.md

**Firefox**
- Mozilla Blog — "Firefox is easier than ever to customize" (June 16, 2026): retirement of General, dedicated Languages page, card-like groups, improved labels/descriptions: https://blog.mozilla.org/en/firefox/firefox-settings/
- Firefox Acorn Design System — Browser settings pattern (category cards, box groups, progressive disclosure, Reset to defaults): https://acorn.firefox.com/latest/desktop/patterns/browser-settings-txAMsYCR
- Bugzilla 1517856 — 664 px content width token `--page-main-content-width`: https://bugzilla.mozilla.org/show_bug.cgi?id=1517856
- `preferences.css` (main content width variable, pane container, categories): https://github.com/mozilla/gecko-dev/blob/master/browser/themes/shared/preferences/preferences.css
- Mozilla Support — Use Firefox in another language; Firefox 2026 Settings images: https://support.mozilla.org/en-US/kb/use-firefox-another-language · https://support.mozilla.org/en-US/kb/firefox-options-preferences-and-settings

**VLC**
- VLC master `preferences.cpp` (default restored size 850×700, Simple/All/Expert, splitter 300/550): https://github.com/videolan/vlc/blob/master/modules/gui/qt/dialogs/preferences/preferences.cpp
- VLC master `simple_preferences.cpp` (category icon toolbar, 48 px icons, scroll page): https://github.com/videolan/vlc/blob/master/modules/gui/qt/dialogs/preferences/simple_preferences.cpp
- VLC master `sprefs_interface.ui` (Language group, "Menus language"): https://github.com/videolan/vlc/blob/master/modules/gui/qt/dialogs/preferences/sprefs_interface.ui
- VideoLAN docs — Preferences (Simple/All, sections) and Windows FAQ (Tools → Preferences → Interface → Menus language; Save + restart): https://docs.videolan.me/vlc-user/desktop/3.0/en/basic/settings/preferences.html · https://docs.videolan.me/vlc-user/desktop/3.0/en/support/faq/faqwindows.html

**OBS Studio**
- OBS Studio `OBSBasicSettings.ui` (default 981×730, minimum 700×512, list max width 180, 16 px icon, group boxes, OK/Cancel/Apply): https://github.com/obsproject/obs-studio/blob/master/frontend/forms/OBSBasicSettings.ui
- DeepWiki OBS settings architecture (QListWidget + QStackedWidget; General holds Language, theme, updates): https://deepwiki.com/vickybesra/MTP/3.3-settings-system

**Project canon**
- [ui-principles.md](ui-principles.md) — M13 grouping, M15 polish, M19 spacing, A4 overload, A11 magic numbers, A16 Fluent anti-patterns, A20 fixed layouts / 800×500 floor.
- [color.md](color.md) — §5 gradients restricted to Play, primary CTA, progress and mark; §6 glow; §7 Settings opaque, no glass.
- [control-buttons.md](control-buttons.md) — 2025–26 contained/rounded control climate vs the per-icon bubble backlash; Apple Liquid Glass and M3 Expressive references.

---

*All measurements and URLs checked 2026-12-19. If a rule here conflicts with a measured value from a newer app build, keep the rule's intent (bounded column, one primary action, no filler, resizable shell) and update the number.*
