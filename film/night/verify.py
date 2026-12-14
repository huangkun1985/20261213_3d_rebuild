"""Full decode of both masters and photometric sanity checks on the final shot."""
from pathlib import Path
import subprocess as sp
import json, numpy as np
def run(*args):
 return sp.check_output(args)
for suffix in ('60s','clean'):
 path=Path('video')/f'Nightfall-{suffix}.mp4'
 probe=json.loads(run('ffprobe','-v','error','-show_streams','-show_format','-of','json',str(path)))
 v,a=probe['streams']
 assert (v['codec_name'],v['width'],v['height'],v['r_frame_rate'],int(v['nb_frames']))==('h264',720,1280,'24/1',1440)
 assert (a['codec_name'],a['channels'],int(a['sample_rate']))==('aac',2,48000)
 assert abs(float(v['duration'])-60)<.001 and abs(float(a['duration'])-60)<.025
 assert 'Alex-Productions' in probe['format']['tags']['comment']
 run('ffmpeg','-v','error','-xerror','-i',str(path),'-f','null','-')
 raw=run('ffmpeg','-v','error','-ss','54','-i',str(path),'-vf','scale=180:320','-pix_fmt','rgb24','-f','rawvideo','-')
 frames=np.frombuffer(raw,dtype='uint8').reshape((-1,320,180,3)).astype(float)
 assert len(frames)==144
 # Same central area of glazing throughout the closing dolly, excluding the TV.
 day=frames[0,114:143,80:100].mean()
 night=frames[-1,114:143,80:100].mean()
 hold=frames[-12:].mean(axis=(1,2,3))
 assert night<day*.45 and hold.min()>60 and np.ptp(hold)<1
 print(path,round(path.stat().st_size/1e6,1),'MB | 60 s 1440 frames | window',round(day,1),'->',round(night,1),'| held mean',round(hold.mean(),1))
run('ffmpeg','-v','error','-y','-ss','59.75','-i','video/Nightfall-60s.mp4','-frames:v','1','-q:v','1','-update','1','video/night-end.jpg')
run('ffmpeg','-v','error','-y','-ss','54','-i','video/Nightfall-60s.mp4','-vf',"select='eq(n,0)+eq(n,50)+eq(n,85)+eq(n,142)',scale=270:480,tile=4x1:padding=4:color=0x1a1918",'-frames:v','1','-q:v','1','-update','1','video/night-transition.jpg')

