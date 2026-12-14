# Vessel, botanical and cabinetry studies
chalk=textured('Slip glaze','928775','e4dcce',.34,94,625,.0005)
ink=textured('Oiled walnut','36251b','775139',.4,47,245,.00058)
twig=textured('Bark','413721','766242',.75,45,335,.0011)
bud=textured('Young stem','505126','949040',.54,57,210,.0004)
def leafmat(a,b):
 m=mat('Sun leaves',a,.41)
 inp['IOR'].default_value=1.38
 col=ramp(noise(41,4),a,b)
 link(col,inp[0]);bump(noise(255),.00042)
 t=node('BsdfTranslucent');link(col,t.inputs[0])
 m0=node('MixShader');m0.inputs[0].default_value=.34;link(bs.outputs[0],m0.inputs[1]);link(t.outputs[0],m0.inputs[2]);link(m0.outputs[0],nt.nodes['Material Output'].inputs[0])
 return m
leaves=[leafmat(a,b)for a,b in [('273322','55623c'),('293414','67723b'),('42501c','8e9e45'),('455332','758341'),('65722b','a9ae45')]]
def sapling(center,h,count):
 branches=[];midribs=[];petioles=[]
 parts=[([],[])for k in leaves]
 def shoot(root,axis,l,depth,weight):
  pts=[];p=Vector(root)
  t=Vector(axis).normalized()
  for i in range(11):
   pts.append((*p,weight*(1-.063*i)))
   t=(t+Vector((U(-.21,.21),U(-.21,.21),U(-.10,.19)))).normalized()
   p+=t*l/10
  branches.append(pts)
  return pts
 def leaf(base,ang,tilt,k):
  length=U(.062,.123)*k
  width=length*U(.143,.254)
  t=Vector((cos(ang),sin(ang),tilt)).normalized()
  cross=Vector((-sin(ang),cos(ang),U(-.82,.82))).normalized()
  anchor=Vector(base);p=anchor+t*.013*k
  petioles.append([anchor,p])
  droop=U(.24,.78)
  vs,fs=parts[R.choices([0,1,2,3,4],[3,5,3,3,1])[0]]
  offset=len(vs);mid=[]
  for j in range(11):
   a=j/10
   v=p+length*(t*a+cross*(.053*sin(a*pi))+Vector((0,0,.082*sin(a*pi)-droop*a*a*.6)))
   mid.append((v.x,v.y,v.z+.0002,1-.077*j))
   w=width*max(.002,sin((a**.84)*pi))**.77
   for i in range(5):
    b=i/2-1
    vs.append(tuple(v+cross*w*b+Vector((0,0,w*(.23*abs(b)-.094*b*b+.061*cos(a*16)*b)))))
    z=offset+j*5+i
    if i*j:fs.append((z-6,z-1,z,z-5))
  midribs.append(mid)
 main=shoot(center,(.065,-.036,1),h,0,.012*h)
 for j in range(count):
  a=j*2.4;level=4+(j*7%8) if j%8!=1 else 9
  level=min(level,10)
  v=main[level][:3]
  ax=Vector((cos(a),sin(a),U(.3,1.4)));ax.y*=.53
  if v[0]<.295:ax.x=abs(ax.x)
  side=shoot(v,ax,U(.19,.42)*h*(.71 if level>8 else 1),1,.0042*h)
  for i in [4,7,10]:
   angle=a+U(-1.67,1.67)
   v=side[i][:3];tx=cos(angle)
   if v[0]<.22:tx=abs(tx)
   ty=sin(angle)*.62
   if v[1]>-.24:ty=-abs(ty)
   stem=shoot(v,(tx,ty,U(.07,1.35)),U(.092,.205)*h,2,.00175*h)
   for k in [2,4,6,7,8,10]:
    leaf(stem[k][:3],angle+k*2.4,U(-.49,1.09),min(1,h*1.45))
 wire('Ficus | branches',twig,branches,1);wire('Petiole',bud,petioles,.00077);wire('Midrib',bud,midribs,.00035)
 for i,(vs,fs) in enumerate(parts):
  if vs:mesh('Ficus | leaf',vs,fs,leaves[i],smooth=True)
lathe('Salt glaze planter',chalk,.413,-.461,0,[(0,.006),(.098,.006),(.108,.017),(.128,.23),(.129,.26),(.127,.266),(.122,.267),(.118,.257),(.116,.24),(0,.24)])
lathe('Soil',carbon,.413,-.461,.241,[(0,0),(.118,0),(.115,.001),(0,.001)])
sapling((.413,-.461,.241),1.158,17)
# Wall mounted cabinet, natural oak with an aged brass shadow line
box('Backing',wood,2.367,-.786,1.209,.025,.987,1.761,.002)
for i in range(3):
 a=oak('Veneer',(1,2),(.59,.46),'oak_veneer_01',i+6)
 box('Book matched oak',a,2.342,-.313-.159-i*.320,1.217,.025,.319,1.742,.002)
box('Carcass',horizontal,2.214,-.8,.38,.307,.968,.241,.007)
box('Slide',carbon,2.058,-.8,.367,.012,.956,.192,.002)
for j in range(2):
 box('Door',wood,2.049,-.562-.477*j,.371,.013,.472,.202,.003)
 for i in range(24):box('Reed',wood,2.039,-.3315-.477*j-i*.020,.371,.016,.0178,.193,.006)
 box('Pull',metal,2.034,-.773-.055*j,.419,.014,.029,.012,.002)
box('Oak top',horizontal,2.20,-.8,.502,.327,.976,.019,.004)
# TV, black glass and nearly invisible line of the mounting frame
box('Mount',seal,2.315,-.80,1.111,.038,.578,.308,.009)
box('OLED copper bezel',dark,2.28,-.8,1.11,.039,.95,.553,.005)
panel=mat('Display | smoked glass','0e1012',.105,.28)
inp['Coat Weight'].default_value=.285;inp['Coat Roughness'].default_value=.056
inp['Specular IOR Level'].default_value=.34
box('Display',panel,2.258,-.8,1.111,.006,.937,.533,.0021)
box('IR sensor',seal,2.265,-.8,.831,.018,.036,.008,.002)
box('Soundbar',dark,2.153,-.802,.544,.082,.491,.064,.018)
for i in range(108):
 box('Acoustic grille',seal,2.1119,-.580-.00416*i,.544,.002,.002,.044,.0006)
lathe('Vessel',chalk,2.164,-.454,.5115,[(0,0),(.043,0),(.05,.006),(.065,.053),(.062,.092),(.046,.123),(.021,.151),(.019,.181),(.016,.183),(.015,.182),(.014,.156),(0,.126)])
sapling((2.164,-.454,.672),.213,3)
for j,co in enumerate(['846051','e9e2d3']):
 book=mat('Linen cover',co,.75);z=.5115+.027*j;y=-1.134+.01*j
 box('Signatures',cream,2.155,y,z+.013,.146,.207,.024,.002)
 box('Spine',book,2.079,y,z+.013,.008,.208,.026,.003)
 for dz in [.001,.026]:box('Binding',book,2.149,y,z+dz,.148,.21,.002,.0008)
# Paired relief prints with a natural, deckled paper ground
colours=[textured('Pigment',l,h,.84,11,360,.00062) for l,h in [('963f24','c86d40'),('2b392b','415140'),('c6aa85','ecd9ba'),('564738','775c45'),('aca079','d6c39d'),('ebe3cd','f5ecd9')]]
def art(y,k):
 z=1.514
 box('Print mount',trim,.018,y,z,.034,.588,.827,.0007)
 for i in [-1,1]:
  box('Frame',ink,.024,y+.296*i,z,.044,.014,.846,.0015)
  box('Frame',ink,.024,y,z+.416*i,.044,.584,.014,.0015)
 box('Cotton rag',colours[5],.036,y,z,.001,.497,.733,.0008)
 def shape(a,b,w,h,col,phase,index,degree):
  m=colours[col];vs=[]
  for i in range(260):
   angle=i*2*pi/260
   u=sin(angle);v=cos(angle)
   t=1+.061*sin(3*angle+phase)+.03*sin(5*angle+phase)+U(-.004,.004)
   dy=w*u*t;dz=h*v*t
   vs.append((.0366+.00023*index,y+a+dy*cos(degree)-dz*sin(degree),z+b+dz*cos(degree)+dy*sin(degree)))
  mesh('Gouache',vs,[tuple(reversed(range(len(vs))))],m)
 if k==0:
  shape(.041,.069,.153,.227,2,1,1,.12)
  shape(-.024,-.115,.189,.134,0,2,2,.29)
  shape(.042,-.166,.149,.069,1,3,3,-.22)
  shape(-.115,.207,.066,.067,3,0,4,0)
 else:
  shape(-.078,-.066,.11,.242,4,2,1,.05)
  shape(.067,.065,.122,.185,1,1,2,-.32)
  shape(.057,-.129,.149,.086,2,2,3,-.28)
  shape(-.076,.23,.072,.074,0,3,4,0)
 museum=mat('Museum glass','fffefe',.42)
 mix=node('MixShader');mix.inputs[0].default_value=.016
 tr=node('BsdfTransparent');link(tr.outputs[0],mix.inputs[1]);link(bs.outputs[0],mix.inputs[2]);link(mix.outputs[0],nt.nodes['Material Output'].inputs[0])
 gl=box('Museum glass',museum,.039,y,z,.001,.574,.817);gl.visible_shadow=False
art(-1.211,0);art(-1.92,1)

# Standard lamp
def lamp(x,y):
 lathe('Cast base',ink,x,y,0,[(0,.001),(.129,.001),(.138,.011),(.133,.033),(.117,.04),(.018,.04),(0,.051)])
 rod(metal,(x,y,.04),(x,y,1.446),.0095)
 lathe('Stem',ink,x,y,.042,[(0,.001),(.024,.001),(.028,.119),(.018,.691),(.013,.728),(0,.728)])
 lathe('Ferrule',metal,x,y,1.286,[(0,0),(.016,0),(.017,.02),(.022,.021),(.022,.062),(0,.062)])
 lathe('Porcelain bulb',trim,x,y,1.334,[(0,.012),(.023,.012),(.032,.034),(.034,.061),(.029,.073),(.016,.083),(0,.086)])
 linen=mat('Folded shade','f0e5d1',.78)
 mix=node('MixShader');mix.inputs[0].default_value=.37
 tl=node('BsdfTranslucent');tl.inputs[0].default_value=(.81,.74,.59,1)
 link(bs.outputs[0],mix.inputs[1]);link(tl.outputs[0],mix.inputs[2]);link(mix.outputs[0],nt.nodes['Material Output'].inputs[0])
 vs=[];fs=[]
 for j in [0,1]:
  for i in range(100):
   a=i*pi/50;r=.186+.006*(-1)**i-.074*j
   vs.append((r*cos(a),r*sin(a),j*.227))
   if j:fs.append((i,(i+1)%100,100+(i+1)%100,100+i))
 mesh('Pleats',vs,fs,linen,(x,y,1.237))
 for i in [0,1]:
  z=1.237+i*.227
  ring=.19-.074*i
  lathe('Bound piping',edge,x,y,z,[(ring-.004,-.003),(ring,-.002),(ring,.002),(ring-.004,.003)],100)
 rod(metal,(x+.048,y,1.404),(x+.048,y,1.139),.0007)
 rod(metal,(x+.048,y,1.14),(x+.048,y,1.112),.004)
lamp(.192,-3.078)

