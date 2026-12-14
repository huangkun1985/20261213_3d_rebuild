"""Assemble the four complete photos and matched Cycles views at 24 fps."""
import subprocess as sp, json
from pathlib import Path
work=Path('output/compare')
video=Path('video')
previous=video/'Nightfall-ASMR-720p.mp4'
film=video/'Nightfall-Compare-ASMR-720p.mp4'
def ff(*args):
 sp.run(['ffmpeg','-y','-v','error',*map(str,args)],check=True)
header=r"""[Script Info]
ScriptType: v4.00+
PlayResX: 720
PlayResY: 1280
ScaledBorderAndShadow: yes
YCbCr Matrix: TV.709
[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Room,Noto Serif SC,50,&H00E4EFF8,&HFFFFFF,&H00000000,&H00000000,0,0,0,0,100,100,4,0,1,0,0,4,0,0,0,1
Style: Num,Georgia,34,&H009FBDCE,&HFFFFFF,&H00000000,&H00000000,0,0,0,0,100,100,2,0,1,0,0,6,0,0,0,1
Style: Label,Noto Sans SC,33,&H00E4EFF8,&HFFFFFF,&H00000000,&H00000000,0,0,0,0,100,100,3,0,1,0,0,4,0,0,0,1
[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
"""
def line(a,b,style,pos,text):
 return fr'Dialogue: 0,0:00:{a:05.2f},0:00:{b:05.2f},{style},,0,0,0,,{{\pos({pos})}}{text}'+'\n'
for j,name in enumerate(['客廳望窗','客廳望入口','主睡房','浴室']):
 t=j*2
 header+=line(t,t+2,'Room','47,88',name)
 header+=line(t,t+2,'Num','674,89',f'0{j+1}  /  04')
 header+=line(t,t+1.13,'Label','47,1183',r'{\fad(0,120)}裝修前{\c&H9FBDCE&}　實拍')
 header+=line(t+.77,t+2,'Label','674,1183',r'{\an6\fad(120,0)}裝修後{\c&H9FBDCE&}　3D 模擬')
(work/'compare.ass').write_text(header,encoding='utf-8')
options=[];chain=[]
for j in range(4):
 for k,path in enumerate([Path('0%d.webp'%(j+1)),work/'final'/('0%d.png'%(j+1))]):
  options.extend(['-loop','1','-framerate','24','-t','2','-i',path])
  idx=j*2+k
  chain.append(f'[{idx}:v]scale=720:960:flags=lanczos:out_color_matrix=bt709:out_range=tv,setsar=1,format=yuv444p,settb=1/24,setpts=N[p{idx}]')
 # Hold the split briefly around the centre. The 3D view enters from screen right.
 x='W*(0.5+0.5*pow(2*P-1,3))'
 chain.append(f"[p{j*2}][p{j*2+1}]xfade=transition=custom:duration=0.75:offset=0.583333:expr='if(lt(abs(X-{x}),1.6),if(eq(PLANE,0),219,128),if(lt(X,{x}),A,B))',trim=end_frame=48,setpts=PTS-STARTPTS[c{j}]")
chain.append(''.join('[c%d]'%j for j in range(4))+'concat=n=4:v=1:a=0,pad=720:1280:0:160:0x201f1b,ass=output/compare/compare.ass,format=yuv420p[intro]')
ff('-filter_complex_threads','4',*options,'-filter_complex',';'.join(chain),'-map','[intro]','-c:v','libx264','-profile:v','high','-crf','14','-preset','medium','-r','24','-color_primaries','bt709','-colorspace','bt709','-color_trc','bt709','-video_track_timescale','12288',work/'intro.mp4')
ff('-i',previous,'-map','0:v:0','-c','copy','-map_metadata','-1',work/'body.mp4')
(work/'reel.txt').write_text("file 'intro.mp4'\nfile 'body.mp4'\n",encoding='ascii')
# Use the same foley source library, with four soft page turns and room tone.
def audio():
 ns={}
 exec(Path('film/night/foley.py').read_text(encoding='utf8').split('# Steady room tone')[0],ns)
 snd=ns['snd'];sf=ns['sf'];np=ns['np'];R=ns['R'];intro=ns['out'][:8*R]
 for pan in [-.6,.6]:snd(0,'aircon',-42,pan,.935,3900,98,.16+pan*.21,8,.22,.26)
 for j in range(4):
  t=j*2
  snd(t+.018,'bookPlace%d'%(1+j%3),-25,-.17,.91+j*.051,5400)
  snd(t+.525,'bookFlip%d'%(1+(j+1)%3),-25,.51,[1.04,.89,1.13,.96][j],7500,104,.02,.76,.036,.116,-.96)
  snd(t+.604,'7',-31,.4,1.02,5700,105,j*1.5,.68,.129,.15,-.8)
  snd(t+1.283,'footstep_carpet_00%d'%j,-30,-.27,.85,4100)
 body,rate=sf.read('output/asmr/close.wav')
 assert rate==R and len(body)==60*R
 sf.write(work/'reel.wav',np.vstack([.85*np.tanh(1.9*intro/.85),body]),R,subtype='PCM_24')
audio()
ff('-f','concat','-safe','0','-i',work/'reel.txt','-i',work/'reel.wav','-map','0:v','-map','1:a','-map_metadata','-1','-c:v','copy','-c:a','aac','-b:a','320k','-movflags','+faststart','-metadata','title=午光 · 廣東道 | 裝修前後 ASMR','-metadata','comment=Original photos: 28Hse #4095213, Fu Wing Property. After views: simulated in 3D. No music.',film)
ff('-ss','0.96','-i',film,'-frames:v','1','-update','1','-q:v','1',video/'compare-poster.jpg')

