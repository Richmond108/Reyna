- [x] Frontend UX fix: settings button now uses a proper gear icon (was sun like); topbar Update button replaced with sparkle What's new button, labels EN/UK fixed, dead styles removed | ЗРОБЛЕНО
# Media Player: to-do list (from Richard's dictation, 19.12.2026)

Rule: work top down, one by one. Status: НЕ ЗРОБЛЕНО / ЗРОБЛЕНО
Working folder: E:\MediaPlayer (rename when the name is chosen)
VERY IMPORTANT RULE: after finishing any batch of work, run a second full check against this to do list and the audit files. If anything was skipped, only partly done, or broken, do it immediately before reporting done. Never call a task finished on the first pass without this recheck.

## Research and decisions
- [ ] Research VLC Media and video/audio players overall: competitors, what is needed for a casual movie and music watcher | НЕ ЗРОБЛЕНО
- [ ] Explain every unfamiliar VLC menu item (Renderer, Open Disc, Network stream, Capture device, Convert/Save, Stream, Save playlist XSPF, Stereo mode, Visualizations, 3D output, Always fit window, Set as wallpaper, Zoom, Aspect ratio, Crop, Fit, Deinterlace, VLM, Program guide, Messages, Customize interface, profiles) | НЕ ЗРОБЛЕНО
- [ ] Propose app names that are not taken; Ukraine related; he dislikes "видиво" in English | НЕ ЗРОБЛЕНО
- [ ] Propose dark color themes (orange is VLC, blue is not wanted) and send design options to Telegram | НЕ ЗРОБЛЕНО
- [ ] Decide tech stack | НЕ ЗРОБЛЕНО
- [ ] Decide the skip list (Open Disc, Convert/Save, Stream, Browse, Discover and the rest) | НЕ ЗРОБЛЕНО

## Workflow (same as MarkIt)
- [ ] GitHub repo under Richmond108, private | НЕ ЗРОБЛЕНО
- [ ] Save every hour of work (regular commits, like MarkIt) | НЕ ЗРОБЛЕНО
- [ ] Release pipeline like MarkIt: installer (NSIS/MSI), GitHub release, in-app update button (updater + latest.json) | НЕ ЗРОБЛЕНО

## Window and modes
- [ ] Fullscreen toggle that works: leaving fullscreen or losing the border gives back a real normal-size window (VLC bug: stays full screen) | НЕ ЗРОБЛЕНО
- [ ] Resize from every edge; remember window size and position | НЕ ЗРОБЛЕНО
- [ ] Double-click on a video file opens it in the app (file association, installer) | НЕ ЗРОБЛЕНО
- [ ] Mini player: small, resizable from edges, rounded corners, adjustable opacity, always on top | НЕ ЗРОБЛЕНО
- [ ] Picture in picture (PiP) | НЕ ЗРОБЛЕНО
- [ ] Rounded corners everywhere: no sharp squares or rectangles | НЕ ЗРОБЛЕНО
- [ ] Dark theme | НЕ ЗРОБЛЕНО
- [ ] Opacity setting for the player | НЕ ЗРОБЛЕНО
- [ ] One consistent icon style; our own icons | НЕ ЗРОБЛЕНО

## Main player layout (screenshot 1)
- [ ] Top bar: back arrow, logo; file title top left over the video | НЕ ЗРОБЛЕНО
- [ ] Bottom bar left: comment icon (check if needed), bookmark, sliders; center: skip back, previous, big round play, next, skip forward; right: volume icon + slider, snapshot, fullscreen | НЕ ЗРОБЛЕНО
- [ ] Tracks panel: Subtitle / Audio / Video tracks columns with check marks (screenshot 2) | НЕ ЗРОБЛЕНО
- [ ] Time: elapsed bottom left, total bottom right; clicking toggles remaining time (YouTube style) | НЕ ЗРОБЛЕНО
- [ ] Volume: mouse wheel up to 200%; click icon mutes; top right overlay shows "Volume: 100%" info (screenshot 3) | НЕ ЗРОБЛЕНО
- [ ] Playback speed button "1x" with YouTube style presets menu (0.25x to 2x, and 3x 5x or as YouTube) | НЕ ЗРОБЛЕНО
- [ ] No clutter: no Extended settings panel for now | НЕ ЗРОБЛЕНО

## Home screen
- [ ] Home: Open File, Open Folder, drag and drop; no Open Disc, no junk | НЕ ЗРОБЛЕНО
- [ ] Continue Watching list: remembers the position; on reopening a file a popup offers to continue where he left off | НЕ ЗРОБЛЕНО
- [ ] Clear button for Continue Watching; clear one item; never show deleted or missing files; show real remaining time (VLC shows -1ms) | НЕ ЗРОБЛЕНО
- [ ] List / Grid toggle | НЕ ЗРОБЛЕНО
- [ ] Real video thumbnails in every list: a frame from the actual video; NEVER an app icon or logo overlay on top (VLC puts the cone on failed thumbnails) | НЕ ЗРОБЛЕНО
- [ ] A-Z grouping with letter headers in the list (screenshot 8) | НЕ ЗРОБЛЕНО
- [ ] Tabs: Home, maybe Video and Music; no Browse, no Discover | НЕ ЗРОБЛЕНО
- [ ] Open Recent Media on the home screen (VLC hides it in a menu) | НЕ ЗРОБЛЕНО
- [ ] Recent list: show and clear | НЕ ЗРОБЛЕНО

## Media item context menu
- [ ] Right-click menu (screenshot 6): Play, Play as audio, Enqueue, Add to favorites, Add to video-only playlist, Add to playlist, Mark as unseen, Open containing folder, Delete file from system, Media information | НЕ ЗРОБЛЕНО
- [ ] Media information dialog with real metadata (title, duration, resolution, codecs, path, size, bitrate) | НЕ ЗРОБЛЕНО
- [ ] Delete file from system: with confirmation; decide recycle bin or hard delete | НЕ ЗРОБЛЕНО
- [ ] Mark as seen / unseen | НЕ ЗРОБЛЕНО

## Playqueue (right panel)
- [ ] Right panel Playqueue: "N elements, X h Y min", thumbnail, title, duration; show/hide toggle | НЕ ЗРОБЛЕНО
- [ ] Clear queue, shuffle, sort, loop (repeat one or all) | НЕ ЗРОБЛЕНО
- [ ] Drag and drop reorder in the playqueue and playlists: grab an item and move it up or down with live smooth animation of the others shifting and stacking as it moves | НЕ ЗРОБЛЕНО
- [ ] Three-dot menu opens inside the app properly (VLC opens it outside to the left) | НЕ ЗРОБЛЕНО
- [ ] Search filter in queue if worth it | НЕ ЗРОБЛЕНО
- [ ] Setting: open in a new player window or in the existing one | НЕ ЗРОБЛЕНО
- [ ] Music: queue and loop | НЕ ЗРОБЛЕНО

## Audio
- [ ] Audio track selection | НЕ ЗРОБЛЕНО
- [ ] Volume up/down and mute; M key mutes | НЕ ЗРОБЛЕНО
- [ ] Audio-only playback screen: looks nice, logo or artwork on dark background | НЕ ЗРОБЛЕНО
- [ ] Research: play all audio tracks at the same time; stereo mode; audio device; visualizations | НЕ ЗРОБЛЕНО

## Video
- [ ] Video track selection | НЕ ЗРОБЛЕНО
- [ ] Snapshot: camera icon; save frame as image (original size) and copy frame to clipboard | НЕ ЗРОБЛЕНО
- [ ] Right-click on the video (like YouTube, screenshot 22): loop, copy frame, save frame, mini player, PiP | НЕ ЗРОБЛЕНО
- [ ] Research what is worth keeping: zoom, aspect ratio, crop, fit, deinterlace, 3D output, always fit window, set as wallpaper | НЕ ЗРОБЛЕНО

## Extras
- [ ] YouTube URL: paste a URL and play inside the player, without ads if possible; research feasibility | НЕ ЗРОБЛЕНО
- [ ] Trim/cut video directly: simple lossless cutting, no quality loss; maybe fades later; research LosslessCut and Medal | НЕ ЗРОБЛЕНО
- [ ] Compress video: quality presets, fps, maybe save preset; research if worth it | НЕ ЗРОБЛЕНО
- [ ] Extract audio to MP3 | НЕ ЗРОБЛЕНО
- [ ] Transcribe: research if needed and feasible | НЕ ЗРОБЛЕНО

## Settings
- [ ] Language: only English and Ukrainian for now; MarkIt style dropdown: flag, native name, English name, search field | НЕ ЗРОБЛЕНО
- [ ] Skip step: 5 / 10 / 15 / 20 / 30 / 60 / 120 seconds | НЕ ЗРОБЛЕНО
- [ ] Color theme picker | НЕ ЗРОБЛЕНО
- [ ] Keyboard shortcuts (M mute, space play, arrows seek, F fullscreen) | НЕ ЗРОБЛЕНО

## Delivery
- [ ] Send research findings and designs to Telegram | НЕ ЗРОБЛЕНО
- [ ] Build, test, release | НЕ ЗРОБЛЕНО
- [ ] Early versioning: Alpha 1, Alpha 1.1, Alpha 1.2, then dated versions like MarkIt | НЕ ЗРОБЛЕНО

## Decisions from Richard (19.12.2026)
- Palette: Mint Condition (#3DDC97 on #0E1110), chosen
- Language picker: copy MarkIt: flag, native name, English name, search field; only English and Ukrainian for now
- Mewzy (friend's YouTube player, named Arya) is a visual reference for shapes only: dark gradient, pill buttons, rounded cards, fixed bottom bar
- Versioning for testing builds: Alpha 1, 1.1, 1.2, then date based like MarkIt
- Installer: he wants to double click and install an alpha build as soon as there is something to see

## Design round 2 (Richard feedback, 19.12.2026)
- [ ] Name: no fantasy or elf names; needs a normal software name like MarkIt | НЕ ЗРОБЛЕНО
- [ ] Mint rejected: research futuristic purple, pink and blue palettes with gradients | НЕ ЗРОБЛЕНО
- [ ] Play button with gradient (no flat circle) | НЕ ЗРОБЛЕНО
- [ ] Slimmer controls and thinner seekbar | НЕ ЗРОБЛЕНО
- [ ] Translucent chrome: no big solid black bars, overlay sits on the video like YouTube and VLC minimal | НЕ ЗРОБЛЕНО
- [ ] Time placement: compact, time above the bar (00:03 left, 52:33 right), regroup the left and right clusters to save space | НЕ ЗРОБЛЕНО
- [ ] Keep the logo mark (dot plus play), recolor for the new theme | НЕ ЗРОБЛЕНО
- [ ] Massive UI design research: principles, laws, typography, icons, colors, player teardowns | НЕ ЗРОБЛЕНО
- [x] Turn the design rules into a skill: created skill design-research-first, brain line added | ЗРОБЛЕНО
- [ ] Decisions: Mint rejected, Lyrielle rejected

## Design round 3 (Richard feedback, 19.12.2026)
- [x] Palette: Ion Prism chosen | ЗРОБЛЕНО
- [ ] Optical centering: play triangle must look centered, not shifted right | НЕ ЗРОБЛЕНО
- [ ] Fix the ±10 s glyph so the number has breathing room inside the arrow | НЕ ЗРОБЛЕНО
- [ ] Move volume to the left (YouTube and Windows style), speed pill to the right | НЕ ЗРОБЛЕНО
- [ ] Drop bookmark from the default player bar; bookmark stays an optional future toolbar item | НЕ ЗРОБЛЕНО
- [ ] Slightly wider gap between the ±10 buttons and previous/next | НЕ ЗРОБЛЕНО
- [ ] Two control styles for users to pick: Style 1 Bubbly (circles) and Style 2 Clean (bare icons) | НЕ ЗРОБЛЕНО
- [ ] Research: circles vs bare icons in modern players | НЕ ЗРОБЛЕНО
- [ ] Name: Aryne rejected (too close to the friend's Arya), PlayCove and PlayBin not liked; keep looking | НЕ ЗРОБЛЕНО
- [ ] Future: toolbar customization like the VLC toolbar editor | НЕ ЗРОБЛЕНО

## Design round 5 (Richard feedback, 19.12.2026)
- [ ] Clean: remove capsule around the seekbar | ЗРОБЛЕНО
- [ ] Clean: left order queue, tracks, then volume | ЗРОБЛЕНО
- [ ] Logo: Farther dot (gap 3.2) locked | ЗРОБЛЕНО
- [ ] Main bar: add one More button (Mini player, Picture in picture, Loop, Media information) | НЕ ЗРОБЛЕНО
- [ ] Ukrainian terms: prefer Slavic words (програвач, мале вікно, малий програвач, знімок, тека, черга, доріжки, розділи, вигляд); see docs\ukrainian-terms.md | НЕ ЗРОБЛЕНО
- [ ] Verify questionable Ukrainian terms in goroh before build | НЕ ЗРОБЛЕНО

## Design round 6 (Richard feedback, 19.12.2026)
- [ ] Settings: try neutral black surfaces instead of indigo tinted, two examples | НЕ ЗРОБЛЕНО
- [x] Label: Delete file from PC instead of Delete file from system | ЗРОБЛЕНО
- [ ] Language picker: MarkIt style dropdown, flag, native and English name, search field | НЕ ЗРОБЛЕНО
- [x] Ukrainian terms: Colors = краски, Speed = бистрота | ЗРОБЛЕНО

## Design round 7 (Richard feedback, 19.12)
- [ ] Settings feels empty: research layout, density, window size, how real desktop apps avoid empty voids | НЕ ЗРОБЛЕНО
- [ ] Settings background: black gradient or flat? research and try example | НЕ ЗРОБЛЕНО
- [ ] Fold Language into General; remove the separate Language tab; one selector only, no Available now cards | НЕ ЗРОБЛЕНО
- [ ] Delete filler info strips and explanation hints in Settings | НЕ ЗРОБЛЕНО
- [ ] Stop using PlayAria in mockups; neutral placeholder until the name is chosen | НЕ ЗРОБЛЕНО
- [ ] Polish every Settings page after the research lands | НЕ ЗРОБЛЕНО

## Design round 8 (Richard feedback, 19.12, evening)
- [x] Settings gradient B: soft top gray glow (#222429 at 35%) fading to #060607; neutral black only | ЗРОБЛЕНО
- [x] Settings window much shorter, like MarkIt prefs 700x480; size to content per page, no long slab | ЗРОБЛЕНО
- [x] Sidebar foot credit: Made in Ukraine with blue/yellow heart, identical to MarkIt | ЗРОБЛЕНО
- [x] Settings buttons: solid purple everywhere looks flat; decide solid vs Ion Prism gradient for primary controls | ЗРОБЛЕНО
- [x] Appearance: Opacity and mini player card must stand out as its own section; confirm mini player naming | ЗРОБЛЕНО
- [x] Appearance: research a hover overlay setting for player and mini player opacity | ЗРОБЛЕНО
- [ ] Controls shortcut labels: consistent capitalization, dynamic Skip step text instead of hardcoded 5 seconds, 0 to 90% wording | НЕ ЗРОБЛЕНО
- [ ] Shortcuts: add frame by frame stepping, verify K for play/pause and J/L conventions, standard keys | НЕ ЗРОБЛЕНО
- [x] Skip 10 seconds glyph misaligned inside the arrow; redesign; dynamic number if step changes | ЗРОБЛЕНО
- [x] Controls: research customizable toolbar icons, presets, where presets live, reset | ЗРОБЛЕНО
- [x] Playback: cards run below window bottom; make all pages fit inside the window | ЗРОБЛЕНО
- [x] Language row takes too much space; compact it; selected value shows English name in muted gray | ЗРОБЛЕНО
- [x] About: remove Built with mpv · FFmpeg from main page, keep in Licences; research what About should show | ЗРОБЛЕНО
- [x] Audio only screen: wide adaptive layout, not phone column with empty sides; resizable | ЗРОБЛЕНО
- [x] Resume popup: research neutral black vs purple, standard layout and buttons | ЗРОБЛЕНО
- [x] Playqueue: neutral dark black panel with color accents inside, not purple wash | ЗРОБЛЕНО
- [x] Media information: match Settings gradient B if applied | ЗРОБЛЕНО
- [x] Research Apple HIG dark mode and settings layout laws; apply to every Settings page | ЗРОБЛЕНО
- [x] Research animations and micro interactions for player and Settings; verify before adding | ЗРОБЛЕНО
- [x] Research how pure black areas are designed without flat empty look | ЗРОБЛЕНО
- [x] Transcribe 8 videos in E:\DELETE AFTER, extract design ideas, verify every claim separately | ЗРОБЛЕНО
- [ ] Optimize animations and screens for GPU and WebView2 performance | НЕ ЗРОБЛЕНО

## Design round 9 (Richard feedback, 19.12, later)
- [x] Queue footer buttons look weird, stray dots under icons; rebuild footer cleanly, polish active row | ЗРОБЛЕНО
- [x] General Same window / New window: bigger equal height 36 px and selected segment uses Ion Prism gradient | ЗРОБЛЕНО
- [x] Playback default Always resume (no popup by default); remove selected row purple border, radio dot only | ЗРОБЛЕНО
- [x] Playback remove Allow up to 200% and Reset speed on a new file settings; behaviour always on | ЗРОБЛЕНО
- [ ] Remove Changes saved automatically from the sidebar; use a brief Saved state near page title instead | НЕ ЗРОБЛЕНО
- [x] Remove purple borders around selected tiles and rows in Settings; use dot, check, fill only | ЗРОБЛЕНО
- [x] Audio only neutral black chrome like Settings, no navy purple tint; remove heart button | ЗРОБЛЕНО
- [x] Controls Control style previews proper 16:9 and bigger; fit within window | ЗРОБЛЕНО
- [x] Clean up About, Licences, shortcuts and customize toolbar backdrops after status line removal | ЗРОБЛЕНО
- [x] Do not send research diagram PNGs to Richard; mockups only | ЗРОБЛЕНО

## Design round 10 (Richard feedback, 19.12 night)
- [ ] Full design audit of every screen: colors, all button placements, logic, copy, consistency against research | НЕ ЗРОБЛЕНО
- [ ] Deep research premium violet gradient look: top violet glow fading to near black, not flat, Apple and others | НЕ ЗРОБЛЕНО
- [ ] Apply richer violet-tinted gradient surface system to Settings and player chrome after research | НЕ ЗРОБЛЕНО
- [ ] Appearance 100% display values too large; reduce to a quieter size | НЕ ЗРОБЛЕНО
- [ ] Controls Clean and Bubbly tile footer text too small or cramped; increase footer height and text size | НЕ ЗРОБЛЕНО
- [ ] Decide animations implementation plan and answer Richard briefly | НЕ ЗРОБЛЕНО

## Design round 11 (Richard feedback, 19.12)
- [x] Home: ABC index no longer touches border or overlaps cards; sits in a calm right rail inside content padding | ЗРОБЛЕНО
- [x] Home: Library list becomes two columns, removing the dead middle space in rows | ЗРОБЛЕНО
- [x] Wire real player UI into the Tauri app: Home with Continue Watching, two column library and index, player overlay with seek, volume to 200 %, speed, skip step, CC button and subtitle menu, tracks panel, playqueue with drag reorder, loop, shuffle, snapshots with toast, media information, English and Ukrainian | ЗРОБЛЕНО
- [x] Wire Settings pages into the app: General (language dropdown, snapshot folder), Playback (resume, skip step, quit on queue end), Controls (style, shortcuts), Appearance (themes), About (licences, What's new) | ЗРОБЛЕНО
- [x] Release build and NSIS installer Reyna Alpha 1 built with CARGO_BUILD_JOBS=2 -> E:\MediaPlayer\Reyna Alpha 1 Setup.exe | ЗРОБЛЕНО
- [ ] Visible runtime test: install, open a video, verify mpv child HWND under the transparent WebView2, click to pause, fullscreen round trip, subtitles and snapshot | НЕ ЗРОБЛЕНО
- [ ] Name: Raya considered (collides with Raya dating app and Disney film); final name still open, placeholder Media Player | НЕ ЗРОБЛЕНО

## Name decision (19.12)
- [x] App name: Reyna locked by Richard (Valorant character; personal app, name collisions on npm and domains do not matter) and applied to app config, identifier, titles, icon and installer | ЗРОБЛЕНО
- [x] Rename placeholders from Media Player / MediaPlayer to CueIt in app config, identifier and mockups | ЗРОБЛЕНО

- [x] Clear stale running job card from hung Update button subagent (DB job row marked completed) | ЗРОБЛЕНО

## Remaining restore work from whole app audits (19.12.2026)
[ ] Home item context menu: full 10 items (Play, Play as audio, Enqueue, Add to favourites, Add to playlist, Add to video playlist, Mark as unseen, Open containing folder, Delete file, Media information) | НЕ ЗРОБЛЕНО
[ ] Home item right click opens the item context menu; row hover shows Play button | НЕ ЗРОБЛЕНО
[ ] Home row meta uses year instead of folder; player header meta includes year | НЕ ЗРОБЛЕНО
[ ] Home library fixed columns; remove non mockup Add more media card (already removed from app, verify) | НЕ ЗРОБЛЕНО
[ ] Audio only screen: wide and Spotlight layouts with album art, Up Next pane and dedicated dock | НЕ ЗРОБЛЕНО
[ ] Playqueue: title Play queue, count and total time subline, search field, sort, empty search state, active row accent bar and Now label, grip dots, 4 icon footer, floating drawer geometry | НЕ ЗРОБЛЕНО
[ ] Queue drag reorder live shift animation and per item menu | НЕ ЗРОБЛЕНО
[ ] Tracks popover: header with filename and close, column counts, two line track rows, Load subtitle and Delay row, Off and Background playback rows | НЕ ЗРОБЛЕНО
[ ] Media information dialog: header and tabs General, Metadata, Codec, Statistics; Copy details; Esc close | НЕ ЗРОБЛЕНО
[ ] Resume dialog: Continue from time card with Continue and Start from beginning buttons and Esc hint | НЕ ЗРОБЛЕНО
[ ] What's new dialog: version and date line, sections Player, Subtitles, Settings and files, Close button | НЕ ЗРОБЛЕНО
[ ] Licences dialog: clickable View licence and Source code, Inter and Phosphor entries, accurate bundled components, EN and UK text | НЕ ЗРОБЛЕНО
[ ] Customize toolbar dialog: drag lanes for Left and Right clusters, locked Center strip, live preview, Available buttons, Reset to Default, Cancel and Done | НЕ ЗРОБЛЕНО
[ ] Keyboard shortcuts sheet: two columns Playback and volume / Interface and navigation, keys left actions right, fixed 5 s arrows, Shift+P and Shift+N, brackets speed, Ctrl+O, dynamic skip step | НЕ ЗРОБЛЕНО
[ ] Player keys must not fire while overlays or menus are open; update keyboard handler | НЕ ЗРОБЛЕНО
[ ] Settings Playback: Continue playback card title and helper copy, Skip step with s units and no duplicate label, quit helper text | НЕ ЗРОБЛЕНО
[ ] Settings Playback: Subtitles and captions card works as the destination for Subtitle settings | НЕ ЗРОБЛЕНО
[ ] Subtitle panel details: live cue text, Live preview tag, selected row check, Load subtitle wording, vertical drag preview, per file delay memory, Shift click and hold repeat, Undo Reset | НЕ ЗРОБЛЕНО
[ ] Mini player: mockup controls, title row pin toggle and close, opacity setting applied to real mini player | НЕ ЗРОБЛЕНО
[ ] PiP: true OS picture in picture surface instead of resized main window | НЕ ЗРОБЛЕНО
[ ] Seek rail tick marks from mockup; chapter and position ticks | НЕ ЗРОБЛЕНО
[ ] Snapshot camera button menu or right click offers Save frame and Copy frame separately | НЕ ЗРОБЛЕНО
[ ] Open Recent Media list with clear all | НЕ ЗРОБЛЕНО
[ ] Settings window resizes to content per page | НЕ ЗРОБЛЕНО
[ ] Settings persistence in %APPDATA% settings.json instead of localStorage only | НЕ ЗРОБЛЕНО
[ ] Saved state near page title instead of sidebar saved text | НЕ ЗРОБЛЕНО
[ ] About version line format Alpha 1 build 2026.12.19 | НЕ ЗРОБЛЕНО
[ ] About: remove engine and FFmpeg mention from main surface, keep in Licences | НЕ ЗРОБЛЕНО
[ ] Check for updates: real updater flow or honest disabled state with no fake status; GitHub release and latest.json pipeline | НЕ ЗРОБЛЕНО
[ ] Push update notifications | НЕ ЗРОБЛЕНО
[ ] Research extras: YouTube URL, trim or cut, compress, extract MP3, transcribe | НЕ ЗРОБЛЕНО
[ ] Video extras: zoom, aspect ratio, crop, fit, deinterlace, 3D, wallpaper | НЕ ЗРОБЛЕНО
[ ] Single instance handling and forward opened files to running app | НЕ ЗРОБЛЕНО
[ ] Unused capability permissions cleanup, unused CSP asset protocol, duplicate mpv path resolver, dead commands | НЕ ЗРОБЛЕНО
[ ] Remove mpv.com and d3dcompiler_43.dll from bundle; trim shipped icons set | НЕ ЗРОБЛЕНО
[ ] Rename remaining CueIt and mediaplayer identifiers in capabilities, Cargo, pipe and log names | НЕ ЗРОБЛЕНО
[ ] Ukrainian terms: бистрота and краски, translate hardcoded English OSD, media info and licences strings | НЕ ЗРОБЛЕНО
[ ] Verify SPEED, OSD strings and all media info row labels in UK | НЕ ЗРОБЛЕНО
[ ] Run full app verification after all restore items: live click pause, right click menu, settings screens, subtitles, mini player, PiP, audio only, tray, new window | НЕ ЗРОБЛЕНО