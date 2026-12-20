# Color Systems Research: Neon Nocturne Palettes

**Project:** Windows media player (working title) · `E:\MediaPlayer`  
**Date:** 2026-12-19  
**Brief:** Round-2 feedback from Richard: Mint Condition is rejected; research futuristic dark palettes built on deep violet, purple, pink and blue neon, with gradient buttons and glow, in the visual spirit of the Mewzy app Richard showed.  
**Reference boundary:** Mewzy remains a shape and energy reference only (dark gradient, pill buttons, rounded cards, fixed bottom bar). Every hex value below is an original token, not sampled from Mewzy.  
**Method:** All contrast ratios use the WCAG 2.x relative-luminance formula, `(L_lighter + 0.05) / (L_darker + 0.05)`, on sRGB hex values. Ratios are shown to two decimals; pass/fail is judged on the unrounded ratio. Thresholds: **4.5:1** for normal text and **3:1** for large text, UI components and meaningful graphics. Gradient minima were sampled at 1,001 points from 0% to 100% in sRGB. `ink` is the dark glyph/label token used on bright fills; it equals each palette's `background` by design.

---

## 1. At a Glance

| Palette | Dominant base | Lead / support accent | Play gradient | Progress gradient | Character | Best for |
| --- | --- | --- | --- | --- | --- | --- |
| **Violet Arc** | `#0A0614` deep violet (~257°) | `#B69CFF` lavender-violet / `#FF8AD8` pink | `#7F9BFF → #B882FF → #FF72C2` | `#8ADBFF → #D6C4FF → #FFB3DF` | Balanced violet→pink with a blue-violet start; moody, premium, readable | **Recommended default / flagship** |
| **Orchid Static** | `#120713` plum-black (~295°) | `#FF7AC8` orchid pink / `#C59BFF` violet | `#FF7BC0 → #E56BFF → #A28BFF` | `#FFB0DC → #D9B8FF → #9FD8FF` | Warmest of the four; pink leads, violet tails, ice-blue progress end | Pink-forward brief; expressive brand |
| **Cobalt Horizon** | `#050B1A` midnight navy (~223°) | `#6DB8FF` azure / `#B79CFF` violet | `#56C8FF → #8A96FF → #E77FD8` | `#7CE0FF → #D0C0FF → #FFB3E1` | Coolest; blue leads, violet bridges, orchid-pink arrives only at the gradient end | Cool, technical, cinema-like |
| **Ion Prism** | `#070613` indigo-black (~245°) | `#A78BFF` electric violet / `#5FCCFF` neon azure | `#5DCCFF → #9390FF → #FF7BCB` | `#7AE0FF → #D0C0FF → #FFB3DF` | Most spectrum-forward; full cyan-blue→violet→hot-pink sweep with two neon accents | Boldest / showcase |

*Hue angles in this document are HSL approximations used to reason about relationships; every contrast ratio is calculated from the sRGB hex values.*

**Recommendation:** ship **Violet Arc** as the default. It is the most balanced translation of the brief: deep violet surfaces, a lavender functional accent, a pink support accent, and a blue-violet-to-pink play gradient. The other three are drop-in alternatives with identical token names and interaction rules; switching is one `data-theme` value.

**Non-negotiables**

- **No orange, no mint.** Every non-semantic hue sits between **194° and 329°** on the HSL wheel. `success` is a clear grass green (**128–134°**), `danger` is a rose-red (**348–354°**); no token falls in 135–193°, 355–360° or 0–127°. See §8.5.
- **Never use white glyphs or white labels on the play gradient or any bright accent/semantic fill.** Use `ink` and keep the fill. White on the play gradient measures only **1.82–2.78:1** across the four palettes and fails even the 3:1 non-text threshold.
- **Gradients are restricted to:** the play button, the primary CTA, the progress fill, and optionally the small logo mark. Never on cards, large panels, body text, gradient text, or arbitrary icons.
- **Glow is functional, never ambient.** Allowed on the play button / primary gradient CTA, a selected card/row, and the progress thumb. Never on body text, cards at rest, inputs, sidebars, dialogs, or as the only focus indicator. No looping/pulsing glow.
- **Blur (glass) is only for chrome over video.** Use it on the top/bottom video-overlay bands, temporary pills/popovers over video, and the modal backdrop. Home, cards, lists, the Tracks drawer, Settings and dialogs are opaque. No glass-on-glass.
- **Hue is never the only cue.** Selected, success, danger and focus states also change icon, label, check mark, weight or ring. Required by WCAG 1.4.1.

---

## 2. Token Model and Role Contract

Every palette exposes the same names. The requested tokens come first; the supporting tokens make the system implementable without inventing one-off values.

| Token | CSS var | Role | Guardrails |
| --- | --- | --- | --- |
| `background` | `--bg` | App canvas, Home page, empty space around cards, opaque backing capsule for the seekbar, solid fallback for chrome glass. | Tinted near-black, never `#000000` (except the video stage letterbox). No glow or color blobs behind content. |
| `surface` | `--surface` | Home cards, Continue Watching cards, opaque top bar outside video, popovers/drawers on solid pages, pill backing. | A card is never filled with `accent` or a gradient; the most saturated thing on a Home card is its progress fill or a small accent icon. |
| `elevated` | `--elevated` | Dialogs, Tracks drawer, context menus on solid pages, nested panels, selected/hovered cards, secondary buttons. | Lightest dark surface; every text token is verified against it as the worst case. |
| `accent` | `--accent` | Primary functional highlight: active tab/icon, selected check or underline, focus ring, filled chips, accent text/icons on opaque surfaces. | One lead accent per control. Never body copy, never large decorative areas. |
| `accent2` | `--accent2` | Secondary highlight: favorite/heart, secondary toggle, small badge, paired icon, progress gradient partner. | Never competes with `accent` in the same small control (for example, active tab underline and check mark). Not body copy. |
| `play-1`, `play-2`, `play-3` | `--play-1..3` | Three stops of the play button and primary CTA gradient at 0% / 50% / 100%. | Always filled with `ink` on top. Never used as text, page background, card fill or focus ring. |
| `progress-1`, `progress-2`, `progress-3` | `--progress-1..3` | Three stops of the played portion of the seekbar and Continue Watching progress fill at 0% / 50% / 100%. | Intentionally lighter than the play stops so every point clears 3:1 against `track`. Never used for the unfilled track. |
| `text` | `--text` | Primary text and icons on dark surfaces. | Off-white tinted to the palette, not `#FFFFFF`; pure white is reserved for text over video scrims. |
| `muted` | `--muted` | Metadata, timestamps, captions, placeholders, inactive labels/icons. | Still ≥8.08:1 on `elevated`; do not dim it further. Disabled controls use `muted` at 45% opacity and never carry essential information. |
| `success` | `--success` | Completed, valid, imported, up to date — semantic only. | Grass green **128–134°**; pair with a check icon and label. Fill with `ink`. |
| `danger` | `--danger` | Error, failed, destructive, unsaved — semantic only. | Rose-red **348–354°**; pair with a warning/error icon and label. Fill with `ink`. Never glow. |
| `ink` | `--ink` | Dark glyph, icon or label placed on a bright fill (`accent`, `accent2`, `success`, `danger`, any play stop). | Equals `background`; never used as body text on dark surfaces. |
| `hover` | `--hover` | Hover fill for ghost/icon buttons, list rows and small pills. | Always paired with an accent icon/border/underline change; never the only hover cue. Do not place a progress rail directly on `hover` (see §5). |
| `border` | `--border` | Decorative hairline and card outline (18% accent mixed into surface). | Not relied on for state contrast; focus uses the `accent` ring, selected state uses accent plus check/weight. |
| `track` | `--track` | Unfilled seekbar/slider rail. | Deliberately light enough to clear 3:1 against `background`, `surface` and `elevated`. Never gradient, never placed directly on glass or `hover`. |
| `glow` | `--glow` / `--glow-rgb` | Seed color for the allowed glow shadows; equals `play-2`. | Only the §6 recipes; no semantic glow, no text glow, no ambient blobs. |

### Shared gradient grammar

```css
--grad-play:     linear-gradient(135deg, var(--play-1) 0%, var(--play-2) 50%, var(--play-3) 100%);
--grad-progress: linear-gradient(90deg,  var(--progress-1) 0%, var(--progress-2) 50%, var(--progress-3) 100%);
```

- Three **opaque** stops fixed at 0% / 50% / 100%. The midpoint is explicit so the hue path never relies on an uncontrolled two-stop blend.
- `--grad-play` is used only on the play button, primary CTA and optionally the small logo mark; `--grad-progress` only on played progress.
- Gradient stops and direction do not change on hover, focus or active. State is expressed by glow, elevation/translation and borders; dimming a gradient invalidates its contrast result.

**RGB companion channels** (used for `rgb(var(--*-rgb) / alpha)` glass and glow recipes; do not derive them ad hoc in components):

| Palette | `--bg-rgb` | `--surface-rgb` | `--glow-rgb` |
| --- | --- | --- | --- |
| Violet Arc | `10 6 20` | `19 13 34` | `184 130 255` |
| Orchid Static | `18 7 19` | `29 13 32` | `229 107 255` |
| Cobalt Horizon | `5 11 26` | `11 21 42` | `138 150 255` |
| Ion Prism | `7 6 19` | `17 16 38` | `147 144 255` |

---

## 3. The Four Full Palettes

All four palettes are complete: background, surface, elevated, accent, accent2, play stops, progress stops, text, muted, success, danger, plus supporting ink, hover, border, track and glow. Hex values are the single source of truth.

| Token | CSS var | Violet Arc | Orchid Static | Cobalt Horizon | Ion Prism |
| --- | --- | --- | --- | --- | --- |
| background | `--bg` | `#0A0614` | `#120713` | `#050B1A` | `#070613` |
| surface | `--surface` | `#130D22` | `#1D0D20` | `#0B152A` | `#111026` |
| elevated | `--elevated` | `#1D1533` | `#2A1430` | `#12213F` | `#1B193C` |
| accent | `--accent` | `#B69CFF` | `#FF7AC8` | `#6DB8FF` | `#A78BFF` |
| accent2 | `--accent2` | `#FF8AD8` | `#C59BFF` | `#B79CFF` | `#5FCCFF` |
| play stop 1 (0%) | `--play-1` | `#7F9BFF` | `#FF7BC0` | `#56C8FF` | `#5DCCFF` |
| play stop 2 (50%) | `--play-2` | `#B882FF` | `#E56BFF` | `#8A96FF` | `#9390FF` |
| play stop 3 (100%) | `--play-3` | `#FF72C2` | `#A28BFF` | `#E77FD8` | `#FF7BCB` |
| progress stop 1 (0%) | `--progress-1` | `#8ADBFF` | `#FFB0DC` | `#7CE0FF` | `#7AE0FF` |
| progress stop 2 (50%) | `--progress-2` | `#D6C4FF` | `#D9B8FF` | `#D0C0FF` | `#D0C0FF` |
| progress stop 3 (100%) | `--progress-3` | `#FFB3DF` | `#9FD8FF` | `#FFB3E1` | `#FFB3DF` |
| text | `--text` | `#F7F3FF` | `#FFF4FB` | `#F2F7FF` | `#F5F4FF` |
| muted | `--muted` | `#B9AFD0` | `#CDB0C6` | `#A9BAD9` | `#B4B0D4` |
| success | `--success` | `#62DF76` | `#6BE07A` | `#5CDD7A` | `#5FE07A` |
| danger | `--danger` | `#FF5C7A` | `#FF5263` | `#FF5E7E` | `#FF587A` |
| ink (on bright fills) | `--ink` | `#0A0614` | `#120713` | `#050B1A` | `#070613` |
| hover | `--hover` | `#291E45` | `#391B42` | `#1A2D57` | `#272356` |
| border | `--border` | `#30274A` | `#46213E` | `#1D3250` | `#2C264D` |
| track | `--track` | `#7560A9` | `#9750A5` | `#506CA5` | `#6863AB` |
| glow seed | `--glow` | `#B882FF` | `#E56BFF` | `#8A96FF` | `#9390FF` |

### 3.1 Violet Arc — flagship / recommended default

Deep violet ink (`#0A0614`) rising through three surfaces at hue ~257°; lightness climbs 5.1% → 9.2% → 14.1% while HSL saturation eases 53.8% → 44.7% → 41.7%, so elevation gets lighter and slightly grayer, never louder. The lavender accent `#B69CFF` stays in the base hue family and is calm enough for active icons; `#FF8AD8` is the single pink step across the cool arc. The play gradient walks **227° → 266° → 326°** (blue-violet → violet → pink) and the progress gradient walks **199° → 258° → 325°** (sky blue → lavender → pink). Semantics sit outside the cool arc: success 129.6°, danger 349.0°.

```css
/* Violet Arc */
:root[data-theme="violet-arc"] {
  --bg: #0A0614;       --bg-rgb: 10 6 20;
  --surface: #130D22; --surface-rgb: 19 13 34;
  --elevated: #1D1533; --hover: #291E45; --border: #30274A;
  --accent: #B69CFF; --accent2: #FF8AD8;
  --play-1: #7F9BFF; --play-2: #B882FF; --play-3: #FF72C2;
  --progress-1: #8ADBFF; --progress-2: #D6C4FF; --progress-3: #FFB3DF;
  --text: #F7F3FF; --muted: #B9AFD0;
  --success: #62DF76; --danger: #FF5C7A;
  --ink: #0A0614; --track: #7560A9;
  --glow: #B882FF; --glow-rgb: 184 130 255;
  --grad-play: linear-gradient(135deg, var(--play-1) 0%, var(--play-2) 50%, var(--play-3) 100%);
  --grad-progress: linear-gradient(90deg, var(--progress-1) 0%, var(--progress-2) 50%, var(--progress-3) 100%);
}
```

### 3.2 Orchid Static — pink-forward / warmest

Plum-black base at hue ~295° that drifts toward 287° in `elevated`, giving a warmer, more magenta night than the other three without crossing into orange. Orchid pink `#FF7AC8` (325°) leads and violet `#C59BFF` (265°) supports. The play gradient runs in reverse compared with Violet Arc: **329° → 290° → 252°** (pink → fuchsia-violet → periwinkle), so the button reads pink at the start and cools toward the tail; progress runs **327° → 268° → 204°** (pink → lilac → ice blue). `danger` `#FF5263` (354°) is close in hue to the pink accent, so errors and destructive actions must always carry an icon and text label and use the `danger` token, not `accent`.

```css
/* Orchid Static */
:root[data-theme="orchid-static"] {
  --bg: #120713;       --bg-rgb: 18 7 19;
  --surface: #1D0D20; --surface-rgb: 29 13 32;
  --elevated: #2A1430; --hover: #391B42; --border: #46213E;
  --accent: #FF7AC8; --accent2: #C59BFF;
  --play-1: #FF7BC0; --play-2: #E56BFF; --play-3: #A28BFF;
  --progress-1: #FFB0DC; --progress-2: #D9B8FF; --progress-3: #9FD8FF;
  --text: #FFF4FB; --muted: #CDB0C6;
  --success: #6BE07A; --danger: #FF5263;
  --ink: #120713; --track: #9750A5;
  --glow: #E56BFF; --glow-rgb: 229 107 255;
  --grad-play: linear-gradient(135deg, var(--play-1) 0%, var(--play-2) 50%, var(--play-3) 100%);
  --grad-progress: linear-gradient(90deg, var(--progress-1) 0%, var(--progress-2) 50%, var(--progress-3) 100%);
}
```

### 3.3 Cobalt Horizon — blue-forward / coolest

Midnight navy surfaces at hue ~223–220°; the blue channel dominates even at `elevated` (`#12213F`). Azure `#6DB8FF` (209°) is deliberately lifted in lightness (HSL L 71.4%) instead of using a deep saturated blue, which would sit too close to black; violet `#B79CFF` (256°) supports. The play gradient walks **200° → 234° → 309°** (sky → periwinkle → orchid-pink); progress walks **194° → 255° → 324°**, staying on the blue side of cyan and never slipping toward mint. Success is a true grass green at 134.0° (`#5CDD7A`). This is the coolest, most "cinema hardware" of the four.

```css
/* Cobalt Horizon */
:root[data-theme="cobalt-horizon"] {
  --bg: #050B1A;       --bg-rgb: 5 11 26;
  --surface: #0B152A; --surface-rgb: 11 21 42;
  --elevated: #12213F; --hover: #1A2D57; --border: #1D3250;
  --accent: #6DB8FF; --accent2: #B79CFF;
  --play-1: #56C8FF; --play-2: #8A96FF; --play-3: #E77FD8;
  --progress-1: #7CE0FF; --progress-2: #D0C0FF; --progress-3: #FFB3E1;
  --text: #F2F7FF; --muted: #A9BAD9;
  --success: #5CDD7A; --danger: #FF5E7E;
  --ink: #050B1A; --track: #506CA5;
  --glow: #8A96FF; --glow-rgb: 138 150 255;
  --grad-play: linear-gradient(135deg, var(--play-1) 0%, var(--play-2) 50%, var(--play-3) 100%);
  --grad-progress: linear-gradient(90deg, var(--progress-1) 0%, var(--progress-2) 50%, var(--progress-3) 100%);
}
```

### 3.4 Ion Prism — most spectrum-forward

Indigo-black base at hue ~243–245°, sitting between blue and violet. Electric violet `#A78BFF` (255°) and neon azure `#5FCCFF` (199°) form a balanced cool pair on opposite sides of the base hue. The play gradient is the full brief in one button: **199° → 242° → 324°** (cyan-blue → indigo-violet → hot pink); progress walks **194° → 255° → 325°**. Because cyan, violet and pink already span the arc, do not add extra accent hues on the same screen; use `text`, `muted` and surfaces for everything else.

```css
/* Ion Prism */
:root[data-theme="ion-prism"] {
  --bg: #070613;       --bg-rgb: 7 6 19;
  --surface: #111026; --surface-rgb: 17 16 38;
  --elevated: #1B193C; --hover: #272356; --border: #2C264D;
  --accent: #A78BFF; --accent2: #5FCCFF;
  --play-1: #5DCCFF; --play-2: #9390FF; --play-3: #FF7BCB;
  --progress-1: #7AE0FF; --progress-2: #D0C0FF; --progress-3: #FFB3DF;
  --text: #F5F4FF; --muted: #B4B0D4;
  --success: #5FE07A; --danger: #FF587A;
  --ink: #070613; --track: #6863AB;
  --glow: #9390FF; --glow-rgb: 147 144 255;
  --grad-play: linear-gradient(135deg, var(--play-1) 0%, var(--play-2) 50%, var(--play-3) 100%);
  --grad-progress: linear-gradient(90deg, var(--progress-1) 0%, var(--progress-2) 50%, var(--progress-3) 100%);
}
```

---

## 4. Contrast Verification

Ratios below are WCAG 2.x contrast ratios. **AA text = 4.5:1**, **AAA text = 7:1**, **UI components/graphics = 3:1**. Non-text thresholds are not rounded: 2.999 does not pass 3:1.

### 4.1 Text and semantic tokens on opaque surfaces

| Token / surface | Violet Arc | Orchid Static | Cobalt Horizon | Ion Prism | Requirement |
| --- | --- | --- | --- | --- | --- |
| `text` on background | 18.32:1 | 18.38:1 | 18.26:1 | 18.45:1 | AAA (≥7:1) |
| `text` on surface | 17.34:1 | 17.32:1 | 16.90:1 | 17.11:1 | AAA (≥7:1) |
| `text` on elevated | 15.92:1 | 15.78:1 | 14.85:1 | 15.40:1 | AAA (≥7:1) |
| `muted` on background | 9.63:1 | 9.97:1 | 10.02:1 | 9.67:1 | AAA (≥7:1) |
| `muted` on surface | 9.12:1 | 9.39:1 | 9.28:1 | 8.97:1 | AAA (≥7:1) |
| `muted` on elevated | 8.37:1 | 8.56:1 | 8.15:1 | 8.08:1 | AAA (≥7:1) |
| `accent` on background | 8.76:1 | 8.32:1 | 9.31:1 | 7.45:1 | AA (≥4.5:1) |
| `accent` on surface | 8.29:1 | 7.84:1 | 8.62:1 | 6.91:1 | AA (≥4.5:1) |
| `accent` on elevated | 7.61:1 | 7.15:1 | 7.57:1 | 6.22:1 | AA (≥4.5:1) |
| `accent2` on background | 9.42:1 | 8.92:1 | 8.62:1 | 11.08:1 | AA (≥4.5:1) |
| `accent2` on surface | 8.91:1 | 8.41:1 | 7.98:1 | 10.27:1 | AA (≥4.5:1) |
| `accent2` on elevated | 8.18:1 | 7.66:1 | 7.01:1 | 9.25:1 | AA (≥4.5:1) |
| `success` on background | 11.76:1 | 11.80:1 | 11.30:1 | 11.90:1 | AA (≥4.5:1) |
| `success` on surface | 11.13:1 | 11.12:1 | 10.46:1 | 11.04:1 | AA (≥4.5:1) |
| `success` on elevated | 10.22:1 | 10.13:1 | 9.19:1 | 9.94:1 | AA (≥4.5:1) |
| `danger` on background | 6.73:1 | 6.23:1 | 6.69:1 | 6.63:1 | AA (≥4.5:1) |
| `danger` on surface | 6.37:1 | 5.87:1 | 6.19:1 | 6.15:1 | AA (≥4.5:1) |
| `danger` on elevated | 5.85:1 | 5.35:1 | 5.44:1 | 5.54:1 | AA (≥4.5:1) |

**Reading the table**

- `text` and `muted` clear **AAA** on all three surfaces in every palette. The weakest numbers are still **14.85:1** for `text` and **8.08:1** for `muted`.
- `accent2` and `success` also clear **AAA** on all three surfaces (minimums 7.01:1 and 9.19:1). `accent` passes AA everywhere (minimum 6.22:1, Ion Prism on elevated). `danger` passes AA everywhere (minimum 5.35:1, Orchid Static on elevated) but is not an AAA text color — use it for compact errors/status labels, not long paragraphs.
- These numbers apply to **opaque** surfaces only. On glass over video, use the on-video/glass rules in §7; accent-colored text is not allowed on glass.
- On `hover`, text ranges **12.54–14.07:1**, muted **6.88–7.54:1**, accent **5.33–6.73:1**, accent2 **5.92–7.92:1** across the four palettes.

### 4.2 Controls and gradients

| Control check | Violet Arc | Orchid Static | Cobalt Horizon | Ion Prism | Rule |
| --- | --- | --- | --- | --- | --- |
| `ink` on play-1 / play-2 / play-3 | 7.66 / 7.32 / 8.04 | 8.30 / 7.39 / 7.20 | 10.38 / 7.38 / 7.88 | 11.05 / 7.35 / 8.57 | ≥4.5:1; all stops ≥7:1 |
| `ink` on play gradient, lowest of 1,001 samples | 7.28:1 | 7.10:1 | 7.30:1 | 7.32:1 | ≥4.5:1; target ≥7:1 |
| White on play gradient, lowest–highest sample — **banned** | 2.49–2.75 | 2.37–2.78 | 1.89–2.69 | 1.82–2.75 | Fails 3:1 everywhere |
| Play gradient vs background / elevated, lowest sample | 7.28 / 6.33 | 7.10 / 6.10 | 7.30 / 5.94 | 7.32 / 6.11 | ≥3:1 UI component |
| `ink` on `accent` / `accent2` | 8.76 / 9.42 | 8.32 / 8.92 | 9.31 / 8.62 | 7.45 / 11.08 | ≥4.5:1 |
| `ink` on `success` / `danger` | 11.76 / 6.73 | 11.80 / 6.23 | 11.30 / 6.69 | 11.90 / 6.63 | ≥4.5:1 |
| Progress stops (`progress-1` / `-2` / `-3`) vs `track` | 3.41 / 3.30 / 3.19 | 3.12 / 3.06 / 3.43 | 3.47 / 3.14 / 3.17 | 3.52 / 3.20 / 3.22 | ≥3:1; sampled minimum 3.05 |
| `track` vs background / surface / elevated | 3.82 / 3.61 / 3.32 | 3.76 / 3.54 / 3.23 | 3.77 / 3.49 / 3.06 | 3.79 / 3.52 / 3.17 | ≥3:1 on all three |
| Thumb white core vs `track` | 5.25:1 | 5.24:1 | 5.21:1 | 5.30:1 | ≥3:1 |
| Thumb `background` ring vs progress fill / `track` | 12.17 / 3.82 | 11.50 / 3.76 | 11.85 / 3.77 | 12.13 / 3.79 | ≥3:1 |
| Focus ring (`accent`) vs background / surface / elevated | 8.76 / 8.29 / 7.61 | 8.32 / 7.84 / 7.15 | 9.31 / 8.62 / 7.57 | 7.45 / 6.91 / 6.22 | ≥3:1; 2 px ring + 2 px gap |

**Notes on the control numbers**

- **Play button:** the `ink` glyph and any CTA label pass **AA at every stop**, and the **weakest point across the full sampled gradient is still ≥7.10:1** in every palette. White would fail even the 3:1 non-text threshold at every point (overall range 1.82–2.78:1), which is why the gradient stays bright and the glyph stays dark. This follows the same logic as Spotify moving its play glyph to black on green for a 10.9:1 ratio.
- **Button silhouette:** the weakest point of the play gradient against `elevated` is **5.94:1** (Cobalt Horizon), and against `background` it is **≥7.10:1**, so the control remains clearly visible as a component without a border.
- **Why `progress-*` is not the play gradient:** the progress fill has to clear **3:1 against the already-lifted `track`**. For example, Violet Arc `play-2` on `track` is only **1.92:1**. The progress stops are intentionally lighter (`#8ADBFF → #D6C4FF → #FFB3DF`). The lowest point across all four progress gradients is **3.05:1** (Orchid Static, 47% along the gradient), so do not darken or swap them without re-running the check.
- **Why `track` looks relatively light:** the unfilled rail clears **3:1 against every opaque surface**, with the floor at **3.06:1** (Cobalt Horizon on `elevated`). It is designed as a slim 4 px tinted metal line, not a barely visible dark groove. Do not lower it. Do not draw it directly on `hover` or on glass: place the rail in an opaque `background` capsule instead (§5).
- **Thumb geometry:** a 14 px `#FFFFFF` core with a 2 px opaque `background` ring. Against `track` (5.21–5.30:1) and against the fill (the ring is ≥11.50:1 against the fill), both sides of the thumb have a passing adjacent contrast. There is no state in which a white-only thumb sits on a light progress end without the dark ring.
- **Focus ring:** 2 px solid `accent` with a 2 px offset in the surface color. It clears 3:1 against every opaque surface (minimum 6.22:1). Glow is never a focus indicator. Over video/glass, use the on-video focus ring in §5.4.
- **Hover token:** `hover` is an elevation cue paired with an accent icon/border/underline change; it is not used alone to indicate state. It is also never the background behind `track`.
- **Disabled:** `muted` at 45% opacity on the same surface (inactive components are exempt from contrast). Never put required information only inside a disabled control.
- **Selection and semantics:** selected tabs/cards/chips use `accent` plus a check, underline, weight change or filled icon; success and danger always ship with icon + label in addition to color.

---

## 5. Gradients and Gradient Controls

### 5.1 Hard rules for gradients

1. **Only three stops, all opaque, fixed at 0% / 50% / 100%.** Play/primary CTA uses 135°, progress uses 90°. No animated gradient stops, no hue-rotate, no fades to transparent behind content.
2. **Text on a gradient is always `ink`.** No white labels, no gradient-filled text, no outlined text. Body copy, card titles, dialog copy and metadata are never placed on a play/progress gradient.
3. **Validate the weakest point, not the ends.** The tables in §4.2 sample 1,001 points in sRGB. If interpolation is changed (for example `linear-gradient(in oklab, ...)` or `in oklch`), re-sample the whole path: the midpoint and therefore the weakest ratio can move.
4. **Do not dim or recolor stops in states.** Hover, focus and active change glow, border, elevation or translation only. Disabled buttons drop the gradient entirely and use flat `elevated` with `muted` at 45% opacity.
5. **No gradients on:** cards, large panels, page backgrounds, inputs, tracks, scrollbars, text, generic icons, or as a substitute for semantic fills. The small logo mark and the play button are the only non-CTA gradient exceptions.
6. **Forced colors:** disable gradient fills and use system colors (`ButtonFace` / `ButtonText`; `Highlight` for selected emphasis).

### 5.2 Play button and primary gradient CTA

```css
.play-btn,
.cta-primary {
  background: var(--grad-play);
  color: var(--ink);
  border: 0;
  /* Glow layers and state transitions: §6. */
  /* SVG glyphs use currentColor, so they inherit --ink. */
}
```

- The **play button** carries the gradient at all times (no flat fallback that looks like the rejected Mint design).
- The **primary CTA** ("Open File" on Home) may use the same gradient and `ink` label; maximum one gradient CTA per screen region. "Open Folder" stays `elevated` with `text` and an `accent` icon, so the two actions are not twins.
- The **logo mark** (dot + play) may use a flat `accent` or the play gradient; it is a logotype, so the text-contrast exemption applies, but it must still remain legible on every surface.

### 5.3 Progress rail and thumb

The rail capsule is **opaque `--bg`** by default. On opaque cards it can omit the capsule only while sitting on `background`, `surface` or `elevated`; inside the player and on any hover/glass context, keep the opaque capsule.

```css
.seek {
  padding: 6px 10px;             /* expand the hit area in the parent to at least 24px if needed */
  border-radius: 999px;
  background: var(--bg);         /* opaque rail capsule */
}
.seek-rail {
  position: relative;
  height: 4px;
  border-radius: 999px;
  background: var(--track);
}
.seek-fill {
  height: 100%;
  border-radius: inherit;
  background: var(--grad-progress);
}
.seek-thumb {
  position: absolute;
  top: 50%;
  width: 14px;
  height: 14px;
  border-radius: 50%;
  background: #FFFFFF;
  box-shadow: 0 0 0 2px var(--bg), 0 0 10px rgb(var(--glow-rgb) / .55);
  transform: translate(-50%, -50%);
}
```

- `progress-*` fill is used for the played portion of the seekbar and the Continue Watching progress line. Volume level uses `text` on `track`, not the progress gradient, so the gradient keeps one meaning.
- The unfilled track is always `track`; never lower its opacity. `progress-1` is at the start of the fill, so even a short played portion begins with a passing color.
- **Never place the rail directly on `hover` or glass.** `track` clears 3:1 against `background`, `surface` and `elevated` only. On hover cards, keep the card body on `surface`/`elevated` and signal hover via border/glow; on the player, the opaque `--bg` capsule isolates the rail from video pixels and glass.
- Thumb glow is allowed and is the only permitted glow on the rail; the 2 px `background` ring is opaque and is not replaced by a translucent shadow.

### 5.4 Focus and on-video focus

```css
:focus-visible {
  outline: 2px solid var(--accent);
  outline-offset: 2px;
}
.on-video :focus-visible {
  outline: 2px solid #FFFFFF;
  outline-offset: 2px;
  box-shadow: 0 0 0 5px rgb(0 0 0 / .85);
}
```

On opaque surfaces the accent ring is the focus indicator. Over video or glass, the white ring plus black outer halo guarantees a visible edge on any frame. In both cases the ring is drawn independently of any glow.

---

## 6. Glow Rules

Glow is the neon "afterglow" of the system, not a texture for the whole interface. It is a `box-shadow` token layer using `--glow-rgb`; it never changes the measured fill/text colors, and its presence or absence does not change any contrast ratio in §4.

### 6.1 When glow is allowed

| Element / state | Allowed? | Limit and recipe |
| --- | --- | --- |
| Play button (rest, hover, active) | **Yes — always at rest** | One outer shadow + neutral inset top highlight. Rest: `0 8px 24px -10px rgb(var(--glow-rgb) / .55)`. Hover: `0 10px 30px -8px rgb(var(--glow-rgb) / .68)` plus `0 0 18px -2px rgb(var(--glow-rgb) / .38)`. Active: `0 4px 14px -8px rgb(var(--glow-rgb) / .48)`. |
| Primary gradient CTA | **Yes** | Same recipe as the play button. Maximum one glowing CTA + the play button per screen; they do not sit side by side in the same cluster. |
| Selected card / row / chip | **Yes, restrained** | 1 px `accent` outline plus a single tinted halo: `0 10px 28px -18px rgb(var(--glow-rgb) / .45)`. Surface becomes `elevated`; the card body never becomes `hover`. |
| Progress / slider thumb | **Yes** | `0 0 10px rgb(var(--glow-rgb) / .55)` outside the opaque 2 px `background` ring. No large bloom around the whole bar. |
| Playback-start confirmation | **Optional** | One-shot bloom (180–220 ms, from 1.25× to 1.0× opacity/scale of the resting shadow) when playback begins. No loop. Disabled under `prefers-reduced-motion: reduce`. |
| Text, icons, titles, subtitles, metadata | **No** | On video use neutral `text-shadow` + scrim, never colored glow. |
| Cards/rows at rest, inputs, chips at rest, sidebars, drawers, dialogs, menus, tooltips, page backgrounds | **No** | Use borders, `hover`, `elevated` and normal shadows. No ambient blobs, no neon-outlined cards, no pulsing focus halo. |
| Success, danger, warnings | **No** | Semantics stay flat and matter-of-fact; icon + label does the work. |
| Focus indicator | **No** | Focus is the ring in §5.4. A glow may remain on a focused play button, but it is never what makes focus visible. |
| Glass itself | **No** | Do not color the glass tint with glow colors; the tint must remain `bg`/`surface` so the worst-case contrast math in §7 stays valid. |

- **One primary glow per region.** In the player, the play button is the hero and the thumb halo is the only secondary glow. On Home, the primary CTA may glow and one selected card may carry its small halo.
- **Glow never animates continuously.** Only transitions on hover/active/focus (120–160 ms ease-out) and the optional one-shot playback bloom. No infinite pulse, no chase, no hue-cycling.
- **Glow is not a state requirement.** Hover also moves the control 1 px up (disabled under reduced motion); selected also gets a 1 px outline; thumb always has its opaque ring.

### 6.2 Glow recipe

```css
.play-btn,
.cta-primary {
  background: var(--grad-play);
  color: var(--ink);
  border: 0;
  box-shadow:
    inset 0 1px 0 rgb(255 255 255 / .32),
    0 8px 24px -10px rgb(var(--glow-rgb) / .55);
  transition: transform 140ms ease-out, box-shadow 140ms ease-out;
}
.play-btn:hover,
.cta-primary:hover {
  transform: translateY(-1px);
  box-shadow:
    inset 0 1px 0 rgb(255 255 255 / .42),
    0 10px 30px -8px rgb(var(--glow-rgb) / .68),
    0 0 18px -2px rgb(var(--glow-rgb) / .38);
}
.play-btn:active,
.cta-primary:active {
  transform: translateY(0) scale(.98);
  box-shadow:
    inset 0 1px 0 rgb(255 255 255 / .22),
    0 4px 14px -8px rgb(var(--glow-rgb) / .48);
}
.play-btn:focus-visible,
.cta-primary:focus-visible {
  outline: 2px solid var(--accent);
  outline-offset: 3px;
}
.card[aria-selected="true"] {
  background: var(--elevated);
  box-shadow:
    0 0 0 1px var(--accent),
    0 10px 28px -18px rgb(var(--glow-rgb) / .45);
}
@media (prefers-reduced-motion: reduce) {
  .play-btn, .cta-primary { transition: none; }
  .play-btn:hover, .cta-primary:hover,
  .play-btn:active, .cta-primary:active { transform: none; }
}
@media (forced-colors: active) {
  .play-btn, .cta-primary {
    background: ButtonFace; color: ButtonText;
    border: 1px solid ButtonText; box-shadow: none;
  }
  .card[aria-selected="true"] { box-shadow: none; outline: 2px solid Highlight; }
}
```

The inset white highlight is a neutral top-edge sheen, not a second colored glow. It is capped at 42% opacity and stays inside the control.

---

## 7. Glass and Blur Rules

Blur is allowed only where chrome must sit over moving video and the user benefits from seeing the footage continue beneath the controls. It is never a way to make content surfaces look "futuristic". Blur softens what is behind the tint; **the tint opacity does the contrast work**.

### 7.1 Approved tiers

| Tier | Where it is allowed | Tint | Blur / saturation | Text and controls | Notes |
| --- | --- | --- | --- | --- | --- |
| **A — Chrome band** | Top title/control strip and bottom transport dock only while overlaying video (windowed player or fullscreen) | `rgb(var(--bg-rgb) / .78)` | `backdrop-filter: blur(24px) saturate(140%)` | `text`, `muted`, white/82% white on-video tokens; icons in `text`/white; active state via filled/underlined icon + accent only as a non-text indicator | 1 px `rgb(255 255 255 / .10)` edge, inset top highlight, optional 2–3% noise. Keep black scrims above/below for video-title safety. |
| **B — Temporary pill / overlay** | Speed pill, volume HUD chip, small popover or context menu opened over the video stage only | `rgb(var(--surface-rgb) / .80)` | `backdrop-filter: blur(20px) saturate(140%)` | `text`, `muted`, white icons; accent only for non-text active icons/indicator | Pill radius 999 px; menus 12 px radius. Nested submenu must be opaque `elevated`. One pane per region. |
| **C — Modal scrim** | Behind a dialog or confirmation that opens over the player | `rgb(var(--bg-rgb) / .62)` + optional `blur(12px)` | Blur 12 px, no saturation boost | **No text on the scrim.** The dialog itself is opaque `elevated` with normal tokens. | Scrim blocks interactions with the player and must be dismissed before playback controls are reachable. |

**Outside video — Home, Library, Settings, Tracks drawer, dialogs, menus launched from opaque pages — surfaces are 100% opaque.** No blur, no translucency. This follows Microsoft's guidance to reserve Acrylic for transient surfaces and use opaque backgrounds for vertical panes, and Apple's guidance to keep materials out of the content layer.

### 7.2 Worst-case glass contrast

Worst case is a pure white video frame behind the glass. The composite is `alpha × tint + (1 − alpha) × #FFFFFF`; blur can only mix pixels within the frame, so this remains the upper bound.

| Approved glass tier | Worst-case composite over pure white | `text` | `muted` | `#FFFFFF` | 82% white | `accent` (non-text only) |
| --- | --- | --- | --- | --- | --- | --- |
| A — chrome band: `bg` at 78%, blur 24 px | `#3C414C`–`#463E47` | 9.54–9.85:1 | 5.12–5.23:1 | 10.26–10.74:1 | 7.54–7.85:1 | 3.98–4.86:1 |
| B — pill/menu: `surface` at 80%, blur 20 px | `#3C4455`–`#4A3D4D` | 9.11–9.52:1 | 4.88–5.12:1 | 9.80–10.40:1 | 7.23–7.62:1 | 3.76–4.64:1 |

**Why these exact floors:** lowering the tint breaks muted text even though larger white text still passes. Do not lower alpha "a little" without re-measuring.

| Layer test | Alpha | Worst-case composite range | `muted` on worst case | Verdict |
| --- | --- | --- | --- | --- |
| Chrome, chosen floor | 78% `bg` | `#3C414C`–`#463E47` | 5.12–5.23:1 | Passes AA |
| Chrome, lowered | 74% `bg` | `#464A56`–`#504750` | 4.39–4.49:1 | **Fails AA** |
| Pill/menu, chosen floor | 80% `surface` | `#3C4455`–`#4A3D4D` | 4.88–5.12:1 | Passes AA |
| Pill/menu, lowered | 76% `surface` | `#464D5D`–`#534756` | 4.20–4.41:1 | **Fails AA** |

- **On glass, use `text`, `muted`, `#FFFFFF` or 82% white for text and icons.** `accent` and `accent2` are not used for accent-colored text on glass: worst-case values range 3.76–4.86 and 4.30–5.92 respectively, so they can drop below 4.5:1. They remain acceptable for non-text indicators (active icon, focus ring, filled state dot) because those clear 3:1.
- **82% white** (`rgb(255 255 255 / .82)`) is the on-video secondary text token. It clears **7.23:1** on Tier B glass and **7.54:1** on Tier A glass in the worst case.
- **If a design needs more see-through glass than the floor**, place a darker neutral scrim between the video and the glass and recompute the worst-case composite; do not simply lower alpha. Tier C has no text and therefore no text-ratio test.

### 7.3 On-video scrims and text

Independent of palette, video titles and subtitles sit on neutral scrims so any footage (and any of the four themes) stays readable:

```css
--scrim-top:    linear-gradient(180deg, rgb(0 0 0 / .72) 0%, rgb(0 0 0 / 0) 100%);
--scrim-bottom: linear-gradient(0deg,  rgb(0 0 0 / .90) 0%, rgb(0 0 0 / .58) 48%, rgb(0 0 0 / 0) 100%);
--on-video:       #FFFFFF;
--on-video-muted: rgb(255 255 255 / .82);
```

- Over a pure white frame, the top scrim at 72% black composites to `#474747`: white is **9.23:1**, 82% white is **6.86:1**. The bottom scrim at 90% black composites to `#191919`: white is **17.49:1**, 82% white is **12.00:1**.
- Keep titles and timestamps inside the dense part of the scrim; never place text where the scrim fades to transparent. The optional `text-shadow: 0 1px 3px rgb(0 0 0 / .85)` sharpens edges but is not counted toward contrast.
- Subtitles use `#FFFFFF`, semibold weight, and the same neutral shadow; they do not take the palette tint.

### 7.4 Glass and fallback CSS

```css
.video-chrome {
  background: rgb(var(--bg-rgb) / .78);
  -webkit-backdrop-filter: blur(24px) saturate(140%);
  backdrop-filter: blur(24px) saturate(140%);
  border-block: 1px solid rgb(255 255 255 / .10);
  box-shadow: inset 0 1px 0 rgb(255 255 255 / .12);
}
.glass-pill {
  background: rgb(var(--surface-rgb) / .80);
  -webkit-backdrop-filter: blur(20px) saturate(140%);
  backdrop-filter: blur(20px) saturate(140%);
  border: 1px solid rgb(255 255 255 / .10);
}
.dialog-backdrop {
  background: rgb(var(--bg-rgb) / .62);
  -webkit-backdrop-filter: blur(12px);
  backdrop-filter: blur(12px);
}

/* Solid fallback: no backdrop-filter, reduced transparency, Battery Saver/remote desktop flags */
@supports not ((backdrop-filter: blur(1px)) or (-webkit-backdrop-filter: blur(1px))) {
  .video-chrome    { background: rgb(var(--bg-rgb) / .96);      -webkit-backdrop-filter: none; backdrop-filter: none; }
  .glass-pill      { background: rgb(var(--surface-rgb) / .96); -webkit-backdrop-filter: none; backdrop-filter: none; }
  .dialog-backdrop { background: rgb(var(--bg-rgb) / .90);      -webkit-backdrop-filter: none; backdrop-filter: none; }
}
@media (prefers-reduced-transparency: reduce) {
  .video-chrome    { background: rgb(var(--bg-rgb) / .96);      -webkit-backdrop-filter: none; backdrop-filter: none; }
  .glass-pill      { background: rgb(var(--surface-rgb) / .96); -webkit-backdrop-filter: none; backdrop-filter: none; }
  .dialog-backdrop { background: rgb(var(--bg-rgb) / .90);      -webkit-backdrop-filter: none; backdrop-filter: none; }
}
```

- **Fallback is always solid enough to read.** With `.96` alpha, worst-case text contrast is ≥15.4:1 and muted ≥8.2:1 over a pure white frame, so the fallback is even safer than glass.
- **Honor system settings:** Windows "Transparency effects" off, Battery Saver, Remote Desktop or missing GPU support should switch the player to the solid fallback. Native Acrylic does this automatically; if the UI is web/WebView2-based, expose the same flag on `body` (for example `data-transparency="off"`) and apply the same fallback. `prefers-reduced-transparency` is a progressive enhancement (not Baseline in every browser).
- **Blur limits:** radii are 12 px (modal scrim), 20 px (pills/menus), 24 px (chrome bands); never exceed 28 px, never animate blur radius, never use `brightness()`/`hue-rotate()` on glass. `saturate(140%)` keeps neon hues lively behind the tint. Optional 2–3% noise texture only if the native material is unavailable.
- **Never blur:** the video frame itself, Home/cards/lists, the Tracks drawer, Settings, dialogs, text blocks, the seek rail, or anything in a stack of two glass layers. A popover opened from a glass band is opaque `elevated` unless it qualifies as Tier B over the video stage, and nested menus are always opaque.

### 7.5 Mapping to the existing screens

This is a color assignment, not a layout change; geometry stays per the existing design research.

| Screen surface | Fill | Notes |
| --- | --- | --- |
| Home canvas | `background` | Opaque. No ambient gradient behind the page. |
| Home cards / Continue Watching cards | `surface`; `elevated` on selected; hover via border/accent change, not `hover` behind the rail | Progress line on cards uses `track` + `grad-progress` + thumb directly on `surface`/`elevated` (track clears 3:1 on both). |
| "Open File" primary CTA | `grad-play` + `ink` | Gradient + optional glow; one per Home. |
| "Open Folder" secondary CTA | `elevated` fill + `text` label + `accent` icon | No gradient, no glow. |
| Windowed top bar outside the video stage | `surface` (opaque) | Blur is unnecessary when no video is underneath. |
| Player top overlay / fullscreen player title | Tier A glass over video + `scrim-top`; white title, 82% white metadata | Title sits in the dense part of the top scrim. |
| Player bottom control dock | Tier A glass; `grad-play` play button with `ink` glyph + glow | Skip/prev/next/volume icons: `text` / `on-video-muted`; active state gets a filled accent indicator or higher-emphasis icon, not accent glow. |
| Player seekbar | Opaque `background` capsule inside the dock, then `track` + `grad-progress` + white thumb with `background` ring | Never draw the track directly on glass/video. |
| Speed pill / volume HUD / context menu over video | Tier B glass (`surface` 80% + blur 20 px) | Pills use 999 px radius; nested menus opaque `elevated`. |
| Tracks drawer, Settings, dialogs, menus opened on Home | Opaque `elevated`; modal backdrop Tier C | Content panels remain fully opaque for readability. |
| Error / success banner | `surface` or `elevated` + `danger`/`success` icon and text; filled pill uses that color with `ink` label | Never color alone; no glow. |

---

## 8. Color Theory: Why These Rules Work

*Full source URLs for this section are listed in §10 (W3C WCAG/F83 and CSS Color 4, MDN, Material Design, Apple HIG, Microsoft Learn, Interaction Design Foundation, Spotify Design).*

### 8.1 Hue harmony: one cool arc, one dominant note per palette

Color harmony is the balanced relationship between colors on the wheel; the Interaction Design Foundation describes analogous schemes as neighboring colors that keep richness while feeling coherent, and recommends a **dominant color** with supporting accents rather than equal competition. These palettes apply that as a **dominant-hue cool scheme**:

- **Non-semantic hues live only on the blue→violet→pink arc (194–329°).** Blue anchors the cool end, violet bridges, pink/magenta warms the other end. No token wanders into orange/yellow or mint/teal-green.
- **Each palette has one dominant base hue** that tints `background`, `surface` and `elevated` (Violet Arc ~257°, Orchid Static ~295°, Cobalt Horizon ~223°, Ion Prism ~245°). The base stays at very low lightness, so it reads as black with a temperature, not as a colored block.
- **Accents are the next nearest strong notes on the same arc.** In Violet Arc, `accent` stays on the base hue and `accent2` steps ~64° to pink. In Orchid Static, pink leads and violet supports. In Cobalt Horizon, azure leads and violet bridges to the orchid-pink gradient end. In Ion Prism, violet and azure balance on either side of the indigo base.
- **The gradient may travel farther than a classic analogous trio, but only with an explicit midpoint.** Each play/progress gradient includes a violet or periwinkle center stop, so the transition is blue→violet→pink rather than a two-stop shortcut that can sag in the middle.
- **Semantic colors are a deliberate, tiny dissonance.** A true grass green (`success`, 128–134°) and a rose-red (`danger`, 348–354°) sit outside the cool arc so status reads instantly. They are restricted to small fills, icons and labels and never used as decoration.

### 8.2 Saturation in a dark UI: chroma is a spotlight, not wall paint

- **Dark surfaces first, and never pure black for app surfaces.** Material's dark-theme guidance uses dark grey rather than black so elevation and shadows can read, reserves bright colors for small surfaces, and warns that saturated colors can visually vibrate on dark backgrounds. Apple's Dark Mode guidance likewise recommends sufficient contrast and softening whites. These palettes use tinted near-blacks (`#050B1A` to `#120713`, HSL lightness 4.9–6.1% at the canvas) and raise lightness at each elevation step (to 13.3–16.7% at `elevated`) while generally easing saturation. Pure black is kept only for the video stage/letterbox, where content is the interface.
- **HSL saturation values near black exaggerate colorfulness.** Violet Arc's background is HSL 53.8% saturation, yet its RGB is `(10, 6, 20)` — only 20 levels of chroma. That is the point: a whisper of hue creates cohesion without emitting saturated light. Use HSL hue angles here for relationships, not as a perceptual uniformity claim.
- **Neon is allowed only as a light tint on a small area.** Accents, gradient stops and semantics sit at HSL lightness ≈67–88% (semantic fills ≈61–68%). There are no mid-tone saturated purple/pink/blue rectangles. This is why the palette feels neon while remaining readable: the contrast comes from lightness, and high chroma is concentrated in controls.
- **Area budget per screen:** roughly **85–90%** dark low-chroma surfaces, **8–12%** neutral text/icons and **≤5%** high-chroma signal (play/CTA gradient, progress fill, small accents, semantic hints). At most one gradient play/CTA and one gradient progress fill are prominent at once; everything else uses `text`, `muted`, `surface` and `elevated`.
- **Lift blue and violet accents.** Pure saturated blue on near-black sits at low luminance and can shimmer; the azure and lavender accents here are lifted in lightness (all accents clear ≥6.22:1 on `elevated`). Text stays tinted off-white (`#F2F7FF`–`#FFF4FB`), and metadata stays at ≥8.08:1 instead of being dimmed to a fashionable gray.
- **Hover and elevation never reintroduce large saturated fills.** `hover`, `border` and `elevated` stay tinted grays; neon is reserved for the signal layer, not for hovered rows or big cards.

### 8.3 Gradient safety: design for the weakest point

- **Contrast is luminance-based, not hue-based.** WCAG's contrast formula only compares relative luminances, so the safety of a gradient is set by the point where the fill is lightest or darkest relative to the glyph — not by its average or its endpoints. W3C technique F83 treats background images (and by extension CSS gradients) as needing sufficient contrast where text actually sits; testing only two flat colors is not enough.
- **Our measured weakest points:** `ink` on the play gradient never drops below **7.10:1** across 1,001 samples in any palette; the gradient body itself stays ≥5.94:1 against `elevated` and ≥7.10:1 against `background`; `progress-*` stays ≥3.05:1 against `track`. The play stops are slightly *darker* than the progress stops precisely so `ink` can reach AAA while the rail still clears non-text contrast against a lifted track.
- **Choose the glyph color from the weakest point.** On these play stops, white would measure only 1.82–2.78:1; `ink` at `#050B1A`–`#120713` measures 7.10–11.05:1. Spotify's "Better in Black" documents the same move on its green play button: switching the glyph to black moved contrast from a problem area to 10.9:1 and let the brand fill stay vibrant.
- **Hue path matters.** CSS Color 4 notes that sRGB interpolation is not perceptually uniform and can produce duller, uneven transitions, while Oklab/Oklch offer more perceptually even paths. We choose explicit three-stop sRGB hex gradients because they are predictable and testable; if a future implementation switches interpolation (for example `linear-gradient(in oklab, ...)`), it is a new color system and must be re-sampled end to end. Changing stops or direction on hover/focus is equally forbidden without re-testing.
- **Lightness is the load-bearing variable.** Progress gradients are lighter than play gradients on purpose: `play-2` in Violet Arc is only 1.92:1 on `track`, so reusing the play gradient for progress would fail. `track` is also lighter than a conventional dark rail on purpose so the rail itself clears 3:1.
- **Gradients never carry meaning alone.** Their meaning is "primary play action" or "played amount", and that meaning is also present in the play glyph/label and in the thumb/timecode. No body text is ever set on a gradient; no information is encoded only by the gradient's hue.

### 8.4 Glass opacity: tint does the contrast work, blur only softens

- **Blur is not darkening.** A `backdrop-filter` averages nearby pixels; a bright frame still leaves a bright composite behind the tint. That is why the rules measure against a pure white backdrop. At 78% `bg` (Tier A) the worst-case composite is `#3C414C`–`#463E47`; at 80% `surface` (Tier B) it is `#3C4455`–`#4A3D4D`. `muted` still clears AA on both (minimums 5.12:1 and 4.88:1). Lowering to 74% `bg` or 76% `surface` drops `muted` to 4.39–4.49:1 or 4.20–4.41:1 and fails.
- **Opacity floors are part of the palette, not styling preferences:** chrome ≥78% `bg`; pills/menus ≥80% `surface`; no text on Tier C. If more translucency is wanted, add a neutral darkening scrim under the glass and re-run the worst-case composite.
- **Glass is a chrome material, not a content material.** Apple's HIG describes materials as a functional layer for controls/navigation above content and warns that thinner materials give less text contrast; Microsoft's Acrylic guidance says to use acrylic for transient surfaces, avoid multiple or adjacent panes, avoid large background surfaces, and specifically warns against accent-colored text on acrylic because it can fail legibility. Our tiers follow all of those limits.
- **Why no accent text on glass:** worst-case accent contrast on Tier B glass is 3.76–4.64:1 and accent2 is 4.30–5.59:1, so some palette/tier pairs fall below 4.5:1 for normal text. Text on glass stays white/off-white; accent is limited to non-text indicators and still clears 3:1. This mirrors the Microsoft Acrylic "don't place accent-colored text over acrylic" rule.
- **Performance and fallback are accessibility features.** Blur is GPU-intensive and can shorten battery life; native Windows materials fall back to solid colors when transparency effects are off, Battery Saver is active, Remote Desktop is used, hardware is insufficient, or high contrast is on. Our CSS mirrors those triggers with `@supports` and `prefers-reduced-transparency`; the `.96` solid fallback raises text contrast above 15:1.
- **Fixed blur radii and saturation keep the system predictable.** 12 px (scrim), 20 px (pills), 24 px (bands), `saturate(140%)`; larger radii smear subtitles and controls, raise GPU cost, and hide the footage the user is watching.

### 8.5 No-orange / no-mint audit

| Forbidden family | Approx. HSL hue band | Why it is excluded | What replaces it |
| --- | --- | --- | --- |
| Orange / amber / yellow | 20–65° | VLC-orange association; breaks the cool arc and looks warm in a way Richard rejected | Warmth comes from pink/magenta at **309–329°** (play ends, `accent2`, `progress-3`), never from orange. `danger` is held at **348–354°** (rose-red). |
| Mint / teal-green | 150–178° | Mint Condition is rejected; green-cyan reads as the old direction | Cyan-blue progress starts are pinned to **194–204°** (blue side of cyan). `success` stays at **128–134°**, a yellow-leaning grass green. |

**Audit result across all tokens and both gradients:** non-semantic hues span **194.0–328.6°**; `success` spans **127.7–134.0°**; `danger` spans **347.8–354.1°**. No token occupies 0–127°, 135–193° or 355–360°. Both play and progress gradients stay inside the cool arc, and success/danger never share a gradient with brand neon.

### 8.6 Semantics, color vision and state

- Red-green color-vision deficiency affects a noticeable share of users, and pink/rose tones can also converge for some viewers. Therefore semantic colors never stand alone: error = `danger` + warning/error icon + message; success = `success` + check icon + label; selected = `accent` + check/underline/weight change; focus = visible ring. This is exactly the "color is not the only visual means" requirement of WCAG 1.4.1.
- In Orchid Static, reserve `danger` for error/destructive states and never use the pink `accent` to signal an error. In all palettes, `success` and `danger` are flat, small and icon-supported; they never become decorative gradients or glows.
- `accent` and `accent2` are functional tokens, not a two-color decoration kit. If a control needs a second emphasis, use weight, fill or icon before adding another hue.

---

## 9. QA Checklist Before Implementation Is Called Done

1. **Token audit:** every text/icon pairing is checked against `background`, `surface` and `elevated`; no ad-hoc hex values exist outside §3.
2. **Gradient audit:** play and progress are sampled across 0–100% (not just at stops); white-on-play is absent; hover/focus/active do not alter stops; forced colors replace gradients.
3. **Glow audit:** only play/CTA, selected card/row and progress thumb glow; no glowing text, ambient blobs, semantic glow, or pulsing loops; focus ring is present with glow removed; reduced-motion disables transitions/transform.
4. **Glass audit:** test a pure white video frame, a dark frame, subtitles and a paused bright still at 100%, 125% and 150% scaling. Confirm alpha floors, no accent text on glass, no glass-on-glass, solid fallback, and no seek rail directly on glass.
5. **No-orange/no-mint audit:** re-run the hue scan if any new token is added; non-semantic 194–329°, success 128–134°, danger 348–354°.
6. **Color-vision audit:** inspect grayscale and deuteranopia/protanopia simulations; selected/success/danger/focus must remain identifiable by icon, label or ring.

---

## 10. Sources

1. W3C, **Web Content Accessibility Guidelines (WCAG) 2.2** — https://www.w3.org/TR/WCAG22/
2. W3C WAI, **Understanding SC 1.4.3: Contrast (Minimum)** — https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html
3. W3C WAI, **Understanding SC 1.4.11: Non-text Contrast** — https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast.html
4. W3C WAI, **Understanding SC 1.4.1: Use of Color** — https://www.w3.org/WAI/WCAG22/Understanding/use-of-color.html
5. W3C WAI, **Technique F83: Failure of SC 1.4.3 and 1.4.6 due to background images without sufficient contrast** — https://www.w3.org/WAI/WCAG22/Techniques/failures/F83
6. W3C, **CSS Color Module Level 4 — Color Interpolation** — https://www.w3.org/TR/css-color-4/#interpolation-space
7. MDN, **`<color-interpolation-method>`** — https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Values/color-interpolation-method
8. MDN, **`linear-gradient()`** — https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Values/gradient/linear-gradient
9. MDN, **`prefers-reduced-transparency`** — https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/At-rules/@media/prefers-reduced-transparency
10. MDN, **`backdrop-filter`** — https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Properties/backdrop-filter
11. Material Design (M2), **Dark theme** — https://m2.material.io/design/color/dark-theme.html
12. Material Design 3, **Color roles** — https://m3.material.io/styles/color/roles
13. Material Design 3, **Color & contrast** — https://m3.material.io/foundations/designing/color-contrast
14. Apple Human Interface Guidelines, **Dark Mode** — https://developer.apple.com/design/human-interface-guidelines/dark-mode
15. Apple Human Interface Guidelines, **Materials** — https://developer.apple.com/design/human-interface-guidelines/materials
16. Microsoft Learn, **Acrylic material** — https://learn.microsoft.com/en-us/windows/apps/design/style/acrylic
17. Microsoft Learn, **Materials in Windows apps** — https://learn.microsoft.com/en-us/windows/apps/develop/ui/materials
18. Interaction Design Foundation, **Color Harmony** — https://www.interaction-design.org/literature/topics/color-harmony
19. Interaction Design Foundation, **Color Theory** — https://www.interaction-design.org/literature/topics/color-theory
20. Spotify Design, **Better in Black: Rethinking our Most Important Buttons** — https://medium.com/spotify-design/better-in-black-rethinking-our-most-important-buttons-fec71d48a190
21. WebAIM, **Contrast and Color Accessibility** — https://webaim.org/articles/contrast/
