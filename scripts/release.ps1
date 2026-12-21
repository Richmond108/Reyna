<#
release.ps1 - publish the signed Reyna build that is already on disk.

Run after a signed `npx tauri build`:

    powershell -ExecutionPolicy Bypass -File scripts\release.ps1
    powershell -ExecutionPolicy Bypass -File scripts\release.ps1 -DryRun
    powershell -ExecutionPolicy Bypass -File scripts\release.ps1 -Notes "what changed"

What it does
  1. Refuses a dirty working tree.
  2. Reads the version from app\src-tauri\Cargo.toml and refuses missing build
     artifacts or signatures.
  3. Fetches origin/main and verifies that origin/main's Cargo.toml (plus
     tauri.conf.json and package.json) already carries this version, so tags and
     releases never point at an old commit.
  4. Builds latest.json in a temp folder with public download URLs:
       https://github.com/<owner>/<repo>/releases/download/v<version>/<installer>
     for platform keys windows-x86_64-nsis and windows-x86_64.
  5. Creates (or safely reuses) the GitHub release for tag v<version> targeting
     the verified origin/main commit. New releases are created as drafts; the
     installer, its .sig, and latest.json are uploaded to the release, verified
     present, and only then is the release published (draft=false, prerelease=false).
  6. Does not commit or push anything. A stale tracked latest.json on main is
     never touched.
  7. -DryRun writes the manifest with the public URL offline and makes no GitHub
     API calls.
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

function Get-GitFile([string]$Spec) {
  $prev = $ErrorActionPreference
  $ErrorActionPreference = 'Continue'
  try {
    $lines = @(& git -C $root show $Spec 2>$null)
    $code = $LASTEXITCODE
  } finally { $ErrorActionPreference = $prev }
  if ($code -ne 0) { return $null }
  return ($lines -join "`n")
}

function Get-RemoteTagCommit([string]$Tag) {
  $prev = $ErrorActionPreference
  $ErrorActionPreference = 'Continue'
  try {
    $lines = @(& git -C $root ls-remote --tags origin "refs/tags/$Tag" "refs/tags/$Tag^{}" 2>$null)
    $code = $LASTEXITCODE
  } finally { $ErrorActionPreference = $prev }
  if ($code -ne 0) { Fail "git ls-remote for tag $Tag failed" }
  $direct = $null
  $peeled = $null
  foreach ($line in $lines) {
    if ($line -match '^([0-9a-fA-F]{40})\s+(.+)$') {
      $sha = $Matches[1]
      $ref = $Matches[2].Trim()
      if ($ref -eq "refs/tags/$Tag^{}") { $peeled = $sha }
      elseif ($ref -eq "refs/tags/$Tag") { $direct = $sha }
    }
  }
  if ($peeled) { return $peeled }
  return $direct
}

$remoteUrl = (git -C $root remote get-url origin 2>$null)
if ($LASTEXITCODE -ne 0 -or -not $remoteUrl) { Fail 'no origin remote' }
if ($remoteUrl -match 'github\.com[:/]([^/]+)/([^/]+?)(\.git)?$') { $Repo = "$($Matches[1])/$($Matches[2])" }
else { Fail "origin is not github.com: $remoteUrl" }
Log "repo      : $Repo"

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

$tag = "v$version"
$installerName = Split-Path -Leaf $nsis
$sigName = Split-Path -Leaf $sigPath
$publicUrl = "https://github.com/$Repo/releases/download/$tag/$installerName"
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
  Write-Manifest (New-Manifest $publicUrl) $OutPath
  $parsed = Get-Content -LiteralPath $OutPath -Raw | ConvertFrom-Json
  if ($parsed.version -ne $version) { Fail 'dry run manifest version mismatch' }
  foreach ($key in @('windows-x86_64-nsis', 'windows-x86_64')) {
    $u = $parsed.platforms.$key.url
    if ($u -ne $publicUrl) { Fail "dry run manifest $key url mismatch: $u" }
    if ($u -match 'api\.github\.com') { Fail "dry run manifest $key uses an api.github.com url" }
  }
  Log "dry run   : manifest written to $OutPath"
  Log "           version=$($parsed.version) pub_date=$($parsed.pub_date)"
  Log "           url=$publicUrl"
  Log 'dry run   : offline, nothing was tagged, released, committed or pushed'
  exit 0
}

# 4. fetch origin/main and verify it already contains this version
$prev = $ErrorActionPreference; $ErrorActionPreference = 'Continue'
& git -C $root fetch origin '+refs/heads/main:refs/remotes/origin/main' 2>$null | Out-Null
$fetchCode = $LASTEXITCODE
$ErrorActionPreference = $prev
if ($fetchCode -ne 0) { Fail 'git fetch origin main failed' }
$mainSha = [string](git -C $root rev-parse --verify 'origin/main^{commit}' 2>$null)
$mainSha = $mainSha.Trim()
if ($LASTEXITCODE -ne 0 -or $mainSha -notmatch '^[0-9a-fA-F]{40}$') { Fail 'origin/main not found' }
Log "origin    : main at $mainSha"

$remoteCargo = Get-GitFile 'origin/main:app/src-tauri/Cargo.toml'
if ($null -eq $remoteCargo) { Fail 'cannot read app/src-tauri/Cargo.toml from origin/main' }
if ($remoteCargo -notmatch '(?ms)^\[package\][^\[]*?^version\s*=\s*"([^"]+)"') { Fail 'no version in origin/main:app/src-tauri/Cargo.toml' }
$mainCargoVersion = $Matches[1]
if ($mainCargoVersion -ne $version) {
  Fail "origin/main is not at version $version (app/src-tauri/Cargo.toml has $mainCargoVersion); merge development into main and push before releasing"
}

$remoteTauri = Get-GitFile 'origin/main:app/src-tauri/tauri.conf.json'
if ($null -eq $remoteTauri) { Fail 'cannot read app/src-tauri/tauri.conf.json from origin/main' }
try { $tauriConf = $remoteTauri | ConvertFrom-Json } catch { Fail 'invalid origin/main:app/src-tauri/tauri.conf.json' }
$mainTauriVersion = [string]$tauriConf.version
if (-not $mainTauriVersion) { Fail 'no version in origin/main:app/src-tauri/tauri.conf.json' }
if ($mainTauriVersion -ne $version) {
  Fail "origin/main is not at version $version (app/src-tauri/tauri.conf.json has $mainTauriVersion); merge development into main and push before releasing"
}

$remotePkg = Get-GitFile 'origin/main:app/package.json'
if ($null -eq $remotePkg) { Fail 'cannot read app/package.json from origin/main' }
try { $pkgConf = $remotePkg | ConvertFrom-Json } catch { Fail 'invalid origin/main:app/package.json' }
$mainPkgVersion = [string]$pkgConf.version
if (-not $mainPkgVersion) { Fail 'no version in origin/main:app/package.json' }
if ($mainPkgVersion -ne $version) {
  Fail "origin/main is not at version $version (app/package.json has $mainPkgVersion); merge development into main and push before releasing"
}
Log "verified  : origin/main carries $version in Cargo.toml, tauri.conf.json and package.json"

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

$token = Get-Token
if (-not $token) { Fail 'no github.com credential - set GITHUB_TOKEN' }
$H = @{ Authorization = "Bearer $token"; Accept = 'application/vnd.github+json'; 'User-Agent' = "reyna-release/$version"; 'X-GitHub-Api-Version' = '2022-11-28' }

function Assert-ReleaseTarget($Rel, [string]$Tag, [string]$MainSha) {
  if ($Rel.tag_name -ne $Tag) { Fail "existing release id $($Rel.id) has tag '$($Rel.tag_name)', expected '$Tag'" }
  $tc = [string]$Rel.target_commitish
  $tagCommit = Get-RemoteTagCommit $Tag
  if ($Rel.draft) {
    if ($tc -match '^[0-9a-fA-F]{40}$') {
      if ($tc -ne $MainSha) { Fail "existing draft release $Tag targets commit $tc, but verified origin/main is $MainSha; refusing to reuse it" }
    } elseif ($tc -in @('main', 'refs/heads/main')) {
      if ($tagCommit -and $tagCommit -ne $MainSha) { Fail "existing draft release $Tag has tag $Tag at $tagCommit, not verified origin/main $MainSha; refusing to reuse it" }
    } else {
      Fail "existing draft release $Tag has target '$tc'; expected verified origin/main $MainSha; refusing to reuse it"
    }
  } else {
    if ($tc -match '^[0-9a-fA-F]{40}$' -and $tc -ne $MainSha) {
      Fail "existing release $Tag targets commit $tc, but verified origin/main is $MainSha; refusing to reuse it"
    }
    if (-not $tagCommit) { Fail "existing release $Tag has no tag on origin; cannot verify its target commit" }
    if ($tagCommit -ne $MainSha) {
      Fail "existing release $Tag points at tag commit $tagCommit, but verified origin/main is $MainSha; refusing to reuse it"
    }
  }
}

$list = Invoke-Gh 'Get' "https://api.github.com/repos/$Repo/releases?per_page=100" $H $null $null $null $false
$allReleases = @($list.content | ConvertFrom-Json)
$matching = @($allReleases | Where-Object { $_.tag_name -eq $tag })
$release = $null
if ($matching.Count -gt 0) {
  $published = @($matching | Where-Object { -not $_.draft })
  if ($published.Count -gt 0) { $release = $published[0] } else { $release = $matching[0] }
  if ($matching.Count -gt 1) { Log "release   : warning - $($matching.Count) releases found for $tag; using id $($release.id)" }
  Assert-ReleaseTarget $release $tag $mainSha
  if (-not $release.draft -and $release.prerelease) { Fail "existing release $tag is a prerelease; refusing to reuse it" }
  $state = 'draft'
  if (-not $release.draft) { $state = 'published' }
  Log "release   : reusing existing $state $tag (id $($release.id), target matches origin/main)"
} else {
  $existingTagCommit = Get-RemoteTagCommit $tag
  if ($existingTagCommit) {
    if ($existingTagCommit -ne $mainSha) {
      Fail "tag $tag already exists on origin at $existingTagCommit, not at verified origin/main $mainSha; delete or fix that tag before releasing"
    }
    Log "tag       : $tag already exists at verified origin/main $mainSha"
  }
  $body = @{ tag_name = $tag; target_commitish = $mainSha; name = "Reyna $tag"; body = $Notes; draft = $true; prerelease = $false } | ConvertTo-Json
  $created = Invoke-Gh 'Post' "https://api.github.com/repos/$Repo/releases" $H $body $null $null $false
  $release = $created.content | ConvertFrom-Json
  if (-not $release.id) { Fail "release creation for $tag returned no id" }
  Log "release   : created draft $tag (id $($release.id), target $mainSha)"
}

$manifestPath = Join-Path $scratch 'latest.json'
Write-Manifest (New-Manifest $publicUrl) $manifestPath

$have = @{}
foreach ($a in $release.assets) { $have[$a.name] = $a.id }
$uploads = [ordered]@{
  $installerName = $nsis
  $sigName       = $sigPath
  'latest.json'  = $manifestPath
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
  if (-not $a.id -or $a.name -ne $name) { Fail "upload of $name did not return the expected asset" }
  $have[$name] = $a.id
}

# 5. verify all three assets are present on the release before publishing
$relCheck = Invoke-Gh 'Get' "https://api.github.com/repos/$Repo/releases/$($release.id)" $H $null $null $null $false
$release = $relCheck.content | ConvertFrom-Json
$present = @{}
foreach ($a in $release.assets) { $present[$a.name] = $a }
foreach ($name in $uploads.Keys) {
  if (-not $present.ContainsKey($name)) { Fail "release $tag is missing uploaded asset $name" }
  if ([int64]$present[$name].size -le 0) { Fail "asset $name on release $tag is empty" }
  if ($present[$name].PSObject.Properties.Name -contains 'state' -and $present[$name].state -ne 'uploaded') {
    Fail "asset $name on release $tag has state '$($present[$name].state)', expected 'uploaded'"
  }
  Log "asset     : $name verified present ($($present[$name].size) bytes)"
}

if ($release.draft) {
  $pubBody = @{ draft = $false; prerelease = $false; make_latest = 'true' } | ConvertTo-Json
  $pub = Invoke-Gh 'Patch' "https://api.github.com/repos/$Repo/releases/$($release.id)" $H $pubBody $null $null $false
  $release = $pub.content | ConvertFrom-Json
  Log "release   : published $tag (id $($release.id))"
}

# 6. final verification: published (not draft, not prerelease) with all assets
$relFinal = Invoke-Gh 'Get' "https://api.github.com/repos/$Repo/releases/$($release.id)" $H $null $null $null $false
$final = $relFinal.content | ConvertFrom-Json
if ($final.tag_name -ne $tag) { Fail "release $tag has unexpected tag '$($final.tag_name)'" }
if ($final.draft) { Fail "release $tag is still a draft after publishing" }
if ($final.prerelease) { Fail "release $tag is marked as a prerelease" }
$finalNames = @($final.assets | ForEach-Object { $_.name })
foreach ($name in $uploads.Keys) {
  if ($finalNames -notcontains $name) { Fail "published release $tag is missing asset $name" }
}
Log "verified  : release $tag is published (draft=false, prerelease=false) with installer, sig and latest.json"
Log ''
Log "RELEASED  : $Repo $tag"
Log "release   : https://github.com/$Repo/releases/tag/$tag"
Log "manifest  : https://github.com/$Repo/releases/latest/download/latest.json"
Log "installer : $publicUrl"
exit 0
