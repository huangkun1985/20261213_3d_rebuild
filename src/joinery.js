import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

const P = Math.PI / 2

// A section can contain bare boxes and non-indexed fillets. Keep its pivot, labels and
// animated children intact while collecting the static surfaces by material.
function collect(parent) {
  const buckets = new Map()
  for (const o of parent.children) {
    if (!o.isMesh || o.material.transparent || o.userData.device) continue
    const list = buckets.get(o.material) || []
    list.push(o)
    buckets.set(o.material, list)
  }
  for (const [m, list] of buckets) {
    if (list.length < 2) continue
    const geo = mergeGeometries(
      list.map((o) => {
        o.updateMatrix()
        let g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone()
        return g.applyMatrix4(o.matrix)
      }),
    )
    const out = new T.Mesh(geo, m)
    out.castShadow = list.some((o) => o.castShadow)
    out.receiveShadow = true
    parent.remove(...list)
    parent.add(out)
  }
}

// Satin veneer with lengthwise grain, slow-changing annual rings and small pores.
// Texture space spans the entire leaf so the grain is continuous up to the stile.
function veneer() {
  const canvas = document.createElement('canvas')
  const w = (canvas.width = 512),
    h = (canvas.height = 1024)
  const ctx = canvas.getContext('2d')
  const image = ctx.createImageData(w, h)
  let seed = 77313
  const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  const column = Float32Array.from({ length: w + 32 }, () => rand() - 0.5)
  for (let y = 0; y < h; y++) {
    const v = y / h
    for (let x = 0; x < w; x++) {
      const p = x + 11 + 2.1 * Math.sin(v * 7.82 + x * 0.028) + 1.32 * Math.cos(v * 17 + x * 0.013)
      const a = Math.hypot((x - w * 0.75) * 0.91, (y - h * 0.33) * 0.161)
      const b = Math.hypot((x - w * 0.38) * 0.59, (y - h * 0.81) * 0.094)
      const rings =
        0.53 * Math.sin(0.62 * a + p * 0.072) + 0.24 * Math.cos(0.83 * b) + 0.24 * Math.sin(p * 0.066)
      const streak = column[Math.floor(p)] * 0.95 + column[Math.floor(p * 0.73)] * 0.71
      const g = 204 + 17 * rings + 21 * streak + 12 * (rand() - 0.5)
      const idx = (x + y * w) * 4
      image.data[idx] = g + 2
      image.data[idx + 1] = g
      image.data[idx + 2] = g - 1
      image.data[idx + 3] = 255
    }
  }
  ctx.putImageData(image, 0, 0)
  const t = new T.CanvasTexture(canvas)
  t.colorSpace = T.SRGBColorSpace
  t.anisotropy = 8
  return t
}

// Build drawn-out sections with separate normals at each transition in the profile.
// Each profile is closed around the reveal. Positive u runs away from the opening.
function sectionGeometry(profile, path) {
  const vertices = [],
    uv = [],
    index = []
  for (let i = 0; i < profile.length; i++) {
    const [u0, v0] = profile[i],
      [u1, v1] = profile[(i + 1) % profile.length]
    const a = path(u0, v0),
      b = path(u1, v1)
    for (let j = 0; j < a.length - 1; j++) {
      const base = vertices.length / 3
      vertices.push(...a[j], ...a[j + 1], ...b[j + 1], ...b[j])
      uv.push(0, 0, 0, 1, 1, 1, 1, 0)
      index.push(base, base + 1, base + 2, base, base + 2, base + 3)
    }
  }
  const g = new T.BufferGeometry()
  g.setIndex(index)
  g.setAttribute('position', new T.Float32BufferAttribute(vertices, 3))
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  g.computeVertexNormals()
  return g
}

export function buildJoinery(ctx) {
  const {
    root,
    upper,
    scene,
    group,
    mesh,
    box,
    cyl,
    oval,
    mat,
    paint,
    ivory,
    dark,
    rubber,
    trim,
    chrome,
    steel,
    brass,
    doorMat,
    add,
    rooms,
    doors,
    H,
    lights,
    live,
    anim,
    route,
    wire,
    feedsOn,
    db,
  } = ctx
  const grain = veneer()
  const oak = mat(0x47352c, 0.44, 0, { map: grain, bumpMap: grain, bumpScale: 0.0005 })
  const enamel = mat(0xece8df, 0.43, 0, { bumpMap: grain, bumpScale: 0.00012 })
  const champagne = mat(0xbcb4a1, 0.31, 0.87)
  const faceMetal = mat(0xced0ce, 0.29, 0.7)
  const frameWhite = mat(0xf9f6ed, 0.46)
  const switchGrey = mat(0xc9c6bb, 0.49)
  const red = mat(0xc9553a, 0.38)
  const darkGold = mat(0x78613c, 0.38, 0.69)
  const offBlack = mat(0x171a1b, 0.47, 0.1)
  const screwSlot = mat(0x4e504e, 0.45, 0.64)
  const brushed = mat(0x999e9f, 0.49, 0.73)
  // Moulding is seen from both directions around the reveal and across mitres.
  const casingPale = mat(0xf5f1e8, 0.39, 0, { side: T.DoubleSide })
  const casingDark = mat(0x3a2c28, 0.42, 0, { side: T.DoubleSide })
  const latheCache = new Map()
  // Rotate profiles with their symmetry axis along Y or toward the observer.
  function turned(g, m, x, y, z, profile, axis = 'y', sides = 36) {
    const key = sides + ':' + profile.join(',')
    if (!latheCache.has(key))
      latheCache.set(
        key,
        new T.LatheGeometry(
          profile.map(([r, v]) => new T.Vector2(r, v)),
          sides,
        ),
      )
    const o = mesh(g, latheCache.get(key), m, x, y, z)
    if (axis === 'z') o.rotation.x = P
    if (axis === '-z') o.rotation.x = -P
    if (axis === 'x') o.rotation.z = -P
    if (axis === '-x') o.rotation.z = P
    return o
  }
  function screw(g, x, y, z, r, dir = 1, angle = 0.13, axis = 'z') {
    cyl(g, faceMetal, x, y, z, r, 0.001, axis, r, 14)
    const o =
      axis === 'x'
        ? box(g, screwSlot, x + dir * 0.00057, y, z, 0.0002, r * 0.28, r * 1.51)
        : box(g, screwSlot, x, y, z + dir * 0.00057, r * 1.51, r * 0.28, 0.0002)
    o.rotation[axis] = angle
  }

  function foldingDoor(d, fixed, hinge, anchor) {
    // Two equal leaves, with the moving pin constrained to a straight overhead guide.
    // Relative angle -2θ leaves the last pin at x = 2w cos θ, z = 0.
    const w = d.len / 2
    const fold = (d.fold = group(d.g, w, 0, 0))
    fold.name = 'Bathroom • folding leaf pivot'
    const second = d.head
    fold.add(second)
    second.position.set(0, 0, -0.014)
    const first = d.middle
    first.parent.position.z = -0.014
    const centre = hinge + w
    box(fixed, brushed, centre, 2.087, anchor, d.len + 0.025, 0.028, 0.039, 0.002)
    for (const side of [-1, 1]) {
      box(fixed, frameWhite, centre, 2.078, anchor + side * 0.018, d.len + 0.026, 0.041, 0.005, 0.001)
      box(fixed, champagne, centre, 2.058, anchor + side * 0.014, d.len + 0.026, 0.004, 0.008, 0.001)
    }
    box(fixed, offBlack, centre, 2.069, anchor, d.len + 0.024, 0.007, 0.025)
    box(fixed, frameWhite, hinge - 0.014, 1.032, anchor - 0.013, 0.029, 2.065, 0.034, 0.002)
    box(fixed, frameWhite, hinge + d.len + 0.014, 1.032, anchor - 0.013, 0.029, 2.065, 0.034, 0.002)
    box(fixed, trim, hinge + d.len + 0.0017, 1.032, anchor - 0.013, 0.004, 2.053, 0.023)
    for (const [i, leaf] of [first, second].entries()) {
      const base = i ? group(fold, 0, 0, -0.014) : d.bottom
      box(base, enamel, w / 2, 0.016, 0, w - 0.007, 0.008, 0.024)
      box(leaf, enamel, w / 2, 1.033, 0, w - 0.009, 2.028, 0.014, 0.0015)
      for (const x of [0.021, w - 0.021]) {
        box(leaf, frameWhite, x, 1.033, 0, 0.036, 2.03, 0.024, 0.0015)
        for (const side of [-1, 1]) box(leaf, casingPale, x, 1.033, 0.012 * side, 0.026, 2.026, 0.001, 0.00035)
      }
      for (const [y, h] of [
        [0.05, 0.062],
        [0.938, 0.058],
        [2.017, 0.059],
      ])
        box(leaf, frameWhite, w * 0.5, y, 0, w - 0.075, h, 0.024, 0.0015)
      const n = Math.round((w - 0.08) / 0.024),
        pitch = (w - 0.08) / n
      const points = []
      for (let j = 0; j < n; j++) {
        const x = 0.04 + j * pitch
        points.push(
          [x, 0],
          [x + 0.0007, 0.0004],
          [x + 0.0015, 0.0019],
          [x + pitch - 0.0015, 0.0019],
          [x + pitch - 0.0007, 0.0004],
        )
      }
      points.push([w - 0.04, 0])
      for (const side of [-1, 1])
        for (const [lo, hi] of [
          [0.08, 0.911],
          [0.966, 1.988],
        ]) {
          mesh(
            leaf,
            sectionGeometry(points, (u, v) => [
              [u, lo, side * (0.0073 + v)],
              [u, hi, side * (0.0073 + v)],
            ]),
            casingPale,
            0,
            0,
            0,
          )
          for (const y of [lo, hi]) box(leaf, casingPale, w / 2, y, 0.01 * side, w - 0.074, 0.008, 0.005, 0.001)
        }
      // The upper and lower guides are separate from the interlocking hinge barrel.
      const pin = i ? w : 0
      cyl(leaf, chrome, pin, 2.05, 0.014, 0.004, 0.035)
      cyl(leaf, rubber, pin, 2.063, 0.014, 0.01, 0.007)
      box(leaf, brushed, i ? w - 0.018 : 0.018, 2.041, 0.011, 0.04, 0.009, 0.009, 0.001)
      for (const y of [0.13, 0.76, 1.28, 1.93]) {
        const x = i ? 0 : w
        box(leaf, faceMetal, i ? 0.014 : w - 0.014, y, 0.012, 0.024, 0.071, 0.002)
        for (const q of [-0.023, 0.023]) screw(leaf, i ? 0.016 : w - 0.016, y + q, 0.013, 0.0024)
        for (let j = -2 + i; j <= 2; j += 2) cyl(leaf, brushed, x, y + 0.014 * j, 0.014, 0.0045, 0.0134)
      }
      collect(leaf)
    }
    // Recessed pulls on the paired faces do not clash when folded. A rounded metal
    // U-grip projects on the room side of the sliding leaf.
    const pull = w - 0.021
    box(second, brushed, pull, 0.967, 0.0128, 0.027, 0.14, 0.0019, 0.0007)
    box(second, dark, pull, 0.967, 0.0139, 0.018, 0.106, 0.0008)
    box(second, steel, pull - 0.004, 0.967, 0.0144, 0.009, 0.1, 0.0008)
    for (const y of [0.909, 1.025]) {
      screw(second, pull, y, 0.014, 0.002)
      cyl(second, chrome, pull, y, -0.017, 0.009, 0.012, 'z')
    }
    const curve = new T.CatmullRomCurve3(
      [
        [0.909, -0.017],
        [0.909, -0.037],
        [0.918, -0.049],
        [0.936, -0.051],
        [1, -0.051],
        [1.016, -0.049],
        [1.025, -0.037],
        [1.025, -0.017],
      ].map(([y, z]) => new T.Vector3(pull, y, z)),
    )
    mesh(second, new T.TubeGeometry(curve, 38, 0.006, 12, false), champagne, 0, 0, 0)
    for (const y of [0.086, 1.99]) {
      cyl(fixed, steel, hinge, y, anchor, 0.005, 0.102)
      cyl(fixed, chrome, hinge, y, anchor, 0.0075, 0.046)
    }
    collect(second)
    collect(fixed)
    anim.push(() => {
      fold.rotation.y = -2 * d.g.rotation.y
    })
  }

  function doorUnit(t, a, b, ri, thick) {
    const width = b - a
    const entry = ri === 5,
      bath = ri === 4
    const sign = entry || ri === 1 ? -1 : 1,
      opens = entry || ri === 2 ? 1 : -1
    const centre = (a + b) / 2,
      hinge = bath ? a + 0.065 : sign === 1 ? a + 0.04 : b - 0.04
    const length = width - (bath ? 0.13 : 0.08),
      jamb = thick * 0.5
    const leafDepth = entry ? 0.046 : bath ? 0.034 : 0.037
    const frame = entry ? oak : frameWhite
    const surface = entry ? oak : bath ? enamel : doorMat
    const ring = entry ? casingDark : casingPale
    const anchor = bath ? -0.007 : opens * (jamb + 0.007)
    const pivot = group(t.g, hinge, 0, anchor)
    const d = add(
      pivot,
      'door' + ri,
      entry ? '入戶大門' : bath ? '浴室雙折門' : rooms[ri][0] + '門',
      ri,
      null,
      'door',
      true,
      ri === 1 || ri === 4 || entry,
    )
    Object.assign(d, {
      pivot,
      len: length * sign,
      sign,
      max: -opens * (entry ? 1.523 : ri === 3 ? 1.538 : 1.515),
      frac: +d.on,
    })
    doors.push(d)
    const facing = group(pivot, 0, 0, -opens * (leafDepth / 2 + 0.006))
    facing.scale.x = sign
    const base = (d.bottom = group(facing)),
      mid = (d.middle = group(facing)),
      head = (d.head = group(facing))
    pivot.name = ['', 'Bedroom B', 'Bedroom A', 'Kitchen', 'Bathroom', 'Entrance'][ri] + ' door'
    const fixed = (d.casing = group(t.top))
    const stopZ = anchor - opens * (leafDepth + 0.011)
    for (let side of [-1, 1]) {
      const offset = side === 1 ? b : a
      box(fixed, frame, offset - side * 0.0175, 1.187, 0, 0.035, 1.838, thick + 0.006, 0.0018)
      box(
        fixed,
        frame,
        offset - side * 0.04,
        1.052,
        (stopZ - opens * jamb) / 2,
        0.011,
        2.104,
        Math.abs(stopZ + opens * jamb),
        0.0016,
      )
      box(fixed, entry ? rubber : trim, offset - side * 0.042, 1.05, stopZ + 0.002 * opens, 0.006, 2.095, 0.004)
      // A continuous, mitred stepped architrave. The bath face clears the tile lining.
      const surfaceOffset = jamb + (bath && side < 0 ? 0.016 : 0.002)
      mesh(
        fixed,
        sectionGeometry(
          [
            [0, 0],
            [0, 0.009],
            [0.002, 0.012],
            [0.009, 0.012],
            [0.01, 0.011],
            [0.013, 0.011],
            [0.015, 0.013],
            [0.041, 0.013],
            [0.044, 0.011],
            [0.045, 0.007],
            [0.048, 0.007],
            [0.049, 0.005],
            [0.049, 0],
          ],
          (u, v) => [
            [a + 0.024 - u, 0.002, side * (surfaceOffset + v)],
            [a + 0.024 - u, 2.115 + u, side * (surfaceOffset + v)],
            [b - 0.024 + u, 2.115 + u, side * (surfaceOffset + v)],
            [b - 0.024 + u, 0.002, side * (surfaceOffset + v)],
          ],
        ),
        ring,
        0,
        0,
        0,
      )
    }
    box(fixed, frame, centre, 2.121, 0, width, 0.038, thick + 0.006, 0.0015)
    box(
      fixed,
      frame,
      centre,
      2.098,
      (stopZ - opens * jamb) / 2,
      width - 0.069,
      0.012,
      Math.abs(stopZ + opens * jamb),
      0.001,
    )
    const sill = (d.sill = group(t.lo))
    box(sill, frame, a + 0.017, 0.134, 0, 0.034, 0.268, thick + 0.004)
    box(sill, frame, b - 0.017, 0.134, 0, 0.034, 0.268, thick + 0.004)
    // A discretely brushed threshold under the moving leaf.
    box(t.g, brushed, centre, -0.006, 0, width, 0.014, thick + 0.008, 0.0015)
    for (let j of [-1, 1]) box(t.g, faceMetal, centre, 0.0013, j * (jamb - 0.003), width, 0.002, 0.005)
    if (bath) return foldingDoor(d, fixed, hinge, anchor)
    const strike = sign > 0 ? b - 0.036 : a + 0.036
    box(fixed, champagne, strike, 0.941, opens * (jamb - 0.018), 0.003, 0.082, 0.039, 0.001)
    box(fixed, rubber, strike - sign * 0.0019, 0.938, opens * (jamb - 0.02), 0.001, 0.025, 0.014)
    for (let y of [0.912, 0.97])
      screw(fixed, strike - sign * 0.002, y, opens * (jamb - 0.017), 0.0027, -sign, 0.45, 'x')

    // In plan only a low cross-section is visible. The complete slab above uses continuous UVs.
    box(base, surface, length / 2, 0.013, 0, length, 0.008, leafDepth - 0.001)
    const depth = leafDepth / 2
    box(mid, surface, length / 2, 1.053, 0, length, 2.073, leafDepth, 0.002)
    for (let side of [-1, 1]) {
      const axis = side > 0 ? 'z' : '-z'
      if (entry) {
        // Glazed viewer, rim bezel and a key cylinder milled into the dark veneer.
        const viewerZ = side * (depth + 0.0002)
        turned(
          head,
          champagne,
          length / 2,
          1.497,
          viewerZ,
          [
            [0.004, 0],
            [0.014, 0],
            [0.014, 0.002],
            [0.012, 0.004],
            [0.008, 0.005],
            [0.007, 0.002],
          ],
          axis,
        )
        cyl(head, offBlack, length / 2, 1.497, viewerZ + side * 0.002, 0.008, 0.003, 'z')
        oval(head, chrome, length / 2 - 0.002, 1.5, viewerZ + side * 0.0035, 0.002, 0.0015, 0.0005)
        const X = length - 0.066
        turned(
          head,
          brushed,
          X,
          1.117,
          viewerZ,
          [
            [0.002, 0],
            [0.033, 0],
            [0.033, 0.004],
            [0.032, 0.005],
            [0.03, 0.006],
            [0.029, 0.009],
            [0.027, 0.01],
            [0.002, 0.01],
          ],
          axis,
        )
        cyl(head, offBlack, X, 1.117, viewerZ + side * 0.0101, 0.015, 0.003, 'z')
        cyl(head, champagne, X, 1.117, viewerZ + side * 0.012, 0.0136, 0.004, 'z')
        if (side === 1) {
          box(head, chrome, X, 1.117, viewerZ + 0.023, 0.043, 0.013, 0.021, 0.004)
        } else {
          box(head, offBlack, X, 1.117, viewerZ - 0.0145, 0.003, 0.015, 0.001)
          box(head, offBlack, X + 0.0015, 1.119, viewerZ - 0.0146, 0.005, 0.004, 0.001)
        }
        box(mid, darkGold, length / 2, 0.045, side * (depth + 0.0007), length - 0.007, 0.055, 0.0014)
      }
      const X = length - 0.067,
        Y = 0.942,
        Z = side * depth
      const handle = side < 0 && !entry ? champagne : brass
      turned(
        mid,
        handle,
        X,
        Y,
        Z,
        [
          [0, 0],
          [0.033, 0],
          [0.035, 0.001],
          [0.035, 0.003],
          [0.034, 0.0042],
          [0.032, 0.0046],
          [0.031, 0.0063],
          [0.029, 0.007],
          [0.021, 0.007],
          [0.02, 0.008],
          [0.016, 0.008],
          [0.015, 0.009],
          [0.015, 0.011],
          [0.013, 0.0125],
          [0.011, 0.013],
          [0.011, 0.022],
          [0.012, 0.024],
          [0.016, 0.026],
          [0.021, 0.028],
          [0.026, 0.032],
          [0.0285, 0.036],
          [0.029, 0.039],
          [0.029, 0.044],
          [0.0275, 0.049],
          [0.025, 0.053],
          [0.022, 0.056],
          [0.017, 0.058],
          [0.01, 0.0585],
          [0, 0.0585],
        ],
        axis,
        40,
      )
      for (let dx of [-0.024, 0.024]) screw(mid, X + dx, Y, Z + side * 0.0071, 0.0025, side, 0.54 + side)
      cyl(mid, darkGold, X, Y, Z + side * 0.059, 0.012, 0.002, 'z')
      cyl(mid, champagne, X, Y, Z + side * 0.06, 0.0105, 0.002, 'z')
      if (side === opens) box(mid, steel, X, Y, Z + side * 0.063, 0.015, 0.005, 0.005, 0.001)
      else box(mid, offBlack, X, Y, Z + side * 0.0613, 0.0024, 0.013, 0.0008)
    }
    // Recessed latch leaf and bevelled bolt are visible when open.
    box(mid, champagne, length + 0.0008, 0.942, 0, 0.0017, 0.071, 0.026, 0.0007)
    box(mid, brass, length + 0.005, 0.942, 0, 0.009, 0.018, 0.011, 0.002)
    for (const y of [0.915, 0.969]) screw(mid, length + 0.0018, y, 0, 0.0027, 1, 0.54, 'x')
    for (let [i, y] of [0.224, 1.013, 1.852].entries()) {
      const leaf = i === 2 ? head : mid
      const hingeMetal = entry ? steel : champagne
      // Pin and interlocking knuckles are coaxial with the actual animated hinge.
      cyl(fixed, hingeMetal, hinge, y, anchor, 0.0037, 0.109)
      for (let j = -2; j <= 2; j++) cyl(fixed, hingeMetal, hinge, y + j * 0.0194, anchor, 0.006, 0.0184)
      for (let s of [-1, 1]) cyl(fixed, hingeMetal, hinge, y + s * 0.052, anchor, 0.0065, 0.0032)
      box(leaf, hingeMetal, -0.0007, y, 0, 0.0016, 0.096, leafDepth - 0.008)
      box(fixed, hingeMetal, hinge - sign * 0.004, y, anchor - opens * 0.019, 0.0017, 0.096, 0.029)
      for (let q of [-0.033, 0, 0.033]) {
        screw(leaf, -0.0016, y + q, 0, 0.0027, -1, 0.11 + q * 5, 'x')
        screw(fixed, hinge - sign * 0.0029, y + q, anchor - opens * 0.022, 0.0027, sign, -0.27 + q * 6, 'x')
      }
    }
    collect(fixed)
    collect(mid)
    collect(head)
  }

  // An actual recessed backplate and a through-cut socket surround. The kettle pins
  // share these offsets and can be observed from either side as the plug is pulled.
  const pins = [
    [0, 0.012, 0.0058, 0.0102],
    [-0.014, -0.012, 0.0094, 0.0056],
    [0.014, -0.012, 0.0094, 0.0056],
  ]
  const surrounds = new Map()
  function rectPath(path, x, y, w, h, r) {
    const a = x - w / 2,
      b = x + w / 2,
      c = y - h / 2,
      d = y + h / 2
    path.moveTo(a, c + r)
    path.quadraticCurveTo(a, c, a + r, c)
    path.lineTo(b - r, c)
    path.quadraticCurveTo(b, c, b, c + r)
    path.lineTo(b, d - r)
    path.quadraticCurveTo(b, d, b - r, d)
    path.lineTo(a + r, d)
    path.quadraticCurveTo(a, d, a, d - r)
    path.closePath()
    return path
  }
  function cover(plug) {
    if (surrounds.has(plug)) return surrounds.get(plug)
    const s = rectPath(new T.Shape(), 0, 0, 0.081, 0.081, 0.004)
    for (const x of [-0.036, 0.036]) s.holes.push(rectPath(new T.Path(), x, 0, 0.0065, 0.0065, 0.003))
    if (plug) for (const [x, y, w, h] of pins) s.holes.push(rectPath(new T.Path(), x, y, w, h, 0.0004))
    const g = new T.ExtrudeGeometry(s, {
      depth: 0.005,
      curveSegments: 4,
      bevelEnabled: true,
      bevelThickness: 0.0006,
      bevelSize: 0.0005,
      bevelSegments: 2,
    })
    surrounds.set(plug, g)
    return g
  }
  function plate(room, x, z, y, r, kind, name, control, ref = false) {
    const g = group(root, x, y, z, r)
    const plug = kind === 'plug',
      id = plug ? 'plug' + room + '_' + z + '_' + x : control.id
    const dev = plug ? add(g, id, name, room, 'socket', 'plug', true, ref) : control
    g.userData.device = dev.id
    dev.plate = g
    g.name = dev.name + ' faceplate'
    box(g, switchGrey, 0, 0, 0.0039, 0.086, 0.086, 0.0076, 0.003)
    box(g, ivory, 0, 0, 0.008, 0.084, 0.084, 0.004, 0.0019)
    mesh(g, cover(plug), frameWhite, 0, 0, 0.0104)
    for (const j of [-1, 1]) screw(g, 0.036 * j, 0, 0.0145, 0.00265, 1, j * 0.72)
    const swX = plug ? 0.027 : 0,
      swY = plug ? 0.024 : 0
    const sw = group(g, swX, swY, 0.0186)
    const h = plug ? 0.02 : 0.039,
      w = plug ? 0.012 : 0.031
    box(g, switchGrey, swX, swY, 0.0169, w + 0.007, h + 0.007, 0.003, 0.0015)
    box(g, dark, swX, swY, 0.018, w + 0.002, h + 0.002, 0.002, 0.0009)
    box(sw, paint, 0, 0, 0.0039, w, h, 0.0084, 0.0022)
    box(sw, red, 0, h * 0.355, 0.0082, w * 0.63, 0.0018, 0.0006)
    if (plug) {
      for (const [a, b, w, h] of pins) {
        box(g, offBlack, a, b, 0.0104, w + 0.0004, h + 0.0004, 0.0014)
        box(g, brass, a, b, 0.0114, w * 0.65, h * 0.6, 0.0004)
        box(g, screwSlot, a, b, 0.0117, w * 0.5, h * 0.48, 0.0003)
      }
      wire(id, x, y, z, 'socket')
    }
    anim.push(() => (sw.rotation.x = dev.on ? 0.203 : -0.203))
    collect(g)
    return dev
  }

  function bulbFixture(g, i) {
    const opal = mat(0xfffcf0, 0.29)
    if (i === 3) {
      // Clipped tube, recessed diffuser and a formed sheet-metal reflector.
      box(g, steel, 0, -0.021, 0, 0.729, 0.043, 0.135, 0.005)
      box(g, ivory, 0, -0.039, 0, 0.743, 0.019, 0.15, 0.004)
      box(g, opal, 0, -0.067, 0, 0.701, 0.05, 0.135, 0.019)
      for (const x of [-0.318, 0.318])
        for (const side of [-1, 1]) box(g, chrome, x, -0.058, 0.072 * side, 0.013, 0.041, 0.006, 0.002)
      for (let j = 0; j < 15; j++) box(g, opal, 0, -0.089, (j - 7) * 0.006, 0.679, 0.008, 0.002)
    } else if (i === 4) {
      turned(
        g,
        ivory,
        0,
        0,
        0,
        [
          [0, -0.047],
          [0.127, -0.047],
          [0.132, -0.046],
          [0.136, -0.043],
          [0.136, -0.039],
          [0.133, -0.036],
          [0.128, -0.035],
          [0.126, -0.02],
          [0.125, -0.002],
          [0.085, 0],
          [0, 0],
        ],
        'y',
        54,
      )
      turned(
        g,
        opal,
        0,
        0,
        0,
        [
          [0, -0.083],
          [0.048, -0.082],
          [0.077, -0.079],
          [0.099, -0.073],
          [0.111, -0.067],
          [0.115, -0.058],
          [0.117, -0.046],
        ],
        'y',
        54,
      )
      for (const x of [-0.125, 0.125]) cyl(g, steel, x, -0.048, 0, 0.0031, 0.002)
    } else {
      // Ceramic ceiling rose and a frosted A60 lamp with the neck and retaining collar
      // separately turned. All dimensions are in metres.
      turned(g, ivory, 0, 0, 0, [
        [0, -0.05],
        [0.017, -0.05],
        [0.019, -0.048],
        [0.021, -0.032],
        [0.024, -0.027],
        [0.026, -0.022],
        [0.03, -0.018],
        [0.038, -0.016],
        [0.039, -0.013],
        [0.039, -0.011],
        [0.037, -0.01],
        [0.038, -0.009],
        [0.04, -0.008],
        [0.04, -0.004],
        [0.039, -0.001],
        [0, -0.001],
      ])
      for (const x of [-0.031, 0.031]) cyl(g, brushed, x, -0.017, 0, 0.0028, 0.003)
      for (let j = 0; j < 5; j++) cyl(g, ivory, 0, -0.032 - j * 0.003, 0, 0.022 - j * 0.0004, 0.0018)
      turned(g, darkGold, 0, 0, 0, [
        [0, -0.067],
        [0.014, -0.067],
        [0.016, -0.065],
        [0.016, -0.06],
        [0.018, -0.059],
        [0.018, -0.052],
        [0.019, -0.051],
        [0.019, -0.049],
        [0, -0.049],
      ])
      for (let j = 0; j < 4; j++) cyl(g, brass, 0, -0.054 - 0.002 * j, 0, 0.0187, 0.00085)
      turned(g, paint, 0, 0, 0, [
        [0, -0.105],
        [0.029, -0.105],
        [0.029, -0.1],
        [0.027, -0.094],
        [0.023, -0.087],
        [0.02, -0.083],
        [0.017, -0.075],
        [0.015, -0.067],
        [0, -0.067],
      ])
      turned(
        g,
        opal,
        0,
        0,
        0,
        [
          [0, -0.144],
          [0.006, -0.1436],
          [0.011, -0.1424],
          [0.016, -0.1401],
          [0.021, -0.1364],
          [0.025, -0.132],
          [0.028, -0.1266],
          [0.0297, -0.12],
          [0.0302, -0.114],
          [0.03, -0.109],
          [0.029, -0.105],
          [0, -0.105],
        ],
        'y',
        44,
      )
    }
    collect(g)
    return opal
  }
  function board() {
    const fuse = group(root, ...db, -P)
    fuse.name = 'Consumer unit'
    fuse.userData.panel = 'feeds'
    box(fuse, trim, 0, 0, -0.004, 0.354, 0.251, 0.075, 0.009)
    box(fuse, ivory, 0, 0, 0.032, 0.359, 0.253, 0.019, 0.006)
    box(fuse, switchGrey, 0, 0.002, 0.042, 0.316, 0.129, 0.006, 0.003)
    box(fuse, dark, 0, 0.002, 0.046, 0.308, 0.119, 0.005, 0.002)
    for (const x of [-0.159, 0.159])
      for (const y of [-0.103, 0.103]) screw(fuse, x, y, 0.042, 0.0036, 1, x * 2 + y)
    const tags = document.createElement('canvas')
    tags.width = 1024
    tags.height = 110
    const tc = tags.getContext('2d')
    tc.fillStyle = '#f1eee2'
    tc.fillRect(0, 0, 1024, 110)
    tc.textAlign = 'center'
    tc.textBaseline = 'middle'
    for (const [i, label] of ['總掣', '照明', '插座', '冷氣', '廚衛'].entries()) {
      const x = ((i + 0.5) * 1024) / 5
      tc.fillStyle = i ? '#434541' : '#a93827'
      tc.font = 'bold 46px "Microsoft JhengHei",sans-serif'
      tc.fillText(label, x, 39)
      tc.font = 'bold 24px Arial'
      tc.fillText(['MAIN', 'LIGHTS', 'SOCKETS', 'A/C', 'UTILITY'][i], x, 86)
      tc.fillStyle = '#b4b1a5'
      tc.fillRect(x + 101, 10, 3, 90)
    }
    const labelMap = new T.CanvasTexture(tags)
    labelMap.colorSpace = T.SRGBColorSpace
    labelMap.anisotropy = 8
    mesh(fuse, new T.PlaneGeometry(0.295, 0.0315), mat(0xffffff, 0.8, 0, { map: labelMap }), 0, -0.084, 0.0425)
    for (let j = 0; j < 5; j++) {
      const key = ['main', 'light', 'socket', 'cool', 'wet'][j]
      const module = group(fuse, (j - 2) * 0.059, 0, 0.049)
      module.userData.feed = key
      module.userData.panel = 'feeds'
      box(module, ivory, 0, 0, 0.006, 0.057, 0.11, 0.014, 0.0028)
      box(module, switchGrey, 0, -0.001, 0.014, 0.044, 0.073, 0.009, 0.003)
      box(module, rubber, 0, 0, 0.019, 0.034, 0.05, 0.003, 0.001)
      for (const y of [-0.044, 0.044]) screw(module, 0, y, 0.013, 0.0031)
      const sw = group(module, 0, 0, 0.022)
      const tint = j ? dark : red
      cyl(sw, tint, 0, 0, 0.002, 0.011, 0.032, 'x')
      box(sw, tint, 0, 0, 0.016, 0.031, 0.011, 0.024, 0.002)
      box(sw, tint, 0, 0, 0.028, 0.042, 0.016, 0.007, 0.002)
      for (let k = -1; k <= 1; k++) box(sw, tint, 0, 0.003 * k, 0.032, 0.032, 0.001, 0.002)
      anim.push(() => {
        sw.rotation.x = feedsOn[key] ? -0.43 : 0.43
      })
      collect(module)
      collect(sw)
    }
    collect(fuse)
  }
  function installElectrical() {
    for (const [i, x, z, sx, sz, r] of [
      [0, 1.19, 2.55, 1.069, 5.035, Math.PI],
      [1, 3.73, 1.33, 2.484, 1.16, P],
      [2, 3.72, 3.91, 2.484, 3.78, P],
      [3, 1.69, 5.77, 0.898, 6.29, -P],
      [4, 3.45, 6.04, 2.375, 6.31, -P],
      [5, 0.45, 5.88, 0.898, 6.55, -P],
    ]) {
      const cy = i === 4 ? 2.575 : H
      const g = group(upper, x, cy, z)
      const d = add(g, 'light' + i, rooms[i][0] + '燈', i, 'light', 'light', false, i === 0)
      const opal = bulbFixture(g, i)
      const light = new T.PointLight(0xffdaa3, 0, i === 0 ? 5 : 3.25, 1.75)
      light.position.set(x, cy - 0.28, z)
      scene.add(light)
      lights.push(light)
      anim.push(() => {
        light.intensity = live(d) ? (i === 0 ? 5.3 : 3.1) : 0
        opal.emissive.set(live(d) ? 0xffeab9 : 0x000000)
        opal.emissiveIntensity = live(d) ? 3 : 0
      })
      plate(i, sx, sz, 1.23, r, 'switch', '', d)
      wire(d.id, sx, 1.23, sz, 'light')
      route('power', d.id, [
        [sx, 1.23, sz],
        [sx, 2.74, sz],
        [x, 2.74, sz],
        [x, 2.74, z],
        [x, cy - 0.09, z],
      ])
    }
    plate(0, 0.002, 3.99, 0.28, P, 'plug', '近門插座', null, true)
    plate(0, 0.002, 1.06, 0.28, P, 'plug', '窗邊插座')
    plate(0, 2.378, 4.58, 0.29, -P, 'plug', '客廳插座')
    plate(1, 4.958, 1.36, 0.29, -P, 'plug', '床邊插座')
    plate(1, 2.482, 0.61, 0.29, P, 'plug', '門側插座')
    plate(2, 3.45, 5.198, 0.28, Math.PI, 'plug', '床邊插座')
    plate(2, 3.19, 2.652, 0.28, 0, 'plug', '窗側插座')
    board()
  }
  return { doorUnit, plate, installElectrical }
}
