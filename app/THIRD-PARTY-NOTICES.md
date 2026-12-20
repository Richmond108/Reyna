# Reyna (working title) — third-party notices

This app is licensed under **GPL-3.0-or-later**. The playback engine and media
tools are bundled as **separate, unmodified executables** (sidecars), not linked
into the app binary.

## mpv (sidecar)

- Upstream: https://github.com/mpv-player/mpv (mpv 0.42.x feature line)
- Build: shinchiro/mpv-winbuild-cmake release `20261210`
  - Archive: `mpv-x86_64-20261210-git-afd386480c.7z`
  - URL: https://github.com/shinchiro/mpv-winbuild-cmake/releases/download/20261210/mpv-x86_64-20261210-git-afd386480c.7z
  - Archive SHA-256: `f91b579ecbbf620c7dcd4de100e5a79589fb5ea224e9d2e95c78c792d5eea63a`
  - `resources/mpv/mpv.exe` SHA-256: `96339a3869bdbaebdde87bd38bada73dfdd7ac36a9b8b3139a27d947e5dc1f0` (123,271,680 bytes)
  - `resources/mpv/mpv.com` SHA-256: `2587cfea77a0ddc3cf244e4be84a71e6e2d8d046f7c6adcfc2654a380a208590`
  - `resources/mpv/d3dcompiler_43.dll` SHA-256: `4b074a3976399dc735484f5d43d04b519b7bdee8ac719d9ab8ed6bd4e6be0345`
- Licence: GPLv3-family full build (mpv + FFmpeg GPLv3 build). Source available at
  https://github.com/mpv-player/mpv (tag `v0.42.0`) and the build scripts at
  https://github.com/shinchiro/mpv-winbuild-cmake. Upstream licence: https://github.com/mpv-player/mpv/blob/master/Copyright

## FFmpeg / FFprobe (sidecars)

- Upstream: https://ffmpeg.org/
- Build: BtbN/FFmpeg-Builds `autobuild-2026-12-19-13-21`
  - Archive: `ffmpeg-n8.1.4-43-gfc652537fd-win64-gpl-8.1.zip`
  - URL: https://github.com/BtbN/FFmpeg-Builds/releases/download/autobuild-2026-12-19-13-21/ffmpeg-n8.1.4-43-gfc652537fd-win64-gpl-8.1.zip
  - Archive SHA-256: `d0369dcb8b6aa43ca2cc98f3410a4c2d8c239931ebc34127e86d6370a0526838`
  - `resources/tools/ffmpeg.exe` SHA-256: `639a0e6acd74cb423631ae2acfc7e6bb16ae9fdf817689dc0b6c01782c327f36` (167,575,040 bytes)
  - `resources/tools/ffprobe.exe` SHA-256: `917f38dc9a94b53387d63e220c17365462026fb9c6691a70617803febc518527` (167,370,240 bytes)
- Licence: GPLv3 build (includes `--enable-gpl --enable-version3`; no `--enable-nonfree`).
  See FFmpeg `LICENSE.md` (GPLv3 text is in the archive's `LICENSE.txt`) and
  https://ffmpeg.org/legal.html. Source: https://github.com/FFmpeg/FFmpeg and
  https://github.com/BtbN/FFmpeg-Builds.

## Tauri / Rust crates / WebView2

- Tauri: MIT/Apache-2.0. Rust crates retain their own licences (see `Cargo.lock`).
- Microsoft Edge WebView2 Runtime: Microsoft-distributed, system component.

## Not yet bundled

- `yt-dlp.exe` (optional online playback): not downloaded in this scaffold.
