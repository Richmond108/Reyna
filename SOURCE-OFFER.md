# Source Code Offer and Corresponding Source

**Applies to:** Reyna 0.1.20 (Alpha, Windows x64) and the third-party binaries
shipped with it
**Effective date:** 21 December 2026
**Repository:** https://github.com/Richmond108/Reyna
**Snapshot commit:** `abc8f443e35a0a505e5790a45465bfd340634a55` (branch `main`
and `development` at 0.1.20; release tag `v0.1.20`)

This document is Reyna's written offer and pointer sheet for the
**Corresponding Source** of Reyna and of the GPL-licensed programs distributed
with it, as required by GNU GPL version 3, section 6. It is not legal advice;
it explains where the source is and how to request it.

> **Packaging status:** The 0.1.20 installer's `bundle.resources` currently
> includes only the three sidecar executables, and this offer/source bundle is
> not yet attached to releases. Before publishing a public installer, the
> release must attach or link the exact source items listed below (and the
> release notes must repeat this offer). This document and the repository
> pointers exist so that the offer is in place; see the checklist at the end.

## 1. Reyna

- **Binary:** Reyna 0.1.20 (`reyna.exe` and the NSIS installer built from it).
- **Licence:** GPL-3.0-or-later. Copyright (C) 2026 Richard *(placeholder
  holder; full legal name to be confirmed)*.
- **Corresponding Source:** the complete source tree of the Reyna repository at
  release tag `v0.1.20` / commit
  `abc8f443e35a0a505e5790a45465bfd340634a55`:
  - Git: `git clone https://github.com/Richmond108/Reyna.git` then
    `git checkout v0.1.20` (or the commit above).
  - Archive: https://github.com/Richmond108/Reyna/archive/refs/tags/v0.1.20.tar.gz
    (or `/archive/abc8f443e35a0a505e5790a45465bfd340634a55.tar.gz`).
- **What is included:** the Tauri/Rust application source (`app/src-tauri`),
  the plain HTML/CSS/JS frontend (`app/src`), `package.json`,
  `package-lock.json`, `Cargo.toml`, `Cargo.lock`, build configuration
  (`tauri.conf.json`), icons, and release/build scripts (`scripts/`).
- **Build instructions:** install Node.js/npm, Rust 1.77.2+ and the Tauri 2
  prerequisites on Windows x64; run `npm install` in `app/`, then
  `npm run tauri build` (MSVC target `x86_64-pc-windows-msvc`). The Tauri CLI
  version is pinned in `app/package.json` (`@tauri-apps/cli 2.13.1`). The
  sidecar executables are supplied in `app/src-tauri/resources/` (they are
  fetched/placed there separately and are not compiled from this repository).
- **Generated/bundled files:** the repository tag includes the frontend assets
  and first-party artwork needed to build the binary; the third-party crates
  are pinned in `Cargo.lock` and available from crates.io, and the npm API
  package is pinned in `package-lock.json`.

## 2. mpv (bundled sidecar)

- **Binary:** `resources/mpv/mpv.exe` — `mpv v0.42.0-269-gafd386480`, built
  2026-12-10; 123,271,680 bytes; SHA-256
  `96339A3869BDBAEB4DDE87BD38BADA73DFDD7AC36A9B8B3139A27D947E5DC1F0`.
- **Licence:** effectively GPL-3.0-or-later for this build (mpv core is GPLv2+
  by default; this shinchiro build does not set `-Dgpl=false` and its FFmpeg is
  built with `--enable-gpl --enable-version3`). See `licenses/mpv-Copyright.txt`.
- **Corresponding Source:**
  - mpv itself at commit `afd386480c27e8556e9fdef503a9ca82ab754d4f`:
    https://github.com/mpv-player/mpv/commit/afd386480c27e8556e9fdef503a9ca82ab754d4f
    and archive
    https://github.com/mpv-player/mpv/archive/afd386480c27e8556e9fdef503a9ca82ab754d4f.tar.gz
  - Build scripts (shinchiro `mpv-winbuild-cmake`) at tag `20261210` (commit
    `75033c1e5b207aee88d0c44a5839331ba64dfb5d`):
    https://github.com/shinchiro/mpv-winbuild-cmake/tree/20261210
  - Upstream release archive named in the build:
    `mpv-x86_64-20261210-git-afd386480c.7z`
    (https://github.com/shinchiro/mpv-winbuild-cmake/releases/download/20261210/mpv-x86_64-20261210-git-afd386480c.7z;
    SHA-256 `f91b579ecbbf620c7dcd4de100e5a79589fb5ea224e9d2e95c78c792d5eea63a`).
  - Source for the FFmpeg tree and all other libraries statically linked into
    `mpv.exe` as built by those scripts: the pin URLs, patches and build
    options are in the `packages/*.cmake` files at tag `20261210`, and the
    corresponding source archives are those referenced there (including the
    FFmpeg source built by the recipe with `--enable-gpl --enable-version3`).
    The scripts are the authoritative build configuration; if any archive is
    unavailable, the written offer in section 6 covers it.

## 3. FFmpeg (bundled sidecar)

- **Binary:** `resources/ffmpeg/ffmpeg.exe` —
  `ffmpeg version 7.0.2-full_build-www.gyan.dev`, gcc 13.2.0, static,
  configured with `--enable-gpl --enable-version3` (no `--enable-nonfree`);
  142,110,208 bytes; SHA-256
  `D269A313B8893BD72EC3BA4F6FAEA08CD9F26CCDA8385CF40918F08E029A1692`.
- **Licence:** GPL-3.0-or-later for this build. See
  `licenses/FFmpeg-LICENSE.md`, `licenses/FFmpeg-COPYING.GPLv3` and
  https://ffmpeg.org/legal.html.
- **Corresponding Source:**
  - Upstream FFmpeg source at release tag `n7.0.2`:
    https://github.com/FFmpeg/FFmpeg/releases/tag/n7.0.2 (archive:
    https://github.com/FFmpeg/FFmpeg/archive/refs/tags/n7.0.2.tar.gz).
  - Build provenance: gyan.dev FFmpeg builds page,
    https://www.gyan.dev/ffmpeg/builds/ (lists build variants and states that
    its builds are licensed GPLv3).
  - **Exact build scripts and statically linked library sources:** the
    `7.0.2-full_build-www.gyan.dev` executable statically links GPL and other
    libraries (including libx264, libx265, libxvid, libaom, libmp3lame, libass,
    libplacebo, libsvtav1, libvpx, libopus and others). The exact build
    scripts, configure line and source for every statically linked library are
    part of the Corresponding Source for this binary. **They are not yet
    mirrored in this repository.** They must be attached to the release source
    bundle (with the upstream archives and gyan.dev's build recipe/source
    archive) before the first public installer is published; until they are
    published, they are available under the written offer in section 6.
- **Not included:** `ffprobe.exe` is not shipped, and no BtbN/FFmpeg 8.x
  binary is part of Reyna 0.1.20.

## 4. yt-dlp (bundled sidecar)

- **Binary:** `resources/ytdlp/yt-dlp.exe` — version `2026.12.12` on Python
  3.14.11; 23,676,803 bytes; SHA-256
  `4ECF269CF8D492DF9A1E5C8B52658A2B531BB18CB7739045229707FA3D8C76B6`.
- **Licence:** yt-dlp source is Unlicense; the official PyInstaller-bundled
  Windows executable combines GPLv3-or-later code and is distributed under
  GPL-3.0-or-later. Third-party components retain their own licences; the full
  upstream notice at tag `2026.12.12` is reproduced in
  `licenses/yt-dlp-THIRD_PARTY_LICENSES.txt`.
- **Corresponding Source:**
  - yt-dlp source archive for tag `2026.12.12`:
    https://github.com/yt-dlp/yt-dlp/releases/tag/2026.12.12 (source code
    archives attached to the tag; repository at
    https://github.com/yt-dlp/yt-dlp/tree/2026.12.12), including its build
    scripts and PyInstaller spec files.
  - Third-party component sources: as stated at the top of yt-dlp's
    `THIRD_PARTY_LICENSES.txt` (lines 4–6), sources for the bundled third-party
    components are available from their original projects; if you cannot obtain
    them, the yt-dlp maintainers will provide them as required by licence —
    email `maintainers@yt-dlp.org`. Reyna passes that upstream offer through to
    recipients of `yt-dlp.exe`. If the upstream contact is ever unavailable,
    use the written offer in section 6.

## 5. Runtime-downloaded components (not in the installer)

These are fetched by the user's machine directly from upstream servers on
first use. They are not contained in the installer, but for clarity:

- **whisper.cpp b5907** (MIT, Copyright (c) 2023-2026 The ggml authors):
  source at https://github.com/ggml-org/whisper.cpp/tree/b5907; ZIP downloaded
  from https://github.com/ggml-org/whisper.cpp/releases/download/b5907/whisper-bin-x64.zip
  (contains `whisper-cli.exe`, `SDL2.dll` and other binaries; see
  `THIRD-PARTY-NOTICES.md` §3.1 for the notice gaps).
- **Whisper ggml models** `ggml-base.bin` and `ggml-small.bin` (MIT, Copyright
  (c) 2022 OpenAI; model card `license: mit`): model repository
  https://huggingface.co/ggerganov/whisper.cpp; upstream
  https://github.com/openai/whisper. The exact model revision and SHA-256 are
  not yet pinned; if Reyna ever bundles them or pins specific revisions, their
  source/weights will be included in this offer for those files.

## 6. Written offer

For at least three years from the date Reyna 0.1.20 was released (and in any
event until at least **21 December 2029**), **Richard** (Copyright (C) 2026
Richard; full legal name to be confirmed) offers, to any third party, the
**Corresponding Source** for the object code of Reyna 0.1.20 and the GPL-covered
sidecar binaries listed in sections 1–4 above, on a durable medium customarily
used for software interchange, for a price no more than the cost of physically
performing source distribution. This includes the source, build scripts,
configuration flags and the source of any statically linked libraries required
to build, install and run those exact binaries.

To request source under this written offer, open an issue at
<https://github.com/Richmond108/Reyna/issues> with the subject
"Source offer — Reyna 0.1.20" and state which component(s) and delivery
address you need. The same source is offered for free download at the
repository/release URLs listed above; where the exact item is not yet published
online (currently: FFmpeg's exact gyan.dev build scripts and static library
sources), it is available under this written offer.

This offer is made in addition to, and does not limit, your rights under
GPLv3 section 6 or any other licence.

## 7. Validity, changes and release checklist

- **Validity:** The offer for version 0.1.20 is valid until at least 21
  December 2029. Each later release must publish its own version-specific
  offer (or renew this one) covering the exact binaries in that release; do not
  reuse this document for a different version without updating versions,
  hashes and source pointers.
- **What "Corresponding Source" means:** as defined in GPLv3 section 1 — the
  preferred form for making modifications, including scripts to control
  compilation and installation, and for an executable the source of linked
  libraries and the exact build configuration needed to generate and run it.
- **Release checklist before public installer distribution:**
  1. Publish the repository at tag `v0.1.20` (or ensure commit `abc8f44` is
     anonymously reachable).
  2. Attach to the release a source bundle containing: the Reyna source
     archive; mpv source + shinchiro `20261210` scripts + linked-library
     sources; FFmpeg `n7.0.2` source + gyan.dev build scripts/static library
     sources for the exact shipped build; yt-dlp `2026.12.12` source + its
     `THIRD_PARTY_LICENSES.txt`; and copies of `LICENSE`, `LICENSES/`,
     `THIRD-PARTY-NOTICES.md` and this `SOURCE-OFFER.md`.
  3. Include these notice/licence/source files in `tauri.conf.json`
     `bundle.resources` (or NSIS installation) so they are installed with the
     app, and repeat the source URL/offer in the release notes.
  4. Verify every URL above returns the expected file anonymously.
  5. Re-check this document whenever a bundled binary, model or dependency is
     updated; retain old versions/offers for at least three years.
- If the project later stops offering online source, this written offer must
  remain honoured for at least three years from the release date; designate a
  maintainer/contact who can fulfil requests and keep the source archives
  available.

*Original notice: Copyright (C) 2026 Richard (placeholder holder). This
document is provided for compliance and information; it is not legal advice.*
