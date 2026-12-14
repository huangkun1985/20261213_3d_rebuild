"""Drop the woven blanket, then compress each filled two-panel case under gravity.
Frozen rest geometry retains the simulation vertex order and tailoring coordinates."""
import bpy,bmesh,sys,math,time,numpy as np
from pathlib import Path
from math import sin,cos,pi,exp
from mathutils import Vector,Euler
P=Path(__file__).resolve().parent
sys.path.insert(0,str(P))
import upholstery
arg=sys.argv[sys.argv.index('--')+1:]
tag=arg[0];out=P.parents[1]/'output/linen'/tag
out.mkdir(exist_ok=True,parents=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
s=bpy.context.scene
s.render.fps=30
s.frame_end=160
scale=3.0
s.gravity[2]=-9.81*scale
start=time.monotonic()
def log(*a):print(round(time.monotonic()-start,2),*a,flush=True)
def collide(ob,fast=False):
 if fast:
  mod=ob.modifiers.new('Simplify collider','DECIMATE');mod.ratio=.16
 ob.modifiers.new('Contact','COLLISION')
 ob.collision.thickness_outer=.00125*scale
 ob.collision.thickness_inner=.002*scale
 ob.collision.cloth_friction=38. if ob.name!='throw' else 52.
def geometry(n,v,f):
 m=bpy.data.meshes.new(n);m.from_pydata((np.array(v)*scale).tolist(),[],f);m.update()
 ob=bpy.data.objects.new(n,m);s.collection.objects.link(ob)
 return ob
def pillow(w,h,t,angles,loc,n,ph):
 v=[];faces=[];uv=[];rim=[]
 E=Euler(angles).to_matrix()
 for k,sign in enumerate((1,-1)):
  for j in range(n+1):
   for i in range(n+1):
    a,b=i*2/n-1,j*2/n-1
    mult=((1-a*a)*(1-b*b))**.54
    p=sign*(.0032+t*.5*mult)
    p+=.003*sin(7*a+ph+1.3*b)+.003*sin(5*b+ph-3.2*a)
    y=a*w*.5*(.944+.039*b*b)+.0025*cos(b*5+1.1*ph)
    z=b*h*.5*(.936+.051*a*a)+.004*sin(3.6*a+ph)
    if ph==4.9:
     z-=.008*max(-b,0)**2*(1-a*a)
     y*=1-.055*(abs(a*b)**5)
     z*=1-.031*(abs(a*b)**4)
    if ph==1.1:
     z-=.035*max(-b,0)**2*(1-a*a)
     p+=.006*sin(8*a+ph)*b**3
    z-=(.012 if ph==4.9 else .048 if ph==1.1 else .026)*exp(-((a-.29*sin(ph*3))*5.9)**2)*max(b,0)**7
    p+=.0045*(sin(23*a+ph+6*b)*abs(b)**6+cos(31*b+ph-7*a)*abs(a)**6)
    v.append(tuple(E@Vector((p,y,z))+Vector(loc)))
    uv.append(((a+1)*.5,(b+1)*.5))
    a0=len(v)-1
    if i*j:
     face=(a0-n-2,a0-n-1,a0,a0-1)
     faces.append(face if k==0 else tuple(reversed(face)))
 m=(n+1)**2
 rim=list(range(n))+[n+j*(n+1) for j in range(n)]+[m-1-j for j in range(n)]+[(n-j)*(n+1) for j in range(n)]
 for i,j in zip(rim,rim[1:]+rim[:1]):faces.append((j,i,i+m,j+m))
 return v,faces,uv,rim,n,n
def blanket(n,m):
 v=[];uv=[];f=[]
 for j in range(m+1):
  t=j/m
  for i in range(n+1):
   u=i/n
   # Bias-drape over the left corner. Seed accordion folds on the flat pattern.
   a=t*1.245+.045*sin(8*u+1.5)+.10*(u-.55)
   y=-2.739+.763*u+.079*t+.021*sin(10*t+2*u)
   phase=2*pi*(5.21*u+.28*t)+.65*sin(14*u-4*t)
   fold=.029*sin(phase)+.014*cos(phase*1.62+2.35*t)+.008*sin(11*t+12*u)
   z0=.747-.144*max(0,min(1,(u-.39)*3.1))
   if a<.584:
    x=.962+fold
    z=z0-.117+a-.584
   elif a<.768:
    phi=(a-.584)/.184*(pi/2)
    x=.845+(.117+fold)*cos(phi)
    z=z0-.117+(.117+fold)*sin(phi)
   else:
    x=.845-(a-.768)
    z=z0+fold+.083*sin((a-.768)*3.1)
   z+=.126
   v.append((x,y,z));uv.append((u,t))
   k=len(v)-1
   if i*j:f.append((k-n-2,k-n-1,k,k-1))
 return v,f,uv,list(range(n+1)),n,m
def save(nm,arr,f,uv,rim,n,m):
 np.savez_compressed(out/(nm+'.npz'),v=arr,f=f,uv=uv,rim=rim,n=n,m=m)
def simulate(nm,pattern,ticks,pressure):
 v,f,uv,rim,n,m=pattern
 s.frame_set(1)
 o=geometry(nm,v,f)
 press=None
 if nm=='throw':
  # Rounded proxy for the lower face of the stripe pillow during compression.
  bpy.ops.mesh.primitive_cube_add(size=2,location=(.567*scale,-1.975*scale,1.23*scale))
  press=bpy.context.object
  press.name='Bolster preload'
  press.scale=(.127*scale,.239*scale,.133*scale)
  bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
  bev=press.modifiers.new('Rounded contact rim','BEVEL')
  bev.width=.057*scale;bev.segments=6
  collide(press)
  for k,z0 in [(1,1.23),(60,.889),(88,.677),(107,.6),(123,.577),(146,.577)]:
   press.location.z=z0*scale
   press.keyframe_insert('location',frame=k)
 cl=o.modifiers.new('Gravity settle','CLOTH')
 settings=cl.settings
 settings.quality=8;settings.time_scale=.78
 settings.mass=.033 if pressure else .018
 settings.air_damping=3.25 if pressure else 1.57
 settings.tension_stiffness=55 if pressure else 46
 settings.compression_stiffness=45
 settings.shear_stiffness=21
 settings.bending_stiffness=.148 if pressure else .017
 settings.bending_damping=.48
 if pressure:settings.shrink_min=-.014
 settings.tension_damping=7;settings.shear_damping=7;settings.compression_damping=7
 if pressure:
  settings.use_pressure=True
  settings.uniform_pressure_force=pressure
  settings.pressure_factor=4.0
  settings.use_internal_springs=True
  settings.internal_tension_stiffness=1.68
  settings.internal_compression_stiffness=3.52
 cc=cl.collision_settings
 cc.collision_quality=4
 cc.distance_min=.00135*scale
 cc.use_self_collision=True
 cc.self_distance_min=.0024*scale
 cc.self_friction=9.
 cc.self_impulse_clamp=5.
 cl.point_cache.frame_start=1;cl.point_cache.frame_end=ticks
 last=np.array(v)
 log('START',nm,len(v),'vertices',ticks,'steps')
 for frame in range(1,ticks+1):
  s.frame_set(frame)
  dg=bpy.context.evaluated_depsgraph_get()
  evalob=o.evaluated_get(dg)
  vals=np.empty(3*len(v),dtype=np.float32)
  evalob.data.vertices.foreach_get('co',vals)
  arr=vals.reshape(-1,3)/scale
  if frame%10==0 or frame in (1,ticks):
   log(nm,frame,'range',arr.min(0).round(3),arr.max(0).round(3),'mean',arr.mean(0).round(3),'step mm',(np.linalg.norm(arr-last,axis=1).mean()*1000).round(3))
  if not np.isfinite(arr).all() or abs(arr).max()>6:raise ValueError('unstable')
  last=arr
 if press:bpy.data.objects.remove(press,do_unlink=True)
 save(nm,arr,f,uv,rim,n,m)
 bpy.data.objects.remove(o,do_unlink=True)
 s.frame_set(1)
 return arr,f
upholstery.build()
for ob in list(s.objects):
 if ob.type!='MESH' or 'Plinth' in ob.name:
  bpy.data.objects.remove(ob,do_unlink=True);continue
 ob.scale=(scale,)*3
 collide(ob,True)
bpy.ops.mesh.primitive_cube_add(size=2,location=(0,-5,-.15))
floor=bpy.context.object;floor.scale=(6,6,.187)
collide(floor)
for nm,maker,frames,p in [
 ('throw',lambda:blanket(88,142),146,0),
 ('linen',lambda:pillow(.46,.455,.19,(.078,-.294,-.058),(.512,-1.965,.775),39,1.1),110,3.27),
 ('forest',lambda:pillow(.458,.464,.191,(-.26,-.285,-.218),(.519,-1.069,.782),38,2.3),82,3.14),
 ('clay',lambda:pillow(.419,.307,.149,(-.024,-.18,-.212),(.671,-1.389,.934),38,4.9),138,2.94)]:
 if 'pair' in arg and nm not in ('forest','clay'):continue
 if 'drape' in arg and nm!='throw':continue
 if 'single' in arg and nm not in ('throw','linen'):continue
 if (out/(nm+'.npz')).exists():
  d=np.load(out/(nm+'.npz'));v,f=d['v'],d['f'].tolist()
 else:
  v,f=simulate(nm,maker(),frames,p)
 collide(geometry(nm,v,f))
log('Complete')
