"""Construct final materials and trimmings over the frozen physical simulation meshes."""
import bpy, numpy as np, math
from math import pi,sin,cos,sqrt
from mathutils import Vector
from upholstery import curves
rng=np.random.default_rng(2112)
def strand(label,points,radii,mat):
    g=bpy.data.hair_curves.new(label)
    count,k=points.shape[:2]
    g.add_curves([k]*count)
    g.position_data.foreach_set('vector',np.ascontiguousarray(points,dtype='float32').ravel())
    g.attributes.new(name='radius',type='FLOAT',domain='POINT')
    g.attributes['radius'].data.foreach_set('value',np.ascontiguousarray(radii,dtype='float32').ravel())
    ob=bpy.data.objects.new(label,g)
    g.materials.append(mat)
    bpy.context.collection.objects.link(ob)
    return ob
def make(name,d,mat):
    v=d['v'];fs=d['f'];n=int(d['n']);m=int(d['m'])
    isRug=name=='throw'
    uv=d['uv']*np.array([.631,1.29] if isRug else [.44,.44])
    g=bpy.data.meshes.new(name)
    g.from_pydata(v.tolist(),[],fs.tolist());g.update()
    g.polygons.foreach_set('use_smooth',np.ones(len(fs),dtype=bool))
    ob=bpy.data.objects.new('Settled / '+name,g);bpy.context.collection.objects.link(ob)
    g.uv_layers.new().data.foreach_set('uv',uv[fs.flatten()].astype('float32').ravel())
    g.materials.append(mat)
    mod=ob.modifiers.new('Woven form','SUBSURF');mod.levels=2;mod.render_levels=2
    if isRug:
        thickness=ob.modifiers.new('Double face','SOLIDIFY');thickness.thickness=.0032;thickness.offset=0
        b=ob.modifiers.new('Soft hem','BEVEL');b.width=.0011;b.segments=3
    return ob
def line(v,n,m,u,t):
    # Catmull-Rom evaluation in flat pattern coordinates
    def interpolate(a,x,axis):
        k=int(x);w=x-k
        def pt(i):return a.take(max(0,min(a.shape[axis]-1,i)),axis=axis)
        p,q,r,s=[pt(i) for i in (k-1,k,k+1,k+2)]
        return q+.5*w*(r-p+w*(2*p-5*q+4*r-s+w*(-p+3*q-3*r+s)))
    return interpolate(interpolate(v,t*m,0),u*n,0)
def binder(name,d,mat,thread):
    n,m=int(d['n']),int(d['m'])
    v=d['v'];rim=d['rim']
    if name!='throw':
        center=.5*(v[rim]+v[rim+(n+1)*(m+1)])
        for j in range(3):
            c=np.roll(center,-1,axis=0)
            center=np.stack((.75*center+.25*c,.25*center+.75*c),axis=1).reshape(-1,3)
        curves(name+' piping',[center],.00195,mat,True)
        return
    a=v.reshape(m+1,n+1,3)
    def p(u,t):return line(a,n,m,u,t)
    cords=[]
    for side in [0.,1.]:
        cords.append([p(side,t) for t in np.linspace(0.,1.,320)])
        cords.append([p(u,side) for u in np.linspace(0.,1.,144)])
    curves('Rolled selvedge',cords,.00265,mat)
    stripes=[]
    for t in [.018,.020,.025,.030,.033]:
        stripe=[]
        for u in np.linspace(0.,1.,200):
            dx=p(min(1.,u+.001),t)-p(max(0.,u-.001),t)
            dy=p(u,t+.001)-p(u,t-.001)
            nor=np.cross(dx,dy)
            stripe.append(p(u,t)+nor/np.linalg.norm(nor)*.00159)
        stripes.append(stripe)
    curves('Thread border',stripes,.00057,thread)
    bundles=[];tufts=[]
    for i in range(67):
        u=(i+.5)/67
        root=p(u,0.)
        # Drop the fringe in the hem tangent direction, curling along the wool pile if it rests on the rug.
        normal=root-p(u,.01)
        normal/=np.linalg.norm(normal)
        k=root+(normal+[.45,0,-.4])*.009
        k[2]=max(k[2],.019)
        for j in [-1,0,1]:bundles.append([p(u+j*.004,0.),k,k+(0,-.001,-.002)])
        skew=rng.uniform(-.014,.014)
        l=rng.uniform(.048,.07)
        for j in range(11):
            pts=[];phase=rng.uniform(0,2*pi);sx=skew+rng.normal(0,.0021);sy=rng.normal(-.003,.003)
            for f in np.linspace(0,1,10):
                x=k[0]+sx*f+.00096*sin(6*f+phase)
                y=k[1]+sy*f+.0012*cos(8*f+phase)
                z=k[2]-(l+.005*sin(j))*f
                if z<.019:
                    x+=(.019-z)*(.93+.06*cos(phase));y+=.19*(.019-z)*sin(phase);z=.019+sin(17*f+phase)*.00086
                pts.append((x,y,z))
            tufts.append(pts)
    curves('Tie knots',bundles,.00131,mat)
    strand('Worsted ends',np.array(tufts),np.tile(np.linspace(.00052,.00024,10),(len(tufts),1)),mat)
def build(output,swatches,width,final):
    warm,olive,clay,wool,thread=swatches
    for key,mat in zip(['throw','linen','forest','clay'],[wool,warm,olive,clay]):
        if not (output/(key+'.npz')).exists():continue
        d=np.load(output/(key+'.npz'))
        surface(mat,key)
        ob=make(key,d,mat)
        binder(key,d,mat,thread)


def pile(ob,count,col,label,looped):
    # Place individual bouclé loops or fleecy flyaways on the actual deformed surface.
    deps=bpy.context.evaluated_depsgraph_get()
    src=ob.evaluated_get(deps)
    g=src.data
    g.calc_loop_triangles()
    tri=np.empty(len(g.loop_triangles)*3,np.int32)
    g.loop_triangles.foreach_get('vertices',tri)
    pos=np.empty(len(g.vertices)*3,np.float32)
    g.vertices.foreach_get('co',pos)
    a,b,c=pos.reshape(-1,3)[tri.reshape(-1,3)].transpose(1,0,2)
    normal=np.cross(b-a,c-a)
    area=np.linalg.norm(normal,axis=1)
    normal/=np.maximum(area[:,None],1e-9)
    facing=normal@np.array([.795,-.5,.36])
    wt=area*np.clip(.56+facing*1.65,0.,1.)
    if wt.sum()<1e-6:return
    idx=rng.choice(len(a),count,p=wt/wt.sum())
    a,b,c,n=a[idx],b[idx],c[idx],normal[idx]
    e1=b-a;e1/=np.maximum(1e-8,np.linalg.norm(e1,axis=1)[:,None])
    e2=np.cross(n,e1)
    uv=rng.random((count,2));uv[uv.sum(1)>1]=1-uv[uv.sum(1)>1]
    root=a+uv[:,0:1]*(b-a)+uv[:,1:2]*(c-a)
    th=rng.random((count,1))*2*pi
    u=np.sin(th)*e1+np.cos(th)*e2;v=np.cross(n,u)
    q=rng.random((count,1))
    if looped:
        h=(.00023+.00105*q)*n
        d=u*(.00036+.00098*q)
        r=v*(.00045+.0003*q)
        points=np.stack([root-n*.00023,root+.28*d+h*.85+r*.66,root+.68*d+1.08*h,root+d+.67*h-r*.3,root+1.05*d-n*.00016],axis=1)
        radii=(.000083+.000091*rng.random((count,1)))*np.array([.82,1.,1.,1.,.83])
    else:
        h=(.00021+.00125*q**2)*n
        d=u*(.00053+.0023*q)
        r=v*(.00026+.0003*q)
        points=np.stack([root-n*.0001,root+.49*d+h*.83+r*.52,root+d+h,root+d*1.26+.61*h-r*.31],axis=1)
        radii=(.000027+.000021*rng.random((count,1)))*np.array([1.,.95,.71,.19])
    yarn=bpy.data.materials.new('Fibre / '+label);yarn.use_nodes=True
    bs=yarn.node_tree.nodes['Principled BSDF']
    bs.inputs[0].default_value=(*col,1)
    bs.inputs['Sheen Weight'].default_value=.4
    bs.inputs['Roughness'].default_value=.8
    strand('Microfibre / '+label,points,radii,yarn)

def fiberwork(final):
    weight=1 if final else .26
    for ob in list(bpy.context.scene.objects):
        if ob.type!='MESH':continue
        if ob.name.startswith(('GEO-Sofa Back','GEO-Sofa Seat','GEO-Sofa Upholstered base','GEO-Sofa Curved armrests')):
            pile(ob,int(124000*weight),(.697,.579,.427),ob.name,True)
        if ob.name.startswith('Settled / '):
            kind=ob.name.split()[-1]
            col={'throw':(.19,.218,.103),'forest':(.107,.156,.071),'clay':(.498,.145,.064),'linen':(.89,.76,.58)}[kind]
            pile(ob,int((198000 if kind=='throw' else 89000)*weight),col,kind,False)

def surface(mat,key):
    nt=mat.node_tree;link=nt.links.new;bs=nt.nodes['Principled BSDF']
    def node(n):return nt.nodes.new('ShaderNode'+n)
    def mathnode(oper,a,b=0):
        k=node('Math');k.operation=oper
        for i,it in enumerate([a,b]):
            if isinstance(it,(float,int)):k.inputs[i].default_value=it
            else:link(it,k.inputs[i])
        return k.outputs[0]
    def mix(a,b,t,mode='MIX'):
        k=node('MixRGB');k.blend_type=mode
        for v,slot in [(t,0),(a,1),(b,2)]:
            if isinstance(v,(tuple,float)):k.inputs[slot].default_value=v
            else:link(v,k.inputs[slot])
        return k.outputs[0]
    def add(a,b):return mathnode('ADD',a,b)
    def mul(a,b):return mathnode('MULTIPLY',a,b)
    def s(a):return mathnode('SINE',a)
    xy=node('SeparateXYZ')
    link(node('TexCoord').outputs['UV'],xy.inputs[0])
    X,Y=xy.outputs[:2]
    orig=bs.inputs[0].links[0].from_socket
    original_bump=bs.inputs['Normal'].links[0].from_socket
    colored=orig
    if key=='clay':
        rib=mul(.5,add(s(mul(X,1960)),1))
        ht=mathnode('POWER',rib,.24)
        colored=mix(orig,add(.49,mul(.58,ht)),.87,'MULTIPLY')
        bs.inputs['Sheen Weight'].default_value=.282
    else:
        warp=mul(X,5880 if key=='linen' else 3880)
        weft=mul(Y,5680 if key=='linen' else 4020)
        grain=add(s(add(warp,mul(.68,s(mul(.5,weft))))),s(add(weft,mul(.68,s(mul(.5,warp))))))
        ht=add(.56,mul(.2,grain))
        dyed=mul(.32,ht)
        if key in ('linen','throw'):
            if key=='linen':
                coord=mathnode('ABSOLUTE',add(X,-.22))
                colors=(.099,.068,.042,1.)
                bands=[(.134,.0012),(.141,.0017),(.154,.0029),(.169,.00094)]
            else:
                coord=mathnode('ABSOLUTE',add(X,-.3155))
                colors=(.472,.434,.318,1.)
                bands=[(.245,.0019),(.252,.0019),(.278,.0048),(.293,.0016),(.299,.0016)]
            mask=0.
            for c,w in bands:
                dist=mathnode('ABSOLUTE',add(coord,-c))
                mask=add(mask,mathnode('LESS_THAN',dist,w))
            colored=mix(orig,colors,mul(mask,add(.49,dyed)))
        colored=mix(colored,add(.701,mul(.465,ht)),.77,'MULTIPLY')
    link(colored,bs.inputs[0])
    bump=node('Bump');bump.inputs['Strength'].default_value=.67 if key=='clay' else .54
    bump.inputs['Distance'].default_value=.00071 if key=='clay' else .00039
    link(ht,bump.inputs['Height']);link(original_bump,bump.inputs['Normal'])
    link(bump.outputs[0],bs.inputs['Normal'])


def topstitch():
    # Stitch rows follow the arc length of the upholstery piping.
    yarn=bpy.data.materials.new('Flax / topstitch');yarn.use_nodes=True
    bs=yarn.node_tree.nodes['Principled BSDF']
    bs.inputs[0].default_value=(.83,.704,.525,1);bs.inputs['Roughness'].default_value=.65
    seams=[]
    for obj in list(bpy.context.scene.objects):
        if obj.type!='CURVE' or not ('twin needle' in obj.name or 'Turned arm' in obj.name):continue
        for path in obj.data.splines:
            p=np.array([pt.co[:3] for pt in path.points])
            p=np.vstack([p,p[0]])
            lens=np.r_[0,np.linalg.norm(np.diff(p,axis=0),axis=1).cumsum()]
            n=int(lens[-1]/.004)
            t=lens[-1]*np.arange(n)/n
            def at(k):return np.stack([np.interp(np.minimum(t+k,lens[-1]),lens,v) for v in p.T],1)
            d=at(.003)-at(0)
            offset=np.array([.00048,-.00032,.00028])
            seams.append(np.stack((at(0),at(.001)+offset,at(.0021)+offset,at(.003)),axis=1))
    stitches=np.vstack(seams)
    strand('Individual lock stitches',stitches,np.tile([.00019,.00026,.00026,.00019],(len(stitches),1)),yarn)

