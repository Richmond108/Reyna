# Reyna branding and authorship provenance

**Status:** provenance statement for the current repository snapshot (Reyna
0.1.20, 21 December 2026). This documents what was found and what needs
confirmation; it is not a trademark clearance opinion or legal advice.

## Ownership statement

The **Reyna** name, the play-mark logo and brand mark (the gradient
rounded-square with the black rounded play triangle/play mark), the application
icons in `app/src-tauri/icons/`, the original UI icon sprite in
`app/src/index.html` (except the adapted `i-gear` below), and the original
project design mockups/recordings in `docs/designs/` are original project
artwork.

**Copyright (C) 2026 Richard** *(placeholder holder; the full legal name of the
copyright holder must be confirmed and used consistently in README, About,
notices, `Cargo.toml`/`package.json`, `bundle.copyright` and any signing
certificate)*.

These original works are licensed under **GPL-3.0-or-later** with the rest of
Reyna, except for the third-party elements listed below.

## How the artwork was produced (as recorded in the repository)

- **App icon / logo mark:** a simple gradient rounded-square with a black play
  mark, locally generated from a project Node PNG generator and converted to
  ICO/ICNS/PNG sizes with `npx tauri icon`. `docs/spike-status.md` records this
  process; `docs/designs/logo-studies.png` shows an early design study
  (historically labelled "PlayAria"). No stock, third-party icon-pack or Riot
  Games artwork was found in the icon files.
- **Inline SVG sprite:** hand-authored 24×24 inline `<symbol>` icons in
  `app/src/index.html` (68 symbols), styled by the app's CSS. 64 symbols appear
  original; `i-gear` is adapted from Google Material Icons (below); the
  remaining three — `i-min`, `i-close` and `i-code` — are trivial geometric
  shapes that also occur in common icon sets and are treated as original/generic.
- **Flags:** 61 PNG thumbnails in `app/src/flags/` are derived from Wikimedia
  Commons flag SVG thumbnails, all marked Public domain (provenance in
  [`licenses/flags-sources.csv`](../licenses/flags-sources.csv)).
- **Fonts:** no font files are bundled or redistributed. The app references
  Windows-installed fonts (`Segoe UI Variable`, `Segoe UI`, `Cascadia Mono`,
  `Consolas`) by family name only. Inter and Phosphor are **not** used by the
  app; they should not be credited as bundled app components.
- **Design documentation:** `docs/designs/**` (92 PNG, 2 MP4, 2 WebM, 74 HTML
  prototypes, 2 SVG glyphs, flag copies) is project design documentation
  rendered with the mockups and system fonts. It is not included in the Reyna
  installer, but it is published if the repository is made public.

## Third-party elements (exceptions to project ownership)

- **`i-gear` (Settings icon):** adapted from Google Material Icons
  `baseline-settings`, Copyright Google LLC, Apache License 2.0. The path was
  shortened/re-encoded and the centre hub converted to arcs. See
  [`licenses/Apache-2.0.txt`](../licenses/Apache-2.0.txt) and
  [`licenses/Material-Icons-NOTICE.txt`](../licenses/Material-Icons-NOTICE.txt).
  Either keep this notice or redraw `i-gear` as original artwork.
- **Flags:** Wikimedia Commons, Public domain (see
  `licenses/flags-sources.csv`). Some flag designs are historical or specific
  (for example `ar.png` is the Arab Revolt flag, `be.png` is the 1918/1991–1995
  white-red-white Belarusian flag, and `fa-lion.png` is the historical Lion and
  Sun flag used for Persian `fa`). National flag/emblem usage laws can apply
  separately from copyright.
- **Docs-only Inter outlines:** `docs/designs/src/glyph-skip-back.svg` and
  `glyph-skip-forward.svg` contain outlined "10" numerals derived from Inter
  Bold. Copyright (c) 2016 The Inter Project Authors, SIL Open Font License 1.1
  — [`licenses/Inter-OFL-1.1.txt`](../licenses/Inter-OFL-1.1.txt). Not in the
  installer.
- **Docs-only Feather-style gear:** the HTML prototypes under `docs/designs/src/`
  use a settings gear adapted from Feather Icons, Copyright (c) 2013-2023 Cole
  Bemis, MIT — [`licenses/Feather-MIT.txt`](../licenses/Feather-MIT.txt). Not in
  the installer.
- **Research screenshots:** `docs/research/` contains third-party reference
  material, including 18 Netflix UI screenshots under
  `docs/research/ui-design/shots/netflix/`, plus other third-party captures.
  They are research references, not project artwork and not app assets. Their
  rights have not been cleared for public redistribution: review them, obtain
  permission where needed, or exclude/remove them before making the repository
  public. Old names such as "PlayAria" and "CueIt" in historical design/research
  files are not current branding.

## Open items to confirm before public or commercial launch

1. **Confirm the copyright holder's full legal name** and use it everywhere
   consistently (replace the "Richard" placeholder).
2. **Confirm authorship/tool terms:** who designed the logo/play mark and icon
   set (Richard, a contractor, or an AI/design tool), and under what terms.
   Archive the original SVG/design source file and a short assignment/authorship
   note; only the generated PNG/ICO/ICNS outputs are currently tracked.
3. **Decide the `i-gear` path:** keep the Material Icons attribution and
   modification notice, or redraw it as original artwork.
4. **Trademark note ("Reyna"):** "Reyna" is also the name of a Riot Games
   *Valorant* character. No affiliation with or endorsement by Riot Games is
   claimed, no Riot artwork is used, and the logo should stay visually distinct
   from Riot's game art and marks. No trademark clearance search has been
   recorded; before public promotion, store listing or commercial launch,
   consider a trademark search (Ukraine/EU/US as relevant) and advice from
   counsel. This does not block private/local use of the repository, but it is
   a conscious decision for public distribution.
5. **Docs publication decision:** if `docs/designs` is published with the
   repository, keep the docs-only Inter/Feather notices above (already placed
   in `licenses/`) or replace those two SVG glyphs and the prototype gear.
   Exclude or clear `docs/research/` third-party screenshots.
6. **Unused assets:** the Android/iOS icon sets and three unused flags
   (`eg.png`, `ir.png`, `np.png`) are generated/project assets but currently
   unused; they may be removed or kept with the same provenance.
