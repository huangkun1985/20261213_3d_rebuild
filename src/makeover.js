import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

// Cabinet dimensions are in metres. Progress groups are always measured in
// apartment coordinates, so the same assets also work at an intermediate stage.
export function upgradeWet({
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
  const P = Math.PI / 2
  const cream = mat(0xf0e7d8, 0.3),
    clay = mat(0xb86740, 0.52),
    olive = mat(0x424e37, 0.34)
  const bronze = mat(0x846749, 0.32, 0.73),
    dark = mat(0x27291f, 0.42, 0.35),
    stone = mat(0xd2bf9e, 0.47)
  const linen = fabric(0xebe6da),
    moss = fabric(0x68755d),
    rust = fabric(0xad6045)
  const mirror = mat(0xc2cbc6, 0.18, 0.64, { envMapIntensity: 1.43 }),
    light = mat(0xffebc7, 0.26, 0, { emissive: 0xffd89c, emissiveIntensity: 0.57 })
  const circuit = components.find((d) => d.id === 'light4')
  anim.push(() => (light.emissiveIntensity = live(circuit) ? 1 : 0))
  const leaves = [0x39492a, 0x7c8e51, 0x516837, 0x98a66c].map((x) => mat(x, 0.51, 0, { side: T.DoubleSide }))
  const stages = []
  function stage(progress, name) {
    const g = part(progress)
    g.name = name
    stages.push(g)
    return g
  }
  // Preserve object ownership of an interactive pot and batch fixed pieces
  // within individual progress groups to minimise GPU draw calls.
  function batch(g) {
    const groups = new Map()
    g.traverse((o) => {
      if (!o.isMesh) return
      let p = o,
        owner = ''
      while (p && p !== g) {
        owner = owner || p.userData.device
        p = p.parent
      }
      const key = o.material.uuid + owner
      if (!groups.has(key)) groups.set(key, { m: o.material, owner, list: [] })
      groups.get(key).list.push(o)
    })
    for (let { m, owner, list } of groups.values()) {
      if (list.length === 1) continue
      let geos = list.map((o) => {
        const geo = o.geometry.clone()
        if (!geo.index) geo.setIndex(Array.from({ length: geo.attributes.position.count }, (_, i) => i))
        const matrix = new T.Matrix4()
        for (let p = o; p !== g; p = p.parent) {
          p.updateMatrix()
          matrix.premultiply(p.matrix)
        }
        return geo.applyMatrix4(matrix)
      })
      const merged = mergeGeometries(geos)
      if (!merged) continue
      const o = mesh(g, merged, m, 0, 0, 0)
      if (owner) o.userData.device = owner
      list.forEach((v) => v.removeFromParent())
    }
  }
  function ring(g, m, x, y, z, r, t, axis = 'y') {
    let o = mesh(g, new T.TorusGeometry(r, t, 7, 40), m, x, y, z)
    if (axis === 'y') o.rotation.x = P
    if (axis === 'x') o.rotation.y = P
    return o
  }
  function turn(g, m, x, y, z, profile) {
    return mesh(
      g,
      new T.LatheGeometry(
        profile.map((p) => new T.Vector2(...p)),
        48,
      ),
      m,
      x,
      y,
      z,
    )
  }
  function arcFront(g, m, x, y, z, w, h, thick, r) {
    const s = new T.Shape(),
      a = w / 2,
      b = h / 2
    s.moveTo(-a + r, -b)
    s.lineTo(a - r, -b)
    s.quadraticCurveTo(a, -b, a, -b + r)
    s.lineTo(a, b - r)
    s.quadraticCurveTo(a, b, a - r, b)
    s.lineTo(-a + r, b)
    s.quadraticCurveTo(-a, b, -a, b - r)
    s.lineTo(-a, -b + r)
    s.quadraticCurveTo(-a, -b, -a + r, -b)
    return mesh(
      g,
      new T.ExtrudeGeometry(s, {
        depth: thick,
        curveSegments: 16,
        bevelSize: 0.001,
        bevelThickness: 0.001,
        bevelSegments: 2,
      }),
      m,
      x,
      y,
      z,
    )
  }
  function plant(g, x, y, z, scale = 1) {
    const plant = group(g, x, y, z)
    plant.scale.setScalar(scale)
    turn(plant, clay, 0, 0, 0, [
      [0, 0],
      [0.047, 0],
      [0.05, 0.005],
      [0.059, 0.081],
      [0.064, 0.082],
      [0.064, 0.094],
      [0.055, 0.094],
      [0.054, 0.078],
    ])
    ring(plant, stone, 0, 0.085, 0, 0.063, 0.0017)
    cyl(plant, dark, 0, 0.081, 0, 0.055, 0.009)
    // Each blade is cupped down its midrib and bends outwards at its tip.
    for (let i = 0; i < 19; i++) {
      const blade = group(plant, 0, 0.081, 0, i * 2.399)
      const h = 0.072 + 0.012 * (i % 10),
        reach = 0.129 - 0.005 * (i % 13),
        verts = [],
        uv = [],
        index = []
      for (let j = 0; j <= 11; j++) {
        const t = j / 11,
          width = 0.0006 + 0.022 * Math.sin(Math.PI * t) ** 0.78
        const z = 0.012 + reach * (t * 0.49 + t * t * 0.51),
          y = h * (1.46 * t - 0.56 * t ** 3) - (0.038 + 0.008 * (i % 5)) * t ** 4
        for (let k = -1; k < 2; k++) {
          verts.push(k * width, y + Math.abs(k) * width * 0.26 + width * k * ((i % 3) - 1) * 0.14, z)
          uv.push((k + 1) / 2, t)
        }
        if (j)
          for (let k = 0; k < 2; k++) {
            const a = (j - 1) * 3 + k
            index.push(a, a + 3, a + 1, a + 1, a + 3, a + 4)
          }
      }
      const geo = new T.BufferGeometry()
      geo.setAttribute('position', new T.Float32BufferAttribute(verts, 3))
      geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
      geo.setIndex(index)
      geo.computeVertexNormals()
      mesh(blade, geo, leaves[i % 4], 0, 0, 0)
    }
  }
  function jar(g, x, y, z, r, h, m) {
    turn(g, m, x, y, z, [
      [0, 0],
      [r * 0.83, 0],
      [r, 0.006],
      [r, h - 0.017],
      [r * 0.94, h - 0.012],
      [r * 0.79, h - 0.011],
      [r * 0.79, h - 0.005],
      [0, h - 0.005],
    ])
    cyl(g, wood, x, y + h - 0.003, z, r * 0.97, 0.014)
    ring(g, bronze, x, y + h - 0.01, z, r * 0.91, 0.001)
    ring(g, stone, x, y + 0.018, z, r * 0.997, 0.001)
  }
  function cup(g, m, x, y, z, s = 1) {
    let c = group(g, x, y, z)
    c.scale.setScalar(s)
    turn(c, m, 0, 0, 0, [
      [0, 0],
      [0.03, 0],
      [0.032, 0.004],
      [0.034, 0.009],
      [0.042, 0.073],
      [0.041, 0.076],
      [0.038, 0.076],
      [0.037, 0.074],
      [0.031, 0.014],
      [0, 0.012],
    ])
    ring(c, stone, 0, 0.075, 0, 0.04, 0.001)
    pipe(
      c,
      m,
      [
        [0.039, 0.062, 0],
        [0.06, 0.062, 0],
        [0.061, 0.038, 0],
        [0.034, 0.014, 0],
      ],
      0.004,
      true,
    )
  }
  // Kitchen hood stays accessible below the oak housing. Leave a 25 mm
  // reveal at the window and avoid the sliding handle and passage to the bath.
  const wall = stage(0.28, '廚房 · 橡木吊櫃')
  const gap = mat(0x56412f, 0.53)
  box(wall, gap, 1.335, 2.274, 6.657, 0.631, 0.835, 0.267, 0.008)
  for (let i = 0; i < 2; i++) {
    const x = 1.178 + i * 0.315
    box(wall, wood, x, 2.274, 6.504, 0.311, 0.826, 0.03, 0.003)
    for (let j = 0; j < 19; j++)
      box(wall, wood, x - 0.143 + j * 0.01588, 2.274, 6.485, 0.011, 0.823, 0.012, 0.003)
    box(wall, brass, x, 1.869, 6.476, 0.304, 0.012, 0.017, 0.002)
  }
  box(wall, wood, 1.335, 1.853, 6.637, 0.637, 0.017, 0.312, 0.003)
  box(wall, light, 1.335, 1.843, 6.512, 0.581, 0.003, 0.015)
  box(wall, wood, 1.335, 2.702, 6.64, 0.64, 0.028, 0.3, 0.003)
  // Upper storage is shallow enough to keep the window fully operable.
  box(wall, gap, 2.008, 2.559, 6.688, 0.695, 0.294, 0.204, 0.004)
  for (let x of [1.834, 2.182]) {
    box(wall, wood, x, 2.559, 6.574, 0.344, 0.294, 0.022, 0.003)
    box(wall, brass, x, 2.427, 6.556, 0.116, 0.011, 0.019, 0.003)
  }
  box(wall, wood, 2.007, 2.4, 6.674, 0.7, 0.021, 0.229, 0.003)
  // Shallow side rail on the kitchen return, all above the countertop.
  const rail = stage(0.51, '廚房 · 黃銅掛架')
  cyl(rail, bronze, 1.065, 1.429, 6.465, 0.009, 0.395, 'z')
  for (let z of [6.289, 6.644]) {
    cyl(rail, brass, 1.041, 1.429, z, 0.007, 0.053, 'x')
    cyl(rail, bronze, 1.019, 1.429, z, 0.019, 0.01, 'x')
  }
  const tools = stage(0.77, '廚房 · 木匙與餐具')
  for (let i = 0; i < 3; i++) {
    const z = 6.355 + 0.093 * i
    ring(tools, brass, 1.065, 1.421, z, 0.018, 0.002, 'z')
    const q = group(tools, 1.066, 1.402, z)
    q.rotation.x = 0.04 * Math.cos(i * P)
    cyl(q, wood, 0, -0.089, 0, 0.007, 0.178, 'y', 0.009)
    ring(q, bronze, 0, -0.016, 0, 0.009, 0.001)
    if (i === 1) {
      box(q, wood, 0, -0.204, 0, 0.008, 0.068, 0.051, 0.004)
      for (let p of [-1, 0, 1]) box(q, gap, 0.004, -0.208, 0.011 * p, 0.001, 0.037, 0.003, 0.001)
    } else oval(q, wood, 0, -0.198, 0, 0.014, 0.043, 0.029)
  }
  const cooker = stage(0.795, '廚房 · 琺瑯燉鍋')
  const pot = group(cooker, 1.517, 0.917, 6.518)
  pot.userData.device = 'stove'
  turn(pot, olive, 0, 0, 0, [
    [0, 0],
    [0.084, 0],
    [0.094, 0.005],
    [0.101, 0.021],
    [0.103, 0.08],
    [0.106, 0.088],
    [0.107, 0.091],
    [0.098, 0.092],
    [0.096, 0.014],
    [0, 0.013],
  ])
  ring(pot, bronze, 0, 0.091, 0, 0.104, 0.0028)
  turn(pot, olive, 0, 0.093, 0, [
    [0, 0],
    [0.106, 0],
    [0.107, 0.005],
    [0.104, 0.01],
    [0.09, 0.02],
    [0.063, 0.027],
    [0.021, 0.034],
    [0, 0.034],
  ])
  for (let r of [0.054, 0.076, 0.089]) ring(pot, olive, 0, 0.13 - r * 0.21, 0, r, 0.0015)
  cyl(pot, brass, 0, 0.134, 0, 0.009, 0.017)
  cyl(pot, brass, 0, 0.145, 0, 0.019, 0.007, 'y', 0.022)
  for (let sign of [-1, 1])
    pipe(
      pot,
      olive,
      [
        [0.096 * sign, 0.073, -0.032],
        [0.134 * sign, 0.077, -0.031],
        [0.137 * sign, 0.078, 0.029],
        [0.096 * sign, 0.073, 0.034],
      ],
      0.007,
      true,
    )
  const still = stage(0.88, '廚房 · 窗台香草及調味罐')
  plant(still, 1.79, 1.102, 6.789, 0.53)
  // Narrow storage shelf clears both the kitchen and bathroom openings.
  const jars = stage(0.74, '廚房 · 木層板收納')
  box(jars, wood, 2.271, 1.4, 6.478, 0.171, 0.021, 0.402, 0.004)
  for (let z of [6.341, 6.599]) {
    box(jars, bronze, 2.348, 1.351, z, 0.009, 0.107, 0.018, 0.002)
    line(jars, bronze, [2.342, 1.306, z], [2.235, 1.39, z], 0.004)
  }
  jar(still, 2.277, 1.411, 6.345, 0.047, 0.139, cream)
  jar(still, 2.277, 1.411, 6.456, 0.046, 0.114, olive)
  jar(still, 2.277, 1.411, 6.565, 0.045, 0.097, cream)

  // Floating vanity beneath the existing basin; independent back opening
  // accommodates the trap and the two existing miniature isolation valves.
  const vanity = stage(0.34, '浴室 · 懸浮橡木洗面櫃')
  for (let side of [-1, 1]) box(vanity, wood, 3.66 + side * 0.258, 0.466, 6.577, 0.023, 0.39, 0.407, 0.005)
  box(vanity, wood, 3.66, 0.273, 6.577, 0.539, 0.026, 0.408, 0.004)
  box(vanity, gap, 3.66, 0.466, 6.391, 0.521, 0.371, 0.021, 0.004)
  for (let i of [-1, 1]) {
    const xc = 3.66 + i * 0.134
    box(vanity, wood, xc, 0.466, 6.369, 0.264, 0.37, 0.021, 0.004)
    for (let j = 0; j < 16; j++)
      box(vanity, wood, xc - 0.12 + 0.016 * j, 0.466, 6.356, 0.011, 0.365, 0.009, 0.003)
    const knobX = 3.66 + i * 0.032
    cyl(vanity, bronze, knobX, 0.593, 6.347, 0.007, 0.019, 'z')
    cyl(vanity, brass, knobX, 0.593, 6.335, 0.014, 0.009, 'z')
  }
  box(vanity, wood, 3.66, 0.658, 6.39, 0.53, 0.021, 0.055, 0.004)
  obstacle(vanity, 3.66, 6.563, 0.552, 0.45)
  const cab = stage(0.46, '浴室 · 弧角鏡櫃與銅框')
  arcFront(cab, wood, 3.422, 1.633, 6.703, 0.514, 0.866, 0.088, 0.074)
  arcFront(cab, light, 3.422, 1.633, 6.698, 0.508, 0.862, 0.004, 0.071)
  arcFront(cab, bronze, 3.422, 1.633, 6.682, 0.494, 0.847, 0.014, 0.068)
  arcFront(cab, mirror, 3.422, 1.633, 6.677, 0.48, 0.831, 0.004, 0.062)
  box(cab, wood, 3.422, 1.18, 6.677, 0.527, 0.023, 0.229, 0.007)
  box(cab, light, 3.422, 1.167, 6.579, 0.458, 0.005, 0.012, 0.002)
  // Open ledge opposite the basin. Its fixing points are clear of the door arc,
  // toilet cistern, dispenser, and rear window.
  const shelf = stage(0.55, '浴室 · 置物架及毛巾桿')
  box(shelf, wood, 4.135, 1.52, 5.411, 1.085, 0.028, 0.192, 0.007)
  for (let x of [3.682, 4.558]) {
    box(shelf, bronze, x, 1.436, 5.329, 0.023, 0.149, 0.012, 0.003)
    box(shelf, bronze, x, 1.498, 5.41, 0.022, 0.014, 0.171, 0.004)
    line(shelf, brass, [x, 1.374, 5.333], [x, 1.492, 5.472], 0.004)
  }
  cyl(shelf, brass, 3.651, 1.279, 5.403, 0.009, 0.655, 'x')
  for (let x of [3.358, 3.945]) {
    cyl(shelf, bronze, x, 1.279, 5.357, 0.009, 0.091, 'z')
    cyl(shelf, brass, x, 1.279, 5.322, 0.026, 0.009, 'z')
  }
  const textiles = stage(0.813, '浴室 · 雙面織紋浴巾')
  function towel(x, y, z, w, h, m) {
    const g = group(textiles, x, y, z)
    const rows = 47,
      columns = 36
    // Fold over the brass rail on a true semicircle. Both hems vary slightly;
    // the outer and inner folds are one continuous cloth mesh.
    const verts = [],
      uv = [],
      indices = []
    for (let j = 0; j <= rows; j++) {
      const f = j < 20 ? 1 - j / 20 : j > 27 ? (j - 27) / 20 : 0
      const t = Math.max(0, Math.min(1, (j - 20) / 7)) * Math.PI
      for (let i = 0; i <= columns; i++) {
        const u = i / columns
        const wave = Math.sin(24 * u + 0.44 * f) * 0.009 + Math.cos(58 * u + f) * 0.002
        const Y = 0.017 * Math.sin(t) - f * (h * (j < 20 ? 0.82 : 1) + 0.012 * Math.cos(7 * u))
        const Z = -0.017 * Math.cos(t) + f * (wave - (j < 20 ? 0.019 : -0.024))
        verts.push((u - 0.5) * w * (1 + 0.045 * f), Y, Z)
        uv.push(u, j / rows)
        if (i && j) {
          const k = j * (columns + 1) + i
          indices.push(k - columns - 2, k - columns - 1, k, k - columns - 2, k, k - 1)
        }
      }
    }
    const geom = new T.BufferGeometry()
    geom.setAttribute('position', new T.Float32BufferAttribute(verts, 3))
    geom.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
    geom.setIndex(indices)
    geom.computeVertexNormals()
    m.side = T.DoubleSide
    mesh(g, geom, m, 0, 0, 0)
    for (let j of [44, 45, 47]) {
      const pts = []
      for (let i = 0; i <= columns; i += 2) {
        const k = (j * (columns + 1) + i) * 3
        pts.push([verts[k], verts[k + 1], verts[k + 2] + 0.0013])
      }
      pipe(g, j === 47 ? m : linen, pts, j === 47 ? 0.0029 : 0.0013, true)
    }
  }
  towel(3.542, 1.279, 5.403, 0.246, 0.627, moss)
  towel(3.796, 1.279, 5.403, 0.179, 0.511, rust)
  const accents = stage(0.923, '浴室 · 植栽與洗浴用品')
  plant(accents, 4.536, 1.534, 5.407, 0.93)
  jar(accents, 4.278, 1.534, 5.412, 0.061, 0.11, stone)
  jar(accents, 4.122, 1.534, 5.412, 0.053, 0.141, olive)
  for (let j = 0; j < 3; j++) {
    const y = 1.569 + j * 0.068
    box(accents, j === 1 ? moss : linen, 3.837, y, 5.411, 0.292, 0.071, 0.163, 0.022)
    box(accents, j === 1 ? moss : linen, 3.833, y + 0.007, 5.484, 0.267, 0.032, 0.022, 0.01)
  }
  // A pair of pump dispensers on the counter, clear of the lever and the rim.
  function soap(x, y, z, m, s = 1) {
    const g = group(accents, x, y, z)
    g.scale.setScalar(s)
    turn(g, m, 0, 0, 0, [
      [0, 0],
      [0.026, 0],
      [0.031, 0.004],
      [0.031, 0.106],
      [0.028, 0.115],
      [0.014, 0.12],
      [0.012, 0.132],
    ])
    cyl(g, bronze, 0, 0.133, 0, 0.017, 0.014)
    cyl(g, brass, 0, 0.149, 0, 0.006, 0.021)
    box(g, bronze, -0.013, 0.162, 0, 0.052, 0.008, 0.012, 0.003)
    cyl(g, stone, 0, 0.06, 0, 0.0314, 0.045)
    for (let y of [0.048, 0.069]) ring(g, bronze, 0, y, 0, 0.0316, 0.0008)
  }
  soap(3.842, 0.844, 6.72, clay, 0.86)
  soap(3.487, 0.844, 6.722, olive, 0.72)
  // Wall hung ceramic cup and two slim terracotta brushes.
  cup(accents, cream, 3.477, 1.192, 6.618, 0.99)
  for (let j = 0; j < 2; j++) {
    const x = 3.465 + 0.02 * j,
      d = j ? -0.021 : 0.016
    line(accents, j ? olive : clay, [x - d * 0.3, 1.213, 6.618], [x + d, 1.361, 6.611], 0.0043)
    box(accents, stone, x + d, 1.364, 6.611, 0.01, 0.023, 0.006, 0.002)
    for (let k = 0; k < 5; k++) box(accents, linen, x + d, 1.356 + k * 0.0038, 6.604, 0.008, 0.003, 0.009)
  }
  for (let g of stages) batch(g)
}
