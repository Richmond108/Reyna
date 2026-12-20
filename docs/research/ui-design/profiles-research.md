# Unified Settings Profiles: Research and Recommendation

**Project:** PlayAria (Windows media player)
**Date:** 2026-12-20
**Scope:** One user-named profile that stores every player setting: general, playback, subtitles, appearance and controls.

## 1. What mature apps do

| Product | Model and evidence | Lesson for PlayAria |
| --- | --- | --- |
| **VS Code Profiles** ([docs](https://code.visualstudio.com/docs/configure/profiles)) | A named profile bundles settings, keyboard shortcuts, snippets, tasks, extensions and UI state. A new profile copies the Default profile, a template or an existing profile, or starts empty; it may cover only a subset and fall back to Default for the rest. Profiles can be associated with folders. Export writes a local `.code-profile` or a secret GitHub gist. Import opens the creation form with the contents preselected for review. | Closest model for a complete, shareable bundle: choose a copy source and review before import. |
| **OBS Studio Profiles** ([docs](https://obsproject.com/kb/profiles)) | A Profile saves Stream (including connected account), Video (including canvas resolution) and Output settings. Scenes and sources are deliberately excluded into separate Scene Collections. The Profile menu offers New, Duplicate, Rename, Remove and Import/Export; import and export use JSON files. | Good menu verbs and JSON exchange, but a split scope is exactly what a unified profile must avoid. |
| **Kodi Profiles** ([wiki](https://kodi.wiki/view/Profiles)) | Each profile is a full per-user userdata folder holding skin, keymaps, network settings, add-ons, libraries and media sources. Creation can copy settings and media sources from the default user or start fresh. Switching means Load profile or log off and log in. Locks exist, but the wiki states profiles are not a security feature. Exchange means copying the profile folder, not one preset file. | Complete isolation is heavyweight and not portable; export one self-contained profile file instead. |
| **mpv profiles** ([manual](https://mpv.io/manual/stable/#profiles)) | `[name]` sections in text config files group arbitrary player options. `profile=other` composes profiles; `--profile` applies at launch and `apply-profile` at runtime; `profile-restore=copy` or `copy-equal` backs up overwritten values so they can be restored. `profile-cond` applies profiles automatically through unsandboxed Lua. There is no GUI or import wizard. | Reversible apply and composition are useful ideas, but data-only profiles must never carry executable conditions. |
| **Windows Terminal profiles** ([settings schema](https://learn.microsoft.com/en-us/windows/terminal/customize-settings/profile-general), [fragments](https://learn.microsoft.com/en-us/windows/terminal/json-fragment-extensions)) | `settings.json` has `profiles.defaults` plus per-profile overrides for shell, appearance and icon. A `$schema` URI enables editor validation, and JSON fragments add or update profiles by GUID. Profiles are launch targets, not whole-app settings. There is no profile export/import UI, and resetting means deleting `settings.json`. | Copy the schema validation and stable GUID identity, not the limited shell-profile scope. |
| **JetBrains IDEs** ([docs](https://www.jetbrains.com/help/idea/sharing-your-ide-settings.html)) | `File > Manage IDE Settings > Export Settings` lets the user tick components and writes a ZIP; Import Settings lets the user choose components again. Only IDE-level settings are included, not project settings. Plugin IDs are exported, plugin binaries are not. Backup and Sync adds account sync with restorable history. | Component selection is useful for advanced exchange; a simple profile should select everything by default. |
| **foobar2000** ([changelog](https://www.foobar2000.org/changelog-old), [mobile changelog](https://foobar2000.org/changelog-android)) | Default UI exports and imports an appearance theme, and import shows a preview before the user approves it. Desktop documentation covers theme exchange, not a whole-settings profile. Mobile changelogs add configuration export/import for settings transfer. | Appearance-only presets leave playback, subtitles and controls behind. Preview before commit is a good pattern. |

**Pattern:** none of the researched products covers every dimension. OBS, Windows Terminal and foobar2000 exchange only slices. Kodi is complete but folder-based. mpv has no GUI. VS Code is the nearest full model. PlayAria should combine VS Code's complete, reviewed bundle with the plain JSON exchange and simple verbs seen in OBS and foobar2000.

## 2. Recommended UX

**Model and scope**
- One active profile at a time. It is a complete snapshot of five blocks: `general` (language, startup), `playback`, `subtitles` (defaults and rendering), `appearance`, and `controls` (bindings, toolbar and presets). Editing any Settings page writes to the active profile. Do not create separate subtitle, theme or control preset libraries.
- Keep non-settings out: window position and monitor, queue, playback position, recent items, caches and update state. Custom images and fonts are files, not JSON. Store an asset reference; export warns that those files are not included, and import falls back to the bundled default if a file is missing.
- Built-in **Default** is always present, cannot be renamed or deleted, and is the fallback. Changes to the active profile autosave after each committed control change using an atomic write. There is no Apply button and no save prompt before switching. If a write fails, keep the in-memory value and show Retry.

**Profiles page and naming**
- Put a Profiles section at the top of Settings, plus a Profiles submenu in the app menu and tray. Rows show an optional icon or color, name, an "Active" text badge with checkmark, and an overflow menu (Duplicate, Rename, Export, Reset, Delete). Header actions are New profile and Import profile. Show the active profile name in the Settings header so users know where edits go.
- New profile dialog: Name with a unique suggestion such as "Profile 1", optional icon or color, and Start from (Current settings or Default). Creating a profile activates it. Duplicate copies all settings into an inactive profile with a unique suggested name such as "Night viewing copy". Rename reuses the name dialog with the current name selected.
- Names: 1 to 48 characters after trimming and collapsing internal whitespace. Unicode is allowed; control characters are not. Uniqueness is case-insensitive using invariant comparison; "Default" is reserved. Show inline error text under the field. Store a UUID internally; a display name, filename or export file never acts as identity.

**Switch, export and import**
- Switch from a row's Switch action or the app menu. Apply atomically: appearance and controls update live, current playback and queue continue, and only settings that truly need it (for example interface language) show "Restart now" and "Later". Announce the new active name without a success modal.
- Export opens a save dialog from the active header or any row menu, defaults to `<name>.playaria-profile.json`, and writes the saved state. Export does not require the profile to be active. Warn when the profile references custom assets that will not be included.
- Import opens a file picker, validates the file, then shows a preview: source filename, editable profile name, app version, five-block summary and warnings. If valid, create an inactive profile with a fresh UUID and show "Imported 'X'" with a Switch action. Import itself changes no active setting; one more click applies the profile.
- On a case-insensitive name conflict, show an inline choice with **Keep both** selected by default (name prefilled to a unique variant), **Replace existing "X"** (destructive, enabled only after explicit selection), or Cancel. Replace overwrites only that profile's contents, keeps its UUID, and applies live if it is active. Default cannot be replaced. Typing a colliding name manually is blocked inline. Never overwrite silently.

**Reset, validation and conflicts**
- Reset to defaults on a row or the active header confirms: "Reset all settings in 'X' to factory defaults? Other profiles are unchanged." It keeps the name; Default resets to factory values too. There is no reset-all-profiles action. Delete is disabled for Default and the active profile, so the user must switch first; the confirmation names the profile. No undo is offered after confirmation.
- Validate names inline. Ordinary controls constrain ranges, enums and colors so invalid values cannot be saved. Import validates against the JSON Schema and semantic rules before preview. Structural, type, version or reserved-name errors reject the whole file, show a dialog listing up to 10 human-readable field names with Copy details, and change nothing. Warnings such as an unknown field or missing asset allow preview and import with explicit fallback.
- Import never merges with current settings. It either creates a new profile or replaces one chosen existing profile. No partial apply, no per-setting conflict dialog and no inherited values from another profile.

## 3. File format

**Recommendation:** one UTF-8 JSON snapshot with extension `.playaria-profile.json` and MIME type `application/json`, pretty-printed with two spaces. Use a strict parser: no comments, trailing commas or duplicate keys. Reject files over 1 MB before parsing. Validate with [JSON Schema draft 2020-12](https://json-schema.org/draft/2020-12) bundled with the app. A `$schema` property may aid editor autocomplete, but the app never fetches it.

```json
{
  "formatVersion": 1,
  "appVersion": "1.0.0",
  "name": "Night viewing",
  "settings": {
    "general": { "language": "uk", "startup": "home" },
    "playback": {},
    "subtitles": {},
    "appearance": {},
    "controls": {}
  }
}
```

- Required properties: `formatVersion`, `appVersion`, `name`, `settings`, and all five settings blocks. `appVersion` is informational [SemVer](https://semver.org/). `formatVersion` is an integer starting at 1 and increments only for breaking shape changes. Reject a value greater than the supported version with "This profile was created by a newer version of PlayAria." Migrate older known versions before validation.
- Schema basics: `type`, `required`, `properties`, `enum`, numeric `minimum` and `maximum`, string length and pattern rules for colors and key names, and `$defs` for shared value objects. The file is passive data only: no scripts, expressions, remote URLs, executable paths or binary assets. Unknown keys are stripped with a warning and never applied. Future additive keys remain optional within version 1 so older builds degrade safely.
- Full snapshot means export writes every setting, not only values that differ from Default. Switching, importing and resetting replace the whole settings state atomically. Missing optional fields added in later 1.x releases take built-in defaults; missing required fields are fatal. Unknown blocks are dropped with a warning. Replace existing swaps only the chosen target profile.
- Merge versus replace: replace only. Do not merge imported values over the active profile, and do not inherit values from another profile. The whole point of one complete profile is that its behavior and its export are the same thing.

## 4. Three pitfalls and accessibility

1. **Incomplete scope or hidden inheritance.** OBS drops scenes, Windows Terminal profiles cover only shells, foobar themes cover appearance, and VS Code partial profiles fall back to Default. Users then cannot tell what a switch changes or what an export contains. Fix: include all five blocks in every profile, export full snapshots, avoid fallback and per-key merge, and disclose excluded session state and asset files.
2. **Destructive collisions.** Silent import overwrite, case-only duplicate names, deleting the active profile, or resetting without naming the target destroys settings the user meant to keep. Fix: invariant case-insensitive naming, UUID identity, Keep both as the default, explicit Replace, protected Default and active profile, named confirmations, and atomic writes. [WCAG 3.3.4](https://www.w3.org/WAI/WCAG22/Understanding/error-prevention-legal-financial-data.html) supports confirmation or reversibility for destructive changes to user data.
3. **Version and trust drift.** Newer files, renamed keys, absolute asset paths, missing fonts or images, huge payloads and executable config features can break or endanger the player. Fix: integer format version checks, upcast migrations, a bundled schema, strict parsing and a size cap, passive data only, and asset fallback with a warning. Never execute anything from an imported profile or fetch its `$schema`.

**Accessibility notes** ([WAI-ARIA APG dialog pattern](https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/), [WCAG 4.1.3](https://www.w3.org/WAI/WCAG22/Understanding/status-messages.html))
- Give every row action and icon a visible text label or an accessible name containing the profile, such as "Actions for Night viewing". No drag-only ordering, hover-only actions, or icon-only and color-only state. Active uses the text badge plus checkmark.
- Dialogs follow the modal dialog pattern: focus moves to the name field or dialog heading, Tab stays inside, Escape cancels, and focus returns to the invoking control (or the next logical row after delete or import). For Replace, Reset and Delete, place initial focus on the safe choice: Cancel or Keep both.
- Announce switch, import, rename and reset results through a status region without moving focus. Errors use a persistent dialog or alert, not a vanishing toast. Never use color alone for state; keep text and controls at WCAG AA contrast and at least 24 x 24 px targets.
- Keep focus indicators clearly visible under every theme a profile can apply. Suppress theme and background transitions when reduced motion is requested. OS text scale, high contrast and screen reader settings always override profile values.

## 5. Decisions

| Area | Decision |
| --- | --- |
| Profile unit | One complete snapshot: general, playback, subtitles, appearance, controls. One active profile at a time. |
| Persistence | Auto-save the active profile after committed changes with an atomic write. No Apply button, save prompt or draft state. |
| Built-in Default | Always present; protected from rename, delete and replace; Reset restores factory values. Fallback for a new install. |
| Create and duplicate | New starts from Current or Default and becomes active. Duplicate makes an inactive full copy with a unique suggested name. |
| Naming | 1-48 characters, trimmed, Unicode, case-insensitive invariant uniqueness, "Default" reserved. Internal UUID and separate sanitized export filename. |
| Switching | Profiles page or app menu. Atomic replace of all settings; playback and queue continue; restart only where required. |
| Export | Any profile, saved state, full snapshot, `<name>.playaria-profile.json`. Custom asset files are excluded with a warning. |
| Import | Validate, preview, create an inactive profile with a fresh UUID and a Switch action. Keep both is the default; Replace requires explicit choice. |
| Reset and delete | Confirm with the profile name. Reset keeps the name; no bulk reset. Default and active profile cannot be deleted. |
| File format | UTF-8 pretty JSON, strict parser, 1 MB cap, bundled JSON Schema 2020-12, `formatVersion: 1`, SemVer `appVersion`. |
| Compatibility | Reject a newer formatVersion; migrate older versions; drop unknown keys with a warning; default missing optional fields; never partially apply. |
| Merge rule | Replace only. No per-key merge and no inheritance across profiles. |
| Accessibility | Full keyboard operation, text Active badge, managed dialog focus, status announcements, named confirmations, theme-safe focus rings. |
