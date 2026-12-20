# Gradient Vibes: Deep-Violet Settings Shells and Premium Dark Chrome

**Project:** Windows media player (working title) · `E:\MediaPlayer`  
**Date:** 2026-12-19  
**Brief (Richard):** Our dark Settings and player chrome feel flat: a neutral `#060607` shell with a grey top light peak `#222429`, opaque `#0F0F11` cards and a `#A78BFF` accent. A friend's player (Mewzy) shows a near-black page with a deep violet glow at the top fading to almost black at the bottom, minimal white type and a pink/violet gradient pill button. Make ours feel like a multibillion-company product, not flat black and not flat purple. Use our own violet: top glows, bottom is almost black but not pure black. Answer: should we use one colour or more? How do Apple and others build gradients? What is the most expensive look, with logic behind it? Ship three ready-to-use CSS recipes for the Settings window shell, name the options and recommend one, define how the accent gradient appears on selected controls, and say which other surfaces get the same treatment and which stay flat.

**Companions:** [settings-background.md](settings-background.md) (the flat/neutral-background study this document revises for the shell only) · [color.md](color.md) (Ion Prism tokens, gradient / glow / glass guardrails) · [apple-dark-settings.md](apple-dark-settings.md) (Apple dark tokens and Settings geometry) · [ui-principles.md](ui-principles.md) · current shell `docs/designs/src/settings3-*.html` (720 × 500 window at (280, 110), approved "Gradient B" neutral shell: `#060607` + grey radial `#222429 → #141519 → #060607`, `#0F0F11` cards, `#A78BFF` accent, `--grad-play` cyan → violet → pink).

**Method:** WCAG 2.x relative-luminance contrast on sRGB hex values, two decimals, pass/fail on unrounded values. Gradient colors were computed by alpha-compositing each CSS layer in sRGB in CSS paint order over an opaque base, then scanning **every pixel** of the 720 × 500 window. "Brightest pixel" is the highest-luminance pixel anywhere in the window. Colours are exact 8-bit sRGB composites of the listed CSS; browsers may differ by ±1 level because of their own gradient interpolation and dithering. OKLCH values are conversions of the sRGB hex for reasoning only. Tags: `[D]` official docs/spec · `[S]` shipped source/token file · `[E]` third-party measurement or token extraction · `[R]` recommendation in this document. Closed-source product values change by build and platform and are dated 2026-12-19. Skill search was run first: no design-research skill is installed in this environment (only unrelated `opencode` and `report` skills), so none was loaded.

---

## 0. Verdict

### Ship Option A — **Violet Vault** — for the Settings window shell

One deep-violet hue, lit from above the top-centre edge, falling to a violet-undertone near-black at the bottom. Cards stay opaque; the accent gradient appears only on selected/primary fills.

| Rank | Option | What it is | Brightest pixel | `#F5F5F7` | `#A9A9B4` | `#A78BFF` | Verdict |
| --- | --- | --- | --- | --- | --- | --- | --- |
| **1** | **A — Violet Vault** | One hue. Vertical near-black ramp + broad deep-violet top bloom + 3.5% lavender core | `#21154A` (top centre) | **15.18:1** AAA | **7.10:1** AAA | **6.12:1** AA | **Ship.** Most premium, cleanest logic, keeps `muted` at AAA on the brightest pixel. |
| 2 | B — Ion Mesh | Layered mesh: violet bloom + azure `#5FCCFF` right bounce + rose left counter-light | `#1E1C45` (top-right shoulder) | 14.75:1 AAA | 6.90:1 AA | 5.95:1 AA | Only if Richard wants visible azure/rose spectrum. Slightly sweeter, less disciplined; `muted` drops just below AAA. |
| 3 | C — Velvet Ramp | Pure vertical linear ramp, six violet stops, no radial | `#1B1533` (entire top edge) | 16.05:1 AAA | 7.51:1 AAA | 6.47:1 AA | Conservative, cheapest, lowest contrast risk; reads as a tinted panel rather than a glow. Ship as reduced-motion/high-contrast/low-end fallback or if the bloom tests too loud. |

**Why A wins**

1. **It reads as light, not paint.** A real luminaire above a matte dark surface produces a bright crest at the top edge, a fast early falloff, and a long quiet tail. A is built exactly that way (two elliptical layers pinned above the top edge + a shaped vertical ramp). B's three coloured lights read as a designed gradient; C's uniform top edge reads as a tinted sheet.
2. **One hue is the luxury signal.** Expensive dark products are monochrome first (Apple, Linear, Raycast, Figma, Mica) and spend colour on state and action. A uses the Ion Prism violet at three roles — deep source (`#5E30F8` at 20%), lavender core (`#A78BFF` at 3.5%) and a near-black floor with the same 249–254° hue — then stops. The pink partner hue appears only on small filled controls, where it means "primary / selected".
3. **The brightest pixel is not under text.** A's peak sits at the top edge, on the window centreline (titlebar midpoint, behind empty space). The H1 area never gets brighter than `#191037` (muted 7.71:1, accent 6.65:1), and all row content sits on opaque `#0F0F11` cards.
4. **It keeps the accent system intact.** The shell glow is a deeper, more saturated violet than `#A78BFF`; the UI accent stays lighter and pinker, so an active icon, focus ring, selected border and gradient fill still read as "state" against the field.
5. **It has a hard ceiling.** 7.10:1 for `muted` on the single brightest pixel means the recipe can be copied verbatim without re-measuring as long as the stops and geometry are unchanged. Raising the bloom alpha is no longer a taste tweak; it breaks AAA.

**Direct answers**

- **One colour or more?** One hue for the shell (violet, hue ≈ 249–254°), expressed as three stops of *lightness and chroma*, not three colours. Do **not** ship a rainbow wall. Use the second hue (pink, `#FF8AD2`) only on the small gradient fills that carry "primary/selected", and keep azure `#5FCCFF` for its existing `accent2` job. If a second ambient hue is ever wanted, use Option B at its stated 7.5–8.5% ceilings — never by turning up A.
- **How do Apple and others do gradients?** Three repeatable patterns, not one: (1) **content-derived fade** — Apple Music Now Playing / album pages and Spotify album headers extract colour from artwork and fade it to black/near-black; (2) **base layer + light** — a dark tonal base with a single lit layer (Mica's wallpaper tint, Apple's desktop tinting, Linear/Arc hero glows), with opaque elevated surfaces on top; (3) **control-sized brand gradient** — Instagram's five-stop ring, Mewzy-style pill, our own `--grad-play`: saturated, high-contrast ink, tiny area. Product settings windows in Apple, Microsoft, Linear, Raycast, Arc, Discord, Spotify, Figma and M3 are flat or OS-tinted; gradients live in content, marketing, opt-in themes, or on the one primary control.
- **Most expensive look, with logic?** A restrained single-source light on the *stage*, opaque tonal cards carrying the dense UI, crisp top rim light on the window, and one small violet→pink gradient reserved for primary/selected fills. The expense is in what is **not** coloured: no rainbow, no glow on cards, no translucent cards, no violet drop shadow, no animated hue, no pure black floor.

**Relationship to earlier docs.** [settings-background.md](settings-background.md) §0 recommended flat `#060607` for Neutral Settings and rated violet glow as prototype-only. That was the right default for an un-branded neutral utility. Richard has now asked for the Mewzy-grade lit shell as the product's identity, so this document **supersedes that verdict for the window shell only** and constitutes the explicit exception [color.md](color.md) §5.1/§6.1 requires ("no gradients / ambient glows on page backgrounds"). Everything else in those documents still stands: cards and controls are opaque, gradients never go on cards or text, no blur in Settings, no animation, accent semantics stay one-role-per-control, and the old flat `#060607` remains the `prefers-contrast`/forced-colors fallback family. The grey-only peak is replaced by violet; the bottom moves from `#060607` to `#07060D` (a violet-undertone near-black, still not `#000`).

---

## 1. What the platforms actually specify

| Source | What it says | What we take for the shell |
| --- | --- | --- |
| **Apple HIG — Dark Mode** `[D]` | iOS uses **base** (dimmer, recedes) and **elevated** (brighter, advances) backgrounds; macOS graphite accent produces **desktop tinting** — window backgrounds pick up colour from the desktop picture as a subtle harmony, and custom components may carry transparency so they pick it up too. Contrast: minimum 4.5:1, **strive for 7:1** for custom foreground/background, especially small text. "Soften the color of white backgrounds." | Base/elevated separation via opaque tonal steps, not via tinted cards. A tinted window background is only defensible as a *whisper* at the base layer with everything readable on top, and 7:1 is the target — A keeps `muted` at 7.10:1 on the peak. Off-white `#F5F5F7`, never `#FFFFFF` for body text. |
| **Apple HIG — Materials** `[D]` | Liquid Glass is a functional layer for controls/navigation; **"Don't use Liquid Glass in the content layer"** — use standard materials for app backgrounds. Standard materials convey structure in the content beneath; thicker (more opaque) materials give better contrast for fine text; test legibility on materials. | No glass or blur in the Settings shell. The gradient is a printed backdrop, not a material; cards are the "thick" opaque layer that guarantees legibility. |
| **Apple HIG — Color** `[D]` | Use colour consistently; avoid the same colour meaning different things; **apply colour sparingly** and prefer monochromatic toolbars over colourful backgrounds; colour profiles matter — P3 gradients can clip on sRGB displays. | One ambient hue; flat `#A78BFF` keeps semantic jobs (focus, active icon, selected border); gradient fills are limited to primary/selected controls. Author everything in sRGB (the app's hexes are sRGB) so it cannot clip. |
| **Fluent 2 — Material** `[D]` | **Solid is the most common material**; Mica is opaque and subtly tinted by the desktop on an active window, neutral when inactive; Acrylic is for transient, light-dismiss surfaces such as popovers and menus. | Settings is a long-lived single window: treat the shell as a Mica-like opaque backdrop with an app-owned tint and a flat `#07060D`/`#0B0817` fallback; never put Acrylic in it. |
| **Fluent 2 — Color** `[D]` | Neutral palette grounds surfaces; lighter neutrals mark primary focus; **use shared colours sparingly**; **"avoid overusing brand colors or using them on large surfaces as they can dilute a hierarchy"**; semantic colours must not be decoration; never colour alone. | Keep the shell's chroma low enough that the accent remains the loudest thing on the page. Every selected state keeps a non-colour cue (check mark, label, position, icon). |
| **Microsoft Learn — Mica** `[D]` | Mica sits behind all content as the base layer; content layers pick it up with low-opacity fills (`LayerFillColorDefaultBrush`); falls back to a solid (`SolidBackgroundFillColorBase`) when transparency is off, Battery Saver, low-end hardware, inactive window, high contrast or older Windows. Don't apply backdrop material to an element or more than once. | One tinted base layer only; explicit solid fallbacks (`background-color` first, plus contrast/forced-colors flattening); cards opaque on top; no per-card material. |
| **Material 3 — color roles / tone-based surfaces** `[D]` (see also settings-background.md §1) | M3 replaced elevation overlays with flat **tone-based surface roles** (`surface`, `surface-container-lowest…highest`) built on dark grey, reserving saturated colour for limited accents. | Hierarchy still comes from the tonal ladder `#0F0F11 → #18181B → #202024`; the gradient only replaces the flat base canvas, not the ladder. |

**Platform takeaway:** no platform HIG tells an app to paint a saturated gradient behind settings content. Mica and Apple's desktop tinting are OS-managed *tints on the base layer*, and both keep content cards opaque/neutral. We are deliberately taking that base-layer tint into our own hands as a brand decision; the platform rules then dictate the guardrails: one base layer, opaque content layer, text ≥4.5:1 (target 7:1), no glass, no colour-only state, solid fallbacks.

---

## 2. What the products actually ship

| Product | What ships | Confidence | Lesson for us |
| --- | --- | --- | --- |
| **Apple Music** (iOS/macOS, 2025–2026) | Dark app chrome is neutral; **Now Playing and (since iOS 26.4) album/playlist pages derive the background from cover artwork**, darken it and fade it toward black; lyrics use the secondary extracted colour. Users report light covers can make the page unexpectedly bright in dark mode. | `[E]` feature reports + extractions | Content-derived gradients are stunning because they belong to the content; they are also unpredictable. Our shell has no artwork, so a fixed brand hue with a hard luminance ceiling is the safer premium move. |
| **Spotify** (web/desktop) | Near-black cocoon: `#121212` base, `#181818`/`#1F1F1F` surfaces, `#121212` content; album/playlist headers take the art's dominant colour and fade to `#121212`; green `#1ED760` is reserved for play/active/CTA. | `[E]` token extractions | Fade the accent colour *into the product's near-black*, not into `#000`. One colour from content + one reserved action colour. |
| **Linear** | Product: flat near-black ladder (`#08090A` → `#0F1011` → `#141516` → `#191A1B`), indigo `#5E6AD2`/`#7170FF` as state colour. Soft radial indigo glows (`rgba(94,106,210,.15)` → transparent) appear in **marketing heroes**, not behind settings rows. | `[E]` tokens/renders | Even a gradient-forward brand keeps its settings flat and uses a single radial glow as its signature at the top of hero surfaces. A is that hero glow, pulled to ultra-low luminance and placed behind a settings shell. |
| **Raycast** | Default dark `#07080A` with `#101111` surfaces; Theme Studio lets users pick a solid **or gradient** background; default Settings stays near-black. | `[D]` manual + `[E]` | Gradient is opt-in customisation by default; if we ship one, it should be so controlled that it never needs a toggle except accessibility flattening. |
| **Arc** | Browser Space windows can be a full gradient over material; the separate **Settings window is flat** tinted panels with hairlines and accent on the chosen tab/control. | `[E]` reverse-engineering notes | Separate "expressive canvas" from "calm settings". We are choosing to give Settings one lit canvas, so keep every other layer calm to preserve that separation. |
| **Discord** | Default "Ash" dark is flat cool-slate (`#1E1F22` / `#2B2D31` / `#313338`), blurred only for overlays; gradient themes are opt-in Nitro customisation (up to five colours + direction). | `[D]` support docs + `[E]` tokens | Five-colour gradients are a toy customisation. Our default gets one hue; the 5-colour version stays in Option B's bounded mesh, not A. |
| **Instagram** | True-black `#000000` canvas, `#121212` sheets, `#262626` elevated fills, `#A8A8A8` secondary text. Saturated five-stop gradient (`#FEDA77 → #F58529 → #DD2A7B → #8134AF → #515BD4`) lives on the story ring / brand moments, not behind feeds. | `[E]` extractions | Full-spectrum gradients work at ring/button scale. At wall scale they would fight the feed. That is why our gradient fills stay on controls. |
| **Figma** | Product dark UI: `#1E1E1E` canvas, `#2C2C2C` toolbars/menus, `#FFFFFF` / `#B3B3B3` text. Saturated multi-hue gradients belong to marketing/hero and brand moments. | `[S]` plugin token docs + `[E]` | A design-tool company with world-class gradient craft still ships flat grey product chrome. |
| **Mewzy** | No public design system, CSS or docs found (only unrelated apps with similar names). Reference is limited to Richard's screenshot: near-black page, deep violet glow at top fading to near-black, minimal white type, pink/violet gradient pill. | Brief only | Treated as an **energy and composition reference**, not a hex source. Every value in this document is our own Ion Prism token or derived stop. |

**What the review shows**

1. **Gradients in premium products come from content or from one brand light** — not from a palette of ambient colours. Apple Music and Spotify use the artwork; Linear, Arc and Raycast use one tinted glow or gradient only where the brand is allowed to be expressive.
2. **The content layer stays opaque and tonal.** Even where the backdrop is expressive, cards/rows/controls are flat tonal steps over it.
3. **Saturated multi-hue gradients survive at small scale** (buttons, rings, play controls). Spread across a whole window they read as a gaming launcher.
4. **The floor is almost never pure black in chrome** — Spotify `#121212`, Linear `#08090A`, Raycast `#07080A`, Figma `#1E1E1E`. `#000` is a stage/OLED choice, not a settings-window choice. Our `#07060E`/`#07060D` sits in that cluster with a violet undertone.

---

## 3. Gradient craft: the logic behind the look

### 3.1 One hue or several

Use **one hue family** for the shell. A single hue with varying lightness and chroma reads as *lighting on a material*; multiple visible hues read as *a decoration*. Three colour "places" are enough for a violet shell:

| Place | What it is | Example (Recipe A) | OKLCH (L / C / H) |
| --- | --- | --- | --- |
| Source | Deep, saturated violet seed at 20% alpha in the bloom | `rgb(94 48 248)` = `#5E30F8`, hue ≈ 254° | — |
| Peak composite | Brightest pixel on the top edge | `#21154A` | 0.248 / 0.093 / 288° |
| Core | A trace of the UI lavender as a tight highlight, 3.5% alpha | `#A78BFF` | — |
| Floor | Near-black with the same violet undertone | `#07060D` | 0.128 / 0.017 / 292° |

The hue stays inside 248–254° across the ramp (OKLCH hue 288–292° because OKLCH rotates blues vs HSL; either way it is a single violet family within a few degrees). Chroma is **highest at the peak and collapses toward the floor** (0.093 → 0.017), which is how a real coloured light behaves as it fades into a black surface. A "flat purple" fails because chroma stays constant all the way down.

Why not add azure/cyan as a second stop by default? Four reasons:

1. **Semantics.** `#5FCCFF` is `accent2` — a state/highlight token. Washing the top-right corner in it makes the secondary accent ambient (Fluent 2: don't put shared/brand colour on large surfaces; Apple HIG: avoid similar colours between colourful backgrounds and control labels).
2. **Perception.** Violet + azure + rose reads cool-cyan on the right and pink on the left, i.e. two competing lights; the moment the eye sees two lights it reads "gamer RGB" or "candy", not "expensive". The peak hue also drifts from violet 254° toward blue 243° (B's peak `#1E1C45` is OKLCH H 282° vs A's 288°), softening the violet identity.
3. **Contrast ceiling.** Adding azure at the top-right raises the green channel where our glow otherwise has the least; B's azure+violet overlap becomes the brightest pixel (`#1E1C45`, muted 6.90:1) and costs the AAA `muted` result that A keeps.
4. **Bandwidth of colour.** Every extra hue is another gradient axis to dress, test, and explain on every page. One hue is a system; three are a theme park.

If a second ambient hue is a hard requirement, it belongs only in **Option B**, at ≤8.5% and only as a top-shoulder bounce, with the pink partner at ≤7.5% on the opposite shoulder — symmetrical, low, and fully measured.

### 3.2 Where the light sits

- **Above the window, on the vertical centreline.** Centre `50% -12%` for the broad bloom, `50% -6%` for the core. The source is just outside the top edge, so the top edge shows a smooth crest rather than a floating spotlight ring.
- **Wide and shallow ellipse.** `104% × 72%` of the window for the bloom (aspect ≈ 2.1:1 on 720 × 500). It spans the whole top edge with a gentle falloff to the shoulders (`#170F31` at x = 0 and x = 719, `#21154A` at x ≈ 350) and covers roughly the top 65% of the height before the ramp takes over.
- **Peak behind the titlebar midpoint, not behind content.** The brightest pixel is at the top edge where the titlebar has empty space between the title and the window controls. The H1 and first card start 68–110 px lower-left where the bloom has already dropped to `#191037`/`#170F34` (muted 7.71:1 / 7.82:1).
- **Symmetric left-to-right.** A centred light does not favour the sidebar or the pane, so every Settings page shares the same balance. Avoid off-centre blobs (that is B's job, and why B is busier).
- **It never moves.** No breathing, drifting, parallax, hover response, route-change sweep or animated hue. The light is a fixed property of the window.

### 3.3 Falloff: fast head, long tail

The vertical base ramp is not a two-stop linear blend; it has five stops for A and six for C so the *perceptual* falloff is shaped, not because more stops add bit depth (they do not):

| y (px of 500) | 0 | 40 | 80 | 120 | 160 | 200 | 250 | 300 | 350 | 400 | 450 | 499 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| A composite (centre) | `#21154A` | `#1C123F` | `#170F34` | `#140D2C` | `#100B22` | `#0E0A1C` | `#0B0815` | `#0A0813` | `#090712` | `#080711` | `#07060F` | `#07060D` |
| C composite (any x) | `#1B1533` | `#18132D` | `#151127` | `#130F23` | `#110E20` | `#0F0C1D` | `#0D0A19` | `#0B0916` | `#0A0813` | `#090710` | `#08070E` | `#07060D` |

- The first 80 px spend most of the lightness change (≈78% of the peak's excess luminance is gone by y = 80); the last 250 px are a quiet tail. That is why A looks like a glow and C looks like a gradient panel: C puts the same brightness along the entire top edge (`#1B1533` at x = 0 and x = 719), so the title sits on the hottest strip.
- The base linear layer only has to carry the *floor* motion; the radial carries the *light*. Separating them is what allows the bottom to reach `#07060D` smoothly without diluting the bloom.

### 3.4 How the gradient is layered: linear vs radial vs mesh

| Construction | What it does | Cost | Used by |
| --- | --- | --- | --- |
| **Vertical linear ramp** | Sets a global top-to-bottom tone and guarantees the near-black floor | Cheap; one axis; flat/uniform at every height; can read as "purple-tinted panel" | C; the base layer of A and B; Apple News/Spotify-style "fade to base" panels |
| **Radial / elliptical bloom(s)** | Creates a *source* — localised brightness and falloff in both axes; fakes a luminaire | 2–3 layers still cheap; geometry must be tuned and tested at aspect ratios | A (2 radials + linear); Linear/Raycast marketing glows; Mica-like tint |
| **Layered mesh** (2+ coloured radials at different anchors) | Multi-point colour blending, organic hero look | Most bandwidth; many hues; hardest to keep contrast ceilings and calm | B (3 coloured radials + linear); Stripe/Linear-style marketing heroes |

"Mesh" here is just overlapping radial-gradients (no blur, no SVG, no canvas). It is not more premium by itself; it is only more colourful. A uses one radial family + one linear base = the minimum that reads as a lit space.

### 3.5 Colour-engineering limits

| Parameter | Limit used here | Why |
| --- | --- | --- |
| Peak composite luminance | **L ≤ 0.014** (A = 0.0135, C = 0.0101; B intentionally 0.0154) | Keeps `muted #A9A9B4` at ≥7:1 (AAA) on the brightest pixel in A and C. L = 0.015 already drops `muted` to ≈6.9:1. |
| Peak OKLCH lightness / chroma | L ≈ 0.25 / C ≤ 0.095 | Deep violet, not lilac. Chroma above ~0.11 at this lightness turns neon; lightness above ~0.30 turns pastel. |
| Peak alpha in the bloom layer | 20% deep seed (A), 23% violet + 8.5% azure + 7.5% rose (B) | Prior study's ceiling: `#A78BFF` at 12% gives muted 7.63:1, 18% loses AAA. A achieves a richer violet at the same luminance by using a **deeper, more saturated seed** at higher alpha instead of pale lavender. |
| Floor | `#07060D` (A, C), `#07060E` (B): RGB 7, 6, 13 — B > R > G | Not `#000`: keeps cards/borders visible and avoids OLED near-black smear; blue-led undertone keeps the violet hue after lightness is gone. OKLCH C = 0.017, L = 0.128. |
| Hue travel | 248–254° HSL (single family); optional B adds ≈194° azure and ≈330° rose at low alpha | Tight enough to read as one light; the gradient fill (violet 291° → pink 344° OKLCH) is the only intentional two-hue object. |
| Shadow / glow around window | Black drop shadow only (`0 32px 80px rgb(0 0 0 / .70)`, `0 10px 28px rgb(0 0 0 / .50)`); **no violet outer glow** | Coloured cast shadows read as neon signage and muddy the desktop behind the window. |
| Top rim | `border-top-color: rgb(206 190 255 / .22)` + `inset 0 1px 0 rgb(214 200 255 / .10)` | The window itself catches the light on its top edge; sides/bottom stay neutral `rgb(255 255 255 / .09)`. Tiny detail, large perceived-quality gain. |

### 3.6 Near-black with a violet undertone, not pure black

- Bottom floor `#07060D` = RGB (7, 6, 13). Blue is roughly double red/green, so at 4% lightness the eye still reads "violet-black" next to a neutral card. `#060607` (old) is neutral; `#000000` is the video stage and is forbidden for app chrome.
- On the floor: `text` 18.53:1, `muted` 8.67:1, `accent` 7.47:1, `accent2` 11.11:1, `danger` 6.66:1, `success` 11.94:1. It is strictly better contrast than the top, so the bottom of every page is the safest place for helper text, footers and dense lists.
- Cards `#0F0F11` sit one tonal step above the floor (separation 1.07:1, similar to the old shell's 1.06:1) and are **opaque**, so the gradient never leaks into row text. Near the top of the window, where the backdrop is brighter than `#0F0F11` (`#21154A` has L 0.0135 vs card L 0.0048), cards are actually *darker* than the wall — they read as smoked glass plates lying on a lit surface. That inversion is intentional and is why the card hairline + top inner highlight matter.

### 3.7 Cards, borders and highlights over the field

| Element | Treatment over the gradient | Why |
| --- | --- | --- |
| Card fill | Opaque `#0F0F11` (selected/elevated `#18181B`, hover `#202024`) — unchanged tokens | Text contrast is fixed by the card, not by the gradient; no translucent cards (translucent cards over a radial produce different ratios on every row and look muddy). |
| Card hairline | `1px solid #2A2A2F` (unchanged) | Neutral hairline separates card from both the violet top and the black floor; a violet-tinted border everywhere would over-use the hue. |
| Card top highlight | `box-shadow: inset 0 1px 0 rgb(255 255 255 / .055)` | A 1 px specular lip suggests a top light source on each plate. Kept low so it never competes with the accent border of a selected card. |
| Selected card | `#18181B` + `border-color: #A78BFF` + accent check badge (solid `#A78BFF`, ink check) + text cue | Colour is never the only signal; selected cards are not gradient-filled. |
| Sidebar / titlebar | Transparent over the field, separated by `1px solid rgb(255 255 255 / .07)` | Lets the single light field read as one continuous window instead of three tinted boxes. Active nav item uses opaque `#18181B` + inner top highlight `rgb(255 255 255 / .05)` + accent icon. |
| Window rim | Neutral `rgb(255 255 255 / .09)` border; top edge `rgb(206 190 255 / .22)`; inset top highlight `rgb(214 200 255 / .10)` | Light from above catches the top rim; other edges stay neutral. |
| Inputs / wells / segmented trough | Keep existing `#18181B` fill and `#6E6E7A` edge | Raised/recessed controls need constant contrast; never let the backdrop show through them. |
| Focus ring | Solid `#A78BFF`, 2 px, 2 px offset | Focus must not depend on backdrop brightness or gradient. |

### 3.8 Banding and the truth about dither

Near-black gradients are where 8-bit displays band: each channel has 256 levels, and a slow ramp that changes one channel by only a few levels spreads each step across tens of pixels.

- **Measured browser behaviour (Nov 2026):** gradients.sh tested Chrome 154 and Firefox 157 on a slow dark CSS gradient (`#101828 → #1D2939`, 17–18 levels per channel across 1,440 px → steps about 85 px wide). Chrome 154 **ordered-dithered** CSS linear-gradient output (deviation 0.02 vs 0.38 plain rounding); Firefox 157 showed flat stripes (0.38). SVG `<linearGradient>` and 2D canvas matched Chrome; a WebGL shader banded in Chrome. They did not test Safari or GPU rasterisation. `in oklab` interpolation did not add bit depth.
- **Noise overlay does not cure banding.** The same test added an SVG `feTurbulence` tile to the CSS gradient: at 12% overlay the deviation went from 0.38 to **0.46** (worse) and the dark end shifted; at 6% normal blend it stayed 0.38 while lifting the dark end by about 5 levels. Grain makes edges harder to notice; it is not a dither. A real dither has to be added before 8-bit rounding (canvas/shader or a baked image).
- **Our recipes' exposure (centreline x = 360, y = 0…499, 720 × 500):**

| Recipe | Distinct colours down the centreline | Avg px per colour region | Longest single-channel hold (R / G / B) | Reading |
| --- | --- | --- | --- | --- |
| A — Violet Vault | 93 | ≈5.4 px | 84 / 113 / 38 px | The blue channel (the visually defining channel for violet) changes about every 38 px, roughly half the stripe width of a grey ramp at this size. Red/green hold longer but carry little chroma and change at different positions, so the colour bands stay narrow. |
| B — Ion Mesh | 89 | ≈5.6 px | 97 / 150 / 47 px | More colours across the window (744 in a 2 px grid) but slower green travel on the centreline; azure/rose add lateral variation that masks vertical steps. |
| C — Velvet Ramp | 66 | ≈7.6 px | 58 / 80 / 35 px | Fewest colours and uniform stripes across the full width — the most band-prone option if rendered without browser dithering. |

- **Policy for this app:**
  1. Our Windows shell renders in **WebView2 / Chromium**, which (like Chrome 154 in the test) dithers CSS gradients natively. Author normal CSS gradients; do not hand-roll canvas gradients.
  2. **Do not** add an opaque mid-stop to "fix" banding; extra stops on the same line don't add 8-bit levels. If banding is observed in a non-Chromium build (Firefox), the real fixes are: shorten the ramp (A's bloom already dies by y ≈ 360), keep the blue travel strong (violet does this naturally), or bake a dithered PNG/WebP backdrop (4×4 Bayer or ±1 level triangular noise) as an image layer instead of CSS — never a live canvas loop.
  3. A **static** grain layer at 3–5% overlay is optional finish (it breaks up the surface like film grain and hides residual edges), never animate it, and disable it under `forced-colors` and `prefers-contrast: more`. The optional tile is provided once in §5.4; it is not required for A to pass contrast.
  4. Review screenshots must be **PNG**; lossy JPEG/WebP/H.264 re-round gradients and bring bands back (gradients.sh: Chrome's deviation 0.02 jumped to 1.19 JPEG q85 and 1.16 H.264 CRF 23). Test final builds on a 6-bit+FRC laptop panel, an OLED panel, at 100/125/150% scaling and at low brightness.

### 3.9 The accent gradient: why pink appears on the button, not the wall

The wall stays one violet hue; the **gradient fill** is where the brand's spectrum is spent. Keeping those jobs separate is what makes both feel expensive:

- The field is low-luminance, low-chroma at the bottom, static, and unlabelled — it is *place*.
- The fill is high-luminance, high-chroma (OKLCH L 0.72–0.78, C ≈ 0.16), tiny, carries dark ink text at 7.5–9.5:1 and always means "this is primary/selected" — it is *action*.
- If the wall were also pink→violet, the button would no longer pop and the accent would stop meaning anything.

Details and contrast are in §6.

---

## 4. Token changes at a glance

Only the shell tokens change; cards and text keep their established values so every prior card measurement remains valid.

| Token | Old (Neutral B / Gradient B) | New (Violet Vault A) | Notes |
| --- | --- | --- | --- |
| `--bg` | `#060607` | `#07060D` | Floor / flat fallback; violet-undertone near-black, never `#000` |
| `--bg-fallback` | — | `#0B0817` | `background-color` shown only if gradient layers fail |
| `--glow-deep-rgb` | — | `94 48 248` | `#5E30F8`, deep violet seed for the bloom (hue ≈254°) |
| `--glow-core-rgb` | — | `167 139 255` | same as accent; used at ≤3.5% |
| `--glow-azure-rgb` | — | `95 204 255` | `#5FCCFF`; only used by Option B (≤8.5%) |
| `--glow-rose-rgb` | — | `255 123 203` | `#FF7BCB`; only used by Option B (≤7.5%) |
| `--surface` | `#0F0F11` | `#0F0F11` | unchanged, opaque |
| `--elevated` | `#18181B` | `#18181B` | unchanged |
| `--hover` | `#202024` | `#202024` | unchanged |
| `--hair` / `--hair-el` | `#2A2A2F` / `#33333A` | unchanged (cards use `#2A2A2F`; glass hairlines use `rgb(255 255 255 / .07)`) | — |
| `--rim-top-accent` | — | `rgb(206 190 255 / .22)` | window top edge catch-light |
| `--rim-inset` | — | `rgb(214 200 255 / .10)` | 1 px inner top highlight |
| `--text` / `--muted` | `#F5F5F7` / `#A9A9B4` | unchanged | — |
| `--accent` / `--accent2` | `#A78BFF` / `#5FCCFF` | unchanged | flat state colours stay |
| `--grad-select-1/2/3` | — | `#A58EFF` / `#C294FF` / `#FF8AD2` | violet → orchid → pink, 0% / 48% / 100% at 135°; ink `#060607` 7.63–9.47:1 |
| `--grad-play` | `#5DCCFF → #9390FF → #FF7BCB` | unchanged | logo, Player play button, progress; not Settings selected controls |
| `--ink` | `#060607` | `#060607` | unchanged; used on all bright fills |
| `--danger` / `--success` | `#FF587A` / `#5FE07A` | unchanged | — |
| `--focus-ring` | `#A78BFF` | `#A78BFF` | 2 px solid, 2 px offset, never gradient |

---

## 5. Three ready-to-use CSS recipes

All three target the shipped `settings3` DOM (`.window` 720 × 500, `.tbar` 48 px, `.side` 176 px, `.pane`, `.card`, `.ni.act`, `.seg-btn.on`, `.sw.on`, `.radio`). Each block is self-contained: shell background + fallback + card/border/highlight adjustments + selected-control gradient + accessibility flattening. Class names map 1:1 to the current mockups (`settings3-*.html`); `.pill-grad` corresponds to primary buttons such as "Check now".

### 5.1 Option A — Violet Vault (recommended · ship)

**Geometry**

| Layer (CSS order top → bottom) | CSS | Colour | Anchor / size | Alpha stops |
| --- | --- | --- | --- | --- |
| 1. Core highlight | `radial-gradient` | `rgb(167 139 255)` (`#A78BFF`) | `ellipse 46% 28% at 50% -6%` | 3.5% at 0% → 1.4% at 42% → 0% at 74% |
| 2. Deep bloom | `radial-gradient` | `rgb(94 48 248)` (`#5E30F8`) | `ellipse 104% 72% at 50% -12%` | 20% at 0% → 10.5% at 36% → 3.2% at 62% → 0% at 82% |
| 3. Base ramp | `linear-gradient(180deg, …)` | hex stops | full box | `#120D24 0% → #0E0A1C 28% → #0A0814 55% → #080711 78% → #07060D 100%` |

Peak: **`#21154A`** at the top edge, x ≈ 347 (top-centre). Top edge shoulders: `#170F31`. At H1 region (x 200–700, y 68–94): `#191037`. Sidebar top: `#170F34`. Bottom edge: `#07060D` at every x. Fallback colour: `#0B0817`.

**Contrast on the brightest pixel `#21154A` (L = 0.0135):** `#F5F5F7` **15.18:1** (AAA) · `#A9A9B4` **7.10:1** (AAA) · `#A78BFF` **6.12:1** (AA) · `#5FCCFF` 9.10:1 · `#FF587A` 5.45:1 · `#5FE07A` 9.78:1. H1 area (`#191037`): 16.48 / 7.71 / 6.65. Floor (`#07060D`): 18.53 / 8.67 / 7.47.

```css
/* ============================================================
   OPTION A — VIOLET VAULT  (recommended, ship)
   Settings shell, 720 x 500 (geometry is % so it scales to 1216 x 688)
   ============================================================ */
:root {
  --bg: #07060D;                      /* floor / flat fallback */
  --surface: #0F0F11;
  --elevated: #18181B;
  --hover: #202024;
  --hair: #2A2A2F;
  --text: #F5F5F7;
  --muted: #A9A9B4;
  --accent: #A78BFF;
  --accent2: #5FCCFF;
  --ink: #060607;
  --grad-select: linear-gradient(135deg, #A58EFF 0%, #C294FF 48%, #FF8AD2 100%);
}

/* Shell: one violet light above top-centre, floor #07060D */
.window {
  background-color: #0B0817;          /* fallback if gradients/images are unavailable */
  background-image:
    /* 1. core highlight — 3.5% lavender at the source */
    radial-gradient(ellipse 46% 28% at 50% -6%,
      rgb(167 139 255 / .035) 0%,
      rgb(167 139 255 / .014) 42%,
      rgb(167 139 255 / 0) 74%),
    /* 2. deep violet bloom — wide & shallow, pinned above the top edge */
    radial-gradient(ellipse 104% 72% at 50% -12%,
      rgb(94 48 248 / .20) 0%,
      rgb(94 48 248 / .105) 36%,
      rgb(94 48 248 / .032) 62%,
      rgb(94 48 248 / 0) 82%),
    /* 3. base ramp to violet-undertone near-black */
    linear-gradient(180deg,
      #120D24 0%,
      #0E0A1C 28%,
      #0A0814 55%,
      #080711 78%,
      #07060D 100%);
  background-repeat: no-repeat;
  background-size: 100% 100%;
  border: 1px solid rgb(255 255 255 / .09);
  border-top-color: rgb(206 190 255 / .22);   /* top rim catches the light */
  box-shadow:
    inset 0 1px 0 rgb(214 200 255 / .10),      /* 1 px inner lip */
    0 32px 80px rgb(0 0 0 / .70),              /* black drop shadows only — no violet halo */
    0 10px 28px rgb(0 0 0 / .50);
}

/* Title bar, sidebar and pane are transparent over the field */
.tbar { background: transparent; border-bottom: 1px solid rgb(255 255 255 / .07); }
.side { background: transparent; border-right: 1px solid rgb(255 255 255 / .07); }
.pane { background: transparent; }

/* Opaque cards stay the readable layer */
.card,
.gcard {
  background-color: var(--surface);           /* #0F0F11, never translucent */
  border: 1px solid var(--hair);              /* #2A2A2F */
  border-radius: 12px;
  box-shadow: inset 0 1px 0 rgb(255 255 255 / .055);
}
.card[aria-selected="true"],
.card.sel {
  background-color: var(--elevated);          /* #18181B */
  border-color: var(--accent);                /* #A78BFF */
  box-shadow: inset 0 1px 0 rgb(255 255 255 / .06);
}
.ni { color: var(--muted); }
.ni.act {
  background: var(--elevated);
  color: var(--text);
  box-shadow: inset 0 1px 0 rgb(255 255 255 / .05);
}
.ni.act > .ic:first-child { color: var(--accent); }

/* ---- Accent gradient: primary / selected FILLS only ---- */
/* One primary pill per view (e.g. "Check now") */
.btn-primary,
.pill-grad {
  background-color: #A58EFF;                  /* flat fallback */
  background-image: var(--grad-select);
  color: var(--ink);
  border: 0;
  border-radius: 999px;
  box-shadow:
    inset 0 1px 0 rgb(255 255 255 / .32),
    0 4px 14px rgb(147 144 255 / .26);        /* functional lift, primary CTA only */
}
.btn-primary:hover,
.pill-grad:hover {
  box-shadow:
    inset 0 1px 0 rgb(255 255 255 / .36),
    0 6px 18px rgb(147 144 255 / .34);
}
.btn-primary:active,
.pill-grad:active {
  transform: translateY(1px);
  box-shadow:
    inset 0 1px 0 rgb(255 255 255 / .26),
    0 2px 8px rgb(147 144 255 / .22);
}
/* Selected segment */
.seg { background: var(--elevated); border: 1px solid rgb(255 255 255 / .14); }
.seg-btn { color: var(--text); }
.seg-btn.on {
  background-color: #A58EFF;
  background-image: var(--grad-select);
  color: var(--ink);
  box-shadow: inset 0 1px 0 rgb(255 255 255 / .30);
}
/* Small state marks stay solid accent — no gradient at 17–40 px */
.sw.on { background: var(--accent); box-shadow: inset 0 1px 0 rgb(255 255 255 / .20); }
.sw.on::after { background: var(--ink); }
.on > .radio { background: var(--accent); }
.check-badge { background: var(--accent); color: var(--ink); }
/* Keyboard focus is always solid accent, independent of the backdrop */
:focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; }

/* ---- Fallbacks ---- */
@media (forced-colors: active) {
  .window { background: Canvas; background-image: none; border-color: CanvasText; box-shadow: none; }
  .card, .gcard, .ni.act, .select, .seg, .seg-btn.on, .btn-primary, .pill-grad {
    background: Canvas; background-image: none; border-color: CanvasText; box-shadow: none;
    color: CanvasText; forced-color-adjust: none;
  }
  .card[aria-selected="true"], .btn-primary, .pill-grad, .seg-btn.on {
    background: Highlight; color: HighlightText; border-color: Highlight;
  }
}
@media (prefers-contrast: more) {
  .window {
    background-color: #07060D; background-image: none;
    border-color: rgb(255 255 255 / .32); border-top-color: rgb(214 200 255 / .44);
    box-shadow: 0 32px 80px rgb(0 0 0 / .70);
  }
  .card, .gcard { border-color: #3E3E46; }
  .helper, .sec-label, .ni, .side-foot { color: #C6C6D0; }
  .btn-primary, .pill-grad, .seg-btn.on { background-image: none; background-color: #B7A4FF; }
}
```

- **Why this exact geometry:** `104% × 72% at 50% -12%` puts the source above the centreline and keeps the top edge crest smooth while the falloff has died by ≈82% of the ellipse (y ≈ 250–300 px) — the bottom half is pure base ramp. `46% × 28% at 50% -6%` adds only a faint lavender warmth at the very crest. Raise the bloom alpha to `.23` and `muted` on the peak drops to ≈6.6:1 (AA, loses AAA); do not.
- **Watch-outs:** the brightest pixel is on the top edge *behind the titlebar*. If the title text is ever centred in the titlebar, it sits on `#21154A` where `#F5F5F7` is 15.18:1 and `#A9A9B4` is 7.10:1 — still safe. Do not move the peak down to `at 50% 6%` without re-scanning: that would push the peak toward the H1 row.

---

### 5.2 Option B — Ion Mesh (expressive alternative · only if more spectrum is wanted)

**Geometry**

| Layer (CSS order top → bottom) | CSS | Colour | Anchor / size | Alpha stops |
| --- | --- | --- | --- | --- |
| 1. Azure bounce | `radial-gradient` | `rgb(95 204 255)` (`#5FCCFF`) | `ellipse 44% 36% at 90% -5%` | 8.5% → 2.8% at 45% → 0% at 75% |
| 2. Rose counter-light | `radial-gradient` | `rgb(255 123 203)` (`#FF7BCB`) | `ellipse 44% 36% at 10% -5%` | 7.5% → 2.8% at 45% → 0% at 75% |
| 3. Deep violet bloom | `radial-gradient` | `rgb(100 56 245)` (`#6438F5`) | `ellipse 98% 68% at 50% -10%` | 23% → 12.5% at 36% → 3.8% at 62% → 0% at 82% |
| 4. Base ramp | `linear-gradient(180deg, …)` | hex stops | full box | `#100B20 0% → #0B0817 40% → #080711 72% → #07060E 100%` |

Peak: **`#1E1C45`** at the top edge, x ≈ 600 (right shoulder where the violet bloom and azure bounce overlap; OKLCH H 282°, i.e. the azure pulls the hue blue-ward). Top edge colours left → right: `#211336` (x 0) · `#271640` (x 90) · `#241544` (x 180) · `#201348` (x 360) · `#1F1946` (x 540) · `#1E1C44` (x 630) · `#1A1839` (x 719). H1 region: `#191039`. Bottom edge: `#07060E`. Fallback colour: `#0A0816`.

**Contrast on the brightest pixel `#1E1C45` (L = 0.0154):** `#F5F5F7` **14.75:1** (AAA) · `#A9A9B4` **6.90:1** (AA, 0.10 short of AAA) · `#A78BFF` **5.95:1** (AA) · `#5FCCFF` 8.85:1 · `#FF587A` 5.30:1 · `#5FE07A` 9.51:1. Top centre (`#201348`): 15.45 / 7.23 / 6.23. Left shoulder (`#271640`): 15.13 / 7.08 / 6.10. Floor (`#07060E`): 18.52 / 8.66 / 7.47.

```css
/* ============================================================
   OPTION B — ION MESH  (expressive; violet + azure + rose)
   ============================================================ */
:root {
  --bg: #07060E;
  --surface: #0F0F11;
  --elevated: #18181B;
  --hover: #202024;
  --hair: #2A2A2F;
  --text: #F5F5F7;
  --muted: #A9A9B4;
  --accent: #A78BFF;
  --accent2: #5FCCFF;
  --ink: #060607;
  --grad-select: linear-gradient(135deg, #A58EFF 0%, #C294FF 48%, #FF8AD2 100%);
}

.window {
  background-color: #0A0816;
  background-image:
    /* azure bounce, top-right shoulder (accent2 at 8.5% max) */
    radial-gradient(ellipse 44% 36% at 90% -5%,
      rgb(95 204 255 / .085) 0%,
      rgb(95 204 255 / .028) 45%,
      rgb(95 204 255 / 0) 75%),
    /* rose counter-light, top-left shoulder */
    radial-gradient(ellipse 44% 36% at 10% -5%,
      rgb(255 123 203 / .075) 0%,
      rgb(255 123 203 / .028) 45%,
      rgb(255 123 203 / 0) 75%),
    /* deep violet bloom, top-centre */
    radial-gradient(ellipse 98% 68% at 50% -10%,
      rgb(100 56 245 / .23) 0%,
      rgb(100 56 245 / .125) 36%,
      rgb(100 56 245 / .038) 62%,
      rgb(100 56 245 / 0) 82%),
    /* base ramp to near-black with violet undertone */
    linear-gradient(180deg,
      #100B20 0%,
      #0B0817 40%,
      #080711 72%,
      #07060E 100%);
  background-repeat: no-repeat;
  background-size: 100% 100%;
  border: 1px solid rgb(255 255 255 / .09);
  border-top-color: rgb(200 198 255 / .22);
  box-shadow:
    inset 0 1px 0 rgb(206 214 255 / .10),
    0 32px 80px rgb(0 0 0 / .70),
    0 10px 28px rgb(0 0 0 / .50);
}

.tbar { background: transparent; border-bottom: 1px solid rgb(255 255 255 / .07); }
.side { background: transparent; border-right: 1px solid rgb(255 255 255 / .07); }
.pane { background: transparent; }

.card,
.gcard {
  background-color: var(--surface);
  border: 1px solid var(--hair);
  border-radius: 12px;
  box-shadow: inset 0 1px 0 rgb(255 255 255 / .055);
}
.card[aria-selected="true"],
.card.sel {
  background-color: var(--elevated);
  border-color: var(--accent);
  box-shadow: inset 0 1px 0 rgb(255 255 255 / .06);
}
.ni { color: var(--muted); }
.ni.act { background: var(--elevated); color: var(--text); box-shadow: inset 0 1px 0 rgb(255 255 255 / .05); }
.ni.act > .ic:first-child { color: var(--accent); }

.btn-primary,
.pill-grad {
  background-color: #A58EFF;
  background-image: var(--grad-select);
  color: var(--ink);
  border: 0;
  border-radius: 999px;
  box-shadow: inset 0 1px 0 rgb(255 255 255 / .32), 0 4px 14px rgb(147 144 255 / .26);
}
.btn-primary:hover, .pill-grad:hover {
  box-shadow: inset 0 1px 0 rgb(255 255 255 / .36), 0 6px 18px rgb(147 144 255 / .34);
}
.btn-primary:active, .pill-grad:active {
  transform: translateY(1px);
  box-shadow: inset 0 1px 0 rgb(255 255 255 / .26), 0 2px 8px rgb(147 144 255 / .22);
}
.seg { background: var(--elevated); border: 1px solid rgb(255 255 255 / .14); }
.seg-btn { color: var(--text); }
.seg-btn.on {
  background-color: #A58EFF;
  background-image: var(--grad-select);
  color: var(--ink);
  box-shadow: inset 0 1px 0 rgb(255 255 255 / .30);
}
.sw.on { background: var(--accent); box-shadow: inset 0 1px 0 rgb(255 255 255 / .20); }
.sw.on::after { background: var(--ink); }
.on > .radio { background: var(--accent); }
.check-badge { background: var(--accent); color: var(--ink); }
:focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; }

@media (forced-colors: active) {
  .window { background: Canvas; background-image: none; border-color: CanvasText; box-shadow: none; }
  .card, .gcard, .ni.act, .select, .seg, .seg-btn.on, .btn-primary, .pill-grad {
    background: Canvas; background-image: none; border-color: CanvasText; box-shadow: none;
    color: CanvasText; forced-color-adjust: none;
  }
  .card[aria-selected="true"], .btn-primary, .pill-grad, .seg-btn.on {
    background: Highlight; color: HighlightText; border-color: Highlight;
  }
}
@media (prefers-contrast: more) {
  .window {
    background-color: #07060E; background-image: none;
    border-color: rgb(255 255 255 / .32); border-top-color: rgb(214 200 255 / .44);
    box-shadow: 0 32px 80px rgb(0 0 0 / .70);
  }
  .card, .gcard { border-color: #3E3E46; }
  .helper, .sec-label, .ni, .side-foot { color: #C6C6D0; }
  .btn-primary, .pill-grad, .seg-btn.on { background-image: none; background-color: #B7A4FF; }
}
```

- **Why choose it:** if after seeing A, Richard still wants the Mewzy/Spotify-cover energy with visible spectrum at the top — a pink-violet left shoulder, violet centre and cool azure right shoulder — B is the controlled version at < 9% for each secondary light. It still reads premium on a large window because the secondary lights are below 10% and sit on the shoulders, not behind H1.
- **Why it is not the default:** peak hue drifts blue-ward; `muted` loses AAA by a hair (6.90:1); three hues on the wall start to share the stage with state colours, especially `accent2` cyan above the window controls and default-button/Pill pink; and the mesh's extra chroma is exactly what "not flat purple" can tip into "decorated" on dense pages such as Controls or Shortcuts. Raising the azure/rose above 8.5%/7.5% drops `muted` below 6.7:1 and makes the colour cast obvious. The long green-channel hold (150 px) also makes B the most band-sensitive on the centreline.

---

### 5.3 Option C — Velvet Ramp (conservative · fallback / low-end)

**Geometry**

| Layer | CSS | Colour stops | Notes |
| --- | --- | --- | --- |
| 1. Vertical ramp | `linear-gradient(180deg, …)` | `#1B1533 0% → #141024 20% → #0E0B1B 44% → #0A0813 68% → #08070F 86% → #07060D 100%` | No radial, no noise, single layer; pure CSS fallback if radial gradients are unavailable |

Peak: **`#1B1533`** across the whole top edge (x = 0…719). At H1 region: `#161229`. Sidebar top: `#17122A`. Bottom edge: `#07060D`. Fallback colour: `#0A0813`.

**Contrast on the brightest pixel `#1B1533` (L = 0.0101):** `#F5F5F7` **16.05:1** (AAA) · `#A9A9B4` **7.51:1** (AAA) · `#A78BFF` **6.47:1** (AA) · `#5FCCFF` 9.63:1 · `#FF587A` 5.77:1 · `#5FE07A` 10.34:1. Floor (`#07060D`): 18.53 / 8.67 / 7.47.

```css
/* ============================================================
   OPTION C — VELVET RAMP  (pure vertical linear; quiet fallback)
   ============================================================ */
:root {
  --bg: #07060D;
  --surface: #0F0F11;
  --elevated: #18181B;
  --hover: #202024;
  --hair: #2A2A2F;
  --text: #F5F5F7;
  --muted: #A9A9B4;
  --accent: #A78BFF;
  --accent2: #5FCCFF;
  --ink: #060607;
  --grad-select: linear-gradient(135deg, #A58EFF 0%, #C294FF 48%, #FF8AD2 100%);
}

.window {
  background-color: #0A0813;
  background-image: linear-gradient(180deg,
    #1B1533 0%,
    #141024 20%,
    #0E0B1B 44%,
    #0A0813 68%,
    #08070F 86%,
    #07060D 100%);
  background-repeat: no-repeat;
  background-size: 100% 100%;
  border: 1px solid rgb(255 255 255 / .09);
  border-top-color: rgb(206 196 255 / .20);
  box-shadow:
    inset 0 1px 0 rgb(214 200 255 / .09),
    0 32px 80px rgb(0 0 0 / .70),
    0 10px 28px rgb(0 0 0 / .50);
}

.tbar { background: transparent; border-bottom: 1px solid rgb(255 255 255 / .07); }
.side { background: transparent; border-right: 1px solid rgb(255 255 255 / .07); }
.pane { background: transparent; }

.card,
.gcard {
  background-color: var(--surface);
  border: 1px solid var(--hair);
  border-radius: 12px;
  box-shadow: inset 0 1px 0 rgb(255 255 255 / .055);
}
.card[aria-selected="true"],
.card.sel {
  background-color: var(--elevated);
  border-color: var(--accent);
  box-shadow: inset 0 1px 0 rgb(255 255 255 / .06);
}
.ni { color: var(--muted); }
.ni.act { background: var(--elevated); color: var(--text); box-shadow: inset 0 1px 0 rgb(255 255 255 / .05); }
.ni.act > .ic:first-child { color: var(--accent); }

.btn-primary,
.pill-grad {
  background-color: #A58EFF;
  background-image: var(--grad-select);
  color: var(--ink);
  border: 0;
  border-radius: 999px;
  box-shadow: inset 0 1px 0 rgb(255 255 255 / .32), 0 4px 14px rgb(147 144 255 / .26);
}
.btn-primary:hover, .pill-grad:hover {
  box-shadow: inset 0 1px 0 rgb(255 255 255 / .36), 0 6px 18px rgb(147 144 255 / .34);
}
.btn-primary:active, .pill-grad:active {
  transform: translateY(1px);
  box-shadow: inset 0 1px 0 rgb(255 255 255 / .26), 0 2px 8px rgb(147 144 255 / .22);
}
.seg { background: var(--elevated); border: 1px solid rgb(255 255 255 / .14); }
.seg-btn { color: var(--text); }
.seg-btn.on {
  background-color: #A58EFF;
  background-image: var(--grad-select);
  color: var(--ink);
  box-shadow: inset 0 1px 0 rgb(255 255 255 / .30);
}
.sw.on { background: var(--accent); box-shadow: inset 0 1px 0 rgb(255 255 255 / .20); }
.sw.on::after { background: var(--ink); }
.on > .radio { background: var(--accent); }
.check-badge { background: var(--accent); color: var(--ink); }
:focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; }

@media (forced-colors: active) {
  .window { background: Canvas; background-image: none; border-color: CanvasText; box-shadow: none; }
  .card, .gcard, .ni.act, .select, .seg, .seg-btn.on, .btn-primary, .pill-grad {
    background: Canvas; background-image: none; border-color: CanvasText; box-shadow: none;
    color: CanvasText; forced-color-adjust: none;
  }
  .card[aria-selected="true"], .btn-primary, .pill-grad, .seg-btn.on {
    background: Highlight; color: HighlightText; border-color: Highlight;
  }
}
@media (prefers-contrast: more) {
  .window {
    background-color: #07060D; background-image: none;
    border-color: rgb(255 255 255 / .32); border-top-color: rgb(214 200 255 / .44);
    box-shadow: 0 32px 80px rgb(0 0 0 / .70);
  }
  .card, .gcard { border-color: #3E3E46; }
  .helper, .sec-label, .ni, .side-foot { color: #C6C6D0; }
  .btn-primary, .pill-grad, .seg-btn.on { background-image: none; background-color: #B7A4FF; }
}
```

- **When to use:** if the product needs the calmest possible tinted shell (e.g. a future "calm" appearance option), on low-end GPUs where any radial is unwanted (a single linear-gradient is the cheapest possible layer), or as the automatic flattening target under `prefers-contrast: more`. It is also the closest drop-in replacement for the current grey "Gradient B" shell: swap the one `background-image` line and keep the rest.
- **Cautions:** because the whole top edge is equally bright, the titlebar title and window controls sit on the brightest pixel (still 16.05 / 7.51 / 6.47:1). It reads as a "tinted panel" more than a "glow" because there is no localised source; banding exposure is the highest of the three (66 centreline colours; uniform full-width stripes) if the renderer does not dither.

### 5.4 Shared extras (optional, not required)

**Optional static grain** (cosmetic only — masks band edges on non-dithering engines; it does not add bit depth). Add this once to any of A/B/C and keep `.window > *` above it:

```css
/* Optional finish: static 160 px SVG grain at 5% overlay, below all content.
   Do not animate. Hidden by the forced-colors / prefers-contrast blocks above. */
.window > * { position: relative; z-index: 1; }
.window::before {
  content: "";
  position: absolute; inset: 0; z-index: 0;
  border-radius: inherit;
  pointer-events: none;
  opacity: .05;
  mix-blend-mode: overlay;
  background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.9' numOctaves='2' stitchTiles='stitch'/%3E%3CfeColorMatrix values='0 0 0 0 .5 0 0 0 0 .5 0 0 0 0 .5 0 0 0 1 0'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E");
  background-size: 160px 160px;
}
@media (forced-colors: active), (prefers-contrast: more) {
  .window::before { display: none; }
}
```

**At a glance**

| | A · Violet Vault | B · Ion Mesh | C · Velvet Ramp |
| --- | --- | --- | --- |
| Layers | 2 radials + 1 linear | 3 radials + 1 linear | 1 linear |
| Hues on wall | 1 (violet) | 3 (violet, azure, rose) | 1 (violet) |
| Light anchor | top-centre, above edge | top-centre + both shoulders | uniform top edge |
| Peak pixel | `#21154A` (top centre) | `#1E1C45` (top-right shoulder) | `#1B1533` (whole top edge) |
| Peak OKLCH L / C / H | 0.248 / 0.093 / 288° | 0.254 / 0.075 / 282° | 0.221 / 0.057 / 290° |
| Floor | `#07060D` | `#07060E` | `#07060D` |
| Worst `#F5F5F7` | 15.18:1 AAA | 14.75:1 AAA | 16.05:1 AAA |
| Worst `#A9A9B4` | **7.10:1 AAA** | 6.90:1 AA | **7.51:1 AAA** |
| Worst `#A78BFF` | 6.12:1 AA | 5.95:1 AA | 6.47:1 AA |
| Banding exposure (centreline) | Medium-low (93 colours) | Medium (89 colours) | Medium (66 colours) |
| Read as | premium lit stage | expressive aurora | tinted panel |
| Decision | **Ship** | Only on request | Fallback / calm option |

---

## 6. The accent gradient on selected controls

### 6.1 Definition and contrast

**Token:** `--grad-select: linear-gradient(135deg, #A58EFF 0%, #C294FF 48%, #FF8AD2 100%);` — three opaque stops, direction and stops fixed (same grammar as `--grad-play` in [color.md](color.md) §2: midpoint explicit, no uncontrolled two-stop blend, no cyan so `accent2` stays a semantic secondary).

| Stop | Hex | OKLCH (L / C / H) | Ink `#060607` | White `#FFFFFF` |
| --- | --- | --- | --- | --- |
| 0% | `#A58EFF` | 0.715 / 0.161 / 291° | **7.63:1** | 2.70:1 ✗ |
| 48% (mid) | `#C294FF` | 0.751 / 0.156 / 303° | **8.65:1** | 2.34:1 ✗ |
| 100% | `#FF8AD2` | 0.782 / 0.164 / 344° | **9.47:1** | 2.14:1 ✗ |
| Full gradient (1,001 samples) | — | — | **min 7.63:1, max 9.47:1 — AAA** | **min 2.14:1 — fails 3:1** |

- **Always `--ink: #060607` on the fill, never white.** White fails even the 3:1 non-text threshold at every point (min 2.14:1). Ink clears AAA across the whole gradient.
- Start `#A58EFF` is deliberately one step lighter than `#A78BFF` (`accent`): the gradient's violet end sits beside flat accent marks (focus rings, toggle tracks) without going darker/heavier than them, and it buys the 7.63:1 floor.
- Hover, focus and pressed states **never change the gradient stops or direction** — state is expressed by the lift shadow, 1 px press translation, inner highlight, or the focus ring. Dimming/recolouring the fill would invalidate the measured contrast.
- If a flat fallback is needed (forced-colors, print, old engine), use solid `#A58EFF` with `#060607` ink (7.63:1), or the system `Highlight`/`HighlightText` pair in forced-colors.

### 6.2 Where the gradient appears — and where it does not

| Control | Treatment | Why |
| --- | --- | --- |
| **Primary pill button** ("Check now", "Save", "Apply", one per view) | `--grad-select`, `border-radius: 999px`, ink text, inner top highlight `.32`, soft violet lift shadow `0 4px 14px rgb(147 144 255 / .26)`; hover deepens lift, active translates 1 px down | The one hero action on the page; this is the Mewzy-style pill moment. |
| **Selected segment** in a segmented control | `--grad-select`, ink text, inner top highlight `.30`, same radius as segment (6 px inside 8 px trough) | A selected segment is the compact form of "chosen primary option". Gradient reads clearly at 36 px height because the control is ~60–100 px wide per segment. |
| **Selected chip / filter pill** | `--grad-select`, ink text; unselected chips stay `#18181B` + hairline | Same meaning as selected segment. |
| **Header logo mark** (26 px) | Keep existing `--grad-play` (cyan → violet → pink) | Brand mark, already shipped; it is the only place the full Ion Prism sweep is allowed in Settings. |
| **Selected card** (Appearance/Controls theme cards) | **No gradient fill.** `#18181B` fill + 1 px `#A78BFF` border + solid `#A78BFF` check badge with ink check + text label | Cards are large surfaces with body copy; gradient behind text breaks contrast predictability and turns a selection into decoration. Border + badge + label carry the state. |
| **Toggle on, radio on, checkbox/check badge** | **Solid `--accent` `#A78BFF`**, ink glyph/thumb/check | A 17–40 px mark cannot resolve a gradient; it would just look like a slightly unreliable solid. Solid accent keeps the state crisp and consistent with the focus ring. |
| **Selected sidebar item** | Opaque `#18181B`, `#F5F5F7` label, accent icon; no gradient bar | Persistent navigation should be quieter than the page's primary action. |
| **Progress / slider fill** | Unchanged: slider fill stays `#F5F5F7` in Settings (seek bar progress in the Player keeps `--grad-progress`) | Don't introduce a second gradient grammar in Settings. |
| **Focus ring** | Solid `#A78BFF`, 2 px, 2 px offset | Must be identical everywhere and independent of backdrop. |
| **Hover / selected rows, inputs, wells, troughs** | `#18181B` / `#202024` flat fills, hairline borders | Dense repeated content stays tonal. |

**One-line rule:** *gradient fills carry "primary / chosen"; solid accent carries "on / active / focused"; the wall carries "place".* No control uses both gradient and solid accent in the same small mark; gradient never appears on more than one primary action per view (a page with a segmented control and a primary button can have both because only one is the primary commitment at a time; e.g. General has a segmented Language control but no primary button).

### 6.3 CSS for the selected-control layer

The blocks in §5 already include this; as a standalone override for the existing `settings3` CSS (where `.seg-btn.on` currently uses `--grad-play`), apply:

```css
:root {
  --grad-select: linear-gradient(135deg, #A58EFF 0%, #C294FF 48%, #FF8AD2 100%);
}
/* Replace --grad-play with --grad-select on Settings selection fills only */
.seg-btn.on,
.btn-primary,
.pill-grad,
.chip[aria-pressed="true"] {
  background-color: #A58EFF;
  background-image: var(--grad-select);
  color: var(--ink);                 /* #060607 — never white */
  box-shadow: inset 0 1px 0 rgb(255 255 255 / .30);
}
.btn-primary,
.pill-grad {
  border-radius: 999px;
  box-shadow:
    inset 0 1px 0 rgb(255 255 255 / .32),
    0 4px 14px rgb(147 144 255 / .26);
}
/* Logo keeps --grad-play; toggles/radios/badges/focus stay solid accent */
.logo { background-image: var(--grad-play); color: var(--ink); }
.sw.on, .on > .radio, .check-badge { background-color: var(--accent); }
:focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; }
```

---

## 7. Contrast verification

**Method:** every pixel of the 720 × 500 window evaluated with the exact layer stack (sRGB alpha compositing, base ramp → bloom → core; CSS paint order respected). Text tokens tested against the single **brightest pixel** (not an average). The same percentage geometry yields the same peak and floor hexes at 1216 × 688. Thresholds: 4.5:1 normal text (AA), 7:1 AAA, 3:1 large text / UI components.

### 7.1 Worst-case (brightest pixel) per option

| Background (brightest pixel) | Where | L | `#F5F5F7` | `#A9A9B4` | `#A78BFF` | `#5FCCFF` | `#FF587A` | `#5FE07A` |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| **A `#21154A`** | top edge, x ≈ 347 | 0.0135 | **15.18** AAA | **7.10** AAA | **6.12** AA | 9.10 | 5.45 | 9.78 |
| **B `#1E1C45`** | top edge, x ≈ 600 | 0.0154 | 14.75 AAA | 6.90 AA | 5.95 AA | 8.85 | 5.30 | 9.51 |
| **C `#1B1533`** | whole top edge | 0.0101 | 16.05 AAA | 7.51 AAA | 6.47 AA | 9.63 | 5.77 | 10.34 |

### 7.2 Reference surfaces

| Surface | Hex | L | `#F5F5F7` | `#A9A9B4` | `#A78BFF` | `#5FCCFF` | `#FF587A` | `#5FE07A` |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Floor (all options) | `#07060D` | 0.0020 | 18.53 AAA | 8.67 AAA | 7.47 AAA | 11.11 | 6.66 | 11.94 |
| Card / sidebar item | `#0F0F11` | 0.0048 | 17.59 AAA | 8.23 AAA | 7.09 AAA | 10.55 | 6.32 | 11.33 |
| Selected / elevated | `#18181B` | 0.0093 | 16.27 AAA | 7.61 AAA | 6.56 AA | 9.76 | 5.85 | 10.49 |
| Hover | `#202024` | 0.0147 | 14.91 AAA | 6.97 AA | 6.01 AA | 8.94 | 5.36 | 9.61 |
| A H1 area | `#191037` | 0.0085 | 16.48 AAA | 7.71 AAA | 6.65 AA | 9.88 | 5.92 | 10.62 |
| A mid-height (y ≈ 250) | `#0B0815` | 0.0030 | 18.20 AAA | 8.51 AAA | 7.34 AAA | 10.92 | 6.54 | 11.73 |
| B top centre | `#201348` | 0.0124 | 15.45 AAA | 7.23 AAA | 6.23 AA | 9.27 | 5.55 | 9.96 |
| B left shoulder | `#271640` | 0.0138 | 15.13 AAA | 7.08 AAA | 6.10 AA | 9.07 | 5.43 | 9.75 |

**Reading the table**

- On the brightest pixel of the recommended shell A, primary text is **AAA** (15.18:1), secondary text is **AAA** (7.10:1) and accent-as-text/icons clear **AA** (6.12:1) and the 3:1 non-text threshold with room to spare. Accent still is not for running body copy — it is for functional icons, links, borders and controls (color.md §2).
- B's brightest pixel drops `muted` to 6.90:1: still AA for normal text, still fine as a secondary text colour, but 0.1 below the AAA line the rest of the product holds. If B is ever picked, that is a conscious trade-off, not an accident.
- Dense UI never sits directly on the peak: cards at `#0F0F11` keep the original 17.59 / 8.23 / 7.09:1. The canvas numbers matter for page headings, section hints outside cards and the sidebar footer — all of which are AAA/AA on A.
- Non-colour cues remain mandatory: selected card = border + check + label; focus = ring + offset; switches/radios = thumb position + dot; danger/success = icon + label.

---

## 8. Which surfaces get the same treatment — and which stay flat

The rule behind the table: **the gradient belongs to a sparse window-level "stage" whose content sits below/outside the light; it never sits behind video, dense scrolling lists, or a second elevated layer's text.** It also only appears on the outer window, never on cards/panels.

| Surface | Verdict | Recipe / treatment | Why |
| --- | --- | --- | --- |
| **Settings window shell** (all pages: General, Playback, Appearance, Controls, Shortcuts, Language, About) | **YES — ship** | **A Violet Vault**, identical on every page | Sparse, fixed-size, one header, opaque cards; the shell is the product's calm branded home. |
| **Settings content** (cards, rows, inputs, selects, segmented troughs, notes, previews) | **Flat, opaque** | `#0F0F11` / `#18181B` / `#202024`, hairlines | Text density and state colours need constant ratios; the field stays behind them. |
| **About page / empty states / onboarding-style single-column views** | **YES** | A (same shell; reuse the shell class, no new geometry) | Same sparse structure as Settings. |
| **Dialogs & modal confirmations** (resume popup, unsaved changes, licence viewer, update prompt) | **NO — stay flat** | Opaque `#18181B` (elevated) + neutral smoke scrim `rgb(0 0 0 / .55)` behind; shared 1 px top inner highlight `rgb(255 255 255 / .06)` is allowed; no gradient, no blur, no violet drop shadow | Transient, small, must separate from whatever is behind it (possibly a gradient window or video); text must keep `#18181B` ratios (16.27 / 7.61 / 6.56). A second gradient inside a dialog would compete with the dialog's own action. |
| **Menus, popovers, context menus, tooltips** | **NO — stay flat** | `#18181B`/`#202024` opaque + hairline; shadow black only | Light-dismiss surfaces; Fluent/Acrylic-like blur is out of scope for Settings; tiny area, clarity first. |
| **Queue / Up Next / Tracks drawer** | **NO — stay flat** | Opaque `#0F0F11` panel (drawer over solid pages) or existing neutral glass only when it overlays video; rows flat, hover `#202024`, active accent | Dense scrolling list with metadata, drag handles and durations; a gradient behind or inside it would slide under text and add contrast variance row by row. |
| **Audio-only / Now Playing wide & spotlight (neutral shell)** | **YES — the second home for A** | **A Violet Vault extended to the full window**: reuse the three layers unchanged — percentage geometry scales to any window, so the peak stays `#21154A`; only the linear base ramp stretches over the taller box, which moves the same colour sequence down the window. If a wider, shallower bloom is wanted for 16:9, try `ellipse 100% 64% at 50% -12%` at the same alphas and re-scan the peak | Sparse, immersive, content-light: the one other place where a lit room behind the controls feels like a product and not a theme. Album art stays opaque; bottom transport/controls stay on flat/opaque surfaces. Do not derive the shell from artwork by default (Apple Music's light-cover surprise); if that is ever offered it is an opt-in "Match artwork" mode with the same luminance ceiling. |
| **Home (neutral shell outside artwork rows)** | **PARTIAL — yes, at reduced amplitude** | **A at 60–70% layer alpha** (multiply the core and bloom alphas by 0.6–0.7: bloom `.12/.063/.019`, core `.021/.0084`), peak `#1E1442` (0.6×) to `#201546` (0.7×), `muted` 7.31–7.18:1; or simply **C Velvet Ramp**. Cards/rows stay opaque `#0F0F11` | Home is content-first: the hero row and thumbnails already supply colour. A quiet single-hue dawn behind the top bar ties Home to Settings without competing with poster art. Never put the wash inside cards or behind the grid below the fold. |
| **Player chrome: top bar, bottom transport, side panels outside video, mini-player, PiP, media-info panel** | **NO — stay flat / neutral** | Opaque `#0F0F11`/`#18181B` panels, neutral scrims and neutral glass only over moving video (per color.md §7); **no violet wash**; the existing `--grad-play` stays on the Play button / primary CTA, `--grad-progress` on progress, solid `--accent` on focus/state | The video is the interface; any ambient violet fights the picture and shifts perceived colour in the film. Player chrome can carry the same *finish* details (black shadows, 1 px top inner highlight, hairline) without the field. |
| **Video stage / letterbox** | **Flat pure `#000000`** | — | Always. Pure black belongs only here. |
| **Queue drawer / popovers floating over video** | Flat/neutral glass as already approved in color.md §7, never the violet field | — | They overlay moving imagery; neutral or translucent neutral only. |
| **On-video overlays, seek bar, controls over video** | Flat/neutral scrims, existing gradient only on progress fill | — | Contrast must come from scrims, not the film. |

**Propagation rule for the audio-only/Home variants:** keep the same hue family (deep source `#5E30F8`, core `#A78BFF`), the same floor `#07060D`, the same peak luminance ceiling (L ≤ 0.014 for full strength; ≤ 0.010 for Home), and the same opaque card layer. Only the ellipse geometry scales with the window and the opacity scales with how sparse the surface is. If a surface has rows of text directly on the field, it does not get the field.

---

## 9. QA checklist before implementation is called done

- [ ] Only `.window` (shell) changes across Settings pages; cards remain opaque `#0F0F11`, elevated `#18181B`, hover `#202024`, hairlines `#2A2A2F` / `rgb(255 255 255 / .07)`.
- [ ] Recipe A values copied exactly: bloom `rgb(94 48 248 / .20 → .105 @36% → .032 @62% → 0 @82%)`, core `rgb(167 139 255 / .035 → .014 @42% → 0 @74%)`, ramp `#120D24 → #0E0A1C → #0A0814 → #080711 → #07060D` at 0/28/55/78/100%; `background-color: #0B0817` declared before the image.
- [ ] Peak pixel re-scanned after any change: A must stay at `#21154A` (±1 level) with `#A9A9B4` ≥7.0:1, `#A78BFF` ≥6.0:1, `#F5F5F7` ≥15:1. If a change drops `muted` below 7:1, lower the bloom alpha; never compensate by darkening the text token.
- [ ] No translucent cards, no `backdrop-filter`, no violet outer shadow, no per-card glow, no animated background/gradient/grain/hue.
- [ ] Gradient fills exist only on the single primary pill and selected segments/chips; `.logo` keeps `--grad-play`; toggles, radios, check badges, selected nav, cards, focus ring stay solid accent.
- [ ] Selected states still show a non-colour cue (check badge/label, icon, thumb position).
- [ ] Forced-colors and `prefers-contrast: more` flatten to Canvas / `#07060D` with no gradient image and no grain; verify the `prefers-contrast` block hides `::before` if the optional grain is enabled.
- [ ] Test at 720 × 500 (shipped) and 1216 × 688, plus 800 × 500 minimum; 100 / 125 / 150% scaling; check the titlebar midpoint, H1 row, sidebar footer and first card edge at each.
- [ ] Test on a 6-bit+FRC laptop panel, an OLED panel and low brightness; review from lossless PNG captures only; if a Firefox build is ever shipped, inspect for stripes and switch to C (or a baked dithered image) rather than adding animated noise.
- [ ] Dialogs, menus, Queue/Tracks drawer, Player chrome and the video stage remain flat; only Audio-only (A extended) and Home (A at 60–70% or C) inherit the field, with their own peak re-scan.
- [ ] Old grey "Gradient B" radial (`#222429 → #141519 → #060607`) is removed from every Settings page so no page mixes neutral grey wash with violet field.

---

## 10. Sources

**Platform guidelines**
- [Apple HIG — Dark Mode](https://developer.apple.com/design/human-interface-guidelines/dark-mode)
- [Apple HIG — Materials](https://developer.apple.com/design/human-interface-guidelines/materials)
- [Apple HIG — Color](https://developer.apple.com/design/human-interface-guidelines/color)
- [Fluent 2 — Material](https://fluent2.microsoft.design/material) · [Fluent 2 — Color](https://fluent2.microsoft.design/color)
- [Microsoft Learn — Mica material](https://learn.microsoft.com/en-us/windows/apps/design/style/mica) · [Materials in Windows](https://learn.microsoft.com/en-us/windows/apps/design/signature-experiences/materials)
- [Material 3 — Color roles](https://m3.material.io/styles/color/roles) · [Tone-based surface color in Material 3](https://m3.material.io/blog/tone-based-surface-color-m3)

**Products**
- **Apple Music:** [MacObserver — Apple Music adaptive album colors in iOS 26.4](https://www.macobserver.com/tips/apple-music-dark-mode-issue-in-ios-26-4-annoys-users-heres-a-quick-fix) · [Drmare — How to make Apple Music dark mode](https://www.drmare.com/apple-music/making-apple-music-dark-mode-work-on-your-devices.html) · [AI Web Style — Apple Music extraction](https://www.aiwebstyle.com/styles/apple-music.html) (third-party)
- **Spotify:** [OpenDesignMD — spotify.com design tokens](https://opendesignmd.com/designs/spotify) · [shadcn.io — Spotify design system](https://www.shadcn.io/design/spotify/raw) (third-party extractions)
- **Linear:** [Linear tokens extract](https://raw.githubusercontent.com/nexu-io/open-design/main/design-systems/linear-app/tokens.css) · [Linear design system tokens](https://raw.githubusercontent.com/soulcore-dev/soul-design-md/main/designs/linear/DESIGN.md) · [Linear changelog](https://linear.app/changelog) (third-party extractions)
- **Raycast:** [Raycast Manual — Themes](https://manual.raycast.com/themes) · [Raycast design tokens](https://github.com/raycast-tw/raycast.tw/blob/main/Design.md)
- **Arc:** [Arc reverse-engineering notes](https://github.com/VictorKildahl/cra/blob/main/docs/arc-reverse-engineering.md) · [Arc release notes — Space Themes](https://start.arc.net/release-notes)
- **Discord:** [Discord Support — Color themes and appearance](https://support.discord.com/hc/en-us/articles/207260127-How-to-Change-Discord-Color-Themes-and-Customize-Appearance-Settings) · [Discord dark mode colours and contrast](https://themeandcolor.com/blog/discord-dark-mode-colors)
- **Instagram:** [Instagram dark mode colours, gradient and contrast](https://themeandcolor.com/blog/instagram-dark-mode-colors)
- **Figma:** [Figma plugin docs — Semantic color tokens](https://www.figma.com/plugin-docs/css-variables/) · [Figma Learn — background tokens](https://help.figma.com/hc/id/articles/33024539096471) · [Theme and color comparison](https://themeandcolor.com/blog/app-dark-mode-colors)
- **Mewzy:** no public documentation, CSS or design system found on 2026-12-19; used only as the visual brief from Richard's screenshot (near-black page, deep violet top glow, minimal white type, pink/violet gradient pill).

**Gradient craft, banding, colour and accessibility**
- [gradients.sh — Gradient banding in CSS and WebGL and how to fix it (24 Nov 2026)](https://gradients.sh/blog/gradient-banding) — Chrome 154 vs Firefox 157 dithering tests, noise-overlay measurements, bit-depth limits
- [Mozilla Bug 627771 — Add dithering to gradient colour transitions](https://bugzilla.mozilla.org/show_bug.cgi?id=627771)
- [CSS Images Module Level 4 — Gradients](https://drafts.csswg.org/css-images-4/#gradients) · [MDN — radial-gradient()](https://developer.mozilla.org/en-US/docs/Web/CSS/gradient/radial-gradient) · [MDN — linear-gradient()](https://developer.mozilla.org/en-US/docs/Web/CSS/gradient/linear-gradient)
- [CSS Color Module Level 4 — OKLCH / OKLab](https://www.w3.org/TR/css-color-4/) · [MDN — feTurbulence](https://developer.mozilla.org/en-US/docs/Web/SVG/Reference/Element/feTurbulence)
- [W3C WCAG 2.2](https://www.w3.org/TR/WCAG22/) · [Understanding SC 1.4.3 Contrast (Minimum)](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html) · [Understanding SC 1.4.11 Non-text Contrast](https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast.html) · [F83: background image contrast](https://www.w3.org/WAI/WCAG22/Techniques/failures/F83)

**Project documents**
- [settings-background.md](settings-background.md) — flat/neutral background study, opacity ceilings and earlier banding analysis
- [color.md](color.md) — Ion Prism tokens, `--grad-play`, `--grad-progress`, glow and glass rules
- [apple-dark-settings.md](apple-dark-settings.md) — Apple dark tokens and Settings geometry
- [ui-principles.md](ui-principles.md) — A7, A12, A13, M4, M8, M20
- `docs/designs/src/settings3-*.html` — current 720 × 500 shell and components that these recipes patch
