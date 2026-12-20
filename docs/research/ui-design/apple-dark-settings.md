# Apple Dark Mode, Settings Windows, and Compact Desktop Layout

**Project:** MediaPlayer (PlayAria)  
**Date:** 2026-12-19  
**Status:** Research / decision brief for the Settings mockups  
**Scope:** Apple HIG dark appearance, macOS System Settings, iOS Settings, Apple Music / TV / Finder settings panels, and how those patterns translate to a compact desktop Settings window at 1280×720.

**Evidence tags.** **[D]** = Apple documentation or Apple Support text. **[M]** = measured from a named artifact (official Apple Support screenshot or the local mockup/reference source). **[C]** = measured from AppKit / macOS 27 by a third party with a stated method (CupertinoUI); treated as secondary evidence. **[V]** = visual estimate or common implementation value, not published by Apple. **[R]** = recommendation for MediaPlayer.

**Local inputs measured.**
- `E:\MediaPlayer\docs\designs\settings2-{general,playback,controls,appearance,about}.png` and their HTML/CSS in `E:\MediaPlayer\docs\designs\src\`.
- `E:\MarkIt\src\prefs-dialog.html` (Richard's reference: visible 700×480 plus a 10 px ring = 720×500 window).
- Prior project research in `E:\MediaPlayer\docs\research\ui-design\settings-research.md` (this brief supersedes its 1120×672 shell recommendation).

**Measuring Apple's System Settings screenshot.** Apple does not publish a pixel spec for System Settings. I measured the official Apple Support screenshot in `change-system-settings-mh15217` (rendered at 1144×1112 px; the window itself spans 1144×994 px). Apple scales that support image for the web, so raw 2× math understates native points. I normalized it against two independent anchors: (1) Apple's macOS built-in 13 pt/16 pt text scale, and (2) CupertinoUI's macOS 27 screenshot/AppKit measurement that a System Settings grouped row is **36 pt** and a window corner radius is **16 pt** [C]. The screenshot's 3-row card is 178 px tall, giving 59.3 px per row → **1.65 image px per point** (0.825 web scale on a 2× capture). That puts the default System Settings window at about **693×602 pt**, matching the familiar compact size of modern macOS Settings.

---

## 0. Verdict

> **Richard is right: 1120×672 is too long. Ship a compact, stable Settings shell of 720×500 (centered at 280,110 on the 1280×720 canvas), with a 176 px sidebar, a 496 px content column, and internally scrolling panes.** It matches the MarkIt reference (720×500 outer / 700×480 visible) and sits in the same compact family as macOS System Settings (~693×602) and Apple's tabbed media/app settings panels.

### 0.1 Window size

| Decision | Recommendation [R] | Why |
| --- | --- | --- |
| **Default size (1280×720 mockup and production)** | **720×500 px** placed at **(280, 110)**; radius 12–16 px | Exactly MarkIt's 720×500 outer window and very close to System Settings' ~693×602 footprint. Covers 56.3% of canvas width, 39.1% of canvas area — reads as a floating utility window, not a maximized panel. |
| **Acceptable range** | **680–800 wide × 480–560 tall** | 680 is enough for a 164 px sidebar + 516 px pane; 800 stops the 496 px column from feeling lost. Height below 480 clips ordinary groups; above 560 reintroduces the empty slab on General/About. |
| **Production minimum** | **640×460**, resizable vertically (and optionally width up to 840×620) | Fits 1024/1366-class and 125% scaled screens; below ~620 px the sidebar collapses to an icon rail or top tabs. Remember last bounds for the session. |
| **Not recommended** | 1120×672 (current), fixed 1216×688, or anything taller than ~600 at this content volume | Current mockup is 87.5% of canvas width, 93.3% of height, 81.7% of area and 2.09× the area of 720×500. General and About leave 200–270 px of dead space under the last card. |
| **Window controls** | Close only, or dim Minimize/Maximize; titlebar **48 px** (44–52 acceptable; Apple's settings strip is 52 pt, MarkIt's is 39 px) | HIG › Settings [D]: dim a settings window's minimize and maximize buttons because the window fits the current pane and does not need expanding. Toolbar symbol/close hit target ≥ 32×32 (Apple minimum 28×28, floor 20×20 [D]). |
| **Title** | `Settings — <Current page>` or a pane name inside the toolbar; keep window title in sync when switching pages | HIG › Settings [D]: "Update the window's title to reflect the currently visible pane." Keeping the window title "Settings" and the page H1 "General" is acceptable, but the pane name is the more Apple-exact behavior. |

### 0.2 Pages: one fixed shell, not per-page window resizing

**Use one fixed 720×500 shell; do not resize the window when the user switches pages.**

- Apple's classic preference-panel model did size to the current pane: HIG › Settings [D] says a settings window "accommodates the size of the current pane," and pre-Ventura System Preferences/Panes resized when you picked a pane (documented in Lapcat's comparison [D/S]).
- Modern macOS System Settings went the other way: fixed width, vertically resizable height, scrollable pane content; Apple's own support screenshot shows a dense pane inside a single default window size [M/D].
- Five pages whose natural heights vary by ~150 px would jump and move controls under the pointer if the window resized on every click. Instead: **top-align all pages, let short pages end, let the pane scroll only when needed, and never stretch cards to fill the bottom.** If page-fit is required for a demo, it is better to trim row heights and move reference content (keyboard shortcuts) out of the settings pane than to animate the window height.

### 0.3 Geometry and layout

```
720 × 500 outer window (radius 12–14 px, centered at 280,110 on 1280×720)
├─ Titlebar 48 px (close button 32×32; no min/max or dim them)
└─ Body 452 px
   ├─ Sidebar 176 px (incl. 1 px divider), padding 10 px 8 px
   │  • 5 nav rows × 36 px, 2 px gap, radius 8, 18 px icons, 13/18 labels
   │  • no bottom-pinned status; place status under nav or omit
   └─ Content pane 544 px, padding 20 px top / 24 px sides / 16 px bottom
      └─ Content column 496 px (width 100%; max-width 520 px if user widens)
```

- **Sidebar: 176 px** (acceptable 172–184). Current 236 px was sized for a 1120 window; at 720 it would consume 33% and leave only 484 px for a 2-column card grid. Apple System Settings uses ~207 pt of a ~693 pt window (30%), but it has dozens of long labels; MarkIt uses 150 of 700 (21%). 176 px (24.4%) lets the longest labels (`Appearance`, `Playback`) breathe with 18 px icons and still leaves 544 px pane.
- **Content column: 496 px** (acceptable 480–520; cap 520 if the window is user-widened). Apple's measured System Settings card is ~449 pt inside a 486 pt pane with ~19 pt gutters; MarkIt's pane content is 514 px inside 550 px with 18 px side padding. A 496 px column in a 544 px pane with 24 px gutters sits directly between the two and gives comfortable single-column grouped rows.
- **Why not top tabs like Apple Music/TV/Finder?** Those apps use 4–6 top-toolbar tabs in compact panels and are excellent precedents. But our sidebar is already established in the mockups and MarkIt. Keep the 176 px sidebar; do not add a search field at 5 items (Apple's System Settings search exists for dozens of categories; HIG › Settings asks apps to minimize their settings surface [D]).

### 0.4 Grouping, type, spacing, controls, dark tokens — short answers

| Area | Verdict [R] |
| --- | --- |
| **Grouping** | Use Apple-style **grouped form cards**: one full-width rounded card per related group with flush rows separated by hairlines. Move simple group titles **above** the card as 12–13 px section labels; reserve in-card headings for visual pickers (Theme, Control style, About cards). **Kill the 2-column mini-card grid** on General and Playback at this width. Keep 2-up option tiles only on Appearance/Controls, 4-across theme tiles only if tiles stay ≥ 104 px wide. |
| **Typography** | Page H1 **20/26, 600** (down from 24/32, 700); card/section title **13/18, 600**; row title **13/18, 600** (or 500 for a lighter list feel); helper/meta **12/16, 400** secondary; sidebar **13/18, 500–600**; window title **13/18, 600**; badges/kbd **11/16**. Minimum 11 px for real text, 10 px only for nonessential glyph tags. This sits just above Apple's 13 pt body / 15–17 pt pane titles and matches MarkIt's 13 px density. |
| **Spacing** | 4 px base / 8 px rhythm. Pane padding **20/24/16**; H1 bottom margin **14**; section top margin **20**; section label bottom **6**; card gap **10**; card padding **12px 14px**; row vertical padding **8–10**; icon-to-text gap **10–12**; row text-to-control gap **12–16**; tile grid gap **10–12**; sidebar padding **10px 8px**, nav gap **2**. |
| **Rows & control heights** | Single-line row **36–40 px**; title + helper row **48–52 px**; nav row **36 px**; popup/select **32 px**; segmented control **32 px**; text input **32 px**; secondary button **32 px**; primary button **36 px**; switch **38×22** (existing 40×24 acceptable); slider **20 px hit / 4 px track / 14 px thumb**; checkbox/radio **18 px**; kbd cap **22 px high, 11 px text**. Hit targets ≥ **28×28**, never below 20×20 (Apple HIG accessibility [D]). Existing 44 px select, 40 px segmented, 40 px buttons are 25–50% oversized for a 500 px-tall utility window. |
| **Dark surfaces** | Current `#060607` / `#0F0F11` / hard `#2A2A2F` boxes read as an outlined black slab, darker and more border-driven than macOS. Apple's measured macOS 27 dark window is `#1E1F20` (AppKit `#1E1E1E`), sidebar is translucent `#292C32E6`, titlebar `#232528`, and System Settings group rows are only **3% white over content with 5% white separators and 12 pt corners** [C]. For MediaPlayer, either lift the base slightly (`#101013`–`#151518`) or keep the brand near-black and replace hard card borders with a tonal card fill (`rgba(255,255,255,.04–.05)`) + faint hairline (`rgba(255,255,255,.07–.08)`), and lower helper text from `#A9A9B4` (~8.2:1 on `#0F0F11`) to ~62% white (~6:1) so hierarchy matches Apple. Keep `#A78BFF` only for selection, active icon, primary action and focus. |
| **Empty space** | Top-align. Let General/About finish with 40–90 px of clean pane beneath the last card. Do not add tips, fake stats, stretched `space-between`, oversized padding, or decorative cards. Remove real content pressure by moving the **keyboard shortcut reference** on Controls into a sheet/dialog or disclosure; compact Playback into single-column grouped rows; keep Appearance's 4 theme tiles across or accept ≤ 40 px of scroll with a 2×2 grid. |

### 0.5 Page-by-page fit budget at 720×500 (estimated [R])

Body height is 452 px; with 20 px top + 16 px bottom pane padding, **416 px** is the comfort viewport (a little content can sit behind the bottom padding; keep scroll for overflow). Current content stack heights measured from mockups include the old 28 px pane top padding [M].

| Page | Current stack height (body top → last card bottom) [M] | What to do at 720×500 [R] | Estimated compact stack |
| --- | --- | --- | --- |
| **General** | 427 px | Keep the two option cards side-by-side (~240 px each) or merge Language + Open files into one 2-row group; compact card padding, 32 px controls, 48 px toggle rows. | ~350–380 px — fits; ~40–70 px clean bottom margin. |
| **Playback** | 503 px | Replace the 2-column 4-card layout with full-width grouped rows: Continue playback (3 × ~44 px radio rows), Skip step (segmented row), Volume / Speed / End of queue toggle rows. | ~400–420 px — fits or scrolls ≤ 20 px. |
| **Controls** | 585 px | Keep Control style two-up with 96–104 px previews (~150 px tile). Move the 8-row Keyboard shortcuts reference into a "Keyboard Shortcuts…" sheet opened by a 40 px row/button; or a collapsed disclosure. | ~280–320 px — fits easily. |
| **Appearance** | 554 px | 4 theme tiles across at ~112–116 px each (74 px preview + 38 px label footer) and 2-up slider blocks; toggle row beneath. If labels wrap, use 2×2 and allow ≤ 40 px scroll. | ~380–400 px (4-across) or ~450–470 px (2×2) — fits or slight scroll. |
| **About** | 359 px | Keep identity/updates/licences; compact padding and type. A single column of three compact cards (~340–370 px) fits; or two columns (~270–300 px) leaves more air. | ~340–370 px — fits; ~60–90 px clean margin. |

**Total at 720×500:** about 80% of pages fit without scrolling; Appearance may scroll slightly if tiles reflow, Playback fits with tight grouped rows. If a page must scroll, the scrollbar should live in the pane only; the titlebar and sidebar never move.

---

## 1. Apple dark mode: what actually creates the look

### 1.1 Elevation and materials

- **Base vs elevated in dark mode is tonal, not shadow-based.** HIG › Dark Mode [D]: on iOS/iPadOS "the base colors are dimmer, making background interfaces appear to recede, and the elevated colors are brighter, making foreground interfaces appear to advance." The colors are not simply inverted light colors.
- **macOS adds materials, vibrancy and desktop tinting.** HIG › Dark Mode [D]: with Graphite accent, macOS window backgrounds subtly pick up desktop-picture color; custom neutral component backgrounds may include some transparency so they harmonize. HIG › Materials [D]: use **Liquid Glass** for the floating functional/navigation layer (controls, sidebars, toolbars), never in the content layer; use **standard materials** for content-layer structure. For a settings pane, content cards should stay opaque/flat; only the window chrome/sidebar can be subtly tonal/translucent.
- **Dark shadows do almost no work.** HIG's elevation guidance and macOS samples rely on surface lightness + 1 px hairlines, not heavy drop shadows. The window itself gets a soft shadow; cards/rows do not need shadows.
- **Measured macOS 27 dark surfaces [C]:** window `#1E1F20` (AppKit `#1E1E1E`; wallpaper-tinted variants `#1E2023`/`#202226`), sidebar material `#292C32E6`, titlebar `#232528`, alternate content `#FFFFFF0D`, group fill = quaternary fill `#FFFFFF08` (3% white), group separators `#FFFFFF0D` (5% white, not AppKit's 10% grid color), window corner **16 pt**, group corner **12 pt**.

### 1.2 Color and contrast

Apple's HIG › Color [D] defines semantic dynamic colors (window background, control background, label levels, separators, accent) and warns against hard-coding values or reusing semantic roles. HIG › Dark Mode [D] says dark colors are not necessarily inversions; use label colors (primary/secondary/tertiary/quaternary), SF Symbols with dynamic/vibrant tinting, and test both appearances with Increase Contrast / Reduce Transparency. Minimum contrast: **4.5:1** for text; **7:1** target for custom small text [D].

Concrete reference values:

| Token | Dark value / behavior | Source |
| --- | --- | --- |
| macOS label levels (measured) | Primary `#FFFFFFD9` (85%), secondary `#FFFFFF8C` (55%), tertiary `#FFFFFF40` (25%), quaternary `#FFFFFF1A` (10%), quinary `#FFFFFF0D` (5%) | [C] CupertinoUI / AppKit `labelColor…quinaryLabelColor` |
| macOS fills (measured) | Primary 10% white, secondary 8%, tertiary 5%, quaternary 3%, quinary 1% white | [C] CupertinoUI / AppKit `systemFill…` |
| macOS window/sidebar/titlebar (measured) | `#1E1F20` / `#292C32E6` / `#232528` | [C] macOS 27 dark desktop |
| Window/group/control radii (measured) | Window 16 pt, grouped card 12 pt, sidebar item 8 pt, control 6 pt | [C] CupertinoUI |
| iOS grays (dark, official swatches) | Gray `#8E8E93`, Gray 2 `#636366`, Gray 3 `#48484A`, Gray 4 `#3A3A3C`, Gray 5 `#2C2C2E`, Gray 6 `#1C1C1E` | [D] HIG › Color, iOS system gray table |
| iOS grouped hierarchy (semantic) | Base inset grouped background `#000000`; grouped card `#1C1C1E`; nested/elevated `#2C2C2E`; use `systemGroupedBackground` / `secondarySystemGroupedBackground` / `tertiarySystemGroupedBackground` APIs rather than hard-coding | [D] HIG › Color platform notes + HIG › Dark Mode base/elevated |
| Official dark accents (selected) | Blue `#0091FF`, Purple `#DB34F2`, Pink `#FF375F`, Green `#30D158`, Red `#FF4245`, Orange `#FF9230`, Yellow `#FFD600`, Indigo `#6D7CFF`, Teal `#00D2E0`, Mint `#00DAC3`, Cyan `#3CD3FE` | [D] HIG › Color system colors table |
| Contrast requirement | ≥ 4.5:1 normal text; strive 7:1 for small custom text; test Increase Contrast both modes | [D] HIG › Dark Mode, HIG › Accessibility |

**MediaPlayer translation [R].**
- Current dark tokens: base `#060607`, surface `#0F0F11`, elevated `#18181B`, hover `#202024`, border/hair `#2A2A2F`, text `#F5F5F7`, muted `#A9A9B4`, accent `#A78BFF`.
- Contrast audit [M]: primary text on base 18.6:1, primary on surface 17.6:1; muted on surface 8.2:1; accent on base 7.5:1 and on elevated 6.6:1 (passes 4.5:1 text); border on surface 1.34:1 (decorative only). The problem is not legibility; it is that muted is nearly as loud as primary and the hard 1.34:1 border makes every card read as a separate outlined box.
- Keep `#060607`/`#0F0F11` if that is the product's established black identity, but: (a) make cards slightly lighter with a **low-contrast tonal fill** rather than relying on `#2A2A2F` borders, (b) use a **2–4% white overlay** for nested insets/elevated rows (Apple's grouped row is 3% white), (c) drop helpers to ~60–65% white (`rgba(235,235,245,.62)`), (d) use `#A78BFF` for selection/action/active icon only, not decorative borders everywhere, (e) never place content in translucent glass cards; keep material/vibrancy to sidebar/titlebar chrome.
- HIG › Dark Mode [D] says avoid an app-specific light/dark appearance setting and respect the system setting; it permits a **dark-only** interface in rare cases such as immersive media apps. Our Appearance page's four themes (Violet Arc, Orchid Static, Cobalt Horizon, Ion Prism) are player skins/accent themes rather than a light/dark mode switch — label them that way ("Player theme") and keep a dark-only app defensible for a media player.

### 1.3 Typography

HIG › Typography [D] publishes macOS built-in text styles and a **default body size of 13 pt, minimum 10 pt** (iOS is 17 pt default / 11 pt minimum). Apple's macOS scale is compact and line-height-tight. CupertinoUI confirms the same scale from AppKit on macOS 27 [C].

| Style | Weight | Size / line height (pt) | Sensible settings use |
| --- | --- | --- | --- |
| Large Title | Regular (Bold emphasized) | 26 / 32 | Rare; not needed in a compact Settings window |
| Title 1 | Regular | 22 / 26 | Maximum pane title if matching macOS exactly |
| Title 2 | Regular | 17 / 22 | System Settings-scale pane title |
| Title 3 | Regular / Semibold | 15 / 20 | Compact pane title / hero name |
| Headline | Bold | 13 / 16 | Group headings |
| Body | Regular | 13 / 16 | Row labels, standard interface text |
| Callout | Regular | 12 / 15 | Dense secondary text |
| Subheadline | Regular | 11 / 14 | Sidebar/row metadata, footnotes |
| Footnote | Regular | 10 / 13 | Caption / nonessential metadata |
| Caption 1 / 2 | Regular/Medium | 10 / 13 | Badges/tags only |

Apple's current macOS 27 control labels (buttons, pop-ups, tabs) lean **medium** while list/body text stays regular [C]. Apple avoids light weights; SF Symbols match text weight and optical size.

**Recommended MediaPlayer scale [R]** (Segoe UI Variable, slightly above Apple for Windows/1280×720 legibility and closer to MarkIt's 13 px body):

| Role | Specification | Notes |
| --- | --- | --- |
| Pane title H1 | **20 / 26, 600**, letter-spacing 0 | Current 24/32, 700 is too display-heavy for 500 px. Apple System Settings is ~15–17 pt |
| Window title | 13 / 18, 600 | Titlebar 48 px tall |
| Section/group label | 12 / 16, 600, secondary or primary | Outside card; uppercase optional (Apple doesn't require uppercase) |
| Card title | 13 / 18, 600 | For visual cards only: Theme, Control style, About |
| Row title | 13 / 18, 600; option 500 | Current 14/20; 13 px matches Apple's default body |
| Helper / description | 12 / 16, 400, secondary `~60–65%` | Max 2 lines; prefer 1 line at 496 px width |
| Sidebar item | 13 / 18, 500–600 | Active can be 600 |
| Status / meta / kbd | 11 / 16 or 11.5 / 16 | Minimum 11 px for meaningful text |
| Hero app name (About) | 20 / 26, 700 | Current 22/28 can stay if About is slightly leaner |
| Numeric values | tabular lining numerals | Sliders, version/build |

### 1.4 Grouping and spacing (macOS System Settings)

Official System Settings screenshot, normalized [M] + CupertinoUI anchors [C]:

| Measurement | Native-equivalent value | Notes |
| --- | --- | --- |
| Default window | **~693 × 602 pt** | Matches Apple's compact desktop-utility class; 16 pt window corners [C] |
| Sidebar width | **~207 pt** (30% of window) | Full-height material sidebar; selected row ~30 pt tall, ~186 pt wide, ~9–10 pt side inset |
| Toolbar/header strip | **52 pt** + ~10 pt top inset | CupertinoUI: `MacSidebarHeader` is a 52 pt strip level with the toolbar [C]; cards begin ~62 pt from window top [M] |
| Pane/content column | Pane 486 pt; card **449 pt** wide; ~19 pt side gutters | Single content column; no multi-column form cards |
| Grouped row height | **36 pt** (37.5 pt with pop-up) | Three-row card = 108 pt = 178 px in official image; confirmed [C] |
| Group card | **12 pt** radius; **~13 pt** inner horizontal padding; **~10 pt** gap between cards | Background = 3% white over content in dark; 1 px separators at 5% white, inset to content [C/M] |
| Section header | **~13 pt** semibold text sitting outside the card; **~32 pt** above from previous card and **~13 pt** below to next card | Measured "Menu Bar Controls" block [M] |
| Card fill (light) | `#F7F7F7` on `#FFFFFF` window | Tonal; no visible border needed in light. Dark uses 3% white over `#1E2023` [C/M] |
| Search field (System Settings) | ~24 pt tall pill at top of sidebar | Justified by dozens of categories; not needed for 5 pages |

**Grouped-form pattern vs MediaPlayer's current cards:**
- Apple puts **related rows inside one group**, uses a single hairline between rows, and puts the section label outside. It does not wrap each toggle in its own padded 20 px-radius box with its own heading.
- Cards remain useful for **visual choices** (Theme tiles, Control style previews) and **identity/utility blocks** (About app hero, Updates, Licences).
- On General, "Language" and "Open files" can stay as two 240 px cards (compact) or become two rows in one group; "Window and tray" should be one card with two rows, each 48–52 px (title + one-line helper), no inner headings per row.
- On Playback, convert the 2×2 card grid into one column of grouped rows. This is both more Apple-like and the only way the page fits 500 px.
- Card depth should come from tone, not a bright outline: 3–5% white fill, optional 1 px `rgba(255,255,255,.06–.08)` border, radius 12, no inner shadow.
- Apple's segmented controls stay inside rows; limit segments to ~5–7 in a wide interface (HIG › Segmented Controls [D]). A 7-segment "Skip step" strip is at Apple's upper limit; at 496 px it becomes ~58 px per segment, still legible at 12 px, but consider a pop-up menu (32 px) if segment text wraps in other locales.

### 1.5 Controls and hit targets

- HIG › Accessibility [D]: macOS default control size **28×28 pt**, minimum **20×20 pt**; ~12 pt padding around bezelled controls, ~24 pt around unbezelled elements. HIG › Buttons [D]: general hit region 44×44 pt, with macOS pointer contexts relying on the visible control + padding; one prominent button per view.
- CupertinoUI/AppKit measured native button/pop-up/segmented heights across `NSControl.ControlSize`: **16 / 20 / 24 / 28 / 36 pt** (mini / small / medium / large / XL), control corner radius **6 pt**, fill 8% [C].
- HIG › Toggles [D]: macOS supports switch, checkbox and radio; prefer a switch for settings that control a group/feature with emphasis; inside a grouped form consider the **mini switch** so its height matches button/control rows. Don't replace an existing checkbox with a switch; use checkboxes for hierarchical dependencies, radio buttons for >2 mutually exclusive options (typically 2–5; >5 use a pop-up).
- HIG › Sliders [D]: macOS sliders have a narrow thumb, optional tick marks, labels, and optional text field/stepper when exact values matter; live feedback where the setting has a live result (Dock size, opacity).
- HIG › Segmented Controls [D]: use for closely related choices, consistent segment widths, text or images not mixed, nouns/noun phrases; not for switching whole sections of the app.

**MediaPlayer controls [R]** (adapted to Windows desktop but inside Apple's compact band):

| Control | Recommended | Current | Why |
| --- | --- | --- | --- |
| Pop-up / select | 32 px high, radius 8, 13/18 medium | 44 px | Apple native is 24–28 pt; 32 is comfortable pointer size and saves 12 px |
| Segmented | 32 px container, 2 px padding, radius 8/6, 12.5–13 px | 40 px | Keeps a 28 px inner segment |
| Text input | 32 px | — | Matches select |
| Primary button | 36 px high, radius 10, one per view | 40 px | Apple XL 36 pt; 36 still comfortable |
| Secondary button | 32 px high, radius 8–10 | 36 px | Sits in 40–44 px rows |
| Switch | 38×22 track, 18 px thumb (or keep 40×24) | 40×24 | Compact but still familiar; hit area 40×28 min |
| Slider | 20 px hit band, 4 px track, 14 px thumb | 24 px band, 4 px/14 | Fine; trim margin |
| Radio / checkbox | 18 px glyph, 28 px hit | 18 px | Keep |
| Sidebar row | 36 px high, 2 px gap, radius 8 | 42 px, 4 px gap | 5 rows = 188 px, fits 500 comfortably |
| Nav icon | 18–20 px | 20 px | Keep 20 if desired; 18 is more Apple-compact |
| Keycap | 22 px high, 11 px text | 24 px | Secondary reference UI only |
| Titlebar controls | 32×32 hit, 14 px glyph, close only | 46×56 / 46 wide | With 48 px bar, 40×32 is ample; don't reserve full 46 px per button unless touch |

### 1.6 How Apple avoids a "long empty slab" without filler

1. **The window matches the content class, not the screen.** System Settings is ~693×602 for dozens of panes; Music/TV/Finder Settings are compact tabbed panels; old System Preferences panes sized to fit their contents. Apple never opens a 1120×672 preference window for five short categories. The primary fix is sizing the shell down.
2. **Top-aligned natural groups, never stretched.** Content ends where the last group ends. Apple does not distribute rows with `space-between`, enlarge a card to fill the bottom, or center a short form vertically. Whitespace below a short pane is simply the window's margin, not a missing component.
3. **Fewer settings, fewer words.** HIG › Settings [D]: minimize the number of settings, provide good defaults, don't expose setup info that can be detected, and respect systemwide settings. Help is pushed into a **Help button at the bottom of the pane** (Music, TV, Finder all document this [D]) or inline tooltips instead of permanent explanatory cards. That shrinks help copy without turning the pane into a wall of text.
4. **Progressive disclosure for reference content.** Replaceable or advanced detail belongs in sub-pages, sheets, or disclosures. A keyboard shortcut chart is reference/help content, not a preference; moving it to a sheet or collapsing it removes ~200 px of scroll from Controls without deleting it.
5. **Toolbar tabs / compact navigation.** Music, TV and Finder settings use a flat set of pane tabs (4–6 including Advanced) and a Help button; the active pane is the whole content area. Our 5-item sidebar at 176 px is the sidebar equivalent; don't pad it with a search field or large promotional footer. The "Changes saved automatically" status currently pinned to the sidebar bottom is the kind of thing HIG › Sidebars [D] warns against placing at the bottom ("Avoid putting critical information or actions at the bottom of a sidebar" — people move windows so the bottom edge is hidden). Move it just below the nav list or treat it as non-critical; the window is short so it will not dominate, but it shouldn't look like saved content held hostage at the window edge.
6. **Real utility content is legitimate.** About earns its space with app identity, version/build, updates and licences/credits. Apple's About/Software Update panes do the same. If a page still looks sparse after removing filler, merge it with a neighbour or reduce top-level routes; don't invent tips.

---

## 2. Apple settings and utility windows

### 2.1 macOS System Settings

- Post-Ventura System Settings uses a **full-height sidebar + single detail pane**, fixed width, vertically resizable height, scrollable panes. Multiple sources document that width cannot be dragged and that only height changes; this is a deliberate shift from the old icon-grid System Preferences [D/S: Lapcat, 9to5Mac, Apple Community].
- HIG › Settings [D] gives the general macOS app-settings contract: open via App menu's Settings item and `Cmd+,`; a custom settings window typically has a noncustomizable toolbar that always shows the active pane; dim minimize/maximize; update title per pane; restore last viewed pane. That contract describes Music/TV/Finder-style tabbed panels and System Settings-like sidebar windows equally.
- Measured layout: compact ~693×602 window, 207 pt sidebar (~30%), 449 pt card in a 486 pt pane (~19 pt gutters), 36 pt rows, 12 pt cards, 10 pt group gaps, 32 pt section spacing, 52 pt tool header [M/C].
- System Settings default is light in Apple's support assets, but AppKit dark tokens above supply the adaptive semantic colors [C/D].

### 2.2 iOS Settings

- iOS Settings is the source of the grouped-inset grammar macOS adopted: grouped list backgrounds vs card backgrounds (`systemGroupedBackground` base, `secondarySystemGroupedBackground` for groups, `tertiarySystemGroupedBackground` for nested/elevated content); section headers/footers separate groups; controls right-aligned; navigation rows show a disclosure chevron; info buttons only reveal detail [D: HIG › Color, Lists and Tables].
- iOS default body size is **17 pt**, minimum 11 pt; default control/touch target **44×44 pt**, minimum 28×28 pt [D: HIG › Typography, Accessibility]. Grouped rows are conventionally 44 pt tall; section header/footer spacing separates groups [V — Apple doesn't publish a single row-height table].
- Translation to macOS/desktop: same grouping logic, but **13 pt** default text, **36–52 px** rows, **28–36 px** controls, and pointer rather than touch targets. Don't carry iOS's 17 pt text or 44 pt rows into a 500 px desktop window; that would recreate the current over-tall problem.

### 2.3 Apple Music, Apple TV, Finder settings panels

All three are documented by Apple as compact category/tabbed preferences opened from `App > Settings`, with options grouped by pane and a **Help button at the bottom of the pane** [D]:

| App | Navigation | Panes documented by Apple | Structure / lesson [R] |
| --- | --- | --- | --- |
| **Music (macOS)** | Toolbar/tab categories; no sidebar; `Music > Settings` | General, Playback, Files, Advanced | 4 panes match our 5-page scale. Mostly checkboxes, pop-ups, short rows; no giant marketing/empty cards; Help button in pane. |
| **Apple TV app (macOS)** | "Click a category at the top to open a specific pane"; `TV > Settings` | General, Playback, Files, Advanced (+ Apple Account in guide) | Same compact tabbed model; pane-specific options; Help button at bottom. Good proof that Apple's media apps do not use a huge System-Settings-style sidebar for 4–6 panes. |
| **Finder (macOS)** | `Finder > Settings`, panes General / Tags / Sidebar / Advanced | General, Tags, Sidebar, Advanced | Classic fixed utility panel; each pane is a short list; Tags pane uses a richer list/tag editor only where content demands it. |

Apple's support pages do not publish point dimensions for these three panels. Visually they are fixed compact tabbed dialogs in the classic `NSPreferencePane` / toolbar-tab tradition (~550–650 pt wide, ~350–450 pt tall depending on pane) [V]; the important, documented facts are **compact pane-sized panels, tabs/categories at top, pane Help button, no oversized sidebar**. For a Windows app with 5 pages, keeping the 176 px sidebar is fine and closer to MarkIt, but these panels confirm that 4–5 categories never justify a 1120 px-wide window.

### 2.4 MarkIt reference (local) [M]

| Property | Value |
| --- | --- |
| Window / visible dialog | 720×500 window including 10 px transparent ring; **700×480 visible** |
| Titlebar | **39 px** high; 13 px/600 title; single close button |
| Sidebar | **150 px** wide, 8 px padding, radius 6 on items, ~32–33 px row height, 13 px labels, selected row uses accent fill + contrasting text |
| Content pane | 550 px wide; **18 px side padding** → ~514 px content; overflow-y auto; pane scrolls while titlebar stays fixed |
| Dialog radius | 8 px; 1 px border |
| Lesson | Richard's "feels right" is consistent with Apple's compact-utility class: 700×480 visible vs System Settings ~693×602; same order of magnitude, far from 1120×672. Our 720×500 outer shell and 496 px column land between MarkIt and System Settings. |

---

## 3. Master measurement table with sources

### 3.1 Apple / reference measurements

| Item | Measurement | Evidence | Source URL |
| --- | --- | --- | --- |
| HIG macOS body text default / minimum | 13 pt / 10 pt | [D] | https://developer.apple.com/design/human-interface-guidelines/typography |
| HIG iOS body text default / minimum | 17 pt / 11 pt | [D] | https://developer.apple.com/design/human-interface-guidelines/typography |
| macOS built-in text styles | 26/32, 22/26, 17/22, 15/20, 13/16, 12/15, 11/14, 10/13 | [D] | https://developer.apple.com/design/human-interface-guidelines/typography |
| macOS control default / minimum | 28×28 pt / 20×20 pt | [D] | https://developer.apple.com/design/human-interface-guidelines/accessibility |
| Padding around controls | ~12 pt bezelled; ~24 pt unbezelled | [D] | https://developer.apple.com/design/human-interface-guidelines/accessibility |
| Dark-mode text contrast | ≥ 4.5:1; strive 7:1 for small custom text | [D] | https://developer.apple.com/design/human-interface-guidelines/dark-mode |
| macOS built-in text styles confirmed | Same 11 styles / line heights from AppKit on macOS 27 | [C] | https://www.cupertino-ui.com/docs/typography |
| Native macOS control heights (mini→XL) | 16 / 20 / 24 / 28 / 36 pt; control radius 6 pt | [C] | https://www.cupertino-ui.com/docs/sources |
| System Settings grouped row height | 36 pt (37.5 pt with pop-up) | [M/C] | https://www.cupertino-ui.com/docs/components/grouped-form ; https://support.apple.com/guide/mac-help/change-system-settings-mh15217/mac |
| System Settings default window | ~693×602 pt (from 1144×994 px official image normalized at 1.65 px/pt) | [M] | https://support.apple.com/guide/mac-help/change-system-settings-mh15217/mac |
| System Settings sidebar / content column | Sidebar ~207 pt; pane ~486 pt; card ~449 pt; ~19 pt gutters | [M] | same official Apple Support image |
| System Settings header strip | 52 pt (toolbar/sidebar header strip level) + ~10 pt top inset | [C/M] | https://www.cupertino-ui.com/docs/components/mac-sidebar ; official image |
| System Settings card radius / gap / padding | 12 pt radius; ~10 pt gap between groups; ~13 pt inner horizontal padding | [M/C] | https://www.cupertino-ui.com/docs/sources ; official image |
| System Settings section rhythm | ~32 pt from previous card to section heading; ~13 pt heading to next card | [M] | official image |
| System Settings dark window/sidebar/titlebar | `#1E1F20` / `#292C32E6` / `#232528`; AppKit window `#1E1E1E` | [C] | https://www.cupertino-ui.com/docs/sources |
| System Settings dark group fill / separator | 3% white fill; 5% white separators; window radius 16 pt; group radius 12 pt | [C] | https://www.cupertino-ui.com/docs/sources |
| macOS 27 label opacities (dark) | Primary 85%, secondary 55%, tertiary 25%, quaternary 10%, quinary 5% white | [C] | https://www.cupertino-ui.com/docs/sources |
| macOS 27 dark accent tokens | Purple `#DB34F2`; blue `#0091FF`; pink `#FF375F`; green `#30D158` | [C]/[D] | https://www.cupertino-ui.com/docs/sources ; https://developer.apple.com/design/human-interface-guidelines/color |
| iOS dark grays | Gray6 `#1C1C1E`, Gray5 `#2C2C2E`, Gray4 `#3A3A3C`, Gray3 `#48484A`, Gray2 `#636366`, Gray `#8E8E93` | [D] | https://developer.apple.com/design/human-interface-guidelines/color |
| macOS Settings guidance | Toolbar panes, noncustomizable toolbar showing active pane, dim min/max, update title per pane, restore last pane | [D] | https://developer.apple.com/design/human-interface-guidelines/settings |
| macOS Settings window sizing principle | Accommodates current pane; people don't need to expand to see more | [D] | https://developer.apple.com/design/human-interface-guidelines/settings |
| Ventura+ System Settings behavior | Fixed width, vertical resize only; old prefs sized to fit pane | [D/S] | https://lapcatsoftware.com/articles/SystemSettings.html |
| HIG dark elevation | Base dimmer, elevated brighter; not simple inversions | [D] | https://developer.apple.com/design/human-interface-guidelines/dark-mode |
| HIG materials | Liquid Glass only for functional/navigation layer; standard materials in content; avoid glass in content | [D] | https://developer.apple.com/design/human-interface-guidelines/materials |
| HIG sidebar bottom warning | Avoid critical information/actions at bottom of sidebar | [D] | https://developer.apple.com/design/human-interface-guidelines/sidebars |
| HIG toggles | Switch/checkbox/radio roles; mini switch in grouped forms; keep existing checkbox | [D] | https://developer.apple.com/design/human-interface-guidelines/toggles |
| HIG segmented controls | ≤ ~5–7 segments wide; consistent widths; don't mix text/images | [D] | https://developer.apple.com/design/human-interface-guidelines/segmented-controls |
| HIG sliders | Tick marks/labels; live feedback; supplement with field/stepper for precision | [D] | https://developer.apple.com/design/human-interface-guidelines/sliders |
| HIG buttons | One prominent button; 44×44 general hit region; style not size signals preference | [D] | https://developer.apple.com/design/human-interface-guidelines/buttons |
| Music Settings panes | General / Playback / Files / Advanced; top categories; Help button at bottom | [D] | https://support.apple.com/guide/music/change-music-settings-mus0fb1b421b/mac |
| Apple TV Settings panes | Categories at top; General / Playback / Files / Advanced (+ account); Help button at bottom | [D] | https://support.apple.com/guide/tvapp/change-apple-tv-app-settings-atvb87077a72/web |
| Finder Settings panes | General / Tags / Sidebar / Advanced via Finder > Settings | [D] | https://support.apple.com/guide/mac-help/change-finder-settings-on-mac-mchlp2803/mac |
| MarkIt prefs reference | 700×480 visible + 10 px ring = 720×500; titlebar 39; sidebar 150; pane pad 18; radius 8 | [M] local | `E:\MarkIt\src\prefs-dialog.html` |

### 3.2 MediaPlayer target measurements

| Element | Current mockup [M] | Recommended [R] | Apple/MarkIt anchor |
| --- | --- | --- | --- |
| Outer window | 1120×672 at (80,24) | **720×500 at (280,110)**; range 680–800 × 480–560; min 640×460 | System Settings ~693×602; MarkIt 720×500 |
| Window radius | 12 px | 12–14 px | Apple 16 pt; MarkIt 8 px |
| Titlebar | 56 px; min/max/close all active | **48 px**; close only or dim min/max; controls 32–40×32 | Apple strip 52 pt; MarkIt 39 px |
| Sidebar | 236 px; rows 42, gap 4; status pinned bottom | **176 px**; rows 36, gap 2; padding 10/8; status under nav or omitted | System Settings ~207 pt; MarkIt 150 px |
| Pane / column | Pane 884; padding 28/32/24; max-width 800 | **Pane 544; padding 20/24/16; column 496** (max 520) | System Settings card 449 in 486 pane |
| Page title H1 | 24/32, 700, mb 20 | **20/26, 600, mb 14** | Apple Title2/3 17/22–15/20; MarkIt compact |
| Section/card title | 14/20, 600 | **13/18, 600** | Apple 13 pt default |
| Row title | 14/20, 600 | **13/18, 600** (or 500) | Apple 13 pt body |
| Helper | 12/16 `#A9A9B4` | **12/16, 400, secondary ~62% white** | Apple 11–12 pt secondary |
| Card padding | 20 px | **12 px 14 px** | Apple ~13 pt horizontal |
| Card radius | 12 px | 12 px | Apple 12 pt |
| Card gap / section gap | 16 / 20 px | **10 / 20 px** | Apple ~10 pt card gap, ~32 pt section gap |
| 2-column grids | General, Playback, About, Appearance, Controls | **Only visual tiles (Appearance/Controls) and optional About hero layout**; no 2-column form card grids | System Settings single column |
| Row height | ~62–74 px (title + helper + padding) | **48–52 px** two-line; **36–40 px** single-line | Apple 36 pt grouped row |
| Popup / select | 44 px | **32 px** | Apple 24–28 pt; 32 comfortable |
| Segmented | 40 px | **32 px** | Apple 24–28 pt |
| Primary button | 40 px | **36 px** | Apple XL 36 pt |
| Secondary button | 36 px | **32 px** | Apple 24–28 pt |
| Switch | 40×24 | **38×22** (40×24 acceptable) | Apple mini/regular switch; current is fine |
| Nav row | 42 px | **36 px** | Apple sidebar ~30 pt measured; 36 pointer-friendly |
| Content stack height (current) | General 427, Playback 503, Controls 585, Appearance 554, About 359 px | Compact estimates: ~365, ~410, ~300 (shortcuts moved), ~390–460, ~355 px | Comfort viewport at 720×500 = 416 px |

---

## 4. Concrete redesign rules for `settings2-*`

1. **Reshell every page at 720×500 on the 1280×720 canvas** at (280,110). Keep the titlebar 48 px, sidebar 176 px, pane 544 px, column 496 px. Do not resize the window per tab; set `overflow-y: auto` on the pane only, with top-aligned content and 16 px bottom padding.
2. **Cut vertical fat everywhere:** H1 20/26, card titles 13/18, card padding 12/14, controls 32 px (primary 36), row padding 8–10, group gap 10, section gap 20. This alone removes roughly 60–100 px from the tall pages.
3. **Replace mini-card grids with grouped rows**:
   - **General:** 2-up option cards (Language + Open files) ~110–120 px tall, then Window and tray card with two 48–52 px toggle rows. Fits with ~50–70 px clean bottom space.
   - **Playback:** single column: Continue playback radio group (3 rows), Skip step segmented row (or pop-up at narrow widths), then Volume, Speed, End of queue toggle rows. Fits or scrolls ≤ 20 px.
   - **Controls:** keep Control style two-up with previews ~96–104 px high; move the Keyboard shortcuts reference to a "Keyboard Shortcuts…" sheet opened from a 40 px row/button. The pane then reads as settings, not a documentation page.
   - **Appearance:** 4 theme tiles across at ~112–116 px each with 74 px preview; sliders 2-up; toggle row below. If tile labels don't fit one line, allow 2×2 and ≤ 40 px scroll rather than widening the window.
   - **About:** stack or 2-column compact cards: identity (56 px logo, 20/26 name), Updates (status + 36 px button), Licences & credits; keep real build/version/licence values; ~60–90 px clean margin at bottom is healthy.
4. **Make dark surfaces tonal, not outlined.** Keep the brand dark base if desired, but use a 4–5% white card fill, faint hairline, 5–8% white separators, secondary text at ~62% white, accent only on selection/active/primary/focus. No blurred/glass cards in the content layer; if you use translucency, confine it to the sidebar/titlebar material. Keep text ≥ 4.5:1 and UI accents ≥ 3:1; test Increase Contrast.
5. **Use one Apple-style selection language in the sidebar.** Current selected row = `#18181B` fill + accent icon + trailing accent check. Apple System Settings uses a filled selection highlight and accent icons without a redundant trailing check; MarkIt uses an accent-filled row. Choose either tonal highlight with accent active icon (and no trailing check) or accent fill with contrasting text; dropping the trailing check frees 16 px and matches macOS.
6. **Move or remove bottom-pinned status.** HIG says don't put critical info/actions at the bottom of a sidebar because the bottom can be offscreen. Place "Changes saved automatically" just below the nav list (still 11–12 px, low emphasis), or omit it since auto-save is expected. Keep the sidebar empty below — Apple sidebars routinely have empty lower space.
7. **No filler additions.** No search box at 5 pages, no tips/marketing cards, no fake metadata, no stretched cards. If a page still feels too empty, merge a sparse page into a neighbour or reduce a route; don't inflate the window.
8. **Prefer one primary action per pane.** Only About's "Check for updates" should be accent-filled (36 px, radius 10); "View licences" is secondary/neutral. Gradient/glow belongs to Home/Player, not routine Settings controls.
9. **Respect reduced motion / keyboard.** Use real buttons/inputs with visible focus ring (`2 px` accent at ~50% alpha, offset 2), arrow-key radio/segmented behavior, sensible tab order, and no animation that changes layout height.
10. **Keep organic overflow scrollable.** If user text enlargement or localization wraps a helper to two lines, the pane scrolls; never clip or compress rows below 36 px or text below 11 px.

### Acceptance checklist
- [ ] 720×500 outer window centered at (280,110); 1280×720 canvas still reads as a desktop with a floating window (56% width, 39% area).
- [ ] Sidebar 176 px; pane content column 496 px; no horizontal scrollbar at 640–840 px width.
- [ ] Titlebar 48 px; close only or min/max dimmed; no height jump between General/Playback/Controls/Appearance/About.
- [ ] General/About? no content stretched; clean bottom margin only (no decorative filler); Playback/Controls/Appearance usable at 500 px (scroll only if justified, ≤ ~40 px).
- [ ] H1 20/26; row title 13/18; helper 12/16 secondary; no meaningful text < 11 px.
- [ ] Controls 32 px (primary 36, switch 38×22, nav 36); every hit target ≥ 28×28.
- [ ] Cards use tonal fill + hairline, radius 12, 10 px gaps, 20 px section gaps; no 2-column form card grids.
- [ ] Secondary text ≈ 60–65% white; primary/accent contrast passes 4.5:1 / 3:1; selected state not color-only.
- [ ] Keyboard shortcuts no longer bloat Controls; status no longer pinned to bottom edge.
- [ ] All sources in §3.1 and §5 are linked.

---

## 5. Sources

**Apple HIG (official)**
- Dark Mode — https://developer.apple.com/design/human-interface-guidelines/dark-mode
- Materials — https://developer.apple.com/design/human-interface-guidelines/materials
- Color — https://developer.apple.com/design/human-interface-guidelines/color
- Typography — https://developer.apple.com/design/human-interface-guidelines/typography
- Layout — https://developer.apple.com/design/human-interface-guidelines/layout
- Sidebars — https://developer.apple.com/design/human-interface-guidelines/sidebars
- Settings — https://developer.apple.com/design/human-interface-guidelines/settings
- Windows — https://developer.apple.com/design/human-interface-guidelines/windows
- Accessibility — https://developer.apple.com/design/human-interface-guidelines/accessibility
- Buttons — https://developer.apple.com/design/human-interface-guidelines/buttons
- Toggles — https://developer.apple.com/design/human-interface-guidelines/toggles
- Segmented controls — https://developer.apple.com/design/human-interface-guidelines/segmented-controls
- Sliders — https://developer.apple.com/design/human-interface-guidelines/sliders
- Lists and tables — https://developer.apple.com/design/human-interface-guidelines/lists-and-tables
- Split views — https://developer.apple.com/design/human-interface-guidelines/split-views
- Toolbars — https://developer.apple.com/design/human-interface-guidelines/toolbars
- HIG Windows (visionOS "choose an initial window size that minimizes empty areas") — https://developer.apple.com/design/human-interface-guidelines/windows#visionOS-windows

**Apple Support (official screenshots/instructions, macOS 27 guides accessed 2026-12-19)**
- Customize your Mac with System Settings (official System Settings screenshot measured in this report) — https://support.apple.com/guide/mac-help/change-system-settings-mh15217/mac
- Change Appearance settings on Mac — https://support.apple.com/guide/mac-help/change-appearance-settings-mchlp1225/mac
- Use a light or dark appearance on your Mac — https://support.apple.com/guide/mac-help/use-a-light-or-dark-appearance-mchl52e1c2d2/mac
- Change settings in Music on Mac — https://support.apple.com/guide/music/change-music-settings-mus0fb1b421b/mac
- Change Apple TV app settings on Mac — https://support.apple.com/guide/tvapp/change-apple-tv-app-settings-atvb87077a72/web
- Change Finder settings on Mac — https://support.apple.com/guide/mac-help/change-finder-settings-on-mac-mchlp2803/mac

**Secondary / comparative**
- CupertinoUI — Design Sources (AppKit macOS 27 measurements, dark screenshot tokens, grouped-form values) — https://www.cupertino-ui.com/docs/sources
- CupertinoUI — Typography (macOS 27 text styles) — https://www.cupertino-ui.com/docs/typography
- CupertinoUI — Grouped Form (36 pt rows from System Settings) — https://www.cupertino-ui.com/docs/components/grouped-form
- CupertinoUI — Mac Sidebar (52 pt header strip) — https://www.cupertino-ui.com/docs/components/mac-sidebar
- Lapcat Software — "Why Ventura System Settings is bad" (fixed width, vertical resize, old prefs size-to-fit) — https://lapcatsoftware.com/articles/SystemSettings.html
- 9to5Mac — System Settings Ventura (fixed width, vertical resize) — https://9to5mac.com/2022/11/01/mac-system-settings-macos-ventura
- Apple Developer — NSColor semantic color APIs (dynamic system colors) — https://developer.apple.com/documentation/appkit/nscolor

**Local references**
- MarkIt preferences dialog — `E:\MarkIt\src\prefs-dialog.html`
- MediaPlayer settings mockups — `E:\MediaPlayer\docs\designs\settings2-*.png`, `E:\MediaPlayer\docs\designs\src\settings2-*.html`
- Prior MediaPlayer research — `E:\MediaPlayer\docs\research\ui-design\settings-research.md`, `settings-ia.md`, `ui-principles.md`, `color.md`
