param([ValidatePattern('^[a-zA-Z0-9_-]+$')][string]$Name='Sunday')
$ErrorActionPreference = 'Stop'
Push-Location (Join-Path $PSScriptRoot '..\..')
try {
    $master = "output/macro/$Name"
    $print = "renders/$Name-4K.png"
    $preview = "renders/$Name-preview.jpg"
    $inspect = "output/macro/$Name-detail.jpg"
    $size = & ffprobe -v error -select_streams v:0 -show_entries stream=width,height,pix_fmt -of csv=p=0 "$master.png"
    if ($LASTEXITCODE -ne 0 -or $size -ne '8192,6144,rgb48be') { throw "Unexpected master layout $size" }
    & ffmpeg -v error -xerror -y -i "$master.png" -vf 'scale=4096:3072:flags=lanczos+accurate_rnd,format=rgb48be' -frames:v 1 -update 1 -compression_level 5 $print
    if ($LASTEXITCODE -ne 0) { throw '4K export failed' }
    & ffmpeg -v error -xerror -y -i $print -vf 'scale=1200:900:flags=lanczos' -q:v 1 -frames:v 1 -update 1 $preview
    if ($LASTEXITCODE -ne 0) { throw 'Preview export failed' }
    & ffmpeg -v error -xerror -y -i $print -filter_complex '[0:v]split=4[p][q][r][t];[p]crop=600:420:1930:1700[a];[q]crop=600:420:1180:1260[b];[r]crop=600:420:630:1990[c];[t]crop=600:420:2940:1780[d];[a][b][c][d]xstack=inputs=4:layout=0_0|w0_0|0_h0|w0_h0' -q:v 1 -frames:v 1 -update 1 $inspect
    if ($LASTEXITCODE -ne 0) { throw 'Detail proof failed' }
    & ffmpeg -v error -xerror -i "$master.exr" -f null -
    if ($LASTEXITCODE -ne 0) { throw 'EXR decode failed' }
    Get-Item $print,$preview,$inspect,"$master.png","$master.exr","$master.blend" | Select-Object Name,Length
    if ($Name -eq 'Sunday') {
        & node stills/macro/validate.mjs
        if ($LASTEXITCODE -ne 0) { throw 'Web viewer validation failed' }
    }
} finally { Pop-Location }

