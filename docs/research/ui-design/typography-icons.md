# Typography and Iconography Research — Futuristic Dark Windows Media Player

**Date:** 19 December 2026
**Scope:** type families and icon libraries for the Windows 10/11 media player (Tauri 2 + WebView2, dark-only UI, English + Ukrainian), with concrete picks, sizes, weights, stroke rules and control-by-control icon mapping.
**Companion docs:** [design.md](../design.md) (palettes, radius, layout), [tech-stack.md](../tech-stack.md) (Tauri 2 / WebView2 / mpv).
**Status:** Research recommendation. Versions, counts and licences were checked against upstream sources on 19 Dec 2026.

---

## 1. Decision Summary

| Area | Pick | Why in one line |
| --- | --- | --- |
| **Primary UI type** | **Segoe UI Variable** (Text + Display optical families, Windows 11); **Segoe UI** fallback (Windows 10). | Native DirectWrite rendering, automatic optical sizing, complete Latin + Ukrainian Cyrillic, zero bundle/licence burden. |
| **Bundled fallback type** | **Inter Variable** (SIL OFL 1.1), self-hosted `.woff2`, placed before legacy Segoe UI in the stack. | OFL explicitly allows bundling; gives Windows 10 a modern variable face with the same 400/600/700 metrics as the Windows 11 design, and works offline. Optional if zero extra bytes is preferred. |
| **Do not use as UI** | Manrope, Geist, Onest, Fixel, e-Ukraine as primary UI faces (see §3 for the cases where each wins instead). | Each is good elsewhere: Manrope is display-leaning, Geist/Onest/Fixel are brand options, e-Ukraine is CC BY + static. |
| **Labels** | 400 or 600 weight at **13 / 18 px** (buttons, tabs, transport); 12 / 16 px metadata; never below 12 px for sentences. | Matches Segoe UI Variable's available weights and the existing 56/72 px control rows. |
| **Timestamps** | UI face **600, 13 / 18 px, tabular numerals**, fixed-width (`min-width: 68px`, right-aligned). List/card durations: 12 / 16 px, tabular, `muted`. | No width jitter while playing; the elapsed / total / remaining toggle never reflows the transport. |
| **Icon system** | **Phosphor Icons** (MIT), v2 React package `@phosphor-icons/react` 2.1.10. | Only shortlisted family with a **complete Fill weight for all 1,512 icons** plus Bold line weight on a 256 grid — one family covers line chrome, filled active toggles and the big play/pause glyph. |
| **Icon weights & sizes** | **Bold** for 16 px and 20 px UI line icons; **Fill** for play, pause and filled toggles; icons live in 40 × 40 px buttons (except the 64 px play button). | Bold at 20 px renders ≈ 1.88 px stroke — crisp on dark surfaces; Fill at 28 px inside the 64 px accent circle reads solid and premium. |
| **Known gap** | Phosphor has no built-in ±10 s glyph (unlike Material Symbols `replay_10` / `forward_10`). | Build a small composite in the same 24-unit stroke: `arrow-counter-clockwise` / `arrow-clockwise` Bold 20 px + a 9 px / 600 tabular "10" centered in the loop (§4.5). |

This refines [design.md](../design.md) §3 rather than contradicting it: Segoe UI Variable stays the primary face, the type scale below is the concrete implementation, and Inter is added as the only bundled fallback. The icon system is new guidance (design.md fixed sizes/targets but not a library).

---

## 2. Constraints That Drive the Choice

| Constraint | Consequence |
| --- | --- |
| Windows 10 + 11, Tauri 2, WebView2 (Chromium/Edge) | Local fonts + variable fonts work; text is shaped by DirectWrite; CSS px scale with display DPI (test 100 / 125 / 150 / 200 %). No macOS/Linux targets. |
| Player overlays sit on a transparent WebView2 above the video (tech-stack §1) | ClearType subpixel AA can be disabled on transparent/composited layers; expect slightly thinner/softer grayscale text over video. Avoid Light weights ≤ 16 px and put overlay text on scrims. |
| English + Ukrainian are both first-class | Both Latin and Ukrainian Cyrillic (і, ї, є, ґ, apostrophe) must be in the same face; no Latin-only webfonts; Ukrainian strings are 10–25 % longer than English. |
| Dark-only, futuristic, rounded (12 px radius, pill/circle controls) | Medium/semibold labels (600) and rounded-cap icons; no 300 weights below 24 px; filled glyphs on accent surfaces. |
| Offline desktop app, GPL-3.0-or-later app, NSIS/MSI installer | Self-host fonts/icons in the bundle; no runtime Google Fonts/CDN requests. OFL and MIT/ISC/Apache-2.0 notices are GPL-compatible and go into About → Licences. |
| Existing design.md sizes | Top bar 56 px; control row 72 px; icon buttons 40 × 40 with 20 px icons; play 64 px circle; title 20/26 600; metadata 12/16; body 14/20; button 13/18 600; timestamps 13/18 600 tabular (min 68 px). |

---

## 3. Typography Evaluation

### 3.1 What was evaluated

- Coverage: Ukrainian Cyrillic (not just Russian Cyrillic), Latin extended, punctuation/apostrophe, tabular figures.
- Licence: can it be bundled in a commercial installer, and what notice is required?
- Rendering: WebView2/DirectWrite behaviour, hinting, optical size support, available weights, behaviour in small sizes on dark backgrounds.
- Fit: does it read as a Windows-first, futuristic, low-clutter media player next to Segoe UI-style Fluent chrome?

### 3.2 Font comparison (checked 19 Dec 2026)

| Family | Designer / source | Licence — bundle? | Cyrillic / Ukrainian | Weights / axes | Windows + dark-UI fit | Verdict |
| --- | --- | --- | --- | --- | --- | --- |
| **Segoe UI Variable** (+ Segoe UI on Win10) | Microsoft | Windows system font. **Not redistributable / download N/A — included with Windows.** No notice needed. | Latin, Greek, Cyrillic; documented for Russian + European languages; Segoe UI covers Ukrainian (`Є І Ї Ґ`). | Variable `wght` 100–700 (named Light 300, Semilight 350, Regular 400, Semibold 600, Bold 700) + automatic `opsz` 8–36 pt. | Best-in-class native fit: same family as Windows 11 chrome; automatic optical sizing keeps 12–14 px crisp; Fluent, calm, not flashy. Win10 gives static Segoe UI. | **Primary UI face.** |
| **Inter** | Rasmus Andersson / rsms.me | **OFL 1.1 — yes**, ship `OFL.txt` + copyright. Reserved name "Inter". | 147 languages incl. Ukrainian; Cyrillic since v4 (Russian, Ukrainian, Belarusian, Bulgarian, Serbian…). | Variable `wght` 100–900, `opsz` 14–32, true italic; `tnum` tabular figures, slashed zero, contextual alternates. 2,000+ glyphs. | Engineered for screens, tall x-height; slightly more "product/SaaS" than "cinema", but clean and neutral at 12–14 px. Optical size applies automatically. | **Bundled fallback / optional UI face.** |
| **Geist** (+ Geist Mono) | Vercel + studio (Briganti, Zaragoza, Rauch et al.) | **OFL 1.1 — yes** (`geist-font/LICENSE.txt`). No reserved-name issue seen; keep `OFL.txt`. | Geist Sans: 652 glyphs, 39 Cyrillic languages; Geist Mono: 669 glyphs, 40 Cyrillic languages. Google Fonts serves `cyrillic` + `cyrillic-ext`. | Sans 9 weights 100–900; Mono 9 weights; `Geist Pixel`, `Geist Serif` exist for display/brand (Latin only). | Most "technical/futuristic" of the safe picks; excellent for a wordmark, version badge or optional display theme. Cyrillic is newer and less battle-tested than Inter/Segoe at 12 px; no optical-size axis. | Strong **brand/display alternative**, not primary UI. |
| **Onest** | Dmitri Voloshin, Andrey Kudryavtsev (Moldova) / simpals | **OFL 1.1 — yes**; Reserved Font Name "Onest". | Cyrillic-first: 56 Cyrillic languages incl. Ukrainian (v2, 876 glyphs), Latin, Cyrillic-ext, Vietnamese. | Variable `wght` 100–900, no italics. | Neutral, modern, slightly condensed-capable; designed for UI legibility in small sizes. Best "different from Segoe but still neutral" single-face alternative. No italic, newer ecosystem; verify `tnum` for timestamps. | **Alternative primary** if the team wants one distinctive bundled face on all Windows versions. |
| **Manrope** | Mikhail Sharanda / Google Fonts | **OFL 1.1 — yes.** | `cyrillic` + `cyrillic-ext`, Greek, Latin, Vietnamese. | Variable `wght` 200–800, no italics. | Geometric with distinctive lowercase shapes; slightly wide. Works for headings/hero and empty states, but quirks and weight ceiling (800) make it less neutral for 11–13 px metadata/timestamps. | **Display/accent only.** |
| **Fixel** (Text + Display) | MacPaw + AlphaBravo (Ukraine) | **OFL 1.1 — yes** (Copyright MacPaw Way Ltd; `OFL.txt` in repo). | Extended Latin + Cyrillic, 40+ languages, made "with Ukraine in mind": Ukrainian alternate glyphs, tryzub symbol in alternates. | Variable weight + width; 9 weights Thin–Black; separate Text and Display widths; italics. | Display width is characterful and proudly Ukrainian — ideal for the logo/wordmark, hero numerals or onboarding art. Text width is usable but the open, wide forms and alternate symbols are too loud for dense controls. | **Brand/display accent** (wordmark, splash), not UI text. |
| **e-Ukraine** (+ e-Ukraine Head) | Dmytro Rastvortsev / Fedoriv for Ministry of Digital Transformation of Ukraine (2019) | **CC BY 4.0 — bundleable only with attribution** (credit + licence link + note changes); not OFL. | Ukrainian + Latin; designed for Ukrainian government digital services, accessibility-focused. | Static families (not variable); e-Ukraine for text, e-Ukraine Head is display only. Official sizes: headings 56/60–16/24 regular; body 16/24 light; secondary 13/18; links 12/16; **no ALL CAPS**. | Excellent Ukrainian typographic citizenship and accessibility, but static weights, attribution duty in the installer/About, and a Latin set designed second to Ukrainian. | Good for a Ukrainian-only brand/landing; **not the EN/UK UI face**. |

**Also screened (not recommended as primary):**

| Family | Licence | Finding |
| --- | --- | --- |
| **Golos Text** | OFL 1.1 | `wght` 400–900, Latin + Cyrillic, no italics. Solid neutral UI text, but starts at 400 and has no 300 display weight; less character than Onest/Fixel. |
| **IBM Plex Sans** | OFL 1.1 | Variable, Latin/Greek/Cyrillic (incl. Ukrainian); technical/enterprise feel, wide; fine, not filmic. |
| **Source Sans 3 / Noto Sans** | OFL 1.1 | Complete Cyrillic, utilitarian; no identity. |
| **JetBrains Mono** | OFL 1.1 | Latin + Cyrillic; useful only as an optional fixed-width timecode fallback, not for labels. |
| **DM Sans** | OFL 1.1 | Google Fonts serves `latin` + `latin-ext` only — **no Cyrillic**; excluded. |
| **Plus Jakarta Sans** | OFL 1.1 | Google Fonts serves `latin`, `latin-ext`, `cyrillic-ext`, `vietnamese` but **no `cyrillic` subset** at check time → basic Ukrainian letters (і, ї, є) are not guaranteed; excluded. |
| **SF Pro** | Apple platform licence | Not licensed for Windows bundling; excluded. |
| **Bahnschrift** | Windows system | Variable `wght` + `wdth`, Latin/Greek/Cyrillic. Available on Windows but DIN-flavoured and wide; not needed when Segoe UI Variable is present. |

### 3.3 Windows / WebView2 rendering notes

1. **Text engine.** WebView2 uses Chromium + DirectWrite. Local font families are matched by name; variable fonts and `font-optical-sizing: auto` work. Keep CSS motion/layout in CSS px; verify at 125 % (most common Windows laptop scale) and 150 %.
2. **Segoe UI Variable optical families.** On Windows 11 use `"Segoe UI Variable Text"` for ≤ 18 px and `"Segoe UI Variable Display"` for ≥ 20 px headings (as in design.md). Do not rely on weight 500 or 800 — Segoe UI Variable's axis stops at 700 and its named UI steps are 400 / 600 / 700. Avoid faux bold via `font-synthesis: none`.
3. **Transparent overlay = grayscale AA.** Over a layered/transparent WebView2 window ClearType subpixel antialiasing may be unavailable, so text over video is softer than text on an opaque Home surface. Mitigations already in design.md: bottom/top scrims, title `text-shadow`, 600 weight for overlay title, 12 px metadata only on the scrim (never raw moving footage), no Light weights ≤ 16 px.
4. **Dark-surface weight.** Light text on near-black gains apparent weight (halation). Regular 400 is the floor; 300 is allowed only at ≥ 24 px display roles (Home hero). Muted text uses the palette `muted` token at full opacity; disabled states use `muted` at ~38–45 %.
5. **Ignore macOS-only tweaks.** Do not ship `-webkit-font-smoothing: antialiased` or `text-rendering: geometricPrecision`; they do nothing useful on Windows and complicate QA.
6. **No runtime CDN fonts.** Self-host `.woff2` in the Tauri frontend bundle (offline app, CSP-friendly, no Google Fonts request). For Inter, preload the Latin + Cyrillic variable files and use `font-display: swap`; segment by `unicode-range` so Ukrainian pages do not wait on unrelated scripts.
7. **Tabular figures.** Enable `font-variant-numeric: tabular-nums lining-nums` on every timecode, duration and percentage. Segoe UI Variable, Inter and (per its documentation) Onest provide stable numerals; always *also* fix the container width/right-alignment so layout cannot shift even if a fallback face lacks `tnum`. If a chosen face jitters, restrict timecode spans to a bundled mono (Geist Mono / JetBrains Mono, both OFL and Cyrillic-capable) rather than switching the whole UI font.

### 3.4 Bundling and licences (direct answer: OFL is fine to bundle)

| Font | Licence | Can ship in the installer? | Obligations |
| --- | --- | --- | --- |
| Segoe UI Variable / Segoe UI | Windows licence (system font) | **No need and no right to redistribute** | Use installed font only; zero notices. |
| Inter, Geist, Onest, Manrope, Fixel, Golos Text, JetBrains Mono | SIL OFL 1.1 | **Yes**, including in a paid or GPL-licensed app | Keep the unmodified font under OFL (not GPL); include the copyright line + `OFL.txt` (e.g., Settings → About → Open-source licences and a `licenses/` folder in the install dir); do not sell the font by itself; do not use Reserved Font Names for modified versions (ship unmodified files, or rename after checking each `OFL.txt`); if converting to WOFF2/subsets, that is a format change — keep the original notice and note the change in the notices file. |
| e-Ukraine / e-Ukraine Head | CC BY 4.0 | **Yes, with attribution** | Name the designer (Dmytro Rastvortsev / Fedoriv) and publisher (Ministry of Digital Transformation of Ukraine), link the licence, indicate changes (WOFF2/subsetting). |

OFL fonts and a GPL-3.0-or-later app are compatible as aggregated components: the app's GPL covers the app code, the fonts remain OFL. No extra font "source offer" is required beyond shipping the font files and licence text.

### 3.5 Recommended stack, loading and tokens

**Default stack (Windows 11 native, Windows 10 modern):**

```css
@font-face {
  font-family: "Inter Variable";
  src: url("./fonts/inter-latin-cyrillic-wght-normal.woff2") format("woff2-variations");
  font-weight: 100 900;
  font-style: normal;
  font-display: swap;
}

:root {
  --font-ui: "Segoe UI Variable Text", "Inter Variable", "Segoe UI", system-ui, sans-serif;
  --font-display: "Segoe UI Variable Display", "Inter Variable", "Segoe UI", system-ui, sans-serif;
  --font-numeric: "Segoe UI Variable Text", "Inter Variable", "Segoe UI", system-ui, sans-serif;
}

body {
  font-family: var(--font-ui);
  font-synthesis: none;            /* no faux bold / faux italic */
  font-optical-sizing: auto;
}
```

- On Windows 11, Segoe UI Variable wins. On Windows 10, Inter Variable wins instead of static Segoe UI, keeping a modern variable look across OS versions. If the team prefers Windows 10 to look fully native, simply put `"Segoe UI"` before `"Inter Variable"` and treat Inter as an optional Settings → Appearance → "Interface font: Segoe / Inter" choice.
- Frontend stack note: `@fontsource-variable/inter` (5.3.2, OFL-1.1) publishes subset builds; or copy the official `InterVariable.woff2` from rsms/inter. Ship the copyright + OFL text from the package.
- Debug/override token for QA: `[data-ui-font="inter"] { --font-ui: "Inter Variable", "Segoe UI", sans-serif; --font-display: "Inter Variable", "Segoe UI", sans-serif; }`.

**When to choose differently**

- One distinctive bundled face on every Windows version (brand-led product): **Onest** — Cyrillic-first, 100–900, OFL. Test 12 px Latin + Ukrainian, and add a mono for timecodes if `tnum` is absent.
- More "tech / Vercel" personality: **Geist Sans + Geist Mono** (mono for version badges/timecodes); run a full Ukrainian 12 px QA pass before committing.
- Ukrainian identity moment (logo, splash, about, empty states): **Fixel Display** for the wordmark or **e-Ukraine Head** for a Ukrainian-only campaign screen — not for routine UI labels.

### 3.6 Type scale — labels, timestamps and all other roles

Weights are limited to 400, 600 and 700 (plus optional 300 at ≥ 24 px) because those are Segoe UI Variable's UI steps and all exist in Inter, Geist, Onest and Fixel.

| Role | Family / weight | Size / line-height | Tracking | Notes |
| --- | --- | --- | --- | --- |
| Home hero / section title ("Continue Watching", «Продовжити перегляд») | Display 700 | 24 / 32 px | −0.01em | One line + ellipsis; Light 300 only if ≥ 28 px ever added. |
| Dialog / drawer title, empty-state title | Display 600 | 18 / 26 px | 0 | Tracks / Playqueue / Settings headings. |
| File title over video | Display 600 | 20 / 26 px | 0 | 2-line clamp, `--on-video-text`, `text-shadow: 0 1px 3px rgba(0,0,0,.8)`. |
| Body, queue row title, track row label | Text 400 (600 for selected/track name) | 14 / 20 px | 0 | Default UI text. |
| **Button / tab / control label** | Text 600 | **13 / 18 px** | 0 | Speed pill `1×` also 13 / 18 600 tabular. No uppercase. |
| **Transport timestamp** (elapsed left, total/remaining right) | Text 600 | **13 / 18 px** | 0 | `font-variant-numeric: tabular-nums lining-nums`; `min-width: 68px`; right-aligned total/remaining; click toggles remaining in place. |
| List/card duration, Continue Watching remaining time, queue total | Text 600 (duration) / 400 (meta) | 12 / 16 px | 0 | Tabular; `muted` in cards/lists; never renders `-1 ms` or negative remaining. |
| Metadata / caption (year · duration · resolution · codec) | Text 400 | 12 / 16 px | 0 | `muted`; over video use `--on-video-muted` on the scrim. |
| Tracks panel column header / tab count / badge | Text 600 | 12 / 16 px | 0 | `muted`; no uppercase, no tracking. |
| Tooltip | Text 400 | 12 / 16 px | 0 | Opaque tooltip surface, 8 px radius. |
| Volume / speed OSD pill | Text 600 | 13 / 18 px | 0 | Tabular numerals; `Volume: 125 %` / `Гучність: 125 %`; 1.2 s. |
| Section eyebrow / chip label | Text 600 | 12 / 16 px | 0 | Weight + muted colour for hierarchy instead of caps. |

**Timecode rules**

- Format: `m:ss` / `mm:ss` under one hour, `h:mm:ss` from one hour upward; fixed-width tabular digits inside a fixed `min-width: 68px` block; the elapsed block is left-aligned inside its box and the total/remaining block right-aligned so toggling total ↔ remaining never moves the transport or seekbar.
- Unknown duration: `--:--` (muted), never negative or `NaN`.
- "Remaining" copy: EN `1:10 left`, UK `залишилось 1:10` (or YouTube-style `-1:10` with the same fixed width) — pick one per locale and keep the box width stable.
- Apply `font-variant-numeric: tabular-nums lining-nums` globally to `.timecode, .duration, .percent, .queue-summary`.

### 3.7 English + Ukrainian typographic rules

1. **No ALL CAPS for either language.** Ukrainian all-caps with apostrophes reads poorly, and e-Ukraine's own official typography rules forbid all-caps headings/body. Use 600 weight and colour/size contrast for hierarchy; store labels in sentence case in both locales.
2. **No letter-spacing on Cyrillic** (0 tracking across the scale). If a Latin-only badge ever needs micro-tracking, gate it by `lang="en"`.
3. **No italics / oblique** in this product; many candidates (Onest, Manrope, e-Ukraine) lack true italics. `font-synthesis: none` blocks faux obliques.
4. **Width flexibility.** Ukrainian labels run longer than English; only timestamps and numeric fields get fixed widths. Buttons/menus use `min-width` + padding, allow wrapping in dialogs, truncate file/folder names with ellipsis + tooltip.
5. **Apostrophes.** Use the typographic apostrophe `’` (U+2019) in UI strings and verify it in the chosen face; never rely on glyph fallback for `’`, `і`, `ї`, `є`, `ґ`. Keep filenames verbatim (they may use `'`).
6. **Percent spacing.** EN `125%`, UK `125 %` with a no-break space; same for `1×` (multiplication sign U+00D7, not letter x).
7. **Pluralisation.** Use `Intl.PluralRules` for Ukrainian (`1 файл`, `2 файли`, `5 файлів`) and English; never concatenate `file(s)`.
8. **QA strings (render at 100 / 125 / 150 % on a dark surface):** `Ґ геніальний їжак`, `Їжак і ґанок`, `п’ять`, `Київ`, `Знімок збережено`, `Гучність: 125 %`, `Відтворити`, `Пауза`, `На весь екран`, `Швидкість 1×`, `Продовжити перегляд`, `Файл переміщено або видалено`, long EN/UK filenames, `00:42 / 01:58`, `1:02:03`, `12 хв залишилось`.

---

## 4. Icon System Evaluation

### 4.1 Criteria and stroke maths

Requirements from design.md: one consistent style, icon buttons 40 × 40 with 20 px glyphs, play/pause 28-ish px glyph inside a 64 px accent circle, active toggles (`accent`) distinct from idle, snapshot = still camera, fullscreen/exit, volume states, tracks/playqueue/bookmark/back/more. Rounded geometry matches the 12 px radius / pill system.

| Library | Grid | Default stroke | Stroke at 20 px (if drawn at 24 or 256) | Fill coverage | Licence | Count (repo, 19 Dec 2026) | Verdict |
| --- | --- | --- | --- | --- | --- | --- | --- |
| **Phosphor** | 256 × 256 | Regular = 16 units (1.5 px @ 24), Bold = 24 units | Regular ≈ 1.25 px; **Bold ≈ 1.88 px** | **All icons** (fill + duotone for every icon) | **MIT** | 1,512 icons × 6 weights = 9,072 SVGs | **Pick.** One family covers line chrome, filled active states and the solid play/pause button. |
| **Lucide** | 24 × 24 | 2 px, round caps/joins, `stroke-width` prop | 1.67 px (2.2 → 1.83 px) | Outline-first; filling works on some shapes manually, not a systematic family | **ISC** | 2,199 icons (README says "1600+") | Best runner-up for pure line consistency and stroke tuning; no true Fill family → play/pause and toggled states would be custom. |
| **Tabler** | 24 × 24 | 2 px (+ `stroke` prop), round | 1.67 px | 5,636 outline + 1,373 filled (partial pairs) | **MIT** | 7,009 icons | Huge, has `player-*` named glyphs; filled coverage partial and quality varies; curate an allowlist. |
| **Remix Icon** | 24 × 24 | Outlines baked into paths (no stroke tuning) | n/a | Line + Fill for most icons | **Caveat:** repo master carries custom "Remix Icon License v1.0" (Jan 2026); npm `remixicon@4.9.1` metadata still says Apache-2.0 | 3,229 SVGs (3,200+ icons) | Good media coverage (incl. built-in `replay-10-line` / `forward-10-line`), but licence ambiguity + baked strokes + softer style → legal review needed; not chosen. |
| **Material Symbols** | 24 dp, variable font axes `opsz` 20–48, `wght` 100–700, `FILL` 0–1, `GRAD` −50…200 | Variable weight axis | Tune with `wght`/`opsz` | FILL 0/1 swaps to solid style per glyph | **Apache-2.0** | 4,304 symbols (Outlined codepoints) | Native `replay_10` / `forward_10`; but Material's round, friendly, Google look and ligature-font delivery clash with a custom dark cinema UI; icon-font FOUT and ligature text in DOM. Not chosen. |
| *Segoe Fluent Icons* (system, context) | PUA glyphs, system font | Fixed | n/a | Some | Windows licence (use only on Windows; fine) | — | Perfect for the native 46 × 32 caption buttons (minimize/maximize/close); not for app controls (PUA glyphs, no fill set, no colour control beyond font colour). |
| *Fluent UI System Icons* (context) | 20/24 | Regular + Filled | — | Regular/Filled pairs | MIT | — | Windows-native MIT alternative; Phosphor chosen for broader weight range (Thin→Fill) and cleaner rounded media glyphs. |

**Phosphor stroke reality check.** Phosphor Bold glyphs are drawn with a 24-unit stroke on the 256 grid (Play Bold outer edge vs inner cut-out is 24 units). At 20 px that is `24 / 256 × 20 = 1.875 px`, essentially the 2 px visual weight of Lucide/Tabler at 24 px and deliberately a touch heavier than a 2 px/24 px stroke shrunk to 20 px (1.67 px). Regular at 20 px is only 1.25 px and reads weak on a dark glass scrim — that is why this spec uses **Bold for line icons**, **Fill for solid states**, and Regular only for ≥ 32 px empty-state art.

### 4.2 Why Phosphor wins for this player

- **Fill is a first-class weight for every icon**, not an afterthought. Play/pause become solid glyphs; bookmark, queue, tracks, volume and repeat toggles can switch outline → fill without mixing families or hand-drawing SVG fills.
- **Consistent rounded geometry** (256 grid, rounded terminals, even counters) matches the 12 px radius, pill sliders and circular play button.
- **Two usable weights at UI sizes**: Bold at 16/20 px for crisp dark-UI lines; Fill at 28 px inside the 64 px accent button. Duotone is available for empty-state illustrations (`accent` at low opacity).
- **Licence and delivery**: MIT (`@phosphor-icons/core`, `@phosphor-icons/react` 2.1.10) — no attribution UI required, tree-shaken per-icon imports, raw SVGs also available if the frontend is vanilla/Svelte/Vue.
- **Trade-off accepted**: no built-in ±10 s glyph. Material Symbols and Remix have `replay_10`/`replay-10-line`; with Phosphor we compose the ±10 s control (below) so the whole bar keeps one stroke language. Phosphor also has far fewer brand logos (good: no clutter) and its icon names are stable.

### 4.3 Icon tokens and rendering rules

```css
:root {
  --icon-sm: 16px;   /* inline meta, tooltip hints, dialog close, queue filters */
  --icon-md: 20px;   /* all 40×40 toolbar / overlay buttons */
  --icon-play: 28px; /* inside 64px play/pause circle */
  --icon-hit: 40px;  /* minimum button box */
}

.icon {
  width: var(--icon-md);
  height: var(--icon-md);
  flex: none;
  color: currentColor;
  display: inline-block;
  vertical-align: middle;
}
```

- **SVG form:** inline `<svg viewBox="0 0 256 256" fill="currentColor" aria-hidden="true" focusable="false">` from Phosphor; colour via CSS `currentColor` (`text`, `muted`, `accent`, `ink` tokens). Never rasterize, never use the Phosphor web font (extra weight, FOUT, ligature quirks).
- **Weights:** `bold` for 16/20 px line icons; `fill` for play/pause and filled toggles; `duotone`/`regular` only for large empty-state/onboarding art (32–64 px); never mix Bold and Fill in the same button pair unless the state semantics change (outline = off, fill = on).
- **Colour:** default `text`; secondary/inactive `muted`; active toggle `accent`; glyph on an accent surface `ink` (never white — see design.md). Disabled: `muted` at 38–45 % opacity. Do not use `accent` for the 20 px line icons in the transport row (play button stays the single filled accent focal point); active panel toggles (Tracks, Playqueue, Bookmark) use `accent` as specified in design.md.
- **Buttons:** 40 × 40 px hit box, 50 % radius (circle) or 8 px when grouped in a row; hover background `hover`; no drop shadows or glows; pressed scale 0.96; focus-visible 2 px `accent` ring with 2 px `background` gap.
- **Optical alignment:** centre glyphs in the 40 px box; nudge only the Play triangle **+1.5 px right** (visual centre of a triangle sits left of its bounding box). Pause, skip, volume, camera and fullscreen sit geometrically centred. Keep the 2 px caption-button glyphs visually thinner (see below).
- **Motion:** icon swap (play ↔ pause) = 120 ms opacity crossfade, no rotation/morph; hover/pressed colours 120 ms; respect `prefers-reduced-motion` (instant swaps). Buffering may use `circle-notch` Bold 24 px spinning at 0.9 s linear over the play button only while the engine reports seeking/stalling.
- **Caption buttons are the exception:** window minimize / maximize-restore / close use native Windows caption controls or Segoe Fluent Icons / 1 px SVG lines at 10 px inside 46 × 32 px hit boxes, so the titlebar matches Windows 11 (Snap Layouts on maximize hover). Do not use Phosphor Bold 16 px there — it reads too heavy.

### 4.4 Control-by-control icon map (Phosphor names verified in `phosphor-icons/core`)

| Control | Phosphor icon + weight | Size | Colour / state | Notes |
| --- | --- | --- | --- | --- |
| **Play** (shown while paused/stopped) | `play` **Fill** | 28 px | `ink` on 64 px `accent` circle | Nudge +1.5 px right; hover circle 68 px; pressed scale 0.96; `aria-label="Play"` / «Відтворити». |
| **Pause** (shown while playing) | `pause` **Fill** | 28 px | `ink` on 64 px `accent` circle | Same optical box as Play; 120 ms crossfade swap on click/Space/K; `aria-label="Pause"` / «Пауза». |
| **Skip back 10 s** | `arrow-counter-clockwise` **Bold** + "10" numeral (9 px / 600, tabular) | 20 px | `text`; disabled `muted` 40 % at position 0 | Custom composite: centre "10" in the loop with the same 24-unit stroke; tooltip "Back 10 s" / «Назад на 10 с»; click/keyboard seeks −10 s clamped at 0. |
| **Previous** | `skip-back` **Bold** | 20 px | `text`; disabled `muted` 38 % if queue has 1 item | `aria-label="Previous"` / «Попередній». |
| **Next** | `skip-forward` **Bold** | 20 px | `text`; same disabled rule | `aria-label="Next"` / «Наступний». |
| **Skip forward 10 s** | `arrow-clockwise` **Bold** + "10" numeral (9 px / 600) | 20 px | `text` | Mirror of skip back; clamped at duration. |
| **Volume** | `speaker-high` **Bold** (0 < vol ≤ 100); `speaker-low` **Bold** (low); `speaker-slash` **Bold** (muted/0) | 20 px | `text`; muted state keeps `text` and shows the slash | Above 100 % add a 10 px `plus` Bold badge at bottom-right (or superscript "+"); click icon toggles mute (`M`); wheel over icon/slider ±5 % clamps 0–200 %; OSD pill top-right "Volume: 125 %" / «Гучність: 125 %» for 1.2 s. Slider fill stays white (`text`), not `accent`. |
| **Snapshot** | `camera` **Bold** | 20 px | `text` | Still-camera with lens — **not** `video-camera` (reads Record) and not `camera-rotate`; press flashes `camera-fill` for 100 ms and shows toast "Frame saved" / «Знімок збережено» (or "Copied" / «Скопійовано»). Tooltip "Snapshot" / «Знімок». |
| **Fullscreen enter** | `corners-out` **Bold** | 20 px | `text` | Four outward corners match Windows fullscreen convention (`arrows-out` reads "expand"); `aria-label="Fullscreen"` / «На весь екран». |
| **Fullscreen exit** | `corners-in` **Bold** | 20 px | `text` | Same button swaps glyph with 120 ms crossfade; `Esc` exits and restores the exact prior windowed bounds. |
| Back (top bar) | `arrow-left` **Bold** | 20 px | `text` | 40 × 40 button; returns to Home restoring scroll/tab/focus. |
| Tracks drawer toggle | `sliders-horizontal` **Bold** | 20 px | `accent` when open, else `text` | Same icon closes the drawer; `aria-expanded`. |
| Playqueue drawer toggle | `queue` **Bold** | 20 px | `accent` when open, else `text` | `aria-expanded`. |
| Bookmark toggle | `bookmark-simple` **Bold** idle → **Fill** active | 20 px | `accent` when active | Bookmarks appear as 10 px diamonds on the seekbar; tooltip "Bookmark (B)" / «Закладка (B)». |
| Speed pill | Text `1×` + `caret-down` **Bold** | 12 px caret | `text`; `accent` when ≠ 1× | 32 px tall pill, `min-width: 48px`; presets menu with `check` Bold 16 px on current value. |
| More / row overflow | `dots-three-vertical` **Bold** (rows: `dots-three` **Bold**) | 20 px (16 px in rows) | `text` | Always visible in list rows; context menu opens inside the window, anchored (design.md). |
| Shuffle / Repeat / Repeat one | `shuffle`, `repeat`, `repeat-once` **Bold** | 20 px | `accent` when active | Queue header controls. |
| Picture-in-picture | `picture-in-picture` **Bold** | 20 px | `text` | Where PiP button is exposed (context menu / mini player). |
| Search (queue filter, optional) | `magnifying-glass` **Bold** | 20 px | `muted` placeholder, `text` when filled | Inside 8 px-radius input. |
| Open File / Open Folder CTAs | `file-plus` **Bold** / `folder-open` **Bold** | 20 px | `text` on secondary button; `ink` on `accent` primary | Home quick actions. |
| Check / selected track | `check` **Bold** | 16 px | `ink` inside filled `accent` chip; `accent` standalone | Tracks panel check mark; check appears only on the active row. |
| Clear / close / dismiss | `x` **Bold** | 16 px (toasts, chips, search) / 20 px (dialog) | `text` / `muted` | Also "Clear Continue Watching" text button with `trash` **Bold** 16 px. |
| Settings / Info / Delete | `gear-six`, `info`, `trash` **Bold** | 20 px | `text`; delete hover → semantic red | Settings dialog, Media information, Delete-from-system confirmation. |
| Warning / empty state | `warning-circle`, `film-slate` **Duotone** or **Regular** | 32–48 px | `muted` / `accent` at 20–30 % for art | Only large illustration moments; never in controls. |

### 4.5 The ±10 s composite (only custom glyph)

Phosphor lacks a 10-second circular arrow; Material Symbols has `replay_10`/`forward_10` and Remix has `replay-10-line`/`forward-10-line`, but importing one icon from another family breaks stroke consistency. Build the glyph as a small local component:

```html
<!-- skip back 10 s: Phosphor Bold arrow (20px) + tabular 600 numeral -->
<span class="icon-skip10" aria-hidden="true">
  <svg viewBox="0 0 256 256" width="20" height="20" fill="currentColor">
    <!-- copy of Phosphor assets/bold/arrow-counter-clockwise-bold.svg -->
  </svg>
  <span class="icon-skip10__num">10</span>
</span>
```

```css
.icon-skip10 { position: relative; display: inline-grid; place-items: center; width: 20px; height: 20px; }
.icon-skip10__num {
  position: absolute; inset: 0; display: grid; place-items: center;
  font: 600 9px/1 var(--font-numeric); font-variant-numeric: tabular-nums;
  transform: translateY(0.5px);        /* optical centre of the arrow loop */
  pointer-events: none;
}
```

- Forward uses `arrow-clockwise-bold.svg`; both arrows have an open centre large enough for a 9 px two-digit numeral at 20 px.
- If legibility of "10" fails at 20 px on 125 % scaling (test first), fall back to 24 px glyphs in the 40 px buttons or use `rewind` / `fast-forward` with the same wording in tooltips; do not mix in Material's `replay_10`.
- When disabled (position 0 / at end), dim the whole composite to 40 % `muted`.

### 4.6 Accessibility and implementation

- Every icon-only button gets a localized `aria-label` (Play/Відтворити, Pause/Пауза, Previous/Попередній, Next/Наступний, Back 10 s/Назад на 10 с, Forward 10 s/Вперед на 10 с, Volume/Гучність, Mute/Вимкнути звук, Snapshot/Знімок, Fullscreen/На весь екран, Exit fullscreen/Вийти з повноекранного режиму) and `aria-pressed` / `aria-expanded` on toggles. SVGs are `aria-hidden="true" focusable="false"`.
- Toggle state must not rely on colour alone: pair `accent` with the Fill weight (bookmark) or `aria-pressed` + pressed background (drawer buttons) and a stateful tooltip.
- Non-text contrast: `text` and `muted` on `background` / `surface` / `elevated` already exceed 4.5 : 1 in all five palettes (design.md). Do not dim icons below `muted` except disabled; hover background `hover` is a container cue, not the only affordance.
- Tooltips: 12 / 16 400, 8 px radius, appear on hover after ~400 ms and on keyboard focus; include shortcut in the tooltip where one exists (`Play (Space)` / «Відтворити (Пробіл)»).
- Import style (React): `import { Play, Pause, SkipBack } from "@phosphor-icons/react";` with `weight="fill"` / `weight="bold"` and `size={20}`; Phosphor supports tree-shaking, so only used icons ship. For a non-React frontend, copy only the needed `@phosphor-icons/core` SVGs or use the framework package. Attribution is not required under MIT, but list Phosphor in About → Open-source licences as good practice.

---

## 5. Risks and Verification Checklist

| Risk | Check / mitigation |
| --- | --- |
| Transparent WebView2 renders text with grayscale AA | Screenshot the real player over bright/dark video at 100 / 125 / 150 %; confirm 12 px metadata is legible on scrims, title 600 is crisp. |
| Segoe UI Variable family names differ across Win11 builds | Test `"Segoe UI Variable Text"` / `"Segoe UI Variable Display"` in WebView2 on current Win11; verify fallback to Inter/Segoe on Win10. |
| Inter fallback metrics differ from Segoe | Check title clamp, queue rows, speed pill, timestamps and Home cards with `[data-ui-font="inter"]`; layout must not depend on fixed text widths except timestamps. |
| Ukrainian glyphs / apostrophe missing or ugly in a candidate face | Run the §3.7 QA strings in every candidate before adoption; reject if any glyph falls back. |
| Timestamp width jitter | Test elapsed/total/remaining/1 h+ formats; assert `min-width: 68px`, `tabular-nums`, right alignment of total/remaining; never allow negative remaining. |
| ±10 s composite cramped at 20 px | Inspect at 100 / 125 / 150 %; if needed use 24 px glyph inside 40 px box or switch to rewind/fast-forward metaphor with explicit tooltip. |
| Phosphor version drift | Pin `@phosphor-icons/react` 2.1.10 (or vendor the used SVGs) and keep a `licenses/phosphor-LICENSE.txt`. |
| Remix licence ambiguity | If Remix is ever reconsidered, resolve repo "Remix Icon License v1.0" (Jan 2026) vs npm 4.9.1 Apache-2.0 metadata with legal before shipping any Remix file. |
| Font licence notices missing | Installer `licenses/` must contain Inter `OFL.txt` + copyright; About dialog lists all fonts and Phosphor; if e-Ukraine/Fixel are later bundled, add their OFL/CC BY notices. |

---

## 6. Sources

**Typography**

- Microsoft Learn — Typography in Windows (Segoe UI Variable, `wght` 100–700, automatic `opsz` 8–36 pt, named weights, Latin/Greek/Cyrillic): https://learn.microsoft.com/en-us/windows/apps/design/style/typography
- Microsoft Learn — Segoe UI font family (languages incl. Cyrillic, code page 1251, "Download N/A — exclusively included with Windows"): https://learn.microsoft.com/en-us/typography/font-list/segoe-ui
- Inter — official site (languages incl. Ukrainian, axes `wght` 100–900 / `opsz` 14–32, OpenType `tnum`, OFL): https://rsms.me/inter/ and https://github.com/rsms/inter
- Inter — Fontsource licence and axis details: https://fontsource.org/fonts/inter/about
- Inter — npm package `@fontsource-variable/inter` 5.3.2 (OFL-1.1): https://www.npmjs.com/package/@fontsource-variable/inter
- Geist — official font page (Sans 9 weights, 652 glyphs, 39 Cyrillic languages; Mono 669 glyphs, 40 Cyrillic languages; OFL 1.1): https://vercel.com/font ; licence: https://github.com/vercel/geist-font/blob/main/LICENSE.txt
- Onest — official site (Ukrainian among 7 languages, SIL OFL): https://onest.md/en ; Google Fonts metadata (`wght` 100–900, cyrillic/cyrillic-ext subsets, OFL, designers): https://github.com/google/fonts/tree/main/ofl/onest
- Onest — Google Fonts repository: https://github.com/simpals/onest
- Manrope — Google Fonts metadata (`wght` 200–800, cyrillic/cyrillic-ext, OFL, designer Mikhail Sharanda): https://github.com/google/fonts/tree/main/ofl/manrope ; specimen: https://fonts.google.com/specimen/Manrope
- Fixel — official MacPaw site (Text/Display, 9 weights, variable, Ukrainian layout/alternates): https://fixel.macpaw.com/ ; repo and OFL: https://github.com/MacPaw/Fixel (copyright MacPaw Way Ltd.)
- e-Ukraine — Ministry of Digital Transformation of Ukraine official page (downloads, typography rules, page licence CC BY 4.0): https://thedigital.gov.ua/fonts
- e-Ukraine — Wikipedia summary (designer Dmytro Rastvortsev, Fedoriv, 2019, CC BY 4.0): https://en.wikipedia.org/wiki/E-Ukraine
- Google Fonts CSS API subset checks (run 19 Dec 2026 for Inter, Geist, Manrope, Onest, Golos Text, JetBrains Mono, IBM Plex Sans, Noto Sans, Source Sans 3, Rubik, DM Sans, Plus Jakarta Sans): https://fonts.googleapis.com/css2

**Icons**

- Phosphor Icons — core repo (MIT, 6 weights, 256 viewBox, 1,512 icons × 6 = 9,072 SVGs): https://github.com/phosphor-icons/core ; React package: https://github.com/phosphor-icons/react (`@phosphor-icons/react` 2.1.10, MIT) ; site: https://phosphoricons.com
- Phosphor assets used in the map (verified raw files): `assets/fill/play-fill.svg`, `assets/fill/pause-fill.svg`, `assets/bold/{skip-back,skip-forward,arrow-counter-clockwise,arrow-clockwise,speaker-high,speaker-low,speaker-slash,camera,corners-out,corners-in}.svg`, etc. — https://github.com/phosphor-icons/core/tree/main/assets
- Lucide — repo (ISC, 2,199 SVG icons at check): https://github.com/lucide-icons/lucide ; site/guide: https://lucide.dev ; licence: https://lucide.dev/license
- Tabler Icons — repo (MIT, 24×24 grid, 2 px stroke; 5,636 outline + 1,373 filled): https://github.com/tabler/tabler-icons ; site: https://tabler.io/icons
- Remix Icon — repo (3,229 SVGs, 24×24 line + fill): https://github.com/Remix-Design/RemixIcon ; current repo licence "Remix Icon License v1.0" (Jan 2026): https://github.com/Remix-Design/RemixIcon/blob/master/License ; npm metadata (4.9.1, Apache-2.0): https://www.npmjs.com/package/remixicon
- Material Symbols — Google Fonts variable axes (opsz 20–48, wght 100–700, FILL 0–1, GRAD −50…200): https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined ; codepoints list (4,304 symbols): https://github.com/google/material-design-icons/blob/master/variablefont ; repo (Apache-2.0): https://github.com/google/material-design-icons
- Segoe Fluent Icons — Microsoft Learn: https://learn.microsoft.com/en-us/windows/apps/design/style/segoe-fluent-icons-font
- Fluent UI System Icons (MIT, context): https://github.com/microsoft/fluentui-system-icons
