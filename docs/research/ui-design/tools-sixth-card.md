# Tools dialog: does a sixth card belong?

Research for Reyna, 20 December 2026. Scope: the "Знаряддя" dialog currently shows five cards in a two-column grid, leaving one cell empty. Questions: is a sixth card justified, which single capability is the strongest fit, and does the current grouping make sense?

Tags: **[S]** app source or bundled binary checked locally · **[D]** official documentation · **[C]** community guide or third-party summary.

## 0. Answer

| Question | Short answer |
| --- | --- |
| Should the grid be filled with a sixth card? | **Yes, with one card, not with filler.** The empty cell is not a defect by itself; the slot is earned because one capability completes an existing pair and is native to a player. |
| Which capability wins? | **Витягти підписи**: save the subtitle tracks that are already inside the video as a separate text file. |
| Suggested card text | **Назва:** Витягти підписи<br>**Опис:** Зберігає підписи, які вже є у відео, окремим файлом. |
| Why it wins | It pairs with "Письмо з відео": recognise speech when the video has no subtitles, save existing subtitles when it has them. It reuses the bundled FFmpeg and the subtitle track data the app already reads, finishes in about a second, and does not duplicate the toolbar. |
| Does the current grouping make sense? | **Partly.** It mixes three behaviours (immediate link playback, background file jobs, a live view setting) and orders cards by a rough user journey, not by relationships. The order proposed below turns the six cards into three readable rows. |
| If minimalism wins | Leave five cards and do not add a filler tool. Make "Додати посилання" a full-width card above a 2×2 grid of the four local tools; the empty cell disappears without adding a feature. |

## 1. What the app has today [S]

### 1.1 The five cards

| # | Card (UK) | Description (UK) | Enabled when | What it actually does |
| --- | --- | --- | --- | --- |
| 1 | Додати посилання | Посилання на відео, YouTube або потік. | Always | Closes the dialog and plays the URL through mpv and bundled yt-dlp. No file is saved. |
| 2 | Обрізати | Хутко й без погіршення якості. | A local file is open | FFmpeg job: cut a start/end range, either stream copy to MKV or re-encode to MP4, after asking for a save path. |
| 3 | Витягти звук MP3 | Звукова доріжка окремо. | A local file is open | FFmpeg `libmp3lame` job at 320, 192 or 128 kbps, save path first. |
| 4 | Письмо з відео | Розпізнає мовлення та зберігає письмо. | A local file is open | FFmpeg extracts 16 kHz mono WAV, whisper-cli runs a base or small model (downloaded on first use), writes `.srt` and `.txt`. |
| 5 | Розмір | Змінити розмір, співвідношення сторін або ж обрізати краї. | Active video playback (not audio) | Live mpv properties: zoom, aspect override, crop, 3D mode, reset. No output file, no save path. |

The dialog is `min(680px, calc(100vw - 48px))` wide with a two-column grid and two-line descriptions (`app/src/styles.css` around `.tool-grid`, `.tool-card`). Five cards mean the third row holds one card and one empty cell. All six strings for a removed "Стиснути відео" card still exist in the translation table, and the Rust command `tool_compress` still exists in `app/src-tauri/src/tools.rs`, but `showToolsDialog()` does not render it.

### 1.2 What already lives outside the Tools dialog

- **Record stream** is in the player context menu and available as an optional toolbar button: mpv `stream-record` writes to `Videos\Reyna Recordings\*.mkv`. It is not in the Tools dialog.
- **Snapshot and Copy frame** are on the default toolbar and in the context menu.
- **Subtitles**: CC button, Tracks panel, subtitle style dialog, preferred subtitle language, automatic sidecar loading. All of these display, select or style subtitles; none exports a subtitle track to a file.
- **Media information** is in the More menu, context menu and toolbar pool.
- **Queue and library** cover playlists, search, recent files and the alphabet index.
- **History of pruning**: the tools list once included Record and Compress. "Стиснути відео" was removed as unnecessary for a player (`to-do.md` #45), Record stayed in the player chrome, and "Первісний розмір" was removed from the Size dialog (#128). The current five-card shape is the result of deliberate pruning, not an unfinished grid.

### 1.3 Bundled capability check [S]

Checked locally on the bundled binaries:

- `resources/ffmpeg/ffmpeg.exe` is FFmpeg 7.0.2 full build from gyan.dev. There is no `ffprobe.exe` in `resources/ffmpeg/`.
- Encoders present include `srt`, `mov_text`, `webvtt`, `libx264`, `aac` and `libmp3lame`.
- Filters present include `loudnorm`, `subtitles` and `ass` (libass), `tile`, `palettegen`, `paletteuse`, `gif` encoding and `silenceremove`.
- `resources/mpv/mpv.exe` and `resources/ytdlp/yt-dlp.exe` are bundled; whisper-cli and its models download on first transcription.
- The frontend already keeps subtitle metadata: `normalizeTracks()` in `app/src/main.js` stores `type` (`sub`, `audio`, `video`), `codec`, `lang`, `title`, `external`, `image`, `forced`, `default` for every track in mpv's `track-list`.

That last point matters for the recommendation: the app already knows which subtitle tracks are embedded, their language, title and codec, and whether they are image-based. No new binary, no ffprobe and no download are needed for subtitle export.

## 2. What comparable players and converters ship

| Product | File-producing extras | What it means for Reyna |
| --- | --- | --- |
| **VLC** [1][2][3][4][5][6] | Media → Convert/Save and Media → Stream share one transcode/remux dialog with profiles. Snapshots, codec information, track sync, and playback audio filters including volume normalizer and compressor. Official subtitle docs cover loading and display, not exporting an embedded track. | A player can ship conversion as one generic dialog; subtitle export is a known VLC gap, so users reach for FFmpeg, MKVToolNix or another editor. |
| **PotPlayer** [7][8] | Subtitle formats and heavy subtitle styling, snapshots, bookmarks, 3D, TV and device input. Its subtitle menu also has **Save Subtitle As…** (`.srt`, `.smi`, `.ssa`, `.ass`, `.sub`, `.txt`) for embedded tracks [C]. Recording, screen capture and broadcast sit in player menus rather than a tools grid. | Direct precedent for saving embedded subtitles from inside a player. It is the same track list the player already shows, turned into a file. |
| **mpv and mpv scripts** [9][10] | Built in: screenshots, `stream-record`, A/B loop, external audio and subtitle files, yt-dlp hook. Community scripts add clip/export to MKV, GIF or AVIF (`video_cutter`), re-encode or remux a part (`encode`), contact sheets, subtitle copy/search/save, and audio compression or dynamic normalisation (`acompressor`, `drcbox`). | Proves demand for export and audio fixing, but mpv keeps them as optional scripts. Reyna's Tools dialog is the curated equivalent and should stay small. |
| **HandBrake** [11] | Dedicated transcoder: device presets, MP4/MKV/WebM, video and audio encoders or passthrough, chapters, subtitles burned in or muxed, filters, batch queue. | Full conversion is a separate app's job. This supports the earlier decision to remove Compress from the player. |
| **Shutter Encoder** [12][13] | Broad FFmpeg front end: cut without re-encoding, replace audio, rewrap, merge, extract any stream, subtitling (creates `.srt`), loudness analysis and audio normalisation, burn or embed subtitles, image and GIF creation. | Shows the whole universe of possible cards. Nearly all are converter-app functions, not player extras; the lightest and most player-adjacent are track extraction and rewrap. |
| **LosslessCut** [14][15] | Cut, merge, rewrap, combine or remove tracks, extract all tracks (video, audio, subtitles, attachments), edit metadata, set cover art from a frame, export frame ranges. | Track/subtitle extraction and remux are standard companions to lossless cutting, which Reyna already offers in a simpler form. |
| **AIMP** [16] | Audio player with Audio Converter (many formats, volume normalisation, ReplayGain, CD grabber), Tag Editor (tags, ReplayGain, BPM, chapters/CUE) and Sound Recorder. | Volume normalisation and tag editing appear naturally in an audio converter or library tool; they are less native to a video player's small tools panel. |
| **IINA** [17][18][19][20][21][22] | mpv-based macOS player: PiP, music mode, customisable UI, subtitles with online search, snapshots, plugins. No built-in transcoder; community plugins add "Save Subtitles" and local Whisper transcription. | A modern minimal player leaves conversion out, while subtitle saving and transcription are wanted enough to be built by the community. Reyna already has transcription built in. |

**Pattern.** Player-native extras cluster around capture, snapshots, recording, URL playback, subtitles and playback adjustments. Heavy conversion is left to dedicated apps or one generic converter dialog. Where players do produce files from the current media, it is usually the same stream the player is already handling: saving embedded subtitles (PotPlayer), extracting or remuxing tracks (LosslessCut, Shutter Encoder) or converting audio (AIMP).

**Where Reyna has a gap.** Of the existing pillars, URL playback, trimming, MP3 extraction, transcription, live display, stream recording, snapshots, media info, playlists and subtitle display are all covered. The one player-native output still missing is subtitle export.

## 3. Candidates compared

Only candidates that are not already in the toolbar or context menu, and not deliberately removed, were scored. Five candidates were compared.

| Candidate | What it adds | Distinct from the five cards and the toolbar? | Feasible with the bundled stack? | Value and risks | Verdict |
| --- | --- | --- | --- | --- | --- |
| **Витягти підписи** (extract embedded text subtitles to SRT) | Saves selected subtitle tracks already embedded in the current local video as an `.srt` file. | Complementary to "Письмо з відео": that card creates text from speech when there are no subtitles; this card saves text that already exists. CC/Tracks only display and style tracks. Nothing on the toolbar writes a subtitle file. | **High, instant.** FFmpeg has the `srt` encoder and handles SRT, ASS/SSA and `mov_text` inputs. `P.tracks` already carries embedded subtitle tracks with `codec`, `lang`, `title`, `external`, `image`. Command is `-map 0:s:<n> -c:s srt`. No new binary. Roughly 1–2 dev-days. | Exact original subtitles for notes, translation or editing. Only embedded text tracks qualify; bitmap tracks (PGS, VobSub, DVD) cannot become text without OCR. Files with no subtitles must route the user to "Письмо з відео" instead of failing silently. | **Winner.** |
| **Вирівняти гучність** (loudness normalisation) | Saves a copy with even loudness using FFmpeg `loudnorm`, copying the video stream and re-encoding audio. | High: no existing card fixes sound; MP3 extraction only takes the audio out. | **High.** `loudnorm` is present in the bundled FFmpeg. Video stream copy plus AAC audio is fast; one pass is simple, two passes are more accurate. Audio-only sources need an output format decision. Roughly 1–2 dev-days. | Real pain in quiet lectures, old films and phone recordings. But Reyna already boosts playback volume up to 200%; baking loudness is a converter or audio editor action (AIMP, Shutter Encoder). Risk of "it is not louder" expectations, true-peak limits and irreversible audio re-encode. | **Runner-up.** Add later, or offer as a playback option, only if feedback shows the need. |
| **Перепакувати / Зробити MP4** (remux MKV to MP4 and back) | Changes the container with `-c copy`, no re-encode. | Medium to strong: adjacent to Trim's lossless MKV output and its lossy MP4 path, and close to the removed Compress card. | **High technically.** Very fast, but needs compatibility handling for codecs that do not fit MP4, subtitle conversion or dropping, and tags. Roughly 1–2 dev-days. | Useful for moving recordings or trimmed MKV files to a TV or phone. Risks: MP4 still fails on unsupported codecs, users blame the player, and the dialog drifts toward a converter app. | **Third.** Defer. |
| **Вбудувати або впаяти підписи** (mux or burn external subtitles) | Either muxes an `.srt`/`.ass` into the video or burns it into the picture. | Partial overlap with "Письмо з відео" output and subtitle display; embedding is lossless, burning is a full re-encode. | **Medium.** Embedding is easy with FFmpeg subtitle codecs. Burning uses the `subtitles`/libass filter that is present, but re-encodes everything and has font and Windows path escaping pitfalls. Roughly 2–4 dev-days. | Portable subtitles when sharing or copying to a TV. But sidecar SRT is auto-loaded by Reyna and most desktop players; burning repeats the heavy job profile of the removed Compress tool and cannot match the player's subtitle style. Adds a file picker and container choices. | **Defer.** |
| **GIF з відрізка** (animated GIF from a range) | Saves a short looping GIF from a chosen start and end. | Weak to medium: essentially Trim plus a format variant. | **High.** FFmpeg has `palettegen`, `paletteuse` and the GIF encoder. Needs range, width and frame-rate presets. Roughly 1–2 dev-days. | Fun for sharing reactions and short moments, and mpv's `video_cutter` script does it. But files grow quickly, quality needs tuning, there is no sound, and everyday value beside Trim is modest. | **Defer.** |

**Excluded before scoring:**

- **Стиснути відео**: removed by product decision (`to-do.md` #45); HandBrake and Shutter Encoder already own this job.
- **Запис потоку**: already in the context menu and optional toolbar; adding it to Tools would duplicate player chrome.
- **Знімок, Стрічка кадрів**: snapshot and copy frame already exist; a contact sheet is a derivative of snapshot.
- **Загрузити відео за посиланням**: overlaps "Додати посилання" and Record, and adds the yt-dlp maintenance and Terms of Service exposure already described in `docs/research/extras.md`.
- **Захоплення екрана**: PotPlayer-style screen recording needs a capture device and audio loopback pipeline; it is a separate recorder, not a small tool on the current file.
- **Теги й обкладинки**: library management rather than something done to the playing file.

## 4. Recommendation

### 4.1 Add one card: Витягти підписи

**Exact card text (Ukrainian):**

- Title: `Витягти підписи`
- Description: `Зберігає підписи, які вже є у відео, окремим файлом.`

Optional English pair: `Extract subtitles` / `Saves subtitles that are already in the video as a separate file.`

Icon: reuse the existing `#i-cc` subtitle glyph; no new asset is needed. The wording follows the established patterns "Витягти звук MP3" (infinitive title) and "Розпізнає мовлення та зберігає письмо." (verb-first description), stays plain and warm, and contains no em dash, no hyphen and none of the avoided aspect-ratio wording.

**Behaviour guardrails:**

1. **Only for the current local video.** URL playback keeps the card disabled like Trim, MP3 and Transcribe. External sidecar subtitles are already files and are not listed.
2. **Never a dead end.** If the local file has no embedded text subtitles, do not just leave a grey card unexplained. Let the dialog open with a short message ("У цьому відео немає вбудованих підписів.") and a button that opens "Письмо з відео" for the same file. If the file only has image subtitles (PGS, VobSub, DVD), explain that they cannot be saved as text and offer the same route.
3. **Track choice.** List embedded text subtitle tracks by language and title, preselect the active or preferred-language track. With one track the dialog can be a single confirmation step; with several it mirrors the language select in "Письмо з відео".
4. **Output.** Save as `.srt` using the existing `pickToolOutput` save dialog and `runToolJob`, with a suggested name based on the video stem and track language. The source file is never modified. FFmpeg maps the chosen subtitle stream with `-map 0:s:<n> -c:s srt`; the embedded subtitle ordinal comes from the embedded `sub` entries in `P.tracks`, so ffprobe is not required.
5. **Speed.** Extraction is practically instant, so the existing indeterminate progress state is enough; no partial-render worries and no CPU-heavy background job.

### 4.2 Grouping: three pairs in a 2×3 grid

The current grouping half works:

- **Three interaction models share one visual style.** "Додати посилання" immediately closes the dialog and starts network playback. "Обрізати", "Витягти звук MP3" and "Письмо з відео" are background jobs that ask for a save path and show progress. "Розмір" applies live mpv settings and produces no file. Identical cards hide those differences.
- **The first card is not a tool on the current file.** It is the only card enabled without a file and belongs to "how to open media", while the other four belong to "what to do with the open file".
- **The order is a journey, not a taxonomy.** Link, cut, sound, text, picture reads like a list of features in the order they were built. The project's own rule M17 in `ui-principles.md` asks for grouping that is visible without reading labels, and the same document warns against adding one button per feature and against orphan cards in fixed grids.

If the sixth card is added, use this order:

| Row | Left card | Right card | Shared idea |
| --- | --- | --- | --- |
| 1 | Додати посилання | Розмір | While watching: bring media in, fit the picture |
| 2 | Обрізати | Витягти звук MP3 | Take a part of the file: a video segment or the audio track |
| 3 | Письмо з відео | Витягти підписи | Text from video: recognise speech, or save subtitles that already exist |

Stop at six. A 2×3 grid is full; a seventh card would recreate the orphan cell. Any future tool should replace an existing card or move to the toolbar, the More menu or a settings page.

### 4.3 If five cards are preferred

Five cards are defensible and no sixth card should be invented merely to balance the grid. If the empty cell still looks unfinished, change layout rather than scope: render "Додати посилання" as a full-width card above a 2×2 grid of the four local tools ("Обрізати", "Витягти звук MP3", "Письмо з відео", "Розмір"). That removes the gap and fixes the "open versus make from file" mix at the same time. "Витягти підписи" then stays the first candidate if a real subtitle-export request appears.

### 4.4 Effort and risk

- **Cost:** +0 binaries, +0 MB download, no new licences. One new Rust command in `tools.rs`, one dialog screen in `main.js`, about six translation keys in English and Ukrainian, reusing `pickToolOutput`, `runToolJob` and the existing card component. Roughly 1–2 dev-days including error states and tests.
- **Test corpus:** MKV with SRT and ASS tracks, MP4 with `mov_text`, MKV with only PGS or VobSub, a file with no subtitles, several tracks in the same language, an external sidecar loaded alongside embedded tracks, a URL stream, Cyrillic and long file names, and a file whose subtitle track is selected but disabled.
- **Main risk:** over-promising. The card must not imply it can read burned-in subtitles or image subtitles. The redirect to "Письмо з відео" turns the main limitation into a useful next step rather than an error.

## 5. Sources

All external pages accessed 20 December 2026.

**VLC**

- [1] VLC features: https://www.videolan.org/vlc/features.html
- [2] VLC 3.0 User Docs, Tips & Tricks, converting a media file format: https://docs.videolan.me/vlc-user/desktop/3.0/en/basic/tipsandtricks/index.html
- [3] VLC 3.0 User Docs, Introduction to Transcoding: https://docs.videolan.me/vlc-user/desktop/3.0/en/advanced/transcode/transcode_introduction.html
- [4] VLC 3.0 User Docs, Subtitles: https://docs.videolan.me/vlc-user/desktop/3.0/en/basic/subtitles.html
- [5] VideoLAN Wiki, Transcode: https://wiki.videolan.org/Transcode
- [6] VideoLAN Wiki, VSG Audio Normalization: https://wiki.videolan.org/VSG:Audio:Normalization

**PotPlayer**

- [7] PotPlayer official page (Daum/Kakao): https://potplayer.tv/?lang=en
- [8] Journey Bytes, Extract and Convert Subtitles from a Video using PotPlayer: https://www.journeybytes.com/extract-and-convert-subtitles-with-potplayer

**mpv**

- [9] mpv manual: https://mpv.io/manual/stable/ (taking screenshots: https://mpv.io/manual/stable/#taking-screenshots)
- [10] mpv Wiki, User Scripts: https://github.com/mpv-player/mpv/wiki/User-Scripts

**Dedicated conversion and editing tools**

- [11] HandBrake features: https://handbrake.fr/features.php
- [12] Shutter Encoder documentation: https://www.shutterencoder.com/documentation/
- [13] Shutter Encoder: https://www.shutterencoder.com/
- [14] LosslessCut features: https://losslesscut.app/docs/features
- [15] LosslessCut repository: https://github.com/mifi/lossless-cut
- [16] AIMP features: https://aimp.ru/?do=features&lang=en

**IINA**

- [17] IINA: https://iina.io/
- [18] IINA plugins: https://iina.io/plugins/
- [19] IINA README: https://github.com/iina/iina/blob/develop/README.md
- [20] IINA Feature List wiki: https://github.com/iina/iina/wiki/Feature-List
- [21] IINA Save Subtitles plugin: https://github.com/bbeny123/iina-save-subs
- [22] IINA local Whisper subtitles plugin: https://github.com/Mo-Shakib/iina-whisper-autosub-local

**FFmpeg and formats**

- [23] FFmpeg filters, loudnorm: https://ffmpeg.org/ffmpeg-filters.html#loudnorm
- [24] FFmpeg filters, subtitles (libass): https://ffmpeg.org/ffmpeg-filters.html#subtitles
- [25] FFmpeg filters, tile: https://ffmpeg.org/ffmpeg-filters.html#tile
- [26] FFmpeg filters, palettegen: https://ffmpeg.org/ffmpeg-filters.html#palettegen
- [27] FFmpeg CLI documentation: https://ffmpeg.org/ffmpeg.html
- [28] FFmpeg codec documentation: https://ffmpeg.org/ffmpeg-codecs.html
- [29] FFmpeg Wiki, AudioVolume (loudness normalisation and two-pass guidance): https://trac.ffmpeg.org/wiki/AudioVolume
- [30] gyan.dev FFmpeg Windows builds: https://www.gyan.dev/ffmpeg/builds/
- [31] Matroska subtitle formats (text versus image subtitle codecs): https://www.matroska.org/technical/subtitles.html

**Project files and local checks [S]**

- `E:\MediaPlayer\app\src\main.js`: tools strings around lines 726–795, `showToolsDialog()` and the five cards around lines 4532–4545, `normalizeTracks()` around lines 1864–1872, record in the context menu around line 2645.
- `E:\MediaPlayer\app\src\styles.css`: `.tools-dlg`, `.tool-grid`, `.tool-card`, `.tool-desc` around lines 1700–1714.
- `E:\MediaPlayer\app\src-tauri\src\tools.rs`: `tool_trim`, `tool_compress` (backend only), `tool_mp3`, `tool_transcribe`, `recording_path`.
- `E:\MediaPlayer\app\src-tauri\src\lib.rs`: allowed mpv properties around lines 224–240 (`video-zoom`, `video-aspect-override`, `video-crop`, `vf`, `stream-record`).
- `E:\MediaPlayer\to-do.md`: tools pruning history (#43, #45, #128), knowledge of current tools.
- `E:\MediaPlayer\docs\research\extras.md`: earlier feasibility research for trim, compress, MP3, YouTube and whisper.
- `E:\MediaPlayer\docs\research\ui-design\ui-principles.md`: M17 grouping rule and avoid rules on feature crowding and orphan cards.
- `E:\MediaPlayer\docs\ukrainian-terms.md`: "підписи" for subtitles, "витягти звук" for extract audio, "дошка знарядь" for toolbar.
- Bundled FFmpeg check: `E:\MediaPlayer\app\src-tauri\resources\ffmpeg\ffmpeg.exe` version 7.0.2 full build, with `ffmpeg -filters`, `ffmpeg -encoders` and `ffmpeg -buildconf` run locally on 20 December 2026.
