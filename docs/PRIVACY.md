# Reyna Privacy Notice

**Effective date:** 21 December 2026
**Applies to:** Reyna 0.1.20 (Windows x64) and the repository at
<https://github.com/Richmond108/Reyna>
**Contact:** <https://github.com/Richmond108/Reyna/issues>

This is a plain-language notice, not legal advice. Reyna is free software under
GPL-3.0-or-later; this notice explains what the app does with data and network
connections. It does not limit your GPL rights.

## The short version

- **No account, no telemetry, no ads.** Reyna has no registration, login,
  payments, analytics, advertising, crash reporting or tracking. The developer
  operates no server that receives your data and does not collect or sell your
  personal information.
- **Your media is processed on your PC.** Local playback, snapshots, recordings,
  media tools and transcription run on your device. Reyna does not upload your
  video, audio, files or transcripts to the developer or anyone else.
- **Some features use the internet.** Reyna automatically checks GitHub for
  updates. Optional online playback contacts the site you choose. Optional
  transcription downloads an engine from GitHub and a model from Hugging Face.
  The installer or Windows may contact Microsoft for WebView2. These third
  parties see ordinary request data such as your IP address and request time.
- **Local data is not encrypted.** Settings, library paths, history and
  downloaded tools stay on your PC in plain text until you delete them. Anyone
  with access to your Windows account or files can read them.
- **You can delete local data manually** (paths are listed below). There is not
  yet a single "erase all local data" button, and uninstalling may leave app
  data behind.

## Network connections in detail

### 1. Automatic update checks (the only automatic contact)

Reyna checks for updates automatically:

- about 0.9 seconds after startup;
- every 2 minutes while it is running;
- when the window regains focus or becomes visible;
- when Settings → About is opened and no check is already in progress.

Each check is an HTTPS request to
`https://github.com/Richmond108/Reyna/releases/latest/download/latest.json`
(which may redirect to GitHub release-asset infrastructure), sent by Tauri's
updater plugin with `User-Agent: reyna-updater` and `Accept: application/json`
and a 20-second timeout. GitHub necessarily sees your IP address, request time,
TLS/HTTP metadata and headers. Reyna does **not** add an account, device ID,
install ID or version query parameter to the request and does not store the
response on disk (update state is kept in memory/UI).

There is **currently no in-app switch to turn automatic checks off**. You can
block Reyna's network access with Windows firewall or other network controls,
but that also disables the optional online features. If you click to install an
update, the signed installer is downloaded from GitHub Releases and its
signature is verified with the updater public key.

GitHub processes this data under its own privacy statement:
<https://docs.github.com/en/site-policies/privacy-policies/github-privacy-statement>.

### 2. Optional transcription (only when you start a transcription)

The first time you run **Text from video / Transcribe**, if the engine is not
already present, Reyna runs the Windows `curl.exe` tool to download:

- `https://github.com/ggml-org/whisper.cpp/releases/download/b5907/whisper-bin-x64.zip`
  (whisper.cpp engine, about 9 MB), extracted into
  `%LOCALAPPDATA%\Reyna\tools\whisper\`.

The first time you use each model, Reyna downloads with `curl.exe` either:

- `https://huggingface.co/ggerganov/whisper.cpp/resolve/main/ggml-base.bin`
  (about 141 MB download), or
- `https://huggingface.co/ggerganov/whisper.cpp/resolve/main/ggml-small.bin`
  (about 465 MB download),

into `%LOCALAPPDATA%\Reyna\tools\whisper\models\`.

GitHub and Hugging Face receive your IP address, request time and ordinary
`curl` request headers, just as with any direct download. Reyna does not send
your audio or video to them or to the developer. Transcription creates a
temporary WAV file under `%TEMP%` and runs `whisper-cli.exe` locally; the audio
is not uploaded.

Hugging Face's privacy policy: <https://huggingface.co/privacy>.

### 3. Optional online URL playback (only when you open a URL)

When you choose **Open URL** and enter an `http(s)` link, mpv (with the bundled
`yt-dlp.exe` helper when needed) requests that URL, the page/stream, any
extractor endpoints and the media from the site, its CDNs and related services
(for example YouTube/Google when you open a YouTube link). Those parties
receive your IP address and standard player/extractor request headers. Reyna
does not supply an account, cookies or credentials to them. The URL you played
is saved in your local recent list. Your use of those sites is governed by
their own terms and privacy policies. Reyna is not affiliated with them.

### 4. External links, installer and Windows

- Clicking licence, source or other links in the app opens a third-party site
  (such as GitHub, gnu.org, ffmpeg.org or the link shown) in your browser; no
  page is pre-loaded in the background by Reyna.
- If Microsoft Edge WebView2 Runtime is missing on your PC, the Reyna installer
  (configured as `downloadBootstrapper`) may download and run Microsoft's
  WebView2 bootstrapper from Microsoft. WebView2 is a Microsoft system
  component and may perform its own updates/diagnostics under Microsoft's
  terms. Microsoft also processes SmartScreen/Defender data under its own
  policies. Microsoft Privacy Statement:
  <https://privacy.microsoft.com/en-us/privacystatement>; WebView2 Runtime
  licence: <https://developer.microsoft.com/microsoft-edge/api/eula/webview2>.

## What is stored on your device

Everything below is stored locally on your PC, in plain text unless noted. The
developer has no copy and cannot access, restore or remotely delete it.

**WebView2 `localStorage` for Reyna** (under the WebView2 user-data folder,
typically `%LOCALAPPDATA%\com.richmond108.reyna\`):

- `reyna.settings` — preferences, favourites, playlists and paths;
- `reyna.profiles` — profiles, profile names and subtitle styles;
- `reyna.substyle`, `reyna.subdelay` — subtitle styling and per-file delay;
- `reyna.library` — media paths, names, sizes, folders, duration, dimensions;
- `reyna.continue` — resume positions (keyed by file path, or a URL if saved);
- `reyna.recent` — up to 24 recently played paths or URLs;
- `reyna.window` — window size/position when "remember window" is on.

**Files and folders:**

- `%APPDATA%\Reyna\settings.json` — a full copy of your settings (including
  favourites and playlists); `settings.json.tmp` may appear briefly during
  saving. `%APPDATA%\Reyna\handoff\open-*.json` is transient single-instance
  handoff data, deleted after it is read.
- `%LOCALAPPDATA%\Reyna\tools\whisper\` — downloaded whisper engine files,
  models `ggml-base.bin` / `ggml-small.bin`, and possible `.part` leftovers.
- `%LOCALAPPDATA%\com.richmond108.reyna\cache\thumbs\` — cached video
  thumbnails (fallback `%TEMP%\reyna-cache\thumbs`).
- `%LOCALAPPDATA%\com.richmond108.reyna\logs\mpv.log` — mpv's error log for the
  last playback; it may contain media paths, URLs or titles (fallback
  `%TEMP%\reyna-logs`).
- `%TEMP%\reyna-whisper-*.wav` — temporary audio used during transcription,
  normally deleted afterwards (may remain after a crash).
- Files you create: snapshots in `%USERPROFILE%\Pictures\Reyna\Snapshots`
  (unless you change the folder in Settings), recordings in
  `%USERPROFILE%\Videos\Reyna Recordings`, tool outputs written next to the
  source or to a folder you choose (for example `_cut.*`, `_compressed.*`,
  `.mp3`, `_transcript.srt`/`.txt`), and exported profile files (`*.rprf`).
- Windows clipboard and desktop wallpaper: only when you use Copy frame,
  Copy link, snapshot copy or Set as wallpaper. Windows clipboard history or
  cloud sync (if you have enabled them) may keep or sync a copied frame after
  Reyna closes; a frame set as wallpaper remains until you change it.

## How to delete your data

- In Reyna: clear the library, recent list and continue-watching list; remove
  individual items; delete or reset profiles; reset settings. You can also
  delete the downloaded whisper tools/models folder from Explorer.
- Close Reyna, then delete the local data folders you want removed:
  - `%APPDATA%\Reyna`
  - `%LOCALAPPDATA%\Reyna`
  - `%LOCALAPPDATA%\com.richmond108.reyna` (WebView2 app data, cache, logs)
  - any `%TEMP%\reyna-whisper-*.wav`, `%TEMP%\reyna-cache` or `%TEMP%\reyna-logs`
    fallback leftovers.
- Delete any snapshots, recordings, tool outputs or exported profiles you no
  longer want. Check your Recycle Bin if you removed files through the app.
- **Important:** `localStorage` and `%APPDATA%\Reyna\settings.json` both hold
  copies of settings; clearing only one leaves the other behind. Uninstalling
  Reyna may not remove these app-data folders, so check and delete them
  manually if you want a full removal.

## Your rights and third parties

The developer receives no personal data from you, keeps no database of users,
and does not sell or share personal information. If you are in Ukraine, the
EU/EEA, the UK, California or another place with privacy laws, you may have
rights such as access, correction, erasure, restriction or objection — but
those rights apply to data a party actually holds. For data the developer does
not hold, there is nothing to access or erase; for requests about data held by
GitHub, Hugging Face, Microsoft, Google/YouTube or a site you visited, please
contact that provider directly. Nothing in this notice limits rights you have
under mandatory law or under the GPL.

Reyna is not directed at children and does not knowingly collect personal data
from anyone, including children.

## Security and changes

Local data is not encrypted, and no method of storage or transmission is
perfect. Protect your Windows account and device; do not store sensitive
material in shared Windows profiles.

This notice may be updated when Reyna's features or network behaviour change.
The effective date at the top and the repository history show changes; material
changes should also be noted in release notes. If automatic update checks,
downloads or local data handling change (for example, if an update-check toggle
or a clear-data button is added), this notice will be updated accordingly.

Questions or corrections: open an issue at
<https://github.com/Richmond108/Reyna/issues> or see [TERMS.md](TERMS.md).
