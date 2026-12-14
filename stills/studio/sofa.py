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
    finish=blend(mix,dye,.133,-526,340)
    col=node('ValToRGB',-338,385)
    for e,p,w in zip(col.color_ramp.elements,(.25,.747),(.375,1.43)):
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
            for ax,ay,sz in [(.591,-1.195,.123),(.562,-2.16,.142),(.502,-.957,.116)]:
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

def pillow(name,mat,loc,size,angles,seed):
    rng=Random(seed)
    rot=Euler(angles).to_matrix()
    center=Vector(loc)
    w,h,depth=(k/2 for k in size)
    folds=[(rng.uniform(-.84,.84),rng.uniform(.028,.086),rng.uniform(.12,.55),
            rng.uniform(-.83,.83),rng.uniform(.003,.010),rng.randrange(4)) for _ in range(30)]
    def surface(u,v,side):
        # Stuffing eases towards the pinched cord at the four edges.
        pressure=max(0.,(1.-u*u)*(1.-v*v))
        y=u*(w-.019*(1.-v*v)-.011*v**14)
        z=v*(h-.024*(1.-u*u)-.011*u**14)
        y+=.009*sin(3*v+seed)*u*u+.007*v
        z+=.006*sin(3*u+seed)-.012*exp(-((u-.22)/.26)**2)*smooth(v)
        loft=depth*pressure**.49*(1.+.043*sin(5*v+u+seed)+.039*cos(6*u+2*v))
        pinch=.026*exp(-((u-.22-.18*(1-v))/.21)**2-((v-.86)/.3)**2)
        crease=0
        lengths=(1.-u,1.-v,1.+u,1.+v)
        for pos,span,fall,slope,amp,k in folds:
            d=lengths[k]
            if d>fall*1.52:continue
            a=(v if k%2==0 else u)-pos-d*slope
            s=a/(span*(.64+1.9*d))
            if abs(s)<3:
                crease+=amp*(1.-1.3*s*s)*exp(-s*s-(d/fall)**2)
        x=.008*sin(u*3+v*4+seed)-.011*u*u+.004*sin(u*6+.5)*v**6
        x+=side*(loft-smooth(pressure*33)*(crease+pinch))
        pt=center+rot@Vector((x,y,z))
        if pt.z<.489:
            a=max(.0,min(1.,(.489-pt.z)/.072))
            pt.x+=side*(.004*sin(15*u+seed)+.004*cos(32*u+pt.z*88))*a
            pt.z+=.006*a*sin(7*u+seed)
            if pt.z<.447:pt.z=.447+.41*(pt.z-.447) - .021*a
        return tuple(pt)
    n=100
    vs=[];fs=[];border={}
    for side in (-1,1):
        inds={}
        for i in range(n+1):
            u=-cos(pi*i/n)
            for j in range(n+1):
                v=-cos(pi*j/n)
                if (i,j) in border:
                    inds[i,j]=border[i,j]
                else:
                    inds[i,j]=len(vs)
                    if i in (0,n) or j in (0,n):border[i,j]=len(vs)
                    vs.append(surface(u,v,side))
                if i*j:
                    fs.append((inds[i-1,j-1],inds[i,j-1],inds[i,j],inds[i-1,j]))
    mesh(name,vs,fs,mat)
    edge=[]
    for i in range(n):edge.append(vs[border[i,0]])
    for i in range(n):edge.append(vs[border[n,i]])
    for i in range(n):edge.append(vs[border[n-i,n]])
    for i in range(n):edge.append(vs[border[0,n-i]])
    curves(name+' • French seam',[edge],.0024,mat,True)

def throw(moss,thread,nap):
    # A folded woven throw. Rail contacts, compressed ridge and long free span
    # have independent wrinkle amplitudes, and the loose edge twists under.
    rng=Random(82)
    # Project resting fabric against the shaped foam, retaining wrinkles above it.
    surfaces=[]
    for child in bpy.context.collection.objects:
        if child.type=='MESH' and child.name.startswith(('GEO-Sofa Curved armrests','GEO-Sofa Seat 1','GEO-Sofa Upholstered base')):
            me=child.data
            surfaces.append(BVHTree.FromPolygons([v.co for v in me.vertices],
                [tuple(f.vertices) for f in me.polygons]))
    spine=[(-2.026,.414),(-2.100,.413),(-2.176,.414),(-2.242,.424),
           (-2.322,.421),(-2.384,.438),(-2.413,.516),(-2.447,.584),
           (-2.492,.615),(-2.550,.615),(-2.588,.602),(-2.596,.551),
           (-2.602,.471),(-2.605,.399),(-2.612,.326),(-2.607,.254),
           (-2.609,.179),(-2.614,.113)]
    def path(t):
        k=min(len(spine)-2,int(t))
        d=t-k
        pts=(spine[max(k-1,0)],spine[k],spine[k+1],spine[min(k+2,len(spine)-1)])
        def curve(a,b,c,e):
            return b+.5*d*((c-a)+d*(2*a-5*b+4*c-e+d*(3*(b-c)+e-a)))
        return [curve(*a) for a in zip(*pts)]
    folds=[(.044,.028,.023,.023),(.15,.065,.041,-.036),(.246,.021,.009,-.04),
           (.405,.045,.034,-.061),(.54,.029,.026,.048),(.68,.084,.042,.058),
           (.812,.027,.015,.015),(.912,.041,.028,-.023)]
    def F(u,v):
        drop=smooth((v-.52)/.46)
        seat=1.-smooth((v-.12)/.30)
        t=17*v
        y,z=path(t)
        y0,z0=path(t-.001)
        y1,z1=path(t+.001)
        dy,dz=y1-y0,z1-z0
        norm=max(.00001,sqrt(dy*dy+dz*dz))
        phase=u+.024*sin(4*v+2*u)+.028*seat*sin(9*v+3*u)+.009*sin(16*v+3*u)
        ridge=0.
        for i,(p,s,h,drift) in enumerate(folds):
            center=p+drift*(v-.44)+.011*sin(i*5+6*v+u)
            w=s*(1.+.35*cos(7*v+5*i))
            k=(phase-center)/w
            if abs(k)<3:
                ridge+=h*(.92+.34*cos(5*v+7*i))*exp(-k*k)
        ridge*=.78+.66*drop+.62*seat
        ridge+=.0024*sin(8*phase+11*v)+.0011*cos(42*u+27*v)+.0006*sin(76*u+16*v)
        ridge+=.0012*sin(94*u+20*v)*seat+.002*cos(12*v+u*6)
        x=.319+.404*u+.014*sin(5*v+u*5)+.021*drop*(2*u-1)+.064*seat
        x+=.025*(u-.5)*seat+.009*sin(12*v+6*u)*seat+.009*sin(22*phase+v*6)
        y+=.144*seat*(u-.82)+.019*sin(4*u+6*v)*drop
        z+=.049*smooth((.496-x)/.19)*max(0.,1.-seat-drop)
        z+=drop*(.097*(u-.27)+.021*sin(6*u+2)+.009*cos(13*u)+.004*sin(21*u+2.8))
        z+=seat*(.012*sin(12*u-4*v)**2+.006*cos(24*u+8*v))
        xyz=Vector((x,y,z))
        for bvh in surfaces:
            target,normal,idx,dist=bvh.find_nearest(xyz,.055)
            if target is not None:
                gap=(xyz-target).dot(normal)
                if gap<.006:xyz+=normal*(.006-gap)
        ridge*=.06+.94*smooth(8*v)
        ridge*=1.-.84*smooth((u-.935)/.065)*exp(-((v-.506)/.119)**2)
        xyz.y+=dz/norm*ridge
        xyz.z-=dy/norm*ridge
        return tuple(xyz)
    n,m=182,204
    vs=[F(i/n,j/m) for i in range(n+1) for j in range(m+1)]
    fs=[(k,k+1,k+m+2,k+m+1) for i in range(n) for j in range(m) for k in [i*(m+1)+j]]
    cloth=mesh('Olive herringbone throw',vs,fs,moss,False)
    me=cloth.data
    uv=me.uv_layers.new(name='Unrolled twill')
    uv.data.foreach_set('uv',[d for f in fs for k in f for d in
        (.53*(k//(m+1))/n,1.155*(k%(m+1))/m)])
    thick=cloth.modifiers.new('Woven thickness','SOLIDIFY')
    thick.thickness=.0038
    thick.offset=0
    curves('Hand turned selvedges',[[F(i,j/m) for j in range(m+1)] for i in (0,1)],.00265,moss)
    curves('Tassel selvage',[[F(i/n,v) for i in range(n+1)] for v in (0,1)],.0023,moss)
    # A pair of subtle woven bands, tucked below the upper seam.
    cords=[]
    for j in (2,4,11,12,13,15):
        cords.append([(x,y-.0017,z) for x,y,z in (F(i/n,1-j*.0024) for i in range(n+1))])
    curves('Warp stripes',cords,.00075,thread)
    bunch=[];fringe=[]
    for i in range(55):
        u=(i+.5)/55
        x,y,z=F(u,1.)
        sx=.006*sin(i*.38)+rng.uniform(-.005,.005)
        sy=-.006+rng.uniform(-.006,.005)
        length=rng.uniform(.054,.073)
        root=(x+sx*.20,y+sy*.24,z-.012)
        for k in range(3):
            bunch.append([F(u+(k-1)*.005,1.),root,(root[0]+.0006,root[1],root[2]-.002)])
        for j in range(7):
            phase=rng.random()*TAU
            ax,ay=rng.uniform(-.0035,.0035),rng.uniform(-.003,.003)
            strand=[]
            for k in range(9):
                t=k/8
                strand.append((root[0]+sx*t+ax*t+.0009*sin(phase+7*t),
                               root[1]+sy*t+ay*t+.0012*cos(phase+7*t),
                               root[2]-t*(length-.009+.002*sin(phase))))
            fringe.append(strand)
    curves('Bound macrame knots',bunch,.00125,thread)
    curves('Combed tassels',fringe,.00068,thread)
    # Silhouette on the free edge and the outside of folds breaks into
    # minute stray fibres. Use curves instead of a costly hair simulation.
    hairs=[]
    for i in range(7400):
        a=rng.randrange(1,n-1)
        b=rng.randrange(20,m-1)
        k=a*(m+1)+b
        p=Vector(vs[k])
        u=Vector(vs[k+m+1])-p
        v=Vector(vs[k+1])-p
        normal=v.cross(u).normalized()
        p+=u*rng.random()+v*rng.random()+normal*.0017
        offset=u.normalized()*rng.uniform(-.0024,.0024)+v.normalized()*rng.uniform(-.0029,.0029)
        w=normal*rng.uniform(.0005,.00185)
        hairs.append([p,p+offset*.44+w,p+offset+w*.59])
    curves('Raised wool nap',hairs,.000055,nap)

def build():
    cream=fabric('Oat bouclé',(.762,.655,.493),.24,.89,.68)
    seam=fabric('Ivory cord',(.568,.471,.351),.22,1.05,.51)
    warm=fabric('Natural linen',(.83,.736,.569),.3,1.08,.61)
    clay=fabric('Sienna velvet',(.415,.117,.054),.24,1.5,.41)
    olive=fabric('Forest linen',(.099,.125,.068),.27,1.12,.59)
    wool=fabric('Moss wool',(.149,.168,.089),.24,.76,.78)
    thread=fabric('Wool thread',(.354,.350,.207),.29,.92,.78)
    walnut=fabric('Recessed plinth',(.073,.037,.023),.0,.74,.22)
    pad('Plinth',walnut,(.431,-1.61,.062),(.667,1.777,.098),.152,(0,0,0),30,None,.06)
    pad('Upholstered base',cream,(.425,-1.61,.155),(.79,1.962,.174),.158,(0,0,0),3,seam,.24)
    arms(cream,seam)
    for k,y in enumerate((-2.028,-1.192)):
        pad('Seat '+str(k+1),cream,(.514,y,.327),(.653,.844,.212),.103,(0,.016,0),6+k,seam,.71)
        pad('Back '+str(k+1),cream,(.275,y,.642),(.494,.852,.214),.092,(0,1.379+.018*k,0),10+k,seam,1.35)
    pillow('Dune pillow',warm,(.452,-2.174,.608),(.437,.424,.181),(.23,-.39,-.125),2)
    pillow('Juniper pillow',olive,(.438,-.959,.606),(.408,.412,.191),(-.19,-.353,-.33),37)
    pillow('Clay pillow',clay,(.528,-1.204,.573),(.366,.349,.178),(-.125,-.53,-.212),19)
    fuzz=bpy.data.materials.new('MAT-Sofa Wool fibres')
    fuzz.use_nodes=True
    fuzz.node_tree.nodes.get('Principled BSDF').inputs['Base Color'].default_value=(.25,.24,.157,1)
    throw(wool,thread,fuzz)
