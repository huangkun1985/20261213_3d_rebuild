"""Wrap a stitchable surface around the baked gravity drapes; dimensions in metres."""
import numpy as np
import upholstery,tailor
from math import exp
from mathutils import Euler
def weave(name,col,scale=1,fluff=.24):
 return upholstery.fabric(name,col,fluff,scale,.63)
ivory=weave('Cloud cotton',(.84,.807,.717),1.36)
oat=weave('Washed flax',(.637,.536,.405),1.04)
sage=weave('Olive linen',(.168,.211,.137),.95)
fern=weave('Lichen',(.251,.315,.226),.94)
terracotta=weave('Sienna',(.477,.156,.080),1.1)
blush=weave('Terracotta chambray',(.471,.215,.139),.91)
cotton=weave('Ecru yarn',(.887,.804,.659),1.23)
duck=weave('Dusty blue',(.241,.365,.406),1.03)
inkcloth=weave('Bottle green',(.049,.101,.088),.89)
def shell(name,n,m,v,f,uv,material):
 o=mesh(name,v,f,material,smooth=True)
 d=o.data
 if uv is not None:
  d.uv_layers.new().data.foreach_set('uv',np.array(uv,'f')[np.array(f,dtype=int).flatten()].ravel())
 mod=o.modifiers.new('Washed curves','SUBSURF');mod.levels=2;mod.render_levels=2
 return o
def bedlinen(kid):
 wb,l=(.965,1.902) if kid else (1.48,2.018)
 start=set(bpy.data.objects)
 tag='B' if kid else 'A'
 box('Kick',chest,0,-l/2,.059,wb-.125,l-.107,.118,.011)
 box('Platform',edgetop,0,-l/2,.213,wb,l,.244,.009)
 for t in [.29,.75]:
  box('Storage',vertical,-wb/2-.003,-l*t,.211,.018,.45*l,.209,.004)
  box('Recess',black,-wb/2-.013,-l*t,.273,.005,.163,.022,.003)
  box('Grip',brass,-wb/2-.017,-l*t,.281,.012,.172,.006,.0028)
 box('Planted edging',grain,0,-l-.001,.221,wb-.008,.015,.193,.004)
 box('Bedhead',grain,0,-.044,.546,wb+.035,.088,1.091,.022)
 n=3 if kid else 5
 for j in range(n):
  px=wb*((j+.5)/n-.5)
  upholstery.pad('Vertical channel',blush if kid else fern,(px,-.119,.732),(wb/n-.002,.685,.09),.044,(pi/2,0,0),j+4,terracotta if kid else sage,.47)
 upholstery.pad('Fitted sheet',ivory,(0,-l/2-.041,.433),(wb-.019,l-.093,.242),.065,(0,0,0),3,cotton,.51)
 arr=np.load(output/('duvet'+tag+'.npy')).astype(float)
 M,N=arr.shape[0]-1,arr.shape[1]-1
 v,u=np.mgrid[0:M+1,0:N+1];u=u/N;v=v/M
 def smoothgrid(a,k):
  for j in range(k):
   b=np.pad(a,((1,1),(1,1),(0,0)),mode='edge')
   a=(4*a+b[2:,1:-1]+b[:-2,1:-1]+b[1:-1,2:]+b[1:-1,:-2])/8
  return a
 a=smoothgrid(arr,4)
 nrm=np.cross(np.gradient(a,axis=0),np.gradient(a,axis=1))
 nrm=smoothgrid(nrm,4)
 nrm/=np.maximum(1e-6,np.linalg.norm(nrm,axis=2,keepdims=True))
 # irregular quilting ridges under a washable cotton cover
 puff=.017+.0045*np.sin(u*24+7*v)+.003*np.cos(u*6-31*v)+.0022*np.sin(64*u+29*v)*np.cos(v*41)
 puff+=.018*np.exp(-((v-.125-.022*np.cos(u*7))/.096)**2)
 base=arr+puff[:,:,None]*nrm
 def layer(nm,grid,mt,row0,row1,thick,radius,lines):
  a=grid[row0:row1+1]
  H,W=a.shape[:2]
  seq=np.arange(H*W).reshape(H,W)[:-1,:-1].ravel()
  faces=np.stack((seq,seq+W,seq+W+1,seq+1),1)
  uv=np.stack((u*(wb+.318),v*(l-.18)),2)[row0:row1+1]
  ob=shell(nm,W,H,a.reshape(-1,3).tolist(),faces.tolist(),uv.reshape(-1,2),mt)
  sf=ob.modifiers.new('Loft','SOLIDIFY');sf.thickness=thick;sf.offset=-.57
  bv=ob.modifiers.new('Roll','BEVEL');bv.width=.43*thick;bv.segments=3
  edge=np.concatenate((a[0],a[1:,-1],a[-1,-2::-1],a[-2:0:-1,0]))
  wire(nm+' piping',mt,[edge],radius,True)
  for ind,mat0,r in lines:
   points=(a[ind]+nrm[row0:row1+1][ind]*(thick*.242))
   wire('Pick stitch',mat0,[points],r)
  return ob
 linen=weave('Percale',(.79,.742,.633) if not kid else (.642,.727,.687),1.23)
 layer('Duvet',base,linen,0,M,.024,.0073,[(-2,cotton,.0012)])
 turned=base+(.018+.009*np.sin(4.6*u+1.2)**2+.009*np.cos(13*v)**2)[:,:,None]*nrm
 layer('Returned face',turned,ivory,1,20,.018,.006,[(-3,oat,.0018),(-4,oat,.00093)])
 # Wool runner with hand-wound edge and long tassels
 rug=weave('Moss wool',(.111,.187,.135) if not kid else (.515,.177,.076),.81)
 blanket=smoothgrid(base,3)+nrm*(.029+.005*np.sin(u*45+v*14)+.003*np.sin(v*91+3*u))[:,:,None]
 for j in range(M+1):
  blanket[j,:,1]+=.022*np.sin(u[j]*7.4+.51)+.023*(u[j]-.5)
 blanket[:,:,0]-=.018
 layer('Folded herringbone',blanket,rug,62,91,.023,.007,[(2,oat,.0022),(4,oat,.001),(-3,cotton,.0019),(-4,cotton,.001),(-6,oat,.003)])
 tufts=[]
 for j in range((N+1)*3-3):
  i=j//3;u0=(j%3)/3
  point=blanket[91,i]*(1-u0)+blanket[91,i+1]*u0
  delta=blanket[91,i]-blanket[90,i];delta/=np.linalg.norm(delta)
  for k in range(4):
   d=delta*U(.036,.053);d[0]+=U(-.003,.003)
   root=point+np.array((.00083*(k-2),0,.005))
   tufts.append([tuple(root+t*d+np.array((.001*sin(t*6+k),0,-t*t*.009))) for t in [0,.24,.5,.72,1]])
 wire('Braided fringe',cotton if kid else sage,tufts,.00078)
 # Tailored cases. Front and rear panels joined along a four-sided cord.
 def pillow(xyz,dims,rot,phase,m,tape,kind='solid'):
  width,height,loft=dims
  rot=Euler(rot).to_matrix();center=Vector(xyz)
  vs=[];uv=[];fs=[];n=68;nx=n+1
  for side in [0,1]:
   for j in range(nx):
    b=2*j/n-1
    for i in range(nx):
     a=2*i/n-1
     lft=((1-a*a)*(1-b*b))**.48
     xx=a*width*.5*(.93+.07*b**2)+.005*sin(4*b+phase)
     zz=b*height*.5*(.912+.086*a*a)+.005*cos(8*a+phase)
     zz-=.029*exp(-((a-.25*sin(phase))*5)**2)*max(b,0)**5
     zz-=.019*(1-a*a)*max(-b,0)**3
     p=.004+loft*.5*lft*(1-.111*sin(6*b-3*a+phase))
     p+=.0033*cos(6*b+phase)+.0028*sin(4*a+phase+b)
     ripple=.0053*sin(29*b+2*a+phase)*abs(a)**7+.006*cos(23*a+5*b+phase)*abs(b)**5
     for at0 in (-.73,.41,.65):
      p-=.014*exp(-((a-at0-.07*sin(phase)-.38*(b+1))/.058)**2-((b+1)/.41)**2)*lft
     world=center+rot@Vector((xx,(1 if side else -1)*p+ripple,zz))
     world.z=max(.554+.21*max(0,world.z-.549),world.z)
     vs.append(tuple(world));uv.append(((a+1)*.22,(b+1)*.22))
     t=len(vs)-1
     if i*j:
      face=(t-nx-1,t-nx,t,t-1)
      fs.append(face if not side else face[::-1])
  ring=list(range(n))+[n+j*nx for j in range(n)]+[nx*nx-1-j for j in range(n)]+[(n-j)*nx for j in range(n)]
  for i,j in zip(ring,ring[1:]+ring[:1]):fs.append((j,i,i+nx*nx,j+nx*nx))
  ob=shell('Envelope cushion',n,n,vs,fs,uv,m)
  if kind!='solid':tailor.surface(m,kind)
  path=np.array(vs)[ring]*.5+np.array(vs)[np.array(ring)+nx*nx]*.5
  wire('Inset cord',tape,[path],.0027,True)
  return ob
 if kid:
  pillow((.015,-.312,.743),(.732,.466,.199),(-.61,.047,.069),.62,ivory,cotton)
  pillow((-.102,-.473,.714),(.388,.328,.146),(-.408,.183,-.077),1.85,inkcloth,sage,'forest')
 else:
  for i in [-1,1]:
   pillow((.358*i,-.273,.765),(.694,.494,.183),(-.48+.05*i,.036*i,.069*i),2.63*i,ivory,cotton)
   pillow((.339*i,-.421,.724),(.638,.376,.166),(-.453-.05*i,.032*i,-.058*i),1.68*i,weave('Striped flax',(.614,.561,.422),1.13),cotton,'linen')
  pillow((-.041,-.585,.705),(.583,.273,.15),(-.236,.034,.125),5.2,terracotta,blush,'clay')
 group=bpy.data.objects.new('Oak platform / '+tag,None);s.collection.objects.link(group)
 for ob in set(bpy.data.objects)-start-{group}:
  if ob.parent==None:ob.parent=group
 group.location=(1.899,-2.522,0) if kid else (1.646,-.033,0)
 if kid:group.scale.y=-1
bedlinen(kid)
