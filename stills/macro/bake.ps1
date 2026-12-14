param(
    [ValidatePattern('^[a-zA-Z0-9_-]+$')][string]$Run = ('cloth-' + (Get-Date -Format yyyyMMdd-HHmmss)),
    [string]$Blender = 'D:/Program Files/Blender Foundation/Blender 5.2/blender.exe'
)
$ErrorActionPreference = 'Stop'
Push-Location (Join-Path $PSScriptRoot '..\..')
try {
    $root = 'output/macro'
    foreach ($tag in @($Run,"$Run-pair","$Run-drape")) {
        if (Test-Path -LiteralPath "$root/$tag") { throw "Choose a new name. Already exists $root/$tag" }
    }
    New-Item -ItemType Directory -Path "$root/$Run" | Out-Null
    & $Blender -b --factory-startup --python-exit-code 1 -P stills/macro/settle_second.py -- "$Run-pair"
    if ($LASTEXITCODE -ne 0) { throw 'Pair simulation failed' }
    Copy-Item -LiteralPath "$root/$Run-pair/forest.npz","$root/$Run-pair/clay.npz" -Destination "$root/$Run"
    & $Blender -b --factory-startup --python-exit-code 1 -P stills/macro/settle_third.py -- "$Run-drape"
    if ($LASTEXITCODE -ne 0) { throw 'Drape simulation failed' }
    Copy-Item -LiteralPath "$root/$Run-drape/throw.npz" -Destination "$root/$Run"
    & $Blender -b --factory-startup --python-exit-code 1 -P stills/macro/settle.py -- $Run single
    if ($LASTEXITCODE -ne 0) { throw 'Final cushion simulation failed' }
    Get-ChildItem -LiteralPath "$root/$Run" -Filter '*.npz' | Get-FileHash
} finally { Pop-Location }

