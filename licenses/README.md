# Licence texts and provenance files

This directory contains the full verbatim licence texts referenced by
[THIRD-PARTY-NOTICES.md](../THIRD-PARTY-NOTICES.md) and
[SOURCE-OFFER.md](../SOURCE-OFFER.md). All files were retrieved on
**21 December 2026** unless noted otherwise.

The canonical GPLv3 text for Reyna is the root [LICENSE](../LICENSE), fetched
byte-for-byte from https://www.gnu.org/licenses/gpl-3.0.txt. `GPL-3.0.txt` in
this directory is an identical copy for installer packaging.

## Index

| File | What it is | Source / upstream | Notes |
|---|---|---|---|
| `GPL-3.0.txt` | GNU General Public License, Version 3, 29 June 2007 | https://www.gnu.org/licenses/gpl-3.0.txt | Identical to root `LICENSE` (35,149 bytes) |
| `GPL-2.0.txt` | GNU General Public License, Version 2, June 1991 | FFmpeg `COPYING.GPLv2` at tag `n7.0.2` (https://raw.githubusercontent.com/FFmpeg/FFmpeg/n7.0.2/COPYING.GPLv2) | gnu.org's old-licenses copy could not be reached from the build environment; this is the verbatim GNU GPLv2 text as distributed by FFmpeg |
| `LGPL-2.1.txt` | GNU Lesser General Public License, Version 2.1, February 1999 | FFmpeg `COPYING.LGPLv2.1` at tag `n7.0.2` (https://raw.githubusercontent.com/FFmpeg/FFmpeg/n7.0.2/COPYING.LGPLv2.1) | Also present as `FFmpeg-COPYING.LGPLv2.1` |
| `mpv-Copyright.txt` | mpv's copyright and licence explanation | mpv commit `afd386480c27e8556e9fdef503a9ca82ab754d4f` (`Copyright`) | Explains GPLv2+ default vs LGPLv2.1+ with `-Dgpl=false` |
| `FFmpeg-LICENSE.md` | FFmpeg's licence overview and legal notes | FFmpeg tag `n7.0.2` (`LICENSE.md`) | Upstream is LGPLv2.1+ by default; `--enable-gpl` and `--enable-version3` make this build GPLv3+ |
| `FFmpeg-COPYING.GPLv3` | GNU GPLv3 as distributed by FFmpeg | FFmpeg tag `n7.0.2` (`COPYING.GPLv3`) | FFmpeg's copy, 35,147 bytes; root `LICENSE`/`GPL-3.0.txt` from gnu.org is authoritative for Reyna |
| `FFmpeg-COPYING.LGPLv2.1` | GNU LGPLv2.1 as distributed by FFmpeg | FFmpeg tag `n7.0.2` (`COPYING.LGPLv2.1`) | Same text as `LGPL-2.1.txt` |
| `Unlicense.txt` | The Unlicense (yt-dlp's own source licence) | yt-dlp tag `2026.12.12` (`LICENSE`) | https://github.com/yt-dlp/yt-dlp/blob/2026.12.12/LICENSE |
| `yt-dlp-THIRD_PARTY_LICENSES.txt` | yt-dlp third-party notices for the PyInstaller executable | yt-dlp tag `2026.12.12` (`THIRD_PARTY_LICENSES.txt`) | Includes the upstream offer: third-party sources from original projects, or `maintainers@yt-dlp.org` if unavailable |
| `MIT-whisper.cpp.txt` | MIT licence for whisper.cpp | whisper.cpp tag `b5907` (`LICENSE`) | Copyright (c) 2023-2026 The ggml authors |
| `MIT-OpenAI-Whisper.txt` | MIT licence for OpenAI Whisper code and model weights | https://github.com/openai/whisper (`LICENSE`, `main` as of 2026-12-21) | Copyright (c) 2022 OpenAI; referenced by the ggml model card (`license: mit`) |
| `SDL2-LICENSE.txt` | zlib-style licence for SDL2 (`SDL2.dll` in whisper zip) | https://github.com/libsdl-org/SDL (`LICENSE.txt`, `main` as of 2026-12-21) | Copyright (C) 1997-2026 Sam Lantinga |
| `Apache-2.0.txt` | Apache License, Version 2.0 | https://www.apache.org/licenses/LICENSE-2.0.txt | Used by Tauri crates, Material Icons (`i-gear`), `ring 0.17.14` |
| `MIT-Tauri.txt` | MIT licence for Tauri | tauri tag `tauri-v2.13.1` (`LICENSE-MIT`) | Copyright (c) 2017 - Present Tauri Apps Contributors |
| `MPL-2.0.txt` | Mozilla Public License, Version 2.0 | https://www.mozilla.org/media/MPL/2.0/index.txt | For `cssparser`, `selectors`, `dtoa-short`, `option-ext`, `cssparser-macros` |
| `Unicode-3.0.txt` | Unicode License V3 | https://www.unicode.org/license.txt | For ICU4X crates and `unicode-ident` |
| `BSD-3-Clause.txt` | BSD 3-Clause template | SPDX license-list-data `text/BSD-3-Clause.txt` | Contains SPDX's `<year> <owner>` placeholders; actual copyright holders are listed in crate sources/generated notices |
| `ISC.txt` | ISC template | SPDX license-list-data `text/ISC.txt` | Contains SPDX's `<year> <owner>` placeholders; actual copyright holders are listed in crate sources/generated notices |
| `zlib.txt` | zlib licence | https://github.com/madler/zlib (`LICENSE`, `develop`) | Also see `SDL2-LICENSE.txt` |
| `Inter-OFL-1.1.txt` | SIL Open Font License 1.1 with Inter copyright line | https://github.com/rsms/inter (`LICENSE.txt`, `master`) | **Docs-only**: Inter Bold outlines in `docs/designs/src/glyph-skip-back.svg` and `glyph-skip-forward.svg`; not bundled in the app |
| `Feather-MIT.txt` | MIT licence for Feather Icons | https://github.com/feathericons/feather (`LICENSE`, `master`) | **Docs-only**: Feather-style gear in `docs/designs/src/*.html` prototypes; not bundled in the app |
| `Material-Icons-NOTICE.txt` | Notice and modification statement for Material Icons `settings` (`i-gear`) | Project-authored notice; Material Icons repo: https://github.com/google/material-design-icons | Must accompany `Apache-2.0.txt` |
| `Rust-npm-summary.md` | Summary of the locked Rust/npm dependency licences and obligations | Generated from the audit of `Cargo.lock`/`package-lock.json` | **Summary only**, not the full per-crate notice text; see the caveat in the file |
| `flags-sources.csv` | 61-row provenance manifest for `app/src/flags/*.png` | Wikimedia Commons queries, 2026-12-21 | All listed as Public domain, `attribution_required=false`; provenance only, not a mandatory licence |

## Notes and gaps (marked, not invented)

- **Per-crate copyright notices:** The full copyright lines and `NOTICE` text for
  the 276 third-party crates in the Windows graph have not been reproduced in
  this directory. `Rust-npm-summary.md` records the licence distribution and the
  special obligations (MPL-2.0, Unicode-3.0, `ring`, Apache-2.0-only crates,
  etc.). Before public release, generate the complete notice file with pinned
  tools (`cargo-about`, `cargo-deny`, `license-checker-rseidelsohn`) as described
  in the audit and ship it with the app.
- **BSD/ISC templates:** the SPDX files include `<year> <owner>` placeholders
  because those licences require each copyright holder's own line. The actual
  holder lines come from the crate distributions, not from these templates.
- **Whisper ZIP libraries:** the whisper.cpp `b5907` ZIP ships no licence files.
  Only `SDL2.dll` has been identified here (zlib). The remaining bundled
  DLLs/executables still need a component inventory before their notices can be
  included.
- **Exact FFmpeg build source:** the exact build scripts and statically linked
  library sources for `ffmpeg 7.0.2-full_build-www.gyan.dev` are not yet mirrored
  in this repository; see [SOURCE-OFFER.md](../SOURCE-OFFER.md).
- **Installer packaging:** `tauri.conf.json` does not yet include `licenses/`,
  `THIRD-PARTY-NOTICES.md`, `SOURCE-OFFER.md` or `LICENSE` in `bundle.resources`.
  That config change is tracked separately and must be done before a public
  installer release.

## How to use these files

Each component in [THIRD-PARTY-NOTICES.md](../THIRD-PARTY-NOTICES.md) names the
files above that apply to it. In-app "View licence" screens should render these
verbatim English texts (not paraphrases or machine translations); labels may be
translated, but legal texts should remain unmodified English.
