"""Run from repo root after rendering. python film/hk1080/finish.py [--check]"""
from sound import work, cuts, timeline, assemble, np, re
from timing import poses
from fonts import makefont
import os, math, shutil, sys, subprocess
from pathlib import Path

def titles():
 makefont()
 header=r"""[Script Info]
ScriptType: v4.00+
PlayResX: 720
PlayResY: 1280
ScaledBorderAndShadow: yes
YCbCr Matrix: TV.709
[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
"""
 for style,size,colour,space,align in [('Room',45,'DDECF3',2,4),('Num',31,'99BFD6',2,6),('Label',32,'DDECF3',2,4),('Title',87,'262D32',14,5),('Sub',27,'232A31',2,5),('Card',41,'262D32',4,5)]:
  header+=f'Style: {style},Noon HK Medium,{size},&H00{colour},&HFFFFFF,&H00000000,&H00000000,0,0,0,0,100,100,{space},0,1,0,0,{align},0,0,0,1\n'
 header+='[Events]\nFormat: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text\n'
 def clock(t):
  return '0:00:%05.2f'%(math.floor(t*100+1e-7)/100)
 def line(a,b,style,pos,text):
  nonlocal header
  header+=fr'Dialogue: 0,{clock(a)},{clock(b)},{style},,0,0,0,,{{\pos({pos})}}{text}'+'\n'
 for j,name in enumerate(['客廳望窗','客廳望入口','主睡房','浴室']):
  t=j*1.625
  line(t,t+1.625,'Room','46,88',name)
  line(t,t+1.625,'Num','673,89',f'0{j+1}  /  04')
  line(t,t+1.00,'Label','46,1182',r'{\fad(0,90)}裝修前{\c&H99BFD6&}　實拍')
  line(t+.54,t+1.625,'Label','674,1182',r'{\an6\fad(90,0)}裝修後{\c&H99BFD6&}　3D 模擬')
 def when(s):return np.interp(float(s),[b for a,b,_ in cuts],[a for a,b,_ in cuts])
 for a,b,label in re.findall(r"\[([\d.]+),([\d.]+),'([^']+)'\]",timeline.split('const cards=')[1].split(chr(10)+']')[0]):
  start,stop=when(a),when(b)
  if label=='午光':
   line(start,stop,'Title','360,155',r'{\fad(150,150)}午光')
   line(start,stop,'Sub','360,233',r'{\fad(150,150)}太子　廣東道')
  else:line(start,stop,'Card','360,111',r'{\fad(150,150)}'+label)
 (work/'cards.ass').write_text(header,encoding='utf8')

def sources(test):
 sel=work/('test-frames' if test else 'select')
 sel.mkdir(exist_ok=True)
 n=0
 for i,count in enumerate(poses,1):
  if i>1 and test:break
  for j in range(count):
   src=work/('patch' if i==4 else 'frames')/f'{i:02d}-{min(j,54) if i==15 else j:03d}.png'
   assert src.stat().st_size>50000,src
   dest=sel/f'{n:04d}.png'
   if dest.exists() and not dest.samefile(src):dest.unlink()
   if not dest.exists():os.link(src,dest)
   n+=1
 assert n==(36 if test else 594)
 return sel/'%04d.png'

def run(test):
 options=[];chain=[]
 titles()
 assemble()
 for j in range(4):
  for k,path in enumerate([Path(f'0{j+1}.webp'),work/'match'/f'0{j+1}.png']):
   options.extend(['-loop','1','-framerate','24','-t','1.625','-i',path])
   idx=j*2+k
   chain.append(f'[{idx}:v]scale=1080:1440:flags=lanczos:out_color_matrix=bt709:out_range=tv,setsar=1,format=yuv444p,settb=1/24,setpts=N[p{idx}]')
  x='W*(P*P*(3-2*P))'
  chain.append(f"[p{j*2}][p{j*2+1}]xfade=transition=custom:duration=0.708333:offset=0.416667:expr='if(lt(abs(X-{x}),2),if(eq(PLANE,0),215,128),if(lt(X,{x}),A,B))',trim=end_frame=39,setpts=PTS-STARTPTS[c{j}]")
 chain.append(''.join('[c%d]'%j for j in range(4))+'concat=n=4:v=1:a=0,pad=1080:1920:0:240:0x201f1b,format=yuv420p,fps=24,setsar=1[intro]')
 options+=['-framerate','12','-start_number','0','-i',sources(test),'-i',work/'asmr.wav']
 chain+=['[8:v]scale=1080:1920:in_range=full:out_range=tv:out_color_matrix=bt709:flags=accurate_rnd+full_chroma_int,format=yuv420p,setsar=1,hqdn3d=.64:.5:1.78:1.36,eq=contrast=1.021:saturation=1.016,unsharp=5:5:.19:3:3:0,fps=24[body]',
 '[intro][body]concat=n=2:v=1:a=0,fps=24,ass=output/hk1080/cards.ass:fontsdir=output/hk1080/type,setparams=range=tv:colorspace=bt709:color_primaries=bt709:color_trc=bt709[out]']
 file=work/('check.mp4' if test else 'Noon-ASMR-1080p.mp4')
 command=['ffmpeg','-y','-nostdin','-hide_banner','-filter_complex_threads','4',*options,'-filter_complex',';'.join(chain),'-map','[out]','-map','9:a','-c:v','libx264','-profile:v','high','-preset','veryfast' if test else 'medium','-crf','15','-pix_fmt','yuv420p','-r','24','-color_primaries','bt709','-colorspace','bt709','-color_trc','bt709','-video_track_timescale','12288','-force_key_frames',','.join(str(a) for a,_,_ in cuts[:-1]),'-c:a','aac','-b:a','320k','-movflags','+faststart','-metadata','title=午光 · 太子廣東道','-metadata','comment=裝修前原相 28HSE #4095213 富榮地產 / 裝修後為 3D 模擬 / ASMR 純音效','-t','9.5' if test else '56',file]
 subprocess.run(list(map(str,command)),check=True)
 subprocess.run(['ffmpeg','-v','error','-xerror','-i',file,'-f','null','-'],check=True)
 if not test:
  shutil.copyfile(file,Path('video')/file.name)
  subprocess.run(['ffmpeg','-y','-v','error','-ss','0.75','-i',file,'-frames:v','1','-update','1','-q:v','1','video/hk1080-poster.jpg'],check=True)
  shutil.copyfile(Path(__file__).with_name('player.html'),Path('video/index.html'))
if __name__=='__main__':run('--check' in sys.argv)
