# Skip Glyph Research — 10 s Back / Forward Icon Geometry and Dynamic Skip Steps

**Project:** MediaPlayer (working title)  
**Date:** 19 December 2026  
**Question:** Why does the `10` in the circular skip arrows not look aligned inside the arrow in `settings2-controls.png`, how do YouTube, Material Symbols, Lucide, Apple, VLC and mpv draw the 10-second glyph, what is the exact optical geometry for a 24 px icon, and must the number change when the user changes Skip step?  
**Companions:** [settings2-controls.html](../../designs/src/settings2-controls.html) · [glyph-skip-back.svg](../../designs/src/glyph-skip-back.svg) · [glyph-skip-forward.svg](../../designs/src/glyph-skip-forward.svg) · [skip-glyph-fix.png](../../designs/skip-glyph-fix.png) · [typography-icons.md](typography-icons.md) · [control-buttons.md](control-buttons.md) · [settings-ia.md](settings-ia.md) · [design.md](../design.md)

**Evidence tags:** **[S]** live source code or asset · **[D]** official docs / specification · **[E]** third-party export or extraction · **[V]** measured from a rendered raster. All live URLs were fetched on 19 Dec 2026.

---

## 0. Verdict

> **The old number is not misaligned inside its own loop — it is centred on the wrong loop.** The loop itself sits at `y = 13.6` in a 24-unit grid whose centre is `y = 12`, so both loop and numeral are **1.6 u (1.33 px at 20 px) low**. The numeral then adds a second problem: it is **live 6.9-unit text** (only ≈5.0 u / 4.2 px tall at 20 px, 3.5 px at 17 px), anchored by advance width rather than ink bounds, so hinting and side bearings make its optical position drift. In the 17 px Bubbly build it collapses to a 3.5 px soft blob inside a ring that has thinned to 1.28 px. Richard is seeing both defects at once.

The redesigned pair:

- Draws the loop at **centre `(12, 12.4)`**, centreline **radius `8.0`**, **stroke `2.0`**, outer diameter **18 u** (matching YouTube's 9 u outer / 7 u inner radii), with round caps.
- Replaces the open chevron-plus-bar construction with a **single filled rounded wedge** (base `x = 10.7`, `y = 1.4–7.4`; tip `(5.3, 4.4)`; 1.8 u round join). It is mirrored for forward.
- Replaces `<text>` with **outlined Inter Bold 700 numerals**: visual height **6.00 u**, ink width **7.86 u**, baseline **15.21 u**, ink box **`x 7.97–15.83`, `y 9.30–15.30`**, optical centre **`(11.90, 12.30)`** — 0.10 u left and 0.10 u above the loop centre to balance the heavier round `0`.
- Ships the default **10 s** state as two static SVGs using `currentColor` and a `24 × 24` viewBox. It stays legible at 24 px, 48 px and the existing 20 px transport slot; 24 px is recommended for the numbered pair.
- **Must change when Skip step changes.** The product spec already allows **5 / 10 / 15 / 20 / 30 / 60 / 120 s**; a permanent `10` becomes a false affordance for every other value. 1–2 digit steps keep the 6.0 u numeral box; `120` is auto-fitted to a 5.0 u box (9.97 u wide) or optionally reads `2m`; any unknown/custom value falls back to the **unnumbered loop**. Tooltips, `aria-label` and OSD update with it.

**One-line review rule:** *Loop centre sits 0.4 u low, numerals sit 0.1 u up and left of that, and the numeral layer always matches the active Skip step.*

![Current vs redesigned skip glyphs at 24 px and 48 px](../../designs/skip-glyph-fix.png)

---

## 1. What is wrong with the current glyphs

The preview art defines both icons once as `<symbol id="i-skipback">` / `<symbol id="i-skipfwd">` ([settings2-controls.html](../../designs/src/settings2-controls.html) lines 182–183) and reuses them through `<use>` in the Clean and Bubbly previews. `.pi` draws them at **20 px** in Clean and **17 px** inside the Bubbly bubble (`.bub .pi { width:17px; height:17px; stroke-width:1.7 }`). The same symbol pair is copy-pasted into 25 mockup HTML files, so the error propagates everywhere.

### 1.1 Measured source geometry **[S]**

| Property | Skip back (`#i-skipback`) | Skip forward (`#i-skipfwd`) | Consequence |
| --- | --- | --- | --- |
| Arc centre | `(12.2, 13.6)` | `(11.8, 13.6)` | **1.6 u below the 24 u frame centre `(12, 12)`**; pulled inward by 0.2 u on each side. |
| Arc radius / stroke | `R 8.4`, `1.8` attr | `R 8.4`, `1.8` attr | Outer radius 9.3 u → outer loop 18.6 u wide; inner radius 7.5 u → inner Ø 15.0 u. At 20 px the ring is 1.5 px; at 17 px it is 1.28 px. |
| Loop outer bounds (incl. stroke) | `x 2.9–21.5`, `y 4.3–22.9` | `x 2.5–21.1`, `y 4.3–22.9` | Bottom nearly touches the 24 u edge; loop centre is 1.6 u low. |
| Arrow construction | Bar `M12.2 5.2 H4.2` + chevron `M8.2 1.7 L4.2 5.2 L8.2 8.7` | Bar `M11.8 5.2 H19.8` + chevron `M15.8 1.7 L19.8 5.2 L15.8 8.7` | Three separate 1.8 u strokes overlap along `x 4.2–8.2` / `15.8–19.8`; at small sizes the bend thickens into a blob; head is an open chevron, not a closed wedge. |
| Overall ink bbox | `x 2.9–21.5`, `y 0.8–22.9` (18.6 × 22.1, centre `12.2, 11.85`) | `x 2.5–21.1`, `y 0.8–22.9` (18.6 × 22.1, centre `11.8, 11.85`) | Bounding-box centring hides the defect: the arrow reaches high, the heavy ring + number sit low. |
| Numeral element | `<text x="12.2" y="16.1" text-anchor="middle" font-family="Segoe UI, sans-serif" font-size="6.9" font-weight="700">10</text>` | Mirror at `x = 11.8` | Live font rasterisation, not geometry; depends on installed face; cannot be a 3-digit value at this size. |
| Numeral vector metrics | Segoe UI Bold `1` = 4.94 u, `0` = 5.00 u tall (cap centre ≈ 13.63 u) | same | The numeral is centred on the low loop (13.6), i.e. **+1.6 u / 1.33 px low at 20 px, 1.6 px low at 24 px, 3.2 px low at 48 px**. |
| Numeral ink drift | Advance-anchored at 12.2; measured ink centre ≈ 12.4 | Advance-anchored at 11.8; measured ink centre ≈ 12.0 | Back and forward are not symmetric around `x = 12`: the back `10` lands ≈ +0.4 u right of grid centre, the forward one at ≈ 0.0 u. At 20 px this is a further visible 0.3 px bias on the back button. |
| On-screen at 20 px (Clean) | font 5.75 px, numeral height ≈ 4.17 px | same | Hinting and ClearType/grayscale AA dominate a 4-pixel-tall glyph; counters look soft and its optical balance drifts with zoom. |
| On-screen at 17 px (Bubbly) | font 4.89 px, numeral height ≈ 3.54 px | same | The numeral is a ~3.5 px smudge. `.bub .pi { stroke-width:1.7 }` is **ignored** because each path carries its own `stroke-width="1.8"` presentation attribute, which beats inheritance: ring stroke = 1.8 × 17/24 = **1.275 px**, not 1.7 units. |

### 1.2 Why this reads as “the number does not align inside the arrow”

1. **Vertical misalignment is real at the component level.** The numeral's cap box *is* mathematically centred on the arc centre (`16.1 − 4.94/2 = 13.63` vs `13.6`), but that centre is 1.6 u below the icon box and below the neighbouring Previous / Play / Next glyphs (all centred at `y ≈ 12`). The loop and number both hang low; the high arrow tip makes the raw bounding box look centred and masks the error in code review.
2. **Horizontal drift from live-text anchoring.** `text-anchor="middle"` centres the advance box, not ink. The back glyph's measured ink centre is ≈ +0.2 u right of its anchor (+0.4 u from the grid centre); the forward glyph is different. A vector outline removes this variable entirely.
3. **The numeral is too small to hold a crisp edge.** At the delivered sizes the old numeral is ≈5.0 u tall, only **4.2 px at 20 px** and **3.5 px at 17 px**. Every reference that puts a number inside the loop uses a numeral around **6 u** tall (Material Symbols) or larger (YouTube ≈6.5 u, Apple 8.65 u). At 3.5–4.2 px, rasterisation decides the apparent centring, not the path.
4. **The stroke construction adds visual noise.** The 5.8 u chevron's round caps overlap an 8.0 u horizontal bar for 4 u, producing a thick joint and an arrowhead whose tips read as two blobs at 17–20 px. It also cannot keep a consistent weight in Bubbly because of the per-path attribute override.

---

## 2. How the references draw the 10-second skip glyph

### 2.1 Comparison at a glance (normalised to a 24-unit frame)

| Source | Loop geometry (24 u frame) | Arrowhead | Numeral inside loop? | Numeral geometry | Changes with Skip step? |
| --- | --- | --- | --- | --- | --- |
| **YouTube** (live player, bundle `32ecd6ef`) **[S]** | centre `(12, 12)`; outer **R 9.0**, inner **R 7.0**, ring 2.0 u thick | 2 u-thick chevron in upper corner; tip `(6.82, 3.92)`, outer wings `(10.18, 0.57)` / `(10.17, 7.27)`; merged into ring top | Yes | Live `<text>`, CSS `font-size: 9px`, `font-weight: 900`; back `x=6.5 y=15`, forward `x=7.05 y=15.05`; ink ≈ 10 u wide, ≈ 6.5 u tall; optically ≈ 0.2 u above and ≈ 0.5 u left of loop centre | Desktop buttons are hard-wired `-10` / `+10`; DOM text is set from `Math.abs(j).toString()`, so it is data-driven but never shows anything else today |
| **Material Symbols** (`replay_10`, `forward_10`, outlined default) **[D][E]** | centre `(12, 13)`; centreline **R 8.0**, **stroke 2.0**; outer **R 9.0** (`x 3–21`, `y 4–22`), inner **R 7.0** | 2 u-thick chevron spanning `x 8.0–13.4`, `y 1.0–9.0`; tip `(8, 5)`; merged into ring top at `(11.85–12, 4–6)` | Yes | Outlined numeral shapes, **6.0 u tall**, `10` ink box `x 7.5–15.5`, `y 10–16` (8.0 × 6.0 u); centre `(11.5, 13.0)` → **0.5 u left** of loop centre; wall thickness 1.5 u; baseline `16.0` | Static family variants only: `replay_5` / `replay_10` / `replay_30` + `forward_5` / `forward_10` / `forward_30`; no 15, 20, 60 or 120; no generic numeral |
| **Lucide 1.94.0** **[S]** | `rotate-ccw` / `rotate-cw`: centre `(12, 12)`, centreline **R 9**, **stroke 2** → outer Ø 20 (`x 2–22`); open L-corner arrow `M3 3v5h5` (5 u arms) at top-left | Open stroked L, no filled wedge | **No numbered skip glyph** | None. `rewind` / `fast-forward` are double triangles; `skip-back` / `skip-forward` are triangle + bar | N/A. No `replay-10` / `forward-10` in 2,524 icons (only unrelated `arrow-up-10`, `arrow-down-10`, `clock-10`) |
| **Apple SF Symbols** (current `10.arrow.trianglehead.counterclockwise` / `.clockwise`; legacy names `gobackward.10` / `goforward.10`) **[E]** | tight bbox normalised to 24 u tall: centre `(12.00, 13.05)`; centreline **R 5.48**, outer **R 6.26**, inner **R 4.70**, **stroke 1.57** — a compact ring hugging the numeral; tight glyph bbox 21.91 × 24.0 u | Rounded filled wedge at top centre, protruding above the compact ring to the tight-bbox top | Yes, almost filling the ring | Outlined numerals, **10.91 u wide × 8.65 u tall**: ink box `x 6.45–17.36`, `y 8.89–17.54`, centre `(11.91, 13.21)`, baseline **17.48 u**; only ≈0.37 u clearance to inner ring top/bottom | Separate static symbols for **5 / 10 / 15 / 30 / 45 / 60 / 75 / 90 s** (both directions) plus `.ar` / `.hi` numeral localisations; no 20 or 120. Apps map the chosen interval to the matching symbol; custom intervals use the **unnumbered** `gobackward` / `goforward` (see Swiftfin below) |
| **VLC 4** (master, Qt/QML) **[S]** | **Not a closed ring**: Fluent `skip_back_10` / `skip_forward_10` single filled path, 24 × 24; ~1 u-thick U-turn arrow/top arc | Angular open arrow with a right-angle corner at top-left / top-right | No — numeral sits **below** the shallow arc | Inline outlines, two digits ≈ 9.5 u wide × ≈ 6–7 u tall [V], under the arc rather than enclosed | **Static 10 even though the action is configurable.** `SkipBackButton.qml` calls `Player.jumpBwd()`, which seeks by `short-jump-size` (`libvlc-module.c` defaults: extra-short 3, short 10, medium 60, long 300 s), while `VLCIcons.json` always maps `skip_back` → `ic_fluent_skip_back_10.svg`. Anti-pattern to avoid |
| **mpv OSC** (master) **[S]** | No circular-arrow glyph; icon-font symbols `skip_backward` / `skip_forward` (`E004` / `E005` classic, `E205` / `E206` fluent), in 32–40 px targets | Unnumbered media-skip icon | **No numeral at all** | None | Deliberately unnumbered: left click `seek -5` (back) / `seek 10` (forward), right click `seek -30` / `seek 60`, middle click `frame-back-step` / `frame-step`; all bindings are user-overridable. One button maps to several distances, so a baked `10` would be wrong |
| **Current MediaPlayer mockups** **[S]** | centre `(12.2, 13.6)` / `(11.8, 13.6)`, centreline R 8.4, stroke 1.8 | Open 1.8 u chevron + overlapping bar | Yes | Live Segoe UI 700, `font-size 6.9`, baseline `16.1`, visual height ≈ 5.0 u | Hard-coded `"10"` text in every copy |
| **Redesigned assets** **[S]** | centre **`(12, 12.4)`**, centreline **R 8.0**, **stroke 2.0**; outer **R 9.0** / inner **R 7.0** | Filled rounded wedge: base `x 10.7`, `y 1.4–7.4`, tip `(5.3, 4.4)`, 1.8 u round join; rendered `x 4.4–11.6`, `y 0.5–8.3` | Yes | Outlined Inter Bold 700: **6.00 u tall**, **7.86 u wide**, ink box `x 7.97–15.83`, `y 9.30–15.30`, baseline **15.21 u**, optical centre **`(11.90, 12.30)`** | Delivered SVG = default `10`; runtime swaps the numeral layer per step (see §4) |

### 2.2 YouTube — live bundle evidence **[S]**

Fetched 19 Dec 2026 from `https://www.youtube.com/s/player/32ecd6ef/...` (`www-player.css` and `player_es6_tcl.vflset/en_US/base.js`, linked from the watch page's `jsUrl`).

- The control is a `button.ytp-button.ytp-jump-button`, 46 px wide with 9 px padding; it contains an SVG with `viewBox="0 0 24 24"` and one `<path class="ytp-circle-arrow">` plus `<text class="ytp-jump-button-text">`.
- Back path (from `base.js`; middle of the ring arc abbreviated here with `...`):
  `m18.95,6.28c-1.72,-2.09 -4.25,-3.28 -6.95,-3.28l-1.43,0l1.02,-1.02l-1.41,-1.41l-3.36,3.35l3.35,3.35l1.41,-1.41l-0.85,-0.86l1.27,0c2.1,0 ... z` — sampled geometry: bbox `x 3–21`, `y 0.57–21`, perfect ring centre `(12, 12)`, outer R 9, inner R 7. Arrow tip `(6.82, 3.92)`.
- Forward path begins `m19,12c0,2.1 ...` and mirrors the ring; bbox is identical, `x 3–21`, `y 0.57–21`.
- Text positions: forward `<text x="7.05" y="15.05">`; back `<text x="6.5" y="15">`. CSS: `.ytp-jump-button-text { fill:#fff; font-size:9px; font-weight:900 }`; no `font-family` is declared on the SVG text, so it inherits YouTube's UI font stack, not an icon font.
- Behaviour: `new Evb(a,-10)` and `new Evb(a,10)` are inserted under the `web_render_jump_buttons` flag. The constructor does `this.C.textContent = Math.abs(this.j).toString()` and builds tooltip/aria labels from `j` (“Seek forward $SECONDS seconds. (→)”). So the markup is already data-driven, but the product only instantiates ±10 s. On click, `.ytp-circle-arrow` spins 360° in 0.25 s (`ytp-jump-spin`, reversed for back) while the number stays fixed.
- **Difference from us:** YouTube sets the loop centre on the 24-grid (`y = 12`), lets the arrow rise to `y = 0.57`, and uses a much larger black-weight numeral (9 px/900 ≈ 10 u wide for two digits). That is why its number reads as locked inside the ring even though the ring is not vertically offset to compensate for the arrow.

### 2.3 Material Symbols — official `replay_10` / `forward_10` **[D][E]**

Fetched from Google Fonts' Material Symbols endpoint (`.../materialsymbolsoutlined/replay_10/default/24px.svg` and `.../forward_10/default/24px.svg`). Both use `viewBox="0 -960 960 960"`; divide coordinates by 40 and add 960 to `y` to get a 24 u frame.

- **Loop:** path arc is a 2.0 u thick band centred on `(480, -440)` → **`(12, 13)`**, outer radius 360 units = **9.0 u**, inner radius 280 units = **7.0 u**, centreline **8.0 u**, stroke **2.0 u**. Converted outer bounds: `x 3–21`, `y 4–22`.
- **Arrow:** `l62 62 -56 58 -160 -160 160 -160 56 58 -62 62` around `(480, -760)` → a 2 u-thick chevron with tip `(8.0, 5.0)`, outer top wing `(12.0, 1.0)`, outer bottom wing `(12.0, 9.0)`, inner wings `(13.4, 2.45)` / `(13.4, 7.55)`, merged into the ring's top at `x ≈ 11.85–12`, `y 4–6`. Spike of the arrow sets the top of the icon at `y = 1.0`.
- **Numerals (outlined paths, not text):** `1` = `x 7.5–10.5`, `y 10–16` (stem 1.5 u wide, flag from `x 7.5–9.0` at `y 10–11.5`); `0` outer = `x 11.5–15.5`, `y 10–16`, counter `x 12.5–14.5`, `y 11.5–14.5`; wall thickness 1.5 u. Combined `10` box = **8.0 × 6.0 u**, centred at **`(11.5, 13.0)`**, baseline `16.0`.
- The numeral is 6.0 u tall — exactly our chosen optical height — and sits 0.5 u left of the loop centre; both rings are shifted down to `y = 13` so the arrow at the top (down to `y = 1`) and the ring bottom (`y = 22`) balance the tight bbox from 1 to 22.
- **Duration coverage:** the Material Symbols set has `replay_5`, `replay_10`, `replay_30` and `forward_5`, `forward_10`, `forward_30`, plus the unnumbered `replay`; no 15, 20, 60 or 120 and no variable numeral. Each duration is a separately drawn static glyph.

### 2.4 Lucide 1.94.0 — deliberately no numbered replay glyph **[S]**

Checked the published `lucide-static` 1.94.0 file index: **2,524 icons**, none named `replay-10`, `forward-10`, `rotate-ccw-10` or `rotate-cw-10`. The closest icons are:

- `rotate-ccw`: `<path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/>`; `rotate-cw` mirrors it.
- Geometry: circle centre **`(12, 12)`**, centreline **R 9**, stroke **2**, outer Ø **20** (`x 2–22`), open upper-quadrant gap, arrow is a simple 5 u L-corner with round caps/joins. `rewind`/`fast-forward` are double triangles; `skip-back`/`skip-forward` are a triangle plus a vertical bar.
- **Lesson:** Lucide's 24-grid line language avoids numbers inside an arrow entirely. Once a number is required, the loop must shrink (or the numeral be outlined, as here) or else the inner circle becomes crowded. Lucide has no Skip-step settings surface because it has no numbered control.

### 2.5 Apple SF Symbols — a compact ring, huge outlined numerals, discrete duration set **[E][D]**

Apple renamed the legacy `gobackward.10` / `goforward.10` symbols to **`10.arrow.trianglehead.counterclockwise`** / **`10.arrow.trianglehead.clockwise`**. The mapping is confirmed by SFSafeSymbols' alias table (`name_aliases.strings`):

```text
"gobackward.10" = "10.arrow.trianglehead.counterclockwise";
"goforward.10"  = "10.arrow.trianglehead.clockwise";
```

The same table lists both directions for **5, 10, 15, 30, 45, 60, 75 and 90**, each with `.ar` and `.hi` localised numeral variants. There is no 20 or 120.

I measured the current exported path (`10.arrow.trianglehead.counterclockwise.svg`, 65.8926 × 86.2383 canvas; ink bbox `x 4.963–60.929`, `y 12.461–73.767` = 55.967 × 61.306 units) and normalised its tight bbox to a 24 u square:

| Apple element | Raw export (units) | Normalised (24 u tight bbox) |
| --- | --- | --- |
| Ring centre | `(32.9355, 40.4336)` | **`(12.00, 13.05)`** (x includes 1.04 u side margin) |
| Centreline radius | 14 | **5.48 u** |
| Outer / inner radius | 16 / 12 | **6.26 u / 4.70 u** |
| Ring stroke | 4 | **1.57 u** |
| `10` ink box | `x 18.78–46.66`, `y 28.96–51.05` | `x 6.45–17.36`, `y 8.89–17.54` = **10.91 × 8.65 u** |
| `10` optical centre | `(32.72, 40.005)` | **`(11.91, 13.21)`** |
| Baseline (flat foot of `1`) | `y 29.13` | **17.48 u** |
| Arrowhead | trianglehead protruding at top centre | reaches tight bbox top `y 0` |

Two things stand out:

1. **Apple's ring is small (outer Ø 12.5 u) and the numeral nearly fills it** — 8.65 u tall inside a 9.4 u inner diameter, only ≈0.37 u clearance top and bottom. The arrowhead is proportionally large and breaks out of the top; the overall 24 u height comes from arrow + ring + giant numeral, not from a large loop. It reads beautifully as an SF Symbol, but copied literally at 20 px it gives an 11 u ring, a 7.2 px numeral and very little room for our heavier 2 u line.
2. **Apple treats durations as discrete symbols, not a live numeral.** For each supported duration there is a separately drawn symbol; the unnumbered `gobackward` / `goforward` exists for everything else. Real apps follow that: Swiftfin's `MediaJumpInterval` (2026) maps `.five` → `gobackward.5` / `goforward.5`, `.ten` → `.10`, `.fifteen` → `.15`, `.thirty` → `.30`, and `.custom` → the **unnumbered** `gobackward` / `goforward`. It never leaves a stale `10` on a custom interval.

### 2.6 VLC 4 — Fluent glyph, number under the arc, and a cautionary mismatch **[S]**

VLC 4's QML transport controls are in `modules/gui/qt/player/qml/controlbarcontrols/`:

- `SkipBackButton.qml`: `text: VLCIcons.skip_back`, `onClicked: Player.jumpBwd()`, `description: qsTr("Step back")`.
- `SkipForwardButton.qml`: `text: VLCIcons.skip_for`, `onClicked: Player.jumpFwd()`, `description: qsTr("Step forward")`.
- `modules/gui/qt/pixmaps/VLCIcons.json` maps `skip_back` → `./icons/ic_fluent_skip_back_10.svg`, `skip_for` → `./icons/ic_fluent_skip_forward_10.svg`.
- The two SVGs are Microsoft Fluent System Icons (24 × 24, one filled `#212121` path): a shallow U-turn arrow across the top (≈1 u line weight, arrowhead an L-corner at the leading top corner), and the digits `10` placed below the arc, not inside a closed loop. In a 24 u frame the digits are roughly 9.5 u wide and 6–7 u tall [V].
- **Behaviour mismatch:** `PlayerController::jumpFwd()` / `jumpBwd()` read VLC's `short-jump-size` variable. `src/libvlc-module.c` defines `extrashort-jump-size = 3`, `short-jump-size = 10`, `medium-jump-size = 60`, `long-jump-size = 300` under “Jump sizes”. If a user changes the short jump size (e.g. to 5 or 30 s), the button still draws the Fluent `skip_back_10` icon. VLC's icon is only truthful at the default. Treat this as the anti-pattern, not as precedent for a static numeral.

### 2.7 mpv OSC — unnumbered by design **[S]**

mpv's `player/lua/osc.lua` draws `skip_backward` / `skip_forward` from the bundled `mpv-osd-symbols` icon font: code points `E004` / `E005` in the `classic` style and `E205` / `E206` in the `fluent` style. There is no text and no numeral in the glyph. Instead the same button carries multiple seek actions:

```lua
skip_backward_mbtn_left_down_command  = "seek -5",
skip_backward_mbtn_mid_down_command   = "frame-back-step",
skip_backward_mbtn_right_down_command = "seek -30",
skip_forward_mbtn_left_down_command   = "seek 10",
skip_forward_mbtn_mid_down_command    = "frame-step",
skip_forward_mbtn_right_down_command  = "seek 60",
```

All of these are user-overridable. Because one control has three different distances (and users can rebind it), baking `10` into the glyph would be misleading; mpv keeps it unnumbered and uses 32–40 px targets for the multi-click hit areas. Our single-click Skip button should show its distance, but mpv's approach is the right fallback whenever the action is custom, multi-bound or unknown.

---

## 3. Exact optical geometry for the redesigned 24 px icon

### 3.1 Design derivation

The references converge on four constraints:

1. **Outer loop = 18 u diameter, ring 2 u thick.** YouTube's 24 u glyph is exactly outer R 9 / inner R 7; Material Symbols is the same 9 u outer radius with a 2 u band. The old glyph's 18.6 u outer / 15.0 u inner is marginally larger and leaves less breathing room for an optically centred numeral. R 8.0 centreline + 2.0 stroke gives **outer R 9.0 / inner R 7.0** and clean bounds `x 3–21`.
2. **Centre the loop slightly below the canvas (12.4, not 12 and not 13.6).** The arrowhead adds visual mass above the loop. YouTube puts the loop at 12.0, Material and Apple at 13.0–13.05; the old glyph's 13.6 is an outlier. At **12.4**, the outer loop spans `y 3.4–21.4`; the arrow wedge reaches `y 0.5`, giving an overall ink bbox `y 0.5–21.4` (centre 10.95) while the heavy loop + numerals sit only **+0.4 u** (0.4 px at 24 px, 0.33 px at 20 px) below the icon-box centre. That is a deliberate optical correction, not a grid error: it reads dead-centre at 24–48 px and no longer sits below its neighbours like the old 13.6 centre.
3. **A 6.0 u numeral box is the legibility floor.** Material Symbols uses 6.0 u; with a R 8.0 loop and 2.0 u stroke, the inner circle has R 7.0. At the numeral's top/bottom (`±3.0 u` from the loop centre), the available chord is `2 × √(7² − 3²) = 12.65 u`. A 6.0 u-tall `10` that is 7.86 u wide leaves **2.25 u / 2.45 u** horizontal corner clearance and **3.9 u / 4.1 u** vertical clearance. At 20 px that is a 5.0 px-tall numeral — 20 % taller than the old one, and outlined rather than hinted.
4. **Centre by ink, nudge for weight.** Centre the numeral's *ink box*, not an advance width. A two-digit `10` ends in a visually heavier round `0`, so nudging the ink centre 0.10 u left of the loop centre (and 0.10 u above, because the loop's lowest curve is visually heavier than its top where the arrow joins) balances the pair. The final optical centre is **`(11.90, 12.30)`** against the loop centre **`(12.00, 12.40)`**.

### 3.2 Final geometry table (back; forward is an exact mirror about `x = 12`)

| Element | Exact geometry | Rendered extents (incl. stroke) |
| --- | --- | --- |
| **Canvas** | `viewBox="0 0 24 24"`, no background; root `fill="none"`; all paint `currentColor` | 18.0 × 20.9 u tight ink bbox inside 24 u |
| **Loop centre** | **`(12.0, 12.4)`** | loop body centre |
| **Loop radius / stroke** | centreline **`R = 8.0`**; **stroke `2.0`**, round cap; outer **R 9.0**, inner **R 7.0** | outer loop `x 3.0–21.0`, `y 3.4–21.4` (Ø 18.0); inner Ø 14.0 |
| **Arc (back)** | `M12 4.4 A8 8 0 1 1 4 12.4` — starts at top `(12, 4.4)`, sweeps **270° clockwise** through right → bottom → left, ends at left `(4, 12.4)` with a round cap | gap = upper-left quadrant, filled by the arrow wedge |
| **Arc (forward)** | `M12 4.4 A8 8 0 1 0 20 12.4` — starts at top, sweeps **270° counter-clockwise** through left → bottom → right, ends at right `(20, 12.4)` | exact mirror |
| **Arrowhead (back)** | Closed triangle `M10.7 1.4 5.3 4.4 10.7 7.4Z`, **tip `(5.3, 4.4)`**, base `x = 10.7`, `y = 1.4–7.4` (6.0 u tall); fill + same-color stroke **`1.8`**, `stroke-linejoin="round"` → corner radius 0.9 u | **`x 4.4–11.6`, `y 0.5–8.3`**; base joins ring top cap (`x 11.0–13.0`, `y 3.4–5.4`) with 0.6 u overlap, so the silhouette is one piece |
| **Arrowhead (forward)** | Mirror: `M13.3 1.4 18.7 4.4 13.3 7.4Z`, tip `(18.7, 4.4)`, base `x = 13.3` | `x 12.4–19.6`, `y 0.5–8.3` |
| **Overall ink bbox** | back: `x 3.0–21.0`, `y 0.5–21.4`; forward identical | 18.0 × 20.9 u; margins 3.0 left/right, 0.5 top, 2.6 bottom; tight-bbox centre `(12.0, 10.95)` |
| **Numeral outlines** | **Inter Bold 700, opsz 24**, converted to paths; tracking −0.02 em. Equivalent **font-size 8.01 u** (Inter UPM 2048; digit bounds −22…1512 → `2048 × 6.00 / 1534 = 8.010 u`). Digit `1` height 5.83 u, `0` height 6.00 u including overshoot | `10` ink box **`x 7.97–15.83`**, **`y 9.30–15.30`** = **7.86 × 6.00 u** |
| **Baseline** | **`y = 15.21 u`** (`9.30 + 1512 × 6/1534`) | flat foot of `1` at 15.21; `0` overshoots to 15.30 |
| **Optical centre** | **`x = 11.90`, `y = 12.30`** → 0.10 u left and 0.10 u above the loop centre `(12.0, 12.4)` | compares with the 24 u grid centre `(12, 12)` at −0.10, +0.30 |
| **Clearances** | top `9.30 − 5.40 = 3.90 u`; bottom `19.40 − 15.30 = 4.10 u`; side at cap corners `2.25 u` left / `2.45 u` right; side at mid-height `2.97 / 3.17 u` | numerals never approach the ring even at 17 px |
| **Tight ink bbox vs crosshair** | loop centre 0.40 u below the icon-box centre; numeral box centre 0.30 u below | at 24 px: +0.40 / +0.30 px; at 48 px: +0.80 / +0.60 px |

**Why a filled wedge instead of a stroked chevron?** The reference YouTube and Material chevrons are 2 u-thick solid bands, not thin polylines. Drawing our head as a filled triangle with a 1.8 u same-color round-join stroke gives a closed, rounded wedge with one clean outer silhouette: no overlapping bar/chevron joint, no bail-out of two round caps at 17 px, and strong directionality at 24 px. The 0.9 u corner radius echoes the round caps of the ring, and the 1.8 u join stroke matches the old chevron's weight. Forward is a true mirror, so both directions have identical numeral geometry.

### 3.3 Rendered sizes

All values scale linearly from the 24 u grid (`u × size / 24`).

| Metric (units) | 17 px (old Bubbly slot) | 20 px (old Clean slot) | **24 px (spec / main target)** | **48 px (comparison)** |
| --- | --- | --- | --- | --- |
| Loop-centre offset below box centre (0.40 u) | +0.28 px | +0.33 px | **+0.40 px** | **+0.80 px** |
| Ring stroke (2.00 u) | 1.42 px | 1.67 px | **2.00 px** | **4.00 px** |
| Outer loop diameter (18.00 u) | 12.75 px | 15.00 px | **18.00 px** | **36.00 px** |
| Numeral height (6.00 u) | 4.25 px | 5.00 px | **6.00 px** | **12.00 px** |
| Numeral ink width (7.86 u) | 5.57 px | 6.55 px | **7.86 px** | **15.72 px** |
| Baseline from icon top (15.21 u) | 10.77 px | 12.68 px | **15.21 px** | **30.42 px** |
| Overall ink height (20.9 u) | 14.80 px | 17.42 px | **20.90 px** | **41.80 px** |

Comparison with the old glyph at the same sizes:

| Size | Old loop-centre offset | Old numeral height | Old ring stroke | New loop-centre offset | New numeral height | New ring stroke |
| --- | --- | --- | --- | --- | --- | --- |
| 17 px | +1.13 px | ≈3.5 px | 1.28 px | **+0.28 px** | **4.25 px** (outlined) | **1.42 px** |
| 20 px | +1.33 px | ≈4.2 px | 1.50 px | **+0.33 px** | **5.00 px** (outlined) | **1.67 px** |
| 24 px | +1.60 px | ≈5.0 px | 1.80 px | **+0.40 px** | **6.00 px** (outlined) | **2.00 px** |
| 48 px | +3.20 px | ≈10.0 px | 3.60 px | **+0.80 px** | **12.00 px** (outlined) | **4.00 px** |

**Recommended render sizes:** the 24 px artwork is at its best at **24 px in the 40 px target** (8 px inset) or larger. If the transport keeps the existing **20 px** glyph slot, it still improves to a 5.0 px-tall numeral with a 1.67 px ring. Do **not** keep 17 px for the numbered pair; if Bubbly needs smaller bubbles, render the skip glyph at 20 px inside the 36 px bubble (8 px inset) or drop the numeral at 17 px. At 24 px, the 2.0 u ring reads as a `2 px` stroke and is visually equal to Material Symbols/YouTube at their native 24 px; at 20 px it is slightly lighter than the old filled Play/Previous/Next glyphs, which is appropriate for a secondary outline glyph.

---

## 4. Should the number change when the user changes Skip step?

### 4.1 Yes — the product already makes Skip step configurable

- [design.md](../design.md) §4.3: “Skip back / forward seek 10 s (**configurable 5/10/15/20/30/60/120 s in Settings**).”
- [settings-ia.md](settings-ia.md) §4.2: Skip step segmented row **5 s / 10 s / 15 s / 20 s / 30 s / 60 s / 120 s**, default **10 s**; “**Selecting an option updates the player's skip buttons immediately; skip tooltips and OSD reflect the new step.**”
- [settings2-playback.html](../../designs/src/settings2-playback.html) lines 252–262: the seven options are already in the mockup.

A skip button is a labelled action with a promised distance. Leaving `10` on a button that seeks 20 s silently breaks that promise (NN/g #1 visibility of system status / #2 match between system and real world; Jakob's Law). The static Fluent icon in VLC 4 is a known mismatch: its jump size is configurable, yet the button always shows `10` except at the default. We should not repeat it. Conversely, mpv is right to omit the number when one control maps to several distances.

### 4.2 How real players handle changing intervals

| Player | Interval model | What the glyph shows | Verdict |
| --- | --- | --- | --- |
| **YouTube** (web, bundle `32ecd6ef`) | Fixed ±10 s in the jump buttons (`web_render_jump_buttons`). | The `<text>` content is generated from `Math.abs(j)` rather than hard-coded, but only `-10` and `+10` are instantiated; tooltip and ARIA labels are built from the same `j`. | Data-driven markup, single fixed interval. No multi-step UI to copy. |
| **Material Symbols** | Discrete static set of durations: 5, 10, 30 s per direction. | A separately designed symbol per duration; an unnumbered `replay` icon for everything else. | For finite supported sets, use separate drawn icons; never scale one numeral up. |
| **Apple SF Symbols** | Discrete symbols for 5, 10, 15, 30, 45, 60, 75, 90 s with `.ar`/`.hi` numeral localisation. | Swap the whole symbol to the active duration; unnumbered `gobackward`/`goforward` for anything else. | Swiftfin's `MediaJumpInterval` does exactly this: 5/10/15/30 map to SF Symbols, `.custom` falls back to the unnumbered glyph. |
| **VLC 4** | `short-jump-size` is a user preference (default 10 s; preset family 3/10/60/300 s). | Always `ic_fluent_skip_back_10.svg` / `forward_10.svg`, regardless of the preference. | **Mismatch at non-default values — avoid.** |
| **mpv OSC** | Left/right/middle clicks map to −5/−30/frame-back and +10/+60/frame-step; all rebindable. | Unnumbered icon font glyph (`E004`/`E005` or `E205`/`E206`). | Correct fallback for multi-binding or custom actions: do not show a number that cannot be true for every binding. |

### 4.3 Recommended dynamic-numeral spec for MediaPlayer

**Rule:** the numeral layer always reflects the active numeric Skip step; the loop and arrowhead never change shape or direction. The delivered SVGs carry the default **10 s** state as outlined paths. At runtime the component swaps only the numeral path (or selects a pre-built variant of the same 24 u template).

#### 1–2 digit steps: 5, 10, 15, 20, 30, 60 s

- Font masters: **Inter Bold 700, opsz 24** (SIL OFL 1.1), converted to path outlines at build time; tracking **−0.02 em**.
- Optical numeral box: **height 6.00 u**, ink box centre **`y = 12.30`**, top `9.30`, bottom `15.30`; ink centred at **`x = 12.00`** (except the shipped `10`, nudged −0.10 u to `11.90` as described above).
- All six fit the 6.0 u box inside the R 7.0 inner loop; the widest (`60`, 9.59 u) still leaves **1.53 u per corner** against the 12.65 u chord available at the numeral top/bottom.

| Step | Glyph text | Ink width (u) | Ink x span at nominal centre 12.00 (u) | Height (u) | Baseline (u) | Fit at 24 px |
| --- | --- | --- | --- | --- | --- | --- |
| 5 s | `5` | 4.36 | 9.82–14.18 | 6.00 | 15.22 | ✓ |
| 10 s | `10` | 7.86 | 8.07–15.93 nominal; **7.97–15.83 shipped** (−0.10 u optical nudge) | 6.00 | 15.21 | ✓ |
| 15 s | `15` | 7.56 | 8.22–15.78 | 6.00 | 15.22 | ✓ |
| 20 s | `20` | 9.39 | 7.31–16.69 | 6.00 | 15.21 | ✓ (1.63 u corner clearance) |
| 30 s | `30` | 9.57 | 7.22–16.78 | 6.00 | 15.21 | ✓ (1.54 u corner clearance) |
| 60 s | `60` | 9.59 | 7.20–16.80 | 6.00 | 15.21 | ✓ (1.53 u corner clearance) |
| 120 s — primary | `120` | 9.97 | 7.02–16.99 | **5.00** | **14.73** | ✓ (1.55 u corner clearance at 5.0 u height) |
| 120 s — optional compact | `2m` | ≈11.29 at 6.00 height | 6.36–17.64 | 6.00 | — | Fits with 0.68 u corner clearance; only if product copy uses `2m` |

#### 120 s (the only 3-digit option)

- At the normal 6.0 u height, Inter Bold `120` with −0.02 em tracking is **12.60 u wide**, which leaves zero clearance against the 12.65 u chord at the numeral's top/bottom and visually collides with the ring. Do not ship it un-fitted.
- **Primary recommendation:** auto-fit `120` to **height 5.00 u**, tracking **−0.06 em** → ink width **9.97 u**, ink box centred at `(12.00, 12.30)` (top `9.80`, bottom `14.80`, baseline **14.73 u**). That leaves 1.55 u corner clearance and stays legible at 24 px (5.0 px-tall digits). At 17 px it is only 3.54 px tall; that is one more reason to render the numbered pair at ≥20 px (or 24 px).
- **Optional compact alternative:** if user testing shows `120` is too dense at 20 px, display **`2m`** in the icon while keeping “120 s” in Settings, tooltip and ARIA label. That trades literal units for legibility; it needs product/localisation sign-off and should not be done silently. The forced-fit `120` path above is the default no-copy-change solution.

#### Unknown, custom or multi-bound actions

- If a future build allows custom durations not in the designed set, or when the Skip button is user-rebound to multiple distances, omit the numeral and show the **unnumbered loop** (same loop and arrowhead, numeral path removed). This is Apple/Swiftfin's custom-interval fallback and mpv's multi-binding policy; it avoids the VLC-style lie. Do not auto-shrink arbitrary numbers below the designed sizes.

#### Behaviour and copy

- **Immediate update:** selecting a Skip step in Settings updates the player's back/forward glyph numerals **on the same frame** (no restart, no reopen of the player). The setting is one stored value consumed by the skip component; both buttons and every preview/overlay instance update together.
- **Tooltip and ARIA:** derive from the same value: e.g. `Back {n} s` / `Forward {n} s`; current docs use “Back 10 s” and «Назад на 10 с», “Forward 10 s” / «Вперед на 10 с». At 20 s they become “Back 20 s” / «Назад на 20 с», etc. Placeholder `aria-keyshortcuts` on the buttons stays `J` / `L`; the keyboard action uses the same configured step as the buttons.
- **OSD:** the press feedback/OSD text shows the actual signed jump (`−20 s`, `+20 s`), never a fixed `10`.
- **No font dependency:** render the numerals as paths (pre-generated per step; the default `10` is already in the delivered SVGs). Do not use `<text>` in the icon: live SVG text re-introduces font fallback, hinting and advance-vs-ink drift, and cannot guarantee the 6.0 u optical box across Windows 10/11 and 125–200 % scaling.
- **Localisation:** English and Ukrainian both use Western Arabic digits 0–9, so the same outlined numerals work for both. Direction never changes with locale: back is always counter-clockwise (head on top-left), forward always clockwise (head on top-right).

### 4.4 Implementation notes for the design system

- **Assets:** [glyph-skip-back.svg](../../designs/src/glyph-skip-back.svg) and [glyph-skip-forward.svg](../../designs/src/glyph-skip-forward.svg) are the **10 s default** pair. Each is ~1.3 KB: one arc path, one filled wedge, one outlined `10` path. Root is `fill="none"`; every paint is `currentColor`; the numeral has `fill="currentColor" stroke="none"`. No `<text>`, no external font, no hard-coded white.
- **Using them:** inline the `<svg>` (or copy the elements into an existing `<symbol viewBox="0 0 24 24">`) inside a button that supplies color through `currentColor`. Do not rasterise; do not apply `stroke-width` overrides to the root expecting to re-weight the numeral — the ring and head carry their own weights. For a 24 px render, set CSS `width:24px;height:24px`; at 20 px, `width:20px;height:20px` still scales both strokes and numeral cleanly.
- **Replacing in the mockups/production:** the current `<symbol>` bodies in [settings2-controls.html](../../designs/src/settings2-controls.html) (and the copied symbols in other mockup HTML) should be replaced by symbols using the new paths; the 20 px Clean `.pi` slot works as-is, while the Bubbly 17 px slot should be raised to 20 px for the numbered pair (or accept smaller digits only after visual QA).
- **Dynamic layer:** build a tiny template — ring + head per direction, plus a numeral layer keyed by step. For all seven steps, pre-render numeral path data from the Inter outlines using the values in §4.3; for the shipped static pair only `10` is embedded. Keep the ring/head geometry identical across all steps so the buttons never jump or change optical weight when the setting changes.
- **Contrast and states:** the glyph is white (`text` token) on overlay/control surfaces as before; disabled uses the existing 38–40 % `muted` opacity, and hover/press plates come from [control-buttons.md](control-buttons.md). The new 2.0 u ring is slightly heavier than the old 1.8 attr (≈1.5 px drawn at 20 px), which improves non-text contrast over video without competing with the filled Play button.

### 4.5 Acceptance checks

- [ ] At 24 px and 48 px on a neutral dark surface, the loop centre sits 0.4 u below the icon-box centre (0.40 px / 0.80 px) and the numeral box centre 0.30 u below (0.30 px / 0.60 px); visually the glyph reads centred next to Previous / Next / Play.
- [ ] No `<text>` in the shipped SVGs; glyph renders identically on Windows 10/11 at 100 %, 125 %, 150 % and 200 % scaling.
- [ ] `currentColor` recolours ring, wedge and numeral together; no hard-coded white/black paint.
- [ ] At 20 px and 24 px, the digits `1` and `0` remain separate and the `0` counter is open; at 17 px the pair is not used or is rendered at 20 px.
- [ ] With Skip step = 5, 10, 15, 20, 30, 60, 120 s, both skip buttons show the matching numeral (or `2m` for 120 only with sign-off), tooltip and ARIA labels match, and selecting a new value updates the player immediately.
- [ ] An unknown/custom value, or a multi-bound Skip button, shows the unnumbered loop, never a stale `10`.
- [ ] Bubbly dot/ring CSS no longer relies on `.bub .pi { stroke-width:1.7 }` to thin path-attributed strokes; the icon renders with its designed 20/24 px weight.

---

## 5. Delivered assets

| File | Purpose |
| --- | --- |
| [glyph-skip-back.svg](../../designs/src/glyph-skip-back.svg) | Clean 24 × 24, `currentColor` SVG of the redesigned **10 s** skip-back glyph (loop centre `(12, 12.4)`, R 8.0, stroke 2.0; rounded filled wedge; outlined Inter Bold `10`, optical centre `(11.90, 12.30)`, baseline `15.21`). |
| [glyph-skip-forward.svg](../../designs/src/glyph-skip-forward.svg) | Exact horizontal mirror for **10 s** skip-forward; same numeral path and metrics. |
| [skip-glyph-fix.png](../../designs/skip-glyph-fix.png) | 1280 × 720 comparison sheet rendered with Edge headless at 1× device scale on neutral dark: current faulty glyphs vs redesigned pair at **24 px** and **48 px**, with measured geometry and dynamic-step rules. |

The SVGs are static default-state art; §4 defines the runtime numeral swap for other Skip steps. The `10` outlines are derived from Inter Bold 700 (opsz 24), Copyright 2020 The Inter Project Authors, SIL Open Font License 1.1; no font file is required at runtime.

---

## 6. Sources

**Project sources**

- [settings2-controls.html](../../designs/src/settings2-controls.html) — `#i-skipback` and `#i-skipfwd` definitions (lines 182–183), `.pi` (20 px) and `.bub .pi` (17 px, `stroke-width: 1.7`) styles, Clean/Bubbly `<use>` instances.
- [settings2-controls.png](../../designs/settings2-controls.png) — original 1280 × 720 screenshot showing the faulty glyphs in context.
- [design.md](../design.md) §4.3 — Skip back/forward seek 10 s, configurable 5/10/15/20/30/60/120 s; 40 × 40 targets, 20 px icons, 64 px Play.
- [settings-ia.md](settings-ia.md) §4.2 — seven-option Skip step segmented row, default 10 s, immediate update of skip buttons/tooltips/OSD.
- [settings2-playback.html](../../designs/src/settings2-playback.html) — Skip step card and option values.
- [typography-icons.md](typography-icons.md) — Segoe UI Variable / Inter type system, icon sizing, and the earlier custom ±10 s composite note (its live-text CSS is superseded by this outlined spec).
- [control-buttons.md](control-buttons.md) — transport button sizes and states.

**YouTube (live bundle `32ecd6ef`, fetched 19 Dec 2026)**

- Watch page / player configuration: https://www.youtube.com/watch?v=dQw4w9WgXcQ (`jsUrl` → `/s/player/32ecd6ef/player_es6_tcl.vflset/en_US/base.js`).
- Player JavaScript: https://www.youtube.com/s/player/32ecd6ef/player_es6_tcl.vflset/en_US/base.js — `Evb` jump-button class, `ytp-circle-arrow` and `ytp-jump-button-text` paths, `new Evb(a,-10)` / `new Evb(a,10)`, `textContent = Math.abs(this.j).toString()`.
- Player CSS: https://www.youtube.com/s/player/32ecd6ef/www-player.css — `.ytp-chrome-controls .ytp-jump-button`, `.ytp-jump-button-text` (`font-size:9px; font-weight:900`), `.ytp-jump-spin` animation.

**Material Symbols (Google, Apache-2.0; fetched 19 Dec 2026)**

- Outlined `replay_10` 24 px SVG: https://fonts.gstatic.com/s/i/short-term/release/materialsymbolsoutlined/replay_10/default/24px.svg
- Outlined `forward_10` 24 px SVG: https://fonts.gstatic.com/s/i/short-term/release/materialsymbolsoutlined/forward_10/default/24px.svg
- Repository: https://github.com/google/material-design-icons — variable font axes and symbol codepoint list; Iconify prefix `material-symbols` used to confirm the available duration variants (`replay-5/10/30`, `forward-5/10/30`).

**Lucide (ISC; `lucide-static` 1.94.0)**

- Package index: https://unpkg.com/lucide-static@latest/?meta (2,524 icons; no numbered replay/forward glyph).
- Icons: https://unpkg.com/lucide-static@1.94.0/icons/rotate-ccw.svg , `rotate-cw.svg`, `rewind.svg`, `fast-forward.svg`, `skip-back.svg`, `skip-forward.svg`.
- Repository/licence: https://github.com/lucide-icons/lucide

**Apple SF Symbols / Swiftfin**

- Symbol alias mapping (SFSafeSymbols): https://github.com/SFSafeSymbols/SFSafeSymbols/blob/stable/SymbolsGenerator/Sources/SymbolsGenerator/Resources/name_aliases.strings — `gobackward.5/10/15/30/45/60/75/90` → `N.arrow.trianglehead.counterclockwise` (+ `.ar`/`.hi`), mirrors for `goforward.*`.
- Current symbol exports used for measurement: https://github.com/brendanballon/sfsymbols-svg/blob/master/symbols/10.arrow.trianglehead.counterclockwise.svg and https://github.com/brendanballon/sfsymbols-svg/blob/master/symbols/10.arrow.trianglehead.clockwise.svg (plus the `5`/`15`/`30`/`60` exports in the same folder to confirm the duration set). Export geometry **[E]**, not an Apple-published SVG path.
- Swiftfin `MediaJumpInterval`: https://github.com/jellyfin/Swiftfin/blob/main/Shared/Objects/MediaJumpInterval.swift — 5/10/15/30 → `gobackward.5/.10/.15/.30` / `goforward.*`, `.custom` → unnumbered `gobackward` / `goforward`.
- SF Symbols overview: https://developer.apple.com/sf-symbols/

**VLC 4 (VideoLAN, GPL-2.0-or-later; master fetched 19 Dec 2026)**

- `SkipBackButton.qml`: https://github.com/videolan/vlc/blob/master/modules/gui/qt/player/qml/controlbarcontrols/SkipBackButton.qml
- `SkipForwardButton.qml`: https://github.com/videolan/vlc/blob/master/modules/gui/qt/player/qml/controlbarcontrols/SkipForwardButton.qml
- Icon mapping: https://github.com/videolan/vlc/blob/master/modules/gui/qt/pixmaps/VLCIcons.json (`skip_back` → `ic_fluent_skip_back_10.svg`, `skip_for` → `ic_fluent_skip_forward_10.svg`).
- Icons: https://github.com/videolan/vlc/blob/master/modules/gui/qt/pixmaps/icons/ic_fluent_skip_back_10.svg and `ic_fluent_skip_forward_10.svg`.
- `player_controller.cpp`: https://github.com/videolan/vlc/blob/master/modules/gui/qt/player/player_controller.cpp — `jumpFwd()` / `jumpBwd()` read `short-jump-size`.
- `libvlc-module.c`: https://github.com/videolan/vlc/blob/master/src/libvlc-module.c — “Jump sizes”: extra-short 3, short 10, medium 60, long 300 s.

**mpv (master fetched 19 Dec 2026)**

- OSC Lua: https://github.com/mpv-player/mpv/blob/master/player/lua/osc.lua — default mouse-button bindings (`skip_backward` −5/−30/frame, `skip_forward` 10/60/frame), icon-font entries `E004`/`E005` and `E205`/`E206`.
- Repository: https://github.com/mpv-player/mpv

**Numerals (font used for outlines)**

- Inter variable font (opsz, wght): https://github.com/google/fonts/tree/main/ofl/inter (`Inter[opsz,wght].ttf`, OFL 1.1).
- Inter licence: https://raw.githubusercontent.com/google/fonts/main/ofl/inter/OFL.txt — Copyright 2020 The Inter Project Authors.
- Measured Inter Bold 700 / opsz 24 digit metrics (UPM 2048): `1` xMin 63 / advance 836 / yMax 1490; `0` xMin 77 / xMax 1277 / yMin −22 / yMax 1512; used only to verify the outlined widths and baselines in §3–§4.
