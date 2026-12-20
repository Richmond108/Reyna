# Settings Backgrounds: Flat, Gradient, or Ambient Glow?

**Project:** Windows media player (working title) · `E:\MediaPlayer`  
**Date:** 2026-12-19  
**Brief:** Should a neutral-black desktop settings window use a black gradient or faint ambient glow behind content, or stay flat? Review Fluent 2, Material 3, Apple HIG, Linear, Arc, Raycast, Windows Settings, VS Code, Discord, Obsidian and modern 2024–2026 dark UIs; give a verdict for Settings vs the Player; propose three concrete backgrounds for our neutral Settings in the Ion Prism accents (`#A78BFF`, `#5FCCFF`): flat `#060607`, subtle vertical gradient, faint radial glow.  
**Companions:** [color.md](color.md) (Ion Prism tokens, gradient / glow / glass guardrails) · [ui-principles.md](ui-principles.md) (A7, A12, A13, M4, M20) · mockups `docs/designs/src/settings-neutral-b.html` and `settings-b-*.html` (Neutral B + Ion Prism accents).  
**Method:** All contrast ratios use the WCAG 2.x relative-luminance formula on sRGB values, computed from the hex tokens and rounded to two decimals. Gradients were sampled across their full path; the glow was sampled across a 980 × 636 px content pane. The “worst case” is the highest-luminance pixel on which text could sit. Thresholds: **4.5:1** normal text, **3:1** large text / UI components; **AAA** is **7:1**.  
**Tags:** `[D]` official docs · `[S]` shipped source/token file · `[E]` third-party measurement or token extraction · `[R]` recommendation in this document. Closed-source product values can change by build and platform; they are dated 2026-12-19.

---

## 0. Verdict

### Ship flat `#060607` (Option A) for Neutral Settings

**Settings stays flat. No background gradient, no ambient glow, no blur, no animated color.** The window is a utility surface: it should read as calm, neutral chrome that lets toggles, cards, labels, focus rings and status colors do all the talking. The Ion Prism energy belongs in the small logo mark, the selected-state accents and the preview artwork inside cards, not in the wallpaper behind them.

- **Settings = flat `#060607`.** Use the neutral surface ladder (`#060607 → #0F0F11 → #18181B → #202024`) and hairlines (`#2A2A2F`, `#33333A`) for hierarchy. This is the platform norm and the product norm across every settings window reviewed below.
- **Player = expressive through controls, flat behind content.** The Player is where Ion Prism's gradient and glow are allowed — on the Play button / primary CTA, progress fill and selected states — but even there the background stays pure `#000` stage + neutral scrims + opaque panels. No ambient color spill behind video or behind the whole window (already required by [color.md](color.md) §5–§6 and [ui-principles.md](ui-principles.md) A7).
- **Contrast is not what rules out gradient or glow at the proposed strengths.** All three options pass AA for every tested text token and AAA for `text` and `muted`. The real costs are **attention, accent semantics, gradient banding and brand consistency**. Raising opacity until the effect is obvious is what starts breaking AAA contrast and the “neutral” promise.
- **If a non-flat option is forced:** Option B (top-lit vertical gradient) is the ceiling. Option C (dual radial Ion Prism glow) is **prototype/demo only** and should not ship as the default Settings background.
- **Canon check:** Options B and C need an explicit exception to [color.md](color.md) §5.1 (“No gradients on … page backgrounds”) and §6.1 (“page backgrounds — No ambient glows”). Option A complies with the existing canon without changes.

| Rank | Option | One-line verdict |
| --- | --- | --- |
| **1** | **A — Flat `#060607`** | **Ship it.** Quiet, native to the product, highest contrast headroom, zero banding, zero distraction. |
| 2 | B — Subtle vertical gradient (`#100E16 → #0A090D → #060607`) | Acceptable only as a last-resort “lit from above” compromise; keep it static and dithered; 6% peak violet is the ceiling. |
| 3 | C — Faint dual radial glow (`#A78BFF` 12% / `#5FCCFF` 7%) | Pretty, but reads as a launcher / marketing hero, competes with accent-as-state and can band. Prototype only; not default. |

---

## 1. What the platforms actually specify

| Source | What it says | What it means for the Settings background |
| --- | --- | --- |
| **Fluent 2 / Windows** `[D]` | **Solid** is the most common material, using color and elevation to separate regions. **Mica** is an opaque material subtly tinted by the desktop wallpaper on long-lived windows (apps and settings), neutral when inactive, with solid fallback `#202020` in dark mode. **Acrylic** is for transient, light-dismiss surfaces such as flyouts and menus; Microsoft explicitly says don't put acrylic on large app background surfaces and don't place accent-colored text over it. Fluent's color guidance says to use neutral colors and surface hierarchy, use shared/brand colors sparingly, and avoid brand colors on large surfaces because they dilute hierarchy. `[D]` | Settings base is a **solid neutral or OS-managed Mica** — never an in-app decorative gradient/glow. Any wallpaper tint in Windows Settings is Mica doing system personalization, not the Settings app painting a wash. Our flat `#060607` is the equivalent of a deliberate solid fallback. |
| **Material 3** `[D]` | M3 replaced elevation-tinted overlays with **tone-based surface roles**: `surface` plus `surface-container-lowest/low/…/highest/high`, each a flat tonal fill. Default baseline dark uses dark grey rather than pure black (`#141218` background/surface; containers step from `#0F0D13` and `#1D1B20` up to `#36343B`), and dark themes reserve saturated color for limited accents. `[D]` | Hierarchy comes from a **flat tonal ladder**, not from lighting the page. Our `#060607 → #0F0F11 → #18181B → #202024` is exactly this model. |
| **Apple HIG** `[D]` | Dark Mode uses **base and elevated background colors** to create depth (base dimmer, elevated brighter). Materials belong to a **functional layer** for controls and navigation: “Don't use Liquid Glass in the content layer”; use standard materials for app backgrounds. On macOS, graphite accent “desktop tinting” pulls color from the desktop picture into window backgrounds — a system-level effect, not a custom gradient. | Settings is content-layer UI: use the flat base/elevated background roles. Decorative glow is not part of any HIG settings pattern. |

**Platform takeaway:** all three systems express hierarchy in settings through **flat tonal steps, hairlines and semantic text/state colors**. Where a tint exists it comes from the OS material (Mica / desktop tinting), not from a gradient applied by the app.

---

## 2. What the products actually ship

| Product / version | Base and surfaces | Background treatment | Takeaway |
| --- | --- | --- | --- |
| **Linear** (2024 “New UI”; dark values measured Nov 2026) `[E]` | `#08090A` page → `#0F1011` panel → `#141516` level 2 → `#191A1B` level 3; borders `#23252A` / `#34343A`; indigo accent `#5E6AD2` / `#7170FF` | Flat near-black surfaces with hairline borders and tiny lightness steps. Soft radial glows (`radial-gradient(50% 50% at 50% 0%, rgba(94,106,210,.15), transparent)`) appear in **marketing heroes / product imagery**, not behind settings rows. Settings uses a persistent flat sidebar with compact inline controls. | Brand-forward productivity app still keeps Settings flat and uses accent only for state. |
| **Arc** (Settings measured in Arc 1.172.2, Nov 2026) `[E]` | Browser Space window can be a full-window gradient over material (e.g. dark Space `#3b2941 → #352d41 → #161728`). The separate Settings window is a flat dark tinted panel: window/toolbar ≈ `#1F1E35`, cards ≈ `#222138`, borders ≈ `#38374C`, buttons ≈ `#2D2C42`, selected rows ≈ `#202643` | **Space themes** are the scenery; they may be gradients because they brand the browsing canvas. The **Settings window is flat** — fixed-size cards, hairlines, accent only on the chosen tab/controls. | Even the most gradient-native desktop app separates “expressive canvas” from “flat settings”. |
| **Raycast** (v2 Settings; Themes 2026) `[D]` `[E]` | Default dark near-black `#07080A`, surface `#101111`, hairline `#1A1B1D`; text white / `#9C9C9D` | Theme Studio lets Pro users set the app background to a solid **or gradient**; that is an opt-in custom theme. Default theme and the redesigned flat Settings list stay near-black and quiet. | Gradient is a customization feature, not the default Settings treatment. |
| **Windows Settings** (Windows 11) `[D]` | Base Mica wallpaper tint; content layer picks it up through `LayerFillColorDefault` (`#4C3A3A3A` dark). Solid fallback base `#202020`; secondary `#1C1C1C`; tertiary `#282828` | Mica samples the desktop once and falls back to flat `#202020` when transparency is off, Battery Saver is on, over RDP, on low-end GPUs, in high contrast, or when the window is inactive. The Settings app does not paint its own glow or gradient. | The only “atmosphere” is OS-level wallpaper tint with a flat neutral fallback. It is not a template for an in-app CSS wash. |
| **VS Code** (Dark 2026 default since 1.113, Mar 2026; Dark Modern before) `[S]` | Dark 2026: editor `#121314`, sidebar / activity bar / title bar / panel / status bar `#191A1B`, widgets/menus `#202122`, borders `#2A2B2C`. Prior Dark Modern: editor `#1F1F1F`, sidebar `#181818`. | Flat color tokens per region; the Settings editor is just another editor tab on the flat editor background. No gradient or glow. | A dense, long-dwell text tool uses a tiny neutral ramp (`#121314`–`#202122`) and nothing else. |
| **Discord** (default “Ash” dark; 2026 appearance docs) `[D]` `[E]` | Chat `#313338`, sidebar `#2B2D31`, server rail `#1E1F22`, composer `#383A40`; borders around `#3F4147` | Default Settings is flat dark panels with flat rows. Gradient themes exist as an **opt-in Nitro customization** (up to five colors plus direction); default dark stays flat cool-grey. | Even a colorful consumer brand keeps default Settings flat and makes gradients a user choice. |
| **Obsidian** (default dark) `[D]` `[E]` | Flat charcoal base `#1c1c1c` per current docs (some published palettes use `#1e1e1e`); surface steps `#282828`, `#2e2e2e`, `#333333` | Settings is a flat modal made from theme surface tokens; no core gradient or glow. Community themes/snippets may add one, but that is user opt-in. | Text-heavy knowledge tools default to flat charcoal. |
| **2024–2026 dark-UI peers** `[S]` | GitHub Primer dark `bgColor-default #0D1117`; shadcn/ui zinc dark background/card `#09090B` with `#27272A` borders; Vercel Geist dark background `#0A0A0A` | Flat semantic token ladders, hairline borders, monochrome surfaces; color only for status/links/primary actions. No ambient glow. | `#060607` sits at the very dark end of the current flat-dark cluster (`#060607`–`#313338`), not outside it. |

### What the review shows

1. **None of the reviewed settings windows paints an in-app gradient or ambient glow behind settings content by default.** Every default is flat: solid charcoals, hairlines and tonal steps.
2. **Gradients and glows live in experience layers** — Arc's browser Space, Raycast's optional custom theme, Discord's Nitro theme, Linear's marketing hero, YouTube's ambient mode. Utility Settings stays quiet.
3. **Windows Settings' subtle variation is OS Mica**, not a design to copy with CSS; its own fallback is flat `#202020`.
4. **Brand is carried by the accent in controls and states**, not by wall paint: Linear indigo, Arc's selected row, Raycast's action, VS Code's blue focus/active border, Discord's Blurple on actions. This matches [color.md](color.md) §8.2 (“chroma is a spotlight, not wall paint”).
5. **Our `#060607` is already the right neutral base.** It is nearly achromatic (`6, 6, 7`), darker than Linear (`#08090A`), Raycast (`#07080A`), shadcn zinc (`#09090B`), VS Code Dark 2026 (`#121314`) and Material 3 (`#141218`), while still avoiding pure `#000` for app chrome (pure black is reserved for the video stage).

---

## 3. Verdict: Settings vs Player

| Surface | Job | Background | Gradient / glow allowance | Why |
| --- | --- | --- | --- | --- |
| **Settings** | Read, compare and change preferences; repeated short visits and occasional long scans | **Flat `#060607`** canvas + `#0F0F11` / `#18181B` opaque cards, hairlines | **None ambient.** Accent only on active/selected/focus/state elements; the 26 px logo mark may keep the Ion Prism gradient. | Dense text and many small state cues; accent must mean “selected / on / focused”. Any large violet/azure wash competes with those cues, adds visual noise behind headings, and risks banding on near-black. |
| **Player** | Watch video and control playback; one primary action | **Pure `#000` stage**; neutral black scrims over video; neutral glass only for chrome over moving video; opaque panels outside video | **Yes — functionally and locally.** Ion Prism gradient + glow on the Play button / primary CTA; progress gradient; selected-state halo; progress thumb glow. **No** ambient glow behind the video, behind the whole window or on cards/rows at rest. | The Player is the experience surface with a single hero action and video-supplied color. Gradient + glow reinforce where to act and what is playing. An ambient backdrop would compete with the video, which is the interface ([ui-principles.md](ui-principles.md) M8, A7). |

**One-line rule:** *Settings earns calm; the Player earns glow — and only on the controls that carry the action.*

This also resolves the apparent tension between the two existing docs: [color.md](color.md) permits the play gradient, the primary CTA and restrained functional glow; [ui-principles.md](ui-principles.md) A7 forbids decorative accent, ambient glow and glass in panels. Settings receives neither gradient nor glow; the Player receives only the approved functional recipes.

---

## 4. Neutral Settings baseline and scope

**Palette:** “Pure Neutral B + Ion Prism accents” from `settings-neutral-b.html`. Do not confuse this neutral canvas (`#060607`) with the tinted **Ion Prism theme** canvas (`#070613` in [color.md](color.md)); the accent pair (`#A78BFF`, `#5FCCFF`) is shared.

| Role | Token | Value | Notes |
| --- | --- | --- | --- |
| Canvas / window base | `--bg` | `#060607` | Opaque; the surface the three options below replace/extend. |
| Sidebar, cards, wells | `--surface` | `#0F0F11` | Opaque; cards stay opaque under every option. |
| Selected / elevated card | `--elevated` | `#18181B` | Selected state also changes border and shows a check/label. |
| Hover | `--hover` | `#202024` | Row/card hover; never a background behind the seek rail. |
| Hairlines | `--hair`, `--hair-el` | `#2A2A2F`, `#33333A` | Grouping only; not a state indicator by itself. |
| Primary text | `--text` | `#F5F5F7` | Off-white, not pure white. |
| Secondary text | `--muted` | `#A9A9B4` | Hints, descriptions, footer status. |
| Accent / accent 2 | `--accent`, `--accent2` | `#A78BFF`, `#5FCCFF` | Functional highlight / secondary highlight; not body copy or large decorative areas. |
| Danger / success | `--danger`, `--success` | `#FF587A`, `#5FE07A` | Always with icon + label. |
| Track / ink | `--track`, `--ink` | `#6863AB`, `#060607` | Ink is the dark glyph/label on bright accent fills. |

**Apply the options to the content pane only** (the `.pane` region in the Neutral B mockup: 980 × 636 px inside the 1216 × 688 px window). Keep the sidebar opaque `#0F0F11` with its right hairline, keep cards and inputs opaque `#0F0F11` / `#18181B`, and never place text, toggles or gradients on top of a glow. If a build keeps the current mockup's `.window` at `#18181B`, then the neutral-black window is not in use yet: **stay flat at `#18181B`** rather than adding a wash to it. If the window is re-based to `#060607` (the options below), cards at `#0F0F11` sit one tonal step above the canvas.

| Surface | Hex | `text` | `muted` | `accent` | `accent2` | `danger` | `success` |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Canvas (flat) | `#060607` | 18.60 | 8.70 | 7.50 | 11.16 | 6.68 | 11.99 |
| Card / sidebar | `#0F0F11` | 17.59 | 8.23 | 7.09 | 10.55 | 6.32 | 11.33 |
| Selected / elevated | `#18181B` | 16.27 | 7.61 | 6.56 | 9.76 | 5.85 | 10.49 |
| Hover | `#202024` | 14.91 | 6.97 | 6.01 | 8.94 | 5.36 | 9.61 |

- `text` clears AAA everywhere; `muted` clears AAA on canvas, sidebar, cards and elevated cards (its weakest tested pairing is 7.61:1 on `#18181B`). `accent`, `accent2`, `danger` and `success` clear AA on every opaque surface.
- `ink #060607` on `accent #A78BFF` is **7.50:1**; on `accent2 #5FCCFF` is **11.16:1**; `track #6863AB` on `#060607` is **3.82:1**, on `#0F0F11` **3.61:1**, on `#18181B` **3.34:1** (≥3:1 everywhere approved).
- **Flat-black separation caution:** on `#060607`, a `#0F0F11` card differs by only **1.06:1** and the `#2A2A2F` hairline by **1.42:1**. That is normal for dark grouping, but it means selected/hover/error states must never rely on the hairline or tonal step alone: keep the accent border **plus** check mark/badge/label/icon, and keep the 2 px `accent` focus ring with 2 px offset.

---

## 5. Three concrete background options

### Option A — Flat `#060607` (Recommended · Ship)

```css
/* Neutral Settings canvas — flat, opaque, no image layers */
.settings-pane {
  background-color: #060607;   /* 100% opaque */
  background-image: none;
}
.settings-sidebar {
  background-color: #0F0F11;
  border-right: 1px solid #2A2A2F;
}
.settings-card {
  background-color: #0F0F11;
  border: 1px solid #2A2A2F;
}
.settings-card[aria-selected="true"] {
  background-color: #18181B;
  border-color: #A78BFF;       /* plus check badge / "Selected" label */
}
```

- **Recipe:** `#060607` at 100% opacity; no gradient, no rgba tint, no noise, no blur, no shadow glow on the canvas.
- **Contrast:** `text` 18.60:1, `muted` 8.70:1, `accent` 7.50:1, `accent2` 11.16:1, `danger` 6.68:1, `success` 11.99:1 on the canvas; cards sit at `#0F0F11` / `#18181B` with the values above.
- **Why it wins:** it is the calmest surface for dense settings rows; it matches Linear / Raycast / VS Code / Obsidian and the solid-fallback behavior of Windows Settings; it gives the highest contrast headroom of any option; it has zero banding risk; and it never competes with Ion Prism accents for attention. Color still appears where it carries meaning: the logo mark, selected borders/checks, switches, focus rings, semantic statuses and the preview art inside Appearance/Controls cards.
- **Cautions:** because the card fill is only 1.06:1 above the canvas, the 1 px hairline, spacing and typography carry grouping. Check that the pane and cards still separate at 125–150% scaling and on low-brightness displays; if grouping feels weak, lift the hairline slightly (for example `#33333A`) rather than adding a gradient. Never use the hairline alone for selection/hover/error.

### Option B — Subtle vertical gradient (Conditional ceiling)

```css
/* Top-lit neutral: a whisper of Ion Prism violet at the top, solid #060607 by 70% */
.settings-pane {
  background-color: #060607;
  background-image: linear-gradient(
    180deg,
    #100E16 0%,     /* #A78BFF at 6% over #060607 */
    #0A090D 34%,    /* #A78BFF at 2.5% over #060607 */
    #060607 70%,
    #060607 100%
  );
  background-repeat: no-repeat;
}
```

- **Hex and opacity:** 100% opaque stops. `#100E16` = 6% `#A78BFF` over `#060607`; `#0A090D` = 2.5% over `#060607`; `#060607` from 70% down. Equivalent overlay construction: `#060607` base + `linear-gradient(180deg, rgb(167 139 255 / .06) 0%, rgb(167 139 255 / .025) 34%, rgb(167 139 255 / 0) 70%)`.
- **Contrast (worst case at the top, `#100E16`):** `text` 17.59:1, `muted` 8.23:1, `accent` 7.10:1, `accent2` 10.55:1, `danger` 6.32:1, `success` 11.34:1. At 34% (`#0A090D`): `text` 18.23, `muted` 8.53, `accent` 7.36. Bottom is flat `#060607`.
- **When to use:** only if design review insists that the window needs a subtle “lit from above” feel to belong to Ion Prism. It is the least distracting non-flat option because it is achromatic-to-the-eye, static and confined to the top ~2/3 of the pane; cards remain opaque and cover it.
- **Cautions:**
  - **Banding is the main risk.** From `#100E16` to `#060607` only 10 red, 8 green and 15 blue 8-bit levels are available across ~445 px (70% of 636 px), so a single channel step spans roughly 30–55 px. Near black, each code step is a large relative luminance jump; 6-bit + FRC laptop panels and OLED near-black handling can turn this into visible horizontal stripes.
  - If used, add a **static** monochrome dither/grain overlay at ~2–4% opacity (or SVG `feTurbulence` background at low opacity) and inspect at 100%, 125% and 150% scaling and on a low-brightness display. Never animate the grain.
  - Do **not** increase the top tint to make it “more visible”; 6% violet is already the ceiling. If someone asks for 10–14% violet at the top, switch the conversation to Option C and treat it as decoration, not neutral chrome.
  - No azure in this option, no sidebar tint, no gradient on cards or controls. Flatten to `#060607` under `forced-colors` and `prefers-contrast: more`.

### Option C — Faint radial glow (Prototype only · Not default)

```css
/* Ion Prism aura anchored to the top edge of the content pane; static only */
.settings-pane {
  background-color: #060607;
  background-image:
    radial-gradient(46% 38% at 18% 0%,
      rgb(167 139 255 / .12) 0%,
      rgb(167 139 255 / .035) 48%,
      rgb(167 139 255 / 0) 74%),
    radial-gradient(40% 32% at 86% 0%,
      rgb(95 204 255 / .07) 0%,
      rgb(95 204 255 / .02) 50%,
      rgb(95 204 255 / 0) 74%);
  background-repeat: no-repeat;
}
```

- **Hex and opacity:** base `#060607` at 100%. Violet `#A78BFF` radial centered at 18% width / 0% height on the pane: `.12 → .035 → 0` at gradient radii 0% / 48% / 74%. Azure `#5FCCFF` radial centered at 86% width / 0% height: `.07 → .02 → 0` at 0% / 50% / 74%. Peak composites: violet `#191625`, azure `#0C1418`.
- **Coverage:** only about 17% of the pane has any layer above 1% alpha; below roughly the top third the pane is pure `#060607`. At the H1 start (pane-local x ≈ 32, y ≈ 30) the effective violet alpha is only ≈ 0.06, so the composite there is `#100E16`.
- **Contrast:** overall worst pixel is `#191625` (violet peak): `text` 16.31:1, `muted` 7.63:1, `accent` 6.58:1, `accent2` 9.78:1, `danger` 5.86:1, `success` 10.51:1. Azure peak `#0C1418`: `text` 17.08:1, `muted` 7.99:1, `accent` 6.89:1, `accent2` 10.25:1, `danger` 6.14:1. All pass AA; `text` and `muted` still clear AAA at the peak.
- **When to use:** never as the shipped default. Suitable only for a concept screen, launch/marketing image, opt-in “expressive” experiment, or a prototype to prove that the neutral Settings direction is too plain. If shipped at all, gate it behind an explicit appearance choice and flatten under high contrast / reduced transparency.
- **Cautions (these are the reasons it is not the default):**
  - **Accent semantics:** `#A78BFF` and `#5FCCFF` are state colors in this product. A large violet/azure wash spends them on wallpaper, weakening the meaning of the active nav icon, selected card border and accent check badges. The two radial peaks sit at the top-left (where the page title starts) and top-right (where the ghost action lives) — the two most important hierarchy anchors on every page.
  - **Distraction / tone:** it reads as a gaming launcher or marketing hero, not a utility window. On the Controls page that already has colorful video-preview cards, the background glow adds a third attention center. Keep card interiors fully opaque; never let a glow show through a card, field or toggle.
  - **Opacity ceilings:** violet peak `.12` gives `muted` 7.63:1; at `.18` (`#231E34`) `muted` drops to 6.90:1 and loses AAA. Azure `.07` gives `muted` 7.99:1; at `.16` (`#14262F`) it drops to 6.69:1. Do not raise the peaks “to see the color”; if it needs more, it is the wrong treatment.
  - **No motion, ever:** no pulsing, drifting, breathing, hue-rotate, hover reaction or parallax. A static glow is decoration; an animated one is a distraction and a battery/perf cost.
  - **Bandwidth of hues:** the dual-violet/azure accents are more noticeable than a single-violet glow. If a single accent is enough, drop the azure layer or lower it to ≤ `.04`; violet-only is calmer and more “neutral”.
  - **Responsive check:** percentage radii scale safely (tested at 564 × 448 pane, 800 × 500 window: peak stays `#191625`, `muted` 7.63:1), but at narrow widths the two glows crowd the heading and ghost button. Disable below ~960 px pane width if this option is ever shipped.

### At a glance

| | A · Flat `#060607` | B · Vertical gradient | C · Dual radial glow |
| --- | --- | --- | --- |
| Layers | `#060607` 100% | `#100E16 0% → #0A090D 34% → #060607 70%` | Violet `12/3.5/0%` at `18% 0%`; azure `7/2/0%` at `86% 0%` |
| Peak / key hex | `#060607` | `#100E16`, `#0A090D` | `#191625`, `#0C1418` |
| Worst `text` | 18.60:1 | 17.59:1 | 16.31:1 |
| Worst `muted` | 8.70:1 | 8.23:1 | 7.63:1 |
| Worst `accent` | 7.50:1 | 7.10:1 | 6.58:1 |
| Visual distraction | None | Very low | Low–medium; can read as branding/splash |
| Banding risk | None | Medium on near-black / 6-bit FRC panels | Medium near peak; needs static dither |
| Canon status ([color.md](color.md) §5.1/§6.1) | Compliant | Needs exception | Needs exception |
| Decision | **Ship** | Ceiling if forced | Prototype only |

---

## 6. Contrast, opacity and distraction guardrails

### 6.1 Check the worst pixel, not the average

- Gradients and radials are **background images**; WCAG technique F83 requires sufficient contrast where text actually sits, not just at the two endpoints or the average color. Sample the path and take the lightest pixel under text as the worst case. All values in §5 use that method (B sampled at 1,001 points; C sampled over every 2 px across the 980 × 636 pane).
- Keep the **opaque card layer** between the canvas treatment and the text. Headings and section hints can sit on the canvas; row labels, descriptions, inputs, chips, toggles and buttons should sit on opaque `#0F0F11` / `#18181B`. At that point the canvas treatment barely changes measured text contrast at all.
- **Opacity ceiling sweep** (single accent over `#060607`, useful as a hard limit):

| Accent alpha over `#060607` | Composite | `muted` on composite | Verdict |
| --- | --- | --- | --- |
| `#A78BFF` 6% | `#100E16` | 8.23:1 | AAA — Option B peak |
| `#A78BFF` 12% | `#191625` | 7.63:1 | AAA — Option C peak |
| `#A78BFF` 16% | `#201B2F` | 7.16:1 | AAA floor |
| `#A78BFF` 18% | `#231E34` | 6.90:1 | **Loses AAA** — do not reach |
| `#5FCCFF` 7% | `#0C1418` | 7.99:1 | AAA — Option C azure peak |
| `#5FCCFF` 12% | `#111E25` | 7.30:1 | AAA |
| `#5FCCFF` 16% | `#14262F` | 6.69:1 | **Loses AAA** — do not reach |

### 6.2 Distraction cautions for Settings

1. **One accent role per control.** `accent #A78BFF` means active/selected/focus/current; `accent2 #5FCCFF` is a secondary functional highlight. Never use them as a large wash behind content in a window that uses them for state (Fluent 2: use color sparingly; don't put brand color on large surfaces).
2. **Glow is not a state indicator.** Selected cards keep accent border + check/label regardless of background; focus keeps its 2 px ring + 2 px offset; error/success keep icons + labels. No glow-only state.
3. **Cotton-candy restraint:** on the Controls page, the two preview cards already contain a night-lake illustration with cyan/violet light. Adding a canvas glow gives the page a third glow source. If a non-flat background is ever tested, test it on **every** Settings page (General, Playback, Appearance, Controls, Language, About) and with long content — not just on the emptiest screen.
4. **No blur or glass behind Settings.** Settings surfaces stay 100% opaque; no `backdrop-filter`, no Acrylic simulation. [color.md](color.md) §7 already restricts blur to chrome over video.
5. **No animation of background color/gradient/glow** — no breathing, drifting, pulsing, hover brightening, parallax or route-transition color sweep. Ion Prism glow in this product is a state/action cue, never an ambient loop.
6. **Text over canvas:** even though `accent` clears AA as text on all three options (minimum 6.58:1), keep the role rule from [color.md](color.md): accent is for functional icons/links/controls, not running body copy. Body copy stays `text`; secondary copy stays `muted`.

### 6.3 Banding, displays and accessibility fallbacks

- **Near-black gradients band easily.** 8-bit sRGB gives only 256 levels per channel; a subtle dark ramp spends a channel's levels across many pixels and produces visible stripes; 6-bit + FRC panels, OLED near-black processing and low-brightness/calibrated displays can worsen it. If Option B or C is ever used, add a static monochrome noise/dither layer of roughly 2–4% opacity, and verify on a 6-bit/FRC laptop panel, an OLED panel and at 100% / 125% / 150% scaling. Avoid animated grain.
- **Forced colors / contrast themes:** disable all background images and flatten to system colors.

```css
@media (forced-colors: active) {
  .settings-pane {
    background: Canvas;
    background-image: none;
  }
  .settings-sidebar, .settings-card {
    background: Canvas;
    border-color: CanvasText;
  }
}
@media (prefers-contrast: more) {
  .settings-pane { background: #060607; background-image: none; }
}
```

- **No transparency dependency:** the three options are opaque fills (Option C's rgba stops composite over the opaque `#060607` base), so there is no “transparency off” contrast risk like glass. Still flatten under Windows contrast themes, and if you offer Option C as an opt-in, disable it when high contrast is detected.
- **Minimum window and scaling:** test at 800 × 500 minimum window and 125% / 150% scaling. The flat option is layout-independent; Option B's 70% stop and Option C's radial percentages scale with the pane, changing where the gradient sits relative to controls.
- **Pure black is not the answer.** Do not darken `#060607` to `#000000` thinking it “matches” the stage: `#060607` keeps the neutral-hairline and card system visible, follows Material/Fluent/Linear dark-surface practice (dark grey, not black, for app chrome), and keeps this window distinct from the `#000` video stage.

---

## 7. Implementation recipe for the shipped option (A)

```css
:root {
  --settings-bg: #060607;
  --settings-surface: #0F0F11;
  --settings-elevated: #18181B;
  --settings-hover: #202024;
  --settings-hairline: #2A2A2F;
  --settings-hairline-strong: #33333A;
  --settings-text: #F5F5F7;
  --settings-muted: #A9A9B4;
  --settings-accent: #A78BFF;
  --settings-accent2: #5FCCFF;
  --settings-danger: #FF587A;
  --settings-success: #5FE07A;
  --settings-track: #6863AB;
  --settings-ink: #060607;
  --settings-radius: 12px;
}

/* Pane canvas: flat #060607; no background-image, no blur, no pseudo-element glow */
.settings-window,
.settings-pane {
  background-color: var(--settings-bg);
  background-image: none;
}

/* Sidebar and cards remain opaque neutral steps */
.settings-sidebar {
  background-color: var(--settings-surface);
  border-right: 1px solid var(--settings-hairline);
}
.settings-card,
.settings-well {
  background-color: var(--settings-surface);
  border: 1px solid var(--settings-hairline);
  border-radius: var(--settings-radius);
}
.settings-card[aria-selected="true"] {
  background-color: var(--settings-elevated);
  border-color: var(--settings-accent);
  /* Keep the check badge / "Selected" label; never the border alone */
}
.settings-card[aria-selected="true"] .check-badge {
  background-color: var(--settings-accent);
  color: var(--settings-ink);
}

/* Focus is always independent of background */
.settings-pane :focus-visible {
  outline: 2px solid var(--settings-accent);
  outline-offset: 2px;
}

@media (forced-colors: active) {
  .settings-window,
  .settings-pane { background: Canvas; background-image: none; }
  .settings-sidebar,
  .settings-card { background: Canvas; border-color: CanvasText; }
  .settings-card[aria-selected="true"] { outline: 2px solid Highlight; }
}
```

**Ship checklist**

- [ ] Pane and window background resolve to opaque `#060607`; no gradient/radial/noise layers in shipped CSS.
- [ ] Sidebar `#0F0F11`, cards `#0F0F11`, selected/elevated `#18181B`, hover `#202024`, hairlines `#2A2A2F` / `#33333A`.
- [ ] Selected state has accent border **and** check badge/label; focus ring visible on keyboard focus; hover is not the only cue.
- [ ] `text` 18.60:1 / `muted` 8.70:1 on canvas; weakest card pairing (`muted` on `#18181B`) 7.61:1.
- [ ] Tested at 800 × 500, 125% and 150% scaling, forced-colors mode.
- [ ] If a B/C variant is prototyped, it lives behind a flag, is static, dithered, flattened in forced-colors, and does not enter default Settings.

---

## 8. Sources

**Platform guidelines**
- [Fluent 2 — Material](https://fluent2.microsoft.design/material/) · [Fluent 2 — Color](https://fluent2.microsoft.design/color) · [Fluent 2 — Color tokens](https://fluent2.microsoft.design/color-tokens/)
- [Microsoft Learn — Materials in Windows](https://learn.microsoft.com/en-us/windows/apps/design/signature-experiences/materials) · [Mica material](https://learn.microsoft.com/en-us/windows/apps/design/style/mica) · [Acrylic material](https://learn.microsoft.com/en-us/windows/apps/design/style/acrylic) · [Materials overview](https://learn.microsoft.com/en-us/windows/apps/develop/ui/materials) · [Color in Windows](https://learn.microsoft.com/en-us/windows/apps/design/signature-experiences/color)
- [Material 3 — Color roles](https://m3.material.io/styles/color/roles) · [Tone-based surfaces in Material 3](https://m3.material.io/blog/tone-based-surface-color-m3) · [Material 3 — Elevation](https://m3.material.io/styles/elevation/overview) · [Material Components Android — Color roles](https://github.com/material-components/material-components-android/blob/master/docs/theming/Color.md)
- [Apple HIG — Dark Mode](https://developer.apple.com/design/human-interface-guidelines/dark-mode) · [Apple HIG — Materials](https://developer.apple.com/design/human-interface-guidelines/materials)

**Product references**
- **Linear:** [Design tokens and palette extraction, Nov 2026](https://brands.nickharty.com/linear) · [Linear changelog — new UI, Mar 2024](https://linear.app/changelog/page/9) · [Linear settings flow, Arche Directory](https://arche.directory/web-apps/linear/flows/settings)
- **Arc:** [Arc reverse-engineering notes — Settings window measurements, Nov 2026](https://github.com/VictorKildahl/cra/blob/main/docs/arc-reverse-engineering.md) · [Arc release notes — Space Themes](https://start.arc.net/release-notes)
- **Raycast:** [Raycast Manual — Themes](https://manual.raycast.com/themes) · [Raycast Manual — Settings](https://manual.raycast.com/settings) · [Raycast dark palette extraction](https://designway.md/styles/raycast)
- **VS Code:** [microsoft/vscode — 2026-dark.json](https://github.com/microsoft/vscode/blob/main/extensions/theme-defaults/themes/2026-dark.json) · [microsoft/vscode — dark_modern.json](https://github.com/microsoft/vscode/blob/main/extensions/theme-defaults/themes/dark_modern.json) · [VS Code Dark 2026 theme analysis](https://sikora.software/blog/vs-code-new-theme)
- **Discord:** [Discord Support — Color themes and appearance](https://support.discord.com/hc/en-us/articles/207260127-How-to-Change-Discord-Color-Themes-and-Customize-Appearance-Settings) · [Discord dark mode colors and contrast](https://themeandcolor.com/blog/discord-dark-mode-colors)
- **Obsidian:** [Obsidian Developer Docs — Colors](https://docs.obsidian.md/Reference/CSS+variables/Foundations/Colors) · [Obsidian Help — Settings](https://help.obsidian.md/settings) · [Obsidian settings CSS analysis](https://github.com/amatya-aditya/obsidian-rss-dashboard/blob/dev/docs/development/obsidian-core-css.md)
- **Modern peers:** [GitHub Primer — bgColor tokens](https://github.com/primer/primitives/blob/main/src/tokens/functional/color/bgColor.json5) · [shadcn/ui — Theming](https://ui.shadcn.com/docs/theming) · [shadcn/ui — zinc fixture](https://github.com/shadcn-ui/ui/blob/main/packages/registry/test/fixtures/colors/zinc.json) · [Vercel Geist — Colors](https://vercel.com/geist/colors) · [Geist dark palette](https://github.com/vercel-labs/fx/blob/main/scripts/themes/geist_palette.json)

**Gradient banding and accessibility**
- [Toolmia — Why CSS gradient banding happens and how to fix it](https://toolmia.com/blog/why-my-css-gradient-banding) · [Devlyo — Why gradients band and the dither fix](https://devlyo.com/blog/why-your-gradient-has-stripes-and-the-one-line-fix) · [Display Test Lab — Color banding test](https://displaytestlab.com/color-banding-test)
- [W3C WCAG 2.2](https://www.w3.org/TR/WCAG22/) · [Understanding SC 1.4.3 Contrast (Minimum)](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html) · [Understanding SC 1.4.11 Non-text Contrast](https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast.html) · [W3C F83: background image contrast](https://www.w3.org/WAI/WCAG22/Techniques/failures/F83)

**Project documents**
- [color.md](color.md) — Ion Prism tokens; gradient, glow and glass rules (§5–§8)
- [ui-principles.md](ui-principles.md) — M4, M8, M15, M18, M20; A7, A12, A13, A17, A18
- `docs/designs/src/settings-neutral-b.html` and `settings-b-*.html` — Neutral B mockups; `docs/designs/settings-neutral-b.png`
