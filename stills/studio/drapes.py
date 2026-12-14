"""Window treatment in metres. Run build() in the studio scene, never on import."""
from math import pi, sin, cos, sqrt, exp, tau
from mathutils import Vector
import bpy


def _material(label, color, roughness, metal=False):
    material = bpy.data.materials.new('MAT-Curtain | ' + label)
    material.use_nodes = True
    material.diffuse_color = (*color, 1)
    bsdf = material.node_tree.nodes.get('Principled BSDF')
    bsdf.inputs['Base Color'].default_value = material.diffuse_color
    bsdf.inputs['Roughness'].default_value = roughness
    bsdf.inputs['Metallic'].default_value = float(metal)
    return material, bsdf


def _linen(seam=False):
    # Rolled hems pass much less light than the single-ply centre. The warp and
    # weft use metric UVs measured along the fabric instead of its projected width.
    m, p = _material('Doubled hem' if seam else 'Natural flax', (.74, .67, .555), .83)
    nt = m.node_tree
    new, link = nt.nodes.new, nt.links.new
    p.location = (260, 0)
    p.inputs['Sheen Weight'].default_value = .29
    p.inputs['Sheen Roughness'].default_value = .69
    p.inputs['IOR'].default_value = 1.46
    p.inputs['Alpha'].default_value = .997 if seam else .961
    uv = new('ShaderNodeTexCoord')
    uv.location = (-1260, 100)

    def thread(grain, y):
        scale = new('ShaderNodeVectorMath')
        scale.operation = 'MULTIPLY'
        scale.location = (-1040, y)
        scale.inputs[1].default_value = grain
        link(uv.outputs['UV'], scale.inputs[0])
        noise = new('ShaderNodeTexNoise')
        noise.location = (-830, y)
        noise.inputs['Scale'].default_value = 1
        noise.inputs['Detail'].default_value = 2.5
        noise.inputs['Roughness'].default_value = .62
        link(scale.outputs[0], noise.inputs['Vector'])
        return noise.outputs['Fac']

    # Fine threads plus longer slubs picked out when the sun strikes the edge.
    warp = thread((1020, 28, 1), 560)
    weft = thread((42, 1390, 1), 230)
    flake = thread((187, 9, 1), -130)
    grid = new('ShaderNodeMath')
    grid.location = (-560, 410)
    grid.operation = 'MULTIPLY'
    link(warp, grid.inputs[0])
    link(weft, grid.inputs[1])
    add = new('ShaderNodeMath')
    add.location = (-365, 80)
    add.operation = 'ADD'
    link(grid.outputs[0], add.inputs[0])
    link(flake, add.inputs[1])
    colors = new('ShaderNodeValToRGB')
    colors.location = (-130, 270)
    lo, hi = colors.color_ramp.elements
    lo.position = .36
    hi.position = 1
    lo.color = (.516, .443, .352, 1)
    hi.color = (.862, .806, .703, 1)
    link(add.outputs[0], colors.inputs[0])
    link(colors.outputs[0], p.inputs['Base Color'])
    relief = new('ShaderNodeBump')
    relief.location = (-100, -150)
    relief.inputs['Strength'].default_value = .39
    relief.inputs['Distance'].default_value = .00046
    link(grid.outputs[0], relief.inputs['Height'])
    link(relief.outputs[0], p.inputs['Normal'])

    # A thin woven membrane scatters window light through to the reverse side.
    through = new('ShaderNodeBsdfTranslucent')
    through.location = (260, 230)
    link(colors.outputs[0], through.inputs['Color'])
    link(relief.outputs[0], through.inputs['Normal'])
    mix = new('ShaderNodeMixShader')
    mix.location = (600, 80)
    mix.inputs[0].default_value = .135 if seam else .36
    link(p.outputs[0], mix.inputs[1])
    link(through.outputs[0], mix.inputs[2])
    end = nt.nodes.get('Material Output')
    end.location = (840, 80)
    link(mix.outputs[0], end.inputs['Surface'])
    return m


def _mesh(collection, label, verts, faces, material):
    data = bpy.data.meshes.new(label)
    data.from_pydata(verts, [], faces)
    data.materials.append(material)
    data.polygons.foreach_set("use_smooth", [True] * len(faces))
    data.update()
    obj = bpy.data.objects.new('GEO-Curtain | ' + label, data)
    collection.objects.link(obj)
    return obj


def _cord(collection, label, lines, radius, material):
    data = bpy.data.curves.new(label, 'CURVE')
    data.dimensions = '3D'
    data.bevel_depth = radius
    data.bevel_resolution = 2
    data.use_fill_caps = True
    data.materials.append(material)
    for pts in lines:
        spline = data.splines.new('POLY')
        spline.points.add(len(pts) - 1)
        spline.points.foreach_set('co', [q for point in pts for q in (*point, 1)])
    obj = bpy.data.objects.new('GEO-Curtain | ' + label, data)
    collection.objects.link(obj)
    return obj


def _turn(collection, label, origin, axis, profile, material, steps=48, ring=False):
    # Lathe profile along the local axis; the last and first rows on a ring meet.
    axis = Vector(axis).normalized()
    right = Vector((0, 1, 0))
    up = axis.cross(right)
    verts = []
    faces = []
    for j, (height, radius) in enumerate(profile):
        center = Vector(origin) + axis * height
        for i in range(steps):
            a = i * tau / steps
            verts.append(center + radius * (right * cos(a) + up * sin(a)))
            if j or ring:
                start = (j - 1) % len(profile) * steps
                end = j * steps
                nxt = (i + 1) % steps
                faces.append((start+i, start+nxt, end+nxt, end+i))
    if not ring:
        faces.append(tuple(reversed(range(steps))))
        faces.append(tuple(range(len(verts) - steps, len(verts))))
    return _mesh(collection, label, verts, faces, material)


TRACK_Y = -.226
TRACK_Z = 2.288
TOP = 2.247
FOLDS = 5


def _pt(right, u, v):
    """u runs from the reveal to the leading edge; v runs up the cloth."""
    # Non-uniform runner spacing; allow each fold to fall and turn independently.
    side = 1.747 if right else 0
    drop = 1 - v
    theta = tau * u * FOLDS
    theta += drop * (.88 * sin(u * 8 + side + 3.6*v) + .37 * sin(u*17 - v*4))
    theta += .25 * sin(pi*v) * cos(u * 5.3 + v*6.5 + side)
    depth = .059 + drop * .005 + .006 * sin(u*16 + .65 + side)
    throb = .0036 * sin(u*24 + v*8 + side) + .0051 * cos(u*8 - v*3.6)
    wave = sin(theta) + .10 * sin(2*theta + .21) - .031 * sin(3*theta)
    width = (.338 if right else .34) + (.051 if right else .073) * drop**1.7
    dist = (u * width + .004 * sin(11*u + side) + .003 * sin(17*u + .4)
            + .0033 * sin(2*theta) + drop * .013 * sin(v*5 + 6*u + side)
            + .016 * sin(v*5.6 + .35 + side) * sin(pi*v))
    x = (2.293 - dist + .013*u) if right else (.064 + dist)
    y = TRACK_Y + wave * depth + drop * throb
    # The right panel falls behind the floating TV cabinet below the AC. The
    # last turn sits behind the oak strip at the reveal; leave space for the sill.
    if right:
        q = max(0, min(1, (drop - .168) / .34))
        tuck = q*q*(3-2*q)
        y += tuck * (.093 - .014*wave - .019*u**4)
    else:
        y += .011 * drop**2
    # Header sag between the gliders and subtle set-in wrinkles by the floor.
    floor = .0115 + .0055*sin(theta+.7) + .0027*cos(u*19+side)
    sag = -.006 * sin(theta)**2
    z = floor + v * (TOP - floor + sag)
    cuff = exp(-v*11)
    y += cuff * (.009 * sin(v*66 + u*18 + side) + .004 * cos(v*31+u*9))
    x += cuff * .006 * sin(v*48 + u*17)
    return (x, y, z)


def _panel(coll, right, linen, hem, thread):
    side = 'Right' if right else 'Left'
    nu, nv = FOLDS * 56, 168
    # Include explicit rows for folded hems. Metric texture coordinates use
    # centre-height arc length so the yarn pattern follows the hanging cloth.
    vlist = sorted(set([j/nv for j in range(nv+1)] + [.034, .962]))
    mid = [Vector(_pt(right, i/nu, .54)) for i in range(nu+1)]
    arc = [0.]
    for a, b in zip(mid, mid[1:]):
        arc.append(arc[-1] + (b - a).length)
    verts, faces, coords, seam = [], [], [], []
    for j, v in enumerate(vlist):
        for i in range(nu+1):
            k = len(verts)
            verts.append(_pt(right, i/nu, v))
            coords.append((arc[i], v * (TOP - .012)))
            if j and i:
                face = (k - nu - 2, k - nu - 1, k, k - 1)
                faces.append(face[::-1] if right else face)
                seam.append(int(v <= .034 or v > .962 or arc[i] < .019 or arc[-1] - arc[i-1] < .019))
    obj = _mesh(coll, side + ' | washed linen', verts, faces, linen)
    data = obj.data
    data.materials.append(hem)
    data.polygons.foreach_set("material_index", seam)
    uv = data.uv_layers.new(name='Woven metres')
    uv.data.foreach_set('uv', [x for face in faces for i in face for x in coords[i]])
    # Only the edge is doubled, keeping the centre thin and light-transmitting.
    perimeters = [[_pt(right, i/nu, v) for i in range(nu+1)] for v in (0, 1)]
    perimeters.extend([[_pt(right, u, v) for v in vlist] for u in (0, 1)])
    _cord(coll, side + ' | rolled selvedge', perimeters, .0011, hem)
    stitches = []
    for v in (.003, .0325, .034, .962, .965, .995):
        stitches.append([_pt(right, i/nu, v) for i in range(nu+1)])
    for u in (.008, .992):
        stitches.append([_pt(right, u, v) for v in vlist])
    _cord(coll, side + ' | flat-felled stitching', stitches, .00045, thread)

def _hardware(coll, metal, dark):
    x_axis, z_axis = (1, 0, 0), (0, 0, 1)
    _turn(coll, 'Brushed brass | 22 mm rod', (0, TRACK_Y, TRACK_Z), x_axis,
          [(.025, .0102), (.026, .011), (2.378, .011), (2.379, .0102)], metal, 72)
    for right in (False, True):
        side = 'Right' if right else 'Left'
        axis = x_axis if right else (-1, 0, 0)
        x = 2.352 if right else .045
        _turn(coll, side + ' | ceiling rose', (x, TRACK_Y, TRACK_Z), z_axis,
              [(.009, .007), (.011, .008), (.014, .0078), (.016, .0065), (.036, .0065),
               (.038, .0085), (.042, .0095), (.044, .016), (.045, .019), (.046, .020),
               (.0505, .020), (.051, .019), (.054, .019)], metal)
        _turn(coll, side + ' | cast cup', (x, TRACK_Y, TRACK_Z), axis,
              [(-.0075, .012), (-.006, .0144), (-.004, .015), (.004, .015),
               (.006, .0144), (.0075, .012)], metal)
        _turn(coll, side + ' | return stop', (x, TRACK_Y, TRACK_Z), axis,
              [(.014, .011), (.016, .012), (.018, .012), (.019, .015),
               (.021, .016), (.026, .016), (.0274, .0155), (.028, .014),
               (.0283, .007)], metal)
        _turn(coll, side + ' | blackened reveal', (x, TRACK_Y, TRACK_Z), axis,
              [(.0155, .0123), (.0168, .0123)], dark)
        for i in range(FOLDS*2 + 1):
            rx, ry, rz = _pt(right, i / (2*FOLDS), 1)
            label = side + ' | runner %02d' % (i+1)
            # Suspended rings with dark acetal liners, small hooks and clamping tabs.
            ring_center = (rx, TRACK_Y, TRACK_Z - .00375)
            for r, thickness, m in ((.0176, .00225, metal), (.0156, .00092, dark)):
                profile = [(thickness*sin(a*tau/16), r+thickness*cos(a*tau/16))
                           for a in range(16)]
                _turn(coll, label, ring_center, x_axis, profile, m, 40, True)
            _turn(coll, label + ' | grip', (rx, ry, rz), z_axis,
                  [(-.004, .003), (-.002, .0043), (.005, .0043), (.007, .0022),
                   (.014, .0017), (.019, .0022), (.0205, .0017)], metal, 28)


def build():
    """Create an isolated collection. No changes to the camera, lights or render settings."""
    coll = bpy.data.collections.new('Curtains | oatmeal linen and satin brass')
    bpy.context.scene.collection.children.link(coll)
    linen, hem = _linen(), _linen(True)
    thread = _material('Ivory thread', (.62, .548, .432), .84)[0]
    metal = _material('Satin champagne', (.76, .514, .255), .29, True)[0]
    dark = _material('Runner bushing', (.068, .047, .022), .52)[0]
    _hardware(coll, metal, dark)
    _panel(coll, False, linen, hem, thread)
    _panel(coll, True, linen, hem, thread)
    return coll

