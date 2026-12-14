"""Bedroom casements in metres, in the local plane of the wall. See run.py."""

def window(width, side):
    import runpy
    from math import sin, cos, pi, tau, atan2, hypot
    from mathutils import Vector

    # The side window is the one visible in 03.webp. The other opening uses a
    # matching family of sections and fittings, dressed for the child's room.
    half = width / 2
    base, transom, crown = .985, 1.902, 2.32
    divider = -.022 * width
    cap = mat('Satin charcoal aluminium', '242727', .32, .67)
    link(ramp(noise(135), (.24,)*3, (.42,)*3), inp['Roughness'])
    bead = mat('Powder coat edge', '363939', .318, .48)
    seal = mat('Glazing neoprene', '12181a', .76)
    steel = mat('Brushed stainless', 'b5b2a8', .31, 1.)
    bronze = mat('Satin champagne brass', 'dda961', .32, 1.)
    iron = mat('Graphite enamel', '323536', .374, .22)
    stone = textured('Honed limestone', 'd3c9b7', 'fbf7eb', .434, 16, 440, .00019)
    shell = textured('Ivory ABS', 'd7cebb', 'f7f2e8', .345, 59, 610, .000086)
    warm = mat('Porcelain enamel', 'e8e2d4', .31)
    dark = mat('Fan cavity', '090e11', .87)
    intake = mat('Air filter', '776f65', .79)
    bump(noise(620), .0007)
    glass = mat('Float glass | 6 mm', 'f4f8fb', .033, 1.)
    fr = node('Fresnel')
    # The straight-through approximation doesn't bend rays at the front face.
    # Compensate at the rear face so off-axis views don't hit a false TIR cut-off.
    back = node('NewGeometry')
    index = node('Math')
    index.operation = 'MULTIPLY_ADD'
    link(back.outputs['Backfacing'], index.inputs[0])
    index.inputs[1].default_value = 1/1.515 - 1.515
    index.inputs[2].default_value = 1.515
    link(index.outputs[0], fr.inputs[0])
    blend = node('MixShader')
    straight = node('BsdfTransparent')
    straight.inputs[0].default_value = (.979, .99, 1., 1.)
    link(fr.outputs[0], blend.inputs[0])
    link(straight.outputs[0], blend.inputs[1])
    link(bs.outputs[0], blend.inputs[2])
    link(blend.outputs[0], nt.nodes['Material Output'].inputs[0])
    link(ramp(noise(9), (.013,)*3, (.057,)*3), inp['Roughness'])
    bump(noise(2.6), .0005, .21)

    def disc(label, material, x, y, z, radius, length):
        o = lathe(label, material, x, y, z,
                  [(.00001, 0), (radius*.95, 0), (radius, .0004),
                   (radius, length*.84), (radius*.966, length*.961),
                   (.85*radius, length), (.00001, length)], 32)
        o.rotation_euler.x = pi/2
        return o

    def screw(x, y, z):
        disc('Countersunk head', steel, x, y, z, .00285, .00114)
        for a in (.31, 1.881):
            box('Drive', seal, x, y-.00115, z, .00345, .00015, .00074).rotation_euler.y = a

    def surround(m, x, y, z, w, h, gauge, depth, radius, label):
        for k in (-1, 1):
            box(label, m, x, y, z+k*(h-gauge)/2, w, depth, gauge, radius)
            box(label, m, x+k*(w-gauge)/2, y, z, gauge, depth, h-2*gauge, radius)

    def glazed(x0, x1, z0, z1, opening):
        x, z = (x0+x1)/2, (z0+z1)/2
        w, h = x1-x0, z1-z0
        rim = .022 if opening else .011
        surround(cap, x, .068, z, w, h, rim, .063, .0014, 'Casement')
        surround(bead, x, .034, z, w-.002, h-.002, .0035, .006, .00067, 'Drip lip')
        surround(seal, x, .061, z, w-2*rim, h-2*rim, .005, .013, .00082, 'Wet gasket')
        surround(cap, x, .075, z, w-2*rim, h-2*rim, .004, .009, .00065, 'Glass stop')
        pane = box('Glazing', glass, x, .068, z, w-2*rim-.006, .006, h-2*rim-.006)
        pane.visible_shadow = False

    # Cill, bead of caulk, weather seals and the stepped aluminium jambs.
    box('Stone stool', stone, 0, .046, base-.008, width+.063, .179, .026, .003)
    box('Undercut', stone, 0, -.011, base-.024, width+.041, .026, .008, .0016)
    surround(warm, 0, .068, 1.654, width, 1.333, .007, .093, .001, 'Reveal seal')
    surround(cap, 0, .073, 1.654, width-.009, 1.324, .026, .087, .0015, 'Perimeter')
    surround(bead, 0, .027, 1.654, width-.013, 1.32, .004, .007, .001, 'Inner lip')
    surround(seal, 0, .078, 1.654, width-.055, 1.278, .006, .062, .0008, 'Rubber edge')
    box('Transom beam', cap, 0, .071, transom, width-.058, .093, .056, .0016)
    for k in (-1, 1):
        box('Transom rebate', bead, 0, .024, transom+k*.021, width-.058, .006, .003, .00071)
        box('Transom clip', cap, k*.29, .074, 2.111, .023, .08, .363, .0014)
        a, b = sorted((k*.301, k*(half-.03)))
        glazed(a, b, 1.929, 2.29, False)
    box('Meeting stile', cap, divider, .071, 1.446, .037, .089, .859, .0012)
    box('Recess', seal, divider, .0256, 1.446, .005, .002, .85, .0005)
    for left in (True, False):
        a, b = (-half+.032, divider-.018) if left else (divider+.018, half-.032)
        x, w = (a+b)/2, b-a
        hz = 1.446
        if left:
            glazed(a, b, 1.018, 1.439, True)
            glazed(a, b, 1.453, 1.874, True)
            box('Left cross rail', cap, x, .061, hz, w, .061, .018, .0007)
        else:
            glazed(a, b, 1.018, 1.874, True)
        # The two leaves close toward the meeting stile. Set handles inside the guards.
        handed = 1 if left else -1
        handle = x + handed*(w/2-.011)
        height = 1.383 if left else 1.423
        box('Handle plate', iron, handle, .023, height, .021, .019, .101, .004)
        for k in (-1, 1):
            screw(handle, .0135, height+k*.041)
        disc('Lever rose', steel, handle, .015, height+.02, .009, .016)
        disc('Pivot', cap, handle, -.001, height+.02, .011, .01)
        box('Cranked latch', iron, handle-.006*handed, -.009, height-.011,
            .016, .013, .079, .0055).rotation_euler.y = handed*.162
        box('Handle return', bead, handle-.012*handed, -.009, height-.05, .015, .012, .01, .003)
        for dz in (-.32, .31):
            hinge = x - handed*w/2
            box('Hinge plate', cap, hinge, .029, hz+dz, .024, .009, .066, .001)
            for i in (-1,0,1):
                rod(steel if not i else cap, (hinge, .022, hz+dz+i*.021-.01),
                    (hinge, .022, hz+dz+i*.021+.01), .0059)

        # Architectural ironwork, not a motif on the glass. Two shallow horizontal
        # inserts at left and a tall insert with extended stiles at right.
        fy = -.022
        def bar(x0, z0, x1, z1, gauge):
            o = box('Welded grille', iron, (x0+x1)/2, fy, (z0+z1)/2,
                    hypot(x1-x0,z1-z0)+.0004, gauge*.9, gauge, min(.0008,gauge/6))
            o.rotation_euler.y = -atan2(z1-z0, x1-x0)
        def fixing(xx, zz):
            box('Mounting shoe', iron, xx, .001, zz, .018, .053, .021, .0012)
            screw(xx, fy-.005, zz)
        rx = w*(.397 if left else .294)
        rz = .1 if left else .333
        ax, az = (.033, .023) if left else (.047, .043)
        for mid in ([hz-.223, hz+.223] if left else [hz]):
            for k in (-1, 1):
                span = w*.514 if left else rx
                rise = rz if left else .43
                bar(x-span, mid+k*rz, x+span, mid+k*rz, .0091)
                bar(x+k*rx, mid-rise, x+k*rx, mid+rise, .0093)
                bar(x+k*ax, mid-az, x+k*ax, mid+az, .0041)
                bar(x-ax, mid+k*az, x+ax, mid+k*az, .0041)
                for sign in (-1,1):
                    bar(x+k*ax, mid+sign*az, x+k*rx, mid+sign*rz, .004)
                    fixing(x+k*span, mid+sign*rise)

    # Window-mounted compact AC, independently modelled slots and adjustment controls.
    center = 2.11
    box('Galvanized tray', steel, 0, .17, 1.932, .566, .423, .009, .002)
    box('Isolation strip', seal, 0, .054, center, .564, .083, .362, .004)
    box('Compressor case', warm, 0, .156, center, .549, .45, .352, .008)
    box('Housing reveal', bead, 0, -.068, center, .546, .005, .344, .002)
    box('Pressed fascia', shell, 0, -.088, center, .55, .038, .352, .0085)
    box('Screen rebate', intake, 0, -.107, 2.068, .524, .005, .245, .0024)
    box('Filter', dark, 0, -.11, 2.068, .514, .004, .234, .001)
    for i in range(34):
        box('Return air fin', shell, 0, -.116, 1.95+i*.00712, .518, .011, .0041, .00065).rotation_euler.x = .23
    for j in range(-5,6):
        box('Intake rib', shell, j*.0514, -.116, 2.068, .0034, .012, .238, .0006)
    box('Outlet shadow', dark, -.057, -.109, 2.239, .402, .011, .068, .003)
    surround(shell, -.057, -.117, 2.239, .411, .077, .0045, .026, .0014, 'Outlet surround')
    for j in range(5):
        box('Swing vane', bead, -.057, -.122, 2.212+.013*j, .398, .019, .0021, .00085).rotation_euler.x = .22
    for j in range(-3,4):
        box('Guide tab', warm, -.057+j*.0641, -.118, 2.239, .0024, .013, .066, .0006)
    box('Control reveal', intake, .206, -.109, 2.239, .103, .006, .068, .002)
    box('Control panel', warm, .206, -.112, 2.239, .101, .004, .065, .0018)
    for sign in (-1,1):
        xx = .206+sign*.024
        disc('Selector inset', seal, xx, -.114, 2.241, .0154, .003)
        disc('Knurled dial', warm, xx, -.116, 2.241, .014, .015)
        box('Thumb grip', shell, xx, -.132, 2.241, .0049, .0043, .026, .0017).rotation_euler.y = sign*.57
        for j in range(-4,5):
            a = j*.56
            box('Dial mark', cap, xx+.018*sin(a), -.1142, 2.241+.018*cos(a),
                .001, .00055, .0032).rotation_euler.y = a
    box('Indicator', seal, .206, -.1143, 2.213, .016, .001, .0037, .0004)
    box('Pilot lens', mat('Frosted jade','759884',.2), .206, -.1149, 2.213, .008, .0007, .0023)
    for k in (-1,1):
        for i in range(4):
            screw(k*.268, -.1068, 1.971+i*.091)
        for j in range(6):
            box('Case slot', intake, k*.2746, -.049+j*.007, center-.024, .0007, .0032, .182, .0003)

    # Share the Salon linen shader. The UVs below follow *unfolded* fabric length.
    fittings = runpy.run_path(str(P/'drapes.py'))
    linen, hem = fittings['_linen'](), fittings['_linen'](True)
    thread = mat('Cotton stitch', 'c4b598', .83)
    turn = fittings['_turn']
    coll = bpy.context.scene.collection

    def sheet(label, point, nx, ny, flip=False):
        verts, faces, edge, uv = [], [], [], []
        def arclength(path):
            result = [0.]
            for p0, p1 in zip(path, path[1:]):
                result.append(result[-1] + (Vector(p1)-Vector(p0)).length)
            return result
        warp = arclength([point(i/nx, .5) for i in range(nx+1)])
        weft = arclength([point(.5, i/ny) for i in range(ny+1)])
        for j in range(ny+1):
            for i in range(nx+1):
                k = len(verts)
                verts.append(point(i/nx, j/ny))
                uv.append((warp[i], weft[j]))
                if i*j:
                    f = (k-nx-2,k-nx-1,k,k-1)
                    faces.append(f[::-1] if flip else f)
                    edge.append(int(min(warp[i],warp[-1]-warp[i-1])<.016 or
                                    weft[j]<(.044 if side else .009) or weft[-1]-weft[j-1]<(.062 if side else .009)))
        fabric = mesh(label, verts, faces, linen, smooth=True)
        fabric.data.materials.append(hem)
        fabric.data.polygons.foreach_set('material_index', edge)
        fabric.data.uv_layers.new(name='Unfolded metres').data.foreach_set(
            'uv', [q0 for f in faces for vi in f for q0 in uv[vi]])
        perimeter = [[point(i/nx, b) for i in range(nx+1)] for b in (0, 1)]
        perimeter.extend([[point(b, i/ny) for i in range(ny+1)] for b in (0, 1)])
        wire('Linen welting', thread, perimeter, .00096)
        if side:
            runs = [[point(i/nx, j/ny) for i in range(nx+1)] for j in (1,3,ny-4,ny-1)]
            wire('Felled hem', thread, runs, .00039)

    if side:
        # A: two sheers, finished just below the window board, kept well off the bed.
        ry, rz = -.099, 2.503
        top = rz-.036
        rod(bronze, (-half-.103,ry,rz), (half+.103,ry,rz), .0097)
        for k in (-1,1):
            xx = k*(half+.085)
            disc('Wall bracket', bronze, xx, .001, rz, .024, .009)
            disc('Spigot', bronze, xx, -.006, rz, .0078, .092)
            turn(coll, 'Cradle', (xx,ry,rz), (k,0,0),
                 [(-.008,.010),(-.006,.0128),(.006,.0128),(.008,.010)],bronze)
            turn(coll, 'Finial', (xx,ry,rz), (k,0,0),
                 [(.013,.009),(.015,.011),(.017,.013),(.023,.013),(.024,.012),(.025,.009)],bronze)
            def drape(u,v):
                t = 1-v
                phase = tau*4*u + t*(.52*sin(8*u+4*v+k)+.21*cos(15*u+3*v))
                radius = .037+.0035*sin(11*u+k)+.002*t
                x = half+.058 - u*(.159+.024*t*t) +.002*sin(14*u+k)
                x += t*(.005*sin(4*v+7*u+k)+.0055*sin(v*6+k)) - .0019*sin(2*phase)
                y = ry + radius*(sin(phase)+.091*sin(2*phase))
                y += t*(.002*cos(21*u-6*v)+.0022*sin(v*8+k))
                foot = .895+.005*cos(phase+k)+.002*sin(19*u+3*k)
                z = foot + v*(top-foot-.004*sin(phase)**2)
                return (k*x,y,z)
            sheet('Linen | gathered sheer', drape, 208, 112, k>0)
            for j in range(9):
                x, y, z = drape(j/8,1)
                profile = [(.00185*sin(a*tau/16),.015+.00185*cos(a*tau/16)) for a in range(16)]
                turn(coll, 'Glider', (x,ry,rz-.00345), (1,0,0), profile, bronze, 40, True)
                rod(bronze, (x,y,z-.004), (x,y,z+.018), .00153)
                rod(bronze, (x,y,z-.005), (x,y,z+.005), .003)
    else:
        # B: a cordless Roman shade stacked above the grille. The shallow
        # layered hems keep the desk clear and the cooling vents unobstructed.
        span = width+.104
        box('Shade cassette', warm, 0,-.04,2.607,span-.012,.079,.056,.004)
        for k in (-1,1):
            box('End shoe', bronze, k*(span-.008)/2,-.04,2.608,.008,.08,.042,.002)
            box('Returns', warm, k*(span-.018)/2,-.022,2.536,.012,.045,.15,.003)
        def fold(u,v,layer):
            ripple = (layer+1)*.74
            x = (u-.5)*span + .0018*sin(v*pi + ripple)
            bulge = .013*sin(pi*v)
            y = -.038 - layer*.0185 - bulge
            y += .0016*sin(5*pi*u + ripple+v) + .001*cos(39*u + layer + 3*v)
            upper = 2.431 + layer*.039
            low = 2.33 + layer*.039
            if layer:
                low += -.006*sin(3*pi*u)**2 + .0016*sin(15*u+ripple)
            z = low + (upper-low)*(1-cos(v*pi))*.5
            return Vector((x,y,z))
        for layer in range(6):
            def pleat(u,v):
                return fold(u,v,layer)
            sheet('Roman shade | fold %02d' % layer, pleat, 144, 32)
            edge = [[pleat(i/144, v) for i in range(145)] for v in (.153, .181)]
            wire('Roman shade seam', thread, edge, .00054)
            if layer:
                # Continuous reverse fold between adjacent faces; the taper
                # keeps the fabric behind the lip but off the lower batten.
                def tuck(u,v):
                    p0, p1 = fold(u,0,layer), fold(u,1,layer-1)
                    p = p0.lerp(p1,v)
                    p.y -= .006*sin(pi*v)
                    p.z = p0.z + (p1.z-p0.z)*(1-cos(pi*v))*.5
                    return p
                sheet('Roman shade | return', tuck, 144, 20, True)
        def top_flap(u,v):
            p = fold(u,1,5)
            p.y += .059*v
            p.z += .006*sin(pi*v)
            return p
        sheet('Roman shade | head tape', top_flap, 144, 10)
        rod(bronze, (-span/2,-.038,2.327),(span/2,-.038,2.327),.004)

