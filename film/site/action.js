import { resetSeed, group, box, cyl, mat, steel, dark, pi, hand, screw, driver, step, yellow } from './rig.js'
import { floor } from './floor.js'
import { roller, ceramic } from './finishes.js'
import { slats, pillows, rug, table, cabinet } from './join.js'
function firstFix(p) {
  const tape = group(p, 0.055, 0, 1.135)
  const h = hand(tape, true)
  box(tape, yellow, 0, 0, 0, 0.058, 0.087, 0.088, 0.015)
  box(tape, dark, 0.005, -0.004, 0.002, 0.06, 0.056, 0.052, 0.01)
  h.rotation.y = -0.69
  h.position.set(0.037, 0.051, 0.03)
  const rule = group(p, 0.04, 0.28, 1.135)
  box(rule, yellow, 0, 0.5, 0, 0.001, 1, 0.024, 0)
  for (let i = 0; i < 103; i++)
    box(rule, dark, 0.001, 0.0097 * i, 0.005, 0.001, 0.00084, i % 5 ? 0.006 : 0.011, 0)
  return ({ u }) => {
    const distance = 0.04 + 0.629 * step(u, 0.04, 0.6) - 0.59 * step(u, 0.79, 1)
    rule.scale.y = distance
    tape.position.y = 0.28 + distance
  }
}
function pipes(p) {
  const g = group(p, 3.6, 0.621, 6.73)
  box(g, yellow, 0, 0, 0, 0.516, 0.052, 0.036, 0.004)
  for (const sign of [-1, 1]) box(g, dark, sign * 0.26, 0, 0, 0.02, 0.056, 0.041, 0.003)
  box(g, dark, 0, 0, -0.019, 0.089, 0.038, 0.005, 0.003)
  cyl(g, mat(0xc8e754), 0, 0, -0.024, 0.012, 0.066, 'x')
  for (const x of [-0.011, 0.011]) cyl(g, dark, x, 0, -0.024, 0.0123, 0.0009, 'x')
  const h = hand(g, true)
  h.position.set(0.184, 0.045, -0.011)
  h.rotation.y = 1.13
  return ({ u }) => {
    g.position.y = 0.59 + 0.51 * (1 - step(u, 0, 0.47)) + 0.47 * step(u, 0.81, 1)
    g.rotation.z = 0.22 * (1 - step(u, 0, 0.48)) + 0.13 * step(u, 0.82, 1)
    g.position.z = 6.752 - 0.45 * (1 - step(u, 0, 0.36) + step(u, 0.8, 1))
  }
}
function fit(p, key, m) {
  const light = key === 'lights'
  const o = m.components.find((d) => d.id === (light ? 'light0' : 'stove')).g
  const initial = o.position.clone()
  const arms = [hand(p), hand(p)]
  arms[0].scale.x = -1
  return ({ u }) => {
    const f = light ? 1 - step(u, 0, 0.24) : 1 - step(u, 0, 0.73)
    o.position.copy(initial)
    if (light) {
      o.position.y -= f * 0.19
      o.rotation.y = f * 1.2
    } else {
      o.position.y += 0.26 * f
      o.position.z -= 0.76 * f
    }
    for (const [i, h] of arms.entries()) {
      const b = light ? step(u, 0.198, 0.45) : step(u, 0.68, 1)
      o.getWorldPosition(h.position)
      h.position.x += (i ? 1 : -1) * ((light ? 0.223 : 0.195) + 0.89 * b)
      h.position.y += light ? -0.104 - 0.63 * b : 0.066 + 0.098 * b
      h.rotation.x = light ? pi : 0
      h.rotation.y = light ? 0 : (i ? 1 : -1) * 0.72
    }
  }
}
export function action(scene, m) {
  const factories = {
    strip: floor,
    firstFix,
    pipes,
    membrane: roller,
    ceramic,
    white: roller,
    sage: roller,
    oak: floor,
    lock: floor,
    galley: cabinet,
    lights: fit,
    kit: fit,
    slats,
    fasten: slats,
    double: pillows,
    rug,
    table,
  }
  let key, root, draw
  return (s) => {
    if (s.key !== key) {
      if (root) scene.remove(root)
      resetSeed()
      root = group(scene)
      key = s.key
      draw = factories[key]?.(root, key, m)
    }
    draw?.(s)
  }
}
