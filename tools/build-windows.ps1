param([switch]$SkipTests)
$ErrorActionPreference = 'Stop'
$auraRoot = Split-Path $PSScriptRoot -Parent
Set-Location $auraRoot
$env:npm_config_cache = Join-Path $auraRoot '.build-cache\npm'
$env:electron_config_cache = Join-Path $auraRoot '.build-cache\electron'
$env:ELECTRON_BUILDER_CACHE = Join-Path $auraRoot '.build-cache\electron-builder'
$env:CSC_IDENTITY_AUTO_DISCOVERY = 'false'
if (!(Test-Path -LiteralPath 'node_modules\electron')) { & npm.cmd ci --no-audit --no-fund; if ($LASTEXITCODE -ne 0) { throw 'Dependency installation failed' } }
& python "$PSScriptRoot\create-assets.py"
if ($LASTEXITCODE -ne 0) { throw 'Asset creation failed' }
if (!$SkipTests) { & npm.cmd test; if ($LASTEXITCODE -ne 0) { throw 'Library tests failed' } }
& node node_modules\electron\install.js
if ($LASTEXITCODE -ne 0) { throw 'Electron runtime preparation failed' }
& npm.cmd run build:windows
if ($LASTEXITCODE -ne 0) { throw 'Windows packaging failed' }
Write-Output 'Windows installer and portable application built.'
