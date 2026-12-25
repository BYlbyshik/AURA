param([switch]$SkipSdk, [switch]$CreateSigningKey)
$ErrorActionPreference = 'Stop'
$auraRoot = Split-Path $PSScriptRoot -Parent
Set-Location $auraRoot
$auraVersion = (Get-Content -LiteralPath (Join-Path $auraRoot 'package.json') -Raw | ConvertFrom-Json).version
if ($auraVersion -notmatch '^\d+\.\d+\.\d+$') { throw 'Invalid project version' }
New-Item -ItemType Directory -Force -Path (Join-Path $auraRoot 'artifacts') | Out-Null
$auraApk = Join-Path $auraRoot ('artifacts\AURA-' + $auraVersion + '-Android.apk')
if (!$SkipSdk) { & python "$PSScriptRoot\prepare_android.py"; if ($LASTEXITCODE -ne 0) { throw 'Android SDK preparation failed' } }
$auraKeyDir = Join-Path $auraRoot '.build-cache\signing'
New-Item -ItemType Directory -Force -Path $auraKeyDir | Out-Null
$auraPasswordPath = Join-Path $auraKeyDir 'password.txt'
$auraKeyFile = Join-Path $auraKeyDir 'aura-release.jks'
if (!(Test-Path -LiteralPath $auraKeyFile) -and !$CreateSigningKey) { throw 'Restore the existing release signing key before building. Use -CreateSigningKey only for a new app signing identity.' }
if (!(Test-Path -LiteralPath $auraPasswordPath) -and (Test-Path -LiteralPath $auraKeyFile)) { throw 'Signing password file is missing; restore it without replacing the existing key.' }
if (!(Test-Path -LiteralPath $auraPasswordPath)) {
    $auraRandom = New-Object byte[] 24
    $auraRng = [System.Security.Cryptography.RandomNumberGenerator]::Create()
    $auraRng.GetBytes($auraRandom)
    $auraRng.Dispose()
    $auraPassword = [BitConverter]::ToString($auraRandom).Replace('-','').ToLowerInvariant()
    [System.IO.File]::WriteAllText($auraPasswordPath, $auraPassword)
}
$auraPassword = [System.IO.File]::ReadAllText($auraPasswordPath).Trim()
if (!(Test-Path -LiteralPath $auraKeyFile)) {
    & keytool -genkeypair -keystore $auraKeyFile -storepass:file $auraPasswordPath -keypass:file $auraPasswordPath -alias aura -keyalg RSA -keysize 3072 -validity 10000 -dname 'CN=AURA Offline Music, OU=Independent Software, O=AURA'
    if ($LASTEXITCODE -ne 0) { throw 'Release signing key generation failed' }
}
$auraKeyProps = "storeFile=$($auraKeyFile.Replace('\','/'))`nstorePassword=$auraPassword`n"
[System.IO.File]::WriteAllText((Join-Path $auraKeyDir 'release.properties'), $auraKeyProps)
$env:ANDROID_HOME = Join-Path $auraRoot '.build-cache\android-sdk'
$env:AURA_PROJECT_ROOT = $auraRoot
$env:GRADLE_USER_HOME = Join-Path $auraRoot '.build-cache\gradle'
$auraJava = (Get-Command java.exe).Source
$env:JAVA_HOME = Split-Path (Split-Path $auraJava -Parent) -Parent
$auraGradle = Join-Path $auraRoot '.build-cache\gradle-8.14.3\bin\gradle.bat'
if (!(Test-Path -LiteralPath $auraGradle)) {
    $auraExisting = Get-ChildItem -LiteralPath (Join-Path ([Environment]::GetFolderPath('UserProfile')) '.gradle\wrapper\dists\gradle-8.14.3-bin') -Recurse -Filter gradle.bat -ErrorAction SilentlyContinue | Select-Object -First 1 -ExpandProperty FullName
    if ($auraExisting) { $auraGradle = $auraExisting }
    else {
        $auraGradleZip = Join-Path $auraRoot '.build-cache\gradle-8.14.3-bin.zip'
        Invoke-WebRequest 'https://services.gradle.org/distributions/gradle-8.14.3-bin.zip' -OutFile $auraGradleZip
        Expand-Archive -LiteralPath $auraGradleZip -DestinationPath (Join-Path $auraRoot '.build-cache') -Force
    }
}
& $auraGradle -p "$auraRoot\android" --console=plain assembleRelease testReleaseUnitTest lintRelease
if ($LASTEXITCODE -ne 0) { throw 'Android build or verification failed' }
Copy-Item -LiteralPath "$auraRoot\android\app\build\outputs\apk\release\app-release.apk" -Destination $auraApk -Force
& "$env:ANDROID_HOME\build-tools\36.0.0\apksigner.bat" verify --verbose $auraApk
if ($LASTEXITCODE -ne 0) { throw 'APK signature verification failed' }
& "$env:ANDROID_HOME\build-tools\36.0.0\zipalign.exe" -c -P 16 -v 4 $auraApk
if ($LASTEXITCODE -ne 0) { throw 'APK 16KB alignment verification failed' }
Write-Output 'Android release built, tests passed, signature and 16KB alignment verified.'
