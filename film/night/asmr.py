"""Run from project root after foley.py. Keep picture packets intact."""
import subprocess as sp,json,hashlib
from pathlib import Path
src='video/Nightfall-60s.mp4'
dest='video/Nightfall-ASMR-720p.mp4'
def cmd(*params):
 return sp.check_output(['ffmpeg','-v','error',*params])
cmd('-y','-i',src,'-i','output/asmr/close.wav','-map','0:v:0','-map','1:a:0','-map_metadata','-1','-map_chapters','-1','-c:v','copy','-c:a','aac','-b:a','320k','-ar','48000','-movflags','+faststart','-metadata','title=午光 · 廣東道 | ASMR','-metadata','comment=Renovation sound design. Effects include Kenney, Owlish Media, Iwan Gabovitch, FunnyDude and Joseph Sardin. No music.',dest)
def digest(p):
 return hashlib.sha256(cmd('-i',p,'-map','0:v:0','-c:v','copy','-f','h264','pipe:1')).hexdigest()
assert digest(dest)==digest(src)
cmd('-xerror','-i',dest,'-f','null','-')
v,a=json.loads(sp.check_output(['ffprobe','-v','error','-show_streams','-of','json',dest]))['streams']
assert (int(v['nb_frames']),v['width'],v['height'],float(v['duration']))==(1440,720,1280,60)
assert (a['channels'],int(a['sample_rate']),float(a['duration']))==(2,48000,60)
print('H.264 stream identical, 720x1280, 60s, stereo AAC, full decode OK',Path(dest).stat().st_size)

