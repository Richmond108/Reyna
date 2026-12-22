# build-release.ps1 - signed Tauri release build for Reyna.
[CmdletBinding()]
param()
$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
$appRoot = Join-Path $root 'app'
$keyPath = Join-Path $root 'reyna-updater.key'
$pwPath = Join-Path $root '.updater-key-password'
if (-not (Test-Path $keyPath)) { Write-Output 'FATAL: missing reyna-updater.key'; exit 1 }
if (-not (Test-Path $pwPath)) { Write-Output 'FATAL: missing .updater-key-password'; exit 1 }
$env:TAURI_SIGNING_PRIVATE_KEY = ([IO.File]::ReadAllText($keyPath)).Trim()
$env:TAURI_SIGNING_PRIVATE_KEY_PASSWORD = ([IO.File]::ReadAllText($pwPath)).Trim()
$env:CARGO_BUILD_JOBS = '2'
$uiBuild = & powershell -NoProfile -ExecutionPolicy Bypass -File (Join-Path $PSScriptRoot 'build-setup-ui.ps1') 2>&1
$uiBuild | ForEach-Object { Write-Output $_ }
if ($LASTEXITCODE -ne 0) { exit 1 }
$wnCheck = & powershell -NoProfile -ExecutionPolicy Bypass -File (Join-Path $PSScriptRoot 'check-whatsnew.ps1') 2>&1
$wnCheck | ForEach-Object { Write-Output $_ }
if ($LASTEXITCODE -ne 0) { exit 1 }
Push-Location $appRoot
try {
  & (Join-Path $appRoot 'node_modules\.bin\tauri.cmd') build
  $code = $LASTEXITCODE
} finally { Pop-Location }
exit $code