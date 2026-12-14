"""Gravity drapes of linen on two rounded mattresses."""
from pathlib import Path
import bpy,sys,numpy as np
from math import sin,cos,exp,pi
kid=sys.argv[-1]=='B'
w,l=(.965,1.902) if kid else (1.48,2.018)
tag='B' if kid else 'A'
bpy.ops.wm.read_factory_settings(use_empty=True)
s=bpy.context.scene
k=2.6;s.gravity.z=-9.81*k;s.render.fps=30
def collider(x,y,z,a,b,c,r):
 bpy.ops.mesh.primitive_cube_add(size=1,location=(k*x,k*y,k*z))
 ob=bpy.context.object;ob.dimensions=(k*a,k*b,k*c)
 bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
 m=ob.modifiers.new('Edge','BEVEL');m.width=r*k;m.segments=8
 ob.modifiers.new('Bed','COLLISION');ob.collision.thickness_outer=.005*k;ob.collision.cloth_friction=36
collider(0,-l/2-.041,.426,w-.019,l-.093,.246,.052)
collider(0,-l/2,.195,w+.01,l,.25,.019)
collider(w/2+.136,-1,.6,.095,2.7,1.2,.002)
N=79 if kid else 107
M=116
V=[];F=[]
for j in range(M+1):
 v=j/M
 for i in range(N+1):
  u=i/N
  x=-w/2-.267+(w+.318)*u+.013*sin(13*v+u*3)
  y=-.418-(l-.189)*v+.035*sin(10*u+2*v)+.022*sin(6*u-4*v)
  z=.656+.017*sin(x*22+y*8)+.012*cos(26*y+9*x)+.009*sin(37*x-14*y)+.007*cos(57*y+sin(25*x))+.004*sin(81*x+18*y)
  z+=.026*exp(-((v-.145)*13)**2)+.009*cos(u*45)*exp(-v*8)
  V.append((k*x,k*y,k*z));t=len(V)-1
  if i*j:F.append((t-N-2,t-1,t,t-N-1))
D=bpy.data.meshes.new('Quilt');D.from_pydata(V,[],F);D.update()
o=bpy.data.objects.new('Quilt',D);s.collection.objects.link(o)
cl=o.modifiers.new('Linen','CLOTH')
a=cl.settings;a.quality=7;a.time_scale=.8;a.mass=.018;a.air_damping=1.3
a.tension_stiffness=51;a.compression_stiffness=41;a.shear_stiffness=14;a.bending_stiffness=.115
a.shrink_min=-.018
a.tension_damping=6;a.compression_damping=6;a.shear_damping=5;a.bending_damping=.47
cc=cl.collision_settings;cc.use_self_collision=True;cc.collision_quality=4;cc.distance_min=.0031*k
cc.self_distance_min=.0051*k;cc.self_friction=11
cl.point_cache.frame_end=106
for t in range(1,107):
 s.frame_set(t)
 g=o.evaluated_get(bpy.context.evaluated_depsgraph_get()).data
 q=np.empty(len(V)*3,'f');g.vertices.foreach_get('co',q)
 q=q.reshape(-1,3)/k
 if t%10==0 or t==106:
  print(t,q.min(0),q.max(0),np.linalg.norm(q-prev,axis=1).mean(),flush=True)
  np.save(Path(__file__).parents[2]/('output/home/duvet'+tag+'.npy'),q.reshape(M+1,N+1,3))
 prev=q
