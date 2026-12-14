import * as T from 'three'
import { group, box, cyl, mat, steel, pi, dark, hand, screw, driver, cloth, step, mesh, rand } from './rig.js'
function timber(m) {
  const src = m.renovation.oak
  const map = src.map.clone(),
    normalMap = src.normalMap.clone()
  for (const t of [map, normalMap]) {
    t.repeat.set(0.26, 0.025)
    t.offset.set(0.373, 0.319)
  }
  return mat(0xffe9cb, 0.44, 0, { map, normalMap, normalScale: new T.Vector2(0.24, 0.24) })
}
export function slats(p, key, m) {
  const wood = timber(m),
    slats = [],
    close = key === 'fasten'
  const cx = 4.126
  const frame = group(p, cx, 0, 2.683)
  const hidden = m.renovation.parts.find((o) => Math.abs(o.start - 9.188) < 0.001).g
  for (const sign of [-1, 1]) {
    box(frame, wood, sign * 0.722, 0.172, 1.009, 0.036, 0.313, 2.018, 0.003)
    box(frame, wood, sign * 0.677, 0.274, 1.009, 0.056, 0.069, 1.972, 0.003)
  }
  box(frame, wood, 0, 0.172, 2.001, 1.41, 0.308, 0.034, 0.003)
  box(frame, wood, 0, 0.55, 0.043, 1.487, 1.096, 0.086, 0.018)
  for (let i = 0; i < 5; i++)
    box(frame, cloth(0x778264), (i - 2) * 0.296, 0.71, 0.093, 0.293, 0.71, 0.082, 0.035)
  box(frame, wood, 0, 0.161, 1.01, 0.064, 0.294, 1.971, 0.003)
  for (let i = 0; i < 13; i++) {
    const z = 0.23 + i * 0.152
    const g = group(frame, 0, 0.321, z)
    const board = box(g, wood, 0, 0, 0, 1.399, 0.025, 0.119, 0.002)
    const uv = board.geometry.attributes.uv
    for (let j = 0; j < uv.count; j++) uv.setXY(j, uv.getX(j) + i * 0.305, uv.getY(j))
    for (const x of [-0.674, 0.674]) {
      cyl(g, dark, x, 0.0124, 0, 0.0055, 0.0005)
      if (close && !(i === 10 && x < 0)) screw(g, x, 0.0131, 0)
    }
    slats.push([g, z])
  }
  const h = hand(frame)
  h.scale.x = -1
  h.visible = !close
  const bolt = screw(frame, -0.674, 0.335, 1.75),
    tool = driver(frame)
  tool.rotation.y = pi - 0.16
  tool.visible = bolt.visible = close
  return ({ u }) => {
    hidden.visible = false
    if (close) {
      const sink = step(u, 0.25, 0.72)
      bolt.rotation.y = sink * 45
      bolt.position.y = 0.335 + 0.016 * (1 - sink)
      tool.position.set(
        -0.674,
        bolt.position.y + 0.001 + 0.21 * (1 - step(u, 0, 0.23) + step(u, 0.76, 1)),
        1.75,
      )
      tool.rotation.x = 0.013 * Math.sin(u * 84) * Math.sin(sink * pi)
      return
    }
    for (const [i, [g, z]] of slats.entries()) {
      const t = u * 13 - i
      const a = 1 - step(t, 0, 0.69),
        b = 1 - step(t, 0.31, 0.8)
      g.visible = t >= 0
      g.position.set(-0.68 * a, 0.321 + 0.43 * a + 0.085 * b, z + 2.13 * a)
      g.rotation.z = -0.124 * b
      g.rotation.x = -0.17 * a
      if (t >= 0 && t < 1) {
        const release = step(t, 0.73, 1)
        h.position.set(
          g.position.x - 0.42 - 0.83 * release,
          g.position.y + 0.014 + 0.053 * b + 0.21 * release,
          g.position.z + 0.017 + 0.5 * release,
        )
      }
    }
  }
}
export function pillows(p, key, m) {
  const root = m.renovation.parts.find((o) => Math.abs(o.start - (10.01 + 2.88 * 0.024)) < 0.001).g
  const pillows = root.children[0].children
    .filter((o) => o.isGroup)
    .map((o) => [o, o.position.clone(), o.rotation.x])
  const h = hand(p)
  h.scale.x = -1
  return ({ u }) => {
    root.visible = true
    for (const [i, [o, base, angle]] of pillows.entries()) {
      const t = u * pillows.length - i,
        f = 1 - step(t, 0, 0.81)
      o.visible = t >= 0
      o.position.copy(base).add(new T.Vector3(-2.33 * f, 0.24 * f + 0.11 * Math.sin(f * pi), 0.74 * f))
      o.rotation.x = angle + 0.62 * f
      o.scale.y = 1 - 0.105 * Math.exp(-((t - 0.825) ** 2) / 0.0019)
      if (t >= 0 && t < 1) {
        const b = step(t, 0.61, 1)
        h.position.set(
          4.126 + o.position.x - 0.189 - 1.42 * b,
          o.position.y + 0.11 + b * 0.18,
          2.683 + o.position.z + 0.079 + 0.5 * b,
        )
      }
    }
    h.visible = pillows.length > 0
  }
}
export function rug(p, key, m) {
  const textile = cloth(0xcabda7),
    edging = cloth(0x897968)
  const flat = group(p, 1.073, 0, 0.47)
  box(flat, textile, 0, 0.007, 0.5, 1.615, 0.014, 1, 0.005)
  for (const x of [-0.764, 0.764]) box(flat, edging, x, 0.014, 0.5, 0.011, 0.001, 1, 0)
  const roll = group(p)
  cyl(roll, textile, 0, 0, 0, 1, 1.615, 'x')
  for (const sign of [-1, 1]) {
    cyl(roll, edging, sign * 0.764, 0, 0, 1.003, 0.011, 'x')
    cyl(roll, edging, sign * 0.809, 0, 0, 0.94, 0.004, 'x')
    for (let i = 0; i < 5; i++)
      cyl(roll, i % 2 ? edging : textile, sign * (0.812 + i * 0.0004), 0, 0, 0.88 - i * 0.165, 0.001, 'x')
  }
  const hands = [hand(p), hand(p)]
  hands[0].scale.x = -1
  const room = m.renovation.parts.filter((o) => /sofa|coffee|oat wool/.test(o.g.name))
  return ({ u }) => {
    for (const o of room) o.g.visible = false
    const f = step(u, 0, 0.965)
    const L = 0.08 + 2.2 * f
    const rad = Math.sqrt((0.014 * (2.28 - L)) / pi + 0.00002)
    flat.scale.z = L
    roll.scale.set(1, rad, rad)
    roll.position.set(1.073, 0.012 + rad, 0.47 + L)
    roll.rotation.x = (2 * (0.099 - rad) * pi) / 0.014
    hands.forEach((h, j) => {
      h.rotation.y = -0.68
      h.position.set(
        1.073 + (j ? 1 : -1) * (0.52 + 0.65 * step(u, 0.817, 1)),
        0.013 + 2 * rad + 0.16 * step(u, 0.87, 1),
        0.47 + L,
      )
    })
  }
}
export function table(p, key, m) {
  const base = m.root.getObjectByName('Low fluted walnut coffee table')
  const wood = timber(m)
  const top = group(p, 1.263, 0, 1.53)
  top.rotation.y = 0.08
  const plate = group(top)
  // Re-use the actual CNC rounded cap. The underside remains exposed until the cap lands.
  const split = []
  base.traverse((o) => {
    if (!o.isMesh) return
    const geo = o.geometry
    geo.computeBoundingBox()
    if (geo.boundingBox.min.y + o.position.y > 0.326) split.push([o, o.position.clone()])
  })
  if (!split.length) box(plate, wood, 0, 0.349, 0, 0.488, 0.038, 0.711, 0.019)
  const hands = [hand(plate), hand(plate)]
  hands[0].scale.x = -1
  for (const x of [-0.11, 0.11]) for (const z of [-0.18, 0.18]) cyl(top, wood, x, 0.334, z, 0.006, 0.019)
  return ({ u }) => {
    const f = 1 - step(u, 0.05, 0.76)
    base.visible = true
    plate.position.set(0.31 * f, 1.18 * f, 0)
    plate.rotation.z = 0
    for (const [o, init] of split) {
      o.position.copy(init)
      o.position.y += 1.18 * f
      o.position.x += 0.31 * f
    }
    for (let i = 0; i < 2; i++) {
      const b = step(u, 0.73, 1)
      hands[i].position.set((i ? 1 : -1) * (0.211 + 0.91 * b), 0.375 + 0.09 * b, 0.021 + 0.05 * b)
    }
  }
}
export function cabinet(p, key, m) {
  const wood = timber(m),
    bronze = mat(0xbf9551, 0.36, 0.75)
  const cabinet = m.renovation.parts.find((o) => o.g.name.includes('吊櫃')).g
  const g = group(p, 1.335, 1.856, 6.523)
  const front = []
  box(g, wood, 0, 0.411, 0.262, 0.628, 0.82, 0.016)
  for (const y of [0, 0.397, 0.816]) box(g, wood, 0, y, 0.132, 0.627, 0.019, 0.276, 0.002)
  for (const sign of [-1, 1]) {
    box(g, wood, sign * 0.306, 0.41, 0.13, 0.018, 0.815, 0.272)
    const door = group(g, sign * 0.313, 0, 0)
    box(door, wood, -sign * 0.156, 0.414, -0.014, 0.31, 0.825, 0.028, 0.003)
    for (let j = 0; j < 19; j++)
      box(door, wood, -sign * (0.014 + j * 0.0158), 0.414, -0.033, 0.011, 0.821, 0.012, 0.003)
    box(door, bronze, -sign * 0.156, 0.013, -0.045, 0.302, 0.012, 0.015, 0.002)
    for (const y of [0.088, 0.724]) {
      box(door, steel, -sign * 0.031, y, 0.012, 0.071, 0.04, 0.019, 0.002)
      cyl(door, steel, 0, y, 0, 0.007, 0.063)
    }
    const h = hand(g)
    h.scale.x = sign
    h.rotation.x = -pi / 2
    front.push([door, sign, h])
  }
  return ({ u }) => {
    cabinet.visible = false
    for (const [i, [door, s, h]] of front.entries()) {
      const t = u * 2 - i
      door.rotation.y = -s * 1.21 * (1 - step(t, 0.05, 0.81))
      h.visible = t >= 0 && t < 1
      const leave = 1 - step(t, 0, 0.18) + step(t, 0.75, 1)
      h.position
        .set(-s * 0.228, 0.081, -0.049)
        .applyQuaternion(door.quaternion)
        .add(door.position)
      h.position.y -= 0.71 * leave
      h.position.z -= 0.38 * leave + 0.061 * Math.abs(door.rotation.y)
      h.position.x += s * 0.38 * leave
      h.rotation.y = s * (0.31 - 0.13 * Math.abs(door.rotation.y))
      h.userData.arm.rotation.y = 0.72
      h.userData.arm.rotation.z = 0.5
    }
  }
}
