# Reyna GitHub and release flow

Repo: Richmond108/Reyna (private for now)

Branches:
1. development: daily work and dev builds. All agents push here.
2. main: release branch. Only release commits and latest.json live here. Installed copies read latest.json from main.

Release steps:
1. Finish and verify on development.
2. Commit and push development.
3. Switch to main, merge development, bump version in package.json, src-tauri\tauri.conf.json and src-tauri\Cargo.toml.
4. Build with signing env set, produce Reyna_<version>_x64-setup.exe and .sig.
5. Create GitHub release on main, upload installer and .sig.
6. Write latest.json with version, notes, pub_date and platform url and signature, commit and push main.
7. Switch back to development.

Updater endpoint later: https://api.github.com/repos/Richmond108/Reyna/contents/latest.json?ref=main

Rules:
1. Never commit signing keys or passwords.
2. Never commit mpv.exe, node_modules or target folders.
3. main always holds the manifest installed apps read.