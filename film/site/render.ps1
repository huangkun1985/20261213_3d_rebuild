$ErrorActionPreference = 'Stop'
Set-Location -LiteralPath (Resolve-Path "$PSScriptRoot/../..")
New-Item -ItemType Directory -Force output/site | Out-Null
$cuts=0,240,480,660,900,1140,1320,1560,1800
for ($i=0; $i -lt $cuts.Count-1; $i++) {
    $a=$cuts[$i]
    $end=$cuts[$i+1]
    node film/site/run.mjs master 1620 $a $end *> output/site/run-$a.log
    if ($LASTEXITCODE -ne 0) { throw "Render failed at $a" }
}
