# Reyna

**Reyna** is a free, open-source Windows desktop video and audio player: fast
local playback powered by mpv, optional online URL playback through yt-dlp, a
set of FFmpeg-based media tools, and optional on-device transcription with
whisper.cpp. The interface is built with Tauri 2 (Rust + WebView2) and plain
HTML/CSS/JavaScript.

Version 0.1.35 (Alpha) · Windows x64

## Screenshots

<table>
  <tr>
    <td width="50%"><img src="docs/screenshots/01_home.png" alt="Home with an empty library and supported formats" width="100%"></td>
    <td width="50%"><img src="docs/screenshots/02_video_player.png" alt="Video player with clean controls" width="100%"></td>
  </tr>
  <tr>
    <td>Home with an empty library and supported formats</td>
    <td>Video player with clean controls</td>
  </tr>
  <tr>
    <td width="50%"><img src="docs/screenshots/03_music_player.png" alt="Music mode with clean controls" width="100%"></td>
    <td width="50%"><img src="docs/screenshots/04_languages.png" alt="Settings language menu with 60 languages" width="100%"></td>
  </tr>
  <tr>
    <td>Music mode with clean controls</td>
    <td>Settings language menu with 60 languages</td>
  </tr>
  <tr>
    <td width="50%"><img src="docs/screenshots/05_appearance.png" alt="Appearance themes with Plum selected" width="100%"></td>
    <td width="50%"><img src="docs/screenshots/06_subtitles.png" alt="Subtitle settings with live preview" width="100%"></td>
  </tr>
  <tr>
    <td>Appearance themes with Plum selected</td>
    <td>Subtitle settings with live preview</td>
  </tr>
</table>

## Features at a glance

- Local video and audio playback with mpv (hardware decoding where available),
  subtitles, playlists, queue, mini-player, snapshots, recording, and frame
  capture.
- Optional **Open URL** playback for supported public `http(s)` links (handled
  by mpv + bundled yt-dlp). This feature is best-effort and depends on
  third-party sites.
- Media tools using FFmpeg: trim/cut, compress, extract audio (MP3), and
  capture frames.
- Optional **Text from video / transcription** using a whisper.cpp engine and
  Whisper ggml model downloaded on first use; audio is processed locally.
- 60 interface languages, profiles, keyboard control, and a focus on a clean
  local-first experience.

## Requirements

- Windows 10 or Windows 11, x64.
- Microsoft Edge WebView2 Runtime — normally already present on updated
  Windows 10/11 systems. If it is missing, the Reyna installer can download
  Microsoft's WebView2 bootstrapper from Microsoft.
- Disk space: the installer is roughly 100 MB and includes mpv, FFmpeg and
  yt-dlp. Optional first-use transcription downloads add the whisper.cpp engine
  (~9 MB ZIP) and, for each chosen model, `ggml-base.bin` (about 141 MB
  download) or `ggml-small.bin` (about 465 MB download).
- No account is required. No telemetry, analytics or advertising is included.

## Download and build

Release installers are published on GitHub Releases:
<https://github.com/Richmond108/Reyna/releases>. Source code lives in this
repository.

Building from source requires Node.js/npm, Rust (version 1.77.2 or newer) and
the Tauri 2 CLI toolchain on Windows. The application lives in `app/`; see
`app/package.json` (`npm run tauri build`) and `app/src-tauri/Cargo.toml` for the
pinned Tauri and crate versions. The Windows target is
`x86_64-pc-windows-msvc`.

## Privacy and network use

Reyna is local-first and has **no accounts, telemetry, analytics, ads or crash
reporting**. It does, however, use the network in limited, documented ways:

- **Automatic update checks:** it contacts GitHub Releases shortly after
  startup, while running, and when the window regains focus or About is opened.
  No device or install ID is added by Reyna. There is currently no in-app switch
  to disable these checks.
- **Optional transcription:** first use downloads the whisper.cpp engine from
  GitHub and the chosen model from Hugging Face. Your audio/video is processed
  on your PC and is not uploaded.
- **Optional online URL playback:** only when you open a URL, requests go to
  that site, its extractors and media hosts.
- **Installer/Windows:** may download the WebView2 bootstrapper from Microsoft;
  WebView2 and Windows may perform their own updates/diagnostics under
  Microsoft's terms.

See [docs/PRIVACY.md](docs/PRIVACY.md) for the full plain-language policy and
the list of local files Reyna creates.

## Licence

Reyna is free software: you can redistribute it and/or modify it under the
terms of the GNU General Public License as published by the Free Software
Foundation, either version 3 of the License, or (at your option) any later
version. It is distributed in the hope that it will be useful, but WITHOUT
ANY WARRANTY; without even the implied warranty of MERCHANTABILITY or FITNESS
FOR A PARTICULAR PURPOSE. See [LICENSE](LICENSE) for the full text.

Copyright (C) 2026 Richard *(placeholder holder — full legal name to be
confirmed; this line will be updated once the copyright holder's legal name is
settled)*.

Reyna bundles separate sidecar executables under their own licences: mpv
(GPL-3.0-or-later for this build), FFmpeg 7.0.2 (`full_build-www.gyan.dev`,
GPL-3.0-or-later), and yt-dlp 2026.12.12 (source Unlicense; the official
Windows executable is GPL-3.0-or-later). The optional whisper.cpp engine and
Whisper ggml models are downloaded at runtime on first use and are not part of
the installer; they are MIT-licensed (the whisper ZIP also includes zlib-licensed
SDL2 and other libraries).

- [LICENSE](LICENSE) — full GNU GPL v3 text.
- [THIRD-PARTY-NOTICES.md](THIRD-PARTY-NOTICES.md) — every shipped and
  runtime-downloaded component with versions, hashes, copyrights, licences and
  source links.
- [licenses/](licenses/README.md) — full licence texts and provenance files
  (GPL-3.0, LGPL-2.1, mpv `Copyright`, FFmpeg notices, Unlicense, yt-dlp
  third-party licences, MIT, Apache-2.0, MPL-2.0, Unicode-3.0, BSD, ISC, zlib,
  Material Icons notice, flag provenance, docs-only notices).
- [SOURCE-OFFER.md](SOURCE-OFFER.md) — exact Corresponding Source pointers and
  the written offer for the source of Reyna and its bundled GPL components.
- [docs/PRIVACY.md](docs/PRIVACY.md) and [docs/TERMS.md](docs/TERMS.md) — privacy
  notice and short licence & third-party services terms.
- [docs/branding.md](docs/branding.md) — authorship and visual provenance.

Reyna's GPL licence gives you rights to use, study, share and modify the
program. Nothing in the privacy notice, terms or documentation restricts those
rights, and Reyna is provided with no warranty.

## Content, online sources and responsibility

Reyna is a local media player. It does not host, provide or distribute media
content, and it is not affiliated with, endorsed by or sponsored by YouTube,
Google, OpenAI, FFmpeg, mpv, yt-dlp, Hugging Face, Microsoft or any other
third-party service or project. Third-party names and trademarks belong to
their respective owners.

You are responsible for making sure you have the right to open, play, save,
copy, transcribe or otherwise use any file, URL, frame or transcript, and for
complying with copyright law and the terms of any website or service you use.
YouTube's Terms of Service, for example, restrict downloading and reproducing
content except where YouTube or the rights holders permit it or applicable law
allows it. Use optional online URL playback only for content you own, content
you have permission to use, or content whose licence or applicable law permits
your use.

Online URL playback is optional and best-effort. It relies on third-party
open-source tools (yt-dlp, mpv, FFmpeg), may stop working when a site changes,
and does not support DRM-protected services, paywall or access-control
bypassing, or browser-cookie extraction. Reyna does not promise ad-free
playback or "100% legal" use.

Snapshots, copied frames, transcripts and wallpaper frames are copies of the
media you open — only capture or reuse content you are entitled to copy.
Copying a frame places it on the Windows clipboard, where clipboard history or
cloud sync (if enabled on your PC) may keep or sync a copy. Setting a frame as
wallpaper keeps it as your desktop background until you change it.
Transcription runs on your device using whisper.cpp and an open-source Whisper
model; it is provided as-is and may contain errors, omissions or hallucinated
text, and accuracy varies by language, accent, audio quality and model. Review
transcripts before relying on them, and make sure you have consent and a lawful
basis to record or transcribe any audio.

See [docs/TERMS.md](docs/TERMS.md) for the full plain-language terms notice.

## Security and contact

Please report bugs and security concerns through the issue tracker at
<https://github.com/Richmond108/Reyna/issues>. Do not post secrets, private
media or personal data in public issues. The repository is maintained by
Richard (GitHub: [@Richmond108](https://github.com/Richmond108)).

## Third-party credits

Built with open-source software. Thanks to mpv/MPlayer/mplayer2 contributors,
the FFmpeg team, yt-dlp contributors, ggml-org/whisper.cpp contributors, OpenAI
Whisper, Tauri and Rust contributors, and Google Material Icons (settings icon
adaptation, Apache-2.0). Full notices and licence texts are in
[THIRD-PARTY-NOTICES.md](THIRD-PARTY-NOTICES.md) and [licenses/](licenses/README.md).
