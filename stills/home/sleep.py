"""Bedrooms, 2480 x 2550 mm; east is +X, north is +Y, local coordinates."""
kid=scene_file=='child'
from math import tau
wall=textured('Milk paint','e4dbce','fff8ed',.76,1.01,438,.0007)
cream=mat('Porcelain','faf6e7',.37)
brass=mat('Burnished brass','d2a966',.274,1)
black=mat('Patinated black','342f26',.446,.87)
led=mat('Opal','fff5e7',.41)
inp['Emission Color'].default_value=(1,.612,.289,1);inp['Emission Strength'].default_value=4.85
grain=oak('Oak',(0,2),(.624,.625),'oak_veneer_01',19)
vertical=oak('Quartersawn',(1,2),(.696,.655),'oak_veneer_01',12)
edgetop=oak('Butcher block',(0,1),(.733,.814),'oak_veneer_01',7)
chest=oak('Butternut',(0,2),(.861,.794),'oak_veneer_01',11)
def apart(name,start,loc,angle=0):
 group=bpy.data.objects.new(name,None);s.collection.objects.link(group)
 for ob in set(bpy.data.objects)-start-{group}:
  if not ob.parent:ob.parent=group
 group.rotation_euler.z=angle;group.location=loc
 return group
def mask(ob):
 ob.visible_camera=False
 return ob
def baseboards(x,y,z,dx,dy):
 box('Skirting',cream,x,y,.039,dx,dy,.078,.0025)
 box('Shoe',cream,x,y,.007,dx+.011,dy+.011,.014,.0035)
box('Ceiling',wall,1.24,-1.275,2.85,2.84,2.9,.12)
hallwall=box('Hall return',wall,-.063,-1.275,1.4,.126,2.8,2.8)
if kid:mask(hallwall)
else:
 baseboards(.007,-1.275,0,.014,2.55)
 box('Camera return',wall,-.063,-3.27,1.41,.126,1.43,2.86)
 box('Camera return',wall,2.54,-3.27,1.41,.12,1.43,2.86)
if kid:
 box('Sage wall',textured('Limewash','d4d7c4','e4e5d9',.83,3,406,.00067),2.54,-1.27,1.4,.12,2.79,2.8)
 box('Bed wall',wall,1.24,-2.61,1.4,2.51,.12,2.8)
 baseboards(2.472,-1.278,0,.016,2.555)
 baseboards(1.237,-2.542,0,2.479,.016)
else:
 box('Head wall',wall,1.24,.061,1.4,2.483,.122,2.8)
 mask(box('Foot wall',wall,1.24,-2.613,1.4,2.52,.126,2.8))
 baseboards(1.237,-.008,0,2.479,.016)
# Window assembly on the front elevation in B and side elevation in A
def aperture():
 start=set(bpy.data.objects)
 wl,wr=(-1.25,1.23) if kid else (-1.04,1.51)
 for lo,hi in [(wl,-.67),(.67,wr)]:
  box('Reveal',wall,(lo+hi)*.5,.07,1.4,hi-lo,.14,2.8)
 box('Apron',wall,0,.07,.4925,1.34,.14,.985)
 box('Lintel',wall,0,.07,2.56,1.34,.14,.48)
 baseboards((wl+wr)*.5,-.007,0,wr-wl,.014)
 if (here/'windows.py').exists():
  source('windows.py')
  window(1.34,not kid)
 light('Sky at reveal',(.04,.235,1.615),(-.08,-1.8,.932),1.325,(.7,.852,1),83,1.316).visible_glossy=False
 light('South daylight',((-.49 if kid else .395),1,.682 if kid else .694),(0,0,0),.045,(1,.826,.641),12.35,typ='SUN')
 return apart('Window bay',start,(1.25,0,0) if kid else (2.48,-1.04,0),0 if kid else -pi/2)
aperture()
startgrp=set(bpy.data.objects)
exec((here.parent/'salon'/'view.py').read_text(encoding='utf-8-sig'))
apart('Behind glass',startgrp,(1.24,0,0) if kid else (2.48,-1.04,0),-.77 if kid else -pi/2+.72)
s.view_settings.exposure=-.66
if not kid:light('Return spill',(1.61,-2.468,1.848),(1.259,-.749,.402),1.451,(.792,.861,1),6.32,.941)
light('Door spill',(.04,-1.71,1.51),(1.82,-.961,1.23),1.125,(1,.867,.72),11.8,1.91)
box('Underlay',mat('Joint','614426'),1.24,-1.275,-.031,2.49,2.57,.035)
for row in range(15):
 x0=0
 for x1 in [U(.16,1.48),U(1.72,2.37),2.48]:
  board=oak('Plank',(1,0),(.414,.415),'white_oak_veneer',row+int(x0*87))
  box('Ash',board,(x0+x1)/2,-.17*row-.085,-.007,x1-x0-.0009,.16915,.014,.00093)
  x0=x1
source('bedding.py')
def oval(name,m,loc,dims,rot=(0,0,0)):
 bpy.ops.mesh.primitive_uv_sphere_add(segments=48,ring_count=32,location=loc)
 o=bpy.context.object;o.name=name;o.scale=dims;o.rotation_euler=rot;o.data.materials.append(m)
 for p in o.data.polygons:p.use_smooth=True
 return o
def power(x,y,z,side=False):
 start=set(bpy.data.objects)
 box('Switch',cream,0,0,0,.087,.011,.087,.003)
 for dx in [-.032,.032]:rod(brass,(dx,-.005,0),(dx,-.0061,0),.0022)
 for dx in [-.012,.012]:
  box('Rim',black,dx,-.006,0,.022,.002,.037,.0004)
  box('Rocker',cream,dx,-.008,0,.021,.006,.035,.002).rotation_euler.x=.13
 apart('Switchgear',start,(x,y,z),-pi/2 if side else 0)
def shelfbooks(left,y,z,n):
 colors=['5a4535','a39172','ede8d8','54593d','d7b087','aca389','a4542e','656f68','4a4440','ede3d1']
 for ii in range(n):
  t=U(.018,.032);h=U(.159,.213);c=mat('Book',colors[(ii*3+n)%10],.77)
  v=y+U(-.008,.009)
  box('Paper',cream,left+t/2,v+.057,z+h/2,t-.002,.117,h-.003,.001)
  for dx in [.001,t-.001]:box('Case',c,left+dx,v+.058,z+h/2,.002,.123,h,.0007)
  box('Binding',c,left+t/2,v-.002,z+h/2,t,.006,h,.0023)
  for h0 in [.226,.677,.725]:box('Foil',brass,left+t/2,v-.00523,z+h*h0,t*.71,.0004,.0016)
  left+=t+.001
def plant(x,y,z,sc):
 start=set(bpy.data.objects)
 lathe('Stoneware',textured('Raku','b19b78','f7eddb',.43,18,481,.00038),0,0,0,[(0,0),(.064,0),(.071,.006),(.087,.105),(.086,.136),(.079,.138),(.076,.131),(.074,.116),(0,.115)])
 lathe('Soil',black,0,0,.117,[(0,0),(.076,0),(.075,.002),(0,.002)])
 for j in range(25):
  t=2.4*j;k=U(.09,.206);h=U(.229,.394)-.41*k
  path=[];vv=[];ff=[]
  for i in range(19):
   u=i/18;r=k*(.1+.96*(u**1.64));a=r*cos(t);b=r*sin(t);c=.112+h*u-.41*k*u**4
   path.append((a,b,c))
   w0=.031*max(.003,sin(max(0,u-.21)*pi/.79))**.71
   for l in range(-2,3):
    d=l*.5*w0
    vv.append((a-sin(t)*d,b+cos(t)*d,c+abs(d)*.37+d*.23*sin(j)))
    z0=len(vv)-1
    if i>0 and l>-2:ff.append((z0-6,z0-1,z0,z0-5))
  wire('Stem',sage,[path],.0012)
  mesh('Leaf',vv,ff,leafcolors[j%3],smooth=True)
 ob=apart('Planter',start,(x,y,z));ob.scale=(sc,)*3
leafcolors=[textured('Chlorophyll',a,b,.488,36,579,.00021) for a,b in [('1d311b','536334'),('233725','7d8747'),('4a642e','a6a54e')]]
if (here/('nursery.py' if kid else 'suite.py')).exists():source('nursery.py' if kid else 'suite.py')
if kid:frame((-1.308,-1.848,1.132),(1.869,-1.184,1.132),21.63,-.042,5.6,2.83)
else:frame((.811,-3.732,1.068),(1.468,-.06,1.068),19.68,-.041,4.6,2.59)

