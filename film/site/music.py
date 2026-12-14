"""Original score for the 60s film. Run at the project root."""
import numpy as np
import soundfile as sf
from scipy.signal import butter, sosfilt, fftconvolve, resample_poly
from pathlib import Path
out = Path('output/site')
out.mkdir(parents=True, exist_ok=True)
rng=np.random.default_rng(379)
sr=48000
N=60*sr
pi=np.pi
tau=2*pi
beat=.5
bus, kit, bass, fx = [np.zeros((N,2)) for i in range(4)]
duck=np.ones(N)
def time(d):
    return np.arange(round(d*sr))/sr
def filt(x,f,mode='low'):
    return sosfilt(butter(2,f,fs=sr,btype=mode,output='sos'),x,axis=0)
def noise(t,cut,mode='high'):
    n=filt(rng.normal(size=t.size),cut,mode)
    return n/np.std(n)
def hz(note): return 440*2**((note-69)/12)
def add(dest,s,x,level,pan=0,fade=.008):
    i=round(sr*s)
    if i>=N: return
    x=x[:N-i].copy()
    j=min(len(x),round(sr*fade))
    x[-j:]*=np.linspace(1,0,j)
    dest[i:i+len(x)] += (x*level)[:,None]*np.sqrt([1-pan,1+pan])

def kick(s,vel=1):
    t=time(.42)
    phase=t*50+2.1*(1-np.exp(-62*t))+.28*(1-np.exp(-300*t))
    drum=np.tanh(1.67*np.sin(tau*phase)*np.exp(-9*t))
    add(kit,s,drum+.06*noise(t,2300)*np.exp(-360*t),.78*vel)
    k=round(s*sr)
    duck[k:k+t.size]=np.minimum(duck[k:k+t.size],1-.73*vel*np.exp(-t/.098))
def clap(s,vel):
    t=time(.28)
    for p in [-.36,.36]:
        n=noise(t,[1050,8900],'bandpass')
        e=sum(np.where(t>w,np.exp(-a*(t-w)),0) for w,a in [(0,320),(.009,400),(.017,31)])
        add(kit,s-.015,n*e,.074*vel,p)
    add(kit,s,np.sin(tau*(185*t+.7*(1-np.exp(-65*t))))*np.exp(-32*t),.235*vel)
def hat(s,vel,long=False):
    t=time(.32 if long else .105)
    add(kit,s,noise(t,7900)*np.exp(-t*(18 if long else 73))*(1-np.exp(-t*1400)),.07*vel,rng.uniform(-.46,.46))
def wood(s,f,lev,pan):
    t=time(.21)
    tap=np.sin(tau*f*t)*np.exp(-45*t)+.5*np.sin(tau*f*2.81*t)*np.exp(-80*t)
    add(kit,s,tap+.45*noise(t,5100,'low')*np.exp(-192*t),lev,pan)

def low(s,n,d,v):
    t=time(d)
    w=tau*hz(n)*(t+.0005*(1-np.exp(-83*t)))
    x=np.sin(w)+(.27*np.sin(2*w)+.22*np.sin(3*w)+.12*np.sin(5*w))*np.exp(-9*t)
    add(bass,s,np.tanh(1.22*x)*(1-np.exp(-600*t))*np.exp(-2.1*t),v,0,.039)
def keys(s,n,d,v,pan):
    t=time(d)
    w=tau*hz(n)*t
    z=np.sin(w+.78*np.exp(-8*t)*np.sin(w*2.001))+.25*np.sin(w*1.996)*np.exp(-3*t)+.04*np.sin(w*6.02)*np.exp(-25*t)
    add(bus,s,z*np.exp(-2.45*t)*(1-np.exp(-320*t)),v,pan,.072)
def pad(s,n,d,v):
    t=time(d)
    w=tau*hz(n)*t
    for p in [-.78,.78]:
        x=sum(np.sin(w*(1+.004*p)*h+.37*h)/h**1.55 for h in range(1,6))
        add(bus,s,x*(1-np.exp(-12*t)),v,p,.28)
def pluck(s,n,v,pan):
    t=time(1.25)
    w=tau*hz(n)*(t+.00022*(1-np.exp(-70*t)))
    x=np.sin(w+.19*np.sin(2*w)*np.exp(-16*t))+.43*np.sin(2.002*w)*np.exp(-7*t)+.27*np.sin(4.014*w)*np.exp(-13*t)
    x+=.15*np.sin(3*w)*np.exp(-40*t)+.11*noise(t,3400,'low')*np.exp(-170*t)
    x*=np.exp(-4.4*t)*(1-np.exp(-800*t))
    for dt,vol,pos in [(0,1,pan),(.375,.23,-.63),(.75,.102,.7)]:
        add(bus,s+dt,x,vol*v,pos)
# Two-bar pickup, six four-bar phrases, two bars to land on the tonic.
chords=[(41,[57,60,64,67]),(40,[55,59,62,67]),(33,[55,59,60,64]),(43,[55,59,62,64])]
song=[chords[0],chords[3]]+chords*6+[(38,[53,57,60,64]),(43,[53,59,62,67]),(36,[55,59,62,64]),(36,[55,60,64,71])]
melodies=[
 [(0,76),(.75,72),(1.5,69),(2.5,67),(3,69),(3.5,72)],
 [(.5,71),(1,67),(1.75,64),(3,67),(3.5,71)],
 [(0,72),(.75,76),(1.5,79),(2.5,76),(3.5,72)],
 [(0,71),(1,69),(1.5,67),(2.75,62),(3.5,64)]]
for b,(root,ch) in enumerate(song):
    s=2*b
    soft=b in (0,1,17,29)
    big=18<=b<=27
    # Drums and bass. Leave space under the overhead shot.
    if not soft:
        for j in range(4):
            if (b in (9,16,27,28) and j==3) or (b==2 and j==1): continue
            kick(s+j*.5,1 if j==0 else .87)
            if j%2: clap(s+j*.5,.98 if big else .84)
            hat(s+j*.5+.253,.96 if big else .74,b>=6)
            if b>=5:
                for q in [.13,.39]: hat(s+j*.5+q,rng.uniform(.18,.42))
        if b in (5,13,21,25): kick(s+1.755,.52)
        for dt,octave,d,vel in [(0,0,.34,1),(.765,12,.115,.53),(1.5,0,.23,.86),(2,0,.22,.76),(2.75,7,.114,.58),(3.5,12,.18,.72)]:
            if dt>2 and b in (16,27,28): continue
            low(s+dt*.5,root+octave,d,vel*.41)
    else:
        kick(s,.5 if b!=29 else .85)
        low(s,root,1.3,.33)
        if b==17:
            for i in range(6):clap(s+1+.125*i,.29+.092*i)
    for j,n in enumerate(ch):
        pan=[-.3,.42,-.57,.3][j]
        if soft or big or b in (6,7,12,13,14,15,28):
            pad(s,n-12 if j==0 else n,2.14,.021 if big else .025)
        for dt,d,v in ([(0,1.95,1)] if soft else [(0,.46,.93),(.75,.25,.56),(1.5,.35,.85),(2.5,.49,.84),(3.75,.12,.47)]):
            keys(s+dt*.5+j*.009,n,d,v*.102,pan)
    if b<2 or b==17:
        for j,n in enumerate(ch): pluck(s+j*.247,n+12,.12,-.45+.29*j)
    elif b<28:
        melody=melodies[(b-2)%4]
        for j,(dt,n) in enumerate(melody):
            if b<6 and j not in [0,2]:continue
            if 10<=b<=13 and j%2==1:continue
            if b in (9,16,27) and dt>=2.5: continue
            if b in (22,24) and j in [0,3]: n+=3 if n==76 else 4 if n==72 else 0
            pluck(s+dt*.5,n,.195 if big else .143,.18*(-1)**j)
            if big and j%2==0:keys(s+dt*.5+.008,n-12,.5,.097,-.17)
    else:
        for j,n in enumerate(([79,76,74,72] if b==28 else [72,79,84])):
            pluck(s+j*(.25 if b==28 else .033),n,.144,j*.2-.23)

# Motion accents and real, local CC0 foley
for s in [4,8,12,16,18,22,26,30,34,36,40,44,46,50,56,58]:
    d=1.32 if s in [4,22,36,56] else .59
    t=time(d)
    for pan in [-.78,.78]:
        up=noise(t,[750,7700],'bandpass')*(t/d)**3
        add(fx,s-d,up,.042 if d>1 else .025,pan,.08)
        t2=time(1.28)
        add(fx,s,noise(t2,[3000,10800],'bandpass')*np.exp(-4.3*t2),.026 if d>1 else .014,pan,.08)
# Close-miked foley layers. Event times match the kinematics, not a generic drum loop.
def rub(at,d,amount,band,p=0):
    t=time(d)
    amp=np.sin(pi*t/d)**.85
    friction=noise(t,band,'bandpass')
    flutter=filt(rng.normal(size=t.size),36)
    amp*=np.clip(1+.24*flutter/(np.std(flutter)+1e-7),.34,1.8)
    add(fx,at,friction*amp,amount,p)
def knock(at,f,level,pan=0):
    t=time(.23)
    tap=sum(v*np.sin(tau*f*h*t)*np.exp(-dec*t) for v,h,dec in [(1,1,27),(.58,2.21,37),(.26,4.13,52),(.22,7.39,91)])
    tap+=noise(t,[1300,9600],'bandpass')*.48*np.exp(-175*t)
    add(fx,at,tap,level,pan)
    add(fx,at+.043,tap,.09*level,-pan)
for j in range(6):
    s=4+.5*j
    rub(s+.08,.311,.044,[180,3300],.28)
    knock(s+.201,292-j*7,.17,.2)
    knock(s+.371,169,.131,-.17)
rub(8,.92,.021,[3300,11100],.12)
rub(9.57,.39,.028,[3200,9100],.08)
for j in range(18):knock(8.06+j*.058,1504,.036)
knock(9.96,757,.138)
knock(10.93,478,.16)
for start in [12,18,20]:
    for i in range(5):
        s=start+i*.4
        rub(s,.345,.046 if start==12 else .053,[570,5140],i*.17-.33)
        rub(s+.01,.35,.027,[132,760],i*.17-.33)
        knock(s+.321,737+i*24,.04)
for i in range(6):
    s=14+(i+.724)/3
    knock(s,929+i*8,.136,.16)
    knock(s+.045,553,.077,.19)
for i in range(8):
    s=22+i*.5
    rub(s+.047,.257,.035,[220,2400],.18)
    knock(s+.267,398+i*4,.141,.24)
    knock(s+.378,216+i*6,.189,.19)
for i in range(4):
    s=26.236+i*.5
    rub(s-.158,.151,.016,[320,2800],.37)
    knock(s,165+i*9,.335,-.05)
    knock(s+.024,439,.157,.04)
for s in [28.79,29.79,30.461,33.41,43.47]:
    knock(s,191,.203)
    knock(s+.022,413,.116)
for i in range(13):
    s=34+(i+.783)*3/13
    rub(s-.156,.149,.021,[310,3700],-.18)
    knock(s,208+i*4,.196,-.26)
    knock(s+.021,467,.077,.1)
t=time(.59)
run=np.minimum(np.clip(t/.126,0,1),np.clip((.59-t)/.104,0,1))
ph=tau*np.cumsum(182+822*run+22*np.sin(t*93))/sr
add(fx,37.168,(.64*np.sin(ph)+.31*np.sin(ph*2)+.28*np.sin(ph*5)+noise(t,[755,4700],'bandpass'))*run,.059,-.09)
knock(37.717,604,.172)
for i in range(5):
    rub(38+i*.4,.335,.029,[260,1870],-.22)
    knock(38.31+i*.4,95,.085)
rub(40,1.93,.033,[89,1690],.18)
knock(41.851,126,.143)
rub(42.39,.89,.013,[370,1800])
def sample(name,s,vol,d,skip=0):
    a,rate=sf.read('assets/sfx/'+name+'.mp3',always_2d=True)
    x=resample_poly(a.mean(axis=1),sr,rate)[round(skip*sr):round(sr*(skip+d))]
    add(fx,s,x/np.max(abs(x)),vol,.14,.04)
sample('door1',16.665,.224,.81)
sample('light_switch_turn_on',30.48,.46,.22,.078)
sample('fill',46.43,.146,1.39,.11)

# Decorrelated short reflections, glue and a soft peak ceiling.
for i in range(2):
    t=time(1.56)
    ir=noise(t,[330,7200],'bandpass')*np.exp(-4.1*t)*(t>.024)
    ir/=(ir@ir)**.5
    bus[:,i]+=fftconvolve(bus[:,i]+kit[:,i]*.124,ir)[:N]*.181
music=bus*(.55+.45*duck[:,None])+kit+bass*duck[:,None]
# Leave room for the work sounds and open up the music again on the tour.
mix=music*np.interp(time(60),[0,3.91,4.2,43.66,44.06,60],[.97,.97,.786,.786,1,1])[:,None]+fx*1.12
mix=filt(mix,28,'high')
mix=.91*np.tanh(mix*1.09)
mix[-sr:]*=np.linspace(1,0,sr)[:,None]**1.3
sf.write(out/'score.wav',mix,sr,subtype='PCM_24')
print('peak',np.max(abs(mix)),'rms',np.sqrt(np.mean(mix**2)))
