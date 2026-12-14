"""Canton Road / double-frame exposure sheet, 12 poses per second."""
import bpy,sys,json,math,os,time
from mathutils import Vector,Matrix,Euler
from pathlib import Path
from math import sin,cos,pi
base=Path(__file__).resolve().parents[2]
out=base/'output/day'
names=['Salon','Bedroom-A','Bedroom-B','Kitchen','Bath']
args=sys.argv[sys.argv.index('--')+1:]
dest=out/args[0]
dest.mkdir(exist_ok=True)
width=int(args[1]);spp=int(args[2])
cuts=[0,4,8,12,16,20,24,26,30,34,38,42,46,52,54,60]
scenes=[0,4,4,3,0,0,0,1,4,3,1,2,0,0,0]
def sat(a):return min(1,max(a,0))
def smooth(x): x=sat(x);return x*x*(3-2*x)
def shotcam(i,p):
 q=smooth(p)
 # Horizontal 36mm sensor with vertical gate extended for portrait
 def view(x,y,z,a,b,h,lens,focus,stop=6.3,shift=0):
  camera.location=(x,y,z);camera.rotation_euler=(Vector((a,b,h))-camera.location).to_track_quat('-Z','Y').to_euler()
  cam.lens=lens;cam.sensor_width=36;cam.sensor_fit='HORIZONTAL';cam.shift_y=shift;cam.shift_x=0
  cam.dof.focus_distance=focus;cam.dof.aperture_fstop=stop
 if i==1:view(1.52,-4.88,1.29,1.09,-.05,1.29,42,3.46,6,-.078)
 if i in (2,3,9):
  t=q if i==9 else 0
  view(-.18,-.141+.185*t,1.21,.113,2.33,1.21,36.8-3*t,1.91,6.5,-.041)
 if i==4:view(.454+.325*q,-2.21,1.3,.739,-.14,1.3,29.5,1.829,6,-.034)
 if i==5:view(1.943,-4.677,1.358,.632,-.197,1.358,42,3.18,6,-.098)
 if i==6:view(.658,-4.885,1.65,1.452,-.872,.955,38.5,3.16,6,-.124)
 if i==7:view(.317+.284*q,-4.893,.642,1.14,-3.55,.083,42,1.551,4,-.11)
 if i==8:view(.662+.582*q,-3.56,1.193,1.387,-.16,1.193,38.5,2.99,6,-.035)
 if i==10:view(.907-.474*q,-2.308,1.294,.708+.222*q,-.11,1.294,27.47,1.74,5.6,-.025)
 if i==11:view(1.4,-3.775,1.21,1.37,-.154,1.21,40.37,2.835,5.6,-.024)
 if i==12:view(-1.173,-1.61,1.311,1.65,-1.184,1.311,33.31,2.74,5.6,-.017)
 if i==13:view(1.528,-4.886,1.241,1.121,-.079,1.241,40.54,3.09,5.6,-.072)
 if i==14:view(1.787+.192*q,-2.832,.853,.998,-1.578,.423,47.3,1.294,2.45,-.022)
 if i==15:view(1.39+.241*q,-4.094-.857*q,1.037+.117*q,1.115,0,1.037+.117*q,41.22,2.977,5,-.081)
def load(r):
 global s,cam,camera,classes,show,lights,bg,exposure,sky
 bpy.ops.wm.open_mainfile(filepath=str(base/'output'/('salon' if not r else 'home')/(names[r]+'.blend')))
 s=bpy.context.scene;camera=s.camera;cam=camera.data
 prefs=bpy.context.preferences.addons['cycles'].preferences;prefs.compute_device_type='OPTIX';prefs.refresh_devices()
 for d in prefs.devices:d.use=d.type=='OPTIX' and '4090' in d.name
 print('GPU',[d.name for d in prefs.devices if d.use],flush=True)
 assert any(d.use for d in prefs.devices)
 c=s.cycles;c.device='GPU';c.samples=spp;c.use_adaptive_sampling=False;c.seed=28;c.use_animated_seed=False
 c.denoiser='OPTIX';c.use_denoising=True;c.denoising_input_passes='RGB_ALBEDO_NORMAL'
 c.max_bounces=9;c.diffuse_bounces=6;c.glossy_bounces=4;c.use_auto_tile=False
 ren=s.render;ren.resolution_x=width;ren.resolution_y=round(width*16/9);ren.use_persistent_data=True
 ren.image_settings.file_format='PNG';ren.image_settings.color_depth='8';ren.image_settings.color_mode='RGB';ren.image_settings.compression=10
 ren.use_motion_blur=False;ren.fps=12
 s.render.use_simplify=True;s.render.simplify_subdivision_render=1
 classes=json.loads((out/f'{r}.json').read_text(encoding='utf8'))
 show=[];lights=[]
 exposure=s.view_settings.exposure
 bg=s.world.node_tree.nodes.get('Background');sky=bg.inputs[1].default_value
 for k,(nm,rows) in enumerate(classes.items()):
  for j,(n,b,m,typ,count) in enumerate(rows):
   o=bpy.data.objects[n]
   if o.hide_render or typ=='CAMERA':continue
   if typ=='CURVES' or 'Microfibre' in n or (r==0 and k in [71,112]):o.hide_render=True;continue
   x,y,z=[(a+b0)/2 for a,b0 in zip(b,b[3:])]
   show.append((o,k,j,x,y,z,o.location.copy(),o.active_material))
   if typ=='LIGHT': lights.append((o,o.data.energy,o.data.color[:],o.rotation_euler.copy()))
def lighttime(i,u):
 dusk=smooth((u-.22)/.73) if i==15 else 0
 day=.82+.24*sin(pi*u) if i!=15 else 1-.954*dusk
 if i==3:day*=1-.86*math.exp(-((u-.292)*17)**2)
 bg.inputs[1].default_value=sky*day
 s.view_settings.exposure=exposure+.14-.21*cos(u*2*pi)+(.45*dusk if i==15 else 0)
 for o,e,col,rot in lights:
  a=o.data;n=o.name.lower()
  if a.type=='SUN':
   o.rotation_euler=rot
   o.rotation_euler.rotate_axis('Y',0)
   o.rotation_euler.rotate(Euler((-.18+.36*u,0,(-.5+.977*u) if i!=15 else .72*u),'XYZ'))
   a.color=(1,.85-.32*u,.695-.38*u)
   a.energy=e*day*(1-dusk)*(.6+.42*sin(pi*u))*(.57 if i==1 else 1)
  elif any(w in n for w in ('daylight','sky','bounce','spill','raking','canopy')) and 'cove' not in n:
   a.energy=e*day
   a.color=(col[0]*(1-.55*dusk),col[1]*(1-.25*dusk),col[2])
  elif i==15:
   a.energy=e*(.44+3.61*smooth((u-.34)*3.6))
 if i==15:
  practical.data.energy=24*smooth((u-.378)/.37)
  for slot,e in distant:slot.default_value=e*(1-.965*dusk)
def mat(name,col,noise=0):
 m=bpy.data.materials.new(name);m.use_nodes=True
 t=m.node_tree;p=t.nodes.get('Principled BSDF')
 p.inputs[0].default_value=(*col,1);p.inputs['Roughness'].default_value=.79
 if noise:
  a=t.nodes.new('ShaderNodeTexNoise');a.inputs['Scale'].default_value=noise;a.inputs['Detail'].default_value=6
  coord=t.nodes.new('ShaderNodeNewGeometry')
  t.links.new(coord.outputs[0],a.inputs[0])
  b=t.nodes.new('ShaderNodeValToRGB')
  for el,v,fac in zip(b.color_ramp.elements,[.31,.68],[.693,1.139]):el.position=v;el.color=(*(l*fac for l in col),1)
  t.links.new(a.outputs[0],b.inputs[0]);t.links.new(b.outputs[0],p.inputs[0])
  bump=t.nodes.new('ShaderNodeBump');bump.inputs['Distance'].default_value=.014
  t.links.new(a.outputs[0],bump.inputs['Height']);t.links.new(bump.outputs[0],p.inputs['Normal'])
 return m
def box(name,m,pt,dims):
 bpy.ops.mesh.primitive_cube_add(size=1,location=pt);o=bpy.context.object;o.name=name;o.scale=dims;o.data.materials.append(m)
 return o
def line(m,a,b,rad):
 v=Vector(b)-Vector(a)
 bpy.ops.mesh.primitive_cylinder_add(radius=rad,depth=v.length,vertices=24,location=Vector(a)+v*.5)
 o=bpy.context.object;o.rotation_euler=v.to_track_quat('Z','Y').to_euler();o.data.materials.append(m);return o
def prep(i):
 global basecoat,old,cement,coat,seal,add,roller,water,panel
 cement=mat('Mortar',(.304,.27,.221),10);old=mat('Worn lime',(.529,.427,.29),3.6)
 basecoat=mat('Skim',(.681,.638,.568),2.8);seal=mat('Waterproof',(.087,.218,.249),17)
 coat=mat('Ivory',(.845,.779,.635),0)
 global practical,distant
 add=[];roller=[]
 if i==15:
  distant=[]
  for m in bpy.data.materials:
   if m.name.startswith('Kowloon'):
    a=m.node_tree.nodes.get('Principled BSDF').inputs['Emission Strength']
    distant.append((a,a.default_value))
  data=bpy.data.lights.new('Ceiling fixture','AREA');data.energy=0;data.size=1.44;data.color=(1,.574,.32)
  practical=bpy.data.objects.new('Ceiling fixture',data);s.collection.objects.link(practical);practical.location=(1.32,-2.35,2.748)
 if i in [1,5,6,7]:
  box('Edge',cement,(1.19,0,-.025),(2.41,.031,.056))
 if i in [8,11,12]:
  board=next(v[-1] for v in show if v[0].name.startswith('Ash'))
  if i==8:
   box('Screed',cement,(1.24,-1.274,-.017),(2.489,2.56,.005))
   box('Edge',cement,(1.24,.01,-.012),(2.5,.03,.025))
   box('Edge',cement,(2.483,-1.28,-.011),(.015,2.56,.023))
  if i==11:
   for j in range(8):box('Front boards',board,(1.24,-2.635-j*.17,-.008),(2.49,.169,.016))
  if i==12:
   for j in range(15):
    box('Front boards',board,(-.85,-.085-.17*j,-.008),(1.7,.169,.016))
   box('Top',next(v[-1] for v in show if v[1]==1),(-.85,-1.27,2.85),(1.7,2.55,.12))
   for y in (-2.61,.06):box('Return',coat,(-.85,y,1.395),(1.7,.12,2.79))

 if i in (2,3):
  # Pressure lines, sleeved drops and drainage before enclosure
  cu=mat('Copper',(.55,.22,.113));blue=mat('Cold',(.031,.14,.29));waste=mat('Waste',(.242,.24,.215))
  for j,m in enumerate((cu,blue)):
   x=.731-.037*j;z=.18+j*.061
   add.append((line(m,(x,2.46,z),(x,.513,z),.012),.08+j*.076,.743))
   for k,y in enumerate([1.984,1.266,.527]):
    yy=y+j*.081
    add.append((line(m,(x,yy,z),(x,yy,[1.23,.66,.825][k]),.012),.234+.065*k+.036*j,.743))
    add.append((line(m,(x,yy,[1.23,.66,.825][k]),(.752,yy,[1.23,.66,.825][k]),.012),.252+.065*k+.036*j,.743))
  for j in range(4):
   add.append((line(waste,(.11,2.46-.117*j,.054),(.11,2.346-.117*j,.054),.047),.141+.058*j,.725))
  for j in range(9):
   add.append((box('Sleeve',waste,(.74,2.22-j*.216,.207),(.019,.025,.134)),.435+j*.016,.743))
  for j in range(8):
   add.append((box('Mortar return',cement,(.718,2.325-j*.31,.655),(.097,.311,1.31)),.7+j*.022,.974))
  if i==3:
   for ob,aa,bb in add:ob.hide_render=True
   add.clear()
  if i==3:
   for obj in list(s.objects):
    if obj.type=='MESH' and obj.name.startswith(('Cylinder','Sleeve','Mortar return')):obj.hide_render=True
  water=box('Flood test',mat('Test',(.044,.106,.138)),(0,1.2,.001),(1.499,2.37,.017))
  bs=water.active_material.node_tree.nodes.get('Principled BSDF');bs.inputs['Roughness'].default_value=.093;bs.inputs['Metallic'].default_value=.63
  add.append((water,.18 if i==3 else 2,.397))
 if i in (4,10):
  veneer=mat('Birch',(.53,.354,.205),24)
  for j,x in enumerate([.037,.355,.727,1.008,1.343]):
   add.append((box('Web',veneer,(x,-.291,.459),(.017,.515,.727)),.77+.022*j if i==4 else 0,2))
  for j,z in enumerate([.108,.454]):
   add.append((box('Shelf',veneer,(.69,-.291,z),(1.319,.516,.018)),.761+.035*j if i==4 else 0,2))
 if i==4:
  box('Substrate',cement,(.71,-1,-.062),(4.6,2.8,.065))
 if i in (1,5):
  # Old flooring, three-dimensional paint passes, keyed to each roller stroke
  if i==1:
   wood=mat('Ash grey',(.22,.19,.163),4)
   for j in range(30):
    for k in range(2):
     x0=[0,.87+.47*(j%2),2.38]
     add.append((box('Old vinyl',wood,((x0[k]+x0[k+1])/2,-.169*j-.0845,-.007),(x0[k+1]-x0[k]-.0015,.167,.014)),0,.19+.0117*((29-j)*2+k)))
  else:
   steel=mat('Stem',(.19,.163,.124));paint=mat('Fleece',(.9,.84,.75),48)
   roller=[line(paint,(.042,-.136,0),(.042,.136,0),.041),line(steel,(.042,-.16,0),(.042,.143,0),.005),line(steel,(.042,-.16,0),(.2,-.16,0),.005),line(steel,(.2,-.16,0),(.271,0,-.146),.006),line(steel,(.271,0,-.146),(.452,0,-.617),.015)]
   roller=[(o,o.location.copy()) for o in roller]
   for j in range(19):
    add.append((box('Roll',coat,(.001,-.13265-j*.26525,1.395),(.0015,.26529,2.79)),j,3))


def dressing(i,u):
 for o,a,b in add:
  if i!=5:o.hide_render=not (a<=u<b)
  else:
   f=sat((u-.14)*24-a)
   o.hide_render=f<=0
   o.scale.z=max(.0001,2.79*f)
   o.location.z=2.79*(.5*f if a%2==0 else 1-.5*f)
 if i==5:
  a=(u-.14)*24;j=int(a);z=max(.628,min(2.74,2.79*((a-j) if j%2==0 else 1-(a-j))))
  for o,v in roller:
   o.hide_render=not 0<=a<19
   o.location=v+Vector((0,max(-4.875,-.133-j*.26525),z))
 for o,k,j,x,y,z,loc,orig in show:
  start=-1;drop=0;lift=0;finish=orig
  if i in (1,5,6,7,13):
   if k==26 and y<-.5:start=.379 if i==13 else 2
   if k==30 and y<-.15:start=.149 if i==13 else 2
   if k==23:finish=cement if i<13 else orig
   if k in [1,6,7,8,12,14]:
    if i==1:finish=old if u<.89 else cement
    if i==5:finish=cement if u<.12 else (basecoat if k==1 or u<.74 else orig)
   if k==24:
    start=2
    if i in [6,7]:
     start=(-y-.0845)/.169*.043+min(2.4,x)*.011
     drop=.065;lift=.058
     if i==7:start=(start-1)*2
    if i==13:start=-1
   if k in [13,205]:
    start=.78+.026*j if i==7 else -1 if i==13 else 2
    if i==1:start=-1 if u<.15 else 2
   if k in [21,22]:start=-1 if i==13 else 2
   if k==29 and y<-.19: start=.51 if x<.7 else .182 if y>-.8 else .12
   if 38<=k<=151 or 153<=k<=177 or k>=211 or k in [187,188,189] or (k==29 and y<-.19):
    if i!=13:start=2
    elif k in [38,39,40,41,112]:start=.408
    elif k in range(42,48):start=.459 if k<=45 else .501
    elif 48<=k<=59:start=.546+.048*((k-48)//3);lift=.041;drop=.045
    elif 60<=k<=64:start=.826
    elif 65<=k<=70:start=.703+.042*((k-65)//2);lift=.054;drop=.04
    elif 82<=k<=111:start=.858 if k<88 else (.909 if k<97 else .944);lift=.062 if k<=87 else .026;drop=.041
    elif 113<=k<=118:start=.576
    elif 119<=k<=127:start=.108+.016*(k-119)
    elif 128<=k<=136:start=.287 if k<135 else .333
    elif 137<=k<=140:start=.879
    elif 141<=k<=144:start=.379
    elif 145<=k<=158:start=.51
    elif 159<=k<=169:start=.038+.013*(k-159)
    elif 170<=k<=172:start=.231
    elif 173<=k<=177:start=.253
    elif k>=211:start=.34 if k<264 else .387
  elif i in (2,3,9):
   if i!=9:
    if k in [2,4,6,25]:
     finish=cement
     if i==3 and (k==2 or u>.116):finish=seal if k!=25 or u<.635 else orig
    if k==25:start=.931 if i==2 else -1
    if k in [3,5,7,8,26,59,60]:
     start=2
     if i==3:
      if k==3:start=.808+(2.48-y)*.064+(x+.755)*.02
      elif k==5:start=.535+.089*z+.023*(2.48-y)
      elif k==7:start=.403+.119*z+.041*(x+.755)
      else:start=.798 if k in [8,26] else .98
    if k in [16,17,18,19,20,23,24] or (k>=27 and k not in [59,60,86,87,88,89]) or (k==14 and y<2.4):start=2
   else:
    if k in (16,17,19): start=.509
    if k==24:start=.779
    if 27<=k<=32:start=.043 if k<=29 else .095 if k==30 else .137
    if 33<=k<=41:start=.204 if k<38 else .271
    if 42<=k<=44:start=.314 if k==42 else .365
    if 45<=k<=47:start=.419
    if 48<=k<=55:start=.548 if k<=51 else .599
    if 56<=k<=58:start=.656
    if 61<=k<=85:start=.708 if k<65 else .813 if k<68 else .851 if k<72 else .911
    if k in [18,20] or k==14 and y<2.4:
     if y>2.35:start=.509
     elif x<0:start=.779 if y<.42 else .708
     elif y>2.19:start=.095
     elif y>1.658:start=.599
     elif y>.874:start=.365
     else:start=.656
     if x<-.42 and z>1.521:start=.911
     if x<-.42 and y>.49 and z<1.52:start=.708
     if z>2.44:start=-1
     if x>.25 and .91<y<1.6 and z>1.082:start=.911
     if x>.18 and 2.16<y<2.35 and z>.836:start=.911
     if x>0 and 1.679<y<2.17 and z>1.613:start=.548
     if y>2.35:start=.509
  elif i in (4,10):
   if k==34:
    o.location.y=-.04
    finish=basecoat
   if i==4:
    if k==10:start=.329+.088*(-y)+.025*x;lift=.036;drop=.039
    if k in (11,12,13):start=.02+.135*(z-.87)+.07*x
    if k in (41,45,48,49,50,51):start=.537 if x<.71 else .612
    if k in (46,47,42,43,44):start=.649 if k!=43 else .654+.095*(x-.713)
    if 33<=k<=35:start=.748+.027*(k-33)
    if k in (39,40):start=.899 if k==39 else .96
    if (k==28 and z<.83 and x>.02) or (k==37 and x>.02) or k in (36,38) or 52<=k<=101 or 127<=k<=146:start=2
    if k==30 and y<-.042 and z<2.7 and .047<x<1.397:start=2
    if k==120:finish=cement
   if i==10:
    if k in (28,36,37) and z<.83 and x>.02:start=.11+.055*int(x/.34)
    if k in (38,30,70,80) and x<1.41:
     if x>1.64:start=.889
     elif .04<x<1.36 and z<2.67 and y<-.045:
      start=.362 if z<.822 else .84
      if z>1.57:start=.204
      if x<.4 and z>1.079:start=.128
    if 52<=k<=61:start=.204
    if 62<=k<=67:start=.043 if k<=64 else .128
    if 68<=k<=72:start=.835
    if 73<=k<=75:start=.424
    if 76<=k<=86:start=.841 if k<81 else .882
    if 87<=k<=91:start=.47
    if 92<=k<=94:start=.536
    if 95<=k<=101:start=.804
    if 127<=k<=132:start=.619 if k<131 else .891
    if 136<=k<=146:start=.744 if k<140 else .84 if k<145 else .934
   if k in (38,30,70,80) and z<2.69:
    if x>2 and -1.64<y<-.87 and z<1.95:start=2 if i==4 else .891
    if .039<x<1.397 and y<-.039:
     if y>-.05 and .5<x<.66 and z>1.35:pass
     elif z>2.26:start=.731 if i==4 else -1
     elif z<.83 and y<-.56:start=2 if i==4 else .362
     elif x<.376 and .651<z<.828:start=2 if i==4 else .043
     elif .266<x<.4 and .849<z<1.248:start=2 if i==4 else .128
     elif 1.585<z<1.832 and x>.68:start=2 if i==4 else .204
     elif z<1.584:start=2 if i==4 else (.882 if x>1.06 and z<1.22 else .841)
    if k==30 and abs(x-1.226)<.05 and y>-.061 and 1.067<z<1.164:start=2 if i==4 else .879
   if k==91:start=2 if i==4 else .882
   if k in [97,98]:start=2 if i==4 else .856
  elif i in (8,11):
   if i==8:
    if k==76:finish=cement
    if k==77:start=-y*.114+.013*x;lift=.057;drop=.046
    if k in [3,4,11,12]:start=.359
    if k==101:start=.384
    if k==102:start=.401+.12*x
    if 103<=k<=120:start=.74 if k<=107 else .859
    if 129<=k<=132:start=.779
    if 140<=k<=142:start=.781 if k==140 else .864
    if k in range(78,101) or 121<=k<=128 or 133<=k<=139 or 63<=k<=70 or k>=143:start=2
    if k==113:start=(.864 if y<-.7 else .779 if z<.48 else 2 if z<1.1 else .859)
   else:
    if 78<=k<=87:start=.027 if k==78 else .089 if k<84 else .168
    if 88<=k<=90:start=.243;lift=.071;drop=.06
    if 91<=k<=95:start=.359
    if 96<=k<=98:start=.612
    if k in (99,100):start=.42+.039*j;lift=.046;drop=.038
    if 121<=k<=128:start=.713
    if 133<=k<=139 or k==113 and -.7<y<-.22 and .48<z<1.1:start=.824
    if k>=143:start=.297
    if 63<=k<=70:start=.764
  elif i==12:
   if 62<=k<=74:start=.038
   if 81<=k<=90:start=.099 if k<87 else .204
   if 91<=k<=93:start=.427;lift=.061;drop=.052
   if 94<=k<=98:start=.514
   if 99<=k<=101:start=.645
   if k in [102,103]:start=.553+.055*j;lift=.049;drop=.046
   if 104<=k<=111:start=.142 if k in (105,107) else .192 if k==104 else .253 if k<110 else .285
   if 112<=k<=121:start=.73 if k<=115 else .819
   if 122<=k<=127:start=.677
   if 128<=k<=133:start=.843
   if k==106:start=.142 if z<.571 else .253 if z<.74 else .677 if x<.901 else .843
   if 134<=k<=139:start=.37
   if 140<=k<=141:start=.324
   if k==142:start=.424+.021*j
   if 143<=k<=144:start=.686+.013*j
   if k>=149:start=.913;lift=.055;drop=.064
  o.hide_render=u<start
  if finish and o.active_material!=finish:o.active_material=finish
  if drop:
   o.location.z=loc.z+lift*(1-smooth((u-start)/drop))
def run(i):
 r=scenes[i-1];a,b=cuts[i-1]*12,cuts[i]*12
 if len(args)>4 and args[4]!='all':
  poses=sorted(set([a+round(float(t)*(b-a-1)) for t in args[4].split(',')]))
 else:poses=range(a,b)
 todo=[n for n in poses if not (dest/f'{n:04d}.png').exists()]
 if not todo:return
 load(r);prep(i)
 for n in todo:
  u=(n-a)/(b-a-1)
  shotcam(i,u);lighttime(i,u);dressing(i,u)
  s.render.filepath=str(dest/f'{n:04d}.png')
  print('POSE',i,n,time.time(),flush=True)
  bpy.ops.render.render(write_still=True)
for i in map(int,args[3].split(',')):run(i)
