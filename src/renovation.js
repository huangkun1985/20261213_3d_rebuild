import * as T from 'three'
import { site, texture } from './site.js'
import { furnishLounge } from './dining.js'
import { installDaylight } from './daylight.js'

// Stage values always describe a complete snapshot. No scene mutations depend on play order.
export function finishShader(m, phase) {
  const before = m.onBeforeCompile
  const noise = texture()
  m.onBeforeCompile = (shader) => {
    before(shader)
    shader.uniforms.buildStep = phase
    shader.uniforms.aggregate = { value: noise }
    shader.fragmentShader =
      'uniform float buildStep; uniform sampler2D aggregate;\n' +
      shader.fragmentShader.replace(
        '#include <map_fragment>',
        `#include <map_fragment>
  if(buildStep>0. && roomP.z<6.93){
    vec3 bp=roomP;
    vec3 bn=abs(normalize(cross(dFdx(bp),dFdy(bp))));
    vec2 coord=bn.y>.7 ? bp.xz : vec2(bn.x>.7?bp.z:bp.x,bp.y);
    float n=texture2D(aggregate,coord*.39).r;
    float grit=texture2D(aggregate,coord*1.47).r;
    float spread=clamp(.045+.094*bp.z+.043*bp.x+.022*bp.y+.032*(n-.47),.03,.989);
    float strip=smoothstep(.25+.7*spread,.28+.7*spread,buildStep);
    float joints=step(.996,fract(coord.y*1.111)) + step(.997,fract(coord.x*.5556));
    float bolt=1.-smoothstep(.005,.014,length((fract(coord*vec2(1.111,2.222))-.5)*vec2(.9,.45)));
    vec3 base=vec3(.78,.757,.715)*(n*.71+grit*.46-.11-.094*joints-.15*bolt);
    float skim=smoothstep(2.04+.84*spread,2.11+.84*spread,buildStep);
    base=mix(base,vec3(.63,.61,.564)*(.85+.13*n+.17*grit),skim);
    if(bp.z>5.295 && bp.x>2.47 && bp.x<4.962 && bp.z<6.813 && bp.y<1.83+n*.12)
      base=mix(base,vec3(.13,.343,.398)*(.75+.4*n),smoothstep(2.45+spread*.46,2.54+spread*.46,buildStep));
    float stroke=clamp(.03+.78*mod(coord.x+.22,6.89)/6.89+.098*floor(coord.y*3.)/8.+.085*n,.03,.96);
    float white=smoothstep(5.+.49*stroke,5.026+.49*stroke,buildStep);
    base=mix(base,vec3(.91,.903,.881)*(.88+.22*grit),white);
    float paint=smoothstep(5.51+.45*stroke,5.54+.45*stroke,buildStep);
    vec3 tone=vec3(.946,.916,.852);
    if(abs(bp.z-2.65)<.003 && bp.x>2.48)tone=vec3(.395,.453,.344);
    if((abs(bp.z-2.55)<.003 || (abs(bp.x-4.96)<.003&&bp.z<2.55)) && bp.x>2.48 && bp.y<1.17)tone=vec3(.40,.545,.548);
    base=mix(base,tone*(.986+.03*grit),paint);
    diffuseColor.rgb=mix(diffuseColor.rgb,base,strip);
  }`,
      )
  }
}
export function createRenovation(ctx) {
  const {
    root,
    ceil,
    upper,
    group,
    box,
    cyl,
    mat,
    brass,
    steel,
    wood,
    paint,
    ivory,
    jade,
    shadeRoom,
    rooms,
    doors,
    components,
    links,
    live,
    add,
    wire,
    anim,
    batch,
    wet,
    floors,
    skirts,
    progress,
    wear,
    scaffold,
  } = ctx
  const noise = texture(),
    linen = texture(true)
  const cement = mat(0xd2cfca, 0.9, 0, {
    map: noise,
    bumpMap: noise,
    bumpScale: 0.003,
  })
  const seal = mat(0x397e86, 0.7, 0, { map: noise })
  const screed = mat(0xc5bfb4, 0.89, 0, { bumpMap: noise, bumpScale: 0.0012 })
  const stone = mat(0xd9d3c6, 0.5, 0, { bumpMap: noise, bumpScale: 0.0008 })
  const oak = wood.clone()
  oak.roughness = 1.43
  oak.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <map_fragment>',
      `#include <map_fragment>
   float val=dot(diffuseColor.rgb,vec3(.31,.52,.17));
   diffuseColor.rgb=mix(diffuseColor.rgb,vec3(val)*vec3(1.24,.95,.6),.72)*.95+vec3(.205,.134,.072);`,
    )
  }
  shadeRoom(oak, 'oak')
  const joinery = mat(0xfbf2dd, 0.53, 0, {
    map: wood.map,
    bumpMap: noise,
    bumpScale: 0.00015,
  })
  joinery.onBeforeCompile = (s) => {
    s.fragmentShader = s.fragmentShader.replace(
      '#include <map_fragment>',
      `diffuseColor.rgb*=texture2D(map,vec2(.05+.327*vMapUv.x,.416+.025*vMapUv.y)).rgb;
  float timber=dot(diffuseColor.rgb,vec3(.32,.53,.15));
  diffuseColor.rgb=vec3(1.13,.766,.462)*(.14+timber*.82);`,
    )
  }
  const fabric = (color) => mat(color, 0.95, 0, { map: linen, bumpMap: linen, bumpScale: 0.0011 })
  const setSite = site(ctx, cement, joinery)
  const parts = [],
    obstacles = []

  function part(p) {
    const g = group(root)
    const start = p < 0.71 ? 9.018 + 1.25 * p : 10.01 + 2.88 * (p - 0.71)
    parts.push({ g, start })
    return g
  }
  function obstacle(g, x, z, w, h) {
    obstacles.push({ g, x, z, w: w * 0.5 + 0.112, h: h * 0.5 + 0.112 })
  }
  const kit = { ...ctx, wood: joinery, part, obstacle, fabric }
  furnishLounge(kit)
  const modern = installDaylight(kit)
  // Endpoints follow the new vanity, shower, concealed cistern and counter.
  // Keep both sets so scrubbing back to the survey restores the old pipework.
  const inlet = [2.26, 0.55, 6.725],
    outlet = [4.402, 1.64, 6.614]
  const fresh = {
    'cold:heater': [
      inlet,
      [2.26, 0.55, 6.75],
      [4.455, 0.55, 6.75],
      [4.455, 1.232, 6.75],
      [4.455, 1.232, 6.614],
      [4.455, 1.64, 6.614],
    ],
    'cold:tap4': [inlet, [3.71, 0.55, 6.725], [3.71, 0.748, 6.725]],
    'hot:tap4': [
      outlet,
      [4.402, 1.231, 6.614],
      [4.402, 1.231, 6.748],
      [3.71, 1.231, 6.748],
      [3.71, 0.748, 6.748],
    ],
    'drain:tap4': [
      [3.71, 0.747, 6.531],
      [3.71, -0.055, 6.531],
      [3.71, -0.075, 6.72],
      [4.9, -0.12, 6.72],
    ],
    'cold:shower': [inlet, [3.14, 0.55, 6.725], [3.14, 0.836, 6.725], [3.14, 0.836, 6.692]],
    'hot:shower': [
      outlet,
      [4.402, 1.231, 6.614],
      [4.402, 1.231, 6.748],
      [2.98, 1.231, 6.748],
      [2.98, 0.836, 6.748],
      [2.98, 0.836, 6.692],
      [3.057, 0.836, 6.692],
      [3.057, 0.774, 6.692],
      [2.968, 0.46, 6.639],
      [2.988, 0.281, 6.588],
      [3.065, 0.241, 6.573],
      [3.147, 0.364, 6.589],
      [3.17, 0.795, 6.656],
      [3.121, 1.112, 6.711],
      [3.121, 1.385, 6.72],
      [3.121, 1.593, 6.634],
    ],
    'drain:shower': [
      [3.04, 0.002, 6.257],
      [3.04, -0.055, 6.257],
      [3.04, -0.075, 6.72],
      [4.9, -0.12, 6.72],
    ],
    'wc:toilet': [
      [4.91, 0.6, 6.75],
      [4.91, 0.6, 6.055],
      [4.829, 0.6, 6.055],
    ],
  }
  const alternate = []
  for (const prior of [...links]) {
    const path = fresh[prior.type + ':' + prior.id]
    if (!path) continue
    ctx.route(prior.type, prior.id, path)
    alternate.push([prior, links.at(-1)])
  }
  for (const item of parts) if (item.g.userData.exact != null) item.start = item.g.userData.exact
  // Keep the television independently selectable even if the sofa and decor are batched.
  let tv, screen
  for (const { g, start } of parts) {
    g.traverse((o) => {
      if (o.userData.tv) {
        tv = add(o, 'television', '客廳電視', 0, 'socket')
        tv.when = start
      }
      if (o.userData.screen) screen = o
    })
    const nodes = []
    g.traverse((o) => {
      if (o.isGroup && !o.userData.tv) nodes.push(o)
    })
    for (const o of nodes) batch(o)
  }
  if (tv && screen) {
    wire(tv.id, 2.36, 1.17, 0.76, 'socket')
    const dark = screen.material
    const canvas = document.createElement('canvas')
    canvas.width = 1024
    canvas.height = 576
    const a = canvas.getContext('2d')
    const sky = a.createLinearGradient(0, 0, 0, 576)
    sky.addColorStop(0, '#647f98')
    sky.addColorStop(0.63, '#ffca9a')
    sky.addColorStop(1, '#ba7252')
    a.fillStyle = sky
    a.fillRect(0, 0, 1024, 576)
    a.fillStyle = '#ffe6ae'
    a.beginPath()
    a.arc(690, 223, 72, 0, Math.PI * 2)
    a.fill()
    for (let i = 0; i < 7; i++) {
      a.fillStyle = ['#ac8580', '#966e6b', '#765e67', '#575467', '#3c4556', '#273546', '#142739'][i]
      a.beginPath()
      a.moveTo(0, 576)
      for (let j = 0; j <= 1024; j += 2)
        a.lineTo(
          j,
          236 + i * 47 + 53 * Math.sin(j * 0.006 + i) + 15 * Math.sin(j * 0.022 + i) + 3 * Math.sin(j * 0.1),
        )
      a.lineTo(1024, 576)
      a.fill()
    }
    const map = new T.CanvasTexture(canvas)
    map.colorSpace = T.SRGBColorSpace
    const picture = new T.MeshBasicMaterial({ map, toneMapped: false })
    anim.push(() => {
      screen.material = live(tv) ? picture : dark
    })
  }
  const ceiling = []
  for (const d of components.filter((o) => o.kind === 'light')) {
    const old = [...d.g.children]
    const fresh = group(d.g),
      diff = mat(0xfff5e4, 0.39)
    const radius = [0.249, 0.213, 0.213, 0.148, 0.142, 0.112][d.room]
    cyl(fresh, brass, 0, -0.029, 0, radius, 0.052)
    cyl(fresh, diff, 0, -0.058, 0, radius - 0.013, 0.017)
    cyl(fresh, ivory, 0, -0.063, 0, radius * 0.21, 0.012)
    for (let k = 0; k < 42; k++) {
      const th = (Math.PI * 2 * k) / 42
      cyl(fresh, paint, Math.cos(th) * radius, -0.03, Math.sin(th) * radius, 0.003, 0.035, 'y', 0.003, 7)
    }
    batch(fresh)
    anim.push(() => diff.emissive.set(live(d) ? 0xffe8b5 : 0))
    ceiling.push({ old, fresh })
  }
  const trim = []
  for (const [i, x1, x2, z1, z2] of rooms.map((r, i) => [i, ...r.slice(1, 5)])) {
    if (i >= 3) continue
    const g = group(ceil)
    trim.push(g)
    for (const x of [x1 + 0.054, x2 - 0.054]) {
      box(g, paint, x, 2.736, (z1 + z2) / 2, 0.11, 0.103, z2 - z1, 0.005)
      box(g, joinery, x, 2.69, (z1 + z2) / 2, 0.119, 0.015, z2 - z1, 0.002)
    }
    for (const z of [z1 + 0.055, z2 - 0.055]) {
      box(g, paint, (x1 + x2) / 2, 2.736, z, x2 - x1 - 0.11, 0.103, 0.107, 0.004)
    }
  }
  for (const f of floors) {
    const [, x, X, z, Z] = rooms[f.i]

    f.slab = box(root, cement, (x + X) / 2, -0.028, (z + Z) / 2, X - x, 0.022, Z - z)
    if (f.rows) {
      f.count = f.top.geometry.attributes.position.count
    } else {
      f.tiles = []
      for (let j = z; j < Z - 0.001; j += 0.46) {
        const row = group(root)
        f.tiles.push(row)
        for (let k = x; k < X - 0.001; k += 0.46) {
          let w = Math.min(0.46, X - k),
            h = Math.min(0.46, Z - j)
          box(row, stone, k + w / 2, -0.008, j + h / 2, w - 0.002, 0.016, h - 0.002, 0.0013)
        }
        batch(row)
      }
    }
  }
  const swatches = wet.tileFinish.map((m) => m.color.clone())
  const originalJade = jade.color.clone()
  let oldAged = true,
    oldBuilding = true,
    plan = false
  const trigger = (d) => {
    if (d.kind === 'window' || d.id === 'door5') return -1
    if (d.kind === 'door') return 4.35 + d.room * 0.128
    if (d.kind === 'plug') return 8.024 + d.room * 0.022
    if (d.kind === 'light') return 8.19 + d.room * 0.041
    if (d.kind === 'ac') return 8.54 + d.room * 0.136
    return (
      {
        tap3: 7.67,
        tap4: 7.86,
        toilet: 7.26,
        shower: 7.93,
        heater: 8.51,
        hood: 8.42,
        stove: 8.65,
        kettle: 8.92,
        kplug: 8.92,
        fan: 8.26,
      }[d.id] ??
      d.when ??
      8.5
    )
  }
  components.forEach((d, i) => {
    d.start = trigger(d)
    d.strip = 0.055 + (i % 10) * 0.037
  })
  const sidings = wet.tileGroup.children.map((o) => [
    o,
    o.geometry.index?.count ?? o.geometry.attributes.position.count,
  ])
  const routes = links.filter((l) => l.id === 'television')
  function update(v) {
    progress.value = v
    const original = v < 0.5
    wear.value = +(v < 0.32 && oldAged)
    wet.age.visible = !!wear.value && !plan
    scaffold.visible = v < 9.02 && oldBuilding
    setSite(v, plan)
    for (const d of components) {
      d.installed = (d.id !== 'television' && v < d.strip) || v >= d.start
      d.g.visible = d.installed
      if (d.blank) d.blank.visible = !d.installed
      if (d.finish)
        for (const m of d.finish) {
          m.userData.original ??= m.color.clone()
          if (original) m.color.copy(m.userData.original)
          else m.color.set(0xf9f9f6)
        }
      if (d.plate) d.plate.visible = d.installed
      if (d.casing) d.casing.visible = d.sill.visible = d.installed
    }
    for (const r of routes) r.g.visible = !!tv?.installed && r.enabled !== false
    for (const { old, fresh } of ceiling) {
      for (const g of old) g.visible = original
      fresh.visible = !original
    }
    trim.forEach((g, i) => (g.visible = v >= 4.1 + i * 0.14))
    for (const { g, start } of parts) {
      g.visible = v >= start
      if (g.visible)
        g.position.y =
          g.userData.exact != null ? 0 : 0.055 * (1 - T.MathUtils.smoothstep(v, start, start + 0.105))
    }
    for (const k of ['rack', 'hook', 'stool']) wet[k].visible = v < 0.074
    wet.rail.visible = wet.tissue.visible = v < 0.112 || v >= 7.88
    wet.bathCeil.visible = v < 0.43 || v >= 4.27
    wet.grate.visible = v < 0.42 || v >= 3.87
    wet.kg.visible = v < 0.49 || v >= 7.31
    wet.flex.visible = v < 0.21 || v >= 8.92
    wet.lav.visible = v < 0.46 || v >= 7.52
    wet.valve.visible = v < 0.53 || v >= 1.38
    if (v >= 7) {
      for (const g of [wet.kg, wet.flex, wet.lav, wet.rail, wet.tissue, wet.grate]) g.visible = false
    }
    modern(v)
    for (const [before, after] of alternate) {
      before.suppressed = v >= 1
      after.suppressed = v < 1
      for (const item of [before, after]) item.g.visible = !item.suppressed && item.enabled !== false
    }
    if (original) jade.color.copy(originalJade)
    else jade.color.set(0x5d7063)
    wet.tileFinish.forEach((m, i) =>
      original ? m.color.copy(swatches[i]) : m.color.set([0xf8f6ef, 0xf1efe8, 0xeae8df, 0xf2f2ee][i]),
    )
    wet.grout.color.set(original ? 0x958a76 : 0xcec8bc)
    for (const [o, n] of sidings) {
      const p = original ? T.MathUtils.clamp(1.9 - v * 3.8, 0, 1) : T.MathUtils.clamp((v - 3.04) / 0.87, 0, 1)
      const step = o.material === wet.grout ? 36 : 126
      o.geometry.setDrawRange(0, p >= 1 ? n : Math.floor((n * p) / step) * step)
      o.visible = p > 0
    }
    skirts.forEach((g, i) => (g.visible = v < 0.42 || v >= 6.83 + (i / skirts.length) * 0.17))
    for (const f of floors) {
      const { i, top, slab } = f
      const old = v < 0.52
      slab.visible = !old || v > 0
      slab.material = v < 2.52 ? cement : f.tiles ? seal : screed
      if (f.rows) {
        const t = [0.02, 0.09, 0.04, 0, 0, 0.22][i]
        const pct = old ? 1 - v / 0.52 : T.MathUtils.clamp((v - 6 - t) / (0.88 - t), 0, 1)
        const n = Math.ceil(pct * f.rows)
        top.visible = n > 0
        top.material = old ? wood : oak
        top.geometry.setDrawRange(0, Math.round((f.count * n) / f.rows))
        f.under.visible = (old && v === 0) || n === f.rows
      } else {
        top.visible = old
        f.tiles.forEach((g, k) => (g.visible = v >= 3.58 + k * 0.1))
      }
    }
  }
  update(0)
  return {
    update,
    // Geometry handles for the offline construction film.
    floors,
    parts,
    oak,
    wood,
    view(aged, building, isPlan) {
      if (aged !== oldAged || building !== oldBuilding || plan !== isPlan) {
        oldAged = aged
        oldBuilding = building
        plan = isPlan
        update(progress.value)
      }
    },
    blocked(x, z) {
      return obstacles.some((b) => b.g.visible && Math.abs(x - b.x) < b.w && Math.abs(z - b.z) < b.h)
    },
  }
}
