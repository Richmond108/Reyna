# Windows Video and Audio Player Landscape — Late 2026

**Research date:** 19 December 2026  
**Scope:** Windows 10/11 desktop players, focused on local playback, codecs, UI, licensing and maintenance status. Music players are covered separately because video-first players are generally poor library managers.

**Method:** Desk research from official product pages, repositories, release notes and licence texts, plus recent user complaints from r/VLC, VLC GitLab, Super User and 2026 reviews. No hands-on benchmarking was performed; performance and stability claims are qualitative and depend on hardware, drivers and files.

## At a glance

- **VLC** remains the safest compatibility default, but stable Windows VLC is still 3.x; the VLC 4.0 QML redesign and media library are not yet released as stable desktop software.
- **mpv** is the reference for rendering quality, scripting and control; **mpv.net** adds a Windows GUI but still expects mpv-level comfort and .NET 10.
- **PotPlayer** is the deepest Windows power-user toolbox; **MPC-HC** and **MPC-BE** are the lightweight classic options; **SMPlayer** stands out for per-file resume and subtitle workflow.
- **KMPlayer** and **GOM** compete mainly on codec/subtitle convenience, but closed-source status, ads/upsells and installer caution are persistent caveats.
- **LosslessCut** is a companion lossless editor, not a VLC replacement.
- Among music players, **MusicBee** is the best default for local Windows libraries; **foobar2000** wins on control, **AIMP** on lightweight all-in-one tools, **Dopamine** on modern simplicity, **MediaMonkey** on very large libraries, and **Strawberry** on open-source collection management (with a Windows sponsorship caveat).

## Video players

| Player and status | Engine and platform | License | UI style | Standout features | Main weaknesses |
|---|---|---|---|---|---|
| **VLC** — 3.0.24 (22 Sep 2026); 3.0.25 in progress; 4.0 still nightly/beta on desktop [1][2][5][7] | **libVLC**, modular C/C++ engine; FFmpeg 8.1.2 since 3.0.24; Windows, macOS, Linux, BSD, mobile [1][2][3] | **GPL-2.0-or-later** app; **libVLC LGPL-2.1-or-later**; free, no ads or tracking [1][3][4] | Classic Qt desktop UI; dense menus, toolbar and skins; dark-palette work exists, but the 3.x look is dated; VLC 4's QML UI is not stable yet [5][6][8] | Plays almost anything without codec packs; discs, network streams, capture, subtitles and sync tools, casting, hardware decode, HDR/8K claims; cross-platform parity [1][4] | Dated/cluttered UI; settings hard to discover; weak library and playlist workflow; high-DPI scaling and GPU/HDR playback inconsistencies; long wait for VLC 4.0 [5][8][9][10][11][16] |
| **mpv** — 0.42.0 (5 Nov 2026) [23] | **libmpv / mpv core** (FFmpeg, libplacebo, libass); MPlayer/mplayer2 lineage; Windows, macOS, Linux [23][24] | **GPL-2.0-or-later** by default; **LGPL-2.1-or-later** for builds without GPL-only parts; release includes GPL/LGPL libmpv variants [23][24] | No conventional GUI: keyboard/CLI-driven plus minimal OSC; context menus via Lua and menu.conf; a floating OSC layout arrived in 0.42 [23] | Best-in-class rendering control: gpu-next/libplacebo scaling, colour management, frame timing, interpolation and HDR; scripting, shaders, IPC; 0.42 adds DVD/Blu-ray menu navigation, ISO playback, HTTP/2-3 and Dolby Vision Profile 7 [23] | Steep learning curve and config-file workflow; hardware decoding is off by default and needs hwdec; no full GUI; first-party Windows releases are CI builds and many users rely on third-party builds [23][24][25] |
| **mpv.net** — 7.1.2.0 (9 Jan 2026, latest stable; libmpv 0.41) [26][27] | **libmpv front end** in C#/.NET; Windows 10+ [26][28] | **GPL-2.0** [26] | Modern Windows GUI wrapper around mpv: themes, context menus, searchable config and input editors, OSC [26] | Most mpv power with a real GUI; themes, .NET extension API, command-line support, portable and ARM64 builds [26][27] | Windows-only; requires .NET Desktop Runtime 10.0; stable release lags upstream mpv; internet streaming needs yt-dlp; still aimed at users comfortable with mpv concepts [26][27][28] |
| **PotPlayer** — build 261021 (21 Oct 2026); ARM64 since 260819 [31] | Proprietary closed-source player, DirectShow-based with built-in FFmpeg-derived decoders and OpenCodec; D3D11 video and WASAPI audio defaults since 261021; Windows 7–11 x86/x64/ARM64 [29][31] | **Proprietary freeware** (Kakao EULA; no modification, reverse engineering or redistribution) [30] | Dense, classic, skinnable Windows player; right-click menus and F5 preferences; not minimal or beginner-oriented | Very deep renderer, filter, decoder, subtitle, shortcut, bookmark and capture controls; DXVA/CUDA/Quick Sync; 3D/360; libass output (260401); live audio-to-subtitle (250909); ReplayGain and 180° video (261021) [29][31] | Windows-only; closed source; settings overload; historical bundling/corner-ad controversy still affects trust; official download discipline matters [29][32] |
| **MPC-BE** — 1.9.3 (5 Nov 2026) [34] | Native Win32/C++ **DirectShow** player; own decoders plus FFmpeg, dav1d and VVdeC; bundled MPC Video Renderer 0.11.1; Windows 7–11 x86/x64 [33][34] | **GPL-3.0** [33] | Compact classic menu/toolbar Win32 UI; very configurable, dated but fast | Lightweight local playback; internal codecs including AV1 and VVC; hardware decode; Dolby Vision fixes; ISO mounting; full MPC Video Renderer support; portable builds; optional yt-dlp [33][34] | Windows-only; technical splitter/renderer options; less beginner-friendly; web playback depends on yt-dlp; HDR and subtitle setup are not always plug-and-play [33][34] |
| **MPC-HC** — 2.8.5 (Nov 2026) [35][36] | Native **DirectShow** player; LAV Filters for decoding; MPC Video Renderer included; Windows 7–11 [35][36] | **GPL-3.0** [35][36] | Classic compact MPC UI; light, dark and classic themes; functional rather than modern [36] | Mature, simple and lightweight; HDR through MPC Video Renderer; subtitle search hotkey, libass/WebVTT, A-B repeat, seek-bar previews and resume; optional yt-dlp [35][36] | Windows-only; advanced HDR/renderer/subtitle setup remains manual; web playback depends on yt-dlp; interface and feature set are conservative [35][36] |
| **SMPlayer** — 26.8.29 (30 Aug 2026) [37][39] | **Qt front end** for MPlayer or mpv; Windows, Linux, macOS [37][38] | **GPL-2.0** [38] | Traditional Qt menus, toolbars, skins and icon themes; functional, not modern | Remembers per-file position, audio/subtitle track and volume; subtitle search/download; YouTube via yt-dlp; filters and equalizer; 26.8 adds seek-hover thumbnails, playlist progress memory and secondary subtitles [37] | Dated UI; depends on external MPlayer/mpv engine; modest release cadence; online features rely on external services; less native Windows polish [37][38] |
| **KMPlayer** — classic 4.2.3.x and 64X 2026.10.27.9 (Oct 2026) [40][41] | Proprietary internal codec stack; Windows plus mobile apps [40][41] | **Proprietary freeware**; ad-supported history; separate classic and 64X builds with differing vendor claims [40][41] | Skinned classic player; cluttered right-click/preferences model, especially in the classic build [40][41] | Wide format coverage, 4K/8K and high-frame-rate claims, hardware acceleration, 3D/VR, subtitle styling, URL/network/cloud playback, capture/GIF tools and mobile ecosystem [40] | Closed source; ads/bundleware history and confusing two-build lineup; cluttered UI; vendor no-ad/no-tracking claims are not an independent audit; third-party installers are risky [40][41] |
| **GOM Player** — 2.3.123 build 5393 (13 Oct 2026); GOM Player+ paid edition [42][43][69] | Proprietary built-in codec engine plus codec finder; Windows, macOS and mobile [42][44] | **Freeware, ad-supported**; GOM Player+ one-time paid license (listed at $11 promotional / $22 regular at time of check); AI features use credits or subscription [42] | Skinnable, classic player with basic/classic modes; free build carries advertising [43][44] | Codec finder, subtitle search/sync and AI subtitle generation, 360° VR, A-B repeat, capture and audio extraction, simple playback [42][44] | Ads in free version; large installer and optional offers; closed source; Plus and AI upsells; less compelling than free ad-free alternatives for power users [42][43][44][69] |
| **LosslessCut** — 3.70.2 (28 Oct 2026) [48][49] | **Electron/React/TypeScript GUI over FFmpeg/FFprobe**; stream copy, no re-encode; Windows, macOS, Linux x64/ARM64 [45][49] | **GPL-2.0-only**; paid Mac/Microsoft Store builds fund development [47][49] | Modern dark/light Electron timeline and segments UI; task-focused, not a playback library [45] | Lossless cut/split/merge/remux, track add/remove/extract, metadata and rotation edits, scene/black/silence detection, snapshots and frame export, batch list, CLI and HTTP API, chapter/EDL/CSV import [45][46] | Not frame-accurate: cuts start at the keyframe before the chosen point; cannot crop, resize, add effects, re-encode, burn subtitles or mix audio; not a daily player or library; Electron footprint; newest GitHub builds are described by the author as public beta [45][47] |

## Music players

| Player and status | Technology and platform | License | UI style | Standout strengths | Main weaknesses |
|---|---|---|---|---|---|
| **MusicBee** — 3.7.9796 (29 Oct 2026) [50][51] | Native Windows/.NET library and player; WASAPI and ASIO output; Windows 7–11 [50][52] | **Freeware; not open source** [68] | Dense, library-centric desktop app with skins; powerful but busy | Best all-round Windows library manager: auto-tagging, artwork lookup, CD ripping, device sync with on-the-fly conversion, podcasts/radio, 10/15-band EQ and DSP, gapless playback, WASAPI/ASIO, Winamp plugins, portable edition [50] | Windows-only; closed source; feature density can overwhelm; .NET-based; some encoders need extra setup and large-library customisation adds complexity [50][68] |
| **foobar2000** — 2.26.x (Nov 2026; 2.26.3 announced 18 Nov) [53][54] | Native modular player with built-in and component decoders; Windows, macOS, Android, iOS [53][54] | **Proprietary freeware** (custom license; unmodified installers redistributable) [53][54] | Plain utilitarian default layout; deeply editable layout and keyboard shortcuts; best appearance requires setup [53] | Very light and fast; gapless playback, full ReplayGain, advanced tagging, CD ripping, transcoding, DSP/VST, components, network playback, radio, no telemetry [53] | Default UI is sparse/dated; steep learning curve; best features require components and layout work; Linux only through Wine [53][54] |
| **AIMP** — 5.40.2731 (12 Nov 2026); 6.00 RC 2 (18 Dec 2026) [56] | Native Windows audio engine with FFmpeg components; Windows (Vista+); Linux via Wine in 5.x, native Linux/Win11 ARM planned for 6.x [55][56] | **Proprietary freeware** [57] | Traditional compact skinnable player (Charm UI, Bliss 4K, Pandemic); classic playlist-first layout [55] | Very light (21 MB 64-bit installer), 20-band EQ, 32-bit processing, ASIO/WASAPI exclusive, converter, CD grabber, tag editor, radio, scheduler, ReplayGain, broad format support including DSD/modules [55][56] | Closed source; library management trails MusicBee/MediaMonkey; no macOS; skin-dependent dated look; v6 is still a release candidate [56] |
| **Dopamine** — 3.0.12 (7 Nov 2026) [59] | Electron + Angular + TypeScript; Windows, macOS, Linux [58][59] | **GPL-3.0** [58] | Clean, modern, album-art and artist-centric UI; light/dark themes; mini player; very approachable | Simple local library setup; smart playlists, lyrics, themes, tag/artwork editing, gapless, crossfade, ReplayGain, Last.fm/ListenBrainz scrobbling, audio device selection (3.0.12) [58][59] | Electron RAM use is high (about 474 MiB across eight processes in one Linux test); gapless is off by default; no CD ripping or conversion; lighter tagging and large-library tools than MusicBee/MediaMonkey [59][60][70] |
| **MediaMonkey** — 2024.2.2; Standard, Gold and Lifetime Gold [62] | Native Windows library/player plus Android and iOS companion apps [61][62] | **Proprietary freemium:** Standard free; Gold $39.95 one-time; Lifetime Gold $99.95 [62] | Dense database/library manager, skinnable; powerful but dated and busy [63][71] | Manages 100,000+ files (vendor claim); auto-tagging and artwork, duplicate detection, file organisation, playlists/AutoPlaylists, Auto-DJ, ripping, conversion, device sync, DLNA/cast [61][62][63] | Heavier, busier UI; key automation sits behind Gold; free streaming capped at 30 minutes; Windows release cycle; more than casual listeners need [62][63][71] |
| **Strawberry** — 1.2.31 (Oct 2026) [64][67] | C++ with Qt 6 and GStreamer; Windows, macOS, Linux, BSD [64][66] | **GPL-3.0**; Windows/macOS binaries currently sponsor-only ($7/month) [64][65] | Conventional Qt collection manager/player (Clementine lineage); dense, tabbed desktop UI [66] | Strong local collection and tagging, smart/dynamic playlists, artwork and lyrics providers, EQ/analyzer, ReplayGain/EBU R128, Subsonic/Plex/Jellyfin, Tidal/Spotify/Qobuz integrations, Plex/Jellyfin added in 1.2.31 [64][65] | Windows/macOS builds are sponsor-gated; Windows lacks audio CD and device transfer except older iPods; conventional UI; GStreamer dependencies; no official mobile app [64][65] |

## VLC: most common UI and behaviour complaints

These are the recurring themes in 2025–2026 user threads, VLC GitLab issues and reviews. Some are old or hardware/file-specific, and at least one high-profile 3.0.24 bug has fixes queued for 3.0.25, but together they define VLC's reputation gap between capability and daily usability.

| Area | What users complain about | Context and evidence |
|---|---|---|
| **Dated, cluttered look** | UI feels old and out of place on Windows 11; menus and toolbars are dense; dark mode and skin support are inconsistent | The stock Qt UI has barely changed in years; VLC's own 4.0 work targets a new QML interface, library, simpler player view, classic mode, improved playlists and better dark/high-contrast themes [6][7][8] |
| **Settings maze and poor discoverability** | Preferences are confusing; useful options are buried under "All" settings; feature names are developer-oriented; users call it one of the worst settings dialogs among mainstream apps | Simple vs. Advanced split and nested categories obscure common tasks such as subtitle language defaults, track selection, hardware acceleration and resume behaviour [9][10] |
| **High-DPI and multi-monitor scaling** | Toolbar buttons and text are tiny on 125–200% scaling or on secondary 4K monitors; mixed-DPI setups render at the wrong size | Long-standing Qt scaling issue; workarounds involve Windows DPI overrides or Qt environment variables, and multiple monitors with different scaling still misbehave [11][12] |
| **Skins degrade usability** | Custom skins are non-responsive, resize only from the bottom-right corner, hide toolbars or options, and often look older than the default | VLC's skin system is legacy; users report switching skins makes basic window management unintuitive [13] |
| **Weak playlist and library workflow** | Playlist handling feels dated for music libraries; large M3U files can take minutes to open because of preparsing; sorting by filename vs. metadata confuses album-order playback | VLC is a file opener first, not a library manager; users are often told to use a separate music player or another app to build playlists [14][15] |
| **HDR, 4K and hardware-decoding inconsistency** | Stutter on 4K/8K 10-bit AV1, washed-out or shifting HDR colours, and codec-specific playback failures | VLC GitLab issues document HDR colour errors when switching clips and 4K/8K AV1 frame drops; workarounds usually involve disabling hardware acceleration or changing output modules [16][17] |
| **Pause/resume freeze on newer GPUs** | On Windows 11 with VLC 3.0.24, some H.265 10-bit files resume audio but leave video frozen after pause; users report the same on RTX 40/50 cards | Reported in November 2026; commenters link it to an existing VLC bug and say fixes are queued for 3.0.25, so stable 3.0.24 users must disable hardware acceleration or restart [18] |
| **Resume and per-file state are unreliable or hidden** | "Continue Playback" does not always save position even when enabled; VLC reverts to the default audio/subtitle track on reopen | Resume depends on additional "Save recently played items" behaviour and sometimes fails outright; remembering track choice requires advanced track settings rather than per-file memory [19][20] |
| **Unexpected playback and playlist continuation** | VLC starts playing where it left off unprompted, or keeps advancing to the next playlist item when the user expects it to stop | Usually tied to recent-media/resume and playlist repeat/loop configuration, but the defaults and UI make the behaviour hard to predict [21][22] |
| **Subtitle/sync fiddling** | Embedded subtitles do not auto-select, default language logic is opaque, and delay/track adjustments require manual intervention | Auto-selection is unreliable when tracks lack language tags or when there is only one embedded subtitle; sync and subtitle controls work but are not obvious [9][10] |

**Fairness note:** VLC's core strengths remain real: it opens odd containers and damaged/partial files, handles discs and streams, needs no codec pack, runs on almost everything, and is free of ads and tracking. Most complaints above are UX debt accumulated in the 3.x line rather than evidence that VLC cannot play the file. VLC 4.0 is intended to address the interface, media library, playlist and theme gaps, but desktop 4.0 is still not a stable release as of December 2026 [5][6][7][8].

### Implications for a new Windows player

- **Win on daily usability, not codec count alone:** fast native startup, clear first-run defaults, discoverable settings and a polished Windows 11 look are differentiators against VLC 3.x.
- **Make per-file state reliable:** resume position, audio track, subtitle track, volume and playback speed should persist per file and sync predictably, with obvious controls.
- **Treat high-DPI, multi-monitor and HDR/GPU fallback as core features:** automatic safe-mode fallback when hardware decoding fails would address a recurring VLC complaint.
- **Offer a simple player mode and an optional library mode:** users resent being forced into either a bare playlist or a heavy database; VLC 4.0 itself is moving toward both a simpler player and a media library.
- **Be explicit about licensing and monetisation:** the market clearly segments into open source (VLC, mpv, MPC, SMPlayer, LosslessCut, Dopamine, Strawberry) and proprietary freeware with ads/upsells or closed code (PotPlayer, KMPlayer, GOM, MusicBee, AIMP, MediaMonkey). Trust is a product feature.

## Sources

1. VideoLAN — VLC official product page: https://www.videolan.org/vlc/
2. VideoLAN — VLC 3.0.24 release notes: https://www.videolan.org/vlc/releases/3.0.24.html
3. VideoLAN — VLC README and licence: https://code.videolan.org/videolan/vlc/-/blob/master/README.md
4. VideoLAN — libVLC overview and licence: https://www.videolan.org/vlc/libvlc.html
5. VideoLAN — VLC milestones (3.0.25, 4.0, Qt redesign): https://code.videolan.org/videolan/vlc/-/milestones
6. Jean-Baptiste Kempf — "VLC for Vega OS" (QML interface; libvlc 4 preview): https://jbkempf.com/blog/2026/vlc-vegaos
7. VideoLAN — VLC nightly builds warning: https://nightlies.videolan.org/
8. VideoLAN — VLC NEWS (4.0 interface and library plans): https://github.com/videolan/vlc/blob/master/NEWS
9. r/VLC — "New UI redesign? What do you think?": https://www.reddit.com/r/VLC/comments/1x6h1y1/new_ui_redesign_what_do_you_think/
10. r/VLC — "Why is VLC so difficult to use?": https://www.reddit.com/r/VLC/comments/1cvddwm/why_is_vlc_so_difficult_to_use_trying_to_enable
11. VLC GitLab — issue #26244, "toolbar buttons/ui very small": https://code.videolan.org/videolan/vlc/-/work_items/26244
12. Super User — "VLC Incorrect UI scaling on secondary monitor": https://superuser.com/questions/1931264/vlc-incorrect-ui-scaling-on-secondary-monitor
13. r/VLC — "Why Are VLC (Skins) So Dumb?": https://www.reddit.com/r/VLC/comments/1w2sy83/why_are_vlc_skins_so_dumb/
14. r/pcmasterrace — Winamp vs. VLC library discussion: https://www.reddit.com/r/pcmasterrace/comments/1k0kuip/unpopular_opinion_winamp_vcl_player
15. r/VLC — large M3U takes minutes to open: https://www.reddit.com/r/VLC/comments/lixs2p/vlc_takes_several_minutes_to_open_a_large_m3u_file
16. VLC GitLab — issue #27694, HDR curve setup when switching clips: https://code.videolan.org/videolan/vlc/-/work_items/27694
17. VLC GitLab — issue #28808, 4K/8K 10-bit AV1 stutter: https://code.videolan.org/videolan/vlc/-/work_items/28808
18. r/VLC — VLC 3.0.24 pause freeze, audio continues: https://www.reddit.com/r/VLC/comments/1xwc3cg/vlc_3024_on_win_11_pausing_playback_causes_video/
19. r/VLC — VLC 3.0.23 not saving/resuming playback position: https://www.reddit.com/r/VLC/comments/1wat9e7/vlc_3023_not_savingresuming_playback_position_on/
20. r/VLC — player reverts to default audio/subtitle track: https://www.reddit.com/r/VLC/comments/1vrr1ol/how_to_make_the_player_stick_to_the_same_audio/
21. r/VLC — "VLC Keeps Playing When I Didn't Ask It To": https://www.reddit.com/r/VLC/comments/1dg4kst/vlc_keeps_playing_when_i_didnt_ask_it_to
22. r/VLC — "VLC Keeps Playing Next Thing on Playlist": https://www.reddit.com/r/VLC/comments/1rqsfvb/vlc_keeps_playing_next_thing_on_playlist
23. mpv — v0.42.0 release notes: https://github.com/mpv-player/mpv/releases/tag/v0.42.0
24. mpv — README (licence, hardware decoding): https://github.com/mpv-player/mpv
25. mpv — installation and builds: https://mpv.io/installation/
26. mpv.net — repository and README: https://github.com/mpvnet-player/mpv.net
27. mpv.net — v7.1.2.0 release: https://github.com/mpvnet-player/mpv.net/releases/tag/v7.1.2.0
28. mpv.net — manual (requirements, yt-dlp): https://github.com/mpvnet-player/mpv.net/blob/main/docs/manual.md
29. PotPlayer — official site: https://potplayer.tv/
30. PotPlayer — End User License Agreement: https://potplayer.io/publicRelation
31. PotPlayer — official update history: https://t1.daumcdn.net/potplayer/PotPlayer/v4/Update2/UpdateChs.html
32. gHacks — PotPlayer bundling history and re-test: https://www.ghacks.net/2020/12/26/a-look-at-potplayer-in-2020
33. MPC-BE — repository and README: https://github.com/Aleksoid1978/MPC-BE
34. MPC-BE — 1.9.3 release: https://github.com/Aleksoid1978/MPC-BE/releases/tag/1.9.3
35. MPC-HC — clsid2 repository and README: https://github.com/clsid2/mpc-hc
36. MPC-HC — project site: https://mpchc.org/
37. SMPlayer — latest changes (26.8.29): https://www.smplayer.info/en/latest
38. SMPlayer — mpv support: https://www.smplayer.info/en/mpv
39. SMPlayer — v26.8.29 release: https://github.com/smplayer-dev/smplayer/releases/tag/v26.8.29
40. TechSpot — KMPlayer download and specifications: https://www.techspot.com/downloads/3746-kmplayer.html
41. Softpedia — KMPlayer listing: https://www.softpedia.com/get/Multimedia/Video/Video-Players/KMPlayer.shtml
42. GOM Lab — GOM Player+ official page: https://www.gomlab.com/en/gomplayerplus-media-player
43. GOM Lab — FAQ, GOM Player Plus vs. free version: https://www.gomlab.com/en/faq-info?id=192&page=16
44. ExeDepot — GOM Player review (2026): https://exedepot.com/en/soft/gom-player
45. LosslessCut — official site: https://losslesscut.app/
46. LosslessCut — features: https://losslesscut.app/docs/features
47. LosslessCut — FAQ (limitations and beta note): https://losslesscut.app/docs/faq
48. LosslessCut — v3.70.2 release: https://github.com/mifi/lossless-cut/releases/tag/v3.70.2
49. LosslessCut — version and licence page: https://losslesscut.com/
50. MusicBee — official site: https://getmusicbee.com/
51. MusicBee — downloads and current version: https://getmusicbee.com/downloads/
52. Forge PC — best free music players for Windows 2026: https://forgepc.co.uk/picks/best-free-music-players-windows-2026
53. foobar2000 — official overview: https://foobar2000.org/
54. foobar2000 — Windows downloads and licence: https://www.foobar2000.org/windows
55. AIMP — features: https://aimp.ru/?do=features&os=windows
56. AIMP — downloads and versions: https://aimp.ru/?do=download&os=windows
57. AIMP — End User License Agreement: https://aimp.ru/?do=eula&os=desktop
58. Dopamine — GitHub README: https://github.com/digimezzo/Dopamine
59. Dopamine — v3.0.12 release: https://github.com/digimezzo/dopamine/releases/tag/v3.0.12
60. LinuxLinks — "Revisited: Dopamine" (2026): https://www.linuxlinks.com/revisited-dopamine-electron-based-music-player/
61. MediaMonkey — official site: https://www.mediamonkey.com/
62. MediaMonkey — Gold pricing and features: https://www.mediamonkey.com/gold
63. Impulse Gamer — MediaMonkey review (2026): https://www.impulsegamer.com/mediamonkey-review
64. Strawberry — official site and downloads: https://www.strawberrymusicplayer.org/
65. Strawberry — GitHub README: https://github.com/strawberrymusicplayer/strawberry
66. LWN — Strawberry review (2026): https://lwn.net/Articles/1069368/
67. Strawberry — releases: https://github.com/strawberrymusicplayer/strawberry/releases
68. MusicBee forum — licence clarification (free, but not open source): https://getmusicbee.com/forum/index.php?topic=38966.0
69. Softpedia — GOM Player listing and version: https://www.softpedia.com/get/Multimedia/Video/Video-Players/Gom-Player.shtml
70. ExeDepot — Dopamine review (2026): https://exedepot.com/en/soft/dopamine
71. Cysoro — best music management software for Windows (Dec 2026): https://www.cysoro.com/blog/best-music-management-software-windows
