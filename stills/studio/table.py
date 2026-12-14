"""Still-life assets for the living room. Metres, Z up. Only build() adds to the scene."""
import bpy
from math import sin, cos, pi, tau, sqrt
from pathlib import Path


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


def _case(g):
    palette = [(0.27,"41271d"),(.395,"714631"),(.50,"915b3c"),(.6,"aa7651"),(.75,"be9265")]
    top = _mat("walnut.oiled","875539",.36,.22,(palette,(1,.096,.75),62,.00022))
    slats = _mat("walnut.reeds","804529",.41,.1,(palette,(1,1,.08),80,.00019))
    dark = _mat("walnut.smoked","492d1f",.42,.08)
    metal = _mat("champagne","dcb77e",.34)
    metal.node_tree.nodes.get('Principled BSDF').inputs["Metallic"].default_value = 1

    def capsule(name,m,straight,profile,reeds=0):
        # Arc-length sampling keeps reed spacing continuous around both ends.
        n = reeds*14 if reeds else 224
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
                k = abs((i/14) % 1 - .5)*2 if reeds else 0
                radius = r + (.008 * (sqrt(max(0,1-k*k))-.4) if reeds else 0)
                x = radius*cos(angle)
                y = radius*sin(angle) + straight*.5 - max(0,d-end)
                row.append((sign*x,sign*y,z))
            rings.append(row)
        return _rings(g,name,m,(0,0,0),rings)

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
    ecru = _mat('calico','eee3ca',.71)
    black = _mat('carbon','26201b',.66)
    sage = _mat('olive binding','4a5140',.64)
    ochre = _mat('sienna','a04a2c',.57)
    buff = _mat('pale umber','b79264',.72)
    def bind(label,mat,x,y,z,w,h,t,r):
        b = _object(g,label,None,(x,y,z),r)
        for a in [.001,t-.001]:
            _box(b,'board',mat,(0,0,a),(w,h,.002),.00051)
        _box(b,'thread-sewn text block',pulp,(0,0,t*.5),(w-.004,h-.005,t-.004),.0008)
        _box(b,'spine',mat,(-w*.5,0,t*.5),(.0031,h,t),.00115)
        for j in range(1,6):
            _box(b,'signatures',pulp,(.5*w-.002,0,.002+(t-.004)*j/6),
                 (.00045,h-.006,.00022),.00009)
        return b
    bind('Interiors',sage,-.028,.174,.375,.214,.28,.028,.058)
    book = bind('FORM',ecru,-.024,.167,.403,.191,.252,.017,.258)
    _print(book,black,"FORM",0,.085,.01705,.065,'times')
    _print(book,black,"HOME    /    HONG KONG      VOL. 06",0,.053,.01705,.0065,'arial',1.12)
    _print(book,black,"A room of one's own",0,-.109,.01705,.0107,'georgiai')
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


def _espresso(g):
    glaze = _mat("speckled ivory","e8decd",.23,.33,
                 ([(.246,"744628"),(.295,"b19476"),(.328,"ddcdb6"),(.6,"f4e9d5")],
                  (1,1,1),690,.0001))
    clay = _mat("biscuit","b08966",.58)
    cork = _mat("coaster","754a32",.57,0, ([(.33,"512c1a"),(.68,"916141")],(1,1,1),380,.00023))
    brew = _mat("coffee","371805",.12,.22)
    crema = _mat("crema","b47339",.31,.1,([(.27,"552513"),(.49,"a46129"),(.7,"e9ba70")],
                                           (1,1,1),187,.00006))
    cup = _object(g,'morning coffee',None,(.119,-.028,.375),-.26)
    _turned(cup,'leather',cork,(0,0,0),[(.056,0),(.058,.001),(.058,.0035),(.057,.0045),(.054,.0045)])
    _turned(cup,'unglazed foot',clay,(0,0,.0045),[(.028,0),(.03,.0007),(.03,.004),(.028,.005)])
    _turned(cup,'stoneware',glaze,(0,0,.0075),[(.028,0),(.031,.0005),(.034,.0016),(.037,.004),
          (.039,.007),(.04,.011),(.041,.018),(.042,.039),(.0435,.069),(.043,.072),
          (.042,.073),(.0403,.0729),(.0393,.0719),(.0391,.069),(.037,.021),(.036,.012),
          (.033,.008),(.029,.006),(.021,.005)],.65)
    _curve(cup,'handle',glaze,[(.037,0,.065),(.056,0,.068),(.07,0,.059),
                               (.07,0,.041),(.056,0,.029),(.038,0,.024)],.0053)
    _turned(cup,'coffee',brew,(0,0,.0705),[(.0388,0),(.039,.002),(.0384,.0011),(.037,.0006),(.034,.0006)])
    _turned(cup,'crema',crema,(0,0,.071),[(.0388,0),(.0387,.0012),(.0378,.00052),
                                          (.035,.00019),(.033,.00001)],.1)


def _fruit(g):
    glaze = _mat('ash glaze','47402c',.27,.31,
                 ([(.26,'231d16'),(.45,'433d2a'),(.58,'797151'),(.75,'958b61')],(1,1,2),46,.00023))
    clay = _mat('stoneware base','865033',.57)
    bowl = _object(g,'fruit',None,(-.045,-.195,.375))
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
    leaf = _mat('citrus leaf','39511f',.31,.05)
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
        if j==1:
            continue
        orient = _object(c,'leaves',None,(0,0,r*.738+.005),-.47 if j==0 else 2.5)
        coords,faces,vein = [],[],[]
        for i in range(21):
            t = i/20
            x = .048*t
            w = .011*sin(pi*t)**.86+.00004
            h = .009*sin(pi*t)-.006*t**3
            y = .006*t*t
            vein.append((x,y,h+.00013))
            for sign in (-1,0,1):
                coords.append((x,y+sign*w,h+(abs(sign)*.19+sign*.24*t)*w))
            if i:
                for side in range(2):
                    k = 3*(i-1)+side
                    faces.append((k,k+3,k+4,k+1))
        _mesh(orient,'leaf',leaf,coords,faces)
        _curve(orient,'leaf rib',mid,vein,.00025)


def build():
    root = _object(None,'walnut',None,(1.30,-1.66,0),.078)
    _case(root)
    _books(root)
    _espresso(root)
    _fruit(root)
    return root

