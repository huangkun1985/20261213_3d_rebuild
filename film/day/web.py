"""Extract posed geometry from the five Cycles sets to a self contained stream for Three."""
from pathlib import Path
import bpy,sys,json,zlib,struct,collections
import numpy as np
base=Path(__file__).resolve().parents[2]
out=base/'output/day'
names=['Salon','Bedroom-A','Bedroom-B','Kitchen','Bath']
chunks=collections.defaultdict(list)
catalog={}
def assign(r,k,j,x,y,z):
 # room build step, owner (existing device), render family
 if r==0:
  if k==26 and y<-.6:return 10.4,''
  if k==30 and -.39<y<-.35 and x>1:return 9.13,''
  if 38<=k<=41:return 9.19,''
  if 42<=k<=59:return 9.31,''
  if 60<=k<=70:return 10.24,''
  if 82<=k<=111 and k!=93:return (9.55 if k<88 else 10.59),''
  if 113<=k<=118:return 10.68,''
  if 119<=k<=127 or 173<=k<=177:return 9.225,''
  if 128<=k<=134 and k!=129:return 9.56,'television'
  if 135<=k<=140:return 10.32,''
  if 141<=k<=143:return 10.4,''
  if 145<=k<=151 or k==29 and x<.53 and y<-2.84:return 9.8,'light0'
  if 159<=k<=172:return 9.13,''
  if k>=211 and k not in (266,269):return 9.76,''
 if r==1:
  if k in [63,64,65,66,67,68,70]:return 9.74,''
  if 78<=k<=98 and k not in (87,90,93,98):return (9.325 if k<88 else 9.658 if k<=90 else 10.04),''
  if 99<=k<=100:return 10.22,''
  if 101<=k<=107:return 9.05,''
  if k==113:return (9.65,'') if y<-.9 or z<.5 else (10.53,'') if z<1.08 else (9.35,'light2')
  if 108<=k<=116:return 9.35,'light2'
  if 121<=k<=127:return 10.33,''
  if 129<=k<=132 or k in [140,141,142]:return 9.65,''
  if 133<=k<=139:return 10.53,''
  if 143<=k<=144:return 9.236,''
 if r==2:
  if 62<=k<=74 and k!=67:return 9.73,''
  if 81<=k<=101 and k not in (90,93,96,101):return (9.371 if k<91 else 9.75 if k<=93 else 10.051),''
  if 102<=k<=103:return 10.234,''
  if k==106:return (9.61,'') if z<.74 else (10.48,'') if z<.927 else (10.49,'light1')
  if 104<=k<=111:return 9.61,''
  if 112<=k<=121 or 128<=k<=133:return 10.48,''
  if 122<=k<=127:return 10.49,'light1'
  if 134<=k<=139 and k!=138:return 9.987,''
  if k==140:return 9.33,''
  if k==141 and j in (80,81,89,90,93,94,95,99,100):return 9.33,''
  if 142<=k<=144:return 10.69,''
  if k>=149:return 10.865,''
 if r==3:
  if k in (28,37) and y<-.558 and y>-.62 and z<.83:return 7.569,''
  if k in (30,38,70,80):
   if x>1.166 and z<1.15 and z>.863 and y>-.142 and k in (30,70):return
   if x>1.404 or x<.023 or y<-.677 or (z>2.74) or (y>-.05 and .523<x<.665 and z>1.32):return
   if z<.829:return 7.569,''
   if x>1.06 and z<1.3:return (8.92,'kettle') if y<-.09 else (8.92,'kplug')
   if .68<x<1.1 and z<1.15:return 8.65,'stove'
   if .274<x<.386 and z<1.34:return 7.67,'tap3'
   if z>1.57 and x>.703 and z<1.769:return 8.42,'hood'
   if z>2.29:return 7.22,''
   return 10.34,''
  if 33<=k<=36 or k in (39,40,62,63,64):return (7.31 if k<=35 else 7.569),''
  if 41<=k<=51:return 7.22,''
  if 52<=k<=61:return 8.42,'hood'
  if 65<=k<=67:return 7.67,'tap3'
  if 73<=k<=79:return 8.65,'stove'
  if 81<=k<=86:return 8.92,'kettle'
  if 87<=k<=91:return
  if 68<=k<=72 or 92<=k<=101 or 136<=k<=146:return 10.34,''
 if r==4:
  if k==7:
   if abs(x)<.329 and z<2.42 and z>.873:return
   return 4,''
  if k in [18,20] or k==14 and y<2.39:
   if z>2.44 or y>2.38 or y<.33:return
   if x<0 or z>1.029 and x<.2:return 10.24,''
   if y>2.204:return 7.26,'toilet'
   if y>1.676:return 8.51,'heater'
   if y>.864:return (7.86,'tap4') if z<1.029 and abs(y-1.23)<.064 else (10.24,'')
   return 7.93,'shower'
  if 25<=k<=32:return 7.26,'toilet'
  if 33<=k<=42:return 7.52,''
  if k in (43,44):return 7.86,'tap4'
  if 45<=k<=47:return 7.78,'light4'
  if 48<=k<=55:return 8.51,'heater'
  if 56<=k<=58:return 7.93,'shower'
  if 59<=k<=60:return 4,''
  if 61<=k<=85 and k!=71:return 10.24,''
def shader(m,r,k):
 col=np.array([.66,.594,.483]);kind='matte';linked=False
 if m and m.use_nodes and (bs:=m.node_tree.nodes.get('Principled BSDF')):
  c=bs.inputs['Base Color'];col=np.array(c.default_value[:3]);linked=c.is_linked
  if linked:
   for n in m.node_tree.nodes:
    if n.type=='VALTORGB' and n.outputs[0].is_linked:
     cc=np.array([e.color[:3] for e in n.color_ramp.elements])
     if cc[0,0]!=cc[0,1]:col=cc.mean(0);break
  if bs.inputs['Metallic'].default_value>.49:kind='metal'
  elif bs.inputs['Sheen Weight'].default_value>.05:kind='linen'
  elif bs.inputs['Roughness'].default_value<.341:kind='glaze'
  if bs.inputs['Emission Strength'].default_value>0 and max(bs.inputs['Emission Color'].default_value[:3])>.1:kind='light'
 name=m.name if m else ''
 if m and any(t.type=='TEX_IMAGE' and t.image and any(a in t.image.name.lower() for a in ['veneer','wood','oak','walnut']) for t in m.node_tree.nodes if m.use_nodes):
  kind='wood';col=np.array([.47,.287,.142]) if not 'walnut' in name.lower() else np.array([.234,.108,.046])
 if r==0 and (43<=k<=70 or k in [38,170,264,267]) or r in (1,2) and (85<=k<104 and k not in [101,102,103] if r==1 else 88<=k<104):
  kind='linen'
 if r==0 and k in [43,46,48,51,54,57,170]:col=np.array([.78,.681,.54])
 if r==0 and k in [60,67]:col=np.array([.132,.163,.091])
 if r==0 and k in [65]:col=np.array([.853,.766,.609])
 if r==0 and k in [69]:col=np.array([.463,.144,.062])
 if r==0 and k in [84,86,87]:kind='wood';col=np.array([.276,.112,.041])
 if r==4 and k==7:kind='glaze';col=np.array([.233,.324,.234])*(.86+.25*(sum(map(ord,name))%11)/10)
 if r==4 and k==45 and 'Silvered' in name:kind='mirror';col=np.array([.71,.768,.744])
 if r==4 and k==68:kind='linen'
 if r==3 and k in [28,36,37]:col=np.array([.221,.287,.153])
 if r==0 and k in (264,267) or r==1 and k==67:kind='sheer';col=np.array([.869,.812,.701])
 catalog[(r,k,name)]=kind,','.join(str(round(float(v),2))for v in col)
 return kind,np.uint8(np.clip(col,0,1)**.5*255+.5)
def emit(r):
 bpy.ops.wm.open_mainfile(filepath=str(base/'output'/('salon' if not r else 'home')/(names[r]+'.blend')))
 groups=json.loads((out/f'{r}.json').read_text(encoding='utf8'))
 todo=[]
 for k,rows in enumerate(groups.values()):
  for j,(n,b,m,typ,count) in enumerate(rows):
   if typ not in ('MESH','CURVE'):continue
   o=bpy.data.objects[n]
   if o.hide_render:continue
   x,y,z=[(a+v)/2 for a,v in zip(b,b[3:])]
   info=assign(r,k,j,x,y,z)
   if info is None:continue
   for md in o.modifiers:
    if md.type=='SUBSURF':md.levels=0;md.show_viewport=False
    if md.type=='BEVEL':md.segments=min(2,md.segments)
   if typ=='CURVE':o.data.bevel_resolution=0;o.data.resolution_u=3
   todo.append((o,k,info))
 dg=bpy.context.evaluated_depsgraph_get()
 for o,k,info in todo:
  ev=o.evaluated_get(dg);me=ev.to_mesh()
  if not len(me.vertices):ev.to_mesh_clear();continue
  m=o.active_material;kind,col=shader(m,r,k)
  p=np.empty(3*len(me.vertices),'f');me.vertices.foreach_get('co',p)
  w=np.array(ev.matrix_world,dtype='f');x,y,z=(p.reshape(-1,3)@w[:3,:3].T+w[:3,3]).T
  pos=[(x,z,-y),(x+2.48,z,2.65-y),(x+2.48,z,-y),(2.38-x,z,6.796+y),(2.48+y,z,6.055+x)][r]
  p=np.stack(pos,axis=1)
  if r==4 and k==7:p[:,0]-=.023
  if r==4 and k==25:p[:,0]-=.012
  if r==0 and k in range(211,270):p[:,2]+=.046
  if r==3 and k in (92,93,94,95,96):p[:,0]-=.012
  ix=np.empty(3*len(me.loop_triangles),'i');me.loop_triangles.foreach_get('vertices',ix)
  ix=ix.reshape(-1,3)
  if np.linalg.det(w[:3,:3])<0:ix=ix[:,::-1]
  # quantized weld on cloth, leave contact hardware precise
  if len(p)>2900:
   step=.009 if len(p)>13000 else .005
   if r==0 and k in [264,267] or r==1 and k==67:step=.012
   if r==4 and k==68:step=.006
   keys=np.int64(np.round(p/step))@np.array([1,2048,4194304])
   _,inds,remap=np.unique(keys,return_index=True,return_inverse=True)
   ix=remap[ix];p=p[inds];a,b,c=ix.T;ix=ix[(a!=b)&(b!=c)&(c!=a)]
  if len(ix):chunks[(r,info[0],info[1],kind)].append((p,ix,col))
  ev.to_mesh_clear()
 print('web room',r,len(todo),flush=True)
for r in range(5):emit(r)
data=[];manifest=[]
for key,items in chunks.items():
 vs=[];colors=[];ids=[];size=0
 for p,ix,c in items:
  vs.append(p);colors.append(np.tile(c,(len(p),1)));ids.append(ix+size);size+=len(p)
 v=np.concatenate(vs);f=np.concatenate(ids)
 manifest.append([*key,len(v),len(f)])
 data.append(np.rint(v*4600).astype('<i2').tobytes()+np.concatenate(colors).tobytes()+f.astype('<u4').tobytes())
h=json.dumps(manifest).encode()
raw=struct.pack('<I',len(h))+h+b''.join(data)
(base/'assets/day/home.bin').write_bytes(zlib.compress(raw,7))
(out/'materials.txt').write_text('\n'.join(str(k)+' '+str(v) for k,v in catalog.items()),encoding='utf8')
print(len(raw),len(manifest),sum(row[-1] for row in manifest))

