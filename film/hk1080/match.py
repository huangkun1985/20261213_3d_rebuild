"""Portrait gates for the four listing photographs, in metres. Run on copies in memory."""
from pathlib import Path
here=Path(__file__).resolve().parent
exec((here.parent/'day'/'day.py').read_text(encoding='utf8').split('def run(i):')[0])
def foyer():
 # The salon still used a blind return behind its camera. Join the entry area from Kitchen.
 paint=next(m for o,k,j,x,y,z,l,m in show if k==2)
 for o,k,j,x,y,z,l,m in show:
  if k==2:o.hide_render=True
 entry=json.loads((out/'3.json').read_text(encoding='utf8'))
 src=base/'output/home/Kitchen.blend'
 use=[n for k,group in enumerate(entry.values()) if k in [5,7,8,9,150] or 112<=k<=132 for n,b,m,typ,count in group if k not in [7,8,9,119] or b[0]>1]
 with bpy.data.libraries.load(str(src),link=False) as (lib,data):
  data.objects=use
 mat=Matrix.Translation((2.38,-6.708,0))@Matrix.Rotation(pi,4,'Z')
 for o in data.objects:
  if not o: continue
  s.collection.objects.link(o)
 bpy.context.view_layer.update()
 for o in data.objects:
  if o and not o.parent:
   o.matrix_world=mat@o.matrix_world
   if o.type=='LIGHT':o.data.energy=15
 bpy.context.view_layer.update()
 def wall(x0,x1,y0,y1,z0,z1):
  box('Entry',paint,((x0+x1)/2,(y0+y1)/2,(z0+z1)/2),(x1-x0,y1-y0,z1-z0))
 wall(.918,2.391,-5.163,-5.04,0,2.79)
 wall(-.05,.918,-5.163,-5.04,2.258,2.79)
 wall(-.092,.048,-6.725,-5.15,0,2.79)
 wall(.018,.947,-6.821,-6.706,0,2.79)
 wall(.03,.955,-6.71,-6.49,2.139,2.79)
 wall(-.04,.941,-5.08,-4.993,-.047,-.002)
 wall(.973,1.01,-6.694,-5.506,0,2.79)
 wall(.91,2.36,-5.042,-5.024,0,.077)
exec((here/'room.py').read_text(encoding='utf8'))
for n in map(int,args[3].split(',')):
 load([0,0,1,4][n-1])
 if n==2:foyer()
 if n==4:narrow()
 pt,yaw,pitch,roll,lens,focus=[
 ((.67,-4.982,1.31),-.261,-.125,.063,23.1,3.41),
 ((1.57,-.493,1.69),2.851,-.305,-.012,22.8,3.54),
 ((.36,-2.31,1.48),-.607,-.237,-.016,22.9,2.12),
 ((-.157,-.165,1.39),-.031,-.181,.028,28.6,2.13)
 ][n-1]
 camera.location=pt
 camera.rotation_euler=(Matrix.Rotation(yaw,3,'Z')@Matrix.Rotation(pi/2+pitch,3,'X')@Matrix.Rotation(roll,3,'Z')).to_euler()
 cam.lens=lens;cam.sensor_width=36;cam.sensor_fit='HORIZONTAL';cam.shift_y=cam.shift_x=0
 cam.dof.focus_distance=focus;cam.dof.aperture_fstop=8
 s.render.resolution_y=round(width*4/3)
 s.render.filepath=str(dest/f'{n:02d}.png')
 bpy.ops.render.render(write_still=True)
