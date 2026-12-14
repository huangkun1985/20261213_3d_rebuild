"""Close-up still life. Metres, Z up. Only build() adds to the scene.

Walnut Veneer, Jenelle van Heerden, Poly Haven, 4K JPEG, CC0.
https://polyhaven.com/a/walnut_veneer  |  https://polyhaven.com/license
Files in surfaces/ match https://api.polyhaven.com/files/walnut_veneer
Diffuse MD5 87ff40ee00151386f9db42ee7cd33a9f
nor_gl  MD5 96a8129dcdf6ee32bfb4076ca4062c3d
Rough   MD5 31debbbee257cd47dbc9d160dfe82776
"""
import bpy
from math import sin, cos, pi, tau, sqrt
from pathlib import Path
from random import Random


def _object(parent, name, data, xyz, angle=0, mat=None):
    ob = bpy.data.objects.new("GEO-table." + name, data)
    bpy.context.collection.objects.link(ob)
    ob.parent = parent
    ob.location = xyz
    ob.rotation_euler.z = angle
    if mat:
        ob.data.materials.append(mat)
    if data is None:
        ob.empty_display_size = .02
    return ob


def _mesh(parent, name, m, verts, faces, pos=(0,0,0), smooth=True):
    data = bpy.data.meshes.new(name)
    data.from_pydata(verts, [], faces)
    data.update()
    if smooth:
        data.polygons.foreach_set("use_smooth", [True] * len(data.polygons))
    return _object(parent, name, data, pos, mat=m)


def _tint(h):
    return tuple(((int(h[i:i+2],16)/255+.055)/1.055)**2.4 for i in (0,2,4)) + (1,)


def _mat(name, color, rough=.49, coat=0., grain=None):
    m = bpy.data.materials.new("MAT-table." + name)
    m.use_nodes = True
    nt = m.node_tree
    b = nt.nodes.get('Principled BSDF')
    b.inputs["Base Color"].default_value = _tint(color)
    b.inputs["Roughness"].default_value = rough
    b.inputs["Coat Weight"].default_value = coat
    b.inputs["Coat Roughness"].default_value = .22
    if not grain:
        return m

    def node(typ, x, y):
        n = nt.nodes.new('ShaderNode' + typ)
        n.location = x,y
        return n

    # Object coordinates are in metres. Keep the figuring and tiny pores
    # independent so the broad patterns do not emboss the polished surface.
    link = nt.links.new
    def noise(x,y,scale,stretch,drift):
        vec = node('VectorMath',x,y)
        vec.operation = 'MULTIPLY'
        vec.inputs[1].default_value = stretch
        link(tex.outputs['Object'],vec.inputs[0])
        n = node("TexNoise",x+180,y)
        link(vec.outputs[0],n.inputs['Vector'])
        n.inputs["Scale"].default_value = scale
        n.inputs["Detail"].default_value = 4
        n.inputs["Roughness"].default_value = .62
        n.inputs["Distortion"].default_value = drift
        return n.outputs['Fac']

    tex = node("TexCoord",-1100,0)
    shades, stretch, freq, depth = grain
    wood = name.startswith("walnut")
    value = noise(-890,250,freq,stretch,.72 if wood else .13)
    fine = noise(-890,-160,710 if wood else 1150, stretch if wood else (1,1,1),.18)
    if wood:
        mix = node("MixRGB",-480,180)
        mix.inputs[0].default_value = .33
        link(value,mix.inputs[1])
        link(fine,mix.inputs[2])
        value = mix.outputs[0]
    ramp = node('ValToRGB',-240,280)
    stops = ramp.color_ramp.elements
    stops.remove(stops[1])
    for j,(v,c) in enumerate(shades):
        e = stops.new(v) if j else stops[0]
        e.position, e.color = v, _tint(c)
    link(value,ramp.inputs[0])
    link(ramp.outputs['Color'],b.inputs["Base Color"])
    bump = node('Bump',-175,-90)
    bump.inputs['Strength'].default_value = .37
    bump.inputs['Distance'].default_value = depth
    link(fine,bump.inputs['Height'])
    link(bump.outputs[0],b.inputs["Normal"])
    return m


def _rings(parent, name, mat, pos, rings):
    n = len(rings[0])
    verts = [p for row in rings for p in row]
    faces = [(i, (i//n)*n+(i+1)%n, (i//n+1)*n+(i+1)%n, i+n)
             for i in range(len(verts)-n)]
    faces += [tuple(reversed(range(n))),tuple(range(len(verts)-n,len(verts)))]
    ob = _mesh(parent,name,mat,verts,faces,pos)
    for i in (-1,-2):
        ob.data.polygons[i].use_smooth = False
    return ob


def _turned(parent,name,m,pos,profile,wobble=0.,n=112):
    rings = []
    for r,h in profile:
        row = []
        for j in range(n):
            t = tau*j/n
            u = wobble*min(1,h*140)
            a = r*(1+u*(.009*sin(3*t+h*35)+.005*cos(5*t-.6)))
            row.append((a*cos(t),a*sin(t),h+.00062*u*sin(2*t+h*18)))
        rings.append(row)
    return _rings(parent,name,m,pos,rings)


def _box(g,name,m,pos,dims,r):
    x,y,z = [d*.5 for d in dims]
    verts = [(a*x,b*y,c*z) for c in (-1,1) for a,b in ((1,1),(-1,1),(-1,-1),(1,-1))]
    ob = _mesh(g,name,m,verts,[(3,2,1,0),(4,5,6,7)] +
               [(i,(i+1)%4,4+(i+1)%4,i+4) for i in range(4)],pos,False)
    if r:
        bevel = ob.modifiers.new("Soft edges",'BEVEL')
        bevel.width, bevel.segments, bevel.harden_normals = r,4,True
        ob.modifiers.new("Surface normals",'WEIGHTED_NORMAL')
    return ob


def _curve(g,name,m,pts,rad):
    d = bpy.data.curves.new(name,'CURVE')
    d.dimensions = '3D'
    d.bevel_depth,d.bevel_resolution = rad,5
    d.resolution_u = 12
    spline = d.splines.new('BEZIER')
    spline.bezier_points.add(len(pts)-1)
    for b,p in zip(spline.bezier_points,pts):
        b.co = p
        b.handle_left_type = b.handle_right_type = 'AUTO'
    return _object(g,name,d,(0,0,0),mat=m)


def _walnut(name, tint, coat):
    m = _mat(name, "895834", .37, coat)
    nt = m.node_tree
    b = nt.nodes['Principled BSDF']
    b.inputs["Coat Roughness"].default_value = .296
    link = nt.links.new
    for idx, tag in enumerate(("Diffuse", "Rough", "nor_gl")):
        tex = nt.nodes.new("ShaderNodeTexImage")
        tex.location = (-680, 330-idx*310)
        source = Path(__file__).resolve().parent.parent/"macro"/"surfaces"/("walnut_veneer_"+tag+".jpg")
        tex.image = bpy.data.images.load(str(source), check_existing=True)
        if idx:
            tex.image.colorspace_settings.name = "Non-Color"
        if tag=="Diffuse":
            # Preserve grain contrast through the satin polymerised-oil finish.
            pigment = nt.nodes.new("ShaderNodeGamma")
            pigment.location = (-458,450)
            pigment.inputs['Gamma'].default_value = 1.12
            link(tex.outputs[0],pigment.inputs[0])
            finish = nt.nodes.new("ShaderNodeMixRGB")
            finish.blend_type = 'MULTIPLY'
            finish.inputs[0].default_value = 1.
            finish.inputs[2].default_value = tint + (1.,)
            link(pigment.outputs[0], finish.inputs[1])
            link(finish.outputs[0], b.inputs['Base Color'])
        elif tag=="Rough":
            finish = nt.nodes.new("ShaderNodeMath")
            finish.operation = 'MULTIPLY_ADD'
            finish.inputs[1].default_value = .71
            finish.inputs[2].default_value = .019
            link(tex.outputs[0],finish.inputs[0])
            link(finish.outputs[0], b.inputs["Roughness"])
        else:
            finish = nt.nodes.new("ShaderNodeNormalMap")
            finish.inputs['Strength'].default_value = .62
            link(tex.outputs[0],finish.inputs['Color'])
            link(finish.outputs[0],b.inputs['Normal'])
            link(finish.outputs[0],b.inputs['Coat Normal'])
        finish.location = (-310,330-idx*310)
    return m


def _veneer_uv(ob, n, straight, profile, vertical):
    # Continuous travelling grain on the banding and straight cuts across
    # the top. Place the seam on the back of the cabinet (+Y side).
    data = ob.data
    uv = data.uv_layers.new(name='Veneer')
    perimeter = 2*(straight+max(x[0] for x in profile)*pi)
    s = 1.04
    for face in data.polygons:
        row = face.index//n
        edge = face.index%n
        horizontal = (len(face.vertices)>4 or
                      (not vertical and row>=len(profile)-3))
        for i in face.loop_indices:
            vid = data.loops[i].vertex_index
            x,y,z = data.vertices[vid].co
            run = perimeter*((vid % n - edge) % n + edge)/n
            if horizontal:
                point = .416 + x/s, .49 + y/s
            elif vertical:
                point = .025 + run/s, .07 + z/s
            else:
                point = .52 - (z-.355)/s, .06+run/s
            uv.data[i].uv = point


def _case(g):
    top = _walnut("walnut.oiled",(.981,.901,.832),.113)
    slats = _walnut("walnut.reeds",(.79,.704,.649),.13)
    dark = _mat("walnut.smoked","492d1f",.42,.08)
    metal = _mat("champagne","dcb77e",.34)
    metal.node_tree.nodes.get('Principled BSDF').inputs["Metallic"].default_value = 1

    def capsule(name,m,straight,profile,reeds=0):
        # Arc-length sampling keeps reed spacing continuous around both ends.
        n = reeds*24 if reeds else 512
        rings = []
        for r,z in profile:
            row = []
            end = pi*r
            perim = 2*(end+straight)
            for i in range(n):
                dist = perim*i/n
                sign = 1 if i < n/2 else -1
                d = dist if sign>0 else dist-perim/2
                angle = min(d/r,pi)
                # A shallow semicircular reed with a fine V-shaped shadow line.
                k = abs((i/24) % 1 - .5)*2 if reeds else 0
                radius = r + (.008 * (sqrt(max(0,1-k*k))-.4) if reeds else 0)
                x = radius*cos(angle)
                y = radius*sin(angle) + straight*.5 - max(0,d-end)
                row.append((sign*x,sign*y,z))
            rings.append(row)
        ob = _rings(g,name,m,(0,0,0),rings)
        if m in (top,slats):
            _veneer_uv(ob,n,straight,profile,m==slats)
        return ob

    capsule("inset plinth",dark,.181,[(.129,.013),(.133,.016),(.134,.018),(.134,.056),(.131,.059)])
    capsule("brass foot",metal,.181,[(.1342,.027),(.1344,.0273),(.1344,.030),(.134,.0303)])
    capsule("reeded tambour",slats,.186,[(.149,.046),(.152,.047),(.154,.05),(.154,.308),
                                        (.153,.31),(.15,.312)],76)
    capsule("recess",dark,.189,[(.15,.31),(.152,.311),(.152,.325)])
    capsule("apron",slats,.283,[(.167,.319),(.171,.32),(.18,.326),(.182,.33),(.182,.345)])
    capsule("rounded walnut slab",top,.41,[(.214,.337),(.218,.337),(.221,.338),
            (.236,.349),(.239,.352),(.24,.355),(.24,.366),(.2394,.3695),(.2375,.3725),
            (.234,.3745),(.23,.375),(.209,.375)])



def _print(g,ink,words,x,y,z,size,font='arial',spacing=1.):
    d = bpy.data.curves.new("Offset ink",'FONT')
    path = Path("C:/Windows/Fonts") / (font+".ttf")
    if path.exists():
        d.font = bpy.data.fonts.load(str(path),check_existing=True)
    d.body,d.size,d.space_character = words,size,spacing
    d.align_x,d.align_y = 'CENTER','CENTER'
    return _object(g,"print",d,(x,y,z),mat=ink)


def _books(g):
    pulp = _mat('uncoated pages','e5dac5',.81,0, ([(.34,'c3b69e'),(.51,'e6d9be'),(.69,'f2e8d3')],
                                                 (1,1,140),23,.00009))
    ecru = _mat('calico','eee3ca',.71,0,([(.3,'d9ceb8'),(.65,'f5ebd9')],(1,1,1),860,.000135))
    black = _mat('carbon','26201b',.66)
    sage = _mat('olive binding','4a5140',.64,0,([(.26,'30392e'),(.76,'637051')],(1,1,1),1200,.000205))
    ochre = _mat('sienna','a04a2c',.57)
    buff = _mat('pale umber','b79264',.72)
    rng = Random(731)
    def bind(label,mat,x,y,z,w,h,t,r):
        b = _object(g,label,None,(x,y,z),r)
        for a in [.001,t-.001]:
            _box(b,'board',mat,(0,0,a),(w,h,.002),.00051)
        _box(b,'spine',mat,(-w*.5,0,t*.5),(.0031,h,t),.00115)
        count = int((t-.004)/.00076)
        thick = (t-.004)/count
        for j in range(count):
            # Separate sewn gatherings. The folded fore-edge projects by
            # fractions of a millimetre where the bundle springs back.
            width = w-.0038 + rng.uniform(-.00029,.00027)
            height = h-.0045 + rng.uniform(-.00019,.00023)
            _box(b,'gathering',pulp,(0,0,.002+thick*(j+.5)),(width,height,thick),.0001)
        if label=='Interiors':
            # Flat woven bookmark emerges from between the lower signatures.
            zz = .002+thick*int(count*.42)
            ribbon = []
            for j in range(17):
                v = j/16
                for side in (-1,1):
                    ribbon.append((.016-.011*v**2+.0036*side,
                                   -.5*h+.004-.035*v-.002*v*side,
                                   zz-.0093*v**2+.00035*side*sin(v*pi)))
            mark = _mesh(b,'ribbon',ochre,ribbon,[(i,i+2,i+3,i+1) for i in range(0,32,2)])
            mark.modifiers.new('Fabric edge','SOLIDIFY').thickness=.00017
        _curve(b,'hinge',mat,[(-.5*w+.005,dy*h,t-.00015) for dy in (-.49,.49)],.00023)
        return b
    bind('Interiors',sage,-.022,.192,.375,.214,.28,.028,-.077)
    book = bind('FORM',ecru,-.033,.182,.403,.191,.252,.017,.198)
    _print(book,black,"FORM",0,.085,.01705,.065,'times')
    _print(book,black,"HOME    /    HONG KONG      VOL. 06",0,.053,.01705,.0075,'arial',1.12)
    _print(book,black,"A room of one's own",0,-.109,.01705,.012,'georgiai')
    for x in (-.068,.068):
        _box(book,'hairline',black,(x,.053,.017045),(.02,.00035,.00002),0)
    # A full-bleed abstract portico illustration printed in three spot colours.
    def ink(m,verts,level):
        _mesh(book,"lithograph",m,[(x,y,.017+level*.000035) for x,y in verts],
              [tuple(range(len(verts)))],smooth=False)
    def arch(m,x,y,w,h,level):
        ink(m,[(x-w,y),(x+w,y)]+[(x+w*cos(j*pi/72),y+h+w*sin(j*pi/72)) for j in range(73)],level)
    ink(buff,[(-.078,-.094),(.078,-.094),(.078,.037),(-.078,.037)],1)
    arch(ochre,-.001,-.094,.064,.062,2)
    arch(ecru,.012,-.094,.048,.061,3)
    arch(sage,.023,-.094,.035,.055,4)
    ink(black,[(-.078,-.094),(.078,-.094),(.078,-.052)],5)


def _flecks(m, color, density, radius, depth, opacity):
    """Iron freckles in glaze or tiny depressions in citrus skin, in metres."""
    nt = m.node_tree
    b = nt.nodes['Principled BSDF']
    N, link = nt.nodes.new, nt.links.new
    tc = N('ShaderNodeTexCoord')
    tc.location = (-1120,-500)
    cells = N('ShaderNodeTexVoronoi')
    cells.location = (-910,-500)
    cells.inputs['Scale'].default_value=density
    link(tc.outputs['Object'],cells.inputs['Vector'])
    mask = N('ShaderNodeValToRGB')
    mask.location=(-650,-490)
    e,f = mask.color_ramp.elements
    e.position, f.position = radius*.31, radius
    mask.color_ramp.interpolation='EASE'
    link(cells.outputs['Distance'],mask.inputs[0])
    mix = N("ShaderNodeMixRGB")
    mix.location=(-320,-510)
    mix.inputs[1].default_value=_tint(color)
    link(mask.outputs[0], mix.inputs[0])
    link(b.inputs['Base Color'].links[0].from_socket,mix.inputs[2])
    final = N("ShaderNodeMixRGB")
    final.location=(0,-500)
    final.inputs[0].default_value=opacity
    link(b.inputs['Base Color'].links[0].from_socket,final.inputs[1])
    link(mix.outputs[0],final.inputs[2])
    link(final.outputs[0],b.inputs['Base Color'])
    p = N('ShaderNodeBump')
    p.location=(-270,-800)
    p.inputs['Distance'].default_value=depth
    p.inputs['Strength'].default_value=.56
    link(mask.outputs[0],p.inputs['Height'])
    link(b.inputs['Normal'].links[0].from_socket,p.inputs['Normal'])
    link(p.outputs[0],b.inputs['Normal'])
    link(p.outputs[0],b.inputs['Coat Normal'])


def _foam(g, m):
    # The inner boundary breaks up into streaks as the crema subsides.
    n = 256
    rows = []
    for i in range(8):
        row = []
        v = i/7
        for j in range(n):
            t = tau*j/n
            width = .004 + .0023*sin(t*2) + .0014*cos(7*t)+.00065*sin(24*t)+.00026*cos(42*t)
            r = .03938 - v*max(.0016,width)
            h = .07116 + .00138*(1-v)**3 + .000025*sin(t*8)*(1-v)
            row.append((r*cos(t),r*sin(t),h))
        rows.append(row)
    faces = [(i, i+1 if i%n!=n-1 else i+1-n, i+1+n if i%n!=n-1 else i+1, i+n)
             for i in range(7*n)]
    _mesh(g,'crema lace',m,[p for row in rows for p in row],faces)
    # Cluster a few brighter foam cells on the surface against the porcelain.
    rng = Random(157)
    verts,faces = [],[]
    for center in (1.0,2.9,3.7,4.2,5.42,.41):
        for i in range(31):
            angle = center + rng.gauss(0,.16)
            rr = rng.uniform(.0338,.0383)
            rad = .00008 + .00044*rng.random()**2
            x,y = rr*cos(angle),rr*sin(angle)
            for j in range(5):
                t = j*pi/8
                for k in range(10):
                    a = tau*k/10
                    verts.append((x+rad*cos(t)*cos(a),y+rad*cos(t)*sin(a),
                                  .07116 + rad*sin(t)*.83 + max(0,rr-.037)*.26))
                    u = len(verts)-1
                    w = u-1 if k else u+9
                    if j:
                        faces.append((w-10,u-10,u,w))
    bubbles = _mat('microfoam','af753e',.19,.28)
    _mesh(g,'microfoam',bubbles,verts,faces)


def _espresso(g):
    glaze = _mat("speckled ivory","e8decd",.23,.33,
                 ([(.246,"744628"),(.295,"b19476"),(.328,"ddcdb6"),(.6,"f4e9d5")],
                  (1,1,1),690,.0001))
    _flecks(glaze,"42270f",535,.206,.000055,.89)
    clay = _mat("biscuit","b08966",.58)
    cork = _mat("coaster","754a32",.57,0, ([(.33,"512c1a"),(.68,"916141")],(1,1,1),380,.00023))
    brew = _mat("coffee","371805",.12,.22)
    crema = _mat("crema","b47339",.31,.1,([(.27,"552513"),(.49,"a46129"),(.7,"e9ba70")],
                                           (1,1,1),187,.00006))
    cup = _object(g,'morning coffee',None,(.094,-.069,.375),.348)
    _turned(cup,'leather',cork,(0,0,0),[(.056,0),(.058,.001),(.058,.0035),(.057,.0045),(.054,.0045)])
    _turned(cup,'unglazed foot',clay,(0,0,.0045),[(.028,0),(.03,.0007),(.03,.004),(.028,.005)])
    thrown = [(.041+.00253*u+.00018*sin(15*pi*u+.8*sin(tau*u)),.018+.051*u)
              for u in [j/120 for j in range(121)]]
    _turned(cup,'stoneware',glaze,(0,0,.0075),[(.028,0),(.031,.0005),(.034,.0016),(.037,.004),
          (.039,.007),(.04,.011),*thrown,(.043,.072),
          (.042,.073),(.0403,.0729),(.0393,.0719),(.0391,.069),(.037,.021),(.036,.012),
          (.033,.008),(.029,.006),(.021,.005)],.65)
    handle = _curve(cup,'handle',glaze,[(.037,0,.064),(.044,0,.066),(.056,0,.068),(.07,0,.059),
                               (.07,0,.041),(.056,0,.029),(.044,0,.026),(.038,0,.024)],.0053)
    for pt,radius in zip(handle.data.splines[0].bezier_points,(1.77,1.28,1.04,1.,1.,1.06,1.23,1.72)):
        pt.radius = radius
    _turned(cup,'coffee',brew,(0,0,.0705),[(.03945,0),(.03945,.00057),(.0389,.0006),(.034,.0006)])
    _foam(cup,crema)


def _citrus_leaf(c, mid, leaf, j, r):
    # Loose five-pointed calyx tapering over the depression at the stem.
    rows = []
    for u in (1.,.9,.65,.34,.12):
        row=[]
        for k in range(70):
            t=tau*k/70
            offset = .00315 + .0034 * (.5+.5*cos(5*t))**2
            v=u*offset
            row.append((v*cos(t),v*sin(t),r*.748+.00052+v*.19+.00115*(1-u)))
        rows.append(row)
    _rings(c,'sepals',mid,(0,0,0),rows)
    if j==1:
        return
    g = _object(c,'leaves',None,(0,0,r*.738+.005),-.78 if j==0 else 2.4)
    def blade(u,v):
        x = (.059 if j==2 else .05)*u
        w = .0115*max(0,sin(pi*u))**.84*(1+.036*sin(45*u))+.000065
        y = .006*u*u + v*w
        h = (.009 if j==2 else .006)*sin(pi*u)-.007*u**3
        h += w*(.22*abs(v)**1.35 + v*(.32*sin(3*u)-.21))
        return x,y,h+.00036*sin(26*u)*v*v
    coords,faces = [],[]
    for i in range(45):
        for k in range(13):
            coords.append(blade(i/44,k/6-1))
            if i and k:
                idx = len(coords)-1
                faces.append((idx-14,idx-1,idx,idx-13))
    ob = _mesh(g,'curled blade',leaf,coords,faces)
    ob.modifiers.new('Cuticle','SOLIDIFY').thickness=.000095
    _curve(g,'leaf rib',mid,[blade(i/24,0) for i in range(25)],.00017)
    for s in (-1,1):
        for k in range(7):
            u = .105+.096*k+.021*s
            vein=[]
            for n in range(7):
                t=n/6.
                x,y,z=blade(u+.14*t+.018*t*t,s*t*.89)
                vein.append((x,y,z+.000045))
            _curve(g,'lateral vein',mid,vein,.000059)


def _fruit(g):
    glaze = _mat('ash glaze','47402c',.27,.31,
                 ([(.26,'231d16'),(.45,'433d2a'),(.58,'797151'),(.75,'958b61')],(1,1,2),46,.00023))
    _flecks(glaze,'1e160f',493,.205,.000095,.74)
    clay = _mat('stoneware base','865033',.57)
    bowl = _object(g,'fruit',None,(-.075,-.211,.375))
    _turned(bowl,'foot',clay,(0,0,0),[(.039,0),(.041,.001),(.041,.006),(.039,.007)])
    _turned(bowl,'ash glazed bowl',glaze,(0,0,.004),
          [(.038,0),(.046,.0007),(.056,.003),(.068,.008),(.078,.014),(.086,.021),
           (.093,.03),(.098,.04),(.099,.045),(.098,.047),(.096,.048),(.094,.047),
           (.093,.044),(.088,.034),(.083,.026),(.075,.018),(.063,.011),(.051,.007),
           (.039,.005),(.024,.004)],.92)
    orange = _mat('tangerine','ea7522',.46,.08,
                  ([(.29,'b74409'),(.48,'e67311'),(.66,'ffac1c')],(1,1,1),43,.00059))
    lime = _mat('green peel','90a634',.41,.09,
                ([(.29,'455611'),(.48,'85932a'),(.66,'b7ac40')],(1,1,1),39,.00056))
    for peel, shade in ((orange,'bf500d'), (lime,'5b6328')):
        _flecks(peel,shade,970,.355,.000153,.40)
        b = peel.node_tree.nodes['Principled BSDF']
        b.inputs['Subsurface Weight'].default_value=.12
        b.inputs['Subsurface Scale'].default_value=.0017
    leaf = _mat('citrus leaf','39511f',.31,.05,
                ([(.28,'233618'),(.67,'516331')],(1,1,1),252,.000086))
    mid = _mat('calyx','58632c',.46)
    # Oblate peel, slightly lobed at the stem, with a dimple at either pole.
    for j,(x,y,z,r,a,b) in enumerate([(-.037,-.016,.04365,.035,.58,-.7),
                                       (.032,-.023,.04036,.034,.24,.68),
                                       (.003,.043,.04278,.036,-.48,.03)]):
        c = _object(bowl,'mandarin',None,(x,y,z),j*2.12)
        c.rotation_euler.x = a
        c.rotation_euler.y = b
        rows = []
        for k in range(1,56):
            p = pi*(k/56-.5)
            row = []
            for i in range(96):
                t = i*tau/96
                rr = r*(1+.016*sin(3*t)+.022*cos(9*t)*sin(p)**6+.013*sin(4*p+2*t))*cos(p)
                h = r*(.875*sin(p) - .128*sin(p)**31)
                row.append((rr*cos(t),rr*sin(t),h))
            rows.append(row)
        _rings(c,'peel',lime if j==0 else orange,(0,0,0),rows)
        _turned(c,'stem',mid,(0,0,r*.738),[(.004,0),(.005,.001),(.003,.002),(.0016,.004),(.0012,.008)],0,24)
        _citrus_leaf(c,mid,leaf,j,r)


def _spoon(g):
    # Pressed metal teaspoon. Rim and tip roll over to the underside.
    steel = _mat('satin 18-10','ded6c1',.215,.13)
    bs = steel.node_tree.nodes['Principled BSDF']
    bs.inputs['Metallic'].default_value=1
    root = _object(g,'coffee spoon',None,(.077,-.189,.375),-1.181)
    verts=[];faces=[]
    # Lengthwise half-width, centre height and rise of the outer lip.
    profile=[(-.022,.0001,.0058,0),(-.021,.0052,.0047,.0012),(-.018,.0096,.0028,.0034),
             (-.012,.0133,.0011,.0055),(-.006,.0147,.00045,.0065),(.001,.0143,.00049,.0069),
             (.009,.0128,.0021,.0059),(.016,.009,.005,.0034),(.021,.0053,.0081,.00052),
             (.027,.0029,.0096,-.00025),(.04,.00267,.0104,-.00025),
             (.052,.00276,.0099,-.0003),(.072,.00362,.0068,-.00034),
             (.09,.0052,.0032,-.00034),(.102,.0067,.0015,-.00032),(.11,.0068,.0014,-.00019),
             (.114,.0055,.0018,-.00018),(.117,.0027,.0024,-.00004),(.1175,.0001,.0026,0)]
    for i,(x,w,h,l) in enumerate(profile):
        for j in range(40):
            a=j*tau/40;v=cos(a)
            half=.00042 if x<.02 else .00095
            verts.append((x,v*w,h+l*v*v+half*sin(a)))
            if i:
                q=len(verts)-1;r=q+1 if j<39 else q-39
                faces.append((q-40,r-40,r,q))
    obj=_mesh(root,'rolled silver edge',steel,verts,faces)
    mod=obj.modifiers.new('Buffed rim','SUBSURF')
    mod.levels=2;mod.render_levels=2

def build():
    root = _object(None,'walnut',None,(1.293,-1.672,0),-.033)
    _case(root)
    _books(root)
    _espresso(root)
    _fruit(root)
    _spoon(root)
    return root

