# About Page Research: What Belongs, What Goes, and GPLv3 Notices

**Project:** Windows media player (working title; neutral placeholder **Media Player**) · `E:\MediaPlayer`  
**Date:** 2026-12-19  
**Status:** Research and recommendation. No application code was changed.  
**Companions:** [settings-ia.md](settings-ia.md) §4.5 (current About spec) · [tech-stack.md](../tech-stack.md) §4.1 and §8 (mpv/FFmpeg architecture and licensing) · [extras.md](../extras.md) §2 (FFmpeg builds) · [typography-icons.md](typography-icons.md) §1, §3.4 (font/icon licences) · mockup `docs/designs/src/settings2-about.html` · [to-do.md](../../../to-do.md) lines 93, 99, 161  
**Method / tags:** `[S]` shipped source read on 19 Dec 2026 · `[D]` official help, guide or licence text · `[V]` visual/interface description · `[R]` recommendation in this document. Closed-source apps change continuously; findings are dated 2026-12-19. Legal notes are an engineering summary, not legal advice.

---

## 0. Verdict

1. **Richard's questions, answered briefly.**
   - **What is mpv?** An open-source media playback engine (a fork of mplayer2, itself a fork of MPlayer) with no mainstream GUI of its own. It plays nearly every container, codec and subtitle format, with high-quality GPU rendering and HDR support. In this app it runs as a bundled, separate `mpv.exe`, draws video into the app window, and is controlled over JSON IPC; it is not linked into the app's Rust code `[S: tech-stack §4.1, §8]`.
   - **What is FFmpeg?** An open-source multimedia framework — libraries and command-line tools that decode, encode, demux, mux, filter and convert audio/video. It supplies the format/codec support mpv relies on, and the bundled `ffmpeg.exe` / `ffprobe.exe` sidecars for metadata and later tools `[S: tech-stack §1, §8; extras §2]`. Spelling is always **FFmpeg** (two capital F, lowercase `mpeg`) `[D: FFmpeg legal]`.
   - **Why did About say "Built with mpv · FFmpeg"?** It was a colophon-style credit from the earlier About mockup (`settings-ia.md` §4.5; `settings2-about.html` lines 222–226). It tries to acknowledge the bundled open-source engines in one line, but on a casual-watcher About card it is unexplained developer jargon that provokes "what is mpv?".
   - **Do users care?** Casual users do not. They open About to check the version, see whether they are up to date, and update. None of the consumer apps studied puts engine credits on its main About surface (Spotify, Discord, Apple Music/Apple TV, Telegram), and Apple's Windows media apps have no About pane at all. Power users and open-source-minded users do value engine and licence details for trust and troubleshooting — that audience is fully served by a **Licences → Third-party notices** view and a shipped notices/licence file. Keep "Built with mpv" out of the top-level About page; keep mpv/FFmpeg inside Licences, notices and optional developer diagnostics.

2. **Recommended About page in one line.** Keep the compact two-column neutral-Settings layout: **App identity** (name, version, real build date) + **Updates** (status, last checked, `Check for updates`, GitHub Releases helper) on the left; **Licences** (Media Player licence summary + `View licence`, third-party licences + `View licences`) on the right. Remove the "Built with mpv · FFmpeg" row entirely; no tagline, no fake credits, no dead links. Add Website / GitHub / Privacy links later, only when those URLs are live.

3. **Legal position in one line.** The app is GPL-3.0-or-later, and the pinned Windows mpv and gyan.dev FFmpeg builds are GPLv3-family, so every distributed installer needs GPLv3 notices, licence texts and access to the exact Corresponding Source for the app and sidecars. The clean way to satisfy this is: an in-app **Licences** dialog (copyright, no-warranty statement, GPL-3.0-or-later, `View licence` / `Source code` for the app and each component), plus `LICENSE`, `THIRD-PARTY-NOTICES.md`, `licenses/` and `SOURCE-OFFER.txt` shipped with the installer. A private GitHub repo is not a source offer to people who receive an installer `[S: tech-stack §8.2]`.

4. **Version naming in one line.** During alpha show **`Alpha 1 · build 2026.12.19`**; version files use semver **`1.0.0-alpha.1`**, then `1.0.0-alpha.1.1`, `1.0.0-alpha.1.2` for `Alpha 1.1`, `Alpha 1.2`. After alpha, switch to MarkIt's date scheme: version files **`YY.M.D-N`** (e.g. `26.12.19-1`), displayed **`v19.12.26`**. The build date must be generated at build time, never typed into the UI by hand.

5. **Height / visual fit.** Same cards, same surfaces, same 500 px minimum clamp as `settings-ia.md` §4.5. The right card's rows are replaced one-for-one (Built-with row → Media Player licence row), so nothing grows and nothing needs filler to reach 720 px.

---

## 1. What users expect on About (and where each item goes)

The About page answers four user questions: *What app is this? Which version am I running? Am I current, and how do I update? What is the legal/credit information if I need it?* Everything else is secondary. Across the studied apps, the strongest pattern is **consumer apps keep only identity + version + update; technical tools add diagnostics; legal/credits live behind a separate link or dialog.**

| Item | Expected? | Where it belongs here | Notes / evidence |
| --- | --- | --- | --- |
| **Product name + logo mark** | Yes | App card | Use the real chosen name; keep neutral **Media Player** placeholder until naming is decided. Logo mark 56 px. |
| **Version** | Yes | App card | Read through Tauri `app.getVersion()` (MarkIt pattern `[S: MarkIt index.html]`), not hard-coded. During alpha pair the friendly label (`Alpha 1`) with a real build date. Full semver can be a tooltip for support. |
| **Build date** | Useful in alpha/testing; redundant once the version itself is a date | App card during Alpha | Show `build 2026.12.19` (actual compile date). When date versions start (`v19.12.26`), drop the separate build-date suffix. |
| **Update status** | Yes | Updates card | Show real state only: `Up to date`, `Checking for updates…`, `Update available · Alpha 1.1`, or an inline error. Include when it was last checked (`Checked just now`). Do not repeat the version here. |
| **Check for updates** | Yes — one clear action | Updates card button | Primary button `Check for updates`; inline spinner while checking; becomes `Install update` when available; plain-language error with `Try again`. Silent auto-check on launch and hourly like MarkIt is fine, but keep the manual button. |
| **Download location** | Helpful, one line | Updates helper | Keep existing helper `Downloads from GitHub Releases.` It also tells a local-file user that update checking is the app's network use. |
| **Website** | Optional; only if real | Links area / App card when public | Do not ship a dead link during Alpha 1 before a site exists. VLC and Telegram put their site/FAQ in About because they exist; Apple/Spotify put legal links on the web. |
| **GitHub / source code** | Useful for technical trust and GPL compliance | Licences dialog + optional Links row once public | Telegram's About box links GPL + GitHub; Windows Terminal's About links `Source code`. If the app repo stays private, link to the published source archive/offer, not to an inaccessible repo. |
| **Licences / third-party notices** | Yes — and legally required for GPLv3 components | Licences card → Licences dialog; notices/licence files in the installer | Telegram names GPLv3 + source; Windows Terminal links `Third-Party notices`; VLC has License/Authors/Credits tabs. |
| **App licence (GPL-3.0-or-later)** | Yes for this project | Licences card + top section of Licences dialog | Surface a plain statement: GPL-3.0-or-later, no warranty, `View licence`. GPLv3 "Appropriate Legal Notices" asks for copyright, no-warranty, right to convey, and how to view the licence `[D: GPLv3 §0, §5(d)]`. |
| **Privacy** | Only if there is a policy or real data collection | Links row once a policy exists | A local-first player with only update checks already discloses its network use in `Downloads from GitHub Releases.` Do not invent a privacy policy page. If telemetry is ever added, add a `Privacy policy` link and disclose it. |
| **Human credits** | Optional; only if real | Not on About card; sidebar foot or Licences/Authors | "Made in Ukraine" with the blue/yellow heart belongs in the Settings sidebar foot (Richard's round-8 note; MarkIt does this in `prefs-dialog.html` lines 1072–1076), not repeated on About. Third-party authors are credited inside Licences/notices. No joke credits. |
| **Changelog / What's new** | Useful around an update, not as static About copy | Update dialog / first-launch "What's new" dialog | MarkIt shows the running version's localized entry once after a bump `[S: MarkIt index.html 21777+]`; keep release notes near the update action. |
| **Developer diagnostics** (commit hash, OS, Electron/Chromium, component versions) | Only for technical/dev apps | Licences dialog component rows now; optional `Copy diagnostics` later if support needs it | VS Code and mpv `--version` are technical tools and expose this; a casual player does not need Electron-style version walls. VLC hides build host/date behind clicking the version. |
| **Social / community / survey / "Rate us" links** | Not expected in a local Settings About page | Omit | No evidence in the consumer apps studied that this belongs in About. |

### What should be removed from the current About design

- **"Built with mpv · FFmpeg"** from the main About card (`settings2-about.html` lines 222–226; `settings-ia.md` §4.5 row "Built with"). Move the information into Licences → Third-party notices / component rows, where each name gets a role, version, copyright, licence and source link.
- **Duplicate version in the Updates status** (`Alpha 1 · Up to date`): version stays in the App card only; status becomes `Up to date` plus last-checked info.
- **"Credits" wording on the card heading** and the card's second row: rename the card from "Licences and credits" to **Licences**. Component credits live in the dialog; there are no fake human credits.
- **Tagline** (`A calm, focused media player for your movies and music`) — already removed from the latest mockup; keep it out.
- **Any placeholder/dead Website, GitHub or Privacy links** in Alpha 1. Add them only when live.
- **Engine logos, "Powered by mpv" badges, filler copy, "Changes saved automatically" style notes on About**; do not add cards just to fill a 720 px window. If the sidebar foot is updated, it carries the "Made in Ukraine" credit from the to-do, not About filler.
- **No Electron/Chromium-style diagnostic block** on the About surface. If support later needs a diagnostic string, put a small `Copy` action in the Licences dialog or a Media information diagnostics section, not on About.

---

## 2. What the studied apps actually do

| App (source checked 2026-12-19) | What "About" shows | Updates and links | Licences / credits placement | Lesson for us |
| --- | --- | --- | --- | --- |
| **VLC** (master Qt source `[S]`) | `About` dialog: VLC cone artwork, title **VLC media player**, version string (`VERSION_MESSAGE`), short description with links to VideoLAN and "Help and join us!", and three switchable tabs: **License**, **Authors**, **Credits**. Clicking the version line toggles build details: compile-by@host + compile date/time. | An Update section exists in `about.ui` and `UpdateModel` code under `UPDATE_CHECK`, but the master About dialog hides `ui.update`; update/notification UI is separate from the main About view. | Full GPL text, authors and thanks live **inside About as tabs**, not on the surface and not as a "built with" engine list. | A small About dialog can legally and cleanly hold licence/credits behind tabs; keep the first view short and put details one click away. |
| **mpv** (master source `[S]`) | **No GUI About page.** `mpv --version` prints version + copyright, `built on <date>`, libplacebo version and FFmpeg library versions; verbose mode adds configuration and enabled features. | No built-in updater; download/build info is on mpv.io installation page (Windows builds by shinchiro/zhongfly are listed as unofficial third-party builds). | GPLv2+ default / LGPLv2.1+ only for special no-GPL builds; `Copyright` file lists files and terms. | mpv's "About" is CLI diagnostics for power users. Its name belongs in our notices as the engine, not in consumer About copy. |
| **Spotify Desktop** (official support articles `[D]`) | Windows: **Help → About Spotify** opens a pop-up with the **version number under the Spotify logo**, copyable. Mobile: Settings and privacy → About → Version. | Updates are automatic; when ready, a **blue dot** appears by the profile picture and the menu shows **Update Spotify now** `[D: Updating your Spotify app]`. | Nothing about licences/engine in About; legal, privacy and terms live on the website footer/legal pages. | Consumer About = app identity + version; update is a single state-driven action, not a settings essay. |
| **Apple Music / Apple TV for Windows** (official user guides `[D]`) | **No About pane in the app guides.** Apple Music settings panes are General, Playback, Restrictions, Files, Advanced; Apple TV app adds Apple Account. | Installed from the **Microsoft Store**, which handles updates; Apple's guide documents no in-app update checker or About pane. | Copyright/trademarks and Privacy Policy/Terms live in Apple's web/legal pages, not in an in-app licences card. | Store-managed Windows media apps can omit About entirely; users do not expect engine credits. Our app is self-updating outside the Store, so a small About page is still worthwhile. |
| **VS Code** (main source `[S]`) | Help → About dialog shows **Version** (with target setup qualifier), **Commit**, **Date** (with relative time in UI), **Electron**, **ElectronBuildId**, **Chromium**, **Node.js**, **V8**, Copilot runtime/SDK versions, **OS**; buttons **Copy** and **OK**. Copy puts a clean, non-relative version block on the clipboard. | Help menu has Update/Release Notes actions and a separate **View License** action that opens the MIT licence URL (`licenseUrl` in `product.json`). | Licence is a separate Help action, not squeezed into the About text; internal library versions are in About because VS Code is a developer tool. | For technical tools, a copyable diagnostics block is useful. For a casual player, keep only app version/date and move component versions to Licences/diagnostics. |
| **Discord** (official support articles `[D]`) | No rich About card. To find the version: open **User Settings** (cogwheel by username) and **scroll to the very bottom of the settings panel** to find the version number. | Troubleshooting guide: to update, "Check for updates in **Settings > App Settings**" or download a fresh install from discord.com. | No engine/licence/credits content in About. | A chat consumer app treats version as a diagnostic footnote and updates automatically; no need to teach users what engine it uses. |
| **Telegram Desktop** (dev source + English strings `[S]`) | About box titled **Telegram Desktop**: clickable version line (`version x.y.z`, with architecture `x64`/`arm64` and alpha/beta/canary suffix); clicking it opens the changelog (private alpha copies download link). Then three short paragraphs: official free messaging app based on Telegram API; licensed under GNU GPL v3 + source code on GitHub; visit Telegram FAQ. Close button. | Version link is the changelog hook; app updates are handled outside the About box. | About explicitly states **GPLv3 + GitHub source link** in one line, but does **not** list internal libraries or engines. | Best model for a GPLv3 app's About: say the app licence and point to source; keep component-level notices in a dedicated Licences place. Version includes channel and CPU architecture. |
| **MarkIt** (our house app `[S]`) | **No About page in Preferences** (`prefs-dialog.html` has General, Dictionary, Interface only). The main-window header shows a version chip (`#appVersion`), populated from Tauri `app.getVersion()` and formatted as `vDD.MM.YY` from CalVer `YY.M.D[-N]`. Update pill `#btn-update` appears in the header only when a newer version exists; clicking downloads, installs and relaunches. | Updater checks silently 3 seconds after start and hourly; errors are logged/swallowed, never crash the app. On first launch after a version change, a localized **What's new** dialog shows the running version's entry (grouped sections). | No in-app licence/credits page. Sidebar foot shows the "Made in Ukraine" credit with flag-coloured heart. | Reuse its version source, CalVer scheme, silent check + one-click update and changelog gate. An About page is optional for a focused tool, but our Settings already has one, so keep it small. |
| **Windows 11 apps — Windows Terminal** (main source + en-US resources `[S]`) | About **ContentDialog**: app display name + `Version: <version>`; while auto-checking shows spinner + `Checking for updates...`; if available shows `An update is available.` (Store handles install). A vertical list of hyperlinks: **Source code**, **Documentation**, **Release notes**, **Privacy policy**, **Third-Party notices**; footer button **Send feedback**. | Checks for updates automatically once per day (throttled `_lastUpdateCheck`; uses Microsoft Store package update APIs / StoreContext for packaged builds), no manual "Check" button in the dialog. | **Third-Party notices** is a single link/action in About, not a list of engines on the dialog surface. | Closest Windows 11 native model: name + version + update state + a short link list including a third-party notices entry and privacy link. |

**Cross-app takeaway.** About is a small, factual dialog/page. Consumer apps (Spotify, Discord, Apple, Telegram) show version/update and keep legal/credits tiny or off-surface; open-source Windows apps (Telegram, Windows Terminal, VLC) make licence/source/notices reachable but do not put an engine "built with" line in the headline identity block.

---

## 3. GPLv3 compliance for bundling mpv and FFmpeg

> **Not legal advice.** This is an engineering summary of the projects' stated licences, the GPLv3 text and the team's planned architecture. Get counsel before commercial distribution or if monetisation changes.

### 3.1 What is actually bundled and which terms apply

| Component (pinned in build) | What it does here | Licence position (verify against the exact pinned archive) | UI / file treatment |
| --- | --- | --- | --- |
| **The app itself (Tauri 2 + Rust + HTML/CSS/TS)** | The user interface, windowing, state, updater and IPC controller. | Planned **GPL-3.0-or-later** `[S: tech-stack §8; typography-icons §1]`. If the app ever links `libmpv` in-process, GPL-3.0-or-later is the compatible route; with separate sidecars it can also remain proprietary, but this project already plans GPL-3.0-or-later. | `LICENSE` (GPLv3 text) in repo/installer; app section first in Licences dialog with copyright, no-warranty statement, licence and source access. |
| **mpv** (`mpv.exe` sidecar, 0.42.x full Windows build) | Plays video/audio and runs subtitle/track rendering, controlled via JSON IPC and embedded with `--wid` `[S: tech-stack §4.1, §8]`. | mpv default is **GPLv2+** (`Copyright` file), and official full Windows builds are **GPLv3-family** (mpv GPL parts + FFmpeg `--enable-gpl --enable-version3`). Windows builds listed on mpv.io are third-party builds (shinchiro/zhongfly); pin the exact build, keep it unmodified, and copy its actual licence/notice files. Treat as **GPL-3.0-or-later** unless the exact build says otherwise. | Component row in Licences dialog + `THIRD-PARTY-NOTICES.md` + copied upstream `Copyright` / GPL text + exact source link/archive. |
| **FFmpeg** (`ffmpeg.exe`, `ffprobe.exe` sidecars; gyan.dev release essentials 9.1, 20 Nov 2026) | Decoding/format support behind mpv; `ffprobe.exe` reads technical metadata; `ffmpeg.exe` powers trim/compress/extract-audio/transcode tools later. Do **not** ship `ffplay.exe`. | FFmpeg core is LGPLv2.1+, but adding GPL parts (e.g. x264/x265) makes the whole build GPL; `--enable-version3` upgrades to GPLv3. gyan.dev states all its builds are 64-bit, static and **GPLv3**; never use `--enable-nonfree`. `[D: ffmpeg.org/legal; gyan.dev builds; S: extras §2]` | Component rows for FFmpeg (and FFprobe if shown separately), GPLv3 + `COPYING.GPLv3` / upstream licence files, source/build-info access. Keep the name spelled **FFmpeg**. |
| **yt-dlp** (only if online video ships later) | Resolves supported site URLs for playback. | Source is Unlicense, but the official PyInstaller `.exe` bundles GPLv3+ code and the combined executable is **GPLv3+** `[S: tech-stack §8.1; extras §4]`. | Add only when shipped: component row + notice + source access. Do not mention it while unshipped. |
| **Inter Variable** (optional bundled fallback font) | Fallback UI typeface when Segoe UI is absent; OFL 1.1. | **SIL OFL 1.1** — bundlable; keep unmodified, include copyright line + `OFL.txt`; reserved name "Inter"; do not sell font by itself. `[D: Inter LICENSE; typography-icons §3.4]` | Fonts section/row in Licences dialog + `licenses/Inter-OFL.txt`. (If Inter is not bundled, omit the row.) |
| **Phosphor Icons** (v2, MIT) | Interface icon set. | **MIT** — include copyright + permission notice in copies. `[D: Phosphor LICENSE]` | Icons section/row + `licenses/Phosphor-LICENSE.txt`. |
| **Tauri / Rust crates / JS libraries** | App framework and dependencies. | Mostly MIT / Apache-2.0; MIT requires copyright + permission notice in copies; Apache-2.0 requires licence + NOTICE if present. Generated notices/report covers the full list; main components can be summarized in the dialog. | `licenses/` generated notices file (`cargo-about`/`cargo-deny` or curated report) shipped with installer; optional summary row in dialog. |
| **WebView2 Runtime** | Windows system component; not redistributed normally. | Microsoft-distributed, not bundled into the installer (unless fixed-version runtime is ever bundled). | No notice needed under the normal system-runtime model; revisit if bundling runtime files. |
| **Codec patents (HEVC, H.264, AC-3/DTS, etc.)** | Separate from copyright licences. | GPL/LGPL grants do not grant patent licences. Low risk for personal/free use; commercial distribution needs counsel `[S: tech-stack §8.1; extras §2; D: FFmpeg legal patent FAQ]`. | Track separately; do not claim patent clearance in About. |

**Architecture note.** Keep the separate-sidecar boundary clean: unmodified `mpv.exe`, `ffmpeg.exe` and `ffprobe.exe` in their own folders, invoked over IPC/CLI, not linked into the Rust binary, and no GPL source copied into app code. Even with GPL-3.0-or-later as the app licence, this boundary keeps crash isolation and makes licence/update bookkeeping simple per executable `[S: tech-stack §8.3]`.

### 3.2 GPLv3 obligations mapped to a clean in-app and file-based solution

| GPLv3 requirement (reference) | What it means for this app | How to satisfy it cleanly |
| --- | --- | --- |
| **Convey licence texts; keep notices intact** (GPLv3 §4, §6) | Recipients of binaries must receive the GPLv3 text and the upstream notices; do not strip copyright/licence files or rename/obfuscate the GPL executables. | Ship `licenses/GPL-3.0.txt` plus the licence files from the exact mpv and FFmpeg archives (mpv `Copyright`, `LICENSE.GPL`, etc.; FFmpeg `COPYING.GPLv3`, `COPYING.LGPLv2.1` and `LICENSE`/`README` as shipped), and the OFL/MIT texts for bundled fonts/icons. Do not hand-type or paraphrase them in place of the real files. |
| **Appropriate Legal Notices in interactive UI** (GPLv3 §0 definition; §5(d) for modified source versions with interactive UI; also FFmpeg's own compliance checklist item 10 asks for FFmpeg mention in the program's About box for LGPL builds) | The app is a modified GPLv3 work with interactive UI, so its UI must display copyright, no-warranty notice, that the work may be conveyed under the licence, and how to view the licence. Component credits in the About/Licences feature are the natural implementation. | About → **Licences** is a prominently reachable feature. The **Licences dialog** opens with the Media Player section: copyright line, GPL-3.0-or-later, the standard "free software / NO WARRANTY" notice, `View licence` (full GPLv3 text offline) and `Source code`; each GPL component row has copyright, licence and `View licence` + `Source code`. The About card itself labels the licence (`GPL-3.0-or-later · No warranty.`) and links to the dialog. |
| **Corresponding Source** (GPLv3 §1 definition, §6) | Recipients must be able to get the exact source needed to build/install the binaries — including build scripts, patches and config flags, not just a tarball of upstream code. If we ship unmodified upstream binaries, upstream's exact release source + build scripts/flags used for that binary are the target; if we patch anything, mark changes and ship modified source under GPLv3. | Prefer **unmodified** upstream binaries. For each pinned build, record upstream project, exact version/tag, download URL, SHA-256, build provenance and licence in a manifest (`third-party.json` / `sidecars.lock`, see §3.3). Publish corresponding source archives (or exact upstream source + build-script links/archives) next to each installer release, or mirror on a stable page linked beside the download. For the GPL app itself, publish its complete corresponding source for each distributed version too. |
| **Delivery method for source** (GPLv3 §6(a)–(e)) | For public direct downloads, §6(d) is the clear route: offer object code from a designated place and offer equivalent access to Corresponding Source through the same place at no further charge. §6(c) written offer is only for occasional non-commercial copies and only if received with an offer; do not rely on it for normal release downloads. Source may be on a different server only if clear directions sit next to the object code and access is equivalent. | On the release page/installer page, put the source archive(s) or a `SOURCE-OFFER.txt` right next to the installer. `SOURCE-OFFER.txt` states exactly where each component's source and build scripts can be downloaded, with version/tag and checksum. **A private repo URL is not compliance for recipients** — if the app repo stays private, attach source ZIPs to the release or provide recipient access/offer. Keep source available for as long as needed to satisfy the obligation. |
| **No additional restrictions** (GPLv3 §10, §11) | Do not add EULA, DRM, licence terms or technical measures that forbid what GPLv3 allows on the GPL parts (e.g. reverse engineering for debugging, modifying the GPL sidecars) or that impose extra restrictions. Patent licences cannot restrict GPL rights. | Keep any EULA/terms minimal and non-conflicting; do not lock/verify the GPL sidecars at runtime in a way that prevents replacing them with modified builds; do not copy GPL code into a proprietary wrapper; do not bundle `--enable-nonfree` builds; do not impose trademark restrictions beyond normal nominative credit. |
| **Modified files marked** (GPLv3 §5) | If we modify mpv/FFmpeg sources, modified files must carry prominent change notices and the modified work must be licensed under GPLv3 with source provided. | Ship unmodified official/third-party release binaries and pass CLI flags only. If a patch is ever unavoidable, keep the patch in the repo, record it in `third-party-notices`, ship modified source under GPLv3, and update the licence/version manifest. |
| **Installation Information / anti-tivoization** (GPLv3 §6, "User Product") | Installation Information duties apply when conveying object code in/with/for a **User Product** (consumer device) where possession is transferred. A normal Windows 10/11 PC desktop application is not a "User Product" in that sense, so this is generally not triggered. | No TPM/DRM/signing lock that prevents installing modified GPL builds; keep the app installable from normal installers and sidecars replaceable. Revisit only if the app is ever shipped on a locked-down consumer device/appliance. |
| **Other dependency licences** (OFL 1.1, MIT, Apache-2.0) | OFL requires copyright + licence text and unmodified fonts (or renamed if modified); MIT requires copyright + permission notice in all copies/substantial portions; Apache-2.0 requires licence + NOTICE where present. | Bundle `OFL.txt` for Inter, `LICENSE` for Phosphor, and generated crate/JS notices in `licenses/`; include them in the installer and list main ones in the Licences dialog. Keep FFmpeg spelling correct; do not claim ownership of upstream components. |

### 3.3 Files and release process to ship

| Artefact | Location | Contents | Who / when |
| --- | --- | --- | --- |
| **`LICENSE`** | Repo root; copied into installer `licenses/GPL-3.0.txt` | Full GNU GPL v3 text for the app (and a short `NOTICE`/README line: "Media Player is free software under GPL-3.0-or-later"). | One-time; review if licence changes. |
| **`THIRD-PARTY-NOTICES.md`** (and its machine-readable source, e.g. `third-party.json`) | Repo root/docs; shipped in installer resources and opened/rendered by the Licences dialog | Human-readable sections for Media Player, mpv, FFmpeg/FFprobe, fonts/icons, framework/crates, yt-dlp only if shipped. Each component: name, plain-language role, exact version/build, copyright, licence identifier, source URL/offer. Generated or validated from the manifest, not hand-maintained prose that drifts. | Regenerated/checked on every dependency or sidecar bump before release. |
| **`licenses/` folder** | Repo and installed app directory/installer resources | Full texts: `GPL-3.0.txt`; mpv `Copyright` + `LICENSE.GPL` (and any other licence files from its archive); FFmpeg `COPYING.GPLv3`, `COPYING.LGPLv2.1`, `LICENSE`/README from the gyan archive; Inter `OFL.txt`; Phosphor `LICENSE`; generated Rust/JS notices; yt-dlp notices only if bundled. | Copied from the exact downloaded archives during the build; release check asserts files exist and match pinned component versions. |
| **`SOURCE-OFFER.txt`** | Next to installer on release page and inside `licenses/` | Exact source URLs/tags and/or attached source archive filenames for Media Player, mpv build and FFmpeg build (plus build scripts/flags, patches if any), with SHA-256 of binaries and source archives; instructions for obtaining source at no extra charge. | Updated on every release; checked to be accessible without a private credential. |
| **Release gate in the release script** | Build/release tooling | Mirrors MarkIt's release gate style: refuse to publish when notices version != pinned sidecar version, when source archive/offer is missing, when licence files are missing, or when the changelog entry for the exact version is missing `[S: MarkIt docs/RELEASING.md]`. | Every release. |

**Private-repo note.** MarkIt keeps its repo private and ships installers through signed GitHub releases; that works for MarkIt because MarkIt has no third-party GPL executables or separate GPL source obligation. For Media Player, the GPLv3 components make distribution trigger source obligations. If the Media Player repo must stay private, attach source archives (app source if the app is GPL, plus exact mpv/FFmpeg sources and build scripts) to every release or provide equivalent recipient access and a written offer; never point recipients only at a private repository they cannot read `[S: tech-stack §8.2]`.

### 3.4 Licences dialog: structure and copy

**Structure.** One modal dialog opened from About → Licences (title: **Licences**), ~720–800 px wide inside the Settings window, max-height ~80% with internal scroll; flat `surface` background, `elevated` rows, 12 px radius, Esc/Close returns to About. No tabs needed at this size — a single scrollable list with the app section first, then third-party components. Full licence texts expand inline or open a read-only scroll pane; `Source code`/source-offer links open the default browser. Licence text must be fully available offline from bundled files; do not ship a dialog that only links to a website.

```text
Licences                                              [×]
┌──────────────────────────────────────────────────────────┐
│ Media Player                                             │
│ GPL-3.0-or-later · Copyright © 2026 <copyright holder>  │
│ Free software — no warranty. You may convey this work   │
│ under the GNU GPL v3 or later.                           │
│ [ View licence ]  [ Source code ]                        │
├──────────────────────────────────────────────────────────┤
│ mpv 0.42.x                                               │
│ Playback engine: plays video, audio and subtitles.      │
│ GPL-3.0-or-later · Copyright © mpv/MPlayer/mplayer2 ... │
│ [ View licence ]  [ Source code ]                        │
├──────────────────────────────────────────────────────────┤
│ FFmpeg 9.1 · FFprobe 9.1                                 │
│ Decodes media formats for playback and media tools;      │
│ reads technical details from media files.                │
│ GPL-3.0-or-later · Copyright © FFmpeg developers         │
│ [ View licence ]  [ Source code ]                        │
├──────────────────────────────────────────────────────────┤
│ Fonts and icons                                          │
│ Inter — SIL OFL 1.1 · Phosphor Icons — MIT               │
│ [ View licence ]                                         │
├──────────────────────────────────────────────────────────┤
│ Rust crates and other libraries                          │
│ Open-source notices for the app framework and crates.    │
│ [ View notices ]                                         │
└──────────────────────────────────────────────────────────┘
```

**Exact copy for the app section (use standard GPLv3 notice):**

```text
Media Player
GPL-3.0-or-later
Copyright © 2026 <copyright holder>

This program is free software: you can redistribute it and/or modify it under
the terms of the GNU General Public License as published by the Free Software
Foundation, either version 3 of the License, or (at your option) any later
version.

This program is distributed in the hope that it will be useful, but WITHOUT ANY
WARRANTY; without even the implied warranty of MERCHANTABILITY or FITNESS FOR A
PARTICULAR PURPOSE. See the GNU General Public License for more details.

[ View licence ]   [ Source code ]
```

**Component row copy (plain-language, no unexplained jargon):**

| Component row | Role line (plain English) | Licence line | Links |
| --- | --- | --- | --- |
| **mpv 0.42.x** | `Playback engine: plays video, audio and subtitles.` | `GPL-3.0-or-later · Copyright © mpv, MPlayer and mplayer2 contributors.` (exact holder from build's `Copyright`) | `View licence` (GPL + mpv copyright), `Source code` (exact build source/offer) |
| **FFmpeg 9.1** | `Decodes audio and video formats for playback and media tools.` | `GPL-3.0-or-later · Copyright © FFmpeg developers.` (exact holder from `COPYING`/archive) | `View licence`, `Source code` |
| **FFprobe 9.1** (only if listed separately) | `Reads technical details from media files.` | `GPL-3.0-or-later · Copyright © FFmpeg developers.` | `View licence`, `Source code` |
| **Inter** (only if bundled) | `Interface fallback typeface.` | `SIL Open Font License 1.1 · Copyright © 2016 The Inter Project Authors.` | `View licence` (OFL.txt) |
| **Phosphor Icons** | `Interface icons.` | `MIT · Copyright © 2023 Phosphor Icons.` | `View licence` |
| **yt-dlp** (only if shipped) | `Plays supported online video links.` | `GPL-3.0-or-later · Copyright © yt-dlp contributors.` (PyInstaller build) | `View licence`, `Source code` |
| **Rust crates and other libraries** | `Open-source notices for the app framework and libraries.` | `MIT / Apache-2.0 and others — see notices.` | `View notices` (renders generated notices / opens `THIRD-PARTY-NOTICES.md`) |

**Intro line under the dialog title (optional, one line):** `Media Player uses open-source software. Licence texts and source links are included below.`  
**Footer:** `Close` only. Do not put a "Built with…" badge in the dialog header; the mpv and FFmpeg rows themselves are the credit, with a role so a non-technical user can understand what each one is.

### 3.5 Where "Built with mpv · FFmpeg" may appear

- **No** on the About card, header, splash, sidebar foot, Home, installer first page or any marketing-style badge.
- **Yes** inside **Licences** as the `mpv` and `FFmpeg` component rows (role + version + licence + source), and at the top of `THIRD-PARTY-NOTICES.md` if a one-sentence summary helps: e.g. `Media Player uses open-source software, including mpv (playback) and FFmpeg (media decoding and conversion).`
- **Optional:** release notes when an engine update matters (e.g. "Updated playback engine for HDR fixes"), README/website credits, and a future diagnostics/Media information panel. None of these belong on About's first screen.

---

## 4. Version naming: Alpha 1 and date builds

The to-do asks for **`Alpha 1`, `Alpha 1.1`, `Alpha 1.2`, then dated versions like MarkIt** `[S: to-do lines 93, 99]`. The version stored in `package.json`, `src-tauri/Cargo.toml`, `tauri.conf.json` and `latest.json` must remain valid semver so the Tauri updater orders builds correctly; the friendly label is a display mapping `[S: MarkIt RELEASING.md; MarkIt index.html markitVersionText]`.

| Stage | Version in files / manifest (semver) | About display | How it is produced / rules |
| --- | --- | --- | --- |
| **First alpha** | `1.0.0-alpha.1` (or `0.1.0-alpha.1` if preferred; choose once and stay consistent) | `Alpha 1 · build 2026.12.19` | Display name `Alpha N` is mapped from `1.0.0-alpha.N`; build date is the real compile date in `YYYY.MM.DD`, embedded at build time. |
| **Next alpha builds** | `1.0.0-alpha.1.1`, `1.0.0-alpha.1.2`, … | `Alpha 1.1 · build 2026.12.20`, `Alpha 1.2 · build 2026.12.22` | Each distributed build gets its own label and semver build identifier; `alpha.1` < `alpha.1.1` < `alpha.1.2` < `1.0.0` in semver, so the updater offers them in order. Do not re-upload a different installer under an already-used alpha version string. |
| **Date builds (after alpha, MarkIt style)** | MarkIt CalVer `YY.M.D-N`: e.g. `26.12.19-1`, second release same day `26.12.19-2`; counter is a semver pre-release tag and resets with the day `[S: MarkIt RELEASING.md line 14]` | `v19.12.26` (day.month.year, same rearrangement as MarkIt's `markitVersionText`; no separate build-date suffix) | Store `YY.M.D` order (not `DD.MM.YY`) because semver compares it across month changes; display `DD.MM.YY`. The same-day `-N` counter stays in version files/tags/manifest so every same-day release is strictly newer to the updater; MarkIt hides the counter in the header (`v07.10.26` for `26.10.7-2`). |

**Build-date rules.**

- Never hard-code `build 2026.12.19` in HTML/mockup fallbacks that ship. Add a build-time constant (e.g. `build.rs` emitting `cargo:rustc-env=BUILD_DATE=YYYY.MM.DD`, honoring `SOURCE_DATE_EPOCH` if reproducible builds are wanted) and read it in the About page. If the date is unknown (e.g. a raw dev run), omit the `· build …` suffix rather than showing a fake date.
- Read the version at runtime from Tauri (`app.getVersion()`), as MarkIt does, so bumping `tauri.conf.json` updates About without touching frontend source `[S: MarkIt index.html 21743–21775]`. MarkIt's fallback markup `v09.10.26` shows why shipping a hard-coded fallback is only a probe/crash guard, not a real source.
- Keep one source of truth: release script bumps the version files and manifest together (MarkIt bumps `package.json`, `tauri.conf.json`, `Cargo.toml`, verifies all three, then `latest.json`), and also verifies the third-party notices/manifest versions.
- The alpha status must stay visible in About, the installer and the update prompt (e.g. `Update available · Alpha 1.1`); testers need to know they are on an alpha. Once date builds begin, keep the MarkIt date label and do not mix `Alpha …` and `vDD.MM.YY` in the same line.
- Changelog entries are keyed to the exact version string (MarkIt requires a localized entry for every release and shows it once after a version change); keep that rule for Alpha and date builds alike.

---

## 5. Recommended About page for the neutral Settings

**Rules preserved from `settings-ia.md` §3–§5:** opaque flat `--bg`, `surface` cards with 12 px radius and 1 px hairline, no gradients/blur/shadows, 24/32 700 page heading "About", two 472 px columns with 24 px gutter at 1280 px, all strings in locale files, immediate behaviour, no filler. At widths below 1160 px the two columns collapse to one scrollable column. Minimum window height stays 500 px; card count is unchanged.

### 5.1 Layout at 1280 px

```text
About                                               (heading, 56 px block)
┌──────────────────────────────┐  ┌──────────────────────────────┐
│ [logo mark 56]  Media Player │  │ Licences                     │
│                 Alpha 1 ·    │  │ Media Player licence         │
│                 build        │  │ GPL-3.0-or-later · No        │
│                 2026.12.19   │  │ warranty.                    │
│                              │  │                    [View licence] │
│                              │  ├──────────────────────────────┤
└──────────────────────────────┘  │ Third-party licences         │
┌──────────────────────────────┐  │ Open-source components       │
│ Updates                      │  │ included with Media Player.  │
│ ✓ Up to date                 │  │                  [View licences] │
│   Checked just now           │  └──────────────────────────────┘
│ [ Check for updates ]        │
│ Downloads from GitHub        │
│ Releases.                    │
└──────────────────────────────┘
```

**Card assignments:** left = **App** identity card + **Updates** card; right = **Licences** card (rows: `Media Player licence`, `Third-party licences`, separated by a hairline). The old "Licences and credits" heading and the `Built with mpv · FFmpeg` row disappear. The App licence row replaces the removed Built-with row in the same position so the card height does not grow.

**Visual specs (reuse `settings-ia.md` §3.2):**

- **App card:** logo mark 56 px in accent/Ion Prism gradient; product name 22/28 700 `text`; version line 13/18 `muted`, tabular numerals. Optional `title` tooltip on version line shows full semver/architecture for support (e.g. `1.0.0-alpha.1 · x64`).
- **Updates card:** heading 14/20 600; status row 14/20 600 with 17 px check-circle icon in `success` (or update icon in `accent` when available, spinner when checking, danger icon when error); last-checked line 12/16 `muted`; primary button 40 px tall, 10 px radius, accent fill/`ink` label (gradient is reserved for Player CTAs per `settings-research.md`; keep solid accent in Settings); helper 12/16 `muted`; link/buttons inside errors use `accent` text, not a modal OK box.
- **Licences card:** heading 14/20 600; each row title 14/20 600, helper 12/16 `muted`, trailing soft button 36 px (`elevated` fill, 1 px `hairline-el`, 10 px radius, 13/18 600) or accent text link for the licence row if the card feels button-heavy. Keep both as soft buttons for consistent hit targets and screen-reader names ("View Media Player licence", "View third-party licences").
- **Licences dialog:** modal within the window, same flat neutral tokens, title "Licences" 18/24 600, close button 36 px, sections as `surface`/`elevated` rows, scrollable body, focus trap and Esc-to-close; licence text uses a readable system/mono stack and is selectable/copyable.

### 5.2 Exact strings and states

| Location | Element | Exact English copy | When shown / behaviour |
| --- | --- | --- | --- |
| App card | Product name | `Media Player` | Neutral placeholder until the final name is chosen. Never use PlayAria in Settings. |
| App card | Version line (alpha) | `Alpha 1 · build 2026.12.19` | Generated from semver label + real compile date; examples `Alpha 1.1 · build 2026.12.20`. |
| App card | Version line (date builds) | `v19.12.26` | Generated from CalVer `26.12.19-1` → day.month.year, MarkIt style; no extra build-date suffix. |
| Updates card | Heading | `Updates` | Always. |
| Updates card | Status — up to date | `Up to date` | With check-circle icon in `success`; subline shows last check time. |
| Updates card | Status subline — up to date | `Checked just now` / `Checked 2 minutes ago` / `Checked yesterday` (localized relative time) | Derived from last successful check timestamp; replaces "Checked just now" text after time passes. If auto-check has not completed yet, show `Checking for updates…` instead of falsely claiming Up to date. |
| Updates card | Status — checking | `Checking for updates…` | Inline spinner; button disabled and labelled `Checking…` (avoid a second spinner in the status row and button at once — put spinner in the button while checking). |
| Updates card | Status — available | `Update available · Alpha 1.1` | Update icon in `accent`; version label uses the friendly label of the newer version (Alpha or `vDD.MM.YY`). Button becomes `Install update`. |
| Updates card | Status — error | `Couldn't check for updates` | Danger/muted icon; subline `Check your connection and try again.`; button becomes `Try again` (or stays `Check for updates`), never a bare OK dialog. |
| Updates card | Primary button — idle/up-to-date | `Check for updates` | Accent primary; checks immediately; on success updates status + subline; on available promotes to `Install update`. |
| Updates card | Primary button — available/downloading | `Install update` → `Downloading… 42%` → `Restart to update` (only if a manual restart is required; Tauri NSIS passive install exits and relaunches automatically) | MarkIt shows progress only in the button tooltip and auto-relaunches; in our Settings surface the progress can sit in the button label since the button is the only action. Disable the button while downloading. |
| Updates card | Secondary status during available | `Alpha 1.1 · <size>` optional | Only if real size is available; omit rather than invent. Release notes can open in the install step or a changelog dialog; don't add a separate card. |
| Updates card | Helper | `Downloads from GitHub Releases.` | Always under the button. |
| Licences card | Heading | `Licences` | Replaces "Licences and credits". |
| Licences card | Row 1 title | `Media Player licence` | Always. |
| Licences card | Row 1 description | `GPL-3.0-or-later · No warranty.` | Always if the app ships under GPL-3.0-or-later (planned). If the app ever ships proprietary with separate sidecars, replace with a truthful third-party-only card and omit this row. |
| Licences card | Row 1 button | `View licence` (accessible name: `View Media Player licence`) | Opens Licences dialog at the Media Player section; app section shows copyright, no-warranty statement, `View licence` (GPLv3 text) and `Source code`. |
| Licences card | Row 2 title | `Third-party licences` | Always. |
| Licences card | Row 2 description | `Open-source components included with Media Player.` | Always; does not mention mpv/FFmpeg by name on the About surface. |
| Licences card | Row 2 button | `View licences` (accessible name: `View third-party licences`) | Opens the Licences dialog; component rows give roles, versions, copyright, licence text and source links for mpv, FFmpeg/FFprobe, fonts/icons, crates, plus yt-dlp only when shipped. |

### 5.3 Optional links once public (not in Alpha 1)

Do not ship dead links during Alpha 1. When a public website, public source repository/source page, or privacy policy exists, add one compact **Links** card below Licences (or a single trailing row inside the right column) with 40 px text rows/links, in this priority order:

| Row | Exact label | Destination | Condition |
| --- | --- | --- | --- |
| 1 | `Website` | Product/landing page | Only when a real public page exists. |
| 2 | `GitHub` (or `Source code`) | Public repo or release/source-offer page | Only when the link works without a private credential; otherwise the Licences dialog's `Source code` buttons carry the source offer. |
| 3 | `Privacy policy` | Short policy page | Only when a policy exists; if the app only checks GitHub Releases for updates, the Updates helper already discloses that network use. |

If adding this card pushes beyond the 500 px minimum, size the window to content normally (still well under 720 px) rather than shrinking text or cramming rows.

### 5.4 Behaviour details

- **Auto-check:** silently check 3 seconds after app start and hourly (MarkIt pattern), store last-successful-check time and result; opening About shows the cached state immediately and a manual `Check for updates` always runs a fresh check. Errors from automatic checks stay silent except for a subtle status if the user is on About and no previous result exists.
- **No "Check for updates" on every app launch popup:** only surface updates via the existing header update affordance/About status; install initiates download + Tauri updater, then app restarts into the new build (MarkIt behaviour). If update is available, promote the About button to primary `Install update`.
- **Status text must not duplicate the version** (version is in App card). The update-available state names the target version because that is new information.
- **Licences dialog data source:** load bundled notice metadata (`third-party.json` / generated section) inside the app; never fetch licence text at runtime. `Source code` links open the browser; if the build is offline/portable, the `licenses/` folder and `SOURCE-OFFER.txt` are installed alongside the app.
- **Localization:** all labels live in locale files; existing terms include About → `Про додаток`, Update → `Оновити` (`docs/ukrainian-terms.md`). Keep the GPL legal notice text in English (or legally reviewed translations) and do not machine-translate licence names/holders.

### 5.5 Height budget

`settings-ia.md` §4.5 budget was App 140 + 24 + Updates 148 = 312 px left, Licences and credits ≈ 196 px right, natural window 488 px clamped to **500 px minimum**. The recommended page keeps the same cards and row count: App card unchanged (140), Updates card unchanged or +16 px for the last-checked subline, Licences card swaps one row for one row (≈196 px). Natural height stays ≈488–504 px → **opens at the 500 px clamp**; no filler, no extra card, and at narrower widths both columns collapse to one scrolling column.

---

## 6. Sources

### Local project files (checked 2026-12-19)

- `E:\MediaPlayer\to-do.md` — lines 93, 99 (Alpha 1 → date builds like MarkIt; testing-build versioning), line 161 (remove Built with mpv · FFmpeg from main About page, keep in Licences; research what About should show), lines 148–161 (round 8 Settings notes, sidebar credit).
- `E:\MediaPlayer\docs\research\ui-design\settings-ia.md` — §4.5 About (current card spec, copy, behaviour), §5 height budgets, §6 coverage table.
- `E:\MediaPlayer\docs\designs\src\settings2-about.html` — lines 186–227 (current App, Updates and "Open source licences"/"Built with mpv · FFmpeg" mock markup).
- `E:\MediaPlayer\docs\research\tech-stack.md` — §1 (stack, sidecars, licence choice), §4.1 (mpv sidecar/JSON IPC/`--wid`), §8 (licensing, private repo, compliance checklist).
- `E:\MediaPlayer\docs\research\extras.md` — §2 (gyan.dev FFmpeg release essentials 9.1, GPLv3, licence compliance), §4 (yt-dlp GPLv3+ package).
- `E:\MediaPlayer\docs\research\ui-design\typography-icons.md` — §1 and §3.4 (Inter OFL 1.1, Phosphor MIT, GPL-3.0-or-later app, licences location recommendation).
- `E:\MediaPlayer\docs\ukrainian-terms.md` — About = Про додаток, Update = Оновити.
- `E:\MarkIt\src\index.html` — lines 21743–21775 (`markitVersionText`, `app.getVersion()` version chip), lines 21777+ (What's new dialog + changelog), lines 3209–3213 (`#btn-update`, `#appVersion`).
- `E:\MarkIt\src\updater.js` — lines 1–120 (silent updater loop: 3 s after start + hourly; header update button; one-click download/install/relaunch).
- `E:\MarkIt\docs\RELEASING.md` — lines 1–20 (CalVer `YY.M.D-N` version policy, day-order semver note, release script gates, changelog requirement).
- `E:\MarkIt\src\prefs-dialog.html` — lines 1064–1076 (no About category in Preferences; "Made in Ukraine" credit with heart at sidebar foot).
- `E:\MarkIt\HANDOFF.md` — line 436 (version chip formatting and fallback rationale).

### External sources (URLs)

**GPLv3 / licences**

- GNU General Public License v3 text (`Appropriate Legal Notices` §0, §5(d), §6, §10–11): https://www.gnu.org/licenses/gpl-3.0.html (text used from https://www.gnu.org/licenses/gpl-3.0.txt)
- FFmpeg — License and Legal Considerations (LGPL core, GPL optional parts, About-box checklist, trademark, patent FAQ): https://ffmpeg.org/legal.html
- gyan.dev — FFmpeg builds (latest release 9.1, 2026-11-20; all 64-bit static builds GPLv3): https://www.gyan.dev/ffmpeg/builds/
- Inter font licence (SIL OFL 1.1, Copyright © 2016 The Inter Project Authors): https://github.com/rsms/inter/blob/master/LICENSE.txt
- Phosphor Icons licence (MIT, Copyright © 2023 Phosphor Icons): https://github.com/phosphor-icons/core/blob/main/LICENSE

**VLC**

- VLC master — About/Help dialog implementation (`ui.update->hide()`, version, License/Authors/Credits tabs, build info on click): https://github.com/videolan/vlc/blob/master/modules/gui/qt/dialogs/help/help.cpp
- VLC master — About dialog UI (`Update` row, License/Authors/Credit pages, version/title labels): https://github.com/videolan/vlc/blob/master/modules/gui/qt/dialogs/help/about.ui

**mpv**

- mpv master — `mp_print_version` (version, copyright, build date, libplacebo version, library version check; verbose features): https://github.com/mpv-player/mpv/blob/master/player/main.c
- mpv `Copyright` (GPLv2+ default, LGPLv2.1+ build option and GPL-only files): https://github.com/mpv-player/mpv/blob/master/Copyright
- mpv installation page (Windows builds by shinchiro/zhongfly listed as unofficial third-party builds): https://mpv.io/installation/
- mpv v0.42.0 release notes: https://github.com/mpv-player/mpv/releases/tag/v0.42.0

**Spotify**

- Spotify Support — Checking your Spotify app version (Windows: Help → About Spotify pop-up, version under logo; mobile Settings → About): https://support.spotify.com/us/article/checking-spotify-app-version/
- Spotify Support — Updating your Spotify app (desktop blue dot by profile picture → Update Spotify now): https://support.spotify.com/us/article/updating-spotify/

**Apple Music / Apple TV for Windows**

- Apple Music User Guide for Windows — Welcome (settings/guide scope): https://support.apple.com/guide/music-windows/welcome/windows
- Apple Music User Guide for Windows — Install the Apple Music app (Microsoft Store installation): https://support.apple.com/guide/music-windows/install-the-apple-music-app-mus19e7bc658/windows
- Apple Music User Guide for Windows — Change settings in Apple Music (panes: General, Playback, Restrictions, Files, Advanced; no About pane): https://support.apple.com/guide/music-windows/change-apple-music-settings-mus0fb1b421b/windows
- Apple TV App User Guide — Welcome and table of contents (Windows panes: General, Playback, Restrictions, Files, Advanced, Apple Account; no About pane): https://support.apple.com/guide/tvapp/welcome/web (Windows variant: https://support.apple.com/guide/tvapp-windows/welcome/windows)
- Apple Music User Guide for Windows — Copyright and trademarks: https://support.apple.com/guide/music-windows/copyright-and-trademarks-apd2185d6ee5/windows

**VS Code**

- VS Code main — `createNativeAboutDialogDetails` (version, commit, date, Electron, ElectronBuildId, Chromium, Node.js, V8, Copilot versions, OS): https://github.com/microsoft/vscode/blob/main/src/vs/platform/dialogs/electron-browser/dialog.ts
- VS Code main — native About dialog handler (Copy and OK buttons; copy writes clean details): https://github.com/microsoft/vscode/blob/main/src/vs/workbench/electron-browser/parts/dialogs/dialogHandler.ts
- VS Code main — desktop dialog contribution (creates About details and calls `showAboutDialog`): https://github.com/microsoft/vscode/blob/main/src/vs/workbench/electron-browser/parts/dialogs/dialog.contribution.ts
- VS Code main — Help actions (`View License` opens licence URL): https://github.com/microsoft/vscode/blob/main/src/vs/workbench/browser/actions/helpActions.ts
- VS Code main — `product.json` (`licenseName`, `licenseUrl`): https://github.com/microsoft/vscode/blob/main/product.json

**Discord**

- Discord Support — Minimum Client Version Requirements for Voice Chat (desktop version at very bottom of User Settings): https://support.discord.com/hc/en-us/articles/38025123604631-Minimum-Client-Version-Requirements-for-Voice-Chat
- Discord Support — Discord Troubleshooting Guide (update: Check for updates in Settings > App Settings; fresh install from discord.com): https://support.discord.com/hc/en-us/articles/31623498041623-Discord-Troubleshooting-Guide

**Telegram Desktop**

- tdesktop dev — `about_box.cpp` (About box layout, clickable version → changelog/download, API/GPL/GitHub/FAQ paragraphs, architecture suffix): https://github.com/telegramdesktop/tdesktop/blob/dev/Telegram/SourceFiles/boxes/about_box.cpp
- tdesktop dev — English language strings (`lng_about_version`, `lng_about_text1..3`): https://github.com/telegramdesktop/tdesktop/blob/dev/Telegram/Resources/langs/lang.strings

**Windows 11 apps — Windows Terminal**

- Windows Terminal main — `AboutDialog.xaml` (name/version, update checking/available states, links: Source code, Documentation, Release notes, Privacy policy, Third-Party notices): https://github.com/microsoft/terminal/blob/main/src/cascadia/TerminalApp/AboutDialog.xaml
- Windows Terminal main — `AboutDialog.cpp` (version binding, update check once per day via Store/package APIs, third-party notices action): https://github.com/microsoft/terminal/blob/main/src/cascadia/TerminalApp/AboutDialog.cpp
- Windows Terminal main — en-US resources (exact About dialog strings): https://github.com/microsoft/terminal/blob/main/src/cascadia/TerminalApp/Resources/en-US/Resources.resw

**Updater / release references**

- Tauri v2 updater plugin documentation: https://v2.tauri.app/plugin/updater/
- GitHub Docs — About releases: https://docs.github.com/en/repositories/releasing-projects-on-github/about-releases
