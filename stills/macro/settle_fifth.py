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
tag=arg[0];out=P.parents[1]/'output/macro'/tag
out.mkdir(exist_ok=True,parents=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
s=bpy.context.scene
s.render.fps=30
s.frame_end=140
scale=3.0
s.gravity[2]=-9.81*scale
start=time.monotonic()
def log(*a):print(round(time.monotonic()-start,2),*a,flush=True)
def collide(ob,fast=False):
 if fast:
  mod=ob.modifiers.new('Simplify collider','DECIMATE');mod.ratio=.078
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
    if ph==1.1:
     z-=.044*max(-b,0)**2*(1-a*a)
     p+=.006*sin(8*a+ph)*b**3
    z-=.031*exp(-((a-.19)*4.8)**2)*max(b,0)**8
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
   wave=sin(2*pi*(3.58*u+.41*t)+.4*sin(t*11+u*4))
   wave2=cos(2*pi*(5.09*u-.47*t)+1.06*sin(5*t+.8*u))
   amp=.035*wave+.023*wave2+.009*sin(39*u+14*t)
   a=t*1.33+.195*(u-.5)+.051*sin(6*u+.71)
   x=.32+.564*u+.079*sin(t*4.9+1.3*u)+.007*sin(19*u+2*t)+.092*t
   if a<.45:
    y=-2.686+amp+.025*(a-.45);z=.267+a
   elif a<.599:
    phi=(a-.45)/.149*(pi/2)
    y=-2.591-(.095-amp)*cos(phi);z=.717+(.095-amp)*sin(phi)
   else:
    y=-2.591+(a-.599);z=.812-amp-.13*(a-.599)
   z+=.064*max(0,1-u*3)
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
 cl=o.modifiers.new('Gravity settle','CLOTH')
 settings=cl.settings
 settings.quality=8;settings.time_scale=.78
 settings.mass=.042 if pressure else .025
 settings.air_damping=3.25 if pressure else 1.57
 settings.tension_stiffness=55 if pressure else 46
 settings.compression_stiffness=45
 settings.shear_stiffness=21
 settings.bending_stiffness=.298 if pressure else .039
 settings.bending_damping=.48
 settings.tension_damping=7;settings.shear_damping=7;settings.compression_damping=7
 if pressure:
  settings.use_pressure=True
  settings.uniform_pressure_force=pressure
  settings.pressure_factor=4.0
  settings.use_internal_springs=True
  settings.internal_tension_stiffness=2.4
  settings.internal_compression_stiffness=4.8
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
 ('throw',lambda:blanket(69,138),122,0),
 ('linen',lambda:pillow(.433,.413,.175,(.076,-.438,-.054),(.545,-1.922,.746),34,1.1),109,2.75),
 ('forest',lambda:pillow(.419,.439,.176,(-.292,-.421,-.074),(.509,-1.024,.809),32,2.3),82,3.2),
 ('clay',lambda:pillow(.392,.381,.144,(.108,-.43,-.184),(.629,-1.34,.84),32,4.9),94,2.45)]:
 if 'single' in arg and nm not in ('throw','linen'):continue
 if (out/(nm+'.npz')).exists():
  d=np.load(out/(nm+'.npz'));v,f=d['v'],d['f'].tolist()
 else:
  v,f=simulate(nm,maker(),frames,p)
 collide(geometry(nm,v,f))
log('Complete')
