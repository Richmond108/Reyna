# Keyboard shortcuts: conventions and recommended map

**Date:** 19 December 2026 · **Scope:** Windows desktop player and Settings › Controls shortcut reference · **Status:** recommendation, ready to apply to mockups and implementation

**Companions:** [ui-principles.md](ui-principles.md) · [settings-ia.md](settings-ia.md) · [typography-icons.md](typography-icons.md) · [control-buttons.md](control-buttons.md) · [design.md](../design.md) · [to-do.md](../../../to-do.md)

---

## 1. Decisions at a glance

| Question | Decision |
| --- | --- |
| Why `K` for play/pause? | Keep `Space` as the primary play/pause key and `K` as a YouTube-compatible alias. `J`–`K`–`L` is the editor/YouTube transport row: `J` back, `K` stop/pause, `L` forward. On the web `Space` can scroll or activate a focused button; YouTube binds `K` to Pause/Play in the player. |
| Frame-by-frame stepping | `,` = one frame back, `.` = one frame forward. It pauses automatically if the video is playing. Do **not** use arrows or `J`/`L` for frame stepping. |
| Does shortcut help change when Skip step changes? | **Yes.** The action label is dynamic: `Skip back or forward {step} seconds` → `… 10 seconds`, `… 30 seconds`, `… 120 seconds`. The `J`/`L` keycaps never change, and the arrow row stays a fixed `Seek back or forward 5 seconds`. The skip-button glyph, tooltips, OSD and accessible names all read the same setting. |
| Capitalization | **Sentence case, verb-first, no trailing period** in compact lists: `Go to the previous or next queue item`, `Step playback speed down or up` — never `Next in Queue` or `Next Speed`. |
| Final map | 14 rows in the Settings card (`2 columns × 7 rows`), plus `?` and `Ctrl+O` in the in-player `?` overlay. No conflicts. Full map in [§5](#5-recommended-map-for-our-app); conflict audit in [§7](#7-conflict-audit-and-edge-cases). |

---

## 2. Richard's questions, answered directly

### 2.1 Why `K` for play or pause?

`K` is not an initial for "pause" or "play". It is the middle key of the **J–K–L shuttle row** used by video editors and mirrored by YouTube:

- `J` = shuttle backward (play backward / step back)
- `K` = stop / pause
- `L` = shuttle forward (play forward / step forward)

Adobe's Premiere help describes the same layout for J-K-L trimming: K pauses, J and L shuttle backward or forward [24]. YouTube uses the same row for passive viewing: `J` and `L` seek −/+10 seconds and `K` is play/pause in the player, with the three keys still adjacent in left-to-right order [1].

Two practical reasons make `K` worth keeping:

1. **Muscle memory.** YouTube is where many people have already learned `J`/`K`/`L`. Keeping the same three keys costs nothing and makes the player feel familiar immediately.
2. **`Space` is context-sensitive on the web.** YouTube's own help page says `Space` plays/pauses when the seek bar is selected but activates a focused button otherwise, while `k` is simply "Pause/Play in player" [1]. In our desktop app we should make `Space` reliable on the player stage, but `K` remains a dependable alias for people who learned it on YouTube and for keyboard users whose focus is on a toolbar button.

**Verdict:** `Space / K` — `Play or pause`. `Space` is primary for a desktop player; `K` is the YouTube alias. Tooltip: `Play (Space / K)` / `Pause (Space / K)` when paused/playing.

> `K` is a YouTube/editor convention, not a universal player one. mpv does not bind `K` to transport at all (it is unbound in `input.conf`), and Netflix's documented keys are `Enter` and `Space`, not `K` [1][2][19]. It is still the right second key for our app because it does not collide with anything and is instantly recognizable to the YouTube audience.

### 2.2 Frame-by-frame: which keys?

**Use `,` (comma) for one frame back and `.` (period) for one frame forward.**

| Product | Frame-step binding | Notes |
| --- | --- | --- |
| YouTube | `.` next, `,` previous | Only while the video is paused [1] |
| mpv | `.` `frame-step`, `,` `frame-back-step` | Each command advances/goes back one frame and pauses [2] |
| IINA | `Option+→` / `Option+←`; also `,` / `.` | Both pairs are in the default config; the `,` / `.` pair sits in its mpv-compatible block [11] |
| MPC-BE | `Ctrl+→` next, `Ctrl+←` back | [7] |
| PotPlayer | `F` next, `D` previous | [9][10] |
| VLC 3.0 | `E` next only | No previous-frame default binding [5] |
| Plex | No frame-step command | HTPC `step_backward`/`step_forward` mean chapter stop or ±10 minutes, not frames [13][15] |
| Apple TV | None | Pause, then scrub the timeline visually; the remote has no frame-exact step [17][18] |
| Netflix web | None documented | [19] |

Why this is the right choice for us:

- **It is the player convention, not a niche one.** mpv, YouTube and IINA all put frame stepping on `,` and `.`. The left punctuation mark (`,`) goes back; the right one (`.`) goes forward. The pair is on the home row beside `M`, `K`, `L`, `J` and needs no modifier.
- **It is free in our map.** Neither key is assigned today. There is no Stop action in our app to compete with MPC-BE's `.` = Stop.
- **Richard's alternatives would collide.** `←`/`→` are timed seek and `↑`/`↓` are volume in our map, and no product reviewed uses a horizontal arrow by itself for frame stepping. `J`/`L` are the YouTube ±skip pair; turning them into frame stepping would discard the more valuable convention. "Up or Right and Left" is not used by any of the nine products. `F`/`D` is PotPlayer-only and `F` is fullscreen here. `Alt+←/→` (IINA) and `Ctrl+←/→` (MPC-BE) add modifiers and vary by app; they are not needed as alternatives.
- **Pause automatically when stepping.** mpv's `frame-step` advances one frame and pauses; IINA's frame-step comments say the same [2][11]. YouTube requires the user to pause first, which produces "nothing happened" confusion when someone presses `.` during playback. Our help label `Step one frame back or forward` should mean it always works: if playing, pause on the adjacent frame. `Space` or `K` then resumes from that frame.
- **Do not queue a backlog.** Decode one frame per fresh key press; coalesce or drop OS key-repeat events if the decoder cannot keep up. One frame back can be slower than one frame forward because the decoder may need to return to an earlier keyframe.

### 2.3 Should the shortcut help change when Skip step changes?

**Yes. The label should be derived from the Skip step setting, not hardcoded to 10 seconds.**

Today the Controls card says `Skip back or forward` with no number, so it is never technically wrong — but it is less useful than its neighbour `Seek 5 seconds`, and it hides what `J`/`L` will actually do. Once the rows explain the arrow distance, they should explain the skip distance too. Make the `J`/`L` row read:

- `Skip back or forward 5 seconds` at 5 s
- `Skip back or forward 10 seconds` at 10 s (default)
- `Skip back or forward 30 seconds` at 30 s
- `Skip back or forward 120 seconds` at 120 s

The values are exactly the Playback › Skip step options: 5, 10, 15, 20, 30, 60, 120 seconds, default 10 [settings-ia.md](settings-ia.md).

What changes and what does not:

| Surface | Changes with Skip step? | Detail |
| --- | --- | --- |
| `J / L` row in the Settings card | **Yes — action text only** | `Skip back or forward {step} seconds`; the `J` and `L` keycaps stay fixed |
| `J / L` row in the `?` overlay | **Yes — action text only** | Same shared template as the Settings card |
| Skip-back / skip-forward button tooltips | **Yes** | `Skip back 30 seconds (J)` / `Skip forward 30 seconds (L)` |
| Skip-back / skip-forward glyphs | **Yes — number only** | The number inside each arrow is `{step}`; the arrow direction does not change |
| Skip buttons' accessible names | **Yes** | `aria-label="Skip back 30 seconds"` plus `aria-keyshortcuts="J"`; never leave "Skip back 10 seconds" in the accessible tree |
| OSD after `J` / `L` or a skip-button click | **Yes** | Immediate feedback with the new amount, e.g. `−30 s` / `+30 s` or the localized sentence |
| `← / →` row | **No** | Arrows are fixed 5-second fine seek, independent of Skip step |
| `, / .` frame row | **No** | One frame is one frame |
| `↑ / ↓` volume row | **No** | Fixed 5% per press |
| `[ / ]`, `0`–`9` rows | **No** | No step value shown |
| Controls preview tile, if it shows skip buttons | **Yes** | It is a live preview of the player bar; bind its skip glyph to the same state |

If the word "seconds" is localized, use a plural-aware message template rather than concatenating a number and a noun. All current options are 5 or more, so English always uses `seconds` and Ukrainian uses the genitive plural `секунд`; a template still protects future values such as 1 second. Keep the unit as **seconds for every option** (including 60 and 120) so the row width and wording stay predictable and match the Settings labels. Do not auto-convert 60 to "1 minute" in one place and leave "60 seconds" in another.

**Icon note.** The shortcut list itself uses keycaps plus text and has no action icons, so nothing in the list's key column changes. The dynamic icon requirement applies to the skip buttons in the player bar (and any Settings preview that draws them). Do not ship a static `+10` SVG path: draw the arrow and the number from the same `skipStepSeconds` value, and test 3-digit `120` in both Clean and Bubbly styles at 100–150% scaling. The existing ±number glyph already needs this work for centering; `120` is the worst case.

### 2.4 Capitalization: which style?

**Use sentence case, verb-first imperative, no trailing periods.**

- `Next in Queue` → `Go to the previous or next queue item`
- `Next Speed` → `Step playback speed down or up`
- `Fullscreen` → `Enter or exit fullscreen`
- `Tracks` → `Show or hide tracks`
- `Save snapshot` → keep `Save snapshot`
- `Skip back or forward` → `Skip back or forward 10 seconds` (dynamic)

Why sentence case, and why verb-first:

1. **It matches the platforms we ship on.** Windows 11's typography guidance says: "Use sentence casing for all UI text, including titles" [21]. Microsoft's Style Guide says sentence-style capitalization means capitalize the first word and proper nouns, lowercase everything else [20]. Apple's Style Guide says to use sentence-style capitalization for all parts of tables, including column headings [23], and Apple's own Apple TV shortcut list reads `Play or pause video`, `Increase the volume`, `Enter or exit full screen` [16].
2. **It matches the consumer shortcut lists users already read.** YouTube's published table (`Seek backward/forward 5 seconds.`, `While the video is paused, skip to the next frame.`), VLC's list (`Exit fullscreen`, `Normal rate`, `Jump backward`) and Netflix's list (`Rewind 10 seconds`, `Fast forward 10 seconds`, `Skip intro`) are sentence case, not Title Case [1][4][19]. Title Case in this space mostly survives in legacy button or command names quoted in prose, such as Plex's old Web Player article (`Skip Back`, `Play/Pause`, `Skip Forward`) [14].
3. **mpv's lowercase style is a technical reference, not UI copy.** In mpv's `input.conf`, commands are lowercase tokens (`cycle pause`, `frame-step`, `playlist-next`, `add volume 2`) and the inline descriptions are lowercase fragments (`toggle pause/playback mode`, `advance one frame and pause`, `seek 5 seconds forward`) [2]. The manual's prose uses normal sentence case. Lowercase command spelling makes sense for typed configuration and log output; in a UI label it would look unfinished and would fail the sentence-case rule that the first word of every row is capitalized (`Step…`, `Skip…`). Copy mpv's punctuation, not its typography.
4. **Title Case makes the arbitrary words look like proper names.** In `Next in Queue` and `Next Speed`, readers have to decide why `in` is lowercase while `Queue` and `Speed` are capitalized. Those capitals carry no meaning. In a two-column list, Title Case also makes every row look like a separate branded command, which fights the scan-by-verb rhythm.
5. **It localizes cleanly.** Ukrainian does not use English title case; our own typography rules already say to store labels in sentence case in both locales and avoid all-caps [typography-icons.md](typography-icons.md). Verb-first phrasing also survives translation better than slash-heavy noun phrases such as `Previous / next speed`.
6. **It is scannable.** When every action starts with a verb — `Play…`, `Step…`, `Skip…`, `Seek…`, `Increase…`, `Mute…`, `Save…`, `Turn…`, `Enter…`, `Exit…`, `Show…`, `Go to…`, `Jump…` — the eye lands on the first word and knows what the row does. `Next in Queue` buries the action in an adjective.

Use **`or`** in action text, not a slash: the slash in the key column already separates two keys, so `Shift+P / Shift+N` in the key column and `Go to the previous or next queue item` in the action column never compete for the same punctuation. Use **`to`/`on or off`/`enter or exit`** instead of "toggle" in user-facing copy. Tooltips follow the same rule: `Skip back 30 seconds (J)`, `Save snapshot (S)`; key names stay hardware labels (`Space`, `Shift`, `Esc`).

---

## 3. What the nine products actually do

**Method.** These are shipping defaults or documented bindings as published on 19 December 2026; every player lets users remap keys, so the comparison is about defaults. YouTube, Netflix, Apple and Plex come from official help pages; mpv and IINA from official default config files; defaults for VLC and MPC-BE come from their source; PotPlayer comes from its shortcut reference and command list. References `[n]` resolve in [§9](#9-sources). `Not assigned` means no default binding in the cited source; `not documented` means the official reference does not list one.

### 3.1 Transport, seeking, time and speed

| Product | Play / pause | Frame step | Seek / skip keys and step | Jump to % | Speed change |
| --- | --- | --- | --- | --- | --- |
| **YouTube** [1] | `K` in player; `Space` when seek bar is selected or a button has focus; media Play/Pause key | `.` next, `,` previous; only while paused | `J` −10 s, `L` +10 s; `←`/`→` −/+5 s on the seek bar; `Ctrl+←`/`Ctrl+→` (Mac `Option`) previous/next chapter | `1`–`9` → 10–90%; `0` → beginning; `Home`/`End` on seek bar → beginning/last seconds | `>` (`Shift+.`) faster; `<` (`Shift+,`) slower |
| **mpv** [2][3] | `Space` (also `p`); `K` not bound | `.` next, `,` back; both pause | `←`/`→` ±5 s; `↑`/`↓` ±60 s; `Shift+←`/`→` exact ±1 s; `Shift+↑`/`↓` exact ±5 s; wheel ±10 s; `PgUp`/`PgDn` chapter | Not assigned; `Home` = start; `0`/`9` are volume keys | `[` slower ×1/1.1; `]` faster ×1.1; `{`/`}` half/double; `Backspace` 1.0 |
| **VLC 3.0** [4][5] | `Space`; `s` stop | `E` next only; no previous-frame default | `Shift+←`/`→` 3 s; `Alt+←`/`→` 10 s; `Ctrl+←`/`→` 60 s; `Ctrl+Alt+←`/`→` 300 s; plain arrows are navigation keys | Not assigned; `t` shows position; `Ctrl+T` Go to Time | `+` faster, `-` slower, `=` normal; `]`/`[` fine faster/slower |
| **MPC-BE** [7][8] | `Space` (`.` = Stop) | `Ctrl+→` next, `Ctrl+←` back | `←`/`→` medium jump = 5 s; `Shift+←`/`→` keyframe; `Home` start; `Ctrl+G` Go To time. Small 1 s and large 20 s exist without default keys | Not assigned; `Ctrl+G` opens typed-time jump | `Ctrl+↑` increase; `Ctrl+↓` decrease; `Ctrl+R` reset |
| **PotPlayer** [9][10] | `Space` | `F` next, `D` previous | `←`/`→` 5 s; `Ctrl+←`/`→` 30 s; `Shift+←`/`→` 1 min; `Ctrl+Alt+←`/`→` 5 min; `Ctrl+Shift+←`/`→` keyframe; `G` go to time/frame | Not assigned; `Ctrl+Backspace` middle; `G` typed time/frame | `C` faster; `X` slower; `Z` normal / last speed |
| **IINA** [11][12] | `Space` | `Option+→` next, `Option+←` back; `,`/`.` also in the default config's mpv-compatible block | `←`/`→` ±5 s; `Shift+←`/`→` previous/next subtitle; `Shift+PgUp`/`PgDn` ±10 min | Not assigned | `Cmd+]` double; `Cmd+[` half; `Option+Cmd+]`/`[` ×1.1/×1/1.1; `Cmd+\` 1.0 |
| **Plex** [13][14][15] | HTPC `play_pause`; legacy official keymap `Space` or `P` | No frame-step command. HTPC `step_backward`/`forward` = chapter stop or ±10 min; not frames | HTPC `seek_backward`/`forward` = 10 s; legacy keymap `PgUp`/`PgDn` seek, arrows navigate; older Web Player docs list Skip Back 10 s and Skip Forward 30 s buttons | Not in reviewed mappings | Not in reviewed HTPC/legacy maps |
| **Apple TV** [16][17][18] | Remote Play/Pause button or clickpad center; `Space` in the TV app on Mac | None; pause, then scrub timeline thumbnails | Remote left/right press = ±10 s fixed; press-and-hold or repeat = 2×/3×/4× rewind/fast-forward. TV app on Mac keyboard list has no seek key | None; scrub after pause | 2×/3×/4× continuous rewind/fast-forward on the remote only; no numeric keyboard speed presets |
| **Netflix web** [19] | `Enter` or `Space`; `K` not documented | None documented | `←`/`→` −/+10 s fixed; no `J`/`L` or configurable step | None documented | None documented |

### 3.2 Volume, snapshot, fullscreen, tracks and queue

| Product | Volume | Snapshot | Fullscreen | Tracks / subtitles | Queue / previous–next |
| --- | --- | --- | --- | --- | --- |
| **YouTube** [1] | `↑`/`↓` on seek bar ±5%; `M` mute/unmute | None | `F`; `Esc` exits | `C` captions/subtitles; no audio/video track cycle | `Shift+N` next; `Shift+P` previous (playlist only) |
| **mpv** [2] | `9` or `/` −2; `0` or `*` +2 (numpad equivalents too); `M` mute; hardware volume keys | `s` with subtitles; `S` video only; `Ctrl+S` window; original resolution | `F`; `Esc` leaves; double-click left toggles | `j`/`J` next/previous subtitle; `v` hide/show subtitles; `#` cycle audio; `_` cycle video. `T` is always-on-top, not tracks | `>` or `Enter` next file; `<` previous file; `Shift+Home`/`Shift+End` first/last. `l`/`L` are loop, not transport |
| **VLC 3.0** [4][5][6] | `Ctrl+↑`/`Ctrl+↓`; `M` mute | `Shift+S` in 3.0 source; official FAQ says `Ctrl+Alt+S` — version-dependent | `F`; `Esc` exits | `B` cycle audio; `V` cycle subtitle; `Shift+V` toggle subtitle; no single tracks-panel key | `N` next; `P` previous (playlist) |
| **MPC-BE** [7][8] | `↑`/`↓` ±5% (volume step default 5); `Ctrl+M` mute | `F5` auto-save image; `Ctrl+F5` save image; `Shift+F5` displayed image | `Ctrl+Enter` or `Alt+Enter`; double-click | `A`/`Shift+A` next/prev audio; `S`/`Shift+S` next/prev subtitle; `W` subtitles on/off | `PgUp`/`PgDn` previous/next; `Ctrl+PgUp`/`PgDn` previous/next file; `Ctrl+7` playlist bar |
| **PotPlayer** [9][10] | `↑`/`↓`; `M` mute | `Ctrl+E` save current source frame; `Ctrl+C` copy source frame; `Ctrl+Alt+E`/`Ctrl+Alt+C` screen frame | `Enter` (or `Alt+Enter`) | `A` audio select, `Alt+A` cycle; `L` subtitle select, `Alt+L` cycle, `Alt+H` show/hide; `V`/`Alt+V` video select/cycle | `PgUp` previous item; `PgDn` next item; `F6` playlist |
| **IINA** [11][12] | `↑`/`↓` ±5%; `Option+↑`/`↓` ±1%; `Cmd+/` mute | `Cmd+S` screenshot | `Ctrl+Cmd+F` or `F` toggle; `Esc` exits; `Enter` enters | `Ctrl+Cmd+V`/`S`/`A` cycle video/subtitle/audio; `Shift+Cmd+V`/`S`/`A` open panels | `Cmd+→` next; `Cmd+←` previous playlist item |
| **Plex** [13][15] | HTPC `increase_volume`/`decrease_volume`; legacy keymap `=`/`+` up, `-` down (arrows navigate) | No command/key in reviewed maps | HTPC `toggle_fullscreen`; legacy keymap `F11` or modifier combos | HTPC `cycle_audio`, `cycle_subtitles`, `toggle_subtitles`; legacy keymap `A`, `L`, `S` | HTPC `skip_previous`/`skip_next`; legacy keymap arrows navigate and `Home`/`End` are the chapter/10-min step, not queue |
| **Apple TV** [16][17][18] | Remote volume buttons; TV app on Mac `Cmd+↑`/`Cmd+↓` | None | Living-room playback is full-screen; TV app on Mac `Ctrl+Cmd+F` | Via playback controls: Audio Options / Subtitles; no cycling key | Next episode via UI; no keyboard queue mapping documented |
| **Netflix web** [19] | `↑`/`↓`; `M` mute | None (`S` is Skip intro) | `F`; `Esc` exits | None documented | None documented |

### 3.3 What the comparison means for us

- **`Space` is the only near-universal play/pause key.** It appears in YouTube, mpv, VLC, MPC-BE, PotPlayer, IINA, Plex's legacy map, Apple TV's Mac app, and Netflix. Keep it primary.
- **`K` is a YouTube/editor import, not a player-wide standard.** mpv, VLC, MPC-BE, PotPlayer and IINA do not use it for play/pause. Keeping it as an alias is free and valuable; replacing `Space` with it would not be.
- **Comma/period is the clearest frame-step convention.** YouTube, mpv and IINA all use the pair in left-to-right order; mpv and IINA pause automatically. The other apps either use modifier-heavy pairs, a single forward-only key, PotPlayer's `D`/`F`, or nothing at all.
- **Horizontal arrows mean time.** `←`/`→` are timed seeks in YouTube, mpv, IINA, PotPlayer and MPC-BE (all 5 s); Netflix uses the same pair at 10 s. Plex's legacy map uses arrows for focus navigation, and VLC puts jumps on modifier tiers. Reserving `←`/`→` for fixed 5-second fine seek is the most portable choice.
- **Vertical arrows split by ecosystem, but consumer players choose volume.** YouTube (when focused), IINA, PotPlayer, MPC-BE, Netflix and the Apple TV app on Mac (with Cmd) use Up/Down for volume. mpv is the notable exception (`↑`/`↓` seek ±60 s; volume on `9`/`0`), and VLC uses `Ctrl+↑`/`↓`. For a casual-movie-and-music player, `↑`/`↓` volume is the right default.
- **`J`/`L` timed skip is a YouTube convention.** None of the other eight products maps `J`/`L` to timed seek in its default transport; they use VLC's jump modifiers, MPC-BE/PotPlayer's arrow tiers, mpv/IINA's mpv bindings, Netflix's fixed 10 s arrows, or Apple's remote. This is exactly why YouTube compatibility is worth calling out as a deliberate choice rather than pretending it is universal.
- **Snapshot keys are a zoo.** `s`/`S` (mpv), `Shift+S` (VLC 3.0 source), `F5`/`Ctrl+F5` (MPC-BE), `Ctrl+E`/`Ctrl+C` (PotPlayer), `Cmd+S` (IINA), `Ctrl+Alt+S` (VLC FAQ), and nothing in YouTube, Netflix, Apple TV or the reviewed Plex maps. Our plain `S` = Save snapshot is short, free, and already chosen; keep it. It does mean `S` is not "Skip intro" (Netflix), which we do not have.
- **`F` is the common fullscreen key.** YouTube, mpv, VLC, IINA and Netflix all use plain `F`; MPC-BE, PotPlayer and the Apple TV app on Mac are the outliers with Enter or Cmd/Ctrl combinations. Keep `F`.
- **Tracks have no cross-player key.** mpv cycles with `j`/`#`/`_`, VLC with `B`/`V`, MPC-BE with `A`/`S`, PotPlayer with `A`/`L`/`V`, IINA with `Ctrl+Cmd+…`, Plex with `A`/`L`/`S`. A single `T` for our Tracks drawer is clean and has no conflict.
- **Queue navigation has a ready convention in YouTube: `Shift+P` / `Shift+N`.** Windows players use Page Up/Page Down, which would collide with nothing here but are less laptop-friendly; `Shift+P`/`Shift+N` is better for a movie queue.
- **Speed keys have no consensus.** mpv uses `[`/`]` as continuous multiplicative steps, YouTube uses `Shift+,`/`Shift+.` relative steps, PotPlayer uses `C`/`X`/`Z`, MPC-BE uses `Ctrl+↑`/`↓`, IINA uses Cmd-bracket presets, VLC uses `+`/`-`/`=`. Our design already exposes a preset menu and uses `[`/`]` to step it; that is mpv-flavoured and works.
- **Jump-to-percentage is essentially YouTube-only.** `0` = start and `1`–`9` = 10–90% is a clean convention; leaving `0` at "start" means there is no default "reset speed to 1×" key, which is fine because the speed menu resets speed directly.
- **Plex, Apple TV and Netflix are not keyboard-first references.** Plex's official material is split between HTPC commands, an older Web Player page and an archived keymap; Apple TV is remote-first with a three-line keyboard list on Mac (`Space`, `Cmd+↑`/`↓`, `Ctrl+Cmd+F`); Netflix has nine documented keys and no frame step, speed, tracks, queue, percentage jump or help overlay. Use them for the few conventions they confirm (`Space`, `F`, arrows for time and volume, `M`) and do not model a desktop shortcut system on them.

---

## 4. Why not just copy one player?

Because no single product covers the whole map cleanly:

- YouTube has the best **J/K/L**, **frame step**, **percentage jump** and **queue** conventions, but no local-file speed/tracks/fullscreen-menu model, no snapshot, and a focus-sensitive `Space`.
- mpv has the best **frame step**, **speed stepping** and **mpv engine** alignment, but its `J`/`K`/`L` are subtitle/loop/unbound, its arrows split between seek and volume differently, and its volume keys are `9`/`0` rather than Up/Down.
- VLC and MPC-BE use modifier-heavy seek tiers and inconsistent speed keys; PotPlayer uses `D`/`F` frame stepping and `C`/`X`/`Z` speed; IINA is macOS-first with Cmd/Option bindings.
- Plex, Apple TV and Netflix are thin or remote-first on keyboard shortcuts.

The recommended map is therefore **YouTube's transport and time model** (`Space`/`K`, `J`/`L`, arrows, digits, `Shift+P`/`N`, `?`) plus **mpv's frame and speed punctuation** (`,`, `.`, `[`, `]`) plus **our own compact single-key actions** (`M`, `S`, `C`, `F`, `T`, `Esc`).

---

## 5. Recommended map for our app

One map covers the player stage, the Settings › Controls card, the in-player `?` overlay, tooltips, OSD and accessibility names. All bindings below use the exact keys shown; no unlisted modifier is required or accepted. `Settings card` = shown in the 14-row reference in Settings › Controls; `Overlay` = additionally shown in the in-player `?` cheat sheet.

### 5.1 Player shortcuts (14 rows)

| Keys | Recommended label (English) | Behavior and rules | Settings card | Dynamic? |
| --- | --- | --- | --- | --- |
| `Space` / `K` | Play or pause | `Space` primary; `K` YouTube alias. Both toggle play/pause. `Space` must not scroll the page or re-trigger a stale toolbar button after a pointer click. Ignore key repeat for toggles. | Yes | No |
| `,` / `.` | Step one frame back or forward | `,` back, `.` forward. If playing, pause and step to the adjacent frame. One step per fresh press; do not queue auto-repeat backlog. | Yes | No |
| `J` / `L` | Skip back or forward {step} seconds | `J` back, `L` forward by Playback › Skip step. Default 10 s; options 5, 10, 15, 20, 30, 60, 120 s. Same actions as the two skip buttons; clamp to `0…duration`. | Yes | **Yes — action text only** |
| `←` / `→` | Seek back or forward 5 seconds | Fixed fine seek, independent of Skip step. Clamp to `0…duration`. Holding may repeat at an OS key-repeat pace. | Yes | No |
| `↑` / `↓` | Increase or decrease volume 5% | `↑` raises, `↓` lowers, 5% per press, 0–200% range (mouse wheel already goes to 200%). Show OSD `Volume: 125%`. | Yes | No |
| `M` | Mute or unmute | Toggles mute; restores the previous non-zero volume on unmute. OSD/app state reflects mute. | Yes | No |
| `S` | Save snapshot | Saves the current source frame at original resolution without subtitles or OSD to the snapshot folder; toast confirms. Copying to clipboard stays in the video context menu. Debounce repeated presses. | Yes | No |
| `C` | Turn subtitles on or off | Shows/hides the active subtitle track without forgetting the selected track. Mirrors YouTube's `C`. | Yes | No |
| `F` | Enter or exit fullscreen | Toggles true fullscreen; restore the exact prior windowed bounds on exit. Double-click on the stage remains the mouse equivalent. | Yes | No |
| `Esc` | Exit fullscreen or close panel | Closes the topmost layer: menu/popover → dialog → Tracks/Queue drawer → fullscreen. No-op if nothing is open. Never quits the app. | Yes | No |
| `T` | Show or hide tracks | Opens/closes the Tracks drawer (Subtitle / Audio / Video). Does not mean "always on top" as in mpv. | Yes | No |
| `Shift+P` / `Shift+N` | Go to the previous or next queue item | `Shift+P` previous, `Shift+N` next, matching YouTube. If on the first queue item, Previous restarts it from 0:00; disabled when the queue has one item, matching the disabled transport buttons. | Yes | No |
| `[` / `]` | Step playback speed down or up | `[` steps to the previous (slower) speed preset, `]` to the next (faster); clamp at the ends; OSD shows the new rate. No automatic reset key. | Yes | No |
| `0`–`9` | Jump to 0–90% of video | `0` = 0:00; `1` = 10%, `2` = 20%, … `9` = 90% of duration. Top-row digits only; clamp; update the seekbar and time immediately. | Yes | No |

### 5.2 General shortcuts in the same help overlay

| Keys | Recommended label (English) | Behavior and rules | Where shown | Dynamic? |
| --- | --- | --- | --- | --- |
| `?` | Show keyboard shortcuts | Toggles the in-player cheat sheet; `Esc` closes it. Match the produced `?` character so it works on US (`Shift+/`) and Ukrainian (`Shift+7`) layouts. | `?` overlay only | No |
| `Ctrl+O` | Open a file | Opens the OS file picker from Home or the player. Standard desktop shortcut; follows the current open-file-in-this-window behavior. | `?` overlay only | No |
| `B` (reserved) | Bookmark current time | Reserved by the existing design. Leave unbound and unlisted until the bookmark feature has a visible control; then bind `B` and add it to the map. | Not shown yet | No |

Hardware media keys (`Play/Pause`, `Next`, `Previous`, `Stop`) should be handled as optional OS-level events, outside this list. Do not show them as keyboard rows.

### 5.3 How the Settings card looks

Two columns × seven rows; keycaps then action text. Order inside each column groups related ideas, and the key column keeps a fixed width so changing `10` to `120` never shifts the action text.

| Left column keys | Action | Right column keys | Action |
| --- | --- | --- | --- |
| `Space` / `K` | Play or pause | `C` | Turn subtitles on or off |
| `,` / `.` | Step one frame back or forward | `F` | Enter or exit fullscreen |
| `J` / `L` | Skip back or forward **10 seconds** | `Esc` | Exit fullscreen or close panel |
| `←` / `→` | Seek back or forward 5 seconds | `T` | Show or hide tracks |
| `↑` / `↓` | Increase or decrease volume 5% | `Shift+P` / `Shift+N` | Go to the previous or next queue item |
| `M` | Mute or unmute | `[` / `]` | Step playback speed down or up |
| `S` | Save snapshot | `0`–`9` | Jump to 0–90% of video |

The bolded **10 seconds** is the only value that changes with Skip step. The `?` overlay repeats these 14 rows and appends `? — Show keyboard shortcuts` and `Ctrl+O — Open a file` (16 rows total).

**Layout consequence.** Today's card is 2 columns × 6 rows at 28 px pitch (168 px of rows; 252 px total card; Controls page 712 px) [settings-ia.md](settings-ia.md). Adding frame stepping forces seven rows per column. Seven rows at the same 28 px pitch make the card 280 px and the page 740 px, which breaks the 720 px target. Recommended fix: use a 26 px row pitch with 22 px keycaps and trim the page's top/bottom padding from 32 px to 24 px, giving a 710 px page. Alternatively keep 28 px rows and reclaim 28 px from the heading/padding. Do not solve this by dropping `C` alone — 13 rows still need seven rows in one column. In the `?` overlay, allow the action column enough width for `Skip back or forward 120 seconds` (or wrap to two lines); never truncate or ellipsize an action label. Test English and Ukrainian at 100%, 125% and 150% scaling.

### 5.4 Tooltip and OSD wording

| Control | Tooltip label | Other state | OSD / keyboard feedback |
| --- | --- | --- | --- |
| Play/Pause | `Play (Space / K)` when paused | `Pause (Space / K)` when playing | none; button glyph flips immediately |
| Skip back | `Skip back {step} seconds (J)` (`… 10 seconds …` by default) | same while playing | `−10 s` with the current step |
| Skip forward | `Skip forward {step} seconds (L)` (`… 10 seconds …` by default) | same while playing | `+10 s` with the current step |
| Mute | `Mute (M)` | `Unmute (M)` when muted | `Muted` / `Volume: 100%` |
| Snapshot | `Save snapshot (S)` | same while playing | toast `Snapshot saved · Open folder · Copy` |
| Fullscreen | `Enter fullscreen (F)` when windowed | `Exit fullscreen (F)` when fullscreen | none |
| Tracks | `Show tracks (T)` when closed | `Hide tracks (T)` when open | none |
| Volume keys | `↑` / `↓` have no button tooltip | n/a | `Volume: 125%` |

All UI and tooltip copy uses the current step everywhere; no surface may keep a literal `10` after the setting changes.

---

## 6. Dynamic help and icon: implementation rules

1. **One state, one formatter.** Keep `skipStepSeconds` (default `10`) in the shared playback/settings store, with allowed values `[5, 10, 15, 20, 30, 60, 120]`. Define one message template `Skip back or forward {step} seconds` per locale and one tooltip template per direction. Do not store rendered labels such as `Skip back or forward 10 seconds` in translation JSON or component defaults.
2. **Rendered in every relevant surface.** The Settings card, `?` overlay, skip-button tooltips, skip-button `aria-label`, `aria-keyshortcuts`, skip glyph numbers, OSD strings and Settings preview tile all subscribe to that value. Changing Skip step on Playback and then opening Controls (without restarting) must show the new number. Changing it during playback must change the next tooltip, OSD and glyph immediately.
3. **Reactive update, not remount.** The label change must not reorder rows, resize the key column, change the keycaps, reset focus, or reopen the card. Reserve action-column width for the longest string; left-align action text.
4. **Icon generation.** The skip glyph is an arrow shape plus a live number. Draw the number from `skipStepSeconds`; never use a baked-in `10` asset. Width must accommodate `120` without clipping, dropping below the 40 px hit target, or breaking optical centering. Validate Clean and Bubbly styles at 100–150% scaling. If the icon is presented as an image, supply localized/step-specific alt text via the button's accessible name, not baked into the bitmap.
5. **Localization and plurals.** Use ICU/Intl plural-aware formatting; English currently always has `seconds` (5+), Ukrainian uses the genitive plural form for 5–120 and must stay correct if a future option adds 1. Do not use string concatenation or `file(s)`-style hacks. Use the same seconds unit for 60 and 120 as in the Settings options.
6. **Future dynamic labels.** If a separate Seek step or Volume step setting is ever added, make its action label (`Seek back or forward {seekStep} seconds`, `Increase or decrease volume {volumeStep}%`) dynamic by the same mechanism. Today only the skip rows change with Skip step; arrows remain 5 seconds and volume remains 5%. Frame count, percentage range, speed presets and keycaps are static.

**Why not make the card generic instead?** Keeping `Skip back or forward` generic would avoid a dynamic label, but it would leave the user guessing what `J`/`L` do and break the card's own pattern of naming distances (`Seek 5 seconds`). Dynamic text is one formatter and a handful of tests; generic text saves nothing meaningful. Choose dynamic.

---

## 7. Conflict audit and edge cases

### 7.1 Key-family allocation

| Family | Bound | Unbound / notes |
| --- | --- | --- |
| Letters, no modifier | `C`, `F`, `J`, `K`, `L`, `M`, `S`, `T` | `A`, `D`, `E`, `G`, `H`, `I`, `N`, `O`, `P`, `Q`, `R`, `U`, `V`, `W`, `X`, `Y`, `Z` are free. `B` is reserved for bookmark only. No plain key has two actions. |
| Shift + letter | `Shift+P` previous queue, `Shift+N` next queue | No other Shift+letter bound. `Shift+C/F/J/K/L/M/S/T` are unused, so no accidental collision. |
| Punctuation | `,` previous frame, `.` next frame, `[` speed down, `]` speed up, `?` help | `/`, `<`, `>`, `{`, `}`, `;`, `'`, `\`, `` ` `` are unbound. `?` is `Shift+/` on US and `Shift+7` on Ukrainian, but `/` is unbound, so no conflict. `,`/`.` with Shift produce `<`/`>` and must not trigger frame stepping. |
| Digits, no modifier | `0`–`9` jump to 0–90% | No speed reset or track selection uses a digit. Top-row digits only; numpad digits remain free unless deliberately mapped (avoid NumLock surprises). |
| Arrows | `←`/`→` seek ±5 s, `↑`/`↓` volume ±5% | No arrow is used for frame stepping or tracks. Modified arrow combinations are unused by the player. |
| Other keys | `Space` play/pause, `Esc` close/exit, `Ctrl+O` open | `Tab`, `Enter`, `Home`, `End`, `PgUp`, `PgDn`, `Backspace`, `Delete`, function keys are left to UI navigation/dialogs/OS. `Esc` is the only global "back out" key. No `K` or `J`/`L` double duty. |

No two actions share a key. The only closely related pair is `,`/`.` frames versus `Shift+,`/`Shift+.`; exact modifier matching keeps them separate, and `<`/`>` remain unbound (we deliberately do not copy YouTube's `Shift+,`/`Shift+.` speed keys). `Shift+P`/`Shift+N` must be matched with `Shift` held and must not also fire a plain `P`/`N` action; none exists.

### 7.2 Scope and guards

- **Text fields win.** All player shortcuts are disabled while focus is in a text field, search box, rename field, IME composition, or any editable element. `Ctrl+O` may still follow the normal app open-file path unless a modal dialog is active.
- **Menus and dialogs win.** While a context menu, speed menu, popover, dialog or the `?` overlay is open, only that layer's navigation keys and `Esc` apply. Player shortcuts resume when it closes. `Esc` closes exactly one topmost layer per press: menu/popover → dialog → Tracks/Queue drawer → fullscreen.
- **Pointer clicks should not park focus on toolbar buttons.** After a mouse click on Play, Skip, Tracks, Fullscreen, etc., return focus to the player stage (or prevent focus retention on mouse down) so the next `Space` is play/pause, not a second activation of the clicked button. When a keyboard user has deliberately moved focus with `Tab` to a control or menu, `Space`/`Enter` activate that focused control as native platform behavior requires; `K` still toggles play/pause unless a text/dialog layer owns the keyboard.
- **Exact modifiers.** A binding fires only when the actual modifier state matches the binding: `Shift+P` not `P`, `Shift+,`/`Shift+.` not frame steps, `Ctrl+O` not `O`. Alt/Ctrl/Windows combinations not assigned are left to the OS or menus.
- **Layout handling.** Match letter shortcuts by physical key (`KeyboardEvent.code`: `KeyK`, `KeyJ`, `KeyL`, `KeyM`, `KeyS`, `KeyC`, `KeyF`, `KeyT`, `KeyP`, `KeyN`) so they keep working when the Ukrainian keyboard layout is active; otherwise `K` would produce a Cyrillic character and stop working. Match `?` by its produced character (so both `Shift+/` on US and `Shift+7` on Ukrainian work). Match punctuation/digit shortcuts by physical position (`Comma`, `Period`, `BracketLeft`, `BracketRight`, `Digit0`–`Digit9`). If localized keycaps ever differ from the physical US legends for brackets, show the active-layout legend alongside or in the tooltip rather than silently changing behavior. Do not translate letter key names (`K`, `J`, `L`) in keycaps; translate hardware words such as `Shift`/`Ctrl` only if the platform locale already does.
- **Key repeat.** Allow hold-to-repeat for seeks (`J`/`L`, arrows), volume (`↑`/`↓`) and optionally speed (`[`/`]`). Ignore auto-repeat for toggles and single-shot actions (`Space`, `K`, `M`, `F`, `T`, `C`, `S`, `Esc`, `?`, `Ctrl+O`, digits). Frame step uses fresh presses only; drop/coalesce repeats rather than queueing them.
- **Boundaries.** Clamp skip/seek/frame/percentage/queue positions to valid ranges. Frame back at the first frame is a no-op; frame forward at the last frame is a no-op. At a live/non-seekable stream, seek/skip/percentage keys are disabled without throwing.
- **Toggle semantics.** `Space`/`K` toggle pause; at end-of-file with the end screen showing, they follow the existing end-of-queue behavior (replay/next) rather than flashing the play glyph with no effect. `M` unmutes to the prior non-zero volume. `F` and double-click share one fullscreen state machine and restore the pre-fullscreen window bounds.

---

## 8. Acceptance checklist

### 8.1 Static map

- [ ] `Space` and `K` both toggle play/pause on the player stage; `Space` does not scroll or re-activate a toolbar button after a pointer click.
- [ ] `,` pauses if needed and steps one frame back; `.` pauses if needed and steps one frame forward; at the start/end the respective step is a no-op; repeated/held keys do not queue a backlog.
- [ ] `J`/`L` move by exactly the configured Skip step, matching the two skip buttons, and clamp at 0/duration.
- [ ] `←`/`→` always seek ±5 s regardless of Skip step; `↑`/`↓` always move volume ±5% within 0–200%; `M` mutes/unmutes.
- [ ] `S` saves a snapshot with the expected source-frame behavior and toast; repeated presses are debounced.
- [ ] `C` toggles subtitle visibility without losing the selected track; `T` opens/closes Tracks; `F` and double-click toggle fullscreen; `Esc` closes one layer at a time and never quits.
- [ ] `Shift+P`/`Shift+N` move the queue, not a plain `P`/`N` action; Previous restarts a first item at 0:00; single-item queue disables both.
- [ ] `[`/`]` step the speed presets in order and clamp at the ends; `0`–`9` jump to 0–90%; `?` toggles the help overlay; `Ctrl+O` opens a file.
- [ ] No player shortcut fires while typing in a field or while a menu/dialog/overlay owns the keyboard; shortcuts work with the Ukrainian layout active.

### 8.2 Dynamic skip help and icon

- [ ] For every Skip step value (5, 10, 15, 20, 30, 60, 120): the `J`/`L` row in Settings and the `?` overlay reads `Skip back or forward {value} seconds`; `J`/`L` keycaps and row order do not change.
- [ ] Both skip-button tooltips read `Skip back {value} seconds (J)` and `Skip forward {value} seconds (L)`; accessible names match; `aria-keyshortcuts` stays `J` / `L`.
- [ ] Skip-button glyphs show the current value; `120` fits and is optically centered in Clean and Bubbly styles at 100–150% scaling; both arrows remain 40 px hit targets.
- [ ] Changing Skip step on Playback and navigating to Controls shows the new value without a restart; changing it between playback sessions persists.
- [ ] Arrow seek row still reads `Seek back or forward 5 seconds` at every skip value; volume, frame, speed and percentage rows never change with Skip step.
- [ ] Longest English label (`Skip back or forward 120 seconds`) and its Ukrainian equivalent fit or wrap cleanly, are never ellipsized, and do not shift the key column.
- [ ] No hardcoded `10` remains in tooltips, OSD, aria labels, preview tiles or snapshot tests except as the default value of the single state.

### 8.3 Capitalization and help presentation

- [ ] Every action label in the Settings card, `?` overlay and tooltips is sentence case, verb-first, with no trailing period.
- [ ] No label reads `Next in Queue`, `Next Speed`, `Play Or Pause`, `Save Snapshot` (title case), `Skip Back / Forward Speed`, or similar mixed casing.
- [ ] Keycaps show `Space`, `Shift+P`, `Esc`, `Ctrl+O`, letters, arrows and punctuation without translation of letter keys.
- [ ] The Controls page still fits within the 720 px target height after going to 14 rows (2 × 7), at 100%, 125% and 150% scaling.

---

## 9. Sources

All URLs were accessed on 19 December 2026.

### Products

1. **YouTube Help — Keyboard shortcuts for YouTube.** <https://support.google.com/youtube/answer/7631406?hl=en>
2. **mpv — `etc/input.conf` (master), default key bindings with inline descriptions.** <https://raw.githubusercontent.com/mpv-player/mpv/master/etc/input.conf>
3. **mpv manual.** <https://mpv.io/manual/stable/>
4. **VLC Desktop User Documentation 3.0 — Hotkeys.** <https://docs.videolan.me/vlc-user/desktop/3.0/en/basic/hotkeys.html>
5. **VLC 3.0.x — `src/libvlc-module.c` (default keys, jump sizes, frame-next, snapshot, speed).** <https://github.com/videolan/vlc/blob/3.0.x/src/libvlc-module.c>
6. **VLC User Documentation — FAQ: How can I take screenshots?** <https://docs.videolan.me/vlc-user/en/support/faq/vlcmediaplayer.html#how-can-i-take-screenshots>
7. **MPC-BE — `src/apps/mplayerc/AppSettings.cpp` (default hotkey table).** <https://github.com/Aleksoid1978/MPC-BE/blob/master/src/apps/mplayerc/AppSettings.cpp>
8. **MPC-BE — `src/apps/mplayerc/AppSettings.h` (default jump distances, volume step 5).** <https://github.com/Aleksoid1978/MPC-BE/blob/master/src/apps/mplayerc/AppSettings.h>
9. **PotPlayer Keyboard Shortcuts — PotPlayer tutorials reference.** <https://potplayer.multimediaplayer.net/tutorials/shortcuts/>
10. **PotPlayer command list — PotPlayer Japanese Wiki (default hotkeys and command names).** <https://wikiwiki.jp/potplayer/%E5%8F%82%E7%85%A7/%E3%82%B3%E3%83%9E%E3%83%B3%E3%83%89%E4%B8%80%E8%A6%A7>
11. **IINA — `iina/config/iina-default-input.conf` (default input configuration, develop branch).** <https://github.com/iina/iina/blob/develop/iina/config/iina-default-input.conf>
12. **IINA — `iina/Base.lproj/KeyBinding.strings` (default action names such as Next frame / Previous frame).** <https://github.com/iina/iina/blob/develop/iina/Base.lproj/KeyBinding.strings>
13. **Plex Support — Plex HTPC Input Maps (supported commands and their meanings).** <https://support.plex.tv/articles/plex-htpc-input-maps>
14. **Plex Support — Plex Web App Player (older player-controls reference; last modified 2019).** <https://support.plex.tv/articles/200392226-plex-web-app-player/>
15. **Plex — `resources/inputmaps/keyboard.json` in the archived official `plex-media-player` repository.** <https://github.com/plexinc/plex-media-player/blob/master/resources/inputmaps/keyboard.json>
16. **Apple Support — Keyboard shortcuts in the Apple TV app on Mac.** <https://support.apple.com/guide/tvapp-mac/keyboard-shortcuts-atvc572afcf3/mac>
17. **Apple Support — Control video playback on Apple TV 4K (tvOS 26).** <https://support.apple.com/guide/tv/control-video-playback-atvb7944597f/26/tvos/26>
18. **Apple Support — Control playback in the Apple TV app.** <https://support.apple.com/guide/tvapp/control-playback-atvb5e386e66/web>
19. **Netflix Help Center — Using keyboard shortcuts on Netflix.** <https://help.netflix.com/en/node/24855>

### Style and background

20. **Microsoft Style Guide — Capitalization.** <https://learn.microsoft.com/en-us/style-guide/capitalization>
21. **Microsoft Learn — Typography in Windows (casing: sentence case for all UI text, including titles).** <https://learn.microsoft.com/en-us/windows/apps/design/style/typography>
22. **Apple Style Guide — C (capitalization: sentence-style and title-style definitions).** <https://support.apple.com/guide/applestyleguide/c-apsgb744e4a3/web>
23. **Apple Style Guide — T (tables: sentence-style capitalization for all parts, including column headings).** <https://support.apple.com/guide/applestyleguide/t-apsg841c3645/web>
24. **Adobe Premiere Help — Perform J-K-L dynamic trimming in Premiere (J/K/L shuttle background).** <https://helpx.adobe.com/vn_en/premiere/desktop/edit-projects/trim-clips/perform-j-k-l-dynamic-trimming-in-trim-mode.html>

### Internal references

- [settings-ia.md](settings-ia.md) — Skip step options and default; Keyboard shortcuts card budget (2 columns × 6 rows, 28 px rows, Controls page 712 px).
- [typography-icons.md](typography-icons.md) — Sentence-case labels in both locales; `Intl.PluralRules`; tabular numerals; no all-caps.
- [ui-principles.md](ui-principles.md) — Tooltip + `?` help model; `Esc` layer precedence; focus-visible shortcut tooltip.
- [design.md](../design.md) — Existing key set (`C`, `B`, `?`, `Ctrl+O`), speed presets, skip buttons, tooltip examples.
- [to-do.md](../../../to-do.md) — Richard's round 8 items: consistent capitalization, dynamic Skip step text, 0–90% wording, frame-by-frame stepping, K/J/L verification, dynamic ±number glyph.

### Source caveats

- **VLC 3.0** is the documented desktop version here. Its 3.0 source puts "Take video snapshot" on `Shift+S`, while the current VLC FAQ article says `Ctrl+Alt+S`; treat VLC snapshot as version-dependent. VLC's plain arrows are navigation bindings; the jump actions use the modifier tiers above.
- **Plex** does not publish one current cross-client keyboard table. The HTPC input-map article defines commands, the older Web Player article documents player controls, and the keymap cited comes from an official repository archived in 2022. Plex is used for direction, not as a key-for-key standard.
- **PotPlayer** is proprietary and its own current hotkey documentation is not publicly indexed in English; the cited tutorial and command wiki are the available community references, cross-checked against each other.
- **Apple TV** references cover two input models: the Siri Remote/Apple TV 4K (remote-first) and the Apple TV app on Mac (thin keyboard list). The iPhone/iPad and Windows TV-app shortcut sets are not treated as desktop-player models.
- **Defaults change and are remappable.** Every product here lets users customize keys (some only in certain clients). The report compares shipping defaults, not user-customized setups.
