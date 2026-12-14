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
  const glowing = mat(0xf6deb3, 0.71, 0, {
    emissive: 0xfbc982,
    emissiveIntensity: 0.4,
  })
  const shades = [glowing]
  const circuit = components.find((d) => d.id === 'light0')
  anim.push(() => {
    for (const m of shades) m.emissiveIntensity = live(circuit) ? 1.22 : 0
  })
  const soft = mat(0xffffff, 0.36, 0, {
    transparent: true,
    opacity: 0.065,
    depthWrite: false,
  })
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
  const contactMat = new T.MeshBasicMaterial({
    map: contactMap,
    transparent: true,
    depthWrite: false,
  })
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
  const leafMats = [0x435238, 0x5e693a, 0x758049, 0x304328].map((v) => mat(v, 0.5, 0, { side: T.DoubleSide }))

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
    const node = (t) => [
      x + dx * t + 0.021 * Math.sin(5 * t),
      y + len * (1.16 * t - 0.16 * t * t),
      z + dz * t,
    ]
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
    for (let k = -1; k <= 1; k++)
      line(chair, wood, [k * 0.086, 0.431, -0.17], arch(0.5 - k * 0.135), 0.012, 12)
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
