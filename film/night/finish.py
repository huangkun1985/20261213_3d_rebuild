"""Master the approved preview format only, both clean and titled."""
import subprocess as sp,sys,os
from pathlib import Path
root=Path("output/day")
video=Path("video")
header="""[Script Info]
ScriptType: v4.00+
PlayResX: 720
PlayResY: 1280
ScaledBorderAndShadow: yes
YCbCr Matrix: TV.709
[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Title,Noto Serif SC,88,&H00232A32,&HFFFFFF,&H00000000,&H00000000,0,0,0,0,100,100,18,0,1,0,0,8,0,0,0,1
Style: Chapter,Noto Serif SC,43,&H00232A32,&HFFFFFF,&H00000000,&H00000000,0,0,0,0,100,100,6,0,1,0,0,8,0,0,0,1
Style: Locale,Noto Sans SC,22,&H0020282F,&HFFFFFF,&H00000000,&H00000000,0,0,0,0,100,100,4,0,1,0,0,8,0,0,0,1
[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
"""
def clock(sec):
 return '0:00:%05.2f'%sec
def text(t,d,kind,y,label):
 return fr'Dialogue: 0,{clock(t)},{clock(t+d)},{kind},,0,0,0,,{{\pos(360,{y})\fad(320,260)}}{label}'+'\n'
# The ceiling is the cleanest part of the composition. No permanent strap or logo.
header+=text(.1,2.15,'Title',102,'午光')+text(.28,1.97,'Locale',222,'太子　廣東道')
header+=text(4.05,2.85,'Chapter',82,'管線預埋')
header+=text(8.125,1.75,'Chapter',82,'防水試驗')
header+=text(16.05,2.7,'Chapter',109,'批灰與髹漆')
header+=text(20.125,2.625,'Chapter',92,'鋪設橡木地板')
header+=text(38.125,2,'Chapter',97,'安家')
(root/'nightCards.ass').write_text(header,encoding='utf8')
def pose(n):
 if n>=648:
  ver='night'
  n=min(n,713)
 elif 48<=n<144 or 312<=n<408:ver='wetN'
 elif n<192 or 408<=n<624:ver='fitN'
 else:ver='select'
 return root/ver/f'{n:04d}.png'
def ff(cmd):
 sp.run(['ffmpeg','-hide_banner','-loglevel','error','-y',*map(str,cmd)],check=True)
grade='scale=720:1280:in_range=full:out_range=tv:out_color_matrix=bt709:flags=accurate_rnd+full_chroma_int,format=yuv420p,setsar=1,hqdn3d=.64:.5:1.78:1.36,eq=contrast=1.021:saturation=1.016,unsharp=5:5:.19:3:3:0,setparams=range=tv:colorspace=bt709:color_primaries=bt709:color_trc=bt709'
if 'test' in sys.argv:
 directory=root/'nightCardReview'
 directory.mkdir(exist_ok=True)
 for n in (17,64,111,204,264,483):
  ff(['-i',pose(n),'-vf',grade+f',setpts=PTS+{n}/12/TB,ass=output/day/nightCards.ass,scale=324:576','-frames:v',1,'-update',1,directory/f'{n:04d}.png'])
 sys.exit()
frames=root/'nightSelect';frames.mkdir(exist_ok=True)
for i in range(720):
 src=pose(i)
 assert src.is_file() and src.stat().st_size>50000,i
 dst=frames/f'{i:04d}.png'
 if dst.exists() and not dst.samefile(src):dst.unlink()
 if not dst.exists():os.link(src,dst)
ff(['-i',pose(713),'-vf',grade,'-q:v','1','-frames:v','1','-update','1',video/'night-poster.jpg'])
graph='[0:v]'+grade+',split=2[b][c];[b]ass=output/day/nightCards.ass,fps=24[letter];[c]fps=24[clean]'
args=['-framerate','12','-start_number','0','-i',frames/'%04d.png','-i',root/'nightMix.wav','-filter_complex',graph]
for branch,name in [('letter','60s'),('clean','clean')]:
 args+=['-map','['+branch+']','-map','1:a','-c:v','libx264','-threads','8','-force_key_frames','0,4,8,12,16,20,24,26,30,34,38,42,46,52,54','-crf','15','-preset','medium','-profile:v','high','-pix_fmt','yuv420p','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-c:a','aac','-b:a','256k','-ar','48000','-movflags','+faststart','-metadata','title=午光 · 廣東道','-metadata','comment='+Path('video/rehearsal/music.txt').read_text(encoding='utf8').strip(),'-t','60',video/('Nightfall-'+name+'.mp4')]
ff(args)

