import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

// Profile stations are [elevation, half width, half depth, longitudinal centre,
// superellipse exponent]. Rims fold back to form the wet surfaces of real hollow
// fittings. Keeping separate stations for the front and back lets us mould an
// integral tap deck and the cast pedestal of the WC without overlapping solids.
export function buildWetrooms(ctx) {
  const {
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
  } = ctx
  const PI = Math.PI,
    P = PI / 2,
    TAU = PI * 2
  const enamel = mat(0xe9e4d4, 0.23),
    nick = mat(0xbbbdba, 0.24, 0.76),
    silver = mat(0xc6c6c3, 0.18, 0.84),
    satin = mat(0x7e847e, 0.34, 0.73),
    char = mat(0x101313, 0.32, 0.16),
    porcelain = mat(0xf5f1e8, 0.17),
    graphite = mat(0x272926, 0.23, 0.51)
  const red = mat(0x983623, 0.34),
    blue = mat(0x235978, 0.43),
    deep = mat(0x111517, 0.55)
  function loft(g, m, x, z, rows, N = 64) {
    const vertices = [],
      uv = [],
      indices = []
    for (let i = 0; i < rows.length; i++) {
      let [y, a, b = a, o = 0, e = 2] = rows[i]
      const p = 2 / e,
        f = (t) => Math.sign(t) * Math.pow(Math.abs(t) < 1e-8 ? 0 : Math.abs(t), p)
      for (let j = 0; j < N; j++) {
        const phi = (TAU * j) / N
        vertices.push(a * f(Math.sin(phi)), y, o + b * f(Math.cos(phi)))
        uv.push(j / N, i / (rows.length - 1))
        if (i) {
          const a = (i - 1) * N + j,
            b = (i - 1) * N + ((j + 1) % N)
          indices.push(a, b, b + N, a, b + N, a + N)
        }
      }
    }
    const geom = new T.BufferGeometry()
    geom.setAttribute('position', new T.Float32BufferAttribute(vertices, 3))
    geom.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
    geom.setIndex(indices)
    geom.computeVertexNormals()
    return mesh(g, geom, m, x, 0, z)
  }
  // Merge static repeated parts per material in each local coordinate frame.
  // Keep dynamic assemblies independent, even when they share a material.
  function pack(g) {
    const lists = new Map()
    for (let o of g.children)
      if (o.isMesh && !o.isInstancedMesh && !o.userData.moving && !o.userData.device) {
        if (!lists.has(o.material)) lists.set(o.material, [])
        lists.get(o.material).push(o)
      }
    for (let [m, arr] of lists) {
      if (arr.length < 2) continue
      const geo = mergeGeometries(
        arr.map((o) => {
          o.updateMatrix()
          const g = o.geometry.clone()
          if (!g.index) g.setIndex(Array.from({ length: g.attributes.position.count }, (_, i) => i))
          return g.applyMatrix4(o.matrix)
        }),
      )
      if (!geo) continue
      const o = mesh(g, geo, m, 0, 0, 0)
      o.castShadow = arr.some((v) => v.castShadow)
      g.remove(...arr)
    }
    return g
  }
  function ring(g, m, x, y, z, r, t, axis = 'y', n = 36) {
    const o = mesh(g, new T.TorusGeometry(r, t, 8, n), m, x, y, z)
    if (axis === 'x') o.rotation.y = P
    if (axis === 'y') o.rotation.x = P
    return o
  }
  function hex(g, x, y, z, r, len, axis = 'y', m = nick) {
    return cyl(g, m, x, y, z, r, len, axis, r, 6)
  }
  function screw(g, x, y, z, axis = 'z', r = 0.0035) {
    cyl(g, nick, x, y, z, r, r * 0.54, axis, r * 0.9, 12)
    const d = r * 0.28
    if (axis === 'x') box(g, dark, x + d, y, z, r * 0.08, r * 1.22, r * 0.21)
    else if (axis === 'y') box(g, dark, x, y + d, z, r * 1.22, r * 0.08, r * 0.21)
    else box(g, dark, x, y, z + d, r * 0.22, r * 1.26, r * 0.08)
  }
  let seed = 92018
  const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  function canvas(w, h, draw) {
    const c = document.createElement('canvas')
    c.width = w
    c.height = h
    const p = c.getContext('2d')
    draw(p, w, h)
    const tex = new T.CanvasTexture(c)
    tex.colorSpace = T.SRGBColorSpace
    tex.anisotropy = 4
    return tex
  }
  function detail(g, x, y, z, a, b, r, tex) {
    const o = mesh(g, new T.PlaneGeometry(a, b), mat(0xffffff, 0.5, 0, { map: tex, alphaTest: 0.1 }), x, y, z)
    o.rotation.y = r
    o.castShadow = false
    return o
  }
  const age = group(root)
  // Rectangular ceramic sheets with actual recessed perimeter grout, edge roll
  // and varying reflectance, plus a separate non-repeating damp deposit layer.
  const grout = mat(0x958a76, 0.76),
    tileFinish = [0xe4decf, 0xebe3d4, 0xeae4d9, 0xede6d7].map((v, i) => mat(v, 0.2 + i * 0.017))
  // A view-dependent virtual reflection of the frosted window on the glazed
  // side walls. Work in metres so the mullion and fan line up as the eye moves.
  for (const material of tileFinish) {
    material.customProgramCacheKey = () => 'bathGlazeV1'
    material.onBeforeCompile = (shader) => {
      shader.uniforms.roomDay = viewLight
      shader.uniforms.ageAmount = wear
      shader.vertexShader =
        'varying vec3 tileP;\n' +
        shader.vertexShader.replace(
          '#include <worldpos_vertex>',
          '#include <worldpos_vertex>\n tileP=(modelMatrix*vec4(transformed,1.)).xyz;',
        )
      shader.fragmentShader =
        'varying vec3 tileP;uniform float roomDay,ageAmount;\n' +
        shader.fragmentShader.replace(
          '#include <opaque_fragment>',
          `
        if(tileP.x>2.45 && tileP.z>5.25){

          float base=clamp((tileP.x-2.48)/2.48,0.,1.);

          float bounce= .38+.36*base*base;
          float ao=.76+.24*smoothstep(.04,.48,min(2.58-tileP.y,tileP.y));
          float deposits=ageAmount*(1.-smoothstep(.01,1.02,tileP.y))*.43;
          outgoingLight*=mix(vec3(1.),vec3(1.04,.965,.82)*bounce*ao,roomDay)*(1.-deposits);
          if(abs(tileP.z-6.055)>.71 && tileP.x<4.91) {
            vec3 viewRay=normalize(tileP-cameraPosition);
            vec3 reflected=viewRay*vec3(1.,1.,-1.);
            float travel=(4.96-tileP.x)/max(.001,reflected.x);
            vec2 point=(tileP+reflected*travel).zy;
            point+=.013*sin(tileP.xy*31.)+.008*cos(tileP.yx*19.);
            vec2 dist=abs(point-vec2(6.05,1.66))-vec2(.285,.715);
            float glow=1.-smoothstep(-.08,.095,max(dist.x,dist.y));
            float bars=smoothstep(.005,.09,min(abs(point.y-1.46),abs(point.y-1.98)));
            float fan=smoothstep(.11,.235,length(point-vec2(6.05,2.18)));
            outgoingLight+=roomDay*vec3(.73,.86,.94)*glow*(.14+.28*bars*fan)*smoothstep(.05,.45,reflected.x);
          }
        }
        #include <opaque_fragment>`,
        )
    }
  }
  const tileGroup = group(utility)
  // An edge profile per tile avoids spending hundreds of triangles on the
  // concealed rear faces. The final pair of rings keep the glaze faces flat.
  function glaze(w, h) {
    const p = [],
      uv = [],
      idx = []
    for (const [i, [z, inset]] of [
      [0.0057, 0],
      [0.0114, 0],
      [0.01285, 0.00055],
      [0.0134, 0.0012],
      [0.0135, 0.002],
      [0.0135, 0.003],
    ].entries()) {
      const u = w / 2 - 0.0009 - inset,
        v = h / 2 - 0.0009 - inset
      for (let j = 0; j < 4; j++) {
        const a = [-1, 1, 1, -1][j],
          b = [-1, -1, 1, 1][j]
        p.push(a * u, b * v, z)
        uv.push(0.5 + (a * u) / w, 0.5 + (b * v) / h)
        if (i) {
          const prev = (i - 1) * 4 + j,
            next = (i - 1) * 4 + ((j + 1) % 4)
          idx.push(prev, next, next + 4, prev, next + 4, prev + 4)
        }
      }
    }
    idx.push(20, 21, 22, 20, 22, 23)
    const geom = new T.BufferGeometry()
    geom.setAttribute('position', new T.Float32BufferAttribute(p, 3))
    geom.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
    geom.setIndex(idx)
    geom.computeVertexNormals()
    return geom
  }
  function tiled(x, z, rot, width, height, startY = 0, t = 0.2) {
    const g = group(tileGroup, x, startY, z, rot)
    box(g, grout, width * 0.5, height * 0.5, 0.003, width, height, 0.006)
    for (let j = 0; j < height - 0.003; j += t)
      for (let k = 0; k < width - 0.003; k += t) {
        const w = Math.min(t, width - k),
          h = Math.min(t, height - j)
        mesh(g, glaze(w, h), tileFinish[Math.floor(rand() * 4)], k + w / 2, j + h / 2, 0)
      }
    // Tiles never move individually. Allow the entire room to draw in five passes.
    g.updateMatrix()
    for (const o of [...g.children]) {
      o.applyMatrix4(g.matrix)
      tileGroup.add(o)
    }
    tileGroup.remove(g)
  }
  tiled(2.48, 5.3, 0, 2.48, 2.58)
  tiled(4.96, 6.81, PI, 2.48, 2.58)
  tiled(4.96, 5.3, -P, 0.43, 2.58)
  tiled(4.96, 6.37, -P, 0.44, 2.58)
  tiled(4.96, 5.73, -P, 0.64, 0.895)
  tiled(4.96, 5.73, -P, 0.64, 0.16, 2.42)
  tiled(2.48, 6.81, P, 0.635, 2.58)
  tiled(2.48, 6.17, P, 0.84, 0.39, 2.19)
  // Rear kitchen wall. Keep the sole access at the left partition clear.
  tiled(1.665, 6.81, PI, 0.665, 1.94, 0.85, 0.15)
  tiled(2.38, 6.81, PI, 0.715, 0.238, 0.85, 0.15)
  tiled(2.38, 6.25, -P, 0.56, 1.94, 0.85, 0.15)
  tiled(1.0, 6.81, P, 0.56, 1.94, 0.85, 0.15)
  pack(tileGroup)
  const wearMap = canvas(1024, 512, (p, w, h) => {
    const a = p.createImageData(w, h)
    const noise = (size) => {
      const pitch = Math.ceil(w / size) + 1,
        noise = Float32Array.from({ length: pitch * (Math.ceil(h / size) + 1) }, () => rand())
      return (x, y) => {
        x /= size
        y /= size
        const ix = x | 0,
          iy = y | 0,
          d = ix + iy * pitch
        let u = x - ix,
          v = y - iy
        u = u * u * (3 - 2 * u)
        v = v * v * (3 - 2 * v)
        return (
          (1 - v) * (noise[d] * (1 - u) + noise[d + 1] * u) +
          v * (noise[d + pitch] * (1 - u) + noise[d + pitch + 1] * u)
        )
      }
    }
    const layers = [105, 38, 19, 8, 4, 2].map(noise)
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const u = x / w,
          v = 1 - y / h
        let g = 0
        for (let i = 0; i < layers.length; i++)
          g += (layers[i](x, y) - 0.5) * [0.9, 0.66, 0.55, 0.46, 0.37, 0.34][i]
        const t = rand()
        const corner = Math.exp(-Math.min(u, 1 - u) * 34)
        const j = Math.min(x % 82.58, 82.58 - (x % 82.58), (h - y) % 82.58, 82.58 - ((h - y) % 82.58)) < 1.6
        const striation = layers[2](x, y * 0.25)
        let s = Math.min(
          1,
          Math.max(
            0,
            g + 0.39 + 0.4 * corner + 0.13 * t + 0.35 * striation - 1.04 * v ** 0.66 + (j ? 0.36 : 0),
          ),
        )
        const c = (x + y * w) * 4
        a.data[c] = 88 + 49 * t
        a.data[c + 1] = 70 + 46 * t
        a.data[c + 2] = 49 + 47 * t
        a.data[c + 3] = Math.round(236 * s ** 1.68)
      }
    p.putImageData(a, 0, 0)
  })
  const sediment = mat(0xffffff, 0.92, 0, { map: wearMap, transparent: true, depthWrite: false })
  for (const z of [5.314, 6.796]) {
    const o = mesh(age, new T.PlaneGeometry(2.446, 1.24), sediment, 3.72, 0.62, z)
    o.rotation.y = z < 6 ? 0 : PI
    o.castShadow = false
  }
  const rearWear = mesh(age, new T.PlaneGeometry(1.46, 0.85), sediment, 4.945, 0.425, 6.055)
  rearWear.rotation.y = -P
  rearWear.castShadow = false
  const footWear = mesh(age, new T.PlaneGeometry(2.433, 1.435), sediment, 3.72, 0.001, 6.055)
  footWear.rotation.x = -P
  footWear.castShadow = false
  const bathCeil = group(ceil)
  for (let i = 0; i < 10; i++) box(bathCeil, enamel, 2.604 + i * 0.248, 2.59, 6.055, 0.246, 0.02, 1.51, 0.003)
  for (const z of [5.32, 6.79]) box(bathCeil, trim, 3.72, 2.571, z, 2.47, 0.018, 0.018, 0.002)
  pack(bathCeil)
  // Glazed washbasin, moulded with a flat rear apron, rolled front lip and an
  // integral sloping bowl. Drain, overflow and trap axes share the same station.
  const lav = group(root, 3.66, 0, 6.795, PI)
  loft(
    lav,
    china,
    0,
    0,
    [
      [0.63, 0.001, 0.001, 0.234],
      [0.63, 0.065, 0.064, 0.234],
      [0.634, 0.075, 0.075, 0.234],
      [0.64, 0.092, 0.085, 0.234],
      [0.655, 0.144, 0.119, 0.237, 2.26],
      [0.68, 0.198, 0.146, 0.243, 2.57],
      [0.71, 0.235, 0.173, 0.237, 2.8],
      [0.727, 0.25, 0.195, 0.227, 3.45],
      [0.736, 0.26, 0.202, 0.223, 3.8],
      [0.741, 0.278, 0.22, 0.221, 4.12],
      [0.749, 0.284, 0.224, 0.223, 4.35],
      [0.815, 0.287, 0.228, 0.228, 4.45],
      [0.831, 0.284, 0.225, 0.226, 4.4],
      [0.84, 0.278, 0.219, 0.225, 4.35],
      [0.843, 0.272, 0.215, 0.224, 4.35],
      [0.841, 0.268, 0.187, 0.248, 3.6],
      [0.835, 0.261, 0.158, 0.272, 3.0],
      [0.829, 0.256, 0.147, 0.272, 2.8],
      [0.812, 0.252, 0.144, 0.272, 2.74],
      [0.775, 0.243, 0.135, 0.27, 2.69],
      [0.748, 0.228, 0.13, 0.266, 2.5],
      [0.719, 0.205, 0.123, 0.259, 2.46],
      [0.686, 0.167, 0.107, 0.25, 2.28],
      [0.67, 0.112, 0.085, 0.243, 2.1],
      [0.664, 0.064, 0.052, 0.236],
      [0.663, 0.04, 0.04, 0.234],
      [0.657, 0.029, 0.029, 0.234],
      [0.655, 0.0001, 0.0001, 0.234],
    ],
    88,
  )
  box(lav, china, 0, 0.808, 0.017, 0.512, 0.085, 0.037, 0.012)
  oval(lav, deep, 0, 0.775, 0.135, 0.014, 0.016, 0.006)
  const overflow = ring(lav, nick, 0, 0.775, 0.139, 0.015, 0.0014, 'z')
  overflow.scale.y = 1.15
  function strainer(g, x, y, z, r) {
    cyl(g, nick, x, y, z, r, 0.005)
    cyl(g, deep, x, y + 0.003, z, r * 0.81, 0.002)
    ring(g, silver, x, y + 0.004, z, r * 0.9, 0.002)
    for (let j = 0; j < 10; j++) {
      const a = (j * TAU) / 10
      line(
        g,
        steel,
        [x, y + 0.005, z],
        [x + Math.cos(a) * r * 0.84, y + 0.005, z + Math.sin(a) * r * 0.84],
        0.0013,
      )
    }
    cyl(g, chrome, x, y + 0.005, z, r * 0.31, 0.005)
  }
  strainer(lav, 0, 0.663, 0.234, 0.035)
  loft(
    lav,
    enamel,
    0,
    0.234,
    [
      [0.332, 0.001],
      [0.332, 0.046],
      [0.34, 0.053],
      [0.43, 0.053],
      [0.44, 0.048],
      [0.45, 0.035],
      [0.57, 0.035],
      [0.572, 0.041],
      [0.607, 0.041],
      [0.609, 0.034],
      [0.646, 0.034],
    ],
    40,
  )
  for (let y of [0.36, 0.438, 0.458, 0.572, 0.606])
    ring(lav, trim, 0, y, 0.234, y < 0.445 ? 0.053 : 0.041, 0.0025)
  cyl(lav, enamel, 0, 0.422, 0.109, 0.033, 0.215, 'z')
  cyl(lav, enamel, 0, 0.422, 0.015, 0.061, 0.02, 'z')
  for (let i of [-1, 1]) {
    const x = i * 0.137
    cyl(lav, nick, x, 0.513, 0.011, 0.038, 0.017, 'z')
    cyl(lav, silver, x, 0.513, 0.049, 0.014, 0.076, 'z')
    hex(lav, x, 0.513, 0.071, 0.021, 0.021, 'z')
    cyl(lav, chrome, x, 0.513, 0.091, 0.023, 0.026, 'z')
    cyl(lav, i === 1 ? red : blue, x, 0.513, 0.105, 0.008, 0.002, 'z')
    hex(lav, x, 0.543, 0.052, 0.017, 0.025)
    pipe(
      lav,
      steel,
      [
        [x, 0.55, 0.052],
        [x * 1.2, 0.605, 0.089],
        [x * 0.83, 0.69, 0.078],
        [i * 0.025, 0.76, 0.081],
      ],
      0.008,
      true,
    )
    box(lav, nick, i * 0.225, 0.708, 0.024, 0.023, 0.126, 0.039, 0.004)
    box(lav, steel, i * 0.225, 0.733, 0.116, 0.022, 0.022, 0.193, 0.004)
  }
  block(3.66, 6.57, 0.57, 0.46)
  const liquid = mat(0xb6deeb, 0.1, 0.18, {
    transparent: true,
    opacity: 0.75,
    depthWrite: false,
    emissive: 0x112125,
  })
  function stream(d, g, x, y, z, len, shower = false) {
    const flow = group(g, x, y, z)
    const body = group(flow)
    if (shower) {
      for (let j = 0; j < 24; j++) {
        const angle = (TAU * j) / 24,
          r = j % 2 ? 0.033 : 0.022,
          xx = Math.cos(angle) * r,
          zz = Math.sin(angle) * r
        line(body, liquid, [xx, 0, zz], [xx * 2.6, -len, zz * 2.6], 0.0014, 6)
      }
      pack(body)
    } else
      loft(
        body,
        liquid,
        0,
        0,
        [
          [-len, 0.0058],
          [-len * 0.75, 0.005],
          [-len * 0.4, 0.0057],
          [-0.015, 0.0073],
          [0, 0.0082],
        ],
        18,
      )
    const drops = new T.InstancedMesh(new T.SphereGeometry(1, 6, 5), liquid, shower ? 85 : 28)
    drops.frustumCulled = false
    flow.add(drops)
    const dummy = new T.Object3D()
    anim.push((time) => {
      flow.visible = !!live(d)
      if (!flow.visible) return
      let q = Math.sqrt(d.on / 100),
        r = shower ? 0.126 : 0.056
      body.scale.x = body.scale.z = q
      for (let i = 0; i < drops.count; i++) {
        let t = (time * 3.45 + i * 0.424) % 1,
          u = i * 2.4
        dummy.position.set(q * Math.sin(u) * t * r, -len + 0.172 * t * (1 - t), q * Math.cos(u) * t * r)
        dummy.scale.set(0.0016, 0.0038, 0.0016)
        dummy.updateMatrix()
        drops.setMatrixAt(i, dummy.matrix)
      }
      drops.instanceMatrix.needsUpdate = true
    })
  }
  function tap(ri, x, y, z, angle, drop) {
    const g = group(root, x, y, z, angle),
      d = add(g, 'tap' + ri, '水龍頭', ri, 'water', 'tap', 0, ri === 4)
    const kitchen = ri === 3
    loft(
      g,
      silver,
      0,
      0,
      [
        [0.0, 0.034],
        [0.005, 0.035],
        [0.01, 0.034],
        [0.014, 0.028],
        [0.024, 0.026],
        [0.061, 0.024],
        [0.079, 0.024],
        [0.088, 0.0235],
        [0.093, 0.022],
        [0.097, 0.019],
        [0.101, 0.014],
        [0.101, 0.001],
      ],
      48,
    )
    ring(g, dark, 0, 0.003, 0, 0.034, 0.0014)
    ring(g, chrome, 0, 0.014, 0, 0.028, 0.002)
    ring(g, graphite, 0, 0.091, 0, 0.022, 0.0012)
    const height = kitchen ? 0.126 : 0.06,
      reach = kitchen ? 0.162 : 0.128
    const path = kitchen
      ? [
          [0, 0.061, 0.006],
          [0, 0.095, 0.046],
          [0, 0.155, 0.082],
          [0, 0.161, 0.142],
          [0, 0.131, reach],
        ]
      : [
          [0, 0.061, 0.01],
          [0, 0.076, 0.056],
          [0, 0.08, 0.095],
          [0, 0.073, 0.123],
          [0, 0.066, 0.128],
        ]
    pipe(g, silver, path, kitchen ? 0.012 : 0.014, true)
    cyl(g, chrome, 0, height + 0.001, reach, 0.016, 0.017)
    ring(g, nick, 0, height - 0.005, reach, 0.015, 0.0015)
    cyl(g, dark, 0, height - 0.007, reach, 0.012, 0.002)
    const handle = group(g, 0, 0.108, 0, kitchen ? P : 0)
    cyl(handle, silver, 0, 0.002, 0, 0.023, 0.021, 'y', 0.019, 36)
    box(handle, chrome, 0, 0.011, 0.032, 0.038, 0.013, 0.103, 0.006)
    oval(handle, silver, 0, 0.012, 0.073, 0.019, 0.0069, 0.019)
    for (let i of [-1, 1]) cyl(handle, i > 0 ? blue : red, 0.005 * i, 0.018, 0.044, 0.003, 0.001)
    pack(handle)
    anim.push(() => {
      handle.rotation.x = -d.on * 0.0044
    })
    stream(d, g, 0, height - 0.008, reach, drop)
    water(d.id, x, y, z)
    if (!kitchen) water(d.id, x, y, z, true)
    drain(d.id, x, kitchen ? 0.69 : 0.422, kitchen ? 6.5 : 6.56, kitchen ? 2.28 : 4.9)
    pack(g)
  }
  tap(4, 3.66, 0.84, 6.689, PI, 0.218)

  const wc = group(root, 4.91, 0, 6.025, -P)
  const toilet = add(wc, 'toilet', '坐廁沖水', 4, 'flush', 'wc', false, true)
  // Pedestal and undercut cast waste trap.
  loft(wc, china, 0, 0, [
    [0.003, 0.112, 0.216, 0.32, 2.8],
    [0.009, 0.122, 0.221, 0.32, 2.85],
    [0.022, 0.125, 0.225, 0.32, 2.8],
    [0.03, 0.118, 0.216, 0.32, 2.65],
    [0.075, 0.105, 0.197, 0.32, 2.4],
    [0.146, 0.096, 0.173, 0.335, 2.34],
    [0.196, 0.103, 0.159, 0.352, 2.3],
    [0.214, 0.123, 0.165, 0.362, 2.17],
    [0.23, 0.132, 0.192, 0.37],
    [0.233, 0.005, 0.005, 0.366],
  ])
  cyl(wc, enamel, 0, 0.168, 0.105, 0.068, 0.215, 'z')
  ring(wc, trim, 0, 0.168, 0.059, 0.069, 0.007, 'z')
  loft(
    wc,
    china,
    0,
    0,
    [
      [0.162, 0.018, 0.018, 0.363],
      [0.167, 0.078, 0.084, 0.363],
      [0.177, 0.092, 0.116, 0.373],
      [0.204, 0.108, 0.154, 0.389],
      [0.219, 0.123, 0.193, 0.4],
      [0.234, 0.14, 0.219, 0.419],
      [0.255, 0.152, 0.235, 0.426],
      [0.281, 0.166, 0.247, 0.426],
      [0.32, 0.177, 0.253, 0.426],
      [0.359, 0.184, 0.26, 0.426, 2.12],
      [0.385, 0.19, 0.265, 0.426, 2.2],
      [0.398, 0.187, 0.26, 0.426, 2.22],
      [0.402, 0.179, 0.253, 0.426, 2.19],
      [0.402, 0.145, 0.196, 0.448, 2.09],
      [0.395, 0.139, 0.19, 0.448],
      [0.379, 0.135, 0.186, 0.448],
      [0.37, 0.143, 0.193, 0.448],
      [0.355, 0.138, 0.185, 0.444],
      [0.313, 0.125, 0.156, 0.423],
      [0.28, 0.099, 0.132, 0.403],
      [0.249, 0.081, 0.11, 0.398],
      [0.23, 0.073, 0.081, 0.397],
      [0.213, 0.067, 0.065, 0.394],
      [0.198, 0.03, 0.03, 0.389],
      [0.199, 0.001, 0.001, 0.389],
    ],
    80,
  )
  const seatShape = []
  for (let j = 0; j <= 18; j++) {
    const th = (j * TAU) / 18
    seatShape.push([
      0.423 + 0.0128 * Math.sin(th),
      0.155 + 0.024 * Math.cos(th),
      0.212 + 0.031 * Math.cos(th),
      0.443,
      2.19,
    ])
  }
  loft(wc, ivory, 0, 0, seatShape, 72)
  for (let i of [-1, 1]) {
    cyl(wc, chrome, i * 0.081, 0.416, 0.199, 0.014, 0.029)
    box(wc, enamel, i * 0.081, 0.422, 0.227, 0.024, 0.023, 0.056, 0.007)
    cyl(wc, enamel, i * 0.081, 0.433, 0.198, 0.019, 0.06, 'x')
    for (let z of [0.27, 0.6]) box(wc, trim, i * 0.112, 0.407, z, 0.019, 0.009, 0.038, 0.003)
    hex(wc, 0.11 * i, 0.025, 0.253, 0.012, 0.012)
  }
  const cover = group(wc, 0, 0.431, 0.193)
  cover.rotation.x = -0.091
  loft(
    cover,
    enamel,
    0,
    0,
    [
      [0.008, 0.087, 0.008],
      [0.016, 0.121, 0.013],
      [0.043, 0.152, 0.018],
      [0.092, 0.178, 0.019],
      [0.174, 0.186, 0.018],
      [0.239, 0.176, 0.016],
      [0.315, 0.144, 0.015],
      [0.366, 0.094, 0.013],
      [0.388, 0.048, 0.01],
      [0.394, 0.001, 0.001],
    ],
    56,
  )
  for (let i of [-1, 1])
    for (let y of [0.098, 0.268]) box(cover, trim, i * 0.133, y, 0.019, 0.014, 0.032, 0.006, 0.003)
  pack(cover)
  box(wc, china, 0, 0.403, 0.102, 0.358, 0.063, 0.212, 0.02)
  box(wc, porcelain, 0, 0.597, 0.05, 0.389, 0.352, 0.155, 0.037)
  box(wc, ivory, 0, 0.777, 0.051, 0.395, 0.038, 0.161, 0.016)
  cyl(wc, nick, 0, 0.796, 0.056, 0.035, 0.003)
  const flushBtn = cyl(wc, chrome, 0, 0.8, 0.056, 0.032, 0.006)
  flushBtn.userData.moving = true
  const surface = oval(wc, mat(0xa1c4bb, 0.1), 0, 0.255, 0.403, 0.091, 0.005, 0.114)
  surface.userData.moving = true
  anim.push((time, dt) => {
    if (toilet.on) {
      toilet.timer = (toilet.timer || 0) + dt
      if (toilet.timer > 4) {
        toilet.on = false
        toilet.timer = 0
        toilet.done = true
      }
    }
    const q = live(toilet) ? Math.sin((toilet.timer * PI) / 4) : 0
    surface.position.y = 0.255 - 0.038 * q
    surface.scale.x = 0.091 - 0.018 * q
    surface.scale.z = 0.114 - 0.025 * q
    flushBtn.position.y = toilet.on && toilet.timer < 0.4 ? 0.795 : 0.8
  })
  route('wc', 'toilet', [
    [4.9, 0.6, 6.75],
    [4.9, 0.6, 6.025],
    [4.85, 0.65, 6.025],
  ])
  drain('toilet', 4.62, 0.15, 6.025)
  block(4.58, 6.025, 0.69, 0.41)
  // Chrome wire shelving, telescoping collars, moulded containers and soap dish.
  const rack = group(root, 4.78, 0, 6.025, -P)
  for (let side of [-1, 1]) {
    for (let z of [0.005, 0.197]) {
      cyl(rack, chrome, 0.278 * side, 0.774, z, 0.0095, 1.55)
      cyl(rack, rubber, 0.278 * side, 0.016, z, 0.015, 0.03)
      oval(rack, nick, 0.278 * side, 1.548, z, 0.01, 0.009, 0.01)
      for (let y of [0.94, 1.222, 1.49]) cyl(rack, steel, side * 0.278, y, z, 0.013, 0.035)
    }
    line(rack, chrome, [0.278 * side, 1.54, 0], [0.278 * side, 1.54, 0.197], 0.009)
  }
  for (let y of [0.94, 1.222, 1.49]) {
    for (let z of [0.005, 0.197]) cyl(rack, chrome, 0, y, z, 0.009, 0.57, 'x')
    for (let j = 0; j < 35; j++)
      line(rack, steel, [j * 0.015 - 0.255, y + 0.002, 0.007], [j * 0.015 - 0.255, y + 0.002, 0.195], 0.0022, 6)
    for (let i of [-1, 1]) cyl(rack, nick, i * 0.278, y, 0.1, 0.007, 0.192, 'z')
  }
  for (let i = 0; i < 4; i++) {
    const m = mat([0x328272, 0xcdb2a2, 0xe0dacb, 0x49633b][i], 0.22),
      x = -0.072 + 0.082 * i,
      h = [0.176, 0.116, 0.139, 0.099][i]
    loft(
      rack,
      m,
      x,
      0.12,
      [
        [0.95, 0.031],
        [0.956, 0.035],
        [0.953 + h * 0.79, 0.033],
        [0.953 + h * 0.9, 0.029],
        [0.953 + h, 0.014],
        [0.96 + h, 0.014],
      ],
      28,
    )
    cyl(rack, i === 2 ? ivory : dark, x, 0.965 + h, 0.12, 0.016, 0.022)
    cyl(rack, i % 2 ? red : enamel, x, 0.992, 0.12, 0.0355, 0.036)
    for (let j = 0; j < 3; j++)
      box(rack, i % 2 ? enamel : dark, x, 0.985 + j * 0.006, 0.155, 0.032, 0.003, 0.001)
    if (i === 2) {
      cyl(rack, satin, x, 1.0 + h, 0.12, 0.006, 0.05)
      box(rack, ivory, x + 0.02, 1.025 + h, 0.12, 0.061, 0.01, 0.014, 0.004)
    }
  }
  box(rack, trim, -0.151, 1.239, 0.1, 0.16, 0.016, 0.112, 0.006)
  box(rack, enamel, -0.151, 1.255, 0.1, 0.102, 0.025, 0.062, 0.012)
  // Tissue dispenser on the left wall.
  const tissue = group(root, 4.12, 1.036, 5.326)
  box(tissue, trim, 0, 0, 0.062, 0.192, 0.25, 0.13, 0.026)
  box(tissue, enamel, 0, 0.014, 0.106, 0.195, 0.227, 0.067, 0.022)
  box(tissue, dark, 0, -0.094, 0.136, 0.135, 0.009, 0.005, 0.004)
  box(tissue, paint, 0, -0.151, 0.155, 0.104, 0.111, 0.002).rotation.x = -0.3
  pack(tissue)
  const heater = group(root, 3.98, 1.985, 6.602, PI)
  const hot = add(heater, 'heater', '熱水器', 4, 'wet', 'heater', false, true)
  box(heater, trim, 0, 0.039, -0.168, 0.403, 0.601, 0.038, 0.012)
  box(heater, enamel, 0, 0.024, 0, 0.429, 0.683, 0.338, 0.021)
  box(heater, trim, 0, -0.312, 0.002, 0.417, 0.02, 0.332, 0.007)
  box(heater, ivory, 0, -0.327, 0.002, 0.417, 0.013, 0.332, 0.005)
  box(heater, ivory, 0.211, -0.019, 0, 0.009, 0.543, 0.306, 0.004)
  const dial = group(heater, 0.222, 0.002, 0.002, P)
  const dialPrint = canvas(256, 256, (p, w, h) => {
    p.fillStyle = '#eae5d4'
    p.beginPath()
    p.arc(128, 128, 128, 0, TAU)
    p.fill()
    p.fillStyle = '#44453f'
    p.beginPath()
    p.moveTo(128, 23)
    p.lineTo(174, 82)
    p.lineTo(82, 82)
    p.fill()
    p.strokeStyle = '#72756d'
    p.lineWidth = 2
    p.beginPath()
    p.arc(128, 128, 110, 0, TAU)
    p.stroke()
    for (let i = 0; i <= 36; i++) {
      const r = i % 3 === 0 ? 86 : 92,
        t = 0.86 * PI + (i / 36) * 1.28 * PI
      p.strokeStyle = i > 28 ? '#9b5547' : '#575d5b'
      p.beginPath()
      p.moveTo(128 + Math.cos(t) * r, 128 + Math.sin(t) * r)
      p.lineTo(128 + Math.cos(t) * 103, 128 + Math.sin(t) * 103)
      p.stroke()
    }
  })
  detail(dial, 0, 0, 0.004, 0.217, 0.217, 0, dialPrint)
  cyl(dial, trim, 0, -0.021, 0.011, 0.061, 0.018, 'z')
  cyl(dial, paint, 0, -0.021, 0.028, 0.055, 0.028, 'z', 0.05, 56)
  const pointer = group(dial, 0, -0.021, 0.045)
  box(pointer, ivory, 0, 0, 0, 0.098, 0.023, 0.021, 0.008)
  box(pointer, dark, 0.036, 0, 0.011, 0.012, 0.003, 0.001)
  const lamp = led()
  cyl(dial, lamp, 0, 0.057, 0.006, 0.006, 0.007, 'z')
  const info = canvas(256, 300, (p, w, h) => {
    p.fillStyle = '#eee8d7'
    p.fillRect(0, 0, w, h)
    p.fillStyle = '#ad5e40'
    p.fillRect(0, 0, w, 53)
    p.fillStyle = 'white'
    p.font = 'bold 24px sans-serif'
    p.fillText('HOT WATER', 13, 34)
    p.fillStyle = '#635c52'
    p.font = '14px sans-serif'
    p.fillText('STORAGE WATER HEATER', 12, 86)
    for (let i = 0; i < 13; i++) p.fillRect(12, 101 + i * 13, 144 + 79 * rand(), i % 3 === 0 ? 6 : 3)
  })
  detail(heater, 0.216, 0.248, 0.009, 0.082, 0.095, P, info)
  for (let i of [-1, 1])
    for (let j of [-1, 1]) {
      screw(heater, 0.215, i * 0.222, 0.126 * j, 'x', 0.0042)
      screw(heater, 0.176 * i, -0.334, 0.114 * j, 'y', 0.004)
    }
  for (let j = 0; j < 10; j++) box(heater, dark, -0.107 + j * 0.022, -0.334, -0.086, 0.014, 0.001, 0.042)
  anim.push(() => {
    const on = live(hot) && feedsOn.water
    pointer.rotation.z = on ? -0.42 : 0.04
    lamp.color.set(on ? 0xff4920 : 0x372622)
  })
  for (let s of [-1, 1]) {
    cyl(heater, chrome, s * 0.086, -0.55, 0, 0.012, 0.466)
    for (let y of [-0.36, -0.392, -0.697, -0.738]) {
      hex(heater, s * 0.086, y, 0, 0.021, 0.025, 'y', y < -0.65 ? nick : brass)
      ring(heater, steel, s * 0.086, y + 0.012, 0, 0.019, 0.002)
    }
    cyl(heater, s > 0 ? red : blue, s * 0.086, -0.345, 0, 0.023, 0.005)
    cyl(heater, steel, s * 0.086, -0.767, 0.011, 0.023, 0.054, 'z')
    cyl(heater, chrome, s * 0.086, -0.767, 0.035, 0.027, 0.035, 'z')
  }
  cyl(heater, silver, 0, -0.767, 0.039, 0.025, 0.231, 'x')
  cyl(heater, nick, 0.086, -0.767, 0.081, 0.032, 0.06, 'z')
  cyl(heater, chrome, 0.086, -0.767, 0.121, 0.034, 0.041, 'z')
  ring(heater, dark, 0.086, -0.767, 0.133, 0.033, 0.0018, 'z')
  pipe(
    heater,
    silver,
    [
      [0.084, -0.74, 0.133],
      [0.12, -0.743, 0.159],
      [0.15, -0.796, 0.16],
      [0.178, -0.874, 0.148],
    ],
    0.008,
    true,
  )
  cyl(heater, steel, 0.015, -0.826, 0.039, 0.014, 0.095)
  hex(heater, 0.015, -0.814, 0.039, 0.024, 0.024)
  loft(
    heater,
    nick,
    0.015,
    0.039,
    [
      [-0.952, 0.019],
      [-0.95, 0.035],
      [-0.942, 0.04],
      [-0.851, 0.04],
      [-0.84, 0.026],
      [-0.83, 0.018],
    ],
    32,
  )
  for (let y of [-0.935, -0.87, -0.859]) ring(heater, silver, 0.015, y, 0.039, 0.04, 0.0016)
  wire('heater', 3.98, 2, 6.65, 'wet')
  water('heater', 4.066, 1.65, 6.6)
  route(
    'hot',
    'heater',
    [
      [3.89, 1.66, 6.6],
      [3.89, 1.218, 6.6],
      [3.964, 1.218, 6.56],
    ],
    true,
  )
  const sh = group(root, 2.98, 0, 6.704, PI)
  const shower = add(sh, 'shower', '花灑', 4, 'water', 'tap', 0, true)
  cyl(sh, nick, 0, 1.49, 0, 0.012, 1.25)
  for (let y of [0.93, 2.06]) {
    cyl(sh, chrome, 0, y, -0.08, 0.031, 0.021, 'z')
    cyl(sh, silver, 0, y, -0.039, 0.014, 0.083, 'z')
    cyl(sh, nick, 0, y, 0, 0.02, 0.048)
    ring(sh, dark, 0, y + 0.024, 0, 0.016, 0.002)
  }
  for (let y of [1.18, 1.2, 1.86, 1.88, 1.9]) ring(sh, silver, 0, y, 0, 0.013, 0.001)
  const hoseCoords = [
    [0, 1.74, 0.07],
    [0.016, 1.42, 0.138],
    [-0.149, 0.528, 0.241],
    [-0.276, 0.496, 0.242],
    [-0.336, 0.704, 0.166],
    [-0.409, 0.975, 0.072],
    [-0.757, 1.069, 0.089],
    [-0.894, 1.061, 0.14],
  ]
  const hose = new T.CatmullRomCurve3(hoseCoords.map((v) => new T.Vector3(...v)))
  mesh(sh, new T.TubeGeometry(hose, 120, 0.009, 12, false), steel, 0, 0, 0)
  const ribs = new T.InstancedMesh(new T.TorusGeometry(0.009, 0.00076, 4, 10), nick, 205)
  const obj = new T.Object3D()
  for (let i = 0; i < ribs.count; i++) {
    obj.position.copy(hose.getPointAt(i / ribs.count))
    obj.quaternion.setFromUnitVectors(new T.Vector3(0, 0, 1), hose.getTangentAt(i / ribs.count))
    obj.updateMatrix()
    ribs.setMatrixAt(i, obj.matrix)
  }
  ribs.castShadow = false
  sh.add(ribs)
  cyl(sh, steel, 0, 1.79, 0.01, 0.027, 0.092)
  cyl(sh, dark, 0, 1.79, 0.043, 0.017, 0.075, 'z')
  line(sh, chrome, [0, 1.71, 0.069], [0, 1.985, 0.21], 0.018, 28)
  cyl(sh, chrome, 0, 1.984, 0.21, 0.06, 0.036, 'y', 0.027, 40)
  cyl(sh, graphite, 0, 1.965, 0.21, 0.054, 0.007)
  for (let r of [0.013, 0.023, 0.037, 0.048]) {
    ring(sh, nick, 0, 1.959, 0.21, r, 0.0008)
    for (let j = 0; j < 12; j++)
      cyl(
        sh,
        trim,
        r * Math.cos((TAU * j) / 12),
        1.959,
        0.21 + r * Math.sin((TAU * j) / 12),
        0.0014,
        0.004,
        'y',
        0.0016,
        6,
      )
  }
  stream(shower, sh, 0, 1.954, 0.21, 1.95, true)
  water('shower', 3.964, 1.218, 6.56)
  route(
    'hot',
    'shower',
    [
      [3.89, 1.66, 6.6],
      [3.89, 1.218, 6.6],
      [3.964, 1.218, 6.56],
      [3.964, 1.061, 6.56],
      ...hoseCoords
        .slice()
        .reverse()
        .map(([x, y, z]) => [2.98 - x, y, 6.704 - z]),
      [2.98, 1.965, 6.494],
    ],
    true,
  )
  const grate = group(root, 3.76, 0.004, 5.945)
  box(grate, nick, 0, 0, 0, 0.184, 0.009, 0.184, 0.005)
  box(grate, deep, 0, 0.005, 0, 0.154, 0.002, 0.154)
  for (let j = 0; j < 13; j++) box(grate, satin, 0.012 * j - 0.072, 0.009, 0, 0.006, 0.006, 0.155, 0.0015)
  for (let z of [-0.05, 0, 0.05]) box(grate, nick, 0, 0.01, z, 0.157, 0.005, 0.004)
  for (let z of [-0.081, 0.081]) screw(grate, 0, 0.005, z, 'y')
  pack(grate)
  drain('shower', 3.76, 0.01, 5.945)
  // Small rectangular bathing stool and narrow textured cleaning pad at the
  // right-hand floor edge, as seen in 04. The bath has a clear centre aisle.
  block(3.455, 6.491, 0.26, 0.19)
  const stool = group(root, 3.455, 0, 6.491, 0.047)
  box(stool, enamel, 0, 0.136, 0, 0.262, 0.016, 0.193, 0.007)
  for (let s of [-1, 1]) {
    box(stool, enamel, s * 0.118, 0.107, 0, 0.013, 0.053, 0.184, 0.006)
    box(stool, enamel, 0, 0.107, s * 0.084, 0.244, 0.053, 0.014, 0.006)
    for (let t of [-1, 1]) {
      let leg = box(stool, enamel, s * 0.114, 0.064, t * 0.08, 0.032, 0.128, 0.034, 0.007)
      leg.rotation.z = 0.069 * s
    }
  }
  for (let n = -7; n <= 7; n++) box(stool, trim, n * 0.014, 0.145, 0, 0.002, 0.002, 0.159)
  const pad = box(stool, trim, 0.085, 0.195, 0.264, 0.168, 0.39, 0.015, 0.007)
  pad.rotation.x = 0.116
  for (let n = -4; n <= 4; n++) {
    const rib = box(stool, satin, 0.085 + n * 0.016, 0.195, 0.255, 0.007, 0.377, 0.004)
    rib.rotation.x = 0.116
  }
  pack(stool)
  const rail = group(root, 4.233, 1.049, 6.71)
  cyl(rail, ivory, 0, 0, 0, 0.014, 0.535, 'x')
  for (let x of [-0.243, 0.243]) {
    cyl(rail, enamel, x, 0, 0.037, 0.022, 0.097, 'z')
    cyl(rail, trim, x, 0, 0.076, 0.031, 0.012, 'z')
  }
  for (let i = 0; i < 16; i++) ring(rail, nick, i * 0.026 - 0.2, 0, 0, 0.019, 0.0024, 'x', 18)
  pack(rail)
  const hook = group(root, 3.402, 1.759, 6.789, PI)
  box(hook, chrome, 0, 0, 0, 0.061, 0.079, 0.012, 0.004)
  screw(hook, 0, 0.028, 0.007)
  pipe(
    hook,
    silver,
    [
      [0, 0.01, 0.004],
      [0, -0.03, 0.034],
      [0, -0.017, 0.05],
    ],
    0.007,
    true,
  )
  pack(hook)

  // Rear galley. The continuous quartz slab is a single perforated solid with
  // rounded sink cutout. The carcass is open behind the recessed steel bowl.
  const kg = group(root)
  const stoneMap = canvas(512, 512, (p, w, h) => {
    p.fillStyle = '#c5c3b8'
    p.fillRect(0, 0, w, h)
    for (let j = 0; j < 21000; j++) {
      p.fillStyle = rand() > 0.42 ? 'rgba(69,69,67,.18)' : 'rgba(255,255,255,.35)'
      const s = rand() ** 3 * 1.65 + 0.31
      p.fillRect(rand() * w, rand() * h, s, s * 0.76)
    }
  })
  stoneMap.wrapS = stoneMap.wrapT = T.RepeatWrapping
  const stone = mat(0xffffff, 0.31, 0, { map: stoneMap, bumpMap: stoneMap, bumpScale: 0.00028 })
  const woodEdge = mat(0x44554f, 0.5),
    lacquer = mat(0x829288, 0.43),
    gold = mat(0xb08b55, 0.29, 0.81)
  box(kg, woodEdge, 1.688, 0.049, 6.562, 1.307, 0.098, 0.424, 0.006)
  box(kg, jade, 1.69, 0.104, 6.527, 1.35, 0.029, 0.515, 0.004)
  box(kg, woodEdge, 1.69, 0.46, 6.78, 1.345, 0.737, 0.023)
  for (let x of [1.026, 1.411, 1.773, 2.358]) box(kg, jade, x, 0.455, 6.537, 0.025, 0.715, 0.52, 0.003)
  box(kg, jade, 1.69, 0.791, 6.293, 1.365, 0.046, 0.03, 0.004)
  box(kg, woodEdge, 1.69, 0.456, 6.28, 1.342, 0.68, 0.015)
  function cabinet(x, y, w, h) {
    box(kg, jade, x, y, 6.263, w, h, 0.023, 0.004)
    // Rail, stile and narrow bolection reveal around recessed centre panel.
    for (let side of [-1, 1]) {
      box(kg, lacquer, x + side * (w - 0.032) * 0.5, y, 6.246, 0.032, h, 0.014, 0.003)
      box(kg, lacquer, x, y + side * (h - 0.035) * 0.5, 6.246, w - 0.06, 0.035, 0.014, 0.003)
      box(kg, jade, x + side * (w - 0.067) * 0.5, y, 6.246, 0.006, h - 0.071, 0.004, 0.002)
      box(kg, jade, x, y + side * (h - 0.073) * 0.5, 6.246, w - 0.066, 0.006, 0.004, 0.002)
    }
    const hy = y + h / 2 - 0.056
    for (let side of [-1, 1]) {
      cyl(kg, gold, x + side * 0.058, hy, 6.231, 0.008, 0.041, 'z')
      cyl(kg, brass, x + side * 0.058, hy, 6.248, 0.012, 0.006, 'z')
      cyl(kg, brass, x + side * 0.071, hy, 6.212, 0.009, 0.005, 'x')
    }
    cyl(kg, gold, x, hy, 6.212, 0.007, 0.152, 'x')
  }
  cabinet(1.215, 0.466, 0.365, 0.692)
  cabinet(1.592, 0.701, 0.375, 0.221)
  cabinet(1.592, 0.354, 0.375, 0.458)
  cabinet(1.933, 0.466, 0.29, 0.692)
  cabinet(2.223, 0.466, 0.281, 0.692)
  function contour(path, cx, cy, w, h, r) {
    let x = cx - w / 2,
      y = cy - h / 2
    path.moveTo(x + r, y)
    path.lineTo(x + w - r, y)
    path.quadraticCurveTo(x + w, y, x + w, y + r)
    path.lineTo(x + w, y + h - r)
    path.quadraticCurveTo(x + w, y + h, x + w - r, y + h)
    path.lineTo(x + r, y + h)
    path.quadraticCurveTo(x, y + h, x, y + h - r)
    path.lineTo(x, y + r)
    path.quadraticCurveTo(x, y, x + r, y)
    return path
  }
  const slab = contour(new T.Shape(), 1.69, 6.513, 1.343, 0.551, 0.012)
  slab.holes.push(contour(new T.Path(), 2.066, 6.484, 0.436, 0.376, 0.049))
  const counter = mesh(
    kg,
    new T.ExtrudeGeometry(slab, {
      depth: 0.034,
      bevelSegments: 4,
      bevelSize: 0.004,
      bevelThickness: 0.004,
      curveSegments: 8,
    }),
    stone,
    0,
    0.85,
    0,
  )
  counter.rotation.x = P
  box(kg, stone, 1.69, 0.878, 6.777, 1.34, 0.054, 0.023, 0.005)
  box(kg, stone, 1.03, 0.878, 6.513, 0.024, 0.054, 0.539, 0.005)
  box(kg, stone, 2.35, 0.878, 6.513, 0.024, 0.054, 0.539, 0.005)
  loft(
    kg,
    nick,
    2.066,
    6.484,
    [
      [0.67, 0.001],
      [0.674, 0.085, 0.082, 0, 2.3],
      [0.679, 0.164, 0.134, 0, 5.3],
      [0.682, 0.177, 0.146, 0, 6.4],
      [0.688, 0.186, 0.158, 0, 7.3],
      [0.711, 0.192, 0.163, 0, 7.4],
      [0.842, 0.201, 0.172, 0, 7.6],
      [0.851, 0.207, 0.178, 0, 7.8],
      [0.857, 0.216, 0.187, 0, 8.2],
      [0.857, 0.234, 0.204, 0, 8.9],
      [0.854, 0.237, 0.207, 0, 9],
      [0.848, 0.237, 0.207, 0, 9],
      [0.848, 0.218, 0.187, 0, 8.2],
    ].reverse(),
    88,
  )
  strainer(kg, 2.066, 0.674, 6.484, 0.044)
  tap(3, 2.066, 0.854, 6.731, PI, 0.286)
  // Side-mounted sink drain overflow.
  box(kg, dark, 2.066, 0.805, 6.653, 0.058, 0.013, 0.005, 0.002)
  for (let x of [-0.025, 0, 0.025]) box(kg, steel, 2.066 + x, 0.805, 6.65, 0.002, 0.012, 0.003)
  block(1.69, 6.52, 1.349, 0.578)
  const hob = group(kg, 1.517, 0.855, 6.488)
  const stove = add(hob, 'stove', '電磁爐', 3, 'wet')
  const hobglass = mat(0x111817, 0.12, 0.16)
  box(hob, rubber, 0, 0.009, 0, 0.39, 0.018, 0.41, 0.006)
  box(hob, satin, 0, 0.032, 0, 0.407, 0.045, 0.426, 0.011)
  box(hob, hobglass, 0, 0.056, 0, 0.415, 0.011, 0.434, 0.005)
  for (let j = 0; j < 33; j++) box(hob, dark, j * 0.011 - 0.176, 0.031, -0.213, 0.005, 0.018, 0.003, 0.001)
  for (let r of [0.038, 0.112, 0.142, 0.145]) ring(hob, steel, 0, 0.0619, 0.03, r, 0.00068, 'y', 84)
  for (let j = 0; j < 24; j++) {
    const x = Math.sin((j * PI) / 12),
      z = Math.cos((j * PI) / 12)
    line(hob, nick, [x * 0.131, 0.062, 0.03 + z * 0.131], [x * 0.137, 0.062, 0.03 + z * 0.137], 0.0007, 6)
  }
  const coil = led()
  ring(hob, coil, 0, 0.062, 0.03, 0.126, 0.0017, 'y', 96)
  const display = led()
  for (let j = 0; j < 4; j++) {
    let x = 0.116 - j * 0.041
    ring(hob, trim, x, 0.062, -0.162, 0.014, 0.0009)
    box(hob, ivory, x, 0.062, -0.162, 0.013, 0.001, 0.002)
    if (j % 2) box(hob, ivory, x, 0.062, -0.162, 0.002, 0.001, 0.013)
  }
  box(hob, dark, -0.095, 0.062, -0.162, 0.076, 0.001, 0.032)
  for (let i = 0; i < 3; i++) {
    const x = -0.114 + i * 0.019
    for (let z of [-0.171, -0.153]) box(hob, display, x, 0.063, z, 0.012, 0.0008, 0.0018)
    for (let delta of [-0.006, 0.006]) box(hob, display, x + delta, 0.063, -0.162, 0.0018, 0.0008, 0.018)
  }
  anim.push(() => {
    coil.color.set(live(stove) ? 0xf95627 : 0x505958)
    display.color.set(live(stove) ? 0xf56a41 : 0x252b2c)
  })
  pack(hob)
  wire('stove', 1.517, 0.891, 6.49, 'wet')
  const hood = group(kg, 1.418, 1.689, 6.567, PI)
  const exhaust = add(hood, 'hood', '抽油煙機', 3, 'wet')
  box(hood, satin, 0, 0.072, -0.008, 0.536, 0.146, 0.394, 0.034)
  box(hood, nick, 0, 0.0, 0, 0.593, 0.106, 0.437, 0.016)
  box(hood, steel, 0, -0.036, 0.002, 0.607, 0.062, 0.45, 0.012)
  box(hood, graphite, 0, 0.001, 0.219, 0.562, 0.057, 0.009, 0.004)
  box(hood, chrome, 0, 0.495, -0.103, 0.271, 0.783, 0.209, 0.013)
  box(hood, steel, 0, 0.873, -0.103, 0.276, 0.453, 0.214, 0.011)
  for (let i = 0; i < 7; i++) box(hood, dark, 0, 0.88 + i * 0.017, 0.005, 0.168, 0.008, 0.004, 0.002)
  for (let x of [-0.139, 0.139]) {
    box(hood, nick, x, -0.067, -0.036, 0.265, 0.016, 0.321, 0.007)
    box(hood, dark, x, -0.076, -0.036, 0.246, 0.005, 0.299)
    for (let i = 0; i < 28; i++) box(hood, steel, x - 0.115 + i * 0.0085, -0.079, -0.036, 0.005, 0.004, 0.294)
    for (let i = -3; i <= 3; i++) box(hood, satin, x, -0.081, -0.036 + i * 0.043, 0.238, 0.002, 0.003)
    box(hood, steel, x, -0.082, 0.094, 0.06, 0.008, 0.027, 0.003)
  }
  for (let i = 0; i < 5; i++) {
    const x = 0.133 + i * 0.026
    cyl(hood, steel, x, 0.002, 0.224, 0.009, 0.008, 'z')
    ring(hood, trim, x, 0.002, 0.228, 0.009, 0.001, 'z')
  }
  const hoodLight = led(),
    indicator = led()
  for (let x of [-0.195, 0.195]) {
    cyl(hood, nick, x, -0.066, 0.16, 0.032, 0.011)
    cyl(hood, hoodLight, x, -0.072, 0.16, 0.026, 0.005)
  }
  cyl(hood, indicator, 0.105, 0.002, 0.225, 0.004, 0.006, 'z')
  anim.push(() => {
    indicator.color.set(live(exhaust) ? 0xaaffb1 : 0x394238)
    hoodLight.color.set(live(exhaust) ? 0xfff8df : 0x9b9d8c)
  })
  pack(hood)
  wire('hood', 1.418, 1.66, 6.73, 'wet')
  const socket = plate(3, 1.149, 6.79, 1.16, PI, 'plug', '廚房插座')
  const plug = group(root, 1.149, 1.16, 6.774, PI),
    pd = add(plug, 'kplug', '水煲插頭', 3, null, 'pin', true)
  box(plug, trim, 0, 0, 0.005, 0.051, 0.051, 0.011, 0.005)
  box(plug, paint, 0, 0.001, 0.021, 0.053, 0.054, 0.032, 0.0095)
  box(plug, enamel, 0, -0.022, 0.02, 0.026, 0.017, 0.029, 0.006)
  for (let [x, y] of [
    [0, 0.012],
    [-0.014, -0.012],
    [0.014, -0.012],
  ])
    box(plug, brass, x, y, -0.009, x ? 0.007 : 0.004, x ? 0.004 : 0.009, x ? 0.018 : 0.022, 0.0007)
  for (let j = 0; j < 4; j++) cyl(plug, ivory, 0, -0.03 - j * 0.003, 0.022, 0.007, 0.002)
  screw(plug, 0, 0.001, 0.037)
  pack(plug)
  const pot = group(kg, 1.193, 0.855, 6.442, PI + 0.61)
  const kettle = add(pot, 'kettle', '電水煲', 3, 'socket', 'toggle')
  pd.source = socket
  kettle.source = pd
  route(
    'power',
    'kettle',
    [
      [1.149, 1.16, 6.79],
      [1.149, 1.12, 6.752],
      [1.125, 0.97, 6.674],
      [1.108, 0.869, 6.62],
      [1.116, 0.864, 6.563],
      [1.195, 0.866, 6.529],
      [1.193, 0.875, 6.442],
    ],
    true,
  )
  loft(
    pot,
    rubber,
    0,
    0,
    [
      [0, 0.094],
      [0.005, 0.101],
      [0.022, 0.101],
      [0.027, 0.098],
      [0.029, 0.087],
      [0.029, 0.001],
    ],
    56,
  )
  loft(
    pot,
    nick,
    0,
    0,
    [
      [0.029, 0.083],
      [0.034, 0.091],
      [0.047, 0.096],
      [0.081, 0.097],
      [0.175, 0.093],
      [0.214, 0.086],
      [0.224, 0.081],
      [0.226, 0.078],
      [0.224, 0.073],
      [0.211, 0.072],
    ],
    64,
  )
  for (let [y, r] of [
    [0.038, 0.094],
    [0.047, 0.096],
    [0.204, 0.088],
    [0.219, 0.084],
  ])
    ring(pot, silver, 0, y, 0, r, 0.0011)
  loft(
    pot,
    char,
    0,
    0,
    [
      [0.212, 0.078],
      [0.223, 0.086],
      [0.23, 0.085],
      [0.233, 0.082],
      [0.233, 0.075],
      [0.236, 0.073],
      [0.241, 0.058],
      [0.243, 0.001],
    ],
    60,
  )
  cyl(pot, steel, 0, 0.246, 0, 0.021, 0.008)
  oval(pot, rubber, 0, 0.251, 0, 0.019, 0.006, 0.019)
  // Tapered spout slants to one side. A dark recessed opening avoids a solid cap.
  const spout = group(pot, 0, 0.171, 0.073)
  spout.rotation.x = 0.53
  loft(
    spout,
    nick,
    0,
    0,
    [
      [0, 0.039, 0.036],
      [0.012, 0.042, 0.034],
      [0.045, 0.034, 0.024],
      [0.069, 0.031, 0.022],
      [0.072, 0.029, 0.021],
      [0.071, 0.027, 0.019],
      [0.048, 0.026, 0.017],
    ],
    40,
  )
  oval(spout, dark, 0, 0.059, 0, 0.028, 0.002, 0.019)
  const handlePath = new T.CatmullRomCurve3(
    [
      [0, 0.207, -0.068],
      [0, 0.209, -0.119],
      [0, 0.192, -0.144],
      [0, 0.129, -0.155],
      [0, 0.063, -0.141],
      [0, 0.05, -0.078],
    ].map((p) => new T.Vector3(...p)),
  )
  mesh(pot, new T.TubeGeometry(handlePath, 40, 0.016, 14, false), char, 0, 0, 0)
  box(pot, graphite, 0, 0.219, -0.091, 0.041, 0.016, 0.061, 0.007)
  const gauge = group(pot, -0.061, 0.127, 0.068, -0.73)
  box(gauge, dark, 0, 0, 0.003, 0.024, 0.121, 0.011, 0.005)
  box(gauge, mat(0x57828b, 0.18, 0.22), 0, 0, 0.009, 0.016, 0.111, 0.004, 0.002)
  for (let i = 0; i < 6; i++) box(gauge, paint, -0.0035, i * 0.019 - 0.048, 0.011, 0.006, 0.001, 0.001)
  pack(gauge)
  const heat = led()
  box(pot, heat, 0, 0.021, 0.1, 0.042, 0.004, 0.003)
  pack(pot)
  const flex = group(kg)
  for (let i = 0; i < 2; i++) {
    const f = group(flex)
    pipe(
      f,
      rubber,
      [
        [1.149, 1.12 - i * 0.08, 6.752 - i * 0.092],
        [1.125, 0.97, 6.674],
        [1.108, 0.869, 6.62],
        [1.116, 0.864, 6.563],
        [1.195, 0.866, 6.529],
      ],
      0.0043,
      true,
    )
  }
  anim.push(() => {
    plug.position.set(1.149, pd.on ? 1.16 : 1.08, pd.on ? 6.774 : 6.682)
    flex.children[0].visible = pd.on
    flex.children[1].visible = !pd.on
    heat.color.set(live(kettle) ? 0xff661c : 0x512c23)
  })
  const valve = group(root, 2.26, 0.55, 6.725)
  valve.userData.panel = 'feeds'
  cyl(valve, brass, 0, 0, 0, 0.019, 0.511)
  for (let y of [-0.066, 0.064]) hex(valve, 0, y, 0, 0.026, 0.024, 'y', brass)
  cyl(valve, nick, 0, 0, -0.04, 0.012, 0.088, 'z')
  ring(valve, red, 0, 0, -0.09, 0.046, 0.006, 'z')
  for (let i = 0; i < 5; i++) {
    const t = (TAU * i) / 5
    line(valve, red, [0, 0, -0.086], [Math.cos(t) * 0.046, Math.sin(t) * 0.046, -0.09], 0.0038)
  }
  hex(valve, 0, 0, -0.092, 0.011, 0.008, 'z', brass)
  pack(valve)
  // Avoid thousands of individual draws while keeping each selected device a
  // separate object tree for picking, animation, and circuit-dependent state.
  for (let g of [rack, kg, lav, sh, heater, wc]) pack(g)
  return {
    age,
    rack,
    kg,
    lav,
    sh,
    heater,
    wc,
    tissue,
    rail,
    hook,
    stool,
    grate,
    valve,
    flex,
    stream,
    bathCeil,
    tileGroup,
    tileFinish,
    grout,
  }
}
