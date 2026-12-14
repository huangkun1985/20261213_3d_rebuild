param([switch]$CheckOnly)
$ErrorActionPreference = 'Stop'
Set-Location -LiteralPath (Resolve-Path "$PSScriptRoot/../..")
$dir = 'output/cycles'
$movies = 'video'
if (!(Test-Path 'output/site/score.wav')) {
    python film/site/music.py
    if ($LASTEXITCODE) { throw 'Score failed' }
}
if (!$CheckOnly) {
    python film/cycles/finish.py
    if ($LASTEXITCODE) { throw 'Encode failed' }
}
python film/cycles/check.py
if ($LASTEXITCODE) { throw 'Media check failed' }
$strip = "select='eq(n,388)+eq(n,631)+eq(n,712)+eq(n,1126)+eq(n,1410)+eq(n,1722)',scale=252:448:flags=lanczos,tile=6x1:padding=4:color=0x292621"
ffmpeg -nostdin -loglevel error -y -i "$movies/Prince-Edward-Cycles-clean.mp4" -vf $strip -q:v 2 -frames:v 1 -update 1 "$movies/cycles-scenes.jpg"
if ($LASTEXITCODE) { throw 'Preview failed' }
if (!(Test-Path "$movies/site.html") -and (Select-String -LiteralPath "$movies/index.html" -Pattern 'Prince-Edward-Site-60s.mp4' -Quiet)) {
    Copy-Item -LiteralPath "$movies/index.html" -Destination "$movies/site.html"
}
Copy-Item -LiteralPath "$movies/cycles.html" -Destination "$movies/index.html"
node film/cycles/player-test.mjs
if ($LASTEXITCODE) { throw 'Playback check failed' }
Write-Output 'Delivery complete'
