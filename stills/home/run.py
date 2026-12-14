"""Canton Road. Dedicated still set. All dimensions in metres."""
import bpy,sys,math,random,os
from math import pi,cos,sin,sqrt
from mathutils import Vector,Matrix
from pathlib import Path
here=Path(__file__).resolve().parent
sys.path.insert(0,str(here))
P=here.parent/'studio'
sys.path.insert(1,str(here.parent/'linen'))
output=P.parents[1]/'output/home'
args=sys.argv[sys.argv.index('--')+1:]
scene_file=args[0];name=args[1];w=int(args[2]);samples=int(args[3]);final=w==1920 and samples>=128
R=random.Random(209)
U=R.uniform
bpy.ops.wm.read_factory_settings(use_empty=True)
s=bpy.context.scene
s.render.engine='CYCLES'
pref=bpy.context.preferences.addons['cycles'].preferences
pref.compute_device_type='OPTIX'
pref.refresh_devices()
for d in pref.devices:d.use=(d.type=='OPTIX' and '4090' in d.name)
print('GPU',[(d.name,d.type) for d in pref.devices if d.use],flush=True)
assert any(d.use for d in pref.devices)
c=s.cycles
c.device='GPU';c.samples=samples
c.use_adaptive_sampling=True;c.adaptive_min_samples=min(128,samples//2);c.adaptive_threshold=.006 if final else .032
c.use_denoising=True;c.denoiser='OPENIMAGEDENOISE' if final else 'OPTIX'
c.denoising_use_gpu=True;c.denoising_input_passes='RGB_ALBEDO_NORMAL'
c.max_bounces=15;c.diffuse_bounces=9;c.glossy_bounces=6;c.transparent_max_bounces=16;c.transmission_bounces=8
c.sample_clamp_indirect=12;c.blur_glossy=.48
s.render.resolution_percentage=100
s.render.resolution_x=w;s.render.resolution_y=round(w*9/16)
s.view_settings.view_transform='AgX';s.view_settings.look='AgX - Medium High Contrast'
s.view_settings.exposure=-.32
s.render.film_transparent=False
s.render.dither_intensity=1.0
s.cycles.use_auto_tile=final
s.cycles.tile_size=2048
s.render.filter_size=1.28
s.render.use_stamp=False
def rgb(v):
 if isinstance(v,str):
  return tuple(((int(v[k:k+2],16)/255+.055)/1.055)**2.4 for k in [0,2,4])
 return v
def mat(n,col,r=.5,m=0):
 global nt,bs,inp
 a=bpy.data.materials.new(n);a.use_nodes=True;nt=a.node_tree
 bs=nt.nodes.get('Principled BSDF');inp=bs.inputs
 inp['Base Color'].default_value=(*rgb(col),1);inp['Roughness'].default_value=r;inp['Metallic'].default_value=m
 return a
def node(id):return nt.nodes.new('ShaderNode'+id)
def link(x,y):nt.links.new(x,y)
def xyz():return node('NewGeometry').outputs['Position']
def noise(sc,detail=3,v=None):
 n=node('TexNoise');n.inputs['Scale'].default_value=sc;n.inputs['Detail'].default_value=detail
 link(v or xyz(),n.inputs['Vector']);return n.outputs[0]
def ramp(v,a,b,l=.19,h=.81):
 n=node('ValToRGB')
 for e,col,p in zip(n.color_ramp.elements,(a,b),(l,h)):
  e.color=(*rgb(col),1);e.position=p
 link(v,n.inputs[0]);return n.outputs[0]
def bump(v,dist,strength=.4):
 n=node('Bump');link(v,n.inputs['Height']);n.inputs['Distance'].default_value=dist;n.inputs['Strength'].default_value=strength;link(n.outputs[0],inp['Normal'])
def textured(n,a,b,r,freq,grain,dep):
 m=mat(n,a,r)
 link(ramp(noise(freq),a,b),inp[0]);bump(noise(grain),dep)
 return m
def image(k,raw=False):
 n=node('TexImage');n.image=bpy.data.images.load(str(P/'surfaces'/k),check_existing=True)
 if raw:n.image.colorspace_settings.name='Non-Color'
 return n
def textile(k,v):
 def im(key):
  n=image(k+'_'+key+'.jpg',key!='Diffuse');link(v,n.inputs['Vector']);return n.outputs[0]
 return im('Diffuse'),im('Rough'),im('nor_gl')
def oak(label,axis,scale,kg,seed=0):
 m=mat(label,'ad7654')
 pos=node('SeparateXYZ');link(xyz(),pos.inputs[0])
 vec=node('CombineXYZ')
 for i,j in enumerate(axis):link(pos.outputs[j],vec.inputs[i])
 x=node('VectorMath');x.operation='MULTIPLY_ADD';link(vec.outputs[0],x.inputs[0])
 x.inputs[1].default_value=(*scale,1);x.inputs[2].default_value=(seed*.117,seed*.194,.2)
 col,rough,norm=textile(kg,x.outputs[0])
 m0=node('MixRGB');m0.blend_type='MULTIPLY';m0.inputs[0].default_value=1
 link(col,m0.inputs[1]);v0=U(.94,1.08)
 m0.inputs[2].default_value=tuple(q*v0 for q in ((1.46,1.49,1.44) if label=='Plank' else (1.0,.85,.74)))+(1,)
 link(m0.outputs[0],inp[0]);link(ramp(rough,(.264,)*3,(.505,)*3,.06,.88),inp['Roughness'])
 # Gradients of the scanned surface in physical dimensions, independent of UV seams
 bump(col,.00059,.41);inp['Coat Weight'].default_value=.095;inp['Coat Roughness'].default_value=.34
 return m
def mesh(n,vs,fs,m,loc=(0,0,0),smooth=False):
 g=bpy.data.meshes.new(n);g.from_pydata(vs,[],fs);g.update()
 if smooth:
  for p in g.polygons:p.use_smooth=True
 ob=bpy.data.objects.new(n,g);s.collection.objects.link(ob);ob.location=loc;g.materials.append(m)
 return ob
def bevel(ob,r):
 if r:
  b=ob.modifiers.new('Eased profile','BEVEL');b.width=r;b.segments=4;b.harden_normals=True
  b.limit_method='ANGLE'
  ob.modifiers.new('Face normals','WEIGHTED_NORMAL')
 return ob
q=[(-1,-1,-1),(1,-1,-1),(1,1,-1),(-1,1,-1),(-1,-1,1),(1,-1,1),(1,1,1),(-1,1,1)]
idx=[(0,3,2,1),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)]
def box(n,m,x,y,z,a,b,d,r=.0):
 return bevel(mesh(n,[(i*a/2,j*b/2,k*d/2) for i,j,k in q],idx,m,(x,y,z)),r)
def lathe(n,m,x,y,z,arr,res=64):
 vs=[(r*cos(2*pi*i/res),r*sin(2*pi*i/res),h)for r,h in arr for i in range(res)]
 fs=[(j*res+i,j*res+(i+1)%res,(j+1)*res+(i+1)%res,(j+1)*res+i) for j in range(len(arr)-1) for i in range(res)]
 return mesh(n,vs,fs,m,(x,y,z),True)
def wire(n,m,pts,r,loop=False):
 g=bpy.data.curves.new(n,'CURVE');g.dimensions='3D';g.bevel_depth=r;g.bevel_resolution=2;g.use_fill_caps=True
 for line in pts:
  a=g.splines.new('POLY');a.points.add(len(line)-1)
  for v,p in zip(a.points,line):v.co=(*p[:3],1);v.radius=p[3] if len(p)>3 else 1
  a.use_cyclic_u=loop
 ob=bpy.data.objects.new(n,g);s.collection.objects.link(ob);g.materials.append(m);return ob
def rod(m,p,t,r):return wire('Detail',m,[[p,t]],r)
def light(n,loc,aim,size,color,watts,h=None,typ='AREA'):
 data=bpy.data.lights.new(n,typ);o=bpy.data.objects.new(n,data);s.collection.objects.link(o)
 o.location=loc;o.rotation_euler=(Vector(aim)-Vector(loc)).to_track_quat('-Z','Y').to_euler()
 data.color=color;data.energy=watts
 if typ=='AREA':data.shape='RECTANGLE';data.size=size;data.size_y=h or size
 elif typ=='SUN':data.angle=size
 return o
world=s.world=bpy.data.worlds.new('Daylight')
world.use_nodes=True
bg=world.node_tree.nodes['Background']
bg.inputs[0].default_value=(.57,.734,1,1);bg.inputs[1].default_value=2.75
cam=bpy.data.cameras.new('Perspective control');camera=bpy.data.objects.new('Room',cam);s.collection.objects.link(camera);s.camera=camera
cam.clip_start=.025;cam.sensor_fit='HORIZONTAL';cam.sensor_width=36
cam.dof.use_dof=True;cam.dof.aperture_blades=9
def frame(eye_tuple,target_tuple,lens,shift_y=0,stop=5.6,focus=2.4,shift_x=0):
 camera.location=eye_tuple
 camera.rotation_euler=(Vector(target_tuple)-camera.location).to_track_quat('-Z','Y').to_euler()
 cam.lens=lens;cam.dof.focus_distance=focus;cam.dof.aperture_fstop=stop
 cam.shift_y=shift_y;cam.shift_x=shift_x
def source(file):
 exec(compile((here/file).read_text(encoding="utf-8-sig"),str(here/file),'exec'),globals())
source(scene_file+'.py')
if len(args)>=14:
 lensargs=list(map(float,args[4:14]))
 frame(lensargs[:3],lensargs[3:6],*lensargs[6:])
print('Objects',len(bpy.data.objects),flush=True)
if final:
 s.render.image_settings.file_format='OPEN_EXR';s.render.image_settings.color_depth='16';s.render.image_settings.exr_codec='PIZ'
 s.render.filepath=str(output/(name+'.exr'));s.render.image_settings.color_mode='RGB'
 print('Master',s.render.resolution_x,s.render.resolution_y,'Max SPP',c.samples,'Adaptive',c.adaptive_threshold, 'Minimum',c.adaptive_min_samples,flush=True)
 bpy.ops.file.pack_all()
 bpy.ops.wm.save_as_mainfile(filepath=str(output/(name+'.blend')),compress=True)
 bpy.ops.render.render(write_still=True)
 s.render.image_settings.file_format='PNG';s.render.image_settings.color_depth='16';s.render.image_settings.compression=24
 bpy.data.images['Render Result'].save_render(str(output/(name+'.png')),scene=s)
else:
 s.render.image_settings.file_format='JPEG';s.render.image_settings.quality=96
 s.render.filepath=str(output/(name+'.jpg'))
 bpy.ops.render.render(write_still=True)

