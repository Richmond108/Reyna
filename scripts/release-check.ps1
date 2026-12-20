<#
release-check.ps1 - pre-release gate for Reyna.
Checks the tree is clean, the version matches in Cargo.toml, tauri.conf.json and
package.json, signing keys exist, and the version tag is not already on GitHub.
#>
[CmdletBinding()]
param()
$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
function Fail([string]$m) { Write-Output "FAIL: $m"; exit 1 }
$prev = $ErrorActionPreference; $ErrorActionPreference = 'Continue'
$dirty = @(git -C $root status --porcelain 2>$null)
$ErrorActionPreference = $prev
if ($dirty.Count -gt 0) { $dirty | Select-Object -First 10 | ForEach-Object { Write-Output "  $_" }; Fail 'working tree is dirty' }
$cargo = [IO.File]::ReadAllText((Join-Path $root 'app\src-tauri\Cargo.toml'))
$conf = [IO.File]::ReadAllText((Join-Path $root 'app\src-tauri\tauri.conf.json'))
$pkg = [IO.File]::ReadAllText((Join-Path $root 'app\package.json'))
if ($cargo -notmatch '(?ms)^\[package\][^\[]*?^version\s*=\s*"([^"]+)"') { Fail 'no Cargo version' }
$v = $Matches[1]
if ($conf -notmatch '"version"\s*:\s*"([^"]+)"') { Fail 'no tauri.conf version' }
if ($Matches[1] -ne $v) { Fail "tauri.conf version $($Matches[1]) does not match Cargo $v" }
if ($pkg -notmatch '"version"\s*:\s*"([^"]+)"') { Fail 'no package.json version' }
if ($Matches[1] -ne $v) { Fail "package.json version $($Matches[1]) does not match Cargo $v" }
if (-not (Test-Path (Join-Path $root 'reyna-updater.key'))) { Fail 'missing reyna-updater.key' }
if (-not (Test-Path (Join-Path $root '.updater-key-password'))) { Fail 'missing .updater-key-password' }
$token = $env:GITHUB_TOKEN
if (-not $token) {
  $q = "protocol=https`nhost=github.com`n`n"
  $out = @($q | git -C $root credential fill 2>$null)
  foreach ($line in $out) { if ($line -like 'password=*') { $token = $line.Substring(9) } }
}
if ($token) {
  $h = @{ Authorization = "Bearer $token"; Accept = 'application/vnd.github+json'; 'User-Agent' = 'reyna-release-check' }
  try {
    $r = Invoke-WebRequest -Uri "https://api.github.com/repos/Richmond108/Reyna/releases/tags/v$v" -Headers $h -UseBasicParsing -TimeoutSec 30
    Fail "release v$v already exists (HTTP $($r.StatusCode))"
  } catch {
    $sc = 0; if ($_.Exception.Response) { $sc = [int]$_.Exception.Response.StatusCode }
    if ($sc -ne 404) { Fail "release tag check failed (HTTP $sc)" }
  }
}
Write-Output "OK: version $v is ready to build and release"
exit 0