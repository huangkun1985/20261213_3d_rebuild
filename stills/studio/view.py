"""Compressed street elevation opposite the flat. Dimensions and detail are inferred."""
def neighbourhood():
 rng=random.Random(381);rand=rng.random
 elements={}
 def piece(slot,x,y,z,w,d,h):
  vs,fs=elements.setdefault(slot,([],[]));j=len(vs)
  for ax,ay,az in q:vs.append((x+w*ax/2,y+d*ay/2,z+h*az/2))
  for face in idx:fs.append(tuple(i+j for i in face))
 # Layers of curtain walls, tenement stock and service yards.
 palette=[(.84,.80,.69),(.51,.71,.74),(.89,.85,.77),(.60,.65,.68),(.26,.315,.34),
 (.095,.145,.185),(.16,.245,.29),(.235,.355,.39),(.29,.42,.43),(.49,.57,.585),
 (.665,.66,.57),(.765,.756,.668),(.155,.177,.185),(.37,.41,.39),(.46,.62,.59),
 (.655,.727,.745),(.58,.44,.345),(.382,.462,.576),(.22,.34,.454),(.49,.57,.62)]
 for wallnum,(x0,y0,count,col,story) in enumerate([(-11.035,15.3,3,2,2.89),(1.25,21.4,3,1,3.04),(-12.4,33.5,8,15,3.18)]):
  for bay in range(count):
   x=x0+3.73*bay
   y=y0-(bay%2)*.55
   piece(col,x,y+.86,1,3.73,1.69,32)
   for f in range(-4,6):
    z=f*story+wallnum*.67-.75
    if wallnum==0 and f>2:continue
    piece(4,x,y-.15,z-.64,3.76,.44,.16)
    piece(col,x,y-.165,z-.76,3.76,.5,.172)
    piece(11,x,y-.106,z-.58,3.76,.425,.055)
    # Multiple paint bands, ceramic tiles
    for j in range(8):
     piece(3,x,y-.003,z-.86-.129*j,3.71,.012,.009)
    ww=2.81 if wallnum!=1 else 2.576;dx=ww/4
    piece(12,x,y-.034,z+.37,ww+.08,.087,1.784)
    piece(4,x,y-.082,z+1.284,ww+.22,.15,.057)
    for i in range(4):
     u=x+(i-1.5)*dx
     tone=rng.choice([5,5,6,7,8,9,13,12,18,19])
     piece(tone,u,y-.088,z+.37,dx-.034,.037,1.69)
     piece(3 if wallnum==0 else 11,u-dx*.5,y-.128,z+.37,.042,.065,1.77)
     piece(3,u,y-.121,z+.775,dx,.062,.049)
     if rand()<.26:
      for k in range(5):piece(3,u,y-.147,z-.425+.109*k,dx,.016,.018)
     if rand()<.33:
      piece(rng.choice([6,9,10,13]),u-.17,y-.111,z+.17,.224,.014,1.126)
     if rand()<.18:
      piece(11,u,y-.277,z+.051,dx,.037,.047)
      piece(9,u,y-.279,z+.391,dx-.02,.027,.634)
      piece(3,u-dx*.49,y-.263,z+.376,.026,.04,.714)
    for t in [-1.728,-1.602]:
     piece(4,x+t,y-.095,z,.128,.12,story)
     piece(11,x+t+.021,y-.177,z,.08,.082,story)
     for k in range(3):piece(3,x+t+.018,y-.2,z+k*.97,.116,.088,.046)
    if rand()<.88:
     a=x+rng.choice([-.99,.96])
     piece(4,a,y-.378,z-.36,.845,.73,.056)
     piece(11,a,y-.448,z-.058,.766,.431,.554)
     piece(3,a-.072,y-.679,z-.056,.498,.045,.478)
     for k in range(21):piece(10,a-.07,y-.715,z-.265+k*.021,.478,.048,.009)
     for k in [-1,1]:piece(3,a+.30*k,y-.321,z-.48,.036,.66,.089)
     piece(9,a+.28,y-.672,z+.113,.101,.03,.051)
    if rand()<.38:
     for i in range(2):
      piece(12,x+.28,y-.61,z-.076+i*.112,2.214,.029,.02)
      piece(4,x-.765+i*2.04,y-.34,z-.07,.023,.55,.023)
     if rand()<.65:
      for j in range(rng.randint(1,4)):
       dz=rand()*.482+.406
       piece(rng.choice([2,6,14,16,17,18]),x-.472+j*.416,y-.647,z+.03-dz/2,.362,.047,dz)
   if wallnum==0:
    piece(0,x,y+.975,8.44,3.72,2,1.735)
 for slot,(vs,fs) in elements.items():
  col=palette[slot];cold=[col[k]*[.82,.922,1.01][k]+[.107,.142,.19][k] for k in range(3)]
  m=mat('Kowloon | daylight',cold,.74)
  value=ramp(noise(.95),tuple(a*.73 for a in cold),tuple(a*1.13 for a in cold))
  link(value,inp['Emission Color']);inp['Emission Strength'].default_value=4.2
  ob=mesh('Across the street',vs,fs,m)
  ob.visible_diffuse=False;ob.visible_shadow=False;ob.visible_glossy=True
  m.cycles.emission_sampling='NONE'
neighbourhood()
