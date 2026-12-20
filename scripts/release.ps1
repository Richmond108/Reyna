<#
release.ps1 - publish the signed Reyna build that is already on disk.

Run after a signed `npx tauri build`:

    powershell -ExecutionPolicy Bypass -File scripts\release.ps1
    powershell -ExecutionPolicy Bypass -File scripts\release.ps1 -DryRun
    powershell -ExecutionPolicy Bypass -File scripts\release.ps1 -Notes "what changed"

What it does
  1. Refuses a dirty working tree.
  2. Refuses missing build artifacts or signatures.
  3. Reads the version from app\src-tauri\Cargo.toml.
  4. Ensures GitHub release v<version> exists on the private repo and uploads
     the signed NSIS installer plus its .sig.
  5. Writes latest.json for platform windows-x86_64-nsis.
  6. Commits latest.json to main and pushes it, then reads it back.
  7. Returns to the starting branch.
#>
[CmdletBinding()]
param(
  [switch]$DryRun,
  [string]$Notes = '',
  [string]$OutPath = ''
)

$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
$appRoot = Join-Path $root 'app'
$scratch = Join-Path $env:TEMP 'reyna-release'

function Fail([string]$m) { Write-Output "FATAL: $m"; exit 1 }
function Log([string]$m) { Write-Output $m }
function Quiet-Git {
  param([Parameter(ValueFromRemainingArguments = $true)][string[]]$Rest)
  $prev = $ErrorActionPreference
  $ErrorActionPreference = 'Continue'
  try { & git -C $root @Rest 2>$null | Out-Null }
  finally { $ErrorActionPreference = $prev }
}

$remoteUrl = (git -C $root remote get-url origin 2>$null)
if ($LASTEXITCODE -ne 0 -or -not $remoteUrl) { Fail 'no origin remote' }
if ($remoteUrl -match 'github\.com[:/]([^/]+)/([^/]+?)(\.git)?$') { $Repo = "$($Matches[1])/$($Matches[2])" }
else { Fail "origin is not github.com: $remoteUrl" }
Log "repo      : $Repo (private)"

# 1. dirty tree refuses
$prev = $ErrorActionPreference; $ErrorActionPreference = 'Continue'
$dirty = @(git -C $root status --porcelain 2>$null)
$ErrorActionPreference = $prev
if ($dirty.Count -gt 0) {
  $dirty | Select-Object -First 12 | ForEach-Object { Write-Output "           $_" }
  Fail "working tree is dirty ($($dirty.Count) entries) - commit first"
}
Log 'tree      : clean'

# 2. version built
$cargoPath = Join-Path $appRoot 'src-tauri\Cargo.toml'
if (-not (Test-Path $cargoPath)) { Fail "missing $cargoPath" }
$cargo = [IO.File]::ReadAllText($cargoPath)
if ($cargo -notmatch '(?ms)^\[package\][^\[]*?^version\s*=\s*"([^"]+)"') { Fail 'no version in Cargo.toml' }
$version = $Matches[1]
if ($version -notmatch '^\d+\.\d+\.\d+') { Fail "version is not semver: $version" }
Log "version   : $version (app\src-tauri\Cargo.toml)"
if (-not $Notes) { $Notes = "Reyna $version" }

# 3. signed artifacts
$bundle = Join-Path $appRoot 'src-tauri\target\release\bundle'
$nsis = Join-Path $bundle "nsis\Reyna_${version}_x64-setup.exe"
$sigPath = "$nsis.sig"
foreach ($f in @($nsis, $sigPath)) {
  if (-not (Test-Path $f) -or (Get-Item $f -ErrorAction SilentlyContinue).Length -eq 0) {
    Fail "build artifact missing: $f - run scripts\build-release.ps1 first"
  }
}
$rawSig = ([IO.File]::ReadAllText($sigPath)).Trim()
if (-not $rawSig) { Fail "empty signature: $sigPath" }
$txt = $rawSig
if ($rawSig -notlike 'untrusted comment:*') {
  try { $txt = [Text.Encoding]::UTF8.GetString([Convert]::FromBase64String(($rawSig -replace '\s', ''))) }
  catch { Fail "not a minisign signature and not base64: $sigPath" }
}
if ($txt -notlike 'untrusted comment:*') { Fail "not a minisign signature: $sigPath" }
Log 'artifacts : NSIS installer and signature present'
$nsisSig = $rawSig

function Get-Token {
  if ($env:GITHUB_TOKEN) { return $env:GITHUB_TOKEN }
  $q = "protocol=https`nhost=github.com`n`n"
  $out = @($q | git -C $root credential fill 2>$null)
  foreach ($line in $out) { if ($line -like 'password=*') { return $line.Substring(9) } }
  return $null
}
function Invoke-Gh($Method, $Uri, $Headers, $Body, $InFile, $ContentType, $Allow404) {
  try {
    $p = @{ Uri = $Uri; Method = $Method; Headers = $Headers; TimeoutSec = 180; UseBasicParsing = $true }
    if ($Body) { $p.Body = $Body; $p.ContentType = 'application/json' }
    if ($InFile) { $p.InFile = $InFile; $p.ContentType = $ContentType }
    $r = Invoke-WebRequest @p
    return @{ ok = $true; status = [int]$r.StatusCode; content = $r.Content }
  } catch {
    $sc = 0
    if ($_.Exception.Response) { $sc = [int]$_.Exception.Response.StatusCode }
    if ($Allow404 -and $sc -eq 404) { return @{ ok = $false; status = 404; content = '' } }
    Fail "$Method $Uri -> HTTP $sc"
  }
}
function Asset-Url($id) { "https://api.github.com/repos/$Repo/releases/assets/$id" }

$pubDate = (Get-Date).ToUniversalTime().ToString('yyyy-MM-ddTHH:mm:ssZ')
function New-Manifest([string]$url) {
  return [ordered]@{
    version  = $version
    notes    = $Notes
    pub_date = $pubDate
    platforms = [ordered]@{
      'windows-x86_64-nsis' = [ordered]@{ signature = $nsisSig; url = $url }
      'windows-x86_64'      = [ordered]@{ signature = $nsisSig; url = $url }
    }
  }
}
function Write-Manifest($m, $path) {
  $dir = Split-Path -Parent $path
  if ($dir -and -not (Test-Path $dir)) { New-Item -ItemType Directory -Path $dir -Force | Out-Null }
  [IO.File]::WriteAllText($path, ($m | ConvertTo-Json -Compress -Depth 6), (New-Object System.Text.UTF8Encoding($false)))
}

if ($DryRun) {
  if (-not $OutPath) { $OutPath = Join-Path $scratch 'latest.dryrun.json' }
  Write-Manifest (New-Manifest (Asset-Url 0)) $OutPath
  $parsed = Get-Content -LiteralPath $OutPath -Raw | ConvertFrom-Json
  if ($parsed.version -ne $version) { Fail 'dry run manifest version mismatch' }
  Log "dry run   : manifest written to $OutPath"
  Log "           version=$($parsed.version) pub_date=$($parsed.pub_date)"
  Log 'dry run   : nothing was tagged, released, committed or pushed'
  exit 0
}

$token = Get-Token
if (-not $token) { Fail 'no github.com credential - set GITHUB_TOKEN' }
$H = @{ Authorization = "Bearer $token"; Accept = 'application/vnd.github+json'; 'User-Agent' = "reyna-release/$version"; 'X-GitHub-Api-Version' = '2022-11-28' }

Quiet-Git fetch origin main
if ($LASTEXITCODE -ne 0) { Fail 'git fetch origin main failed' }
$mainSha = (git -C $root rev-parse origin/main)
if (-not $mainSha) { Fail 'origin/main not found' }

$tag = "v$version"
$rel = Invoke-Gh 'Get' "https://api.github.com/repos/$Repo/releases/tags/$tag" $H $null $null $null $true
$release = $null
if ($rel.ok) { $release = $rel.content | ConvertFrom-Json; Log "release   : $tag exists (id $($release.id))" }
else {
  $body = @{ tag_name = $tag; target_commitish = $mainSha; name = "Reyna $tag"; body = $Notes; draft = $false; prerelease = $false } | ConvertTo-Json
  $created = Invoke-Gh 'Post' "https://api.github.com/repos/$Repo/releases" $H $body $null $null $false
  $release = $created.content | ConvertFrom-Json
  Log "release   : created $tag (id $($release.id))"
}

$have = @{}
foreach ($a in $release.assets) { $have[$a.name] = $a.id }
$uploads = [ordered]@{
  (Split-Path -Leaf $nsis)       = $nsis
  (Split-Path -Leaf $sigPath)    = $sigPath
}
foreach ($name in $uploads.Keys) {
  if ($have.ContainsKey($name)) {
    Log "asset     : replacing $name"
    $del = Invoke-Gh 'Delete' "https://api.github.com/repos/$Repo/releases/assets/$($have[$name])" $H $null $null $null $false
    if (-not $del.ok) { Fail "could not delete old asset $name (HTTP $($del.status))" }
    $have.Remove($name)
  } else { Log "asset     : uploading $name ..." }
  $up = Invoke-Gh 'Post' "https://uploads.github.com/repos/$Repo/releases/$($release.id)/assets?name=$([uri]::EscapeDataString($name))" $H $null $uploads[$name] 'application/octet-stream' $false
  $a = $up.content | ConvertFrom-Json
  $have[$name] = $a.id
}
$rel2 = Invoke-Gh 'Get' "https://api.github.com/repos/$Repo/releases/tags/$tag" $H $null $null $null $false
$release = $rel2.content | ConvertFrom-Json
$have = @{}
foreach ($a in $release.assets) { $have[$a.name] = $a.id }
$nsisName = Split-Path -Leaf $nsis
if (-not $have.ContainsKey($nsisName)) { Fail "release $tag has no $nsisName" }
$assetId = $have[$nsisName]
Log "urls      : $(Asset-Url $assetId)"

$origBranch = (git -C $root branch --show-current)
$manifestPath = Join-Path $root 'latest.json'
$swapped = $false
try {
  if ($origBranch -ne 'main') {
    $hasLocalMain = (git -C $root rev-parse --verify --quiet refs/heads/main 2>$null)
    if ($hasLocalMain) { Quiet-Git checkout main }
    else { Quiet-Git checkout -b main origin/main }
    if ($LASTEXITCODE -ne 0) { Fail 'could not switch to main' }
    $swapped = $true
    Quiet-Git pull --ff-only origin main
    if ($LASTEXITCODE -ne 0) { Fail 'local main is not fast-forwardable with origin/main' }
    Log 'branch    : on main'
  }
  $m = New-Manifest (Asset-Url $assetId)
  Write-Manifest $m $manifestPath
  Quiet-Git add -- latest.json
  $prev = $ErrorActionPreference; $ErrorActionPreference = 'Continue'
  $staged = @(git -C $root status --porcelain -- latest.json 2>$null)
  $ErrorActionPreference = $prev
  if ($staged.Count -eq 0) { Fail 'latest.json produced no change to commit' }
  Quiet-Git commit -m "chore: update latest.json for v$version" -- latest.json
  if ($LASTEXITCODE -ne 0) { Fail 'commit of latest.json failed' }
  Quiet-Git push origin main
  if ($LASTEXITCODE -ne 0) { Fail 'push of latest.json to origin/main failed' }
  Log "commit    : latest.json committed and pushed to main for v$version"
} finally {
  if ($swapped -and $origBranch -and $origBranch -ne 'main') {
    Quiet-Git checkout $origBranch
    $prev = $ErrorActionPreference; $ErrorActionPreference = 'Continue'
    & git -C $root ls-files --error-unmatch latest.json 2>$null | Out-Null
    $tracked = ($LASTEXITCODE -eq 0)
    $ErrorActionPreference = $prev
    if (-not $tracked -and (Test-Path $manifestPath)) { Remove-Item -LiteralPath $manifestPath -Force }
    Log "branch    : back on $origBranch"
  }
}

$verify = Invoke-Gh 'Get' "https://api.github.com/repos/$Repo/contents/latest.json?ref=main" $H $null $null $null $false
$raw = $verify.content
if ($raw -is [string] -and $raw.TrimStart().StartsWith('{')) {
  try {
    $probe = $raw | ConvertFrom-Json
    if ($probe -and $probe.content) { $raw = [Text.Encoding]::UTF8.GetString([Convert]::FromBase64String(($probe.content -replace '\s', ''))) }
  } catch { }
}
if ($raw -is [string] -and $raw -match '^[A-Za-z0-9+/=\r\n]+$') {
  try { $raw = [Text.Encoding]::UTF8.GetString([Convert]::FromBase64String(($raw -replace '\s', ''))) } catch { }
}
$back = $raw | ConvertFrom-Json
if ($back.version -ne $version) { Fail "main holds latest.json for $($back.version), not $version" }
Log "verified  : contents/latest.json?ref=main reads version $($back.version)"
Log ''
Log "RELEASED  : $Repo v$version"
Log "manifest  : https://api.github.com/repos/$Repo/contents/latest.json?ref=main"
Log "installer : $(Asset-Url $assetId)"
exit 0