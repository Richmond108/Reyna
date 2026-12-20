# Subtitle Settings: How the Best Players Do It — and the Subtitle Panel We Should Build

**Project:** MediaPlayer (working title) · Windows desktop (Tauri 2 + WebView2 + bundled mpv)
**Date:** 2026-12-19
**Question (Richard):** How should subtitle settings work in our Windows player? Can subtitles move up or down, get smaller or bigger, change opacity and background? How do Netflix, YouTube, Prime Video, Apple TV, Disney+, Plex, Infuse, VLC and mpv handle it? What is worth copying, what should we avoid, and what would feel premium?
**Companions:** [design.md](../design.md) (player chrome, 24/30 subtitle canon, Tracks drawer) · [settings-ia.md](settings-ia.md) (five-page Settings) · [settings-research.md](settings-research.md) (Settings layout) · [ui-principles.md](ui-principles.md) · [toolbar-customization.md](toolbar-customization.md) (pinned vs optional bar controls) · [player-teardown.md](player-teardown.md) · [motion.md](motion.md) · [appearance-page.md](appearance-page.md)

**Evidence tags.** **[D]** official help page, manual, guidelines or vendor documentation · **[S]** shipped source code / option defaults read directly · **[C]** third-party guide, press or community (checked Dec 2026; treat exact UI labels as version-dependent) · **[P]** platform or public standard (WCAG, FCC, BBC) · **[V]** visual observation / estimate · **[R]** our recommendation. Sources are listed with URLs in §10.

---

## 0. Answers for Richard

| Question | Short answer |
| --- | --- |
| **Can subtitles be made bigger or smaller?** | **Yes — and it is the single most-used subtitle control.** Streaming services keep this coarse (Netflix: 3 sizes; YouTube: 50–400 %); VLC has six relative sizes; mpv is continuous. We should ship **six steps: 80 / 100 / 125 / 150 / 175 / 200 %**, default **100 %** = our existing 24/30 px at a 720-height stage (about 3.3 % of picture height). 200 % reaches TV-distance and low-vision territory (~6.7 %). |
| **Can subtitles move up or down?** | **Yes, but it is a local-player feature, not a streaming convention.** Netflix, YouTube, Prime Video, Apple and Disney+ have **no** position control; VLC, mpv, Plex (web) and Infuse do. For us: **Lower (default) / Middle / Upper** presets + a **Fine-tune** slider + **vertical drag in a live preview** — and a **non-drag alternative** (slider, presets, `Alt+↑/↓`) because WCAG 2.5.7 requires it. |
| **Can opacity be changed?** | **Yes, in layers.** Text opacity (default **100 %**), edge strength, and a backplate opacity. Do **not** default below 100 % text or offer 25 % text presets. A black backplate needs roughly **≥ 55 %** opacity for white text to stay ≥ 4.5:1 even over pure white video; **65 %** gives about **7:1**. |
| **Background or window?** | Netflix and YouTube expose two boxes — a per-line *Background* and a whole-cue *Window* — which confuses people. We should ship **one** optional layer: **Backplate**, off by default, with a single opacity slider (default **65 %** when enabled). Shadow and outline are separate choices under **Edge**. |
| **How does Netflix actually do it?** | Per-profile **Subtitle appearance** on the web: Account → Profiles → profile → Subtitle appearance (`netflix.com/settings/subtitles`) → adjust in a live sample preview → **Save**; synced to the profile's devices. TV: pause → Settings → only **Size** and a few **Styles** where supported. Android: profile → Manage Profiles → Subtitle Appearance (auto-saves). Apple devices: Apple's own caption styles. No per-title style, no delay control, no position control. |
| **How do the others differ?** | YouTube gives deep styling in the player's Settings menu but no position, delay or presets. Prime Video is preset-based (up to four saved presets on web, where the device supports it). Apple offers polished system-wide styles with a preview, plus automatic subtitles (muted, skip-back, language mismatch). Plex leads on **language intelligence** (foreign-audio-only auto mode, forced/SDH preferences, manual override always wins, per-item offsets, auto-sync). VLC and mpv are power tools with every styling knob but no taste. |
| **Where should our panel open from?** | A pinned **Captions (CC) button in the player bar's right cluster** (after the volume slider, before Snapshot) opens a **392 px "Subtitles" popover** anchored above the bar. `C` keeps its current job of toggling the last subtitle track; clicking the button opens the panel (it does not merely toggle). The Tracks drawer's Subtitle column links to it for "Style, position & sync…". |
| **Live preview?** | **Yes — inside the panel.** A slim preview card uses the current frame (split bright/dark test areas), the **real current or next cue text** when available (so Cyrillic/Ukrainian shaping and wrapping are tested for real) and a localized sample otherwise. Every control updates the preview and the live video instantly; the sample text can be dragged vertically. |
| **What goes in Settings?** | **No sixth Settings page.** Settings → Playback gains a full-width **"Subtitles & captions"** card for behaviour only: preferred subtitle language, auto-show mode, SDH preference, auto-load matching sidecar files, remember-per-series, and a **Customize…** launcher that opens the *same* style editor in a dialog. Delay and track choice never live in Settings. |
| **What is the premium move?** | **Auto-raise above the controls** (and recentre beside the Tracks/Playqueue drawer) in ~180 ms, **never** per-cue animation; a **contrast guard** with one-click fix; a **cinema-safe lower position**; **per-file sync memory** with precise steppers; and (v1.1) **per-language / per-series memory**. |

**One-line rule for reviews:** *One CC button, one popover, four jobs — Track, Style, Position, Sync — with a live preview that is the same text the video will draw; persist style, forget delay per new file.*

---

## 1. What the players actually ship

### 1.1 Look, placement and where the controls live

| Service / player (checked Dec 2026) | Size & font | Edge / shadow | Background / window | Position & delay | Where styling lives |
| --- | --- | --- | --- | --- | --- |
| **Netflix** [D][C][V] | Web: **3 sizes** (Small / Medium / Large); **7 fonts** including cursive and small-caps faces; 8 text colours + text opacity. TV: 3 sizes + 4 styles where supported. | Drop shadow (default), raised, depressed, or uniform outline; 8 edge colours. | **Background** (box hugging each line) and **Window** (rectangular box around all lines), each with 8 colours + opacity; can be combined. | **None** (no position, no delay). | Profile-level **Subtitle appearance** page on web with a live sample over a cloudy background; **Save**. TV: pause → Settings → Size and Style. Apple devices use Apple's Style screen. Android app: Manage Profiles → Subtitle Appearance, auto-save, Restore Default Settings. |
| **YouTube (desktop)** [D][V][C] | Options: **Font** (7: proportional sans/serif, mono, mono serif, casual, cursive, small caps), **font colour** (8), **font opacity** (100/75/50/25 %), **font size** (50–400 %). Per-device: mobile uses the OS caption style; TV/console depends on the device. | **Character edge style:** drop shadow, raised, depressed, outline, none. | **Background colour** (8) + opacity (100/75/50/25/0 %); **Window colour** (8) + opacity (100/75/50/25/0 %). | **None**; no delay. Reset link in Options. | Player **Settings (gear) → Subtitles/CC → Options**, a floating panel over the playing video. |
| **Prime Video** [D][C] | Supported devices: text **size** and **colour** via Subtitles Settings. Web: **up to 4 saved presets** edited at Account & Settings → Subtitles. Player: font size + four presets. Roku / Apple TV defer to system captions. | Preset-dependent. | Preset-dependent. | None documented. | In-player **Subtitles & Audio → Subtitles Settings**; account page at `amazon.com/gp/video/settings/subtitles`. |
| **Apple (tvOS / iOS)** [D][C] | Existing caption styles, or **Edit Styles → create new**: Font, size, colour. | **Edge style** + **highlight**. | **Background colour and opacity**. | Text opacity; **no position, no delay**. | **Settings → Accessibility → Subtitles & Captioning → Style** (system-wide, used by supported apps; some apps such as Netflix use their own settings on non-Apple devices, and Apple TV offers an SDH toggle on the same screen). Built-in presets + custom styles. |
| **Disney+** [D][C] | **"Subtitle Styling"** panel: font, size, colour, background and more depending on device; on iOS/Android and Apple TV/Fire TV it hands off to OS caption settings. | Device/system. | Device/system. | No position or delay. | Web/TV: pause → **Audio & Subtitles → gear → Subtitle Styling**. | 
| **Plex** [D] | Per client (Web Player): **Subtitle Colour, Subtitle Position, Subtitle Size** — for client-side rendered text subtitles only (not burned-in / server-rendered; image formats keep their look). | Not user-configurable in Web Player settings. | Not user-configurable in Web Player settings. | **Position: yes** (web). Delay: per-item **offsets** and Auto-Sync (see §4). | Plex Web → Settings → Player (per client). Track/language rules are account-level (see §1.2). |
| **Infuse (Firecore)** [D] | **Subtitles** tab in playback settings: track list, **appearance**, **position**, **offset**, encoding. Some embedded/styled or image-based formats have limited adjustment. | Format-dependent. | Format-dependent. | **Position: yes. Offset: yes.** | While playing: gear (iOS/macOS) or swipe down (Apple TV) → **Subtitles** tab. Also OpenSubtitles "Get More…" and same-folder name matching. |
| **VLC 3 (desktop)** [S][D] | Simple prefs: **relative font size** (Auto, Smaller, Small, Normal, Large, Larger), font, text colour, outline thickness (None / Thin / Normal / Thick), outline colour. All prefs: absolute/relative size, text opacity (0–255), bold. | Outline on/off (default thickness 4, black), shadow toggle (default opacity 128/255 when enabled, angle/ distance in All prefs). | Background toggle (default 0; switching it on sets opacity 128/255 ≈ 50 %, colour black). | **Position: `sub-margin`** (default 0). **Delay: hotkeys** (±). | Tools → Preferences → **Subtitles / OSD** (Simple); All prefs exposes every colour/opacity. |
| **mpv** [S][D] | Every property is a CLI option: `sub-font`, `sub-font-size` (default 38 at a 720-height reference), `sub-bold`, `sub-italic`, `sub-spacing`, `sub-line-spacing`, `sub-color` (#RRGGBBAA), `sub-blur`. | `sub-outline-size` (default 1.65), `sub-outline-color`, `sub-shadow-offset` (default 0 = no shadow), `sub-shadow-color`, `sub-border-style` = outline-and-shadow / opaque-box / background-box. | `sub-back-color` (also shadow colour) with alpha; `opaque-box` pads per line, `background-box` boxes the whole cue. | **`sub-pos`** (0–150, 100 = default), **`sub-margin-y`** (default 34), **`sub-margin-y-offset`** (default 0; explicitly intended for runtime raising above controls), `sub-align-y`, `sub-align-x`; **`sub-delay`** (seconds, negative allowed), `sub-ass-override`. | `mpv.conf` / `input.conf` / IPC properties. No built-in GUI editor. |
| **Windows 11 (system captions)** [D][C] | Settings → Accessibility → Captions: **Caption style** presets menu with a **preview**; **Edit** for text colour, opacity, size, font and effects, plus **Background** and **Window** tabs; saved automatically. | Text effects. | Background and window colour/opacity. | No position or delay. | OS accessibility settings; used by apps that opt in. Good reference for the *preview + tuner* pattern, not for our player's own style. |

### 1.2 Tracks, language, auto rules, memory and sync

| Service / player | Track selection | Auto / language rules | SDH / forced / default | Memory | Sync |
| --- | --- | --- | --- | --- | --- |
| **Netflix** [D] | In-player **Audio & Subtitles** menu (click/tap or arrow keys; "Other" reveals all languages). | Subtitles can appear for foreign-language dialogue **even when subtitles are off**. Subtitle/audio preferences are **not saved** for most Kids titles viewed from an adult profile. | **SDH badge** on the title page; if no SDH exists the track may be dialogue-only. | Preferences per profile; appearance per profile. | None. |
| **YouTube** [D] | **CC** button toggles captions; gear → Subtitles/CC for languages (including auto-translate). | Creator/auto captions; no auto rules beyond last choice. | CC vs auto-generated captions. | Default format kept until Reset. | None. |
| **Prime Video** [D][C] | Subtitles & Audio menu; subtitle presets (up to 4). | Presets only. | SDH tracks listed by language. | Saved presets. | None. |
| **Apple** [D] | Track list from player. | **Automatic subtitles** (default on in supported apps): show when **volume is muted**, **on skip back** (up to 30 s on Apple TV), and **when languages don't match**; subtitle language can be **Auto**; newer iPhones can generate/translate subtitles on-device. | **Closed Captions + SDH** toggle in Settings. | System settings; per-app overrides exist. | None. |
| **Plex** [D] | Choose track in player or pre-play; manual choice **always overrides** automatic selection and never changes back. | **Automatically select** tracks for preferred languages; **Auto-Select Subtitle Mode**: *Manually Selected* / *Shown with Foreign Audio* / *Always Enabled*. Unknown language = no match. | **SDH search preference**: prefer non-SDH (default), prefer SDH, only SDH, only non-SDH. **Forced search preference** equivalents. MKV **forced flag** is used to translate foreign dialogue even when primary audio is in the preferred language; the **default flag is ignored**. | Per-item manual override; account language settings. | Per-item **offsets** for external text subs (±50/100 ms); **Auto-Sync** (Plex Pass; analyzed files, SRT/external only) toggled in player. |
| **Infuse** [D] | Subtitles tab; embedded, local (same name + language suffix), OpenSubtitles live download; "Get More…"; delete downloaded by swipe. | "Show Subtitles" default in Settings; otherwise none. | Languages listed; SDH not specially handled in docs. | Last track/offset remembered by the app; per-item settings. | Offset yes; no auto-sync. |
| **VLC 3** [S] | Subtitle menu; `sub-language` preferred language; autodetect sidecars on by default (fuzzy score 3; folders `.\subtitles`, `.\subs`). | Preferred subtitle language only. | `sub-autodetect-file`; no SDH/forced logic. | Not per-series. | Hotkeys for subtitle delay. |
| **mpv** [S] | `sid`, `slang` for auto selection, `secondary-sid` for a second simultaneous track. | Language preference list (`slang`/`alang`) and heuristics; `sub-auto` for sidecars. | No SDH/forced preference UI (flags visible via `track-list`); `sub-filter-sdh` can strip SDH additions (destructive). | Watch-later config can restore subtitles and options if enabled. | `sub-delay`; default `z`/`Z` = ±0.1 s; Ctrl+Shift+←/→ sync to next/previous subtitle. |

**What the table says.** Streaming services optimise for *one account-wide look* (usually profile-level or OS-level, with a preview and a reset). Desktop players optimise for *file-level control* (track, delay, position, override). Nobody combines the two cleanly for a casual Windows user: Netflix makes you leave the video and use an account page; VLC and mpv bury the good options in expert dialogs. **That gap is our opening.**

---

## 2. Styling in detail

### 2.1 Size — fewer steps than YouTube, more than Netflix

| Source | Steps | Notes |
| --- | --- | --- |
| Netflix [C] | **3** (Small / Medium / Large) | Large "takes up a huge chunk of the screen"; Medium suits most people. Coarse on a desktop where the window can be 800 px or 4K. |
| YouTube [D][V][C] | **9** (50, 75, 100, 125, 150, 175, 200, 300, 400 %) | Covers low vision, but 9 radio items is a long list; 50 % and 400 % are rarely useful. |
| VLC [S] | **6** relative sizes: Auto, Smaller, Small, Normal, Large, Larger | Stored as a divisor of video height (values 20/18/16/12/6); relative to picture height, which is why it survives fullscreen. |
| Apple [D] | Continuous-ish size inside a style | Not enumerated on the help page. |
| mpv [D] | Continuous `sub-font-size`; default **38** at a 720-height reference | Scales with window height by default (`sub-scale-by-window=yes`). |
| BBC guidelines [D] | Authored **8 %** of picture height; TV presentation may reduce to **0.6–0.8×**; phones ×1 | The reference for living-room legibility. |

**Recommendation [R]: six steps — 80 / 100 / 125 / 150 / 175 / 200 %, default 100 %.** Keep our canon 24/30 px at a 720-height stage as 100 % (3.3 % of height). Lower steps let people shrink busy subtitles; 200 % = 48 px at the 720 reference (6.7 % of height), inside the FCC's standard-pen ceiling (1/15 of safe-title height ≈ 6.7 %) and BBC's TV presentation band. Size is **relative to stage height**, so fullscreen and 4K scale automatically; floor absolute rendering at ~16 px so an 800×500 window never becomes unreadable.

### 2.2 Font — three sans faces, not seven novelties

- Netflix [C] lets users choose seven fonts including a cursive face and a small-caps face; YouTube [D][V] has a similar set including casual, cursive and small capitals. VLC, Infuse and mpv can use any installed font. The FCC requires decoders to support eight font *styles* and let viewers choose [P], but that is a 2000s caption-decoder checklist, not a design target.
- Legibility research and broadcaster practice point the other way: BBC uses clean sans faces with strong contrast and reserves colour/italics for meaning [D]; Netflix's own timed-text guide specifies **Arial as the generic proportional sans-serif placeholder**, white text, relative sizing so 42 characters fit across the picture [D].
- Cursive, small-caps and display faces hurt at TV distance and with long Ukrainian words; arbitrary system fonts create QA risk (missing Cyrillic, odd metrics, broken line breaks).

**Recommendation [R]: three choices — Segoe UI Semibold (default), Arial, Verdana.** All ship with Windows, cover Latin and Cyrillic (including `Є І Ї Ґ`), and are metrically stable. Keep the canon **600 weight**; do not add a weight slider. Keep author italics for emphasis. No font upload in v1. The ASS/embedded-font path stays under the author-style rule in §2.7.

### 2.3 Colour — high-luminance swatches, text opacity in the right place

- Netflix/YouTube [C][D] offer eight colours (white, black, red, green, blue, yellow, magenta, cyan) for text, background and edge. The FCC lists the same eight as a minimum [P]. BBC uses **white on black** as the norm and yellow/cyan/green mainly to identify speakers [D].
- Red and blue on a dark/translucent plate have weak luminance contrast; black text only works on a light box. Those are rarely what a viewer wants.
- Text opacity: YouTube [V] offers 100/75/50/25 %; Apple [D] exposes text opacity; VLC [S] exposes 0–255. Transparent text over an unknown picture is the fastest way to make subtitles unreadable.

**Recommendation [R]: five swatches in v1 — White `#FFFFFF` (default), Cream `#FFF1D6`, Soft Yellow `#FFE27A`, Cyan `#9EEBFF`, Soft Green `#B8F5C8`.** All are used for *subtitle content*, never for our theme accent. **Text opacity** is a slider from 50–100 % (step 5), default **100 %**, and lives in the **Fine-tune** group so nobody lowers it by accident. No custom hex picker in v1; if requested, put it behind a "Custom colour…" disclosure later.

### 2.4 Edge — shadow, outline or nothing

The options seen in the wild:

| Effect | Where seen | Verdict |
| --- | --- | --- |
| **Soft shadow** | Netflix default; mpv `sub-shadow-offset` + `sub-blur`; our canon `text-shadow` | **Default.** Elegant, invisible when done right, needs no box. |
| **Outline / stroke** | Netflix "Uniform"; YouTube "Outline"; VLC outline thickness (None / Thin / Normal / Thick); mpv `sub-outline-size` 1.65 default | **Offer as second choice.** Maximum legibility over bright scenes; reads more "broadcast" than "cinema". |
| **Raised / depressed bevel** | Netflix and YouTube legacy options; old TV decoders | **Do not ship.** Dated 3D look, adds no contrast and looks cheap. |
| **Highlight** | Apple's style editor | Not needed for us. |
| **Raised/Depressed** | YouTube | Skip. |

**Recommendation [R]:** **Edge = Shadow (default) / Outline / Off**, with **Strength = Thin / Normal (default) / Thick**. Edge colour is always black (maximum luminance contrast over any scene ≤ a dark box); no edge colour picker in v1. Default **Shadow · Normal** is a soft, double-layer dark shadow that follows the glyph shapes (in mpv: outline-and-shadow with a small outline, small offset and slight blur; in preview: matching `text-shadow`). Default **Off** is available for people who want raw text over clean scenes.

### 2.5 Background and window — collapse two confusing layers into one "Backplate"

- Netflix and YouTube [C][D] both expose **Background** (hugs each line) *and* **Window** (a rectangle around the whole cue). How-To Geek's Netflix guide had to explain the difference with a blue box versus a yellow box; most users do not need two overlapping boxes.
- mpv [D] implements them as `sub-border-style=opaque-box` (per-line tight box) and `background-box` (box around all lines), coloured by `sub-back-color` with alpha; VLC [S] has a single background toggle that jumps to **128/255 ≈ 50 %** opacity when enabled — too weak for worst-case video.
- **Contrast math [R/P].** White text over a black plate at opacity *a* on a pure white scene gives: 50 % → **3.98:1** (fails WCAG AA 4.5:1), 55 % → **4.76:1**, 60 % → **5.74:1**, **65 % → 6.98:1**, 70 % → 8.52:1. So if a plate is the only protection, **55 % is the floor and 65 % is a comfortable default**.

**Recommendation [R]:** one **Backplate** switch, **Off by default**. When On: black, **Opacity 0–100 % in 5 % steps, default 65 %**, hugging the whole cue block with ~8×4 px padding. Drop the separate Window control. The preview and real subtitles draw the same shape.

> **Engineering honesty (mpv).** libass boxes are **rectangles**; there is no corner-radius option in mpv. Our preview must not show rounded corners that the video will not have. v1 therefore ships a **square "caption matte"** (radius 0). If "rounded everywhere" is read as absolute for subtitles too, either keep Backplate as Edge-only (shadow/outline) in v1 and defer plates, or budget a custom cue-overlay renderer for v1.1. Do not fake it in CSS.

### 2.6 Line height, line length and wrapping

- Canon: **24/30 px → 1.25 line-height**, 600 weight, centred. mpv exposes `sub-line-spacing`; libass spaced lines are the reason long two-line cues still read cleanly.
- **Line length:** BBC online: max **68 % of the width of a landscape 16:9 video** (90 % for 4:3), max **2 lines** landscape and **3 lines** vertical; broadcast/Teletext: 37 characters. Netflix timed text: **42 characters per line**, reading speed **20 cps adult / 17 cps children** [D]. FCC: 16:9 caption row ≤ 32 characters, at most 4 rows [P].
- **Recommendation [R]:** caption block max-width **68 % of stage width**; at 1280 px that is ~870 px, well under two-line limits at 100 %. Let libass wrap at measured width (`sub-margin-x`), never by a hard character count. **Do not expose line-height in v1** — one 1.25 rhythm is enough; it belongs in Fine-tune only if users ask. Auto-raise must not re-wrap lines mid-sentence (transform/offset, not width change).

### 2.7 What can actually be restyled (and the ASS/bitmap rule)

mpv's manual is blunt: *"Changing styling and position does not work with all subtitles. Image-based subtitles (DVD, Bluray/PGS, DVB) cannot be changed for fundamental reasons."* [D]

| Track kind | Our Style controls | Position | Delay | What the panel must say |
| --- | --- | --- | --- | --- |
| External / sidecar SRT, WebVTT; plain-text embedded subs | **Yes** | **Yes** | **Yes** | Normal controls. |
| ASS / SSA (styled, typeset, signs, karaoke) | **No by default.** mpv `sub-ass-override=scale` (default) preserves the script's styling while allowing size scaling. A **"Use my style for styled subtitles"** switch (default Off; mpv `force`/`yes`) overrides it after a one-line warning. | Only with override | **Yes** | Show a muted note: *"This track has its own styling. Turn on 'Use my style' to override it."* |
| PGS, VobSub, DVB bitmap subs | **No** | **No** | **Yes** | Show a note in the panel and a badge in the track list: *"PGS keeps its own look and position. You can still change timing."* Style controls are disabled with the reason, not silently ignored. |
| Burned-in (hardsub) | No | No | No | Nothing to select; do not pretend to detect it. |

**Rule:** the Tracks drawer and the Subtitle panel read the selected track's `codec`, `external`, `forced`, `hearing_impaired`, `default` and `lang` from mpv's `track-list`; the panel adapts (disables what cannot work, explains why). Never show an enabled slider that does nothing.

---

## 3. Placement, movement and safe areas

### 3.1 Why streaming services do not let you move subtitles

Netflix (web, TV, Android), YouTube, Prime Video, Apple, Disney+ and Plex's modern clients have no position control [D/C]. Their subtitles are produced by the service to a fixed safe area, and on TVs the same area is burned into the title's timed-text spec; moving captions would collide with the broadcaster's lower-thirds, tickers or each other. Local files are different: letterboxed films, vertical videos, fansubs with signs at the top, and desktop windows with our own bottom bar all create real collisions. VLC (`sub-margin`), mpv (`sub-pos`, `sub-margin-y`, `sub-align-y`, `sub-margin-y-offset`), Plex Web (**Subtitle Position**) and Infuse (**position**) all expose movement for this reason.

### 3.2 Our geometry today (and a small discrepancy to fix)

- [design.md](../design.md) §4.2: subtitles are centred; when the bottom overlay is visible the subtitle block clears it by **at least 128 px**; when hidden it drops to a **48 px** safe margin.
- The typography table in the same document says **bottom at 236 px** when the overlay is visible (the overlay band is 112 px: 8 + 24 + 8 + 72). 112 + 128 = 240 px; treat **236–240 px** as the same rule. Record one number (recommend **240 px**) in `design.md` before implementation.
- With the Tracks or Playqueue drawer open, the subtitle block recentres in the **visible video area left of the drawer** (the Ion Prism mock already does this). Keep that.
- Z-order: video → subtitles → scrims → title → seekbar/controls → drawers/popovers. The Subtitle popover sits above the scrim and keeps the overlay awake.

### 3.3 Recommended positioning model

| Element | Recommendation [R] |
| --- | --- |
| **Default anchor** | Lower-centre, bottom edge **48 px** above the stage bottom when the overlay is hidden; **auto-raised** to clear the visible bottom band by the existing clearance (≈ 240 px above stage bottom) while it is shown. |
| **Presets** | **Lower (default) — Middle — Upper.** Lower = 0 % lift; Middle ≈ 35 % of stage height; Upper ≈ 70 % lift (top third, clear of the title block at top-left). |
| **Fine-tune** | **Height** slider, **0–70 % above lower anchor**, step 2 %, value readout, default **0 %**. Disabled when not applicable (bitmap/ASS without override). |
| **On-screen drag** | Only while the Subtitle panel is open (or via a 3-dot grab pill that appears beside the live cue when the panel is open): drag the cue, or the sample in the preview, **vertically only**; 4 px threshold; snaps within 2 % to Lower / Middle / Upper; **Esc cancels and restores**; double-click resets to Lower; no horizontal drag. |
| **Keyboard nudge** | **`Alt+↑` / `Alt+↓`** nudge the position by **2 %** (Shift = 10 %), announced with an OSD/toast ("Subtitle position 35 % · Middle"). `Alt` keeps ordinary ↑/↓ volume untouched. |
| **Persistence** | Position is part of the saved personal style (profile), not per file. Track and delay are per file. Per-language positions are a v1.1 idea, not v1. |

### 3.4 Auto-raise above controls — yes, with limits

- **Yes, we should auto-raise.** mpv ships `--sub-margin-y-offset` specifically because scripts "avoid subtitle/UI overlap"; its manual says to use it for *dynamic* changes and `sub-margin-y` for persistent ones [D]. Our design already requires subtitles to clear the overlay; doing it as a smooth offset rather than a re-layout is the premium way.
- **Rules [R]:**
  1. When the bottom band appears, the subtitle block translates up by the **minimum** amount needed to reach its visible-bottom clearance (240 px). If the user's custom lift already clears it, **nothing moves**.
  2. Animate **transform/offset only** — never width, wrap or font metrics. Duration **180 ms**, `cubic-bezier(0.2, 0, 0, 1)`; lowering back **200 ms** when controls hide. It may run alongside the existing 200 ms overlay fade.
  3. Never animate **per cue**. Cues appear and disappear as authored; no fade, bounce, scale, typewriter or glow.
  4. Opening the Subtitle panel keeps the overlay visible and the subtitles raised; closing the panel restarts the existing 2.5 s auto-hide timer.
  5. Drawer opens: besides raising, shift the centre horizontally to the visible video area over the same 180–200 ms; do not reflow the Tracks drawer or the top bar.
  6. **Reduced motion / Windows "Animation effects = off":** all of the above become instant (or a ≤ 100 ms opacity swap). Drag remains 1:1 with the pointer because it is direct manipulation, not decorative motion.
- **Cinema detail (v1.1):** when the video is letterboxed (e.g., 2.39:1 inside 16:9) and the lower bar is tall enough for the cue, prefer placing the Lower anchor inside the black bar so captions cover no picture; raise out of it only when the overlay band arrives. This needs a video-rect calculation and must not fight the auto-raise. Prototype before promising.

---

## 4. Sync and subtitle delay

| Player | What exists | Gap we can fill |
| --- | --- | --- |
| Netflix, YouTube, Prime, Apple, Disney+ [D] | Nothing. Streaming timing is fixed during production. | — |
| VLC [S] | Subtitle-delay hotkeys (increase/decrease); no visible per-track stepper. | Fine. |
| mpv [D] | `sub-delay=<sec>` (float, negative allowed); default keys `z`/`Z` step ±0.1 s; Ctrl+Shift+←/→ jumps to previous/next subtitle. | Perfect engine; needs humane UI. |
| Plex [D] | Per-item offsets for **external text-based subs only** in 50/100 ms steps, reset to zero; **Auto-Sync** for analyzed files + SRT (Plex Pass) during playback. | Plex's scope is a good warning: embedded/bitmap subs and burned-in subs are different beasts. mpv's `sub-delay` shifts the whole subtitle stream, including bitmap tracks, which is an advantage. |
| Infuse [D] | Offset control in the Subtitles tab. | — |

**Recommendation [R]:**

- **Scope:** per **file + track**; stored with our per-file resume data (mpv's watch-later options can carry `sub-delay`, `sid`). Opening a different file starts at **0.0 s** unless we saved a delay for that exact file/track fingerprint. Never a global delay; never in Settings.
- **Control:** stepper `[ −0.1 s ]  [ +0.3 s ↺ ]  [ +0.1 s ]`. Click **−/+** = ±0.1 s; **Shift-click** = ±0.5 s; press-and-hold repeats after 400 ms; clicking the value or the ↺ resets to **0.0 s** instantly. Range ±30 s. Value uses tabular numerals, fixed width, one decimal.
- **Feedback:** each change shows a short pill in the top-right of the stage (`Subtitle delay +0.2 s`) for 1.2 s and updates the real cue immediately (no seek required).
- **Keys:** `Z` = −0.1 s, `Shift+Z` = +0.1 s (mpv muscle memory); inside the panel, ←/→ on the stepper changes ±0.1 s and Shift+←/→ ±0.5 s, Home resets. Document in the shortcut sheet; do not bind them over text fields.
- **Out of scope for v1:** Auto-Sync (audio analysis). Plex requires server-side analysis and a subscription; a local equivalent is feasible offline later, but it is a separate feature with clear expectations ("works with external text SRT, may fail on music/effects").

---

## 5. Tracks, language and memory

### 5.1 What good selection looks like (Plex is the model)

Plex's account documentation is the clearest public specification [D]:

- Turn on **Automatically select** tracks in preferred languages; manual choices always win and stick.
- **Auto-Select Subtitle Mode:** *Manually Selected* · *Shown with Foreign Audio* · *Always Enabled*.
- Separate preferences for **SDH** and **Forced** in on-demand search; the MKV **forced** flag is used to show translation for foreign dialogue *inside* a same-language film; the **default** flag is ignored; tracks with unknown language never match.
- Local environments: sidecar subtitles are named after the video with language suffixes (`Movie.2010.uk.srt`, `Movie.2010.en.srt`) — Infuse and VLC both document this pattern [D][S].

### 5.2 Recommended selection order [R]

When a file opens, pick the subtitle track in this order:

1. **Explicit per-file choice** the user made last time for this file (including **Off**). Never override a manual choice.
2. **Auto-show rule** (Settings → Playback): if Auto-show is *Foreign audio only* (default) and the selected **audio track's language differs from the preferred audio language** (or is unknown, or the subtitle language is the preferred one), try the **preferred subtitle language** track. If Auto-show is *Always*, always try the preferred subtitle language. If *Off*, skip to step 4.
3. **Forced track in the audio language**, when the audio language matches the preferred audio language: this is the "aliens speak a foreign language in an English film" case. Show ONLY the forced track, not the full subtitle track.
4. Otherwise **Off** — never surprise the viewer with full subtitles when the rule does not ask for them.
5. Tie-breakers among same-language candidates: **Standard (non-SDH) before SDH** by default (user can change the SDH preference); non-forced full track for full-subtitle cases; container `default` flag only as the last tie-breaker; prefer embedded over sidecar when both are equal? Prefer **external sidecar** only if the user loaded it explicitly; otherwise embedded. Sort the visible list by language (UI locale), then embedded → external, with badges.

**Matching languages:** normalise ISO 639-1/2 codes and track titles (`uk`/`ukr`/`Ukrainian`/`Українська`, `en`/`eng`/`English`); unknown = no match. The list shows **native names + UI-language name** in the secondary line when they differ (e.g., "Українська · Ukrainian · SRT · External").

### 5.3 Badges and labels in the track list

Use the metadata mpv already returns (`track-list`): `lang`, `title`, `codec`, `external`, `forced`, `hearing_impaired`, `default`, `selected`.

| Badge | Meaning | Shown when |
| --- | --- | --- |
| `SRT` / `ASS` / `PGS` / `VobSub` | Format | Always (format badge, like the Tracks drawer already specifies) |
| `SDH` | Subtitles for Deaf and hard of hearing (includes sound cues / speaker IDs) | `hearing_impaired` flag, or title contains "SDH"/"Hearing Impaired" |
| `Forced` | Only foreign-language dialogue / on-screen text | `forced` flag or title says "Forced" |
| `Default` | Container's default disposition | `default` flag (tie-breaker only) |
| `External` | Sidecar file loaded from disk | `external` flag |

Do not label a track just "English" if it is actually "English (Forced)" — that is how users end up with half-translated films. No "remove SDH descriptions" filter in v1; mpv's `sub-filter-sdh` is destructive and belongs to an advanced popover at most.

### 5.4 Memory: three different things called "per-language memory"

| Kind | What it means | Verdict |
| --- | --- | --- |
| **Preferred language** | Global: "I want Ukrainian subtitles when subtitles are shown." | **v1. Settings → Playback.** Default: UI language (English or Ukrainian). Options include any installed UI language plus **Original audio** and **Any**. |
| **Per-file memory** | Reopening a file restores the exact track (including Off) and delay. | **v1.** Resume data keyed by file path + size/mtime + track fingerprint. Manual choice beats auto forever (Plex rule). |
| **Per-series / per-language memory** | Picking "Українська" on S01E01 auto-picks it on S01E02; or a style override that applies only to Ukrainian cues (e.g., +15 % size for Cyrillic-heavy lines). Netflix does not offer per-language styling; Plex does per-item not per-series. | **v1.1.** High-value, low-risk differentiator for a local player. Requires series grouping (folder + season/episode pattern). |
| **Secondary subtitles** | Two subtitle tracks at once (mpv `secondary-sid`). | **v2.** Risks overlap, doubles reading load and breaks placement; keep out of the main panel. |

---

## 6. Readability, contrast, platform norms, and what NOT to do

### 6.1 TV distance vs desktop monitor

| Context | Typical distance | Relative subtitle size | What it means for us |
| --- | --- | --- | --- |
| Desktop / laptop window [R] | 50–80 cm | ~3–4 % of picture height (our 24 px at 720 = **3.3 %**) | 100 % default is right; 80 % is the smaller option; do not start at VLC/mpv's larger defaults (mpv 38/720 = 5.3 % looks heavy on a desktop). |
| 1080p/4K window on a monitor | 60–100 cm | scales with window height in mpv | 100 % stays proportional; 125–150 % for long sessions or tired eyes. |
| TV / sofa [D/P] | 2–3 m | BBC TV presentation **4.8–6.4 %** (0.6–0.8 × 8 %); FCC standard pen ≤ **6.7 %** | Our **150–200 %** steps (5.0–6.7 % at 720) reach this band. Mention "200 % for the sofa" in the Size tooltip/help, not a separate "TV mode" switch. |

### 6.2 Contrast and standards — what applies and what does not

- **WCAG 2.2 SC 1.4.3 [P]:** text needs **4.5:1** contrast against its background (3:1 for large text ≥ 18 pt / 24 px, or ≥ 14 pt bold). This applies to our Settings labels, panel text and timecodes directly (**our five themes already pass AA/AAA per [design.md](../design.md)**). For the subtitle *content* itself, the background is moving video, so a single ratio cannot be computed; the way to honour the intent is to guarantee a dark local background via edge or backplate.
- **Backplate numbers [R]:** see §2.5 — 50 % black over white gives **3.98:1**, 55 % → **4.76:1**, 60 % → 5.74:1, **65 % → 6.98:1**. This is why 65 % is the default and opacities below 55 % get a gentle warning when no edge is on.
- **WCAG 2.2 SC 2.5.7 Dragging Movements [P]:** any drag function must have a **single-pointer, non-drag alternative**. Our draggable subtitle position is fully covered by presets, slider, keyboard and toasts.
- **WCAG 2.2 target size (minimum 24×24) [P]:** we use **40×40** controls, consistent with our canon; segmented options inside the panel should be ≥ 40 px tall.
- **BBC guidelines [D]:** white on black default; max two lines landscape / three vertical; 68 % width online; avoid coloured backgrounds; use colour sparingly for speaker identification; bottom default, top when the lower frame is busy.
- **FCC 47 CFR 79.102 [P]:** decoder must let viewers choose size (small/standard/large), 8 fonts, 8 colours, foreground/background opacity, edges; standard pen ≤ 1/15 of safe-title height; max 4 rows, 32 chars/row at 16:9. Useful sanity bounds (our 200 % ≈ 1/15; our 2-line/68 % is stricter).
- **Netflix timed-text requirements [D]:** 42 characters/line, 20 cps (17 for children), Arial-like proportional sans, white, bottom-heavy pyramid breaks. This informs our wrapping width; we do not enforce reading speed on local files.

### 6.3 What NOT to do

1. **No cursive, small-caps, casual or display fonts; no raised/depressed bevels; no gradients, neon, theme-accent or glow on subtitle text.** Netflix and YouTube show these exist; they are novelty, not readability.
2. **Don't ship two overlapping boxes** ("Background" + "Window"). One Backplate. YouTube's and Netflix's dual-box model needs an explainer; ours should not.
3. **Don't default text below 100 % opacity** and don't put 25 % presets in the main row. Text opacity belongs in Fine-tune with a contrast warning when it drops below 90 % with Edge Off / Backplate Off.
4. **Don't make dragging the only way to move subtitles.** No drag-only, no hidden gestures, no hover-only controls (WCAG 2.5.7 and the project's own ui-principles).
5. **No per-cue animation** — no fading lines in, bouncing to attention, typewriter reveals, scale on reveal or animated highlights. Subtitles are reading tools; motion only follows the controls/drawer.
6. **Don't save delay globally or silently.** Delay is per file/track; a new file starts at 0.0 s. Auto-changing delay without an explicit action is forbidden.
7. **Don't override ASS/SSA styling or touch bitmap tracks by default.** Respect authored typesetting; show the reason when controls do not apply instead of dead controls.
8. **Don't copy YouTube's nine sizes / five-percent-opacity rows or VLC's 30-checkbox Advanced preferences into the panel.** Six controls, one quiet Fine-tune group, no "Expert" mode.
9. **Don't auto-enable subtitles unconditionally**, don't auto-select an unknown-language track, don't hide SDH tracks, and don't label a Forced track as a full subtitle.
10. **Don't put subtitle position/delay in Settings**, don't add a sixth Settings page for styling, and don't duplicate the style editor between player and Settings (settings-ia rule: live controls stay where they are used; Settings holds defaults).
11. **Don't let subtitles cover the control band, the seekbar, the Tracks/Playqueue drawer, the title block or the seek-preview thumbnail**; don't jump them between states instantaneously while the overlay fades; don't let auto-raise rewrite line breaks.
12. **Don't size captions in fixed pixels that break in fullscreen/4K/125–150 % DPI**, and don't reset the user's chosen size on entering fullscreen. Scale relative to stage height; floor at ~16 px.
13. **Don't copy Netflix's 3 coarse sizes on desktop or its "leave the video to go to Account → Profiles" flow.** Those are account-system compromises, not UX ideals.
14. **Don't use hover-only or tiny steppers.** ± buttons are 40×40; value is clickable to reset; Shift and hold are taught in tooltips, not required to discover the basic action.

---

## 7. The recommended Subtitle panel for our app

### 7.1 How Netflix's real flow works (so we know what we are improving)

| Platform | Exact flow [D/C] | What we keep / change |
| --- | --- | --- |
| **Web browser** | Sign in → **Account → Profiles → choose profile → Subtitle appearance** (`netflix.com/settings/subtitles`) → tweak with a **live sample preview** over a cloudy picture → **Save** → open/resume the title. Settings sync to the profile across signed-in devices. Not available in some countries when the profile's primary language is Arabic or Hebrew, and some older devices ignore them. | **Keep:** profile-level saved style, live sample preview, reset. **Change:** settings live in the player, no account trip, no page reload; style is independent from per-file track and delay. |
| **TV / streaming device** | Pause → player controls → **Settings** → choose **Size** and **Style** (if the gear is missing, the device/language does not support appearance). May need Netflix app restart or Get Help → Reload. | **Keep:** panel anchored to the controls. **Change:** full styling everywhere, consistent with web, not a reduced TV subset. |
| **Android app** | My Netflix → profile → **Manage Profiles** → profile → **Subtitle Appearance** → choose settings (auto-saves) → **Restore Default Settings**. Applies only to Android mobile. | **Keep:** auto-save + explicit reset. **Change:** one profile, sync everywhere. |
| **Apple devices** | Netflix directs users to Apple's **Settings → Accessibility → Subtitles & Captioning → Style**; styles are system-wide and can be overridden per app. | We own our style; no OS hand-off needed. |

### 7.2 Where the panel opens from, and how it relates to Tracks and Settings

| Surface | Job | Changes / notes |
| --- | --- | --- |
| **Captions (CC) button — pinned, right cluster** | Opens the **Subtitles** popover. | Order: Volume icon + slider → **Captions** → Snapshot → Fullscreen → Total time. 40×40, custom CC glyph (speech-box with two bars / "CC" caps). Active state: **`accent` glyph + small 6 px accent dot** when a subtitle track is showing; normal white when a track exists but is off; 45 % muted when the file has no subtitle track at all (still clickable to load one). Tooltip **"Subtitles (C)"**. Never moves into More; add **Captions** to the pinned list in [toolbar-customization.md](toolbar-customization.md). At narrow widths the existing responsive rule shrinks the volume slider first; Captions never collapses. |
| **`C` shortcut** | Unchanged toggle: turns the last-used subtitle track on/off with a short OSD toast ("Subtitles on · Українська" / "Subtitles off"). If no subtitle was ever selected and tracks exist, `C` opens the panel and focuses the first track. | Clicking the CC button **opens the panel**; it does not toggle. `Esc` closes panel and returns focus to the CC button. |
| **Subtitle popover** | Track, Style, Position, Sync, Reset — all live. | 392 px wide, anchored 8 px above the bottom band, right-aligned to the CC button; 16 px radius; `surface`; 1 px `hover` border (60 %); shadow `0 16px 48px rgba(0,0,0,.55)`; max-height `calc(100% - 160px)`, internal scroll. Fullscreen: bottom offset 128 px. Overlay stays visible while open. |
| **Tracks drawer — Subtitle column** | Canonical multi-column list (Subtitle / Audio / Video) and **Load subtitle…**. | Keep rows, check marks, badges and empty states. **Remove the delay stepper from the drawer** (it moves to the panel; one home per job). At the column footer add a 40 px text button **"Style, position & sync…"** that opens the same Subtitle popover (closing the drawer or leaving it open beside it; recommend closing the drawer so the stage is clear). |
| **Settings → Playback → "Subtitles & captions" card** | Behaviour and defaults only (see §8). | Full-width card after the existing Playback cards. Its **Customize…** button opens the same Style editor in a 420 px dialog with the same preview. No duplicated inline sliders. **No sixth Settings page in v1.** |
| **More menu** | Nothing subtitle-specific required. | CC is pinned; avoid duplicate entry points. If an entry is ever needed for discoverability, label it "Subtitles…" and open the same popover. |

### 7.3 Panel wireframe (392 px)

```text
┌──────────────────────────────────────────────────────┐
│  Subtitles                          Українська · SRT  ✕ │  header 48 px
├──────────────────────────────────────────────────────┤
│  ┌────────────────────────────────────────────────┐  │
│  │  bright half ░░░░░░  │  dark half ▒▒▒▒▒▒▒▒▒▒▒  │  │  preview 136 px, radius 12
│  │        “Найтехіші миті говорять найголосніше.”  │  │  = current frame / two-tone
│  │                  ⋮ drag ⋮                       │  │  sample, live cue when playing
│  └────────────────────────────────────────────────┘  │
│                                                      │
│  TRACK                                               │
│   ○  Off                                             │
│   ●  Українська   SRT · External                ✓    │
│   ○  English (SDH)   SRT · SDH                       │
│   ○  English   PGS                                   │
│   +  Load subtitle…                                  │
│                                                      │
│  STYLE                                               │
│   Size        [ 80 | 100 | 125 | 150 | 175 | 200 ] % │  default 100
│   Font        [ Segoe UI Semibold              ▾ ]   │
│   Colour      ●  ●  ●  ●  ●            White         │  five swatches
│   Opacity     ───────────────●──────   100 %         │  text opacity 50–100
│   Edge        [ Shadow | Outline | Off ]             │  default Shadow
│   Strength    [ Thin | Normal | Thick ]              │  default Normal
│   Backplate   [ toggle Off ]   Opacity ──●──── 65 %  │  slider only when On
│                                                      │
│  POSITION    [ Lower | Middle | Upper ]              │  default Lower
│   Height      ─────●──────────────────   0 %         │  lift 0–70 %
│                                                      │
│  SYNC         [ −0.1 s ]   +0.3 s ↺   [ +0.1 s ]     │  per file; Shift = ±0.5
│                                                      │
├──────────────────────────────────────────────────────┤
│  Reset style                        Subtitle settings…│  footer 40 px
└──────────────────────────────────────────────────────┘
```

### 7.4 Exact sections, controls and defaults

| Section | Control | Type | Default | Behaviour / notes |
| --- | --- | --- | --- | --- |
| **Preview** | Sample / live cue | Drag target, `aria-hidden` | Lower | Shows the current frame (or paused snapshot) with a bright left half / dark right half test pattern if no frame; uses the **real current or next cue text** when a cue is active (via mpv `sub-text`), otherwise a localized sample: EN *"The quietest moments say the most. Good subtitles disappear into the scene."* / UK *"Найтехіші миті говорять найголосніше. Добрі субтитри зливаються зі сценою."* Reflects size, font, colour, opacity, edge, backplate, position. Vertical drag only; double-click resets Lower. |
| **Track** | Radio list | `radiogroup`, 44 px rows, scroll at ~5 rows | **Off**, unless auto rules choose a track | `Off`; every subtitle track with native language name, secondary line (UI-language name if different · format · External/Forced/SDH/Default), format badge, check on selected. Rows for bitmap/ASS tracks carry the note icon when style cannot apply. `Load subtitle…` (40 px text button) opens the file picker; new file appears selected. Clicking a selected row does nothing (consistent with Tracks). |
| **Style → Size** | Segmented | 6 options | **100 %** | `80 / 100 / 125 / 150 / 175 / 200 %`. 100 % = 24 px at a 720-height stage; relative to stage height with a 16 px floor. Applies live to preview and video. |
| **Style → Font** | Select / menu | 3 options | **Segoe UI Semibold** | `Segoe UI Semibold`, `Arial`, `Verdana`. All cover Latin + Cyrillic. |
| **Style → Colour** | Swatches | 5 single-select swatches with names | **White** | White, Cream, Soft Yellow, Cyan, Soft Green. Selected swatch has a 2 px `accent` outer ring + `ink` check for contrast; `aria-label` names each colour. |
| **Style → Opacity** | Slider | 50–100 %, step 5 | **100 %** | Text opacity (rendered through `sub-color` alpha). Helper text under 90 %: "Lower opacity can be hard to read on bright scenes." Contrast guard (below) appears if protection is Off too. |
| **Style → Edge** | Segmented | 3 options | **Shadow** | `Shadow`, `Outline`, `Off`. Never any bevel/preset fonts. |
| **Style → Strength** | Segmented | 3 options | **Normal** | `Thin`, `Normal`, `Thick`; disabled when Edge = Off. Controls shadow offset/blur or outline thickness (≈ 1 / 1.6 / 2.4 px at 720 reference). |
| **Style → Backplate** | Switch + slider | Switch; 0–100 %, step 5 | **Off**; opacity **65 %** when turned on | Black matte behind the whole cue block; slider disabled (45 % muted) when off. If the team adopts rounded plates later, update preview + renderer together — not before. |
| **Position → Preset** | Segmented | 3 options | **Lower** | `Lower` (0 % lift), `Middle` (35 %), `Upper` (70 %). Selecting a preset moves the slider and the preview/video. |
| **Position → Height** | Slider | 0–70 %, step 2 | **0 %** | Lift above the Lower anchor, as % of stage height. Shows live value. Disabled with explanation for bitmap / non-overridden ASS. |
| **Sync → Delay** | Stepper + value | 3 buttons, tabular value | **0.0 s**, per file | `−0.1 s` / `+0.3 s ↺` / `+0.1 s`; Shift-click ±0.5 s; hold repeats after 400 ms; clicking the value resets to 0.0 s; range ±30 s. Toast "Subtitle delay +0.2 s". Never persisted globally. |
| **Footer** | Text buttons | — | — | **Reset style** — resets Style + Position only (not track or delay), with a 6 s "Style reset · Undo" toast. **Subtitle settings…** opens Settings → Playback → Subtitles & captions. |

**State and persistence [R]:** Style + Position + Visibility preferences are saved **immediately** as the user's profile default (no Save button; no Apply). Track and delay are per file. The panel reflects the active values every time it opens. Defaults are restored by "Reset style" (with Undo) and are the exact values in this table.

### 7.5 Contrast guard (a small premium safety net)

When **text opacity < 90 % AND Edge = Off AND Backplate = Off**, show one inline notice card at the bottom of Style: *"Hard to read on bright scenes."* with a single button **"Add edge"** (sets Edge = Shadow, Normal; keeps text opacity). No modal, no blocking, never auto-changes anything. The same notice appears if Backplate is On with opacity **< 55 %** and Edge = Off. With Edge/Backplate on, the guard stays silent (white-on-black plate numbers in §2.5).

### 7.6 Drag and keyboard details

| Input | Behaviour |
| --- | --- |
| Drag the preview text or the live cue while the panel is open | Vertical only; pointer capture; starts after 4 px; live value updates the Height slider; snaps to 0 / 35 / 70 % within ±2 %; toast on release ("Subtitle position 35 % · Middle"); `Esc` cancels and restores start value; double-click resets to Lower. |
| `Alt+↑` / `Alt+↓` | Nudge Height by 2 % (Shift = 10 %); clamped 0–70 %; toast with percent and preset name. Works with panel open or closed. |
| Keyboard inside panel | Tab order: Track radios → Load subtitle… → Size → Font → swatches → Opacity → Edge → Strength → Backplate → Backplate opacity → Position presets → Height → Delay minus → value/reset → delay plus → Reset style → Subtitle settings… → Close. Arrow keys move within each radio group while changing the value (standard radio behaviour) and update the preview immediately. |
| `Esc` | Cancels an in-progress drag first; otherwise closes the panel and returns focus to the CC button (also closes a style dialog). |
| `Z` / `Shift+Z` | Delay −0.1 s / +0.1 s globally in the player (same as mpv's defaults). |
| `C` | Toggles the last subtitle track on/off (existing shortcut). |

All announcements use a polite live region (`role="status"`): "Subtitle size 125 percent", "Subtitle position 35 percent, Middle", "Subtitle delay 0.3 seconds later". Swatches and segments are real radio inputs; no div-only click handlers.

### 7.7 Motion specification

| Moment | Motion [R] |
| --- | --- |
| CC opens panel | Opacity 0→1 + translateY 6 px→0, **160 ms** ease-out; `transform-origin` at the CC button; closing 120 ms in. |
| Any Style / Size / Colour / Position / Sync change | **No transition** on the subtitle text or preview text — change in one frame so the user can judge it. |
| Auto-raise for controls / drawer | Subtitle block offset only: **180 ms** up, **200 ms** down, `cubic-bezier(0.2, 0, 0, 1)`; horizontal recentre **200 ms** with drawer. Max travel is the minimum needed for clearance. |
| Drag | Direct 1:1; no smoothing/lag; snap is instant with a 2 % magnetic threshold. |
| Delay change | Cue redraws immediately; OSD pill fades in 120 ms / holds 1.2 s / fades 200 ms. |
| Panel open keeps overlay | Overlay stays fully visible; no timer fade while the panel, a drag, or a control has focus. |
| Reduced motion | Windows "Animation effects" off / `prefers-reduced-motion: reduce`: panel appears without translate, auto-raise and recentre become instant, OSD still fades ≤ 100 ms. Functional drag remains direct. |
| Forbidden | Any per-cue animation, subtitle fade-in/out, bounce, scale, blur, glow, colour cycling, or typewriter effect. |

### 7.8 Implementation map (mpv properties behind each control)

Bundled mpv exposes all of this over JSON IPC with `set_property` / `get_property`; the app already drives mpv this way. Values below are starting points to validate against the bundled mpv version.

| Panel control | mpv property / option | Mapping notes |
| --- | --- | --- |
| Track list | `track-list` (read) | `type=sub`, `id`, `lang`, `title`, `codec`, `external`, `forced`, `hearing_impaired`, `default`, `selected`. |
| Track select / Off | `sid` | Track `id` or `no`. Remember previous non-off id for `C` toggle. |
| Size | `sub-font-size` | `24 × percent / 100` (mpv uses scaled px at a 720-height reference and scales with window height — matches our relative model). Keep `sub-scale-by-window=yes`. Do not use global `sub-scale` except for ASS `scale` policy default. |
| Font | `sub-font`, `sub-font-provider` | `"Segoe UI Semibold"` (fallback `"Segoe UI"` + `sub-bold=yes` if the Semibold family is absent), `"Arial"`, `"Verdana"`; provider `auto` (DirectWrite on Windows). Validate Cyrillic coverage on Windows 10 and 11. |
| Text colour + opacity | `sub-color=#RRGGBBAA` | Alpha = text opacity. |
| Edge | `sub-border-style`, `sub-outline-size`, `sub-outline-color`, `sub-shadow-offset`, `sub-shadow-color`, `sub-blur` | Default `outline-and-shadow`; Shadow = small soft outline/blur + shadow offset; Outline = outline only, shadow offset 0; Off = both 0. Black edge. |
| Backplate | `sub-border-style=background-box`, `sub-back-color=#000000AA`, `sub-shadow-offset` (box padding per manual) | Off = outline-and-shadow. Preview mirrors the square matte. Test padding against the bundled build. |
| Position | `sub-margin-y` + `sub-align-y=bottom` | Persistent lift added to the base margin (manual recommends `sub-margin-y` over `sub-pos`; `sub-pos` is the fallback). ASS needs the override switch. |
| Auto-raise / recentre | `sub-margin-y-offset` | Manual: "intended for dynamic margin adjustments at runtime (e.g. by scripts like the OSC to avoid subtitle/UI overlap)". Keep persistent value separate. Horizontal recentre may be done by offsetting the OSD/subs margin or window geometry — verify what mpv supports for plain subs; do not hack video zoom. |
| Delay | `sub-delay` | Seconds float; keep the display at 0.1 s; persist with per-file resume data (watch-later already restores options). |
| ASS policy | `sub-ass-override` | Default `scale` (author styling respected; scaling works). "Use my style for styled subtitles" = `force` (warn). Never force by default. |
| Reset style | re-apply the defaults above | Track and delay untouched. |
| Preview frame / cue | screenshot command + `sub-text` (read) | Render the preview card in the WebView with CSS tokens identical to the mpv values; real video is ground truth. Snapshot only while the panel is open. |

---

## 8. Settings vs panel vs Tracks — the split

| Thing | Where it lives | Why |
| --- | --- | --- |
| Track selection, Load subtitle… | **Tracks drawer** (full list) and **Subtitle panel** (shortcut list) | Both stay in sync through `sid`/`track-list`; Tracks remains the canonical three-column home. |
| Style (size, font, colour, opacity, edge, backplate) | **Subtitle panel**; same editor opened from Settings | It is a live visual judgment; it needs the video/preview and must update instantly. |
| Position | **Subtitle panel** | Same reasoning; drag + presets + slider. |
| Delay | **Subtitle panel** only | Per-file timing; never a persistent preference. Remove the Tracks stepper so there is one home. |
| Preferred subtitle language, Auto-show mode, SDH preference, auto-load sidecars, remember-per-series, Default-style launcher | **Settings → Playback → "Subtitles & captions" card** | True preferences that apply before playback starts and should not be changed by accident mid-film. |
| A sixth Settings page "Subtitles" | **Not in v1** | [settings-ia.md](settings-ia.md) commits to five pages and forbids duplicating live controls; five behavior rows + one launcher fit a card. Revisit only if subtitle options grow beyond ~10 rows. |
| Live Captions / OS caption style | Not ours | Windows Settings → Accessibility → Captions handles system live captions. Our subtitle content uses our own style. |

**Settings card rows (exact):**

| Row | Control | Default | Helper text |
| --- | --- | --- | --- |
| Preferred subtitle language | Select: English · Українська · Original audio · Any | UI language | "Used when subtitles are shown and a track in this language exists." |
| Show subtitles automatically | Segmented: Off · Foreign audio only · Always | **Foreign audio only** | "Foreign audio only: when the audio track is not in your preferred language, or to translate foreign dialogue with a Forced track." |
| SDH captions | Segmented: Standard first · Prefer SDH · SDH only | **Standard first** | "SDH tracks also describe sounds and identify speakers." |
| Load matching subtitle files | Switch | **On** | "Automatically loads `Movie.uk.srt`-style files from the video's folder." |
| Remember choice for each series | Switch | **On** | "Reuses the subtitle track you chose on the previous episode." (v1.1 if series detection is not ready; keep the switch hidden until the feature works — no fake switches.) |
| Default subtitle style | Summary ("White · 100 % · Shadow · Lower") + **Customize…** button | Panel defaults | Opens the Style editor dialog with the live preview; all edits save immediately. |

---

## 9. Premium touches and a staged roadmap

**Already premium in the recommendation (v1):**

1. **One popover, four jobs** (Track / Style / Position / Sync) with live effect on the real video — no account round-trip, no expert dialog.
2. **A preview that uses the real cue text** (fallback: localized Ukrainian/English sample) over a bright/dark split or the current frame, so Cyrillic kerning, wrapping and contrast are judged truthfully.
3. **Draggable subtitle height in the preview with three soft magnetic anchors**, backed by slider, presets and `Alt+↑/↓` (WCAG-safe).
4. **Auto-raise above the controls and recentre beside the drawer** in 180–200 ms, minimum travel, never re-wrapping, never per-cue animation, fully respecting reduced motion.
5. **Contrast guard** with one-click "Add edge" and a mathematically justified 65 % plate default.
6. **Precision sync**: tabular tenth-second stepper, Shift for coarse, hold to repeat, click value to reset, OSD confirmation, per-file memory.
7. **A restrained palette and typography** — three real fonts, five high-luminance swatches, shadow/outline/no bevels/black edges — that makes every subtitle look deliberate rather than "user-customised".
8. **Engine-aware honesty** — ASS and bitmap tracks explained, not broken; "Use my style" is opt-in with a warning.

**v1.1 candidates (build after v1 is stable):**

- **Per-language style overrides** ("Ukrainian +15 %") and **per-series subtitle memory** (Firecore/Plex don't do the former; Plex doesn't do series memory).
- **Cinema-bar placement**: sit in the lower letterbox bar on 2.39:1 films when there is room.
- **Subtitle track search / download** (OpenSubtitles-style) from "Load subtitle… → Search online…", clearly optional.
- **Rounded backplate** only if a custom cue overlay renderer is justified; until then the matte stays square.
- **"Living-room" size preset** (150–200 % + outline) as a one-tap convenience at the top of Size, if testing shows people struggle with the sofa case.

**v2 / research:**

- Offline **Auto-Sync** (voice-activity detection on the audio track, SRT/text only, explicit toggle, preview diff).
- **Secondary subtitle** (dual-language) with collision handling.
- Custom hex colours / font upload for enthusiasts, behind an "Advanced" disclosure.
- Per-appearance "reading speed" tools (not applicable to local authored cues unless we retime).

---

## 10. Sources

### Netflix

- [How to change the appearance of subtitles and closed captions — Netflix Help Center (node 100267)](https://help.netflix.com/en/node/100267)
- [How to use subtitles, captions, or choose audio language — Netflix Help Center (node 372)](https://help.netflix.com/en/node/372)
- [Subtitle and caption appearance doesn't change — Netflix Help Center (node 116806)](https://help.netflix.com/en/node/116806)
- [English (USA) Timed Text Style Guide — Netflix Partner Help Center](https://partnerhelp.netflixstudios.com/hc/en-us/articles/217350977-English-USA-Timed-Text-Style-Guide)
- [How to Change the Appearance of Netflix's Subtitles — How-To Geek](https://www.howtogeek.com/323257/how-to-change-the-appearance-of-netflixs-subtitles/)
- [How To Customize Subtitles On Netflix So They're Easier To Read — SlashGear](https://www.slashgear.com/1479906/how-to-customize-subtitles-netflix-easier-to-read/)
- [How To Customize The Style & Size Of Netflix Subtitles On Your TV — ScreenRant](https://screenrant.com/netflix-subtitles-customize-style-size-on-tv/)

### YouTube

- [Manage caption settings — YouTube Help (answer 100078, computer)](https://support.google.com/youtube/answer/100078?co=GENIE.Platform%3DDesktop&hl=en)
- [YouTube Subtitle Settings: Size, Font, Color, and Background — FunFluen (Aug 2026)](https://funfluen.com/learn/guides/youtube-subtitle-settings-size-font-color-and-background/)

### Prime Video

- [Turn On Subtitles or Captions on Prime Video on Web, Amazon Devices, and Mobile Devices — Prime Video Help](https://www.primevideo.com/help?nodeId=GSCKYCF4RT6KFYXJ)
- [Activate Captions on Prime Video — Amazon Customer Service](https://www.amazon.com/gp/help/customer/display.html?nodeId=TJI6kkfyD5tEa8ETx2)
- [Subtitles Settings — Amazon (account page; sign-in required)](https://www.amazon.com/gp/video/settings/subtitles)
- [Prime Video Subtitle Settings: How to Change Size, Color and Background by Device — FunFluen](https://funfluen.com/learn/guides/prime-video-subtitle-settings-size-colour-and-background-on-every-device/)

### Apple (tvOS / iOS)

- [Display subtitles and captions on iPhone — Apple iPhone User Guide](https://support.apple.com/guide/iphone/display-subtitles-and-captions-iph3e2e23d1/ios)
- [Turn on closed captions and SDH on Apple TV 4K — Apple TV User Guide](https://support.apple.com/guide/tv/turn-closed-captions-sdh-apple-tv-4k-atvb1d61ca06/27/tvos/27)
- [Change subtitle settings on Apple TV 4K — Apple TV User Guide](https://support.apple.com/guide/tv/change-subtitle-settings-atvb7d97de8b/27/tvos/27)

### Disney+, Plex, Infuse

- [Formatting captions and subtitles — Disney+ Help Center](https://help.disneyplus.com/article/disneyplus-format-captions) (official article; page is JavaScript/shadow-DOM rendered, steps corroborated below)
- [Your streaming subtitles are probably too small — here's how to fix them — How-To Geek](https://www.howtogeek.com/subtitles-too-small-heres-how-to-adjust-subtitles-on-netflix-hbo-max-and-other-services/)
- [Disney Plus Subtitle Settings — FunFluen](https://funfluen.com/learn/guides/disney-plus-subtitle-settings-font-size-background/)
- [Account Audio/Subtitle Language Settings — Plex Support](https://support.plex.tv/articles/204985278-account-audio-subtitle-language-settings/)
- [Plex Web App Settings (Player: Subtitle Colour / Position / Size) — Plex Support](https://support.plex.tv/articles/200289408-plex-web-app-settings/)
- [Subtitle Offsets — Plex Support](https://support.plex.tv/articles/subtitle-offsets/)
- [Auto-Sync Subtitles — Plex Support](https://support.plex.tv/articles/auto-sync-subtitles/)
- [Using Subtitles — Firecore Support (Infuse)](https://support.firecore.com/hc/en-us/articles/215090967-Using-Subtitles)
- [Subtitles and Audio Tracks — Firecore Support (Infuse)](https://support.firecore.com/hc/en-us/articles/215090907-Subtitles-and-Audio-Tracks)

### VLC and mpv

- [Preferences — VLC Desktop User Documentation 3.0](https://docs.videolan.me/vlc-user/desktop/3.0/en/basic/settings/preferences.html)
- [VLC 3.0.x `modules/text_renderer/freetype/freetype.c` (option defaults: font size, outline 1.65/4, shadow 128, background 0, lists)](https://github.com/videolan/vlc/blob/3.0.x/modules/text_renderer/freetype/freetype.c)
- [VLC 3.0.x `modules/gui/qt/components/simple_preferences.cpp` (Simple prefs: relative font size, effect, position, shadow/background toggles)](https://github.com/videolan/vlc/blob/3.0.x/modules/gui/qt/components/simple_preferences.cpp)
- [VLC 3.0.x `src/libvlc-module.c` (sub-margin 0, sub-autodetect, sub-language, subtitle delay keys)](https://github.com/videolan/vlc/blob/3.0.x/src/libvlc-module.c)
- [mpv manual (master) — Options → Subtitles](https://mpv.io/manual/master/)

### Windows

- [Change caption settings — Microsoft Support (Windows 11)](https://support.microsoft.com/en-us/accessibility/windows/change-caption-settings)
- [How to Change Caption Settings in Windows 11 — MakeUseOf](https://www.makeuseof.com/change-caption-settings-windows/)

### Standards and broadcaster guidelines

- [Understanding SC 1.4.3 Contrast (Minimum) — W3C WCAG 2.2](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html)
- [Understanding SC 2.5.7 Dragging Movements — W3C WCAG 2.2](https://www.w3.org/WAI/WCAG22/Understanding/dragging-movements.html)
- [47 CFR § 79.102 — Closed caption decoder requirements for digital television receivers (eCFR; text mirrored at Cornell LII)](https://www.law.cornell.edu/cfr/text/47/79.102)
- [BBC Subtitle Guidelines](https://www.bbc.co.uk/accessibility/forproducts/guides/subtitles/)

### Internal

- [design.md](../design.md) (overlay geometry, subtitle canon 24/30, Tracks drawer, shortcuts)
- [settings-ia.md](settings-ia.md) (five-page Settings, Playback cards, no duplicated live controls)
- [settings-research.md](settings-research.md) (settings layout and short-page rules)
- [ui-principles.md](ui-principles.md) · [toolbar-customization.md](toolbar-customization.md) · [motion.md](motion.md) · [appearance-page.md](appearance-page.md) · [player-teardown.md](player-teardown.md)

---

## 11. Recommendation table (concise)

| Area | Recommendation | Default |
| --- | --- | --- |
| Entry point | Pinned **Captions (CC)** button in the player bar's right cluster (after volume slider, before Snapshot) opens a 392 px **Subtitles** popover. `C` still toggles the last track. Add Captions to the pinned controls list. | Active track: accent glyph + dot; no track: 45 % muted but clickable to load. |
| Panel sections | **Preview · Track · Style · Position · Sync · footer** — nothing else. | — |
| Size | Six steps, relative to stage height, 16 px floor. | **100 %** = 24 px at 720; steps 80 / 100 / 125 / 150 / 175 / 200 %. |
| Font | Three sans families (Latin + Cyrillic). | **Segoe UI Semibold**; Arial, Verdana. |
| Text | Five high-luminance swatches; text opacity in 50–100 % steps. | **White `#FFFFFF`**, opacity **100 %**. |
| Edge | Shadow / Outline / Off, Thin / Normal / Thick. Black edge only. No bevels. | **Shadow · Normal**. |
| Backplate | One optional black box behind the cue block; no separate "Window". | **Off**; when On, **65 %** black (≥ 55 % guard). |
| Position | Lower / Middle / Upper presets + Height 0–70 % slider + drag in preview + `Alt+↑/↓`; auto-raise above controls. | **Lower**, 0 % lift; hidden safe margin 48 px; ≈ 240 px above stage bottom while band is visible. |
| Sync | `−0.1 / value ↺ / +0.1 s` stepper (Shift ±0.5, hold to repeat), ±30 s, per file + track, OSD toast; keys `Z` / `Shift+Z`. Never global. | **0.0 s**, resets on a new file. |
| Track selection | Full list with badges in Tracks drawer + compact list in panel; `Load subtitle…`; `Style, position & sync…` link replaces the Tracks delay stepper. | **Off** unless auto rule selects; manual choice always wins. |
| Auto rules | Preferred subtitle language; Auto-show: Off / Foreign audio only / Always; SDH: Standard first / Prefer SDH / SDH only; sidecar auto-load. | UI language; **Foreign audio only**; **Standard first**; auto-load **On**. |
| Settings | One full-width **"Subtitles & captions"** card on **Settings → Playback**; Customize… opens the same style editor. No sixth page. | — |
| Persistence | Style + position saved immediately as profile default; Reset style with Undo. Track + delay per file. | Auto-save, no Apply button. |
| Preview | Live card: current frame or bright/dark split, real cue text when available, localized sample otherwise; draggable vertically. | — |
| Accessibility | 40 px targets, radio/switch semantics, focus return, live announcements, non-drag alternatives, reduced-motion instant behaviour. | — |
| Engine limits | Plain text = everything. ASS = author style respected by default, opt-in override. Bitmap = Track and Delay only, with note. | `sub-ass-override=scale`. |

---

## 12. Top 10 things to build

1. **Pinned Captions (CC) button + Subtitles popover** (392 px, anchored above the bar, overlay stays awake, `Esc` closes and returns focus); update the pinned list in [toolbar-customization.md](toolbar-customization.md) and the bar order in [design.md](../design.md).
2. **The four-section panel** — Preview, Track, Style, Position, Sync — with the exact defaults in §7.4; auto-save style/position, per-file track/delay.
3. **Live preview card** with the current frame or bright/dark split, real `sub-text` cue where available, localized EN/UK sample otherwise, and direct vertical drag with magnetic Lower/Middle/Upper snapping.
4. **mpv wiring**: `sid`/`track-list`, `sub-font`, `sub-font-size` scaled from 24 px at 720, `sub-color` alpha, outline/shadow/blur, `background-box` backplate, `sub-margin-y` + `sub-margin-y-offset`, `sub-delay`, and `sub-ass-override=scale` default with an opt-in "Use my style for styled subtitles".
5. **Auto-raise and recentre** — minimum-travel `sub-margin-y-offset` on overlay reveal, horizontal shift beside the Tracks/Playqueue drawer, 180–200 ms, no per-cue motion, reduced-motion instant; fix the 236 px vs 128 px-clearance discrepancy to one value (240 px) in `design.md`.
6. **Tracks drawer integration and cleanup**: badges (`SDH`, `Forced`, `Default`, `External`, format), "Load subtitle…", "Style, position & sync…" footer button, remove the duplicate delay stepper; bitmap/ASS notes with disabled-with-reason controls.
7. **Settings → Playback → "Subtitles & captions" card** with Preferred subtitle language, Show subtitles automatically (Foreign audio only default), SDH captions, Load matching files, Remember for each series (ship only when working), and the Default style summary + Customize… launcher reusing the same editor.
8. **Smart track selection and memory**: manual per-file override first; then foreign-audio/always rules with preferred language; forced-track handling for foreign dialogue; SDH preference; ignore unknown languages; `default` flag as last tie-breaker; per-file delay persistence; per-series memory next.
9. **Accessibility and contrast guard**: drag alternatives (slider, presets, `Alt+↑/↓`), `Z` / `Shift+Z` delay keys, live-region announcements, 40 px targets, the "Hard to read on bright scenes → Add edge" notice, and reduced-motion rules.
10. **Motion, polish and documentation**: 160 ms panel, OSD pills for delay/position, zero per-cue animation; update `design.md` (bar order, subtitle geometry, Tracks footer), `toolbar-customization.md` (pinned Captions), shortcut sheet (`C`, `Z`, `Shift+Z`, `Alt+↑/↓`), and schedule v1.1 (per-language styles, per-series memory, cinema-bar placement, rounded-plate decision).
