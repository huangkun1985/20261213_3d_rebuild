source('windows.py')
side = not name.startswith('wtb')
width = 1.34
window(width,side)
for obj in bpy.data.objects:
    if obj.type=='MESH':
        assert not obj.data.validate(), obj.name
bpy.context.view_layer.update()
coords = [obj.matrix_world @ Vector(v) for obj in bpy.data.objects if obj.type in ('MESH','CURVE') for v in obj.bound_box]
print('Window extents',[(min(v[i] for v in coords), max(v[i] for v in coords)) for i in range(3)])
paint = textured('Plaster','e3dccc','f4eedf',.84,24,199,.00021)
for sign in (-1,1):
    box('Wall',paint,sign*(width/2+.8),.07,1.41,1.6,.14,2.82)
box('Sill',paint,0,.07,.4925,width,.14,.985)
box('Lintel',paint,0,.07,2.57,width,.14,.5)
box('Ceiling',paint,0,-1.3,2.755,4,3,.1)
box('Floor',paint,0,-1.3,-.05,4,3,.1)
light('Sky wash',(.2,.43,1.8),(-.5,-1.7,1.1),1.295,(.83,.915,1),130,1.26).visible_glossy=False
light('Return',(-1.83,-1.5,1.55),(0,0,1.9),1.19,(1,.871,.759),37)
frame((.868,-2.536,1.588),(0,.00,1.588),28,stop=7.,focus=2.64)

