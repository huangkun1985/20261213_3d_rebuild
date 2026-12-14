import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

// The opening's local X points right as seen from the room. Local +Z points inside.
// Keep moving leaves, exhaust rotor and A/C banks as separate picking / animation roots.
const TAU = Math.PI * 2

function compact(g) {
  const byMaterial = new Map()
  for (const o of g.children) {
    if (!o.isMesh || o.material.transparent || o.userData.device) continue
    if (!byMaterial.has(o.material)) byMaterial.set(o.material, [])
    byMaterial.get(o.material).push(o)
  }
  for (const [mat, list] of byMaterial) {
    if (list.length < 2) continue
    const pieces = list.map((o) => {
      o.updateMatrix()
      const geo = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone()
      // Consolidate surfaces of tiny fittings into the shell, without duplicating section caps.
      return geo.applyMatrix4(o.matrix)
    })
    const merged = mergeGeometries(pieces)
    if (!merged) continue
    const part = new T.Mesh(merged, mat)
    part.name = mat.name || 'Hardware'
    part.castShadow = part.receiveShadow = true
    g.remove(...list)
    g.add(part)
  }
}

// The aluminium extrusion includes glass rebates, weather bead, a small drip lip
// and two narrow domed screw tracks. One profile runs along either frame axis.
const stock = new Map()
function extrusion(length, width, depth, vertical) {
  const key = [length, width, depth, vertical].join('/')
  if (stock.has(key)) return stock.get(key)
  const path = new T.Shape()
  const pairs = [
    [-0.5, -0.48],
    [-0.47, -0.5],
    [0.47, -0.5],
    [0.5, -0.48],
    [0.5, -0.33],
    [0.34, -0.33],
    [0.34, -0.23],
    [0.48, -0.23],
    [0.48, 0.32],
    [0.5, 0.32],
    [0.5, 0.465],
    [0.45, 0.5],
    [0.37, 0.5],
    [0.34, 0.44],
    [0.31, 0.44],
    [0.28, 0.5],
    [-0.28, 0.5],
    [-0.31, 0.44],
    [-0.34, 0.44],
    [-0.37, 0.5],
    [-0.45, 0.5],
    [-0.5, 0.465],
    [-0.5, 0.32],
    [-0.48, 0.32],
    [-0.48, -0.23],
    [-0.34, -0.23],
    [-0.34, -0.33],
    [-0.5, -0.33],
  ]
  pairs.forEach(([u, v], i) => path[i ? 'lineTo' : 'moveTo'](u * width, v * depth))
  path.closePath()
  let rail = new T.ExtrudeGeometry(path, { depth: length, bevelEnabled: false, steps: 1 })
  rail.translate(0, 0, -length / 2)
  const axis = vertical
    ? new T.Matrix4().set(-1, 0, 0, 0, 0, 0, 1, 0, 0, 1, 0, 0, 0, 0, 0, 1)
    : new T.Matrix4().set(0, 0, 1, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 1)
  rail.applyMatrix4(axis)
  stock.set(key, rail)
  return rail
}

function panelGlass(glass, frost) {
  const m = glass.clone()
  m.color = glass.color // Follow the host model's day/night tint.
  m.name = frost ? 'Textured privacy glass' : 'Aged float glass'
  m.opacity = frost ? 0.76 : 0.36
  m.transparent = true
  m.depthWrite = false
  m.side = T.DoubleSide
  m.forceSinglePass = true
  m.customProgramCacheKey = () => 'casement-weathering-2'
  m.onBeforeCompile = (shader) => {
    shader.vertexShader =
      'varying vec2 sashUV;\n' +
      shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n sashUV=uv;')
    shader.fragmentShader =
      `
   varying vec2 sashUV;
   float sashHash(vec2 p){
     vec3 a=fract(p.xyx*vec3(0.1031,0.103,0.0973));
     a+=dot(a,a.yzx+33.33);
     return fract((a.x+a.y)*a.z);
   }
   float sashNoise(vec2 p){
     vec2 s=floor(p), f=fract(p); f=f*f*(3.-2.*f);
     return mix(mix(sashHash(s),sashHash(s+vec2(1.,0.)),f.x),mix(sashHash(s+vec2(0.,1.)),sashHash(s+1.),f.x),f.y);
   }
  ` +
      shader.fragmentShader.replace(
        '#include <color_fragment>',
        `
    #include <color_fragment>
    vec2 edge=min(sashUV,1.-sashUV);
    float dirt=exp(-min(edge.x,edge.y)*29.);
    float rain=sashNoise(sashUV*vec2(90.,6.));
    float mottling=sashNoise(sashUV*vec2(12.,18.))*.68+sashNoise(sashUV*80.)*.32;
    float wear=dirt*(.18+mottling*.32)+.10*rain;
    diffuseColor.rgb*=vec3(1.-wear*.85,1.-wear*.92,1.-wear)+vec3((mottling-.52)*.18);
    diffuseColor.a=clamp(diffuseColor.a+dirt*.17+.12*rain+(mottling-.5)*.22,.0,.98);
  `,
      )
  }
  return m
}

// A swept, cambered blade. The root carries more pitch than the leading tip.
// Use shared points along both parameters so normal interpolation follows the twist.
function impellerBlade(radius) {
  const pos = [],
    uv = [],
    index = [],
    U = 18,
    V = 16
  for (let i = 0; i <= U; i++) {
    const t = i / U
    for (let j = 0; j <= V; j++) {
      const u = j / V - 0.5,
        span = Math.max(0.18, 1 - Math.pow(Math.abs(u) * 2, 4))
      const r = radius * (0.231 + t * (0.712 + 0.05 * span))
      const ang = -0.48 * t + u * (0.49 + 0.3 * Math.sin(Math.PI * t) + 0.1 * t)
      const z = radius * ((0.35 - 0.14 * t) * u + 0.058 * (1 - 4 * u * u) + 0.02 * t)
      pos.push(r * Math.cos(ang), r * Math.sin(ang), z)
      uv.push(t, j / V)
      if (i < U && j < V) {
        const a = i * (V + 1) + j,
          b = a + V + 1
        index.push(a, b, b + 1, b + 1, a + 1, a)
      }
    }
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geo.setIndex(index)
  geo.computeVertexNormals()
  return geo
}

export function makeWindowUnit(ctx, t, a, b, low, high, ri, thick) {
  const { group, box, mesh, cyl, line, pipe, add, rooms, mat, glass, anim, live, wire, led } = ctx
  const w = b - a,
    h = high - low,
    centre = (a + b) / 2
  const lounge = ri === 0,
    bedroom = ri === 1 || ri === 2,
    bath = ri === 4
  const frame = group(t.top, centre, low, 0)
  frame.name = rooms[ri][0] + ' · aluminium casement'
  const dark = mat(0x202727, 0.36, 0.54),
    seal = mat(0x101415, 0.79),
    iron = mat(0x303832, 0.41, 0.55)
  const stainless = mat(0xa3a7a2, 0.34, 0.78),
    edge = mat(0x5b605e, 0.41, 0.62)
  const ivory = mat(0xe5ddc8, 0.56),
    sill = mat(0xddd6c8, 0.48)
  dark.name = 'Anodised section'
  seal.name = 'Seal and shadow line'
  iron.name = 'Painted wrought grille'
  const viewGlass = panelGlass(glass, bath || bedroom)
  const slit = bedroom ? 0.686 : bath ? 0.71 : lounge ? 0.695 : 0.718,
    split = h * slit
  const aw = bedroom ? Math.min(0.565, w * 0.4) : Math.min(0.515, w * 0.235)
  const acx = lounge ? w * 0.293 : 0
  const bars = (g, x, y, len, width = 0.03, z = 0, depth = 0.061, vertical = false, metal = dark) =>
    mesh(g, extrusion(len, width, depth, vertical), metal, x, y, z)
  const screw = (g, x, y, z, r = 0.0027) => {
    cyl(g, stainless, x, y, z, r, 0.0013, 'z', r, 10)
    box(g, seal, x, y, z + 0.0007, r * 1.37, 0.00055, 0.00028).rotation.z = 0.53
  }
  function pane(g, x, y, z, width, height) {
    const lens = mesh(g, new T.PlaneGeometry(width, height), viewGlass, x, y, z)
    lens.castShadow = false
    lens.receiveShadow = false
    return lens
  }
  // Recessed return, sloping external sill with a drip groove and bedding.
  const arch = group(t.top, centre, low, 0)
  for (const sx of [-1, 1]) {
    box(arch, sill, sx * (w * 0.5 + 0.031), h * 0.5, -0.065, 0.062, h, 0.021, 0.002)
    box(arch, edge, sx * (w * 0.5 + 0.004), h * 0.5, -0.062, 0.007, h, 0.011)
  }
  box(arch, sill, 0, h + 0.026, -0.074, w + 0.126, 0.052, 0.044, 0.003)
  box(arch, sill, 0, -0.046, -0.088, w + 0.125, 0.041, 0.099, 0.005).rotation.x = -0.085
  box(arch, edge, 0, -0.064, -0.116, w + 0.107, 0.008, 0.008)
  box(arch, ivory, 0, -0.067, -0.128, w + 0.111, 0.012, 0.012, 0.002)
  compact(arch)
  const rail = group(t.mid, centre, low, 0)
  box(rail, sill, 0, -0.014, 0.013, w + 0.046, 0.032, thick + 0.068, 0.0036)
  box(rail, ivory, 0, -0.034, thick * 0.48, w + 0.026, 0.009, 0.03, 0.002)
  box(rail, edge, 0, 0.001, -0.032, w, 0.004, 0.055)
  for (let s of [-1, 1]) {
    bars(frame, s * (w / 2 - 0.0135), h / 2, h, 0.027, -0.001, 0.07, true)
    bars(frame, 0, s < 0 ? 0.014 : h - 0.014, w - 0.053, 0.028, -0.001, 0.07)
    box(frame, seal, s * (w / 2 - 0.027), h / 2, 0.022, 0.005, h - 0.05, 0.007)
    box(frame, ivory, s * (w / 2 - 0.003), h * 0.5, 0.032, 0.005, h, 0.009)
  }
  bars(frame, 0, split, w - 0.044, bath ? 0.073 : bedroom ? 0.062 : 0.048, 0.001, 0.069)
  // Above the dining room mullions the transom is a different division from the opening lights.
  const boundaries = lounge
    ? [-0.5, -0.165, 0.165, 0.417, 0.5]
    : bedroom
      ? [-0.5, -aw / (w * 2) - 0.005, aw / (w * 2) + 0.005, 0.5]
      : [-0.5, 0.5]
  const topHeight = h - split
  for (let n = 1; n < boundaries.length; n++) {
    const x0 = boundaries[n - 1] * w,
      x1 = boundaries[n] * w
    if (n > 1) bars(frame, x0, split + topHeight / 2, topHeight - 0.04, lounge ? 0.033 : 0.019, 0, 0.055, true)
    if (!(bedroom && n === 2) && !(lounge && n === 3) && !bath)
      pane(frame, (x0 + x1) / 2, split + topHeight / 2, -0.008, x1 - x0 - 0.024, topHeight - 0.042)
  }
  const divisions = lounge
    ? [-0.5, -0.26, -0.034, 0.185, 0.417, 0.5]
    : bedroom
      ? [-0.5, -0.023, 0.5]
      : [-0.5, 0.5]
  if (!bath) {
    box(frame, sill, 0, h + 0.04, thick * 0.52, w + 0.163, 0.024, 0.043, 0.003)
    box(frame, edge, 0, h + 0.026, thick * 0.56, w + 0.127, 0.004, 0.026)
    for (let side of [-1, 1]) {
      box(frame, ivory, side * (w * 0.5 + 0.043), h + 0.042, thick * 0.55, 0.027, 0.037, 0.042, 0.004)
      screw(frame, side * (w * 0.5 + 0.043), h + 0.041, thick * 0.55 + 0.021)
    }
  }
  for (let i = 0; i < divisions.length - 1; i++) {
    const start = divisions[i] * w,
      stop = divisions[i + 1] * w
    const inner = start + (i ? 0.014 : 0.026),
      outer = stop - (i === divisions.length - 2 ? 0.026 : 0.014)
    if (i > 0) bars(frame, start, split * 0.5, split - 0.025, 0.028, 0, 0.068, true)
    if (lounge && i === 4) {
      pane(frame, (inner + outer) * 0.5, split / 2, -0.005, outer - inner, split - 0.048)
      continue
    }
    const width = outer - inner - 0.004,
      height = split - 0.055
    const pivot = group(frame, inner + 0.002, 0.029, -0.014)
    pivot.name = 'Outward leaf ' + (i + 1)
    const d = add(
      pivot,
      'win' + ri + '_' + i,
      rooms[ri][0] + '窗 ' + (i + 1),
      ri,
      null,
      'window',
      false,
      lounge || bath || rooms[ri][0] === '睡房 A',
    )
    d.frac = 0
    for (let side of [0, 1]) {
      const y = side ? height - 0.009 : 0.009,
        x = side ? width - 0.009 : 0.009
      bars(pivot, width / 2, y, width, 0.018, 0.002, 0.037)
      bars(pivot, x, height / 2, height - 0.035, 0.018, 0.002, 0.037, true)
      box(pivot, seal, side ? width - 0.019 : 0.019, height * 0.5, 0.007, 0.005, height - 0.038, 0.007)
      box(pivot, seal, width * 0.5, side ? height - 0.019 : 0.019, 0.007, width - 0.032, 0.005, 0.007)
      for (const shift of [-0.012, 0.012])
        cyl(pivot, edge, 0.004, (side ? height - 0.084 : 0.084) + shift, -0.017, 0.005, 0.022, 'y', 0.005, 14)
    }
    pane(pivot, width / 2, height / 2, 0.001, width - 0.034, height - 0.034)
    if ((bedroom && !i) || bath) {
      bars(pivot, width / 2, height * 0.5, width - 0.035, bath ? 0.043 : 0.055, 0.004, 0.038)
      for (let side of [-1, 1])
        box(
          pivot,
          seal,
          width / 2,
          height * 0.5 + side * (bath ? 0.024 : 0.03),
          0.009,
          width - 0.04,
          0.005,
          0.007,
        )
    }
    // Lever escutcheon, mushroom spindle and projecting latch.
    const hx = width - 0.014,
      hy = height * (bedroom ? 0.46 : 0.48)
    box(pivot, iron, hx, hy, 0.024, 0.022, 0.097, 0.011, 0.003)
    for (let s of [-1, 1]) screw(pivot, hx, hy + s * 0.04, 0.03)
    cyl(pivot, edge, hx, hy + 0.018, 0.035, 0.009, 0.018, 'z', 0.009, 16)
    box(pivot, iron, hx - 0.005, hy - 0.009, 0.049, 0.015, 0.074, 0.012, 0.004).rotation.z = -0.14
    box(pivot, edge, hx - 0.01, hy - 0.046, 0.049, 0.016, 0.009, 0.011, 0.003)
    compact(pivot)
    if (bedroom) {
      // 03.webp: two separate, wide lattice inserts on the left, a single tall one on the right.
      // Bars stay fixed to the reveal while glazing swings outward.
      const normal = group(frame, (inner + outer) * 0.5, split * 0.5, 0.08)
      normal.name = i ? 'Single vertical grille' : 'Twin horizontal grilles'
      const outline = (x0, y0, x1, y1, gauge, steel = iron) =>
        (box(
          normal,
          steel,
          (x0 + x1) / 2,
          (y0 + y1) / 2,
          0,
          Math.hypot(x1 - x0, y1 - y0),
          gauge,
          gauge * 0.88,
        ).rotation.z = Math.atan2(y1 - y0, x1 - x0))
      const cell = (centerY, ww, hh) => {
        let wid = ww * 0.5,
          tall = hh * 0.5,
          dw = Math.min(0.042, ww * 0.116),
          dh = Math.min(0.045, hh * 0.13)
        for (const sign of [-1, 1]) {
          outline(-wid, centerY + tall * sign, wid, centerY + tall * sign, 0.0105)
          outline(wid * sign, centerY - tall, wid * sign, centerY + tall, 0.0105)
          outline(dw * sign, centerY - dh, dw * sign, centerY + dh, 0.0046)
          outline(-dw, centerY + dh * sign, dw, centerY + dh * sign, 0.0046)
          for (const up of [-1, 1])
            outline(dw * sign, centerY + up * dh, wid * sign, centerY + up * tall, 0.0044)
        }
      }
      const ww = width * (i ? 0.57 : 0.785)
      if (i) cell(0, ww, height * 0.79)
      else for (const k of [-1, 1]) cell(k * height * 0.267, ww, height * 0.253)
      for (let side of [-1, 1]) {
        if (i) outline(side * ww * 0.5, -split * 0.48, side * ww * 0.5, split * 0.48, 0.011)
        else
          for (let k of [-1, 1]) {
            const yy = k * height * 0.267
            outline(
              -width * 0.517,
              yy + side * height * 0.1265,
              width * 0.517,
              yy + side * height * 0.1265,
              0.0095,
            )
          }
        for (let k of [-1, 1]) {
          const x = side * (i ? ww / 2 : width * 0.5),
            y = k * (i ? split * 0.473 : height * 0.394)
          box(normal, iron, x, y, -0.024, 0.017, 0.016, 0.056)
          screw(normal, x, y, 0.006)
        }
      }
      compact(normal)
    }
  }

  if (bedroom || lounge) {
    const body = group(frame, acx, h - topHeight * 0.5, 0)
    const d = add(body, 'ac' + ri, '窗口冷氣', ri, 'cool', 'ac', false, lounge || rooms[ri][0] === '睡房 A')
    body.name = 'Room air conditioner ' + ri
    const front = mat(lounge ? 0xddd7be : 0x9a866e, 0.51, 0.03),
      grille = mat(lounge ? 0xe5e0cb : 0xac977e, 0.48)
    const mouth = mat(0x101516, 0.91),
      wall = mat(0x77776d, 0.58, 0.43)
    const bw = aw - 0.01,
      bh = topHeight - 0.048
    d.blank = group(frame, acx, h - topHeight * 0.5, 0)
    box(d.blank, sill, 0, 0, -0.012, bw + 0.008, bh + 0.014, 0.018)
    for (const side of [-1, 1]) box(d.blank, edge, side * bw * 0.47, 0, 0.001, 0.012, bh, 0.01)
    d.finish = [front, grille]
    // Folded galvanised tray, side stays and condensate union.
    const ledge = -bh / 2 - 0.011
    box(body, edge, 0, ledge, -0.245, bw + 0.048, 0.014, 0.392, 0.003)
    for (const side of [-1, 1]) {
      const xx = side * (bw / 2 + 0.017)
      box(body, stainless, xx, ledge + 0.016, -0.243, 0.011, 0.043, 0.39, 0.002)
      line(body, edge, [xx, ledge + 0.023, -0.394], [xx, bh / 2, -0.047], 0.008, 14)
      for (const z of [-0.38, -0.13]) cyl(body, wall, xx, ledge + 0.015, z, 0.008, 0.022, 'x', 0.008, 6)
    }
    cyl(body, ivory, bw * 0.35, ledge - 0.026, -0.36, 0.018, 0.05)
    pipe(
      body,
      ivory,
      [
        [bw * 0.35, ledge - 0.042, -0.36],
        [bw * 0.35, ledge - 0.082, -0.35],
        [bw * 0.32, ledge - 0.095, -0.27],
        [bw * 0.31, ledge - 0.111, -0.11],
        [bw * 0.31, ledge - 0.081, -0.061],
      ],
      0.009,
      true,
    )
    const faceZ = 0.091
    // Flashed casing outside the reveal, a seal beneath the flange and pressed side vents.
    box(body, wall, 0, 0, -0.198, bw - 0.01, bh - 0.012, 0.461, 0.009)
    box(body, seal, 0, 0, 0.027, bw + 0.009, bh + 0.005, 0.013, 0.004)
    box(body, front, 0, 0, 0.055, bw, bh, 0.053, 0.012)
    box(body, front, 0, 0, 0.083, bw - 0.014, bh - 0.014, 0.016, 0.006)
    for (let side of [-1, 1]) {
      box(body, edge, 0, side * (bh * 0.5 - 0.012), -0.207, bw - 0.006, 0.009, 0.42)
      for (let j = 0; j < 22; j++) {
        box(body, seal, side * (bw * 0.5 - 0.004), 0.025, -0.362 + j * 0.011, 0.003, bh * 0.54, 0.005)
        box(body, wall, side * (bw * 0.5 - 0.002), 0.026, -0.36 + j * 0.011, 0.004, bh * 0.55, 0.0025)
      }
      for (let j = 0; j < 4; j++)
        screw(body, side * (bw * 0.5 - 0.022), bh * 0.5 - 0.022 - ((bh - 0.044) * j) / 3, faceZ)
    }
    box(body, mouth, 0, 0, -0.432, bw - 0.043, bh - 0.052, 0.009)
    for (let n = 0; n < 26; n++)
      box(body, edge, (n / 25 - 0.5) * (bw - 0.05), 0, -0.441, 0.003, bh - 0.052, 0.009)
    for (let n = 0; n < 9; n++)
      box(body, edge, 0, (n / 8 - 0.5) * (bh - 0.051), -0.447, bw - 0.044, 0.0035, 0.004)
    const symbol = led()
    function dial(x, y, r) {
      cyl(body, mouth, x, y, faceZ + 0.002, r * 1.21, 0.003, 'z')
      cyl(body, front, x, y, faceZ + 0.005, r * 1.14, 0.004, 'z')
      cyl(body, grille, x, y, faceZ + 0.012, r, 0.013, 'z', r * 0.96, 32)
      box(body, front, x, y, faceZ + 0.02, r * 0.37, r * 1.71, 0.007, 0.002).rotation.z = 0.38
      box(body, mouth, x - r * 0.21, y + r * 0.58, faceZ + 0.024, 0.0017, 0.004, 0.001).rotation.z = 0.38
      for (let j = -4; j <= 4; j++) {
        let angle = j * 0.54
        box(
          body,
          seal,
          x + Math.sin(angle) * r * 1.4,
          y + Math.cos(angle) * r * 1.4,
          faceZ + 0.004,
          0.0011,
          0.003,
          0.0008,
        ).rotation.z = -angle
      }
    }
    // Individual intake blades, internal baffle grid, outer retaining bezel and two knob wells.
    const controls = bw * 0.203
    const outlet = {
      x: bedroom ? -controls * 0.5 : bw * 0.325,
      y: bedroom ? bh * 0.342 : bh * 0.134,
      w: bedroom ? bw - controls - 0.046 : bw * 0.232,
      h: bedroom ? bh * 0.172 : bh * 0.594,
    }
    const intake = {
      x: bedroom ? 0 : -bw * 0.146,
      y: bedroom ? -bh * 0.097 : 0,
      w: bedroom ? bw - 0.046 : bw * 0.618,
      h: bedroom ? bh * 0.655 : bh - 0.064,
    }
    box(body, wall, intake.x, intake.y, faceZ + 0.0005, intake.w + 0.014, intake.h + 0.014, 0.003, 0.0015)
    box(body, mouth, intake.x, intake.y, faceZ + 0.003, intake.w, intake.h, 0.004)
    const blades = bedroom ? 32 : 46
    for (let j = 0; j <= blades; j++) {
      let yy = intake.y + intake.h * (j / blades - 0.5)
      box(body, grille, intake.x, yy, faceZ + 0.008, intake.w, (intake.h / blades) * 0.62, 0.006).rotation.x =
        -0.27
    }
    for (let j = 0; j <= 8; j++) {
      const x = intake.x + intake.w * (j / 8 - 0.5)
      box(body, front, x, intake.y, faceZ + 0.007, 0.0032, intake.h + 0.003, 0.007)
    }
    if (lounge)
      for (let k = 0; k < 2; k++) {
        // Diagonal struts across the two stacked intake panels in photo 01.
        for (let n = 0; n < 3; n++) {
          box(
            body,
            grille,
            intake.x + (n - 1) * intake.w * 0.226,
            intake.y + intake.h * (k - 0.5) * 0.5,
            faceZ + 0.013,
            0.007,
            intake.h * 0.526,
            0.006,
          ).rotation.z = -0.43
        }
        box(body, front, intake.x, intake.y + k * intake.h * 0.5, faceZ + 0.014, intake.w + 0.012, 0.011, 0.008)
      }
    box(body, seal, outlet.x, outlet.y, faceZ + 0.001, outlet.w + 0.01, outlet.h + 0.008, 0.005)
    box(body, mouth, outlet.x, outlet.y, faceZ + 0.004, outlet.w, outlet.h, 0.006)
    const vents = group(body, outlet.x, outlet.y, faceZ + 0.013)
    for (let n = 0; n < (bedroom ? 5 : 3); n++)
      box(
        body,
        edge,
        outlet.x + outlet.w * (n / (bedroom ? 4 : 2) - 0.5),
        outlet.y,
        faceZ + 0.007,
        0.004,
        outlet.h,
        0.009,
      )
    const rows = bedroom ? 4 : 11
    for (let j = 0; j < rows; j++) {
      const y = outlet.h * ((j + 0.5) / rows - 0.5)
      box(vents, edge, 0, y, 0, outlet.w - 0.001, 0.0025, 0.012).rotation.x = 0.257
    }
    const vx = bw * (bedroom ? 0.355 : 0.326),
      vy = bh * (bedroom ? 0.336 : -0.28)
    box(body, wall, vx, vy, faceZ + 0.001, controls + 0.005, bedroom ? outlet.h + 0.006 : 0.064, 0.003, 0.0014)
    box(body, front, vx, vy, faceZ + 0.002, controls, 0.051, 0.004, 0.0018)
    for (let side of [-1, 1]) dial(vx + side * controls * 0.235, vy, Math.min(0.0138, controls * 0.155))
    const ledY = vy - (bedroom ? 0.022 : 0.048)
    box(body, mouth, vx, ledY, faceZ + 0.005, 0.016, 0.005, 0.003)
    box(body, symbol, vx, ledY, faceZ + 0.007, 0.011, 0.0028, 0.002)
    if (lounge) {
      box(body, mat(0x48a8ac, 0.62), vx, vy - 0.053, faceZ + 0.003, 0.07, 0.033, 0.0015)
      for (let k = 0; k < 4; k++)
        box(body, ivory, vx - 0.012, vy - 0.044 - k * 0.004, faceZ + 0.004, 0.033 - k * 0.005, 0.0015, 0.001)
    }
    if (bedroom) {
      // Two slack runs are visible against the window in 03, in front of the fixed grille.
      const y = -bh * 0.5
      pipe(
        body,
        ivory,
        [
          [aw * 0.37, y, 0.059],
          [aw * 0.31, y - 0.008, 0.111],
          [aw * 0.11, y - 0.159, 0.128],
          [-aw * 0.16, y - 0.24, 0.124],
          [-w * 0.381, y - 0.24, 0.116],
          [-w * 0.417, y - 0.04, 0.089],
          [-w * 0.412, topHeight * 0.43, 0.065],
        ],
        0.0035,
        true,
      )
      pipe(
        body,
        ivory,
        [
          [aw * 0.37, y, 0.065],
          [aw * 0.3, y - 0.01, 0.113],
          [aw * 0.07, y - 0.22, 0.131],
          [aw * 0.089, y - 0.51, 0.128],
          [aw * 0.06, y - 0.65, 0.12],
          [aw * 0.009, y - 0.63, 0.111],
        ],
        0.0026,
        true,
      )
      for (let j = 0; j < 3; j++) box(body, front, -w * 0.416, y + 0.058 + j * 0.09, 0.077, 0.012, 0.01, 0.012)
    }
    const point = body.localToWorld(new T.Vector3(vx, -bh * 0.45, 0.063))
    wire(d.id, point.x, point.y, point.z, d.feed)
    anim.push((time) => {
      const running = live(d)
      symbol.color.set(running ? 0x8af2ac : 0x3c403a)
      vents.rotation.x = running ? 0.17 * Math.sin(time * 1.8 * (d.speed || 1)) : 0
    })
    compact(body)
    compact(vents)
  }

  if (bath) {
    const radius = Math.min(w * 0.345, (topHeight - 0.059) * 0.448)
    const fan = group(frame, 0, split + topHeight / 2, 0.019)
    fan.name = 'Window exhaust with swept blades'
    const f = add(fan, 'fan', '抽氣扇', 4, 'wet', 'fan', false, true)
    // The fan goes through an actual circular opening in the glazing.
    const width = w / 2 - 0.023,
      height = topHeight / 2 - 0.021
    f.blank = group(frame, 0, split + topHeight / 2, 0)
    box(f.blank, viewGlass, 0, 0, -0.011, width * 2, height * 2, 0.006)
    const surround = new T.Shape()
    surround.moveTo(-width, -height)
    surround.lineTo(width, -height)
    surround.lineTo(width, height)
    surround.lineTo(-width, height)
    surround.closePath()
    const hole = new T.Path()
    hole.absarc(0, 0, radius, 0, TAU, true)
    surround.holes.push(hole)
    const cover = new T.ShapeGeometry(surround, 56)
    const pos = cover.getAttribute('position'),
      uv = cover.getAttribute('uv')
    for (let j = 0; j < pos.count; j++)
      uv.setXY(j, 0.5 + pos.getX(j) / (width * 2), 0.5 + pos.getY(j) / (height * 2))
    mesh(fan, cover, viewGlass, 0, 0, -0.029)
    const lining = mat(0x78776b, 0.52, 0.27)
    const bladeMat = mat(0x877f72, 0.5, 0.25, { side: T.DoubleSide })
    const ring = new T.LatheGeometry(
      [
        [-0.12, 0.84],
        [0.018, 0.84],
        [0.034, 0.866],
        [0.036, 0.895],
        [0.031, 0.974],
        [0.02, 1.012],
        [-0.012, 1.01],
        [-0.018, 0.985],
        [-0.018, 0.914],
        [-0.121, 0.914],
        [-0.12, 0.84],
      ]
        .reverse()
        .map(([z, r]) => new T.Vector2(r * radius, z)),
      80,
    )
    mesh(fan, ring, lining, 0, 0, 0).rotation.x = Math.PI / 2
    mesh(fan, new T.TorusGeometry(radius * 0.962, 0.0028, 7, 72), edge, 0, 0, 0.033)
    cyl(fan, seal, 0, 0, -0.079, 0.048, 0.082, 'z')
    for (let i = 0; i < 4; i++) {
      const theta = ((i + 0.5) * TAU) / 4,
        x = Math.cos(theta) * radius,
        y = Math.sin(theta) * radius
      line(fan, edge, [x * 0.175, y * 0.175, -0.086], [x * 0.877, y * 0.877, -0.086], 0.007)
      screw(fan, x * 0.912, y * 0.912, 0.034, 0.0038)
    }
    const rotor = group(fan, 0, 0, -0.004)
    const vane = impellerBlade(radius * 0.824)
    for (let i = 0; i < 5; i++) mesh(rotor, vane, bladeMat, 0, 0, 0).rotation.z = ((i + 0.22) * TAU) / 5
    cyl(rotor, lining, 0, 0, 0, radius * 0.261, 0.053, 'z', radius * 0.247, 48)
    cyl(rotor, bladeMat, 0, 0, 0.029, radius * 0.228, 0.009, 'z', radius * 0.194, 48)
    cyl(rotor, edge, 0, 0, 0.034, 0.009, 0.004, 'z', 0.008, 8)
    let rpm = 0
    anim.push((_, dt) => {
      rpm += ((live(f) ? 19 : 0) - rpm) * Math.min(1, dt * 3)
      rotor.rotation.z += dt * rpm
    })
    const point = fan.localToWorld(new T.Vector3(0, radius, -0.003))
    wire(f.id, point.x, point.y, point.z, f.feed)
    compact(fan)
    compact(rotor)
  }
  compact(frame)
}
