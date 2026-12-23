# Reyna GitHub and release flow

Repo: Richmond108/Reyna (private)
Local repo: E:\MediaPlayer, app sources in E:\MediaPlayer\app

Branches:
1. development: daily work and dev builds. All changes go here.
2. main: release branch. Only release commits and latest.json live here. Installed copies read latest.json from main.

## Build a signed release

Run from the repo root after bumping the version in app\package.json, app\src-tauri\Cargo.toml and app\src-tauri\tauri.conf.json:

    powershell -ExecutionPolicy Bypass -File scripts\release-check.ps1
    powershell -ExecutionPolicy Bypass -File scripts\build-release.ps1

build-release.ps1 loads reyna-updater.key and .updater-key-password (both gitignored) and runs `tauri build`. It writes:

    app\src-tauri\target\release\bundle\nsis\Reyna_<version>_x64-setup.exe
    app\src-tauri\target\release\bundle\nsis\Reyna_<version>_x64-setup.exe.sig

## Publish the update

Commit and push development first so the tree is clean, then run:

    powershell -ExecutionPolicy Bypass -File scripts\release.ps1 -Notes "what changed"

The script refuses a dirty tree, creates or updates the GitHub release v<version>, uploads the signed installer and its .sig, writes latest.json, commits it to main, pushes main, reads latest.json back and returns to development. Dry run: add -DryRun.

## Update flow in the app

- Tauri plugin updater checks https://api.github.com/repos/Richmond108/Reyna/contents/latest.json?ref=main with the read-only token baked into src-tauri\src\lib.rs (GitHub Contents API requires auth on a private repo).
- The app checks silently about 3 seconds after start and then every hour, shows a toast with Install when a newer version exists, and the About page has Check for updates plus download and install.
- Installer download goes through the release asset api.github.com URL with the same token, the signature is verified with the pubkey in app\src-tauri\tauri.conf.json.

## Rules

1. Never commit reyna-updater.key, .updater-key-password, mpv.exe, ffmpeg.exe, yt-dlp.exe, node_modules or target folders.
2. main always holds the manifest installed apps read.
3. Never release the same version twice with different bytes without updating latest.json through the script.
4. The build machine needs app\src-tauri\resources\ffmpeg\ffmpeg.exe and app\src-tauri\resources\ytdlp\yt-dlp.exe present (gitignored) and app\src-tauri\resources\mpv\mpv.exe.
## What's New rule

Every version bump MUST rewrite the What's New lines (wn_* in app\src\locales\en.js, uk.js and pl.js, plus app\src\whatsnew-i18n.js for the other 57 languages), about_version, whats_sub and whats_date. build-release.ps1 runs scripts\check-whatsnew.ps1 and stops the build if the version/date/lines are stale.
