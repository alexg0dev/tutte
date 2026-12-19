# Checks that a Tutte installer is byte for byte the one we published on GitHub.
#
#   powershell -ExecutionPolicy Bypass -File verify-download.ps1                       newest Tutte-Setup-*.exe in Downloads
#   powershell -ExecutionPolicy Bypass -File verify-download.ps1 -Path C:\x\Tutte-Setup-0.3.11.exe
#
# It reads latest.yml from the release on GitHub (the same file the app's updater checks), and compares the
# SHA-512 in it with your file's. It only reads: it downloads one small text file and runs nothing.
param([string]$Path)
$ErrorActionPreference = "Stop"
if (-not $Path) {
  $f = Get-ChildItem "$env:USERPROFILE\Downloads\Tutte-Setup-*.exe" -ErrorAction SilentlyContinue | Sort-Object LastWriteTime -Descending | Select-Object -First 1
  if (-not $f) { Write-Host "No Tutte-Setup-*.exe in your Downloads folder. Pass the file with -Path." -ForegroundColor Yellow; exit 2 }
  $Path = $f.FullName
}
if (-not (Test-Path $Path)) { Write-Host "Can't find $Path" -ForegroundColor Yellow; exit 2 }
$name = Split-Path $Path -Leaf
$m = [regex]::Match($name, 'Tutte-Setup-([\d.]+)\.exe')
$tag = if ($m.Success) { "download/v" + $m.Groups[1].Value } else { "latest/download" }
$yml = (Invoke-WebRequest -UseBasicParsing "https://github.com/alexg0dev/tutte-releases/releases/$tag/latest.yml").Content
if ($yml -is [byte[]]) { $yml = [Text.Encoding]::UTF8.GetString($yml) }
$want = ([regex]::Match($yml, '(?m)^sha512:\s*(\S+)')).Groups[1].Value
$ver = ([regex]::Match($yml, '(?m)^version:\s*(\S+)')).Groups[1].Value
$bytes = [Security.Cryptography.SHA512]::Create().ComputeHash([IO.File]::ReadAllBytes($Path))
$have = [Convert]::ToBase64String($bytes)
$sha256 = (Get-FileHash $Path -Algorithm SHA256).Hash.ToLower()
Write-Host ""
Write-Host "File     $name"
Write-Host "SHA-256  $sha256"
Write-Host "Release  $ver on github.com/alexg0dev/tutte-releases"
if ($want -and $have -eq $want) {
  Write-Host "MATCH    This is exactly the installer we published." -ForegroundColor Green; exit 0
} else {
  Write-Host "NO MATCH This file is not the published installer. Don't run it; download it again from Tutte's download page." -ForegroundColor Red; exit 1
}
