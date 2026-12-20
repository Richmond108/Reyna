# Control Buttons: "Bubbly" Circles vs Bare Glyphs with Hover

**Project:** MediaPlayer (working title)
**Date:** 2026-12-19
**Question:** Should every transport icon sit in a persistent circular/pill background (the "Bubbly" look), or should icons be bare with a hover-only plate?
**Companions:** [player-teardown.md](player-teardown.md) (measured player values), [design.md](../design.md) §4.3 (our player), [color.md](color.md) §5.4, §7 (glass and focus tokens), [ui-principles.md](ui-principles.md) (M11).

Tags: **[S]** live code/CSS, **[D]** official docs, **[E]** third-party extraction, **[V]** visual estimate, **[R]** reconstruction. Fresh sources are listed with URLs in §5.

---

## 0. Verdict

> **The circle is not old; the bubble behind every icon is the fad.**
>
> - **Bare glyph + hover plate is still the desktop convention.** Every "bare" reference in the brief actually ships it: Netflix, Apple TV, IINA, VLC 4, Plex, Jellyfin, Windows 11 Media Player, Spotify and legacy YouTube (2015–2025) put only **Play** in a circle and keep every other control as a 16–24 px glyph in an invisible 24–48 px target.
> - **Per-icon persistent bubbles have exactly one mass-market desktop example: YouTube "Delhi" (2025–2026)** — and it is the most criticised player UI of the period: 77 % "No" in an October 2025 Android Authority poll, "bubbly … often invisible" at NN/g, "less precise with a mouse" at Eleken. Mewzy is a reconstruction **[R]**, not evidence of a shipped convention.
> - **The circle itself is current and good when it does a job:** the 64 px Play/Pause hero is universal (VLC 4, Windows 11, Plex, Spotify, Mewzy, our player); a capsule works as a *group* container or on touch/TV where there is no hover. What reads as costume is a glass bubble around *each* transport glyph.
> - **Verdict on "old or good":** an opaque flat disc under every icon is the dated 2013–2016 Material/iOS toolbar look; a frosted glass bubble under every icon is the contested 2025–26 trend (fresh, but noisy, contrast-fragile and 1.5× taller than a bare row). **Hero circle + grouped container + hover plate** is both modern and conventional.
>
> **For our player: do not ship Bubbly across the transport.** Keep the 64 px accent Play/Pause circle and the bare 20 px glyphs in 40 × 40 targets on the 112 px glass band; add a 10 % white hover plate, 20 % pressed plate, and persistent accent only for stateful toggles. Allow at most one shared capsule per group in compact/minimal mode. Details in §4.

**One-line rule for reviews:** *Container for the group, circle for the hero, plate on hover, fill only for state.*

---

## 1. What the players actually ship (2024–2026)

| Player | Rest treatment | Hover / focus / pressed | Hit target | Persistent bubble on every icon? |
| --- | --- | --- | --- | --- |
| **YouTube Delhi** (live web bundle, 2026) **[S]** | Every element in a frosted capsule: 56 px Play circle, time pill, 48 px right capsule of icons; `rgba(0,0,0,.3)` + `blur(16px)`, radius 28/40; bottom gradient hidden by default | Hover `rgba(255,255,255,.10)` on 4 px-inset pseudo-element, pressed `.20`, 200 ms `cubic-bezier(.05,0,0,1)` | 48 px pills (56 big, 40 xsmall); 24 px glyph; xsmall 32 px buttons | **Yes** — the only full-Bubbly reference (teardown §2.1A) |
| **YouTube legacy** (2015–2025) **[E]/[V]** | Bare 24 px glyphs on 98 px gradient (`0→67 %` black) | Hover plate on 40 px buttons | 40 px buttons; Play ~36 px glyph; 48 px bar | No (teardown §2.1B) |
| **Netflix web** **[E]/[V]** | Bare 24 px `white/90` glyphs on ~100 px scrim; centre 72–96 px disc appears only when paused | Controls fade in with scrim; playhead 16→20 px; paused disc fades on resume; focus ring 2 px white, 4 px offset | 40–48 px | No (circle is a paused-state overlay, not a bar skin) |
| **Apple TV** (tvOS 15+, 2026) **[D]/[V]** | Bare glyphs on dark gradient; transport rides the scrubber; TV remote has no hover | **Focus** = bright pill / Liquid Glass highlight behind focused control, 150–200 ms, scale 1.05–1.1 | 64–80 pt focus pills; 24–32 pt glyphs | No — the plate appears on focus, not at rest |
| **IINA 1.5** (macOS 26) **[S]** | Main OSC: one 460 px Liquid Glass card (r12) with **bare 24 × 24 px** transport buttons, 14 pt toolbar symbols | Hover cancels auto-hide; native press states | 24 px buttons in card | No in the main OSC. **Yes in Minimal mode:** 64 px Play circle, 48 px arrow circles, separate progress/toolbar capsules |
| **VLC 4** (master) **[S]** | Full-frame gradient; **48 dp circular Play** with orange ring (`#e25b01→#f89a06`); all other controls bare 24 dp icons | Hover/press tint 50 ms; Play glyph black→accent; press scales 0.95 | 24 dp glyphs; 64 dp control row; slider hit 24 dp | No — only Play is circled |
| **Plex** web/desktop 4.163 **[S]** | 100 px bar `rgba(35,36,38,.8)`; 30 × 30 r15 buttons transparent; **only Play** gets a `rgba(0,0,0,.45)` disc | Hover/active through icon; disabled `.15` white | 30 × 30 px | No. "Next Player" (Nov 2026) floats controls on mobile/TV; no bubble-per-icon pattern reported |
| **Jellyfin Web** **[S]** | Material 24 px icons on bottom gradient; transparent 36–40 px round buttons | Material ripple / tint | 36–40 px; community OceanFin theme: 40 px buttons in one glass dock, 54 px gradient Play | No. OceanFin wraps the **dock**, not each icon (teardown §2.7) |
| **Windows 11 Media Player** **[V]** | `#0E0E0E` band; **64 px Play** with gradient ring; other ~20 px icons bare | Subtle light hover plate; Play scales slightly | 40–48 px hit | No — ring only on Play (teardown §2.11A) |
| **Spotify desktop** **[E]/[V]** | `#000` bar; bare 16–20 px glyphs; 32 px white Play circle (56 px green in expanded view); the "32 px circular icon buttons" are transparent hit areas | Hover icon `#B3B3B3→#FFF`, Play `scale(1.04)`; active `scale(1)` opacity `.7`; toggles green + 4 px dot; 150 ms | 32 px buttons | No — invisible circle target, not a visible bubble (teardown §2.9) |
| **Mewzy** **[R]** | 64 px gradient glowing Play circle; secondary 40 px glass circles at rest | Hover scale 1.05, active .95, glow | 40 px, 64 px Play | Yes, **by reconstruction only** — no public design source exists; not a convention (teardown §2.12) |
| **mpv OSC** **[S]** | Bare ASS-drawn glyphs on translucent box | Held state `#999` | 28 px bar, 50 px big | No (teardown §2.4) |

**Scoreboard:** full Bubbly = YouTube Delhi only (plus Mewzy **[R]**). Hero-only circle = VLC 4, Windows 11, Plex, Spotify, IINA Minimal, our player. Container = the shared bar / card / dock (YouTube's right capsule, IINA card, OceanFin dock, Netflix scrim). Nobody except Delhi wraps every desktop transport glyph in its own bubble.

---

## 2. Is the circle seen as old or good?

### 2.1 Why containment reads "2026" (and where the evidence stops)

- **Apple Liquid Glass** (announced 9 Jun 2025) made translucent floating controls the platform look; Liquid Glass controls are "rounded, floating forms" with capsule geometry throughout the system, and buttons "need a hit region of at least 44 × 44 pt" with a press state on every custom button. Effect: pill/capsule shapes, glass rims and visible press feedback are the current visual grammar. ([Apple Newsroom](https://www.apple.com/newsroom/2025/06/apple-introduces-a-delightful-and-elegant-new-software-design/), [HIG Buttons](https://developer.apple.com/design/human-interface-guidelines/buttons), [WWDC25 219](https://developer.apple.com/videos/play/wwdc2025/219/))
- **Google Material 3 Expressive** (13 May 2025) did the same from the other side: 46 studies, 18,000+ participants; key elements were spotted up to **4× faster**, and the usual age gap in finding controls disappeared (CHI '26 paper: 33 % faster fixation, 20 % faster task completion). Containment, size and colour are treated as hierarchy tools, not decoration. ([M3 Expressive](https://m3.material.io/blog/building-with-m3-expressive), [Google Design research](https://design.google/library/expressive-material-design-google-research), [CHI '26](https://research.google/pubs/usability-hasnt-peaked-exploring-how-expressive-design-overcomes-the-usability-plateau))
- **The counter-guidance is in the same documents.** Apple WWDC25: capsules are "best used for standout actions" in dense desktop environments; macOS mini/small/medium controls stay rounded rectangles. "We've all added extra backgrounds or borders to give buttons the right weight… with the new system appearance… customizations like these are unnecessary. Instead of relying on decoration, hierarchy should be expressed through layout and grouping." HIG adds: use Liquid Glass **sparingly**, never stack glass on glass, and reserve Clear for media-rich backdrops with a dimming layer. ([WWDC25 356](https://developer.apple.com/videos/play/wwdc2025/356/), [HIG Materials](https://developer.apple.com/design/human-interface-guidelines/materials))
- **Material 3 icon buttons:** four emphasis levels; "use filled style sparingly"; standard/low-emphasis is the default; toggle = outlined when off, filled when on; state layers 8 % hover, 10 % focus/pressed; sizes XS 32 (48 dp target), S 40 (48 dp target), M 56 dp; tooltip on hover on web. ([M3 Icon buttons](https://m3.material.io/components/icon-buttons/guidelines), [specs](https://m3.material.io/components/icon-buttons/specs))
- **What users liked about YouTube's new look:** "bubbly, rounded design" (Mashable), "distinct circles… appealing, if a little too large" (Tom's Guide), "for once, buttons actually look like buttons again" and "as someone with vision problems, the new UI helps me a lot" (reader comments quoted by [MacObserver](https://www.macobserver.com/news/new-youtube-ui-is-obviously-inspired-by-apples-ios-26/) and [Android Authority](https://www.androidauthority.com/poll-result-youtube-video-player-ui-3548752/)). Larger, contained targets genuinely help low-vision and older users.

**But that research tested *primary actions* and *hierarchy***, not "put every toolbar glyph in a bubble". Google's own example is one large Send button, not ten contained icons.

### 2.2 Why per-icon bubbles draw backlash

- **Reception data.** April 2025 poll: 46 % like / 54 % dislike. October 2025 poll after global rollout: **77 % "No", 14 % "Yes"**. Critics named the exact problem: left controls are solo bubbles while the right controls share one capsule ("why not just choose one or the other?"); the 30 % translucent grey makes icons **harder** to see than bare white glyphs, and menus hard to read over bright footage; "larger, cartoony icons that take up more space". ([Android Authority Apr 2025](https://www.androidauthority.com/poll-result-youtube-video-player-ui-3548752/), [Android Authority Oct 2025](https://www.androidauthority.com/new-youtube-ui-mess-3609732/), [Creative Bloq](https://www.creativebloq.com/web-design/ux-ui/is-the-new-youtube-ui-design-really-that-bad))
- **NN/g on the same material:** "Liquid Glass makes UI elements translucent and bubbly. The result is light, airy — and often invisible." It also flags controls that disappear/reappear, crowded targets, and motion without meaning. ([NN/g, 10 Oct 2025](https://www.nngroup.com/articles/liquid-glass/))
- **YouTube's own refinement moved away from fragmentation:** by September 2025 volume was back beside Play, the right-hand icons were grouped into **one pill capsule**, and hover shows a thin outline "giving a clearer sense of where you're clicking". The fix was regrouping + a hover affordance, not more bubbles. ([Notebookcheck, 8 Sep 2025](https://www.notebookcheck.net/YouTube-s-controversial-video-player-redesign-is-popping-up-again-and-honestly-it-doesn-t-look-half-bad.1108496.0.html))
- **Desktop precision and footprint.** Eleken's July 2026 player-UI survey: pill controls are popular but "more controversial on desktop… oversized controls feel less precise when interacting with a mouse, which partly explains the backlash around recent YouTube redesigns". Numbers agree: Delhi's bottom chrome is **72 px** (96 fullscreen) and hides the bottom gradient; legacy chrome was **48 px**. A 48 × 48 bubble row is about 1.5× the height of a 40 × 40 bare-target row and adds a background to every glyph. ([Eleken, 3 Jul 2026](https://www.eleken.co/blog-posts/video-player-ui); teardown §2.1)
- **Glass over video is a moving contrast target.** White glyphs on `rgba(0,0,0,.3)` over a pure white frame composite to about `#B3B3B3` (≈ 2.1:1) before blur mixes the frame; blur softens but does not guarantee 3:1. WCAG 2.2 SC 1.4.11 wants 3:1 for meaningful icons, states and focus. Our own glass floors are far thicker — 78 % `bg` + 24 px blur for the band, 80 % `surface` + 20 px blur for pills — and still only pass in the worst case because tint opacity does the work. Per-icon glass also multiplies independent blur passes. ([Axess Lab, 11 Jun 2025](https://axesslab.com/glassmorphism-meets-accessibility-can-frosted-glass-be-inclusive), [NN/g Glassmorphism](https://www.nngroup.com/articles/glassmorphism), [WCAG 1.4.11](https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast), [color.md](color.md) §7)
- **Hover-only is not the alternative either.** Bare glyphs still have a persistent signifier — the icon itself — and hover only confirms "armed". NN/g's long-standing finding is that *absent* signifiers (ghost controls, hover-revealed affordances) make people click experimentally; the fix is a visible glyph plus immediate press feedback, not a bubble on everything. ([NN/g, flat design long exposure](https://www.nngroup.com/articles/flat-design-long-exposure/))

### 2.3 Answer in one paragraph

The circle is **current, not old** — Apple and Google both moved toward soft, contained, rounded controls in 2025. A **single** filled circle (Play) or a **shared** glass capsule (a cluster, a compact dock) is good and reads 2026. The **Bubbly** treatment — a persistent bubble behind *every* transport icon — reads as a 2025–26 glass costume layered on a 2013-era toolbar-circle idea; on desktop it is contested, taller, and contrast-fragile, and the best-regarded desktop players all avoid it. Bare outline glyphs with a hover plate are not dated; they are the quiet professional default.

---

## 3. Ergonomics and conventions (the numbers)

| Dimension | Convention and evidence | Implication for us |
| --- | --- | --- |
| **Hit area ≠ visual** | WCAG 2.2 SC 2.5.8 (AA): ≥ 24 × 24 CSS px or adequate spacing; SC 2.5.5 (AAA): 44 × 44. Apple HIG: ≥ 44 × 44 pt generally (macOS default 28, min 20; tvOS 66). Material: XS 32 / S 40 / M 56 dp, with 48 dp touch targets for XS/S. Microsoft: 40 × 40 epx (7.5 mm @ 135 PPI). Reference players: YouTube 48 px pills (32 xsmall); Plex 30 px; IINA 24 px inside a glass card; Netflix 40–48; legacy YouTube 40; VLC 4 24 dp glyphs in a 64 dp row. | Our 40 × 40 DIP targets and 64 px Play / 8 px gap are already inside the convention. Never shrink the target to the glyph; plates are drawn 4 px inside the hit box. |
| **Hover** | Additive, not the signifier. M3 state layer 8 %; YouTube hover 10 % / pressed 20 %, 200 ms; Spotify 150 ms; VLC 4 50 ms. Tooltip on hover (YouTube/M3); ours 500 ms with shortcut, immediate on focus-visible. Hover does not exist on touch or TV remote — there the chrome stays or the plate appears on focus/selection. | Plate at 10 % white on hover, 140 ms; glyph is already visible at rest. No control becomes discoverable only on hover. |
| **Pressed** | Immediate glyph swap on Play/Pause the same frame; press feedback via scale .94–.96 (VLC .95, ours .96, Mewzy .95) or opacity .7 (Spotify); M3 10 % pressed layer. | `:active` plate 20 % + scale .94; Play .96 per design.md. |
| **On / selected (toggles)** | M3: outlined icon off → filled icon on; Spotify: glyph turns accent + 4 px dot; Apple TV: focus pill. This is the legitimate place for a persistent container or fill. | Bookmark, Tracks, Playqueue, CC, speed ≠ 1×: filled accent glyph + 6 px accent dot below; optional 14 % accent plate as a state cue; `aria-pressed` required. |
| **Disabled** | Reduced opacity, no hover plate (ours 0.38; Plex 0.15 white). | Keep 0.38; suppress hover and tooltip. |
| **Contrast** | WCAG 1.4.11: 3:1 for icons, active-state indicators and focus against adjacent colours. A visible boundary is **not** required when the glyph itself identifies the control — so bare icons pass if the glyph is stable and ≥ 3:1. On glass, test the worst-case frame, not the average; raise fill opacity, not just blur; honour reduce-transparency. Our Tier A band: white icons 10.3–10.7:1 worst case. YouTube's 30 % bubble is the cautionary counter-example. | Keep the 78 % band; icons `#FFF` / 82 % white; never accent-coloured text on glass (color.md §7.2). Focus on video: 2 px white ring + 5 px black halo (Netflix uses 2 px white / 4 px offset). |
| **Grouping** | Apple: group bar items by function and frequency; don't merge a symbol with text. M3: containment expresses hierarchy; filled used sparingly. Teardown §3.6: one bar is one object; Delhi's fragmentation into many capsules "becomes harder to scan". OceanFin and IINA use one dock/card. | Our three-zone grid is the grouping. If the band is ever dropped, wrap each *zone* in one capsule — never individual icons. |
| **Motion and hide** | Hover 120–200 ms; overlay fade 200–250 ms; idle 1–3 s (ours 2.5 s / 200 ms); never hide while paused, hovering, dragging or with a menu open; no perpetual shimmer on controls. | Unchanged; plate transitions 140 ms ease-out. |
| **Pointer geography** | Bottom-edge controls sit in a low-precision zone; Fitts's law favours large Play and generous spacing around it; 48 px bubbles reduce the number of controls that fit before overflow hiding kicks in. | Keep 64 px Play centred; 8 px gap around it; 4 px within side clusters. |

---

## 4. Recommendation for our player

### 4.1 Keep (already in design.md §4.3)

- **64 px accent Play/Pause circle** with `ink` glyph and glow — the only filled circle at rest; hover 68 px (per design.md), press `scale(.96)`.
- **40 × 40 targets with 20 px white glyphs**, transparent at rest, 8 px gap around Play, 4 px inside clusters, inside the 72 px control row of the 112 px overlay band (`rgb(var(--bg-rgb) / .78)` + `blur(24px) saturate(140%)`).
- Tabular time labels, 24 px seek hit row with 4→8 px rail, 2.5 s idle / 200 ms fade, 2 px white + black-halo focus ring over video.

### 4.2 Add — the control-button state spec

| Control | Rest | Hover | Pressed | On / selected | Target |
| --- | --- | --- | --- | --- | --- |
| Transport glyphs (skip ±10, prev, next) | 20 px white glyph, no background | Circle plate `rgb(255 255 255 / .10)`, glyph `#FFF`, 140 ms | Plate `.20`, `scale(.94)` | n/a | 40 × 40 |
| Play / Pause | 64 px accent circle, ink glyph, glow | 68 px per design.md (glow tokens per color.md §6) | `scale(.96)` | n/a | 64 × 64 |
| Toggles (Bookmark, Tracks, Playqueue, CC) | 20 px white outline glyph | Plate 10 %, glyph `#FFF` | Plate 20 % | Filled accent glyph + 6 px accent dot; optional `color-mix(in srgb, var(--accent) 14%, transparent)` plate — state, not decoration | 40 × 40 |
| Speed pill | `1×` label in 48 × 32 pill (container is justified by the value) | Lighter pill | Pressed 20 % | Accent text + accent dot when ≠ 1× | 48 × 40 |
| Time label | Text only, no container | 8 % plate or underline; tooltip "Toggle elapsed / remaining" | — | — | ≥ 32 px tall, ~60–68 px wide |
| Focus (keyboard) | — | — | — | 2 px `#FFF` ring + 5 px `rgb(0 0 0 / .85)` halo on video; accent ring on opaque surfaces | All controls |

```css
/* Hover/pressed plate lives inside the existing 40 px target — no rest bubble */
.ctl-icon {
  width: 40px; height: 40px; border-radius: 50%;
  display: grid; place-items: center;
  background: transparent; color: #fff; border: 0;
  transition: background-color 140ms cubic-bezier(.2, 0, 0, 1), transform 120ms ease-out;
}
.ctl-icon:hover  { background: rgb(255 255 255 / .10); }
.ctl-icon:active { background: rgb(255 255 255 / .20); transform: scale(.94); }
.ctl-icon[aria-pressed="true"] { color: var(--accent); }          /* filled glyph + dot, per design.md */
.ctl-icon:disabled { opacity: .38; pointer-events: none; }
.on-video .ctl-icon:focus-visible { outline: 2px solid #fff; outline-offset: 2px; box-shadow: 0 0 0 5px rgb(0 0 0 / .85); }
@media (prefers-reduced-transparency: reduce) {
  .player-band { background: var(--bg); backdrop-filter: none; }
}
```

### 4.3 Don't

- Don't wrap skip/prev/next, volume, snapshot or fullscreen in permanent circles or per-icon glass — that is the Delhi/Mewzy treatment and the source of the backlash.
- Don't lower the band to YouTube's 30 % per-icon tint; per-icon glass fails WCAG 1.4.11 over bright frames and costs blur passes.
- Don't use accent-coloured text or glyphs *as the only* state cue on glass; pair fills/dots with the `aria-pressed` state.
- Don't make any control (including secondary ones) visible only on hover; the plate confirms, the glyph reveals.

### 4.4 Where the circle/capsule is allowed

1. **Play/Pause hero** — 64 px circle, always.
2. **Toggles in the ON state** — accent glyph + dot (+ optional 14 % accent plate).
3. **Compact / minimal mode** — IINA-style separate widgets, **maximum three**: transport capsule (64 px Play, two 48 px arrows only in this mode), progress capsule, toolbar capsule. Never one bubble per icon at full width.
4. **A future scrim-less or touch/TV shell** — one capsule per *group* at Tier A tint (0.78 `bg`), or 48 px tonal plates on touch where no hover exists; TV focus uses the bright focus pill.
5. **Nowhere else.** The band is already the single container our controls live in.

### 4.5 Acceptance checks

- [ ] At rest, the only persistent circular/pill backgrounds in the control row are: Play/Pause, the speed pill, and toggle plates in the ON state (if enabled).
- [ ] Every icon control has ≥ 40 × 40 DIP hit area; hover plate ≥ 32 px visual; gap ≥ 8 px around Play.
- [ ] Hover = 10 % white in 140 ms, pressed = 20 % + `scale(.94)`, Play `.96`; no control is hover-only.
- [ ] Toggles show state by filled glyph + 6 px dot + accent, carry `aria-pressed`, and are not colour-only.
- [ ] Glass exists only on the shared band (or compact capsules) and keeps the worst-case contrast ratios from color.md §7.2; reduce-transparency falls back to solid.
- [ ] If compact mode ships: ≤ 3 glass widgets, each grouping ≥ 2 controls.

---

## 5. Sources

**Teardown facts** (all measured values in §1–§4 tables): [player-teardown.md](player-teardown.md) §2.1 YouTube Delhi/legacy, §2.3 VLC 4, §2.4 mpv, §2.5 IINA, §2.6 Plex, §2.7 Jellyfin, §2.8 Netflix, §2.9 Spotify, §2.10 Apple TV, §2.11 Windows 11 Media Player, §2.12 Mewzy **[R]**; §3 commonalities. Live bundle read 2026-12-19: [YouTube www-player.css](https://www.youtube.com/s/player/32ecd6ef/www-player.css).

**Fresh sources (2024–2026)**

*Platform direction*
- Apple Newsroom, "Apple introduces a delightful and elegant new software design" (Liquid Glass), 9 Jun 2025 — https://www.apple.com/newsroom/2025/06/apple-introduces-a-delightful-and-elegant-new-software-design/
- WWDC25 356, "Get to know the new design system" (capsules for standout actions on desktop; hierarchy through layout and grouping) — https://developer.apple.com/videos/play/wwdc2025/356/
- WWDC25 219, "Meet Liquid Glass" (use sparingly, no glass on glass, Clear only over media-rich content) — https://developer.apple.com/videos/play/wwdc2025/219/
- Apple HIG, Buttons (updated 16 Dec 2025; 44 × 44 pt hit region, press state, style over size) — https://developer.apple.com/design/human-interface-guidelines/buttons
- Apple HIG, Materials (Liquid Glass sparingly) — https://developer.apple.com/design/human-interface-guidelines/materials
- Material 3, Icon buttons — overview, guidelines, specs (https://m3.material.io/components/icon-buttons , /guidelines , /specs)
- Material 3 Expressive, "Start building with Material 3 Expressive", 13 May 2025 — https://m3.material.io/blog/building-with-m3-expressive
- Google Design, "Expressive Design: Google's UX Research" — https://design.google/library/expressive-material-design-google-research
- Bentley et al., "Usability Hasn't Peaked: Exploring How Expressive Design Overcomes the Usability Plateau", CHI '26 — https://research.google/pubs/usability-hasnt-peaked-exploring-how-expressive-design-overcomes-the-usability-plateau

*YouTube Delhi and its reception*
- The Verge, "YouTube has a new video player", 14 Oct 2025 — https://www.theverge.com/news/799492/youtube-new-video-player-update-changes
- 9to5Google, "YouTube starts rolling out redesigned video player…", 10 Jul 2025 — https://9to5google.com/2025/07/10/youtube-video-player-redesign-test/
- Tom's Guide, "YouTube rolls out a redesigned video player and people aren't happy…", 14 Oct 2025 — https://www.tomsguide.com/entertainment/streaming/youtube-rolls-out-a-redesigned-video-player-and-people-arent-happy-heres-whats-different
- Notebookcheck, "YouTube's controversial video player redesign is popping up again…", 8 Sep 2025 — https://www.notebookcheck.net/YouTube-s-controversial-video-player-redesign-is-popping-up-again-and-honestly-it-doesn-t-look-half-bad.1108496.0.html
- Mashable, "YouTube's video player looks different. Here's what changed." — https://mashable.com/article/youtube-video-player-changes-redesign
- Creative Bloq, "Everybody's roasting YouTube's new web design", 17 Oct 2025 — https://www.creativebloq.com/web-design/ux-ui/is-the-new-youtube-ui-design-really-that-bad
- MacObserver, "New YouTube UI looks like inspired by Apple's iOS 26", 21 Oct 2025 — https://www.macobserver.com/news/new-youtube-ui-is-obviously-inspired-by-apples-ios-26/
- Android Authority, "YouTube's new video player is intensely controversial…" (poll), 28 Apr 2025 — https://www.androidauthority.com/poll-result-youtube-video-player-ui-3548752/
- Android Authority, "I use YouTube daily and the new video UI is driving me nuts" (poll 77 % No), 26 Oct 2025 — https://www.androidauthority.com/new-youtube-ui-mess-3609732/
- Android Authority, "Hate the latest YouTube redesign? Too bad, it's now on Android", 24 Oct 2025 — https://www.androidauthority.com/youtube-redesign-android-3609898

*Glass, usability, desktop ergonomics*
- Nielsen Norman Group, "Liquid Glass Is Cracked, and Usability Suffers in iOS 26", 10 Oct 2025 — https://www.nngroup.com/articles/liquid-glass/
- Nielsen Norman Group, "Glassmorphism: Definition and Best Practices", 5 Jun 2024 — https://www.nngroup.com/articles/glassmorphism
- Nielsen Norman Group, "Long-Term Exposure to Flat Design…", 8 Nov 2015 — https://www.nngroup.com/articles/flat-design-long-exposure/
- Axess Lab, "Glassmorphism Meets Accessibility: Can Glass Be Inclusive?", 11 Jun 2025 — https://axesslab.com/glassmorphism-meets-accessibility-can-frosted-glass-be-inclusive
- Eleken, "Video Player UI: Best Examples, Patterns & UX Tips", 3 Jul 2026 — https://www.eleken.co/blog-posts/video-player-ui
- Raskin Center, "Liquid Glass Through a Raskin Lens", 1 Dec 2026 — https://raskincenter.org/ideas/liquid-glass-raskin-legibility-novelty

*Standards and platform targets*
- WCAG 2.2 — https://www.w3.org/TR/WCAG22/ ; Understanding 2.5.8 Target Size (Minimum) — https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html ; Understanding 1.4.11 Non-text Contrast — https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast
- Microsoft Learn, "Guidelines for touch targets" (updated 16 Nov 2026) — https://learn.microsoft.com/en-us/windows/apps/design/input/guidelines-for-targeting
- Microsoft Learn, "Geometry in Windows 11" — https://learn.microsoft.com/en-us/windows/apps/design/signature-experiences/geometry
- Fluent 2, Shapes — https://fluent2.microsoft.design/shapes ; Layout — https://fluent2.microsoft.design/layout
- Lucky Graphics, "Minimum Touch Target Size: WCAG 24px vs Apple 44pt vs Material 48dp" (31 Oct 2026) — https://lucky.graphics/learn/touch-target-size-wcag-apple-material-guide-2026

*Player ecosystem (2025–2026)*
- Plex Forum, "Next Player Testing", 21 Nov 2026 — https://forums.plex.tv/t/next-player-testing/946230
- Plex Forum, "2026.5.0 New Player Feedback / UI Bugs", 6 Apr 2026 — https://forums.plex.tv/t/2026-5-0-new-player-feedback-ui-bugs/937762
- Eleken 2026 player-UI survey (pill controls on desktop) — https://www.eleken.co/blog-posts/video-player-ui
