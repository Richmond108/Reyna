# check-whatsnew.ps1 - refuse a release build when What's New text is stale.
$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
$pkg = Get-Content (Join-Path $root 'app\package.json') -Raw -Encoding UTF8 | ConvertFrom-Json
$ver = [string]$pkg.version
$main = Get-Content (Join-Path $root 'app\src\main.js') -Raw -Encoding UTF8
$errors = @()
if (-not ($main -match ("about_version:\s*'" + [regex]::Escape($ver) + "'"))) { $errors += "about_version does not match $ver" }
if (-not ($main -match ("whats_sub:\s*'Reyna\s+" + [regex]::Escape($ver) + "'"))) { $errors += "whats_sub does not name version $ver" }
if (-not ($main -match ("whats_date:\s*'v" + [regex]::Escape($ver) + "\s"))) { $errors += "whats_date does not start with v$ver" }
$keys = @('wn_p1','wn_p2','wn_p3','wn_s1','wn_s2','wn_s3','wn_f1','wn_f2','wn_f3')
foreach ($k in $keys) {
  $hits = [regex]::Matches($main, ("(?m)^\s*" + $k + ":\s*'([^']+)'")).Count
  if ($hits -lt 2) { $errors += "What's New line $k missing in one language" }
}
if ($errors.Count -gt 0) {
  Write-Output ('FATAL: What''s New is not updated for ' + $ver)
  $errors | ForEach-Object { Write-Output ('  - ' + $_) }
  exit 1
}
Write-Output ('What''s New check passed for ' + $ver)