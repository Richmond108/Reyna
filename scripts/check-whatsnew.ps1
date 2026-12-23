# check-whatsnew.ps1 - refuse a release build when What's New text is stale.
$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
$pkg = Get-Content (Join-Path $root 'app\package.json') -Raw -Encoding UTF8 | ConvertFrom-Json
$ver = [string]$pkg.version
$localesDir = Join-Path $root 'app\src\locales'
$checker = Join-Path $PSScriptRoot 'check-whatsnew.js'
$errors = @()

$prev = $ErrorActionPreference; $ErrorActionPreference = 'Continue'
try { $raw = @(& node $checker $localesDir $root $ver 2>$null) } finally { $ErrorActionPreference = $prev }
$nodeCode = $LASTEXITCODE
if ($nodeCode -ne 0 -or -not $raw) {
  Write-Output ('FATAL: What''s New is not updated for ' + $ver)
  Write-Output ('  - could not evaluate locale files in app\src\locales with Node')
  exit 1
}
try { $resolved = (($raw -join "`n") | ConvertFrom-Json) } catch {
  Write-Output ('FATAL: What''s New is not updated for ' + $ver)
  Write-Output ('  - could not parse locale evaluation result')
  exit 1
}
$en = $resolved.en
$uk = $resolved.uk
if (-not $en -or -not $uk) {
  $errors += 'locale data for en or uk is missing'
} else {
  foreach ($pair in @(@('en', $en), @('uk', $uk))) {
    $code = $pair[0]; $r = $pair[1]
    if ($r.error) { $errors += $r.error; continue }
    if (-not $r.about_version) { $errors += "about_version does not match $ver in $code" }
    if (-not $r.whats_sub) { $errors += "whats_sub does not name version $ver in $code" }
    if (-not $r.whats_date) { $errors += "whats_date does not start with v$ver in $code" }
  }
  $keys = @('wn_p1','wn_p2','wn_p3','wn_s1','wn_s2','wn_s3','wn_f1','wn_f2','wn_f3')
  if (-not $en.error -and -not $uk.error) {
    foreach ($k in $keys) {
      $e = $en.wn.$k
      $u = $uk.wn.$k
      $eOk = $e -and $e.nonempty
      $uOk = $u -and $u.nonempty
      if (-not ($eOk -and $uOk)) { $errors += "What's New line $k missing in one language" }
      elseif (-not ($e.fresh -and $u.fresh)) { $errors += "What's New line $k still has an old value in one language" }
    }
  }
}
if ($errors.Count -gt 0) {
  Write-Output ('FATAL: What''s New is not updated for ' + $ver)
  $errors | ForEach-Object { Write-Output ('  - ' + $_) }
  exit 1
}
Write-Output ('What''s New check passed for ' + $ver)
