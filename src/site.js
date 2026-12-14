import * as T from 'three'

// A seeded, tileable plaster aggregate. Reused for cement, gypsum and woven finishes.
export function texture(cloth = false) {
  const n = 512,
    c = document.createElement('canvas')
  c.width = c.height = n
  const a = c.getContext('2d'),
    data = a.createImageData(n, n)
  let seed = 2083
  function r() {
    return ((seed = Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296
  }
  const f = new Float32Array(n * n)
  const smooth = (x) => x * x * (3 - 2 * x)
  for (let m = 4; m <= 512; m *= 2) {
    const v = Float32Array.from({ length: m * m }, () => r() - 0.5)
    for (let i = 0; i < n; i++)
      for (let j = 0; j < n; j++) {
        const u = (j * m) / n,
          w = (i * m) / n,
          x = u | 0,
          y = w | 0,
          b = smooth(u - x),
          d = smooth(w - y)
        const X = (x + 1) % m,
          Y = (y + 1) % m
        f[i * n + j] +=
          ((1 - d) * (v[y * m + x] * (1 - b) + v[y * m + X] * b) +
            d * (v[Y * m + x] * (1 - b) + v[Y * m + X] * b)) *
          (m === 512 ? 30 : 15)
      }
  }
  for (let k = 0; k < n * n; k++) {
    const x = k % n,
      y = (k / n) | 0,
      thread = (x + (y >> 1) * 2) % 4
    const l = cloth
      ? 226 + f[k] * 0.39 - (y % 4 === 0 || thread === 0 ? 24 : 0) + r() * 12
      : 183 + f[k] + (r() - 0.5) * 28 - (r() < 0.016 ? r() * 95 : 0)
    data.data.set([l, l, l, 255], k * 4)
  }
  a.putImageData(data, 0, 0)
  const t = new T.CanvasTexture(c)
  t.wrapS = t.wrapT = T.RepeatWrapping
  t.colorSpace = T.SRGBColorSpace
  t.anisotropy = 4
  if (cloth) t.repeat.set(3, 3)
  return t
}

export function site(
  { root, box, group, cyl, oval, line, pipe, mat, steel, brass, ivory, paint, components, batch, rooms },
  concrete,
  oak,
) {
  const props = [],
    amber = mat(0xe3a03a),
    blue = mat(0x246a79),
    charcoal = mat(0x393938),
    paper = mat(0xded2bc),
    gasket = mat(0x433c36),
    pvc = mat(0xebdec6)
  function prop(from, to, x = 0, z = 0, rot = 0) {
    const g = group(root, x, 0, z, rot)
    props.push({ g, from, to })
    return g
  }
  // Salvaged parquet, stacked bags and heavy rubble sacks.
  for (const [i, x, z] of [
    [0, 0.53, 1.57],
    [1, 3.7, 0.62],
    [2, 4.4, 3.58],
  ]) {
    const g = prop(0.41 + i * 0.08, 1.22 + i * 0.09, x, z, 0.24)
    for (let j = 0; j < 7; j++)
      box(g, oak, (j % 3) * 0.02, 0.009 + j * 0.019, 0, 1.12 - j * 0.037, 0.018, 0.133, 0.002).rotation.y =
        0.08 * Math.sin(j * 4)
    for (let j = 0; j < 3; j++) {
      const sack = group(g, j * 0.29 - 0.34, 0, 0.26 + Math.sin(j * 6) * 0.14)
      oval(sack, paper, 0, 0.155, 0, 0.164, 0.195, 0.148)
      cyl(sack, paper, 0, 0.321, 0, 0.111, 0.104, 'y', 0.032)
      cyl(sack, blue, 0, 0.373, 0, 0.034, 0.018)
      cyl(sack, paper, 0, 0.403, 0, 0.028, 0.045, 'y', 0.056, 11)
      for (let k = 0; k < 4; k++)
        box(g, concrete, (k - 1.55) * 0.21, 0.025, -0.23 - j * 0.109, 0.145, 0.036, 0.073, 0.013).rotation.y =
          j + k
    }
  }
  // Exposed drops line up with the original switch and socket anchor points.
  let count = 0
  for (const d of components) {
    if (!d.plate) continue
    const { x, y, z } = d.plate.position
    const g = prop(1.04 + 0.056 * count++, 3.14 + count * 0.045, x, z, d.plate.rotation.y)
    box(g, gasket, 0, (2.78 + y) / 2, 0.002, 0.058, 2.78 - y, 0.006)
    for (const X of [-0.012, 0.012]) cyl(g, X > 0 ? amber : pvc, X, (2.78 + y) / 2, 0.011, 0.009, 2.78 - y)
    for (let h = y + 0.14; h < 2.71; h += 0.41) box(g, steel, 0, h, 0.018, 0.055, 0.018, 0.011, 0.002)
    box(g, steel, 0, y, 0.014, 0.095, 0.095, 0.033, 0.003)
    box(g, charcoal, 0, y, 0.031, 0.079, 0.079, 0.004)
    for (let j = 0; j < 3; j++)
      pipe(
        g,
        [blue, amber, pvc][j],
        [
          [0, y, 0.035],
          [j * 0.016 - 0.016, y + 0.01, 0.074],
          [j * 0.033 - 0.03, y - 0.07, 0.118],
        ],
        0.0034,
        true,
      )
    const p = group(g, 0, 2.748, 0.025)
    const len = Math.min(0.68, Math.abs(z - 5.1) + 0.36)
    cyl(p, pvc, 0, 0, len / 2, 0.012, len, 'z')
    cyl(p, steel, 0, 0.008, len, 0.051, 0.046)
  }
  for (let i = 0; i < 3; i++) {
    const g = prop(1.3 + i * 0.27, 3.23 + i * 0.19)
    const y = 0.39 + i * 0.078
    const m = [steel, blue, mat(0xb75839)][i]
    cyl(g, m, 3.16, y, 6.762, 0.018, 3.46, 'x')
    for (const x of [1.86, 2.98, 3.66, 4.69]) {
      cyl(g, m, x + i * 0.046, y + 0.18, 6.762, 0.015, 0.36)
      cyl(g, ivory, x + i * 0.046, y, 6.762, 0.022, 0.067, 'x')
      cyl(g, steel, x + i * 0.046, y + 0.36, 6.724, 0.018, 0.097, 'z')
    }
  }
  for (const [i, r] of rooms.entries()) {
    if (i === 5) continue
    let x = r[9],
      z = r[10]
    const g = prop(1.24 + i * 0.14, 4.37 + i * 0.1, x, z)
    cyl(g, steel, 0, 2.75, 0, 0.058, 0.064)
    pipe(
      g,
      charcoal,
      [
        [0, 2.76, 0],
        [0.013, 2.63, 0],
        [0.011, 2.44, 0.021],
      ],
      0.005,
      true,
    )
    cyl(g, amber, 0.011, 2.43, 0.021, 0.023, 0.051)
    oval(g, ivory, 0.011, 2.375, 0.021, 0.035, 0.054, 0.035)
  }
  // Mobile A-frame, bracing, caps and working platform.
  function ladder(x, z, t, end) {
    const g = prop(t, end, x, z, -0.54)
    for (let side of [-1, 1]) {
      for (let k of [-1, 1]) {
        line(g, steel, [k * 0.231, 0.025, side * 0.448], [k * 0.204, 1.63, side * 0.032], 0.024)
        box(g, charcoal, k * 0.231, 0.038, side * 0.448, 0.063, 0.076, 0.065, 0.006)
        cyl(g, amber, k * 0.205, 1.601, side * 0.04, 0.043, 0.065, 'x')
      }
      for (let j = 1; j < 6; j++) {
        const y = j * 0.255
        box(g, steel, 0, y, side * (0.45 - y * 0.258), 0.432, 0.032, 0.075, 0.003)
        box(g, gasket, 0, y + 0.017, side * (0.45 - y * 0.258), 0.4, 0.004, 0.05)
      }
      box(g, amber, side * 0.238, 0.65, 0, 0.011, 0.035, 0.59, 0.004)
    }
    box(g, amber, 0, 1.645, 0, 0.494, 0.045, 0.198, 0.008)
  }
  ladder(0.55, 2, 1.46, 3.39)
  ladder(1.76, 1.03, 4.2, 6.01)
  ladder(3.99, 0.79, 4.38, 6.1)
  ladder(3.75, 3.75, 1.61, 3.14)
  function bucket(x, z, t, end, ink) {
    const g = prop(t, end, x, z)
    cyl(g, paper, 0, 0.154, 0, 0.128, 0.295, 'y', 0.152)
    cyl(g, ink, 0, 0.167, 0, 0.144, 0.132, 'y', 0.147)
    for (let y of [0.02, 0.275, 0.308]) cyl(g, paint, 0, y, 0, y < 0.04 ? 0.133 : 0.159, 0.014)
    cyl(g, ink, 0, 0.317, 0, 0.148, 0.006)
    pipe(
      g,
      steel,
      [
        [-0.15, 0.25, 0],
        [-0.132, 0.182, 0.07],
        [0, 0.119, 0.153],
        [0.132, 0.182, 0.07],
        [0.15, 0.25, 0],
      ],
      0.004,
      true,
    )
    cyl(g, charcoal, 0, 0.119, 0.153, 0.013, 0.111, 'x')
  }
  for (const [i, x, z] of [
    [0, 0.4, 1.42],
    [1, 3.56, 1.05],
    [2, 4.38, 4.31],
    [3, 1.22, 5.27],
    [4, 3.55, 5.69],
  ]) {
    bucket(x, z, 2.16 + i * 0.072, 4.11, blue)
    bucket(x + 0.185, z + 0.34, 2.26 + i * 0.072, 4.24, concrete)
    if (i > 2) continue
    bucket(x, z, 4.81 + i * 0.065, 6.12, paint)
    bucket(x + 0.185, z + 0.34, 5.07 + i * 0.042, 6.17, amber)
    const g = prop(5.08 + i * 0.09, 6.14, x, z)
    line(g, amber, [0.29, 0.025, 0.26], [0.11, 1.03, 0.39], 0.019)
    pipe(
      g,
      steel,
      [
        [0.11, 1.03, 0.39],
        [0.076, 1.14, 0.39],
        [-0.076, 1.14, 0.39],
        [-0.078, 1.22, 0.39],
      ],
      0.006,
    )
    cyl(g, paper, 0.046, 1.22, 0.39, 0.041, 0.26, 'x')
    const pack = prop(6.04, 6.95 - i * 0.027, x + 0.17, z, 0.84)
    for (let j = 0; j < 9; j++) {
      box(pack, oak, 0.033 * (j % 2), 0.013 + j * 0.026, 0.19, 0.99, 0.024, 0.194, 0.002)
      if (j === 8) for (let n of [-0.32, 0.32]) box(pack, paper, n, 0.122, 0.19, 0.044, 0.244, 0.201)
    }
  }
  // Protect the finished floor along the delivery route. Remove sheets before furnishing.
  const kraft = mat(0xb89b74, 0.84),
    tape = mat(0x5d8789, 0.51)
  for (let i = 0; i < 6; i++) {
    const g = prop(7.018 + i * 0.034, 8.78 + i * 0.036, i < 4 ? 1.01 : 0.49, 0.72 + i * 1.08)
    const width = i < 4 ? 1.36 : 0.68
    box(g, kraft, 0, 0.002, 0, width, 0.003, 1.078)
    for (const side of [-1, 1]) {
      box(g, tape, side * (width / 2 - 0.015), 0.004, 0, 0.026, 0.001, 1.08)
      box(g, tape, 0, 0.0045, side * 0.526, width, 0.001, 0.02)
    }
  }
  for (let i = 0; i < 5; i++) {
    const g = prop(
      7.21 + i * 0.21,
      9.04 + i * 0.034,
      0.36 + (i % 2) * 0.49,
      2.82 + Math.floor(i / 2) * 0.475,
      0.11 * i,
    )
    const h = 0.31 + (i % 3) * 0.083
    box(g, mat(0xb2895d), 0, h / 2, 0, 0.41, h, 0.39, 0.004)
    box(g, paper, 0, h / 2, 0, 0.06, h + 0.003, 0.395)
    box(g, ivory, 0.074, h * 0.69, 0.197, 0.116, 0.063, 0.003)
    for (let j = 0; j < 14; j++)
      box(g, charcoal, 0.04 + j * 0.005, h * 0.69, 0.199, 0.001 + (j % 2) * 0.002, 0.034, 0.001)
  }
  for (const { g } of props) batch(g)
  return (v, plan) => {
    for (const { g, from, to } of props) g.visible = !plan && v >= from && v < to
  }
}
