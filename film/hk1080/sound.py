"""Lock the ASMR mix to the approved edit, with no music bed."""
from pathlib import Path
import re, subprocess, numpy as np, soundfile as sf
work=Path('output/hk1080')
timeline=Path('video/cut/timeline.js').read_text('utf8')
cuts=[(float(a),float(b),label) for a,b,label in re.findall(r"\[([\d.]+),([\d.]+),'([^']+)'\]",timeline.split('const duration')[0])]
def assemble():
 source,rate=sf.read('output/compare/reel.wav',dtype='float32')
 assert source.shape==(68*48000,2) and rate==48000
 for at,src,length in [(45.33,58.97,.31),(45.63,48.26,.34)]:
  n=round(length*rate); off=round(at*rate); i=round(src*rate)
  env=np.interp(np.arange(n),[0,220,n-1200,n-1],[0,.56,.56,0])
  source[off:off+n]+=env[:,None]*source[i:i+n]
 end=round(cuts[-1][0]*rate)
 mix=np.zeros((end,2),'float32')
 h=576
 for (a,b,name),(c,d,_) in zip(cuts,cuts[1:]):
  speed=(d-b)/(c-a)
  start,stop=round(a*rate),round(c*rate)
  l,r=min(h,start),min(h,end-stop)
  lead=min(round(speed*l),round(b*rate))
  x=source[round(b*rate)-lead:round(d*rate)+round(rate*.11)]
  chunk=np.pad(x,((0,4800),(0,0)))
  y=subprocess.run(['ffmpeg','-v','error','-f','f32le','-ar','48000','-ac','2','-i','pipe:0','-af',f'atempo={speed}','-f','f32le','pipe:1'],check=True,stdout=subprocess.PIPE,input=chunk.tobytes()).stdout
  block=np.frombuffer(y,'<f4').reshape(-1,2)[:stop-start+l+r].copy()
  ramp=np.linspace(0,1,2*h)[:,None]
  if l:block[:2*l]*=ramp
  if r:block[-2*r:]*=1-ramp
  mix[start-l:stop+r]+=block
 mix[-4800:]*=np.linspace(1,0,4800)[:,None]
 peak=np.abs(mix).max()
 mix*=min(1.0,.795/peak)
 print('Peak',peak, 'samples',len(mix))
 sf.write(work/'asmr.wav',mix,rate,subtype='PCM_24')
if __name__=='__main__':assemble()
