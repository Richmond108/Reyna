# Settings Richness & Accent Gradients: Staying Premium Without Going Gaudy

**Project:** Windows media player (working title) · `E:\MediaPlayer`  
**Date:** 2026-12-19  
**Status:** Decision brief for the Settings mockups (`settings2-*` → next revision)  
**Brief:** `settings2-*.png` is clean and black but feels like it is “missing something”. Buttons, toggles, selected segments and radios are all solid `#A78BFF`. Gradient B (soft top radial gray `#222429` fading to `#060607`) has been approved by Richard. Decide: where an Ion Prism gradient is tasteful vs gaudy in Settings, where solid accent must stay, whether empty black space needs decoration, what light/edge/elevation layers to add, whether noise helps, and how to keep WCAG contrast. Give exact tokens, CSS, three named options and one verdict.  
**Companions:** [color.md](color.md) (Ion Prism tokens, gradient/glow/glass rules) · [settings-background.md](settings-background.md) (background B lineage, platform review) · [settings-research.md](settings-research.md) (Settings IA, buttons, shells) · [ui-principles.md](ui-principles.md) (A7, A10, A12, A13, M15) · mockups `docs/designs/src/settings2-*.html`  
**Method:** Official platform guidance and shipped/open product sources were reviewed first, then local mockup CSS was audited. `[D]` = official design guidance or documentation; `[S]` = shipped/open source or theme file; `[E]` = third-party measurement or analysis; `[R]` = recommendation in this document. All ratios use the WCAG 2.x relative-luminance formula on sRGB hex values, rounded to two decimals, with pass/fail judged on the unrounded value. Gradient minima were sampled at 1,001 points from 0–100% in sRGB. Thresholds: **4.5:1** normal text, **3:1** large text/UI components/graphics, **7:1** AAA text.

---

## 0. Verdict

### Ship Option 1 — **Silent Prism**

**The current Settings mockups are not flat because the primary button, toggles or segments lack a gradient. They are flat because the shell lacks light, edge definition and tonal separation.** Adding Ion Prism to more controls would make Settings louder, not richer.

1. **Keep Gradient B as approved** (`#222429 → #060607`, top radial) on the Settings **window shell only**. Let it show through the title bar, sidebar and pane; keep cards, inputs and controls opaque.
2. **Keep every state-bearing accent control solid `#A78BFF`** with `#060607` ink: primary CTA, toggles, selected segments, radios, check badges, active-nav icon/check, selected-card borders, accent icons and the focus ring.
3. **Do not put the Ion Prism gradient on any control in Settings by default.** Chromatic gradient is allowed on the 26 px window logo mark, the 68 px About hero app mark, and the theme/player preview artwork (content/logotype, not controls). Outside Settings, the Player play button, Home primary CTA and playback progress keep their existing canon gradients.
4. **Do not add colored glow, glass, animated texture or decorative blobs.** Add richness through: approved top light, a lit 1 px shell edge, quiet card hairlines, inset top highlights, raised vs recessed control surfaces, a clear control boundary (`#6E6E7A`), the floating-window shadow, and unchanged typography/spacing/composition.
5. **Treat empty space as quiet, not unfinished.** Do not fill the lower pane with decoration. The approved B light, pinned sidebar footer and top-aligned 800 px column make the space intentional. If a sparse page feels thin, add real content (About build metadata, licences, links), never filler cards, tips or watermark art.
6. **Fix one real accessibility bug in the current mockups:** the Settings slider fill uses `#A78BFF` on `#6863AB`, only **1.96:1**. Use solid `#F5F5F7` text-fill on `#6863AB` (**4.87:1**). Do not solve it with the playback progress gradient; gradient progress keeps its playback meaning.
7. **Noise is not a decoration here.** Visible grain on near-black reads as a dirty screen or compression noise and shrinks contrast. Only an optional, static monochrome anti-banding dither on the shell at **3% opacity (4% hard cap)** is justified; zero noise on cards, controls, text or images.

| Richard’s question | Answer |
| --- | --- |
| Should primary buttons use the Ion Prism gradient? | **No by default — solid `#A78BFF` + `#060607` ink.** If one gradient moment is explicitly wanted, cap it at About → **Check for updates** only (Option 2, “One Prism CTA”, the ceiling). |
| Should accent controls use it? | **No.** Toggles, selected segments, radios, check badges, selected-card borders, accent icons and focus rings stay solid `#A78BFF`. |
| Does pure-black empty space need design? | **It needs light and composition, not objects.** B already supplies the light; keep the footer anchor, top alignment and real content; leave the rest empty. |
| Is the window missing something? | **Yes: the approved B light plus lit edges and surface layering.** Not more purple, not glow, not texture. |
| What about noise? | **Invisible anti-banding dither only** on the B shell at 3% (max 4%); visible texture hurts on near-black. |
| What about progress? | **Player playback progress keeps the 90° Ion Prism progress gradient.** Settings sliders are not playback progress: solid `#F5F5F7` fill on `#6863AB`, never a gradient. |

**Three named options at a glance:** **Silent Prism** (ship), **One Prism CTA** (allowed ceiling if a gradient action is demanded), **Prism Controls** (reject — gradient on CTA + toggles + segments + sliders). Full specs in §7.

---

## 1. Why Premium Dark Settings Feel Rich Instead of Flat Black

The strongest dark UIs are not “black plus purple”. They are built from **light logic, tonal steps, crisp edges, and aggressive accent rationing**. Across the reviewed systems, six mechanisms repeat:

1. **A tonal ladder, not one black.** Apple HIG uses dimmer *base* vs brighter *elevated* system backgrounds to make depth legible. Material 3 replaced elevation overlays with flat tonal `surface` / `surface-container-*` roles and warns that vivid fills over large dark surfaces are too loud. Windows 11 states that darker colors mean less-important surfaces and important surfaces are lighter/brighter. Linear’s 2026 refresh deliberately dimmed the navigation sidebar so the work area takes precedence. Flat black fails because there is no next step up.
2. **Lit edges and hairlines carry more depth than black drop shadows.** Raycast’s dark system uses near-black `#07080A`, a tight grey ladder, low-alpha white hairlines and inset highlights; its product pages are ~98% achromatic with one coral accent. Windows 11 pairs elevation with 1 px contours (“stroke width: 1”) and warns that overusing shadows creates noise. Linear’s 2026 refresh *softened and reduced* borders so “structure should be felt not seen”. Fluent 2 splits elevation into a sharp key shadow plus a soft ambient shadow, and Windows uses strokes instead of key shadows.
3. **An implied light source from above.** Top-lit gradients, inset top highlights on cards/buttons and a soft outer window shadow make surfaces feel machined and physically ordered. Linear moved its default dark theme from cool blue-ish gray to a warmer neutral gray “still crisp, but less saturated”. Arc’s Space themes and Raycast’s Theme Studio treat atmosphere as a owned surface treatment, not random color. B (`#222429 → #060607`) is exactly this move for Settings: a single neutral top light, not colored wallpaper.
4. **Raised vs recessed surfaces.** Premium dark control systems distinguish a **card** (opaque, hairline, top highlight, no outer shadow), a **raised control** (lighter fill, stronger edge, top highlight), a **well** (lighter fill + inner shadow or groove), and a **filled state** (bright accent + ink + top edge). This is why controls can read as tactile even when no shadow is visible.
5. **Accent is a spotlight, not wall paint.** Fluent 2 says use shared colors sparingly and avoid brand colors on large surfaces because they dilute hierarchy. Windows says accent “is used sparingly to highlight important elements and convey information about an interactive element’s state”. Material 3 says a filled button should be used sparingly, ideally one action per page. Apple says keep prominent buttons to one or two per view. Linear reduced the amount of blue entering its theme calculations; Discord keeps one Blurple for the single primary action; OBS’s Yami theme uses a flat navy/grey ramp with a solid dark-blue primary, 2 px radii and no control gradients.
6. **Gradients are occasional brand/atmosphere moments, not button material.** Spotify’s product play button is a solid green with a black glyph (`Better in Black`, 10.9:1); gradients belonged to campaign work such as the 2020 Wrapped gradient crafted by the brand team, and its archived identity guidance calls gradients best “in moderation”. Arc lets users pick a color/gradient — and optionally intensity/graininess — for a **Space theme**, while its measured Settings window is flat tinted panels with flat controls. Raycast offers background color **or gradient** inside Theme Studio as an opt-in theme; Discord offers gradient custom themes to Nitro subscribers (up to five colors plus direction) — not as default Settings button paint. Linear’s brand-forward aesthetic still builds settings from neutral surfaces and one interaction accent.

### 1.1 Review table

| Source | Surfaces & depth | Accent / gradient behavior | Takeaway for Settings |
| --- | --- | --- | --- |
| **Apple HIG — Dark Mode / Buttons** `[D]` | Base vs elevated background pair; brighter elevated surfaces advance; custom colors need light/dark and increased-contrast variants. | Prominent buttons get accent fill; keep prominent buttons to 1–2 per view; style (not size) carries hierarchy. | Use two clear surface tiers + one prominent action; don’t paint the content with accent. |
| **Material 3 — Color roles, Elevation, Buttons** `[D]` | Five flat `surface-container-*` roles; tonal difference is default elevation; shadows only when separation/protection needs them; avoid pure black in app surfaces and vivid large fills. | Filled button = high emphasis, ideally one per page; tonal/outlined/text for lower emphasis. No gradient button role. | A neutral tonal ladder + sparing filled accent is the Material answer; gradients are not a depth tool. |
| **Fluent 2 / Windows 11** `[D]` | Neutral palette grounds the UI; six shadow depths (key + ambient); Windows uses **1 px strokes/contours** with elevation; only pointer/keyboard state changes stroke thickness for focus, not color alone. | Brand/shared colors are for buttons, CTAs and selected states; use sparingly, never large surfaces. Accent “used sparingly” to indicate state. | Add 1 px edges, subtle top highlights and a coherent window shadow; reserve accent for state/action. |
| **Linear** `[D/E]` | 2026 refresh: dimmer sidebar, compact chrome, fewer/softer separators; dark theme moved toward warmer neutral gray. 2024 system derives elevations from LCH (base, accent, contrast). | Chrome blue heavily limited; accent reserved for interaction; gradients live in brand/hero imagery, not settings chrome. | Richness can come from hierarchy and restraint; don’t let every element compete. |
| **Raycast** `[D/E]` | Near-black `#07080A`; tiny neutral ladder; 1 px low-alpha white hairlines; inset highlights and keycap-like pressed depth rather than drop shadows. | One coral accent, sparse; white CTA is the universal primary action on web; gradient/color background is a **Theme Studio** feature, not settings-button paint. | Hairlines + inset light + a tiny tonal ladder read premium without color; gradient belongs to user-selected canvas themes. |
| **Arc** `[D/E]` | Measured Settings window: flat tinted panels, cards, hairline borders, flat buttons; Space window may be a full gradient over material. | Users pick color/gradient — and can add intensity/graininess — for **Space themes**; Settings controls remain flat and dark/high-contrast. | Separate expressive canvas from utility Settings. Gradient/grain is a canvas theme feature, not a control texture. |
| **Spotify** `[D]` | Dark surfaces with neutral hierarchy; Encore cross-platform button hierarchy. | Play button uses solid Spotify green + black glyph (10.9:1); gradients appear in campaign moments such as Wrapped and identity guidance says “in moderation”. | A single solid accent action is more recognizable and accessible than a multicolor control. |
| **Discord** `[D]` | Default themes (Ash, Dark, Onyx) use layered slate/dark greys; flat panels in Settings. | Single Blurple `#5865F2` for primary actions/active states; gradient themes (2–5 colors + direction) are opt-in Nitro custom themes. Branding button guidance stresses pre-vetted contrast. | Keep the action color singular; custom gradients are a personalization layer, not default chrome. |
| **OBS** `[S]` | Yami (default): navy-tinted dark grey ramp, 2 px radii, flat QSS surfaces; selected list row uses solid dark blue; hover/pressed shift solid greys. | No gradient skin on primary Settings controls; colors are solid state fills. Community themes add gradients only as opt-in personalization. | Even dense, long-dwell desktop tools stay flat by default; selection works as a solid fill. |

**Synthesis:** the patterns that make a black UI feel expensive are **lighting, tight tonal steps, crisp edges, spacing/alignment, and accent scarcity**. The patterns that make it feel cheap are **saturated wall fills, glows on every state, rainbow gradients on repeated controls, and decoration used to fill empty space**.

### 1.2 What is actually flat in `settings2-*`

- `.window`, `.pane`, `.tbar` and `.side` are all flat `#060607` / `#0F0F11`; the top radial light approved as B is **not present** in the current `settings2-*` CSS.
- `.card` is `#0F0F11` with a `#2A2A2F` hairline and **no top highlight**. On near-black, a 1.34:1 card outline and 1.06:1 fill step are technically present but perceptually faint.
- Control edges (`.select`, `.seg`, `.btn-soft`, off switches) use `#33333A` (**1.53:1** against a card). Controls need a more legible boundary than cards.
- Toggles, selected segments and the About CTA are all the same flat `#A78BFF`; with no light layers around them, the accent has to carry both “brand” and “state” alone and feels stamped on.
- The Appearance slider fill is `#A78BFF` on `#6863AB` — **1.96:1**, below the 3:1 non-text threshold (§5.3).

The fix is therefore structural, not “more gradient”.

---

## 2. Where a Gradient Accent Is Tasteful vs Gaudy in Settings

### 2.1 Decision matrix

| Element | Gradient? | Exact treatment | Why |
| --- | --- | --- | --- |
| **26 px window logo mark**, 68 px About app mark, theme/player preview artwork | **Tasteful — existing exception** | `--grad-play` 135°, `#5DCCFF 0% → #9390FF 50% → #FF7BCB 100%`; `--ink` glyph; 1 px white inset highlight | Logotype/content illustration; small area; not a state carrier. Previews already depict each theme’s play button/progress. |
| **About “Check for updates” primary CTA** | **Optional ceiling only; solid is the recommendation** | Solid `#A78BFF` + `#060607` ink by default. If Option 2 is chosen: `--grad-play`, ink label, no border, at most **one** in all of Settings | One gradient action could be a deliberate brand moment, but B + the About app mark already supply atmosphere; every platform review keeps settings primary buttons solid. |
| **Any future confirmation dialog primary** | **Solid only** | `#A78BFF` + ink; if destructive, `#FF587A` + ink and icon + verb | Dialogs are repeated utility moments; destructive gradients confuse semantics. |
| **Toggle switch** | **Gaudy — never** | On: solid `#A78BFF`, ink thumb, 1 px white 20% top highlight; off: `#202024` with `#6E6E7A` 1 px ring + `#8E8E99` thumb | Repeated 40 × 24 control. A 3-stop gradient shows different hue slices depending on position, turning state into a color lottery and spending accent area on every row. |
| **Selected segment** | **Gaudy — never** | Solid `#A78BFF`, ink label, top highlight, plus weight/check cue where width allows; container `#18181B` with inner well | A segmented control is a set of mutually exclusive states, often 7 items wide. Solid fill is one unambiguous “this one”; a gradient makes the choice brighter than its label and fails at narrow widths. |
| **Radio dot / check badge / selected-card border** | **Gaudy — never** | Solid accent fill/1 px border + ink check; selected card body becomes `#18181B` | Tiny marks and 1 px lines cannot carry a 3-stop gradient cleanly; shape + check are the state cue. |
| **Focus ring** | **Never** | `outline: 2px solid #A78BFF; outline-offset: 2px;` (no gradient, no glow) | A focus indicator must be a uniform, high-contrast edge around any shape. Gradient borders require mask hacks and vary in contrast; ring must remain independent of background. |
| **Settings slider fill** (opacity, mini-player opacity, etc.) | **No gradient — and not flat accent either** | Fill `#F5F5F7` on `#6863AB` track; 14 px `#FFFFFF` thumb with 2 px `#0F0F11` ring | It is a value control, not playback progress. `#A78BFF` on `#6863AB` is **1.96:1** (fails). The progress gradient is reserved for played time so its meaning stays unique. |
| **Player played-progress / Continue Watching progress** | **Tasteful — outside Settings, unchanged** | 90° `--grad-progress`: `#7AE0FF 0% → #D0C0FF 50% → #FFB3DF 100%`; minimum **3.19:1** vs `#6863AB` | Canonical playback semantics; lighter stops exist specifically to clear 3:1 against the lifted track. |
| **Body/heading text, gradient text, cards, nav, section backgrounds, generic icons** | **No** | Use `--text`, `--muted`, `--surface`, `--elevated`, solid `--accent` icons | Readability + area budget; gradients on any of these is decoration without meaning. |

### 2.2 Why toggles and segments are the line you do not cross

- **Hue-at-position:** A 135° cyan→violet→pink gradient on a 40 px toggle reveals only a narrow slice of the ramp. Two toggles at different x-positions or widths can appear cyan-ish, violet-ish and pink-ish while all meaning the same “on”. Solid `#A78BFF` is instantly recognized everywhere.
- **Area budget:** A Settings page can show 5–7 toggles plus a 7-step segment. Filling every `on` state with a 3-stop neon gradient pushes high-chroma signal well past the ~5% screen budget and turns Settings into a lighting console.
- **State hierarchy:** Gradient is your highest-energy asset: it marks the one place to **act** (Play / primary CTA). If every selected segment and toggle also burns that energy, the primary action has nothing left to signal “this is the next step”.
- **Contrast verification cost:** Each gradient control must be sampled across every stop and size; hover/focus/disabled states must not shift stops. Solid accent has one measured value (`#060607` on `#A78BFF` = **7.50:1**) across every control.
- **Taste test:** one chromatic gradient on the About app mark/CTA can be a signature. The same gradient on 12 switches is candy. **A gradient should be the punctuation, never the grammar.**

---

## 3. Approved Gradient B, Empty Space, and Noise

### 3.1 Exact Gradient B recipe

Richard approved B as a **soft top radial gray `#222429` fading to `#060607`**. The existing `settings-gradient-b.html` only composites `rgb(34 36 41 / .35 → .22 → 0)` over `#060607`, which peaks near `#101012` — far darker than the approved peak. The next mockup revision should use the literal approved peak, with an explicit midpoint so the falloff is controlled:

```css
/* Approved Gradient B — Settings shell only, opaque, static */
.window {
  background-color: #060607; /* flat fallback */
  background-image: radial-gradient(
    ellipse 70% 58% at 50% 0%,
    #222429 0%,     /* approved top peak */
    #141519 46%,    /* explicit midpoint */
    #060607 78%     /* reaches floor before the pane is half-tall */
  );
  background-repeat: no-repeat;
}
```

- **Peak / midpoint / floor:** `#222429` at the top center, `#141519` at 46% of the ellipse radius, `#060607` from 78% outward. On a 1120 × 672 window the visible light finishes in the upper third; the lower 40–45% of the window is flat `#060607`.
- **Where it shows:** title bar, sidebar and pane background are transparent so B is visible; cards, inputs, toggles, menus and content remain opaque. Never place body text or a slider rail directly on the top peak (track on `#222429` is only **2.93:1**).
- **Why a neutral grey, not violet:** B is *lighting*, not a second accent. The only chromatic gradients in the chrome remain the 26 px logo and optional Option 2 CTA; the accent budget stays intact.
- **Contrast:** at the peak `#222429`, `text` is **14.26:1**, `muted` **6.67:1**, `accent` **5.75:1**, `accent2` **8.55:1**, `danger` **5.12:1**, `success` **9.19:1** — all pass AA/AAA text where applicable. `muted` drops from AAA to AA at the exact peak; actual heading/sidebar text sits lower/left where the composite reaches `#141519` (**7.84:1**). If strict AAA for muted text over *every* exposed pixel is required, lower the center stop to `#1E2024` (**7.01:1**); keep `#222429` otherwise because it is the approved value.
- **Fallback:** no `radial-gradient` support, `prefers-contrast: more`, or `forced-colors: active` → flat `#060607`; forced colors → `Canvas` / `CanvasText`. No transparency mode needed because every layer is opaque.
- **Canon note:** this is an explicit Richard-approved exception to `color.md` §5.1 (“no gradients on page backgrounds”) and applies **only** to this Settings window shell. It does not license gradients on cards, panels, rows, controls or other surfaces.

### 3.2 Does pure-black empty space need design?

**No. It needs better light and composition, not objects.**

- **The approved B background is the design for empty space.** A flat `#060607` expanse feels like an empty canvas; the same expanse under a top-lit `#222429 → #060607` radial and inside a 1 px lit window frame feels like a dim, machined room. That is the “missing something”.
- **Anchor it with real structure.** The sidebar footer (“Changes saved automatically”) pinned bottom-left, the top-aligned 800 px content column, consistent 20–24 px vertical rhythm and a stable window position do the composing. The lower pane is allowed to be empty; mature Settings windows across Linear, Raycast, Chrome, Spotify and Telegram all end and leave whitespace.
- **If a specific page feels thin, add real content, not filler:** About should carry real build/version metadata, licences/credits and working links; Appearance should carry live theme previews and sliders; General/Playback should carry only real choices. Do not stretch cards, duplicate controls, add “Did you know?” tips, placeholder stats, watermark logos, decorative stars/orbs, gradient text, extra cards, or a persistent illustration to fill height.
- **Never darken B to `#000000` to “make the black cleaner”.** Pure black is for the video stage letterbox; Settings lives at `#060607` so the tonal ladder, hairlines and window shadow remain visible. Pure black plus a saturated accent is exactly the harsh “neon on void” look we are avoiding.
- **No motion in the empty space:** no breathing gradient, drifting grain, parallax, hover-reactive glow or looping sheen. Static light is calm; animated atmosphere is a launcher gimmick.

### 3.3 Noise / texture on near-black: verdict

**Visible grain hurts. Invisible anti-banding dither, only on the B shell, helps if it is genuinely needed.**

- **Why visible texture hurts near-black:** on a `#060607–#222429` surface, bright specks are far more conspicuous than on a light surface; at 5%+ opacity noise reads as dirty glass, video compression or a cheap paper texture, and it starts cutting `danger` contrast (worst-case 5% white speck over `#222429` drops `danger` to **4.42:1**, failing AA). It also fights the crisp, machined precision that Linear/Raycast-style dark UI gets from clean edges.
- **Where subtle noise genuinely helps:** an 8-bit radial gradient from `#222429` to `#060607` crosses only ~30 code levels over hundreds of pixels, so 6-bit+FRC laptop panels, OLED near-black processing and low-brightness viewing can show banding. A **static monochrome dither** breaks the steps into sub-visible variation. Gradient/grain guides recommend keeping dither at roughly 2–6% on dark gradients and invisible at arm’s length; the dark-UI caveat is that near-black grain must stay much more conservative than on light surfaces.
- **Exact rule for Settings:**
  - Apply dither **only** as a `::before` layer on `.window` over the B gradient, tiled 160 px SVG `feTurbulence` (monochrome, `soft-light`, `opacity: .03`, **hard cap .04**).
  - **Never** put noise on cards, controls, inputs, sliders, text, images or preview artwork. If the noise is visible at arm’s length, it is too strong; remove it rather than lowering the base contrast.
  - Static only — no animation. Hide under `forced-colors` and `prefers-contrast: more`. Test on a 6-bit+FRC laptop and an OLED at 100%, 125% and 150% scaling; if banding is already absent, dither is optional and may be set to `0`.
  - Worst-case contrast with 3% white dither over `#222429` is still safe: `text` **13.09:1**, `muted` **6.12:1**, `accent` **5.28:1**, `danger` **4.70:1**, `success` **8.43:1**. At 4% `danger` is **4.56:1**; at 5% it fails (**4.42:1**). Treat **4% as the absolute ceiling**.
- **Not a texture feature:** no paper grain, scanlines, dot grids, frosted glass or “noisy cards”. The only permitted grain is the invisible dither layer described above.

---

## 4. Borders, Highlights, Shadows and Elevation Layers

### 4.1 The light model

Settings gets **one implied light source from above**. It creates four surface states:

1. **Floating shell** — B top light, 1 px `#33333A` edge, 7% top inset highlight, large neutral outer shadow. This is the **only large shadow** in Settings.
2. **Flat content layers** — title bar, sidebar and pane are transparent over B, separated by 1 px `#2A2A2F` hairlines. No blur, no glass, no extra panels.
3. **Opaque cards** — `#0F0F11` fill, 1 px `#2A2A2F` border, 4% white top inset highlight, **no outer drop shadow at rest** (A13). The top highlight is the “lit edge”; the hairline is structure only.
4. **Controls** — raised controls use `#18181B` + stronger control-edge `#6E6E7A` + 4.5% top highlight; segmented tracks and off switches use a soft inner well; active/filled controls use solid `#A78BFF` + ink + 20% top highlight.

**No colored glows in Settings.** No purple halo on the CTA, selected cards, toggles or focus rings. Glow belongs to the Player (play button, progress thumb) per `color.md` §6; in Settings it turns the neutral shell into cotton candy and competes with B’s light.

### 4.2 Exact values

| Layer | Fill | Edge / border | Inset highlight | Outer shadow | Notes |
| --- | --- | --- | --- | --- | --- |
| **Window shell** | `#060607` + B radial (`#222429 0% → #141519 46% → #060607 78%`) | `1px solid #33333A` | `inset 0 1px 0 rgb(255 255 255 / .07)` | `0 32px 80px rgb(0 0 0 / .70), 0 10px 28px rgb(0 0 0 / .52)` | Only large shadow. Dither overlay optional at 3% (max 4%). |
| **Title bar / sidebar / pane** | `transparent` (B shows through) | Bottom/right divider `#2A2A2F` | none | none | Sidebar footer anchors bottom-left; no glass/blur. |
| **Card at rest** | `#0F0F11` | `1px solid #2A2A2F` | `inset 0 1px 0 rgb(255 255 255 / .04)` | **none** | 12 px radius. A13: static cards get no outer shadow. |
| **Interactive card hover** (theme tile, option card) | `#18181B` | `#464650` | `inset 0 1px 0 rgb(255 255 255 / .045)` | none | Use only on genuinely clickable cards; never hover a static card. |
| **Selected card / theme tile** | Card body/preview stays; selected footer/body `#18181B` | `1px solid #A78BFF` | `inset 0 1px 0 rgb(255 255 255 / .05)` | none | Must also show check badge / selected label / radio; border never alone. |
| **Active nav item** | `#18181B` | none | `inset 0 1px 0 rgb(255 255 255 / .045)` | none | Accent icon + trailing check + `#F5F5F7` label. |
| **Raised field / select / secondary button** | `#18181B` | `1px solid #6E6E7A` | `inset 0 1px 0 rgb(255 255 255 / .045)` | none | Control boundary passes 3:1 on `#0F0F11`, `#18181B`, `#202024` and even `#222429`. Hover: fill `#202024`, border `#8A8896`. |
| **Recessed segmented track** | `#18181B` | `1px solid #6E6E7A` | none; inner shadow `inset 0 1px 2px rgb(0 0 0 / .35)` | none | Selected segment sits above the groove. |
| **Off switch** | `#202024` | inset ring `#6E6E7A` (1 px) + inner shadow `inset 0 1px 2px rgb(0 0 0 / .35)` | none | none | Thumb `#8E8E99`; thumb is 5.01:1 against track. |
| **On switch / selected segment / check badge** | `#A78BFF` | none | `inset 0 1px 0 rgb(255 255 255 / .20)` | none | Text/thumb/check = `#060607` ink. No gradient. |
| **Primary CTA (default verdict)** | `#A78BFF` | none | `inset 0 1px 0 rgb(255 255 255 / .26)` | `0 2px 5px rgb(0 0 0 / .45)` | 40 px tall, 10 px radius. Hover lifts 1 px + neutral shadow deepens; active scales .98. No colored halo. |
| **Settings slider rail / fill / thumb** | Rail `#6863AB`, fill `#F5F5F7` | none | none | none on rail; thumb `0 0 0 2px #0F0F11` | Fill 4.87:1 on track; thumb white 5.30:1 vs track. Sliders live inside opaque cards only. |

### 4.3 Why `#6E6E7A` is the control edge, not `#33333A`

`#33333A` is the right color for the window shell edge and decorative card hierarchy, but it is only **1.53:1** against a `#0F0F11` card. That is fine for a grouping hairline, not for the boundary of an interactive field/segment/secondary button. `#6E6E7A` is the dimmest neutral on the ladder that clears 3:1 across every surface it can touch:

- `#6E6E7A` vs `#060607`: **4.03:1**
- vs `#0F0F11` (card): **3.81:1**
- vs `#18181B` (elevated): **3.52:1**
- vs `#202024` (hover): **3.23:1**
- vs `#222429` (B peak): **3.09:1**

Hover edge `#8A8896` measures **5.51:1** on `#0F0F11` and **4.47:1** on B peak. It is still a quiet neutral gray line, not a white outline; it simply makes controls look deliberate and readable. Cards stay at `#2A2A2F`; do not apply `#6E6E7A` to every card or divider or the quiet hierarchy collapses.

---

## 5. WCAG Contrast Verification

### 5.1 Background B and surface ladder

| Surface | Hex | `text` `#F5F5F7` | `muted` `#A9A9B4` | `accent` `#A78BFF` | `accent2` `#5FCCFF` | `danger` `#FF587A` | `success` `#5FE07A` |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| B peak (top center) | `#222429` | 14.26 | 6.67 | 5.75 | 8.55 | 5.12 | 9.19 |
| B midpoint (46%) | `#141519` | 16.76 | 7.84 | 6.76 | 10.05 | 6.02 | 10.80 |
| B floor / canvas | `#060607` | 18.60 | 8.70 | 7.50 | 11.16 | 6.68 | 11.99 |
| Card / sidebar | `#0F0F11` | 17.59 | 8.23 | 7.09 | 10.55 | 6.32 | 11.33 |
| Selected / elevated | `#18181B` | 16.27 | 7.61 | 6.56 | 9.76 | 5.85 | 10.49 |
| Hover | `#202024` | 14.91 | 6.97 | 6.01 | 8.94 | 5.36 | 9.61 |
| B peak + 3% worst-case white dither | ≈ `#292B2F` | 13.09 | 6.12 | 5.28 | — | 4.70 | 8.43 |
| B peak + 4% worst-case white dither | ≈ `#2B2D32` | 12.70 | 5.94 | 5.12 | — | 4.56 | 8.18 |
| B peak + 5% worst-case white dither | ≈ `#2D2F34` | 12.31 | 5.76 | 4.97 | — | **4.42 fail** | 7.93 |

- Every token passes AA on every opaque layer. `text` and `muted` clear AAA on cards/elevated; `muted` is AA (not AAA) at the exact B peak, as noted in §3.1.
- Dither ceiling is **4%** for worst-case white specks; 3% is the recommended value. The flat hex values, not the noise average, are the canonical contrast basis; the dither rows are an extra guardrail.

### 5.2 Ion Prism primary gradient (Option 2 CTA only; existing Player/Home canon unchanged)

`--grad-play = linear-gradient(135deg, #5DCCFF 0%, #9390FF 50%, #FF7BCB 100%)`; sRGB interpolation; sampled at 1,001 points.

| Check | Value | Verdict |
| --- | --- | --- |
| `ink #060607` on `play-1 #5DCCFF` / `play-2 #9390FF` / `play-3 #FF7BCB` | 11.14 / 7.40 / 8.63 | AAA text at every stop |
| `ink #060607` on full gradient, weakest sample (min–max) | **7.40:1** (7.40–11.14) | AAA target met |
| White `#FFFFFF` on full gradient (min–max) — **banned** | **1.82–2.74:1** | Fails even 3:1; never use white label/icon on Ion Prism fills |
| Gradient silhouette vs `#060607` / `#0F0F11` / `#222429` | 7.40 / 7.00 / 5.67 (lowest sample) | Clearly visible control, ≥3:1 everywhere |
| Solid fallback: `ink` on `accent #A78BFF` | **7.50:1** | Passes AA/AAA; use for disabled? No — disabled drops fill entirely |
| Solid default verdict CTA: `ink` on `accent #A78BFF` | **7.50:1** | Passes at every pixel; same as all solid accent controls |

- Gradient stops and direction **must not change** on hover/focus/active. State is expressed by 1 px lift, neutral shadow, scale and border/glow-free elevation. If `in oklab`/`in oklch` interpolation is ever introduced, it is a new color and must be re-sampled end-to-end.
- Hovering the Option 2 CTA does not recolor it; focus keeps a **solid** `#A78BFF` ring 2 px outside the button on the card (`#0F0F11` = **7.09:1**; gap 2 px ensures the ring is measured against the card, not the fill).
- Disabled: drop the gradient entirely → `background: #18181B`, 1 px `#33333A` border, `color: rgb(169 169 180 / .45)`, no shadow; disabled controls are exempt and never carry required information.
- Fallback under `forced-colors: active`: `ButtonFace` fill, `ButtonText` text, 1 px `ButtonText` border, no shadow; `prefers-contrast: more`: flatten to solid `#A78BFF` + ink.

### 5.3 Controls and new layer checks

| Check | Ion Prism / Neutral B result | Requirement / action |
| --- | --- | --- |
| `ink #060607` on `accent #A78BFF` (CTA, selected segment, radio/check, on-switch thumb) | **7.50:1** | ≥4.5:1; passes |
| `ink #060607` on `accent2 #5FCCFF` (if used as a secondary accent fill) | **11.16:1** | ≥4.5:1; passes |
| `accent #A78BFF` text/icon/border on `#0F0F11` / `#18181B` / `#222429` | **7.09 / 6.56 / 5.75** | ≥4.5:1 text, ≥3:1 UI; passes |
| Focus ring `#A78BFF` on `#0F0F11` / `#18181B` / `#222429` | **7.09 / 6.56 / 5.75** | ≥3:1; passes; 2 px solid + 2 px offset |
| Control edge `#6E6E7A` on `#0F0F11` / `#18181B` / `#202024` / `#222429` | **3.81 / 3.52 / 3.23 / 3.09** | ≥3:1; passes on every approved ground |
| Hover edge `#8A8896` on `#0F0F11` / `#18181B` / `#202024` / `#222429` | **5.51 / 5.10 / 4.67 / 4.47** | ≥3:1; passes |
| **Old slider fill** `#A78BFF` vs track `#6863AB` | **1.96:1** | **FAILS 3:1 — fix required** |
| **New slider fill** `#F5F5F7` vs track `#6863AB` | **4.87:1** | ≥3:1; passes |
| Slider thumb `#FFFFFF` vs track `#6863AB` | **5.30:1** | ≥3:1; passes; dark `#0F0F11` ring separates thumb from both fill and track |
| Track `#6863AB` vs card `#0F0F11` / elevated `#18181B` | **3.61 / 3.34** | ≥3:1; passes inside cards |
| Track `#6863AB` vs B peak `#222429` | **2.93:1** | **FAILS** — never place a slider rail directly on the exposed B peak; keep it inside an opaque card |
| Off-switch thumb `#8E8E99` vs track `#202024` | **5.01:1** | ≥3:1; passes |
| Player progress gradient `#7AE0FF → #D0C0FF → #FFB3DF` vs track `#6863AB` | **3.19:1** sampled minimum (stops 3.52 / 3.20 / 3.22) | ≥3:1; passes — unchanged in Player / Continue Watching |

**Rules to keep it passing:** validate the lightest/darkest pixel under text, not the two endpoints; never lower `muted` or change gradient stops to improve a screenshot; never use `#A78BFF` as a slider fill on `#6863AB`; never use white on accent or gradient; never place rails/sliders directly on B; keep state encoded by shape/check/label in addition to hue (WCAG 1.4.1); test under `forced-colors`, `prefers-contrast: more`, reduced motion, and 100/125/150% scaling.

---

## 6. Exact Token and CSS Specification (Drop-In for `settings2-*`)

Geometry stays as the existing `settings2-*` mockups: 1120 × 672 window at (80, 24) on a 1280 × 720 artboard, 56 px title bar, 236 px sidebar, 800 px content column, 12 px card radius, 40 px controls, 10 px primary-button radius. The block below replaces the visual tokens and layer rules; it does **not** change layout or type.

```css
/* ─────────────────────────────────────────────────────────────
   Settings — Neutral B + Ion Prism accents + approved Gradient B
   Default verdict: Option 1 "Silent Prism" (all controls solid)
   Optional ceiling: add .btn-primary--prism to About CTA only
   ───────────────────────────────────────────────────────────── */
:root[data-theme="neutral-ion-b"] {
  /* Neutral B core (color.md / settings-background.md) */
  --bg: #060607;
  --surface: #0F0F11;
  --elevated: #18181B;
  --hover: #202024;
  --border: #2A2A2F;          /* decorative card/sidebar hairline */
  --border-strong: #33333A;   /* window shell edge / secondary hairline */
  --text: #F5F5F7;
  --muted: #A9A9B4;
  --accent: #A78BFF;
  --accent2: #5FCCFF;
  --danger: #FF587A;
  --success: #5FE07A;
  --ink: #060607;             /* only on bright fills */
  --track: #6863AB;
  --switch-off-thumb: #8E8E99;
  --slider-fill: #F5F5F7;     /* 4.87:1 on --track; never --accent here */

  /* Ion Prism gradient tokens — unchanged from color.md */
  --play-1: #5DCCFF;
  --play-2: #9390FF;
  --play-3: #FF7BCB;
  --progress-1: #7AE0FF;
  --progress-2: #D0C0FF;
  --progress-3: #FFB3DF;
  --grad-play: linear-gradient(135deg, var(--play-1) 0%, var(--play-2) 50%, var(--play-3) 100%);
  --grad-progress: linear-gradient(90deg, var(--progress-1) 0%, var(--progress-2) 50%, var(--progress-3) 100%);

  /* Approved Gradient B — Settings shell only, opaque, static */
  --bg-top: #222429;
  --bg-mid: #141519;
  --grad-bg-b: radial-gradient(ellipse 70% 58% at 50% 0%, var(--bg-top) 0%, var(--bg-mid) 46%, var(--bg) 78%);

  /* Light / edge / shadow layer tokens */
  --edge-window: #33333A;
  --edge-card: #2A2A2F;
  --edge-card-hover: #464650;
  --edge-control: #6E6E7A;        /* ≥3:1 on every approved dark ground */
  --edge-control-hover: #8A8896;
  --edge-selected: #A78BFF;

  --hi-window: inset 0 1px 0 rgb(255 255 255 / .07);
  --hi-card: inset 0 1px 0 rgb(255 255 255 / .04);
  --hi-raised: inset 0 1px 0 rgb(255 255 255 / .045);
  --hi-filled: inset 0 1px 0 rgb(255 255 255 / .20);  /* on accent fills */
  --hi-cta: inset 0 1px 0 rgb(255 255 255 / .26);

  --well: inset 0 1px 2px rgb(0 0 0 / .35);
  --shadow-window: 0 32px 80px rgb(0 0 0 / .70), 0 10px 28px rgb(0 0 0 / .52);
  --shadow-control: 0 2px 5px rgb(0 0 0 / .45);       /* CTA only; neutral, no halo */
  --grain-opacity: .03;                               /* hard cap .04; set 0 if no banding */
  --radius: 12px;
}

/* 1 ── Window shell: approved B + lit edge + static anti-banding dither */
.window {
  position: relative;
  isolation: isolate;
  overflow: hidden;
  border-radius: var(--radius);
  background-color: var(--bg);            /* flat fallback */
  background-image: var(--grad-bg-b);
  background-repeat: no-repeat;
  border: 1px solid var(--edge-window);
  box-shadow: var(--shadow-window), var(--hi-window);
}
.window::before {
  content: "";
  position: absolute;
  inset: 0;
  z-index: 0;
  pointer-events: none;
  background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.9' numOctaves='2' stitchTiles='stitch'/%3E%3CfeColorMatrix type='saturate' values='0'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E");
  background-size: 160px 160px;
  opacity: var(--grain-opacity);
  mix-blend-mode: soft-light;
}
.window > * { position: relative; z-index: 1; }

/* B shows through chrome; cards and controls stay opaque */
.tbar, .side, .pane, .wbody { background: transparent; }
.tbar { border-bottom: 1px solid var(--edge-card); }
.side { border-right: 1px solid var(--edge-card); }

/* 2 ── Cards: opaque, hairline, top highlight only; no outer shadow at rest */
.card {
  background: var(--surface);
  border: 1px solid var(--edge-card);
  border-radius: var(--radius);
  box-shadow: var(--hi-card);
}
.th:hover, .choice:hover, .card[data-interactive]:hover, .opt:hover {
  background: var(--elevated);
  border-color: var(--edge-card-hover);
  box-shadow: var(--hi-raised);
}

/* 3 ── Active navigation: raised neutral + accent icon + check, no glow */
.ni.act {
  background: var(--elevated);
  color: var(--text);
  box-shadow: var(--hi-raised);
}
.ni.act .ic:first-child, .ni .ck { color: var(--accent); }

/* 4 ── Fields, secondary buttons, segmented track: raised/recessed with a real edge */
.select, .btn-soft {
  background-color: var(--elevated);
  border: 1px solid var(--edge-control);
  box-shadow: var(--hi-raised);
}
.seg {
  background-color: var(--elevated);
  border: 1px solid var(--edge-control);
  box-shadow: var(--well);               /* recessed groove */
}
.select:hover, .btn-soft:hover {
  background-color: var(--hover);
  border-color: var(--edge-control-hover);
}

/* 5 ── Every state-bearing accent fill is SOLID accent + ink */
.seg-btn.on, .chk.on, .th.sel .chk, .sw.on {
  background: var(--accent);
  color: var(--ink);
  box-shadow: var(--hi-filled);
}

/* 6 ── Selected cards: accent border + elevated body + check; no halo, no outer shadow */
.th.sel, .choice.sel, .opt.sel {
  background: var(--elevated);
  border-color: var(--edge-selected);
  box-shadow: var(--hi-raised);
}
.th.sel .th-foot { background: var(--elevated); }

/* 7 ── Toggle switch (geometry unchanged: 40 × 24, thumb 18, ink thumb on) */
.sw {
  background: var(--hover);
  box-shadow: inset 0 0 0 1px var(--edge-control), var(--well);
}
.sw::after { background: var(--switch-off-thumb); }
.sw.on { box-shadow: var(--hi-filled); }

/* 8 ── Primary CTA — default verdict: solid accent, ink, neutral micro-shadow */
.btn-primary {
  color: var(--ink);
  background-color: var(--accent);
  border: 0;
  box-shadow: var(--hi-cta), var(--shadow-control);
  transition: transform 140ms ease-out, box-shadow 140ms ease-out;
}
.btn-primary:hover {
  transform: translateY(-1px);
  box-shadow: inset 0 1px 0 rgb(255 255 255 / .32), 0 4px 10px rgb(0 0 0 / .50);
}
.btn-primary:active {
  transform: translateY(0) scale(.98);
  box-shadow: inset 0 1px 0 rgb(255 255 255 / .18), 0 1px 2px rgb(0 0 0 / .45);
}
.btn-primary:focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; }
.btn-primary:disabled,
.btn-primary[aria-disabled="true"] {
  background-color: var(--elevated);
  background-image: none;
  color: rgb(169 169 180 / .45);
  border: 1px solid var(--border-strong);
  box-shadow: none;
  transform: none;
}

/* 9 ── OPTION 2 CEILING ONLY: About → Check for updates, max ONE per Settings.
       Do not add this class to confirmation dialogs or any other button. */
.btn-primary--prism {
  background-color: var(--accent);       /* solid fallback stays visible */
  background-image: var(--grad-play);    /* 135deg, #5DCCFF 0%, #9390FF 50%, #FF7BCB 100% */
  color: var(--ink);
}

/* 10 ── Logo marks + preview artwork: the only unconditional gradient fills */
.logo, .applogo, .playc, .th-tile, .th-play {
  background-color: var(--accent);       /* fallback */
  background-image: var(--grad-play);
  color: var(--ink);
}

/* 11 ── Settings slider: neutral value fill, NOT playback progress, NOT accent */
.rail  { background: var(--track); }
.fill  { background: var(--slider-fill); }
.thumb {
  background: #FFFFFF;
  box-shadow: 0 0 0 2px var(--surface);  /* opaque dark ring, both sides pass */
}

/* 12 ── Focus is always a solid ring, independent of glow/fill */
:focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; }

/* ── Fallbacks ───────────────────────────────────────────────── */
@supports not (background-image: radial-gradient(ellipse at 50% 0%, #222429, #060607)) {
  .window { background-image: none; }
  .window::before { display: none; }
}
@supports not (background-image: linear-gradient(135deg, #5DCCFF, #FF7BCB)) {
  .btn-primary--prism, .logo, .applogo, .playc, .th-tile, .th-play {
    background-image: none;
  }
}
@media (prefers-contrast: more) {
  .window { background-image: none; }
  .window::before { display: none; }
  .card { border-color: #4F4F5A; }
  .btn-primary { box-shadow: none; }
  .btn-primary--prism { background-image: none; }
}
@media (forced-colors: active) {
  .window, .tbar, .side, .pane, .card, .seg, .select, .btn-soft,
  .th, .choice, .opt, .sw {
    background: Canvas;
    background-image: none;
    box-shadow: none;
    border-color: CanvasText;
  }
  .window::before { display: none; }
  .btn-primary, .btn-primary--prism,
  .logo, .applogo, .playc, .th-tile, .th-play {
    background: ButtonFace;
    background-image: none;
    color: ButtonText;
    border: 1px solid ButtonText;
    box-shadow: none;
  }
  .seg-btn.on, .sw.on, .chk.on, .th.sel .chk {
    background: Highlight;
    color: HighlightText;
    box-shadow: none;
  }
  .th.sel, .choice.sel, .opt.sel, .ni.act {
    outline: 2px solid Highlight;
    border-color: Highlight;
  }
  .rail  { background: CanvasText; }
  .fill  { background: Highlight; }
  .thumb { background: HighlightText; box-shadow: none; }
  :focus-visible { outline: 2px solid Highlight; outline-offset: 2px; }
}
@media (prefers-reduced-motion: reduce) {
  .btn-primary { transition: none; }
  .btn-primary:hover, .btn-primary:active { transform: none; }
}
```

### 6.1 Applying it to the existing mockups

| Mockup / component | Change |
| --- | --- |
| All five `settings2-*.html` windows | Replace flat window/pane/side/tbar backgrounds with the B shell; add `::before` dither; add shell top highlight and edge. Keep card geometry. |
| `General` | `.seg-btn.on` stays solid accent + ink (optionally check/700 weight); `.sw.on` stays solid; off switches get `#6E6E7A` ring + inner well; `.seg`, `.select` get `#6E6E7A` edge. |
| `Playback` | 7-step `.seg` uses recessed track; selected `10 s` solid accent; radio cards get accent border + elevated body + check; no halo. |
| `Appearance` | Theme tiles use hover edge `#464650` on clickable cards; selected tile accent border + `#18181B` footer + check; `.slider .fill` changes from `--accent` to `--slider-fill` (`#F5F5F7`); thumb uses white core + 2 px `#0F0F11` ring. Preview artwork keeps theme gradients. |
| `Controls` | Selected `Clean` card: `#18181B` body + `#A78BFF` border + check; preview artwork gradients stay; no changes to artwork. |
| `About` | Keep hero app mark gradient and text; **default:** `.btn-primary` stays solid `#A78BFF` + ink + top highlight + neutral micro-shadow. If Option 2 is selected: add `.btn-primary--prism` **only** to “Check for updates”. Use the extra empty lower-right area for real metadata/licences/links, not decoration. |
| Player / Home | No change: Play button/Home primary CTA keep `--grad-play` + functional glow per `color.md`; seek/progress keeps `--grad-progress`. |

---

## 7. Three Named Options

| Dimension | **1 · Silent Prism** (Recommended — ship) | **2 · One Prism CTA** (Conditional ceiling) | **3 · Prism Controls** (Rejected) |
| --- | --- | --- | --- |
| **Background** | Approved B radial on shell | Approved B radial on shell | Approved B radial on shell |
| **Light / edge / shadow layers** | Full §4 system; no colored glow | Full §4 system; no colored glow | Often adds accent halos to justify gradient controls |
| **Primary CTA (About “Check for updates”)** | Solid `#A78BFF` + `#060607` ink; 7.50:1 | `--grad-play` 135° + ink; min 7.40:1; max **one** in all Settings | `--grad-play` + also gradient dialogs/other actions |
| **Toggles / segments / radios / check badges** | Solid `#A78BFF` + ink | Solid `#A78BFF` + ink | Gradient on toggles and selected segments (hue shifts per control; ink still required) |
| **Selected cards / theme border** | 1 px solid `#A78BFF` + elevated body + check | Same | Gradient border via mask/gradient border; harder to keep uniform contrast |
| **Focus ring** | 2 px solid `#A78BFF`, 2 px offset | Same | Still must be solid (gradient focus ring is not acceptable) |
| **Settings sliders** | Solid `#F5F5F7` fill on `#6863AB`; 4.87:1 | Same | `--grad-progress` or accent gradient fill: mixes playback meaning, risks 3:1, gets loud |
| **Gradient fills in chrome** | 26 px window logo only (plus About hero mark + preview artwork as content) | 26 px logo + 1 CTA (+ hero mark/preview art) | Logo + CTA + every on/selected control; 10+ chromatic gradients on a dense page |
| **Noise** | Optional 3% static dither on shell (max 4%) | Same | Likely adds noisy cards/controls to “finish” the look — worsens contrast |
| **Feel** | Calm, machined, native-adjacent; richness from light and edges; accent means state | Still calm; one intentional brand moment on the update action; slightly more expressive | Launcher/marketing/gamer energy; state colors compete with the CTA; cyan/pink patches fragment the neutral shell |
| **Contrast / maintenance** | One accent fill value to verify; lowest risk | Two CTA fills to verify (solid + gradient); still contained | Every gradient control must be re-sampled at every size/state; high regression risk |
| **Verdict** | **Ship** | Allowed only if Richard explicitly wants a gradient action; never extend it | **Do not ship** |

### 7.1 One-line definitions

- **Silent Prism** — *“Light the room, not the buttons.”* Approved B top light, lit edges, tonal cards and a single solid accent language; gradient lives in the logo/app mark/preview art and on the Player/Home, never on Settings controls.
- **One Prism CTA** — *“One gradient action, everything else solid.”* Silent Prism plus the Ion Prism gradient on About → “Check for updates” only. The single gradient is the exception that proves the accent is special.
- **Prism Controls** — *“Put the gradient on every active state.”* Gaudy: toggles, segments, sliders and buttons all carry three-stop cyan→violet→pink ramps; visual hierarchy collapses, Settings reads like a toy, and accessibility verification multiplies.

### 7.2 Final verdict

**Ship Silent Prism (Option 1).** The current window feels incomplete because it is flat `#060607` with stamped purple states — not because the primary button is solid. Apply the approved B radial light, add the `#33333A` lit shell edge and `#6E6E7A` control edges, give cards a 4% top highlight with no outer shadow, fix the slider fill, keep the footer/column composition, and let every state-bearing accent stay solid `#A78BFF`. One Prism CTA (Option 2) is the hard ceiling if a gradient action is later demanded for About; it is not the default, and should never migrate to toggles, segments, focus rings or Settings sliders.

---

## 8. QA Checklist for the Next Mockup Revision

- [ ] Shell uses approved B (`#222429 0% → #141519 46% → #060607 78%`) and has `#33333A` edge, 7% top highlight, window shadow; no flat `#060607` pane covering it.
- [ ] Sidebar/title bar/pane transparent over B; cards, fields, controls and menus stay opaque; no `backdrop-filter`/glass in Settings.
- [ ] All state controls (CTA, toggles, selected segments, radios, check badges, selected-card border, active-nav icon/check, slider thumb ring, focus ring) use solid `#A78BFF` + `#060607` ink; zero gradient on state controls.
- [ ] Gradient fills appear only on window logo (and About hero app mark/preview artwork as content); if Option 2 is chosen, exactly one `.btn-primary--prism` on About, nowhere else.
- [ ] Primary CTA labels/icons use `#060607` ink; no white on accent or gradient.
- [ ] Control edges use `#6E6E7A` (hover `#8A8896`); cards use `#2A2A2F`; no static card has an outer drop shadow; no colored glows in Settings.
- [ ] Settings slider fill is `#F5F5F7` on `#6863AB` (4.87:1), never `#A78BFF` (1.96:1); sliders live inside opaque cards, not on B peak.
- [ ] Optional dither is static, monochrome, on shell only, ≤4% (recommended 3%); no visible texture on cards/controls/text; hidden in forced colors/high contrast.
- [ ] Forced colors fallback uses system colors and removes gradients/shadows; reduced motion disables CTA transform; high contrast flattens B and hides dither.
- [ ] Empty lower pane remains empty or carries real metadata/links, never filler cards/tips/watermarks; test at 800 × 500, 125% and 150%.
- [ ] Re-run contrast on any new hex: text ≥4.5:1, UI/graphics ≥3:1, gradient sampled at 1,001 points, worst-case dither pixel included.

---

## 9. Evidence Notes, Gaps and Sources

### 9.1 Verification status and gaps

- **Directly fetched and read in this pass:** Linear 2024 and 2026 essays; Microsoft Learn Windows Color and Layering/elevation; Arc “Paint with the internet”; Discord Support appearance article; OBS Themes Guide; official Fluent 2, Material 3 and Apple HIG excerpts via search index; Raycast Manual Themes and Settings via search index; local companion docs and `settings2-*` source CSS (audited directly). Contrast values in §5 were recomputed from sRGB hex with Python using the WCAG formula; no third-party calculator was trusted.
- **Fetch gaps:** direct `webfetch` of Apple HIG Dark Mode returned no content (search-index extraction of the official page used; URL below is canonical). Apple HIG Buttons was read from the official `buttons.md` indexed result. Spotify Design URLs redirected to `open.spotify.com` and returned 404 via fetch (article content was read from search-index excerpts and local `color.md`; URLs below are the original published addresses). The Arc Help Center URL used by `settings-background.md` now returns 404; Arc evidence here uses the live `start.arc.net` pages plus the prior local measurement doc. Closed-source app values (Linear/Raycast/Arc/Discord/Spotify) are dated 2026-12-19 and can vary by build/theme; the numeric UI measurements for Arc come from `settings-background.md` / its reverse-engineering source, not a fresh install capture in this pass.
- **Confidence:** high for the WCAG arithmetic, token/CSS specification, and official platform-guideline claims; medium-high for the closed-source product characterizations (multiple corroborating sources per product, but values are version-dependent).

### 9.2 Sources

**Platform guidelines**
- Apple HIG — Dark Mode: https://developer.apple.com/design/human-interface-guidelines/dark-mode
- Apple HIG — Buttons: https://developer.apple.com/design/human-interface-guidelines/buttons
- Apple HIG — Color: https://developer.apple.com/design/human-interface-guidelines/color
- Material Design 3 — Color roles: https://m3.material.io/styles/color/roles
- Material Design 3 — Tone-based surfaces: https://m3.material.io/blog/tone-based-surface-color-m3
- Material Design 3 — Elevation overview: https://m3.material.io/styles/elevation/overview
- Material Design 3 — Applying elevation: https://m3.material.io/styles/elevation/applying-elevation
- Material Design 3 — Buttons guidelines: https://m3.material.io/components/buttons/guidelines
- Material Design 3 — All buttons: https://m3.material.io/components/all-buttons
- Material Design (dark theme tutorial / avoid pure black and vivid large fills): https://m3.material.io/blog/android-dark-theme-tutorial
- Fluent 2 — Color: https://fluent2.microsoft.design/color
- Fluent 2 — Color tokens: https://fluent2.microsoft.design/color-tokens
- Fluent 2 — Elevation: https://fluent2.microsoft.design/elevation
- Fluent 2 — React Button usage: https://fluent2.microsoft.design/components/web/react/core/button/usage/
- Windows 11 — Color in Windows: https://learn.microsoft.com/en-us/windows/apps/design/signature-experiences/color
- Windows 11 — Layering and elevation: https://learn.microsoft.com/en-us/windows/apps/design/signature-experiences/layering
- Windows 11 — Design principles: https://learn.microsoft.com/en-us/windows/apps/design/design-principles
- Windows apps — Theming / accent colors: https://learn.microsoft.com/en-us/windows/apps/develop/ui/theming

**Product references**
- Linear — How we redesigned the Linear UI (part II), 2024: https://linear.app/now/how-we-redesigned-the-linear-ui
- Linear — A calmer interface for a product in motion, 2026: https://linear.app/now/behind-the-latest-design-refresh
- Linear — Welcome to the new Linear changelog: https://linear.app/changelog/2024-03-20-new-linear-ui
- Raycast Manual — Themes: https://manual.raycast.com/themes
- Raycast Manual — Settings: https://manual.raycast.com/settings
- Raycast — A fresh look and feel: https://www.raycast.com/blog/a-fresh-look-and-feel
- Arc — Paint with the internet (Space theme color/gradient): https://start.arc.net/paint-the-internet
- Arc — Release notes (Space Theme intensity/graininess; Theme Picker dark-mode contrast): https://start.arc.net/release-notes
- Arc reverse-engineering notes (Settings window measurements; also cited by `settings-background.md`): https://github.com/VictorKildahl/cra/blob/main/docs/arc-reverse-engineering.md
- Spotify Design — Better in Black: Rethinking our Most Important Buttons: https://spotify.design/article/better-in-black-rethinking-our-most-important-buttons
- Spotify Design — How we brought 2020 Wrapped to life in the mobile app: https://spotify.design/article/how-we-brought-2020-wrapped-to-life-in-the-mobile-app
- Spotify Identity Guidelines, Advanced Edition (archived copy; gradients “in moderation”, RGB blending): https://attachments.are.na/21054590/71ada6e7816a277c755d657c61c633bc.pdf?1679675621
- Spotify Design × Figma — How Spotify’s design system goes beyond platforms: https://www.figma.com/blog/creating-coherence-how-spotifys-design-system-goes-beyond-platforms/
- Discord Support — How to Change Discord Color Themes and Customize Appearance Settings: https://support.discord.com/hc/en-us/articles/207260127-How-to-Change-Discord-Color-Themes-and-Customize-Appearance-Settings
- Discord — Branding Guidelines (social SDK / buttons): https://discord.com/developers/docs/discord-social-sdk/design-guidelines/branding-guidelines
- Discord — Branding: https://discord.com/branding
- OBS — Themes Guide: https://obsproject.com/kb/themes-guide
- OBS — Yami default theme source (`.obt`): https://github.com/obsproject/obs-studio/blob/master/frontend/data/themes/Yami.obt
- OBS — Yami Classic style variant source (`.ovt`): https://github.com/obsproject/obs-studio/blob/master/frontend/data/themes/Yami_Classic.ovt
- OBS Wiki — Custom Themes / Theme System: https://github.com/obsproject/obs-studio/wiki/custom-themes

**Gradients, noise, and accessibility**
- W3C — WCAG 2.2: https://www.w3.org/TR/WCAG22/
- W3C WAI — Understanding SC 1.4.3 Contrast (Minimum): https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html
- W3C WAI — Understanding SC 1.4.11 Non-text Contrast: https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast.html
- W3C WAI — Understanding SC 1.4.1 Use of Color: https://www.w3.org/WAI/WCAG22/Understanding/use-of-color.html
- W3C WAI — Technique F83 (background images without sufficient contrast): https://www.w3.org/WAI/WCAG22/Techniques/failures/F83
- W3C — CSS Color Module Level 4, interpolation: https://www.w3.org/TR/css-color-4/#interpolation-space
- MDN — `<feTurbulence>`: https://developer.mozilla.org/en-US/docs/Web/SVG/Element/feTurbulence
- MDN — `linear-gradient()`: https://developer.mozilla.org/en-US/docs/Web/CSS/gradient/linear-gradient
- MDN — `prefers-contrast`: https://developer.mozilla.org/en-US/docs/Web/CSS/@media/prefers-contrast
- Gradiently — CSS noise texture (grain over gradients, opacity calibration): https://gradiently.design/guide/css-noise-texture
- ArtboardLab — Grainy gradients and noise texture (dark-mode banding/opacity guidance): https://artboardlab.com/guides/grainy-gradients-and-noise-texture
- CodeFronts — Dark-mode noise without muddy shadows (third-party experiment; blend/masking observations): https://codefronts.com/design-styles/css-grain-texture/dark-mode-noise-without-muddy-shadows/

**Project documents and mockups**
- [color.md](color.md) — Ion Prism tokens, gradients, glow and glass rules (§3.4, §4–§6)
- [settings-background.md](settings-background.md) — background review, platform/product notes, Option B/C lineage
- [settings-research.md](settings-research.md) — Settings IA, button roles, empty-space rules
- [ui-principles.md](ui-principles.md) — A7, A10, A12, A13, A16, M15, M20
- Mockup source: `docs/designs/src/settings2-{general,playback,controls,appearance,about}.html`
- Mockup renders: `docs/designs/settings2-{general,playback,controls,appearance,about}.png`
