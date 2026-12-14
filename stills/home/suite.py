"""Warm oak gallery head, floating bedside joinery, twin opal reading lights."""
# bed wall 
box('Shadow groove',chest,1.324,-.011,.691,2.262,.023,1.38,.002)
for i in range(68):
 box('Pencil flute',grain,.215+i*.0332,-.027,.694,.027,.022,1.374,.0075)
box('Cap',edgetop,1.328,-.054,1.39,2.268,.098,.024,.006)
box('Bronze trim',brass,1.328,-.094,1.376,2.26,.005,.005,.001)
box('Recess',chest,1.32,-.054,1.405,2.247,.054,.008,.003)
box('Light pipe',led,1.33,-.056,1.41,2.19,.009,.005,.0015)
light('Headboard wash',(1.33,-.066,1.427),(1.33,.04,1.76),2.146,(1,.541,.232),2.97,.022).visible_glossy=False
for x in [1.027,2.247]:
 def cap(name,material,r,y,z,l):
  o=lathe(name,material,x,y,z,[(0,0),(r-.001,0),(r,.001),(r,l-.001),(r-.001,l),(0,l)],72);o.rotation_euler.x=pi/2;return o
 cap('Rose',black,.071,-.034,1.201,.012)
 cap('Base',brass,.067,-.045,1.201,.015)
 cap('Knuckle',brass,.017,-.06,1.201,.032)
 cap('Tube',brass,.008,-.087,1.201,.136)
 cap('Rib',black,.012,-.174,1.201,.008)
 rod(brass,(x,-.219,1.19),(x,-.219,1.246),.009)
 lathe('Socket',brass,x,-.219,1.236,[(0,0),(.014,.002),(.034,.023),(.049,.028),(.049,.034),(.047,.038),(.017,.041),(0,.041)])
 oval('Hand blown opal',led,(x,-.219,1.188),(.077,.077,.078))
 lt=light('Opal pool',(x,-.219,1.189),(0,0,0),.085,(1,.54,.229),3.9,typ='POINT')
 lt.data.shadow_soft_size=.079
 bpy.data.objects.get('Hand blown opal'+('' if x<2 else '.001')).visible_shadow=False
power(.737,-.043,.849)
power(1.06,-.042,1.095)
# Framed illustration. Flat cut pigments in the mist of the hills.
panel=textured('Paper','d4bea1','ffedd0',.89,19,760,.00039)
graphite=mat('Ink','5b4d39',.8)
def panorama(cx,elevation):
 start=set(bpy.data.objects)
 box('Mount',cream,0,-.017,0,1.005,.034,.647,.004)
 for i in [-1,1]:
  box('Mitre',chest,.507*i,-.022,0,.014,.043,.664,.0015)
  box('Rail',chest,0,-.022,.325*i,1.006,.043,.014,.0015)
 box('Picture',panel,0,-.035,0,.852,.002,.495)
 sun=textured('Iron oxide','a9472e','ce7746',.81,24,370,.0002)
 mesh('Sun disc',[(.192+.081*cos(j*tau/90),-.0367,.077+.081*sin(j*tau/90)) for j in range(90)],[tuple(range(90))],sun)
 for n,(l,h) in enumerate([('b69e7c','d9c596'),('a09573','aea580'),('69735b','9f9b72'),('324738','576145'),('283934','425543')]):
  col=textured('Torn paper',l,h,.78,21,461,.00021)
  y=-.0369-.00036*n
  pts=[(-.426,y,-.247),(.426,y,-.247)]
  for j in range(381):
   t=j/380
   z=.02-.041*n+cos(t*5+2*n)*.064+.029*sin(11*t+n*3.44)+.009*sin(34*t+n)+.003*sin(91*t+n)+U(-.002,.002)
   pts.append((.426-.852*t,y,z))
  mesh('Ridge',pts,[list(range(len(pts)))],col)
 for j in range(5):
  x=U(-.215,-.057);z=U(.11,.173)
  wire('Ink',graphite,[[(x-.01,-.038,z+.003),(x-.003,-.038,z+.002),(x,-.038,z),(x+.005,-.038,z+.004),(x+.011,-.038,z+.006)]],.0009)
 glazing=mat('Framing glass','fefcf6',.055)
 fres=node('MixShader');fres.inputs[0].default_value=.026
 tr=node('BsdfTransparent')
 link(tr.outputs[0],fres.inputs[1]);link(bs.outputs[0],fres.inputs[2]);link(fres.outputs[0],nt.nodes['Material Output'].inputs[0])
 box('Glazed',glazing,0,-.04,0,1.0,.001,.633).visible_shadow=False
 apart('Harbour light',start,(cx,0,elevation))
panorama(1.59,1.865)
# Floating bedside table
box('Shelf',edgetop,.545,-.238,.499,.531,.39,.039,.011)
box('Shadow',chest,.545,-.224,.395,.507,.354,.171,.006)
box('Flank',vertical,.291,-.216,.407,.018,.362,.182,.004)
box('Flank',vertical,.799,-.216,.407,.018,.362,.182,.004)
box('Front',grain,.546,-.416,.403,.482,.022,.151,.004)
rod(brass,(.502,-.446,.411),(.588,-.446,.411),.005)
for x in [.506,.584]:rod(brass,(x,-.424,.411),(x,-.445,.411),.0045)
plant(.409,-.189,.519,.958)
for i,m in enumerate([inkcloth,ivory]):
 box('Novel',m,.668,-.238,.533+.028*i,.172,.207,.028,.003)
 box('Text block',panel,.668,-.243,.533+.028*i,.168,.204,.021,.002)
x=.648;y=-.25;z=.645
def disc(m,p0,p1,r):
 ob=lathe('Dial',m,*p0,[(0,0),(r*.97,0),(r,.002),(r,p0[1]-p1[1]),(0,p0[1]-p1[1])],96);ob.rotation_euler.x=pi/2
disc(chest,(x,y+.029,z),(x,y-.022,z),.073)
disc(brass,(x,y-.022,z),(x,y-.027,z),.068)
disc(cream,(x,y-.027,z),(x,y-.029,z),.064)
for j in range(60):
 a=j*pi/30
 rod(graphite,(x+.059*sin(a),y-.029,z+.059*cos(a)),(x+(.052 if j%5==0 else .056)*sin(a),y-.029,z+(.052 if j%5==0 else .056)*cos(a)),.001 if j%5==0 else .00045)
for a,l in [(5.47,.032),(1.26,.045)]:
 rod(black,(x,y-.031,z),(x+l*sin(a),y-.031,z+l*cos(a)),.00173)
rod(brass,(x,y-.031,z),(x,y-.034,z),.0032)
# Shallow two-door built-in between return and foot, narrow to clear the approach
box('Armoire',grain,.144,-1.508,1.214,.287,.561,2.365,.009)
for i in [-1,1]:
 yy=-1.508+.137*i
 box('Lacquer',wall,.302,yy,1.222,.023,.27,2.311,.0045)
 for z in [.897,1.158]:rod(brass,(.313,-1.508+.034*i,z),(.345,-1.508+.034*i,z),.0046)
 rod(brass,(.347,-1.508+.034*i,.868),(.347,-1.508+.034*i,1.185),.007)
for j in [-1,1]:box('Lipping',chest,.291,-1.508+.276*j,1.217,.024,.008,2.343,.0015)
# Flat woven bedside runner
box('Runner',oat,.594,-1.371,.005,.488,1.685,.01,.004)
for x0 in [.381,.398,.408,.782,.792,.807]:
 box('Warp',sage,x0,-1.371,.0102,.005,1.682,.00053,.0002)
lines=[]
for j in range(342):
 xx=.354+.001395*j
 lines.append([(xx,-2.21,.006),(xx+U(-.006,.006),-2.224,.0025),(xx+U(-.009,.009),-2.24+U(-.012,.006),.001)])
wire('Runner warp',oat,lines,.00074)

