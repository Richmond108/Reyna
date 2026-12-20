# Reyna — app scaffold (working title)

Tauri 2 + plain HTML/CSS/JS shell for the Windows video/audio player described in
`../docs/research/tech-stack.md` and `../docs/research/design.md`.

## Layout

```
app/
  package.json              # @tauri-apps/cli 2.13.1, @tauri-apps/api 2.13.0
  src/                      # plain HTML/CSS/JS placeholder shell (no bundler)
  src-tauri/
    Cargo.toml              # tauri 2.13.1, tauri-build 2.8.1
    tauri.conf.json         # transparent, frameless, noRedirectionBitmap window; strict CSP
    capabilities/default.json  # core:default only
    src/mpv.rs              # mpv.exe sidecar spawn (--wid, IPC pipe, Job Object)
    src/lib.rs              # Tauri commands + resource resolution
    resources/mpv/          # pinned mpv.exe (+ mpv.com, d3dcompiler_43.dll)
    resources/tools/        # pinned ffmpeg.exe, ffprobe.exe
  THIRD-PARTY-NOTICES.md
```

## Safety

Do **not** run `npm run dev` / `tauri dev` or launch the built exe while someone
is using the desktop: it opens a visible window and starts `mpv.exe` embedded
in it. See `../docs/spike-status.md` for compile checks and the deferred visual
spike command.

## Engine wiring

- Rust spawns `resources/mpv/mpv.exe` with `--wid=<main HWND as u32>`, a
  per-run named pipe `\\.\pipe\mediaplayer-<pid>-<nanos>`, `--no-config`,
  `--idle=yes`, `--force-window=yes`, `--keep-open=always`, `--vo=gpu-next`,
  `--gpu-api=d3d11`, `--gpu-context=d3d11`, `--hwdec=auto-safe`,
  `--volume-max=200`, `--sub-auto=fuzzy`, `--embeddedfonts=yes`,
  `--audio-display=no`, and no built-in input bindings/OSC.
- mpv is attached to a kill-on-close Windows Job Object and terminated on exit.
- Observed properties are forwarded to the frontend as `mpv-event` Tauri events.
- Frontend calls only typed commands: `mpv_get_status`, `mpv_start`,
  `mpv_load`, `mpv_set_pause`, `mpv_toggle_pause`, `mpv_seek`,
  `mpv_set_volume`, `mpv_set_mute`, `mpv_set_speed`, `mpv_set_track`,
  `mpv_stop`, `mpv_screenshot`, `mpv_get_info`, `mpv_shutdown`.
  There is no arbitrary mpv command or shell passthrough.
