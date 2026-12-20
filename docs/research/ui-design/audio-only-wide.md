# Audio-Only Wide Layouts: 16:9 Research and Decision

**Project:** Windows media player (`E:\MediaPlayer`) — Audio Only / Now Playing screen  
**Date:** 2026-12-19  
**Brief:** Replace the narrow, centered phone-like column in `docs/designs/audio-only.png` with concrete, wide 16:9 layouts; state exact proportions, spacing, typography, reflow at 960 / 1280 / 1920 px, and resizable-window behaviour; keep the Ion Prism palette.  
**Mockup audited:** `E:\MediaPlayer\docs\designs\audio-only.png` and `docs/designs/src/audio-only.html`  
**Palette and type sources:** [color.md](color.md), [typography-icons.md](typography-icons.md), [ui-principles.md](ui-principles.md), [player-teardown.md](player-teardown.md), [settings-ia.md](settings-ia.md), [settings-background.md](settings-background.md)

**How to read measurements.** App dimensions documented in release notes or support pages are cited as facts. Dimensions marked **measured** were measured by the author from the cited screenshot or mockup and are approximate. Material 3 values are in dp; for this desktop WebView2 app, 1 dp = 1 CSS px at 100% scale.

---

## 0. Decision

Ship **two** wide layouts and defer a **third** visual treatment:

1. **Layout A — Console (default, 960–1920+).** A 64 px opaque top bar, a two-pane middle stage, and a full-bleed 124 px transport dock. The artwork is the fixed visual pane; the supporting pane (Queue / Lyrics) is the flexible pane. At **≥1600 px** the supporting area splits into two panes, **Up Next + Lyrics**, giving a three-pane XL layout while controls stay anchored in the dock.
2. **Layout B — Spotlight (alternate art-led mode, 1200+).** No dock. The transport controls move into a "Now" column beside the art so the cover can dominate: two columns at 1200–1599, three columns at 1600+ (**Art | Now | Queue/Lyrics**). Toggle from the top bar, by clicking the cover, or with `Ctrl+Shift+F`. If the window becomes too narrow or too short, it falls back to Console and returns to Spotlight when eligible.
3. **Concept C — Cover Bloom (deferred, not v1).** Cover-art-derived ambient colour behind Spotlight. Apple Music, YouTube Music and Plexamp prove the appeal, but [color.md](color.md) §5.1 / §6.1, [ui-principles.md](ui-principles.md) A7 and [settings-background.md](settings-background.md) explicitly forbid gradients and ambient glow/blobs on page backgrounds. It is specified in §7 only as a bounded, opt-in exception that requires design-owner sign-off. It must not leak into v1 by default.

**Recommended core numbers**

| State | Width × height | Artwork | Gap(s) | Supporting pane(s) | Controls |
| --- | --- | --- | --- | --- | --- |
| Console — Expanded | 960 × 540 | 320 × 320 | 32 | 560 × 320, tabbed Queue / Lyrics | 124 px dock |
| Console — Large (default) | 1280 × 720 | 480 × 480 | 32 | 704 × 484, tabbed | 124 px dock |
| Console — XL | 1920 × 1080 | 720 × 720 | 32; 24 between panes | Queue 540 × 844 + Lyrics 540 × 844 | 124 px dock |
| Spotlight — Large | 1280 × 720 | 576 × 576 | 32 | 608 × 274 inset panel, tabbed | In "Now" column beside art |
| Spotlight — XL | 1920 × 1080 | 800 × 800 | 32; 32 | 560 × 968, tabbed | In 432 px "Now" column |

- **Artwork grows 320 → 480 → 720 px in Console (1.5× at each step).** It is never a fixed 320 px thumbnail on a wide window.
- **Spacing uses only the canon tokens 4 / 8 / 12 / 16 / 24 / 32 px.** Component heights (64 top bar, 124 dock = 12 + 24 + 8 + 68 + 12, 68 play) are sums of tokens; square-art sizes and pane widths are layout dimensions derived from the grid, not arbitrary margins.
- **The centered single column is retired at every supported window size.** Even at 800–959 px, Console becomes a two-zone art + controls layout with the supporting pane in an overlay sheet.
- **Page shell max width is 1920 px** (1856 px inner at 32 px side padding). Above 1920, the top bar and dock backgrounds remain full-bleed and their contents align to the centered 1920 shell.
- **No glass, no ambient glow, no gradient panels.** Ion Prism energy stays on the play button, progress fill, selected queue row, liked/active icons, focus ring and progress thumb, exactly as [color.md](color.md) permits.

---

## 1. Audit of the Current Mockup

The source hard-codes `1280 × 720`, with the player as a single centered flex column. Its natural content width is **520 px** (the progress/utility width); the artwork is **320 px**; total vertical content is about **665 px** (art top at 72, utility row ending near 665).

| Property | Current at 1280 × 720 | If the same 520 px column is kept at 960 × 540 | If kept at 1920 × 1080 |
| --- | --- | --- | --- |
| Horizontal content | 520 px = **40.6%** of window | 520 px = **54.2%** of window | 520 px = **27.1%** of window |
| Empty side void | 380 px each side = **29.7%** per side; **760 px / 59.4%** combined | 220 px each side = 22.9% | 700 px each side = **36.5%** |
| Artwork | 320 × 320 = 25.0% of width, 44.4% of height | 33.3% of width, 59.3% of height | 16.7% of width, 29.6% of height |
| Vertical fit | ~665 px content fits in 720; ~55 px bottom space | The 720-high stack is still ~665 px tall, so it **clips** at 540 high (needs ~125 px more) | Column occupies a shrinking island despite 2.25× more area |
| Secondary content | Queue is only a button; no queue or lyrics visible | Same | Same |

**Diagnosis.** The mockup treats a wide window as a phone viewport with margins. Two things are missing:

1. **Width is not used for information.** Once the square cover reaches a comfortable size, every extra horizontal pixel becomes dead gutter. The window needs a second meaningful surface (queue / lyrics) that absorbs width.
2. **Height is not used as an input.** The cover stays 320 px even on a 1080 px-tall display, even though square artwork is naturally *height-bound*: its size should be `min(column width, available height)`, not a constant.

The existing 320 px composition is well balanced for a narrow/mini window. It should be kept as a design ancestor — same icon language, same gradient play button, same progress capsule and thumb — not literally centered on a 16:9 desktop canvas.

---

## 2. How Leading Music Apps Use a Wide Window

| App | Wide-window structure | What fills horizontal space | Reflow / resize approach | What to borrow | What not to copy |
| --- | --- | --- | --- | --- | --- |
| **Spotify desktop** | Center main content; left Library sidebar; right Now Playing view; persistent bottom bar | Resizable Now Playing side panel (typically ~280–420 px); library | Side panels resizable and collapsible; Now Playing opens in right sidebar by default on play, can be disabled in Settings; bottom bar has 3-zone grid (identity / transport / utilities) [15][16][17] | Full-width persistent transport bar; supporting panel flexes to fill width; 24 px content padding; user control over auto-open | Very dense chrome and persistent library sidebar are unnecessary on a dedicated Now Playing screen |
| **Apple Music (Mac window)** | Sidebar + main + right lyrics/queue panel; floating player bar at the bottom | Right panel for lyrics or Playing Next; sidebar for library | Lyrics toggle opens right window; Playing Next opens top-right queue; queue closes on second click; full-screen player is separate [5][6] | Lyrics/queue as an in-window pane rather than a modal; layered but calm surfaces | Floating glass player bar belongs to macOS Liquid Glass; our Windows opaque canon forbids glass outside video |
| **Apple Music Full Screen / Immersive** | Artwork + metadata/controls left, large live lyrics right (or queue right in Tahoe's windowed Immersive view); no hard panels | Lyrics/queue list; cover-tinted full-window backdrop | Full Screen Player is invoked from Window menu / `⌘⇧F`; Tahoe added the same Now Playing view at window level; lyrics fill the right half [5][31][32] | Art + lyrics side-by-side; album art should be big; Spotify-like full-width identity and control composition | **Art is too timid and gaps are huge.** In Apple's own Full Screen screenshot (~1144×718), the art is ~320 px (28% width, 44.6% height), lyrics start at ~51%, and the left 124 px is empty. Hicks: "a lot of space going to waste here, make it bigger" [32]. Our Spotlight uses 45% of width at 1280 and 41.7% at 1920 |
| **TIDAL desktop** | Persistent Now Playing bar; Play Queue at bottom right; lyrics on Now Playing screen | Queue and line-synced lyrics surfaces | Desktop queue opens from the Now Playing bar; lyrics button on Now Playing screen; both supported on desktop/web [18][19] | Queue reorder, remove, save-as-playlist and played-history grammar; synced lyrics as a first-class tab | No unique layout measurements published; do not invent its pixel values |
| **YouTube Music web** | Wide dual-column player: large cover, right rail with Up Next / Lyrics, controls across the bottom; 2024 full-screen Now Playing hides the app bar, uses large blurred artwork and ends with Up Next / Lyrics / Related tabs [20][21] | Right rail with queue/lyrics beside cover; full-width controls | Collapsible nav drawer; full-screen mode is a dedicated art-led state; minimizing gives a bottom miniplayer | Queue and lyrics share **one supporting pane with tabs**; bottom controls span the width; full-screen is a distinct state | Art-derived blurred background conflicts with our [color.md](color.md) and [ui-principles.md](ui-principles.md) A7 |
| **MusicBee** | Multi-panel default: left navigator, center, right sidebar with Playing Tracks + Track Information + Lyrics stacked, bottom Player Controls + Status Bar [23][24] | Dense library, queue, track info, lyrics, visualiser | 21 elements / 9 locations; stackable panels; right sidebar or main-panel placement; Quick Layout presets [23][25] | Queue and lyrics stacked in the right sidebar; flexible density | A panel-builder is a power-user tool, not a default consumer player; avoid exposing 21 panels |
| **foobar2000** | Container tree: splitters, tabs, playlist view, album art, visualisations; bottom toolbar optional [26] | Playlist / library / visualisation panels | Splitters resize children; each side can be locked during window resize; 2.0 splitter allows any number of panes; layout presets via UI elements [26][27] | Cover pane locked while the information pane absorbs width growth | Requires configuration before it is usable; too raw for our default |
| **Plexamp desktop** | Compact mode behaves like a phone; widening switches to desktop layout: library sidebar + full-width player bar [28]. Desktop/Compact each remember size, place, and whether player was open [29] | Player bar spreads on wide windows; album/artist pages use large banner art [30] | Wide window is a desktop layout, not a stretched phone ("finally stops being a giant phone") [28]; narrow windows give titles room by hiding shuffle/repeat [30]; full-screen player no longer scrolls into empty space with Up Next hidden [30] | Explicit compact → desktop mode switch; per-mode remembered window; drop secondary controls before squeezing titles; art-led full-screen player with queue | Its full-screen player had to fix empty space when Up Next was hidden; a layout without a supporting pane leaves a hole on wide screens |

### 2.1 Cross-app synthesis

1. **Every desktop-class music app keeps a full-width transport or player bar** (Spotify, TIDAL, YouTube Music wide, Plexamp, and Apple's floating bar in a less literal form). It is where users look for seek and play, so Console keeps it.
2. **The best wide "Now Playing" views are two-surface:** artwork plus a list of *something useful* — queue, lyrics, or both. Single-column large-cover screens are widely criticized for wasting space when they omit the queue [32][33].
3. **The cover should be height-bound, but most peers under-size it.** Apple's own full-screen cover is ~28% of width; its Tahoe windowed Immersive view has the cover at ~20% of window width and a queue roughly 38% wide (measured from [32]). The right relationship is the reverse: cover as large as the usable height allows, with text/list panes taking the remaining width.
4. **Tabs over Queue and Lyrics are the established pattern** (YouTube Music, MusicBee's stackable panels, TIDAL's separate queue/lyrics triggers). Showing both at XL uses desktop space without inventing a new concept.
5. **Mode switching must be deliberate.** Plexamp remembers Desktop and Compact independently [29]; Apple exposes Full Screen Player as a separate mode [5][31]. Spotlight is therefore an explicit alternate mode, not an accidental result of resizing.
6. **Ambient colour is a platform convention, not a requirement.** Apple Music's full-screen player uses an art-coloured visualizer background [5][31], YouTube Music's 2024 full-screen view uses a blurred larger artwork [20], and Plexamp leans on art-led full-screen surfaces [30]. This project's canon explicitly narrows Ion Prism to functional glow only; the compliant way to get "premium" is large art + disciplined surface ladder + one gradient play button, not wallpaper bloom.

---

## 3. Adaptive Layout Laws: Apple HIG and Material 3

| Principle | Source | How this design applies it |
| --- | --- | --- |
| **Material 3 breakpoints:** Compact < 600 dp, Medium 600–839, Expanded 840–1199, Large 1200–1599, Extra-large ≥ 1600 | [8][14] | Our desktop breakpoints are **960 / 1200 / 1600**. 1200 and 1600 align with M3 Large and XL. 960 replaces 840 because our app minimum is 800 px and a 320 + 32 + 560 layout only fits from 960. |
| **Two panes are recommended at Expanded and Large; XL can show three** | [8][9][10] | Console: one supporting pane at 960–1599; **two supporting panes at ≥1600** (Queue + Lyrics) beside the art = three panes. Spotlight: 2 columns at 1200–1599, 3 columns at ≥1600. |
| **Supporting-pane canonical layout:** primary area holds content, secondary holds supporting content; trailing secondary is fixed at 360 dp at Expanded; side sheets are max 400 dp | [11] | We use the same *trailing supporting pane* logic with Queue/Lyrics in role. Because cover art is square and height-bound, the **art pane is the fixed square pane** and the supporting pane is flexible and gets the extra width — the inverse area split of M3's generic example, matching real music UIs. M3 dimensions are defaults, not caps. |
| **Fixed-and-flexible pane default is 412 dp at Large; split panes are 50/50** | [10] | Our art fixed pane is 480 px at Large (Console) / 576 px (Spotlight), larger than 412 because a 412 px cover underuses 720 px height. XL panes are balanced: 540 + 540 (Console), with 432 px control column + 560 px supporting pane (Spotlight). |
| **Desktop layouts must use larger space; in single-pane layouts cap and center content to avoid a stretched phone UI** | [12] | No single centered column at any supported width. All content width is consumed by art + pane(s) + token gaps; shell is capped at 1920 only above 1920. |
| **Adaptive strategies: show/hide, levitate, reflow** | [13] | Reflow: 800→959 overlay sheet; 960+ inline pane; 1600+ second pane. Show/hide: Spotlight toggle and pane tabs; no levitating cards. |
| **Spacing:** Compact margins 16 dp; Medium margins and pane spacer 24 dp | [8][9] | Use 16 px vertical / 24 px horizontal at 960–1199; 24 px vertical / 32 px horizontal at ≥1200; pane gap 24 px; art-to-pane gap 32 px. |
| **Apple: adapt gracefully; respect margins; keep artwork aspect ratio; scale rather than crop** | [1] | Art is always 1:1, size = `min(column, available height)`, never stretched. Aspect ratio is preserved if a real cover needs `object-fit: cover` inside the square. |
| **Apple: defer switching to compact for as long as possible and hide tertiary columns first** | [1] (stated for iPadOS; applied as craft rule) | We never collapse to a single column at desktop sizes. At 960 we still show the supporting pane; below 960 we only move it into an overlay sheet. At 1280→960 the art shrinks 480→320 before anything is hidden. |
| **Apple: reasonable min/max pane sizes, hide panes, and offer multiple ways to reveal them** | [3] | Art min 264 / max 800 by mode; supporting pane min 440 (Spotlight 1600) / max 1024 (Console 1599). Panes hidden at compact have two top-bar triggers (Queue and Lyrics) plus keyboard-reachable tab controls in the sheet. |
| **Apple: sidebars consume space; auto-hide/reveal on window resize when appropriate** | [2] | The supporting sheet auto-closes if the window widens to ≥960, and its tab state is preserved in the inline pane. |
| **Apple: on macOS avoid placing critical controls/information at the window bottom** | [1] | This is a macOS-specific window-management guideline; Apple's own Music app still places its player controls at the bottom [5][32]. Our app is Windows-first, and the bottom transport dock is a Windows media-player convention (and canon M11 / player-teardown). Keep it, but **never make the dock the only route**: Space / arrows / media keys work, the queue is reachable from the top bar in compact, and the top bar carries the track identity. |
| **Apple: large displays should show more in fewer nested levels; let people resize, hide/show, full-screen; let people personalize** | [4] | XL reveals Queue + Lyrics simultaneously instead of nesting them under tabs. Window size and Spotlight preference persist. |

**Breakpoint map used below**

| Class | CSS width | M3 equivalent | Console state | Spotlight state |
| --- | --- | --- | --- | --- |
| Compact desktop | 800–959 | Medium/Expanded boundary (we use a custom 960 cut) | Compact two-zone, overlay sheet | Unavailable → Console |
| Expanded | 960–1199 | Expanded (840–1199) | Inline single pane, art 320 | Unavailable → Console |
| Large | 1200–1599 | Large (1200–1599) | Inline single pane, art 480 | 2 columns; requires H ≥ 672 |
| XL | 1600+ | Extra-large (1600+) | Art 640–720 + Queue + Lyrics | 3 columns; requires H ≥ 560 |

Use CSS **container queries** on the audio screen root (`.audio-only { container-type: size; }`) so the breakpoints follow the actual player region, with `@media` fallbacks. At 125% / 150% OS scaling the WebView reports CSS px, so a 1920 px display at 150% renders the 1280 CSS px state — this is expected; verify all three rule sets, as required by [ui-principles.md](ui-principles.md) A20.

---

## 4. Shared System: Tokens, Chrome and Components

Both wide layouts share the top bar, artwork tile, queue pane, lyrics rules, and Ion Prism token assignments. Only the dock and the "Now" hero differ.

### 4.1 Ion Prism token assignment (no new hex values)

| Element | Fill / text token | Notes |
| --- | --- | --- |
| Window canvas | `--bg` `#070613` | Flat. No gradient, no bloom, no noise. |
| Top bar, dock, queue/lyrics panes | `--surface` `#111026` | 100% opaque. No blur, no translucency. |
| Top bar bottom border, dock top border, pane outline, header divider | `--border` `#2C264D` | 1 px decorative hairlines. |
| Current queue row | `--elevated` `#1B193C` | Plus inset 1 px `--accent` ring, `--accent` speaker icon, title weight 600; no color-only state. |
| Queue row hover | `--hover` `#272356` | Paired with trailing grip icon switching to `--accent`; duration stays visible. |
| Primary text (track title, active tab, queue titles, active lyric) | `--text` `#F5F4FF` | Never pure white on chrome. |
| Secondary text (artist, meta, inactive lyric, durations, helper) | `--muted` `#B4B0D4` | Never dimmed below `muted`; use weight/size for active lyric, not opacity. |
| Active/selected cue (tab underline, liked heart, active shuffle/repeat, focus ring, current row ring) | `--accent` `#A78BFF` | Always paired with shape/weight/fill or underline. |
| Inactive icons / text | `--text` or `--muted` as specified | Hover plates never change text contrast requirements. |
| Play button | `--grad-play` 135° `--play-1` `#5DCCFF` → `--play-2` `#9390FF` → `--play-3` `#FF7BCB`; glyph `--ink` `#070613` | Glow and inset highlight per [color.md](color.md) §6.2. Never flat, never white glyph. |
| Progress fill | `--grad-progress` 90° `--progress-1` `#7AE0FF` → `--progress-2` `#D0C0FF` → `--progress-3` `#FFB3DF` | Inside opaque `--bg` capsule. |
| Unfilled seek rail | `--track` `#6863AB` | Always inside `--bg` capsule, never directly on `--surface`/`--hover`/glass. |
| Seek thumb | `#FFFFFF` 14 px + 2 px `--bg` ring + glow `0 0 10px rgb(var(--glow-rgb)/.55)` | Only thumb glow. |
| Volume fill / knob | `--text` / `#FFFFFF` 11 px knob | Volume is not gradient. |
| Scrollbar | Transparent track; thumb `--hover` | Visible on pane hover/focus-within; 8 px. |
| Focus ring | 2 px `--accent`, 2 px offset | On every interactive element. Never removed; never replaced by glow. |

**Contrast spot-check (Ion Prism, opaque surfaces, from [color.md](color.md) §4):**

| Pair | Ratio | Use |
| --- | --- | --- |
| `text` on `--surface` / `--bg` | 17.11:1 / 18.45:1 | Dock/panes/top bar text |
| `muted` on `--surface` / `--elevated` | 8.97:1 / 8.08:1 | Secondary text, artist, inactive lyrics |
| `accent` on `--surface` / `--elevated` | 6.91:1 / 6.22:1 | Active tab underline/icon, selected row, focus ring |
| `ink` on `play` gradient (weakest of 1,001 samples) | 7.32:1 | Play/pause glyph |
| `progress` stops vs `--track` | 3.52 / 3.20 / 3.22:1 | Played fill vs rail |
| `track` on `--bg` / `--surface` | 3.79:1 / 3.52:1 | Seek rail contrast; **2.71:1 on `--hover`**, which is why the rail stays inside a `--bg` capsule |
| White thumb core vs `--track` | 5.30:1 | Seek handle |

### 4.2 Typography scale

Type families come from [typography-icons.md](typography-icons.md) §3.5: `"Segoe UI Variable Display"` for display roles, `"Segoe UI Variable Text"` for UI/body, with the documented Inter Variable / Segoe UI fallbacks. Weights limited to 400 / 600 / 700. No uppercase, no letter-spacing on Cyrillic. All timestamps and durations use `font-variant-numeric: tabular-nums lining-nums`.

| Role | Family / weight | Compact (800–959) | Expanded (960–1199) | Large (1200–1599) | XL (1600+) / Spotlight XL | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| Top-bar track title | Text 600 | 16 / 22 | 18 / 26 | 18 / 26 | 18 / 26 | One line, ellipsis; use Text below 20 px per [typography-icons.md](typography-icons.md) §3.3 |
| Top-bar artist | Text 400 | 12 / 16 muted | 12 / 16 muted | 12 / 16 muted | 12 / 16 muted | One line, ellipsis, no gap under title |
| Dock identity title | Text 600 | — | 14 / 20 | 14 / 20 | 16 / 22 | One line, ellipsis |
| Dock identity artist | Text 400 | — | 12 / 16 muted | 12 / 16 muted | 13 / 18 muted | One line, ellipsis |
| Compact hero title | Display 600 | 32 / 40 | — | — | — | Single line ellipsis, tracking −0.01em |
| Compact hero artist | Text 400 | 15 / 22 muted | — | — | — | Single line ellipsis |
| Spotlight hero title | Display 600 | — | — | 44 / 52 | 52 / 60 | Tracking −0.015em / −0.02em; 2-line clamp then ellipsis |
| Spotlight hero artist | Text 400 | — | — | 18 / 26 muted | 20 / 28 muted | Margin-top 4 px |
| Spotlight meta ("Album · Year · Duration") | Text 400 | — | — | 13 / 18 muted | 13 / 18 muted | Always one reserved line; margin-top 4 px |
| Pane tabs / header title | Text 600 | 13 / 18 | 13 / 18 | 13 / 18 | 13 / 18 | Active `text` + 2 px accent underline; inactive `muted` |
| Header count / meta | Text 400 | 12 / 16 muted | 12 / 16 muted | 12 / 16 muted | 12 / 16 muted | Tabular for counts/durations |
| Queue row title | Text 400 / 600 current | 14 / 20 | 14 / 20 | 14 / 20 | 14 / 20 | One line ellipsis; current row 600 |
| Queue row secondary | Text 400 | 12 / 16 muted | 12 / 16 muted | 12 / 16 muted | 12 / 16 muted | "Artist — Album" |
| Queue duration | Text 600 | 12 / 16 muted tabular | 12 / 16 | 12 / 16 | 12 / 16 | Right aligned, fixed 44 px column |
| Timecode (seek / hero) | Text 600 | 13 / 18 | 13 / 18 | 13 / 18 | 13 / 18 | Tabular; elapsed `text`, total `muted`; min-width 68 px per box |
| Lyrics — active line | Display 600 | 20 / 30 | 20 / 30 | 26 / 36 | 28 / 40 | `text`; no glow |
| Lyrics — inactive line | Display 400 | 20 / 30 muted | 20 / 30 muted | 24 / 34 muted | 26 / 38 muted | Same block margins; no opacity reduction |
| Lyrics — plain (unsynced) | Text 400 | 15 / 24 | 16 / 26 | 16 / 26 | 17 / 28 | `text`, left aligned within measure |
| Empty-state title | Text 600 | 18 / 26 | 18 / 26 | 18 / 26 | 18 / 26 | `text` |
| Empty-state helper | Text 400 | 13 / 18 muted | 13 / 18 muted | 13 / 18 muted | 13 / 18 muted | Max width 280 px, centered |
| Tab / button / tooltip | Text 600 / 400 | 13 / 18; tooltip 12/16 | same | same | same | Tooltip 400, 12/16 |

### 4.3 Top bar — 64 px, used in both layouts

| Spec | Value |
| --- | --- |
| Height / fill | **64 px**; `--surface`; 1 px `--border` bottom edge; full-bleed width; z-index 30 |
| Inner alignment | Centered shell (`.audio-only__bar`) max-width **1920 px**; horizontal padding **24 px** (800–1199) or **32 px** (≥1200) |
| Left cluster | Back button **40 × 40**, radius 12, icon `arrow-left` 24 px, `--text`; hover plate `--hover`; gap **12 px** to identity block |
| Identity block | Track title (top) + artist (below), single-line ellipses; block height 26 + 16 = 42 px (Large/XL); flexible max width. In Compact, still the only full title display, so keep it. |
| Right cluster | 40 × 40 ghost icon buttons, 4 px gaps, 24 px icons: **Compact** = Queue, Lyrics, More; **Expanded** = More; **Large/XL Console** = Spotlight, More; **Spotlight** = Leave Spotlight, More |
| Spotlight trigger | `corners-out` icon (enter) / `corners-in` icon (leave); tooltip "Spotlight (Ctrl+Shift+F)" / "Leave Spotlight (Ctrl+Shift+F)"; `aria-pressed`; active state = `--elevated` plate + `--accent` icon |
| More | `dots-three-vertical`; opens an opaque `--elevated` popover, radius 12, 4 px padding (same as app menus) |
| No logo | Unlike Home, the audio top bar has no brand logo or gradient; Ion Prism appears in controls, not chrome |
| Tooltip | 500 ms delay; `--elevated`; radius 8; 12/16 Text; name + shortcut |

Maximum identity width = window width − 2×padding − 40 − 12 − 24 − right-cluster width. At 800 px with three 40 px buttons + 4 px gaps (128 px): `800 − 48 − 40 − 12 − 24 − 128 = 548 px`. Titles are ellipsized before they can collide.

### 4.4 Transport dock — 124 px, Console only

The dock is an opaque, flush bar at the bottom of the window — not a floating glass capsule. (A floating capsule belongs to video-overlay chrome; audio-only is an opaque page per [color.md](color.md) §7.5.)

**Vertical geometry (124 px total, border-box):**

| Band | Height | Y inside dock |
| --- | --- | --- |
| Top padding | 12 | 0–12 |
| Seek row | 24 | 12–36 |
| Gap | 8 | 36–44 |
| Control row | 68 | 44–112 |
| Bottom padding | 12 | 112–124 |

**Seek row.** Grid `68px 12px minmax(0, 1fr) 12px 68px`, vertically centered. Elapsed is left-aligned in the left 68 px box; total is right-aligned in the right 68 px box. The center cell is the opaque capsule: height **24 px**, radius 999, fill `--bg`, horizontal padding **10 px**; inside it the rail is **4 px** tall (8 px on hover/drag), fill `--grad-progress`, unfilled `--track`, thumb 14 px white with 2 px `--bg` ring and allowed glow. The capsule is the 24 px hit row; pointer/keyboard seeking covers the full capsule. Hovering the rail grows it to 8 px over 120 ms; reduced motion = instant. ARIA `slider` with elapsed/total value text and full keyboard support.

Capsule widths at the reference sizes: **752 px** (960), **1056 px** (1280), **1696 px** (1920). Visible rail length is the capsule minus 20 px (2 × 10 px inset).

**Control row.** Grid `minmax(0, 1fr) auto minmax(0, 1fr)`, column-gap **24 px**, height 68 px, align center.

- **Left — track identity.** 48 × 48 thumb radius 10 with 1 px white/12% inner ring; gap 12; title + artist stacked, no margin; single-line ellipses; block `min-width: 0`. At XL thumb 48 remains, title 16/22, artist 13/18. It is not a second click target for Spotlight (the artwork tile and top-bar button are).
- **Center — transport cluster, fixed 284 px.** Order and widths: shuffle **44 × 44** (icon 22), gap 8, previous **48 × 48** (icon 26), gap 8, play **68 × 68** (icon 30, `--grad-play`, `--ink`, gradient circular), gap 8, next **48 × 48** (icon 26), gap 8, repeat **44 × 44** (icon 22). `44+8+48+8+68+8+48+8+44 = 284 px`; it is centered in the window via the `1fr auto 1fr` grid, independent of side-cluster widths. Shuffle/repeat active = filled icon + `--accent` + `aria-pressed`; inactive = regular icon + `--muted`. Play has the canon resting shadow and hover/active recipes from [color.md](color.md) §6.2; no looping glow.
- **Right — volume + favorite.** Speaker/mute button **40 × 40** (icon 22), gap 4, volume rail, gap 12, favorite button **40 × 40** (heart 22). Volume rail lengths: **72 px** (960–1199), **96 px** (1200–1599), **120 px** (≥1600); 4 px rail, `--track` fill and `--text` played portion, 11 px white knob, 24 px hit row, 2 px accent focus ring on the wrapper. Favorite active = filled heart + `--accent` + `aria-pressed`.
- **Side column budget.** At 960: inner 912 → each side column = `(912 − 284) / 2 − 24 = 290 px`; identity text max = 290 − 48 − 12 = **230 px**; right cluster = 40 + 4 + 72 + 12 + 40 = **168 px** → fits. At 1280: side = **442 px**. At 1920: side = **762 px**. Titles truncate at 230 px in the worst case (960) with a tooltip carrying the full title.

**Dock full structure at 1280 × 720 (ASCII):**

```text
┌──────────────────────────────────────────────────────────────────────────────┐ 0
│ ←   Neon Coastline                          [Spotlight] [More]               │ top bar 64
│     Aster Vale                                                               │
├──────────────────────────────────────────────────────────────────────────────┤ 64
│                                                                              │
│   ┌────────────┐   ┌──────────────────────────────────────────────────────┐   │
│   │            │   │  Up Next                        8 tracks · 31:12     │   │
│   │   480 art  │   │ ─────────                                            │   │ main
│   │            │   │  ▸ Neon Coastline        Aster Vale — Album    3:47   │   │ 532
│   │            │   │    Track two             Artist — Album        4:12   │   │
│   └────────────┘   │    Track three           Artist — Album        3:58   │   │
│       32 px gap    │    ... (7 rows visible, scrolls)                      │   │
│                    └──────────────────────────────────────────────────────┘   │
├──────────────────────────────────────────────────────────────────────────────┤ 596
│ 01:24  (───────────────●───────────────────────────────────────────)  03:47   │ seek 24
│ [art] Neon Coastline   ⤨  ⏮   ▶(68)   ⏭  ⤩              🔊 ────●──  ♡      │ controls 68
│       Aster Vale                                                             │
└──────────────────────────────────────────────────────────────────────────────┘ 720
```

### 4.5 Artwork tile

| Property | Value |
| --- | --- |
| Shape | 1:1 square; size always `min(art column width, main inner height)`; centered in its column and vertically centered in the main inner area when shorter than the column |
| Radii | **24 px** compact (264), **28 px** at 320 / 480 / 576, **36 px** at 720 / 800 |
| Edge treatment | Same recipe as current mockup: `inset 0 0 0 1px rgb(255 255 255 / .14)`, `inset 0 1px 0 rgb(255 255 255 / .24)`, neutral drop shadow `0 32px 64px -24px rgb(0 0 0 / .85)`. No colored glow, no border-radius change on hover |
| Placeholder | Reuse the existing Ion Prism gradient composition from `audio-only.html` (cyan top-left, pink top-right, violet bottom-left, cyan bottom-right over the violet linear base) when no cover exists. It is a cover placeholder, not a backdrop |
| Interaction | At ≥1200 the art is a `<button>` with `aria-label="Open Spotlight view"` / `"Leave Spotlight view"`. No hover overlay, zoom, tilt or parallax. Tooltip appears after 500 ms. Focus ring 2 px `--accent`, offset 4 |
| Track change | 200 ms opacity crossfade to the new image, then immediate swap of the dock thumb; no scale animation. `prefers-reduced-motion` → instant |
| Missing/slow cover | Keep the square (no layout shift); show placeholder gradient until loaded; fall back to placeholder on error + alt "Album art unavailable" |

### 4.6 Queue pane

| Element | Specification |
| --- | --- |
| Pane frame | `--surface`; 1 px `--border`; radius **16 px**; `overflow: hidden`; no shadow or glow at rest. At XL Console two panes of equal width, 24 px apart |
| Header | Height **48 px** at 960, **56 px** at 1280 and 1920; horizontal padding **16 px** (960) / **24 px** (≥1200); bottom 1 px `--border`. Tab labels 13/18 600, padding inline 8 (min-width 64), height 100%; gap 16 px between tabs; active label `--text` + 2 px `--accent` underline at bottom; inactive `--muted`. Right meta 12/16 `--muted`, tabular ("8 tracks · 31:12"). At XL Console the two pane headers are static titles "Up Next" and "Lyrics" with their meta on the right |
| Body | Scroll container; top padding **8 px**, bottom 0; horizontal padding **8 px** around rows; scrollbar 8 px overlay, thumb `--hover`, visible on pane hover/focus-within; body never causes page scroll |
| Row | Height **56 px**, radius **10 px**, full width; padding 0 8 px (inside list padding 8); 40 × 40 thumb radius 8; gap 12; title 14/20 (current 600, others 400) `--text`, one line ellipsis; secondary 12/16 `--muted` one line ellipsis, no margin; duration 12/16 600 tabular `--muted`, right aligned, fixed 44 px; trailing 24 px slot |
| Row states | Hover: `--hover` row, trailing grip icon appears in `--accent`. Current row: `--elevated` fill, inset 1 px `--accent` ring, `--accent` `speaker-high` icon in the 24 px slot, title 600. Non-hover upcoming rows leave the trailing slot empty so durations align. No outer glow on rows (it would clip in the scroll container) |
| Row actions | Click/Enter plays the row. Drag is an accelerator only; reorder is also available from the row context menu and `Alt+↑/↓` when the row has focus, so dragging is never the only path (A15). Remove is in the context menu / Delete when focused. |
| Empty state | Current track stays; below it, centered block with 24 px top padding: "Nothing up next" 14/20 600 + "Add tracks from your library to keep listening." 12/16 `--muted`, max 260 px + "Open library" 13/18 600 `--accent` text button with `arrow-right` 16 |
| Visible rows | Calculated for the reference sizes: 960 → **4**; 1280 → **7**; 1920 Console → **13** per pane; 1280 Spotlight → **4**; 1920 Spotlight → **16** |

### 4.7 Lyrics pane

| Property | Compact / 960 | 1200–1599 / Large | 1600+ / XL |
| --- | --- | --- | --- |
| Horizontal padding | 24 px | 32 px | 32 px |
| Measure (max-width) | 512 px available | **560 px**, centered in pane | Console: 476 px available; Spotlight: **480 px** centered in 560 pane |
| Text alignment | Left aligned within centered measure | Left aligned | Left aligned |
| Active line | 20/30 Display 600 `--text` | 26/36 Display 600 `--text` | 28/40 Display 600 `--text` |
| Inactive lines | 20/30 Display 400 `--muted` | 24/34 Display 400 `--muted` | 26/38 Display 400 `--muted` |
| Line rhythm | Each line is a block with 8 px vertical padding (12 px at XL); tap/click seeks when synced, so the line plus padding is the hit target | | |
| Active focal point | Active line centered at **40% of body height**; auto-scroll 240 ms ease-out when playing; reduced motion = instant | | |
| Focus | Only synced lines are buttons; focus ring 2 px `--accent`, offset 4. Manual wheel/touch scroll is always allowed; auto-follow pauses while the pointer is over the lyrics body and resumes after leaving | | |
| Unsynced lyrics | Plain block 15/24 / 16/26 / 17/28 Text 400 `--text`, same measure and padding, manual scroll, no highlight | | |
| Missing lyrics | Centered block: `quotes` icon 32 px `--muted` (not accent decoration), gap 12, title "No lyrics for this track" 18/26 600, helper "Lyrics aren't available for this track." 13/18 `--muted` max 280 px. In single-pane states add a text button "View Up Next" 13/18 600 `--accent` that switches to queue. At XL Console where both panes are visible, omit the button |
| Distinguish active without color | Active line is larger, heavier, brighter, and at the scroll focal point; inactive lines are never opacity-dimmed | | |

### 4.8 Spotlight "Now" hero (detailed in §6)

The Spotlight column carries its own title block, seekbar, transport, and utility row. It keeps the same component recipes: 68 px gradient play, 284 px transport cluster, 24 px seek capsule with 14 px thumb, volume rail, heart. Only its arrangement and the larger type change.

---

## 5. Layout A — Console (Default, 960–1920+)

**Idea.** Keep the transport always at the bottom edge across the full window and let the middle stage be a two- or three-pane composition. The fixed art pane is square and height-bound; the flexible supporting pane absorbs all additional width. This is the most conventional, most learnable wide layout, and it scales cleanly from 960 to 1920+ without moving the controls.

**When used.** Default at every supported width ≥800. At 800–959 it becomes Compact Console with an overlay sheet (§8.1). At ≥1600 it reveals both Up Next and Lyrics.

### 5.1 Console at 960 × 540 (Expanded)

```text
┌────────────────────────────────────────────────────────────┐ 0
│ ←  Neon Coastline                                     [···] │ 64
│    Aster Vale                                               │
├────────────────────────────────────────────────────────────┤ 64
│  ┌──────────────┐  ┌────────────────────────────────────┐   │
│  │              │  │ Up Next                5 tracks     │   │
│  │   320 × 320  │  │ ───────                            │   │ 352 main
│  │   radius 28  │  │  ▸ Neon Coastline          3:47    │   │
│  │              │  │    Track 2                  4:12    │   │
│  └──────────────┘  │    ... (4 rows visible)            │   │
│   24   320   32    └────────────────────────────────────┘   │
│                                              (560 × 320)    │
├────────────────────────────────────────────────────────────┤ 416
│ 01:24  (────────●────────────────────────────────)  03:47  │ 24
│ [48] Neon Coastline   ⤨ ⏮ ▶ ⏭ ⤩              🔊 ─●─  ♡    │ 68
│      Aster Vale                                             │
└────────────────────────────────────────────────────────────┘ 540
```

| Element | X range | Y range | Size | Proportion |
| --- | --- | --- | --- | --- |
| Top bar | 0–960 | 0–64 | 960 × 64 | 11.9% height |
| Main region | 0–960 | 64–416 | 960 × 352 | 65.2% height; content y = 80–400 via 16 px vertical padding |
| Artwork | **24–344** | **80–400** | **320 × 320** | 33.3% window width; 35.1% of 912 inner width; 59.3% window height; radius 28 |
| Gap | 344–376 | — | 32 | 3.3% window width |
| Supporting pane | **376–936** | **80–400** | **560 × 320** | 58.3% window width; 61.4% inner width. Header 48; body 272; queue top pad 8; 4 × 56 rows fit (224) |
| Dock | 0–960 | 416–540 | 960 × 124 | 23.0% height |
| Dock inner | 24–936 | 416–540 | 912 | Side columns 290 each; seek capsule 752; volume rail 72 |
| Page padding | 24 left/right; 16 top/bottom of main | | | Tokens only |

- **Art = 320 keeps the mockup's exact cover size**, now paired with a 560 px pane instead of 380 px side voids.
- **Tabs in pane header:** "Up Next" and "Lyrics", 13/18 600; count meta right; active underline.
- **No Spotlight button** in the top bar at this width; only More.
- **Title at top bar** 18/26 600, artist 12/16 muted; dock repeats identity with 48 px thumb.

### 5.2 Console at 1280 × 720 (Large — default reference)

```text
┌──────────────────────────────────────────────────────────────────────────────┐ 0
│ ←  Neon Coastline                                      [⛶ Spotlight] [···]  │ 64
│    Aster Vale                                                                │
├──────────────────────────────────────────────────────────────────────────────┤ 64
│  ┌────────────────┐   ┌──────────────────────────────────────────────────┐   │
│  │                │   │  Up Next                        8 tracks · 31:12   │   │
│  │                │   │  ───────                                         │   │
│  │   480 × 480    │   │  ▸ Neon Coastline            Aster Vale — Album  │   │
│  │   radius 28    │   │    Next track                Artist — Album    4:12│  │
│  │                │   │    ...                                          │   │
│  └────────────────┘   │    7 rows visible; rows 56, pane 484 tall        │   │
│   32    480    32     └──────────────────────────────────────────────────┘   │
│        704 × 484 pane, x = 544..1248, y = 88..572                            │
├──────────────────────────────────────────────────────────────────────────────┤ 596
│ 01:24  (────────────────●──────────────────────────────────────────)  03:47  │
│ [48] Neon Coastline   ⤨  ⏮   ▶ 68   ⏭  ⤩          🔊 ───●───  ♡          │
│      Aster Vale                                                              │
└──────────────────────────────────────────────────────────────────────────────┘ 720
```

| Element | X range | Y range | Size | Proportion |
| --- | --- | --- | --- | --- |
| Top bar | 0–1280 | 0–64 | 1280 × 64 | 8.9% height |
| Main region | 0–1280 | 64–596 | 1280 × 532 | 73.9% height |
| Main inner | 32–1248 | 88–572 | 1216 × 484 | 24 px vertical padding |
| Artwork | **32–512** | **90–570** | **480 × 480** | 37.5% window width; 39.5% inner width; 66.7% window height; radius 28. Four px shorter than inner height, so centered with 2 px vertical slack top/bottom |
| Gap | 512–544 | — | 32 | 2.5% window width |
| Supporting pane | **544–1248** | **88–572** | **704 × 484** | 55.0% window width; 57.9% inner width; 67.2% window height. Header 56; body 428; 7 rows visible |
| Dock | 0–1280 | 596–720 | 1280 × 124 | 17.2% height |
| Dock inner | 32–1248 | 596–720 | 1216 | Side columns 442 each; seek capsule 1056; volume rail 96 |
| Coverage | 480 + 32 + 704 = **1216 / 1216 = 100%** of inner width | | | No dead side gutter beyond the 32 px margin |

- **What changed from mockup:** cover 320 → 480; title/artist promoted to top bar and retained in dock; old 520 px stack replaced by 704 × 484 Up Next pane; progress becomes a full-width 1056 px capsule in the dock; play stays 68 px gradient circle.
- **Default tab:** Up Next. Selecting Lyrics persists for the session/preferences and is used at 960/1280 and when resizing down from XL.
- **Top bar:** Spotlight button enabled (requires ≥1200 and H ≥ 672).

### 5.3 Console at 1920 × 1080 (Extra-large — three panes)

```text
┌──────────────────────────────────────────────────────────────────────────────────────────────────────────┐ 0
│ ←  Neon Coastline                                                                   [⛶ Spotlight] [···] │ 64
│    Aster Vale                                                                                            │
├──────────────────────────────────────────────────────────────────────────────────────────────────────────┤ 64
│  ┌──────────────────────┐  ┌────────────────────────────┐  ┌────────────────────────────┐                │
│  │                      │  │ Up Next      8 tracks·31:12│  │ Lyrics                 Synced                │
│  │                      │  │ ───────                    │  │ ────                       │                │
│  │      720 × 720       │  │ ▸ Neon Coastline     3:47  │  │   (previous line)          │                │
│  │      radius 36       │  │   Next track         4:12  │  │   ACTIVE LINE 28/40 600    │                │
│  │                      │  │   ... 13 rows visible      │  │   (next line)              │                │
│  │                      │  │                            │  │   ... 16 lines fit in pane │                │
│  └──────────────────────┘  └────────────────────────────┘  └────────────────────────────┘                │
│   32     720       32         540           24         540                                               │
│   y 150..870               both panes y 88..932 (844 tall), x 784..1324 and 1348..1888                   │
├──────────────────────────────────────────────────────────────────────────────────────────────────────────┤ 956
│ 01:24  (──────────────────────────────────●────────────────────────────────────────────────────)  03:47 │ 24
│ [48] Neon Coastline        ⤨  ⏮    ▶ 68    ⏭  ⤩                 🔊 ─────●─────  ♡                       │ 68
│      Aster Vale                                                                                          │
└──────────────────────────────────────────────────────────────────────────────────────────────────────────┘ 1080
```

| Element | X range | Y range | Size | Proportion |
| --- | --- | --- | --- | --- |
| Top bar | 0–1920 | 0–64 | 1920 × 64 | 5.9% height |
| Main region | 0–1920 | 64–956 | 1920 × 892 | 82.6% height |
| Main inner | 32–1888 | 88–932 | 1856 × 844 | 24 px vertical padding, 32 px horizontal |
| Artwork | **32–752** | **150–870** | **720 × 720** | 37.5% window width; 38.8% inner width; 66.7% window height; centered vertically in 844 inner (62 px above/below); radius 36 |
| Gap art → Queue | 752–784 | — | 32 | 1.7% window width |
| Queue pane | **784–1324** | **88–932** | **540 × 844** | 28.1% window width; 29.1% inner width. Header 56 (static "Up Next"), body 788; top pad 8; 13 × 56 rows visible |
| Gap Queue → Lyrics | 1324–1348 | — | 24 | 1.25% window width |
| Lyrics pane | **1348–1888** | **88–932** | **540 × 844** | 28.1% window width; 29.1% inner width. Header 56 (static "Lyrics", right meta "Synced" or blank); 32 px horizontal padding → 476 px measure; 28/40 active / 26/38 inactive |
| Dock | 0–1920 | 956–1080 | 1920 × 124 | 11.5% height |
| Dock inner | 32–1888 | 956–1080 | 1856 | Side columns 762 each; seek capsule 1696; volume rail 120 |
| Coverage | 720 + 32 + 540 + 24 + 540 = **1856 / 1856 = 100%** of inner width | | | |

- **Why split at 1600:** M3 XL is the breakpoint where three panes are recommended. At 1600 × 900 the formula already yields **art 640, Queue 420, Lyrics 420** — readable, and consistent with M3's ~400 dp pane scale. Below 1600, splitting the supporting area would force either a shrunken cover or panes under ~420 px, so the single 560–1024 px tabbed pane remains the right trade-off. By 1920 the three panes reach 720 / 540 / 540.
- **For 1600–1919 px:** art column = `clamp(640px, 37.5% of shell width, 720px)`; remaining width after art and 32 gap is split into two equal panes with a 24 px gap. At 1600: inner 1536, art 640, panes `(1536 − 640 − 32 − 24)/2 = 420`. At 1920: 1856, 720, 540.
- **Both panes always show** at XL; no layout shift when a track has no lyrics — the Lyrics pane shows its designed empty state.
- **Queue and lyrics scroll independently**; the page never scrolls.

### 5.4 Console sizing formulas and CSS skeleton

```css
.audio-only {
  container: audio / size;
  --topbar-h: 64px;
  --dock-h: 124px;
  --play: 68px;
  --pad-x: 24px;
  --pad-y: 16px;
  --art-col: 320px;
  --gap-art: 32px;
  --pane-gap: 24px;
  position: relative;
  display: grid;
  grid-template-rows: var(--topbar-h) minmax(0, 1fr) var(--dock-h);
  width: 100%; height: 100%;
  background: var(--bg);
}
.audio-only__bar {                    /* inner box for the full-bleed top bar and dock */
  width: min(100%, 1920px); margin-inline: auto;
  padding-inline: var(--pad-x); box-sizing: border-box;
}
.audio-only__main {
  display: grid; min-height: 0;
  width: min(100%, 1920px); margin-inline: auto; box-sizing: border-box;
  grid-template-columns: var(--art-col) minmax(0, 1fr);
  column-gap: var(--gap-art);
  padding: var(--pad-y) var(--pad-x);
  align-items: center;                 /* art centers if innerH < art-col */
}
.audio-only__art {
  width: min(100%, calc(100cqh - var(--topbar-h) - var(--dock-h) - 2 * var(--pad-y)));
  aspect-ratio: 1; justify-self: center; border-radius: var(--art-radius, 28px);
}
.audio-only__art img { width: 100%; height: 100%; object-fit: cover; display: block; }

@container audio (min-width: 960px) {
  .audio-only__pane { align-self: stretch; height: 100%; min-height: 0; }
}
@container audio (min-width: 1200px) {
  .audio-only { --pad-x: 32px; --pad-y: 24px; --art-col: 480px; }
  .audio-only__art { --art-radius: 28px; }
}
@container audio (min-width: 1600px) {
  .audio-only { --art-col: clamp(640px, 37.5cqw, 720px); }
  .audio-only__main {
    grid-template-columns: var(--art-col) 32px minmax(0, 1fr) 24px minmax(0, 1fr);
    column-gap: 0;                     /* gaps are the explicit 32 px and 24 px tracks */
  }
  .audio-only__art { grid-column: 1; --art-radius: 36px; }
  .audio-only__pane--queue { grid-column: 3; }
  .audio-only__pane--lyrics { grid-column: 5; }
}
```

This is a layout skeleton, not final component CSS: top-bar and dock rows are full-bleed backgrounds with `.audio-only__bar` inside, and the panes fill columns 3 and 5 at XL. `100cqh` is the audio container's full height, so the art expression subtracts top bar + dock + main padding. Art radius: 28 at ≤600 px, 36 at ≥601 px.

### 5.5 Why Console avoids empty borders

- Top bar and dock span **100% of the window width** with flush backgrounds; there is no page margin around the chrome.
- At every reference size, art + gap(s) + pane(s) consume **100% of the inner width**: 912/912, 1216/1216, 1856/1856.
- The cover scales with both width and height (320 → 480 → 720).
- At 1920, instead of a 704 px pane stretched to 1088 or 1104 px, the extra width becomes a **second useful pane** (Lyrics), keeping each pane ≤ 540 px.
- Lyrics never run wider than 560 / 480 px; whitespace inside a full-height surface reads as reading margin, not as an unused window.

---

## 6. Layout B — Spotlight (Alternate Art-Led Mode, 1200+)

**Idea.** Give the cover maximum presence and move the transport out of a bottom bar. Apple's Full Screen Player keeps artwork, track metadata/controls and lyrics visible together, but its cover is too small and the left column has dead space [5][31][32]. Spotlight fixes that by making the cover `min(column, available height)` and keeping only a compact "Now" column beside it. At 1920 it becomes a true three-zone desktop composition: **Art | Now | Supporting pane**.

**When used.** Manual toggle at ≥1200 px via the top-bar Spotlight button, clicking the artwork, or `Ctrl+Shift+F`. Never auto-enabled. If the window is resized so Spotlight cannot fit, the effective layout falls back to Console while `spotlightPreferred` remains true; growing back restores Spotlight.

- Eligible at **1200–1599 px** only when **height ≥ 672 px** (keeps at least 3 queue rows / a usable lyric view).
- Eligible at **≥1600 px** only when **height ≥ 560 px** (keeps the "Now" column intact at 2-line titles).
- At **960–1199 px** Spotlight is unavailable; the top-bar button is hidden and `Ctrl+Shift+F` is ignored. A menu item for Spotlight can stay visible but disabled with the helper "Spotlight needs at least a 1200 px wide window".

### 6.1 Spotlight at 960 px

**Not a separate layout.** At 960 × 540 the window falls back to Console at 960 × 540 (§5.1): art 320, inline 560 px pane, dock. At 960 × 720 (taller than 16:9) Console still applies: inner height 500, art 320 centered vertically, pane 560 × 500 showing 7 rows, dock 124. Do not attempt a split-stage Spotlight here: removing the dock to make room for a hero and inset panel leaves less usable height and no room for queue/lyrics.

### 6.2 Spotlight at 1280 × 720 (Large — two columns)

```text
┌──────────────────────────────────────────────────────────────────────────────┐ 0
│ ←  Neon Coastline                                      [⛶ Leave Spotlight] [···] │ 64
│    Aster Vale                                                                │
├──────────────────────────────────────────────────────────────────────────────┤ 64
│                                                                              │
│  ┌──────────────────────┐     Neon Coastline                   44/52 600     │ 88
│  │                      │     Aster Vale                        18/26 muted   │
│  │                      │     Neon Coastline · 2026 · 3:47       13/18 muted   │
│  │       576 × 576      │                                                    │
│  │       radius 28      │     01:24  (──────●────────────────────)      03:47  │ 88..398 hero
│  │                      │        ⤨    ⏮      ▶ 68     ⏭    ⤩             │      = 310
│  │                      │     🔊 ────●────                           ♡     │
│  └──────────────────────┘     ┌──────────────────────────────────────────┐   │ 422
│   32      576       32        │ Up Next                   5 tracks · 22:10│   │
│   x 32..608, y 104..680       │ ▸ Neon Coastline              3:47       │   │
│                               │   Next track                  4:12       │   │
│                               │   ... 4 rows visible        (608 × 274)   │   │
│                               └──────────────────────────────────────────┘   │ 696
└──────────────────────────────────────────────────────────────────────────────┘ 720
```

| Element | X range | Y range | Size | Proportion |
| --- | --- | --- | --- | --- |
| Top bar | 0–1280 | 0–64 | 1280 × 64 | 8.9% height |
| Content inner | 32–1248 | 88–696 | 1216 × 608 | 24 px top/bottom, 32 px sides; no dock |
| Artwork | **32–608** | **104–680** | **576 × 576** | 45.0% window width; 47.4% inner width; 80.0% window height; vertically centered in 608 inner (16 px top/bottom); radius 28 |
| Gap | 608–640 | — | 32 | 2.5% window width |
| "Now" column | **640–1248** | **88–398** | **608 × 310** | 47.5% window width; 50.0% inner width. Top aligned with inner top |
|  — Title block | 640–1248 | 88–196 | 608 × 108 | Title 44/52 + artist 18/26 (4 top) + meta 13/18 (4 top); title clamps to 2 lines and panel shrinks 52 px if needed |
|  — Seek block | 640–1248 | 220–266 | 608 × 46 | 24 top margin; times 18 high; 4 gap; capsule 24 high; times 68 px boxes |
|  — Transport row | 640–1248 | 278–346 | 608 × 68 | 12 top margin; 284 px cluster centered in right column |
|  — Utility row | 640–1248 | 358–398 | 608 × 40 | 12 top margin; volume left (40 + 4 + 96 rail = 140), favorite right 40 |
| Supporting inset panel | **640–1248** | **422–696** | **608 × 274**, radius 16 | 24 top margin. Header 40 (tabs, padding 0 20) + body 234; list top pad 8; 4 × 56 = 224 rows fit |
| Coverage | 576 + 32 + 608 = **1216 / 1216 = 100%** inner width | | | Art 45% + gap 2.5% + Now/panel 47.5% |

- **At 1200–1599 px** the art column is fixed at **576 px**; the "Now" column = `window − 64 − 576 − 32` = `window − 672` (528 px at 1200, 608 at 1280, 927 at 1599). Artwork = `min(576, innerHeight)` and centers horizontally if height-limited (e.g. at 1200 × 672, art 560 with 8 px inset each side).
- **Panel height** = `innerHeight − 310 − 24`. At 720 high: 274 px (4 rows). At 800 high: 354 px (5 rows). At 672 high: 226 px (3 rows). Lyrics in this inset panel at 1280 × 720 show about 3 lines (26/36 active, 24/34 inactive) with active at 40% of 234 px body; it is a glanceable lyric card, not a full reading surface. Use Console or resize taller for long lyric reading.
- **Top bar** shows the same track identity as Console; the hero repeats it at display scale. The Spotlight button becomes "Leave Spotlight" (`corners-in`, `aria-pressed="true"`).
- The artwork itself is the largest click target to leave or enter Spotlight; clicking again returns to Console, preserving playback and window size.

### 6.3 Spotlight at 1920 × 1080 (Extra-large — three columns)

```text
┌──────────────────────────────────────────────────────────────────────────────────────────────────────────┐ 0
│ ←  Neon Coastline                                                                   [⛶ Leave Spotlight] [···] │ 64
│    Aster Vale                                                                                            │
├──────────────────────────────────────────────────────────────────────────────────────────────────────────┤ 64
│  ┌──────────────────────────┐      Neon Coastline            52/60 600      ┌──────────────────────────────┐ │ 88
│  │                          │      Aster Vale                 20/28 muted    │ Up Next       16 tracks     │ │
│  │                          │      Neon Coastline·2026·3:47   13/18 muted    │ ───────                      │ │
│  │                          │                                               │ ▸ Neon Coastline       3:47  │ │
│  │        800 × 800         │      01:24 (─────●──────────────)  03:47       │   Next track           4:12  │ │
│  │        radius 36         │        ⤨   ⏮    ▶ 68    ⏭   ⤩               │   ... 16 rows visible        │ │
│  │                          │      🔊 ─────●─────                    ♡      │                              │ │
│  └──────────────────────────┘      y 408..736 hero (328 tall)               └──────────────────────────────┘ │ 1056
│   32       800       32       432       32       560                                                       │
│   x 32..832, y 172..972       x 864..1296             x 1328..1888, y 88..1056                            │
└──────────────────────────────────────────────────────────────────────────────────────────────────────────┘ 1080
```

| Element | X range | Y range | Size | Proportion |
| --- | --- | --- | --- | --- |
| Top bar | 0–1920 | 0–64 | 1920 × 64 | 5.9% height |
| Content inner | 32–1888 | 88–1056 | 1856 × 968 | 24 px top/bottom, 32 px sides; no dock |
| Artwork | **32–832** | **172–972** | **800 × 800** | 41.7% window width; 43.1% inner width; 74.1% window height; vertically centered in 968 inner (84 px above/below); radius 36 |
| Gap art → Now | 832–864 | — | 32 | 1.7% window width |
| "Now" column | **864–1296** | **408–736** | **432 × 328** | 22.5% window width; 23.3% inner width; vertically centered in 968 inner (320 px top/bottom) |
|  — Title block | 864–1296 | 408–522 | 432 × 114 | Title 52/60 + artist 20/28 (4 top) + meta 13/18 (4 top) |
|  — Seek block | 864–1296 | 546–596 | 432 × 50 | 24 top margin; times 18; gap 8; capsule 24 |
|  — Transport row | 864–1296 | 612–680 | 432 × 68 | 16 top margin; 284 cluster centered; 68 play |
|  — Utility row | 864–1296 | 696–736 | 432 × 40 | 16 top margin; volume (40 + 4 + 120 = 164) left; favorite 40 right |
| Gap Now → pane | 1296–1328 | — | 32 | 1.7% window width |
| Supporting pane | **1328–1888** | **88–1056** | **560 × 968**, radius 16 | 29.2% window width; 30.2% inner width; 89.6% window height. Header 56 with tabs; body 912; top list padding 8; 16 × 56 rows fit; lyrics 28/40 active, 26/38 inactive, max measure 480 centered (32 px side padding) |
| Coverage | 800 + 32 + 432 + 32 + 560 = **1856 / 1856 = 100%** inner width | | | Art 43.1% + gap 1.7% + Now 23.3% + gap 1.7% + pane 30.2% |

- **At 1600–1919 px** formulas interpolate: art column = `clamp(672px, 41.667cqw, 800px)`; Now column = `clamp(360px, 22.5cqw, 432px)`; gaps 32; supporting pane = the remainder. At 1600 × 900 this gives art 672, Now 360, pane 440, inner 1536 × 788, art height 672 at y 146–818; at 1920 × 1080 it gives 800 / 432 / 560 as above.
- **Why not show both queue and lyrics at XL Spotlight?** The "Now" column already consumes 432 px; splitting the remaining 560 px would create two narrow panes. Spotlight keeps one tabbed pane; the default Console XL is the mode that shows both.
- **Panel is full-height** here (unlike the 1280 inset card), so lyrics and queue finally get the room that Apple's full-screen view gives lyrics, while the cover is larger than Apple's.

### 6.4 Spotlight rules and CSS skeleton

```css
@container audio (min-width: 1200px) {
  .audio-only[data-mode="spotlight"] {
    --spot-pad-x: 32px; --spot-pad-y: 24px;
    grid-template-rows: var(--topbar-h) minmax(0, 1fr);  /* no dock row */
  }
  .audio-only[data-mode="spotlight"] .stage-main {
    display: grid; min-height: 0;
    width: min(100%, 1920px); margin-inline: auto; box-sizing: border-box;
    grid-template-columns: 576px minmax(0, 1fr);
    column-gap: 32px;
    padding: 24px 32px;
  }
  .audio-only[data-mode="spotlight"] .now-col {
    display: grid; grid-template-rows: auto minmax(0, 1fr);
    gap: 24px; min-height: 0;
  }
  .audio-only[data-mode="spotlight"] .now-hero {
    display: grid; row-gap: 12px;               /* seek adds 12 px margin-top so title → seek is 24 px */
  }
  .audio-only[data-mode="spotlight"] .support-inset {
    height: 100%; min-height: 0;                 /* 274 at 1280×720 */
  }
}
@container audio (min-width: 1600px) {
  .audio-only[data-mode="spotlight"] .stage-main {
    grid-template-columns:
      clamp(672px, 41.667cqw, 800px) 32px
      clamp(360px, 22.5cqw, 432px) 32px
      minmax(0, 1fr);
    align-items: stretch;
  }
  .audio-only[data-mode="spotlight"] .now-col {
    grid-template-rows: auto; align-self: center; /* hero 328 centered */
  }
  .audio-only[data-mode="spotlight"] .support-full { min-height: 0; height: 100%; }
}
```

Eligibility in script (mirrors the container queries):

```js
const canSpotlight =
  (width >= 1200 && width < 1600 && height >= 672) ||
  (width >= 1600 && height >= 560);
const effectiveMode = spotlightPreferred && canSpotlight ? 'spotlight' : 'console';
```

- **State:** `spotlightPreferred` (boolean, default false) persists; the effective mode is derived on every resize. When fallback happens, the Spotlight button is hidden (or disabled with a helper naming the current width/height threshold); the mode returns automatically when eligible. Do not rewrite the user's preference during fallback.
- **No FLIP animation during resize.** Layout switches at breakpoints immediately; crossfading moving controls during a live resize feels laggy. Clicking the Spotlight button may crossfade opacity over 160 ms; reduced motion = instant.
- **Keyboard:** `Ctrl+Shift+F` toggles if eligible. `Esc` in Spotlight leaves Spotlight; a second `Esc` activates Back. `Space` play/pause, arrows seek ±5 s when seek has focus (or standard player keys per locale), `M` mute, `F` favorite optional; every mouse action has a keyboard/menu path.

### 6.5 Why Spotlight avoids empty borders

- No dock means the art can claim 45% of width at 1280 and 41.7% at 1920; art height is 80% and 74% of window height respectively.
- At 1280, the right column is a complete vertical composition: title → seek → transport → utility → supporting card ending exactly on the 24 px bottom margin.
- At 1920, the "Now" column is intentionally centered while the art and full-height supporting pane anchor both edges; this is not a dead gutter but the breathing space of an art-led layout (equivalent to a title page's margins). All width is still assigned to a pane.
- If a cover is missing, the same square Ion Prism placeholder fills the art slot, so no blank side appears.

---

## 7. Layout C — Cover Bloom (Deferred; Would Require a Canon Exception)

**What it is.** A static, cover-derived colour field behind Spotlight's artwork, echoing Apple Music's full-screen art-coloured visualizer background [5][31], YouTube Music's blurred larger-artwork background [20], and Plexamp's art-led full-screen player [30]. It is **not part of v1** and must not be quietly added to Console.

**Why not v1.**

- [color.md](color.md) §5.1 #5: "No gradients on: cards, large panels, page backgrounds…" and §6.1: page backgrounds — No ambient glows/blobs.
- [ui-principles.md](ui-principles.md) A7: no ambient colour spill sampled from the content, no blurred backdrops, no glassmorphism, no neon shadows.
- [settings-background.md](settings-background.md): the Player gets functional glow on the Play button/CTA, progress fill and selected states; "No ambient glow behind the video, behind the whole window or on cards/rows at rest."
- Adding it by default would also make contrast dependent on arbitrary user cover art — the same failure mode [color.md](color.md) §7.4 warns about with video pixels, which art-tinted players have to manage with scrims and adaptive dimming.

**If the design owner later signs a written exception for Spotlight only**, use this bounded recipe — not a full-window mesh:

| Rule | Specification |
| --- | --- |
| Where | Spotlight mode only, never Console, never top bar, never dock, never library/Home/Settings. Default **off**; `Settings → Appearance → Playback ambience: Off / On`; only available when Spotlight is. Off means the current flat `--bg`. |
| Extent | Behind the artwork's column plus **one 32 px gap** only, clipped before the "Now" column. No bloom under text, seek, transport, volume or the supporting pane; those remain on flat `--bg` / `--surface`. This makes contrast of all text independent of cover art. |
| Layer | Base `--bg #070613`; above it one absolutely positioned 64 × 64 pre-blurred (6 px sigma baked once at decode, not runtime `filter: blur`) thumbnail of the cover, scaled to cover the art column, `object-fit: cover`, `opacity: .34`, `saturate(.75)`; then a mask `radial-gradient(closest-side, #000 55%, transparent 100%)` and a right-edge fade `linear-gradient(90deg, #000 0 72%, transparent 100%)`. No CSS blur filter on the page; no canvas animation; no hue-rotate/brightness filters (banned by the glass/blur rules' logic). |
| Scrim | A flat `rgb(var(--bg-rgb) / .55)` wash over the bloom layer inside the same clipped region. Because the mask itself is an alpha fade, this treatment is already an explicit exception to the gradient rules; if the exception cannot tolerate alpha fades, use a hard-clipped pre-blurred image at 34% opacity instead. |
| Motion | 240 ms opacity crossfade when the cover changes; **no** idle drift, breathing, pulse, parallax or beat response. `prefers-reduced-motion` → instant. |
| Fallbacks | Flat `--bg` when: no cover / placeholder art, `forced-colors: active`, `prefers-contrast: more`, battery saver, remote desktop, or low-power GPU flag. Never sample colours from video frames in this mode. |
| Palette rule | Cover colours are display-only in the clipped art-stage field; they must not tint any UI control, text, border, icon or gradient. Ion Prism remains the UI palette. |
| Acceptance check | With five covers (pure white, pure black, saturated red absent from palette, near-black, gradient placeholder) the top bar, Now column and supporting pane render pixel-identical to flat `--bg`; screenshots at 1280 and 1920 show no bloom crossing x = art-column right + 32. If this holds, all canon contrast ratios remain the measured table values. |

**Recommendation:** Do not schedule Concept C for v1. Revisit only after Console and Spotlight ship and user testing specifically asks for more atmosphere than the large cover + Ion Prism controls provide.

---

## 8. Resizable-Window Behaviour

### 8.1 Mode selection table

| Window condition | Effective layout | What is visible | What changes at the boundary |
| --- | --- | --- | --- |
| **W < 800 or H < 500** | Not supported | — | Enforce min window **800 × 500** (canon A20); remember size/position within work area |
| **800 ≤ W ≤ 959**, H ≥ 500 | **Console Compact** | Top bar: back, identity, Queue, Lyrics, More. Main: art col 264, controls col `W − 336` (464 at 800). Dock 124. Supporting pane only in overlay sheet | Entering from ≥960: inline pane is replaced by on-demand 360 px opaque sheet triggers; Queue/Lyrics buttons join the top bar; art column becomes 264 |
| **960 ≤ W ≤ 1199**, H ≥ 500 | **Console Expanded** | Top bar: back, identity, More. Art 320, single tabbed pane 560+, dock 124 | At 960: inline pane appears, art 264→320, topbar Queue/Lyrics buttons disappear, dock stays |
| **1200 ≤ W ≤ 1599**, H ≥ 500 | **Console Large** (default) or **Spotlight** if preferred and H ≥ 672 | Console: art 480, single pane `W − 576` with header 56. Spotlight: art 576, right col `W − 672`, hero 310, inset panel `H − 446` | At 1200: art 320→480, page padding 24→32, header 48→56, Spotlight button appears; transport/dock unchanged |
| **W ≥ 1600**, H ≥ 500 | **Console XL** (default) or **Spotlight** if preferred and H ≥ 560 | Console: art 640–720, Queue + Lyrics panes side by side, dock 124. Spotlight: art 672–800, Now 360–432, full-height pane 440–560 | At 1600: single pane splits into two equal panes with 24 px gap; art grows; title sizes step up; volume rail 96→120; Spotlight becomes 3 columns |
| **W > 1920** | Same state as 1920, centered shell | Chrome backgrounds full-bleed; content and dock content capped to 1920 outer (1856 inner) centered | At 1920 no visible jump; only outer background grows past 1920 |
| **Any W ≥ 960, H < 500** | Disallow below min height | — | Minimum window height 500; OS may allow smaller only in unusual multi-monitor setups, so keep `min-height: 500px` |

**Height-driven behaviour inside Console (H ≥ 500):** top bar 64 and dock 124 are constant. `innerH = H − 188 − 2×padY`. The art is `min(artColumn, innerH)` and centers in its column. The pane keeps its width and takes full inner height; only the queue list and lyrics body scroll. At 1280 × 500: innerH 264, art 264, pane 704 × 264 → header 56 + 3 visible rows (list pad 8). At 960 × 500: innerH 280, art 280, pane 560 × 280 → 4 rows. Nothing overlaps or clips.

**Height-driven behaviour inside Spotlight:** eligibility thresholds handle the extremes (H ≥ 672 at 1200–1599; H ≥ 560 at ≥1600). Above that, art shrinks with height while the Now column stays 310 / 328 tall. At 1200 × 672: art 560, right col 528, inset panel 226 (3 rows). At 1280 × 720: 4 rows. At 1280 × 900: art 576, panel 454, 7 rows.

### 8.2 Compact Console (800–959 px) exact fallback

The old centered phone column is not used even at the minimum window. Compact Console is a two-zone layout with the supporting pane moved off-canvas:

| Element | Value at 800 × 500 (and range) |
| --- | --- |
| Top bar | 64 px; left back 40 + gap 12 + identity; right buttons Queue 40, Lyrics 40, More 40 with 4 px gaps = 128 px; identity max width 548 px at 800 |
| Main | Padding 16 × 24; inner `W − 48` × `H − 220`; at 800 × 500 = **752 × 280** |
| Artwork column | **264 px**; artwork = `min(264, innerH)` = 264 at 500 high; radius 24; gap **24**; art centered vertically |
| Controls column | `W − 336` = **464 px** at 800, 623 at 959; at 800 × 500 height 280: title 32/40 + 4 + artist 15/22 + 4 + meta 12/16 = 86; + 16 + seek 46 (18 + 4 + 24) + 12 + transport 68 + 12 + utility 40 = **280 exactly**. Title is one line ellipsis; artist one line ellipsis |
| Controls details | Transport cluster centered (284 px; fits 464). Utility: volume left (40 + 4 + 72 rail), favorite right 40. Seek capsule spans column width with times 68/12/12/68 grid |
| Dock | 124 px, same metrics as wide; side columns = `(752 − 284)/2 − 24 = 210 px`; identity text = 210 − 48 − 12 = 150 px max; right cluster = 40 + 4 + 72 + 12 + 40 = 168 px → fits. Titles ellipsize at 150 px with tooltip |
| Overlay sheet | Width **360 px**; `right: 8px; top: 72px; bottom: 132px;` (8 px below top bar, 8 px above dock); `--surface`; 1 px `--border`; radius 16; shadow `0 24px 64px -16px rgb(0 0 0 / .7)`; header 48 with tabs + close 40 × 40; same queue/lyrics content; queue rows 56 (≈4–5 visible); lyrics 20/30, padding 20 |
| Scrim | Covers only the main region (top 64 to bottom `H − 124`), flat `rgb(var(--bg-rgb) / .62)`, no blur; dock remains visible and interactive. Clicking scrim or pressing `Esc` closes; focus returns to the Queue/Lyrics trigger |
| Sheet state | The sheet never auto-opens on resize. Opening Queue or Lyrics sets the sheet tab; switching tabs inside is allowed. If the window widens to ≥960 while the sheet is open, close it and show the same tab inline. `aria-expanded` / `aria-controls` on both top-bar buttons |

This gives the user a real queue and lyrics at 800 px without cramming three columns or shipping a 665 px-tall phone stack that cannot fit a 500 px window.

### 8.3 Persistence, focus and resize details

- **Persist:** window size/position; `paneTab` (`queue` | `lyrics`, default `queue`) for single-pane states and compact sheet; `spotlightPreferred` (default false). Do not persist effective fallback. XL Console always shows both panes regardless of `paneTab`.
- **Container queries over JS measurement:** breakpoints are pure CSS on the audio container; JS only derives `effectiveMode` from the same thresholds to set `data-mode` and `aria-pressed`. Use `ResizeObserver` on the root for the one boolean; never per-element JS layout.
- **No horizontal scrolling at any supported size.** Queue titles and top-bar/dock identities ellipsize; Spotlight titles clamp to 2 lines; pane bodies are the only vertical scrollers. `overflow: hidden` on the page and stage.
- **No layout shift on track change:** fixed-size art slot; fixed-height title/meta lines (meta never collapses; fallbacks keep one 18 px line); fixed tab header heights; the same 48 px thumb slot. Cover crossfade is opacity only.
- **Focus retention:** if the user is focused on a queue row when a breakpoint merges panes, keep focus on the same track row in the new pane; if the compact sheet closes due to widening, move focus to the inline tab button and open the same tab. After toggling Spotlight, focus stays on the Spotlight button (or the artwork button if it was activated).
- **Tab order:** Back → [Queue → Lyrics in compact] → Spotlight / More → Artwork → pane tabs → queue rows (or synced lyric lines) → seek slider → shuffle → previous → play → next → repeat → mute → volume → favorite. In Spotlight, the hero controls follow the artwork and pane tabs follow hero controls; the DOM order is updated, not just CSS order.
- **Multitasking/second display:** Spotlight at 1920 fullscreen is the intended "second display" listening mode (Apple's Full Screen Player is often used this way [31]); window size and Spotlight state are per-window, and returning from fullscreen restores the previous size and effective mode.
- **Resize performance:** no transitions on width/height/grid properties; only opacity for crossfades and 120–160 ms hover transitions. During live resize, art size changes immediately and breakpoints jump without animation. Test at 125% and 150% display scaling and verify 960/1200/1600 thresholds in CSS px.

### 8.4 Resize sequence example (dragging a window from 1920 → 800)

1. **1920:** Console XL: 720 art + Queue 540 + Lyrics 540 + dock 124. If Spotlight was preferred and H ≥ 560 → 800 art / 432 Now / 560 pane, no dock.
2. **1599:** Console XL → Console Large: art 480, single supporting pane (last `paneTab`), dock remains; Spotlight preferred stays in 2-column Spotlight (art 576, right 927, panel `H − 446`).
3. **1280:** default state: 480 art + 704 pane + dock; identity title stays 14/20; volume rail 96.
4. **1199:** page padding 32→24, vertical 24→16, header 56→48, art 480→320, pane 704→(W − 400) = 799 at 1199; dock unchanged; Spotlight becomes ineligible → if preferred, falls back to Console automatically.
5. **960:** art 320, pane 560, 4 rows; page padding 24/16.
6. **959:** inline pane closes → 360 px overlay sheet becomes available via Queue/Lyrics top-bar buttons; art 320→264; controls column widens; topbar gains Queue/Lyrics buttons.
7. **800:** min supported: 264 art, 464 controls, dock identity truncated with ellipsis if needed; all targets ≥40 px; nothing overlaps.

---

## 9. Empty-Border Prevention Checklist

Use this as a design QA gate:

- [ ] **No centered single column** at any window ≥800 px. Every width class uses art + one or more panes, or art + controls + sheet.
- [ ] **Full-bleed chrome:** top bar and dock backgrounds reach all four window edges; only inner content respects 24/32 px margins.
- [ ] **100% inner-width coverage** at 960 / 1280 / 1920: `320+32+560 = 912`, `480+32+704 = 1216`, `720+32+540+24+540 = 1856`; Spotlight `576+32+608 = 1216`, `800+32+432+32+560 = 1856`.
- [ ] **Art is height-aware:** `min(column width, innerHeight)`; never 320 fixed on a 1080-tall window.
- [ ] **Extra XL width becomes a second pane** (Queue + Lyrics) rather than stretching one pane past 704 px.
- [ ] **Cap text measures:** lyrics 512 / 560 / 476–480 px; empty-state helper 280 px. A wide pane gets more breathing room, not 100-character lyric lines.
- [ ] **Cap the shell at 1920 px** (1856 inner). For >1920 windows, center the shell while chrome stays full-bleed; do not stretch the art beyond 720 / 800.
- [ ] **Designed empty states:** no artwork → Ion Prism placeholder square; no lyrics → quote icon + title + helper + "View Up Next" when single-pane; empty queue → current row + "Nothing up next" + action. Never a blank pane.
- [ ] **No ambient glow, no glass, no gradient panels** in Console or Spotlight (unless Concept C is separately approved and enabled).
- [ ] **Pane tabs never look like dead ends:** active tab underline + weight, count meta, and both labels visible; in single-pane states the inactive tab is the reveal path.
- [ ] **Compact sheet never leaves a stranded gap:** 8 px inset from top bar, right edge, and dock; scrim covers the main region; sheet closes automatically when widening.
- [ ] **All states keep 40 × 40 targets** (tabs span header height, queue rows 56, seek capsule 24 px hit row with keyboard), visible 2 px accent focus ring, and non-drag alternatives for seek, volume and queue reorder.

---

## 10. Acceptance and QA Matrix

| Test | Expected |
| --- | --- |
| 800 × 500 | Compact Console: 264 art at x 24, 464 controls column, 124 dock; 280 px controls stack fits exactly; top bar 3 actions; Queue/Lyrics open 360 × 296 sheet (at 500 high: 500 − 72 − 132 = 296 tall) |
| 960 × 540 | Console Expanded: art 320 × 320 (24, 80); pane 560 × 320 (376, 80); 4 queue rows; dock seek capsule 752; 320+32+560 = 912 |
| 960 × 600 | Art 320 at (24, 110); pane 560 × 380; 5 rows; no vertical overlap |
| 1200 × 675 | Console Large: art 439 (`min(480, 439)`) centered in 480 col at x 52.5, y 88; pane 624 × 439; 6 rows; header 56. Spotlight eligible (H ≥ 672); at 675 it shows 3 queue rows |
| **1280 × 720** | Console: art 480 (32, 90); pane 704 × 484 (544, 88) with 7 rows; dock 124, capsule 1056, side columns 442; Spotlight: art 576 (32, 104); hero x 640 y 88 w 608 h 310; panel x 640 y 422 w 608 h 274, 4 rows |
| 1280 × 500 | Console Large min height: innerH 264; art 264 centered in 480 col; pane 704 × 264; header 56 + 3 rows; no clipping; Spotlight auto-falls back |
| 1366 × 768 | Console: art 480; pane 790 × 532; 8 rows. Spotlight: art 576; right col 694; panel 314; 4 rows |
| 1600 × 900 | Console XL: inner 1536 × 664; art 640; panes 420 × 664; ~10 rows each. Spotlight XL: inner 1536 × 788; art 672 at y 146; Now 360; pane 440 × 788 |
| **1920 × 1080** | Console XL: art 720 (32, 150); Queue 540 × 844 (784, 88); Lyrics 540 × 844 (1348, 88); 13 rows; dock 124, capsule 1696, side columns 762. Spotlight XL: art 800 (32, 172); Now 432 (864, 408–736); pane 560 × 968 (1328, 88); 16 rows |
| 2560 × 1440 | Shell centered: inner 1856 at x 352; art 720 at (352, 330); dock/seek content centered 1856; top bar/dock backgrounds full-bleed; Spotlight same shell with art 800 at x 352 |
| Width thresholds 959 ↔ 960, 1199 ↔ 1200, 1599 ↔ 1600 | Only the documented elements change; no overlap, no horizontal scroll, no lost focus; Spotlight enters/leaves eligibility as specified |
| Height thresholds 671 ↔ 672, 559 ↔ 560 | Spotlight fallback/restore works; `spotlightPreferred` is unchanged when ineligible |
| 125% / 150% scaling | CSS-px breakpoints behave as documented; minimum window still 800 × 500 DIPs; text is not clipped at larger metrics; 1920 physical at 150% may use the 1280 CSS state |
| Long titles / Cyrillic | Top-bar/dock title ellipsizes with tooltip; Spotlight title clamps to 2 lines; queue rows ellipsize; panel shrinks by 52 px if a title takes line 2; no overlap at 800 or 1280 |
| Missing artwork | Placeholder square renders at exact art size; no layout shift; no bloom layer in Concept C fallback |
| No lyrics | Single-pane: empty state with "View Up Next"; XL Console: right pane empty state, no shift; Spotlight 1280: inset empty state fits in the 234 px body (icon 32 + title 26 + helper 36 + "View Up Next" 18 + gaps ≈ 150 px) |
| Unsynced lyrics | Readable plain block; no active-line highlight; click-to-seek buttons absent; scrolls manually |
| Empty / one-item / long queue | Empty state under current row; one-item queue has no "end" visual gap; long queue scrolls within pane only, duration column aligned |
| Reorder | Drag, context menu and `Alt+↑/↓` all work; grip is not the only path; focus follows moved row |
| Audio-only with keyboard only | Back, tabs, rows, seek (arrows/Home/End/PageUp/PageDown), volume, play, Spotlight toggle and sheet close are all reachable with visible focus ring; focus restores on sheet close |
| Reduced motion | No crossfade, smooth lyric scroll or hover translation; layout changes are instant |
| Forced colors | Gradients replaced by system ButtonFace/ButtonText as per [color.md](color.md) §5.1; no glow; controls remain operable |
| Canon grep test | No new hex values; no `backdrop-filter`; no `filter: blur`; no radial/conic background outside the artwork placeholder; gradients only on play button and played progress; accent not used for body text/decorative panels |

---

## 11. Open Decisions for the Implementer

1. **Lyrics source.** The layout assumes a synced-lyrics provider (LRC or embedded timestamped lyrics) and a plain-lyrics fallback. If v1 ships without synced data, keep the Lyrics tab with the plain block and empty state; do not hide the tab. The XL split should still appear so the layout does not depend on network availability.
2. **Tab persistence vs track change.** Keep the user's selected tab when switching tracks; do not bounce back to Up Next when a track has no lyrics. The empty state plus "View Up Next" is less surprising than an automatic tab switch.
3. **Top-bar identity in Spotlight.** The spec repeats track title/artist in the top bar and the hero. If user testing finds that redundant, the alternative is to show "Now Playing" in the Spotlight top bar only; keep the top bar identity in Console, where it is the only full title display.
4. **Artwork placeholder + Concept C.** If Cover Bloom is ever approved, its fallback to the flat placeholder must be explicit; do not derive bloom from the placeholder gradient (that would just reintroduce Ion Prism colour blobs behind the stage).
5. **Localization.** Allow the top-bar identity block to shrink to 548 px at 800 and ellipsize; keep button labels icon-only with localized tooltips. Do not translate "Spotlight" into a longer visible text label in the top bar — it is an icon button with tooltip.

---

## 12. Sources

### Official platform and store documentation

1. Apple Human Interface Guidelines — **Layout**: https://developer.apple.com/design/human-interface-guidelines/layout
2. Apple Human Interface Guidelines — **Sidebars**: https://developer.apple.com/design/human-interface-guidelines/sidebars
3. Apple Human Interface Guidelines — **Split views**: https://developer.apple.com/design/human-interface-guidelines/split-views
4. Apple Human Interface Guidelines — **Designing for macOS**: https://developer.apple.com/design/human-interface-guidelines/designing-for-macos
5. Apple Support — **View and enter lyrics in Music on Mac** (includes Full Screen Player screenshots): https://support.apple.com/guide/music/view-and-enter-lyrics-musf438ffc97/mac
6. Apple Support — **Queue your songs in Music on Mac**: https://support.apple.com/guide/music/queue-your-songs-musb1e6d1c76/mac
7. Apple Support — **Use Music MiniPlayer on Mac**: https://support.apple.com/guide/music/use-music-miniplayer-mus71d7dcfce/mac
8. Material Design 3 — **Breakpoints: Overview**: https://m3.material.io/foundations/layout/breakpoints/overview
9. Material Design 3 — **Breakpoints: Expanded (840–1199 dp)**: https://m3.material.io/foundations/layout/breakpoints/expanded
10. Material Design 3 — **Breakpoints: Large and extra-large (1200–1599, 1600+ dp)**: https://m3.material.io/foundations/layout/breakpoints/large-extra-large
11. Material Design 3 — **Canonical layouts: Supporting pane**: https://m3.material.io/foundations/layout/canonical-examples/supporting-pane
12. Material Design 3 — **Desktop layout**: https://m3.material.io/foundations/desktop/layout
13. Material Design 3 — **Adaptive layouts / layout overview**: https://m3.material.io/foundations/layout/layout-overview/adaptive-design
14. Android Developers — **Use window size classes**: https://developer.android.com/develop/adaptive-apps/guides/use-window-size-classes

### App references and measurements

15. Spotify Newsroom (20 Jun 2023) — **Spotify's Desktop Experience Gets a Brand-New Look With Redesigned 'Your Library' and 'Now Playing' Views**: https://newsroom.spotify.com/2023-06-20/spotify-desktop-experience-redesign-your-library-now-playing-views-customize/
16. Spotify Community — **Desktop: New "Now Playing View" sidebar**: https://community.spotify.com/t5/Desktop-Windows/Desktop-New-quot-Now-Playing-View-quot-sidebar/td-p/5600889
17. Nick Harty / brands.md — **Spotify design system: colors, fonts and logo** (third-party teardown; source for 72 px bar, 280–420 px panels, 8 px panel gap, 24 px padding): https://brands.nickharty.com/spotify
18. TIDAL Support — **Play Queue**: https://support.tidal.com/hc/en-us/articles/360004182777-Play-Queue
19. TIDAL Support — **View lyrics**: https://support.tidal.com/hc/en-us/articles/4404289436433-View-lyrics
20. 9to5Google (4 Mar 2024) — **YouTube Music redesigns web player to match Now Playing on Android**: https://9to5google.com/2024/03/04/youtube-music-web-player-redesign/
21. 9to5Google (18 Sep 2020) — **YouTube Music on the web rolling out lyrics in Now Playing**: https://9to5google.com/2020/09/18/youtube-music-lyrics-web/
22. 9to5Google (15 Jun 2023) — **Big YouTube Music web redesign takes after desktop YouTube**: https://9to5google.com/2023/06/15/youtube-music-web-redesign/
23. MusicBee Wiki — **The Anatomy of MusicBee**: https://musicbee.fandom.com/wiki/The_Anatomy_of_MusicBee
24. MusicBee Wiki — **Layout Preferences**: https://musicbee.fandom.com/wiki/Layout_Preferences
25. MusicBee Forum — **Configuring the Layout**: https://getmusicbee.com/forum/index.php?topic=3137.0
26. Hydrogenaudio Knowledgebase — **Foobar2000: Default User Interface: List of UI Elements**: https://wiki.hydrogenaud.io/index.php?title=Foobar2000:Default_User_Interface:List_of_UI_Elements
27. foobar2000 — **Changelog** (2.0 splitter with any number of panes, dark mode, album art in playlist view): https://www.foobar2000.org/changelog
28. Plex Forum — **Plexamp Release Notes, v4.50.20-beta.16** (widening switches to desktop layout with sidebar and full-width player bar): https://forums.plex.tv/t/plexamp-release-notes/221280/112
29. Plex Forum — **Plexamp Release Notes, v4.50.20-beta.19** (Desktop and Compact windows each remember size, place, and open state): https://forums.plex.tv/t/plexamp-release-notes/221280/116
30. Plex Forum — **Plexamp Release Notes, v4.50.20-beta.22** (narrow windows hide shuffle/repeat; full-screen player empty-space fix): https://forums.plex.tv/t/plexamp-release-notes/221280/120
31. 9to5Mac (11 Oct 2023) — **How to view Apple Music lyrics in fullscreen on the Mac**: https://9to5mac.com/2023/10/11/apple-music-mac-fullscreen-lyrics/
32. Hicks.design (5 Apr 2026) — **Apple Music in Tahoe** (windowed Immersive view screenshot and critique of cover size): https://hicks.design/journal/apple-music-in-tahoe
33. Hicks.design (3 Feb 2025) — **My perfect Music app doesn't exist** (Plexamp on large displays, Apple Music full-screen omitting queue): https://hicks.design/journal/my-perfect-music-app-doesnt-exist

### Internal canon and design inputs

- [color.md](color.md) — Ion Prism tokens, gradient restrictions, glow rules, glass/blur rules, contrast tables.
- [typography-icons.md](typography-icons.md) — Segoe UI Variable / Inter Variable stacks, type roles, tabular numerals, Cyrillic rules.
- [ui-principles.md](ui-principles.md) — M11/M19/M20, A7 ambient/glow ban, A15 drag-only avoidance, A20 responsive and scaling requirements, player constants.
- [player-teardown.md](player-teardown.md) — Spotify bar metrics, house "times above, line between, controls below" composition, responsive priority order.
- [settings-ia.md](settings-ia.md) — 960 px minimum window, 248 px sidebar, 500 px minimum height, spacing/token conventions.
- [settings-background.md](settings-background.md) — Player vs Settings background verdict; no ambient glow behind the window.
- `docs/designs/audio-only.png` and `docs/designs/src/audio-only.html` — audited mockup (1280 × 720, 320 px art, 520 px column, 68 px play).
- `docs/designs/src/home-ion-clean.html` — 64 px opaque `surface` top bar, 24 px left padding, Play/ink gradient recipe, existing token set.
