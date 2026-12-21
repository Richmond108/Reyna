# Reyna third-party notices

**Applies to:** Reyna 0.1.20 (Alpha, Windows x64, commit `abc8f443e35a0a505e5790a45465bfd340634a55`)
**Last updated:** 21 December 2026

Reyna is free software licensed under **GPL-3.0-or-later** (see [LICENSE](LICENSE)).
Full licence texts are collected in [licenses/](licenses/README.md). Exact source
pointers and the written offer for Corresponding Source are in
[SOURCE-OFFER.md](SOURCE-OFFER.md).

This file is a factual inventory of the third-party components that Reyna ships
in its installer, downloads at runtime on user request, or incorporates as
libraries/assets. It replaces the stale 42-line stub previously kept at
`app/THIRD-PARTY-NOTICES.md` (that path now contains only a pointer to here).

> **Packaging status:** The repository contains these notices and the `licenses/`
> texts, but the 0.1.20 `tauri.conf.json` `bundle.resources` list still installs
> only the three sidecar executables. Adding `THIRD-PARTY-NOTICES.md`,
> `SOURCE-OFFER.md`, `licenses/` and `LICENSE` to the installer resources is a
> release-packaging task tracked separately.

## Quick inventory

| Component | Version / build | Licence | Where it lives | SHA-256 / size |
|---|---|---|---|---|
| Reyna application | 0.1.20 | GPL-3.0-or-later | `reyna.exe` + NSIS installer | release artifact |
| mpv (sidecar) | `mpv v0.42.0-269-gafd386480`, built 2026-12-10 | GPL-3.0-or-later (effective for this build) | `resources/mpv/mpv.exe` | `96339A3869BDBAEB4DDE87BD38BADA73DFDD7AC36A9B8B3139A27D947E5DC1F0` (123,271,680 B) |
| FFmpeg (sidecar) | `7.0.2-full_build-www.gyan.dev`, gcc 13.2.0 | GPL-3.0-or-later | `resources/ffmpeg/ffmpeg.exe` | `D269A313B8893BD72EC3BA4F6FAEA08CD9F26CCDA8385CF40918F08E029A1692` (142,110,208 B) |
| yt-dlp (sidecar) | `2026.12.12` (Python 3.14.11) | Unlicense (source) / GPL-3.0-or-later (this executable) | `resources/ytdlp/yt-dlp.exe` | `4ECF269CF8D492DF9A1E5C8B52658A2B531BB18CB7739045229707FA3D8C76B6` (23,676,803 B) |
| whisper.cpp (runtime download) | `b5907` (`whisper-bin-x64.zip`) | MIT (+ zlib for `SDL2.dll`; other bundled DLLs not yet audited) | not in installer; `%LOCALAPPDATA%\Reyna\tools\whisper\` | 9,168,428 B ZIP (no hash pinned yet) |
| Whisper ggml models (runtime download) | `ggml-base.bin`, `ggml-small.bin` | MIT (model card + OpenAI Whisper) | not in installer; `%LOCALAPPDATA%\Reyna\tools\whisper\models\` | revision/hash not pinned yet |
| Tauri / plugins / npm API | tauri 2.13.1, tauri-build 2.8.1, tauri-plugin-updater 2.14.1, @tauri-apps/api 2.13.0 | MIT OR Apache-2.0 (API: Apache-2.0 OR MIT) | statically linked / JS in app | n/a |
| Rust crates | 437 locked crates.io crates; 276 third-party crates in the Windows graph | MIT, Apache-2.0, Unicode-3.0, MPL-2.0, ISC, BSD-3-Clause, Zlib, 0BSD, Unlicense, etc. — no GPL/AGPL/LGPL in the Windows graph | compiled into `reyna.exe` | n/a |
| Microsoft Edge WebView2 Runtime | system component | Microsoft proprietary terms | not bundled; Windows / installer bootstrapper | n/a |
| Google Material Icons `settings` | adapted as `i-gear` | Apache-2.0 | `app/src/index.html` inline SVG | n/a |
| Flags | 61 PNG files | Public domain (Wikimedia Commons) | `app/src/flags/*.png` | provenance in `licenses/flags-sources.csv` |

---

## 1. Reyna application

- **Work:** Reyna 0.1.20 (Windows x64 desktop video/audio player).
- **Copyright:** Copyright (C) 2026 Richard *(placeholder holder; full legal name to be confirmed)*.
- **Licence:** GPL-3.0-or-later — full text in [LICENSE](LICENSE) and [licenses/GPL-3.0.txt](licenses/GPL-3.0.txt).
- **Corresponding Source:** https://github.com/Richmond108/Reyna at release tag `v0.1.20` (snapshot commit `abc8f443e35a0a505e5790a45465bfd340634a55`); see [SOURCE-OFFER.md](SOURCE-OFFER.md).
- **No warranty:** Reyna is distributed in the hope that it will be useful, but WITHOUT ANY WARRANTY; see GPLv3 §§15–16.
- **First-party artwork:** logo, app icons and the original parts of the inline icon sprite are original project artwork, © 2026 Richard, GPL-3.0-or-later (see [docs/branding.md](docs/branding.md)).

## 2. Bundled sidecar executables

The three programs below are installed by the installer as **separate executables**
under `resources/`. They are not linked into `reyna.exe`: mpv is launched as a
separate process with `--wid=<HWND>` and a named-pipe IPC server; FFmpeg and
yt-dlp are run as separate command-line processes. Each remains under its own
licence and its own copyright notices.

### 2.1 mpv

- **File:** `resources/mpv/mpv.exe` — 123,271,680 bytes
- **SHA-256:** `96339A3869BDBAEB4DDE87BD38BADA73DFDD7AC36A9B8B3139A27D947E5DC1F0`
- **Version:** `mpv v0.42.0-269-gafd386480`, built 2026-12-10; reports libplacebo `v7.414.0`, FFmpeg `N-129782-ga08586ab6`
- **Build:** shinchiro `mpv-winbuild-cmake` release/tag `20261210` (commit `75033c1e5b207aee88d0c44a5839331ba64dfb5d`), archive `mpv-x86_64-20261210-git-afd386480c.7z` (https://github.com/shinchiro/mpv-winbuild-cmake/releases/download/20261210/mpv-x86_64-20261210-git-afd386480c.7z; archive SHA-256 `f91b579ecbbf620c7dcd4de100e5a79589fb5ea224e9d2e95c78c792d5eea63a`)
- **Copyright:** © mpv/MPlayer/mplayer2 contributors and the authors of libraries linked into this build.
- **Upstream licence note:** mpv as a whole is GPLv2-or-later by default; it is LGPLv2.1-or-later only if built with `-Dgpl=false` without GPL-only files and linked only to libraries that do not change the licence. This shinchiro build does not disable GPL and its FFmpeg is built with `--enable-gpl --enable-version3`, so **this binary is effectively GPL-3.0-or-later**.
- **Notices/texts:** [licenses/mpv-Copyright.txt](licenses/mpv-Copyright.txt), [licenses/GPL-3.0.txt](licenses/GPL-3.0.txt), [licenses/GPL-2.0.txt](licenses/GPL-2.0.txt), [licenses/LGPL-2.1.txt](licenses/LGPL-2.1.txt).
- **Source:** mpv commit `afd386480c27e8556e9fdef503a9ca82ab754d4f`; shinchiro build scripts at tag `20261210` (https://github.com/shinchiro/mpv-winbuild-cmake/tree/20261210); source of FFmpeg and other statically linked libraries as built by those scripts. See [SOURCE-OFFER.md](SOURCE-OFFER.md).

### 2.2 FFmpeg

- **File:** `resources/ffmpeg/ffmpeg.exe` — 142,110,208 bytes
- **SHA-256:** `D269A313B8893BD72EC3BA4F6FAEA08CD9F26CCDA8385CF40918F08E029A1692`
- **Version:** `ffmpeg version 7.0.2-full_build-www.gyan.dev`, built with gcc 13.2.0 (MSYS2 project); static build configured with `--enable-gpl --enable-version3 --enable-static` and GPL/third-party libraries including libx264, libx265, libxvid, libaom, libmp3lame, libass, libplacebo, libsvtav1, libvpx, libopus; no `--enable-nonfree`.
- **Copyright:** Copyright (c) 2000-2024 the FFmpeg developers and the authors of the linked libraries.
- **Licence:** **GPL-3.0-or-later**. FFmpeg upstream is LGPL-2.1-or-later by default; `--enable-gpl` with `--enable-version3` makes this build GPLv3-or-later. gyan.dev states that its builds are licensed as GPLv3. See https://ffmpeg.org/legal.html.
- **Notices/texts:** [licenses/FFmpeg-LICENSE.md](licenses/FFmpeg-LICENSE.md), [licenses/FFmpeg-COPYING.GPLv3](licenses/FFmpeg-COPYING.GPLv3), [licenses/FFmpeg-COPYING.LGPLv2.1](licenses/FFmpeg-COPYING.LGPLv2.1), [licenses/GPL-3.0.txt](licenses/GPL-3.0.txt), [licenses/LGPL-2.1.txt](licenses/LGPL-2.1.txt), [licenses/GPL-2.0.txt](licenses/GPL-2.0.txt).
- **Source:** upstream FFmpeg `n7.0.2` (https://github.com/FFmpeg/FFmpeg/releases/tag/n7.0.2); gyan.dev build information (https://www.gyan.dev/ffmpeg/builds/). The exact build scripts and source of statically linked libraries for this specific gyan.dev build are part of its Corresponding Source and are covered by the written offer in [SOURCE-OFFER.md](SOURCE-OFFER.md); they are not yet mirrored in this repository and must be attached to the release source bundle before public distribution.
- **Not bundled:** `ffprobe.exe` does **not** exist in this repository and is not installed. Earlier notices describing `ffprobe.exe` or a BtbN/FFmpeg 8.1.4 build were stale and have been removed.

### 2.3 yt-dlp

- **File:** `resources/ytdlp/yt-dlp.exe` — 23,676,803 bytes
- **SHA-256:** `4ECF269CF8D492DF9A1E5C8B52658A2B531BB18CB7739045229707FA3D8C76B6`
- **Version:** `2026.12.12` (file version `2026.12.12`, product version `2026.12.12 on Python 3.14.11`)
- **Copyright:** © yt-dlp contributors and the authors of the bundled third-party components (Python, OpenSSL, SQLite, bzip2, libffi, Expat, zlib, Microsoft distributable code components, and others listed upstream).
- **Licence:** yt-dlp's own source is released under the **Unlicense**. The official PyInstaller-bundled Windows executable incorporates GPLv3-or-later licensed code, and yt-dlp's README ("Licensing") states that the combined executable is licensed under **GPL-3.0-or-later**. The bundled third-party components remain under their own licences.
- **Notices/texts:** [licenses/GPL-3.0.txt](licenses/GPL-3.0.txt), [licenses/Unlicense.txt](licenses/Unlicense.txt) (yt-dlp `LICENSE`), [licenses/yt-dlp-THIRD_PARTY_LICENSES.txt](licenses/yt-dlp-THIRD_PARTY_LICENSES.txt) (upstream `THIRD_PARTY_LICENSES.txt` at tag `2026.12.12`).
- **Source:** https://github.com/yt-dlp/yt-dlp/releases/tag/2026.12.12 (source archives for tag `2026.12.12`); build scripts in the yt-dlp repository. Upstream's `THIRD_PARTY_LICENSES.txt` states that sources for bundled third-party components are available from their original projects and, if you cannot obtain them, the yt-dlp maintainers will provide them as required by licence via `maintainers@yt-dlp.org`. See also [SOURCE-OFFER.md](SOURCE-OFFER.md).

### 2.4 Not bundled from `resources/` (on-disk leftovers)

The following files sit on disk under `app/src-tauri/resources/` but are **not** listed in `tauri.conf.json` `bundle.resources` and are **not** installed by the 0.1.20 installer, so they are not covered as bundled components:

- `resources/mpv/mpv.com` (3,584 bytes) — not bundled.
- `resources/mpv/d3dcompiler_43.dll` (4,481,992 bytes) — not bundled; Microsoft DirectX redistributable terms for this file have not been verified.
- `resources/tools/` is an empty directory — no `ffprobe.exe` or `ffmpeg.exe` lives there.
- `resources/mpv/mpv.com`, `resources/mpv/d3dcompiler_43.dll` and `resources/tools/` should be removed from the tree or, if ever added to `bundle.resources`, credited and licensed appropriately.

## 3. Components downloaded at runtime (not in the installer)

These are fetched from third-party servers by Reyna on first use of the relevant
feature. They are not installed by Reyna's installer. The user's machine
downloads them directly from GitHub / Hugging Face.

### 3.1 whisper.cpp `b5907` (speech recognition engine)

- **Downloaded from:** https://github.com/ggml-org/whisper.cpp/releases/download/b5907/whisper-bin-x64.zip
- **Installed to:** `%LOCALAPPDATA%\Reyna\tools\whisper\` (extracted ZIP; archive is deleted after extraction)
- **Archive facts:** 9,168,428 bytes; 41 entries; contains no `LICENSE`, `COPYING`, `README` or notice files. Includes `whisper-cli.exe`, `whisper.dll`, `ggml.dll`, `llama.dll`, `parakeet.dll`, `SDL2.dll` and other executables/DLLs.
- **Licence:** whisper.cpp is **MIT** — Copyright (c) 2023-2026 The ggml authors ([licenses/MIT-whisper.cpp.txt](licenses/MIT-whisper.cpp.txt)); source: https://github.com/ggml-org/whisper.cpp/tree/b5907.
- **SDL2:** `SDL2.dll` is under the **zlib** licence — Copyright (C) 1997-2026 Sam Lantinga ([licenses/SDL2-LICENSE.txt](licenses/SDL2-LICENSE.txt), [licenses/zlib.txt](licenses/zlib.txt)).
- **Other files in the ZIP:** the remaining DLLs/executables may carry additional third-party licences; the upstream ZIP ships no notices and these have not yet been audited. Their own licence notices should be retained once inventoried.
- **Integrity:** downloads currently come from a mutable GitHub release URL and are not hash- or signature-verified by Reyna; SHA-256 pinning/verification is pending.

### 3.2 Whisper ggml models (`ggml-base.bin`, `ggml-small.bin`)

- **Downloaded from:** `https://huggingface.co/ggerganov/whisper.cpp/resolve/main/ggml-base.bin` and `.../ggml-small.bin`
- **Installed to:** `%LOCALAPPDATA%\Reyna\tools\whisper\models\`
- **Sizes:** `ggml-base.bin` ≈ 148 MB on disk (UI states ~141 MB download); `ggml-small.bin` ≈ 488 MB on disk (UI states ~465 MB download).
- **Licence:** **MIT** — the Hugging Face model repository `ggerganov/whisper.cpp` declares `license: mit`; OpenAI Whisper states that its code and model weights are released under the MIT License — Copyright (c) 2022 OpenAI. Texts: [licenses/MIT-OpenAI-Whisper.txt](licenses/MIT-OpenAI-Whisper.txt) and [licenses/MIT-whisper.cpp.txt](licenses/MIT-whisper.cpp.txt); model source: https://huggingface.co/ggerganov/whisper.cpp; upstream: https://github.com/openai/whisper.
- **Integrity/revision:** the download URL follows mutable `resolve/main`; the exact model revision and SHA-256 are not yet pinned or verified by Reyna.

## 4. Framework, Rust crates, npm packages and platform runtime

### 4.1 Tauri and plugins

- **Components in the Windows build:** `tauri 2.13.1`, `tauri-build 2.8.1` (build-time), `tauri-plugin-updater 2.14.1`, plus Tauri workspace crates such as `tauri-utils 2.11.1`, `tauri-runtime 2.13.1`, `tauri-runtime-wry 2.14.0`, `tauri-codegen 2.8.1`, `tauri-macros 2.8.1`, `tauri-plugin 2.8.1`, `wry 0.58.2`, `tao 0.38.0`.
- **Copyright:** Copyright (c) 2017 - Present Tauri Apps Contributors (Tauri `LICENSE-MIT`); Apache-2.0 contributors as stated in the Apache License.
- **Licence:** MIT OR Apache-2.0 (Tauri README: "MIT or MIT/Apache 2.0 where applicable"). `tao` 0.38.0 and `sync_wrapper` 1.0.3 are Apache-2.0 only.
- **npm package shipped:** `@tauri-apps/api 2.13.0` — Apache-2.0 OR MIT (npm registry metadata); loaded at runtime via `withGlobalTauri`. `@tauri-apps/cli 2.13.1` is a development/build tool only and is not shipped in the installer.
- **Texts:** [licenses/MIT-Tauri.txt](licenses/MIT-Tauri.txt), [licenses/Apache-2.0.txt](licenses/Apache-2.0.txt).
- **Do not use the Tauri logo/wordmark:** Tauri's README states its logo is CC-BY-NC-ND; Reyna does not use it.

### 4.2 Rust crates compiled into `reyna.exe`

- **Lock data:** `app/src-tauri/Cargo.lock` contains **438 packages**: 1 workspace crate (`reyna`, Reyna's own GPL-3.0-or-later code) and **437 crates.io crates**. The Windows target graph (`x86_64-pc-windows-msvc`) contains **277 packages** (276 third-party crates + `reyna`), including build dependencies and proc-macros. The remaining ~161 lock entries are for other platforms and are not part of the Windows binary.
- **Licence mix (Windows graph, third-party crates):** predominantly MIT OR Apache-2.0 (136), MIT (54), Apache-2.0 OR MIT (31), Unicode-3.0 (18), MPL-2.0 (5), Unlicense OR MIT (4), legacy MIT/Apache-2.0 (3), BSD-3-Clause (3), plus smaller numbers of Zlib/ISC/0BSD/CC0/MIT-0/Unlicense/Apache-2.0-only expressions. **No GPL, AGPL or LGPL crates are in the Windows build graph.**
- **MPL-2.0 (file-level copyleft):** `cssparser 0.38.0`, `selectors 0.41.0`, `dtoa-short 0.3.5`, `option-ext 0.2.0` (runtime); `cssparser-macros 0.7.1` (build-time). The unmodified source of these crates is available from crates.io / their upstream repositories (e.g. https://crates.io/crates/cssparser/0.38.0/source, https://crates.io/crates/selectors/0.41.0/source, https://crates.io/crates/dtoa-short/0.3.5/source, https://crates.io/crates/option-ext/0.2.0/source, https://crates.io/crates/cssparser-macros/0.7.1/source). Licence: [licenses/MPL-2.0.txt](licenses/MPL-2.0.txt).
- **Unicode-3.0:** 18 ICU4X crates (`icu_*` 2.4.0 family, `litemap`, `potential_utf`, `tinystr`, `writeable`, `yoke*`, `zerofrom*`, `zerovec*`, etc.) and `unicode-ident 1.0.27` (licensed `(MIT OR Apache-2.0) AND Unicode-3.0`). Licence: [licenses/Unicode-3.0.txt](licenses/Unicode-3.0.txt).
- **Apache-2.0 AND ISC:** `ring 0.17.14` — both licences apply; texts: [licenses/Apache-2.0.txt](licenses/Apache-2.0.txt), [licenses/ISC.txt](licenses/ISC.txt).
- **Other notice-bearing licences:** ISC (`rustls-webpki 0.103.17`, `untrusted 0.9.0`, etc.), BSD-3-Clause (`subtle 2.6.1`, `alloc-no-stdlib`, `alloc-stdlib`), BSD-3-Clause AND MIT (`brotli 9.1.6`, `brotli-decompressor 6.4.2`), Zlib (`foldhash 0.2.0`), 0BSD OR MIT OR Apache-2.0 (`adler2 2.0.1`), CC0-1.0 OR MIT-0 OR Apache-2.0 (`dunce 1.0.5`, `constant_time_eq 0.6.2`), Unlicense OR MIT (`winapi-util`, `aho-corasick`, `memchr`, `byteorder`, `same-file`, `walkdir`, etc.). Texts: [licenses/BSD-3-Clause.txt](licenses/BSD-3-Clause.txt), [licenses/ISC.txt](licenses/ISC.txt), [licenses/zlib.txt](licenses/zlib.txt), [licenses/Unlicense.txt](licenses/Unlicense.txt).
- **Summary of notices:** [licenses/Rust-npm-summary.md](licenses/Rust-npm-summary.md) records the locked dependency inventory and obligations. **It is a summary, not the complete per-crate copyright/notice text.** A full machine-generated notice file (for example from `cargo-about --target x86_64-pc-windows-msvc --locked` and `license-checker-rseidelsohn --production`) must be generated from the locked crate sources and shipped before public release; that generated file is not yet present in this repository.
- **Known lockfile issue:** `app/package-lock.json` root metadata still says `"name": "mediaplayer", "version": "0.1.0"` while `app/package.json` is `reyna 0.1.20`; it should be regenerated. Licence metadata of the installed packages is unaffected.

### 4.3 Microsoft Edge WebView2 Runtime

- **What it is:** Microsoft's proprietary browser runtime used to render Reyna's UI. It is a Windows system component (included with Windows 10/11 updated systems, or installed/updated by Microsoft), **not bundled** in Reyna's installer.
- **Installer behaviour:** `tauri.conf.json` uses `webviewInstallMode: { type: "downloadBootstrapper", silent: true }`; if WebView2 is missing, the installer may download and run Microsoft's bootstrapper from Microsoft.
- **Terms:** Microsoft's WebView2 Runtime licence (https://developer.microsoft.com/microsoft-edge/api/eula/webview2) and Microsoft Privacy Statement (https://privacy.microsoft.com/en-us/privacystatement). Microsoft may update or diagnose WebView2 under its own terms; Reyna's GPL licence does not cover WebView2.

## 5. Visual assets, fonts and icons

### 5.1 Inline SVG icon sprite (`app/src/index.html`)

- **68 inline `<symbol>` definitions** are in the sprite.
- **`i-gear` (Settings):** adapted from **Google Material Icons `baseline-settings`** (ic set), Copyright Google LLC, licensed under the **Apache License 2.0** — see [licenses/Apache-2.0.txt](licenses/Apache-2.0.txt) and the notice/modification statement in [licenses/Material-Icons-NOTICE.txt](licenses/Material-Icons-NOTICE.txt). **Modification:** the Material `settings` path was shortened/re-encoded and the inner hub circle was converted to arcs and re-expressed; it is not the verbatim Material path. The adapted symbol is distributed as part of Reyna under GPL-3.0-or-later.
- **The other 67 symbols:** 64 appear to be original project artwork, © 2026 Richard, GPL-3.0-or-later. `i-min`, `i-close` and `i-code` are trivial geometric shapes (a horizontal line, a cross, two chevrons) that also occur in common icon sets; no attribution is required for these shapes and they are treated as original/generic.
- **Stale credits removed:** **Phosphor Icons** is not used — no Phosphor geometry was found in the sprite, and no Phosphor files are bundled. **Inter** is not bundled or referenced by the app's CSS (system fonts only); see §5.3 and §5.4. The in-app Licences dialog in 0.1.20 still contains rows for Inter and Phosphor; those rows should be removed when the app UI is next updated, and `i-gear` should be credited as above.

### 5.2 App icon, logo and wordmark

- **Files:** `app/src-tauri/icons/` contains 52 icon files (Windows ico/png plus generated Android/iOS sets); the Windows build uses `icons/32x32.png`, `icons/128x128.png`, `icons/128x128@2x.png`, `icons/icon.ico`.
- **Provenance:** original project artwork — a gradient rounded-square with a black rounded play mark, generated locally from a project PNG generator and `npx tauri icon`; no stock, third-party or Riot Games artwork was found. Copyright (C) 2026 Richard; GPL-3.0-or-later. See [docs/branding.md](docs/branding.md).

### 5.3 Flags (`app/src/flags/`, 61 PNG files)

- **Source:** Wikimedia Commons flag SVG thumbnails, resized/optimised locally. All 61 corresponding Commons file pages were queried on 2026-12-21 and marked **Public domain** with `AttributionRequired = false`; no copyright attribution is required.
- **Provenance manifest:** [licenses/flags-sources.csv](licenses/flags-sources.csv) lists each local file, dimensions, Commons file name, Commons URL, licence ("Public domain"), retrieval date and notes.
- **Notes:** `eg.png`, `ir.png` and `np.png` are bundled but currently unused; `ar.png` is the Arab Revolt flag, `be.png` is the 1918/1991–1995 white-red-white Belarusian flag, and `fa-lion.png` is the historical Lion and Sun flag used for Persian `fa`. These are content choices, not defects; national flag/emblem usage laws may apply separately from copyright.
- **Other flags in docs:** `docs/designs/src/flags/` contains 58 copies with the same public-domain provenance; they are documentation assets, not part of the installer.

### 5.4 Fonts

- **No font files are bundled.** There are zero `.woff`, `.woff2`, `.ttf`, `.otf`, `.eot`, `.ttc` or `.otc` files in `app/src`, and zero `@font-face` rules. The CSS references installed Windows fonts by family name only: `Segoe UI Variable Text`, `Segoe UI Variable Display`, `Segoe UI`, `Cascadia Mono`, `Consolas`. No font licence is needed to reference installed system fonts, and Segoe/Cascadia font files must not be copied into the installer without separate licensing.
- **Inter and Phosphor:** not bundled and not used by the app. They are **documentation-only** matters described in §5.5; no app licence row is required for them.

### 5.5 Documentation-only assets (`docs/designs/**`, not in installer)

These files are not included in the Reyna installer. They are published with the repository if `docs/` is made public:

- **Inter Bold outlines** in `docs/designs/src/glyph-skip-back.svg` and `glyph-skip-forward.svg` (outlined "10" numerals). Copyright (c) 2016 The Inter Project Authors (https://github.com/rsms/inter), licensed under the **SIL Open Font License 1.1** — full text in [licenses/Inter-OFL-1.1.txt](licenses/Inter-OFL-1.1.txt).
- **Feather-style settings gear** in the HTML prototypes under `docs/designs/src/` (for example `settings3-licences.html`, `theme-ion-prism.html`). Feather Icons, Copyright (c) 2013-2023 Cole Bemis, licensed under the **MIT License** — full text in [licenses/Feather-MIT.txt](licenses/Feather-MIT.txt).
- **Research captures:** `docs/research/` contains third-party reference material, including 18 Netflix UI screenshots under `docs/research/ui-design/shots/netflix/`. These are research references, not app assets and not project artwork; their rights have not been verified for public redistribution. Review, obtain permission, or remove/exclude them before making the repository public. Old "PlayAria" design studies in `docs/designs` are historical explorations, not current branding.

## 6. Codec patents and trademarks

GPL and other copyright licences do not grant patent licences for codecs. mpv and FFmpeg can decode/encode formats such as H.264/AVC, HEVC/H.265 and AAC; patent pools (for example Via LA) license such codecs separately, with different terms for commercial products. This notice makes no claim of patent clearance or "patent-free" status. Third-party names and marks (YouTube, Google, OpenAI, FFmpeg, mpv, yt-dlp, Hugging Face, Tauri, Microsoft, etc.) belong to their respective owners; Reyna is not affiliated with or endorsed by them.

## 7. Full licence texts and source

- All licence texts and provenance files: [licenses/README.md](licenses/README.md).
- Written offer and exact Corresponding Source pointers: [SOURCE-OFFER.md](SOURCE-OFFER.md).
- Privacy and terms: [docs/PRIVACY.md](docs/PRIVACY.md), [docs/TERMS.md](docs/TERMS.md).
- Branding/authorship: [docs/branding.md](docs/branding.md).

*This notice is provided for compliance and information; it is not legal advice.*
