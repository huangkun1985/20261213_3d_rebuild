import bpy,json,sys,re,collections
from mathutils import Vector
from pathlib import Path
base=Path(__file__).resolve().parents[2]
for i,room in enumerate(('Salon','Bedroom-A','Bedroom-B','Kitchen','Bath')):
 bpy.ops.wm.open_mainfile(filepath=str(base/'output'/('salon' if i==0 else 'home')/(room+'.blend')))
 groups=collections.defaultdict(list)
 for o in bpy.context.scene.objects:
  head=o
  while head.parent:head=head.parent
  label=lambda o:re.sub(r'\.\d{3,}$','',o.name)
  name=(label(head)+'|' if head!=o else '')+label(o)
  if o.type=='EMPTY':continue
  vs=[o.matrix_world@Vector(c) for c in o.bound_box]
  mn=[min(v[k] for v in vs) for k in range(3)]
  mx=[max(v[k] for v in vs) for k in range(3)]
  if o.type in ['LIGHT','CAMERA']:mn=mx=list(o.matrix_world.translation)
  groups[name].append([o.name,[round(t,4)for t in mn+mx],o.active_material.name if o.active_material else '',o.type,len(o.data.vertices) if o.type=='MESH' else 0])
 (base/f'output/day/{i}.json').write_text(json.dumps(groups,ensure_ascii=False),encoding='utf8')
 print(room,len(groups))

