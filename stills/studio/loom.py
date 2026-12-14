# Irregular wool loop pile on a cotton warp. Joined mesh in batches for fast BVH build.
def knots():
 import numpy as np
 rng=np.random.default_rng(330)
 # Tuft tips lean, so illumination changes as one crosses the field
 wool=mat('Undyed loop pile','c2aa91',.79)
 inp['Sheen Weight'].default_value=.205
 col=ramp(noise(3.4),'b9a790','f1e6cf')
 col2=ramp(noise(221,2),(.18,.155,.135),(.9,.85,.78))
 mx=node('MixRGB');mx.blend_type='MULTIPLY';mx.inputs[0].default_value=.36
 link(col,mx.inputs[1]);link(col2,mx.inputs[2]);link(mx.outputs[0],inp[0])
 bump(noise(605,2),.001,.7)
 darkyarn=textured('Ochre selvage','49301d','ab8c6a',.79,106,590,.0008)
 for num in range(5):
  cols=319;rows=96
  j,i=np.mgrid[0:rows,0:cols]
  j=j+num*rows
  i=i.flatten();j=j.flatten()
  x=.274+i*.005018+(j%2)*.002509+rng.normal(0,.00026,len(i))
  y=-2.739+j*.004716+np.sin(j*.217+i*.13)*.0007
  ok=(x>.53)|(y<-2.34)|(y>-.836)
  x=x[ok];y=y[ok];i=i[ok];j=j[ok];L=len(x)
  z=.01424+.00031*np.sin(x*25+y*65)+rng.normal(0,.00024,L)
  tone=np.minimum(i,318-i)
  bound=((tone==7)|(tone==8)|(tone==11)|(tone==15)|(tone==16)|(tone==17)|(j==4)|(j==5)|(j==474)|(j==475))
  height=rng.uniform(.00115,.00252,L)
  radius=rng.uniform(.00094,.00138,L)
  theta=np.linspace(0,np.pi,6)
  phi=np.arange(5)*np.pi*2/5
  pos=np.zeros((L,6,5,3),dtype=np.float32)
  ru=radius[:,None,None]
  cs=np.cos(theta)[None,:,None];ss=np.sin(theta)[None,:,None]
  sn=np.sin(phi)[None,None,:];cn=np.cos(phi)[None,None,:]
  pos[:,:,:,0]=x[:,None,None]+(.00242+cn*ru)*cs
  pos[:,:,:,1]=y[:,None,None]+ru*sn+cs*np.where(j%2,.001,-.001)[:,None,None]+ss*.00065
  pos[:,:,:,2]=z[:,None,None]+(height[:,None,None]+ru*cn)*ss
  a=np.arange(25).reshape(1,5,5)+30*np.arange(L)[:,None,None];b=a+np.where(np.arange(5)<4,1,-4)
  faces=np.stack([a,b,b+5,a+5],axis=-1).astype('int32').reshape(-1,4)
  g=bpy.data.meshes.new('Chunk of knotted wool')
  g.vertices.add(L*30);g.vertices.foreach_set('co',pos.ravel())
  g.loops.add(faces.size);g.loops.foreach_set('vertex_index',faces.ravel())
  g.polygons.add(len(faces));g.polygons.foreach_set('loop_start',4*np.arange(len(faces),dtype='int32'))
  g.materials.append(wool);g.materials.append(darkyarn)
  g.polygons.foreach_set('material_index',np.repeat(bound,25).astype('int32'))
  g.polygons.foreach_set('use_smooth',np.ones(len(faces),dtype=bool))
  g.update(calc_edges=True)
  s.collection.objects.link(bpy.data.objects.new('Handloom',g))
knots()
