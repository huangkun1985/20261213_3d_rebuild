"""Adjust the actual loaded wet room for the new cut without modifying the previous .blend."""
def narrow():
 global show
 # scene in metres, at the finished tile faces
 X=.580
 shift=.755-X
 new=[]
 for o,k,j,x,y,z,loc,m in show:
  dx=0;scale=1;anchor=0
  if k in (3,25,26):scale=X/.755
  elif k in (4,5):dx=shift if x<0 else -shift
  elif k in (6,7):
   if x<-.251:anchor=-.251;scale=(X+anchor)/(.755+anchor)
   if x>.299:anchor=.299;scale=(X-anchor)/(.755-anchor)
  elif k in (22,23,24) or (k==18 and y<.1):dx=shift
  elif k==21:
   if x<0:dx=shift
   else:scale=(X-.136-shift)/(.755-.136);anchor=.136;dx=shift
  elif 33<=k<=58 or 72<=k<=77 or 79<=k<=81 or k==14 and y<2.4:dx=-shift
  elif 61<=k<=71:dx=shift
  elif k in (18,20,78,82,83,84,85):
   if abs(x)>.315 or (y>2.3 and x>.23 and .82<z<1.3):
    dx=shift if x<0 else -shift
  elif k==89:dx=shift
  if dx or scale!=1:
   M=Matrix.Translation((dx+anchor*(1-scale),0,0))@Matrix.Diagonal((scale,1,1,1))
   o.matrix_world=M@o.matrix_world
  # Keep original grouping coordinates so the animation still identifies the fittings.
  new.append((o,k,j,x,y,z,o.location.copy(),m))
 show=new
 bpy.context.view_layer.update()
 def extent(i):
  pts=[(o.matrix_world@Vector(v)).x for o,k,*_ in show if k==i for v in o.bound_box]
  return min(pts),max(pts)
 wc=extent(30);top=extent(38);floor=extent(3)
 print('ROOM',floor,wc,top,'clear to counter',top[0]+X,flush=True)
 assert abs(floor[1]-floor[0]-1.16)<.008 and abs(wc[1]-wc[0]-.354)<.009
 assert abs(top[1]-X)<.005
 if 'saveRoom' in args:
  bpy.ops.wm.save_as_mainfile(filepath=str(base/'output/hk1080/Bath-1160.blend'),copy=True)

