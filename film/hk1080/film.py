"""1080 x 1920 revision. Build from original production scenes, leaving the day cut intact."""
from pathlib import Path
here=Path(__file__).resolve().parent
exec((here.parent/'day'/'day.py').read_text(encoding='utf8').split('def run(i):')[0])
import random
originals=shotcam,lighttime,prep,dressing
def lamp(name,pt,target,power,col,size,start,cone=None):
 data=bpy.data.lights.new(name,'SPOT' if cone else 'AREA')
 if cone:
  data.spot_size=math.radians(cone);data.spot_blend=.85;data.shadow_soft_size=size
 else:data.size=size
 data.color=col;data.energy=0
 ob=bpy.data.objects.new(name,data);s.collection.objects.link(ob);ob.location=pt
 ob.rotation_euler=(Vector(target)-Vector(pt)).to_track_quat('-Z','Y').to_euler()
 ob.visible_glossy=False
 practicals.append((data,power,start))

def city_setup():
 global windows,facades,practicals
 windows=[];facades=[];practicals=[]
 # Change the actual glazing faces of the existing facade. Group panes by flat.
 rng=random.Random(767)
 rooms={}
 for ob,k,j,x,y,z,loc,m in show:
  if k!=152:continue
  tree=m.node_tree;bs=tree.nodes.get('Principled BSDF')
  inp=bs.inputs['Emission Color'];baseTint=inp.links[0].from_socket
  tint=tree.nodes.new('ShaderNodeMixRGB');tint.blend_type='MULTIPLY'
  tree.links.new(baseTint,tint.inputs[1]);tint.inputs[2].default_value=(.086,.258,.88,1);tint.inputs[0].default_value=0
  tree.links.new(tint.outputs[0],inp)
  power=bs.inputs['Emission Strength'];facades.append((tint.inputs[0],power,power.default_value))
  geo=ob.data
  for face in geo.polygons:
   if face.normal.y>-.99:continue
   xyz=[geo.vertices[i].co for i in face.vertices]
   width=max(a.x for a in xyz)-min(a.x for a in xyz)
   height=max(a.z for a in xyz)-min(a.z for a in xyz)
   if not (.56<width<.70 and 1.64<height<1.72):continue
   cx,cy,cz=face.center
   row=0 if cy<28 else 1 if cy<45 else 2
   bay=round((cx-[-11.585,1.61,-19.5][row])/3.73)
   room=(row,bay,round(cz,2))
   if room not in rooms:
    rooms[room]=(rng.random()<.55,rng.choice([(1,.62,.31),(1,.77,.52),(.65,.81,1),(1,.48,.178)]),rng.uniform(.14,.64),rng.uniform(.42,.73))
   lit,c,w,on=rooms[room]
   if not lit or rng.random()<.24:continue
   g=m.copy();g.name='Occupied | %s'%str(room)
   gt=g.node_tree;gb=gt.nodes.get('Principled BSDF')
   em=gb.inputs['Emission Color']
   mix=gt.nodes.new('ShaderNodeMixRGB');mix.inputs[0].default_value=0
   gt.links.new(em.links[0].from_socket,mix.inputs[1]);mix.inputs[2].default_value=(*c,1)
   gt.links.new(mix.outputs[0],em)
   v=gb.inputs['Emission Strength']
   windows.append((mix.inputs[0],v,v.default_value,w*rng.uniform(.58,1.15),on))
   geo.materials.append(g);face.material_index=len(geo.materials)-1
 print('City lit panes',len(windows),flush=True)
 lamp('Diffuse ceiling return',(1.35,-2.13,2.31),(1.35,-2.13,2.8),7,(.83,.911,1),2.22,.33)
 lamp('Art wash',(.67,-1.6,2.716),(.019,-1.53,1.44),25,(1,.794,.592),.078,.40,76)
 lamp('Table pool',(1.28,-2.39,2.725),(1.24,-1.99,.37),68,(1,.861,.711),.095,.43,59)
 lamp('Bedroom doorway',(3.11,-1.85,2.47),(2.25,-1.71,0),14,(1,.77,.556),.71,.5)
 lamp('Curtain graze',(1.18,-.315,2.296),(1.18,-.29,.72),2,(1,.80,.57),1.54,.53)
 lamp('Ledge glow',(1.17,-.46,.40),(1.18,-.11,.91),2.1,(1,.77,.55),.86,.57)
def evening(p):
 # Sun sets first, skylight becomes blue, neighbours and local lights come up independently.
 dark=smooth((p-.105)/.735);tw=smooth((p-.178)/.48)
 day=math.exp(-6.74*dark)
 bg.inputs[1].default_value=sky*day
 s.view_settings.exposure=exposure+.08+.57*dark
 for o,e,col,rot in lights:
  a=o.data;n=o.name.lower()
  if a.type=='SUN':
   o.rotation_euler=rot;o.rotation_euler.rotate(Euler((-.17+.41*p,0,.82*p),'XYZ'))
   a.energy=e*(1-smooth((p-.15)/.41))*.93
   a.color=(1,.81-.43*tw,.61-.45*tw)
  elif 'sky' in n:
   a.energy=e*(.96*day+.017*tw);a.color=(.65-.416*tw,.819-.365*tw,1)
  elif 'reading' in n:
   a.energy=e*(.5+1.52*smooth((p-.34)/.19));a.color=(1,.756,.538)
  elif 'cove' in n:
   a.energy=e*(.5+.94*smooth((p-.35)/.15));a.color=(1,.762,.49)
  else:
   a.energy=e*(.91+1.15*tw);a.color=(.85,.931,1)
 for a,w,t in practicals:a.energy=w*smooth((p-t)/.185)
 for factor,power,e in facades:
  factor.default_value=tw
  power.default_value=e*(.997*day+.003)
 for factor,power,e,brightness,on in windows:
  glow=smooth((p-on)/.088)
  factor.default_value=tw
  power.default_value=e*day+brightness*glow
exec((here/'room.py').read_text(encoding='utf8'))
exec((here/'timing.py').read_text(encoding='utf8'))
def run(i):
 r=scenes[i-1];a,b=cuts[i-1]*12,cuts[i]*12
 count=poses[i-1]
 ids=list(range(count if i!=15 else count-5))
 if len(args)>4 and args[4]!='all':ids=[int(n) for n in args[4].split(',')]
 todo=[j for j in ids if not (dest/f'{i:02d}-{j:03d}.png').exists()]
 if not todo:return
 load(r)
 if r==4:narrow()
 prep(i)
 if i==15:city_setup()
 s.cycles.samples=56 if i in [14,15] else spp
 s.cycles.use_adaptive_sampling=True
 s.cycles.adaptive_threshold=.045 if i in [14,15] else .055
 s.cycles.adaptive_min_samples=14 if i in [14,15] else 10
 for j in todo:
  u=j/(count-1)
  if i==15:
   u=sat(j/(count-6));shotcam(i,u);evening(u);dressing(i,u)
  else:animate(i,u,(b-a)*j/count)
  s.render.filepath=str(dest/f'{i:02d}-{j:03d}.png')
  start=time.perf_counter()
  bpy.ops.render.render(write_still=True)
  print('DONE',i,j,round(time.perf_counter()-start,3),flush=True)
if (here/'assembly.py').exists():exec((here/'assembly.py').read_text(encoding='utf8'))
for i in map(int,args[3].split(',')):run(i)
