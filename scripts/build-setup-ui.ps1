# build-setup-ui.ps1 - compile the branded Windows setup UI helper used by the NSIS installer.
$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
$base = Join-Path $root 'app\src-tauri'
$csc = Join-Path $env:WINDIR 'Microsoft.NET\Framework64\v4.0.30319\csc.exe'
if (-not (Test-Path $csc)) { $csc = Join-Path $env:WINDIR 'Microsoft.NET\Framework\v4.0.30319\csc.exe' }
if (-not (Test-Path $csc)) { Write-Output 'FATAL: csc.exe not found'; exit 1 }

$out = Join-Path $base 'nsis\ReynaSetupUI.exe'
$src = Join-Path $base 'nsis\langpicker\SetupUI.cs'
$cargs = @(
  '/nologo', '/target:winexe', '/platform:anycpu', '/optimize+', '/codepage:65001',
  "/out:$out",
  '/r:System.Drawing.dll', '/r:System.Windows.Forms.dll',
  "/win32icon:$(Join-Path $base 'icons\icon.ico')",
  "/resource:$(Join-Path $base 'nsis\images\appicon.png'),appicon.png",
  "/resource:$(Join-Path $base 'nsis\langpicker\langs.tsv'),langs.tsv",
  "/resource:$(Join-Path $base 'nsis\langpicker\strings.tsv'),strings.tsv"
)
foreach ($f in Get-ChildItem (Join-Path $base 'nsis\images') -Filter 'setup_bg_*.png') {
  $cargs += "/resource:$($f.FullName),$($f.Name)"
}
foreach ($f in Get-ChildItem (Join-Path $base 'nsis\images') -Filter 'appicon_*.png') {
  $cargs += "/resource:$($f.FullName),$($f.Name)"
}
$flagsDir = Join-Path $root 'app\src\flags'
foreach ($f in Get-ChildItem $flagsDir -Filter '*.png') {
  $cargs += "/resource:$($f.FullName),flag_$($f.Name)"
}
$cargs += $src
& $csc @cargs
if ($LASTEXITCODE -ne 0) { exit 1 }
Write-Output "Setup UI built: $out"

