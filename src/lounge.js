import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

const PI = Math.PI,
  TAU = 2 * PI
// Keep each installation phase independent. The TV's pick group and its screen are
// retained, and the static fittings in each phase share one draw per material.
function consolidate(root) {
  root.updateWorldMatrix(true, true)
  const inv = root.matrixWorld.clone().invert(),
    by = new Map()
  root.traverse((o) => {
    if (!o.isMesh || o.userData.screen || o.parent.userData.tv || o.material.transparent) return
    const list = by.get(o.material) || []
    list.push(o)
    by.set(o.material, list)
  })
  for (const [m, list] of by) {
    if (list.length < 2) continue
    const parts = list.map((o) => {
      const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone()
      g.applyMatrix4(inv.clone().multiply(o.matrixWorld))
      for (const k in g.attributes) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k)
      return g
    })
    const geo = mergeGeometries(parts)
    if (!geo) continue
    const joined = new T.Mesh(geo, m)
    joined.castShadow = joined.receiveShadow = true
    root.add(joined)
    list.forEach((o) => o.removeFromParent())
    parts.forEach((g) => g.dispose())
  }
}
function grid(n, m, xyz, rep = [1, 1]) {
  const pos = [],
    uv = [],
    idx = []
  for (let j = 0; j <= m; j++)
    for (let i = 0; i <= n; i++) {
      const u = i / n,
        v = j / m
      pos.push(...xyz(u, v))
      uv.push(u * rep[0], v * rep[1])
      if (i < n && j < m) {
        const a = j * (n + 1) + i,
          b = a + n + 1
        idx.push(a, a + 1, b, b, a + 1, b + 1)
      }
    }
  const g = new T.BufferGeometry()
  g.setIndex(idx)
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  g.computeVertexNormals()
  return g
}
function textileMap(draw, w = 512, h = 768) {
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  draw(canvas.getContext('2d'), w, h)
  const map = new T.CanvasTexture(canvas)
  map.anisotropy = 8
  map.colorSpace = T.SRGBColorSpace
  return map
}

export function furnishLounge({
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
  components,
  live,
}) {
  let seed = 44
  const random = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296
  const groups = []
  const phase = (n, name) => {
    const p = part(n)
    p.name = name
    groups.push(p)
    return p
  }
  const ivory = fabric(0xe0d2b9),
    backCloth = fabric(0xe9dfcf),
    linen = fabric(0xf8edd9)
  const moss = fabric(0x505737),
    clay = fabric(0xb26242),
    sand = fabric(0xb7a382)
  const dark = mat(0x24251e, 0.43, 0.32),
    cocoa = mat(0x584238, 0.59),
    walnut = mat(0x865d3f, 0.4)
  const paper = mat(0xf1e9d9, 0.67),
    ceramic = mat(0xe9dfc9, 0.22),
    umber = mat(0x894a30, 0.4),
    olive = mat(0x5d6542, 0.45)
  const glowing = mat(0xf6deb3, 0.71, 0, { emissive: 0xfbc982, emissiveIntensity: 0.4 })
  const shades = [glowing]
  const circuit = components.find((d) => d.id === 'light0')
  anim.push(() => {
    for (const m of shades) m.emissiveIntensity = live(circuit) ? 1.22 : 0
  })
  const soft = mat(0xffffff, 0.36, 0, { transparent: true, opacity: 0.065, depthWrite: false })
  const lathe = (p, m, x, y, z, profile, n = 40) =>
    mesh(
      p,
      new T.LatheGeometry(
        profile.map(([r, h]) => new T.Vector2(r, h)),
        n,
      ),
      m,
      x,
      y,
      z,
    )
  function curve(p, m, points, r, closed = false, sides = 6) {
    const path = new T.CatmullRomCurve3(
      points.map((a) => new T.Vector3(...a)),
      closed,
    )
    return mesh(p, new T.TubeGeometry(path, Math.max(14, points.length * 2), r, sides, closed), m, 0, 0, 0)
  }
  // Broad rounded rectangles machined from a continuous slab.
  function slab(p, m, x, y, z, w, h, d, r, bevel = 0.002) {
    const shape = new T.Shape(),
      a = w / 2,
      b = d / 2
    shape.moveTo(-a + r, -b)
    shape.lineTo(a - r, -b)
    shape.absarc(a - r, -b + r, r, -PI / 2, 0)
    shape.lineTo(a, b - r)
    shape.absarc(a - r, b - r, r, 0, PI / 2)
    shape.lineTo(-a + r, b)
    shape.absarc(-a + r, b - r, r, PI / 2, PI)
    shape.lineTo(-a, -b + r)
    shape.absarc(-a + r, -b + r, r, PI, PI * 1.5)
    shape.closePath()
    const geo = new T.ExtrudeGeometry(shape, {
      depth: h - 2 * bevel,
      curveSegments: 10,
      bevelThickness: bevel,
      bevelSegments: 2,
      bevelSize: bevel,
    })
    geo.rotateX(-PI / 2)
    return mesh(p, geo, m, x, y - h / 2 + bevel, z)
  }
  // Low-frequency grounding under furniture, retained when screen-space AO is unavailable.
  const contactMap = textileMap(
    (a, w, h) => {
      const g = a.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2)
      g.addColorStop(0, 'rgba(42,27,12,.40)')
      g.addColorStop(0.68, 'rgba(41,28,14,.19)')
      g.addColorStop(1, 'rgba(40,27,13,0)')
      a.fillStyle = g
      a.fillRect(0, 0, w, h)
    },
    96,
    96,
  )
  const contactMat = new T.MeshBasicMaterial({ map: contactMap, transparent: true, depthWrite: false })
  function contact(p, x, y, z, w, d) {
    const o = mesh(p, new T.PlaneGeometry(w, d), contactMat, x, y, z)
    o.rotation.x = -PI / 2
    o.receiveShadow = false
    o.renderOrder = 1
  }
  // A superelliptic cushion, with a softly slumped centre and a separate piped edge.
  const pow = (a, k) => Math.sign(a) * Math.pow(Math.abs(a), k)
  function cushion(p, m, x, y, z, w, h, d, angle = 0, puff = 0.37, welt = true) {
    const o = group(p, x, y, z)
    o.rotation.z = angle
    function envelope(u, v) {
      let a = TAU * u,
        t = (v - 0.5) * PI,
        q = pow(Math.cos(t), puff)
      const X = pow(Math.cos(a), puff) * q,
        Y = pow(Math.sin(t), puff),
        Z = -pow(Math.sin(a), puff) * q
      const dart =
        (0.017 * Math.cos(21 * Z + 5 * Y) + 0.009 * Math.sin(17 * Y + 2 * Z)) * (1 - Math.pow(Math.abs(X), 2))
      return [
        X * w * 0.5 * (1 - 0.055 * Y * Y + dart),
        Y * h * 0.5 * (1 - 0.026 * (1 - X * X) * (1 - Z * Z)),
        Z * d * 0.5 * (1 - 0.023 * X * X),
      ]
    }
    mesh(o, grid(48, 24, envelope, [1.6, 0.9]), m, 0, 0, 0)
    if (welt) {
      const loop = []
      for (let j = 0; j < 48; j++) loop.push(envelope(j / 48, 0.7))
      curve(o, m, loop, 0.0032, true)
    }
    return o
  }
  const rug = phase(0.05, 'Hand-bound oat wool rug')
  const rugCloth = fabric(0xbeb29d),
    edge = fabric(0x746958)
  slab(rug, rugCloth, 1.073, 0.007, 1.61, 1.615, 0.014, 2.28, 0.061, 0.001)
  for (const i of [-1, 1]) {
    for (let k = 0; k < 3; k++)
      box(
        rug,
        k === 2 ? sand : edge,
        1.073 + i * (0.764 - k * 0.013),
        0.0148,
        1.61,
        k === 2 ? 0.013 : 0.003,
        0.001,
        2.16,
      )
    for (let j = 0; j < 92; j++) {
      const xx = 0.31 + j * 0.01665
      line(
        rug,
        sand,
        [xx, 0.008, 1.61 + i * 1.138],
        [xx + random() * 0.008, 0.002, 1.61 + i * (1.16 + random() * 0.014)],
        0.002,
        5,
      )
    }
  }
  const sofa = phase(0.13, 'Two-seat cream boucle sofa')
  obstacle(sofa, 0.428, 1.61, 0.823, 1.986)
  contact(sofa, 0.46, 0.016, 1.61, 1.18, 2.53)
  for (const x of [0.156, 0.697])
    for (const z of [0.76, 2.46]) cyl(sofa, cocoa, x, 0.059, z, 0.034, 0.107, 'y', 0.046)
  slab(sofa, cocoa, 0.428, 0.108, 1.61, 0.707, 0.052, 1.806, 0.135)
  slab(sofa, ivory, 0.427, 0.186, 1.61, 0.798, 0.171, 1.95, 0.165, 0.029)
  // A continuous wraparound back and both arms, swept around a curved plan path.
  const railPath = new T.CatmullRomCurve3(
    [
      [0.733, 0.701],
      [0.53, 0.701],
      [0.275, 0.701],
      [0.151, 0.775],
      [0.114, 0.953],
      [0.114, 1.61],
      [0.114, 2.257],
      [0.15, 2.444],
      [0.276, 2.519],
      [0.54, 2.519],
      [0.733, 2.519],
    ].map(([x, z]) => new T.Vector3(x, 0, z)),
  )
  function shell(u, v) {
    const path = railPath.getPointAt(u),
      tan = railPath.getTangentAt(u),
      d = Math.min(1 - u, u)
    const factor = 0.04 + 0.96 * Math.sqrt(Math.max(0, 1 - (Math.max(0, 0.032 - d) / 0.032) ** 2))
    const a = v * TAU,
      lat = pow(Math.cos(a), 0.53) * 0.093 * factor
    const top = 0.62 + 0.175 * T.MathUtils.smoothstep(d, 0.085, 0.26)
    const y = 0.24 + (top - 0.24) * (0.5 + 0.5 * pow(Math.sin(a), 0.35) * factor)
    return [path.x + tan.z * lat, y, path.z - tan.x * lat]
  }
  const shellM = ivory.clone()
  shellM.side = T.DoubleSide
  mesh(sofa, grid(86, 26, shell, [4.2, 1.5]), shellM, 0, 0, 0)
  curve(
    sofa,
    ivory,
    Array.from({ length: 66 }, (_, i) => shell(i / 65, 0.25)),
    0.0035,
  )
  for (const z of [1.196, 2.024]) {
    cushion(sofa, ivory, 0.518, 0.351, z, 0.657, 0.205, 0.838, 0.012, 0.32)
    cushion(sofa, backCloth, 0.271, 0.625, z, 0.225, 0.508, 0.843, 0.185, 0.37)
  }
  const pillows = phase(0.75, 'Hand-finished scatter cushions')
  const pillow = (m, x, y, z, w, angle, tilt) => {
    const q = cushion(pillows, m, x, y, z, 0.195, w, w * 0.999, angle, 0.59, false)
    q.rotation.x = tilt
    q.rotation.y = (random() - 0.5) * 0.3
    const pts = []
    for (let i = 0; i < 52; i++) {
      const a = (i * TAU) / 52
      pts.push([0, pow(Math.cos(a), 0.57) * w * 0.494, pow(Math.sin(a), 0.57) * w * 0.495])
    }
    curve(q, m, pts, 0.003, true)
  }
  pillow(moss, 0.416, 0.628, 0.99, 0.423, 0.32, -0.16)
  pillow(clay, 0.49, 0.582, 1.208, 0.342, 0.43, 0.1)
  pillow(linen, 0.439, 0.633, 2.19, 0.447, 0.37, 0.19)
  const throwCloth = fabric(0x778062)
  throwCloth.side = T.DoubleSide
  const blanketPath = new T.CatmullRomCurve3(
    [
      [0.466, 2.2],
      [0.494, 2.348],
      [0.628, 2.399],
      [0.675, 2.518],
      [0.583, 2.674],
      [0.292, 2.671],
      [0.127, 2.654],
    ].map(([y, z]) => new T.Vector3(0, y, z)),
  )
  const throwPoint = (u, v) => {
    const p = blanketPath.getPointAt(v),
      t = blanketPath.getTangentAt(v)
    const q = 0.012 * Math.sin(38 * u + v * 2) + 0.006 * Math.sin(60 * u + 5 * v) + 0.009 * Math.cos(11 * u + v)
    return [
      0.345 + 0.355 * u + 0.016 * Math.sin(5 * v),
      p.y + q * t.z + 0.01 * Math.sin(u * 12) * v + 0.018 * (1 - u) * Math.sin(v * Math.PI),
      p.z - q * t.y,
    ]
  }
  mesh(pillows, grid(52, 35, throwPoint), throwCloth, 0, 0, 0)
  for (let j = 0; j < 32; j++) {
    const [x, y, z] = throwPoint(j / 31, 1)
    line(
      pillows,
      throwCloth,
      [x, y, z],
      [x - 0.009 + random() * 0.018, y - 0.038 - random() * 0.016, z + 0.011],
      0.002,
      5,
    )
  }
  const tea = phase(0.2, 'Low fluted walnut coffee table')
  const table = group(tea, 1.263, 0, 1.53, 0.08)
  obstacle(tea, 1.264, 1.53, 0.493, 0.702)
  contact(table, 0, 0.016, 0, 0.69, 0.86)
  slab(table, cocoa, 0, 0.043, 0, 0.301, 0.053, 0.454, 0.149)
  slab(table, walnut, 0, 0.19, 0, 0.321, 0.272, 0.48, 0.159)
  for (let j = 0; j < 54; j++) {
    const a = (TAU * j) / 54
    cyl(
      table,
      walnut,
      Math.sin(a) * 0.159,
      0.192,
      Math.cos(a) * 0.159 + Math.sign(Math.cos(a)) * 0.081,
      0.007,
      0.257,
      'y',
      0.007,
      7,
    )
  }
  for (const side of [-1, 1])
    for (let j = -4; j <= 4; j++)
      cyl(table, walnut, 0.161 * side, 0.192, j * 0.018, 0.007, 0.257, 'y', 0.007, 7)
  slab(table, cocoa, 0, 0.322, 0, 0.412, 0.02, 0.629, 0.19)
  slab(table, wood, 0, 0.349, 0, 0.488, 0.038, 0.711, 0.232, 0.007)
  const accents = phase(0.76, 'Living room objects')
  function book(g, m, x, y, z, w, h, d, a = 0) {
    const b = group(g, x, y, z, a)
    box(b, paper, 0, h / 2, 0, w - 0.003, h - 0.004, d - 0.004)
    for (const q of [0.001, h - 0.001]) box(b, m, 0, q, 0, w, 0.002, d)
    box(b, m, -w / 2, h / 2, 0, 0.003, h, d)
    box(b, brass, -w / 2 - 0.0018, h / 2, -d * 0.26, 0.001, h * 0.63, d * 0.105)
    return b
  }
  const objects = group(accents, 1.263, 0.368, 1.53, 0.08)
  book(objects, olive, 0.004, 0, -0.106, 0.21, 0.029, 0.285, 0.12)
  book(objects, paper, 0.001, 0.029, -0.114, 0.194, 0.022, 0.254, -0.025)
  cyl(objects, umber, 0.015, 0.057, -0.128, 0.051, 0.011)
  lathe(objects, ceramic, 0.015, 0.062, -0.128, [
    [0, 0],
    [0.031, 0],
    [0.036, 0.003],
    [0.041, 0.067],
    [0.039, 0.069],
    [0.037, 0.068],
    [0.034, 0.01],
    [0, 0.009],
  ])
  cyl(objects, cocoa, 0.015, 0.116, -0.128, 0.037, 0.002)
  mesh(objects, new T.TorusGeometry(0.022, 0.004, 8, 24), ceramic, 0.056, 0.098, -0.128)
  lathe(objects, umber, -0.03, 0, 0.158, [
    [0, 0],
    [0.044, 0],
    [0.048, 0.007],
    [0.075, 0.018],
    [0.085, 0.042],
    [0.082, 0.045],
    [0.077, 0.043],
    [0.068, 0.026],
    [0.046, 0.01],
    [0, 0.01],
  ])
  for (const [x, z] of [
    [-0.055, 0.155],
    [-0.005, 0.127],
    [-0.012, 0.175],
  ])
    oval(objects, olive, x, 0.042, z, 0.027, 0.027, 0.028)

  const joinery = phase(0.285, 'Slim oak media recess')
  obstacle(joinery, 2.202, 0.743, 0.332, 1.038)
  const tvWall = group(joinery, 2.37, 0, 0.746, -PI / 2)
  // A wall-hung console leaves the first bedroom jamb entirely clear.
  box(tvWall, wood, 0, 1.229, 0.009, 1.018, 1.745, 0.018, 0.003)
  for (let j = 0; j < 7; j++) box(tvWall, wood, -0.59 + j * 0.027, 1.24, 0.021, 0.022, 1.725, 0.042, 0.004)
  for (const x of [-0.254, 0.254]) box(tvWall, wood, x, 0.373, 0.148, 0.505, 0.248, 0.304, 0.01)
  box(tvWall, cocoa, 0, 0.376, 0.298, 1.009, 0.197, 0.012)
  for (let j = 0; j < 40; j++) {
    const x = (j - 19.5) * 0.0249
    box(tvWall, wood, x, 0.37, 0.31, 0.022, 0.194, 0.021, 0.004)
  }
  slab(tvWall, wood, 0, 0.507, 0.148, 1.021, 0.024, 0.318, 0.027)
  box(tvWall, glowing, 0, 0.232, 0.103, 0.889, 0.005, 0.01)
  contact(tvWall, 0, 0.001, 0.14, 1.25, 0.468)
  const screenPhase = phase(0.32, 'Television')
  const tv = group(screenPhase, 2.3, 1.099, 0.746, -PI / 2)
  tv.name = 'Living • television'
  tv.userData.tv = true
  box(tv, dark, 0, 0, -0.023, 0.632, 0.386, 0.032, 0.014)
  box(tv, dark, 0, 0, 0.001, 0.983, 0.568, 0.024, 0.008)
  const panel = mat(0x151b1e, 0.23, 0.26)
  const lcd = mesh(tv, new T.PlaneGeometry(0.97, 0.548), panel, 0, 0.002, 0.0136)
  lcd.name = 'TV screen'
  lcd.userData.screen = true
  box(tv, steel, 0, -0.28, 0.012, 0.043, 0.004, 0.004)
  const tvObjects = group(accents, 2.37, 0.519, 0.746, -PI / 2)
  slab(tvObjects, dark, 0, 0.024, 0.218, 0.543, 0.049, 0.071, 0.028)
  book(tvObjects, umber, 0.374, 0, 0.162, 0.158, 0.022, 0.204, 0.014)
  book(tvObjects, sand, 0.381, 0.022, 0.175, 0.137, 0.026, 0.174, 0.092)
  lathe(tvObjects, ceramic, -0.391, 0, 0.161, [
    [0, 0],
    [0.048, 0],
    [0.064, 0.009],
    [0.071, 0.053],
    [0.066, 0.081],
    [0.04, 0.11],
    [0.027, 0.115],
    [0.027, 0.137],
    [0.023, 0.137],
    [0.022, 0.108],
    [0.033, 0.1],
  ])
  const drapes = phase(0.37, 'Full-height woven drapes')
  cyl(drapes, brass, 1.19, 2.209, 0.265, 0.011, 2.29, 'x')
  for (const x of [0.083, 2.295]) {
    cyl(drapes, brass, x, 2.238, 0.265, 0.013, 0.053)
    cyl(drapes, brass, x, 2.263, 0.265, 0.02, 0.009)
  }
  const gauze = fabric(0xfff6e1)
  gauze.side = T.DoubleSide
  const inner = new T.MeshStandardMaterial({
    color: 0xfbf7ed,
    transparent: true,
    opacity: 0.38,
    depthWrite: false,
    side: T.DoubleSide,
    roughness: 0.93,
  })
  for (const side of [-1, 1]) {
    for (let i = 0; i < 2; i++) {
      const w = i ? 0.236 : 0.384
      const fold = (u, v) => {
        const wave = TAU * (u * (i ? 4 : 6) + 0.029 * Math.sin(5 * v + 7 * u) + 0.038 * (1 - v))
        const x = 1.19 + side * (1.145 - u * w * (1 + 0.12 * (1 - v)) - 0.02 * (1 - v) * Math.sin(v * 6 + u))
        const y = 0.03 + v * 2.158 + (1 - v) * 0.012 * Math.sin(wave)
        const z =
          (i ? 0.301 : 0.209) + 0.039 * Math.cos(wave) + 0.008 * Math.sin(2 * wave) + 0.025 * (1 - v) ** 4
        // The media joinery occupies the right reveal below the track.
        const tuck = side > 0 ? 0.142 * (1 - T.MathUtils.smoothstep(y, 1.68, 2.18)) : 0
        return [x, y, z - tuck]
      }
      const d = mesh(drapes, grid(66, 24, fold, [0.65, 2]), i ? gauze : inner, 0, 0, 0)
      d.castShadow = false
      if (i)
        for (let k = 0; k < 5; k++) {
          const [x, y] = fold(k / 4, 1)
          mesh(drapes, new T.TorusGeometry(0.02, 0.0022, 6, 20), brass, x, y + 0.017, 0.265).rotation.y = PI / 2
        }
    }
  }
  // Laurel tree and clipped stems. Each leaf has its own cupped surface and vein.
  const leafMats = [0x435238, 0x5e693a, 0x758049, 0x304328].map((v) => mat(v, 0.5, 0, { side: T.DoubleSide }))
  const botanicals = phase(0.85, 'Window tree and fresh branches')
  const leaf = (g, x, y, z, a, l, w, raise) => {
    const u = Math.cos(a),
      v = Math.sin(a)
    function point(t, s) {
      const width = w * Math.sin(t * PI) ** 0.78 * (s - 0.5) * 2
      const h = raise * t + l * (0.105 * Math.sin(t * PI) - 0.15 * t * t) + Math.abs(width) * 0.27
      return [x + l * t * u + width * v, y + h, z + l * t * v - width * u]
    }
    mesh(g, grid(7, 2, point), leafMats[Math.floor(random() * 4)], 0, 0, 0)
    if (l > 0.135)
      curve(
        g,
        leafMats[2],
        [[x, y, z], point(0.32, 0.5), point(0.72, 0.5), point(0.96, 0.5)],
        0.00085,
        false,
        4,
      )
  }
  function spray(g, x, y, z, a, len, reach, amount) {
    const dx = Math.cos(a) * reach,
      dz = Math.sin(a) * reach
    const node = (t) => [x + dx * t + 0.021 * Math.sin(5 * t), y + len * (1.16 * t - 0.16 * t * t), z + dz * t]
    curve(
      g,
      cocoa,
      Array.from({ length: 8 }, (_, i) => node(i / 7)),
      0.0038,
    )
    for (let j = 0; j < amount; j++) {
      const t = 0.235 + (0.73 * (j + 0.1)) / amount
      const size = 0.88 + random() * 0.26
      leaf(
        g,
        ...node(t),
        a + j * 2.4,
        Math.min(0.179, len * 0.27) * size,
        Math.min(0.042, len * 0.056) * size,
        len * 0.089 * random(),
      )
    }
  }
  const tree = group(botanicals, 0.325, 0, 0.455)
  contact(tree, 0, 0.001, 0, 0.51, 0.46)
  lathe(tree, ceramic, 0, 0, 0, [
    [0, 0],
    [0.114, 0],
    [0.121, 0.009],
    [0.135, 0.074],
    [0.141, 0.215],
    [0.135, 0.249],
    [0.129, 0.263],
    [0.119, 0.263],
    [0.119, 0.218],
    [0, 0.218],
  ])
  cyl(tree, cocoa, 0, 0.232, 0, 0.117, 0.012)
  curve(
    tree,
    walnut,
    [
      [0.022, 0.233, 0.03],
      [-0.012, 0.405, -0.004],
      [0.039, 0.839, 0.001],
      [0.003, 1.282, -0.014],
      [0.007, 1.49, -0.03],
    ],
    0.013,
  )
  for (let i = 0; i < 9; i++)
    spray(
      tree,
      0.019,
      0.515 + i * 0.081,
      -0.012,
      i * 2.4,
      0.425 + random() * 0.282,
      0.104 + random() * 0.078,
      13,
    )
  for (let i = 0; i < 4; i++) spray(tvObjects, -0.39, 0.123, 0.16, i * 1.75, 0.183 + random() * 0.093, 0.042, 6)

  const tablePhase = phase(0.46, 'Family dining nook')
  const dining = group(tablePhase, 1.746, 0, 4.418)
  obstacle(tablePhase, 1.746, 4.41, 1.034, 0.613)
  obstacle(tablePhase, 1.78, 4.846, 1.04, 0.342)
  contact(dining, 0, 0.001, 0, 1.09, 0.9)
  slab(dining, wood, 0, 0.739, 0, 1.058, 0.043, 0.613, 0.171, 0.006)
  slab(dining, walnut, 0, 0.709, 0, 0.954, 0.023, 0.512, 0.135)
  for (const x of [-0.336, 0.336]) {
    cyl(dining, wood, x, 0.348, 0, 0.061, 0.692, 'y', 0.05)
    cyl(dining, brass, x, 0.034, 0, 0.062, 0.021)
    slab(dining, wood, x, 0.017, 0, 0.179, 0.033, 0.42, 0.079)
  }
  const bench = group(dining, 0.007, 0, 0.415)
  slab(bench, wood, 0, 0.36, 0, 1.085, 0.067, 0.331, 0.046)
  for (const side of [-1, 1]) box(bench, wood, side * 0.419, 0.174, 0, 0.062, 0.332, 0.275, 0.014)
  cushion(bench, moss, 0, 0.42, 0, 1.077, 0.092, 0.355, 0, 0.32, false)
  box(bench, wood, 0, 0.671, 0.166, 1.085, 0.513, 0.033, 0.014)
  box(bench, moss, 0, 0.725, 0.11, 1.046, 0.344, 0.102, 0.048)
  for (let j = 0; j < 12; j++) box(bench, moss, (j - 5.5) * 0.086, 0.721, 0.069, 0.085, 0.322, 0.034, 0.016)
  const seating = phase(0.53, 'Bentwood dining chairs')
  for (let j of [-1, 1]) {
    const x = 1.746 + j * 0.264,
      z = 3.982 + (j < 0 ? -0.019 : 0.024)
    obstacle(seating, x, z, 0.414, 0.415)
    const chair = group(seating, x, 0, z, j < 0 ? 0.089 : -0.052)
    contact(chair, 0, 0.001, 0, 0.612, 0.548)
    for (let ix of [-1, 1])
      for (let iz of [-1, 1]) {
        line(chair, wood, [ix * 0.187, 0.013, iz * 0.176], [ix * 0.151, 0.43, iz * 0.139], 0.017, 14)
        cyl(chair, brass, ix * 0.187, 0.016, iz * 0.176, 0.016, 0.022)
        if (iz < 0) line(chair, wood, [ix * 0.15, 0.394, -0.141], [ix * 0.191, 0.738, -0.146], 0.016, 16)
      }
    slab(chair, wood, 0, 0.411, 0, 0.412, 0.047, 0.412, 0.146)
    slab(chair, sand, 0, 0.455, 0, 0.407, 0.061, 0.409, 0.138, 0.019)
    const arch = (t) => [
      0.207 * Math.cos(t * PI),
      0.738 + 0.036 * Math.sin(t * PI),
      -0.041 - 0.157 * Math.sin(t * PI),
    ]
    curve(
      chair,
      wood,
      Array.from({ length: 21 }, (_, i) => arch(i / 20)),
      0.0215,
      false,
      14,
    )
    for (let k = -1; k <= 1; k++) line(chair, wood, [k * 0.086, 0.431, -0.17], arch(0.5 - k * 0.135), 0.012, 12)
    for (let i = 0; i <= 1; i++) oval(chair, wood, ...arch(i), 0.021, 0.021, 0.021)
  }

  const dinner = phase(0.87, 'Hand-thrown dinnerware')
  const set = group(dinner, 1.746, 0.761, 4.418)
  for (const x of [-0.264, 0.264])
    for (const z of [-0.144, 0.144]) {
      cyl(set, sand, x, 0.001, z, 0.134, 0.002, 'y', 0.134, 36)
      lathe(set, ceramic, x, 0.002, z, [
        [0, 0],
        [0.07, 0],
        [0.087, 0.005],
        [0.109, 0.011],
        [0.111, 0.017],
        [0.108, 0.018],
        [0.09, 0.012],
        [0.065, 0.007],
        [0, 0.007],
      ])
      lathe(set, ceramic, x, 0.009, z, [
        [0, 0],
        [0.032, 0],
        [0.046, 0.006],
        [0.063, 0.025],
        [0.069, 0.052],
        [0.066, 0.052],
        [0.06, 0.028],
        [0.043, 0.009],
        [0, 0.007],
      ])
      for (let k of [1, 2])
        line(
          set,
          walnut,
          [x + 0.095 + 0.011 * k, 0.022, z - 0.104],
          [x + 0.096 + 0.011 * k, 0.022, z + 0.103],
          0.0028,
          7,
        )
    }
  lathe(set, olive, 0, 0, 0, [
    [0, 0],
    [0.031, 0],
    [0.045, 0.009],
    [0.058, 0.034],
    [0.059, 0.098],
    [0.048, 0.126],
    [0.019, 0.147],
    [0.019, 0.179],
    [0.014, 0.18],
    [0.014, 0.149],
  ])
  for (let i = 0; i < 4; i++) spray(set, 0, 0.156, 0, 2.2 * i, 0.232 + random() * 0.109, 0.068, 7)
  // Layered, lithographic artwork on cotton paper in recessed wood frames.
  function print(index) {
    return textileMap((a, w, h) => {
      const palette = ['#d7b896', '#dfcdc0', '#c8b9a5']
      a.fillStyle = palette[index]
      a.fillRect(0, 0, w, h)
      const forms = [
        [
          ['#c36a42', 360, 213, 100],
          ['#e7d6ba', 88, 485, 256],
          ['#414d40', 505, 843, 439],
          ['#9b542e', 40, 855, 329],
        ],
        [
          ['#736c4b', 195, 270, 157],
          ['#e4ddc4', 360, 185, 122],
          ['#be8050', 40, 604, 247],
          ['#242f2c', 590, 690, 300],
        ],
        [
          ['#ebddc7', 314, 295, 239],
          ['#7b865b', 146, 545, 176],
          ['#c36743', 512, 709, 283],
          ['#343a2c', 154, 912, 347],
        ],
      ]
      for (const [c, x, y, r] of forms[index]) {
        a.fillStyle = c
        a.beginPath()
        a.arc(x, y, r, 0, TAU)
        a.fill()
      }
      a.lineWidth = 1.4
      a.strokeStyle = '#f2e4cb'
      for (let j = 0; j < 8; j++) {
        a.beginPath()
        a.moveTo(40 + j * 7, 800)
        a.bezierCurveTo(21 + j * 9, 266, 486 + j * 9, 625, 441 + j * 7, 254)
        a.stroke()
      }
      for (let j = 0; j < 24000; j++) {
        a.fillStyle = j % 2 ? '#ffffff16' : '#351a1014'
        a.fillRect(random() * w, random() * h, random() * 2, random() * 3)
      }
    })
  }
  const artwork = phase(0.92, 'Framed screen prints')
  function frame(x, y, z, angle, w, h, index) {
    const p = group(artwork, x, y, z, angle)
    box(p, paper, 0, 0, 0.013, w, h, 0.025)
    for (const side of [-1, 1]) {
      box(p, cocoa, (side * w) / 2, 0, 0.021, 0.014, h + 0.015, 0.042, 0.001)
      box(p, cocoa, 0, (h / 2) * side, 0.021, w, 0.014, 0.042, 0.001)
    }
    const image = mat(0xffffff, 0.89, 0, { map: print(index) })
    mesh(p, new T.PlaneGeometry(w - 0.104, h - 0.113), image, 0, 0, 0.026)
    mesh(p, new T.PlaneGeometry(w - 0.014, h - 0.014), soft, 0, 0, 0.032)
  }
  frame(0.001, 1.516, 1.224, PI / 2, 0.594, 0.832, 0)
  frame(0.001, 1.516, 1.928, PI / 2, 0.594, 0.832, 1)
  frame(1.766, 1.595, 5.038, PI, 0.581, 0.701, 2)
  const lighting = phase(0.6, 'Fluted pendant and reading lamp')
  lighting.userData.device = 'light0'
  function pleats(g, x, y, z, top, bot, h, n) {
    const cloth = glowing.clone()
    shades.push(cloth)
    cloth.side = T.DoubleSide
    const shade = mesh(
      g,
      grid(n * 2, 5, (u, v) => {
        const a = u * TAU
        const r = top * v + bot * (1 - v) + 0.004 * Math.cos(a * n)
        return [r * Math.cos(a), h * v, -r * Math.sin(a)]
      }),
      cloth,
      x,
      y,
      z,
    )
    shade.castShadow = false
    for (let [r, yy] of [
      [top, h],
      [bot, 0],
    ])
      mesh(g, new T.TorusGeometry(r, 0.003, 5, 56), sand, x, y + yy, z).rotation.x = PI / 2
    oval(g, glowing, x, y + h * 0.32, z, 0.04, 0.052, 0.04)
    cyl(g, brass, x, y + h * 0.72, z, 0.019, h * 0.68)
  }
  cyl(lighting, dark, 1.75, 2.774, 4.4, 0.061, 0.031)
  cyl(lighting, dark, 1.75, 2.384, 4.4, 0.003, 0.768)
  cyl(lighting, brass, 1.75, 2.018, 4.4, 0.022, 0.085)
  pleats(lighting, 1.75, 1.792, 4.4, 0.089, 0.218, 0.199, 54)
  const standing = group(lighting, 0.207, 0, 2.905)
  contact(standing, 0, 0.001, 0, 0.46, 0.46)
  cyl(standing, cocoa, 0, 0.022, 0, 0.139, 0.044, 'y', 0.128)
  cyl(standing, brass, 0, 0.737, 0, 0.011, 1.414)
  cyl(standing, walnut, 0, 0.41, 0, 0.033, 0.74, 'y', 0.019)
  cyl(standing, brass, 0, 1.406, 0, 0.019, 0.09)
  pleats(standing, 0, 1.246, 0, 0.113, 0.188, 0.237, 38)
  const entry = phase(0.68, 'Entrance storage')
  // Shallow shoe cabinet is kept short of the inward-swinging main door.
  obstacle(entry, 0.096, 5.51, 0.192, 0.664)
  box(entry, cocoa, 0.094, 0.397, 5.504, 0.168, 0.722, 0.661, 0.006)
  for (let j = 0; j < 3; j++) {
    box(entry, wood, 0.188, 0.172 + j * 0.233, 5.504, 0.021, 0.224, 0.654, 0.005)
    box(entry, brass, 0.201, 0.27 + j * 0.233, 5.504, 0.008, 0.012, 0.12, 0.002)
  }
  slab(entry, wood, 0.111, 0.774, 5.504, 0.213, 0.031, 0.68, 0.028)
  const entryObjects = phase(0.965, 'Hallway details')
  lathe(entryObjects, umber, 0.117, 0.789, 5.453, [
    [0, 0],
    [0.044, 0],
    [0.076, 0.018],
    [0.079, 0.032],
    [0.074, 0.032],
    [0.06, 0.019],
    [0, 0.006],
  ])
  const mirror = mat(0xd4d7d2, 0.085, 0.83)
  const wallMirror = group(entryObjects, 0.025, 1.443, 5.514, PI / 2)
  cyl(wallMirror, brass, 0, 0, 0, 0.301, 0.034, 'z', 0.301, 64)
  cyl(wallMirror, mirror, 0, 0, 0.018, 0.294, 0.005, 'z', 0.294, 64)
  mesh(wallMirror, new T.TorusGeometry(0.295, 0.004, 7, 72), brass, 0, 0, 0.023)
  const console = group(entryObjects, 0.024, 1.418, 3.756, PI / 2)
  // A slender rail and hung woven bag keep this part of the through route clear.
  box(console, wood, 0, 0, 0, 0.687, 0.067, 0.033, 0.012)
  for (let k of [-1, 0, 1]) {
    cyl(console, wood, k * 0.204, 0.004, 0.043, 0.014, 0.063, 'z')
    cyl(console, brass, k * 0.204, 0.004, 0.076, 0.019, 0.008, 'z')
  }
  const tote = fabric(0x9c8055)
  const bag = group(console, -0.204, -0.327, 0.089)
  cushion(bag, tote, 0, 0, 0, 0.289, 0.282, 0.1, 0.12, 0.44, false)
  for (const side of [-1, 1])
    curve(
      bag,
      cocoa,
      [
        [-0.097, 0.092, 0.042 * side],
        [-0.026, 0.314, 0.018 * side],
        [0, 0.344, -0.021],
        [0.025, 0.312, 0.018 * side],
        [0.1, 0.092, 0.042 * side],
      ],
      0.006,
    )
  for (const p of groups) consolidate(p)
}
