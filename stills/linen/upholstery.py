"""A two seat wraparound sofa. Z up, metres. All geometry generated locally."""
from math import cos, sin, sqrt, pi, exp, atan2
from random import Random
import bpy
import bmesh
from mathutils import Vector, Euler
from mathutils.bvhtree import BVHTree

TAU = 2*pi

def smooth(t):
    t = min(1.,max(0.,t))
    return t*t*(3-2*t)

def fabric(label, color, nap=.3, weave=1., loft=.65):
    m = bpy.data.materials.new('MAT-Sofa '+label)
    m.use_nodes = True
    nt = m.node_tree
    bs = nt.nodes.get('Principled BSDF')
    bs.inputs['Roughness'].default_value = .84
    bs.inputs['Sheen Weight'].default_value = nap
    bs.inputs['Sheen Roughness'].default_value = .53
    bs.inputs['Specular IOR Level'].default_value = .24
    def node(key,x,y):
        o=nt.nodes.new('ShaderNode'+key)
        o.location=x,y
        return o
    def link(a,b):
        nt.links.new(a,b)
    pos=node('TexCoord',-1200,100).outputs['Object']
    def noise(scale,detail,y,rough=.6):
        n=node('TexNoise',-960,y)
        n.inputs['Scale'].default_value=scale
        n.inputs['Detail'].default_value=detail
        n.inputs['Roughness'].default_value=rough
        link(pos,n.inputs['Vector'])
        return n.outputs['Fac']
    def blend(a,b,k,x,y):
        n=node('MixRGB',x,y)
        n.inputs[0].default_value=k
        link(a,n.inputs[1]);link(b,n.inputs[2])
        return n.outputs[0]
    yarn=noise(267*weave,2.5,100)
    pile=noise(1430*weave,1.3,-185)
    dye=noise(19,3.0,450,.72)
    mix=blend(yarn,pile,.33,-702,100)
    if label=='Moss wool':
        # Twill reverses direction at each 13 mm stripe. The woven pattern
        # follows the unrolled cloth, including the drooping hem.
        uv=node('TexCoord',-1800,-550).outputs['UV']
        xy=node('SeparateXYZ',-1600,-526)
        link(uv,xy.inputs[0])
        def op(key,a,b,x,y):
            n=node('Math',x,y)
            n.operation=key
            link(a,n.inputs[0])
            if isinstance(b,float):n.inputs[1].default_value=b
            else:link(b,n.inputs[1])
            return n.outputs[0]
        rib=op('PINGPONG',xy.outputs[0],.013,-1400,-594)
        slant=op('ADD',rib,xy.outputs[1],-1220,-581)
        scale=op('MULTIPLY',slant,2050.,-1030,-607)
        twill=op('SINE',scale,0.,-840,-607)
        fiber=op('MULTIPLY_ADD',twill,.5,-661,-609)
        fiber.node.inputs[2].default_value=.5
        mix=blend(mix,fiber,.258,-482,-255)
    finish=blend(mix,dye,.196,-526,340)
    col=node('ValToRGB',-338,385)
    for e,p,w in zip(col.color_ramp.elements,(.25,.747),(.322,1.532)):
        e.position=p
        e.color=tuple(v*w for v in color)+(1,)
    link(finish,col.inputs[0])
    link(col.outputs[0],bs.inputs['Base Color'])
    b=node('Bump',-304,80)
    b.inputs['Strength'].default_value=loft
    b.inputs['Distance'].default_value=.0026/weave
    link(mix,b.inputs['Height'])
    link(b.outputs[0],bs.inputs['Normal'])
    return m

def mesh(name,vs,fs,mat,closed=True):
    me=bpy.data.meshes.new(name)
    me.from_pydata(vs,[],fs)
    me.update()
    if closed:
        bm=bmesh.new()
        bm.from_mesh(me)
        bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces))
        bm.to_mesh(me)
        bm.free()
    me.polygons.foreach_set('use_smooth',[True]*len(me.polygons))
    o=bpy.data.objects.new('GEO-Sofa '+name,me)
    bpy.context.collection.objects.link(o)
    me.materials.append(mat)
    return o

def curves(name,sets,r,mat,loop=False):
    c=bpy.data.curves.new(name,'CURVE')
    c.dimensions='3D'
    c.bevel_depth=r
    c.bevel_resolution=1
    c.use_fill_caps=True
    for points in sets:
        points=list(points)
        s=c.splines.new('POLY')
        s.points.add(len(points)-1)
        s.points.foreach_set('co',[d for p in points for d in (*p,1.)])
        s.use_cyclic_u=loop
    o=bpy.data.objects.new('GEO-Sofa '+name,c)
    bpy.context.collection.objects.link(o)
    c.materials.append(mat)
    return o

def wrapped(name,rings,mat):
    n=len(rings[0])
    vs=[p for ring in rings for p in ring]
    fs=[(k+i,k+(i+1)%n,k+(i+1)%n+n,k+i+n) for k in range(0,len(vs)-n,n) for i in range(n)]
    fs.extend((tuple(range(n)),tuple(range(len(vs)-n,len(vs)))))
    return mesh(name,vs,fs,mat)

def outline(a,b,r,n=28):
    # Clockwise quarter fillets separated by evenly sampled straight segments.
    corners=((a-r,b-r),(-a+r,b-r),(-a+r,-b+r),(a-r,-b+r))
    pts=[]
    for i,(x,y) in enumerate(corners):
        for j in range(16):
            angle=(i+j/16)*pi/2
            pts.append((x+r*cos(angle),y+r*sin(angle)))
        dx,dy=corners[(i+1)%4]
        angle=(i+1)*pi/2
        for j in range(n):
            pts.append((x+(dx-x)*j/n+r*cos(angle),y+(dy-y)*j/n+r*sin(angle)))
    return pts

def pad(name,mat,loc,dims,fillet,rotation,seed,welt=None,softness=1.):
    a,b,h=(q/2 for q in dims)
    t=Euler(rotation).to_matrix()
    c=Vector(loc)
    rim=outline(a,b,fillet,65)
    rng=Random(seed)
    dents=[]
    for i in range(20):
        dents.append((rng.randrange(len(rim)),rng.uniform(1.,3.7),rng.uniform(.04,.28),rng.uniform(-14,14),rng.uniform(.001,.0042)))
    def vertex(i,f,z):
        x,y=rim[i]
        x*=f;y*=f
        phi=TAU*i/len(rim)
        scuff=.0013*sin(7*phi+seed+.64*z)+.0007*sin(15*phi-2*z+seed)+.0004*sin(29*phi+3*z)
        lift=.0037*sin(3*phi+seed)+.001*sin(16*phi+1.83*seed)
        crease=0
        if f>.65:
            for k,width,fall,lean,depth in dents:
                d=abs(i-k+lean*(z-.65))
                d=min(d,len(rim)-d)
                if d<3*width:
                    crease+=depth*exp(-(d/width)**2-((1.-f)/fall)**2)
        change=(scuff-crease)*softness
        bulge=(.008*softness)*sin(phi*2+seed)*f*(1.-z*z)
        x*=1.+(change+bulge)/a
        y*=1.+change/b
        height=h*z+softness*f*(lift*.56-crease*z)
        point=c+t@Vector((x,y,height))
        if name.startswith('Seat ') and z>0:
            for ax,ay,sz in [(.612,-1.24,.14),(.56,-2.014,.172),(.502,-.975,.136)]:
                d=((point.x-ax)/.115)**2+((point.y-ay)/sz)**2
                point.z-=.012*exp(-d)*z*z
        return tuple(point)
    def make(f,z):
        return [vertex(i,f,z) for i in range(len(rim))]
    profile=[]
    for j in range(39):
        theta=(j/38)*pi*.5
        # Slight crown, boxed edge, rolled corner and inset welt.
        profile.append((.012+.988*sin(theta)**.46,cos(theta)**.48))
    profile[-1]=(1.,0.)
    rings=[make(f,-z) for f,z in profile]+[make(f,z) for f,z in profile[-2::-1]]
    wrapped(name,rings,mat)
    if welt:
        z=.581
        fac=.012+.988*(1-z**(2/.48))**(.46/2)
        curves(name+' • welt',[make(fac+.001,z),make(fac+.001,-z)],.0022,welt,True)
        curves(name+' • twin needle',[make(fac+.008,z-.060)],.00061,welt,True)

def arms(ivory,seam):
    # A continuous, upholstered horseshoe whose rail falls toward the hand.
    path=[]
    def add(x,y,a):
        path.append((x,y,cos(a),sin(a)))
    for i in range(65):add(.710-.434*i/65,-2.519,pi)
    for i in range(43):
        a=pi*(-.5-i/86)
        add(.276+.169*cos(a),-2.35+.169*sin(a),a-pi/2)
    for i in range(160):add(.107,-2.350+i*1.48/160,pi/2)
    for i in range(43):
        a=pi*(1-i/86)
        add(.276+.169*cos(a),-.870+.169*sin(a),a-pi/2)
    for i in range(66):add(.276+.434*i/65,-.701,0)
    side=[]
    for k in (1,-1):
        for x,y,dx,dy in (path if k==1 else path[::-1]):
            side.append((x,y,-dy*k,dx*k))
        x,y,dx,dy=path[-1 if k==1 else 0]
        for j in range(1,32):
            a=pi*j/32
            side.append((x,y,k*(-dy*cos(a)+dx*sin(a)),k*(dx*cos(a)+dy*sin(a))))
    rings=[]
    for j in range(65):
        a=pi*(j/64-.5)
        h=.5+.5*(1 if j>=32 else -1)*abs(sin(a))**.55
        w=.0008+.079*cos(a)**.52
        row=[]
        for x,y,nx,ny in side:
            peak=.621+.146*smooth((.486-x)/.374)
            depth=w+.00153*cos(24*x+17*y+2*h)*sin(pi*h)+.002*sin(6*y)*sin(pi*h)
            row.append((x+nx*depth,y+ny*depth,.195+h*(peak-.195)+h*.0014*sin(20*y+2*x)))
        rings.append(row)
    # Close both ends of the extrusion with more than a single concave n-gon.
    n=len(side)
    vs=[p for ring in rings for p in ring]
    fs=[(k+i,k+(i+1)%n,k+(i+1)%n+n,k+i+n) for k in range(0,len(vs)-n,n) for i in range(n)]
    for k in (0,len(vs)-n):
        for i in range(len(path)-1):
            j=2*len(path)+30-i
            fs.append((k+i,k+i+1,k+j-1,k+j))
        L=len(path)
        fs.append(tuple(range(k+L-1,k+L+32)))
        fs.append(tuple(range(k+2*L+30,k+n))+(k,))
    mesh('Curved armrests',vs,fs,ivory)
    curves('Turned arm seam',[rings[54]],.00158,seam,True)

def build():
    cream=fabric('Oat bouclé',(.707,.642,.529),.28,.924,.625)
    seam=fabric('Ivory cord',(.568,.471,.351),.22,1.05,.51)
    warm=fabric('Natural linen',(.796,.717,.586),.285,1.06,.63)
    clay=fabric('Sienna velvet',(.375,.096,.049),.26,1.26,.64)
    olive=fabric('Forest linen',(.074,.099,.062),.24,1.12,.67)
    wool=fabric('Moss wool',(.131,.151,.083),.27,.78,.74)
    thread=fabric('Wool thread',(.354,.350,.207),.29,.92,.78)
    walnut=fabric('Recessed plinth',(.073,.037,.023),.0,.74,.22)
    pad('Plinth',walnut,(.431,-1.61,.062),(.667,1.777,.098),.152,(0,0,0),30,None,.06)
    pad('Upholstered base',cream,(.425,-1.61,.155),(.79,1.962,.174),.158,(0,0,0),3,seam,.24)
    arms(cream,seam)
    for k,y in enumerate((-2.028,-1.192)):
        pad('Seat '+str(k+1),cream,(.514,y,.327),(.653,.844,.212),.103,(0,.016,0),6+k,seam,.71)
        pad('Back '+str(k+1),cream,(.275,y,.642),(.494,.852,.214),.092,(0,1.379+.018*k,0),10+k,seam,1.35)
    return warm,olive,clay,wool,thread
