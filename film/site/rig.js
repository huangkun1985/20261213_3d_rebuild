import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
export const V = T.Vector3,
  pi = Math.PI,
  mix = T.MathUtils.lerp,
  sat = (x) => Math.min(1, Math.max(0, x))
export const ease = (x) => ((x = sat(x)), x * x * (3 - 2 * x)),
  step = (x, a, b) => ease((x - a) / (b - a))
export function group(p, x = 0, y = 0, z = 0) {
  const g = new T.Group()
  p.add(g)
  g.position.set(x, y, z)
  return g
}
export const mat = (color, roughness = 0.63, metalness = 0, opt = {}) =>
  new T.MeshStandardMaterial({ color, roughness, metalness, ...opt })
export function mesh(p, g, m, x = 0, y = 0, z = 0) {
  const o = new T.Mesh(g, m)
  p.add(o)
  o.position.set(x, y, z)
  o.castShadow = o.receiveShadow = true
  return o
}
export function box(p, m, x, y, z, w, h, d, b = 0.001) {
  return mesh(p, b ? new RoundedBoxGeometry(w, h, d, 3, b) : new T.BoxGeometry(w, h, d), m, x, y, z)
}
export function cyl(p, m, x, y, z, r, h, axis = 'y', top = r) {
  const o = mesh(p, new T.CylinderGeometry(top, r, h, 40), m, x, y, z)
  if (axis === 'x') o.rotation.z = -pi / 2
  if (axis === 'z') o.rotation.x = pi / 2
  return o
}
export function cord(p, m, r, ...points) {
  return mesh(p, new T.TubeGeometry(new T.CatmullRomCurve3(points.map((a) => new V(...a))), 40, r, 12), m)
}
export function oval(p, m, x, y, z, w, h, d) {
  const o = mesh(p, new T.SphereGeometry(1, 28, 16), m, x, y, z)
  o.scale.set(w, h, d)
  return o
}
let seed = 375
export function resetSeed() {
  seed = 375
}
export function rand() {
  return (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296
}
export function grit(scale, cloth = false) {
  const n = 512,
    tex = new Uint8Array(n * n * 4)
  for (let i = 0; i < n * n; i++) {
    const x = i % n,
      y = Math.floor(i / n)
    const a = cloth
      ? 167 +
        32 * Math.cos(((x + y) * pi) / 4) * Math.sin((y * pi) / 2) +
        24 * Math.sin((x * pi) / 2) +
        rand() * 28
      : 140 + rand() * 94 + 12 * Math.sin(x * 0.13 + Math.sin(y * 0.14))
    tex.set([a, a, a, 255], i * 4)
  }
  const map = new T.DataTexture(tex, n, n)
  map.wrapS = map.wrapT = T.RepeatWrapping
  map.repeat.set(scale, scale)
  map.needsUpdate = true
  map.generateMipmaps = true
  map.minFilter = T.LinearMipmapLinearFilter
  map.magFilter = T.LinearFilter
  return map
}
const cotton = grit(2, true),
  fine = grit(1)
export const steel = mat(0xb5b7b8, 0.29, 0.84),
  dark = mat(0x191c1b, 0.65),
  yellow = mat(0xf6af24, 0.39),
  red = mat(0xb44826, 0.53)
export const cloth = (color) => mat(color, 0.86, 0, { map: cotton, bumpMap: cotton, bumpScale: 0.00052 })
const knit = cloth(0xa6a39a),
  grip = mat(0x282c2e, 0.76, 0, { bumpMap: fine, bumpScale: 0.00043 }),
  sleeve = cloth(0x394748)
export function hand(p, closed = false) {
  // Local fingertips point left, palm faces down. The origin is the contact patch.
  const h = group(p)
  const palm = group(h, 0, 0.023, 0)
  oval(palm, grip, -0.004, -0.002, 0, 0.056, 0.021, 0.048)
  oval(palm, knit, 0.009, 0.006, 0, 0.058, 0.022, 0.048)
  for (let j = 0; j < 4; j++) {
    const z = (j - 1.5) * 0.0215,
      L = [0.063, 0.079, 0.087, 0.078][j]
    const pitch = closed ? 0.047 : 0.011
    cord(
      palm,
      grip,
      0.0107,
      [-0.013, 0.002, z * 0.87],
      [-0.045, 0.002, z],
      [-0.041 - L * 0.38, -0.003, z * 1.04],
      [-0.035 - L * (closed ? 0.42 : 0.87), -0.002 - pitch, z * 1.1],
      [-0.026 - L * (closed ? 0.34 : 0.95), -0.01 - pitch, z * 1.12],
    )
    oval(palm, grip, -0.026 - L * (closed ? 0.34 : 0.95), -0.01 - pitch, z * 1.12, 0.0109, 0.011, 0.0108)
    oval(palm, knit, -0.034, 0.008, z, 0.026, 0.0115, 0.0109)
  }
  cord(
    palm,
    grip,
    0.014,
    [0.027, 0.002, 0.022],
    [0.004, 0.001, 0.045],
    [-0.027, -0.006, 0.062],
    [-0.043, -0.012, 0.064],
  )
  oval(palm, grip, -0.043, -0.012, 0.064, 0.014, 0.014, 0.014)
  oval(palm, knit, 0.007, 0.005, 0.037, 0.033, 0.015, 0.017)
  const wrist = group(h, 0.046, 0.025, 0)
  cyl(wrist, knit, 0.029, 0, 0, 0.038, 0.071, 'x', 0.035)
  for (let j = 0; j < 7; j++)
    cyl(wrist, j === 6 ? yellow : knit, 0.038 + j * 0.0032, 0, 0, 0.0378, 0.0019, 'x')
  box(palm, grip, 0.007, 0.028, 0, 0.029, 0.002, 0.038, 0.0009)
  for (let j = 0; j < 3; j++)
    box(palm, j === 0 ? yellow : knit, 0.001 + j * 0.005, 0.029, 0, 0.002, 0.0006, 0.026 - j * 0.004, 0)
  // Tailored sleeve with an elastic cuff, stitched side seam and irregular creasing.
  const arm = group(wrist, 0.047, 0, 0)
  h.userData.arm = arm
  arm.rotation.z = 0.33
  arm.rotation.y = -0.27
  const geo = new T.CylinderGeometry(0.079, 0.048, 0.91, 60, 125, true)
  const a = geo.attributes.position
  for (let i = 0; i < a.count; i++) {
    const d = a.getY(i) + 0.455,
      t = Math.atan2(a.getZ(i), a.getX(i))
    const rr =
      0.046 +
      0.025 * step(d, 0, 0.22) +
      0.021 * step(d, 0.29, 0.57) +
      0.004 * Math.sin(d * 70 + 3 * Math.cos(2 * t + d * 14)) +
      0.004 * Math.sin(t * 7 + d * 25) +
      0.0015 * Math.sin(d * 172 + 2 * Math.sin(t * 4))
    a.setXYZ(
      i,
      rr * Math.cos(t),
      d + Math.max(0, d - 0.54) * 1.52,
      rr * Math.sin(t) + 0.056 * step(d, 0.19, 0.38),
    )
  }
  geo.computeVertexNormals()
  geo.rotateZ(-pi / 2)
  mesh(arm, geo, sleeve)
  cyl(arm, sleeve, 0.014, 0, 0, 0.043, 0.034, 'x', 0.053)
  for (let j = 0; j < 3; j++) cyl(arm, dark, 0.002 + j * 0.003, 0, 0, 0.044 + j * 0.001, 0.0015, 'x')
  return h
}
export function screw(p, x, y, z) {
  const g = group(p, x, y, z)
  cyl(g, steel, 0, 0, 0, 0.005, 0.002)
  for (const a of [0, pi / 2]) box(g, dark, 0, 0.001, 0, 0.007, 0.0004, 0.0011, 0).rotation.y = a
  return g
}
export function driver(p) {
  const g = group(p)
  cyl(g, steel, 0, 0.039, 0, 0.0036, 0.078)
  cyl(g, dark, 0, 0.095, 0, 0.018, 0.05, 'y', 0.024)
  for (let i = 0; i < 12; i++)
    cyl(g, grip, 0.02 * Math.cos((i * pi) / 6), 0.102, 0.02 * Math.sin((i * pi) / 6), 0.003, 0.028)
  cyl(g, steel, 0, 0.128, 0, 0.028, 0.014)
  box(g, yellow, 0, 0.202, 0, 0.077, 0.145, 0.084, 0.026)
  for (let i = 0; i < 5; i++) box(g, dark, 0, 0.211 + i * 0.009, 0, 0.078, 0.005, 0.046, 0.002)
  box(g, dark, 0.102, 0.202, 0, 0.164, 0.048, 0.052, 0.014)
  box(g, yellow, 0.194, 0.209, 0, 0.066, 0.125, 0.098, 0.014)
  box(g, grip, 0.224, 0.209, 0, 0.017, 0.121, 0.098, 0.007)
  const h = hand(g, true)
  h.position.set(0.106, 0.235, 0)
  h.rotation.y = -0.53
  return g
}
