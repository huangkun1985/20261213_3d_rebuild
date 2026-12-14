// The meshes are the evaluated Cycles objects, expressed in the apartment's world coordinates.
// Shared render families keep a whole room below a few dozen draw calls.
import * as T from 'three'
import { unzlibSync } from 'three/addons/libs/fflate.module.js'
import packed from '../assets/day/home.bin'
export function installDaylight({
  root,
  group,
  part,
  mesh,
  mat,
  wood,
  fabric,
  obstacle,
  wet,
  components,
  live,
  anim,
}) {
  const bytes = unzlibSync(packed),
    dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength)
  let offset = 4 + dv.getUint32(0, true)
  const manifest = JSON.parse(new TextDecoder().decode(bytes.subarray(4, offset)))
  const batches = new Map(),
    mats = new Map()
  const device = (id) => components.find((d) => d.id === id)
  function stage(time) {
    if (!batches.has(time)) {
      const g = part(0)
      g.userData.exact = time
      g.name = '午光 / ' + time
      batches.set(time, g)
    }
    return batches.get(time)
  }
  const worldTV = group(stage(9.56))
  worldTV.userData.tv = true
  const lcd = mesh(
    worldTV,
    new T.PlaneGeometry(0.935, 0.53),
    mat(0x151918, 0.166, 0.33),
    2.099,
    1.111,
    0.8347,
  )
  lcd.rotation.y = -Math.PI / 2 + 0.345
  lcd.userData.screen = true
  function finish(kind, r, owner) {
    const key = kind === 'light' ? kind + r + owner : kind
    if (mats.has(key)) return mats.get(key)
    const m = kind === 'wood' ? wood.clone() : kind === 'linen' ? fabric(0xffffff) : mat(0xffffff, 0.54)
    m.vertexColors = true
    m.side = T.DoubleSide
    if (kind === 'wood') {
      const shader = wood.onBeforeCompile
      m.onBeforeCompile = (program) => {
        shader(program)
        program.fragmentShader = program.fragmentShader.replace(
          'vec3(1.13,.766,.462)*(.14+timber*.82)',
          'vColor.rgb*(.52+timber*1.06)',
        )
      }
    }
    if (kind === 'glaze') m.roughness = 0.21
    if (kind === 'metal') {
      m.metalness = 0.82
      m.roughness = 0.33
    }
    if (kind === 'mirror') {
      m.metalness = 0.87
      m.roughness = 0.09
      m.envMapIntensity = 1.36
    }
    if (kind === 'sheer') {
      m.opacity = 0.64
      m.transparent = true
      m.depthWrite = false
      m.roughness = 0.87
    }
    if (kind === 'light') {
      const d = device(owner || 'light' + [0, 2, 1, 3, 4][r])
      m.emissive.set(0xffd095)
      anim.push(() => (m.emissiveIntensity = d && live(d) ? 1.16 : 0))
    }
    mats.set(key, m)
    return m
  }
  for (const [r, t, id, kind, n, nf] of manifest) {
    const pos = new Float32Array(3 * n)
    for (let i = 0; i < 3 * n; i++, offset += 2) pos[i] = dv.getInt16(offset, true) / 4600
    // The child's door has 9 mm clearance. The fitted cotton mat is 6 mm.
    if (r === 2 && t === 9.33) for (let v = 1; v < pos.length; v += 3) pos[v] *= 0.29
    if (r === 2 && t === 9.987)
      for (let v = 1; v < pos.length; v += 3) {
        if (pos[v] < 0.033 && pos[v] > 0.011) pos[v] -= 0.012
      }
    const rgb = new Uint8Array(3 * n)
    for (let i = 0; i < 3 * n; i++) {
      let c = bytes[offset++]
      rgb[i] = Math.round((c * c) / 255)
    }
    const faces = new (n > 65535 ? Uint32Array : Uint16Array)(nf * 3)
    for (let i = 0; i < 3 * nf; i++, offset += 4) faces[i] = dv.getUint32(offset, true)
    const geo = new T.BufferGeometry()
    geo.setAttribute('position', new T.BufferAttribute(pos, 3))
    geo.setAttribute('color', new T.BufferAttribute(rgb, 3, true))
    geo.setIndex(new T.BufferAttribute(faces, 1))
    geo.computeVertexNormals()
    if (kind === 'wood' || kind === 'linen') {
      const normal = geo.attributes.normal.array,
        uv = new Float32Array(2 * n)
      for (let i = 0; i < n; i++) {
        let j = i * 3,
          top = Math.abs(normal[j + 1]) > 0.7,
          side = Math.abs(normal[j]) > 0.7
        uv[2 * i] = pos[j + (side ? 2 : 0)] * (kind === 'wood' ? 1.8 : 0.64)
        uv[2 * i + 1] = pos[j + (top ? 2 : 1)] * (kind === 'wood' ? 9 : 0.64)
      }
      geo.setAttribute('uv', new T.BufferAttribute(uv, 2))
    }
    geo.computeBoundingSphere()
    const obj = mesh(id === 'television' ? worldTV : stage(t), geo, finish(kind, r, id), 0, 0, 0)
    obj.name = ['客廳', '主臥', '兒童房', '廚房', '浴室'][r] + ' / ' + (id || kind)
    if (id) obj.userData.device = id
    if (kind === 'sheer') obj.castShadow = false
  }
  if (offset !== bytes.byteLength) throw Error('場景資料不完整')
  // Room circulation, including the foot of each bed, window seat, tray and radiator ledge.
  for (const [t, x, z, w, d] of [
    [9.31, 0.442, 1.61, 0.845, 2.01],
    [9.13, 1.208, 0.213, 1.164, 0.405],
    [9.55, 1.293, 1.672, 0.51, 0.912],
    [9.225, 2.173, 0.785, 0.397, 1.026],
    [10.68, 0.336, 0.374, 0.412, 0.399],
    [9.8, 0.212, 2.95, 0.303, 0.301],
    [9.325, 4.126, 3.703, 1.531, 2.075],
    [9.65, 3.008, 2.884, 0.425, 0.43],
    [9.65, 2.647, 4.158, 0.334, 0.558],
    [9.371, 4.379, 1.578, 1.012, 1.93],
    [9.61, 3.214, 0.333, 1.258, 0.559],
    [9.987, 3.361, 0.866, 0.49, 0.474],
    [7.52, 3.71, 6.577, 0.734, 0.46],
    [7.26, 4.55, 6.05, 0.687, 0.39],
    [7.31, 1.69, 6.507, 1.375, 0.616],
  ])
    obstacle(stage(t), x, z, w, d)
  wet.flex.removeFromParent()
  root.add(wet.flex)
  const fx = group(root)
  for (const [id, x, y, z, l] of [
    ['tap3', 2.058, 1.032, 6.518, 0.347],
    ['tap4', 3.71, 0.944, 6.592, 0.154],
    ['shower', 3.121, 1.568, 6.605, 1.553],
  ]) {
    const pivot = group(fx, x, y, z)
    if (id === 'shower') pivot.rotation.x = 0.124
    wet.stream(device(id), pivot, 0, 0, 0, l, id === 'shower')
  }
  const indicators = []
  for (const [id, x, y, z, r, col] of [
    ['stove', 1.515, 0.863, 6.509, 0.145, 0xef4515],
    ['kettle', 1.176, 0.876, 6.397, 0.007, 0xf45424],
    ['heater', 4.228, 1.756, 6.618, 0.005, 0xe85e22],
    ['toilet', 4.788, 0.669, 6.075, 0.019, 0x9ee7ed],
  ]) {
    const o = mesh(
      fx,
      new T.TorusGeometry(r, 0.0035, 6, 48),
      new T.MeshBasicMaterial({ color: col }),
      x,
      y,
      z,
    )
    if (id === 'stove') o.rotation.x = Math.PI / 2
    if (id === 'toilet') o.rotation.y = -Math.PI / 2
    indicators.push([o, device(id)])
  }
  const work = new T.PointLight(0xffdeb1, 0, 1.41, 2)
  work.position.set(1.366, 1.6, 6.53)
  fx.add(work)
  anim.push(() => {
    work.intensity = live(device('hood')) ? 0.47 : 0
    for (const [o, d] of indicators) o.visible = !!live(d)
  })
  const replaced = new Set(['toilet', 'heater', 'tap3', 'tap4', 'kettle', 'hood', 'stove', 'shower'])
  return (v) => {
    fx.visible = v >= 7
    wet.flex.visible = v < 0.21 || v >= 8.92
    if (v >= 7) for (const d of components) if (replaced.has(d.id)) d.g.visible = false
  }
}
