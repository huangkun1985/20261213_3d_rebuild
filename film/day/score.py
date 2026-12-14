"""午光 / 30 bars. Render an acoustic score from individual notes and room impulses."""
import numpy as np,soundfile as sf,sys,math
from pathlib import Path
from scipy.signal import butter,sosfilt,fftconvolve
from functools import lru_cache
from fractions import Fraction
out=Path('output/day')
sys.path.insert(0,str((out/'vendor').resolve()))
import tinysoundfont as ts
R=np.random.default_rng(126)
S=48000;N=60*S
def filt(x,hz,typ='low',order=2):return sosfilt(butter(order,hz,btype=typ,fs=S,output='sos'),x,axis=0)
def gain(x,db):return x*10**(db/20)
def level(x,db):return gain(x/max(1.e-9,np.mean(x*x)**.5),db)
def put(bus,t,data):
 j=round(S*t);a=max(0,j);b=min(N,len(data)+j)
 if b>a:bus[a:b]+=data[a-j:b-j]
def silent():return np.zeros((N,2),'f')
@lru_cache(None)
def sample(key):
 n=round(key/3)*3
 name=['C','Ds','Fs','A'][n%12//3]+str(n//12-1)
 data,sr=sf.read(out/(name+'.mp3'),frames=4*44100,dtype='float32')
 step=sr/S*2**((key-n)/12)
 ix=np.arange(0,len(data)-1,step)
 v=np.arange(len(data))
 y=np.stack([np.interp(ix,v,a) for a in data.T],1)
 y=filt(filt(y,65,'high'),7900)
 return y/(.016+np.mean(y[:16000]**2)**.5)
pno=silent();events={};sfx=silent()
def play(bus,t,key,length,vel,lean=.006):
 t=t*.5+R.normal(0,lean)
 vel=int(max(12,min(122,vel+R.normal(0,3.6))))
 if bus=='p':
  a=sample(key);v=vel/100
  a=a[:round(S*(min(length*.5,3.14)+.535))]
  envelope=np.exp(-11.3*np.maximum(0,np.arange(len(a))/S-length*.5))
  y=filt(a,1650+4500*v)
  put(pno,t,y*(v**2.1)*envelope[:,None])
 else:
  q=events.setdefault(bus,[])
  q.extend([(max(0,round(t*S)),key,vel),(max(1,round((t+length*.5)*S)),key,0)])
def rake(bus,t,notes,dur,vel,space=.028):
 for i,n in enumerate(notes):play(bus,t+space*i,n,dur-i*.035,vel+3*i)
# Concert D. Each chord retains the upper common tones through the bass changes.
chords={
'D':(38,[54,57,61,64]),'Bm':(35,[54,57,62,66]),'G':(31,[54,57,59,62]),
'A':(33,[52,55,59,62]),'F':(30,[52,57,61,64]),'E':(28,[50,54,55,59]),
'B7':(35,[51,57,60,66]),'A7':(33,[49,55,59,66]),'D6':(38,[54,57,59,64])}
sequence='D G Bm A D F G A Bm F G A7 D B7 E A G F E A7 D F G A Bm F G A7 D6 D6'.split()
tunes=[
 [(0,69,1.36),(1.49,66,.86),(2.53,64,.56),(3.05,62,.85)],
 [(0,59,2.),(2.55,62,.48),(3,64,.88)],
 [(0,66,.8),(1,69,.43),(1.56,71,1.2),(3,69,.48),(3.5,66,.38)],
 [(0,64,1.55),(1.8,62,.8),(3.03,61,.63)],
 [(0,62,1.17),(1.51,66,.67),(2.52,69,.5),(3,73,.79)],
 [(0,71,.92),(1,69,.47),(1.56,66,1.72)],
 [(0,67,1.27),(1.53,66,.78),(2.5,64,.42),(3.04,62,.62)],
 [(0,61,1.56),(2.02,59,.46),(2.56,61,.43),(3,64,.59)]]
for b,symbol in enumerate(sequence):
 t=b*4;root,v=chords[symbol];rise=16<=b<27
 if b==29:continue
 if b==28:
  rake('p',t,[38,45,54,59,64,66,69,74],4.2,47,.087);play('bass',t,38,3.63,72);continue
 rake('p',t,[root+12,*v[:3]],1.69 if b>1 else 2.93,39 if b<4 else 43,.026)
 if 3<b<28:rake('p',t+2.548,v[1:],.806,35,.024)
 if b<=3 or b in [8,9,12,13,14,15] or b>=19:
  motif=tunes[b%8]
  if b==13:motif=[(0,66,1.28),(1.54,63,.64),(2.54,60,1.18)]
  if b==27:motif=[(0,71,.77),(1,69,.65),(1.76,64,.65),(2.53,66,1.22)]
  for d,key,dur in motif:
   play('p',t+d,key+(12 if 19<=b<25 else 0),dur,73 if d==0 else 65)
 if b>=2:
  play('bass',t,root,1.59,84)
  if b>=4:
   play('bass',t+1.78,root+12,.31,55)
   play('bass',t+2.57,root+7,.67,71)
   play('bass',t+3.55,chords[sequence[b+1]][0]+(-1 if b%2 else 2),.38,63)
 if 2<=b<28:
  # alternating guitarist thumb and first two fingers 
  for a,k in enumerate([0,2,1,3,0,1,3,2]):
   if a in (2,6) and b%3==2:continue
   play('guitar',t+a*.5+.04*(a%2),v[k]+(12 if k>1 and a in [3,6] else 0),.68 if a else 1.75, [72,48,61,76,55,64,66,48][a],.009)
  if b>=6 and b!=27:
   for a in [1.04,2.54,3.788] if b%2 else [1.05,2.79]:rake('rhythm',t+a,list(reversed(v)),.328,47,.017)
 if rise or 6<=b<=10:
  rake('strings',t+.096,[root+24,v[1]+12,v[-1]+12],3.876,37 if b<21 else 46,.032)
 if b>=3:
  for i in range(8):
   if b==27 and i>3:break
   play('kit',t+i*.5+(i%2)*.041,42 if i%8!=7 or b%4!=3 else 46,.272,38+19*(i%2==0)+12*(i==2))
 if 4<=b<28:
  for a in ([0] if b==27 else [0,2.51,3.57] if b%4==3 else [0,1.78,2.57] if rise else [0,2.55]):
   play('kit',t+a,36,.62,93 if a==0 else 74,.003)
  for a in ([1] if b==27 else [1,3]):
   play('kit',t+a+.032,37 if not rise else 38,.53,84 if a==3 else 75)
   if rise:play('brush',t+a+.009,38,.792,71)
  if b%4==3 and b<26:
   for d,n in [(3.294,38),(3.55,45),(3.811,43)]:play('kit',t+d,n,.321,50 if n==38 else 64)
  if b in (4,8,16,20,23,26):play('kit',t,49,1.97,51)
  if 9<=b<27:
   for a in [0,.53,1.03,1.537,2.014,2.54,3,3.54]:
    play('kit',t+a,70,.37,49 if a%1<.3 else 33)
def band(bus,prog,bank=0):
 synth=ts.Synth(gain=-4,samplerate=S);font=synth.sfload(str(out/'band.sf2'))
 synth.program_select(0,font,bank,prog)
 a=silent();last=0
 for n,k,vel in sorted(events[bus]+[(N,0,0)]):
  if n>last:a[last:n]=np.frombuffer(synth.generate_simple(n-last),np.float32).reshape(-1,2)
  if vel:synth.noteon(0,k,vel)
  else:synth.noteoff(0,k)
  last=n
 print(bus,round(float(np.mean(a*a)**.5),6))
 return a
def pan(m,v):return m*np.array([1-v,1+v])
keys=level(pno,-21.5)
pluck=pan(level(band('guitar',24),-26.3),-.27)+pan(level(band('rhythm',25),-32),.38)
bed=level(filt(band('strings',48),3550),-33.5)
bass=level(filt(band('bass',32),2100),-24.6)
kit=level(band('kit',0,128),-24.1)+level(band('brush',40,128),-34.6)
def space(a,rt,delay):
 tt=np.arange(int(S*rt))/S
 ir=filt(R.normal(size=(len(tt),2))*np.exp(-6.3*tt[:,None]/rt),4950)
 ir[:round(S*delay)]=0
 ir/=np.linalg.norm(ir,axis=0)
 return fftconvolve(a,ir,axes=0)[:N]
room=space(keys+pluck+bed,1.73,.019)
dry=keys+pluck+bed+bass+kit
master=dry+.218*room+.121*space(kit+pluck,.61,.008)
# Sparse mechanical syncs, cut from existing household recordings
for b in [0,1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20,21,22,23,24,25,26,27,28,29]:
 if b not in (1,5,6,7,10,11,12,13,15,17,19,21,23,24,25):continue
 for t in [0,.762,1.26] if b in [5,10,11,12,13] else [.5,1.52]:
  a,sr=sf.read('assets/sfx/'+R.choice(['door1','door2','light_switch_turn_on','door6'])+'.mp3')
  if a.ndim==1:a=np.repeat(a[:,None],2,axis=1)
  ix=np.arange(0,len(a)-1,R.uniform(.76,1.23)*sr/S).astype(int)
  a=a[ix][:14400];a*=np.linspace(1,0,len(a))[:,None]**2
  put(sfx,b*2+t,pan(a/max(.001,np.max(abs(a))),R.uniform(-.41,.41)))
master+=level(sfx,-36.3)
master=filt(master,29,'high')
master*=np.minimum(1,np.arange(N)[::-1]/(S*.924))[:,None]
master=level(master,-15.91)
mix=.916*np.tanh(master*1.12)
sf.write(out/'Afternoon.wav',mix,S,subtype='PCM_24')
sf.write(out/'music.wav',level(dry,-20),S,subtype='PCM_24')

