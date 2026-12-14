$ErrorActionPreference='Stop'
Set-Location -LiteralPath (Resolve-Path "$PSScriptRoot/../..")
$blender='D:/Program Files/Blender Foundation/Blender 5.2/blender.exe'
$dir='output/cycles'
$ProgressPreference='SilentlyContinue'
$groups='0,1,2,3','4,5,6,7,8','9,10,11,12','13,14,15,16,17','18,19,20','21,22,23','24,25,26,27'
foreach($shots in $groups){
    $id=$shots.Split(',')[0]
    & $blender -b --factory-startup --python-exit-code 1 -P film/cycles/render.py -- --shots $shots --spp 96 --out master *> "$dir/master$id.log"
    if($LASTEXITCODE -ne 0){throw "Cycles error, see master$id.log"}
}
if((Get-ChildItem "$dir/master" -Filter '????.png').Count -ne 1800){throw 'Missing frames'}
Write-Output '1800 frames done'
