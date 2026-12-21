# Rust and npm dependency licence summary (Windows build)

**Snapshot:** Reyna `0.1.20`, commit `abc8f443e35a0a505e5790a45465bfd340634a55`
**Inputs:** `app/src-tauri/Cargo.lock` (v3), `app/package.json`,
`app/package-lock.json` (v3)
**Audit date:** 21 December 2026

> **Read this first — scope of this file.** This is a **summary** of the locked
> Windows dependency graph and its licence obligations, not the complete
> generated per-crate notice text. It does not reproduce every crate's
> copyright line, permission notice or Apache `NOTICE` file. Before a public
> release, generate a full notice file from the locked crate sources with pinned
> tools (for example `cargo-about` with
> `--target x86_64-pc-windows-msvc --locked --frozen`, `cargo-deny check
> licenses bans advisories sources`, and
> `license-checker-rseidelsohn --production`) and ship it with the installer.
> That generated file is not yet present in this repository.

## Counts

| Ecosystem | Source | Count | Notes |
|---|---|---|---|
| Rust lockfile | `app/src-tauri/Cargo.lock` | **438 packages** | 1 workspace crate (`reyna`) + **437 crates.io crates** |
| Rust Windows build graph | `cargo tree --locked --offline --target x86_64-pc-windows-msvc` | **277 packages** | **276 third-party crates** + `reyna`; includes build-deps and proc-macros. Excludes ~161 lock entries that only exist for Linux/GTK, macOS, Android, WASM/WASI, Redox or UEFI |
| npm lockfile | `app/package-lock.json` | **12 entries** | root + 2 direct + 10 optional platform CLI binaries |
| npm installed on win32-x64 | `app/node_modules` | **3 packages** | `@tauri-apps/api` 2.13.0 (runtime, shipped), `@tauri-apps/cli` 2.13.1 and `@tauri-apps/cli-win32-x64-msvc` (dev/build only, not shipped) |

**Licence metadata coverage:** every resolved crate and npm package declares a
licence; none was unknown or unlicensed in the audit.

## Licence distribution — Windows graph (277 packages including `reyna`)

| Licence expression (as declared) | Count |
|---|---:|
| MIT OR Apache-2.0 | 136 |
| MIT | 54 |
| Apache-2.0 OR MIT | 31 |
| Unicode-3.0 | 18 |
| **MPL-2.0** | **5** |
| Unlicense OR MIT | 4 |
| MIT/Apache-2.0 (legacy syntax) | 3 |
| BSD-3-Clause | 3 |
| MIT OR Zlib OR Apache-2.0 | 2 |
| Apache-2.0 OR ISC OR MIT | 2 |
| ISC | 2 |
| CC0-1.0 OR MIT-0 OR Apache-2.0 | 2 |
| Apache-2.0 (single) | 2 |
| MIT OR Apache-2.0 OR Zlib | 2 |
| Unlicense/MIT (legacy syntax) | 2 |
| Apache-2.0 AND ISC (`ring`) | 1 |
| (MIT OR Apache-2.0) AND Unicode-3.0 (`unicode-ident`) | 1 |
| BSD-3-Clause AND MIT (`brotli`) | 1 |
| BSD-3-Clause/MIT (`brotli-decompressor`) | 1 |
| Zlib (`foldhash`) | 1 |
| 0BSD OR MIT OR Apache-2.0 (`adler2`) | 1 |
| Apache-2.0 / MIT (legacy syntax, `fnv`) | 1 |
| Apache-2.0 AND MIT (`dpi`) | 1 |
| GPL-3.0-or-later (`reyna`, own work) | 1 |

Lockfile entries **not** in the Windows build graph include
`CDLA-Permissive-2.0` (`webpki-root-certs`), `Apache-2.0 WITH LLVM-exception`
expressions (`target-lexicon`, `rustix`, `linux-raw-sys`, `wasi`, `wasip2`,
`wit-bindgen`), `Zlib` (`zlib-rs`), `ISC` (`libloading`) and `LGPL-2.1-or-later`
as one option of `r-efi`. These must be re-evaluated if cross-platform builds
are ever added.

## Direct dependencies

### Rust (`app/src-tauri/Cargo.toml`)

| Dependency | Locked | Licence | Notes |
|---|---|---|---|
| `tauri` (`=2.13.1`) | 2.13.1 | Apache-2.0 OR MIT | Tauri org; ship MIT + Apache-2.0 texts |
| `tauri-build` (`=2.8.1`) | 2.8.1 | Apache-2.0 OR MIT | build-time only |
| `tauri-plugin-updater` (`2`) | 2.14.1 | Apache-2.0 OR MIT | pulls `reqwest`, `rustls`, `ring`, `zip`, `minisign-verify`, `semver`, `time`, `json-patch`, `base64` |
| `serde` (`1`, derive) | 1.0.230 | MIT OR Apache-2.0 | |
| `serde_json` (`1`) | 1.0.157 | MIT OR Apache-2.0 | |
| `windows-sys` (`0.59`) | 0.59.0 (also 0.61.2, 0.101.0 transitively) | MIT OR Apache-2.0 | other versions 0.45.0/0.52.0 are for other targets |

### npm (`app/package.json`)

| Package | Locked | Licence | Shipped? |
|---|---|---|---|
| `@tauri-apps/api` | 2.13.0 | Apache-2.0 OR MIT | **Yes** — runtime JS, loaded via `withGlobalTauri: true` |
| `@tauri-apps/cli` (+ optional platform binaries) | 2.13.1 | Apache-2.0 OR MIT | No — devDependency / build tool |

## Tauri runtime crates (all Apache-2.0 OR MIT unless noted)

`tauri-runtime-wry 2.14.0`, `tauri-runtime 2.13.1`, `tauri-utils 2.11.1`,
`tauri-codegen 2.8.1`, `tauri-macros 2.8.1`, `tauri-plugin 2.8.1`, `wry 0.58.2`,
`muda 0.22.3`, `window-vibrancy 0.8.1`, `tray-icon 0.27.0`, `tauri-winres 0.3.7`
(MIT).

**Apache-2.0 only (not dual):** `tao 0.38.0`, `sync_wrapper 1.0.3`. Include the
Apache-2.0 text and preserve any `NOTICE` file from the crate distribution.

## Special obligations

### MPL-2.0 — 5 crates (weak, file-level copyleft)

| Crate | Version | Use | Source |
|---|---|---|---|
| `cssparser` | 0.38.0 | runtime (via `tauri-utils`) | https://crates.io/crates/cssparser/0.38.0/source |
| `selectors` | 0.41.0 | runtime (via `tauri-utils`) | https://crates.io/crates/selectors/0.41.0/source |
| `dtoa-short` | 0.3.5 | runtime | https://crates.io/crates/dtoa-short/0.3.5/source |
| `option-ext` | 0.2.0 | runtime (via `dirs` → `dirs-sys`) | https://crates.io/crates/option-ext/0.2.0/source |
| `cssparser-macros` | 0.7.1 | build-time proc-macro only | https://crates.io/crates/cssparser-macros/0.7.1/source |

The crates are unmodified in Reyna. MPL-2.0 requires retaining copyright and
licence notices and making the MPL-covered source available; the crates.io
sources above are the exact corresponding source for these locked versions.
Full licence text: `MPL-2.0.txt`. If any of these crates is ever patched, the
modified files must be made available under MPL-2.0.

### Unicode-3.0 — 18 ICU4X crates + `unicode-ident`

- 18 crates in the ICU4X 2.4.0 family (including `icu_collections`,
  `icu_normalizer`, `icu_properties`, `icu_provider`, `litemap`,
  `potential_utf`, `tinystr`, `writeable`, `yoke*`, `zerofrom*`,
  `zerovec*`) are under **Unicode-3.0**.
- `unicode-ident 1.0.27` is under **(MIT OR Apache-2.0) AND Unicode-3.0** —
  both the MIT/Apache-2.0 notices and Unicode-3.0 apply.
- Full text: `Unicode-3.0.txt`.

### Apache-2.0 AND ISC

- `ring 0.17.14` is licensed **Apache-2.0 AND ISC** (both apply, not a choice).
  Include both texts and `ring`'s copyright notices. Texts: `Apache-2.0.txt`,
  `ISC.txt`.

### Other notice-bearing licences in the Windows tree

- **ISC only:** `rustls-webpki 0.103.17`, `untrusted 0.9.0`.
- **BSD-3-Clause:** `subtle 2.6.1`, `alloc-no-stdlib 3.0.0`, `alloc-stdlib 3.0.0`.
- **BSD-3-Clause AND MIT:** `brotli 9.1.6`; **BSD-3-Clause/MIT:**
  `brotli-decompressor 6.4.2`.
- **Zlib:** `foldhash 0.2.0`.
- **0BSD OR MIT OR Apache-2.0:** `adler2 2.0.1`.
- **CC0-1.0 OR MIT-0 OR Apache-2.0:** `dunce 1.0.5`, `constant_time_eq 0.6.2`.
- **Unlicense OR MIT / Unlicense/MIT:** `winapi-util`, `aho-corasick`, `memchr`,
  `byteorder`, `same-file`, `walkdir`, and others.
- **Triple/dual expressions:** `miniz_oxide` (MIT OR Zlib OR Apache-2.0),
  `raw-window-handle` 0.6.2 and `static_vcruntime` 3.0.0 (MIT OR Apache-2.0 OR
  Zlib), `zip 9.10.0` (MIT), `reqwest 0.13.5` (MIT OR Apache-2.0), `tokio`
  (MIT), `hyper` (MIT), `rustls` 0.23.49 / `hyper-rustls` 0.27.11 /
  `rustls-native-certs` 0.8.5 (Apache-2.0 OR ISC OR MIT).
- **Legacy SPDX `/` syntax** (`MIT/Apache-2.0`, `Apache-2.0/MIT`,
  `Apache-2.0 / MIT`, `Unlicense/MIT`) appears on `fnv`,
  `brotli-decompressor`, `winapi`, `jni`, etc. Normalize `/` to `OR` in notice
  tooling; all mean the same permissive alternatives.

No GPL, AGPL or LGPL third-party crates are in the Windows build graph. The
only GPL-3.0-or-later package in the graph is Reyna's own workspace crate.

## Known lock/metadata issues to fix in notices tooling

- `app/package-lock.json` root metadata is stale (`"name": "mediaplayer",
  "version": "0.1.0"`, while `app/package.json` is `reyna 0.1.20`). Regenerate
  it with `npm install --package-lock-only` for clean tooling output.
- `Cargo.lock` lists names, versions and checksums only — not licence metadata
  or copyright texts. Generate notices from the crate sources (e.g.
  `cargo-about` with cached crates), not from `Cargo.lock` alone.
- See the audit's recommended tool pins: `cargo-about 0.9.3`,
  `cargo-deny 0.22.3`, `license-checker-rseidelsohn 5.0.1`.
