"""Typeset, grade and deliver a captioned cut and a clean cut."""
import subprocess as sp
from pathlib import Path
from PIL import Image
import sys

tmp=Path('output/cycles')
frames=tmp/'master'
video=Path('video')
video.mkdir(exist_ok=True)
film=video/'Prince-Edward-Cycles-60s.mp4'
clean=video/'Prince-Edward-Cycles-clean.mp4'
header="""[Script Info]
ScriptType: v4.00+
PlayResX: 1080
PlayResY: 1920
ScaledBorderAndShadow: yes
YCbCr Matrix: TV.709
[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Main,Noto Serif SC,92,&H00F4FBFF,&H00FFFFFF,&HAA141413,&H80080808,0,0,0,0,100,100,7,0,1,0,2,7,0,0,0,1
Style: Micro,Arial,30,&H00D4E9FC,&H00FFFFFF,&HA0101010,&H88080808,-1,0,0,0,100,100,5,0,1,0,1,7,0,0,0,1
Style: Body,Microsoft JhengHei,40,&H00F4FBFF,&H00FFFFFF,&HA0101010,&H80080808,0,0,0,0,100,100,3,0,1,0,1,7,0,0,0,1
[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
"""
events=[]
def stamp(t):
    return '0:00:%05.2f'%t
def line(t,end,style,x,y,text,mod='',speed=190):
    events.append(fr'Dialogue: 0,{stamp(t)},{stamp(end)},{style},,0,0,0,,{{\an7\move({x},{y+12},{x},{y},0,300)\fad({speed},160)\blur1{mod}}}{text}')
def title(a,b,latin,han,detail):
    line(a,b,'Micro',80,1350,latin,r'\fs33',260)
    line(a+.07,b,'Main',73,1398,han,r'\fs151\fsp10',320)
    line(a+.2,b,'Body',81,1587,detail,r'\fs45',320)
title(.03,3.87,'PRINCE EDWARD   /   HONG KONG','唐樓新生','太子   ·   379 平方呎   ·   兩房一廳')
chapters=[
 (4,8,'STRIP OUT','拆卸舊地板'),
 (8,12,'FIRST FIX','覆尺與校平'),
 (12,14,'WATERPROOFING','滾塗防水層'),
 (14,16,'TILING','鋪貼牆磚'),
 (16,18,'JOINERY','試開雙摺門'),
 (18,22,'PAINTWORK','底漆與面漆'),
 (22,26,'FLOORING','逐塊鋪木地板'),
 (26,28,'FLOORING','敲緊板縫'),
 (28,30,'CABINETRY','調校櫃門'),
 (30,34,'FITTING OUT','燈具與電器'),
 (34,38,'BED FRAME','安裝床架排骨條'),
 (38,40,'BEDDING','整理床鋪'),
 (40,44,'LIVING ROOM','鋪地毯與組裝茶几'),
 (44,46,'ENTRANCE','玄關收納'),
 (46,48,'KITCHEN','廚房'),
 (48,50,'BATHROOM','浴室'),
 (50,52,'CHILD’S ROOM','兒童房'),
 (52,54,'MAIN BEDROOM','主人房'),
 (54,56,'DINING','飯廳')]
for i,(a,b,en,zh) in enumerate(chapters,1):
    line(a,b-.04,'Micro',80,1500,f'{i:02d}    /    {en}')
    line(a+.046,b-.04,'Main',76,1544,zh,r'\fs78')
title(56.47,59.48,'HOME   /   379 SQ FT','入伙之夜','廣東道 1168–1174 號')
(tmp/'titles.ass').write_text(header+'\n'.join(events)+'\n',encoding='utf8')
gradient=Image.new('RGBA',(1,1920))
for y in range(1920):
    x=min(1,max(0,(y-1020)/620))
    gradient.putpixel((0,y),(19,16,10,round(122*x*x*(3-2*x))))
gradient.resize((1080,1920)).save(tmp/'shade.png')

grade=('scale=1080:1920:flags=lanczos+accurate_rnd+full_chroma_int:in_range=full:out_range=tv:out_color_matrix=bt709,'
       'format=yuv420p,setsar=1,hqdn3d=0.50:0.45:1.4:1.2,eq=contrast=1.014:saturation=1.032,'
       'unsharp=5:5:0.21:3:3:0,setparams=range=tv:colorspace=bt709:color_primaries=bt709:color_trc=bt709')
subs='overlay=repeatlast=1:format=yuv420,ass=output/cycles/titles.ass'
fade='fade=t=out:st=59.25:d=0.717'
ff=['ffmpeg','-nostdin','-y','-hide_banner','-loglevel','warning']
if 'test' in sys.argv:
    for f in (22,167,265,437,570,709,1120,1248,1755):
        src=frames/f'{f:04}.png'
        if src.exists():
            sp.run(ff+['-i',src,'-i',tmp/'shade.png','-filter_complex',f'[0:v]{grade}[v];[v][1:v]overlay,setpts=PTS+{f}/30/TB,ass=output/cycles/titles.ass,scale=450:800','-frames:v','1','-update','1',tmp/f'sample-{f}.jpg'],check=True)
    sys.exit()
for i in range(1800):
    path=frames/f'{i:04}.png'
    with Image.open(path) as img:
        assert img.size==(1080,1920),path
graph=f'[0:v]{grade},split=2[base][v];[base]{fade}[plain];[v][2:v]{subs},{fade}[film]'
cmd=ff+['-stats','-stats_period','10','-framerate','30','-i',frames/'%04d.png','-i',Path('output/site/score.wav'),'-i',tmp/'shade.png','-filter_complex',graph]
for label,dest in [('film',film),('plain',clean)]:
    cmd+=['-map',f'[{label}]','-map','1:a:0','-c:v','libx264','-preset','slow','-threads:v','10','-crf','14','-pix_fmt','yuv420p','-color_primaries','bt709','-color_trc','bt709','-colorspace','bt709','-bsf:v','h264_metadata=transfer_characteristics=1:colour_primaries=1:matrix_coefficients=1','-c:a','aac','-af','volume=-0.8dB','-b:a','256k','-ar','48000','-movflags','+faststart','-metadata','title=唐樓新生 | Prince Edward · Cycles',dest]
sp.run(cmd,check=True)
sp.run(ff+['-ss','56.95','-i',clean,'-frames:v','1','-update','1','-q:v','2',video/'cycles-poster.jpg'],check=True)
