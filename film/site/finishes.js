import * as T from 'three'
import {
  group,
  mat,
  box,
  cyl,
  cord,
  mesh,
  hand,
  grit,
  steel,
  dark,
  yellow,
  red,
  cloth,
  pi,
  ease,
  step,
  mix,
  rand,
} from './rig.js'
export function roller(p, key) {
  const seal = key === 'membrane',
    white = key === 'white'
  const z = seal ? 5.302 : 2.652,
    height = seal ? 1.78 : 2.66
  const color = seal ? 0x307c86 : white ? 0xf5f4e9 : 0x8ea07b
  const pores = grit(4),
    finish = mat(color, 0.52, 0, { map: pores, bumpMap: pores, bumpScale: 0.0008 })
  const mask = { value: new T.Vector3() }
  finish.customProgramCacheKey = () => key
  finish.onBeforeCompile = (s) => {
    s.uniforms.tool = mask
    s.fragmentShader =
      'uniform vec3 tool;\n' +
      s.fragmentShader
        .replace(
          '#include <map_fragment>',
          `
    float tooth=texture2D(map,vMapUv*vec2(.72,.93)).r;
    float n=texture2D(map,vMapUv*.094).g;
    vec2 xy=vMapUv*.25*vec2(2.47,${height});
    float wobble=(tooth-.68)*.016+.0021*sin(xy.y*28.)+.0012*sin(xy.y*119.);
    float x=xy.x+wobble;
    float edge=tool.x-.155;
    float before=step(x,edge+.008);
    float wet=step(abs(x-tool.x),.161)*step((xy.y-tool.y)*tool.z,.023+tooth*.02);
    if(max(before,wet)<.5)discard;
    float band=fract((x-.175)/.30+.5);
    diffuseColor.rgb*=(.78+.235*tooth+.106*n-.046*smoothstep(.48,.50,abs(band-.5)));
    `,
        )
        .replace(
          '#include <roughnessmap_fragment>',
          '#include <roughnessmap_fragment>\nroughnessFactor-=wet*.17;',
        )
  }
  const plane = mesh(p, new T.PlaneGeometry(2.47, height), finish, 3.72, height / 2 + 0.014, z)
  plane.castShadow = false
  const rig = group(p),
    spin = group(rig)
  cyl(spin, cloth(seal ? 0x4099a0 : white ? 0xfffcf5 : 0xa4b58e), 0, 0, 0, 0.044, 0.322, 'x')
  for (const i of [-1, 1]) {
    cyl(spin, dark, i * 0.161, 0, 0, 0.022, 0.003, 'x')
    cyl(spin, steel, i * 0.164, 0, 0, 0.009, 0.008, 'x')
  }
  for (let j = 0; j < 45; j++)
    cyl(spin, finishNap(color), rand() * 0.312 - 0.156, 0, 0, 0.0444, 0.001 + rand() * 0.003, 'x')
  function finishNap(tint) {
    return mat(tint, 0.8)
  }
  // Cranked roller bail and extension pole.
  cord(
    rig,
    steel,
    0.006,
    [0.163, 0, 0],
    [0.192, 0, 0],
    [0.193, -0.078, 0.03],
    [0.178, -0.129, 0.052],
    [0.038, -0.183, 0.075],
    [0.025, -0.25, 0.114],
  )
  const pole = group(rig, 0.025, -0.21, 0.09)
  pole.rotation.x = -0.61
  cyl(pole, dark, 0, -0.12, 0, 0.019, 0.222)
  cyl(pole, yellow, 0, -0.105, 0, 0.021, 0.105)
  cyl(pole, steel, 0, -0.454, 0, 0.012, 0.49)
  cyl(pole, yellow, 0, -1.1, 0, 0.018, 0.93)
  cyl(pole, dark, 0, -0.668, 0, 0.023, 0.083)
  const h = hand(pole, true)
  h.rotation.x = -pi / 2
  h.rotation.order = 'YXZ'
  h.position.set(0.034, -0.38, 0.034)
  const tape = mat(0xcbb389)
  box(p, tape, 3.72, 0.015, z + 0.001, 2.47, 0.03, 0.002)
  // Carry the roller round the end of each pass, not back to a reset point.
  return ({ u }) => {
    const q = 4.994 * u,
      i = Math.floor(q),
      f = q - i,
      dir = i % 2 ? -1 : 1
    const a = step(f, 0, 0.82),
      cross = step(f, 0.82, 1)
    const x = (seal ? 0.662 : 0.76) + 0.3 * (i + cross),
      y = mix(0.085, height - 0.086, dir > 0 ? a : 1 - a)
    mask.value.set(x, y, dir)
    rig.position.set(2.485 + x, 0.014 + y, z + 0.044)
    spin.rotation.x = y / 0.044
    pole.rotation.x = -0.6 - 0.23 * (1 - y / height)
    h.position.y = -0.27 - (0.8 * y) / height
    h.rotation.x = pi / 2
    h.rotation.y = -0.11
    h.userData.arm.rotation.z = -0.21
    h.userData.arm.rotation.y = -0.16
  }
}
export function ceramic(p) {
  const stone = grit(1),
    base = mat(0xb1a596, 0.97, 0, { bumpMap: stone, bumpScale: 0.002 })
  box(p, base, 3.68, 1.21, 5.313, 1.86, 2.42, 0.016)
  for (let j = 0; j < 179; j++) box(p, base, 3.68, 0.02 + j * 0.0134, 5.323, 1.85, 0.007, 0.008, 0.002)
  const pieces = [],
    glove = hand(p)
  glove.rotation.x = pi / 2
  const glaze = mat(0xf3ede2, 0.19, 0, { roughnessMap: stone, bumpMap: stone, bumpScale: 0.00018 })
  for (let j = 0; j < 6; j++)
    for (let i = 0; i < 6; i++) {
      const x = 2.911 + i * 0.307,
        y = 0.151 + j * 0.302
      const b = group(p, x, y, 5.334)
      box(b, base, 0, 0, -0.005, 0.303, 0.298, 0.006)
      box(b, glaze, 0, 0, 0, 0.305, 0.3, 0.012, 0.0018)
      if (j >= 3 && i >= 2 && i <= 3) pieces.push({ x, y, b })
      if (j >= 3 && i > 3) b.visible = false
    }
  return ({ u }) => {
    const q = u * 6
    for (const [i, { x, y, b }] of pieces.entries()) {
      const t = q - i,
        a = 1 - step(t, 0, 0.74)
      b.position.set(x + a * 0.69, y + a * 0.087, 5.334 + 0.39 * a)
      b.rotation.y = -a * 0.34
      b.visible = t >= 0
      if (t >= 0 && t < 1) {
        const lift = step(t, 0.76, 0.99)
        glove.position.set(
          b.position.x + 0.041 + 0.68 * lift,
          b.position.y + 0.015,
          b.position.z + 0.012 + 0.2 * lift,
        )
        glove.rotation.y = b.rotation.y
      }
    }
  }
}
