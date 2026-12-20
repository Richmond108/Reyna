# Product name research — Round 4: names that sound like software, not characters

Checked live: **2026-12-19 15:16 UTC**. Working folder: `E:\MediaPlayer\docs\research`. Prior rounds: [naming.md](naming.md), [naming-round2.md](naming-round2.md), [naming-round3.md](naming-round3.md).

## Brief and what changed in round 4

Richard rejected every Round 3 name — **Orvona, Solvielle, Lyriesse, Mavrella, Zentessa, Quovela, Talvielle, Quovara** — as sounding like fantasy characters, not apps. He wants a name for an **app**, with the confidence and clarity of real consumer software and developer tools.

Round 4 therefore changes direction completely:

- **No invented romance/fantasy names.** No `-vielle`, `-esse`, `-ella`, `-essa`, `-ora`, `-ara`, `-ia`, `-a` endings that make a word sound like a heroine or a perfume.
- **No translated Ukrainian dictionary words** and no Ukrainian-word respellings. Rounds 1–3 already ruled those out.
- **No `Play + word`** unless it is genuinely natural; this round uses none.
- **No obvious clones** of Spotify, YouTube, VLC, mpv, Plex, Kodi or IINA.
- **No existing famous apps.** The shortlist was exact-phrase web-screened for collisions.
- **Software/product brand first:** 1–3 syllables, 5–10 letters, concrete English words or a short hard-consonant coinage, easy to say, type and spell in Latin letters, and confident in a Windows taskbar, installer, repo and CLI.

---

## What real app and developer-tool names actually do

The point of studying real names is not to copy them; it is to see which **patterns** make a word read as software.

| Family | Real examples studied | What it teaches | What Round 4 borrows |
|---|---|---|---|
| **Apple built-ins** | Pages, Numbers, Keynote, Freeform, Preview, Shortcuts, Journal, Photos, Music, TV, Finder, Time Machine, Handoff, AirPlay | Plain, concrete English nouns and compounds. No fantasy, no cute suffixes, no explaining the feature twice. | Clear nouns/compounds with one obvious job. |
| **Consumer media and audio** | Spotify, Discord, VLC, HandBrake, Plex, Infuse, IINA, Kodi, MusicBee, Winamp, AIMP, foobar2000, PotPlayer, MPC-HC, mpv, Windows Media Player | The strongest names are either **short coined brands** (Spotify, Plex, Kodi, IINA), **verb names** (Infuse), or **concrete tool compounds** (HandBrake, MusicBee, QuickTime). None sounds like a person. | Concrete compounds (`ReelCrate`, `LoudDeck`, `FlickStep`) and hard-consonant coinage (`Cliplex`). |
| **Developer tools** | Linear, Arc, Raycast, Figma, Notion, Obsidian, Vercel, Warp, Cursor, Loom, Prisma | Short, hard consonants, 1–3 syllables, a useful metaphor or a clean coined word. They look like something you can type in a terminal. | `FrameClock`, `FrameRig`, `Cliplex`; names that survive lowercase and CLI use. |
| **MarkIt-style functional names** | MarkIt, HandBrake, Shutter Encoder, LosslessCut, Subtitle Edit | A plain job description can be a brand if it is short and rhythmic. | `FlickStep`, `TrackStep`, `FrameClock`. |

### Round 4 house rules

1. **1–3 syllables, 5–10 letters** where possible.
2. **Hard consonants or concrete English words** at the front; avoid soft vowel-only openings.
3. **Reads as an app, a tool or a product** — not a given name, surname, fantasy heroine or perfume.
4. **Spells after one hearing**; no apostrophes, silent letters or heavy clusters.
5. **Fits the taskbar, installer, `.exe`, repo and npm package**; lowercase forms should look natural.
6. **Safe for English and Ukrainian speakers**: predictable Latin letters, no Ukrainian dictionary words.

---

## Explicit rejections

### 1. Round 3 names — rejected as character / fantasy names

| Name | Why it fails as an app name |
|---|---|
| Orvona | Fantasy-sounding `-vona` and final `-a`; reads as a heroine or a place, not software. |
| Solvielle | `Sol-` + French `-vielle`; decorative film-title/fantasy-romance shape. Perfume or character, not app. |
| Lyriesse | Lyrical `Lyri-` + `-esse`; sounds like a fantasy bard or a skincare line. |
| Mavrella | Italianate `-rella`; reads as a feminine given name or a boutique brand. |
| Zentessa | `Zen` + `-tessa` (contessa); regal character name, not software. |
| Quovela | `Quo-` + `-vela`; soft, flowing, romance-language character shape. |
| Talvielle | `-vielle` again; storybook/cinematic character, not a product. |
| Quovara | `Quo-` + `-vara`; invented fantasy proper noun. |

### 2. Earlier rejected directions — still rejected

- **Ukrainian dictionary words/transliterations:** `Lirnyk`, `Zhayvir`, `Pohliad`, `Sayivo`, `Lyleia`, `Svitylo`, `Polonina`, `Zhayveer`, `Prominets`, `Obiektyv`, etc.
- **`Play + word`:** `PlayTray`, `PlayKit`, `PlayCove`, `PlayBin`, `PlayAria`.
- **Soft/feminine `Lumi` family:** `Lumi`, `Lumio`, `Lumira` (taken or too soft), `Lyrielle`, `Aryne`.
- **Person/character style:** any `-smith`, `-wright`, `-mason`, `-miller` compound or single-name coinage was not proposed, because it reads as a person rather than a product.

### 3. Free on the checks but rejected in web screening

These names passed the three availability checks (unless a status says otherwise), but had an existing app, product, or active same-space project. They are **not** shortlisted.

| Name | `github.com/<name>` / `Richmond108/<name>` / npm | Why rejected |
|---|---|---|
| Playhead | 200 / 404 / 200 | GitHub and npm taken; also a standard media term. |
| ClipDeck | 200 / 404 / 404 | GitHub handle taken. |
| FrameDeck | 404 / 404 / 200 | npm package taken. |
| WaveBench | 200 / 404 / 404 | GitHub handle taken. |
| CueDeck | 404 / 404 / 404 | Several existing apps: flashcards, live-event control, App Store backing-track/stem player. |
| ReelDeck | 404 / 404 / 404 | Existing browser app, Chrome extension and ReelDeck Studio. |
| ToneDeck | 404 / 404 / 404 | Existing Mandarin-tone app, guitar-tone brand and LUT/photo tool. |
| ClipMill | 404 / 404 / 404 | Existing AI video clippers (`clipmill.tech`, `clipmill.app`) and a clipboard product. |
| FrameMill | 404 / 404 / 404 | Existing open-source `framemill` sprite-sheet tool on GitHub/PyPI. |
| FrameBench | 404 / 404 / 404 | Existing framing-calculator app, stop-motion app and research benchmark. |
| FrameStep | 404 / 404 / 404 | Existing iOS frame-by-frame video player and browser extension. |
| FrameGrab | 404 / 404 / 404 | Several existing frame-extractor apps, extensions and libraries. |
| ReelMill | 404 / 404 / 404 | Existing Telegram video-editing app and a marketing agency. |
| ToneMill | 404 / 404 / 404 | Existing studio-equipment shop, Blue Man Group instrument and design template. |
| ReelShelf | 404 / 404 / 404 | Existing movie & TV tracker app on the App Store. |
| FilmShelf | 404 / 404 / 404 | Existing film apps, social app and physical-media directory. |
| TrackShelf | 404 / 404 / 404 | Existing music-companion app on Google Play. |
| TuneShelf | 404 / 404 / 404 | Existing local music player on the App Store and Google Play. |
| TuneCrate | 404 / 404 / 404 | Multiple existing GitHub music apps. |
| VidDeck | 404 / 404 / 404 | Existing GitHub video-library viewer and itch.io media deck. |
| MixDeck | 404 / 404 / 404 | Numark Mixdeck is an established DJ controller; "mix deck" is generic DJ vocabulary. |
| FrameCrate | 404 / 404 / 404 | Existing FrameCrate Studio / TapTap project. |
| ClipDock | 404 / 404 / 404 | Existing video-downloader app (`clipdock.video`) and clipboard apps. |
| ClipShelf | 404 / 404 / 404 | Existing Windows/macOS clipboard apps. |
| ClipMark | 404 / 404 / 404 | Existing macOS clipboard manager. |
| ClipBench | 404 / 404 / 404 | Existing local AI video-clipping app (`clipbench.app`). |
| ReelScope | 404 / 404 / 404 | Existing App Store video player named ReelScope plus Reels analytics tools. |
| ClipScope | 404 / 404 / 404 | Existing App Store video player named ClipScope plus other apps. |
| MixBench | 404 / 404 / 404 | Existing GPU benchmark and mixed-modality research benchmarks. |
| FilmBench | 404 / 404 / 404 | Existing research benchmark for cinematic video generation. |
| ReelBench | 404 / 404 / 404 | Existing research benchmark and Reelbench AI studio. |
| SyncBench | 404 / 404 / 404 | Existing research benchmarks and CockroachDB `syncbench`. |
| Cineum | 404 / 404 / 404 | Existing "Cineum - Cannes" cinema app on the App Store and Google Play. |
| ToneBench | 404 / 404 / 404 | Existing ToneBench audio tools, browser SFX workbench and AI-writing benchmark. |
| SoundBench | 404 / 404 / 404 | Existing SoundBench audio converter/editor site, BSS Soundbench and Stoatworks SoundBench. |
| MotionDeck | 404 / 404 / 404 | Existing Blender motion add-on, SuperUtils screen recorder and gym/ops software. |
| FlickDeck | 404 / 404 / 404 | Multiple existing apps (flashcards, Wear OS gesture app, Framer component). |
| FlickMill | 404 / 404 / 404 | `flickmill.com` online converter (direct competitor) and a production studio. |
| FlickDock | 404 / 404 / 404 | Existing Windows desktop dock app. |
| FlickVault | 404 / 404 / 404 | YouTube movie channel "Flick Vault" with a large audience. |
| MixMill | 404 / 404 / 404 | Existing audio specialist, industrial mixer brand and a Reddit app called MixMill. |

**Rejected as too generic, too close to a famous app, or too soft:** `VidHub` (existing media player), `CineHub`, `StreamHub`, `MediaFlow`, `PlayHub`, `AudioDeck`, `SoundDeck`, `MovieBox`, `FilmBox`, `ClipBox`, `-hub` names, `Playrix` (famous game company), `Plyx` (too close to Plex), and any `-io` word that just appends `io` to `play`, `stream`, `media`, `video` or `audio`.

### 4. Latin/Greek-root single words — checked and mostly unavailable

The obvious short Latin/Greek media roots were tested and failed the handle/package check, or collided on the web: `Videre`, `Audire`, `Motus`, `Sonus`, `Visus`, `Auditus`, `Sonitus`, `Kine`, `Kinet`, `Kineto`, `Kinema`, `Kinemo`, `Lumen`, `Lumis`, `Optiq`, `Optix`, `Photonic`, `Timbre`, `Cantus`, `Audiom`, `Framio`, `Framiq`, `Vidaro`, `Sonito`, etc. **Cineum** was free on the three checks but already exists as the Cineum Cannes cinema app. Round 4 therefore keeps the short-root idea in a **coined/clipped** form (`Cliplex`, `VidMill`, `VidMark`) rather than forcing a taken Latin dictionary word.

---

## Availability method

Live HTTP checks on **2026-12-19 (UTC)**:

- **GitHub handle:** `https://github.com/<name>` — **404** = no user or organisation at that handle (free); **200** = taken.
- **Repo under Richmond108:** `https://github.com/Richmond108/<name>` — **404** = no public repo at that name (free); **200** = repo exists.
- **npm package:** `https://registry.npmjs.org/<name>` — **404** = no package document for that lowercase name (free); **200** = taken.
- Status in the tables is shown as **`github / Richmond108 / npm`**; all 45 candidates in the pool below returned **404 / 404 / 404** in the final live check at **2026-12-19 15:16 UTC**.
- **Web screening:** the ten shortlisted names were searched as exact phrases on 2026-12-19 to check for existing apps, products or famous brands. Small or non-app uses are noted honestly under each shortlisted name; none is a known media player or famous app.
- **Limits:** unauthenticated checks cannot see private repos or reserved names. The GitHub REST API cross-check was not available at the end of this session (unauthenticated quota exhausted, HTTP 403), so availability below rests on the three required live HTTP checks. Availability can change; claim the GitHub handle, repo and npm name while logged in before announcing the name.
- Reserve candidates in the pool were availability-checked but **not all** received a full web/trademark screen; run that before choosing one.

---

## Candidate pool — 45 fresh app-style names, all 404 / 404 / 404

★ = shortlisted (all 404 / 404 / 404 and exact-phrase web-screened). Style labels describe the naming approach, not a category limit.

### A. Clean English compounds — consumer, media-library and deck names

| Name | Say | Style | `github.com/<name>` | `Richmond108/<name>` | npm | Note |
|---|---|---|---|---|---|---|
| **ReelCrate** ★ | REEL-krayt | Media library compound | 404 | 404 | 404 | **Shortlist #2.** Reels + crate; alliterative, app-like. |
| **FlickCrate** ★ | FLIK-krayt | Consumer compound | 404 | 404 | 404 | **Shortlist #6.** "Flicks" + crate. |
| FilmCrate | FILM-krayt | Movie library compound | 404 | 404 | 404 | Reserve; minor 3D-asset studio/page uses, no app. |
| **TrackCrate** ★ | TRAK-krayt | Music library compound | 404 | 404 | 404 | **Shortlist #3.** Crate-digging music cue. |
| **LoudDeck** ★ | LOWD-dek | Audio deck compound | 404 | 404 | 404 | **Shortlist #5.** Bold, audio-first. |
| **MixShelf** ★ | MIKS-shelf | Audio library compound | 404 | 404 | 404 | **Shortlist #9.** Shelf of mixes and tracks. |
| **FlickPilot** ★ | FLIK-PY-lot | Consumer app compound | 404 | 404 | 404 | **Shortlist #10.** Pilot your flicks. |
| FilmPilot | FILM-PY-lot | Consumer app compound | 404 | 404 | 404 | Reserve. |
| FlickCase | FLIK-kays | Library compound | 404 | 404 | 404 | Reserve. |
| FlickNest | FLIK-nest | Library compound | 404 | 404 | 404 | Reserve. |
| FlickStage | FLIK-stayj | Screening compound | 404 | 404 | 404 | Reserve. |
| FlickMark | FLIK-mark | Bookmark compound | 404 | 404 | 404 | Reserve. |
| MotionCrate | MOH-shun-krayt | Video library compound | 404 | 404 | 404 | Reserve. |
| MotionShelf | MOH-shun-shelf | Video library compound | 404 | 404 | 404 | Reserve. |
| ToneDock | TOHN-dok | Audio compound | 404 | 404 | 404 | Reserve. |
| ToneShelf | TOHN-shelf | Audio library compound | 404 | 404 | 404 | Reserve. |
| ToneCrate | TOHN-krayt | Audio library compound | 404 | 404 | 404 | Reserve. |

### B. Functional, workbench and developer-tool compounds

| Name | Say | Style | `github.com/<name>` | `Richmond108/<name>` | npm | Note |
|---|---|---|---|---|---|---|
| **FrameClock** ★ | FRAYM-klok | Precision / dev-tool compound | 404 | 404 | 404 | **Shortlist #1.** Frame pacing + clock. |
| **FrameRig** ★ | FRAYM-rig | Workstation / rig compound | 404 | 404 | 404 | **Shortlist #7.** A rig for playing and inspecting frames. |
| FlickBench | FLIK-bench | Workbench compound | 404 | 404 | 404 | Reserve; "bench" as test/work bench. |
| FlickRig | FLIK-rig | Workstation compound | 404 | 404 | 404 | Reserve. |
| MixRig | MIKS-rig | Audio workstation compound | 404 | 404 | 404 | Reserve. |
| TuneRig | TOON-rig | Audio workstation compound | 404 | 404 | 404 | Reserve. |
| SyncMill | SINK-mil | Sync / processing compound | 404 | 404 | 404 | Reserve. |
| SyncRig | SINK-rig | Sync workstation compound | 404 | 404 | 404 | Reserve. |
| SyncCrate | SINK-krayt | Sync library compound | 404 | 404 | 404 | Reserve. |
| SoundShelf | SOWND-shelf | Audio library compound | 404 | 404 | 404 | Reserve. |
| LoudMill | LOWD-mil | Audio processing compound | 404 | 404 | 404 | Reserve. |
| LoudDock | LOWD-dok | Audio compound | 404 | 404 | 404 | Reserve. |

### C. Action and verb-style names

| Name | Say | Style | `github.com/<name>` | `Richmond108/<name>` | npm | Note |
|---|---|---|---|---|---|---|
| **FlickStep** ★ | FLIK-step | Action / functional | 404 | 404 | 404 | **Shortlist #4.** Step through flicks/frames. |
| TrackStep | TRAK-step | Action / functional | 404 | 404 | 404 | Reserve; step through tracks. |
| FilmStep | FILM-step | Action / functional | 404 | 404 | 404 | Reserve. |
| FlickGrab | FLIK-grab | Action / functional | 404 | 404 | 404 | Reserve. |
| ReelUp | REEL-up | Action / phrasal | 404 | 404 | 404 | Reserve. |
| ToneOut | TOHN-owt | Action / audio-output | 404 | 404 | 404 | Reserve. |

### D. Short Latin/Greek-root and coined tech names

| Name | Say | Style | `github.com/<name>` | `Richmond108/<name>` | npm | Note |
|---|---|---|---|---|---|---|
| **Cliplex** ★ | KLIP-leks | Coined tech / clipped-root | 404 | 404 | 404 | **Shortlist #8.** Clip + `-lex`; hard x ending, software-like. |
| VidMill | VID-mil | Clipped-root compound | 404 | 404 | 404 | Reserve. |
| VidMark | VID-mark | Clipped-root compound | 404 | 404 | 404 | Reserve. |
| CueKey | KYOO-kee | Functional compound | 404 | 404 | 404 | Reserve. |
| FlickSnap | FLIK-snap | Consumer compound | 404 | 404 | 404 | Reserve. |
| FlickLoop | FLIK-loop | Playback compound | 404 | 404 | 404 | Reserve. |

### E. Additional reserves

| Name | Say | Style | `github.com/<name>` | `Richmond108/<name>` | npm | Note |
|---|---|---|---|---|---|---|
| StereoMill | STAIR-ee-oh-mil | Audio compound | 404 | 404 | 404 | Reserve. |
| FlickScan | FLIK-skan | Library / action compound | 404 | 404 | 404 | Reserve. |
| FlickPrint | FLIK-print | Output compound | 404 | 404 | 404 | Reserve. |
| ToneSnap | TOHN-snap | Audio / action compound | 404 | 404 | 404 | Reserve. |

---

## Shortlist — best 10, all genuinely available

All ten returned **404 / 404 / 404** on the three live checks at **2026-12-19 15:16 UTC**. Ordered by overall recommendation as an app name.

| # | Name | Say | Letters / syllables | Style | `github.com/<name>` | `Richmond108/<name>` | npm |
|---|---|---|---|---|---|---|---|
| 1 | **FrameClock** | `FRAYM-klok` | 10 / 2 | Dev-tool / precision compound | [404 free](https://github.com/frameclock) | [404 free](https://github.com/Richmond108/frameclock) | [404 free](https://registry.npmjs.org/frameclock) |
| 2 | **ReelCrate** | `REEL-krayt` | 9 / 2 | Consumer media-library compound | [404 free](https://github.com/reelcrate) | [404 free](https://github.com/Richmond108/reelcrate) | [404 free](https://registry.npmjs.org/reelcrate) |
| 3 | **TrackCrate** | `TRAK-krayt` | 10 / 2 | Music-library compound | [404 free](https://github.com/trackcrate) | [404 free](https://github.com/Richmond108/trackcrate) | [404 free](https://registry.npmjs.org/trackcrate) |
| 4 | **FlickStep** | `FLIK-step` | 9 / 2 | Action / functional | [404 free](https://github.com/flickstep) | [404 free](https://github.com/Richmond108/flickstep) | [404 free](https://registry.npmjs.org/flickstep) |
| 5 | **LoudDeck** | `LOWD-dek` | 8 / 2 | Audio-deck compound | [404 free](https://github.com/louddeck) | [404 free](https://github.com/Richmond108/louddeck) | [404 free](https://registry.npmjs.org/louddeck) |
| 6 | **FlickCrate** | `FLIK-krayt` | 10 / 2 | Consumer movie-library compound | [404 free](https://github.com/flickcrate) | [404 free](https://github.com/Richmond108/flickcrate) | [404 free](https://registry.npmjs.org/flickcrate) |
| 7 | **FrameRig** | `FRAYM-rig` | 8 / 2 | Workstation / rig compound | [404 free](https://github.com/framerig) | [404 free](https://github.com/Richmond108/framerig) | [404 free](https://registry.npmjs.org/framerig) |
| 8 | **Cliplex** | `KLIP-leks` | 7 / 2 | Coined tech / clipped-root | [404 free](https://github.com/cliplex) | [404 free](https://github.com/Richmond108/cliplex) | [404 free](https://registry.npmjs.org/cliplex) |
| 9 | **MixShelf** | `MIKS-shelf` | 8 / 2 | Audio-library compound | [404 free](https://github.com/mixshelf) | [404 free](https://github.com/Richmond108/mixshelf) | [404 free](https://registry.npmjs.org/mixshelf) |
| 10 | **FlickPilot** | `FLIK-PY-lot` | 10 / 3 | Consumer app compound | [404 free](https://github.com/flickpilot) | [404 free](https://github.com/Richmond108/flickpilot) | [404 free](https://registry.npmjs.org/flickpilot) |

---

## Shortlist profiles

### 1. FrameClock — `FRAYM-klok` · 10 letters · 2 syllables

- **One-line feel:** A precision instrument for playback: frame-accurate, calm, modern developer-tool confidence.
- **Why it works for a Windows video and audio player:** "Frame" is the basic unit of video, and "clock" is the engine underneath playback — timing, sync, frame pacing, seeking and audio-video drift. Together they sound like a serious tool from the Linear / Raycast / Arc family rather than a toy or a character. It is two clean syllables, spells exactly as it sounds, survives lowercase (`frameclock.exe`, `npm i frameclock`) and looks sharp in a taskbar.
- **Style note:** It is the least "media cutesy" name on the list and the most product-like. It also avoids the crowded `Reel/Clip/Play` prefix space.
- **Web / brand check:** exact-phrase search returned no results. Generic programming use exists (`GdkFrameClock` in GTK, `frameClock` helpers, a game/animation concept); no app, media player or consumer product with the name was found. The technical recognition helps credibility.
- **Availability:** https://github.com/frameclock → **404 (free)**; https://github.com/Richmond108/frameclock → **404 (free)**; https://registry.npmjs.org/frameclock → **404 (free)**.

### 2. ReelCrate — `REEL-krayt` · 9 letters · 2 syllables

- **One-line feel:** A tidy crate of films and shows with a play button — warm, alliterative, zero fantasy.
- **Why it works for a Windows video and audio player:** "Reel" is concrete film/video vocabulary, and "crate" is a collection you own and browse (crate-digging in music, crates in DJ libraries). The alliteration makes it stick after one hearing. It describes the library-plus-player idea without sounding like a feature list, and it is equally natural for video reels and audio tracks. No `Play + word`, no soft suffix, no character shape.
- **Web / brand check:** exact-phrase search returned no results. Broader web search found only a Plex server-name list entry and one DJ page with a "ReelCrate" section; no app or product was found. Minor non-app uses only.
- **Availability:** https://github.com/reelcrate → **404 (free)**; https://github.com/Richmond108/reelcrate → **404 (free)**; https://registry.npmjs.org/reelcrate → **404 (free)**.

### 3. TrackCrate — `TRAK-krayt` · 10 letters · 2 syllables

- **One-line feel:** Music-library confidence: a crate of tracks for people who care about their collection.
- **Why it works for a Windows video and audio player:** "Track" is unmistakably audio, and "crate" gives it the same owned-library feeling as ReelCrate. It is a natural sibling name if the product line ever splits video and audio, and by itself it says "serious local music player" more clearly than a generic `Music + word` compound. Two syllables, predictable spelling, strong consonants in both halves.
- **Web / brand check:** exact-phrase search returned no results. Broader search surfaced only generic "track/crate" discussions, Serato crates, crate engines and unrelated PDFs; no exact product or app.
- **Availability:** https://github.com/trackcrate → **404 (free)**; https://github.com/Richmond108/trackcrate → **404 (free)**; https://registry.npmjs.org/trackcrate → **404 (free)**.

### 4. FlickStep — `FLIK-step` · 9 letters · 2 syllables

- **One-line feel:** Clear, functional, frame-by-frame control — the MarkIt/HandBrake instinct with a friendlier face.
- **Why it works for a Windows video and audio player:** "Flicks" are movies, and "step" is exactly what a good player does when you inspect or seek — frame step, step forward, step back, step through a timeline. It is an action-style name with a real feature inside it, like a compact instruction. It is short, verb-like, easy to say and spell, and not a `Play + word` construction.
- **Web / brand check:** exact-phrase search returned no results. Broader search surfaced unrelated "Flick" apps (FLIK movie swiping, Flick social scheduler, Flick file sharing, Flick gym app) but no `FlickStep`. Trade-off: the single word "Flick" is a busy app root, so clear the compound and logo separately.
- **Availability:** https://github.com/flickstep → **404 (free)**; https://github.com/Richmond108/flickstep → **404 (free)**; https://registry.npmjs.org/flickstep → **404 (free)**.

### 5. LoudDeck — `LOWD-dek` · 8 letters · 2 syllables

- **One-line feel:** Bold, short, sound-forward: a playback deck that fills the room.
- **Why it works for a Windows video and audio player:** "Loud" is punchy, physical and audio-brand-like; "deck" is the transport deck where playback happens, not a generic "media hub". Eight letters, two hard beats, and a wordmark that stands out in a taskbar or installer list. It gives the audio half of the product real personality while still reading naturally as a media deck.
- **Web / brand check:** exact-phrase search returned no results. Broader search found only similar names (LoDeck the rapper, Loupedeck console, Deckloud, SoundDeck, a DJ tool called Loud); no exact `LoudDeck` product or app.
- **Availability:** https://github.com/louddeck → **404 (free)**; https://github.com/Richmond108/louddeck → **404 (free)**; https://registry.npmjs.org/louddeck → **404 (free)**.

### 6. FlickCrate — `FLIK-krayt` · 10 letters · 2 syllables

- **One-line feel:** A friendly movie crate — consumer app, not a fantasy heroine.
- **Why it works for a Windows video and audio player:** "Flicks" is a warm, everyday word for movies, and "crate" is a library you can picture. Together they are alliterative, memorable and approachable, with a clearer consumer-app feel than `FrameClock` or `Cliplex`. It fits a player that shows posters, shelves, playlists and recently played items, and it pairs naturally with TrackCrate and MixShelf.
- **Web / brand check:** exact-phrase search returned no results. Broader search did not find a `FlickCrate` product; "Flick" alone is used by several unrelated apps (movie-rating app, social scheduler, AI filmmaking brand). The exact compound is clear, but the shared `Flick` root means trademark and search-adjacency checks matter.
- **Availability:** https://github.com/flickcrate → **404 (free)**; https://github.com/Richmond108/flickcrate → **404 (free)**; https://registry.npmjs.org/flickcrate → **404 (free)**.

### 7. FrameRig — `FRAYM-rig` · 8 letters · 2 syllables

- **One-line feel:** A compact workstation for playing and inspecting frames — hardware-tool confidence, software flexibility.
- **Why it works for a Windows video and audio player:** "Frame" anchors it in video, while "rig" suggests a tuned setup or workstation (camera rig, test rig, playback rig). It is shorter and harder-edged than the `-deck` names, looks natural in a taskbar and CLI, and has the same practical, no-nonsense confidence as HandBrake. Audio fits as part of the media rig without forcing the name into "music only".
- **Web / brand check:** exact-phrase search returned no results. Broader search surfaced frame.io, Frameo, Framebridge and generic "frame rig" hardware pages, but no `FrameRig` app or product.
- **Availability:** https://github.com/framerig → **404 (free)**; https://github.com/Richmond108/framerig → **404 (free)**; https://registry.npmjs.org/framerig → **404 (free)**.

### 8. Cliplex — `KLIP-leks` · 7 letters · 2 syllables

- **One-line feel:** Short, sharp, modern-tech coinage — the Figma/Vercel/Convex corner of the table.
- **Why it works for a Windows video and audio player:** "Clip" puts it in media; `-lex` gives it a hard, software-like ending that reads as a product name rather than a feature. At seven letters and two syllables it is the tightest name on the shortlist, easy to type as `cliplex.exe`, an npm package or a repo. It has no character or romance shape, no soft final `-a`, and no literal meaning that limits it to one format.
- **Web / brand check:** exact-phrase search returned no results; no existing app, product or brand with the exact name was found. As a coined word, it is distinctive and brandable, but it also means nothing on its own — the product has to give it meaning.
- **Availability:** https://github.com/cliplex → **404 (free)**; https://github.com/Richmond108/cliplex → **404 (free)**; https://registry.npmjs.org/cliplex → **404 (free)**.

### 9. MixShelf — `MIKS-shelf` · 8 letters · 2 syllables

- **One-line feel:** A clean shelf for mixes, tracks and audio setups — organised, calm, audio-native.
- **Why it works for a Windows video and audio player:** "Mix" is audio-native (mixes, playlists, presets, equaliser setups), and "shelf" is a calm, visual library metaphor. It is concrete, two syllables, and easy to picture in the UI: saved mixes, audio presets and tracks sitting on a shelf. For a video-and-audio player it gives the audio side its own identity without sounding like a DJ-only tool.
- **Web / brand check:** exact-phrase search returned no results. Broader search returned only unrelated warehouse shelving and furniture results; no app or product named MixShelf.
- **Availability:** https://github.com/mixshelf → **404 (free)**; https://github.com/Richmond108/mixshelf → **404 (free)**; https://registry.npmjs.org/mixshelf → **404 (free)**.

### 10. FlickPilot — `FLIK-PY-lot` · 10 letters · 3 syllables

- **One-line feel:** A consumer app that pilots your viewing — friendly, active and polished.
- **Why it works for a Windows video and audio player:** "Flick" keeps the movie/consumer warmth; "pilot" adds control, guidance and forward motion (remote, autopilot, co-pilot). It sounds like a finished consumer app rather than a utility, and it is more distinctive than `FlickPlayer`. Three syllables still flow easily, and the two-word rhythm makes it memorable.
- **Web / brand check:** exact-phrase search returned no results for `FlickPilot`. The nearest names are `FlixPilot` (different spelling: a media-server project and a Chrome extension) and `FlickPicks` (a movie app). No exact collision was found; watch the near-name and the busy `Flick` root.
- **Availability:** https://github.com/flickpilot → **404 (free)**; https://github.com/Richmond108/flickpilot → **404 (free)**; https://registry.npmjs.org/flickpilot → **404 (free)**.

---

## Reserves if a shortlisted name is claimed

All of these are **404 / 404 / 404** on the three checks (2026-12-19 15:16 UTC) and were not rejected in web screening, but only the shortlist received the full exact-phrase web screen:

- **FilmCrate** (`FILM-krayt`) — straightforward movie-library name; minor non-app 3D-studio/page uses.
- **FlickBench** (`FLIK-bench`) — workbench/test-bench flavor for a power-user player.
- **FlickRig** (`FLIK-rig`) — playback workstation / rig flavor.
- **SoundShelf** (`SOWND-shelf`) — audio-library sibling to MixShelf.
- **SyncMill** (`SINK-mil`) — sync and processing flavor; good for a tool that fixes A/V sync or converts media.
- **ToneMark** (`TOHN-mark`) — audio markers/bookmarks; clean exact search in Bing.
- **MotionShelf** (`MOH-shun-shelf`) — video-library alternative.
- **FilmPilot** (`FILM-PY-lot`) — movie-focused consumer alternative to FlickPilot.

---

## Bottom line

- **Safest flagship pick:** **FrameClock**. It has the cleanest web footprint, the most software-like confidence, and a direct meaning for a player: frame timing, sync and precision. It is the name that most clearly reads as a developer-grade app rather than a character.
- **Best consumer video / media-library pick:** **ReelCrate**. Clear, alliterative, warm and zero-fantasy; **TrackCrate** is its natural audio sibling.
- **Best short modern-tech brand:** **Cliplex**. Seven letters, hard consonants, easy CLI/repo presence, and no existing product found.
- **Boldest audio personality:** **LoudDeck**. Short, physical and memorable.
- **Best action / functional name:** **FlickStep**. It says frame-step precision in plain English.
- **If Richard wants a single "Flick" consumer brand:** **FlickCrate** or **FlickPilot**; both are clean as exact compounds, but note that the bare word "Flick" is used by several unrelated apps, so trademark and search-adjacency checks matter more.
- **No Round 3 name survives**, and no candidate in this report uses a Ukrainian dictionary word, a `Play + word` construction, or a character/fantasy naming pattern.

### Verify before launch

1. Reserve the chosen GitHub handle (`github.com/<name>`), the repo under `Richmond108`, and the npm package name while logged in.
2. Run a formal trademark search in the target classes (software/apps, downloadable media players) in Ukraine/EU/US if the product will be commercial.
3. Re-run the three HTTP checks on launch day; this report reflects live statuses on **2026-12-19 15:16 UTC** only.
