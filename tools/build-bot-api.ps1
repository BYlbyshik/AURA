param([int]$Jobs=8)
$ErrorActionPreference='Stop'
$auraRoot=Split-Path $PSScriptRoot -Parent
Set-Location $auraRoot
$env:PATH='C:\msys64\ucrt64\bin;'+$env:PATH
$source=Join-Path $auraRoot '.build-cache\components\telegram-bot-api'
$build=Join-Path $auraRoot '.build-cache\components\bot-api-build'
$commit='5df614c91dab8662cfbb24a501ec89949fdcfebb'
foreach($binary in @('git.exe','gcc.exe','g++.exe','gperf.exe','ninja.exe')){if(!(Get-Command $binary -ErrorAction SilentlyContinue)){throw "Missing $binary. Install MSYS2 UCRT64 GCC, OpenSSL, zlib, ninja and gperf; see docs/COMPONENTS.md."}}
if(!(Test-Path -LiteralPath $source)){& git clone https://github.com/tdlib/telegram-bot-api.git $source;if($LASTEXITCODE){throw 'Source download failed'};& git -C $source checkout $commit;if($LASTEXITCODE){throw 'Source checkout failed'}}
$actual=& git -C $source rev-parse HEAD
if($actual -ne $commit){throw 'Unexpected upstream commit; use a separate clean source checkout.'}
& git -C $source submodule update --init --recursive
if($LASTEXITCODE){throw 'Submodule download failed'}
$cmake='C:\Program Files\CMake\bin\cmake.exe'
& $cmake -S $source -B $build -G Ninja '-DCMAKE_MAKE_PROGRAM=C:/msys64/ucrt64/bin/ninja.exe' '-DCMAKE_C_COMPILER=C:/msys64/ucrt64/bin/gcc.exe' '-DCMAKE_CXX_COMPILER=C:/msys64/ucrt64/bin/g++.exe' '-DCMAKE_PREFIX_PATH=C:/msys64/ucrt64' '-DOPENSSL_ROOT_DIR=C:/msys64/ucrt64' '-DOPENSSL_USE_STATIC_LIBS=TRUE' '-DZLIB_USE_STATIC_LIBS=ON' '-DCMAKE_BUILD_TYPE=Release' '-DGPERF_EXECUTABLE=C:/msys64/ucrt64/bin/gperf.exe' '-DCMAKE_EXE_LINKER_FLAGS=-static-libgcc -static-libstdc++'
if($LASTEXITCODE){throw 'CMake configuration failed'}
& $cmake --build $build --parallel $Jobs
if($LASTEXITCODE){throw 'Native build failed'}
& python "$PSScriptRoot/package-components.py"
if($LASTEXITCODE){throw 'Component packaging failed'}
