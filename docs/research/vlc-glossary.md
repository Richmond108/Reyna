# VLC Media Player menu glossary for casual movie and music watchers

**Scope.** The item names follow the VLC 4 desktop menu set you listed (the one that includes *3D Output* and *Fit*), with VLC 3.0 official documentation used for long-standing behaviour. VLC 3.0.x labels a few entries slightly differently (for example, *Quit at the end of playlist* and no separate *Fit* submenu), but the meanings below still apply.

**Verdict key**

- **Yes** — core to ordinary movie/music playback; worth knowing.
- **Nice** — optional convenience or occasional rescue tool; safe to ignore until needed.
- **No** — niche, technical, authoring, or novelty feature; a casual watcher will not miss it.

---

## Media menu

Sources: VLC 4 menu code, VLC 3.0 menu/media docs, and the VLC playlist-save dialog [1][2][4][6][26].

| Item | What it does in plain English | Casual watcher? | Why |
|---|---|---|---|
| **Renderer** | Scans the local network for compatible playback devices (Chromecast, DLNA/UPnP TVs and speakers) and sends the current media to the one you choose. It is for casting, not for local playback. | **Nice** | Only matters if you own a compatible TV, Chromecast, or speaker. |
| **Open Disc** | Opens a DVD, Blu-ray, audio CD, VCD/SVCD, or disc image from an optical drive, with options for disc type, drive, starting title/chapter, and "No DVD menus". It is for physical discs rather than ordinary files. | **Nice** | Handy for DVDs/CDs; unnecessary if everything is already a file. |
| **Open Network Stream** | Plays a network address (HTTP/HTTPS, RTSP, UDP/RTP, MMS, FTP, and similar) directly as a remote or live stream. You enter the URL and press Play. | **Nice** | Useful for internet radio, IPTV, or direct links; local files do not need it. |
| **Open Capture Device** | Uses a webcam, microphone, capture card/TV tuner, or the desktop as a live input source. It is meant for capturing, recording, or streaming a device, not for watching movies or listening to albums. | **No** | Webcam/capture-card/screen input is a recording or streaming job. |
| **Open Location from Clipboard** | Opens VLC's Open URL dialog with the web address or file path currently on your clipboard already filled in, ready to Play or Enqueue. It does not search for anything; it just pastes the copied location. | **Nice** | A quick shortcut for copied links; otherwise easy to ignore. |
| **Save Playlist to File (XSPF)** | Saves the current playlist/play queue as a playlist file—XSPF is the standard choice, with M3U, M3U8, and HTML also offered—so you can reopen the same queue later. It stores links to the media, not copies of the files. | **Nice** | Good for keeping a mix or watch-list; one-off viewing does not need it. |
| **Convert/Save** | Opens a wizard that transcodes a file or stream into a different container/codec profile and writes a new output file. It is for converting or extracting media, not for normal playback. | **No** | Format conversion is an authoring task, not everyday watching. |
| **Stream** | Sends the selected media, optionally transcoded, out as a live network stream to another player or device using protocols such as HTTP, UDP, or RTP. It turns VLC into a source/server instead of just a player. | **No** | Broadcasting/serving media is not a casual playback need. |
| **Quit at end of playlist** | When checked, VLC exits completely after the last item in the playlist/play queue finishes. VLC 4 calls the same toggle *Quit at the end of play queue*. | **Nice** | Handy if you fall asleep to an album or queue; not required. |
| **Close to systray** | Hides VLC's main window into the system tray/notification area while VLC keeps running and playback continues in the background. Clicking the tray icon brings the window back. | **Nice** | Lets music keep playing without a taskbar window. |

---

## Playback menu

Sources: VLC 4 menu code, VLC 3.0 menu code, and Playback/hotkey documentation [1][2][10][14].

| Item | What it does in plain English | Casual watcher? | Why |
|---|---|---|---|
| **Title** | On DVDs, Blu-rays, and some multi-title files, selects which title (main feature, trailer, extras) to play. Ordinary single-video files usually have only one title. | **No** | Only matters on multi-title discs; normal files just play Title 1. |
| **Chapter** | Jumps to a chapter within the current title, either previous/next or a chosen entry from the list. It is useful on chaptered discs and movie files, though many casual video files have no chapter markers. | **Nice** | Convenient for skipping scenes on chaptered movies; the seek bar still works without it. |
| **Program** | Selects one program/service inside a multi-program transport stream, such as a DVB or TS feed carrying several channels at once. It only applies to broadcast-style streams with more than one program. | **No** | Technical choice for multi-channel TV streams only. |
| **Bookmark (Custom Bookmarks)** | Opens the bookmark submenu where you can create, manage, and jump to saved timestamps in the current media (Manage opens with Ctrl+B). It is for marking several favourite moments, beyond VLC's single automatic resume prompt. | **Nice** | Useful for favourite scenes or lectures; automatic resume covers most people. |
| **Renderer** | The same casting list as the Media-menu Renderer: it lets you pick a Chromecast/DLNA/UPnP device on the local network to play on. Builds that expose it in both menus simply place a second copy near the transport controls. | **Nice** | Only needed if you cast to another device. |
| **Speed** | Changes the playback rate faster or slower in coarse and fine steps, or resets it to normal speed. It is handy for lectures, podcasts, or quick previews. | **Nice** | Helpful for spoken content; films and music are usually best at normal speed. |
| **Jump Forward** | Skips ahead by the configured short-jump interval, which is 10 seconds by default. It is a quick skip button, like the arrow-key shortcuts. | **Nice** | Convenient remote-style skipping; dragging the seek bar does the same job. |
| **Jump Backward** | Skips back by the same short-jump interval, 10 seconds by default. It is handy when you missed a line or want to replay a moment. | **Nice** | Convenient for replaying a line; not essential. |
| **Jump to Specific Time** | Opens a small dialog where you type a time and jumps straight to that spot. It duplicates the seek bar but is more precise. | **Nice** | Good for exact jumps or resuming a known timestamp; the slider is enough most of the time. |
| **Record** | Toggles recording of whatever is currently playing into a file on disk; click it again or stop playback to finish. It is mainly useful for live streams or radio that cannot be replayed later. | **Nice** | Good for saving live radio/streams; ordinary local playback does not need it. |

---

## Audio menu

Sources: VLC 4/3.0 menu code, Audio docs, and menu-bar docs [1][2][5][11].

| Item | What it does in plain English | Casual watcher? | Why |
|---|---|---|---|
| **Audio Track** | Picks which audio stream to play in a video—different languages, commentary, or alternate stereo/surround mixes—or disables audio entirely. It is essential when a file has several tracks or starts in the wrong language. | **Yes** | Fixes wrong-language or missing audio and enables commentaries. |
| **Audio Device** | Chooses which output device VLC sends sound to, such as system default, speakers, headphones, HDMI, or Bluetooth. It is the first place to look when sound comes from the wrong device or not at all. | **Yes** | Needed to switch speakers/headphones or fix no sound. |
| **Stereo Mode** | Changes how multichannel or stereo audio is mixed for output—choices include Mono, Stereo, Left, Right, and Reverse stereo. It is for odd speaker setups or channel troubleshooting. | **No** | Normal stereo playback should be left on the default. |
| **Visualizations** | Replaces or overlays the video area with animated audio visualizers such as a spectrum analyzer, scope, or VU meter while music plays. They are fun to watch but do not change the sound. | **No** | A visual novelty; album listening works fine without it. |

---

## Video menu

Sources: VLC 4 menu code, VLC 3.0 Video docs, `vout_intf.c` option lists, and snapshot docs [1][2][5][13][27].

| Item | What it does in plain English | Casual watcher? | Why |
|---|---|---|---|
| **Video Track** | Selects which video stream VLC displays (for multi-angle or multi-track discs) or turns the picture off so only audio plays. Most files have only one video track, so it usually stays on default. | **Nice** | Useful for audio-only playback of a video file or rare multi-angle discs. |
| **3D Output** | Sets how stereoscopic 3D video is sent to a compatible 3D display: Auto, Stereo, Left Only, Right Only, or Side-by-Side. It does nothing useful for ordinary 2D films. | **No** | Only for rare 3D content and 3D-capable hardware. |
| **Fullscreen** | Makes the video fill the whole screen and hides the normal window frame and menus. This is the standard way to watch a movie; Esc leaves fullscreen. | **Yes** | The basic movie-watching view. |
| **Always Fit Window** | Keeps the whole video scaled inside the VLC window while preserving its shape, adding black bars if the shapes differ. It is on by default; unchecking it allows native-size video or overflow. | **Nice** | Default scaling is fine; toggle it if a video looks oversized or cut off. |
| **Set as Wallpaper** | Sends the playing video to the Windows desktop background behind your icons instead of a normal player window; it depends on a compatible Windows video output and desktop setup. It is an ambient/novelty mode, not focused movie viewing. | **No** | A desktop gimmick with limited output support. |
| **Zoom** | Scales the picture in fixed steps—quarter, half, original (1:1), and double. Leave it on original unless the video is unusually small or you want a closer look. | **Nice** | Occasionally useful; normally left at original size. |
| **Aspect Ratio** | Overrides the shape VLC uses to draw the picture—Default, 16:9, 4:3, 1:1, cinema ratios, and similar. It is a fix for stretched or squashed files; Default is normally correct. | **Nice** | Rescues badly encoded old videos; most files need no change. |
| **Crop** | Masks off the edges of the video to a chosen aspect ratio, often to remove black bars baked into the picture. It cuts away image area, so leave it on Default unless needed. | **Nice** | Good for removing baked-in black bars; optional. |
| **Fit** | Chooses a geometric fitting rule for the picture: None, Inside Window, Outside Window, Window Width, or Window Height. It is a finer VLC 4 control; casual viewers can leave *Always Fit Window* in charge. | **No** | Advanced/duplicate fitting control that most watchers never need. |
| **Deinterlace** | Turns deinterlacing on, off, or automatic for interlaced video such as older TV broadcasts and DVDs, removing comb-like line artifacts. Modern progressive files do not need it. | **No** | Only old interlaced sources need it; automatic/default handles most cases. |
| **Deinterlace mode** | Picks the deinterlacing algorithm—such as Yadif, Bob, Linear, Blend, or Discard—when deinterlacing is active. The choice only matters for interlaced video and is technical. | **No** | An algorithm choice for a niche video problem. |
| **Take Snapshot** | Saves the current video frame as an image file, by default a PNG in your Pictures folder (configurable in preferences). It captures the video frame, not VLC's menus or desktop. | **Nice** | Fun for wallpapers or sharing a still; not needed for watching. |

---

## Tools menu

Sources: VLC 4/3.0 menu code, Tools/media-info source, Preferences, VLM, extensions, and plugins documentation [1][2][3][7][9][12][15].

| Item | What it does in plain English | Casual watcher? | Why |
|---|---|---|---|
| **Effects and Filters** | Opens dialogs for audio effects (equalizer, compressor, stereo widening), video effects (colour/brightness, crop, rotate, sharpen, and more), and audio/video track synchronization. It is for tweaking or rescuing playback when the defaults are not right. | **Nice** | Useful for an equalizer or colour fix; optional when defaults sound and look fine. |
| **Media information tabs** | Shows a tabbed window for the current item: General (title, location, artwork, editable tags), Metadata (extra tags), Codec (streams), and Statistics (bitrate and read/display figures). It is good for checking what a file is or editing tags. | **Nice** | Interesting and occasionally useful for tagging; not required to play. |
| **Codec information** | Shows a compact technical readout of the codecs, resolution, frame rate, bitrate, and channels used by the current media, with a way to copy the details. It is for troubleshooting or curiosity. | **No** | Technical diagnostics only; a casual watcher never needs it. |
| **VLM configuration** | Opens the VideoLAN Manager dialog for configuring broadcast, schedule, and video-on-demand streams that VLC serves to a network. It is a streaming-server administration tool, not a viewing feature. | **No** | Server/broadcast administration; irrelevant to movie and music playback. |
| **Program guide** | Opens an electronic program guide (EPG) showing channels and upcoming programmes when the current stream carries DVB/EPG data. Without a suitable TV or broadcast stream it is empty or does nothing. | **No** | Only for digital TV streams that include schedule data. |
| **Messages** | Opens VLC's log window, where warnings, errors, and debug messages from the playback pipeline are shown; verbosity can be increased. It is useful when diagnosing a failure, but noisy during normal viewing. | **No** | A troubleshooting log; ignore it unless something breaks. |
| **Plugins and extensions** | Opens VLC's add-on manager with tabs for available add-ons, active extensions, and installed plugins/modules, and lets you install or remove extras. Extras can add conveniences such as subtitle helpers or skins, but VLC plays standard files without them. | **Nice** | Optional add-ons; not needed for ordinary playback. |
| **Preferences** | Opens VLC's settings in Simple or All view, covering interface, audio, video, subtitles/OSD, input/codecs, and hotkeys. It is where you choose language, resume behaviour, audio output, and fixes for playback problems. | **Yes** | The one place to adjust language, resume, output, and behaviour. |
| **Customize Interface** | Opens a drag-and-drop toolbar editor for the main controls, fullscreen controller, advanced controls, and time display, so you can add, remove, or move buttons such as Record or Snapshot. It is purely cosmetic/personal preference. | **No** | Cosmetic toolbar rearrangement; default controls are sufficient. |

---

## VLC's "Continue Watching" list: why it shows `-1 ms` and deleted files

### What the list actually is

- In VLC 4 (the media-library interface), **Continue Watching** is a shelf on the Home/Videos view driven by `MLRecentVideoModel`, which calls `vlc_ml_list_video_history` [16][17][18]. It is a view of the local **video history** in VLC's media-library database, normally sorted by last-played date (newest first), with a progress bar when a progress value is greater than zero [17][18][21].
- It is therefore closer to "recently played local videos" than to a strict "unfinished movies" queue: the query selects history rows with a last-played date, and VLC's playback-position code keeps a last-played date even after playback reaches the end (it resets progress and increments the play count) [21]. The progress bar simply disappears when progress is reset, but the item can remain in the history shelf until removed.
- Clicking a card plays the media-library item by ID, not by re-scanning the folder [17]. The shelf is rebuilt when the media library emits `VLC_ML_EVENT_HISTORY_CHANGED` [16].
- VLC 3.0 desktop does not have this shelf; its related feature is the per-file "Continue playback?" resume prompt controlled in Preferences [2][6].

### Why a card can show `-1 ms`

- The media library uses **duration = -1 as a sentinel for "duration unknown/not parsed yet"**; its schema defaults the duration column to `-1`, and external media created without a known duration is stored with `-1` [21].
- VLC's Qt model copies `media->i_duration` straight into `VLCDuration::fromMS(...)` without treating negative values as invalid [19]. `VLCDuration` is still marked valid, and `VLCTick::formatHMS()` treats any value under 1,000 ms as "sub-second" and formats it as milliseconds [20][21].
- `VideoGridItem.qml` displays the card subtitle with `model.duration.formatHMS()` using that default formatting, so an unknown duration of `-1` is rendered literally as **`-1 ms`** [18][20]. It is not a negative-length video; the duration is simply not known yet, and it should be replaced by a real time once metadata parsing finishes (or remain `-1 ms` if parsing never succeeds, such as for an unavailable file) [21].

### Why deleted files can stay in Continue Watching

- The shelf does **not** check the filesystem live on every redraw; it reads stored history rows and their stored metadata (title, duration, progress, thumbnail, MRL) from the media-library database [16][17][18][21].
- Deleting or moving a file in File Explorer/Finder does not itself notify VLC's database. An indexed folder is reconciled when the media library rescans/reloads that folder, at which point missing files are removed and the stale history row can disappear [21]. Files opened directly as external media are not tied to a scanned folder, so nothing automatically notices that they were deleted; they can therefore remain as ghost entries indefinitely [21].
- A stale card is only a history record: clicking it tries to open a path that no longer exists and fails. If you delete a file while it is actively playing, the operating system may let playback finish from the already-open file handle, but a later attempt from the shelf will fail.
- To clean it up, use **Mark as unseen** on the item's right-click menu (which calls `vlc_ml_media_set_played(..., false)` and clears its played state/history) or clear the history from Preferences [23][24]. To stop new entries, turn off **Save recently played items** under Preferences → Interface → Privacy / Network Interactions; the same setting controls the related Continue Watching/recents recording [22].

---

## Sources

1. VideoLAN — VLC 4 desktop menu implementation (`menus.cpp`): <https://github.com/videolan/vlc/blob/master/modules/gui/qt/menus/menus.cpp>
2. VideoLAN — VLC 3.0.x desktop menu implementation (`menus.cpp`): <https://github.com/videolan/vlc/blob/3.0.x/modules/gui/qt/menus.cpp>
3. VLC Desktop 3.0 User Documentation — Menu Bar: <https://docs.videolan.me/vlc-user/desktop/3.0/en/gettingstarted/desktopoverview/windows_and_linux/menu_bar.html>
4. VLC Desktop 3.0 User Documentation — Media: <https://docs.videolan.me/vlc-user/desktop/3.0/en/basic/media.html>
5. VLC Desktop 3.0 User Documentation — Video: <https://docs.videolan.me/vlc-user/desktop/3.0/en/basic/video.html>
6. VLC Desktop 3.0 User Documentation — Preferences: <https://docs.videolan.me/vlc-user/desktop/3.0/en/basic/settings/preferences.html>
7. VLC Desktop 3.0 User Documentation — VideoLAN Manager (VLM) introduction: <https://docs.videolan.me/vlc-user/desktop/3.0/en/advanced/vlm/introduction.html>
8. VLC Desktop 3.0 User Documentation — 3D Display with VLC (background on VLC's separate Anaglyph 3D video filter): <https://docs.videolan.me/vlc-user/desktop/3.0/en/advanced/player/3d_display.html>
9. VLC Desktop 3.0 User Documentation — Extensions: <https://docs.videolan.me/vlc-user/desktop/3.0/en/addons/extensions.html>
10. VideoLAN Wiki — Playback (Title, Chapter, Program, Bookmarks, Jump to Specific Time): <https://wiki.videolan.org/Documentation:Playback/>
11. VideoLAN Wiki — Audio (tracks, channels/stereo, visualizations, recording controls): <https://wiki.videolan.org/Documentation:Audio/>
12. VideoLAN Wiki — Play HowTo: Basic Use/Menus (menu reference and hotkeys): <https://wiki.videolan.org/Documentation:Play_HowTo/Basic_Use/Menus/>
13. VideoLAN — VLC 4 video output option lists (`vout_intf.c`: zoom, crop, aspect ratio, fit, 3D output): <https://github.com/videolan/vlc/blob/master/src/video_output/vout_intf.c>
14. VideoLAN — VLC 4 default jump sizes (`libvlc-module.c`: short jump 10 s, medium 60 s, long 300 s): <https://github.com/videolan/vlc/blob/master/src/libvlc-module.c>
15. VideoLAN — VLC 4 media information dialog tabs (`dialogs/mediainfo/mediainfo.cpp`, tabs General, Metadata, Codec, Statistics): <https://github.com/videolan/vlc/blob/master/modules/gui/qt/dialogs/mediainfo/mediainfo.cpp>
16. VideoLAN — VLC 4 `MLRecentVideoModel` (`mlrecentvideomodel.cpp`, video-history query and history-changed reset): <https://github.com/videolan/vlc/blob/master/modules/gui/qt/medialibrary/mlrecentvideomodel.cpp>
17. VideoLAN — VLC 4 `HomePage.qml` (Continue Watching row/model and play-by-ID): <https://github.com/videolan/vlc/blob/master/modules/gui/qt/medialibrary/qml/HomePage.qml>
18. VideoLAN — VLC 4 `VideoGridItem.qml` (duration subtitle and progress bar): <https://github.com/videolan/vlc/blob/master/modules/gui/qt/medialibrary/qml/VideoGridItem.qml>
19. VideoLAN — VLC 4 `MLMedia` (`mlmedia.hpp`, duration copied via `VLCDuration::fromMS(media->i_duration)`): <https://github.com/videolan/vlc/blob/master/modules/gui/qt/medialibrary/mlmedia.hpp>
20. VideoLAN — VLC 4 `VLCTick::formatHMS` and `VLCDuration` (`vlctick.cpp`, `vlctick.hpp`; sub-second values formatted in ms): <https://github.com/videolan/vlc/blob/master/modules/gui/qt/util/vlctick.cpp> and <https://github.com/videolan/vlc/blob/master/modules/gui/qt/util/vlctick.hpp>
21. VideoLAN — MediaLibrary source (`src/Media.cpp`: duration default `-1`, external media creation, history queries/filters, begin/end progress curation, rescan deletion of missing files, `removeFromHistory`): <https://code.videolan.org/videolan/medialibrary/-/blob/master/src/Media.cpp>
22. VideoLAN — Issue "qt: Add option to clear Continue Watching" (history clearing and "Save recently played items" setting): <https://code.videolan.org/videolan/vlc/-/work_items/28208>
23. VideoLAN — VLC 4 `MLContextMenu.qml` (Mark as seen / Mark as unseen actions): <https://github.com/videolan/vlc/blob/master/modules/gui/qt/medialibrary/qml/MLContextMenu.qml>
24. VideoLAN — VLC 4 `mlvideomodel.cpp` (`setItemPlayed` calls `vlc_ml_media_set_played`): <https://github.com/videolan/vlc/blob/master/modules/gui/qt/medialibrary/mlvideomodel.cpp>
25. VideoLAN — VLC 4 `mlrecentmediamodel.cpp` (clear-history and recent-media query): <https://github.com/videolan/vlc/blob/master/modules/gui/qt/medialibrary/mlrecentmediamodel.cpp>
26. VideoLAN — VLC 3.0 playlist-save dialog (`dialogs_provider.cpp`: XSPF, M3U, M3U8, HTML formats): <https://github.com/videolan/vlc/blob/3.0.x/modules/gui/qt/dialogs_provider.cpp>
27. VideoLAN Wiki — Snapshots: <https://wiki.videolan.org/Documentation:Snapshots/>
