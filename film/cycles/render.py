"""Offline shot renderer. Geometry in source metres, Y-up, lens measured vertically."""
import bpy, numpy as np, json, time, sys, math, argparse, os
from mathutils import Matrix,Vector
from pathlib import Path
root=Path(__file__).resolve().parents[2]
cache=root/'output/cycles'
parser=argparse.ArgumentParser()
parser.add_argument('--shots',default='all')
parser.add_argument('--frames',default='')
parser.add_argument('--width',type=int,default=1080)
parser.add_argument('--spp',type=int,default=96)
parser.add_argument('--out',default='master')
parser.add_argument('--denoise',default='OPTIX')
opts=parser.parse_args(sys.argv[sys.argv.index('--')+1:])
out=cache/opts.out
out.mkdir(exist_ok=True)
meta=json.loads((cache/'meta.json').read_text())
raw=np.memmap(cache/'geo.bin',dtype=np.uint8,mode='r')
def read(pair,dt='float32'):
 return np.frombuffer(raw,dtype=dt,offset=pair[0],count=pair[1])
bpy.ops.wm.read_factory_settings(use_empty=True)
s=bpy.context.scene
s.render.engine='CYCLES'
pref=bpy.context.preferences.addons['cycles'].preferences
pref.compute_device_type='OPTIX';pref.refresh_devices()
for d in pref.devices:d.use=d.type=='OPTIX' and '4090' in d.name
print('Using',[(d.name,d.type) for d in pref.devices if d.use],flush=True)
assert any(d.use for d in pref.devices)
cy=s.cycles
cy.device='GPU';cy.samples=opts.spp
cy.use_adaptive_sampling=True;cy.adaptive_threshold=.055;cy.adaptive_min_samples=min(opts.spp,32)
cy.use_denoising=True;cy.denoiser=opts.denoise;cy.denoising_use_gpu=True
cy.denoising_input_passes='RGB_ALBEDO_NORMAL'
cy.max_bounces=9;cy.diffuse_bounces=5;cy.glossy_bounces=4;cy.transparent_max_bounces=10;cy.transmission_bounces=5
cy.sample_clamp_indirect=6;cy.blur_glossy=.7;cy.use_animated_seed=False
s.render.use_persistent_data=True
s.render.image_settings.file_format='PNG';s.render.image_settings.color_mode='RGB'
s.render.image_settings.color_depth='8';s.render.image_settings.compression=8
s.render.resolution_percentage=100;s.render.resolution_x=opts.width;s.render.resolution_y=opts.width*16//9
s.render.fps=30
s.view_settings.view_transform='AgX';s.view_settings.look='AgX - Medium High Contrast'
s.world=bpy.data.worlds.new('Winter sky');s.world.use_nodes=True
bg=s.world.node_tree.nodes.get('Background')
bg.inputs[0].default_value=(.72,.84,1,1)
def xyz(p):return Vector(p)
def aim(v):return Vector(v).to_track_quat('-Z','Y').to_euler()
def axis(v):
 z=-v.normalized();x=Vector((0,1,0)).cross(z)
 if x.length<.001:x=Vector((1,0,0))
 x.normalize();return Matrix((x,z.cross(x),z)).transposed().to_euler()
def light(name,loc,to,watts,color,w,h=1,kind='AREA'):
 data=bpy.data.lights.new(name,kind);o=bpy.data.objects.new(name,data);s.collection.objects.link(o)
 o.location=xyz(loc);o.rotation_euler=axis(xyz(to)-o.location)
 data.energy=watts;data.color=color
 if kind=='AREA':data.shape='RECTANGLE';data.size=w;data.size_y=h
 elif kind=='SUN':data.angle=w
 else:data.shadow_soft_size=w
 return o
windows=[]
for x,y,z,w,h,powr,aimat in [
 (1.18,1.59,-.19,2.11,1.46,166,(1.18,1.27,2.6)),
 (3.73,1.67,-.22,1.37,1.4,126,(3.73,1.24,1.6)),
 (5.18,1.65,3.57,1.36,1.39,134,(2.7,1.23,3.57)),
 (5.18,1.64,6.05,.67,1.49,91,(2.5,1.34,6.05)),
 (1.99,1.72,7.08,.72,1.39,103,(1.99,1.22,5.7))]:
 windows.append((light('Window',(x,y,z),aimat,powr,(.85,.917,1),w,h),powr))
sun=light('Sun',(-1,13,-9),(1,0,2),5,(1,.805,.568),.061,kind='SUN')
light('Landing',(.41,2.43,7.59),(.45,.67,6.25),12,(1,.86,.64),.17,kind='POINT')
lamps=[]
for x,y,z,w,powr in [(1.19,2.66,2.55,.44,17),(3.73,2.65,1.33,.39,11),(3.72,2.65,3.91,.39,11),(1.69,2.64,5.77,.28,9),(3.45,2.46,6.04,.27,10),(.45,2.64,5.88,.21,5)]:
 lamps.append((light('Practical',(x,y,z),(x,0,z),0,(1,.751,.498),w,w),powr))
fill=light('Bounce',(1.72,2.1,3.51),(1,.5,.46),5,(1,.923,.811),1.15,.85)
sys.path.insert(0,str(root/'film/cycles'))
from city import street
city=street(s)
reading=light('Warm reading pool',(.28,1.65,2.972),(.2,.89,2.38),0,(1,.602,.259),.16,kind='POINT')
pendant=light('Dining pool',(1.76,1.721,4.43),(1.76,.6,4.47),0,(1,.637,.313),.267,.26)
cam=bpy.data.cameras.new('Portrait');camera=bpy.data.objects.new('Cinema',cam);s.collection.objects.link(camera);s.camera=camera
cam.clip_start=.018;cam.sensor_fit='VERTICAL';cam.sensor_height=32
cam.dof.use_dof=True;cam.dof.aperture_blades=9
def node(k):return nt.nodes.new('ShaderNode'+k)
def link(a,b):nt.links.new(a,b)
def tex(path,raw=False,coord=None):
 t=node('TexImage');t.image=bpy.data.images.load(str(path),check_existing=True)
 if raw:t.image.colorspace_settings.name='Non-Color'
 if coord:link(coord,t.inputs['Vector'])
 return t
def noise(scale,detail=3):
 t=node('TexNoise');t.inputs['Scale'].default_value=scale;t.inputs['Detail'].default_value=detail
 link(node('TexCoord').outputs['Object'],t.inputs['Vector'])
 return t.outputs[0]
def ramp(v,a,b,lo=.13,hi=.87):
 r=node('ValToRGB')
 for el,c,pos in zip(r.color_ramp.elements,[a,b],[lo,hi]):el.color=(*c,1);el.position=pos
 link(v,r.inputs[0]);return r.outputs[0]
def bump(v,d,strength):
 t=node('Bump');t.inputs['Distance'].default_value=d;t.inputs['Strength'].default_value=strength
 link(v,t.inputs['Height']);link(t.outputs[0],bs.inputs['Normal'])
def shade(c,f):return tuple(min(.98,v*f) for v in c)
mats={};opal=[];rollers={}
def material(mid,kind):
 global nt,bs
 a=meta['mats'][str(mid)];tag=a['tag'];hexcode=a['hex'];c=a['c'];key=(mid,kind if tag=='wall' else '')
 if key in mats:return mats[key]
 m=bpy.data.materials.new(tag);mats[key]=m;m.use_nodes=True
 nt=m.node_tree;bs=nt.nodes.get('Principled BSDF');inp=bs.inputs
 inp['Base Color'].default_value=(*c,1);inp['Roughness'].default_value=min(1,a['r']);inp['Metallic'].default_value=a['metal']
 def emission(rgb,v):
  inp['Emission Color'].default_value=(*rgb,1);inp['Emission Strength'].default_value=v
 if 'glass' in tag.lower() or hexcode=='b6deeb' or a['alpha']<.1:
  output=nt.nodes.get('Material Output');tr=node('BsdfTransparent');tr.inputs[0].default_value=(.88,.944,.953,1)
  fres=node('Fresnel');fres.inputs[0].default_value=1.46
  fresmix=node('MixShader');link(fres.outputs[0],fresmix.inputs[0]);link(tr.outputs[0],fresmix.inputs[1]);link(bs.outputs[0],fresmix.inputs[2])
  inp['Roughness'].default_value=.125
  outnode=fresmix
  if 'privacy' in tag:
   diffuse=node('BsdfTranslucent');diffuse.inputs[0].default_value=(.75,.81,.86,1)
   outnode=node('MixShader');outnode.inputs[0].default_value=.71
   link(fresmix.outputs[0],outnode.inputs[1]);link(diffuse.outputs[0],outnode.inputs[2])
  link(outnode.outputs[0],output.inputs[0])
 elif tag in ['grey','oak','tilefloor','veneer']:
  floor=tag=='tilefloor';stem='dirty_tiles_' if floor else 'oak_'
  uv=None
  if tag=='veneer':
   v=node('VectorMath');v.operation='MULTIPLY_ADD';v.inputs[1].default_value=(.34,.024,1);v.inputs[2].default_value=(.37,.319,0)
   link(node('TexCoord').outputs['UV'],v.inputs[0]);uv=v.outputs[0]
  rgb=tex(root/'assets'/(stem+'Diffuse.jpg'),False,uv)
  lo,hi={'grey':((.037,.034,.035),(.375,.342,.324)),'oak':((.091,.044,.021),(.774,.626,.411)),'veneer':((.109,.049,.023),(.696,.461,.252)),'tilefloor':((.032,.019,.014),(.41,.274,.155))}[tag]
  link(ramp(rgb.outputs[0],lo,hi,.015,.31 if floor else .675),inp['Base Color'])
  rough=tex(root/'assets'/(stem+'Rough.jpg'),True,uv)
  link(ramp(rough.outputs[0],(.355,)*3,(.77,)*3,.02,.81),inp['Roughness'])
  n=node('NormalMap');n.inputs[0].default_value=.39 if not floor else .66
  link(tex(root/'assets'/(stem+'nor_gl.jpg'),True,uv).outputs[0],n.inputs['Color']);link(n.outputs[0],inp['Normal'])
  inp['Coat Weight'].default_value=.085;inp['Coat Roughness'].default_value=.388
 elif tag=='wall':
  cement=kind=='raw'
  lo,hi={'old':((.58,.545,.462),(.753,.699,.61)),'raw':((.114,.105,.09),(.328,.292,.269)),'primer':((.193,.178,.153),(.355,.334,.319)),'base':((.74,.719,.675),(.863,.855,.803)),'final':((.703,.665,.586),(.808,.768,.674))}[kind]
  tone=ramp(noise(9.35 if cement else 3.9),lo,hi)
  if kind=='final':
   sep=node('SeparateXYZ');link(node('NewGeometry').outputs['Position'],sep.inputs[0])
   def test(axis,v,r):
    n=node('Math');n.operation='COMPARE';link(sep.outputs[axis],n.inputs[0]);n.inputs[1].default_value=v;n.inputs[2].default_value=r;return n.outputs[0]
   def tint(src,cond1,cond2,clr):
    n=node('Math');n.operation='MULTIPLY';link(cond1,n.inputs[0]);link(cond2,n.inputs[1])
    out=node('MixRGB');link(n.outputs[0],out.inputs[0]);link(src,out.inputs[1]);out.inputs[2].default_value=(*clr,1);return out.outputs[0]
   tone=tint(tone,test(2,2.65,.003),test(0,3.72,1.246),(.306,.378,.24))
   tone=tint(tone,test(2,2.55,.003),test(1,.56,.607),(.317,.46,.477))
  link(tone,inp['Base Color']);bump(noise(74 if cement else 206),.004 if cement else .00065,.5 if cement else .32)
  inp['Roughness'].default_value=.84
 elif tag=='weave' and hexcode=='d2cfca':
  link(ramp(noise(14),(.16,.149,.135),(.323,.307,.284)),inp['Base Color']);bump(noise(164),.003,.58)
 elif tag=='paint':
  # The coating stays fixed to the wall. Only the moving wet edge changes.
  sep=node('SeparateXYZ');link(node('NewGeometry').outputs['Position'],sep.inputs[0])
  def op(name,x,y=0):
   n=node('Math');n.operation=name
   for i,v in enumerate((x,y)):
    if isinstance(v,(float,int)):n.inputs[i].default_value=v
    else:link(v,n.inputs[i])
   return n.outputs[0]
  rx,ry,direction=rollers[mid]=[node('Value').outputs[0] for i in range(3)]
  nap=noise(181,3)
  wobble=op('MULTIPLY',op('SUBTRACT',nap,.5),.015)
  x=op('ADD',op('SUBTRACT',sep.outputs[0],2.485),wobble)
  y=op('ADD',op('SUBTRACT',sep.outputs[1],.014),wobble)
  gap=op('SUBTRACT',x,rx)
  dry=op('LESS_THAN',gap,-.148)
  wet=op('MULTIPLY',op('LESS_THAN',op('ABSOLUTE',gap),.161),op('LESS_THAN',op('MULTIPLY',op('SUBTRACT',y,ry),direction),.033))
  link(op('MAXIMUM',dry,wet),inp['Alpha'])
  offset=.662 if hexcode=='307c86' else .76
  band=op('FRACT',op('DIVIDE',op('SUBTRACT',x,offset),.30))
  edge=op('POWER',op('SINE',op('MULTIPLY',band,math.pi)),104)
  pigment=op('SUBTRACT',op('ADD',op('MULTIPLY',nap,.56),op('MULTIPLY',noise(8),.44)),op('ADD',op('MULTIPLY',edge,.12),op('MULTIPLY',wet,.18)))
  link(ramp(pigment,shade(c,.80),shade(c,1.11)),inp['Base Color'])
  link(op('SUBTRACT',.625,op('MULTIPLY',wet,.32)),inp['Roughness'])
  bump(nap,.00072,.54)
 elif tag=='f6af24':
  link(ramp(noise(98),(.73,.291,.026),(.99,.512,.033)),inp['Base Color']);bump(noise(308),.00021,.55)
  inp['Coat Weight'].default_value=.13
 elif tag=='weave':
  link(ramp(noise(98),shade(c,.66),shade(c,1.03)),inp['Base Color'])
  bump(noise(448,2),.00077,.47);inp['Sheen Weight'].default_value=.24
 elif tag=='glaze' or hexcode in ['f3ede2','fffdf5','fffcf4','f8f6ef']:
  inp['Coat Weight'].default_value=.36;inp['Coat Roughness'].default_value=.14;bump(noise(9),.0012,.36)
 elif a['metal']>.45:
  inp['Metallic'].default_value=.97;bump(noise(296,2),.00007,.18)
 elif a.get('tex'):
  t=tex(cache/a['tex'])
  link(t.outputs[0],inp['Base Color'])
  if tag=='overlay':link(t.outputs[1],inp['Alpha'])
  if a['basic']:link(t.outputs[0],inp['Emission Color']);inp['Emission Strength'].default_value=.77
 elif a['r']>.67:bump(noise(132,2),.00059,.28)
 if hexcode=='fff5e4':
  emission((1,.76,.47),0);opal.append(inp['Emission Strength'])
 elif a.get('emit') and max(a['emit'])>.1:emission(a['emit'],1.6)
 return m

meshes={}
def geometry(gid,mid,kind):
 mat=material(mid,kind)
 key=(gid,mat.name)
 if key in meshes:return meshes[key]
 p,n,uv,idx=meta['geos'][str(gid)]
 a=read(p);count=len(a)//3
 faces=read(idx,'int32') if idx else np.arange(count,dtype='int32')
 total=len(faces)//3
 geo=bpy.data.meshes.new('mesh'+str(gid));meshes[key]=geo
 geo.vertices.add(count);geo.vertices.foreach_set('co',a)
 geo.loops.add(total*3);geo.loops.foreach_set('vertex_index',faces)
 geo.polygons.add(total);geo.polygons.foreach_set('loop_start',np.arange(0,total*3,3,dtype='int32'))
 geo.update(calc_edges=True)
 if uv:
  coords=read(uv).reshape(-1,2)[faces].ravel()
  geo.uv_layers.new().data.foreach_set('uv',coords)
 if n:
  geo.polygons.foreach_set('use_smooth',np.ones(total,dtype=bool))
  geo.normals_split_custom_set_from_vertices(read(n).reshape(-1,3).tolist())
 geo.materials.append(mat)
 return geo
def matrix(x):return Matrix([x[i::4] for i in range(4)])
def update(o,v):
 o.hide_render=v is None
 if v:o.matrix_world=matrix(v)
def step(x):
 x=min(1,max(0,x));return x*x*(3-2*x)
def paint_at(values,u,stage):
 q=4.994*u;i=int(q);f=q-i
 H=1.78 if stage=='membrane' else 2.66
 x=(.662 if stage=='membrane' else .76)+.3*(i+step((f-.82)/.18))
 a=step(f/.82)
 y=.085+(H-.171)*(a if i%2==0 else 1-a)
 for output,value in zip(values,(x,y,1 if i%2==0 else -1)):output.default_value=value
def animate(o,track):
 # Sample the actual transforms, with a short shutter on rapid tool and assembly shots.
 o.rotation_mode='QUATERNION'
 def record(f):
  for prop in ('location','rotation_quaternion','scale'):o.keyframe_insert(data_path=prop,frame=f)
 prev=None;last_q=None
 for f,v in track:
  if not v:
   prev=None;last_q=None
   continue
  if prev is not None and f>prev+1:record(f-1)
  update(o,v)
  q=o.rotation_quaternion.copy()
  if last_q is not None and q.dot(last_q)<0:
   q.negate();o.rotation_quaternion=q
  record(f);prev=f;last_q=q
def render(index,key,begin,last,ids):
 shot=json.loads((cache/f'shot{index}.json').read_text())
 kind='old' if begin<210 else 'raw' if begin<480 else 'primer' if begin<600 else 'base' if begin<660 else 'final'
 objects=[];animated=[];paint=[]
 def create(geo):
  o=bpy.data.objects.new('Part',geo);s.collection.objects.link(o);objects.append(o)
  return o
 for e in shot['items']:
  gid,mid=e['g'],e['a'];a=meta['mats'][str(mid)]
  geo=geometry(gid,mid,kind)
  if a['tag']=='paint':
   paint=rollers[mid]
  o=create(geo)
  if e['track'][0][0]==begin and len(e['track'])==1:update(o,e['track'][0][1])
  else:animated.append((o,e['track']))
  if 'glass' in a['tag'].lower():o.visible_shadow=False
  if o.location.x>6 or o.location.x<-1 or o.location.z>9 or o.location.z<-1:o.hide_render=True
 blur=bool(animated) and 120<=begin<1320
 s.render.use_motion_blur=blur
 if blur:
  s.render.motion_blur_shutter=.148
  for ob,tr in animated:animate(ob,tr)
 print('START',index,key,len(objects),len(animated),flush=True)
 for frame in ids:
  start=time.perf_counter()
  k,day=shot['frames'][frame-begin]
  timeof=frame/30;u=(frame-begin)/(last-begin)
  if blur:s.frame_set(frame)
  for o,track in animated:
   x=next((v for f,v in reversed(track) if f<=frame),None)
   if blur:o.hide_render=x is None
   else:update(o,x)
  if paint:paint_at(paint,u,key)
  eye=xyz(k[:3]);v=xyz(k[3:6])-eye
  camera.location=eye;camera.rotation_euler=axis(v)
  cam.lens=16/math.tan(math.radians(k[6])/2)
  cam.dof.focus_distance={'oak':2.08-.72*u,'slats':2.05-.78*u,'fasten':.614,'lock':.697,'table':1.07,'ceramic':.95}.get(key,v.length)
  cam.dof.aperture_fstop=4 if v.length<1.8 else 5.6
  night=1-day;on=frame>=915
  city(day)
  pendant.data.energy=(2+night*6) if frame>=1320 else 0
  reading.data.energy=(.42+night*4.2) if frame>=1320 else 0
  for l,watts in windows:l.data.energy=watts*day**1.6*.72
  for l,watts in lamps:l.data.energy=watts*(.39+.57*night) if on else 0
  for x in opal:x.default_value=4.8 if on else 0
  bg.inputs[1].default_value=2.05*day**1.9
  side=key in ['slats','fasten','double','white','sage','suite','bath','oldBath','ceramic','pipes','membrane']
  work=120<=frame<1320
  a=math.sin(timeof*.71)*.54 if work else .54
  sun.rotation_euler=axis(Vector((-1,-.72,.34*a)) if side else Vector((.7*a,-.68,1)))
  sun.data.energy=(6.16 if side else 7.8)*day
  fill.location=eye+Vector((.28,.34,.13))
  fill.rotation_euler=axis(v)
  fill.data.energy=1 if not work else 3.1
  s.view_settings.exposure=-.24+.17*night
  path=out/f'{frame:04}.png'
  s.render.filepath=str(out/'temp.png')
  bpy.ops.render.render(write_still=True)
  os.replace(s.render.filepath,path)
  print('FRAME',frame,round(time.perf_counter()-start,3),flush=True)
 bpy.data.batch_remove(objects)
for data in meta['shots']:
 idx,name,b,e=data
 if opts.shots!='all' and str(idx) not in opts.shots.split(','):continue
 if opts.frames=='mid':ids=[(b+e)//2]
 elif opts.frames:ids=[f for f in map(int,opts.frames.split(',')) if b<=f<e]
 else:ids=list(range(b,e))
 ids=[i for i in ids if not (out/f'{i:04}.png').exists()]
 if ids:render(*data,ids)
print('FINISHED',flush=True)
