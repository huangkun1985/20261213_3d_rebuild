"""Render the same geometry as the site, using a temporary, isolated Cycles scene."""
import bpy, math, sys
from mathutils import Vector, Matrix
from pathlib import Path
root=Path(__file__).resolve().parent.parent
args=sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else []
final='final' in args
out=root/('renders' if final else 'output/stills')
out.mkdir(exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
s=bpy.context.scene
bpy.ops.import_scene.gltf(filepath=str(root/'output/stills/flat.glb'),merge_vertices=False)
s.render.engine='CYCLES'
p=bpy.context.preferences.addons['cycles'].preferences
p.compute_device_type='OPTIX'
p.refresh_devices()
for d in p.devices:d.use=d.type=='OPTIX'
s.cycles.device='GPU'
s.cycles.samples=192 if final else 10
s.cycles.use_adaptive_sampling=True
s.cycles.adaptive_threshold=.018 if final else .09
s.cycles.adaptive_min_samples=24 if final else 4
s.cycles.use_denoising=True
s.cycles.max_bounces=12
s.cycles.diffuse_bounces=7
s.cycles.glossy_bounces=5
s.cycles.transparent_max_bounces=12
s.cycles.sample_clamp_indirect=12
s.render.use_persistent_data=True
s.render.image_settings.file_format='PNG'
s.render.image_settings.color_mode='RGB'
s.render.image_settings.color_depth='16' if final else '8'
s.render.film_transparent=False
s.view_settings.view_transform='AgX'
s.view_settings.look='AgX - Medium High Contrast'
s.world=bpy.data.worlds.new('Hazy summer sky')
s.world.use_nodes=True
bg=s.world.node_tree.nodes.get('Background')
bg.inputs[0].default_value=(.72,.845,1,1)
bg.inputs[1].default_value=2.8
def node(k):return nt.nodes.new('ShaderNode'+k)
def link(a,b):nt.links.new(a,b)
def tex(path,raw=False):
 t=node('TexImage')
 t.image=bpy.data.images.load(str(root/'assets'/path),check_existing=True)
 if raw:t.image.colorspace_settings.name='Non-Color'
 return t.outputs[0]
def noise(scale,rough=.65):
 t=node('TexNoise')
 t.inputs['Scale'].default_value=scale
 t.inputs['Detail'].default_value=4
 t.inputs['Roughness'].default_value=rough
 link(node('TexCoord').outputs['Object'],t.inputs['Vector'])
 return t.outputs[0]
def bump(o,depth,strength):
 t=node('Bump')
 t.inputs['Distance'].default_value=depth
 t.inputs['Strength'].default_value=strength
 link(o,t.inputs['Height'])
 link(t.outputs[0],bs.inputs['Normal'])
def ramp(o,a,b,lo=.12,hi=.88):
 r=node('ValToRGB')
 for e,c,pos in zip(r.color_ramp.elements,(a,b),(lo,hi)):
  e.color=(*c,1);e.position=pos
 link(o,r.inputs[0])
 return r.outputs[0]
for m in bpy.data.materials:
 if not m.node_tree:continue
 nt=m.node_tree
 bs=next((n for n in nt.nodes if n.type=='BSDF_PRINCIPLED'),None)
 output=next((n for n in nt.nodes if n.type=='OUTPUT_MATERIAL'),None)
 if not output:continue
 name=m.name.split('.')[0]
 if 'glass' in name.lower() or name=='438873':
  # Thin sheets in the browser: transparent substrate and directional reflection
  transparent=node('BsdfTransparent')
  transparent.inputs[0].default_value=(.82,.92,.94,1) if name!='438873' else (.82,.91,.84,1)
  fres=node('Fresnel');fres.inputs[0].default_value=1.48
  sheet=node('BsdfPrincipled')
  sheet.inputs['Base Color'].default_value=(.78,.87,.86,1)
  sheet.inputs['Roughness'].default_value=.23 if 'privacy' in name else .095
  mix=node('MixShader')
  link(transparent.outputs[0],mix.inputs[1]);link(sheet.outputs[0],mix.inputs[2])
  link(fres.outputs[0],mix.inputs[0]);link(mix.outputs[0],output.inputs[0])
  if 'privacy' in name:
   frost=node('BsdfTranslucent')
   frost.inputs[0].default_value=(.81,.87,.83,1)
   scatter=node('MixShader');scatter.inputs[0].default_value=.76
   path=node('LightPath')
   check=node('MixRGB');link(path.outputs['Is Camera Ray'],check.inputs[0])
   check.inputs[1].default_value=(.81,.87,.83,1)
   link(ramp(noise(80),(.045,.056,.065),(.23,.25,.26)),check.inputs[2])
   link(check.outputs[0],frost.inputs[0])
   link(mix.outputs[0],scatter.inputs[1]);link(frost.outputs[0],scatter.inputs[2])
   link(scatter.outputs[0],output.inputs[0])
  if name=='438873':
   for o in s.objects:
    if o.type=='MESH' and o.active_material==m:o.visible_shadow=False
  continue
 if not bs:continue
 inp=bs.inputs
 if name in ('BathFloor','Oak'):
  oak=name=='Oak'
  prefix='oak_' if oak else 'dirty_tiles_'
  rgb=tex(prefix+'Diffuse.jpg')
  link(ramp(rgb,(.048,.043,.042) if oak else (.042,.028,.016),(.369,.345,.32) if oak else (.45,.33,.22),.025,.66 if oak else .31),inp['Base Color'])
  link(ramp(tex(prefix+'Rough.jpg',True),(.25,)*3 if oak else (.37,)*3,(.65,)*3 if oak else (.79,)*3,.025,.85),inp['Roughness'])
  normal=node('NormalMap')
  normal.inputs[0].default_value=.32 if oak else .62
  link(tex(prefix+'nor_gl.jpg',True),normal.inputs['Color']);link(normal.outputs[0],inp['Normal'])
  if oak:inp['Coat Weight'].default_value=.17;inp['Coat Roughness'].default_value=.29
 elif name=='Plaster':
  link(ramp(noise(3.7),(.63,.588,.51),(.735,.692,.602)),inp['Base Color'])
  bump(noise(182),.00065,.33)
  inp['Roughness'].default_value=.85
 elif name=='Glaze':
  inp['Coat Weight'].default_value=.38;inp['Coat Roughness'].default_value=.16
  bump(noise(8),.00155,.38)
 elif name=='Patina':
  inp['Roughness'].default_value=.79
 elif inp['Metallic'].default_value>.47:
  inp['Metallic'].default_value=1.
  bump(noise(300),.00006,.21)
 elif name in ['fffcf0','e7ddc9','f9f6ed','efeade','ece8df','fffdf5','f5f1e8']:
  bump(noise(110),.00023,.24)
  inp['Coat Weight'].default_value=.18
def xyz(t):return Vector((t[0],-t[2],t[1]))
def light(name,loc,to,watts,color,width,height=0,kind='AREA'):
 l=bpy.data.lights.new(name,kind)
 o=bpy.data.objects.new(name,l);s.collection.objects.link(o);o.location=xyz(loc)
 o.rotation_euler=(xyz(to)-o.location).to_track_quat('-Z','Y').to_euler()
 l.energy=watts;l.color=color
 if kind=='AREA':l.shape='RECTANGLE';l.size=width;l.size_y=height
 if kind=='SUN':l.angle=width
 if kind=='POINT':l.shadow_soft_size=width
 return l
for x,y,z,w,h,power,aim in [
 (1.18,1.6,-.22,2.22,1.49,155,(1.18,1.6,2.6)),
 (3.73,1.67,-.22,1.37,1.4,94,(3.73,1.67,1.6)),
 (5.2,1.64,3.57,1.36,1.39,105,(2.7,1.64,3.57)),
 (5.18,1.64,6.05,.67,1.49,67,(2.5,1.64,6.05)),
 (1.99,1.72,7.08,.72,1.39,65,(1.99,1.72,5.7))]:
 light('Window',(x,y,z),aim,power,(.93,.965,1),w,h)
light('Afternoon sun',(-1.6,14,-8),(1.1,0,1),6.2,(1,.856,.676),.055,kind='SUN')
light('Landing',(.45,2.42,7.68),(.45,1,6.35),8,(1,.91,.77),.19,kind='POINT')
light('Kitchen practical',(1.62,2.52,5.92),(1.7,1.,6.49),13,(1,.76,.51),.12,kind='POINT')
cam=bpy.data.cameras.new('Shift lens');c=bpy.data.objects.new('Camera',cam)
s.collection.objects.link(c);s.camera=c
cam.clip_start=.018
cam.sensor_fit='VERTICAL';cam.sensor_height=32
cam.dof.use_dof=True
cam.dof.aperture_fstop=7.1
cam.dof.aperture_blades=9
# vertical field, horizontal film shift, vertical film shift, exposure
shots={
 '01-living':((.48,1.39,5.21),(1.39,1.39,1.8),76,0,-.032,-.25),
 '02-entrance':((1.7,1.51,.34),(.72,1.51,3.92),83,0,-.061,.3),
 '03-bedroom':((2.72,1.47,4.975),(4.52,1.47,3.01),84,0,-.08,.03),
 '04-bathroom':((2.24,1.365,5.90),(4.6,1.365,6.04),88,0,-.076,-.4),
 '05-kitchen':((1.68,1.35,5.515),(1.69,1.35,6.73),95,0,-.072,0.),
 '06-window':((4.66,1.445,2.367),(3.61,1.445,.05),80,0,-.039,-.12),
 '07-fold':((1.16,1.28,5.775),(3.7,1.28,5.79),87,0,-.06,0.)
}
def rz(pos,theta):
 p=xyz(pos)
 return Matrix.Translation(p)@Matrix.Rotation(theta,4,'Z')@Matrix.Translation(-p)
for title,(eye,target,fov,sx,sy,exp) in shots.items():
 if args and not any(title.startswith(a) for a in args if a!='final') and args!=['final']:continue
 # Shut the side bedroom door when looking back across the room.
 for obj in s.objects:
  if obj.name.startswith(('door4_','fold4_')):
   angle=0.91 if title.startswith('07') else 1.515
   hinge=(2.437,0,5.415)
   obj.matrix_world=rz(hinge,angle-1.515)
   if obj.name.startswith('fold4_'):
    obj.matrix_world=obj.matrix_world@rz((2.437+.34*math.sin(1.515),0,5.415+.34*math.cos(1.515)),2*(1.515-angle))
  if obj.name.startswith('door2_'):
   hinge=xyz((2.487,0,2.82))
   obj.matrix_world=Matrix.Translation(hinge)@Matrix.Rotation(-1.515 if title.startswith('03') else 0,4,'Z')@Matrix.Translation(-hinge)
 c.location=xyz(eye);v=xyz(target)-c.location
 c.rotation_euler=v.to_track_quat('-Z','Y').to_euler()
 cam.lens=cam.sensor_height/(2*math.tan(math.radians(fov)*.5))
 cam.shift_x=sx;cam.shift_y=sy
 cam.dof.focus_distance=v.length
 s.view_settings.exposure=exp
 s.render.resolution_percentage=100
 s.render.resolution_x=3072 if final else 480
 s.render.resolution_y=4096 if final else 640
 s.render.filepath=str(out/(title+'.png'))
 print('SHOT',title,flush=True)
 bpy.ops.render.render(write_still=True)
