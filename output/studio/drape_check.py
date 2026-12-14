from pathlib import Path
import bpy,sys,time,math
from mathutils import Vector
sys.dont_write_bytecode=True
sys.path.insert(0,str(Path('stills/studio').absolute()))
import drapes
bpy.ops.wm.read_factory_settings(use_empty=True)
scene=bpy.context.scene
start=time.time()
coll=drapes.build()
print("Drapes",len(coll.objects),round(time.time()-start,2))
for obj in coll.objects:
    if 'washed linen' in obj.name:
        points=[v.co for v in obj.data.vertices]
        print(obj.name,len(points),"bounds",[(min(p[i] for p in points),max(p[i] for p in points)) for i in range(3)])
        print('Media collision',sum(1 for x,y,z in points if x>2.318 and .35<z<2.10 and y<-.145))
        print('Console collision',sum(1 for x,y,z in points if x>2.05 and .215<z<.525 and y<-.232))
        print('AC collision',sum(1 for x,y,z in points if x>1.67 and z>1.81 and y>-.142))
        print('Pot collision',sum(1 for x,y,z in points if z<.24 and math.hypot(x-.325,y+.455)<.135))
        assert not obj.data.validate()
for xyz,r in [((1.2,-1.8,-.05),(1.2,2,.05)),((1.2,0,.43),(1.2,.05,.43)),((1.2,-.1,2.55),(1.2,.3,.21)),((-.05,-1.8,1.35),(.05,2,1.35)),((2.465,-1.8,1.35),(.035,2,1.35)),((2.24,-.72,.38),(.17,.485,.13)),((2.38,-.72,1.23),(.05,.56,.89))]:
    bpy.ops.mesh.primitive_cube_add(location=xyz,scale=r)
bpy.ops.object.camera_add(location=(.57,-1.1,2.002))
cam=bpy.context.object
scene.camera=cam
cam.data.lens=58
cam.rotation_euler=(Vector((.226,-.216,2.162))-cam.location).to_track_quat('-Z','Y').to_euler()
scene.render.engine='CYCLES'
scene.render.resolution_percentage=100
scene.render.resolution_x=798
scene.render.resolution_y=690
scene.render.image_settings.file_format='JPEG'
scene.render.image_settings.quality=96
scene.render.filepath=str(Path('output/studio/drape-header.jpg').absolute())
scene.cycles.samples=8
scene.cycles.max_bounces=4
scene.cycles.use_denoising=True
scene.world=bpy.data.worlds.new('sky')
scene.world.use_nodes=True
scene.world.node_tree.nodes.get('Background').inputs['Strength'].default_value=1.6
scene.world.node_tree.nodes.get('Background').inputs['Color'].default_value=(.54,.65,.84,1)
bpy.ops.object.light_add(type='AREA',location=(1.35,1.24,1.82))
s=bpy.context.object
s.rotation_euler=(Vector((.91,-.37,.52))-s.location).to_track_quat('-Z','Y').to_euler()
s.data.energy=164
s.data.size=2
s.data.color=(1,.92,.79)
bpy.ops.render.render(write_still=True)
