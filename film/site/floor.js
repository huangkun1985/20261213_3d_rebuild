import * as T from 'three'
import { group, box, cyl, steel, dark, yellow, hand, mat, grit, pi, step, rand, mix } from './rig.js'
const atlas = [
  0, 73, 147, 220, 293, 367, 440, 514, 587, 660, 735, 809, 882, 956, 1022, 1096, 1169, 1243, 1316, 1389, 1462,
  1536, 1609, 1682, 1755, 1828, 1902, 1975, 2048,
]
export function floor(p, key, m) {
  const { floors, wood, oak } = m.renovation
  const old = key === 'strip',
    lock = key === 'lock'
  const surface = old ? wood : oak
  const f = floors[0]
  const joints = mat(0x7c5b3d, 0.83),
    dust = grit(5)
  const lining = mat(old ? 0x857761 : 0xc8b59a, 0.89, 0, { map: dust, bumpMap: dust, bumpScale: 0.001 })
  box(p, lining, 1.19, -0.018, 2.52, 2.38, 0.003, 5.04, 0)
  const marks = mat(old ? 0x59524b : 0x70604e, 0.91)
  for (let i = 0; i < 44; i++) {
    box(p, marks, 1.19, -0.0164, 0.011 + i * 0.115, 2.38, 0.0001, 0.001, 0)
  }
  for (let i = 0; i < 310; i++) {
    const x = rand() * 2.36,
      z = rand() * 1.12 + 1.75
    box(
      p,
      rand() < 0.45 ? joints : marks,
      x,
      -0.0158,
      z,
      0.003 + rand() * 0.012,
      0.001,
      rand() * 0.004 + 0.001,
      0,
    ).rotation.y = rand() * pi
  }
  const list = []
  const first = old ? 11 : lock ? 18 : 10,
    count = old ? 6 : lock ? 1 : 8
  for (let j = 0; j < first + count; j++) {
    const row = group(p, 0, 0, j * 0.144)
    const board = box(row, surface, 1.19, -0.008, 0.072, 2.379, 0.01595, 0.14335, 0.0013)
    const { position: v, uv } = board.geometry.attributes
    for (let i = 0; i < v.count; i++)
      uv.setXY(
        i,
        (v.getX(i) + 1.19) / 3.72,
        1 - mix(atlas[j] + 3, atlas[j + 1] - 3, v.getZ(i) / 0.144 + 0.5) / 2048,
      )
    box(row, joints, 1.19, -0.01, 0.144, 2.368, 0.004, 0.007, 0.0005)
    if (j >= first) list.push(row)
  }
  if (old) list.reverse()
  const h = hand(p)
  const hammer = group(p)
  const block = box(p, mat(0x4a3730), 1.1, 0.003, 2.777, 0.222, 0.034, 0.061, 0.003)
  box(hammer, yellow, 0.184, 0, 0, 0.46, 0.026, 0.03, 0.009)
  box(hammer, dark, 0.337, 0, 0, 0.176, 0.034, 0.036, 0.012)
  cyl(hammer, steel, 0, 0, 0, 0.034, 0.084, 'z')
  for (let j of [-1, 1]) cyl(hammer, j === 1 ? dark : mat(0xe6dfd2), 0, 0, j * 0.049, 0.037, 0.028, 'z')
  const grip = hand(hammer, true)
  grip.position.set(0.291, 0.039, 0)
  hammer.visible = block.visible = lock
  return ({ u }) => {
    f.top.visible = f.under.visible = false
    const q = u * count
    for (const [i, b] of list.entries()) {
      const t = q - i,
        r = old ? first + count - 1 - i : first + i,
        z = r * 0.144
      if (lock) {
        const a = 1 - (step(u, 0.1, 0.142) + step(u, 0.35, 0.392) + step(u, 0.6, 0.642)) * 0.3333333
        b.rotation.x = -a * 0.137
        b.position.z = z + a * 0.021
        block.position.z = z + 0.175 + a * 0.021
        const arc = Math.pow(Math.abs(Math.cos((u + 0.006) * pi * 4)), 1.28)
        hammer.position.set(1.07, 0.033 + arc * 0.132, block.position.z + 0.093 + arc * 0.19)
        hammer.rotation.z = 0.13
        hammer.rotation.y = 0.09 * arc
        h.scale.x = -1
        h.position.set(0.913, 0.007 + a * 0.016, z + 0.084)
        continue
      }
      const travel = old ? t : 1 - t
      const away = step(travel, 0.43, 1),
        incline = step(travel, 0.23, 0.67)
      b.visible = travel < 1
      b.rotation.x = -incline * 0.385
      b.position.set(away * 0.36, away * 0.28, z + incline * 0.017 + away * 1.98)
      if (t >= 0 && t < 1) {
        const release = 1 - step(travel, 0.05, 0.29)
        const start = 1.22 + 0.113 * Math.sin(i * 4)
        h.position.set(
          start + 0.39 * away + 0.95 * release,
          b.position.y + 0.005 + incline * 0.039 + release * 0.17,
          b.position.z + 0.105 + release * 0.34,
        )
        h.rotation.x = b.rotation.x
        h.rotation.y = -0.32 + 0.16 * Math.sin(t * pi)
      }
    }
  }
}
