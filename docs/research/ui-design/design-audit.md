# Design Audit: Every Screen, Palette, Control and Copy Rule

**Date:** 19.12.2026 (fresh recheck after the round 8-10 changes)  
**Scope:** all research reports in `docs/research/ui-design/` (including the extra `naming-normal.md`, `skip-glyph.md`), `to-do.md`, all 51 HTML sources under `docs/designs/src/`, and the PNG exports under `docs/designs/`. **No design or source file was modified.**  
**Method:** read the latest sources line by line, searched CSS tokens/hex/variables across every file, compared source against PNG renders, and recomputed WCAG 2.x contrast ratios from the hex values.

> **Freshness warning found during the audit:** `settings3-shortcuts.html/.png` and `settings3-customize-toolbar.html/.png` were written at 16:18, before `settings3-controls.html` and `settings3-appearance.html` were updated at 16:23. Both still embed the *old* Controls page behind their scrim (old 72 px preview, purple selected-tile border, 36 px solid footer). Any judgement based on those two screenshots is judging a stale backdrop.

**Bottom line:** the neutral Settings direction is good and close, but the app currently has **four different Settings shell variants, five surface/palette families, four different Gradient B recipes, three conflicts over what the player's right-hand controls are, and almost no hover/focus/disabled/empty/responsive states**. Several screens still look cheap (tiny 10.5 px tile descriptors, 12.5 px half-pixel buttons, header titles at 15/18/20 px in different dialogs, sidebar footer peeking under modals, mock data that contradicts itself). It is not ready to hand to implementation until the top 15 list at the end is cleared.

---

## 1. Color and Token Audit

### 1.1 Every palette and surface family still present

| Family | Core values | Where it is still used | Verdict |
| --- | --- | --- | --- |
| **Neutral B** (approved Settings / neutral chrome) | `--bg #060607`, `--surface #0F0F11`, `--elevated #18181B`, `--hover #202024`, hairlines `#2A2A2F` / `#33333A`, `--text #F5F5F7`, `--muted #A9A9B4`, accent `#A78BFF`, accent2 `#5FCCFF`, success `#5FE07A`, danger `#FF587A`, ink `#060607`, track `#6863AB` | `settings3-*`, `queue-neutral`, `resume-popup-neutral`, `media-info-v2`, `audio-only-wide-neutral`, `audio-only-spotlight-neutral`; also older `settings2-*`, `settings-b-*`, `settings-gradient-*`, `settings-neutral-b`, `media-info-neutral` | **Canonical.** Keep and tokenise once. |
| **Gradient B** (top light on Neutral B) | Four non-identical recipes; see 1.2 | Settings shell, queue/resume header sheen, media-info backdrop, audio-only neutral backgrounds | Canonical concept, but **not one token**. |
| **Ion Prism purple-tinted chrome** (old) | `#070613`, `#111026`, `#1B193C`, `#272356`, `#2C264D`, `#373063`, text `#F5F4FF`, muted `#B4B0D4`, ink `#070613` | `player-ion-clean.html`, `player-ion-clean-hover.html`, `player-ion-bubbly.html`, `home-ion-clean.html`, `tracks-ion-clean.html`, `menu-list-ion-clean.html`, `menu-video-ion-clean.html`, `mini-player.html`, `pip.html`, `queue-ion-clean.html`, `audio-only.html`, `audio-only-wide.html`, `audio-only-spotlight.html`, `resume-popup.html`, `media-info-ion-clean.html`, `settings-ion-clean.html`, `logo-studies.html` | Still defines the look of **Home, Tracks, menus, mini player and the old queue/audio screens**. This is the main reason the app does not read as one product yet. |
| **Neutral Graphite A** (exploration) | `#0C0C0F`, `#151518`, `#1E1E21` | `settings-neutral-a.html` only | Dead experiment; archive. |
| **Mint Condition** (rejected) | `#3DDC97` on `#0E1110`, surface `#161B19`, elevated `#1F2623`, ink `#08130E` | `home-mint.html`, `player-mint.html`, `tracks-mint.html` and PNGs | Rejected in round 2; still in the canonical folder and still showing a bookmark icon in `player-mint.html` (to-do round 3 dropped bookmark). Archive. |
| **Violet Arc** (theme option) | bg `#0A0614`, surface `#130D22`, elevated `#1D1533`, text `#F7F3FF`, muted `#B9AFD0`, play `#7F9BFF -> #B882FF -> #FF72C2` | Theme tile in `settings3-appearance.html:395`; `player-violet.html` (145 distinct hex values, Violet Arc/Neon Nocturne exploration) | Valid only as **theme preview content**, not as Settings chrome. |
| **Orchid Static** (theme option) | bg `#120713`, `#1D0D20`, `#2A1430`, `#FFF4FB`, `#CDB0C6`, play `#FF7BC0 -> #E56BFF -> #A28BFF` | `settings3-appearance.html:416`; exported PNG variants | Valid preview content only. |
| **Cobalt Horizon** (theme option) | bg `#050B1A`, `#0B152A`, `#12213F`, `#F2F7FF`, `#A9BAD9`, play `#56C8FF -> #8A96FF -> #E77FD8` | `settings3-appearance.html:437`; exported PNG variants | Valid preview content only. |
| **Ion Prism** (selected theme) | bg `#070613`, `#111026`, `#1B193C`, `#F5F5F7`, `#A9A9B4`, play `#5DCCFF -> #9390FF -> #FF7BCB` | `settings3-appearance.html:458`; all player/Home legacy screens | Valid as the selected **theme**, but the Settings chrome should remain Neutral B; theme preview tokens should not leak into Settings surfaces (e.g. `--track #6863AB`). |
| **Media/preview art** (not chrome) | Night-lake scene, theme thumbnails, album placeholder pastel gradient | `settings3-controls.html:330-374` + `<symbol id="pv-scene">`; `settings3-appearance.html:486-525`, `395-477`; `audio-only-*-neutral.html` art/thumb recipes | Acceptable as content, **except** two purple/navy stage backgrounds listed in 1.3. |

### 1.2 Gradient B is four different gradients

| Recipe | Values | File / line | Problem |
| --- | --- | --- | --- |
| Settings shell radial | `ellipse 70% 58% at 50% 0%, #222429 0%, #141519 46%, #060607 78%` | every `settings3-*.html` line 52 (e.g. `settings3-general.html:52`) | Matches `settings-richness.md` recipe. Keep as the single `--grad-b-bg` token. |
| Dialog/drawer sheen | `linear-gradient(180deg, #222429 0%, #18181B 96px)` | `queue-neutral.html:20,187-189`; `resume-popup-neutral.html:23,167-169`; `settings3-licences.html:240`; `settings3-shortcuts.html:305`; `settings3-customize-toolbar.html:302` | Correct for `#18181B` shells, but duplicated in five files instead of one token. |
| Media-info backdrop full ramp | `#222429 0%, #121214 36%, #060607 70%, #060607 100%` | `media-info-v2.html:20,41-46` | Valid standalone backdrop per `dialogs-and-queue.md`, but different midpoint from the Settings radial (`#141519` vs `#121214`, 46% vs 36%). |
| Audio-only neutral radial | `ellipse 80% 55% at 50% 0%, #1C1E22 0%, #101113 42%, #060607 78%` | `audio-only-wide-neutral.html:19,36-38`; `audio-only-spotlight-neutral.html` same root | **Unofficial fifth value** (peak `#1C1E22`, not approved `#222429`). Either adopt one neutral Gradient B token or make Audio-only flat `#060607` as `audio-only-wide.md` originally asked. |

Also `settings-gradient-b.html` (old) still uses `rgb(34 36 41 / .35 -> .22 -> 0)` over `#060607`, which peaks around `#101012` and is explicitly called out as too dark in `settings-richness.md` §3.1. Old exploration file; archive it so nobody copies it.

### 1.3 Token drift, stray colours and token collisions

| Issue | Exact evidence | Impact |
| --- | --- | --- |
| Hairline colour differs between neutral screens | Settings `--hair: #26262B` (`settings3-general.html:15` and all copies) vs `#2A2A2F` in `queue-neutral.html:11`, `resume-popup-neutral.html:11`, `media-info-v2.html:11-12`, `audio-only-wide-neutral.html:11`. Licences uses hardcoded `#2A2A2F` (`settings3-licences.html:238,273`) and `#18181B`/`#0F0F11` (239-240, 274, 298) instead of tokens. | Cards in Settings are slightly darker-edged than dialogs/queue; nothing shares one token file. |
| `--track` means two different things | `#6863AB` (old Ion Prism purple rail) in `settings3-general.html:22`, `resume-popup-neutral.html:19`, `audio-only-wide-neutral.html:16`; `#33333A` (neutral border) in `queue-neutral.html:18` | A **theme-specific purple** value is still used as the neutral slider/volume rail; and the neutral value `#33333A` is then reused as an on-video seek rail where it is almost invisible (see 1.5). |
| `--edge-control` only exists in Settings | `#6E6E7A` in `settings3-*:16`; `resume-popup-neutral.html:11-12` calls the same idea `--border`/`--border-strong`, audio-only calls it `--edge` (`audio-only-wide-neutral.html:11`) and never uses it | Controls/buttons change border colour across screens. |
| `--accent2`, `--success`, `--danger` mostly dead | defined in `queue-neutral.html:13,17`, `resume-popup-neutral.html:14,18`, `media-info-v2.html:13,17`, unused; Settings3 only defines `--success` but never uses it (`settings3-general.html:20`), and has no `--danger` at all | Semantic colours are re-invented as raw hex: `#FF7A8E` for Reset (`settings3-customize-toolbar.html:423`), `#FF587A` elsewhere; `#BBA5FF` link hover (`settings3-licences.html:289`); `#8A8896` hover edge hardcoded (`settings3-about.html:244`, `settings3-licences.html:232,308`). |
| Raw hex inside neutral UI | `#131316` radio plate in every Settings page (`settings3-general.html:172`, `settings3-about.html:178`, etc.); `#45454E` scrollbar thumb (`settings3-licences.html:264`); `#35353C` kbd border (`settings3-licences.html:298`, `settings3-shortcuts.html:327`); `#27272C` button hover (`settings3-licences.html:308`); `#1D1B26` open shortcuts button (`settings3-shortcuts.html:241-242`); `#1D1D22`, `#26242E`, `#26262C`, `#141417` Customize chips (`settings3-customize-toolbar.html:363,368,400,415`); `#2A2A2F`, `#1B1C20`, `#18181B` in shortcut/customize sheets | Token system is only half-implemented. |
| Purple/navy tinted surfaces inside neutral Settings | Appearance mini-player preview uses `linear-gradient(160deg,#1C1B3C 0%,#121127 55%,#0C0B1A 100%)` (`settings3-appearance.html:311`); desktop backdrop `#31313A/#26262E/#1B1B21` (`:302`); video preview base `#0A0D22` (`:278`); Controls live preview stage `#1B1932 -> #0C0B14 -> #06060A` (`settings3-controls.html:183`); Customize preview stage `#1B1932 -> #0C0B14 -> #06060A` (`settings3-customize-toolbar.html:323`); preview art scene colours `#1B1660/#B0CCFF` etc. | The Appearance preview should show the selected theme's real mini player, and the research spec asked for a **flat neutral `#2B2B31`** desktop backdrop with a neutral/selected-theme mini player, not another indigo well. The Controls "live preview" stage is also empty purple stage rather than a sample video still. |
| `settings3-customize-toolbar.html` / `settings3-shortcuts.html` old embedded Controls CSS | selected tile `border-color: var(--accent)` (`settings3-customize-toolbar.html:248-251`; `settings3-shortcuts.html:251-254`), `tpv height:72px` (`:252` / `:255`), `tfoot height:36px` solid (`:284-288` / `:287-293`) vs current Controls `aspect-ratio:16/9` (`settings3-controls.html:257`), border `#33333A` (`:254`), overlay footer 40 px (`:290`) | Stale purple-bordered snapshot behind both modals; screenshots contradict the current Controls page. |
| Undefined variable (with fallback) | `mini-player.html:79`: `var(--on-video-muted, rgb(255 255 255 / .82))`; `--on-video-muted` is not defined in that file's `:root` (`mini-player.html:7-34`) | Works only because of the fallback; definition drift. |
| Undefined theme variables in dead CSS | `settings-b-*.html`, `settings-gradient-*.html` reference `var(--tb/--te/--p1/--p2/--p3/--tx/--ac/--mu)` in `.th-*` styles but never define them in `:root` or markup | Dead CSS today, but a trap if the theme block is reused. |
| Dead/unused tokens | `--bg-rgb`, `--surface-rgb`, `--accent2`, `--success`, `--danger` unused in many latest files; `settings3-about.html:99-104` and `settings3-controls.html:99-103` (also licences, shortcuts, customize) keep unused `.saved{...}` CSS for the removed "Changes saved automatically" sidebar status; `resume-popup-neutral.html:22` defines `--grad-b-top` unused; `queue-neutral.html:12` defines unused `--border-strong` | Noise; the `.saved` leftover directly contradicts the round 9 removal. |

### 1.4 Where old purple-tinted Ion Prism surfaces still remain

- **Still fully Ion Prism (chrome):** `home-ion-clean.html` (`:8-21`), `tracks-ion-clean.html` (`:8-30`), `menu-list-ion-clean.html` (`:9-30`, menu `#1B193C` border `#373063` at `:126-130`), `menu-video-ion-clean.html` (`:9-30`), `mini-player.html` (`:8-10`), `queue-ion-clean.html` (`:9-15`), `resume-popup.html`, `media-info-ion-clean.html`, `settings-ion-clean.html`, `audio-only.html`, `audio-only-wide.html`, `audio-only-spotlight.html`.
- **Player screens:** `player-ion-clean.html` / `-hover` / `-bubbly` `:8-29` define the purple surface tokens; the overlay itself is mostly white-on-scrim, so the tint mainly leaks through the **seek rail `#6863AB`**, logo ink `#070613`, and the mini/track/queue components.
- **Neutral Settings but still purple-tinted details:** Appearance mini-player preview (`settings3-appearance.html:311`), Controls/Customize preview stages (`settings3-controls.html:183`, `settings3-customize-toolbar.html:323`), night-lake scene tints in Controls tiles (`settings3-controls.html:331-364`) which are acceptable as content, Appearance video still (`settings3-appearance.html:489-513`) acceptable as content, and `--track #6863AB` in Settings/Appearance/audio-only neutral.
- **Tracks vs Play queue:** `tracks-ion-clean.html` drawer is `#1B193C` with `#272356` selected row (`:10-11,182-186,230`) while `queue-neutral.html` drawer is `#18181B` + 96 px `#222429 -> #18181B` sheen (`:20,187-189`). They share the same footprint (`top:64; right:8; bottom:158; width:590; radius:16`; `tracks:183-186`, `queue:185-192`), so opening one then the other visibly flips the same drawer from black to indigo. Header height also differs: Tracks 56 px (`:188-190`) vs Play queue 64 px (`queue-neutral.html:194-196`). **Major incoherence.**

### 1.5 Contrast verification (recalculated)

| Pair | Ratio | Requirement | Verdict |
| --- | --- | --- | --- |
| Queue seek rail `#33333A` over worst-case bottom scrim `#191919` (white video under 90% black scrim); `#33333A` on `#000` | **1.40:1** / 1.68:1 | 3:1 non-text | **FAIL.** `queue-neutral.html:18,136` uses `var(--track)` directly over video. The unfilled rail is nearly invisible. |
| Player/Home seek rail `#6863AB` over worst scrim `#191919`; on `#000` | 3.32:1 / 3.96:1 | 3:1 | Passes only in the dense part of the bottom scrim. `player-ion-clean.html:133`; acceptable margin but must stay under the 90% scrim. |
| `#33333A` as "neutral track" on `#0F0F11` / `#18181B` | 1.53:1 / 1.44:1 | 3:1 | **FAIL** if reused on opaque surfaces. It only works as a decorative border, not as a rail. |
| `#6863AB` track on Settings card `#0F0F11` / elevated `#18181B` | 3.61:1 / 3.34:1 | 3:1 | Passes; this is why the old Ion track survived in Appearance/audio-only neutral. |
| `#6863AB` on exposed `#222429` B peak | **2.93:1** | 3:1 | Fails; keep rails inside opaque cards (they are today). |
| Slider fill `#A78BFF` vs track `#6863AB` (old bug) | **1.96:1** | 3:1 | Fixed in current Settings: `#F5F5F7` fill vs `#6863AB` = **4.87:1** pass (`settings3-appearance.html:269-270`). |
| Thumb `#FFFFFF` vs track `#6863AB` | 5.30:1 | 3:1 | Pass. |
| Control edge `#6E6E7A` on `#18181B` / `#202024` / `#222429` | 3.52 / 3.23 / 3.09 | 3:1 | Barely passes; do not darken. |
| `#35353C` kbd border on `#18181B` sheet (shortcuts/customize), `#2A2A2F` on `#0F0F11` (resume/media-info) | 1.46:1 / 1.42:1 | 3:1 UI boundary | **FAIL as component boundary.** Keys remain readable by glyph contrast, but look like floating letters. `settings3-shortcuts.html:327-328`, `settings3-licences.html:298-299`, `resume-popup-neutral.html:220`. |
| Scrollbar thumb `#45454E` on `#18181B` | **1.87:1** | 3:1 | **FAIL.** `settings3-licences.html:263-265`; the scrollbar is effectively invisible while rows are hidden below the fold. |
| `#6F6F7A` queue grip on `#18181B` / `#0F0F11` | 3.57 / 3.86 | 3:1 | Pass (`queue-neutral.html:251`), quiet but visible. |
| Text pairs: `#A9A9B4` on `#0F0F11` / `#18181B` / `#202024` / `#222429` | 8.23 / 7.61 / 6.97 / 6.67 | 4.5:1 | Pass AA/AAA. |
| Accent `#A78BFF` on `#0F0F11` / `#18181B` / `#222429` | 7.09 / 6.56 / 5.75 | 4.5:1 text / 3:1 UI | Pass. |
| Ink `#060607` on play stops `#5DCCFF` / `#9390FF` / `#FF7BCB` | 11.14 / 7.40 / 8.63 | 4.5:1 | Pass. |
| Old Ion text `#B4B0D4` on `#111026` / `#1B193C` / `#272356` | 8.97 / 8.08 / 6.91 | 4.5:1 | Pass, but only relevant if purple surfaces stay. |
| Danger `#FF587A` on `#18181B`; `#FF7A8E` on `#18181B` | 5.85 / 7.11 | 4.5:1 | Pass; still two different reds for one semantic role. |
| `#A9A9B4` / `#F5F5F7` on Controls tile footer worst-case white frame under `.74/.94` black overlay | approx. 4.5-6.5 / 10-14 | 4.5:1 | Borderline at the muted descriptor line if the sample frame is ever bright; a solid footer removes the risk entirely. |

No text pair in the latest screens fails 4.5:1. The failures are **non-text rails/scrollbars/kbd outlines and state cues**, not body text. That is still a WCAG 1.4.11 failure, and the queue rail is functionally invisible on real video.

### 1.6 Can the app share one coherent surface system?

**Yes, and it should.** The product does not need to abandon themes; it needs to separate three layers:

1. **Opaque utility/panel layer (Neutral B + Gradient B):** one shared `tokens.css` used by Settings, Home, Audio-only, Play queue, Tracks, context menus, Resume/Media info/Licences/Customize/Shortcuts shells and Mini player fallback.
   - Core: `bg #060607`, `surface #0F0F11`, `elevated #18181B`, `hover #202024`, `hairline #2A2A2F`, `hairline-strong #33333A`, `edge #6E6E7A`, `edge-hover #8A8896`, `text #F5F5F7`, `muted #A9A9B4`, `accent #A78BFF`, `accent2 #5FCCFF`, `success #5FE07A`, `danger #FF587A`, `ink #060607`.
   - One rail token, e.g. `--rail-neutral #6863AB` for opaque cards only (or a neutral `#5A5A6A` if purple rails are unwanted; must be re-contrast-checked), and a separate **on-video** `--rail-on-video: rgb(255 255 255 / .32)` used over scrims. Never use `#33333A` over video.
   - One `--grad-b-bg` (Settings shell / standalone canvases) and one `--grad-b-sheen` (`#222429 -> #18181B` 96 px for `#18181B` floating shells). Audio-only should use `--grad-b-bg` or flat `#060607`, not its own `#1C1E22` recipe.
2. **Video-overlay layer:** scrims + white/82%-white glyphs + tier-A glass only where there is video; play/progress gradients from the selected theme; no opaque indigo panels. Mini player and PiP use the same white-on-scrim chrome regardless of theme; their fallback background is Neutral B (`#060607`), not `#070613`.
3. **Theme/artwork content layer:** four theme palettes apply inside player preview art, the play/progress gradients, active accent states, and theme thumbnails. The Settings shell itself stays Neutral B regardless of selected theme (already promised in `appearance-page.md` §7.3). Theme preview tokens live in inline CSS custom properties only inside their tiles, not in `:root` of neutral screens.

One shared `settings-shell.css` plus one `tokens.css` would eliminate the current 4 variants immediately. The current split (neutral Settings/queue/resume/media-info/audio-only next to purple Home/Tracks/mini/menus) is a half-migration, not a deliberate two-surface system.

---

## 2. Typography, Spacing, Alignment and Clipping on the Latest Screens

### 2.1 Global Settings findings

- **Four shell CSS copies, not "identical in all settings3 pages"** despite the comment at line 8 of every file:
  - `settings3-general.html` root 057B7A..., `settings3-playback.html` 886B2C..., `settings3-appearance.html` same as playback; these use `seg` height **36 px**, border `rgb(255 255 255 / .14)`, font **13/18**, and selected segment **gradient** (`general:140-155`, `playback:140-155`, `appearance:140-155`).
  - `settings3-controls.html`, `customize-toolbar`, `shortcuts` use shell 37B240...: `seg` height **32 px**, width 194 select, border `var(--edge-control)`, font **12/16**, selected segment **solid `#A78BFF`** (`controls:130-152`).
  - `settings3-about.html`, `settings3-licences.html` use shell BD28E7...: same 32 px/solid rules (`about:132-162`); plus `.save` block with different padding than controls.
  - The comment "identical in all settings3 pages" is false. General, Playback and Controls look like three different builds when switching pages.
- **Type scale** is mostly correct per Apple compact (`h1 20/26 600`, card/row 13/18 600, helper 12/16, nav 13/18, kbd 11/16), but:
  - `font-size: 12.5px` half-pixel values in Controls/Customize buttons and footer actions (`settings3-controls.html:235`; `settings3-customize-toolbar.html:233,423,427`). Use 13/18.
  - `font-size: 10.5px; line-height: 13px` for theme descriptors (`settings3-appearance.html:246`) - below the 11 px floor in `apple-dark-settings.md` and unreadable at 125% scaling.
  - `settings3-about.html:198-200` app name is 19/24 700 while the spec (`about-page.md` §5.1) asks 22/28 700; it ends up smaller than the page's own H1 (20/26). Looks timid.
  - `h1` margin-bottom is 12 px (`settings3-general.html:113` etc.) while `apple-dark-settings.md` §0.4 says 14 px; minor.
  - Sidebar active label never becomes 600 weight (`.ni.act` sets only background/colour at `settings3-general.html:94-97`); research asked active item 600 label + accent icon. It also adds a **trailing check** on the active nav item (`general:236`, `playback:245`, `appearance:382`, `about:280`, `controls:391`, `licences:345`), which `apple-dark-settings.md` §4.5 explicitly says is redundant if using tonal highlight + accent icon. Pick one language.
- **Spacing** has many one-off values: `cstack gap: 9px` (`controls:174`), card padding `10px 12px` (controls) vs `8px 14px 9px` (appearance) vs `12px 14px` (playback) vs `13px 14px 14px` (about/licences) vs `2px 14px` (general); preset margin-top 7 px (`controls:230`), customize `margin-top:9px` (`:316,347,386,409`). This breaks the 4/8 rhythm and makes cards feel hand-spaced rather than system-built.
- **Fixed window / no scroll:** every Settings page sets `html,body{width:1280px;height:720px;overflow:hidden}` and `.pane{overflow:hidden}` (`general:33,41,109` and all copies). The 720x500 window is fixed on all 8 pages, not content-sized as `settings-ia.md` §5 asked and not scrollable as `apple-dark-settings.md` §0.2/§4.1 requires. General ends around y=544, Playback around y=518, About has ~200 px empty lower space; Appearance fills to ~598 of 610. Any longer Ukrainian helper or 125-150% scaling **clips instead of scrolling**.
- **`nowrap` everywhere:** `.grow .helper{white-space:nowrap}` (`general:185`) plus 496 px column; Playback helpers are truncated with ellipsis (`playback:189`) rather than wrapping; Appearance helper has fixed `height:32px` (`appearance:275`); Customize caption/hints nowrap (`customize:313,353,405`). English fits; Ukrainian (10-25% longer per `typography-icons.md`) will overflow or clip. This is a systemic localization defect.

### 2.2 General (`settings3-general.html`)

- Language selector repeats English: `English · English` (`:257-259`, `aria-label="Language: English, English"`). For English the muted second name is redundant and looks like a bug; show just `English` (or `English · US`) and reserve `Українська · Ukrainian` for the non-English selection. The select is 210 px wide (`:127`) and the duplicate eats the width needed for longer native names.
- Ragged control widths: select 210 px but segmented control also 210 px (`:126-127,186-187`), good alignment at right edge; but seg is 36 px vs select 36 px here, while same controls are 32 px on Controls/About pages.
- Sidebar: Controls and About are non-interactive `<div class="ni">` on General (`:238,240`) while General/Playback/Appearance are links. A user reading the prototype cannot click through to Controls/About; same broken nav pattern on Playback (`:246,248`), Appearance (`:381,383`), Controls (`:393`), Customize (`:532`), Shortcuts (`:430`). Make all five real links in every page.
- Helper copy drifts from `settings-ia.md`: "Where new files start playing." (`:266`) vs "Where the next file you open starts playing."; "Reopens at the same size and in the same place." (`:289`) vs "on the same screen"; "Keeps playback running in the tray; quit from the tray icon." (`:282`) omits "The close button". Minor but systematic.
- Switch/radio/segment elements are spans/divs with roles but no `tabindex` (`seg-btn` `:269-270`, switches `:284,291,298`); only the Language select has `tabindex="0"` (`:257`). They cannot receive keyboard focus in the browser.
- No hover state anywhere except `.close:hover` (`:76`): nav rows, select, segmented buttons, switches, card rows all have zero hover/pressed feedback.

### 2.3 Playback (`settings3-playback.html`)

- Playback defaults are now correct (`Always resume` selected at `:261`; Skip step `10 s` at `:283`; `Quit when the queue ends` off at `:295`), and removed Speed/Volume/200% rows are gone from this file.
- **Ragged inline helper column:** each `.radio-row` puts title and helper on one line (`:182-189`); helper starts right after each title, so the three helpers begin at different x positions and the third looks like a paragraph floating mid-row. On top of that `.radio-row .helper` is `overflow:hidden;text-overflow:ellipsis` (`:189`) - a longer helper or Ukrainian translation is **silently truncated**. Either use two-line 52 px rows (title above helper) or a fixed helper column.
- Radio rows are 44 px tall (`:183`); research compact recipe suggested 44 px rows, so height is fine; no hover state; selected row fill is `rgb(255 255 255 / .035)` (`:186`) which is nearly invisible on `#0F0F11` (it reads as a subtle band; radio dot alone carries selection - acceptable per round 9 "dot only", but combined with missing hover it makes the row feel inert).
- No `tabindex` on any of the 3 radios or 7 skip buttons (`:261-288`); keyboard focus impossible.
- Skip card: 48 px tall, label + 7-segment control; fits at 496 px column in English, but `.seg-btn` has `white-space:nowrap; padding:0 4px` (`:148-149`) and 7 equal columns; at 125% scaling `120 s` can touch cell borders. Add `min-width:0`/slightly taller control or allow the row to wrap.
- Big empty lower half (content ends ~y=518 inside the 500 px window shell; footer pinned at bottom) - the fixed shell does not size to content, contradicting the round 8 "size to content per page" note.

### 2.4 Controls (`settings3-controls.html`)

- **Tile footers are cramped and visually muddy:** `.tpv` is 16:9 (244 x 137 px), and `.tfoot` is an **absolute 40 px gradient overlay** across the bottom of the preview (`:289-293`), with a 13/17 name and 12/15 description (`:297-298`). Content height inside 40 px = 32 px, leaving only 4 px top/bottom; descenders sit on the edge. The dark gradient also dims the bottom 29% of the artwork; the radio + two lines sit on top of moving-scene imagery. This is exactly Richard's "footer text too small or cramped" note. Fix: make the footer a **solid `surface`/`elevated` block below the preview**, 48-52 px tall, padding `0 12px`, name 14/16 or 13/18, description 12/16, and increase tile overall height (page still fits: content ends around y~592, +8-12 px stays inside 610 with a small bottom margin). Align it with Appearance's solid `.th-foot`, not a separate overlay language.
- **Controls page is from the old shell:** selected preset segment is solid purple, 32 px, 12 px font (`:137-152`); General/Playback use a 36 px gradient segment at 13 px. "Default" in Controls (`:441`) and "Same window" in General (`:269`) must look like the same control. Per round 9, General's segment uses the Ion Prism gradient; either apply gradient to all selected segments or document/implement one deliberate exception. Today it is accidental.
- **Preset row is 32 px tall with 13 px label** (`:230`), and there is no visual difference between a built-in preset and the editable Custom preset. `Custom` is selectable like a built-in though it is the only editable slot; no hint that Customize edits it (caption only inside the modal). Add a small state rule / disabled Custom when unset, or at least show "Custom" only as active after saving.
- **Selected tile border:** `.tile.sel{border-color:#33333A}` (`:254`) while Appearance `.th.sel` keeps the plain hairline and only elevates + shows the check (`appearance:189-192,226-235`). Round 9 said "remove purple borders... use dot, check, fill only". #33333A is neutral, but Controls still changes border while Appearance does not; pick "no border change + elevated + check" for both.
- **Tile descriptions are too terse and inconsistent with research:** "Bare white glyphs" / "Frosted circle plates" (`:473,493`) vs research exact "Bare white glyphs, soft plate on hover." / "A frosted circle behind every transport glyph." `grad_truncated?` "Frosted circle plates" is awkward jargon and omits that Clean has a hover plate, so users may think Clean has no hover feedback.
- **Live preview is not live at 1280 px:** `.pbar` is 664 px wide with `transform:scale(.705)` (`:197`), so the icons render at 0.705 x (about 16.9 px), not the real 20-24 px; no seekbar/timestamps, and the stage is a dark purple gradient (`:183`), not a real video frame. Helper says "Live preview at 1280 px." (`:409`) - misleading if it is scaled. Either build a true 1:1 crop of the bar at stage width, or say "Toolbar preview" and avoid claiming 1280 px. Also stage's purple #1B1932 contradicts the neutral palette.
- **Header/title spacing:** h1 20/26 and button 32 px in `.hrow`; title button has 12.5 px label (`:235`) and trailing three ASCII periods `...` (`:402`), while other app text uses `…` elsewhere (see §4).
- Seven-px spacing (`preset-row margin-top:7`, button margin-top 7) and 9 px stack gap (`:174,230,239`) break the 4/8 rhythm.

### 2.5 Appearance (`settings3-appearance.html`)

- **Display values are still too loud (Richard round 10):** `.op-val` is `18px/24px 600` with `min-width:52px` (`:263-267`). That is smaller than the research spec's `26/32`, so someone partly addressed it, but it still reads as a giant bold "100%" competing with the 13 px labels and the card head. In the screenshot both 100%s are the second-heaviest elements on the page. Move to a quieter **15/20 600** (or 14/20 600) tabular, `min-width:48px`, same muted-free text colour; this matches "quieter size" while staying scannable. Do not go back to 26/32 unless the whole card is widened to the 800 px design (it is only 496 px here).
- **Theme tiles are miniature:** `.mp` is only **53 px tall** and `.th-foot` only **33 px** (`:194,237`) for four tiles across 496 px (about 117 px wide each). Theme names are 14 px wide screens? They render at 13/16 (`:241-244`) and descriptors at **10.5/13** (`:246`). In the PNG "Violet Arc", "Orchid Static", "Cobalt Horizon", "Ion Prism" and their descriptors are visibly cramped; "Orchid pink + violet" almost touches the tile edge. Research asked 104 px preview / 50 px footer even on an 800 px card; at 496 px a 4-across layout needs either 2x2 tiles with ~200 px preview or taller previews (~84-96 px) and 52 px footers. At minimum: descriptor 12/16, name 13/18, footer 48 px, preview 72-84 px, tile gap 8-10 px (currently 6 px at `:184` vs Controls 8 px at `controls:248`).
- **Text clipping risk:** `.th{overflow:hidden}` (`:186`), `.th-foot{height:33px;padding:2px 7px}` with 16+13 = 29 px line stack inside 29 px content height; with font fallback or 125% scale the descriptor's descenders clip. `.th-name/.th-sub` are `nowrap` (`:242,246`) with no ellipsis, so "Cobalt Horizon"/"Orchid Static" clip horizontally at narrow widths/larger text instead of ellipsis. `.op-helper{height:32px}` (`:275`) and `.op-row` fixed 88 px (`:257,260`) mean a 3rd wrapped helper line is clipped by the card.
- **Helper copy is not the exact approved string:** `:540` reads "How see-through the control band is. Stops at 80% so text stays readable." (missing "over video"); `:567` reads "How see-through the whole mini player is. Stops at 70%..." (missing ", including controls"). Research `appearance-page.md` §0 table gives exact strings. Use them.
- **Slider geometry differs from Appearance spec:** rail 4 px / thumb 14 px / hit row 24 px (`:268-273`), no glow; the Appearance research asked 6 px rail / 18 px thumb / 28 px hit row / 3 px ring + approved thumb glow (`appearance-page.md` §7.4). Current fill is `#F5F5F7` (`:270`) which follows `settings-richness.md` ("Silent Prism": neutral fill on track) but contradicts `appearance-page.md` acceptance checklist (`#A78BFF` fill). **Decide once:** I recommend neutral `#F5F5F7` fill on `#6863AB` track (4.87:1, passes and matches Silent Prism) and update the appearance doc/checklist; keep the 14 px thumb but make hit row 28 px and add the glow/ring from the polished spec.
- **Preview art:** `.pv-mini` is hardcoded navy/indigo (`#1C1B3C -> #121127 -> #0C0B1A`, `:311`) + un-themed play gradient (`:317,324,327`) even though the page is neutral and the research says the preview should use the **currently selected theme's tokens** and a flat neutral desktop `#2B2B31` (`:302` uses `#31313A -> #26262E -> #1B1B21`). It also omits the mini player's pin/close controls, so it does not demonstrate real mini-player layout. `.pv-band` is only 26 px tall (`:281`) with a 15 px play dot and three dots/rounded stub standing in for elapsed/total time (`:297-299`); read as an ellipsis, not timestamps; research asked a 32 px band with tiny elapsed/total. The video still sky uses a purple night palette (`:489-503`) though the scene reads nicely; okay as content.
- Theme selection tiles currently have no JS; selecting a tile or moving a slider does not re-render the other preview with the new theme (the slider JS only paints the row itself, `:576-619`). Fine for a static mockup, but it means "live apply" is not demonstrated.

### 2.6 About (`settings3-about.html`)

- App name `Media Player` at 19/24 700 (`:198-200`) is too small/quiet next to the 56 px logo and page H1 (20/26). Raise to 22/28 700 as specified; increase card padding slightly if needed.
- Card content is top-heavy and the right column (Licences) ends ~60 px above the left column bottom; the whole content occupies roughly the top half of the 500 px window, leaving a large black lower half. This is acceptable per Apple "let short pages end" and the research, but with the About natural height being ~488-504, the visual weight feels bottom-empty because the cards are compact. Do **not** add filler cards; instead improving app name size / card padding will balance it.
- Buttons: Check for updates is 36 px primary (`:217-223`), View licence/View licences are 32 px soft (`:237-243`). This matches Apple compact (36/32) but conflicts with `about-page.md` §5.1 (40 px primary / 36 px soft). Pick one; Apple compact 36/32 is defensible for the 500 px shell, but document it.
- Version line uses separate span dot (`:296`) and is 12 px; research asks 13/18 muted tabular. Slight.
- No visual state for checking / update available / downloading / error (`:299-310` shows only "Up to date"). Research `about-page.md` §5.2 defines all exact strings and disabled/spinner states; they must be designed before implementation, not invented in code.

### 2.7 Licences (`settings3-licences.html`)

- **Modal peeking artifact:** `.dialog` is 672 x **452** (`:236-238`) centered inside the 500 px window, so its bottom sits at y≈476 in-window while the sidebar footer text occupies y≈474-490. The dimmed "Made in Ukraine" line (and heart) **peeks out under the bottom edge of the modal** in the PNG. It looks like clipped text poking from under a dialog. Same bug in Customize (452 px dialog) and Shortcuts (shorter sheet). Fix: when a modal is open, hide the sidebar footer (or cover the whole window with a scrim that fully occludes the shell, or size the dialog to center within the full 1280x720 artboard rather than the 500 px window, or give dialogs bottom margin > sidebar text). In a real 720 px window this specific peeking goes away if the modal is centered in the full window; in the mockups it is centered in the 500 px shell, which is why it happens. Still fix the showcase because it is what Richard sees.
- **Hidden scroll content with invisible scrollbar:** body is `overflow-y:scroll` (`:259`), content height exceeds visible 324 px (Inter and Phosphor Icons rows are below the fold); the thumb is `#45454E` (`:264`) at **1.87:1** contrast and track transparent, so in the PNG it is completely invisible. Users cannot tell there are two more rows. Use thumb `#5A5A66`/`#686875` (contrast >=3:1 against `#18181B`), reserve gutter, and show a subtle fade/scroll hint.
- **Dialog title hierarchy inconsistency:** Licences title is 18/24 in an 80 px header (`:245-253`), while Shortcuts sheet title is 15/20 (`shortcuts:309`) and Customize dialog title is 15/20 (`customize:307`); close buttons are 32 px (`licences:254`), 28 px (`shortcuts:310-311`), 28 px (`customize:308-309`), 40 px (`media-info-v2:70-74`). Four dialogs, four header geometries. Unify: 18/24 title, 32-36 px close with hover, 16 px radius (Resume currently 14 at `resume:166`).
- **Action links too small:** `.act` is 20 px tall (`:285`) with 12 px text; below the 24 px minimum target (WCAG 2.5.8) if spacing is tight, and visually tiny next to 12 px role text. Make them 32 px rows or 28 px hit boxes with padded links.
- **About card copy conflicts with `about-page.md`:** row title is `Media Player` (`:318`) instead of `Media Player licence`; row 2 helper is `mpv, FFmpeg` (`:325`) instead of `Open-source components included with Media Player.` (research says do not name mpv/FFmpeg on the About surface; round 8 said keep them in Licences, which is the dialog). The dialog then lists mpv/FFmpeg rows anyway. Fix card copy; keep names in the dialog.
- **Licences dialog missing content per `about-page.md` §3.4/§5.2:** no FFprobe row (if shipped), no rust crates/framework notices row, no copyright holder line on rows, Inter/Phosphor rows lack "Source code" where applicable, and the subtitle says "Licence texts and source links are included below" while the visible rows require scrolling. Also no scroll-to-section behavior from "View licence"/"View licences".
- `.kbd` border low contrast (`:298`), footer close button 32 px vs research 36 px; minor.
- Licences background is correctly `inert` (`:332,338`) - the only modal that does this (see §3).

### 2.8 Keyboard shortcuts (`settings3-shortcuts.html`)

- **Stale Controls backdrop:** old 32 px/solid shell (`:137-151`), old Controls tile CSS (`:251-293`: accent border on selected, 72 px tpv, 36 px solid footer). It does not match `settings3-controls.html` rendered today.
- Sheet is 650 px wide (`:303`), body grid `272px minmax(0,1fr)` (`:318`); left action column has ~188 px. English default "Skip back or forward 10 seconds" fits with ~15-20 px spare in the screenshot. Changing Skip step to **120 seconds** adds ~16 px and Ukrainian adds 10-25% -> text will collide with the right column because `.act{white-space:nowrap}` (`:335`) and `.krow` is 26 px high (`:321`). Research `shortcuts.md` §5.3/§6 explicitly requires reserving width for `120 seconds` and allowing wrap without ellipsis. Widen the sheet to ~720 px or shorten left column/key column and allow wrapping in action column.
- **Missing rows:** only 14 player rows (`:552-568`). As an in-app `?` overlay, research requires the two general rows: `?` - Show keyboard shortcuts, `Ctrl+O` - Open a file (`shortcuts.md` §5.1: 16 rows total). If this is only the Settings reference, then it should not be a modal launched from Controls with subtitle "Player shortcuts"; it should be a card/sheet with the general rows too. Add them.
- **Hardcoded skip distance:** line 554 says "Skip back or forward 10 seconds" while the subtitle at line 548 says "The J / L row follows your Skip step setting." Direct contradiction; must be a dynamic `{step}` template. Also the skip glyphs everywhere bake `10` as SVG `<text>` (`player-ion-clean.html:190-191`, `queue-neutral.html:307-308`, `resume-popup-neutral.html:231-232`, `controls:318-319`, `customize:457-458`), which violates `shortcuts.md` §6 "never ship a static +10 SVG" and will clip for 120 in the 24-unit glyph.
- Title 15/20 and 28 px close (`:309-314`); close has no `:hover` style; sheet border `#2A2A2F`, kbd border `#35353C` low contrast; `kbd` 22 px tall 11 px font okay.
- Background behind sheet is **not `inert`** (`:415-433` window/side/pane are normal; only licences uses inert). Focus can escape behind the dialog. Same for Customize (`:517-535`). Add `inert` to `.tbar` and `.wbody` when any modal is open (and in real code trap focus).
- "Jump to 0 to 90% of video" (`:568`) has double "to" with keycap row `0 to 9` (`:568`) and differs from research `0-90%`. Pick one wording: e.g. key `0`-`9`, action "Jump to 0%, 10% ... 90% of the video" or research's "Jump to 0-90% of video". To-do round 8 asks "0 to 90% wording"; research says "0-90%". Resolve in docs, then copy.
- Missing reduced-motion? static sheet no animation; fine, but real modal needs 240 ms dialog spec from motion.md.

### 2.9 Customize toolbar (`settings3-customize-toolbar.html`)

- **Stale Controls backdrop** (`:244-293` old selected purple border, 72 px, 36 px solid footer) and old 32 px shell (`:137-151`).
- **Fixed caret breaks with localization/layout:** `.caret{left:153px}` (`:381`) is a hard-coded pixel position assuming English chip widths. With Ukrainian labels or a different chip in the second slot, the insertion caret floats in the wrong place or over a chip. Compute it from DOM measurements or use a CSS gap placeholder.
- **Fixed-width lanes with nowrap chips clip translations:** `.lanes{grid-template-columns:260px minmax(0,1fr); column-gap:10px}` (`:347`), `.chip{white-space:nowrap; padding:0 9px 0 7px; flex:none}` (`:359-365`). English fits (verified in PNG), but Ukrainian chip labels ("Медіаінформація", "Картинка в картинці", "Знімок") are much wider; chips have `flex:none` and the lane has no wrap/scroll, so they will overflow into/under the neighbouring column. Shorten labels with ellipsis + tooltip or allow horizontal wrap/scroll in the lane.
- **Caption/hints are tiny and nowrap:** `.dlg-cap` 12 px nowrap (`:313`), `.lhint` 11 px (`:353`), `.cs-lock` 11 px (`:405`). 11 px is the floor in Apple compact and acceptable, but nowrap means long translations clip at 672 px. At least the caption should wrap (2 lines allowed) instead of nowrap.
- **Header/footer hierarchy:** title 15/20 (`:307`), 28 px close (`:308-311`, no hover), footer buttons 32 px with font 12.5 px (`:419-436`), Reset at 12.5 px (`:423`). Align with the unified modal scale (18/24 title, 13/18 labels, 36 px primary Done, 32 px secondary).
- **Reset logic missing:** `Reset to Default` is always enabled (`:729`), even though the opened preset behind is Default and the draft equals Default. Research `toolbar-customization.md` §3.6/§5.5 requires: active only when `activePreset != default` or Custom differs from Default; clicking opens confirmation **"Reset toolbar to Default? Your Custom layout will be replaced."** Neither disabled styling nor confirmation exists.
- **Bookmark offered before the feature exists:** Available buttons includes `Bookmark` (`:720`); research palette v1 lists bookmark only "when it ships". To-do has no bookmark feature implemented; offering it creates a dead toolbar button. Hide Bookmark until the bookmark feature is actually designed.
- **Dialog peeking footer** (452 px dialog inside 500 px shell, `:299-305`) same as Licences.
- Right-lane preview in the PNG shows four chips fitting, but the modal at 672 px leaves ~25 px slack; fine in English, fragile in Ukrainian.
- Background not inert (`:517-535`); modal lacks focus trap and Esc/cancel semantics in mockup (static only).

### 2.10 Play queue (`queue-neutral.html`)

- Layout is strong and matches `dialogs-and-queue.md` metrics mostly (drawer top 64/right 8/bottom 158/width 590/radius 16, `:184-193`; header 64, rows 72, 96x54 thumbs, search pill, 72 px rows). Typography: title 18/26, qsub 12/16 tabular, row title 14/20 600, duration 13/18 600, Now pill 12/16. Good.
- **Mock-data contradictions:** top metadata says `1 h 52 min` (`:677`), active queue row says `1:52:10` (`:740`), but elapsed/total says `00:42` / **`01:58`** (`:684-685`), and drawer subtitle says `4 items, 1 h 38 min` (`:725`) while the four visible durations sum to **3:43:37** (`1:52:10 + 4:12 + 1:02:03 + 45:12`, lines 740/747/754/761). That makes the whole player look careless. Use consistent sample data: total `01:52:10` (or `1:52:10`), subtitle `4 items, 3 h 43 min` (or change durations to a 1 h 38 min set).
- **Seek rail contrast failure** `#33333A` over video (`:18,136`); see 1.5.
- **Footer states:** Repeat and Shuffle are both `is-on` (`:766-767`) with the same `background:var(--hover)` plate that hover uses and accent glyph colour only (`:294-295`). Because round 9 removed the 4 px active dot (old `queue-ion-clean.html:285`), active toggles are now **distinguished from hover only by hue** - no shape/weight cue. On an active button hover changes nothing, so feedback disappears. Need a non-colour, non-"stray dot" cue: e.g. accent inset ring/2 px underline/top indicator, filled icon variant (`Fill` vs outline, per `typography-icons.md`), or a pressed plate distinct from hover. Also buttons are 36x36 radius 10 (`:286-290`) vs research 40x40 radius 999 / icon 22 px; increase to 40 px circles or document a compact exception.
- Footer padding 16 px (`:284`) vs spec 8 px; minor. Active row has bar + Now pill + accent duration (`:240-245,267-279`) - good, non-colour redundant cues; no inset accent border, which matches round 9 "dot, check, fill only" though `dialogs-and-queue.md` still asks for an inset border (docs stale; update it).
- Rest rows are filled `var(--elevated)` (`:233`) and carry hairline separators via `::before` (`:235-238`); research queue spec called for transparent rest rows and "no global row dividers" (hairlines are instead drawn between rows here). In the PNG the dividers look tidy, but they contradict the documented row model and add visual noise; decide and update the doc or remove separators.
- Search is included even though to-do line 61 called it optional ("if worth it"); research anatomy includes it, so keep - but `aria-label="Search playqueue"` (`:729`) uses the retired one-word "Playqueue" while placeholder says "Search queue" (`:729`). Use "Search play queue".
- No empty state ("Queue is empty" + "Add videos from Home or the player menu." from `dialogs-and-queue.md` §5.2), no drag/drop/grabbing state, no keyboard reorder, grip is `aria-hidden` with no "Reorder" label (`:737` etc.), rows are `role="option"` but not focusable. Search no-results state missing.
- Row hover/focus: `.qrow` is a div with `role=option`, no tabindex/focus ring; `.qrow.is-active` hover does not separate from non-hover active.

### 2.11 Resume popup (`resume-popup-neutral.html`)

- Visual hierarchy, wording, primary gradient CTA, neutral secondary button, `Esc to dismiss` and modal scrim all match `dialogs-and-queue.md` §3. Good, polished.
- Data contradictions: meta `1 h 52 min` (`:388`) vs total `01:58` (`:395`); elapsed `00:42` (`:394`) vs resume stamp `12:34` (`:436`) vs played width `35.6%` (`:118`, which is ~40 min of a 1 h 52 min film). Pick one set: e.g. elapsed 00:42, total 01:52:10, Continue from 00:42, played 0.6% - or if showing 12:34, elapsed 12:34 and played 11.2%.
- Width 428 / radius 14 (`:166`) vs `dialogs-and-queue.md` CSS recipe 420 / radius 16; close enough visually, but unify modal radii with other dialogs (16). Primary button 46 px matches spec.
- Background player uses the old right cluster without More (`:422-426`) and no control labels/aria (`:384`, `:408-425` are unlabeled divs). Since the popup blurs the background, low impact there, but the source is still a player variant that will drift.
- No reduced-motion or focus trap in mockup; default focus should be Continue in implementation (`dialogs-and-queue.md` §3.2). Esc dismiss hint wording is correct.

### 2.12 Media information v2 (`media-info-v2.html`)

- **Critical tab/content contradiction:** tabs are `General`, `Metadata`, `Codec`, `Statistics` (`:168-173`), but the content simultaneously shows the General panel **and** the Codec and Statistics panels (`:176-207`). There is **no Metadata panel at all**, no tabpanel roles/ids, and the tabs are non-focusable `<span>`s with no JS. In the PNG "General" is underlined yet Codec and Statistics panels are fully visible beside it. Either drop the tabs (single scroll page with General / Codec / Statistics sections, rename tabs to match) or show one tabpanel at a time and design the missing Metadata content.
- Visual polish is otherwise good: 760 px dialog, 28 px header padding, 12 px radius panels, panel heads elevated with hairline, 108 px label column, 30 px rows, ellipsis on long path, neutral Copy details with accent icon. Fits the standalone gradient backdrop correctly (top-light only on backdrop, no dialog gradient; matches "one top-light per scene").
- Header close is 40x40 radius 10 (`:70-74`) vs 32 px in Licences and 28 px in Shortcuts/Customize; `.dialog` border `#33333A` (`:52`) vs `#2A2A2F` in Licences/Customize; `.dialog-foot` border `#33333A` (`:123`) vs `#2A2A2F` lower hairlines. Unify modal chrome.
- No scroll/max-height on `.dialog` (`:50-54`), overflow hidden; at 125-150% scaling or longer path/metadata values the dialog can exceed the window with no scrolling. No empty/unknown metadata state ("Unknown"/"Not available"), no loading state. Copy details has no "Copied" confirmation state.

### 2.13 Audio-only Console, neutral (`audio-only-wide-neutral.html`)

- Strong layout at 1280x720: 64 px opaque top bar, 480 art, 32 gap, 704x484 pane (header 56, 7 visible rows), 124 dock with 24 capsule; matches `audio-only-wide.md` geometry. Typography hierarchy is clear; 14/20 rows, 13 strong timestamps, 18/26 identity, 68 px gradient play; heart correctly absent (`:439-446`).
- **Queue clipping / missing 8th row:** pane header says `8 tracks · 31:12` (`:335`) and the DOM only contains **7** `<li>` rows (`:338-401`); row 8 exists only as an HTML comment at `:402` ("Row 8... scrolls below the fold"). `.pane-body{overflow:hidden}` (`:159`) makes it impossible to scroll to row 8, and the pane has ~32 px of empty dark strip under row 7 in the PNG. Either add row 8 and make the body a real scroll container (overlay scrollbar on hover, per `audio-only-wide.md` §4.6) or change the count to 7 tracks / recalc total.
- **Mock data totals:** 8 listed durations sum to 31:12 correctly, impressively, but track 8 is not in the DOM; elapsed 01:24 / total 03:47 / 37% fill are consistent with each other (`:410-419`). Good.
- **No responsive implementation:** fixed 1280x720; no container queries for Compact (800-959), Expanded (960-1199), XL (>=1600), no overlay sheet, no width-dependent volume rail, no art `min(width, height)`. Research `audio-only-wide.md` §8 defines all of these; the mockup only proves the 1280 Large case.
- **No focus-visible styles anywhere** in the file and no pressed/active states on transport buttons; only 4 hover selectors (back, icon-btn, pill, row). `.t-btn` has no hover or focus; tabs have no hover; sliders have no focus ring; the seek capsule and volume rail are `role=slider` divs with no tabindex/keyboard handling. `.t-btn.sm.on` is accent colour + `i-shuffle-on` shaped icon (non-colour cue exists for shuffle via filled arrows, good).
- `--grad-b` uses `#1C1E22/#101113` instead of approved `#222429/#141519` (see 1.2); `--track #6863AB` old Ion rail on neutral surface (passes contrast but token drift); dead `--hair/#edge/--accent2`.
- Top-bar title/artist duplicated in dock identity is **sanctioned** by `audio-only-wide.md` §5.2 ("promoted to top bar and retained in dock"), so not a bug; just keep it deliberate.
- Design says "Up Next" tab with `Up Next` title case; fine for audio; no empty "Nothing up next" state (when current track is last), no "No lyrics" state, no Lyrics content mock.

### 2.14 Audio-only Spotlight, neutral (`audio-only-spotlight-neutral.html`)

- **Long titles overflow/clip:** `.hero-title h1` is 44/52 600 with `white-space:nowrap` (`:134-137`) inside `.hero-title{height:108px;min-width:0}` (`:133`), and `.hero-artist/.hero-meta` are also nowrap (`:138-146`). Research `audio-only-wide.md` §6.2 says the title **clamps to 2 lines and the panel shrinks 52 px if needed**; current single-line nowrap overflows the 608 px column and can run off the right edge for long titles or Ukrainian. Use `-webkit-line-clamp:2; white-space:normal; overflow-wrap:anywhere` and adapt hero height, with ellipsis for artist/meta.
- **Queue pane only shows 4 of 8 tracks with no scroll:** `.pane-body{overflow:hidden}` (`:237`), `pane-meta` says 8 tracks · 31:12 (`:371`), DOM has 7 rows (`:375` onward) and only 4 fit in the 234 px body; there is no visible scrollbar/fade/scroll cue and no way to see tracks 5-8 (or the non-existent 8th). Implement scrolling with overlay thumb (visible on hover/focus-within) per research §4.6; add the missing 8th row or fix the count.
- Hierarchy is otherwise clean: 576 art, 608 Now column, 274 inset pane match §6.2; `Leave Spotlight` pill active state good (`:312-314`); heart absent; type sizes 44/52, 18/26, 13/18 all match spec; volume left aligned; no focus-visible/pressed styles (same as Console); tabs buttons are native buttons here (good) but no focus style.
- `--grad-b` same unapproved `#1C1E22` recipe as Console; no responsive three-column / XL / fallback-to-Console implementation (fixed 1280x720).

### 2.15 State of older screens (summary; details in §5)

- **Home (`home-ion-clean.html`):** layout still clean, but Ion Prism purple, PlayAria wordmark, wrong "min left" maths (Kyiv 4:12 at 82% says 4 min left; Forest Song 34% says 33 min left; Hutsul 46% says 18 min left), no empty states/grid view/Recent section, and the logo mark dot is at `cx=3` (`:225`) while player/settings use `cx=4.2` (`player-ion-clean.html:188`, `settings3-general.html:194`). That logo mismatch breaks the "locked logo" decision.
- **Home shell divergence:** `menu-list-ion-clean.html` (14:38) is a different Home shell from `home-ion-clean.html` (14:05): 56 px topbar vs 64 px (`menu-list` CSS `.topbar` ~52 vs home:49), wordmark 17/700 `.07em` vs 22/600 `-.018em` (`menu-list:52-56` vs `home:61-65`), Open Folder secondary with inset shadow vs ghost, view toggle has check + accent border vs no check, and menu-list only shows Library (no Continue Watching). Decide which is canonical.
- **Player Clean (`player-ion-clean.html`):** good composition; missing More button; timer 00:42/01:58 vs 1h52; skip glyph hardcodes 10; no `aria-label` on unlabeled controls; no hover/pressed CSS - hover exists only as a static `.is-hover` class in a separate file `player-ion-clean-hover.html:184,397` (and that mockup still has the old `margin-right` volume comment/layout). Bubbly player is consistent with the Clean layout but still misses More.
- **Tracks (`tracks-ion-clean.html`):** same drawer footprint as Play queue but purple surface/selected fill and 56 px header; timer inconsistent; missing More; no hover on non-selected rows, no focus states, no tabindex on rows.
- **Menus:** list menu is missing `Add to video-only playlist` required by to-do line 51 (items at `menu-list-ion-clean.html:447-458`); both menus have no hover/focus states (`menu-list:156-171`, `menu-video:190-202`); video menu purple elevated surface vs neutral queue/resume; timers inconsistent; `PlayAria` still appears.
- **Mini player & PiP:** mini player still Ion Prism background `#070613`; pin is a decorative SVG not a toggle; no `aria-pressed`; 30 px glass buttons and 28 px PiP close are under the 40 px convention; glass blur 20-24 px on small windows is a performance risk for WebView2 per `motion.md`; PiP has no play/pause/hover controls, only close+progress.
- **Old screens left in folder:** `queue-ion-clean.html` (purple, old dots under toggles `:285`), `audio-only.html` (old 520 px centered phone column, obsolete per `audio-only-wide.md` §1), `audio-only-wide.html` / spotlight (Ion Prism + heart buttons at `:440` / `:355` + selected row accent ring `:160` / `:240`), `resume-popup.html`, `media-info-neutral.html`, `media-info-ion-clean.html`, all `settings2-*`, `settings-b-*`, `settings-gradient-*`, `settings-neutral-a/b`, `settings-ion-clean`, mint/violet explorations. They are decoys that contradict the current canon (see §3.A). Archive them.

---

## 3. Button Placement and Interaction Logic Contradictions

### A. Removed/deprecated settings still referenced

| Removed/changed thing | Still present in | Needed action |
| --- | --- | --- |
| Allow volume up to 200% | `settings2-playback.html:270-273` ("Allow up to 200%"), `settings-b-playback.html:680-683` | Behaviour is always on (round 9). Remove legacy files from active design folder. `shortcuts.md` mentions 0-200% volume, which is behaviour, not a setting - fine. |
| Reset speed on a new file | `settings2-playback.html:241-244`; `settings-b-playback.html:672-675` | Removed round 9; always resets/behaves automatically. |
| Ask every time as default | `settings2-playback.html:212` selects Ask first; `settings-ia.md` 4.2 lists Ask as default | **Current canonical is Always resume** (`settings3-playback.html:261`, round 9). Docs `settings-ia.md` are stale; popup only exists for "Ask every time". |
| "Mini player always on top" in Appearance | `settings2-appearance.html:345-348`; `settings-ia.md` lists old label; `settings-richness`/appearance research now move it to General as "Keep mini player on top" | Current `settings3-general.html:295-298` and `settings3-appearance.html` correctly follow new placement; delete/archive old screen. |
| `Opacity and mini player`, `Mini player window`, 50-100% | `settings2-appearance.html:326,337,340,145` | Current `settings3-appearance.html` uses `Opacity`, `Mini player`, min 70/80 correctly (`:482,561,537,564`). |
| "Built with mpv · FFmpeg" on About and "Licences and credits" | `settings2-about.html:211-224`; `settings-b-about` etc. | Current About removed the Built-with row, but still says `mpv, FFmpeg` as the Third-party helper (`settings3-about.html:325`) which contradictated `about-page.md` §5.2 (see §2.7). |
| Separate Language tab/page | `settings-ion-clean.html:316`, `settings-neutral-a.html:387`, `settings-neutral-b.html:356`; old `settings-b-*` include Language cards | Current General folds Language in (`settings3-general.html:250-261`). Archive old shells. |
| "Changes saved automatically" sidebar footer | `settings2-*`, `settings-b-*`, `settings-gradient-*`, `settings-neutral-a/b`, `settings-ion-clean`; in current settings3 only dead `.saved` CSS in `settings3-about.html:99-104`, `controls:99-103`, `customize:99-103`, `licences:99-104`, `shortcuts:99-103` | Round 9: remove and replace with brief `Saved` near page title. No current `Saved` UI exists at all; only dead CSS. Design and implement the brief Saved indicator near H1 (e.g. check + "Saved", 12/16 muted/success, fades after 2 s) on all pages; remove `.saved`. |
| PlayAria placeholder | `home-ion-clean.html:411`, `menu-list-ion-clean.html:334`, `logo-studies.html` (title/text everywhere) | Round 7: stop using PlayAria; neutral `Media Player` until name chosen. About already uses Media Player (`settings3-about.html:294`). |
| Bookmark as default/available before decided | `player-mint.html:189`, `tracks-mint.html:220`, `player-violet.html:476`, `settings3-customize-toolbar.html:720` | Round 3 dropped bookmark from default; round 5 says future optional item. Offering Bookmark in Customize palette when the feature has no design/spec is premature. |
| 1216x688 old settings shell | `settings-b-*`, `settings-gradient-*`, `settings-neutral-a/b`, `settings-ion-clean` (`width:1216px;height:688px`) | Superseded by 720x500 shell (`settings3-*`). |

### B. Playback defaults and copy

- `settings3-playback.html:261` Always resume selected: **correct canonical**. `Ask every time` is the only state that triggers `resume-popup-neutral.html`; `Never` skips. Make sure docs and tests reflect that default; `settings-ia.md` §4.2 is stale.
- Skip step default 10 s (`settings3-playback.html:283`); options `5,10,15,20,30,60,120 s` match `shortcuts.md` §6 and to-do line 86. Good.
- `Quit when the queue ends` default off (`:295`): matches research. Helper "Closes the player after the last item." is ambiguous (after last item *starts* vs *ends*); use "finishes" per `settings-ia.md`.
- Speed and Volume rows removed from Playback (`settings3-playback` only has 3 cards); correct per round 9, but the research report `settings-ia.md` still describes 6 settings; mark superseded.
- Playback helper truncation (`:189`) and inline ragged alignment are visual/logic presentation bugs (see §2.3).

### C. Player right cluster: More button contradictions

- `settings3-controls.html` Default preview includes **Queue, Tracks, Volume | transport | Speed, Snapshot, More, Fullscreen** (`:412-435`, More at `:432`).
- `settings3-customize-toolbar.html` locks **Speed, Snapshot, More, Fullscreen** in the right lane (`:697-700`, preview More at `:677`, palette treats More/Fullscreen locked).
- Toolbar research default is 12 controls including **More**; More is a pinned anchor and overflow target.
- Yet **every player/overlay mockup omits More**:
  - `player-ion-clean.html:404-408`, `player-ion-clean-hover`, `player-ion-bubbly`, `tracks-ion-clean.html:491-497`, `queue-neutral.html:712-716`, `resume-popup-neutral.html:422-426` show only `1×`, camera, fullscreen (and `menu-video-ion-clean.html` / `menu-list` same right cluster).
- Result: Controls/Customize show 4 right-cluster buttons (Speed, Snapshot, More, Fullscreen), but the real Player, Tracks, Queue, Resume and context-menu screens show 3 (Speed, Snapshot, Fullscreen); toolbar spacing and overflow logic cannot be implemented consistently, and `More` actions (Mini player, Picture in picture, Loop, Media information) have no visible entry point even though the context menus include some of them. Fix: add the `More` button to every Player/Tracks/Queue/Resume right cluster (between Snapshot and Fullscreen, per research), or explicitly remove More from Controls/Customize Default and re-plan overflow. Adding More is the documented canon.
- Controls preview helper "Live preview at 1280 px." is not true (scaled 0.705; see §2.4). `Customize` preview "Reference width 1280 px" at scale .897 of 700 px; both say 1280 but are scaled down.

### D. Controls presets vs keyboard shortcuts

- Controls preset row: Default / Minimal / Compact / Custom (`settings3-controls.html:440-445`), only Default previewed; no visual/disabled state for Custom, no indication which preset is editable; `Custom` selectable before any custom layout exists. Research `toolbar-customization.md` §3.4: built-ins Default/Minimal/Compact read-only; Custom is single editable; selecting a built-in is non-destructive; Custom initialised to Default copy. Design disabled/hidden Custom until it differs, or auto-create; show preset definitions in tooltips.
- Controls "Keyboard shortcuts..." button (`:402`) opens the sheet; research `apple-dark-settings.md` endorses moving shortcut reference out of the pane, but `shortcuts.md` §5.3 describes a 14-row reference card inside Controls and an in-player `?` overlay with 16 rows (14 player + `?` + `Ctrl+O`). Current modal is 14 rows and omits `?` and `Ctrl+O`; decide whether this is the Settings reference or the in-player help and include the right row set (ideally both share one component).
- Dynamic Skip step: current sheet hardcodes 10 seconds (`settings3-shortcuts.html:554`) despite the subtitle (`:548`); Controls/Customize/Player/Queue/Resume skip glyphs embed `10` as SVG text (`controls:318-319`, `customize:457-458`, `queue:307-308`, `resume:231-232`, `player:190-191`); skip button `aria-label="Back 10 seconds"` in queue/tracks is also hardcoded (`queue:706,710`, `tracks:...`). All must bind to `skipStepSeconds` per `shortcuts.md` §6. The glyph design must also be tested with 3-digit `120` and both Clean/Bubbly styles at 100-150%; currently 120 will not fit the 7.2 font size within the 24-unit arc.
- Wording: "Jump to 0 to 90% of video" (`shortcuts:568`) vs research "Jump to 0-90% of video" vs to-do line 155 "0 to 90% wording". Pick one in the docs and copy. Also keycap row uses `0 to 9` while action uses "0 to 90% of video"; reads awkwardly.
- Shortcuts capitalization is otherwise correct sentence case, verb-first, no trailing periods (matches `shortcuts.md` §2.4). Old `settings2-controls.html` has noun-phrase labels ("Fullscreen", "Tracks", "Previous / next in queue", "0-9 Jump to 0-90%") - stale, archive.

### E. Queue footer states

- Current footer (`queue-neutral.html:282-298`): 36 px transparent buttons; hover = `#202024` + `#F5F5F7`; active `.is-on` = `#202024` + `#A78BFF`; clear hover = `#FF587A`. Repeat and Shuffle both active in mock (`:766-767`).
- Problems:
  1. Active background equals hover background; the only difference is glyph colour -> **colour-only state** (fails WCAG 1.4.1 and `dialogs-and-queue.md` §7 "no colour-only state").
  2. No active cue survives round 9's removal of the 4 px bottom dot ("stray dots under icons"). Need a different non-colour cue: filled vs outline glyph (already have `i-shuffle-on` style in audio-only), accent inset ring/underline at top edge, or accent-tinted 14% plate that is different from hover plate.
  3. Hover on an active button does nothing visibly, so it feels dead.
  4. 36 px hit target below 40 px canon (`control-buttons.md`); research queue footer is 40x40 circle, 22 px icon.
  5. Clear button is an icon-only "list with x"; no visible label/tooltip. Research allows clear at right with tooltip; add tooltip and focus-visible danger ring (already has focus ring danger at `:298`).
  6. Sort has no active/pressed/disabled state; repeat is single-state icon (no repeat-one distinct icon). Research/typography map includes `repeat` and `repeat-once`; queue supports loop one or all per to-do line 58. Add repeat-one state.
  7. No footer pressed/active states in old `queue-ion-clean` after dots removed? Old has dots; new removed; don't revert to old dots, implement one of the alternatives above.
  8. Empty queue footer should hide or disable transport/footer buttons; no empty state exists.

### F. Audio-only heart removal

- **Done in neutral files:** `audio-only-wide-neutral.html` (no heart markup, utility only volume at `:439-446`) and `audio-only-spotlight-neutral.html` (no heart; topbar Spotlight/More only). `audio-only.html` old narrow also has no heart but is superseded.
- **Not done in old Ion files:** `audio-only-wide.html:295,440` (`icon-btn fav` / `i-heart`, `aria-pressed="true"`) and `audio-only-spotlight.html:289,355` still show a filled heart favourite button and `--accent` styling. Research `audio-only-wide.md` §4.4 and §8.2 still explicitly specify favorite/heart; those docs are stale relative to Richard's round 9 "remove heart button". Archive/update the old files and add a superseded note to the doc so implementers don't ship the heart.
- Favorites still exists as a context-menu item in `menu-list-ion-clean.html:451` ("Add to favorites" heart icon accent2); removing heart from audio-only is separate from library favorites, but check product consistency: if favorites is still a Home concept, okay; if not, also remove menu item.

### G. Mini player "on top" location

- **Current correct parts:** General > Window and tray has `Keep mini player on top` switch default On with helper "The mini player stays above other windows, even when you switch apps." (`settings3-general.html:295-298`), exactly matching `appearance-page.md` §5. Appearance correctly has only Theme + Opacity (`settings3-appearance.html:390-571`), no always-on-top row. Good.
- **Stale parts:** `settings2-appearance.html:345-348` still has `Mini player always on top` in Appearance (wrong location/label); `settings-ia.md` 4.4 lists old row; `settings-ion-clean` etc. In docs, `appearance-page.md` §7.1 still mentions footer `Changes saved automatically` (removed round 9; update).
- **Mini-player pin is not a control:** `mini-player.html:294-296` renders `<div class="title-wrap"><svg class="ic"><use href="#i-pin"/></svg><span class="title">...` - the pin is a static decorative icon, not a button. Research requires it to be the direct toggle for `keepMiniPlayerOnTop`, with pressed state and tooltip `Keep on top` (`appearance-page.md` §2/§4.2/§5). Currently no pressed/unpressed visual, no tooltip, no mirroring of the General switch. Make it a 40x40 (or 32px) button with `aria-pressed` and filled/accent state when on, muted outline when off, tooltip "Keep on top".
- **Mini-player itself still Ion Prism:** `mini-player.html:8-9` sets `--bg:#070613`, `--surface:#111026`; the whole window background is purple-tinted. Under a neutral surface system it should use Neutral B/host theme; in any case appearance preview `pv-mini` (`settings3-appearance.html:308-330`) shows a navy `#1C1B3C` mini that doesn't match `mini-player.html`'s `#070613` either. Pick one real token source and make the preview use it.
- Appearance preview mini player omits pin/close/seek capsule and uses only play dot; harmless as a micro-preview, but it should at least show the pin if it's teaching what the mini player is, and use the selected theme's surface.
- PiP is separate and "has its own OS-level behaviour and is not tied to this switch" per `settings-ia.md`; no Settings switch for PiP - good.

### H. Selected / focus / hover / pressed / disabled / empty states

**Hover coverage is severely uneven:**

| File | Hover rules present | Missing |
| --- | --- | --- |
| `settings3-general.html` | only `.close:hover` (`:76`) | nav items, select, segmented buttons, switches, rows |
| `settings3-playback.html` | only `.close:hover` | nav, radio rows, segmented buttons, switch |
| `settings3-appearance.html` | only `.close:hover` | theme tiles, sliders (thumb/value), nav, close is only hover |
| `settings3-controls.html` | `.btn.sec`? actually `.close:hover` only + link none; `.btn.sec` has no hover rule | keyboard button, preset segments, tiles, customize button |
| `settings3-about.html` | close, primary, soft buttons (`:225-245`) | licence links? `.act` only in licences; nav |
| `settings3-licences.html` | close, soft buttons, `.act:hover`, close-btn hover (`:256,289,308`) | nav (inert anyway) |
| `settings3-shortcuts.html` | only `.close:hover` (shell); sheet close has no hover | sheet close, nav behind inert missing |
| `settings3-customize-toolbar.html` | only `.close:hover`; chips have no hover | dialog close, chips, palette chips, buttons (d-none), nav behind |
| `queue-neutral.html` | qsearch focus, drawer close hover, rows hover, grip hover, footer hover, clear hover | player `.bare-btn` controls have no hover plate, no `:active` scale; `.qrow:focus-visible` missing |
| `resume-popup-neutral.html` | primary hover/active, secondary hover/active/focus | player controls behind no hover/ARIA; Esc hint no focus |
| `media-info-v2.html` | close, tabs, copy button hover; focus-visible on those | fine for tabs; tab click logic missing |
| `audio-only-wide-neutral.html` / spotlight | back, icon-btn, pill-btn, rows hover | all `.t-btn`, tabs, `.play` hover/pressed, slider focus; **zero focus-visible in whole file** |
| `player-ion-clean.html` | none (`:hover` count 0); only focus-visible | every control, play hover/press; separate `player-ion-clean-hover.html` uses static `.is-hover` (`:184,397`) not CSS |
| `player-ion-bubbly.html` | none | same |
| `tracks-ion-clean.html` | drawer close, loadbtn, stepper btn | non-selected rows, tabs, row hover, player controls |
| `menu-list-ion-clean.html` / `menu-video-ion-clean.html` | none on `.ctx-item` | every menu item hover/focus/disabled |
| `mini-player.html` | none | pin, close, transport, dock controls |
| `pip.html` | none | corner close |

**Focus coverage:**

- Settings global `:focus-visible{outline:2px solid var(--accent);outline-offset:2px}` exists in shell CSS (`settings3-general.html:40` and copies), but most interactive elements are **not focusable**: only Language select (`general:257`), Appearance sliders (`:537,564`), Controls/Customize tiles (`controls:458,478`, `customize:597,617`), Shortcuts none? buttons `Keyboard shortcuts` and sheet close are native `<button>`; radio rows, all switches, General segmented buttons, Playback radios/segments have no `tabindex` (see 2.2/2.3). Real `<button>`/`<input>` controls plus roving tabindex in radio groups are required.
- Audio-only wide/spotlight: **no `:focus-visible` at all**; seek/volume sliders are divs without tabindex/keyboard; rows are `<li>` not focusable. Add 2 px accent ring + 2 px offset on every interactive element and keyboard handlers for sliders (Arrow/Home/End/Page).
- Queue: `.bare-btn:focus-visible` exists (`:84`) but rows/options, search clear, grip/reorder have no focus path. Player controls are `div role=button` without tabindex in queue/tracks/menus (`queue:673`, `tracks:...`); convert to native buttons.
- Modals: licences sets background `inert` (`:332,338`) but shortcuts and customize do **not**; no dialog has focus trap, no `aria-modal` focus containment, no explicit initial focus. Resume research requires Continue focused; none marked `autofocus`/`tabindex`.
- Menus: `role="menu"`/`menuitem` on divs, no tabindex/arrow-key handling; `.ctx-item` no hover/focus; current open row has no focus-visible ring.

**Pressed/active states:** only `settings3-about` primary/soft (`:229,245`), `resume-popup-neutral` buttons (`:202,212`), `home-ion-clean` button/card transitions (`:102`), queue no active scale, audio-only none. Control-buttons research requires hover 10% plate `140 ms`, pressed 20% + `scale(.94)`, play `.96`, toggles accent glyph + dot/plate, focus ring white+black halo over video. None of the player mockups implement pressed/active or transitions except home.

**Selected/borders:**
- Settings selected states are mostly right after round 9: solid accent radio/check/switch, elevated rows, no purple borders. Exceptions: Controls selected tile dark border `#33333A` (`controls:254`), Shortcuts/Customize old bg Controls page still purple accent border (`shortcuts:252`, `customize:249`), Controls open button purple border `#A78BFF / .60` + `#1D1B26` bg (`shortcuts:241`), queue/footer old active dots, Home hover accent border (`home:139`), menu/open row selected hover fill (`menu-list:121,154`), Tracks selected purple fill (`tracks:230`), old audio selected accent ring (`audio-only-wide.html:160`, `spotlight.html:240`), queue research spec inset accent border still in docs though round 9 removed borders (update `dialogs-and-queue.md` to "bar + pill + accent duration only" or restore the border consistently outside Settings).
- Dialog borders: `resume` `#2A2A2F` radius 14; media-info `#33333A` radius 16; licences `#2A2A2F` radius 16; customize/shortcuts `#2A2A2F` radius 16/14. Unify.

**Disabled states:** **none anywhere in the repo** (no `:disabled`, `aria-disabled`, or reduced-opacity state in any HTML; grep found 0). Missing states that will be needed: Settings buttons while applying (rare, since instant), About "Checking..." disabled + downloading, Customize Reset disabled when preset is Default / Custom equals Default, lane cap 6 per cluster invalid drop/disabled, submit controls while offline, first-item Previous disabled, single-item queue Previous/Next disabled, no-subtitle Tracks "Off" still available, empty queue Clear/Sort disabled, mini-player opacity rows disabled when Windows transparency is off (`appearance-page.md` §7.6), Home Clear disabled when no Continue Watching. Define disabled token `muted at 45%` (or 38% per control-buttons) and no hover.

**Empty states:** **none designed anywhere.** Missing from research: Queue empty ("Queue is empty" / "Add videos from Home or the player menu.", `dialogs-and-queue.md` §5.2); Audio-only Up Next "Nothing up next" + "Add tracks from your library to keep listening." + "Open library" and Lyrics "No lyrics for this track" + "Lyrics aren't available for this track." (`audio-only-wide.md` §4.6-4.7); Home no Continue Watching and empty Library/search; Tracks no subtitles/audio tracks ("No subtitles found", "Load subtitle" still available); Media info unknown metadata values; Licences? no; Search no results in queue. These are not polish; they are necessary states.

**Motion/accessibility preferences:** only `home-ion-clean.html:215-218` has `prefers-reduced-motion`, and only `player-ion-bubbly.html`/`player-violet.html` have `prefers-reduced-transparency` for the glass band. No `forced-colors`, `prefers-contrast`, reduced-transparency fallbacks in Settings/Audio-only/Queue, no motion tokens/durations on transitions (only home has 140/160 ms ease-out; everything else static). `motion.md` wants 120-240 ms transitions, no `transition: all`, reduced-motion support and no blur on non-video surfaces. Mini-player uses 20-24 px backdrop blur on whole dock; test WebView2 cost or gate it behind non-video static fallback.

### I. Responsive sizing

- **All** HTML files are fixed `1280 x 720` with `overflow:hidden` on `html,body` and `.win`/`.screen`; no CSS media queries except none for layout (only Home reduced-motion). They are presentation mockups, but the requested responsive behavior is not designed or implemented in source:
  - **Settings:** fixed 720x500 shell, fixed pane `overflow:hidden`; no width < 1160 / 1-column collapse, no vertical scrolling when content exceeds viewport (`apple-dark-settings.md` §0.2/§4.1, `settings-ia.md` §3.1). Long Ukrainian helpers + 125-150% scaling will clip.
  - **Audio-only:** requires Console Compact 800-959 (overlay sheet), Expanded 960-1199, Large 1200-1599, XL >=1600 (three-pane), Spotlight alternate at >=1200 with fallback to Console, height-driven art/pane sizing (`audio-only-wide.md` §8). None of that exists: both neutral files hard-code 1280 geometry. Spotlight title cannot wrap; queue pane cannot scroll.
  - **Player / Tracks / Queue:** fixed drawer width 590 px, fixed overlay paddings 24 px, volume slider fixed 84 px, right cluster fixed 3 buttons; no narrower-width overflow into More, no volume rail 96→80→72 px rules (`toolbar-customization.md` §4). Controls slot budget says Default fits down to 800 px with More; our mockups don't prove any width other than 1280. 
  - **Customize/Toolbar:** fixed 672 px dialog and fixed lanes; localization overflows; live preview scaled transforms rather than responsive width.
  - **Home:** fixed 4x280 px cards + 4 group rows at 1280; at narrow widths no wrap/scroll rules; grid view undesigned; context menu absolute left 940/top 230 (`menu-list:445`) and video menu left 980/top 92 (`menu-video` ~:440) are hardcoded positions with no viewport clamping (real menu must flip inside window).
  - **Modal max heights:** licences/media info/customize fixed heights with overflow only inside licences body; at 125% scaling or 800x500 window, 760px media-info dialog + fonts can overflow and there is no max-height/scroll.
  - Touch/high-DPI: fixed px only; 125/150/200% testing needed per `typography-icons.md` §2; lines with fixed px heights and nowrap are fragile.

### J. Other interaction contradictions

- **Queue search "if worth it":** designed and visible, but no no-results state and `aria-label` uses "playqueue"; decide yes and finish states.
- **Toolbar palette vs More:** Customize lets users pin Mini player, PiP, Loop, Media information to the bar while they are also inside More by default (research allows this optional pinning); but More itself is missing from Player screens, so those actions are currently unreachable except via context menus.
- **Context menus:** list menu lacks "Add to video-only playlist" (to-do line 51) and `mark as seen/unseen` only offers one action without state model (depends on item's seen status). Video menu has "Loop" checked and copy/save frame, mini player, PiP, media info - good. Neither menu defines hover/focus/disabled (e.g. "Mini player" disabled while in mini mode, "Open containing folder" for removed file).
- **Resume popup dismissal:** research says scrim click dismisses if implemented; mockup has static scrim with no dismiss affordance described; Esc hint only. Fine to state "Esc or click outside" in implementation; add pointer/role note.
- **Playback Continue playback options vs popup:** if user chooses "Always resume", popup should never show (by design); if "Ask every time", popup shows on reopening saved file; mock data should reflect one state consistently. Ensure Home "Continue Watching" cards open into this rule.

---

## 4. Copy and Terminology Inconsistencies

### 4.1 Terms

| Concept | Variants found | Canonical recommendation |
| --- | --- | --- |
| App name placeholder | `Media Player` (Settings3 About, UI docs) vs `PlayAria` (`home-ion-clean.html:411` wordmark, `menu-list-ion-clean.html:334`, `logo-studies.html` title/h1/cards), page titles still "PlayAria — Logo Studies" | `Media Player` everywhere until name chosen; archive `logo-studies.html` or strip the word PlayAria to `Media Player` studies. Remove PlayAria from page titles too. |
| Queue panel | `Play queue` (queue drawer h2 `:724`), `Playqueue` (aria-labels `aria-label="Playqueue"` `queue-neutral.html:698`, `tracks:478?`; `aria-label="Search playqueue"` `queue-neutral:729`; aria-label Close playqueue `:731`; comments), `Queue` (old `audio-only.html` button), `Up Next` (audio-only pane tab) | Visible: `Play queue` (two words). ARIA: `Play queue`, `Search play queue`, `Close play queue`, `Show play queue`. Audio-only pane can stay `Up Next` as the queue tab. Never `Playqueue` in user-facing/ARIA strings. |
| Mini player | `Mini player` (new neutral; context menu), `Mini player window` (old `settings2-appearance:337`), `MiniPlayer`/`Miniplayer` only in research debate, `Mini player always on top` (old), `Keep mini player on top` (current General) | `Mini player` noun; `Keep mini player on top` setting; `Keep on top` pin tooltip (`appearance-page.md` §2). Old strings only in archived files. |
| Picture in picture | `Picture in picture` (`customize:722`, `menu-video:450`), `Picture-in-picture` in prose docs | UI sentence case no hyphens: `Picture in picture`. |
| Opacity helpers | Current: "How see-through the control band is..." / "How see-through the whole mini player is..." (`appearance:540,567`) vs research exact: "...over video..." / "...including controls..." | Use exact approved strings from `appearance-page.md`: `How see-through the control band is over video. Stops at 80% so text stays readable.` / `How see-through the whole mini player is, including controls. Stops at 70% so text stays readable.` |
| Control style | "Bare icons or frosted plates." (`controls:454`), tile desc "Bare white glyphs" (`:473`), "Frosted circle plates" (`:493`); research "Bare white glyphs, soft plate on hover." / "A frosted circle behind every transport glyph." | Use research descriptions or close natural variants; "frosted circle plates" is awkward jargon. The section helper could say "Clean or Bubbly." (avoid "plates"). |
| Licences | British `Licences`/`Licence` consistently in Settings3; `Licences and credits` only old settings2; `Open source licences` old; `View licence` vs `View licences` intentional singular/plural; `GPL-3.0-or-later` consistent | Keep British spelling `Licences`; About card rows per `about-page.md`: `Media Player licence`, `Third-party licences`, helper `Open-source components included with Media Player.` (remove `mpv, FFmpeg` from About). `Source code` link. |
| Skip distance | `Skip step` (Playback, shortcuts docs) vs `Jump distance` (old `settings-ia`); labels `5 s`..`120 s` vs prose "10 seconds" | `Skip step` label; compact segments with space (`10 s`); all prose/tooltips read `{step} seconds` (dynamic). Keep unit "seconds" for 60/120 too (do not switch to "1 minute"). |
| Playback speed | `1×` in player/queue/controls/old settings2 (`settings2-playback.html` aria label `Reset speed to 1×`), research prose `1x`, `1×`; no inconsistency in visible UI | Keep `1×` multiplication sign. |
| Audio only | `Audio Only` in page titles vs UI no label; `Up Next`, `Lyrics` | `Audio only` in prose/title (sentence case), `Up Next` tab okay but research sometimes "Up next"; pick `Up next` per sentence case? Audio tab is title named `Up Next` in screenshot; no user requirement; minor. |
| Tracks labels | Column `Subtitle` (singular) vs `Subtitles` in metadata, research `Subtitles`; `Delay` `0.0 s`; `Load subtitle`; `Off (audio only) Background playback` | Keep `Subtitle` column label if matching design canon, but ensure `Video`/`Audio`/`Subtitle` parallel nouns; `Load subtitle...` is an action opening a file picker, add ellipsis if so. |
| Trim/zero/English/Ukrainian | File name test data English, subtitle Ukrainian `Ліс прокидається ще до сходу сонця.` (correct Ukrainian), `Українська` track names; `Made in Ukraine` English in sidebar foot (per MarkIt) | Fine; in real localization the footer `Made in Ukraine` likely stays or is localized per MarkIt; not an inconsistency now. |

### 4.2 Punctuation and formatting

- **Ellipsis:** actions that open a dialog use three ASCII periods `...`: `Keyboard shortcuts...` (`settings3-controls.html:402`), `Customize toolbar...` (`:448`, `:587`). Elsewhere the only `…` is in `tracks-mint.html`; docs use `…`/three dots inconsistently. Pick the typographic ellipsis `…` (U+2026) in UI copy: `Keyboard shortcuts…`, `Customize toolbar…`. Title of dialog itself has no ellipsis (`Customize toolbar`, `Keyboard shortcuts`) - correct.
- **Middle dot `·`** is the uniform separator in visible metadata: `2024 · 1 h 52 min · 1080p · MKV`, `AAC · 5.1 · Default`, `8 tracks · 31:12`, `Alpha 1 · build 2026.12.19`. Good. Keep spaces around it. Queue subtitle uses comma `4 items, 1 h 38 min` (`queue-neutral:725`) while audio uses `8 tracks · 31:12`; choose one separator for count+total (`4 items · 3 h 43 min` matches audio) or comma consistently.
- **Em dash `—`:** no visible em dash was found in latest user-facing strings; em dashes only appear in `<title>`/comments of old files (`Player — Ion Prism — Style 2 Clean`, etc.) and in research prose. Keep them out of visible UI; do not introduce `—` as a separator where `·` is the system. Old settings docs use em dash in prose only. No violation in latest screens; note that page titles mix `—` (player/old) and `·` (settings3 `Settings · General`); page titles are not visible UI but unify if touched.
- **Range wording:** `0 to 90%` (`shortcuts:568`) vs docs `0-90%`; hyphen vs en dash: `0-90%` in research; use en dash `0–90%` if a range, or words "0 to 90%" (Richard's note) - one choice everywhere. Current keycap `0 to 9` plus action `0 to 90%` is wordy; consider `0`…`9` with action "Jump to 0–90% of the video". 
- **Trailing periods:** helper sentences end with periods (good), labels/buttons/status line/tabs/tooltips do not (good). `Live preview at 1280 px.` and `Reference width 1280 px` - one has period, one not; these are helpers/labels respectively. In Customize, `.pv-title` `Live preview` is a label (no period) and `.pv-ref` `Reference width 1280 px` label; consistent enough. `Media Player uses open-source software. Licence texts and source links are included below.` two sentences, fine.
- **Spaces around numbers/units:** `1280 px` has space; `13 px` prose; in UI `1 h 52 min`, `4.28 GB`, `5.84 Mbps`, `0.0 s`, `10 s` use spaces (SI style). Consistent. `1080p`, `H.264` no space, correct. `1920 × 1080` uses proper multiplication sign; `1×` proper. Good. `1 h 38 min` wrong value, not punctuation.
- **Thousands/decimal:** `4.28 GB` dot decimal, English UI fine.
- **Quotes/apostrophes:** none in latest copy except research; no issue. Use typographic apostrophe `’` if "Couldn't check for updates" added per research, not ASCII `'`; same for Ukrainian apostrophe. Not present yet.
- **Button labels:** `Start from beginning` matches research; `Continue` matches; `Check for updates`; `View licence` / `View licences`; `Close` in Licences vs `Esc to close` hint vs `Esc to dismiss` in Resume. Keep context-specific hints as research prescribes (`Esc to dismiss` resume; `Esc to close` licences/media-info) but be deliberate; no `Close` text button in Resume (matches research). `Reset to Default` in Customize must match research confirmation wording exactly when added.
- **Status/copy drift from research exact strings:**
  - General: "Where new files start playing." vs `Where the next file you open starts playing.`; "Keeps playback running in the tray; quit from the tray icon." vs `The close button keeps playback running in the tray; quit from the tray icon.`; "Reopens at the same size and in the same place." vs `Reopens at the same size and on the same screen.` (`settings3-general.html:266,282,289`).
  - Playback: "Starts from..." / "Offers to resume..." / "Starts every file..." vs imperative `Start from...` / `Offer to resume...` / `Start every file...` (`settings3-playback.html:264,269,274`; `settings-ia.md` 4.2); "Closes the player after the last item." misses "finishes" (`:294`).
  - Appearance helpers missing phrases (`:540,567`, see 4.1).
  - About: `Media Player` row title -> `Media Player licence`; helper `mpv, FFmpeg` -> `Open-source components included with Media Player.` (`settings3-about.html:318-325`). The motto/credits rule: `Made in Ukraine` footer correct.
  - Licences dialog subtitle: "Media Player uses open-source software. Licence texts and source links are included below." vs research suggests concise structure; okay wording, but "included below" is only true after scrolling; consider "Licence texts and source links." or make scroll obvious. `FFmpeg` role "Media framework for decoding audio and video formats." vs research `Decodes audio and video formats for playback and media tools; reads technical details from media files.` (file also covers FFprobe role). Minor.
  - Shortcuts: `Jump to 0 to 90% of video`; `Skip back or forward 10 seconds` hardcoded; `Esc Exit fullscreen or close panel` vs old `Leave fullscreen or close panel`; research exact recommended `Exit fullscreen or close panel` for Esc? shortcuts.md 5.1 uses `Esc` "Exit fullscreen or close panel" in current HTML line 564, matches; good.
  - Queue: `Search queue` placeholder but aria-label `Search playqueue`; `Playqueue` in aria labels (`:698,699,731`). Fix.
  - Tracks: `Playqueue` aria-label on queue button (`tracks-ion-clean` markup around controls); title `Autumn in the Carpathians.mkv` vs Home/Queue `Autumn in the Carpathians` okay.
  - Player meta `1 h 52 min` vs total `01:58`; not terminology but the most visible data inconsistency.
- **Capitalization:** sentence case is mostly followed (General, Playback, Appearance, About, Opacity, Theme, Control style, Toolbar, Preset, Control style labels). Exceptions: `Up Next` (title case tab in audio-only) and `Made in Ukraine` proper phrase, `Ion Prism`/theme names proper, `Default/Custom` preset names capitalized (brand-like slots, acceptable). `Picture in picture` sentence case good. `Open-source` hyphenation in research; current UI doesn't have it except subtitle "open-source software" (`licences:406`) correct. `Media Player` proper name. Good.

---

## 5. Screen-by-Screen Checklist (with Severity and Exact Fixes)

Severity: **Critical** = contradicts core interaction/decision or makes content unusable; **Major** = visible inconsistency/accessibility failure or broken state; **Minor** = polish/token/copy tightening.

### 5.1 Latest Settings screens (canonical)

#### General (`docs/designs/src/settings3-general.html`)

| Severity | Finding | Fix |
| --- | --- | --- |
| Major | Four different shell variants; General is 36 px gradient segment (`:140-155`) while Controls/About use 32 px solid (`controls:137-152`, `about:132-162`) | Extract one `settings-shell.css`; unify segment height/font/selected style across all 8 pages (recommend 36 px + consistent gradient or solid; round 9 wants gradient for selected segment). |
| Major | Language displays `English · English` (`:257-259`) | Hide duplicate second label for English; show `Українська · Ukrainian` for Ukrainian; update aria-label. |
| Major | Controls (`:238`) and About (`:240`) are non-clickable `<div class="ni">`; navigation dead on this page | Use real `<a href="settings3-controls.html">` and `settings3-about.html` on every sidebar; add active state. |
| Major | Helper text clipped/truncated under localization; helpers `white-space:nowrap` (`:185`) in 496 px column; fixed 720x500 pane `overflow:hidden` (`:109`) | Allow helper wrap; set `.pane{overflow-y:auto}` and let content determine height/scroll; test Ukrainian and 150%. |
| Major | Switches/segments not keyboard focusable (no `tabindex`, `:268-270,284,291,298`); no hover states | Use `<button>`/native inputs or add roving tabindex + key handlers; add hover/active/focus/disabled rules. |
| Major | Applies immediately. helper but language select is a static div with no menu/open state designed | Add open dropdown/popover state per `settings-ia.md` §4.1.1 (search, two options with flags, check, keyboard), or note as prototype-only. |
| Minor | Helper copy drift (`:266,282,289`) vs `settings-ia.md` | Update to exact approved strings or update research with final copy. |
| Minor | Active nav keeps weight 500 and adds trailing check (`:94-97,236`) | Make active label 600 and drop trailing check per Apple compact rule. |
| Minor | H1 margin-bottom 12 px vs 14 px (`:113`) | Set 14 px. |

#### Playback (`settings3-playback.html`)

| Severity | Finding | Fix |
| --- | --- | --- |
| Major | Inline helpers start at ragged positions and are ellipsized (`:182-189`), hiding help text on longer locales | Two-line radio rows (title above helper) or fixed helper column with wrapping; remove `text-overflow:ellipsis` on help. |
| Major | No keyboard focus on any radios/segments/switches (`:261-288`), no hover | Add tabindex/real inputs + hover/focus rings; roving arrow keys in radiogroups. |
| Major | Fixed 500 px window leaves ~90 px empty below content; contradicts "size to content per page" | Either size window per page (Apple fixed shell allows whitespace, so keep fixed and document) - if keeping fixed, mark round 8 "size to content" decision as superseded by `apple-dark-settings.md`; do not shrink content artificially. |
| Minor | Defaults/labels correct (`Always resume`, `10 s`, Quit off); copy not imperative/exact (`:264,269,274,294`) | Align with `settings-ia.md` or update doc with final copy; change "last item." to "last item finishes." |
| Minor | No helper under Skip step ("How far the skip buttons jump") per research 4.2 | Either add helper or mark helper intentionally omitted in compact layout. |
| Minor | Segmented options 7 across 496-col card with nowrap at 12/16 (`:148-149`); 125% scaling risk | Add padding/min-width tolerance or allow slightly wider card row; test 125-150%. |

#### Controls (`settings3-controls.html`)

| Severity | Finding | Fix |
| --- | --- | --- |
| Critical | Player/Tracks/Queue/Resume can't agree on `More`; Controls preview shows More at `:432` and Customize locks it, but actual player screens lack it (see §3.C) | Add More to every right cluster or remove from Controls/Customize; document. |
| Major | Old shell variant: 32 px / 12 px solid selected preset (`:137-152`) vs General 36 px/13 px gradient | Unify shell. |
| Major | Tile footer overlay is cramped/small (`:289-298`: 40 px, 13/17 + 12/15, gradient over scene) - Richard round 10 flag | Make footer solid `surface/elevated`, 48-52 px tall below preview; name 13-14 px, desc 12/16; increase tile height; align with Appearance tiles. |
| Major | Live preview claim false: `.pbar` scaled 0.705 (`:197`), stage purple `#1B1932` (`:183`), only bar crop, no seek/time | Either render real 1:1 bar or relabel as scaled preview; use neutral stage/sample still; remove purple tint. |
| Major | Selected tile has extra border `#33333A` (`:254`) while Appearance selected tile has none; round 9 says borderless selected (check/fill only) | Remove border change on `.tile.sel`; use elevated + fill/check only. |
| Major | No hover/focus for preset segments or tiles? tiles have tabindex but no hover; buttons have no hover; ccard focal rows not focusable? (`preset-row` spans tabindex 0 on selected only) | Add hover/active/focus to tiles, segments, buttons; roving tabindex for radio groups. |
| Major | `Custom` preset selectable before existing; no disabled state; no explanation which preset edit affects | Define Custom auto-init/disabled state and helper. |
| Minor | `12.5px` font (`:235`), 7 px / 9 px spacings (`:174,230,239`), helper copy "Live preview at 1280 px." / "Bare icons or frosted plates." (`:409,454`), tile descriptions (`:473,493`) | Use 13/18, 8 px rhythm, approved copy; fix ellipsis punctuation to `…` (`:402,448`). |

#### Appearance (`settings3-appearance.html`)

| Severity | Finding | Fix |
| --- | --- | --- |
| Major | Display values 18/24 600 still too loud (`:263-267`) | Reduce to 15/20 600 (or 14/20) tabular, `min-width:48px`; update research/feedback record (26/32 spec superseded). |
| Major | Theme tiles too small: 53 px preview / 33 px footer (`:194,237`), descriptor 10.5/13 (`:246`), name 13/16 (`:241-244`); clip risk with `overflow:hidden` (`:186`) and no ellipsis | Increase preview to ~72-84 px and footer to 48-52 px, descriptor 12/16, name 13/18, gap 8-10; or switch 2x2; allow text wrap/ellipsis; test 125%. |
| Major | Helper strings not exact (`:540,567`) and fixed `height:32px` (`:275`) clips 3rd line | Use exact research strings; let row/helper height be auto or min-height; allow pane scroll. |
| Major | Slider geometry/hit area below Appearance spec: 24 px hit row, 4 px rail, 14 px thumb (`:268-273`), no ring/glow; contradictory fill spec across docs | Use 28 px hit row, 6 px rail, 18 px thumb, 3 px surface ring + approved glow; lock fill to neutral `#F5F5F7` (4.87:1) and update docs. |
| Major | Mini preview hardcoded purple/navy (`:311`) instead of selected-theme tokens/neutral desktop (`:302`), omits pin/close, uses dots instead of time (`:297-299`), band 26 px not 32 px (`:281`) | Make preview respond to selected theme tokens; use neutral desktop or `--grad-b` token; show real mini layout and elapsed/total stubs. |
| Major | Theme selection doesn't update previews (static JS `:576-619`); no live apply demo | Implement JS binding just like sliders: read tile `data-theme`/CSS vars and repaint previews; maintain selected state. |
| Major | No hover/focus-visible on theme tiles? (focus comes from global but tiles only tabindex selected; no hover rule) | Add hover elevation/border + roving arrow keys. |
| Minor | No disabled state for OS "Transparency effects off" spec (`appearance-page.md` §7.6) | Design disabled state for both rows with helper replacement and 100%. |
| Minor | `.op-val`/`.op-row` fixed heights + pane overflow hidden | Make rows flexible/min-height and pane scrollable. |

#### About (`settings3-about.html`)

| Severity | Finding | Fix |
| --- | --- | --- |
| Major | About card copy conflicts research: `Media Player` title (`:318`), `mpv, FFmpeg` helper (`:325`) on About surface | Change to `Media Player licence` and `Open-source components included with Media Player.`; keep mpv/FFmpeg only inside Licences dialog. |
| Major | Only "Up to date" state exists (`:299-310`); no checking/available/downloading/error/disabled states required by `about-page.md` §5.2 | Design/implement all states (spinner, disabled button, `Install update`, `Downloading: 42%`, `Try again`, error copy). |
| Major | Non-clickable Controls nav (`:278`) and dead `.saved` CSS (`:99-104`) | Fix nav links; delete `.saved` block. |
| Major | Old shell variant (32 px solid segments vs General 36 gradient; 36 primary / 32 soft vs `about-page.md` 40/36 conflict) | Unify shell; pick button scale (36/32 Apple compact is fine; update about-page.md). |
| Minor | App name 19/24 700 (`:198-200`) below spec 22/28 | Raise to 22/28 700; adjust padding if needed. |
| Minor | Version line 12 px vs spec 13 px (`:202-205`); icon 18 vs 17 (`:213`) | Match typography scale 13/18. |
| Minor | Close/soft hover border hardcoded `#8A8896` (`:244`) instead of token | Tokenise `--edge-control-hover`. |

#### Licences (`settings3-licences.html`)

| Severity | Finding | Fix |
| --- | --- | --- |
| Major | Sidebar footer "Made in Ukraine" peeks below dialog bottom (dialog 452 px centered in 500 px shell, `:236-238` vs footer at bottom of `.side` `:105-108`) | In mock/real window center modal in full window or cover shell completely; at minimum hide sidebar foot while modal open / increase scrim or dialog placement so no text pokes below. |
| Major | Hidden rows below fold with invisible scrollbar (`overflow-y:scroll` `:259`, thumb `#45454E` `:264` = 1.87:1) | Raise thumb contrast (e.g. `#5C5C68` >=3:1 on `#18181B`), show gutter/scroll hint; ensure user sees Inter/Phosphor rows. |
| Major | Modal title/close scale inconsistent with Shortcuts/Customize/Media info (18/24, 80 px header, 32 px close here; 15/20, 28 px close there; 40 px close media-info) | Adopt one modal header spec: 18/24 title, 72-80 px header, 32-36 px close with unified hover/focus; unify radius 16 and border `#2A2A2F`. |
| Major | `.act` links only 20 px tall (`:283-289`) below 24 px target min; hover colour raw `#BBA5FF` | Make links 32 px rows or larger hit boxes; tokenise `--accent-hover`. |
| Major | Licences content incomplete per `about-page.md`: no FFprobe row, no crate/framework notices row, no copyright holder lines, Inter/Phosphor lack Source code; subtitle promises "included below" while hidden | Add missing rows/sections and holders, or explicitly narrow shipped scope; fix subtitle. |
| Major | Copy "included below" + kbd border low contrast `#35353C` (`:298`) + close 32 vs spec 36 | Tokenise/tune kbd border, align button heights to chosen modal scale. |
| Minor | Hardcoded hex `#2A2A2F`, `#18181B`, `#0F0F11`, `#27272C`, `#8A8896`, `#45454E`, `#35353C`, `#BBA5FF` (`:232-308`) | Replace with shared tokens. |

#### Keyboard shortcuts (`settings3-shortcuts.html`)

| Severity | Finding | Fix |
| --- | --- | --- |
| Critical | Hardcoded `Skip back or forward 10 seconds` (`:554`) while subtitle says follows Skip step (`:548`); all skip glyphs hardcode `10` | Bind row text to dynamic `{step}` template; generate skip glyph numeral from same state; test 120 and 100-150%. |
| Major | Stale old Controls page behind scrim: accent selected border (`:251-254`), 72 px tile (`:255`), 36 px solid footer (`:287-293`), 32 px shell (`:137-151`) | Refresh embedded page markup/CSS to current Controls (`settings3-controls.html`) or make modal a shared overlay component; update PNG. |
| Major | No `inert` on background shell (`:415-433`) unlike Licences; close button no hover; no focus trap | Add `inert` to `.tbar`/`.wbody`, focus trap, initial focus close or first control; add close hover. |
| Major | Missing `?` and `Ctrl+O` rows if this is the in-player help overlay (only 14 rows, `:552-568`); clarify scope | Add the two general rows (16 total) or separate Settings reference from overlay; update subtitle accordingly. |
| Major | Action column ~188 px with nowrap 26 px rows (`:318-335`): `120 seconds` and Ukrainian will collide with right column | Widen sheet to ~720 px or rebalance key/action columns; allow wrap without ellipsis; test longest localized labels. |
| Major | `Jump to 0 to 90% of video` (`:568`) duplicates "to" and conflicts research `0-90%` | Pick final wording and apply across docs/copy. |
| Minor | Sheet title 15/20 vs Licences 18/24; kbd border low contrast; close 28 px (`:303-327`) | Unify modal spec and tokenise kbd border. |

#### Customize toolbar (`settings3-customize-toolbar.html`)

| Severity | Finding | Fix |
| --- | --- | --- |
| Critical | Reset to Default always active (`:729`) with no confirmation or disabled logic, even when draft equals Default | Implement disabled-when-default and confirmation `"Reset toolbar to Default? Your Custom layout will be replaced."`; reset only toolbar. |
| Major | Stale old Controls page behind scrim (`:248-251`, `:252`, `:284-288`) | Refresh to current Controls markup/CSS; update PNG. |
| Major | Caret at fixed `left:153px` (`:381`) breaks with localization/chip widths | Compute caret from target chip DOM rect or use layout placeholder element. |
| Major | Fixed 260 px left lane / remaining ~362 px right, chips `white-space:nowrap; flex:none` (`:347,359-365`) overflow with Ukrainian or long labels; no overflow/wrap | Allow chips to shrink/ellipsis with tooltip or wrap lanes/stack at narrow widths; test localization; define max 6 cap error state. |
| Major | Bookmark in Available (`:720`) before feature exists; no disabled/cap states | Remove Bookmark until feature ships; add 6-per-cluster cap refusal message and drop/drag states. |
| Major | No `inert` behind modal (`:517-535`); close has no hover; dialog peeks sidebar footer (`:299-305`) | Add inert/focus trap/hover; same modal-centering fix. |
| Major | Footer/header hardcoded sizes: title 15/20 (`:307`), close 28 px (`:308-311`), buttons 32 / 12.5 px (`:419-436`), caption nowrap (`:313`) | Unify modal typography/button scale (13/18, 36 primary), allow caption wrap. |
| Minor | `Bare icons or frosted plates` old copy behind; caption "Saves as your Custom preset..." okay; `Left cluster`/`Right cluster` and "Center, locked" awkward comma (`:686,695,706`) | Align copy; use "Center (locked)" or "Center · locked". |

### 5.2 Latest neutral player/dialog/audio screens

#### Play queue (`queue-neutral.html`)

| Severity | Finding | Fix |
| --- | --- | --- |
| Critical | Seek rail `#33333A` (`:18,136`) on video = 1.40:1, effectively invisible | Use on-video rail token `rgb(255 255 255 / .32)` (or `--rail-on-video`), not neutral border token; verify over worst-case scrim. |
| Major | Mock totals contradict: meta 1 h 52 min (`:677`), qsub 1 h 38 min (`:725`), rows sum 3 h 43 min (`:740,747,754,761`), total `01:58` (`:684-685`) | Fix sample data to one coherent set (total 01:52:10, qsub 4 items · 3 h 43 min or adjust tracks). |
| Major | Footer active state is colour-only (`:294-295`); active bg same as hover; round 9 removed dots with no replacement | Add non-colour pressed/active cue (fill glyph vs outline, top indicator/inset ring); keep hover distinct; 40 px targets; add repeat-one state. |
| Major | No empty queue state, no no-results search state, no drag/grabbing/drop state, no focusable rows or grip label; `aria-label="Search playqueue"`, `Playqueue` labels (`:698,699,731`) | Add empty/no-results states, drag visuals, keyboard reorder (Alt+arrows), native buttons/role fixes, "Search play queue", "Show play queue", "Close play queue". |
| Major | Drawer uses `Playqueue` ARIA and player right cluster lacks More (`:712-716`) | Rename labels; add More button. |
| Minor | Rest rows filled `#18181B` + global separators (`:233,235-238`) vs research transparent rest rows/no dividers | Remove separators or update research to accept hairline dividers; keep consistent with Tracks rows. |
| Minor | Footer 36 px/radius 10 vs spec 40 px circles (`:286-290`); header focus styles separate | Align with unified 40 px footer control spec. |
| Minor | `.bare-btn` controls lack hover plate/pressed scale; grip hover only (`:252`) | Add hover plate/pressed states per control-buttons.md; add focus-visible to rows. |

#### Resume popup (`resume-popup-neutral.html`)

| Severity | Finding | Fix |
| --- | --- | --- |
| Major | Background data contradictions: meta 1 h 52 min (`:388`), total 01:58 (`:395`), elapsed 00:42 (`:394`), stamp 12:34 (`:436`), played 35.6% (`:118`) | Coherent sample set (e.g. elapsed 12:34, total 01:52:10, played 11.2%, stamp 12:34). |
| Major | Background player controls missing More and labels/ARIA (`:422-426`, `:384,408-425`) | Add More; make controls real buttons with labels (even blurred behind scrim). |
| Major | No focus default/ordering/trap defined in markup; Esc dismiss only hint, scrim click not specified | Implement default focus Continue, focus trap, Esc/scrim dismissal; reduced-motion dialog entrance per motion.md (240 ms). |
| Minor | Width/radius 428/14 (`:166`) vs research recipe 420/16; unify modal radius 16 | Adjust to 420-428 width, radius 16 consistent with other dialogs; button heights 46 match. |
| Minor | Primary button shadow neutral fine; hover uses filter brightness (`:201-202`) instead of color-token hover but acceptable; no `.btn.primary:focus-visible` issue (exists `:203`). | Fine; keep tokenised easing if animated. |

#### Media information v2 (`media-info-v2.html`)

| Severity | Finding | Fix |
| --- | --- | --- |
| Critical | Tabs say General/Metadata/Codec/Statistics (`:168-173`) but page shows General+Codec+Statistics at once and has no Metadata panel (`:176-207`); tabs are static spans with no tabpanel/JS | Either remove tabs and use labelled sections, or implement real tabs with hidden panels; add Metadata content or drop that tab; add roles/tabindex/arrow keys. |
| Major | No max-height/scroll on `.dialog` (`:50-54`); overflow hidden; fails at 125-150% or long path/content | Add `max-height: calc(100vh - 48px); overflow` with scrollable content region; test scaled and 800 px window. |
| Major | Modal chrome inconsistent: close 40x40 (`:70-74`) vs 32/28 elsewhere; border `#33333A` (`:52`) vs `#2A2A2F`; footer border `#33333A`; radius 16 | Unify dialog header/close/border tokens with all modals (or document larger close for info dialog). |
| Major | No empty/unknown state for missing metadata, no "Copied" feedback on Copy details | Add placeholders ("Not available", "Unknown"), copied toast/button state, disabled copy if nothing to copy. |
| Minor | `Metadata` tab missing entirely is both logic/copy; path/values sample inconsistent with queue? Data mostly consistent (1 h 52 min, 1920x1080); codec "H.264 1080p" vs Tracks "H.264 · 8 bit · SDR" could align more precisely. | Align sample metadata with Tracks/Queue (video track details). |

#### Audio-only Console neutral (`audio-only-wide-neutral.html`)

| Severity | Finding | Fix |
| --- | --- | --- |
| Major | 8th track absent from DOM (`:338-401`, comment `:402`), count says 8 (`:335`), `.pane-body{overflow:hidden}` (`:159`) so cannot scroll to it; empty strip at bottom | Add 8th row and make pane body a real scroll container with overlay thumb + focus/hover scroll; or fix count/durations. |
| Major | No responsive rules: fixed 1280 only, no Compact overlay sheet/Expanded/XL/Spotlight fallback (`audio-only-wide.md` §8) | Implement container queries/mode rules from research, or explicitly mark 1280 as the only delivered breakpoint and create the rest. |
| Major | Zero `:focus-visible` rules for buttons/sliders/tabs; no pressed/active states for transport; sliders not focusable/keyboard; rows `li` not focusable | Add focus rings, real `<button>`/slider semantics with Arrow/Home/End/Page; add pressed/hover for transport controls; `aria-pressed` already present on shuffle/repeat, keep. |
| Major | Missing empty states ("Nothing up next", "No lyrics...") and no Lyrics panel design (`:331-334` tabs only) | Design and implement Up Next empty and Lyrics states per research §4.6-4.7. |
| Major | `--grad-b` uses non-approved `#1C1E22/#101113` (`:19`); `--track #6863AB` old Ion purple in neutral; dead tokens `--hair/--edge/--accent2` | Use shared neutral Gradient B token (or flat) and neutral rail token; clean dead vars. |
| Minor | Top/dock duplication intentional per research; `Up Next` title case vs sentence-case policy | Keep duplication (documented), consider "Up next" for sentence case consistency. |

#### Audio-only Spotlight neutral (`audio-only-spotlight-neutral.html`)

| Severity | Finding | Fix |
| --- | --- | --- |
| Critical | Hero title 44/52 with `white-space:nowrap` (`:134-137`) inside fixed 108 px hero title (`:133`); long titles/Ukrainian overflow right edge; research requires 2-line clamp and shrinking panel | Use 2-line clamp/overflow-wrap, auto-height hero or shrink 52 px; ellipsis artist/meta; test long titles and 125%. |
| Major | Queue shows only 4 of 8 tracks with `overflow:hidden` (`:237`), only 7 rows in DOM, no scroll cue (`:371,375+`) | Add 8th row or fix count; make pane body scrollable with visible overlay scrollbar/fade; ensure all tracks reachable. |
| Major | No responsive fallback/XL layout; fixed 1280 | Same as Console; implement eligibility/fallback or scope explicitly. |
| Major | Zero focus-visible/pressed styles; sliders not keyboard focusable | Add full focus/hover/pressed/keyboard support. |
| Major | Same unapproved `--grad-b` colours and old `--track` token as Console | Share tokens. |
| Minor | No Lyrics panel design / no up-next empty state | Same as Console. |

### 5.3 Older screens that still exist (must be fixed or archived)

| File(s) | Severity | Finding | Fix |
| --- | --- | --- | --- |
| `home-ion-clean.html` | Critical | Still Ion Prism purple and **PlayAria** wordmark (`:411`); logo mark circle `cx=3` (`:225`) differs from player/settings `cx=4.2` | Rename wordmark to `Media Player`, use one logo mark path (`cx=4.2`), migrate Home to Neutral B shell or declare theme-driven chrome; add empty/grid/Recent states. |
| `home-ion-clean.html` | Major | Continue Watching maths wrong: Kyiv 4:12 at 82% says "4 min left" (`:450`), Forest Song 62:03 at 34% says "33 min left" (`:458`, actual ~41), Hutsul 45:12 at 46% says "18 min left" (`:466`, actual ~24) | Recalculate from duration*(1-pct) rounding up ("1 min left" for Kyiv). |
| `home-ion-clean.html` | Major | No empty state (no Continue Watching/no Library), no grid view design, no Open Recent list, only 3 rows despite "128 items"; tabs Video/Music states undesignated | Add empty/grid/Recent designs or explicitly scope; no 0-item/error states exist. |
| `menu-list-ion-clean.html` | Major | Divergent Home shell from `home-ion-clean` (56 px vs 64 px topbar; wordmark 17/700 tracking vs 22/600; view toggle check/border vs none; no Continue Watching); PlayAria (`:334`); missing `Add to video-only playlist` required by to-do line 51 (menu items `:447-458`); no hover/focus on `.ctx-item` (`:156-171`) | Decide canonical Home shell; add missing menu item; add hover/focus/disabled states; replace PlayAria; make menu position dynamic against the three-dot button. |
| `menu-video-ion-clean.html` | Major | Purple Ion elevated menu surface (`#1B193C`/`#373063`) vs neutral queue/resume; no hover/focus on `.ctx-item` (`:190-202`); timer 00:42/01:58; right cluster lacks More; no disabled states | Migrate menu surface to shared Neutral B/theme tokens; add item hover/focus; fix sample data; add More; define disabled states (e.g. Loop when audio-only, Save frame when DRM). |
| `player-ion-clean.html` + `-hover` + `-bubbly` | Major | Missing More (`:404-408`); timer/meta mismatch (`:369,376-377`); skip glyph hardcoded `10` (`:190-191`); no hover CSS (hover only static `.is-hover` in separate file `player-ion-clean-hover.html:184,397`); no aria-labels/roles on controls; caption text shadow/optics mostly good; Clean comment says "frosted bubble row" (`:114`) stale; left-order comment stale (`:143`) | Add More; fix sample total; bind skip glyph to step; merge hover/active states into `player-ion-clean`; add labels/buttons; clean comments; add reduced-motion/transparency fallbacks. |
| `tracks-ion-clean.html` | Critical | Same 590 px drawer footprint as queue but **purple Ion Prism** `#1B193C`/`#272356` and 56 px header (`:8-11,182-190,230`), whereas `queue-neutral` is neutral + 64 px header | Migrate to Neutral B + `--grad-b-sheen` 64 px header; selected row `#202024` + check (no purple wash) or match queue active treatment; keep check marks. |
| `tracks-ion-clean.html` | Major | Timer 00:42/01:58 (`:463-464`), missing More (`:491-497`), no hover on non-selected rows, no focus/tabindex on radio rows, hardcoded skip labels | Fix data, add More, add hover/focus states and real radio/button semantics; empty states for no tracks. |
| `mini-player.html` | Major | Purple `#070613` background (`:8-9`), decorative pin not toggle (`:295`), no pressed/tooltip/aria; 30 px close (`:85-89`) and 36 px bare buttons below 40 px canon; undefined `--on-video-muted` (`:79`); 24 px blur dock (`:96-101`) perf risk; seek capsule (`:106`) still present despite Clean capsule removal | Neutral/theme-driven shell; real pin button mirroring `keepMiniPlayerOnTop`; remove undefined var; use 40 px targets; evaluate/gate blur with reduced-transparency; decide if mini seek capsule is intentional exception. |
| `pip.html` | Minor/Major | 28 px close corner (`:56-57`) no hover/focus; only close+progress (no play/pause/restore on hover); uses purple `var(--bg)` only behind video but token source old | Enlarge hit target to 32-40 px, add hover/focus and hover controls (play/pause, return), neutral bg token. |
| `queue-ion-clean.html` | Major | Old purple surfaces (`:9-15`), active footer dots (`:285-288`) that round 9 called "weird stray dots", old data perhaps; superseded by `queue-neutral` | Archive to `docs/designs/archive/`; do not export/use. |
| `resume-popup.html`, `media-info-ion-clean.html`, `media-info-neutral.html` | Major | Superseded Ion Prism / old neutral variants; conflicting borders/palettes and old times | Archive; keep only `resume-popup-neutral.html` and `media-info-v2.html` as canonical. |
| `audio-only.html` | Major | Old single centered 520 px column explicitly diagnosed as obsolete phone column in `audio-only-wide.md` §1; fixed 1280 always-old; purple palette | Archive; keep neutral wide + spotlight. |
| `audio-only-wide.html`, `audio-only-spotlight.html` | Major | Still contain heart/favorite button (`audio-only-wide.html:295,440`; `audio-only-spotlight.html:289,355`) contrary to round 9 removal; Ion Prism palette; selected row accent ring (`:160`/`:240`) inconsistent with neutral; Spotlight title nowrap 44 px risk too | Archive; if kept as theme variant, remove heart and align selected row/title wrap; mark docs stale. |
| `settings2-*.html` (general/playback/controls/appearance/about) | Major | Reference removed settings: 200% (`settings2-playback:270-273`), Reset speed (`:241-244`), Ask default (`:212`), Mini player always on top in Appearance (`settings2-appearance:345-348`), old opacity labels/min 50 (`:326,333,337,340`), Built with mpv (`settings2-about:224`), Licences and credits (`:211`), `Changes saved automatically` in all | Archive all; current canon is `settings3-*` only. |
| `settings-b-*`, `settings-gradient-*`, `settings-neutral-a/b`, `settings-ion-clean` | Minor/Major | Old 1216x688 shells, separate Language nav, old saved footer, undefined theme vars in dead CSS, weaker Gradient B (`settings-gradient-b` peak ~#101012) | Archive; retain tokens only in `settings3` + research docs. |
| `home-mint.html`, `player-mint.html`, `tracks-mint.html`, `player-violet.html`, `logo-studies.html`, `player-orchid/cobalt/ion-prism` PNGs | Minor | Rejected Mint palette, explorations, PlayAria lockups, old bookmark buttons (`player-mint:189`, `tracks-mint:220`, `player-violet:476`) | Archive under `docs/designs/archive/`; never export as current. |

---

## 6. Prioritized Top 15 Fix List

1. **Create one Settings shell (`settings-shell.css`) + one token file and replace the four current shell variants.** Unify segment height/font/selected style (General's 36 px gradient vs Controls/About's 32 px solid), hairline colour (`#26262B` vs `#2A2A2F`), nav links, active nav state, `.saved` dead CSS, and modal title/close/radius specs (`settings3-*.html` lines 10-176, 99-104; `controls:130-152`, `about:132-162`).
2. **Fix the player's right-hand cluster everywhere to include the locked `More` button (or remove it everywhere deliberately).** Update `player-ion-clean.html:404-408`, `tracks-ion-clean.html:491-497`, `queue-neutral.html:712-716`, `resume-popup-neutral.html:422-426`, `menu-video-ion-clean.html` to match `settings3-controls.html:432` and `settings3-customize-toolbar.html:677,699`.
3. **Make the queue seek rail visible:** replace `--track #33333A` on `queue-neutral.html:18,136` with an on-video rail token `rgb(255 255 255 / .32)` (or equivalent ≥3:1), and stop reusing `--track` for both neutral borders and on-video rails across all neutral files (`audio-only-wide-neutral.html:16`, `resume-popup-neutral.html:19`).
4. **Fix the Controls tile footers (Richard's round-10 note) and Appearance tile/value scale.** `settings3-controls.html:289-298`: solid 48-52 px footer below preview, name 13-14 px, desc 12/16, remove gradient overlay and extra selected border; `settings3-appearance.html:263-267`: lower 18/24 values to 15/20 600 tabular with `min-width:48px`; `:194,237,246`: bigger preview/footer, descriptor 12/16; unify tile gaps (6 vs 8 px).
5. **Fix the Appearance helpers, slider geometry and theme previews.** Exact helper strings at `settings3-appearance.html:540,567`; make rows/helpers wrap instead of fixed `height:32px` (`:275`); 28 px hit row/6 px rail/18 px thumb/glow; replace purple `#1C1B3C` preview (`:311`) with selected-theme tokens on neutral desktop; make tile selection repaint previews; add disabled OS-transparency state.
6. **Make the shortcut sheet dynamic and correct, and refresh its stale backdrop.** `settings3-shortcuts.html:554` must be `{step} seconds`; add `?` and `Ctrl+O` rows (or clarify Settings reference vs in-player overlay); widen/rebalance columns (`:303,318,335`) for `120 seconds` and Ukrainian; replace the old Controls markup (`:251-293`); add `inert` + focus trap.
7. **Fix Customize toolbar logic and layout.** `settings3-customize-toolbar.html:729`: disable Reset when default + add confirmation copy; compute insertion caret instead of `left:153px` (`:381`); make chips/lanes/wrap tolerant of Ukrainian (`:347-365`); remove Bookmark palette entry until feature exists (`:720`); refresh stale Controls backdrop (`:248-288`); add `inert`/focus trap.
8. **Make all mock data consistent.** Fix sample times in `queue-neutral.html:677,684-685,725,740-761`, `resume-popup-neutral.html:118,388,394-395,436`, `player-ion-clean.html:369,376-377`, `tracks-ion-clean.html:463-464`, menus, and `home-ion-clean.html:450,458,466`; use one film total (1:52:10) and real remaining-time maths.
9. **Fix audio-only responsive/clipping/scroll issues.** `audio-only-wide-neutral.html:159,335,338-403`: add missing 8th row or change count, make pane body scrollable with visible scrollbar/fade; `audio-only-spotlight-neutral.html:133-137`: 2-line title clamp + flexible hero, scrollable pane; implement or explicitly scope the 800-1920 adaptive rules from `audio-only-wide.md`; add focus-visible/keyboard states and empty states.
10. **Resolve Media information tabs vs content.** `media-info-v2.html:168-207`: either remove tabs and present sections, or implement real General/Metadata/Codec/Statistics tabs with hidden panels and a Metadata design; add max-height/scroll, unified modal chrome, unknown/copied states.
11. **Fix dialog shell polish: sidebar footer peeking, hidden scrollbar and modal consistency.** `settings3-licences.html:236-238,259-265`, `settings3-customize-toolbar.html:299-305`, `settings3-shortcuts.html:303-307`: center modals without footer text poking below; raise scrollbar thumb contrast from `#45454E` (1.87:1); add `inert`/focus traps to all modals; unify title sizes/close buttons/radii; fix kbd borders `#35353C`.
12. **Complete state coverage across Settings and dialogs:** hover/focus/pressed/disabled for all controls (currently almost none on General/Playback/Appearance; zero focus-visible in audio-only); real `<button>`/inputs + tabindex/roving radio groups; About update states (checking/available/downloading/error); Reset/preset states; empty states for Queue, Tracks, Home, Audio-only Up Next/Lyrics, search no-results, unknown metadata.
13. **Finish the neutral surface migration or archive old Ion Prism screens.** Migrate `tracks-ion-clean.html` to the neutral queue drawer (`#18181B` + sheen, 64 px header, `#202024` selected), remove purple from `mini-player.html`, menus and Home, decide Grad-B single recipe (kill `#1C1E22` audio variant), and move `queue-ion-clean`, old audio-only/wide/spotlight, old resume/media-info, settings2/b/gradient/neutral/ion, mint/violet/logo-studies into `archive/`. Remove hearts from any retained old wide/spotlight sources (`audio-only-wide.html:440`, `audio-only-spotlight.html:355`).
14. **Fix Mini player top pin + top location consistency.** Keep General `Keep mini player on top` (`settings3-general.html:295-298`), delete stale Appearance row doc/reference (`settings2-appearance.html:345-348`), turn `mini-player.html:295` pin into a real 40 px toggle with `aria-pressed`, tooltip `Keep on top`, pressed state mirroring the General switch; make `settings3-appearance.html:308-330` mini preview reflect the real mini player rather than a navy card.
15. **Finish copy/logo cleanup:** replace `PlayAria` with `Media Player` in `home-ion-clean.html:411`, `menu-list-ion-clean.html:334`, `logo-studies.html`; fix `home-ion-clean.html:225` logo dot to `cx=4.2`; fix `English · English` (`settings3-general.html:257-259`); About licence row titles/helper (`settings3-about.html:318,325`); Playback helper/tooltip copy (`settings3-playback.html:264-294`); use typographic ellipsis `…`, resolve `0 to 90%` wording, "Playqueue" -> "Play queue" in ARIA (`queue-neutral.html:698,699,731`, `tracks`); remove `mpv, FFmpeg` from About surface (keep in dialog).
