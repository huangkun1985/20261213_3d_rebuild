"""Close listening edit, 48 kHz. Rebuild from effects only, without any of the prior mix."""
import io,zipfile,subprocess as sp,random,math
from pathlib import Path
from functools import lru_cache
import numpy as np
from scipy import signal
import soundfile as sf
R=48000
base=Path('output/asmr')
out=np.zeros((60*R,2))
rng=np.random.default_rng(4009)
random.seed(4090)
u=random.uniform
pick=random.choice
bank={}
for archive in ['impact','50-rpg-sound-effects']:
 z=zipfile.ZipFile(base/(archive+'.zip'))
 for f in z.namelist():
  if f.endswith('.ogg'):bank[Path(f).stem]=z.read(f)
for p in Path('assets/sfx').glob('*.mp3'):bank[p.stem]=p.read_bytes()
def filt(x,lo,hi,order=2):
 return signal.sosfilt(signal.butter(order,[lo,hi],btype='bandpass',fs=R,output='sos'),x)
def fade(x,a,b):
 for t,v in [(a,x),(b,x[::-1])]:
  n=min(len(v),round(t*R))
  if n:v[:n]*=np.sin(np.linspace(0,np.pi/2,n))**2
 return x
def put(t,x,level,p=0,sweep=0):
 # match short-term energy across cuts while retaining transients
 n=round(t*R);x=x[:len(out)-n];m=len(x)
 if m<2:return
 d=min(m,2400);c=np.r_[0,np.cumsum(x*x)]
 ref=max(np.sqrt(max(c[d:]-c[:-d])/d),np.max(abs(x))*.155,1e-7)
 x=x*(10**(level/20)/ref)
 pan=np.clip(np.linspace(p,p+sweep,m),-.85,.85)
 for i,sign in enumerate((-1,1)):
  a=n+round(max(0,-p*sign)*24)
  shot=x*np.sqrt((1+sign*pan)*.5)
  out[a:a+m,i]+=shot[:len(out)-a]
@lru_cache(None)
def load(key):
 y,rate=sf.read(io.BytesIO(bank[key]),always_2d=True)
 x=y.mean(axis=1)
 if rate!=R:x=signal.resample_poly(x,160,147)
 return x
z=zipfile.ZipFile(base/'sound-effects-pack.zip')
for j in [7,8,9,10,11,12,19,20,21,22,64,65,66,68,69,70,72,73,74,85,86,90,104,105,123,171,172]:
 bank[str(j)]=z.read(z.namelist()[j])
last={}
def snd(t,name,db,p=0,speed=1,hi=11000,lo=73,offset=0,dur=3,attack=.001,tail=.025,sweep=0):
 if name.endswith('*'):
  names=[k for k in bank if k.startswith(name[:-1]) and last.get(name)!=k and k[-1].isdigit()]
  last[name]=name=pick(names)
 x=load(name)[round(offset*R):]
 size=min(len(x)/speed,dur*R)
 y=np.interp(np.arange(round(size))*speed,np.arange(len(x)),x)
 put(t,fade(filt(y,lo,hi),attack,tail),db,p,sweep)
def rub(t,d,db,p,shade='wood',move=0):
 # Small asperities and a slower pressure envelope under the sliding contact.
 low,broad,shh,rate,grit={'wood':(164,800,5300,1450,.28),'plaster':(255,1800,7900,3000,.48),
 'paint':(116,740,4700,6100,.18),'fabric':(190,1090,7100,4000,.17),'stone':(205,1220,5400,970,.34)}[shade]
 n=round(d*R);ts=np.arange(n)/R
 env=np.interp(ts,np.linspace(0,d,round(d*40)+3),rng.uniform(.52,1.35,round(d*40)+3))
 g=rng.normal(size=n)
 h=rng.normal(size=n)*(rng.random(n)<rate/R)
 gr=filt(h,low,shh)*math.sqrt(R/rate)
 y=filt(g,low,broad)+gr*grit+.18*filt(g,broad,shh)
 y*=env*(1+.12*np.sin(ts*2*np.pi*u(13,26)))
 put(t,fade(y,min(.065,d*.35),min(.118,d*.44)),db-(6 if shade in ('paint','plaster') else 13),p,move)
 if shade in ['paint','fabric']:
  snd(t,'7',db-4,p,u(.76,1.14),8100,99,u(.1,8.6),d,.049,.076,move)
 elif shade=='plaster':
  snd(t,'104',db-3,p,u(.59,.85),7700,117,u(1,20),d,.039,.067,move)
 elif shade=='wood':
  snd(t,'105',db-8,p,u(.45,.83),5100,80,u(1,32),d,.024,.043,move)
 else:
  snd(t,'104',db-6,p,u(.9,1.3),4900,111,u(1,20),d,.035,.064,move)
def tap(t,p,db=-19,style='wood'):
 if style=='wood':
  snd(t,'impactWood_medium*',db-2,p,u(.71,.98),6000)
  snd(t-.04,pick(['19','20','21','22']),db-3,p,u(1,1.26),6800,80,.08,.37,.006,.072)
  snd(t+.013,'impactPlank_medium*',db-6,p,u(1.04,1.36),4850,dur=.34,tail=.11)
 elif style=='tile':
  snd(t,'footstep_concrete*',db,p,u(.7,.89),8300)
  snd(t+.009,pick(['70','72','73','73','72']),db-3,p,u(.95,1.39),7400,105,.031,.265,.005,.068)
 elif style=='metal':
  snd(t,'123',db-1,p,u(.86,1.14),7700,dur=.29)
  snd(t+.03,pick(['65','66','68']),db-11,p,u(.65,.9),5900,dur=.28,tail=.12)
  snd(t+.016,'impactMetal_light*',db-10,p,u(.56,.86),4600,dur=.21,tail=.07)
 elif style=='soft':
  snd(t,'dropLeather',db,p,u(.76,1.18),5100)
  snd(t+.016,'footstep_carpet*',db-4,p,u(.67,.97),3000)
def cloth(t,p,db=-22):
 snd(t,pick(['8','9','10','11','12']),db+1,p,u(1,1.44),9900,88,u(.05,.32),.61,.053,.12,-p*.45)
 rub(t+.042,.36,db-5,p,'fabric',-p*.62)
def switch(t,p,level=-23):
 snd(t,'light_switch_turn_on',level,p,u(.78,.94),7300)
def fixture(t,p,style='wood',level=-19):
 rub(t,.228,level-6,p,'stone' if style=='tile' else 'wood',-.07*p)
 tap(t+.174,p,level,style)
def place(t,p,db=-22):
 cloth(t,p,db)
 tap(t+.16,p,db-2,'soft')
# Steady room tone underneath cuts. Offset two sections of the existing ventilation recording.
for t in np.arange(0,60,5.5):
 for p in [-.72,.72]:
  snd(t,'aircon',-46 if t<54 else -44,p,u(.84,1.02),3900,96,u(.03,1.6),6.16,.62,.66)
# Removal
rub(.06,.43,-26,-.47,'wood',.34)
snd(.45,'door6',-21,-.4,1.16,6400,offset=.22,dur=.42)
tap(.64,-.35,-21)
for j in range(8):
 p=(-1)**j*u(.2,.43);t=1+j*.25
 rub(t-.025,.22,-21-j*.44,p,'wood',-p*.85)
 snd(t+.078,'impactPlank_medium*',-21-j*.47,p,u(.87,1.31),6900,dur=.264,tail=.086)
 snd(t+.12,'footstep_wood*',-24-j*.43,p,u(.9,1.32),4600)
rub(3.09,.39,-21,-.52,'plaster',.54)
rub(3.46,.408,-22,.25,'plaster',-.6)
snd(3.66,'footstep_concrete*',-24,-.23,.77)
# Wet area
for t,p in [(4.25,.02),(4.75,.38),(5.25,.27),(5.75,.47)]:
 rub(t-.04,.22,-25,p,'stone',-.19)
 snd(t+.115,'impactTin_medium*',-23,p,u(.57,.82),5000)
 snd(t+.12,'123',-22,p,u(.84,1.27),7400)
switch(6.122,.21,-25)
rub(6.38,.528,-21,.1,'plaster',-.24)
for t,p in [(6.875,.25),(7.25,.51)]:
 rub(t,.295,-24,p,'wood')
 tap(t+.225,p,-19)
rub(7.58,.374,-22,.36,'plaster')
rub(7.965,.37,-21,-.18,'paint',.41)
rub(8.334,.408,-21,.47,'paint',-.7)
snd(8.708,'171',-21,.05,.96,12500,108,1.463,.823,.088,.14)
snd(9.32,'172',-23,.03,.77,6100,105,9.48,.52,.096,.12)
for j in range(7):
 t=9.75+j*.293
 fixture(t,[-.17,.13,-.32,.34,-.38,.02,.18][j],'tile',u(-22,-19))
# Kitchen wall and floor; woodwork
for j in range(9):
 t=12.076+j*.21
 rub(t,.178,-25,.22,'stone',-.32)
 tap(t+.116,u(-.34,.36),u(-24,-20),'tile')
for t,p in [(14,-.22),(14.38,.27),(14.82,-.09),(15.13,.16)]:fixture(t,p)
fixture(15.597,.08,'tile',-18)
# Skim and alternating roller strokes
rub(16.13,.46,-21,-.27,'plaster',.32)
for j in range(9):
 t=16.55+j*.339
 p=-.21-.037*j
 rub(t,u(.355,.422),u(-22,-20),p,'paint',-.08)
 snd(t,'fill',-33,p,u(.76,1.07),8700,1700,u(0,4),.33,.096,.105)
 if j%2==0:snd(t+.301,'footstep_carpet*',-29,p,1.02,3250)
rub(19.62,.28,-25,-.36,'wood')
# Tongue and groove, perspective moves toward listener
for start,length,period in [(20,4,.259),(24,1.54,.246),(26,1.26,.244)]:
 for j in range(int(length/period+.5)):
  t=start+period*j+u(-.044,.044);q=j*period/length
  p=(-1)**j*u(.09,.33);v=-23+q*3+u(-1,1)
  rub(t,.194,v-3,p,'wood',-.6*p)
  snd(t+.106,'impactPlank_medium*',v-4,p,u(1.05,1.36),6400,dur=.275,tail=.089)
  snd(t+.145,'impactWood_light*',v,p,u(.76,1.1),6400)
  snd(t+.091,pick(['19','20','21','22']),v-3,p,u(1.09,1.51),7400,78,.074,.291,.009,.072)
  if j%4==2:snd(t+.12,'73',v-5,p,u(.89,1.19),5200,dur=.31)
  if j%3==1:snd(t+.192,'footstep_wood*',v-6,p,1.2,5000)
tap(25.65,-.24)
fixture(27.23,-.09)
for j in range(4):
 p=-.32+.215*j
 fixture(27.5+.25*j,p,'wood',u(-21,-19))
 snd(27.704+.25*j,'impactGeneric_light*',-27,p,.82)
fixture(28.51,-.32)
fixture(28.986,.07,'metal',-22)
switch(29.36,-.25)
# Bath fittings and kitchen
for t,p,m in [(30.25,0,'tile'),(30.75,.4,'wood'),(31.25,.42,'metal'),(31.625,.48,'tile'),
 (32.24,-.45,'metal'),(34.25,-.16,'metal'),(34.75,.32,'metal'),(35.125,.13,'wood'),
 (35.5,.18,'tile'),(36,-.44,'wood'),(36.75,.17,'tile')]:fixture(t,p,m)
snd(30.96,'impactPlate_heavy*',-26,.36,.93,5600)
snd(31.86,'extractor',-36,.1,.91,2900,100,.33,2.12,.37,.41)
cloth(32.48,-.41)
tap(33.14,-.37,-22);tap(33.252,.13,-24,'tile')
snd(34.492,'metalLatch',-27,-.12,.83,6300)
snd(34.998,'hood',-37,.22,.87,2900,95,.34,2.81,.38,.42)
snd(35.35,'door2',-24,-.22,.98,5900)
snd(36.4,'bookPlace*',-24,-.32,.9)
snd(37.035,'metalPot*',-28,.17,.79,6400,dur=.35,tail=.11)
cloth(37.18,.39,-25)
# Furnish bedrooms
for t,p in [(38.25,.19),(42.25,.28),(42.75,-.38),(43.25,-.15)]:fixture(t,p)
for t,p in [(38.75,.2),(39.25,.24),(39.75,-.16),(43.75,.25),(44.75,.25)]:place(t,p)
cloth(40.25,.41);tap(40.421,.12,-24)
snd(40.8,'bookPlace*',-22,-.38,.89)
tap(40.96,-.33,-25,'tile')
rub(41.4,.45,-29,.27,'fabric',-.46)
cloth(42.28,-.39,-26);rub(43.216,.348,-25,-.18,'fabric')
snd(44.24,'bookFlip1',-24,-.4,1.05,7200)
snd(44.51,'bookPlace*',-23,-.41,.91)
snd(45.28,'handleSmallLeather',-27,.24,.83,6600)
# Living room and detail
fixture(46.25,-.04);fixture(46.75,.38);fixture(47.25,.41,'metal',-22)
cloth(47.723,.38);tap(47.96,-.39,-24)
rub(48.144,.542,-22,.39,'fabric',-.76)
tap(48.42,-.27,-24,'soft')
rub(48.7,.305,-23,-.51,'wood',.24)
tap(48.94,-.36,-19);tap(48.968,-.3,-21,'soft')
place(49.247,-.32);place(49.739,-.37)
fixture(50.24,.02);snd(50.79,'bookPlace*',-23,.07,.97)
snd(50.97,'90',-24,.15,.79,7300,92,.164,.56,.006,.17)
tap(51.079,.09,-25,'tile')
rub(51.53,.48,-29,-.13,'fabric',.24)
snd(52.143,'12',-28,-.42,.83,6900,dur=.78,attack=.05,tail=.19)
rub(52.848,.37,-29,.23,'stone',-.09)
snd(53.062,'66',-31,.18,.82,6300,dur=.39,tail=.18)
# Last light change and quiet room
snd(53.86,'aircon',-42,.19,.88,4200,80,.6,6.14,.78,.12)
switch(56.24,-.23,-23)
switch(56.97,.47,-26)
# Reflections shorten with furnishing
for start,end,rt,amount in [(0,16,.35,.112),(16,30,.29,.094),(30,38,.31,.105),(38,60,.19,.075)]:
 a,b=start*R,end*R
 orig=out[a:b].copy()
 for c in range(2):
  ts=np.arange(round(R*rt))/R
  ir=filt(rng.normal(size=len(ts)),140,5800)*np.exp(-7*ts/rt)
  ir[:round(.013*R)]=0
  ir*=amount/np.linalg.norm(ir)
  for ms,amp in [(9,.078),(17,.061),(31,.048)]:ir[int((ms+u(-1.5,1.5))*48)]+=amp
  out[a:b,c]+=signal.oaconvolve(orig[:,c]*.68+orig[:,1-c]*.32,ir)[:b-a]

for c in range(2):fade(out[:,c],.06,.137)
out=.85*np.tanh(2.19*out/.85)
sf.write(base/'close.wav',out,R,subtype='PCM_24')

