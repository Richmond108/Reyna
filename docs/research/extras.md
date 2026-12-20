# Extra tools: feasibility, binaries, licenses and cost

Research date: **19 December 2026**. Scope: five extra tools for the desktop video player (lossless trim/cut, compress with quality/FPS presets, extract audio to MP3, play YouTube URLs inside the player, transcribe with whisper.cpp), plus what "Medal" means in this context.

All sizes are download/archive sizes unless marked "on disk" or "unpacked". MiB = 1,048,576 bytes. Versions and sizes change; every figure below comes from the linked official release page or asset metadata as of the research date. Effort estimates are rough planning numbers for one experienced developer, including UI, job execution, error handling and basic testing, but excluding graphic design, localization, installer/updater work, legal review and exhaustive codec QA. This is not legal advice.

---

## 1. Executive summary

| Feature | Verdict | External binaries needed | Added download size | License position | Rough effort | Main risk |
|---|---|---|---|---|---|---|
| Lossless trim / cut | **Go** | ffmpeg, ffprobe (shared) | **+0** (uses shared FFmpeg) | FFmpeg build GPLv3; comply with GPL for the binary | 2–4 dev-days | Cuts are keyframe-bound, not frame-exact; container/audio sync edge cases |
| Compress with quality/FPS presets | **Go** (software first; hardware optional) | ffmpeg (shared) | **+0** for H.264/HEVC/MP3 and hardware encoders; full FFmpeg adds 37.0 MiB if software AV1 is wanted | FFmpeg build GPLv3; x264/x265 GPLv2+; hardware encoders via GPU driver | 4–7 dev-days | Long-running CPU/GPU jobs; hardware encoder differs by GPU/driver; re-encode can enlarge a file |
| Extract audio to MP3 | **Go** | ffmpeg (shared), libmp3lame already compiled in | **+0** | LAME LGPL; FFmpeg build GPLv3 | 0.5–1.5 dev-days | None significant; MP3 is a lossy transcode |
| Play YouTube URLs inside the player | **Conditional go** — only if playback core is mpv/libmpv; best as optional, auto-updated module | mpv/libmpv (if not already the player engine), yt-dlp.exe, a JavaScript runtime; ffmpeg shared | **+62.1 MiB** with Node (yt-dlp + Node); **+23.1 MiB** with QuickJS; **+33.0 MiB** if mpv is not already included | mpv GPLv2+; yt-dlp.exe GPLv3+ (bundled PyInstaller); Node MIT | 5–10 dev-days for v1 + **continuous maintenance** | YouTube changes frequently; ToS/legal exposure; ads cannot be guaranteed absent; JS runtime and PO-token requirements |
| Transcription (whisper.cpp) | **Go as optional on-demand download** | whisper-cli + DLLs, a Whisper model; ffmpeg shared | **+8.7 MiB** binary; **+141–1,549 MiB** per model, downloaded separately | whisper.cpp MIT; OpenAI Whisper weights MIT | 4–7 dev-days | Large downloads; slow on CPU; GPU acceleration on Windows is mostly NVIDIA CUDA and huge |
| Medal | **Not a dependency** | None | **0** | Proprietary/commercial service | 0 | Different product category (game clipping app), not an embeddable library |

**Bottom line**

- One shared **FFmpeg release essentials** bundle (`ffmpeg.exe` + `ffprobe.exe`, skip `ffplay.exe`) powers trim, compress, MP3 extraction and transcription audio preparation. It costs **35.0 MiB** compressed and **210.8 MiB** on disk for those two executables (FFmpeg 9.1, gyan.dev, 20 Nov 2026).
- **MP3 extraction, lossless trim and software compression are low-risk, high-feasibility features.** They need no new binary beyond that shared FFmpeg bundle.
- **Transcription is technically solid but should be an optional pack.** The binary is small (8.7 MiB archive); models are 141 MiB to 1.5 GiB and should be downloaded on first use, never all shipped in the installer.
- **YouTube playback is the only genuinely fragile feature.** It is straightforward if the player is built on mpv/libmpv; it is not practical with a plain HTML5 `<video>` or native non-mpv engine. It also carries the only real legal/ToS exposure and never stops needing maintenance.
- **Total rough build effort: 16–30 dev-days** for all five features (excluding ongoing YouTube upkeep). Direct license fees for the open-source tools are **$0**; the real costs are installer size, model downloads, GPL compliance and maintenance.

---

## 2. Shared foundation: FFmpeg on Windows

Every feature except standalone Medal and YouTube metadata resolution depends on FFmpeg. Bundling one known-good Windows build is the single most important cost decision.

### Recommended build

| Item | Details |
|---|---|
| Source | [gyan.dev FFmpeg builds](https://www.gyan.dev/ffmpeg/builds/), release **9.1** (20 Nov 2026; build page updated 17 Dec 2026) |
| Files to ship | `ffmpeg.exe` and `ffprobe.exe` only. Do not ship `ffplay.exe` (106.9 MiB unpacked, unused) or the docs/extra files. |
| Release essentials | `ffmpeg-release-essentials.7z` = **35.0 MiB** (ZIP = 113.9 MiB). Unpacked: `ffmpeg.exe` 105.5 MiB + `ffprobe.exe` 105.3 MiB = **210.8 MiB on disk**. |
| Release full | `ffmpeg-release-full.7z` = **72.0 MiB**. Unpacked: `ffmpeg.exe` 220.4 MiB + `ffprobe.exe` 220.2 MiB = **440.6 MiB on disk**. Shared build archive = 59.8 MiB. |
| What essentials already contains | `libx264`, `libx265`, `libmp3lame`, NVENC/NVDEC, Intel QSV via libvpl, AMD AMF, Media Foundation, and all internal components. Enough for lossless cut, H.264/HEVC compression, hardware H.264/HEVC/AV1 encoding and MP3 extraction. |
| What full adds that matters | `libsvtav1` (software AV1 encoder) and many niche libraries. Choose full only if software AV1 compression or other full-only codecs are required. |
| Platform | Windows 10 or later, 64-bit static executables. gyan says Windows 7/8 may work with UCRT installed, but Windows 10+ should be the supported baseline. |
| Alternative | [BtbN/FFmpeg-Builds](https://github.com/BtbN/FFmpeg-Builds): daily master/release ZIPs, `gpl` and `lgpl` variants, Windows 10 22H2 minimum officially supported. The `lgpl` variant omits GPL-only libraries, **most importantly libx264 and libx265**. |
| Integrity | gyan publishes `.sha256` and `.ver` files for every archive. Pin the exact version in the build pipeline and verify the hash. |

Sources: [gyan.dev build page and library lists](https://www.gyan.dev/ffmpeg/builds/), [BtbN README](https://github.com/BtbN/FFmpeg-Builds), asset sizes and 7-Zip listings from the 9.1 release archives.

### License and compliance cost

- [FFmpeg's own legal page](https://ffmpeg.org/legal.html) states the core is LGPL 2.1-or-later, but optional GPL parts make the whole build GPL. The gyan builds are **GPLv3**; BtbN's `lgpl` builds avoid GPL-only parts.
- Shipping a GPLv3 `ffmpeg.exe` as a separate executable is the usual way desktop apps use it, but the FFmpeg binary itself remains GPLv3: include the license, provide the corresponding source (or a valid written offer), and do not claim ownership of FFmpeg. Whether the player can remain proprietary when invoking FFmpeg as a separate process is a legal question; if the app links FFmpeg libraries instead, the LGPL/GPL obligations are stricter. Get advice before commercial closed-source distribution.
- If the product must avoid GPL binaries, the BtbN `lgpl` build is the path, but it has **no libx264/libx265**; compression would rely on hardware encoders, other LGPL-compatible encoders, or a commercial codec license.
- Codec patent licensing is separate from copyright licenses: x265's documentation explicitly says its GPL/commercial license does not cover patents and points to HEVC licensing programs. H.264/HEVC patent questions are a commercial-distribution cost, not a personal-use blocker. This is not legal advice.
- **Do not copy LosslessCut code into the player.** LosslessCut is GPL-2.0. Re-implementing the workflow and calling FFmpeg is fine; copying its source would impose GPL-2.0 on the combined app.

### Reliability

FFmpeg is mature and widely deployed; file-processing reliability is high. The weak points are predictable: hardware encoder initialization depends on GPU and driver; malformed source files can produce odd remux/copy results; and FFmpeg's progress is on stderr, so the app should consume its machine-readable progress output rather than scrape human logs.

---

## 3. Lossless trim and cut

### How it works

Lossless cutting is **stream copy / remux**, not editing pixels: FFmpeg copies compressed packets into a new container (`-c copy`). It is very fast (seconds for multi-gigabyte files) and keeps original quality, but it cannot invent a new starting picture.

- A video's first displayed frame after a cut must be a **keyframe** (I-frame), because later frames depend on it. [FFmpeg's documentation](https://ffmpeg.org/ffmpeg.html) explains that input seeking (`-ss` before `-i`) jumps to the closest seek point before the requested time; with stream copy, the extra segment between that point and the requested time is **preserved**, not decoded and discarded. With transcoding, `-accurate_seek` can decode and discard it; stream copy cannot.
- In practice, the exported file starts at the nearest keyframe **before** the chosen in-point — from a fraction of a second to several seconds early, depending on the source's keyframe interval. [LosslessCut's documentation](https://losslesscut.app/docs/features) states this explicitly: "Lossless cuts can only start at a keyframe, so a cut starts at the keyframe before your cut point, a fraction of a second up to several seconds earlier depending on the encoding."
- End points, audio packet boundaries, timestamp continuity, container/codec compatibility, data tracks (GoPro telemetry, timecode tracks) and MP4/MOV codec tags can all need special handling. LosslessCut's [known issues page](https://losslesscut.app/docs/troubleshooting) is a good catalogue of real-world edge cases.

### The LosslessCut approach (reference, not a dependency)

[LosslessCut](https://github.com/mifi/lossless-cut) is an Electron GUI around FFmpeg, licensed **GPL-2.0** (Windows x64 7z is 144.7 MiB, for reference only — do not bundle it). Its relevant behaviour:

- Shows keyframes on the timeline and lets the user jump between them, so the cut is snapped deliberately rather than by surprise.
- Default *Keyframe cut* mode places `-ss` before the input; *Normal cut* places `-ss` after the input. LosslessCut warns that results vary by file and recommends trying both, or shifting start points a few frames.
- **Smart cut** is explicitly experimental: it re-encodes only the part from the cut point to the next keyframe. It "does not work for all files" and is not a foundation for a v1 feature.
- Supports segments, lossless merge of compatible files, remuxing containers, track selection and an FFmpeg command log. None of that requires embedding LosslessCut itself.

### Feasibility and cost

**Feasibility: High.** External binaries: the shared `ffmpeg.exe` and `ffprobe.exe` (ffprobe enumerates keyframes). Added size: **0**.

- **Effort: 2–4 dev-days** for a solid v1.
- **Recommended v1 scope:** one range (in/out) per file, keyframe markers on the scrub bar, snap the start to the nearest previous keyframe, show the *actual* output range before export, stream-copy all selected tracks, default to a safe container (MKV or MP4 if compatible), and keep the original untouched. Multiple segments/merge and custom output naming can come later.
- **Do not promise frame-exact cuts.** Label the tool "lossless (keyframe) cut" and explain that frame accuracy requires re-encoding, which belongs to the compression feature as a later "precise cut" option.
- **Reliability:** high for typical H.264/HEVC MP4/MOV/MKV camera and screen recordings; medium for unusual tracks, TS/MTS, VP9, or files with sparse keyframes. Test a corpus that includes phone video, OBS recordings, MP4 and MKV, long-GOP files and files with multiple audio/subtitle tracks.
- **Runtime cost:** negligible CPU; dominated by disk read/write. Export duration scales with file size, not duration. Progress can be derived from FFmpeg's progress output. Write to a temporary file first and rename on success to avoid leaving broken outputs.

Sources: [FFmpeg CLI docs, `-ss`](https://ffmpeg.org/ffmpeg.html), [LosslessCut features](https://losslesscut.app/docs/features), [LosslessCut troubleshooting](https://losslesscut.app/docs/troubleshooting), [LosslessCut repository](https://github.com/mifi/lossless-cut).

---

## 4. Compress video with quality and FPS presets

### What the feature needs to do

Re-encode the selected video with a quality preset (for example High / Balanced / Small) and an FPS choice (Keep original / 60 / 30 / 24), writing an MP4 that is smaller or more compatible. This is the only feature that is expected to be slow: software encoding can take minutes to hours and saturate the CPU.

### Encoder options

All rows below are already compiled into the recommended **gyan release essentials** build unless noted. "Hardware" means speed comes from the GPU's fixed-function encoder, not that the file is free or necessarily smaller.

| Encoder | Codec | Runs on | Availability in FFmpeg 9.1 builds | License / distribution | Practical trade-off |
|---|---|---|---|---|---|
| `libx264` | H.264/AVC | CPU (software) | Essentials and full | x264 is GPLv2-or-later, with a commercial option from VideoLAN; GPL inside gyan's GPLv3 build | **Default choice.** Best compatibility (Windows, browsers, TVs, phones), mature CRF quality control. Slower than hardware. |
| `libx265` | HEVC/H.265 | CPU (software) | Essentials and full | x265 is GPLv2-or-later with a commercial option from MulticoreWare; patents are separate | Generally smaller than H.264 at similar quality, but slower and less universally playable; HEVC patent licensing matters for commercial distribution. |
| `libsvtav1` | AV1 | CPU (software) | **Full build only** | BSD-3-Clause Clear + Alliance for Open Media Patent License 1.0; bundled in gyan's GPLv3 build | Best modern compression, but slow on CPU and playback on older Windows machines is not guaranteed. Defer. |
| `h264_nvenc`, `hevc_nvenc`, `av1_nvenc` | H.264, HEVC, AV1 | NVIDIA GPU (NVENC) | Essentials and full (compiled in; runtime needs GPU + driver) | FFmpeg wrapper in GPLv3 build; uses installed NVIDIA driver; current nv-codec-headers target Video Codec SDK 13.1.15 | Very fast, low CPU use, good for "fast mode"; compression efficiency is generally below slow software x264/x265 at the same visual quality. AV1 encode starts at Ada / RTX 40-series in NVIDIA's consumer table. Current headers list Windows driver **610.0+**. |
| `h264_qsv`, `hevc_qsv`, `av1_qsv` | H.264, HEVC, AV1 | Intel iGPU / Arc GPU (Quick Sync) | Essentials and full via libvpl | libvpl (Intel VPL dispatcher) is MIT; runtime comes from the installed Intel graphics driver | Same speed-versus-efficiency trade-off. Supported on Intel graphics only (11th Gen Core / Iris Xe / Arc with the current runtime; older 5th–11th Gen via legacy Media SDK path). AV1 encode needs Arc / newer Intel graphics. |
| `h264_amf`, `hevc_amf`, `av1_amf` | H.264, HEVC, AV1 | AMD GPU (AMF) | Essentials and full (compiled in; runtime needs AMD driver) | FFmpeg wrapper in GPLv3 build; uses installed AMD driver | The AMD equivalent of NVENC/QSV. Same caveats; include only if AMD testing is available. |

Sources: [FFmpeg codec documentation (libx264, libx265, libsvtav1, NVENC, QSV, libmp3lame sections)](https://ffmpeg.org/ffmpeg-codecs.html), [gyan.dev library list](https://www.gyan.dev/ffmpeg/builds/), [x264 license page](https://www.videolan.org/developers/x264.html), [x265 introduction and legal notices](https://x265.readthedocs.io/en/master/introduction.html), [SVT-AV1](https://github.com/AOMediaCodec/SVT-AV1), [NVIDIA Video Encode/Decode Support Matrix](https://developer.nvidia.com/video-encode-and-decode-support-matrix), [nv-codec-headers README](https://github.com/FFmpeg/nv-codec-headers), [Intel libvpl](https://github.com/intel/libvpl), [Intel VPL overview](https://www.intel.com/content/www/us/en/developer/tools/vpl/overview.html), [Intel Arc codec support](https://www.intel.com/content/www/us/en/support/articles/000098345/graphics.html).

### Recommended presets and product rules

- **Quality presets** should map to encoder-specific knobs, not be exposed as raw numbers to casual users: for example *High* (visually near-transparent, larger), *Balanced* (good for sharing), *Small* (smallest, visible trade-offs). With libx264, CRF is the natural constant-quality control; typical starting points are around CRF 18 (high), 23 (balanced) and 28 (small), with the encoder preset left around `medium` or `fast`. With libx265, use higher CRF numbers (typically roughly 24–30) and expect slower encodes.
- **FPS presets** (Keep original, 60, 30, 24) are straightforward to offer, but dropping FPS is not a reliable way to hit a file-size target. Under constant-quality encoding, frame rate mainly changes motion smoothness and only modestly changes size. Real size reduction comes from the quality value, plus optionally resolution and audio bitrate. A "target size" mode needs two-pass or bitrate-constrained encoding and should be a later feature.
- **Audio:** keep source audio if it is already compatible (for example AAC in MP4); otherwise transcode to AAC at a sensible bitrate. Give the user a visible estimated/actual result (source size vs output size) and warn that re-encoding an already compressed video can produce a larger file at high quality.
- **Presets should include container/codec compatibility warnings:** H.264 + AAC in MP4 is the safe default. HEVC and AV1 should not be defaults.
- **HDR/10-bit sources** are a trap for naive 8-bit H.264 conversion: colors can look washed out. Either detect and warn, restrict v1 to SDR, or defer HDR handling.

### Hardware encoding: feasibility and reliability

- Hardware encoders are **free to include** (already in the essentials binary) but **not free to support well**. Each vendor has different rate-control options, presets, pixel-format constraints, driver bugs and session limits. FFmpeg's own NVENC documentation notes that available options depend on the SDK version at build time and that runtime support depends on the GPU and driver.
- Do not show an encoder just because it appears in `ffmpeg -encoders`. At first use, run a tiny probe encode to confirm the GPU/driver actually initializes the encoder, cache the result, and always fall back to `libx264` if hardware initialization fails. Hybrid laptops, remote desktops, virtual machines and outdated drivers are common failure cases.
- The current NVENC headers list a **610.0+** Windows driver requirement, so older drivers may fail even on capable GPUs. QSV depends on Intel graphics drivers and is unavailable on AMD-only or NVIDIA-only machines. AMD AMF needs its own testing.
- Realistic expectation: hardware encoding is excellent for "fast, low CPU, good enough" output, while software libx264/x265 is the quality/size reference. Present hardware as a speed option, not as a guaranteed upgrade.
- **Feasibility: High for software H.264/HEVC; Medium for hardware.** Hardware support is a compatibility matrix that needs QA on real machines.

### Cost

- **Added binary size: 0** for software H.264/HEVC and hardware encoders. **Software AV1** requires moving from essentials to full FFmpeg: +37.0 MiB archive, +229.8 MiB on disk for the two executables.
- **Effort: 4–7 dev-days** for presets + progress + cancellation + output handling + basic tests; add testing time for each hardware vendor claimed.
- **Runtime cost:** CPU-heavy for software encoding; GPU encoder session and some CPU for feeding frames. Run as a background job with a progress bar, ETA, cancel/cleanup, and output written to a temporary file. Consider lowering process priority so playback and UI stay responsive.
- **Recommendation:** ship **libx264 CRF presets + FPS selector + audio handling** first, in MP4. Add HEVC as an advanced option if compatibility warnings are acceptable. Add "Auto (hardware if verified)" only after a probe-and-fallback mechanism exists and specific GPUs have been tested. Leave AV1 and target-size/two-pass modes for later.

---

## 5. Extract audio to MP3

### How it works

FFmpeg decodes the selected audio stream and encodes it with **libmp3lame** into `.mp3`. It is a transcode, so it is not lossless; it is normally much faster than real time.

- Sensible presets: VBR quality **V0** (best) and **V2** (standard high quality), plus CBR 128 / 192 / 320 kbps for predictability. FFmpeg's `-q:a` selects LAME VBR quality; `-b:a` sets CBR/ABR.
- Include tags (title, artist, album, track, cover art where the source allows) and predictable output naming. Handle files with multiple audio tracks, no audio track, surround sound and non-standard sample rates.
- Offer "copy original audio" later for people who do not actually need MP3 (for example extracting an existing AAC/M4A or Opus stream without re-encoding). That is a different feature and should be labelled separately.

### Binary, size and license

- No new binary: **libmp3lame is already in gyan's essentials build**, and FFmpeg handles decoding of the source audio. **Added size: 0.**
- [LAME](https://lame.sourceforge.io/) is licensed under the **LGPL**; the project's latest release is v4.1 (9 Dec 2026). Inside gyan's GPLv3 FFmpeg build, the combined binary is GPLv3, so the same FFmpeg compliance notes from section 2 apply.
- No per-copy royalty is charged by the LAME project. MP3 patent licensing is not a practical blocker today, but this report is not legal advice.

### Feasibility and cost

**Feasibility: High; lowest-risk feature in this set.** Effort: **0.5–1.5 dev-days** (quality presets, tags, output path, batch queue, conflict handling, tests). Reliability is high; failures are typically "no audio stream", unsupported/corrupt source, or metadata edge cases, all of which should produce clear errors. Runtime is fast and low CPU compared with video encoding.

Sources: [LAME project and license statement](https://lame.sourceforge.io/), [FFmpeg codecs: libmp3lame](https://ffmpeg.org/ffmpeg-codecs.html), [gyan.dev essentials library list](https://www.gyan.dev/ffmpeg/builds/).

---

## 6. Play YouTube URLs inside the player

### Verdict first: this depends on the playback engine

The proven architecture is **mpv (or libmpv) + yt-dlp + a JavaScript runtime**:

1. The user pastes a YouTube URL.
2. mpv's built-in youtube-dl hook (enabled by default in mpv, despite its name it searches for `yt-dlp`, `yt-dlp_x86` and `youtube-dl`) invokes yt-dlp to resolve the page.
3. yt-dlp returns metadata plus direct media URLs. YouTube high-quality video and audio are usually separate DASH streams; mpv's hook builds a multi-part EDL that plays the selected video and audio tracks together in sync, without downloading and merging a complete file first.
4. Playback controls, seek, tracks, subtitles and speed stay inside the player because mpv is the player.

This is **not** something a plain HTML5 `<video>` tag or a native media engine without mpv-style multi-stream handling can do directly: YouTube's streams are split, signature-protected and tied to a JavaScript player. If the player is based on Electron/Chromium or another engine, the realistic choices are (a) bundle/embed mpv/libmpv as the YouTube playback path, (b) embed the official YouTube IFrame player in a WebView (reliable and ToS-friendly, but it is YouTube's UI and shows ads), or (c) drop in-player YouTube playback. There is no supported "just play the URL" in a generic `<video>` element.

Sources: [mpv manual, `--ytdl` and `using mpv from other programs`](https://mpv.io/manual/master/#options-ytdl), [mpv `ytdl_hook.lua` source](https://github.com/mpv-player/mpv/blob/master/player/lua/ytdl_hook.lua), [mpv installation page](https://mpv.io/installation/).

### External binaries and sizes

| Component | Role | Size (19 Dec 2026) | License / distribution notes |
|---|---|---|---|
| **mpv / libmpv** | Player core and ytdl hook. Needed only if the app is not already built on mpv/libmpv. | shinchiro build 20261210: mpv x86_64 7z **33.0 MiB**; libmpv dev package (`mpv-dev-x86_64`) 7z **30.7 MiB**; ARM64 mpv 26.5 MiB. | mpv is **GPLv2+ by default**, or LGPLv2.1+ only if built without GPL-only files. Bundling `mpv.exe`/libmpv in a proprietary app needs GPL compliance or a deliberate LGPL build plus legal review. mpv.io lists shinchiro and zhongfly Windows builds as **unofficial third-party builds**; first-party CI builds exist but may lack features. Pin a build and track updates. |
| **yt-dlp.exe** | Resolves YouTube (and many other sites) to direct streams/metadata. | **22.6 MiB** (stable 2026.12.12, official Windows x64 standalone). | Project code is **Unlicense**, but the README states the PyInstaller-bundled executables include GPLv3+ code and the combined work is **GPLv3+**. The official exe bundles `yt-dlp-ejs`, so no separate EJS install is needed. |
| **JavaScript runtime** | Required by yt-dlp/ejs to solve YouTube's JavaScript challenges for full support. | **Node.js 26.15.1 LTS** win-x64 ZIP **39.5 MiB** (`node.exe` alone 95.9 MiB unpacked); **Deno 2.9.9** win-x64 ZIP **42.3 MiB** (`deno.exe` 96.7 MiB unpacked); **QuickJS** win-x64 2026-06-04 ZIP **0.51 MiB** (`qjs.exe` + `libwinpthread-1.dll` ≈ 1.1 MiB unpacked). | Node.js MIT (plus third-party notices); Deno MIT; QuickJS MIT. Only **Deno is enabled by default** in yt-dlp; Node and QuickJS must be enabled explicitly with `--js-runtimes`. Deno is yt-dlp's documented recommendation, Node 22+ is supported, QuickJS has speed/TOCTOU caveats in yt-dlp's wiki. |
| **ffmpeg / ffprobe** | Already bundled for the other tools; also useful for yt-dlp post-processing, subtitles and conversions. | Shared bundle (**+0**). | Same as section 2. |
| **PO-token provider (optional fallback)** | Helps when YouTube demands Proof-of-Origin tokens (403s, missing formats, bot checks). | Depends on provider (for example `bgutil-ytdlp-pot-provider`); not included in baseline. | Third-party plugin/service; adds moving parts. yt-dlp's PO Token Guide recommends a provider plugin for current hard cases. |

### JavaScript runtime recommendation (as of December 2026)

This is a moving target and matters for long-term reliability:

- **Deno** is yt-dlp's default and recommended runtime, and the official exe expects it by default. However, on **9 Oct 2026** the Deno team announced it is joining Cloudflare: the runtime gets monthly bug-fix/security releases for another year, after which the original team **ends development** of the runtime (it remains open source). It still works today, but it is no longer the obvious long-term default for a desktop app expected to live for years.
- **Node.js LTS** is the safer long-term bundling choice: current LTS 26.15.1 (17 Dec 2026), MIT-licensed, actively maintained, and explicitly supported by yt-dlp when enabled with `--js-runtimes node`. It is about the same download size as Deno and must be passed to yt-dlp/mpv's ytdl hook options.
- **QuickJS** is attractive for installer size (≈0.5 MiB), but yt-dlp's EJS wiki warns that older builds can take minutes, that QuickJS writes temporary files for each script (a theoretical TOCTOU concern), and the executable must be named `qjs.exe`. Use only with a current build and explicit `--js-runtimes quickjs`; treat it as a size-optimised fallback rather than the default choice.

Sources: [yt-dlp README](https://github.com/yt-dlp/yt-dlp#readme), [yt-dlp EJS wiki](https://github.com/yt-dlp/yt-dlp/wiki/EJS), [Deno "joining Cloudflare" announcement](https://deno.com/blog/cloudflare), [Node.js downloads](https://nodejs.org/en/download), [Node.js license](https://github.com/nodejs/node/blob/main/LICENSE), [QuickJS binaries](https://bellard.org/quickjs/binary_releases/), [yt-dlp release 2026.12.12](https://github.com/yt-dlp/yt-dlp/releases/tag/2026.12.12).

### Ads: what actually happens

- yt-dlp does not load the YouTube watch page or web player; it extracts media formats and hands their URLs to mpv. YouTube's ordinary browser-delivered pre-roll and mid-roll ads are therefore **generally not played** in this path. yt-dlp maintainers explain that ads are dynamically served by YouTube and are not part of the video; yt-dlp does not fetch them.
- **Do not market this as guaranteed "ad-free".** YouTube experiments with server-side ad insertion and ad-playback contexts, and yt-dlp's own YouTube extractor args include client-specific ad-context handling (for example `use_ad_playback_context`, documented as skipping preroll ads to avoid a mandatory wait for some clients). Which clients are used by default changes frequently (2026.12.12 defaults are `tv_samsung,visionos`; `tv_samsung` is dropped when no JS runtime is available). Ads can therefore vary by client, video and date.
- **In-video promotions are untouched:** creator-read sponsor segments, baked-in overlays and affiliate mentions are part of the video pixels/audio and will play normally. Optional SponsorBlock integration (crowd-sourced segment skipping) can skip some of those, but it needs an extra script/service and is a separate privacy/network dependency; it is not part of the baseline.
- **Terms-of-service risk:** YouTube's Terms of Service restrict accessing content except as permitted, circumvent/disabling restrictions, and automated access, while explicitly allowing showing videos through the embeddable player. A public product that advertises bypassing ads or extracting streams carries real legal/account risk even if it is technically easy. For a private/personal tool the practical risk is lower, but the feature should not be framed as an ad blocker.

Sources: [yt-dlp issue #7999 (ads are dynamically served, not part of the video)](https://github.com/yt-dlp/yt-dlp/issues/7999), [yt-dlp issue #15144 / 2026 README extractor args](https://github.com/yt-dlp/yt-dlp/issues/15144), [yt-dlp README (extractor arguments, update channels)](https://github.com/yt-dlp/yt-dlp#readme), [YouTube Terms of Service](https://www.youtube.com/t/terms), [AdGuard on server-side ad insertion](https://adguard.com/en/blog/youtube-server-side-ad-insertion.html).

### Reliability and maintenance

This is the highest-maintenance feature by a wide margin:

- **yt-dlp releases are a treadmill.** Its README says the `stable` channel is often stale and prone to external breakage, and recommends the **nightly** channel for regular users. The app needs an in-app updater that can download a known-good yt-dlp.exe (and possibly update the JS runtime), verify checksums, and roll back if a new version breaks. Self-update via GitHub's API can hit unauthenticated rate limits; app-managed downloads from GitHub releases are more controllable.
- **JavaScript challenges and PO tokens.** Current yt-dlp expects a JS runtime for full YouTube support; some clients/videos additionally need a PO-token provider plugin, cookies or a different player client. Without a runtime, format availability is reduced. The default client list changes often, so pinning an old yt-dlp is not a fix.
- **Sign-in content is messy.** Age-restricted, members-only, private or purchased content may require cookies; yt-dlp's wiki warns that using an account risks temporary or permanent bans and that OAuth login no longer works. v1 should support public videos only and fail with a clear message otherwise.
- **Live streams, region blocks, DRM and 4K codec support** are not guaranteed; do not promise them.
- **Integration should use a stable interface.** mpv's manual warns that parsing its terminal output is unsupported and that `--input-ipc-server` (JSON IPC over a named pipe on Windows) or libmpv's C API should be used when embedding/controlling mpv. Media controls, seek, title and error states should come from those APIs, not stdout scraping.
- **Reliability rating:** mpv itself is solid; the YouTube pipeline is **medium at best on any given day** and should be positioned as best-effort. Keep it isolated so a broken YouTube update cannot break local playback.

### Cost

- **Added download size:** yt-dlp 22.6 MiB + Node ZIP 39.5 MiB = **62.1 MiB** (or Deno 42.3 MiB → 64.9 MiB; or QuickJS 0.51 MiB → 23.1 MiB), plus mpv 33.0 MiB (or libmpv 30.7 MiB) if mpv is not already the playback engine. ffmpeg is shared.
- **Effort:** **5–10 dev-days** for URL ingestion, mpv integration, public-video metadata, loading/error states, quality selection and an updater, assuming an mpv/libmpv-based app. Add time for auto-update infrastructure. Ongoing maintenance is the real cost: expect periodic breakage whenever YouTube changes.
- **Recommendation:** if the player uses mpv/libmpv, implement YouTube as an **optional module with its own updater** after local playback and the FFmpeg tools are stable. If the engine is not mpv/libmpv, either make mpv an explicit helper/embedded component or defer the feature; do not build the player's core around an untestable ad-free YouTube promise.

---

## 7. Transcription with whisper.cpp

### How it works

[whisper.cpp](https://github.com/ggml-org/whisper.cpp) is a C/C++ port of OpenAI's Whisper automatic speech recognition model. On Windows the intended command-line tool is `whisper-cli.exe`:

1. FFmpeg extracts the audio track and converts it to **16 kHz, mono, 16-bit PCM WAV** (the format the project documents as expected). This also handles video containers, which whisper-cli does not read.
2. `whisper-cli` loads a local ggml model file and transcribes. The current Windows build's help (rolling build b5907) lists TXT, SRT, VTT, JSON, LRC and CSV outputs, a progress-printing option, language selection (`-l`, with `auto` for detection) and a desktop default of English — so the app **must explicitly set the language** (for example `uk` or `auto`) rather than relying on the default.
3. The app shows progress, parses the chosen output file (SRT/TXT/JSON) and offers save/export/copy.

### External binaries: current state and sizes

whisper.cpp's GitHub releases are unusual: semver-tagged releases (latest **v1.9.6**, 23 Nov 2026) have **no attached binaries**, while rolling build tags carry the Windows assets. As of 19 Dec 2026, rolling build **b5907** (20 Nov 2026) is the latest with Windows binaries:

| Asset | Size | Notes |
|---|---|---|
| `whisper-bin-x64.zip` | **8.7 MiB** | CPU build for x64 Windows. Unpacked, the useful subset is `whisper-cli.exe` (≈0.5 MiB) plus `whisper.dll`, `ggml.dll` and CPU backend DLLs; ignore server/stream/bench/test/`main.exe` extras. Budget roughly 12–13 MiB unpacked for the needed files. |
| `whisper-blas-bin-x64.zip` | 20.9 MiB | CPU build with BLAS acceleration; 64-bit Windows. |
| `whisper-bin-win-cuda-12.4.0-x64.zip` | **701.5 MiB** | NVIDIA CUDA build; huge because CUDA/cuBLAS runtime is bundled. A CUDA 11.8 x64 variant is 730.7 MiB; ARM64 CUDA and Adreno OpenCL builds also exist. |
| CPU ARM64, Win32 builds | 4.2–5.5 MiB | Not needed for a Windows 10/11 x64-only player. |

- **No prebuilt Vulkan, ROCm or OpenVINO Windows zip is in the b5907 asset list.** The README shows how to build those variants (Vulkan for cross-vendor GPU acceleration, OpenVINO for Intel, ROCm for AMD, CUDA for NVIDIA). That makes GPU acceleration beyond NVIDIA a build-and-maintenance project, not a download.
- The x64 CPU zip is the right default: no installer dependencies, small, and works on any modern 64-bit Windows CPU.
- Pin a specific build tag and verify hashes. The "latest" semver release may have no binaries, so an automated updater keyed only to `/releases/latest` must be designed around that.
- **License:** whisper.cpp is **MIT**; OpenAI's Whisper code and model weights are also released under the **MIT License**.

Sources: [whisper.cpp repository/README](https://github.com/ggml-org/whisper.cpp), [whisper.cpp MIT license](https://github.com/ggml-org/whisper.cpp/blob/master/LICENSE), [v1.9.6 release](https://github.com/ggml-org/whisper.cpp/releases/tag/v1.9.6), [b5907 rolling build with Windows assets](https://github.com/ggml-org/whisper.cpp/releases/tag/b5907), [OpenAI Whisper README and license statement](https://github.com/openai/whisper).

### Models and download cost

Models are separate files downloaded from [Hugging Face `ggerganov/whisper.cpp`](https://huggingface.co/ggerganov/whisper.cpp). Sizes below are from the Hugging Face repository metadata; RAM figures are from whisper.cpp's README table.

| Model | Disk (MiB) | RAM (per whisper.cpp README) | Best use |
|---|---|---|---|
| `tiny` / `tiny.en` | 74.1 | ~273 MB | Fastest, lowest accuracy; only for weak CPUs or quick drafts. |
| `base` / `base.en` | 141.1 | ~388 MB | Entry-level choice. Multilingual `base` is the minimum sensible default for Ukrainian; `base.en` is English-only. |
| `small` / `small.en` | 465.0 | ~852 MB | Noticeably better accuracy; still plausible on CPU, but slower. Good quality/size compromise for downloaded "standard" pack. |
| `medium` / `medium.en` | 1,463 (~1.5 GiB) | ~2.1 GB | Better accuracy, heavy for CPU-only use. |
| `large-v3` | 2,952 (~2.9 GiB) | ~3.9 GB | Best multilingual quality, slowest; not suitable for default download. |
| `large-v3-turbo` | 1,549 (~1.5 GiB) | README's "large" tier; OpenAI lists ~6 GB VRAM | Faster large model; multilingual transcription, but OpenAI notes it is **not trained for translation** to English. |
| `large-v3-turbo-q5_0` | 547.4 | Lower than full model | Quantized turbo; good advanced option when disk/RAM matter. |

- OpenAI's model table lists relative speed on an A100 of roughly **10× (tiny), 7× (base), 4× (small), 2× (medium), 1× (large), 8× (turbo)** relative to large. CPU-only speed is far lower and depends on CPU, thread count, model and audio; `large` on CPU can be impractically slow. Do not promise real-time transcription for larger models; present a time estimate based on the selected model and a small benchmark/probe or conservative warning.
- **Language:** for non-English audio such as Ukrainian, use a multilingual model (never `.en`) and set the language explicitly or choose `auto`. OpenAI warns that Whisper performance varies widely by language, so test with real Ukrainian/Russian/English recordings before choosing a default model. The `turbo` model should not be offered as a translate-to-English tool; OpenAI recommends `medium` or `large` for translation.
- **Model distribution:** models are 141 MiB–1.5 GiB, so do not bundle the larger ones in the installer. Download on demand from a pinned URL, verify SHA-256, show progress, allow delete/repair, and handle offline/partial downloads. Bundling `base` (141 MiB) is defensible only for a "full offline pack"; `small` (465 MiB) and above should always be user-initiated downloads. Self-hosting a mirror adds bandwidth cost; Hugging Face hosting is free but is an external dependency.
- **VAD (optional):** whisper.cpp supports Silero VAD with a small ggml model (~0.9 MiB) to skip silence and speed up transcription. Nice later optimisation, not required for v1.

### Feasibility and cost

**Feasibility: High for CPU-only transcription; Medium for GPU acceleration.**

- **Added download size:** 8.7 MiB CPU binary ZIP (+≈12 MiB on disk for the needed files) plus whichever model the user downloads (141 MiB `base`, 465 MiB `small`, up to 1.5 GiB `turbo`). ffmpeg is shared (+0).
- **Effort: 4–7 dev-days** for audio extraction, model manager/checksums, job progress, language handling, SRT/TXT output, cancellation and error handling.
- **Runtime cost:** CPU-heavy, RAM 0.4–2+ GB, tens of MB of temp WAV per hour of audio (16 kHz mono 16-bit is about 115 MB per hour). Run as a low-priority background job, allow cancel, clean up temp files. On a laptop, warn about time and power use.
- **GPU:** official prebuilt CUDA zips are ~700 MiB and still require an NVIDIA GPU and matching driver; skip them for v1. NVIDIA CUDA can be an optional "acceleration pack" later. AMD/Intel GPU acceleration would require maintaining custom Vulkan/OpenVINO builds and is not worth it for an extras feature.
- **Recommendation:** ship transcription as an **optional on-demand component**: CPU `whisper-cli` + user-selected multilingual model (default offer: `base` for speed or `small` for quality), outputs SRT/TXT/JSON. Keep a clear "first use downloads a model" flow. Do not bundle CUDA or large models in the core installer.

Sources: whisper.cpp README, releases b5907 and v1.9.6, Hugging Face repository metadata, [OpenAI Whisper README](https://github.com/openai/whisper), and the help output of `whisper-cli.exe` from build b5907.

---

## 8. What "Medal" means in this context

In this context, **Medal means [Medal.tv](https://medal.tv/)** — a proprietary, commercial game-clipping and sharing platform for Windows (plus iOS/Android), not a codec, media library or embeddable editor SDK.

- Its core job is **capturing gameplay**: an always-on instant replay (press F8 to save the last 30 seconds, with longer buffers available), automatic highlight clipping in supported games, and full-session recording. [Medal's homepage](https://medal.tv/) describes "Press F8 to clip what just happened", a built-in editor for trimming, muting apps, stickers and montages, and instant share links.
- The free tier covers capture, editing, uploading and sharing; **Medal Premium** adds perks such as no watermark, original-quality uploads, unlimited cloud storage, auto-generated subtitles and an ad-free experience ([Medal Premium page](https://medal.tv/premium)). It is a service with accounts and cloud storage, not a local-only tool.
- Its "Game Developer SDK" ([docs.medal.tv](https://docs.medal.tv)) is for game integrations/events, not a general video-editing component that another player could embed.
- **Why it showed up next to LosslessCut in the to-do list:** both are consumer tools that make cutting short clips easy, but they solve different problems. LosslessCut is an open-source FFmpeg GUI for fast, lossless trimming/remuxing of arbitrary local files. Medal is a game-recording ecosystem whose editor is a feature of its clipping service; its output pipeline is oriented toward sharing gameplay clips, and nothing in its public product is a drop-in lossless-cut engine for a third-party player.
- **What to take from it:** UX ideas — one-click/hotkey clipping, a very simple trim screen, instant sharing — not code or dependencies. There is **no binary to bundle, no license fee to pay, and no integration cost** for Medal; it is not an implementation option for this player's trim feature. If Medal is mentioned as a competitor/reference, treat it as a product benchmark only.

---

## 9. Cost summary and recommended sequence

### 9.1 Binary and installer footprint

Assumes a Windows 10/11 x64 desktop app and the recommended **gyan FFmpeg 9.1 essentials** build.

| Component | Download/archive | On disk (approx.) | When it is installed |
|---|---|---|---|
| FFmpeg essentials (`ffmpeg.exe` + `ffprobe.exe`) | **35.0 MiB** (7z) | **210.8 MiB** | Core with the local-media extras (trim, compress, MP3, transcription audio prep). |
| Lossless trim | +0 | +0 | Reuses FFmpeg. |
| Compression (H.264/HEVC + hardware) | +0 | +0 | Reuses FFmpeg. |
| MP3 extraction | +0 | +0 | Reuses FFmpeg. |
| Software AV1 compression (optional) | +37.0 MiB (full instead of essentials: 72.0 vs 35.0 MiB) | +229.8 MiB more for the two exes (440.6 vs 210.8 MiB) | Only if the full build is chosen. |
| whisper.cpp CPU (`whisper-cli` + needed DLLs) | **8.7 MiB** ZIP | ≈12 MiB | Optional transcription pack. |
| Whisper model | 0 if downloaded after install; **141.1 MiB** (`base`) or **465.0 MiB** (`small`) if bundled | same as download | Download on first use (recommended) or offline pack. |
| YouTube: yt-dlp.exe | **22.6 MiB** | same | Optional YouTube module. |
| YouTube: Node.js runtime | **39.5 MiB** ZIP (`node.exe` alone 95.9 MiB unpacked) | ≈96 MiB if only `node.exe` is shipped | Optional YouTube module. Deno alternative: 42.3 MiB ZIP / 96.7 MiB exe. QuickJS alternative: 0.51 MiB ZIP / ≈1.1 MiB unpacked. |
| YouTube: mpv or libmpv | **33.0 MiB** (mpv) or **30.7 MiB** (libmpv dev) 7z | Not measured here | Only if mpv/libmpv is not already the player's engine. |

**Scenario totals (archive/download sizes, excluding the app itself):**

- **Local extras only (trim + compress + MP3):** ~**35 MiB** download, ~**211 MiB** on disk.
- **Local extras + transcription pack (base model downloaded on first use):** ~**44 MiB** installer download, ~**223 MiB** on disk before the model; +**141 MiB** model download on first use (or +465 MiB for `small`).
- **All five features, assuming Node + a separate mpv and base model downloaded later:** ~**139 MiB** download (35.0 + 8.7 + 33.0 + 62.1) plus the model download; if mpv/libmpv is already the player engine, ~**106 MiB** download. With QuickJS instead of Node, subtract ~39 MiB; with Deno instead of Node, add ~2.8 MiB.
- Models dominate storage, not the executables. Keeping models and optional modules out of the core installer is the single biggest installer-size saving.

### 9.2 Money and effort

| Cost category | Assessment |
|---|---|
| Open-source license fees | **$0** for FFmpeg, LAME, x264/x265 (under GPL), SVT-AV1, mpv (under GPL), yt-dlp, Node/Deno/QuickJS, whisper.cpp and Whisper weights. |
| Direct cash cost | **$0** beyond development time and normal hosting/bandwidth for releases. Model downloads can use Hugging Face at no charge; mirroring them yourself adds bandwidth/storage cost. |
| Compliance cost | GPL source/license notices for FFmpeg, mpv and the yt-dlp.exe bundle. Commercial closed-source distribution needs legal review; x265's own docs flag HEVC patent licensing, and x264/x265 commercial licenses exist if GPL terms are unacceptable. |
| Engineering effort (rough) | MP3 0.5–1.5 days; lossless trim 2–4; compress 4–7; transcription 4–7; YouTube 5–10 + ongoing. **Total ≈16–30 dev-days** for v1 of all five, before design/localization/installer/updater work. |
| Ongoing maintenance | Low for FFmpeg tools and whisper.cpp (pin versions, occasional updates). **High for YouTube**: yt-dlp releases, client changes, JS runtime updates, PO-token work, possible ToS/legal changes. |
| User-side runtime costs | Compression and transcription are CPU/GPU/RAM heavy; video export uses temporary disk equal to output size; models consume 141 MiB–1.5 GiB disk and 0.4–2+ GB RAM; YouTube needs network bandwidth and periodic tool updates. |

### 9.3 Recommended implementation order

1. **FFmpeg core + MP3 extraction** — smallest feature, validates the job runner, progress parsing and FFmpeg bundling/licensing (0.5–1.5 days).
2. **Lossless trim** — reuses FFmpeg/ffprobe; adds keyframe UI and copy edge cases (2–4 days).
3. **Compression presets** — libx264 CRF presets, FPS selector, audio handling, background queue (4–7 days). Add HEVC/hardware/AV1 only when there is capacity to test them.
4. **Transcription pack** — CPU binary + on-demand model manager, language selector, SRT/TXT export (4–7 days). Defer CUDA and other GPUs.
5. **YouTube module** — only after confirming the player engine is mpv/libmpv or deciding to bundle/embed it. Separate optional download, explicit updater, public-video-only scope, clear legal review (5–10 days + upkeep).

### 9.4 Decisions needed before implementation

- **Playback engine:** mpv/libmpv makes YouTube playback feasible; Electron/native media engines make it much harder. This decision also determines the mpv licensing question (GPLv2+ default vs an LGPL build).
- **Distribution license:** if the player is GPL-compatible/open source, GPL FFmpeg and mpv are straightforward. If it is proprietary, decide between GPL-compliance-with-separate-processes, an LGPL FFmpeg build (losing libx264/libx265), or commercial/patent licenses, with legal review.
- **Windows baseline:** Windows 10/11 x64 only is the simplest and matches gyan's requirement; ARM64 and Windows 7/8 add build and test cost.
- **YouTube scope:** public videos only, optional module, best-effort ads, no account/cookie support in v1. If "guaranteed no ads" is a hard product requirement, this feature cannot meet it; the official embed is the compliant alternative, with ads.

---

## 10. Sources

All pages accessed 19 December 2026.

**FFmpeg and codecs**

- gyan.dev FFmpeg Windows builds, versions, archive sizes, library lists and hashes: https://www.gyan.dev/ffmpeg/builds/
- FFmpeg legal and license considerations: https://ffmpeg.org/legal.html
- FFmpeg CLI documentation, including `-ss` behaviour and stream copy: https://ffmpeg.org/ffmpeg.html
- FFmpeg codec documentation, including libx264, libx265, libsvtav1, libmp3lame, NVENC and QSV: https://ffmpeg.org/ffmpeg-codecs.html
- BtbN FFmpeg Windows builds (GPL/LGPL variants): https://github.com/BtbN/FFmpeg-Builds
- x264 project and license: https://www.videolan.org/developers/x264.html
- x265 introduction, legal notices and commercial licensing: https://x265.readthedocs.io/en/master/introduction.html
- SVT-AV1 repository/license: https://github.com/AOMediaCodec/SVT-AV1
- NVIDIA Video Encode/Decode Support Matrix: https://developer.nvidia.com/video-encode-and-decode-support-matrix
- FFmpeg nv-codec-headers README: https://github.com/FFmpeg/nv-codec-headers
- NVIDIA Video Codec SDK documentation: https://docs.nvidia.com/video-technologies/video-codec-sdk/13.1/
- Intel libvpl (dispatcher, MIT): https://github.com/intel/libvpl
- Intel VPL overview and supported hardware: https://www.intel.com/content/www/us/en/developer/tools/vpl/overview.html
- Intel Arc supported video codecs: https://www.intel.com/content/www/us/en/support/articles/000098345/graphics.html
- LAME project and LGPL statement: https://lame.sourceforge.io/

**LosslessCut**

- Repository and license (GPL-2.0): https://github.com/mifi/lossless-cut
- Features, keyframe limitation, smart cut: https://losslesscut.app/docs/features
- Troubleshooting and known limitations: https://losslesscut.app/docs/troubleshooting

**YouTube playback**

- yt-dlp repository, README, release files, update channels, dependencies and licenses: https://github.com/yt-dlp/yt-dlp
- yt-dlp release 2026.12.12: https://github.com/yt-dlp/yt-dlp/releases/tag/2026.12.12
- yt-dlp EJS and JavaScript runtime setup: https://github.com/yt-dlp/yt-dlp/wiki/EJS
- yt-dlp PO Token Guide: https://github.com/yt-dlp/yt-dlp/wiki/PO-Token-Guide
- yt-dlp YouTube extractor notes and cookie risks: https://github.com/yt-dlp/yt-dlp/wiki/Extractors
- yt-dlp issue #7999, YouTube ads are not part of the video: https://github.com/yt-dlp/yt-dlp/issues/7999
- yt-dlp issue #15144, ad playback context: https://github.com/yt-dlp/yt-dlp/issues/15144
- mpv manual (`--ytdl`, embedding and IPC): https://mpv.io/manual/master/#options-ytdl
- mpv ytdl hook source: https://github.com/mpv-player/mpv/blob/master/player/lua/ytdl_hook.lua
- mpv copyright and GPL/LGPL licensing: https://github.com/mpv-player/mpv/blob/master/Copyright
- mpv installation page and Windows builds: https://mpv.io/installation/
- shinchiro mpv Windows builds: https://github.com/shinchiro/mpv-winbuild-cmake/releases
- Deno joins Cloudflare (runtime support window): https://deno.com/blog/cloudflare
- Node.js downloads: https://nodejs.org/en/download
- Node.js license: https://github.com/nodejs/node/blob/main/LICENSE
- QuickJS Windows binary releases: https://bellard.org/quickjs/binary_releases/
- YouTube Terms of Service: https://www.youtube.com/t/terms
- Server-side ad insertion background: https://adguard.com/en/blog/youtube-server-side-ad-insertion.html

**Transcription**

- whisper.cpp repository and README: https://github.com/ggml-org/whisper.cpp
- whisper.cpp MIT license: https://github.com/ggml-org/whisper.cpp/blob/master/LICENSE
- whisper.cpp v1.9.6 release: https://github.com/ggml-org/whisper.cpp/releases/tag/v1.9.6
- whisper.cpp b5907 rolling build with Windows assets: https://github.com/ggml-org/whisper.cpp/releases/tag/b5907
- whisper.cpp ggml models on Hugging Face: https://huggingface.co/ggerganov/whisper.cpp
- OpenAI Whisper README (models, relative speeds, MIT license for code and weights): https://github.com/openai/whisper

**Medal**

- Medal homepage: https://medal.tv/
- Medal Premium: https://medal.tv/premium
- Medal Game Developer SDK documentation: https://docs.medal.tv
