# Reyna dark installer palette directions

Research date: 22 December 2026. Scope: a dark installer skin for Reyna (Tauri 2 with NSIS MUI2) on Windows 10 and 11. Sources: app/src/styles.css (root tokens, Plum theme rule, language menu styles), app/src/main.js (theme label "Plum", default theme ion, flag list rendering), app/src/flags (61 PNGs), the app icon 128x128@2x.png, and the installer precedents brief in this folder. Tables use HTML because Markdown table delimiters require hyphen characters, which this file bans. The requested color.md and UI principles doc had not appeared in this folder at write time; reconcile cross references if they land.

## Source palette: Reyna Plum (theme ion)
Root tokens in app/src/styles.css: #060607 background, #0F0F11 surface, #18181B elevated, #202024 hover, #2A2A2F border, #33333A border 2, #F5F5F7 text, #A9A9B4 muted, #060607 ink, #5FE07A success and #FF587A danger. The Plum theme rule adds accent #9390FF, accent 2 #5DCCFF, play gradient #5DCCFF 0% → #9390FF 50% → #FF7BCB 100%, progress gradient #7AE0FF 0% → #D0C0FF 50% → #FFB3DF 100%, glow colours #5DCCFF, #9390FF and #FF7BCB, tints #070613, #111026 and #1B193C, and track #5C58A6. Home and Settings fade from violet tops (#151024, #141024) to near black (#07060D, #070613). main.js labels the ion theme "Plum" in English and falls back to it as the saved default.

Icon evidence: 128x128@2x.png is 256 × 256 px with a gradient squircle sampled from #6EB9FF and #7CA8FE at upper left through #9496FA, #A78FF3 and #BB88EC to #CE84E2 at lower right, plus a #040407 play mark. That ramp is the play gradient in bitmap form, so the cyan, violet and pink trio is the honest brand lead.

## Contrast and chrome baseline
WCAG 2.2 AA needs 4.5:1 for normal text, 3:1 for large text (24 px regular or 18.66 px bold), UI component boundaries and focus indicators. White fails on every bright accent (white on #5DCCFF 1.82, on #9390FF 2.74, on #FF7BCB 2.35), so filled buttons always use #060607 ink; the three core accents give 11.14, 7.40 and 8.63, and every filled state in this document stays at 6.09 or better, above AA. #F5F5F7 text stays on dark surfaces. Hairlines #2A2A2F (1.41 on #070613, 1.31 on #111026) are decorative only and can never be a button's sole boundary. #5C58A6 is the minimum control outline (3.26 on #070613, 3.02 on #111026), and outlines on #202024 hover switch to the direction accent because #5C58A6 drops to 2.63 there.

Chrome boundary: stock NSIS MUI2 controls follow Windows visual styles and cannot be fully darkened with colour defines. Use these palettes either in a custom dark installer template or as artwork and custom surfaces inside a native wizard; do not ship a half dark native dialog.

## Direction 1: Plum Aurora (lead)
Concept: the app's Plum shell at full strength; violet ground, tri tone gradient for primary actions and progress, matching the icon, player button and About mark.
Palette (14): #070613 ground, #111026 panel, #1B193C selection, #202024 hover, #2A2A2F hairline, #5C58A6 control outline; #F5F5F7 text, #A9A9B4 muted, #060607 ink; #5FE07A success, #FF587A danger; #5DCCFF sky, #9390FF plum, #FF7BCB blossom. Primary and progress fill use the gradient #5DCCFF → #9390FF → #FF7BCB; focus ring #9390FF; hover lightens each stop 16 percent toward white, pressed darkens each stop 10 percent toward black.

<table>
<thead><tr><th>State or pair</th><th>Contrast ratio</th><th>WCAG 2.2 result</th></tr></thead>
<tbody>
<tr><td>Text #F5F5F7 and muted #A9A9B4 on ground, panel, selection</td><td>Text 18.47 / 17.13 / 15.42; muted 8.64 / 8.01 / 7.21</td><td>AAA</td></tr>
<tr><td>Primary ink #060607 on gradient stops sky, plum, blossom</td><td>11.14 / 7.40 / 8.63; worst 7.40</td><td>AAA</td></tr>
<tr><td>Primary hover (lighten 16 percent) and pressed (darken 10 percent), ink #060607</td><td>Hover worst 8.86; pressed worst 6.09</td><td>AAA / AA</td></tr>
<tr><td>Secondary default: fill #111026, outline #5C58A6, text #F5F5F7</td><td>Text 17.13; outline 3.02 on fill, 3.26 on ground</td><td>AAA; UI 3:1 pass</td></tr>
<tr><td>Secondary hover: fill #202024, outline #9390FF, text #F5F5F7. Pressed: fill #1B193C, same outline and text</td><td>Hover text 14.91, outline 5.93; pressed text 15.42, outline 6.13</td><td>AAA; UI 3:1 pass</td></tr>
<tr><td>Accent text on ground: plum #9390FF, sky #5DCCFF, blossom #FF7BCB; plum on panel</td><td>7.35 / 11.05 / 8.57; 6.82 on panel; focus ring 7.35</td><td>AAA / AA</td></tr>
<tr><td>Status on ground: success #5FE07A, danger #FF587A</td><td>11.90 / 6.63</td><td>AAA / AA</td></tr>
</tbody>
</table>

## Direction 2: Plum Nocturne
Concept: the neutral Reyna shell with one Plum accent; quietest direction, closest to the app's neutral surfaces and Settings cards.
Palette (13): #060607 ground, #0F0F11 panel, #18181B raised, #202024 hover, #2A2A2F hairline, #5C58A6 control outline; #F5F5F7 text, #A9A9B4 muted, #060607 ink; #5FE07A success, #FF587A danger; #9390FF plum only as accent. Primary fill #9390FF, hover #A4A2FF (Plum plus 16 percent white), pressed #8482E6 (Plum minus 10 percent black); focus ring #A4A2FF; links and active markers #9390FF; no cyan or pink fills.

<table>
<thead><tr><th>State or pair</th><th>Contrast ratio</th><th>WCAG 2.2 result</th></tr></thead>
<tbody>
<tr><td>Text #F5F5F7 and muted #A9A9B4 on ground, panel, raised</td><td>Text 18.60 / 17.59 / 16.27; muted 8.70 / 8.23 / 7.61</td><td>AAA</td></tr>
<tr><td>Plum #9390FF text on ground, panel, raised, hover #202024</td><td>7.40 / 7.00 / 6.47 / 5.93</td><td>AAA / AA</td></tr>
<tr><td>Primary fill #9390FF, hover #A4A2FF, pressed #8482E6 with ink #060607</td><td>7.40 / 8.86 / 6.09</td><td>AAA / AAA / AA</td></tr>
<tr><td>Secondary default: fill #0F0F11, outline #5C58A6, text #F5F5F7</td><td>Text 17.59; outline 3.10 on fill, 3.28 on ground</td><td>AAA; UI 3:1 pass</td></tr>
<tr><td>Secondary hover fill #18181B / pressed fill #202024, outline #A4A2FF, text #F5F5F7</td><td>Hover text 16.27, outline 7.75; pressed text 14.91, outline 7.11</td><td>AAA; UI 3:1 pass</td></tr>
<tr><td>Focus ring #A4A2FF on ground / panel; success / danger on ground</td><td>8.86 / 8.38; 11.99 / 6.68</td><td>AAA / AA</td></tr>
</tbody>
</table>

## Direction 3: Plum Blossom
Concept: the warm end of the Plum gradient; blossom pink leads, soft pink carries progress and badges, sky cyan stays the cool counterpoint.
Palette (14): #070613 ground, #111026 panel, #1B193C selection, #202024 hover; hairlines white at 7 percent; #F5F5F7 text, #A9A9B4 muted, #060607 ink; #5FE07A success, #FF587A danger; #FF7BCB blossom default, #FF90D3 hover (plus 16 percent white) and secondary outline, #E66FB7 pressed (minus 10 percent black), #FFB3DF soft pink for progress fill and count badges; #5DCCFF sky for links and focus rings.

<table>
<thead><tr><th>State or pair</th><th>Contrast ratio</th><th>WCAG 2.2 result</th></tr></thead>
<tbody>
<tr><td>Text #F5F5F7 and muted #A9A9B4 on ground, panel, selection</td><td>Text 18.47 / 17.13 / 15.42; muted 8.64 / 8.01 / 7.21</td><td>AAA</td></tr>
<tr><td>Primary ink #060607 on #FF7BCB default, #FF90D3 hover, #E66FB7 pressed, #FFB3DF soft pink</td><td>8.63 / 9.82 / 7.06 / 12.31</td><td>AAA</td></tr>
<tr><td>Secondary default: fill #1B193C, outline #FF90D3, text #F5F5F7</td><td>Text 15.42; outline 8.14 on fill, 9.75 on ground</td><td>AAA; UI 3:1 pass</td></tr>
<tr><td>Secondary hover fill #202024 / pressed fill #111026, outline #FF90D3, text #F5F5F7</td><td>Hover text 14.91, outline 7.87; pressed text 17.13, outline 9.04</td><td>AAA; UI 3:1 pass</td></tr>
<tr><td>Blossom #FF7BCB on ground / panel; sky #5DCCFF on ground / panel</td><td>8.57 / 7.95; 11.05 / 10.26</td><td>AAA</td></tr>
<tr><td>Focus ring sky #5DCCFF on ground / selection; success / danger on ground</td><td>11.05 / 9.23; 11.90 / 6.63</td><td>AAA / AA</td></tr>
</tbody>
</table>

## Direction 4: Plum Dusk
Concept: top lit violet surfaces with sky cyan as the action colour; echoes the Home and Settings backdrop that fades from #1B193C through #111026 to #070613, the coolest option.
Palette (14): #070613 ground, #111026 panel, #1B193C raised and top light, #202024 hover; hairlines white at 7 percent; #5C58A6 control outline; #F5F5F7 text, #A9A9B4 muted, #060607 ink; #5FE07A success, #FF587A danger; #5DCCFF sky primary fill, #70D2FF hover (plus 12 percent white, pressed darkens 10 percent), #9390FF plum for links, secondary hover outline and focus rings, #FF7BCB blossom for gradient end and highlights.

<table>
<thead><tr><th>State or pair</th><th>Contrast ratio</th><th>WCAG 2.2 result</th></tr></thead>
<tbody>
<tr><td>Text #F5F5F7 and muted #A9A9B4 on ground, panel, raised</td><td>Text 18.47 / 17.13 / 15.42; muted 8.64 / 8.01 / 7.21</td><td>AAA</td></tr>
<tr><td>Primary fill #5DCCFF, hover #70D2FF, pressed darkened 10 percent, ink #060607</td><td>11.14 / 11.91 / 9.04</td><td>AAA</td></tr>
<tr><td>Secondary default: fill #111026, outline #5C58A6, text #F5F5F7</td><td>Text 17.13; outline 3.02 on fill, 3.26 on ground</td><td>AAA; UI 3:1 pass</td></tr>
<tr><td>Secondary hover fill #1B193C / pressed fill #202024, outline #9390FF, text #F5F5F7</td><td>Hover text 15.42, outline 6.13; pressed text 14.91, outline 5.93</td><td>AAA; UI 3:1 pass</td></tr>
<tr><td>Sky #5DCCFF, plum #9390FF, blossom #FF7BCB on ground / panel / raised</td><td>Sky 11.05 / 10.26 / 9.23; plum 7.35 / 6.82 / 6.13; blossom 8.57 / 7.95 / 7.15</td><td>AAA / AA</td></tr>
<tr><td>Focus ring plum #9390FF on ground / raised; success / danger on ground</td><td>7.35 / 6.13; 11.90 / 6.63</td><td>AAA / AA</td></tr>
</tbody>
</table>

## Typography (Windows system fonts)
Fonts are not bundled; the installer uses fonts installed with Windows, matching the app. All families below are present in C:\Windows\Fonts on this machine (SegUIVar.ttf, seguisb.ttf, segoeui.ttf, CascadiaMono.ttf, consola.ttf); Windows 10 falls back to Segoe UI.

<table>
<thead><tr><th>Role</th><th>Family and fallback</th><th>Size</th><th>Weight</th><th>Line height</th></tr></thead>
<tbody>
<tr><td>Display headline (Welcome, Finish)</td><td>Segoe UI Variable Display, fallback Segoe UI Semibold</td><td>24 pt (32 px)</td><td>600</td><td>38 px</td></tr>
<tr><td>Page title (License, Directory, Progress)</td><td>Segoe UI Variable Display, fallback Segoe UI Semibold</td><td>18 pt (24 px)</td><td>600</td><td>28 px</td></tr>
<tr><td>Section heading</td><td>Segoe UI Variable Text, fallback Segoe UI Semibold</td><td>11 pt (15 px)</td><td>600</td><td>20 px</td></tr>
<tr><td>Body and instructions</td><td>Segoe UI Variable Text, fallback Segoe UI</td><td>9 pt (12 px)</td><td>400</td><td>16 px</td></tr>
<tr><td>Buttons and controls</td><td>Segoe UI Semibold, fallback Segoe UI Bold</td><td>9 pt (12 px)</td><td>600</td><td>16 px</td></tr>
<tr><td>Helper, status, footer</td><td>Segoe UI Variable Text, fallback Segoe UI</td><td>8.25 pt (11 px)</td><td>400</td><td>14 px</td></tr>
<tr><td>Paths and version numbers</td><td>Cascadia Mono, fallback Consolas</td><td>8.25 pt (11 px)</td><td>400</td><td>14 px</td></tr>
</tbody>
</table>

Rules: only weights 400 and 600; no Light, Thin, 500 or faux bold. Use 9 pt as the floor for anything a user must read, and 8.25 pt (11 px) only for helper, status, footer, path and version text. Use sentence case like the app's Settings labels, with no all caps or added letter spacing.

## Header image: 150 × 57 px
* File: 24 bit BMP, 150 × 57 px, opaque, no alpha. Draw at exact size and check 100, 150 and 200 percent Windows scaling. Use icons/icon.ico as the installer icon so stock NSIS artwork never appears.
* Ground (Aurora): fill #070613 and add a soft radial #1B193C bloom near (28, 28), fading to #070613 by 64 px. This bitmap assumes the header band behind it is also #070613; never place it on stock white MUI2 chrome. Keep the top and left edges plain #070613 so no seam shows.
* Icon: place the real icon at 30 × 30 px at (12, 13), downscaled from icons/icon.png with the full squircle and black play mark intact. Add no plate, glow, outline or crop; the icon's own cyan to pink gradient is the accent.
* Wordmark: "Reyna" at x=50, vertically centred, Segoe UI Semibold 14 pt (about 19 px), #F5F5F7 (18.47 on #070613, 15.42 on #1B193C). Optional 2 px accent rule, 36 px wide at (50, 40): #5DCCFF → #9390FF → #FF7BCB.
* Keep 10 px clear on the right. Add no tagline, version or legal text in 57 px of height. For right aligned header variants, mirror only the lockup; never flip the icon or play mark.

## Sidebar image: 164 × 314 px
* File: 24 bit BMP, 164 × 314 px, opaque. Aurora ground: vertical gradient #1B193C at y=0, #111026 at y=130, #070613 at y=314; bake a soft radial #9390FF glow at 18 percent centred (82, 36) with 90 px radius and a #FF7BCB glow at 8 percent near (144, 250) with 70 px radius. Add a 1 px right edge #2A2A2F.
* Icon: 64 × 64 px at (18, 28), from icons/icon.png, full squircle and black triangle, no added effects.
* Wordmark: "Reyna" at (18, 100), Segoe UI Variable Display Semibold 24 pt (32 px, 38 px line), #F5F5F7; contrast is at least 15.42 across the gradient. Tagline "Video and audio player" at (18, 144), Segoe UI 9 pt (12 px) regular, #A9A9B4, at least 7.21 on every stop.
* Accent bar: 44 × 3 px at (18, 172), gradient #5DCCFF → #9390FF → #FF7BCB.
* Optional feature lines at y=192, 210, 228: Segoe UI 8.25 pt (11 px) regular #A9A9B4 with 4 px #9390FF dots, reading "Video and music", "Subtitles and queue", "Media tools". Keep each line under 118 px including the dot so it ends before x=146; leave this area empty for a calmer Finish page.
* Footer: "Win 10/11 · x64" at (18, 284), Cascadia Mono 8.25 pt (11 px), #A9A9B4; 16 characters at about 6.6 px each end near x=124, inside the 18 px margin. Keep 18 px side margins and at least 18 px bottom margin.
* The sidebar appears only on Welcome and Finish in stock MUI2 and is bitmap only. Never put required instructions, errors or controls only there, because wizard text sits to the right; check the right edge line at 150 and 200 percent scaling.

## Flags in a dark language list
* Stock picker first: keep the native MUI2 language drop down free of flags, as the installer precedents brief recommends. Apply the rules below only if Reyna builds a custom dark language page or pre wizard picker like the app's language menu.
* Use the 61 PNGs in app/src/flags directly (40 to 120 px sources, mostly 4:3 or wider; np.png is a tall 80 × 98 pennant). Do not use flag emoji, because Windows renders regional indicator pairs as letters, not flags.
* Row: 36 px tall on the #111026 panel, hover #202024, selected #1B193C with a 3 px left bar #9390FF and 14 px check mark #9390FF. Keep flags at full colour in every row state, with no scale animation.
* Flag slot: 20 × 15 px, 3 px corner radius, contain rather than cover so no flag is cropped (Nepal stays a pennant), 10 px from the left. Native name 12 px weight 600 #F5F5F7 (17.13 on panel); English name 11 px weight 400 #A9A9B4 (8.01); 10 px gap after the flag; check mark at the right edge.
* Outline every slot with an inset 1 px ring rgba(255,255,255,0.16), not a hex border and not a shadow, so white flags (JP, KR, PL) do not glare and dark flags (AL, KR) do not vanish into #111026, #202024 or #1B193C.
* Unavailable languages: keep the flag at full colour and the label at #A9A9B4 with the words "Not available" in 11 px. Do not reuse the app's 0.38 opacity rule, which turns white flags grey and pushes labels below 3:1.
* Missing flag file: show a 20 × 15 rounded tile #202024 with a 12 px globe glyph #A9A9B4, never an empty ring or a broken image.
* Search only above 15 languages: 32 px field, #070613 fill, 1 px #5C58A6 outline (3.26), 12 px #F5F5F7 text, placeholder #A9A9B4, 2 px #9390FF focus ring. Flags stay in rows, not in the field. Flags are decorative with empty alt text, and each row's accessible name is the native plus English language name.

## Direction comparison
<table>
<thead><tr><th>Direction</th><th>Character</th><th>Ground / panel / selection</th><th>Primary action and label</th><th>Strength</th><th>Verdict</th></tr></thead>
<tbody>
<tr><td>Plum Aurora</td><td>Full tri tone, violet shell, closest to icon and player</td><td>#070613 / #111026 / #1B193C</td><td>Gradient #5DCCFF → #9390FF → #FF7BCB, ink #060607</td><td>Exact brand match; ink at least 7.40 on every stop; every pair passes AA</td><td><strong>Recommended</strong></td></tr>
<tr><td>Plum Nocturne</td><td>Quiet neutral shell, single violet accent</td><td>#060607 / #0F0F11 / #18181B</td><td>Solid #9390FF, ink #060607 (7.40)</td><td>Calmest; works best with native MUI2 chrome; no cyan or pink</td><td>Runner up</td></tr>
<tr><td>Plum Blossom</td><td>Warm, pink led, soft pink progress</td><td>#070613 / #111026 / #1B193C</td><td>Solid #FF7BCB, ink #060607 (8.63)</td><td>Warmest; sky keeps links and focus cool; pink dominates long forms</td><td>Alternative</td></tr>
<tr><td>Plum Dusk</td><td>Cool, top lit violet with cyan action</td><td>Gradient #1B193C → #111026 → #070613; panel #111026</td><td>Solid #5DCCFF, ink #060607 (11.14)</td><td>Highest button contrast; coolest and least like the icon's pink end</td><td>Alternative</td></tr>
</tbody>
</table>

**Recommended direction: Plum Aurora.** It is the app's real Plum theme rather than a cousin: the #070613 to #1B193C violet ground, #9390FF accent and #5DCCFF to #FF7BCB gradient come straight from styles.css and the icon, so installer, app and play mark read as one product. Every text and button pair above clears WCAG 2.2 AA, filled buttons rest at 7.40 or better and never drop below 6.09 when pressed, and outlines and focus rings stay above 3:1. Build full Aurora chrome only in a custom dark template; with stock NSIS MUI2 controls, carry Aurora through the header, sidebar and installer icon instead, and treat Plum Nocturne as the fallback art direction.
