"""Canton Road. Dedicated still set. All dimensions in metres."""
import bpy,sys,math,random,os
from math import pi,cos,sin,sqrt
from mathutils import Vector,Matrix
from pathlib import Path
here=Path(__file__).resolve().parent
sys.path.insert(0,str(here))
P=here.parent/'studio'
sys.path.insert(1,str(here.parent/'linen'))
output=P.parents[1]/'output/salon'
args=sys.argv[sys.argv.index('--')+1:]
name=args[0];w=int(args[1]);samples=int(args[2]);final=w==1920 and samples>=128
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
cream=textured('Eggshell | almond','e4dbcf','f7f3eb',.76,1.55,415,.00068)
relief=node('Bump');relief.inputs['Distance'].default_value=.0011;relief.inputs['Strength'].default_value=.34
link(noise(15.5,3.5),relief.inputs['Height']);link(inp['Normal'].links[0].from_socket,relief.inputs['Normal']);link(relief.outputs[0],inp['Normal'])
ceiling=textured('Flat white','e7e5df','f5f4ef',.84,1.7,224,.00055)
trim=mat('White lacquer','f9f6ea',.35)
metal=mat('Bronze','b38c53',.296,1)
dark=mat('Anthracite','24272a',.29,.62)
seal=mat('Rubber','181b1a',.62)
carbon=mat('Shadow','181615',.7)
wood=oak('Quarter sawn',(1,2),(.44,.45),'oak_veneer_01')
horizontal=oak('Ledge',(0,1),(.59,.52),'oak_veneer_01',12)
stone=textured('Reconstituted limestone','d6d1bd','fdfcf6',.37,280,435,.00012)
# Room shell
box('Ceiling',ceiling,1.92,-2.7,2.89,6,6,.20)
box('Shell West',cream,-.072,-2.55,1.4,.144,5.35,2.8)
box('Entrance return',cream,1.2,-5.13,1.4,2.5,.18,2.8)
box('Bedroom east',cream,5.04,-1.4,1.4,.16,3,2.8)
box('Bedroom',cream,3.73,-2.6,1.4,2.52,.10,2.8)
box('End',cream,3.7,-5.2,1.4,2.6,.12,2.8)
box('Parapet',cream,1.19,.06,.455,2.38,.12,.91)
box('Beam',cream,1.19,-.09,2.555,2.38,.42,.47,.003)
for l,r in [(0,.11),(2.25,3.06),(4.4,5.0)]:box('Pier',cream,(l+r)/2,.06,1.4,r-l,.12,2.8)
box('Bedroom sill',cream,3.73,.06,.49,1.34,.12,.98)
box('Bedroom head',cream,3.73,.06,2.58,1.34,.12,.42)
box('Window board',stone,1.18,.023,.911,2.174,.145,.021,.002)
for l,r in [(0,1.32),(2.18,2.78),(3.64,5.18)]:
 box('Partition',cream,2.43,-(l+r)/2,1.395,.1,r-l,2.79)
 box('Skirting',trim,2.373,-(l+r)/2,.039,.014,r-l,.078,.002)
box('Skirting',trim,.007,-2.52,.039,.014,5.04,.078,.002)
box('Skirting',trim,1.19,-.007,.039,2.38,.014,.078,.002)
for y in [-1.75,-3.21]:
 box('Lintel',cream,2.43,y,2.465,.1,.86,.65)
 for e in [-1,1]:
  box('Lining',trim,2.43,y+e*.417,1.07,.112,.026,2.14,.002)
  box('Stop',trim,2.415,y+e*.397,1.068,.060,.014,2.136,.002)
  box('Architrave',trim,2.371,y+e*.435,1.086,.019,.058,2.172,.003)
  box('Moulding',trim,2.361,y+e*.459,1.086,.004,.007,2.172,.0018)
 box('Architrave',trim,2.371,y,2.147,.019,.824,.055,.003)
 box('Lining',trim,2.43,y,2.126,.112,.817,.028,.002)
 box('Saddle',metal,2.43,y,.002,.095,.812,.005,.002)
box('Door leaf',trim,2.91,-2.23,1.057,.8,.041,2.09,.0025)
# Second bedroom opens inward, here photographed closed.
box('Sage return',mat('Sage','adbcaa'),3.7,-2.545,.53,2.45,.022,1.06,.002)
box('Desk',horizontal,3.77,-.36,.72,1.81,.55,.046,.012)
# Individually milled boards
box('Underlay',mat('Joint','644832'),2.48,-2.52,-.036,5.02,5.1,.044)
planks=[oak('Plank',(1,0),(U(.34,.49),U(.29,.43)),'white_oak_veneer',i) for i in range(16)]
for j in range(31):
 start=-U(.21,1.45)
 for k in range(5):
  a=max(.0,start);start+=U(1.23,1.72);b=min(start,4.96)
  if b>a:box('White oak',R.choice(planks),(a+b)/2,-.169*j-.0845,-.007+U(-.00011,.00011),b-a-.00088,.16808,.014,.0009)

# Window system, opening lights and casement hardware
glass=mat('Clear 6mm','edeff1',.037,1)
fr=node('Fresnel');fr.inputs[0].default_value=1.52
gMix=node('MixShader')
tr=node('BsdfTransparent');tr.inputs[0].default_value=(.976,.985,1,1)
link(fr.outputs[0],gMix.inputs[0]);link(tr.outputs[0],gMix.inputs[1]);link(bs.outputs[0],gMix.inputs[2]);link(gMix.outputs[0],nt.nodes['Material Output'].inputs[0])
link(ramp(noise(13),(.008,)*3,(.071,)*3),inp['Roughness'])
def louvre(x0,x1,z0,z1):
 x,z=(x0+x1)/2,(z0+z1)/2;a,h=x1-x0,z1-z0
 y=.038
 ob=box('Float glass',glass,x,y+.012,z,a-.024,.006,h-.021);ob.visible_shadow=False
 for offset,wd,dep,m,dy in [(0,.027,.073,dark,.013),(.023,.025,.046,dark,-.002),(.038,.006,.029,seal,.004),(.029,.004,.003,dark,-.026)]:
  for i in [-1,1]:
   box('Frame',m,x,y+dy,z+i*(h/2-offset),a-2*offset+wd,dep,wd,.0008)
   box('Jamb',m,x+i*(a/2-offset),y+dy,z,wd,dep,h-2*offset-wd,.0009)
 if h>.6:
  fx=x+a*.5-.025
  box('Strike',dark,fx,-.002,z-.023,.024,.031,.077,.006)
  rod(dark,(fx,-.011,z),(fx,-.047,z),.011)
  rod(dark,(fx,-.047,z+.004),(fx,-.057,z-.104),.007)
  for dz in [-.08,.306,-.303]:rod(seal,(x-a/2+.022,.005,z+dz),(x-a/2+.022,.005,z+dz+.061),.007)
for i in range(4):louvre(.134+.523*i,.134+.523*(i+1),.943,1.864)
for i in range(3):louvre(.134+.699*i,.134+.699*(i+1),1.864,2.3)
for i in range(2):louvre(3.08+.65*i,3.73+.65*i,1.,2.34)
for x in [.116,2.244]:box('Reveal',dark,x,.035,1.616,.026,.095,1.408,.002)
for z in [.93,2.307,1.863]:box('Threshold',dark,1.18,.041,z,2.126,.099,.027,.002)
ac=mat('Enamel','e7e3d7',.27)
box('Window unit',ac,1.882,.111,2.086,.62,.454,.386,.011)
box('Bezel',ac,1.882,-.12,2.086,.616,.042,.38,.009)
box('Air slot',seal,1.846,-.144,2.088,.522,.009,.333,.004)
for i in range(6):box('Scoop',dark,1.846,-.154,2.182+i*.0126,.517,.022,.004,.001).rotation_euler.x=.22
for i in range(28):box('Screen',ac,1.846,-.153,1.926+i*.00892,.522,.014,.005,.00074).rotation_euler.x=.123
for x in [1.588,1.677,1.765,1.852,1.939,2.021,2.105]:box('Screen',ac,x,-.15,2.044,.004,.015,.243,.001)
for z in [2.032,2.121]:rod(trim,(2.141,-.146,z),(2.141,-.163,z),.021)
box('Label',dark,2.141,-.142,2.208,.048,.003,.013,.001)
# Herringbone-woven area rug
cloth=mat('Handloom','b9aa91',.83)
co=node('VectorMath');co.operation='SCALE';co.inputs['Scale'].default_value=2.2;link(xyz(),co.inputs[0])
tex,rough,norm=textile('rough_linen',co.outputs[0])
link(ramp(tex,'978267','dfd4c4',.24,.66),inp[0])
bump(tex,.003,.64);inp['Sheen Weight'].default_value=.23
edge=textured('Binding','867356','c0aa8b',.76,7,287,.002)
box('Ground rug',cloth,1.073,-1.61,.007,1.615,2.28,.014,.006)
for sign in [-1,1]:
 for d in [.04,.051,.075]:
  x=1.073+sign*(.807-d)
  box('Woven stripe',edge,x,-1.61,.0141,.003 if d<.075 else .007,2.272,.0005,.0002)
 for j in [.044,.052]:box('Selvedge',edge,1.073,-1.61+sign*(1.14-j),.014,1.57,.002,.001)
 tassels=[]
 for i in range(781):
  x=.274+i*.00205;y=-1.61+sign*1.135
  dx=U(-.003,.003)+.002*sin(55*x)
  dy=U(.029,.041)+.007*cos(73*x)
  for j in range(3):
   tassels.append([(x,y,.009),(x+dx,y+.011*sign,.006),(x+dx*2+U(-.004,.004),y+dy*sign,.001,.53)])
 wire('Unbleached warp',cloth,tassels,.0006)
# Separate soft furnishing assets
import drapes,upholstery,tailor
drapes.build()
swatches=upholstery.build()
tailor.build(output.parent/'linen'/'study3',swatches,w,final)
import loadmap
loadmap.apply()
if w>=1152:
 tailor.topstitch()
 tailor.fiberwork(final or w>=1600)
import tabletop
tabletop.build()
# A quarter turn so the handle clears the books in the view from the dining area.
bpy.data.objects['GEO-table.morning coffee'].rotation_euler.z=-.27
if w>=800:exec((P/'loom.py').read_text(encoding='utf-8-sig'))
if (here/'details.py').exists():exec((here/'details.py').read_text(encoding='utf-8-sig'))
if (here/'view.py').exists():exec((here/'view.py').read_text(encoding='utf-8-sig'))
exec((here/'finish.py').read_text(encoding='utf-8-sig'))
# Clear spring afternoon
world=s.world=bpy.data.worlds.new('Afternoon')
world.use_nodes=True
bg=world.node_tree.nodes['Background']
bg.inputs[0].default_value=(.57,.734,1,1);bg.inputs[1].default_value=2.75
light('Sky through window',(1.18,.35,1.664),(1.1,-2.,1.15),2.18,(.651,.819,1),178,1.48).visible_glossy=False
light('Bedroom sky',(3.76,.25,1.6),(2.3,-1.8,.6),1.36,(.8,.86,1),47,1.37).visible_glossy=False
light('Sun',(3.31,8,5.16),(0,0,0),.025,(1,.816,.627),16.05,typ='SUN')
light('Bounce',(1.18,-4.91,1.85),(.85,-.6,1.31),2.21,(1,.957,.90),1.9,2.3)
cam=bpy.data.cameras.new('Perspective control');camera=bpy.data.objects.new('Room',cam);s.collection.objects.link(camera);s.camera=camera
cam.clip_start=.035;cam.sensor_fit='HORIZONTAL';cam.sensor_width=36
cam.dof.use_dof=True;cam.dof.aperture_blades=9
def frame(x,y,z,tx,lens,shift,stop,dist):
 ty=0;tz=z;cam.shift_y=shift
 camera.location=(x,y,z)
 camera.rotation_euler=(Vector((tx,ty,tz))-camera.location).to_track_quat('-Z','Y').to_euler()
 cam.lens=lens;cam.dof.focus_distance=dist;cam.dof.aperture_fstop=stop
frame(*map(float,args[3:11])) if len(args)>=11 else frame(1.917,-4.961,1.114,.446,22.61,-.061,4.6,2.787)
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

