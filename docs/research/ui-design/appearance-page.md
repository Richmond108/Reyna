# Appearance Page: Research and Redesign

**Project:** Windows media player (working folder `E:\MediaPlayer`)
**Date:** 2026-12-19
**Task:** Research Appearance / Playback settings in YouTube, VLC, PotPlayer, IINA, Spotify, Apple Music, Infuse, and Windows 11; redesign the weak Appearance page in our Neutral B + Ion Prism mockup.
**Mockup reviewed:** `docs/designs/settings2-appearance.png` and `docs/designs/src/settings2-appearance.html` (Theme card + "Opacity and mini player" card with two side-by-side sliders and a "Mini player always on top" switch).
**Companions:** [color.md](color.md) (Ion Prism tokens, gradient and glass floors), [settings-background.md](settings-background.md) (flat Neutral B verdict), [settings-research.md](settings-research.md) and [settings-ia.md](settings-ia.md) (settings layout, row and copy rules), [player-teardown.md](player-teardown.md) and [ui-principles.md](ui-principles.md) (player chrome and control visibility), `docs/research/player-features.md` (mini player / PiP feasibility).

**Method:** Official help pages, localisation strings, and shipped source were preferred. `[D]` = official documentation; `[S]` = shipped source, localisation strings, or official announcement; `[E]` = third-party measurement, community report, or derived wiki; `[V]` = visual inspection of a current UI; `[R]` = recommendation in this document. Closed-source labels can change by build and language; facts are dated **2026-12-19**. Contrast ratios use WCAG 2.x relative luminance on sRGB values and are rounded to two decimals.

---

## 0. Verdict

1. **Ship two blocks on Appearance, in this order: `Theme`, then `Opacity`.** Move the "always on top" switch out of Appearance to **General › Window and tray** as `Keep mini player on top`. It is window behaviour (z-order), not appearance, and moving it frees the page height needed to turn Opacity into a real visual setting. The pin already drawn in the mini player stays and writes the same preference.
2. **Call it `Mini player` (two words, sentence case).** Keep the noun; retire the label `Mini player window`. "Miniplayer" is a brand-style one-word coinage (YouTube, Spotify; Apple writes "MiniPlayer"), while "Compact player" describes reduced chrome and collides with density ideas. Our generic, translatable Windows label is **Mini player**.
3. **The Opacity block needs a different structure, not a novelty font.** Keep Segoe UI Variable and the flat `#0F0F11` card, but change the interior anatomy: two stacked full-width rows, each with a **176 × 88 px live micro-preview** on the left, a **26/32 px display numeral** for the value, and a heavier **6 px rail / 18 px thumb** slider. Each preview demonstrates exactly what fades: a video frame with the glass control band, and a floating mini player over a desktop-like backdrop. Use the existing display face for the value; do not introduce a second typeface.
4. **Make the two scopes unmistakable and name them for what fades:**
   - Row 1: **`Controls over video`** — 80–100 %, step 1, default **100 %**. Fades only the control band over video, never the video itself.
   - Row 2: **`Mini player`** — **70–100 %**, step 1, default **100 %** (was 50–100). Fades the whole floating mini player, including its controls.
5. **Raise the mini player floor from 50 % to 70 %.** A whole-window opacity of 50 % over a pure-white desktop leaves `text` at 3.56–3.63:1 and `muted` at 2.68–2.69:1 across our four palettes — both fail AA for normal text. At **70 %**, `text` is 7.18–7.41:1 (AAA) and `muted` is 4.78–4.81:1 (AA). The floor is a legibility guarantee, not an arbitrary clamp. If 50 % must remain, the slider cannot fade text and controls; that is a different (background-only) feature and is not recommended for v1.
6. **Do not add a hover-behaviour setting.** None of the eight targets exposes "show controls on hover" as a preference. Pointer movement / hover / focus reveals controls everywhere; where settings exist they control **auto-hide timing** or **keep-visible safety**, not whether hover works. Hover-reveal and "stay visible while paused" should be fixed behaviour implemented consistently in the player and mini player. Do not add "transparent at rest, solid on hover" either; the chosen opacity must be steady.
7. **Use flat Neutral B + solid accents, not Gradient B.** No radial Gradient B canvas wash and no gradient section fills on Appearance. Section cards stay `#0F0F11` with `#2A2A2F` hairlines; selection uses `elevated`, a 1 px `accent` border and a solid `accent` check with `ink` glyph; the opacity slider fill is solid `#A78BFF` with the approved thumb glow. The **only** gradients on the page live inside preview art — the theme thumbnails' real play/progress stops and any gradient in the sample video/desktop imagery inside the Opacity preview well — plus the logo mark. No card, section, heading, border, check badge, or slider rail uses a gradient. Preview art is product content, not chrome.
8. **Drop:** the combined heading `Opacity and mini player`, the side-by-side slider grid, the label `Mini player window`, the helper `Fades the whole floating mini player.`, the `Mini player always on top` row from Appearance, and any hover / hover-opacity / show-on-pause / separate title-bar-opacity options.

### Final Appearance page at a glance

| Order | Block / row | Control | Default | Helper text (exact) |
| --- | --- | --- | --- | --- |
| 1 | **Theme** | 4 preview tiles in a radiogroup: Violet Arc, Orchid Static, Cobalt Horizon, **Ion Prism** | Ion Prism | — (tile footer carries name + descriptor) |
| 2.1 | **Opacity** › Controls over video | Slider 80–100 %, step 1; value shown as large right-aligned `100%` | 100 % | `How see-through the control band is over video. Stops at 80% so text stays readable.` |
| 2.2 | **Opacity** › Mini player | Slider 70–100 %, step 1; value shown as large right-aligned `100%` | 100 % | `How see-through the whole mini player is, including controls. Stops at 70% so text stays readable.` |

Moved to **General › Window and tray** (new third row):

| Row | Control | Default | Helper text (exact) |
| --- | --- | --- | --- |
| Keep mini player on top | Switch | On | `The mini player stays above other windows, even when you switch apps.` |

---

## 1. What the reviewed products actually ship

### 1.1 At a glance

| Product | Where the relevant settings live | Mini-player term | Opacity controls | Hover / control visibility | Always on top / theme |
| --- | --- | --- | --- | --- | --- |
| **YouTube** (desktop web, 2026) | Profile → Settings → **Playback and performance**; in-player Settings for quality, speed, captions [D] | **Miniplayer** (one word) [D] | No player/control opacity. Only caption text/background/window opacity in caption Options [D] | Controls idle-hide ~3 s while playing; pointer movement shows them; paused keeps them. No hover preference [S]/[V] | Miniplayer lives inside the browser; OS PiP is separate. No theme/tile picker; Player theme is fixed [D]/[V] |
| **VLC 3.x** | Tools → Preferences (Simple: Interface, Video, Hotkeys; All → Interface → Main interfaces → Qt) [D]/[S] | None. Compact form is **Minimal view / Minimal Interface** (`qt-minimal-view`) [S] | Two numeric 0.1–1 fields: **Windows opacity** (default 1.0) and **Fullscreen controller opacity** (default 0.80) [S] | Fullscreen controller hides ~1 s after mouse stops; >3 px movement or a key restores it. No hover toggle; visibility and opacity are separate [S]/[E] | Always-on-top lives in menus, not the minimal view. Native/skin/dark palette; no preview-tile theme picker [D]/[S] |
| **PotPlayer** | Preferences (F5); Skin settings / context menu; OSC settings [S]/[E] | "Mini mode" for audio; otherwise small window + On top + auto-hide skin. No dedicated Appearance card [E] | **Transparency** for skin and **On Screen Control → Transparency (%)**; applies to skin/OSC, not the video itself [S]/[E] | `Auto hide skin during video playback`; `Disable autohide of OSC while mouse is over it`. Both are behaviour attachments, not a hover trigger switch [S] | `On top:` mode dropdown in General + thumbtack cycle (Ctrl+T). Skins and custom colour themes; no large live theme grid [S]/[E] |
| **IINA** (current `develop`, 2026) | Settings → Interface/UI; sections Appearance, Window, OSC, OSD, PiP; Layout sidebar [S]/[E] | Current strings use **Enter Music Mode / Exit Music Mode**; controller and older docs still say Mini Player [S] | No opacity slider. OSC auto-hide timeout is adjustable (`Auto hide after`); translucency comes from system material / Liquid Glass [S]/[E] | Mini-player controls start hidden and fade in on mouse enter, out on mouse exit in 0.2 s. OSC has an auto-hide timeout, not a hover toggle [S]/[E] | `Always float on top while playing` + optional title-bar pin status. Appearance = Dark / Light / Match System Appearance (+ Liquid Glass), not colour tiles [S] |
| **Spotify** (desktop, 2026) | Main Settings is a scrolling list; Miniplayer is launched from the player, not configured in Settings [E] | **Miniplayer** (one word) [S] | No opacity control. No theme picker for Miniplayer [S]/[E] | Native Document PiP window controls stay usable; no hover preference exposed. Community request for rest-transparent / hover-opaque has not shipped [S]/[E] | Miniplayer is **always on top by design**; resizable into pill, square, rectangle. Main app is fixed dark brand theme [S] |
| **Apple Music** (macOS / Windows) | Music → Settings → **Advanced** (macOS); Settings → Advanced (Windows) [D] | **MiniPlayer** (one word, US macOS docs; some Windows/localised pages print "Mini Player") [D] | No MiniPlayer opacity control [D] | `When you move the pointer over the artwork, controls appear.` No hover or pause toggle [D] | `Keep MiniPlayer on top of all other windows` switch, under Advanced — not Appearance [D]. No theme tile picker for MiniPlayer [D] |
| **Infuse** (v8.x, 2026) | Settings → General (Appearance = light/dark), Playback, Audio, Language, etc. [D] | No in-app mini player term; compact floating video is system **Picture in Picture (PiP)** [D]/[E] | No opacity or transparency controls [D] | No hover/auto-hide preference; playback controls are standard player overlay [D] | No always-on-top switch; system PiP controls z-order. Appearance is only light/dark mode for the library UI [D] |
| **Windows 11** (Personalization / Accessibility, 2026) | Settings → Personalization → **Themes**, **Colors**; Accessibility → **Visual effects** [D] | Not applicable; developer/floating term is Compact overlay / PiP (not a Personalization setting) [E] | **Transparency effects** is an On/Off system toggle (acrylic blur on surfaces), not a % slider [D] | No control-hover preference in Personalization [D] | **Themes** page selects a theme with a preview, then exposes Background / Color / Sounds / Mouse cursor; save/share themes. Always-on-top is app behaviour, not a Windows appearance setting [D] |

### 1.2 What each product teaches us

**YouTube**

- Desktop account Settings has **Playback and performance** (Inline playback, Info cards, captions, video quality, language), not an Appearance page; player look is fixed. The only opacity controls in the player are caption styling: font, background and window colour/opacity, and character edge [D: [Use the inline player](https://support.google.com/youtube/answer/7640367?co=GENIE.Platform%3DDesktop&hl=en), [Manage caption settings](https://support.google.com/youtube/answer/100078?co=GENIE.Platform%3DDesktop&hl=en)].
- The feature is consistently **Miniplayer** (one word), started from the video context menu or the player button. Desktop Miniplayer can be dragged to any of the four corners and resized by dragging a corner; it dismisses via the top-right control or Esc, and Expand returns to the watch page [D: [Watch videos on the Miniplayer](https://support.google.com/youtube/answer/9162927?co=GENIE.Platform%3DDesktop&hl=en)].
- On mobile, **Playback** settings hold autoplay, picture-in-picture and similar switches; "Miniplayer/PiP" is not an appearance preference [D: [Using picture-in-picture](https://support.google.com/youtube/answer/7552722), [Autoplay videos](https://support.google.com/youtube/answer/6327615)].
- Control visibility is automatic: controls fade after roughly 3 s idle, pointer movement restores them, and pause keeps them visible. There is no "show on hover" or "show on pause" setting [S]/[V: [player-teardown.md](player-teardown.md) §YouTube].

**VLC 3.x**

- VLC's simple Preferences are a short category list (Interface, Audio, Video, Subtitles/OSD, Input/Codecs, Hotkeys); detailed appearance/opacity values sit under **Show settings: All** [D: [Preferences](https://docs.videolan.me/vlc-user/desktop/3.0/en/basic/settings/preferences.html)].
- VLC is the clearest proof that **control overlay opacity and whole-window opacity are different settings**. Its source defines `qt-opacity` as `Windows opacity between 0.1 and 1` (default `1.0`, applied to main interface, playlist and extended panel) and `qt-fs-opacity` as `Fullscreen controller opacity between 0.1 and 1` (default `0.80`) [S: [qt.cpp, 3.0.x](https://github.com/videolan/vlc/blob/3.0.x/modules/gui/qt/qt.cpp)].
- VLC calls its reduced-chrome mode **Minimal view / Minimal Interface** (`qt-minimal-view`, "Start in minimal view (without menus)"), which hides menu bar, controls, input row and status bar and is driven by keyboard/context menu until toggled back [S: `qt.cpp`; [player-teardown.md](player-teardown.md) §VLC 3]. It is not a floating always-on-top mini player.
- Fullscreen controls return after mouse movement or a key press and auto-hide about 1 s after pointer inactivity; "Show a controller in fullscreen mode" is a show/hide switch, not a hover preference [D: [Video — Full Screen](https://docs.videolan.me/vlc-user/desktop/3.0/en/basic/video.html); S: `qt.cpp`; E: [player-teardown.md](player-teardown.md) §VLC 3].
- Both opacity fields are raw 0.1–1 decimals with no visual preview and no readability floor. That is power-user completeness, not a pattern for casual users; our % values, floors and live previews are the friendlier equivalent.

**PotPlayer**

- PotPlayer has no single Appearance page: skin, opacity and OSD appearance are spread across Preferences, the Skin settings, On Screen Control settings and the right-click menu [S: [English.ini mirror](https://github.com/2wayne/PotPlayerPortable64/blob/master/App/PotPlayer/Language/English.ini)].
- The English strings use **`Transparency`** / **`Transparency (%)`** (not "opacity"), **`On Screen Control`**, **`Auto hide skin during video playback`**, **`Disable autohide of OSC while mouse is over it`**, and **`On top:`** [S: English.ini mirror, Dialogs 354, 376, 434]. Skin transparency applies to the skin, not to the video frame itself [E: [PotPlayer window transparency guide](https://www.potplayer-cn.com/how-to-set-potplayer-window-transparency/); `docs/research/player-features.md` §4].
- "On top" is a General preference dropdown with modes such as Always / While playing / Never, and the thumbtack/Ctrl+T cycles those states; guides and users build a pseudo mini player by combining a small window, auto-hide skin, transparency and On top [S: English.ini; E: [Stay on top tutorial](https://potplayer.multimediaplayer.net/tutorials/set-potplayer-stay-on-top/); [PotPlayer general/playback guide](https://cyberraidentech.blogspot.com/2020/12/potplayer-general-and-playback-settings.html)].
- PotPlayer's audio "mini mode"/compact audio skin exists [E: [gHacks review](https://www.ghacks.net/2020/12/26/a-look-at-potplayer-in-2020/)] but has no dedicated mini-player opacity + theme preview settings surface; it is constructed from skin and window switches.
- The lesson to copy is the safety rule behind `Disable autohide of OSC while mouse is over it`: hovering a control must keep it there. We implement that as fixed behaviour, not a preference.

**IINA**

- IINA's current settings strings organise visual controls into **Appearance** (`Dark`, `Light`, `Match System Appearance`, plus Liquid Glass options in the Layout sidebar), **Window** (`Always float on top while playing`, `Always show float on top status in the title bar`), **OSC** (`On Screen Controller`: Floating / Top / Bottom / Minimal; `Auto hide after`; snap to centre), OSD and PiP [S: [Localizable.strings, develop](https://github.com/iina/iina/blob/develop/iina/en.lproj/Localizable.strings); E: [UI Preferences](https://deepwiki.com/iina/iina/4.3-ui-preferences)].
- There is **no opacity slider** for the main window or mini player. Appearance is a material/mode choice plus Liquid Glass toggles; OSC auto-hide timeout is the only time-based visibility preference [S]/[E].
- IINA's compact window is the exception in naming: current user-facing strings say **`Enter Music Mode` / `Exit Music Mode`**, while the controller class and older docs remain **`MiniPlayerWindowController` / Mini Player** [S: Localizable.strings; E: [Mini Player Mode](https://deepwiki.com/iina/iina/3.2-mini-player-mode)]. This drift shows the cost of having several names for one window; pick one stable label.
- Mini-player controls start hidden (`alphaValue = 0`), show on `mouseEntered`, and hide on `mouseExited` with a 0.2 s animation; the close button and media info are always visible [S: [MiniPlayerWindowController.swift](https://github.com/iina/iina/blob/develop/iina/MiniPlayerWindowController.swift); E: Mini Player Mode wiki]. There is no setting to turn that hover reveal off.
- IINA's `Always float on top while playing` also shows why wording matters: "while playing" means actively playing, not paused, which caused repeated confusion and bug reports about the window dropping behind other apps when paused [E: [iina#4139](https://github.com/iina/iina/issues/4139)]. If our switch is persistent, label it "Keep mini player on top" and do not add a "while playing" qualifier.

**Spotify**

- Spotify's desktop **Miniplayer** is a player action, not a Settings page: launched from an icon/overflow action, it moves playback into a floating window while the main window can stay open or close [S: [Introducing the Spotify Miniplayer](https://community.spotify.com/forum/en/discussion/5956132/introducing-the-spotify-miniplayer-to-spotify-desktop)].
- It is built on the Document Picture-in-Picture API and described by Spotify's engineers as "essential playback controls in a small, compact window that **stays on top**" — always-on-top is inherent, not an Appearance toggle [S: [Chrome for Developers: How Spotify used the Picture-in-Picture API to build the Spotify Miniplayer](https://developer.chrome.com/blog/spotify-picture-in-picture)].
- It reshapes among pill, square and rectangle and supports music, podcasts and video; there is no theme, opacity or hover-behaviour preference documented for it [S: Spotify announcement; E: [TechRadar launch report](https://www.techradar.com/computing/software/spotify-finally-unveils-a-desktop-app-miniplayer-to-end-window-juggling-but-theres-a-catch)]. The spelling is consistently **Miniplayer** (one word).
- Users have asked for a semi-transparent Miniplayer that becomes fully opaque on hover; it is a community idea, not a shipped setting [E: [Spotify Community idea, Feb 2026](https://community.spotify.com/t5/Live-Ideas/macos-mini-player-changing-opacity/idi-p/7326254)]. That request is a useful signal that whole-window translucency is desirable, but hover-swapped opacity is the wrong implementation for us (see §4).

**Apple Music**

- Apple's canonical Mac guide calls it **MiniPlayer** (one word): `Window > Switch to MiniPlayer`; `MiniPlayer displays the album artwork… When you move the pointer over the artwork, controls appear.` It can shrink via `Hide Large Artwork`; the queue/lyrics controls remain reachable [D: [Use Music MiniPlayer on Mac](https://support.apple.com/guide/music/use-music-miniplayer-mus71d7dcfce/mac)].
- Always-on-top is a single switch reading **`Keep MiniPlayer on top of all other windows`**, located under **Music > Settings > Advanced** (macOS) or **Settings > Advanced** (Windows) — deliberately not on an Appearance page [D: Apple guide above; [Use the Mini Player in Apple Music on Windows](https://support.apple.com/guide/music-windows/use-the-miniplayer-mus71d7dcfce/windows)].
- There is no opacity setting, no hover toggle, no pause-visibility toggle and no theme preview for MiniPlayer. Apple chooses fixed hover-reveal + a plain always-on-top switch [D].
- The headline on Apple's Windows support page is "Use the Mini Player…", while its body still says "MiniPlayer". Even Apple is not fully consistent across platforms; our answer should be driven by our own sentence-case style, not by copying a brand's camel case.

**Infuse**

- Infuse's Settings Overview (updated November 2026) lists General › **Appearance** as "Toggle light/dark mode" for the library UI; Playback holds subtitles, gesture control, continuous/resume playback, skip mode & intervals, background playback, streaming cache, playback speed, black-out other monitors, AI upscaling, Dolby Vision, skip intros/credits and live previews [D: [Settings Overview — Firecore Support](https://support.firecore.com/hc/en-us/articles/360015608854-Settings-Overview)].
- There is no Miniplayer opacity, theme-tile grid, always-on-top switch, hover setting or "show controls on pause" option. Compact floating video is Apple's system **Picture in Picture**, whose availability and gestures are OS-controlled and codec-limited [D: Settings Overview; E: [PiP unavailable for some videos](https://community.firecore.com/t/pip-unavailable-for-some-videos/39183)].
- Infuse confirms that a mature video player can keep Appearance to a single light/dark choice and leave mini/PiP behaviour to the OS. We need more Appearance content than Infuse because our app has four bespoke palettes, but not more switches for the sake of filling the page.

**Windows 11**

- **Personalization › Themes** is built around selectable theme thumbnails: choosing a theme applies a combined package, and the page then exposes Background, Color, Sounds and Mouse cursor, plus Save / Save for sharing / Delete for user themes [D: [Personalize your Windows experience with themes](https://support.microsoft.com/en-us/windows/experience/personalization/personalize-your-windows-experience-with-themes)].
- **Personalization › Colors** contains Choose your mode (Light / Dark / Custom), Accent color (automatic or manual), "Show accent color on title bars and window borders", and **Transparency effects** as an On/Off toggle — not a percentage [D: [Personalize your Colors in Windows](https://support.microsoft.com/en-us/windows/change-colors-in-windows-d26ef4d6-819a-581c-1581-493cfcc005fe)].
- The same **Transparency effects** toggle appears under Accessibility › Visual effects; turning it off gives windows solid, higher-contrast backgrounds, alongside Animation effects, Always show scrollbars and notification duration [D: [Set up your device for screen comfort](https://support.microsoft.com/en-us/accessibility/windows/magnifier/appendix-d-set-up-your-device-for-screen-comfort)].
- Windows teaches two lessons: (1) theme choices are best shown as real visual previews, then adjusted minimally; (2) transparency is treated as an accessibility/legibility concern, with a system off switch that yields solid surfaces. We should honour Windows "Transparency effects = off" by pinning our overlay and mini player to 100 % opaque and disabling the two sliders with a short reason.

### 1.3 Cross-app patterns

| Topic | What the evidence shows | Implication for us |
| --- | --- | --- |
| **Naming** | YouTube/Spotify: `Miniplayer`; Apple: `MiniPlayer`; current IINA strings: `Music Mode`; VLC: `Minimal view`; PotPlayer: `mini mode`, `On Screen Control`; Infuse/Windows: system `Picture in Picture` / compact overlay. No universal spelling; the concept is standard. | Use our own sentence-case generic noun, **Mini player**. Avoid `Miniplayer` brand styling and `Compact player` (chrome-density connotation). Never use "mini player" to mean PiP. |
| **Opacity controls** | Almost nobody exposes a mini-player opacity slider: only VLC exposes generic whole-window opacity (0.1–1) and controller opacity separately, buried in All settings; PotPlayer exposes skin/OSC transparency. YouTube only exposes caption opacity. Spotify, Apple, IINA, Infuse, Windows expose none. | Our two sliders are a legitimate differentiator, but need friendly naming, % values, readable floors, a live preview and clear scopes. Do not add more opacity sliders. |
| **Hover** | Hover / pointer entry reveals controls in every target. Settings that exist concern timing or safety: IINA `Auto hide after`, VLC mouse-hide timeout/sensitivity, PotPlayer `Disable autohide of OSC while mouse is over it` and `Auto hide skin during video playback`. No target has a "show controls on hover" toggle. | Hover-reveal is fixed interaction. Put "keep visible while paused / hovering / focused" into behaviour spec. If timing is ever requested, add one auto-hide timing row under Controls, not a hover toggle on Appearance. |
| **Pause** | YouTube and Windows 11 player keep playback controls visible when paused; controls hide only during active playback. No reviewed app offers "show controls on pause" as a setting. | Implement "never auto-hide while paused" as fixed behaviour in player and mini player. Do not make it a switch. |
| **Always on top** | Spotify: inherent. Apple: `Keep MiniPlayer on top of all other windows` under Advanced. IINA: window switch `Always float on top while playing` + title-bar pin, with wording confusion. PotPlayer: `On top:` mode dropdown + thumbtack cycle. | It is window behaviour, not appearance. Use an action + object label (`Keep mini player on top`), a single persistent On/Off switch, default On, and sync with the mini-player pin. Move it to General › Window and tray. |
| **Theme tiles / previews** | Windows Themes leads with selectable visual previews; Infuse limits Appearance to light/dark; IINA uses a Dark/Light/Match system radio + material; Spotify/YouTube/Apple Music do not let users theme the app. | Keep four real theme preview tiles (our differentiator). Outer tile chrome stays neutral/solid; the thumbnail shows the theme's real colours and gradients. No decorative gradient wash on the page. |
| **Transparency vs accessibility** | Windows makes transparency an On/Off accessibility-adjacent control with solid fallback. Our whole-window math shows 50 % breaks normal-text contrast. | Adopt a 70 % floor for whole mini-player opacity, keep 80 % floor for overlay glass, and honour Windows "Transparency effects = off" with 100 % solid fallback. |

---

## 2. Naming: Mini player vs Miniplayer vs Compact player

**Answer to Richard: yes, `Mini player` is the right name for the control, but `Mini player window` is not.** The feature noun is two words in sentence case; the row label should be just **`Mini player`**, with the helper defining that it is the whole floating player, including controls. The heading `Opacity and mini player` and the label `Mini player window` made the setting sound like a developer property; the fix is simpler wording, not a new product term.

| Candidate | Where seen | What it implies | Use on our UI? |
| --- | --- | --- | --- |
| **Mini player** | Generic English; our current UI and docs | A small floating instance of the player; plain, translatable, sentence-case | **Yes — canonical noun everywhere** |
| Miniplayer | YouTube, Spotify | Branded feature name, one word, title case | No. Keep lowercase two-word form so labels read as UI, not a trademark. |
| MiniPlayer | Apple Music (US docs) | Apple's camel-case brand style | No |
| Compact player | Industry phrasing; IINA has `Compact Interface` | Suggests reduced chrome/density, not necessarily a separate floating window; collides with compact layout/density ideas | No |
| Minimal view / Minimal Interface | VLC (`qt-minimal-view`) | Hides all chrome; keyboard/context driven | No |
| Music Mode | IINA current strings (`Enter Music Mode`) | Audio-only/now-playing mode; narrow meaning | No — our mini player supports video and audio |
| Picture in picture (PiP) / Compact overlay | YouTube/Infuse/Windows; platform developer term | Tiny, video-only or video-first always-on-top overlay with system chrome; separate mode | No — reserve "Picture in picture" for the separate PiP feature |

**Terminology rules for the final page and player:**

- Player button/tooltip: `Mini player` (e.g. "Open mini player"). Never "Miniplayer", never "Compact player".
- Settings slider label: `Mini player`. Helper says "whole mini player, including controls"; do not add "window" to the label.
- Moved switch label: `Keep mini player on top`. The mini-player pin tooltip: `Keep on top` (same verb as the setting); its pressed state and the General switch mirror each other.
- Do not use "opacity" and "transparency" interchangeably. Use **Opacity** as the heading and percentage value (higher = more opaque/solid, matching slider fill direction). Use "see-through" in helpers to explain direction. PotPlayer's "Transparency" inverted direction is a known source of confusion; VLC uses opacity, and Windows only uses "Transparency effects" for an on/off system toggle.
- Keep user-facing brand-ish capitalisation out of settings labels: "Mini player", not "MiniPlayer" or "Miniplayer", unless the app name or OS-specific brand name is being quoted.

---

## 3. Opacity: two scopes, two sliders

### 3.1 What each slider actually fades

| Scope | Label | What fades | What does **not** change | Range / default | Why the floor exists |
| --- | --- | --- | --- | --- | --- |
| Player overlay chrome | **Controls over video** | The control band's **glass background tint** over playing video (its alpha moves from opaque at 100 % to the Tier A glass tint at 80 %) | The video frame; the text and icons on the band; the opaque inner seekbar capsule; subtitles; Settings | 80–100 %, step 1, default 100 % | Below 80 % the glass tint loses its worst-case contrast margin; `color.md` §7 sets the chrome-band floor at 78 % `bg` + 24 px blur. 80 % keeps headroom. |
| Whole floating mini player | **Mini player** | The entire mini-player window layer — background, video, title, controls, text: everything together | The main window, Settings, PiP | **70–100 %**, step 1, default 100 % | At 70 % whole-layer opacity, `text` clears AAA and `muted` clears AA even over a pure white desktop across all four palettes. |

> **How to implement `Controls over video`:** Change the alpha of the band's tint (`rgb(var(--bg-rgb) / alpha)`), with the approved 24 px blur and `saturate(140%)` held constant; **do not** put CSS `opacity` on the whole control layer. Text, icons, the seekbar rail and its opaque `background` capsule stay at 100 %, so legibility is preserved by the tint floor (`color.md` §7). At 100 % the band tint is fully opaque and blur has no visible effect. The helper calls it the "control band" so users do not expect the video picture itself to fade. This is intentionally different from the mini-player row, where the whole window layer fades, including its controls.

### 3.2 Why the mini-player floor is 70 %, not 50 %

The current mockup allows 50–100 %, and says "Fades the whole floating mini player." If the **whole** layer (text included) is faded, low values over a bright desktop are an accessibility failure. Compositing each theme's `background`, `text` and `muted` at whole-layer opacity `p` over a pure-white worst-case desktop gives:

| Whole-layer opacity | `text` on faded `background` (range, 4 palettes) | `muted` on faded `background` (range, 4 palettes) | Verdict |
| --- | --- | --- | --- |
| 50 % | 3.56–3.63 : 1 | 2.68–2.69 : 1 | **Fails AA** for normal text and muted text |
| 60 % | 4.99–5.11 : 1 | 3.53–3.55 : 1 | `text` passes AA; `muted` fails |
| 65 % | 5.97–6.14 : 1 | 4.10–4.13 : 1 | `text` passes AA; `muted` still fails |
| **70 %** | **7.18–7.41 : 1** | **4.78–4.81 : 1** | **Passes: `text` AAA, `muted` AA** |
| 75 % | 8.67–8.97 : 1 | 5.58–5.63 : 1 | Passes with more margin |
| 80 % | 10.44–10.82 : 1 | 6.50–6.56 : 1 | Passes comfortably |
| 100 % | 17.7–18.6 : 1 (opaque) | 8.0–8.6 : 1 (opaque) | Fully solid |

- Values cover Violet Arc, Orchid Static, Cobalt Horizon and Ion Prism using the tokens in [color.md](color.md) §3; worst case is a pure-white desktop (`#FFFFFF`) behind the window. Dark wallpapers produce higher contrast.
- At 70 %, the whole window remains legible without making the "see-through" effect pointless: the window visibly lifts toward the desktop while text and controls stay readable. 70 % is therefore the recommended floor, and the helper states the floor out loud.
- If 50 % is a hard product requirement, the only accessible way to keep it is to stop fading text/icons (apply opacity to the background/video surface only). That is a different feature — "mini player background opacity" — and has a different visual preview. Do not combine a 50 % whole-window floor with normal-size text.
- At the other end, always clamp saved values to the allowed range on load, migration and reset. Existing saved values below 70 % should migrate to 70 %. Never allow 0 %.

### 3.3 Order, labels and direction

- Keep **Controls over video first**, **Mini player second**. This preserves the current left-to-right order when converted to stacked rows; the main-player overlay is the more frequently encountered setting and anchors the section in the player before moving to the floating window.
- Use one section heading, **Opacity**, for both. Do not name the card "Opacity and mini player": the section is about opacity; one of its two scopes happens to belong to the mini player. Grouping by property is why the rows belong together; the per-row labels carry the scope.
- Keep **opacity** in the heading and **%** in the value. Do not label the slider "Transparency"; a higher transparency value means less visible, which fights the left-to-right "more fill = more visible" slider mental model. The helper's "How see-through…" explains the effect without inverting the scale.
- Show the value right-aligned at display size (26/32 px, tabular) so both scopes can be compared at a glance. `100%` must not jitter when dragging (`tabular-nums lining-nums`, min-width 72 px).
- Use sliders, not segmented presets. A 30-point range for the overlay and a 30-point range for the mini player benefit from fine dragging and arrow-key 1 % increments; presets would hide the continuum.

---

## 4. Hover, auto-hide, and pause

### 4.1 Verdict: no hover setting

**Do not add a setting for what happens when you hover over the player or the mini player.** Keep hover-reveal fixed and predictable. This is both what every reviewed product does and the only accessible choice: if hover reveal can be disabled, controls become hidden behind an invisible gesture and keyboard/touch users lose the main way to discover them.

Evidence summary:

- **YouTube:** pointer movement restores faded controls; controls remain while paused; no account or in-player preference controls hover reveal [S]/[V: player-teardown.md; D: YouTube help pages above].
- **VLC:** moving the mouse (>3 px) or pressing a key shows the fullscreen controller after idle; "Show a controller in fullscreen mode" turns the controller on/off, not hover. Advanced mouse-hide timeout/sensitivity tune timing, not the trigger [S: `qt.cpp`; D: VLC Video docs].
- **PotPlayer:** its only relevant switches are `Auto hide skin during video playback` and `Disable autohide of OSC while mouse is over it`; the latter is a safety rule ("do not hide while the pointer is on the control"), not a "reveal on hover" toggle [S: English.ini mirror].
- **IINA:** mini-player controls are wired to `mouseEntered` → visible, `mouseExited` → hidden, 0.2 s; Settings expose `Auto hide after` for the on-screen controller, not a hover switch [S: `MiniPlayerWindowController.swift`, `Localizable.strings`; E: DeepWiki Mini Player Mode].
- **Apple Music:** "When you move the pointer over the artwork, controls appear." No setting changes it [D: Apple MiniPlayer guide].
- **Spotify:** native Miniplayer window controls / chrome; no hover preference exposed [S]/[E].
- **Infuse and Windows 11:** no Personalization or Playback hover switch for controls [D].

### 4.2 Fixed behaviour rules to implement instead

**Main player**

- Pointer movement (>3 px), a key press that affects playback, keyboard focus entering the controls, or opening a menu/drawer reveals the overlay in **200 ms**.
- While playing, auto-hide only after **2.5 s** with the pointer stopped and outside the control band, no control focused, no menu/drawer/popover open, and no drag in progress.
- **Never hide while paused**, while the pointer is over any part of the control band or seekbar, while dragging, while keyboard focus is inside the overlay, or while a menu/Tracks/Playqueue panel is open. This is already the player spec in [design.md](../design.md) §4.1; it is fixed behaviour, not a setting.
- Pointer over the band keeps controls visible indefinitely; pointer leaving restarts the idle timer. Cursor hides after 2 s only when the overlay is hidden and playback is active.
- Clicking/tapping the video toggles play/pause; a single click never hides the controls as a side effect.

**Mini player**

- Hovering anywhere over the mini player (or keyboard focus entering it) reveals hidden chrome/controls in **160–200 ms**. Moving between controls never restarts a hide while the pointer remains inside the window bounds.
- If the mini player auto-hides secondary chrome while playing and the pointer is outside, **pin, close, return/expand and transport must never be hidden while paused, focused, dragging, or hovered**, and one hover/focus always brings the full set back together. Keep window dragging available from the video/body even when chrome is hidden.
- Do **not** tie the opacity slider to hover: the chosen opacity is the resting opacity. Hover only changes control visibility, never opacity. A "50 % at rest, 100 % on hover" option (requested in Spotify's community) would defeat the user's chosen see-through effect, make the window pulse whenever the mouse crosses it, and confuse accessibility evaluation; reject it for v1.
- The pin in the mini player is the one direct control that writes a persisted behaviour: it toggles `Keep mini player on top` and stays in sync with the General switch.

### 4.3 If auto-hide personalisation is demanded later

If Richard later wants control over clutter, add **one row under Controls**, not a hover toggle on Appearance and not in v1:

- `Auto-hide controls` — segmented `Off` / `2.5 s` / `5 s` (default `2.5 s`); helper: `Controls fade after the pointer stops while a video is playing. They stay visible while paused or while you point at them.`
- This mirrors IINA's `Auto hide after` and VLC's timeout without exposing PotPlayer-level sensitivity controls. It still does not change whether hover reveals controls; it only changes when they go away.

---

## 5. Always on top

**Recommendation:** keep the feature, remove it from Appearance, and place it in **General › Window and tray** as:

- Label: **`Keep mini player on top`**
- Control: switch, default **On**
- Helper: `The mini player stays above other windows, even when you switch apps.`

Why this is the right home and wording:

1. **It is not appearance.** It changes window z-order, not colour, typography, opacity or theme. General already owns window and tray behaviour in our IA (`Window and tray`: close to system tray, remember window size and position). Apple puts its equivalent under Advanced; Spotify treats it as inherent; IINA files it under Window; PotPlayer puts it under General. None treats it as a theme/appearance slider.
2. **It frees Appearance to become visual.** With the switch gone, the second card is purely Opacity, so the page has a clear two-part story: *pick the palette* → *tune how see-through the player chrome and floating player are*. There is no orphan single-switch "Mini player" card and no 720 px overflow.
3. **The wording needs an object and an action.** Bare "Always on top" does not say what stays on top; "Mini player always on top" is a label fragment. `Keep mini player on top` reads as a complete instruction and matches Apple's `Keep MiniPlayer on top…` pattern in our sentence case. Avoid IINA's `Always float on top while playing` unless we truly support a while-playing mode; our switch is persistent, including paused playback. If we ever offer modes (Always / While playing / Never), that is a separate future decision and should reuse PotPlayer's explicit mode dropdown, not a cramped switch.
4. **Keep it discoverable where it matters.** The mini player mockup already has a pin icon at top-left. Make that pin toggle the same persisted `keepOnTop` value and show pressed state; tooltip `Keep on top`. Then a user in the mini player never has to visit Settings, and the General row is the durable preference.
5. **Do not add a "while playing" option in v1.** IINA's issue history shows the semantics confuse users and produce "window drops behind when paused" bugs. One persistent On/Off switch is clearer. Default On matches the current mockup and Spotify's always-on-top Miniplayer; users who dislike it can toggle the pin or the switch.

**If the team insists on keeping it on Appearance:** put it as a third hairline-separated row at the bottom of the Opacity card, relabel it `Keep mini player on top`, and accept that the card is no longer purely about opacity (and that the compact layout needs a taller window or shorter previews). That is a fallback, not the recommendation. The primary spec below assumes it moved to General.

---

## 6. Theme tiles and surfaces: Gradient B or solid accents?

**Verdict: Neutral B flat surfaces + solid accents. Do not apply the Gradient B canvas wash to Appearance or its sections.**

| Element | Treatment | Why |
| --- | --- | --- |
| Window / pane background | Flat `#060607`, no radial wash, no glow, no noise/gradient | [settings-background.md](settings-background.md) already verdicts flat Option A for Neutral Settings: utility surfaces earn calm; Gradient B's radial top wash was only a last-resort compromise, and large near-black gradients risk banding. |
| Section cards (Theme, Opacity) | Solid `#0F0F11`, 1 px `#2A2A2F` border, 12 px radius, no gradient fill, no backdrop blur on the card | `color.md` §5.1 forbids gradients on cards/large panels; settings surfaces stay opaque. The card must not compete with its preview content. The distinction of Opacity comes from its interior, not a tinted card. The only blur on the page is inside the Opacity micro-preview where it demonstrates the player's glass band over sample video. |
| Section headings (`Theme`, `Opacity`) | Same 14/20 600 `text`; no gradient text, no larger gradient banner | Consistency and hierarchy; color/weight are already sufficient. Use a different **layout and scale** inside Opacity, not a different heading style. |
| Theme tile shell + footer | Unselected: `surface` + `#2A2A2F` border. Selected: `elevated` + 1 px `accent` border + solid `accent` check circle with `ink` check glyph. No gradient border or colored footer. | Selection is state; border + check + surface step carry it without hue alone. A gradient outer shell would turn the tile into decoration, blur focus, and compete with the four preview images. Optional selected-state shadow only from the approved restrained halo recipe (`color.md` §6), not a neon outline. |
| Theme tile preview (thumbnail) | **Real theme content**: palette `background`/`surface`, mini title bars, progress rail and play glyph using that theme's actual play/progress gradient stops | A theme preview is a sample of the product (the player) rendered with that theme; the gradient is what the user is choosing. This is the sanctioned exception: gradients live inside the preview art, not on Settings chrome. |
| Opacity slider | Rail `track #6863AB`; fill solid `accent #A78BFF`; thumb `text` with 3 px `surface` ring + approved thumb glow `0 0 10px rgb(var(--glow-rgb)/.55)`; no gradient rail | Solid accent keeps "filled = opacity/active" direct and leaves the only gradients on the page as theme content. The rail itself must clear 3:1 against `surface` (7.09:1 accent on surface; 3.61:1 track on surface). |
| Opacity micro-previews | First: sample video still + Tier A glass control band with live tint alpha and blur. Second: mini player sample over a neutral desktop-like backdrop with live layer opacity. Both previews use the active theme's player tokens; only the sample media itself may contain image gradients. | These are real renderings of the affected surfaces; colour is functional preview, not decorative page background. The surrounding card, labels, and controls stay flat/solid; do not paint the preview well with Gradient B. |
| Selected buttons/badges/checks elsewhere on Settings | Solid `accent` fill + `ink`; hover/selected change border/lift/glow, not gradient stops | Matches settings-research recommendation; gradient CTAs are a landing-page device, not Settings convention. |

**Why not Gradient B even as a compromise?** The Appearance page is the one Settings page already dense with vivid preview art (four theme thumbnails) and now two live opacity samples. Adding a radial gray/violet wash to the canvas would put three visual layers in competition, reduce the "neutral" identity of the chrome to a tinted backdrop, and make a gradient card harder to distinguish from the gradient *inside* a theme preview. Flat Neutral B makes the content the color: the user immediately sees which pixels are theme preview and which are chrome. If more Ion Prism energy is wanted, spend it on the selected state (accent border + solid check + restrained halo) and the live value/slider, not on the wall.

---

## 7. Final Neutral B + Ion Prism Appearance page

### 7.1 Exact content order

`Appearance` (24/32 700, 18 px bottom margin threshold as existing mockup) is followed by two cards, 16 px apart. Sidebar remains General, Playback, Controls, Appearance (active), About; footer `Changes saved automatically`.

**Card 1 — Theme**

- Heading: `Theme` (14/20 600), no helper line.
- Control: `role="radiogroup" aria-label="Theme"`, four tiles in one row at 800 px card width, in this fixed order:
  1. **Violet Arc** — `Lavender + pink`
  2. **Orchid Static** — `Orchid pink + violet`
  3. **Cobalt Horizon** — `Azure + violet`
  4. **Ion Prism** — `Violet + azure` — **selected, default**
- Tile preview height 104 px (down from 118 px to pay for the richer Opacity card); footer height 50 px. The whole tile is the radio target.

**Card 2 — Opacity**

- Heading: `Opacity` (14/20 600), no helper line.
- Two rows stacked, separated by a 1 px `#2A2A2F` hairline inset to match the 20 px card padding. Each row is a 3-zone layout: micro-preview (left) → controls (right).

| Row | Label | Value / slider | Exact helper | Preview |
| --- | --- | --- | --- | --- |
| **2.1** | `Controls over video` | Value `100%`; slider `aria-valuemin=80`, `aria-valuemax=100`, `aria-valuenow=100`, `aria-valuetext="100%"`; step 1; default 100 % | `How see-through the control band is over video. Stops at 80% so text stays readable.` | 176 × 88 px sample video still (reuse the night-lake still from Controls previews) with a 32 px Tier A glass band at the bottom: play dot, 3 px seek rail with progress, tiny elapsed/total. Band tint alpha tracks the slider from 100 % opaque to 80 % glass; blur 24 px `saturate(140%)` stays constant; use selected theme's `--bg-rgb` for tint. Not interactive, `aria-hidden="true"`. |
| **2.2** | `Mini player` | Value `100%`; slider `aria-valuemin=70`, `aria-valuemax=100`, `aria-valuenow=100`, `aria-valuetext="100%"`; step 1; default 100 % | `How see-through the whole mini player is, including controls. Stops at 70% so text stays readable.` | 176 × 88 px neutral desktop-like backdrop (flat `#2B2B31` + two faint outlined window bars, no Gradient B wash) with a 152 × 56 px miniature mini player centered: selected-theme surface, 10 px radius, title stub, 5 px progress, play dot/button, 2 dots. Apply `opacity: value/100` to the entire mini-player layer, including its text and controls, so the preview honestly shows whole-window translucency. Not interactive, `aria-hidden="true"`. |

- Value typography: **Segoe UI Variable Display, 600, 26/32 px**, `font-variant-numeric: tabular-nums lining-nums`, color `text #F5F5F7`, right-aligned, min-width 72 px. This is the one place Settings uses the display face at display scale; no new font family is introduced.
- Label typography: Segoe UI Variable Text 600, 14/20 px, `text`.
- Slider: 28 px hit row, visual rail **6 px** (versus the 4 px standard slider), 18 px thumb, 3 px `surface` ring, `0 0 10px rgb(var(--glow-rgb)/.55)` thumb glow, solid `accent` fill, unfilled `track`. Thumb x-position = `(value − min) / (max − min)` as a percentage; fill from 0 to thumb. Hover thickens glow/brightens thumb, never changes the track to `hover`. During drag, the thumb stays at 100 % visual opacity and the value/previews update on the same frame; no opacity transition lag on the preview.
- Keyboard: Tab enters each slider; ←/↓ decrease by 1, →/↑ increase by 1; Shift+arrow by 5; Home = floor (80 % / 70 %), End = 100 %. Double-clicking a label/value is not required; if implemented, it resets to 100 % with an announced update. `role="slider"` or native `<input type="range">` with visible styled thumb; `aria-describedby` points at the helper.
- No extra "Reset" link per row; the footer already says changes save automatically. The page applies live and persists.

**Moved row — General › Window and tray** (third row after `Remember window size and position`)

- `Keep mini player on top` — switch, default **On**, helper: `The mini player stays above other windows, even when you switch apps.` The mini-player pin mirrors this value.

### 7.2 Wireframe at 800 px content column

```text
Appearance                                           24/32 700

┌─ Theme ───────────────────────────────────────────────────────────────┐
│ ┌───────────┐ ┌───────────┐ ┌───────────┐ ┌───────────┐               │
│ │  preview  │ │  preview  │ │  preview  │ │  preview  │  104 px       │
│ │           │ │           │ │           │ │           │               │
│ ├───────────┤ ├───────────┤ ├───────────┤ ├───────────┤               │
│ │ Violet Arc│ │Orchid Stat│ │Cobalt Hor.│ │ Ion Prism │  50 px        │
│ │ Lavender… │ │ Orchid…   │ │ Azure…    │ │ Violet…   │  ✓ solid      │
│ └───────────┘ └───────────┘ └───────────┘ └───────────┘               │
└───────────────────────────────────────────────────────────────────────┘

┌─ Opacity ─────────────────────────────────────────────────────────────┐
│ ┌────────────┐   Controls over video                            100% │
│ │ video still│   ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━● │
│ │ + glass    │   How see-through the control band is over video. Stops│
│ │   band     │   at 80% so text stays readable.                       │
│ └────────────┘                                                        │
│ ───────────────────────────────────────────────────────────────────── │
│ ┌────────────┐   Mini player                                   100% │
│ │ desktop +  │   ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━● │
│ │ mini player│   How see-through the whole mini player is, including  │
│ └────────────┘   controls. Stops at 70% so text stays readable.       │
└───────────────────────────────────────────────────────────────────────┘
```

The sketch wraps the helpers for width; in the actual 800 px card the right column is 564 px wide, and both helpers fit on one line at 12/16 px (about 81 and 101 characters, roughly 5.2–5.4 px per character in Segoe UI at 12 px). At narrower windows they wrap, the row grows, and the pane scrolls vertically rather than clipping.

### 7.3 Theme card details

- **Grid:** 4 equal columns, 14 px gap unchanged. Tile outer radius 12 px, 1 px border. Preview `.mp` height 104 px (down from 118), footer height 50 px (down from 54). Keep the existing mini-card anatomy: 16 px gradient badge/play mark, two title bars, progress rail with 64 % fill, three dots and 20 px play circle.
- **Tokens:** unselected tile `surface`; selected tile `elevated`; selected border `accent`; selected check circle solid `accent` with `ink` check; unselected check is a hollow ring with `rgb(167 139 255 / .45)` or hairline border. Footer text name 14/20 600 `text`; descriptor 12/16 `muted`.
- **Preview is real theme content:** each tile's preview uses that theme's tokens, including its play/progress gradient inside the mini-player sample. Keep the subtle corner orb if desired, but keep it inside the preview, low opacity, and identical across tiles so it does not bias selection. Do not put any gradient on the tile's outer card or footer.
- **Live apply:** selecting a tile updates the app palette and immediately re-renders the Opacity micro-previews with the newly selected theme's player tokens. The Settings chrome itself stays Neutral B + Ion Prism accents; it does not repaint to Violet Arc when the user selects Violet Arc. (Settings is neutral utility chrome; the player previews are where the chosen theme is shown.)
- **Interaction:** whole tile clickable; roving tabindex; ←/→ moves focus/selection in the radiogroup, optional Enter/Space select if using manual activation; visible 2 px accent focus ring with 2 px offset; hover changes border toward `accent` or lifts with the approved selected shadow, never hue alone. No separate "Apply" button.
- **No "System" tile or light theme.** The app is dark-first and ships four palettes; Infuse's light/dark toggle is a different product decision. If Windows high contrast / forced colors is active, preview gradients are flattened to system colours and selected state uses the system Highlight outline + check.

### 7.4 Opacity card: distinct visual treatment

**Diagnosis of why the current card feels like "everything else":**

- Both cards share the same outer shape, padding, 14 px header, left-aligned text and `surface` fill — nothing signals that one is choose-and-see and the other is measure-and-feel.
- The current Opacity card is a generic form: two equal columns of 14 px labels, 13 px numbers, a 4 px rail and two muted help lines. It uses the same type scale and slider geometry as every other settings control, and has no visual of what changes. Users read numbers instead of seeing an effect.
- The compound heading `Opacity and mini player` gives two different scopes equal billing under one vague noun phrase, while the left/right slider layout hides their order and relationship.

**Treatment (what changes, what stays):**

| Aspect | Current mockup | New treatment | Rule |
| --- | --- | --- | --- |
| Card outer | Standard `surface` card | **Unchanged** `surface` `#0F0F11`, 1 px `#2A2A2F`, 12 px radius, 18/20 padding | Do not fake-select the card or add a gradient wash; distinction is inside. |
| Section title | `Opacity and mini player` | **`Opacity`** alone | One property, two rows. |
| Layout | Two side-by-side slider columns, then a switch row | **Two stacked rows**; each row has a 176 × 88 micro-preview left + 564 px control column right; 14 px gap + inset hairline | Layout echoes "two things that fade" and gives each scope a sample. |
| Type | Label 14, value 13 | Label 14/20 600; **value 26/32 Display 600 tabular**; helper 12/16 muted; all Segoe UI Variable family | Use display scale/weight for the live value only; no novelty font, no all-caps, no gradient text. |
| Slider | 4 px rail, 14 px thumb, no glow | **6 px rail, 18 px thumb, 3 px surface ring, approved thumb glow**, 28 px hit row, solid accent fill, `track` unfilled | Slider becomes the visual centre of each row; keep contrast and focus rules intact. |
| Preview | None | Real rendered micro-previews bound to each slider and active theme; first shows band alpha, second shows whole-layer opacity | Preview is functional, `aria-hidden`, pointer-events none, updates same frame; no decorative illustration. |
| Helper | "80% is the most see-through…"; "Fades the whole floating mini player." | Parallel actionable copy: effect + floor + reason: `How see-through … Stops at 80%/70% so text stays readable.` | Says what fades, which way the slider works, and why the floor exists; no restating the heading. |
| Copy in numbers | `100%` 13 px | `100%` 26 px display, tabular, right-aligned | Compare both scopes instantly. |

**Concrete tokens for the block:**

| Property | Value |
| --- | --- |
| Card | `surface #0F0F11`, border `1px solid #2A2A2F`, radius `12px`, padding `18px 20px` |
| Heading | `Theme` / `Opacity`: Segoe UI Variable Text 600, `14/20`, `#F5F5F7`; margin-bottom `12px` |
| Rows | `display:grid; grid-template-columns: 176px minmax(0, 1fr); column-gap: 20px; align-items: center; padding: 0` ; first row + second row 14 px gap with a 1 px `#2A2A2F` rule between |
| Preview tiles | `176 × 88px`, radius `8px`, border `1px solid #2A2A2F`, overflow hidden, `flex:none`, `pointer-events:none`, `aria-hidden="true"`; inside the Opacity card only, sample media may use blur/gradients because it renders the player |
| Label | Segoe UI Variable Text 600 `14/20`, `#F5F5F7` |
| Value | Segoe UI Variable Display 600 `26/32`, `#F5F5F7`, `font-variant-numeric: tabular-nums lining-nums`, right aligned |
| Slider hit row | height `28px`; rail `6px`, radius `999px`; fill `#A78BFF`; unfilled `#6863AB`; thumb `18px` `#F5F5F7`; ring `3px solid #0F0F11`; glow `0 0 10px rgb(147 144 255 / .55)` |
| Helpers | Segoe UI Variable Text 400 `12/16`, `#A9A9B4` |
| Focus | 2 px `#A78BFF` ring + 2 px `#060607`/`#0F0F11` offset around thumb/native slider; visible on keyboard only |

**Why this reads as "different" without becoming a different app:** the page still uses the same neutral card, same font family and same Ion Prism tokens; what changes is **structure and scale** — previews are tied to controls, numerals are display-sized, and sliders are more substantial. The user sees the effect before reading the help text, which is the job of an appearance setting. The Theme block is choose-by-preview; the Opacity block is tune-by-preview. Each card now has a distinct interaction model.

### 7.5 Height budget at 1280 × 720 (window 1120 × 672)

| Element | Height |
| --- | --- |
| Title bar | 56 |
| Settings viewport (window − title bar) | **616** |
| Pane top padding + `Appearance` heading (32 + 18 margin) + bottom padding | 22 + 50 + 20 = **92** |
| Theme card: border 2 + padding 36 + heading 20 + 12 margin + tile (border 2 + preview 104 + footer 50 = 156) | **226** |
| Gap between cards | **16** |
| Opacity card: border 2 + padding 36 + heading 20 + 12 margin + body (88 + 14 gap + 88 = 190) | **260** |
| **Total** | 22 + 50 + 226 + 16 + 260 + 20 = **594** |
| **Spare inside 616** | **22 px** |

- Trimming the theme preview from 118 → **104 px** and the footer from 54 → **50 px** saves 18 px and creates breathing room. If the theme preview stayed 118/54, the page would still mathematically fit at ~612 px (4 px spare), but it would look cramped and leave no tolerance for font fallback at 125 % scaling; make the trim.
- At content width < 680 px (window narrower than the design width or at large text scale), each Opacity row stacks the preview above the control column (preview `128 × 64` or full-width 16:9 thumbnail), helpers wrap, the card grows and the Settings pane scrolls. Never clip the slider or overlap the footer; the bottom status bar reserves its own height in the scroll viewport.
- The window is still 1120 × 672 inside the 1280 × 720 artboard for this mockup batch; the real app window can resize and scroll per [settings-research.md](settings-research.md). Appearance is no longer a fixed-height-only design.

### 7.6 Interaction and accessibility details

- **Live apply, no Save.** Moving either slider updates the actual player/mini player opacity preference immediately, updates the value text and its micro-preview on the same frame, and persists. The footer `Changes saved automatically` remains the only status.
- **Slider semantics:** use native `<input type="range" min="80" max="100" step="1" value="100">` styled with CSS, or a `role="slider"` with matching ARIA attributes. Associate the label and helper via `aria-labelledby` / `aria-describedby`; set `aria-valuetext="100% opacity"` when custom role is used. Screen readers should announce the label, current %, and the floor helper.
- **No layout shift:** value has a fixed min-width; digits use tabular numerals; changing 100 → 70 changes only digits/fill/preview, never wraps the label or moves the thumb outside its hit row.
- **Focus and hit targets:** whole slider hit row 28 px tall; thumb 18 px visual; the card is not a control. Theme tiles are at least 156 px tall and full-tile targets. Focus ring is never removed; keyboard and screen reader order follow visual order (Theme tiles → Controls over video → Mini player).
- **Contrast:** label/value `#F5F5F7` on `#0F0F11` 17.59:1; helper `#A9A9B4` on `#0F0F11` 8.23:1; slider fill `#A78BFF` on `#0F0F11` 7.09:1; track `#6863AB` on `#0F0F11` 3.61:1 (≥ 3:1 UI component requirement). Thumb fill `#F5F5F7` against filled/unfilled rail and surface is well above 3:1. Thumb glow is decorative enhancement; the thumb fill + ring + track still identify the handle without glow.
- **Reduced motion / reduced transparency:** slider updates are immediate; no animation is required. Under `prefers-reduced-motion`, disable hover transitions; value/preview still update. Under Windows "Transparency effects = off" or `prefers-reduced-transparency`, force both scopes to 100 % opaque, show both rows disabled (not hidden) with the existing helper replaced by `Windows transparency effects are off.` and a value of `100%`; the player and mini player use their solid fallbacks. When the system toggle is re-enabled, restore the user's saved values.
- **Forced colors / high contrast:** native controls, 2 px system Highlight focus outline, no gradient in chrome; theme previews may remain as content but selected tile gets a non-color outline + text cue ("Selected" or check glyph with accessible name). Do not rely on accent border alone.
- **Localisation:** keep helper sentences short and literal, with no concatenated grammar. If "see-through" is awkward in Ukrainian, use the natural equivalent of "transparent" and keep the floor sentence separate. Value percentages stay numeric; controls must tolerate longer labels and `%` spacing across locales. Minimum font sizes remain 12 px (helpers) and 14 px (labels) per settings IA.
- **Empty/edge states:** at floor values, helper text stays the same (it already states the floor); no toast or warning needed. If the OS does not support per-window transparency / hardware overlay path, disable the mini-player opacity row with value 100 % and helper `Transparency is not available on this display.` rather than silently doing nothing.

### 7.7 State and persistence model

- `theme`: one of `violet-arc | orchid-static | cobalt-horizon | ion-prism`; default `ion-prism` for this batch.
- `overlayOpacity`: integer 80–100, default 100; applies only to player control band/overlay chrome; old values below 80 clamp to 80.
- `miniPlayerOpacity`: integer 70–100, default 100; applies to whole mini-player window layer; old values below 70 clamp to 70.
- `keepMiniPlayerOnTop`: boolean, default `true`; stored with window preferences, exposed on General and the mini-player pin.
- Settings stays opaque and unaffected by `theme` and by both opacity values. Theme selection changes player/preview tokens only.

### 7.8 Delta from the current mockup (implementation checklist)

| Current `settings2-appearance.html` / PNG | Change |
| --- | --- |
| Theme card `.mp` 118 px, `.th-foot` 54 px | `.mp` 104 px, `.th-foot` 50 px; adjust `.mp-card` inner spacing to stay balanced. |
| Second card heading `Opacity and mini player` | `Opacity`. |
| `.sliders { grid-template-columns: 1fr 1fr }` with two `.sblock` columns | Replace with stacked `.op-row`s: `grid-template-columns: 176px minmax(0,1fr)`, 20 px gap, 14 px row gap, hairline divider. |
| Values `.sval` 13 px | 26/32 px display, tabular, right aligned, min-width 72 px. |
| Sliders: `.rail` 4 px / `.thumb` 14 px, no glow | 6 px rail / 18 px thumb, 28 px hit row, 3 px surface ring, approved thumb glow, solid fill; no gradient rail. |
| No previews in second card | Add two `aria-hidden` 176 × 88 preview tiles: video still + live-alpha Tier A band; desktop backdrop + live-opacity whole mini-player sample. Drive both from the active theme tokens. |
| Label `Mini player window`, `aria-valuemin="50"` | Label `Mini player`; min **70**; `aria-valuetext` reflects %. |
| Helpers: "80% is the most see-through…" / "Fades the whole floating mini player." | Replace with the exact parallel helpers in §7.1. |
| `.tog-row` `Mini player always on top` in card 2 | Remove from Appearance; add `Keep mini player on top` switch as third row in General › Window and tray. Delete the `margin-top`/divider spacing from card 2 so height computes to 260 px. |
| Card/title styling | Keep flat `surface` card, `#2A2A2F` border, same `Theme`/`Opacity` heading style. No Gradient B wash, no gradient card fill. |

---

## 8. What to drop / what not to add

**Drop from Appearance**

1. **Drop the heading `Opacity and mini player`.** Replace with `Opacity`.
2. **Drop the two-column slider layout.** It flattens hierarchy and makes the two scopes feel like interchangeable form fields; replace with stacked preview rows.
3. **Drop the label `Mini player window`.** Use `Mini player`; "window" is implementation framing and made the label read like a layer property.
4. **Drop the helper `Fades the whole floating mini player.`** It neither explains direction nor legibility floor; replace with the exact helper in §7.1. "Fades" also suggests a transition rather than a steady setting.
5. **Drop `Mini player always on top` from Appearance.** Move the feature to General › Window and tray as `Keep mini player on top`, default On. Do not delete it; keep the mini-player pin synced.
6. **Drop the 50 % floor for whole-window mini-player opacity.** Raise to 70 % (or change the feature to background-only opacity, which is not recommended for v1).
7. **Drop any Gradient B canvas or gradient section/tile-shell treatment.** No radial top wash, no gradient border, no gradient footer, no gradient slider rail. Keep gradients inside preview art only.

**Do not add**

- No "Show controls on hover" switch, no "Show controls when paused" switch, no "Auto-hide controls on hover" toggle. Hover reveal and pause visibility are fixed interaction rules. If timing control is ever requested, one `Auto-hide controls` row belongs on **Controls**, not Appearance.
- No "transparent at rest, full opacity on hover" mode; opacity is constant and hover only reveals controls.
- No extra opacity sliders for main window, title bar, seekbar, subtitles, video brightness or "Settings background transparency". Two scopes only; subtitles already have their own subtitle style system if needed, and Settings stays opaque.
- No "Always on top while playing" mode or mini-player-specific multi-mode dropdown in v1; a single persistent switch is clearer and avoids IINA's wording trap.
- No light theme/"Match Windows" tile, accent-colour picker or custom theme builder; the product is dark-first with four curated palettes, and Windows theme tiles are relevant as a preview pattern, not as a feature list to copy wholesale.
- No per-page Reset button, no "Applies instantly" chip, no extra explanatory banner, no live animation or ambient glow behind the card.

---

## 9. Acceptance checklist

- [ ] Appearance shows exactly two cards: `Theme` (4 tiles, Ion Prism selected) and `Opacity` (two rows: `Controls over video`, `Mini player`), 16 px apart.
- [ ] Heading is `Opacity`, not `Opacity and mini player`; no `Mini player window` string remains in UI, locale file or ARIA labels.
- [ ] `Controls over video`: range 80–100, step 1, default 100, helper exact, preview band alpha tracks value from opaque at 100 to glass at 80, text/icons readable at 80 % worst case.
- [ ] `Mini player`: range 70–100, step 1, default 100, helper exact, preview whole layer (including text/controls) tracks value, 70 % floor enforced on migration and reset, no 0 %.
- [ ] Values render in 26/32 display semibold tabular numerals, no width jitter at 100 → 70.
- [ ] Slider rail is 6 px, thumb 18 px with 3 px surface ring + approved thumb glow, solid `#A78BFF` fill, no gradient rail.
- [ ] Theme previews use each theme's real tokens including its play/progress gradients; tile outer shell/footer remain solid `surface`/`elevated`; selected tile uses accent border + solid check; no Gradient B wash or gradient card fills anywhere.
- [ ] Opacity micro-previews update with the currently selected theme and current slider values; both are `aria-hidden`, pointer-events none, and do not intercept input.
- [ ] `Keep mini player on top` appears under General › Window and tray as third row (default On) and is mirrored by the mini-player pin; no always-on-top row remains on Appearance.
- [ ] No hover/hover-opacity/pause-visibility settings were added. Fixed rules: player controls stay while paused/hovered/focused/dragging and reveal on pointer move; mini-player controls reveal on pointer enter/focus in 160–200 ms and stay while paused/hovered/focused.
- [ ] Hovering either slider thumb/track does not alter page background or opacity values; the mini player opacity is steady, not hover-dependent.
- [ ] Windows "Transparency effects = off" / reduced transparency pins both scopes to 100 % with disabled rows and explanation; forced colors retains visible selected/focus states without gradients.
- [ ] At 1280 × 720 the page fits with no vertical scroll (~594 px used of 616 px viewport, ~22 px spare); at narrower widths / 125–150 % scaling rows stack and the pane scrolls without clipping.

---

## 10. Sources

### YouTube

- [Watch videos on the Miniplayer — Computer (YouTube Help)](https://support.google.com/youtube/answer/9162927?co=GENIE.Platform%3DDesktop&hl=en)
- [Use the inline player — Computer (YouTube Help)](https://support.google.com/youtube/answer/7640367?co=GENIE.Platform%3DDesktop&hl=en)
- [Manage caption settings — Computer (YouTube Help)](https://support.google.com/youtube/answer/100078?co=GENIE.Platform%3DDesktop&hl=en)
- [Using picture-in-picture on your mobile device (YouTube Help)](https://support.google.com/youtube/answer/7552722)
- [Autoplay videos (YouTube Help)](https://support.google.com/youtube/answer/6327615)
- [Change video player size (YouTube Help)](https://support.google.com/youtube/answer/6052392)

### VLC

- [Preferences — VLC Desktop User Documentation 3.0](https://docs.videolan.me/vlc-user/desktop/3.0/en/basic/settings/preferences.html)
- [Video — Full Screen — VLC Desktop User Documentation 3.0](https://docs.videolan.me/vlc-user/desktop/3.0/en/basic/video.html)
- [FAQs about VLC on Windows — VLC Desktop User Documentation 3.0](https://docs.videolan.me/vlc-user/desktop/3.0/en/support/faq/faqwindows.html)
- [VLC 3.0.x `modules/gui/qt/qt.cpp` (setting names, defaults and ranges)](https://github.com/videolan/vlc/blob/3.0.x/modules/gui/qt/qt.cpp)
- [VLC `MainCtx::loadPrefs` / fullscreen controller opacity & mouse-hide timeout references](https://github.com/videolan/vlc/blob/50fca9d2/modules/gui/qt/maininterface/mainctx.cpp)
- [player-teardown.md — VLC 3 and VLC 4 sections](player-teardown.md)

### PotPlayer

- [PotPlayer English.ini mirror (UI labels: Transparency, On Screen Control, Auto hide skin, On top)](https://github.com/2wayne/PotPlayerPortable64/blob/master/App/PotPlayer/Language/English.ini)
- [How to set PotPlayer stay on top? — PotPlayer tutorials](https://potplayer.multimediaplayer.net/tutorials/set-potplayer-stay-on-top/)
- [PotPlayer general and playback settings guide — Cyber Raiden Tech](https://cyberraidentech.blogspot.com/2020/12/potplayer-general-and-playback-settings.html)
- [Optimize Potplayer app — settings for better usability and stability (2025)](https://cyberraiden.wordpress.com/2025/04/30/optimize-potplayer-app-latest-setting-for-better-usability-and-stability)
- [PotPlayer如何设置窗口透明度？(How to set window transparency) — PotPlayer中文站 (third-party guide)](https://www.potplayer-cn.com/how-to-set-potplayer-window-transparency/)
- [A look at PotPlayer in 2020 — gHacks (mini player compact audio interface)](https://www.ghacks.net/2020/12/26/a-look-at-potplayer-in-2020/)
- `docs/research/player-features.md` §4 (PotPlayer skin transparency does not affect video; mini-player/PiP feasibility)

### IINA

- [IINA `en.lproj/Localizable.strings` (current Settings and Music Mode strings)](https://github.com/iina/iina/blob/develop/iina/en.lproj/Localizable.strings)
- [IINA `MiniPlayerWindowController.swift` (mouseEntered/mouseExited control reveal, 0.2 s fade)](https://github.com/iina/iina/blob/develop/iina/MiniPlayerWindowController.swift)
- [IINA UI Preferences — DeepWiki (derived source summary)](https://deepwiki.com/iina/iina/4.3-ui-preferences)
- [IINA Mini Player Mode — DeepWiki (derived source summary)](https://deepwiki.com/iina/iina/3.2-mini-player-mode)
- [iina#4139 — "always float on top while playing" semantics and bugs](https://github.com/iina/iina/issues/4139)
- [iina#5281 — always-visible, non-overlapping toolbar request (fixed in #6132, 2026)](https://github.com/iina/iina/issues/5281)

### Spotify

- [Introducing the Spotify Miniplayer to Spotify Desktop — Spotify Community](https://community.spotify.com/forum/en/discussion/5956132/introducing-the-spotify-miniplayer-to-spotify-desktop)
- [How Spotify used the Picture-in-Picture API to build the Spotify Miniplayer — Chrome for Developers](https://developer.chrome.com/blog/spotify-picture-in-picture)
- [Spotify finally unveils a desktop app miniplayer… — TechRadar](https://www.techradar.com/computing/software/spotify-finally-unveils-a-desktop-app-miniplayer-to-end-window-juggling-but-theres-a-catch)
- [macOS mini player changing opacity — Spotify Community Live Idea (Feb 2026, not shipped)](https://community.spotify.com/t5/Live-Ideas/macos-mini-player-changing-opacity/idi-p/7326254)
- [settings-research.md — Spotify Desktop settings layout notes](settings-research.md)

### Apple Music

- [Use Music MiniPlayer on Mac — Apple Support](https://support.apple.com/guide/music/use-music-miniplayer-mus71d7dcfce/mac)
- [Use the Mini Player in Apple Music on Windows — Apple Support](https://support.apple.com/guide/music-windows/use-the-miniplayer-mus71d7dcfce/windows)
- [Use iTunes MiniPlayer on PC — Apple Support (historical naming comparison)](https://support.apple.com/guide/itunes/use-itunes-miniplayer-itns3fb16380/windows)

### Infuse

- [Settings Overview — Firecore Support (updated Nov 2026)](https://support.firecore.com/hc/en-us/articles/360015608854-Settings-Overview)
- [PiP Unavailable for some videos — Firecore Community (system PiP codec limits)](https://community.firecore.com/t/pip-unavailable-for-some-videos/39183)
- [Infuse Release Notes — Firecore](https://firecore.com/releases)

### Windows 11

- [Personalize your Windows experience with themes — Microsoft Support](https://support.microsoft.com/en-us/windows/experience/personalization/personalize-your-windows-experience-with-themes)
- [Personalize your Colors in Windows — Microsoft Support](https://support.microsoft.com/en-us/windows/change-colors-in-windows-d26ef4d6-819a-581c-1581-493cfcc005fe)
- [Appendix D: Set up your device for screen comfort — Microsoft Support (Transparency effects under Visual effects)](https://support.microsoft.com/en-us/accessibility/windows/magnifier/appendix-d-set-up-your-device-for-screen-comfort)

### Internal design and canon references

- [color.md](color.md) — Ion Prism tokens, palette contrast, gradient restrictions, glass tiers, opacity floors
- [settings-background.md](settings-background.md) — flat Neutral B verdict vs Gradient B/C
- [settings-research.md](settings-research.md) — settings shell, row rhythm, typography, previews, button conventions
- [settings-ia.md](settings-ia.md) — five-page IA, prior Appearance rows and height budget
- [design.md](../design.md) — player overlay visibility, auto-hide, mini-player/PiP separation
- [player-teardown.md](player-teardown.md) — YouTube/VLC/IINA/Spotify control and auto-hide measurements
- [ui-principles.md](ui-principles.md) — grouping, hierarchy, accessibility principles
- `docs/designs/src/settings2-appearance.html`, `docs/designs/src/settings-gradient-b.html` — Neutral B Appearance and Gradient B mockups
