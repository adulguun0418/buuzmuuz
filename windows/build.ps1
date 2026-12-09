# Builds the input method DLLs (64- and 32-bit), runs the engine tests and makes the
# installer. Needs Visual Studio 2022 (C++ workload), CMake, Node.js and Inno Setup 6.
#   powershell -ExecutionPolicy Bypass -File windows\build.ps1 [-Version 1.0.0]
param([string]$Version = "1.0.0")
$ErrorActionPreference = "Stop"
Set-Location $PSScriptRoot

function Invoke-Step([string]$exe) {
    & $exe @args
    if ($LASTEXITCODE -ne 0) { throw "$exe failed with exit code $LASTEXITCODE" }
}

Invoke-Step node scripts/gen-table.mjs --check
foreach ($arch in @(@{ Dir = "x64"; Platform = "x64" }, @{ Dir = "x86"; Platform = "Win32" })) {
    Invoke-Step cmake -S . -B "build/$($arch.Dir)" -A $arch.Platform "-DBUUZ_VERSION=$Version"
    Invoke-Step cmake --build "build/$($arch.Dir)" --config Release
}

cmd /c "node ..\re\gen-vectors.mjs --tsv > build\vectors.tsv"
Invoke-Step build/x64/Release/engine_tests.exe build/vectors.tsv
Invoke-Step build/x86/Release/engine_tests.exe build/vectors.tsv

$iscc = Join-Path ${env:ProgramFiles(x86)} "Inno Setup 6\ISCC.exe"
Invoke-Step $iscc "/DAppVersion=$Version" installer/buuz.iss
Write-Host "Installer: $PSScriptRoot\build\installer\Buuzmuuz-Setup-$Version.exe"
