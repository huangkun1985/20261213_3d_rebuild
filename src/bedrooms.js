import * as T from 'three'

// Each mattress is built in local coordinates, head at zero, foot towards +Z.
// The drape and piping share their parametric profile so the seams follow every fold.
export function furnishBedrooms({
  group,
  box,
  mesh,
  cyl,
  line,
  pipe,
  oval,
  mat,
  wood,
  brass,
  steel,
  fabric,
  part,
  obstacle,
  anim,
  live,
  components,
}) {
  const { sin, cos, PI, exp, abs, pow } = Math
  function roomLamp(room) {
    const bulb = mat(0xffefcf, 0.53, 0, { emissive: 0xffc379, emissiveIntensity: 0 })
    const light = components?.find((d) => d.kind === 'light' && d.room === room)
    if (light && live) anim?.push(() => (bulb.emissiveIntensity = live(light) ? 1.13 : 0))
    return bulb
  }
  const chalk = mat(0xeee7d5),
    graphite = mat(0x352e27),
    cream = fabric(0xefe5ce),
    pearl = fabric(0xfff9ea),
    sage = fabric(0x747958),
    forest = fabric(0x414e3c),
    rust = fabric(0xb25f40),
    ochre = mat(0xd59647),
    ink = mat(0x364951),
    clay = mat(0xb45f41),
    walnut = mat(0x674630),
    coffee = fabric(0x765043),
    caramel = fabric(0xc28c5d),
    lamp = roomLamp(2),
    moss = mat(0x57684a),
    beige = mat(0xc8b493)
  const palette = [ink, chalk, clay, ochre, moss, beige, walnut]
  function fabricSurface(g, m, N, M, point) {
    const pos = [],
      uv = [],
      idx = []
    for (let j = 0; j <= M; j++)
      for (let i = 0; i <= N; i++) {
        pos.push(...point(i / N, j / M))
        uv.push(i / N, j / M)
        const k = j * (N + 1) + i
        if (i * j) idx.push(k - N - 2, k - 1, k, k - N - 2, k, k - N - 1)
      }
    const geo = new T.BufferGeometry()
    geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
    geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
    geo.setIndex(idx)
    geo.computeVertexNormals()
    return mesh(g, geo, m, 0, 0, 0)
  }
  function trim(g, m, at, count = 70, r = 0.0025, closed = false) {
    const p = Array.from({ length: count + (closed ? 0 : 1) }, (_, i) => new T.Vector3(...at(i / count)))
    mesh(g, new T.TubeGeometry(new T.CatmullRomCurve3(p, closed), count, r, 6, closed), m, 0, 0, 0)
  }
  function pillow(g, x, y, z, w, h, t, m, angle, yaw, roll = 0) {
    const pillow = group(g, x, y, z, yaw)
    pillow.rotation.order = 'YXZ'
    pillow.rotation.x = angle
    pillow.rotation.z = roll
    const signed = (v, a) => Math.sign(v) * pow(abs(v), a)
    // A pinched flange and shallow radial creases, concentrated along stitched edges.
    const coords = (u, v) => {
      const a = u * PI * 2,
        b = (0.5 - v) * PI,
        rad = pow(Math.max(0, cos(b)), 0.58),
        s = signed(cos(a), 0.39),
        q = signed(sin(a), 0.39),
        puff = sin(b),
        tuck = sin(42 * a + 10 * b + 1.2 * sin(a * 11)) * 0.28 + 0.72 * sin(24 * a - 3 * b + x)
      const crease = exp(-abs(puff) * 3.5) * tuck * rad
      return [
        s * rad * w * 0.5 + 0.005 * crease,
        q * rad * h * 0.5 + 0.004 * crease - 0.014 * (1 - s * s * rad * rad),
        t * (signed(puff, 0.82) * 0.5 + 0.095 * crease) + 0.013 * sin(a * 6 + x * 3) * rad ** 4,
      ]
    }
    fabricSurface(pillow, m, 92, 24, coords)
    trim(pillow, m, (u) => coords(u, 0.5), 92, 0.003, true)
  }
  function covers(g, w, len, kid) {
    const spread = kid ? sage : cream
    function drape(u, v) {
      const s = 2 * u - 1,
        a = abs(s),
        e = Math.max(0, (a - 0.87) / 0.13),
        end = Math.max(0, (v - 0.86) / 0.14),
        r = e * PI * 0.5,
        f = end * PI * 0.5,
        t = s * 3.3 + v * 2 + 0.15 * sin(v * 9 + s * 6),
        wave = sin(11 * t + sin(v * 9) + 0.65 * sin(t * 4)) + sin(9 * t - 17 * v) * 0.56,
        cross = sin(27 * v + 4 * s + 2 * cos(7 * s)),
        crease =
          (0.007 * wave + 0.006 * cross + 0.005 * sin(33 * s - 7 * v + sin(15 * v))) *
          (0.65 + 0.35 * cos(8 * s + 5 * v)),
        x =
          Math.sign(s) *
          ((Math.min(0.87, a) * (w / 2 - 0.058)) / 0.87 + 0.101 * sin(r) + e * (0.012 * wave + 0.008 * cross)),
        z =
          0.36 +
          (len - 0.445) * Math.min(v / 0.86, 1) +
          0.134 * sin(f) +
          0.037 * sin(4 * s + 0.63) * exp(-v * 8) +
          end * 0.015 * wave,
        y =
          0.581 -
          0.204 * (1 - cos(r)) -
          0.222 * (1 - cos(f)) +
          0.115 * e * end +
          crease * (1 + 1.5 * e) +
          0.015 * sin(9 * s + v * 5) +
          0.009 * sin(17 * v + s * 5) +
          0.028 * exp(-pow((v - 0.065) / 0.063, 2))
      return [x, y, z]
    }
    fabricSurface(g, spread, 94, 74, drape)
    for (const i of [0, 1]) {
      trim(g, spread, (t) => drape(i, t))
      trim(g, spread, (t) => drape(t, i))
    }
    // The turned-back sheet and folded throw each have a rounded return under the top layer.
    function layer(a, b, m, height, n, thread) {
      const pt = (u, v) => {
        const [x, y, z] = drape(u, a + (b - a) * v + 0.012 * sin(8 * u))
        return [
          x + (u - 0.5) * 0.02,
          y + 0.009 + height * pow(sin(v * PI), 0.34) + 0.004 * sin(52 * u + 7 * v),
          z,
        ]
      }
      fabricSurface(g, m, 92, 22, pt)
      for (let i = 0; i < n; i++) trim(g, thread, (t) => pt(t, 0.89 - i * 0.055), 80, 0.0023)
      return pt
    }
    layer(0.008, 0.132, pearl, 0.021, 2, cream)
    const blanket = layer(0.563, 0.804, kid ? rust : forest, 0.026, 3, kid ? cream : sage)
    for (let j = 0; j < 72; j++) {
      const [x, y, z] = blanket((j + 0.4) / 72, 0.994)
      line(
        g,
        kid ? cream : sage,
        [x, y, z],
        [x + 0.006 * sin(j), y - 0.011, z + 0.037 + 0.006 * cos(j * 2)],
        0.0024,
        5,
      )
    }
  }
  function bed(kid, cx, zh, w, l, progress) {
    const yaw = kid ? PI : 0
    const base = part(progress),
      g = group(base, cx, 0, zh, yaw)
    obstacle(base, cx, zh + ((kid ? -1 : 1) * l) / 2, w + 0.04, l + 0.055)
    // Recessed plinth, two flush drawers with inset pulls, solid oak cap.
    box(g, walnut, 0, 0.055, l / 2, w - 0.12, 0.11, l - 0.12)
    box(g, wood, 0, 0.211, l / 2, w, 0.249, l, 0.009)
    for (let i of [0.28, 0.76]) {
      const x = (kid ? 1 : -1) * (w / 2 + 0.008)
      box(g, wood, x, 0.208, i * l, 0.017, 0.218, l * 0.456, 0.005)
      box(g, graphite, x * 1.013, 0.271, i * l, 0.008, 0.021, 0.165, 0.004)
      box(g, brass, x * 1.021, 0.279, i * l, 0.01, 0.007, 0.168)
    }
    box(g, wood, 0, 0.548, 0.043, w + 0.036, 1.096, 0.086, 0.028)
    const pads = kid ? 3 : 5
    for (let i = 0; i < pads; i++)
      box(
        g,
        kid ? rust : sage,
        w * ((i + 0.5) / pads - 0.5),
        0.709,
        0.093,
        w / pads - 0.004,
        0.71,
        0.082,
        0.039,
      )
    const soft = group(part(progress + 0.17), cx, 0, zh, yaw)
    box(soft, pearl, 0, 0.432, l / 2 + 0.05, w - 0.034, 0.204, l - 0.103, 0.07)
    for (let y of [0.36, 0.496]) box(soft, cream, 0, y, l / 2 + 0.05, w - 0.032, 0.008, l - 0.096, 0.004)
    covers(soft, w, l, kid)
    const details = group(part(0.734 + (kid ? 0.048 : 0)), cx, 0, zh, yaw)
    if (kid) {
      pillow(details, 0, 0.685, 0.274, 0.715, 0.427, 0.179, pearl, -0.63, 0.08, 0.03)
      pillow(details, 0.116, 0.696, 0.403, 0.338, 0.304, 0.155, forest, -0.34, -0.075, -0.103)
    } else {
      for (const s of [-1, 1]) {
        pillow(
          details,
          s * 0.35,
          0.735,
          0.285,
          0.698,
          0.478,
          0.184,
          pearl,
          -0.485 + 0.077 * s,
          -0.073 * s,
          0.044 * s,
        )
        pillow(details, s * 0.324, 0.678, 0.45, 0.63, 0.355, 0.161, cream, -0.484, -0.093 * s, -0.025 * s)
      }
      pillow(details, -0.053, 0.678, 0.578, 0.568, 0.253, 0.147, rust, -0.308, -0.049, -0.036)
    }
  }
  bed(false, 4.126, 2.683, 1.48, 2.018, 0.136)
  bed(true, 4.379, 2.522, 0.965, 1.902, 0.201)
  function book(g, i, x, y, z, h = 0.224, w = 0.039) {
    const m = palette[i % palette.length],
      d = 0.147
    box(g, cream, x, y + h / 2, z, w - 0.005, h - 0.007, d - 0.007)
    for (const s of [-1, 1]) box(g, m, x + s * (w / 2 - 0.001), y + h / 2, z, 0.002, h, d)
    box(g, m, x, y + h / 2, z + d / 2, w, h, 0.006, 0.002)
    for (const t of [0.11, 0.15, 0.76])
      box(g, i % 4 ? brass : chalk, x, y + h * t, z + d / 2 + 0.0034, w * 0.83, 0.003, 0.001)
  }
  function library(g, x, y, z, n) {
    for (let i = 0; i < n; i++) book(g, i, x + i * 0.039, y, z, 0.202 + 0.013 * sin(i * 7.34))
  }
  function planter(g, x, y, z) {
    cyl(g, chalk, x, y + 0.064, z, 0.065, 0.128, 'y', 0.084)
    cyl(g, walnut, x, y + 0.13, z, 0.074, 0.007)
    for (let i = 0; i < 11; i++) {
      const dir = i * 2.4,
        dx = sin(dir),
        dz = cos(dir),
        h = 0.16 + 0.086 * sin(i * 1.79),
        d = 0.17 - 0.42 * h
      const top = [x + dx * d, y + 0.123 + h, z + dz * d]
      line(g, moss, [x, y + 0.128, z], top, 0.002, 6)
      const leaf = oval(g, i % 2 ? forest : moss, ...top, 0.029, 0.007, 0.071)
      leaf.rotation.order = 'YXZ'
      leaf.rotation.y = dir
      leaf.rotation.x = -0.18 - 0.46 * sin(i * 0.98)
    }
  }
  // Low-glare bedside lamps, oak bed wall and a framed, layered paper landscape.
  const a = group(part(0.078), 4.126, 0, 2.655)
  box(a, wood, 0, 0.694, 0.009, 1.592, 1.388, 0.018)
  for (let i = -23; i <= 23; i++) box(a, wood, i * 0.0335, 0.694, 0.018, 0.025, 1.38, 0.013, 0.003)
  box(a, wood, 0, 1.384, 0.07, 1.61, 0.028, 0.135, 0.005)
  const art = group(part(0.845), 4.126, 1.872, 2.655)
  box(art, walnut, 0, 0, 0.018, 0.836, 0.664, 0.036, 0.004)
  box(art, cream, 0, 0, 0.037, 0.805, 0.633, 0.006)
  box(art, beige, 0, 0, 0.041, 0.7, 0.517, 0.002)
  cyl(art, clay, 0.125, 0.099, 0.044, 0.093, 0.003, 'z', 0.093, 60)
  for (let i = 0; i < 3; i++) {
    const cut = new T.Shape()
    cut.moveTo(-0.35, -0.257)
    for (let j = 0; j <= 48; j++) {
      const u = j / 48
      cut.lineTo(0.7 * u - 0.35, 0.04 - i * 0.099 + 0.06 * cos(u * 4.6 + 2.44 * i) + 0.009 * sin(u * 11 + i))
    }
    cut.lineTo(0.35, -0.257)
    cut.closePath()
    mesh(art, new T.ShapeGeometry(cut), [cream, moss, forest][i], 0, 0, 0.047 + i * 0.002)
  }
  const lamps = group(part(0.82), 4.126, 0, 2.655)
  lamps.userData.device = 'light2'
  for (let x of [-0.655, 0.655]) {
    cyl(lamps, brass, x, 1.191, 0.041, 0.064, 0.046, 'z')
    line(lamps, brass, [x, 1.191, 0.055], [x, 1.191, 0.192], 0.011)
    oval(lamps, lamp, x, 1.191, 0.203, 0.079, 0.079, 0.079)
    cyl(lamps, brass, x, 1.26, 0.203, 0.047, 0.016)
  }
  // Shallow cabinet leaves a clear approach to the light switch at Z=3.78.
  const cabPart = part(0.47),
    cab = group(cabPart, 2.64, 0, 4.158, PI / 2)
  cab.scale.set(0.85, 1, 0.77)
  obstacle(cabPart, 2.64, 4.158, 0.3, 0.555)
  box(cab, walnut, 0, 0.05, 0, 0.568, 0.1, 0.293)
  box(cab, wood, 0, 1.223, 0, 0.65, 2.28, 0.365, 0.009)
  for (const s of [-1, 1]) {
    box(cab, chalk, s * 0.1615, 1.22, 0.191, 0.319, 2.252, 0.02, 0.006)
    line(cab, brass, [s * 0.034, 0.878, 0.221], [s * 0.034, 1.18, 0.221], 0.006)
    for (const y of [0.898, 1.158]) line(cab, brass, [s * 0.034, y, 0.221], [s * 0.034, y, 0.198], 0.004)
  }
  // Child's desk and aperture to the bedside socket are kept clear of the sash and the door arc.
  const deskPart = part(0.408),
    desk = group(deskPart, 3.2, 0, 0.317)
  obstacle(deskPart, 3.2, 0.317, 1.262, 0.548)
  box(desk, wood, 0, 0.735, 0, 1.265, 0.038, 0.552, 0.015)
  box(desk, wood, 0, 0.643, -0.209, 1.188, 0.165, 0.02)
  for (const s of [-1, 1])
    for (const f of [-1, 1]) {
      const x = s * 0.562,
        z = f * 0.196
      line(desk, wood, [x * 1.037, 0.02, z * 1.12], [x, 0.711, z], 0.026, 18)
      cyl(desk, brass, x * 1.037, 0.022, z * 1.12, 0.026, 0.04)
    }
  box(desk, wood, 0, 0.679, 0, 1.184, 0.078, 0.465, 0.007)
  box(desk, chalk, 0, 0.678, 0.24, 1.156, 0.062, 0.016, 0.006)
  box(desk, walnut, 0, 0.678, 0.257, 0.162, 0.014, 0.02, 0.006)
  const shelf = group(part(0.521), 2.801, 0.754, 0.194)
  for (const x of [-0.205, 0.205]) box(shelf, wood, x, 0.593, 0, 0.022, 1.186, 0.288, 0.005)
  for (const y of [0.015, 0.386, 0.754, 1.175]) box(shelf, wood, 0, y, 0, 0.397, 0.022, 0.284)
  const items = group(part(0.884), 2.801, 0.754, 0.194)
  library(items, -0.169, 0.027, 0.034, 8)
  library(items, -0.16, 0.399, 0.018, 4)
  planter(items, 0.04, 1.186, 0)
  for (let i = 0; i < 3; i++)
    box(items, [clay, ink, ochre][i], 0.11, 0.429 + i * 0.062, 0.029, 0.078, 0.06, 0.075, 0.01)
  // Stacking rainbow on the top shelf.
  for (let j = 0; j < 5; j++) {
    const r = 0.052 + j * 0.024
    const ring = new T.TorusGeometry(r, 0.012, 10, 42, PI)
    mesh(items, ring, [moss, chalk, beige, ochre, clay][j], 0, 0.765, 0.019)
  }
  const chairPart = part(0.637),
    chair = group(chairPart, 3.302, 0, 0.891, -0.185)
  obstacle(chairPart, 3.302, 0.891, 0.44, 0.438)
  for (const s of [-1, 1]) {
    for (const t of [-1, 1])
      line(chair, wood, [s * 0.181, 0.017, t * 0.181], [s * 0.131, 0.42, t * 0.129], 0.021, 18)
    line(chair, wood, [s * 0.164, 0.411, 0.159], [s * 0.164, 0.781, 0.212], 0.017)
  }
  box(chair, wood, 0, 0.411, 0, 0.41, 0.042, 0.39, 0.021)
  box(chair, sage, 0, 0.444, 0, 0.406, 0.056, 0.39, 0.028)
  box(chair, wood, 0, 0.74, 0.212, 0.429, 0.151, 0.037, 0.017).rotation.x = 0.117
  const writing = group(part(0.929), 3.331, 0.754, 0.336)
  for (const s of [-1, 1]) {
    box(writing, ink, s * 0.091, 0.005, 0, 0.181, 0.009, 0.237, 0.003)
    box(writing, chalk, s * 0.089, 0.016, 0, 0.173, 0.015, 0.226, 0.003)
    for (let j = -6; j < 7; j++) box(writing, beige, s * 0.09, 0.024, 0.014 * j, 0.147, 0.0007, 0.0009)
  }
  line(writing, ochre, [0.052, 0.028, 0.068], [0.175, 0.03, -0.036], 0.004)
  cyl(writing, ink, 0.292, 0.059, -0.128, 0.046, 0.118)
  for (let j = 0; j < 7; j++) {
    const x = 0.292 + 0.029 * sin(j * 0.96),
      z = -0.128 + 0.026 * cos(j * 0.96),
      h = 0.158 + 0.016 * cos(j * 4)
    line(writing, palette[j], [0.292, 0.033, -0.128], [x, h, z], 0.0056, 6)
    cyl(writing, beige, x, h + 0.006, z, 0.0056, 0.012, 'y', 0, 6)
  }
  cyl(writing, forest, -0.216, 0.01, -0.123, 0.09, 0.018)
  const joint = [-0.228, 0.296, -0.162]
  line(writing, brass, [-0.216, 0.016, -0.123], joint, 0.008)
  line(writing, brass, joint, [-0.056, 0.41, -0.103], 0.008)
  cyl(writing, forest, ...joint, 0.021, 0.037, 'z')
  const shade = group(writing, -0.044, 0.366, -0.103)
  shade.userData.device = 'light1'
  shade.rotation.z = 0.34
  cyl(shade, forest, 0, 0, 0, 0.091, 0.109, 'y', 0.038)
  oval(shade, roomLamp(1), 0, -0.048, 0, 0.065, 0.024, 0.065)
  // Jointed, seated bear with contrasting paw pads, raised snout and a knitted neckerchief.
  const bear = group(part(0.952), 4.645, 0.58, 1.974, -PI * 0.76)
  oval(bear, caramel, 0, 0.123, 0, 0.108, 0.128, 0.092)
  oval(bear, cream, 0, 0.112, 0.06, 0.075, 0.095, 0.04)
  oval(bear, caramel, 0, 0.282, 0, 0.134, 0.117, 0.113)
  for (const s of [-1, 1]) {
    oval(bear, caramel, 0.101 * s, 0.367, -0.01, 0.051, 0.052, 0.033)
    oval(bear, coffee, 0.101 * s, 0.367, 0.005, 0.034, 0.037, 0.021)
    oval(bear, graphite, 0.05 * s, 0.303, 0.104, 0.011, 0.012, 0.009)
    oval(bear, chalk, 0.05 * s + 0.003, 0.307, 0.111, 0.003, 0.003, 0.002)
    oval(bear, caramel, 0.094 * s, 0.146, 0.046, 0.047, 0.087, 0.049).rotation.z = s * 0.48
    oval(bear, caramel, 0.074 * s, 0.048, 0.085, 0.06, 0.059, 0.085)
    oval(bear, coffee, 0.074 * s, 0.048, 0.151, 0.043, 0.042, 0.019)
    pipe(
      bear,
      coffee,
      [
        [0, 0.249, 0.157],
        [s * 0.013, 0.239, 0.154],
        [s * 0.023, 0.244, 0.153],
      ],
      0.0016,
      true,
    )
  }
  oval(bear, cream, 0, 0.256, 0.103, 0.063, 0.047, 0.055)
  oval(bear, coffee, 0, 0.273, 0.154, 0.024, 0.016, 0.011)
  line(bear, coffee, [0, 0.266, 0.157], [0, 0.249, 0.157], 0.0018)
  cyl(bear, rust, 0, 0.202, 0.003, 0.105, 0.034)
  oval(bear, rust, -0.038, 0.191, 0.101, 0.025, 0.021, 0.017)
  box(bear, rust, -0.06, 0.151, 0.111, 0.038, 0.079, 0.008, 0.003).rotation.z = -0.43
  // Woven round play mat with concentric cords.
  const matB = group(part(0.08), 3.3, 0, 1.432)
  cyl(matB, cream, 0, 0.008, 0, 0.502, 0.012, 'y', 0.502, 82)
  for (let i = 0; i < 7; i++) {
    const r = 0.49 - i * 0.016
    trim(matB, i % 3 ? cream : rust, (u) => [r * cos(u * 2 * PI), 0.014, r * sin(u * 2 * PI)], 96, 0.005, true)
  }
  // A stylised sleeping moon, stars and corded pennants on the child's side wall.
  const sky = group(part(0.964), 4.955, 1.58, 1.46, -PI / 2)
  const moon = new T.Shape()
  moon.absarc(0, 0, 0.215, PI * 0.35, PI * 1.65, false)
  moon.bezierCurveTo(-0.119, -0.118, -0.119, 0.118, 0.215 * cos(PI * 0.35), 0.215 * sin(PI * 0.35))
  mesh(
    sky,
    new T.ExtrudeGeometry(moon, { depth: 0.017, bevelThickness: 0.003, bevelSize: 0.003, bevelSegments: 2 }),
    ochre,
    0,
    0,
    0.005,
  )
  for (let k = 0; k < 7; k++) {
    const star = new T.Shape(),
      r = 0.026 + 0.011 * (k % 3)
    for (let j = 0; j <= 10; j++) {
      const a = (j * PI) / 5,
        b = j % 2 ? r * 0.49 : r
      if (!j) star.moveTo(0, r)
      else star.lineTo(sin(a) * b, cos(a) * b)
    }
    mesh(
      sky,
      new T.ExtrudeGeometry(star, {
        depth: 0.012,
        bevelThickness: 0.002,
        bevelSize: 0.002,
        bevelSegments: 2,
      }),
      k % 2 ? beige : clay,
      (k - 3) * 0.184,
      0.274 * sin(k * 4.5 + 1.66),
      0.005,
    )
  }
  const string = (u) => [1.53 * (u - 0.5), 0.636 - 0.142 * sin(u * PI), 0.029]
  trim(sky, walnut, string, 60, 0.003)
  for (let i = 1; i <= 8; i++) {
    const pennant = new T.Shape()
    pennant.moveTo(-0.069, 0)
    pennant.lineTo(0, -0.167)
    pennant.lineTo(0.069, 0)
    pennant.closePath()
    const flag = mesh(
      sky,
      new T.ExtrudeGeometry(pennant, { depth: 0.004, bevelEnabled: false }),
      [rust, sage, ochre, cream][i % 4],
      ...string(i / 9),
    )
    flag.rotation.z = -0.282 * cos((PI * i) / 9)
  }
}
