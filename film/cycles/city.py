"""View across a Kowloon light well. Kept out of the window lighting's shadow path."""
import bpy,random
def street(s):
 rng=random.Random(409)
 faces={};nodes=[]
 palette=[(.62,.56,.46),(.48,.58,.56),(.83,.79,.69),(.072,.11,.12),(.18,.25,.27),(.107,.17,.183),(.28,.31,.296),(.41,.39,.35),(.68,.68,.62),(.43,.47,.44),(.061,.072,.064),(.77,.58,.33)]
 def panel(c,x,y,z,w,h,d):
  vs,fs=faces.setdefault((c,side),([],[]))
  count=len(vs)
  for u,v,t in [(-1,-1,-1),(1,-1,-1),(1,1,-1),(-1,1,-1),(-1,-1,1),(1,-1,1),(1,1,1),(-1,1,1)]:
   a,b,f=x+u*w*.5,y+v*h*.5,z+t*d*.5
   vs.append((a,b,f) if side==0 else (a,b,6.9-f))
  for q in [(0,3,2,1),(4,5,6,7),(0,1,5,4),(3,7,6,2),(0,4,7,3),(1,2,6,5)]:
   fs.append(tuple(count+i for i in (q if not side else reversed(q))))
 for side in [0,1]:
  for column in range(-3,4):
   x=2.14+column*3.47
   z=(-13.6 if not side else -7.29)-(.45 if column%2==0 else 0)
   c=(column//2)%3
   panel(c,x,1,z-.55,3.47,20.8,1.1)
   for dx in [-1.56,-1.39]:
    panel(8,x+dx,1,z+.084,.081,20.8,.082)
   for level in range(-3,4):
    y=1.45+level*2.94
    panel(9,x-1.475,y,z+.16,.26,.03,.041)
    panel(8,x,y-.92,z+.19,3.46,.11,.49)
    panel(10,x+.13,y,z+.052,2.52,1.68,.063)
    for j in range(4):
     u=x-.794+j*.616
     panel(rng.choice([3,3,4,5,6,7,11]),u,y,z+.087,.569,1.53,.02)
     panel(9,u,y+.435,z+.113,.58,.039,.03)
     panel(9,u-.307,y,z+.117,.024,1.64,.031)
     if rng.random()<.43:
      for k in range(3):panel(8,u,y-.71+.14*k,z+.145,.61,.015,.02)
    if rng.random()>.22:
     u=x+rng.choice([.97,-.762,.27])
     panel(7,u,y-.664,z+.32,.746,.478,.49)
     panel(8,u,y-.632,z+.47,.709,.465,.249)
     for j in range(10):panel(6,u-.043,y-.776+.034*j,z+.61,.51,.019,.02)
    if rng.random()<.38:
     for k in range(2):panel(9,x+.35,y+.014+k*.125,z+.35,2.11,.019,.02)
 for (i,side),(vs,fs) in faces.items():
  g=bpy.data.meshes.new('Facade');g.from_pydata(vs,[],fs);g.update()
  ob=bpy.data.objects.new('Courtyard',g);s.collection.objects.link(ob)
  ob.visible_shadow=False;ob.visible_diffuse=False;ob.visible_glossy=False
  mat=bpy.data.materials.new('Haze');mat.use_nodes=True
  nt=mat.node_tree;em=nt.nodes.new('ShaderNodeEmission')
  color=palette[i]
  em.inputs[0].default_value=tuple(v*.95+.14 for v in color)+(1,)
  nodes.append((em.inputs[1],i,side))
  nt.links.new(em.outputs[0],nt.nodes.get('Material Output').inputs[0])
  g.materials.append(mat)
 def update(day):
  for light,i,side in nodes:
   light.default_value=(3.95 if not side else 2.9)*day**2+(1.46 if i==11 else 0)*(1-day)
 return update

