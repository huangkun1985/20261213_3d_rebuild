import { createRenovation, finishShader } from './renovation.js'
import { makeWindowUnit } from './windows.js'
import { buildJoinery } from './joinery.js'
import { buildWetrooms } from './wetrooms.js'
import { installFlow } from './flow.js'
import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import woodD from '../assets/oak_Diffuse.jpg'
import woodN from '../assets/oak_nor_gl.jpg'
import woodR from '../assets/oak_Rough.jpg'
import tileD from '../assets/dirty_tiles_Diffuse.jpg'
import tileN from '../assets/dirty_tiles_nor_gl.jpg'
import tileR from '../assets/dirty_tiles_Rough.jpg'

export const W = 4.96,
  D = 6.81,
  H = 2.79,
  PI = Math.PI
export const rooms = [
  // name, clear boundaries, camera x,z,yaw,pitch, label centre
  ['客廳', 0, 2.38, 0, 5.04, 0.66, 4.89, -0.156, -0.154, 1.23, 2.38],
  ['睡房 B', 2.48, W, 0, 2.55, 2.77, 1.86, -0.53, -0.21, 3.72, 1.29],
  ['睡房 A', 2.48, W, 2.65, 5.2, 2.73, 4.97, -0.705, -0.18, 3.72, 3.93],
  ['廚房', 1, 2.38, 5.14, D, 1.67, 5.59, 3.13, -0.341, 1.67, 5.98],
  ['浴室', 2.48, W, 5.3, D, 2.29, 5.88, -1.616, -0.228, 3.71, 6.02],
  ['玄關', 0, 0.9, 5.04, D, 0.49, 6.51, -0.056, -0.075, 0.45, 5.91],
]
export const feeds = {
  main: '總電源',
  light: '照明',
  socket: '插座',
  cool: '冷氣',
  wet: '廚衛電器',
  water: '食水總掣',
  flush: '沖廁供水',
}
export const pipeTypes = {
  power: ['電力', '#e98021'],
  cold: ['冷水', '#168ce9'],
  hot: ['熱水', '#e1414b'],
  drain: ['去水', '#00a881'],
  wc: ['沖廁水', '#9375dd'],
}
export function apartment(scene) {
  const root = new T.Group()
  scene.add(root)
  const V = T.Vector3,
    P = PI / 2,
    anim = [],
    components = [],
    blocks = [],
    links = [],
    lights = [],
    doors = [],
    net = new T.Group()
  scene.add(net)
  let seed = 3321
  function rand() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 4294967296
  }
  function pattern(tiles = false) {
    const c = document.createElement('canvas')
    c.width = c.height = 512
    const a = c.getContext('2d')
    a.fillStyle = tiles ? '#eeeae0' : '#f6f4f0'
    a.fillRect(0, 0, 512, 512)
    for (let i = 0; i < 45000; i++) {
      a.fillStyle = `rgba(80,63,38,${rand() * 0.042})`
      a.fillRect(rand() * 512, rand() * 512, rand() * 4, rand() * 2)
    }
    if (tiles)
      for (let i = 0; i < 512; i += 128) {
        a.fillStyle = '#aaa59b'
        a.fillRect(i, 0, 2, 512)
        a.fillRect(0, i, 512, 2)
        a.fillStyle = '#fffefa'
        a.fillRect(i + 2, 0, 2, 512)
        a.fillRect(0, i + 2, 512, 2)
        for (let j = 0; j < 512; j += 128) {
          a.fillStyle = `rgba(127,100,60,${rand() * 0.1})`
          a.fillRect(i + 2, j + 2, 126, 126)
        }
      }
    const t = new T.CanvasTexture(c)
    t.colorSpace = T.SRGBColorSpace
    t.wrapS = t.wrapT = T.RepeatWrapping
    return t
  }
  const mat = (color, roughness = 0.69, metalness = 0, props = {}) =>
    new T.MeshStandardMaterial({ color, roughness, metalness, ...props })
  const plaster = pattern(),
    cer = pattern(true)
  const cream = mat(0xfaefd9, 0.84, 0, { map: plaster, bumpMap: plaster, bumpScale: 0.001 }),
    paint = mat(0xfffcf0, 0.45),
    ivory = mat(0xefeade, 0.32),
    dark = mat(0x303737, 0.47, 0.36),
    rubber = mat(0x1b2020),
    trim = mat(0xc5bfb1),
    chrome = mat(0xcbcfd1, 0.21, 0.9),
    steel = mat(0xa6aba7, 0.39, 0.73),
    brass = mat(0xad8647, 0.32, 0.7),
    tile = mat(0xfffcf4, 0.28, 0, { map: cer, bumpMap: cer, bumpScale: 0.008 }),
    china = mat(0xfffdf5, 0.17),
    doorMat = mat(0xe7ddc9, 0.44),
    walnut = mat(0x534034, 0.52),
    cut = mat(0x514e46, 0.8),
    jade = mat(0x798d83, 0.41)
  const led = () => new T.MeshBasicMaterial({ color: 0x475250 })
  const glass = new T.MeshBasicMaterial({
    color: 0xe2f6fb,
    transparent: true,
    opacity: 0.49,
    depthWrite: false,
    side: T.DoubleSide,
  })
  const loader = new T.TextureLoader()
  function tex(src, color = false) {
    let t = loader.load(src)
    t.anisotropy = 8
    if (color) t.colorSpace = T.SRGBColorSpace
    t.wrapS = t.wrapT = T.RepeatWrapping
    return t
  }
  const wood = mat(0xffffff, 0.94, 0, {
    map: tex(woodD, true),
    normalMap: tex(woodN),
    normalScale: new T.Vector2(0.28, 0.28),
    roughnessMap: tex(woodR),
  })
  wood.onBeforeCompile = (s) => {
    s.fragmentShader = s.fragmentShader.replace(
      '#include <map_fragment>',
      `#include <map_fragment>
float lum=dot(diffuseColor.rgb,vec3(.3,.51,.19)); diffuseColor.rgb=mix(vec3(lum)*vec3(.86,.855,.83),diffuseColor.rgb, .105)*.62 + .046;`,
    )
  }
  wood.roughness = 1.56
  const dirty = mat(0xe2e1d9, 0.77, 0, {
    map: tex(tileD, true),
    normalMap: tex(tileN),
    normalScale: new T.Vector2(0.48, 0.48),
    roughnessMap: tex(tileR),
  })
  // Room-scale daylight attenuation complements close-contact screen-space AO.
  const viewLight = { value: 0 },
    wear = { value: 1 }
  function shadeRoom(target, variant) {
    const before = target.onBeforeCompile
    target.customProgramCacheKey = () => variant
    target.onBeforeCompile = (shader) => {
      before.call(target, shader)
      shader.uniforms.roomDay = viewLight
      shader.uniforms.grime = wear
      shader.vertexShader =
        'varying vec3 roomP;\n' +
        shader.vertexShader.replace(
          '#include <worldpos_vertex>',
          `#include <worldpos_vertex>
 roomP=(modelMatrix*vec4(transformed,1.)).xyz;`,
        )
      shader.fragmentShader =
        'varying vec3 roomP;uniform float roomDay;uniform float grime;\n' + shader.fragmentShader
      let surface =
        variant === 'bathfloor'
          ? `float grey=dot(diffuseColor.rgb,vec3(.27,.57,.16));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(grey)*vec3(1.14,1.,.79),.78)*2.18+vec3(.046,.034,.021);`
          : variant === 'tile'
            ? `if(roomP.z>5.28&&roomP.x>2.47){
 float distFloor=1.-smoothstep(.03,.78,roomP.y);
 float damp=texture2D(map,vMapUv*.47+0.32).r;
 float patina=clamp((.94-damp)*6.+.07,0.,1.);
 diffuseColor.rgb*=mix(vec3(1.),vec3(.74,.60,.45)*(1.-patina*.35),distFloor*grime);
 }`
            : ''
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <map_fragment>', '#include <map_fragment>\n' + surface)
        .replace(
          'vec3 outgoingLight = totalDiffuse + totalSpecular + totalEmissiveRadiance;',
          `
 vec3 p=roomP;
 float edge=min(min(p.x,4.96-p.x),min(p.z,6.81-p.z));
 float insideX=abs(p.x-2.43)-.05;
 float roomEdge=min(abs(p.z-2.6),abs(p.z-5.25))-.05;
 float floorWall=min(edge,insideX);
 if(p.x>2.46)floorWall=min(floorWall,roomEdge);
 if(p.x>.90&&p.x<2.43)floorWall=min(floorWall,abs(p.z-5.09)-.05);
 float nearFloor=smoothstep(0.,.62,max(p.y,0.));
 float cavity=mix(smoothstep(-.01,.38,floorWall),nearFloor,1.-abs(normalize(cross(dFdx(p),dFdy(p))).y));
 float rim=1.-.18*(1.-cavity)-.07*smoothstep(2.34,2.82,p.y);
 float lateral=smoothstep(2.38,2.48,p.x);
 float fromSide=smoothstep(2.55,2.65,p.z)*lateral;
 float distanceWindow=mix(p.z,4.96-p.x,fromSide);
 if(p.x<2.41&&p.z>5.09)distanceWindow=p.x<.94?6.:6.81-p.z+1.;
 float alcove=1.-.37*smoothstep(4.8,5.5,p.z)*(1.-smoothstep(.89,1.,p.x));
 float wet=fromSide*smoothstep(5.2,5.3,p.z);
 float bounce=(.49+.58*exp(-max(0.,distanceWindow)*.63))*(1.-.32*fromSide-.19*wet)*alcove;
 float living=(1.-lateral)*(1.-smoothstep(5.045,5.12,p.z));
 float room=mix(1.,bounce*(1.+.70*living),roomDay);
 vec3 tint=mix(vec3(1.),vec3(1.04,.984,.87),roomDay*fromSide);
 vec3 outgoingLight=(totalDiffuse*room*tint+totalSpecular*mix(.82,${variant === 'wood' ? '.35' : '.74'},roomDay)*sqrt(room))*rim+totalEmissiveRadiance;
 if(roomDay>.5 && p.z>6.93)outgoingLight*=.19;
 if(roomDay>.5 && p.y<.003 && p.z<5.15){
   // Broad reflected window luminance, softened by the rough oak finish.
   vec3 eye=normalize(cameraPosition-p);
   vec3 refl=vec3(-eye.x,abs(eye.y),-eye.z);
   float travel=mix(p.z/max(.001,-refl.z),(4.96-p.x)/max(.001,refl.x),fromSide);
   vec3 samplePoint=p+travel*refl;
   vec2 delta=vec2(mix(samplePoint.x-mix(1.18,3.73,lateral),samplePoint.z-3.57,fromSide),samplePoint.y-1.63);
   float bloom=exp(-dot(delta*vec2(.59,.69),delta*vec2(.59,.69)));
   outgoingLight+=vec3(.83,.92,1.)*(bloom*.19+.027)*(.23+.77*living)*rim;
   outgoingLight*=1.-.22*fromSide;
 }
 `,
        )
    }
  }
  for (const [n, m] of Object.entries({ cream, wood, tile, bathfloor: dirty, door: doorMat, ceramic: china }))
    shadeRoom(m, n)
  function group(parent, x = 0, y = 0, z = 0, r = 0) {
    let o = new T.Group()
    parent.add(o)
    o.position.set(x, y, z)
    o.rotation.y = r
    return o
  }
  const upper = group(root),
    out = group(root),
    ceil = group(root),
    street = group(root),
    utility = group(root)
  const units = new T.BoxGeometry(),
    ball = new T.SphereGeometry(1, 32, 18)
  function mesh(g, geo, m, x, y, z) {
    const o = new T.Mesh(geo, m)
    o.position.set(x, y, z)
    o.castShadow = !m.transparent
    o.receiveShadow = true
    g.add(o)
    return o
  }
  function box(g, m, x, y, z, a, b, c, r = 0) {
    const o = mesh(g, r ? new RoundedBoxGeometry(a, b, c, 2, r) : units, m, x, y, z)
    if (!r) o.scale.set(a, b, c)
    return o
  }
  function oval(g, m, x, y, z, a, b, c) {
    const o = mesh(g, ball, m, x, y, z)
    o.scale.set(a, b, c)
    return o
  }
  function cyl(g, m, x, y, z, r, h, axis = 'y', top = r, n = 28) {
    let o = mesh(g, new T.CylinderGeometry(top, r, h, n), m, x, y, z)
    if (axis === 'x') o.rotation.z = -P
    if (axis === 'z') o.rotation.x = P
    return o
  }
  function line(g, m, a, b, r = 0.009, n = 10) {
    let A = new V(...a),
      B = new V(...b)
    let d = B.clone().sub(A)
    const o = cyl(g, m, ...A.lerp(B, 0.5).toArray(), r, d.length(), 'y', r, n)
    o.quaternion.setFromUnitVectors(new V(0, 1, 0), d.normalize())
    return o
  }
  function pipe(g, m, points, r = 0.012, smooth = false) {
    if (smooth)
      return mesh(
        g,
        new T.TubeGeometry(new T.CatmullRomCurve3(points.map((v) => new V(...v))), 32, r, 10, false),
        m,
        0,
        0,
        0,
      )
    for (let i = 1; i < points.length; i++) {
      line(g, m, points[i - 1], points[i], r)
      if (i > 1) oval(g, m, ...points[i - 1], r, r, r)
    }
  }
  function face(g, m, x, y, z, a, b, c, repeat) {
    const geo = new T.BoxGeometry(a, b, c),
      uv = geo.attributes.uv
    for (let i = 0; i < uv.count; i++) {
      const side = Math.floor(i / 8)
      uv.setXY(i, (uv.getX(i) * (side === 0 ? c : a)) / repeat, (uv.getY(i) * (side === 1 ? c : b)) / repeat)
    }
    return mesh(g, geo, m, x, y, z)
  }
  function block(x, z, w, d) {
    blocks.push([x - w / 2, x + w / 2, z - d / 2, z + d / 2])
  }
  function add(g, id, name, room, feed, kind = 'toggle', on = false, ref = false) {
    let ob = { g, id, name, room, feed, kind, on, init: on, ref }
    g.userData.device = id
    components.push(ob)
    return ob
  }
  function live(ob) {
    return (
      ob.installed !== false &&
      ob.on &&
      (!ob.feed || (feedsOn[ob.feed] && (['water', 'flush'].includes(ob.feed) || feedsOn.main))) &&
      (!ob.source || live(ob.source))
    )
  }
  const feedsOn = Object.fromEntries(Object.keys(feeds).map((k) => [k, true]))
  // Separate physical paths and device dependencies. All hidden routes are illustrative.
  const db = [0.86, 2.18, 6.55],
    cw = [2.26, 0.55, 6.725],
    hw = [3.89, 1.66, 6.6]
  function route(type, id, points, visible = false) {
    const g = group(net),
      color = pipeTypes[type][1],
      m = new T.MeshBasicMaterial({ color, depthTest: false, depthWrite: false, transparent: true })
    for (let i = 1; i < points.length; i++) {
      let a = points[i - 1],
        b = points[i]
      if (new V(...a).distanceTo(new V(...b)) < 0.002) continue
      const o = line(g, m, a, b, type === 'drain' ? 0.023 : 0.015)
      o.renderOrder = 11
    }
    for (let a of points) {
      let o = oval(g, m, ...a, 0.027, 0.027, 0.027)
      o.renderOrder = 12
    }
    links.push({ type, id, points, g, m, visible })
  }
  function wire(id, x, y, z, feed) {
    const Y = { light: 2.74, socket: 2.762, cool: 2.717, wet: 2.679 }[feed]
    const X = feed === 'socket' ? 2.4 : feed === 'light' ? 2.43 : 2.46
    route('power', id, [db, [0.93, Y, 6.55], [X, Y, 6.55], [X, Y, z], [x, Y, z], [x, y, z]])
  }
  function water(id, x, y, z, hot = false) {
    const o = hot ? hw : cw,
      yy = hot ? 1.38 : 0.55
    route(hot ? 'hot' : 'cold', id, [o, [o[0], yy, 6.75], [x, yy, 6.75], [x, yy, z], [x, y, z]])
  }
  function drain(id, x, y, z, end = W - 0.06) {
    route('drain', id, [
      [x, y, z],
      [x, -0.055, z],
      [x, -0.075, 6.72],
      [end, -0.12, 6.72],
    ])
  }
  box(root, cut, W / 2, -0.123, D / 2, W + 0.24, 0.18, D + 0.24, 0.016)
  box(root, walnut, W / 2, -0.219, D / 2, W + 0.19, 0.024, D + 0.19, 0.006)
  box(root, brass, W / 2, -0.236, D / 2, W + 0.235, 0.015, D + 0.235, 0.003)
  box(root, cut, W / 2, -0.249, D / 2, W + 0.22, 0.012, D + 0.22, 0.002)
  const floors = [],
    skirts = [],
    progress = { value: 0 }
  finishShader(cream, progress)
  for (const [i, [, a, b, c, d]] of rooms.entries()) {
    if (i !== 3 && i !== 4) {
      // The oak atlas has 28 courses. Bevel long edges and map each board separately.
      const rotated = i === 2,
        length = rotated ? d - c : b - a,
        span = rotated ? b - a : d - c,
        rows = Math.round(span / 0.144),
        width = span / rows,
        planks = []
      const offsets = [
        0, 73, 147, 220, 293, 367, 440, 514, 587, 660, 735, 809, 882, 956, 1022, 1096, 1169, 1243, 1316, 1389,
        1462, 1536, 1609, 1682, 1755, 1828, 1902, 1975, 2048,
      ]
      const under = box(root, walnut, (a + b) / 2, -0.022, (c + d) / 2, b - a, 0.036, d - c)
      for (let j = 0; j < rows; j++) {
        const row = (j + 5 * i) % 28,
          off = (i * 0.312 + (j >= 28 ? 0.37 : 0)) % 1
        const plank = new RoundedBoxGeometry(length, 0.016, width - 0.00035, 2, 0.00075)
        const { uv, position: p } = plank.attributes
        for (let n = 0; n < p.count; n++) {
          const t = p.getZ(n) / width + 0.5
          uv.setXY(
            n,
            off + (p.getX(n) + length / 2) / 3.72,
            1 - T.MathUtils.lerp(offsets[row] + 3, offsets[row + 1] - 3, t) / 2048,
          )
        }
        if (rotated) plank.rotateY(P).translate(a + width * (j + 0.5), -0.008, (c + d) / 2)
        else plank.translate((a + b) / 2, -0.008, c + width * (j + 0.5))
        planks.push(plank)
      }
      floors.push({ i, under, rows, top: mesh(root, mergeGeometries(planks), wood, 0, 0, 0) })
      continue
    }
    const top = face(
      root,
      i === 4 ? dirty : i === 3 ? tile : wood,
      (a + b) / 2,
      -0.02,
      (c + d) / 2,
      b - a,
      0.04,
      d - c,
      i === 4 ? 1.72 : i === 3 ? 0.95 : 3.9,
    )
    floors.push({ i, top })
  }
  box(root, wood, 0.95, -0.02, 5.09, 0.1, 0.04, 0.1)
  const sections = []
  // Local wall length runs +x. Local +z faces the room. Cut planes retain a dark wall core.
  function wall(x, z, angle, len, ext, openings = [], surface = cream) {
    const g = group(root, x, 0, z, angle),
      t = ext ? 0.12 : 0.1,
      top = group(g),
      mid = group(g),
      lo = group(g),
      cap = group(g),
      token = { g, top, mid, lo, cap, ext, angle }
    sections.push(token)
    function segment(start, end, bot, high) {
      if (end - start < 0.001 || high - bot < 0.001) return
      const w = end - start,
        xc = (start + end) / 2
      if (!bot) {
        block(
          x + Math.cos(angle) * xc,
          z - Math.sin(angle) * xc,
          Math.abs(Math.cos(angle)) * w + Math.abs(Math.sin(angle)) * t,
          Math.abs(Math.sin(angle)) * w + Math.abs(Math.cos(angle)) * t,
        )
        box(cap, cut, xc, 0, 0, w, 0.014, t + 0.007)
      }
      for (let [low, up, par] of [
        [0, 0.27, lo],
        [0.27, 1.03, mid],
        [1.03, H, top],
      ]) {
        const l = Math.max(bot, low),
          h = Math.min(high, up)
        if (h <= l) continue
        face(par, surface, xc, (l + h) / 2, 0, w, h - l, t, surface === tile ? 0.85 : 2)
      }
      if (high === H) {
        box(top, cut, xc, H + 0.003, 0, w, 0.007, t - 0.018)
        for (const side of [-1, 1]) box(top, trim, xc, H + 0.004, side * (t * 0.5 - 0.005), w, 0.008, 0.009)
      }
      if (bot === 0 && surface === cream) {
        const base = group(lo)
        skirts.push(base)
        box(base, trim, xc, 0.031, 0, w, 0.062, t + 0.018)
        box(base, cut, xc, 0.003, 0, w, 0.006, t + 0.019)
        box(base, ivory, xc, 0.057, 0, w, 0.012, t + 0.022, 0.003)
        box(base, paint, xc, 0.067, 0, w, 0.009, t + 0.021)
      }
    }
    let s = 0
    for (let [a, b, bot, high, kind] of openings) {
      segment(s, a, 0, H)
      segment(a, b, 0, bot)
      segment(a, b, high, H)
      if (bot) windowUnit(token, a, b, bot, high, kind, t)
      else doorUnit(token, a, b, kind, t)
      s = b
    }
    segment(s, len, 0, H)
    return token
  }
  // Rendered facade lips and reveals on the exposed, windowed elevations.
  function elevation(x, z, angle, width) {
    const g = group(upper, x, 0, z, angle)
    box(g, trim, width / 2, 0.032, -0.021, width, 0.065, 0.039, 0.003)
    box(g, cream, width / 2, 0.089, -0.015, width, 0.048, 0.032, 0.006)
    box(g, trim, width / 2, H - 0.069, -0.012, width, 0.008, 0.024)
    box(g, ivory, width / 2, H - 0.031, -0.018, width, 0.06, 0.038, 0.005)
    box(g, trim, width / 2, 0.124, -0.009, width, 0.009, 0.018)
  }
  elevation(-0.12, -0.12, 0, W + 0.24)
  elevation(W + 0.12, -0.12, -P, D + 0.24)
  const { doorUnit, plate, installElectrical } = buildJoinery({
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
  })
  function windowUnit(...args) {
    return makeWindowUnit(
      { group, box, mesh, cyl, line, pipe, add, rooms, mat, glass, anim, live, wire, led },
      ...args,
    )
  }
  wall(0, -0.06, 0, W, true, [
    [0.11, 2.25, 0.91, 2.32, 0],
    [3.06, 4.4, 0.98, 2.37, 1],
  ])
  wall(W + 0.06, -0.12, -P, D + 0.24, true, [
    [3.02, 4.36, 0.99, 2.34, 2],
    [5.85, 6.49, 0.91, 2.41, 4],
  ])
  wall(W, D + 0.06, PI, W, true, [
    [2.65, 3.29, 1.1, 2.34, 3],
    [4.06, 4.96, 0, 2.14, 5],
  ])
  wall(-0.06, D + 0.12, P, D + 0.24, true)
  wall(2.43, 0, -P, D, false, [
    [1.32, 2.18, 0, 2.14, 1],
    [2.78, 3.64, 0, 2.14, 2],
    [5.35, 6.16, 0, 2.14, 4],
  ])
  wall(2.48, 2.6, 0, W - 2.48, false)
  wall(2.48, 5.25, 0, W - 2.48, false)
  wall(0.9, 5.09, 0, 1.48, false)
  wall(0.95, 5.14, -P, D - 5.14, false, [[0.2, 1.0, 0, 2.14, 3]])
  box(ceil, cream, W / 2, H + 0.057, D / 2, W + 0.2, 0.12, D + 0.2)
  box(upper, cream, 1.19, 2.53, 0.58, 2.38, 0.53, 0.29)
  box(upper, cream, 0.456, 2.54, 5.09, 0.913, 0.5, 0.102)
  box(upper, cream, 3.72, 2.6, 2.6, 2.48, 0.38, 0.098)

  installElectrical()
  const dryBlocks = blocks.length
  const wet = buildWetrooms({
    root,
    utility,
    ceil,
    mat,
    group,
    mesh,
    box,
    oval,
    cyl,
    line,
    pipe,
    face,
    block,
    add,
    live,
    plate,
    route,
    wire,
    water,
    drain,
    anim,
    feedsOn,
    led,
    chrome,
    steel,
    brass,
    paint,
    ivory,
    dark,
    rubber,
    china,
    trim,
    jade,
    tile,
    dirty,
    viewLight,
    wear,
  })
  const { age, rack, kg, lav, sh, heater, wc } = wet
  // Landing beyond the front door, based on the listing's public entrance view.
  const landing = group(street, 0.45, 0, D + 0.12)
  face(landing, dark, 0, -0.064, 1.08, 3.7, 0.12, 2.16, 2.5)
  box(landing, mat(0x627073), 0, 1.36, 2.16, 3.76, 2.72, 0.12)
  box(landing, cream, 0, 2.76, 1.06, 3.84, 0.12, 2.14)
  box(landing, mat(0x647375), -1.46, 1.36, 1.06, 0.1, 2.72, 2.15)
  box(landing, cream, 1.64, 1.36, 1.06, 0.1, 2.72, 2.15)
  const gate = group(landing, 1.56, 0, 1.18, -P)
  box(gate, walnut, 0, 1.08, -0.025, 0.91, 2.17, 0.06)
  for (let n = 0; n < 11; n++) box(gate, steel, n * 0.089 - 0.445, 1.08, 0.022, 0.019, 2.16, 0.031)
  for (let j = 0; j < 5; j++)
    for (let i = -4; i <= 3; i++)
      for (let k of [-1, 1]) {
        let x = i * 0.107,
          y = 0.21 + j * 0.429
        line(gate, steel, [x, y - k * 0.19, 0.04], [x + 0.107, y + k * 0.19, 0.04], 0.007)
      }
  const outer = group(landing, -0.1, 0, 2.062, PI)
  box(outer, mat(0x313b3e), 0, 1.07, 0, 1, 2.14, 0.054)
  box(outer, dark, 0, 1.63, 0.037, 0.8, 0.61, 0.035)
  box(outer, steel, 0.36, 1.01, 0.037, 0.094, 0.32, 0.041)
  box(outer, chrome, 0.308, 1.024, 0.06, 0.17, 0.026, 0.024)
  box(outer, paint, 0, 2.44, 0.18, 0.821, 0.055, 0.16)
  const hallLight = new T.PointLight(0xf8eacf, 2.8, 3)
  hallLight.position.set(0.45, 2.34, 7.73)
  scene.add(hallLight)
  // View-dependent sectioning and physical collision data are independent.
  const sky = new T.MeshBasicMaterial({ color: 0xd0edff, side: T.BackSide })
  mesh(street, new T.SphereGeometry(65, 24, 16), sky, 2, 1, 3).castShadow = false
  const exteriors = []
  for (let i = 0; i < 26; i++) {
    const a = i * 2.4,
      rad = 13 + rand() * 24,
      w = 4 + rand() * 4,
      h = 9 + rand() * 34
    let g = group(street, 2 + Math.cos(a) * rad, h * 0.5 - 15, 3 + Math.sin(a) * rad, -a - P)
    const matB = mat([0xb4c1bd, 0xe1d8c8, 0xa5aeaa, 0xd0c6b2][i % 4])
    box(g, matB, 0, 0, 0, w, h, 3)
    for (let j = 1; j < h / 2.65; j++) {
      box(g, dark, 0, j * 2.65 - h / 2, 1.51, w * 0.87, 1.4, 0.09)
      box(g, matB, 0, j * 2.65 - h / 2 - 0.84, 1.64, w, 0.17, 0.37)
    }
    for (let j = -2; j <= 2; j++) box(g, matB, j * w * 0.19, 0, 1.59, 0.29, h, 0.24)
    exteriors.push(g)
  }
  const scaffold = group(street),
    bamboo = mat(0xab9068)
  for (let x = -3; x < 9; x += 1.52) cyl(scaffold, bamboo, x, 1.4, -1.32, 0.036, 11)
  for (let y = -2; y < 7; y += 1.87) cyl(scaffold, bamboo, 2.5, y, -1.34, 0.031, 15, 'x')
  box(scaffold, mat(0x438873, 0.85, 0, { transparent: true, opacity: 0.22 }), 2.3, 1.2, -1.4, 16, 11, 0.01)
  street.traverse((o) => {
    o.castShadow = false
  })
  // Batch static siblings with shared materials without merging interactive pivots.
  function batch(g) {
    const by = new Map()
    for (const o of g.children) {
      if (
        !o.isMesh ||
        o.isInstancedMesh ||
        o.userData.device ||
        (o.material.transparent && g !== age) ||
        o.material.isMeshBasicMaterial
      )
        continue
      if (!by.has(o.material)) by.set(o.material, [])
      by.get(o.material).push(o)
    }
    for (let [m, list] of by) {
      if (list.length < 4) continue
      const geos = list.map((o) => {
        o.updateMatrix()
        return (o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone()).applyMatrix4(o.matrix)
      })
      const combined = mergeGeometries(geos)
      if (combined) {
        let obj = mesh(g, combined, m, 0, 0, 0)
        obj.castShadow = list[0].castShadow
        g.remove(...list)
      }
    }
  }
  for (let g of [
    ...exteriors,
    age,
    rack,
    kg,
    lav,
    sh,
    heater,
    wc,
    ...sections.map((s) => s.lo),
    ...sections.map((s) => s.mid),
    ...sections.map((s) => s.top),
  ])
    batch(g)
  // Dynamic lights and a soft indirect contribution around the real openings.
  const ambient = new T.HemisphereLight(0xfff8ed, 0xeee2d7, 1.58)
  scene.add(ambient)
  const sun = new T.DirectionalLight(0xffe6ba, 3.05)
  sun.position.set(-2.2, 15, -7.4)
  sun.target.position.set(2, 0, 3)
  scene.add(sun, sun.target)
  sun.castShadow = true
  Object.assign(sun.shadow.camera, { left: -5, right: 5, top: 5, bottom: -5, near: 0.1, far: 35 })
  sun.shadow.mapSize.set(2048, 2048)
  sun.shadow.bias = -0.00018
  sun.shadow.normalBias = 0.012
  sun.shadow.radius = 3
  const fill = []
  for (let [x, z, I] of [
    [1.13, -0.39, 7.4],
    [3.72, -0.44, 5.3],
    [5.32, 4, 4.6],
    [5.35, 6, 2.16],
    [1.99, 7.19, 2.3],
  ]) {
    const l = new T.PointLight(0xe0f2ff, I, 4.55, 1.62)
    l.position.set(x, 1.88, z)
    scene.add(l)
    fill.push([l, I])
  }
  const renovation = createRenovation({
    root,
    ceil,
    upper,
    group,
    box,
    mesh,
    cyl,
    line,
    pipe,
    oval,
    mat,
    brass,
    chrome,
    steel,
    wood,
    paint,
    ivory,
    walnut,
    jade,
    shadeRoom,
    rooms,
    doors,
    components,
    links,
    live,
    add,
    route,
    wire,
    anim,
    batch,
    wet,
    floors,
    skirts,
    progress,
    wear,
    scaffold,
  })
  const flow = installFlow(links, components, feedsOn, live)
  function updateView({ mode, az, night, systems, full, aged, building }) {
    const inside = mode === 'walk' || mode === 'fly',
      plan = mode === 'plan'
    viewLight.value = inside && !night ? 1 : 0
    renovation.view(aged, building, plan)
    ceil.visible = inside
    street.visible = inside
    hallLight.intensity = inside ? 0.16 : 0
    upper.visible = !plan
    utility.visible = !plan
    for (const t of sections) {
      t.top.visible = t.mid.visible = !plan
      t.cap.visible = plan
      t.cap.position.y = 0.27
    }
    for (const d of doors) {
      d.head.visible = d.middle.visible = !plan
      d.bottom.visible = true
    }
    net.visible = systems
    ambient.intensity = night ? (inside ? 0.21 : 0.5) : inside ? 0.89 : 1.62
    sun.intensity = night ? 0.14 : inside ? 3.28 : 2.53
    glass.color.set(night ? 0x293a4d : 0xe2f6fb)
    sky.color.set(night ? 0x19273b : 0xe2f7ff)
    for (let [l, I] of fill) l.intensity = night ? 0.05 : inside ? I * 0.8 : I * 0.48
    scene.environmentIntensity = night ? 0.05 : inside ? 0.24 : 0.39
  }
  function tick(time, dt) {
    for (let ob of doors) {
      if (ob.fold) {
        // Match the rolling guide to the half-second mechanical sound.
        const target = +ob.on
        if (ob.target !== target) {
          ob.from = ob.frac
          ob.target = target
          ob.animTime = 0
        }
        ob.animTime = Math.min(1, ob.animTime + dt / (0.16 + Math.abs(ob.from - target) * 0.34))
        ob.frac = T.MathUtils.lerp(ob.from, target, T.MathUtils.smoothstep(ob.animTime, 0, 1))
      } else ob.frac += (+ob.on - ob.frac) * Math.min(1, dt * 8)
      ob.pivot.rotation.y = ob.sign * ob.max * ob.frac
    }
    for (let ob of components)
      if (ob.kind === 'window') {
        ob.frac += (+ob.on - ob.frac) * Math.min(1, dt * 8)
        ob.g.rotation.y = ob.frac * 0.86
      }
    for (let f of anim) f(time, dt)
    if (net.visible) flow(time)
  }
  function allowed(x, z) {
    if (x < 0.13 || z < 0.13 || x > W - 0.13 || (z > D - 0.13 && !(x > 0.14 && x < 0.76 && z < D + 1.94)))
      return false
    if (renovation.blocked(x, z)) return false
    for (let [index, [a, b, c, d]] of blocks.entries()) {
      if (index >= dryBlocks && ![lav, wc, wet.stool, kg][index - dryBlocks].visible) continue
      if (x > a - 0.135 && x < b + 0.135 && z > c - 0.135 && z < d + 0.135) return false
    }
    for (let o of doors) {
      if (o.installed === false) continue
      const point = new V(x, 0, z),
        len = o.fold ? o.len / 2 : o.len
      for (const leaf of o.fold ? [o.g, o.fold] : [o.g]) {
        const a = leaf.localToWorld(new V()),
          b = leaf.localToWorld(new V(len, 0, 0))
        if (new T.Line3(a, b).closestPointToPoint(point, true, new V()).distanceTo(point) < 0.129) return false
      }
    }
    return true
  }
  tick(0, 1)
  return {
    renovation,
    root,
    components,
    links,
    feedsOn,
    net,
    live,
    allowed,
    tick,
    updateView,
    sun,
    scaffold,
    doors,
  }
}
