import { timeline } from './timeline.js'
import { createSound } from './sound.js'
import { engraving, definitions } from './engravings.js'
import * as T from 'three'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js'
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js'
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js'
import { FXAAShader } from 'three/addons/shaders/FXAAShader.js'
import { N8AOPass } from 'n8ao'
import {
  Box,
  Map,
  Footprints,
  Orbit,
  Sun,
  Moon,
  Volume2,
  VolumeX,
  Settings2,
  Maximize,
  EyeOff,
  Info,
  Layers,
  Ruler,
  PlugZap,
  DoorOpen,
  Images,
  Scissors,
  Mouse,
  Plus,
  Minus,
  Scan,
  X,
  ArrowRight,
  MapPin,
  RotateCcw,
  Lightbulb,
  ChevronRight,
  LocateFixed,
} from 'lucide'
import { apartment, rooms, W, D, H, PI, feeds, pipeTypes } from './model.js'
import pic1 from '../01.webp'
import pic2 from '../02.webp'
import pic3 from '../03.webp'
import pic4 from '../04.webp'
const pics = [pic1, pic2, pic3, pic4]
const icons = {
  Box,
  Map,
  Footprints,
  Orbit,
  Sun,
  Moon,
  Volume2,
  VolumeX,
  Settings2,
  Maximize,
  EyeOff,
  Info,
  Layers,
  Ruler,
  PlugZap,
  DoorOpen,
  Images,
  Scissors,
  Mouse,
  Plus,
  Minus,
  Scan,
  X,
  ArrowRight,
  MapPin,
  RotateCcw,
  Lightbulb,
  ChevronRight,
  LocateFixed,
}
const $ = (s) => document.querySelector(s),
  $$ = (s) => [...document.querySelectorAll(s)]
function svg([tag, attrs, children = []]) {
  return (
    '<' +
    tag +
    ' ' +
    Object.entries(attrs)
      .map(([k, v]) => k + '="' + v + '"')
      .join(' ') +
    '>' +
    children.map(svg).join('') +
    '</' +
    tag +
    '>'
  )
}
const icon = (k) => svg(icons[k])
const btn = (a, i, t = '', title = t, cls = '') =>
  `<button data-a="${a}" class="${cls}" title="${title}" aria-label="${title || t}">${engraving(a) || (i ? icon(i) : '')}${t ? '<span>' + t + '</span>' : ''}</button>`
const buttons = (s, l) => ($(s).innerHTML = l.map((a) => btn(...a)).join(''))
let notice
function toast(str) {
  $('#toast').textContent = str
  $('#toast').classList.add('show')
  clearTimeout(notice)
  notice = setTimeout(() => $('#toast').classList.remove('show'), 2300)
}
function init() {
  document.body.insertAdjacentHTML('afterbegin', definitions)
  const c = $('#view'),
    scene = new T.Scene(),
    V = T.Vector3,
    ray = new T.Raycaster()
  if (
    !c.getContext('webgl2', {
      antialias: true,
      alpha: false,
      powerPreference: 'high-performance',
    })
  ) {
    $('#loading').innerHTML =
      '<div>未能啟用 WebGL 2</div><small>請使用支援硬件加速的瀏覽器。下圖為推算平面。</small><svg viewBox="0 0 5 7" width="260">' +
      rooms
        .map(
          ([n, a, b, d, e]) =>
            `<rect x="${a}" y="${d}" width="${b - a}" height="${e - d}" fill="#faf9f0" stroke="#35473b" stroke-width=".05"/><text x="${(a + b) / 2}" y="${(d + e) / 2}" font-size=".23" text-anchor="middle">${n}</text>`,
        )
        .join('') +
      '</svg>'
    return
  }
  const renderer = new T.WebGLRenderer({
    canvas: c,
    context: c.getContext('webgl2'),
    antialias: true,
  })
  renderer.toneMapping = T.ACESFilmicToneMapping
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = T.PCFSoftShadowMap
  const pmrem = new T.PMREMGenerator(renderer),
    env = new RoomEnvironment()
  scene.environment = pmrem.fromScene(env, 0.04).texture
  env.dispose()
  pmrem.dispose()
  const model = apartment(scene),
    { components, links, feedsOn, live } = model,
    device = (id) => components.find((d) => d.id === id)
  let triangles = 0
  model.root.traverse((o) => {
    if (o.isMesh)
      triangles +=
        ((o.geometry.index?.count || o.geometry.attributes.position.count) / 3) *
        (o.isInstancedMesh ? o.count : 1)
  })
  const ortho = new T.OrthographicCamera(-5, 5, 5, -5, 0.1, 110),
    persp = new T.PerspectiveCamera(68, 1, 0.025, 95)
  let cam = ortho,
    iw = innerWidth,
    ih = innerHeight,
    scale = 1
  const composer = new EffectComposer(renderer),
    ao = new N8AOPass(scene, cam, iw, ih),
    fx = new ShaderPass(FXAAShader)
  Object.assign(ao.configuration, {
    aoRadius: 0.53,
    intensity: 2.85,
    distanceFalloff: 0.72,
    aoSamples: 12,
    denoiseSamples: 6,
    halfRes: true,
    gammaCorrection: false,
  })
  composer.addPass(ao)
  composer.addPass(new OutputPass())
  composer.addPass(fx)
  const floor = new T.Mesh(
    new T.PlaneGeometry(120, 120),
    new T.ShaderMaterial({
      uniforms: { night: { value: 0 }, plan: { value: 0 } },
      vertexShader: `varying vec2 v;void main(){v=position.xy*vec2(1.,-1.);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `varying vec2 v;uniform float night,plan;
 void main(){vec2 edge=abs(v-vec2(-.07,.15))-vec2(2.56,3.51);float d=length(max(edge,0.));
 vec2 q=abs(fract(v*2.+.5)-.5)/fwidth(v*2.);
 float grid=(1.-min(min(q.x,q.y),1.))*smoothstep(10.,2.,length(v));
 float light=1.-.21*smoothstep(2.,10.,length(v));
 vec3 col=mix(vec3(1.66,1.52,1.29)*light,vec3(.048,.068,.079),night);
 col*=1.-(1.-.85*plan)*(.34*exp(-4.8*d)+.185*exp(-1.35*d))-.038*grid;
 gl_FragColor=vec4(col,1.);
 #include <colorspace_fragment>
 }`,
    }),
  )
  floor.rotation.x = -PI / 2
  floor.position.set(W / 2, -0.256, D / 2)
  scene.add(floor)
  const shade = new T.Mesh(
    new T.PlaneGeometry(40, 40),
    new T.ShadowMaterial({ opacity: 0.044, depthWrite: false }),
  )
  shade.receiveShadow = true
  shade.rotation.x = -PI / 2
  shade.position.set(W / 2, -0.255, D / 2)
  scene.add(shade)
  const s = {
    mode: 'iso',
    az: 2.19,
    el: PI / 4,
    night: false,
    systems: false,
    aged: true,
    building: true,
    preview: true,
    labels: true,
    level: 'auto',
    quality: 2,
    section: 'y',
    cut: 100,
    unit: 'm',
    eye: 1.56,
    room: 0,
    pic: 0,
    trace: '',
    showPerf: false,
  }
  let pan = new V(),
    zoom = 1,
    base = 10,
    yaw = 0,
    pitch = 0,
    drawer = '',
    measure = [],
    drag = null,
    joy = [0, 0],
    pinch = 0,
    overlay = 0,
    atRoom = 0,
    autoFrames = [],
    fps = 0,
    lastfps = 0,
    frames = 0,
    autoWait = 0,
    refresh = 0
  const touches = new globalThis.Map(),
    keys = new Set(),
    filters = new Set(Object.keys(pipeTypes))
  const inside = () => s.mode === 'walk' || s.mode === 'fly',
    plan = () => s.mode === 'plan'
  const plane = new T.Plane()
  const views = [
    [0.38, 1.27, 5.075, -0.323, -0.125, 0.066, 96.5],
    [1.73, 1.75, 0.32, 2.816, -0.342, 0.018, 98],
    [2.745, 1.55, 4.99, -0.612, -0.332, -0.034, 99.7],
    [2.42, 1.3, 5.91, -1.596, -0.155, 0.023, 88],
  ]
  const matching = () => drawer === 'photo' && inside()
  const leftMargin = () =>
    document.body.classList.contains('clean') || iw <= 700 || ih <= 570 ? 0 : $('#studio').offsetWidth
  const planKey = (focus) =>
    '<svg viewBox="-.16 -.16 5.28 7.13" class="keyPlan" aria-hidden="true">' +
    rooms
      .map(
        ([, a, b, c, d], j) =>
          '<rect x="' +
          a +
          '" y="' +
          c +
          '" width="' +
          (b - a) +
          '" height="' +
          (d - c) +
          '" fill="' +
          (focus === j ? '#946a47' : '#efe8d9') +
          '" stroke="#786149" stroke-width=".095"/>',
      )
      .join('') +
    '</svg>'
  function matchView() {
    const r = [0, 0, 2, 4][s.pic],
      [x, y, z, theta, phi] = views[s.pic]
    s.systems = false
    resetMode('walk', r)
    drawer = 'photo'
    s.night = false
    persp.position.set(x, y, z)
    yaw = theta
    pitch = phi
    for (let d of model.doors)
      if ([1, 2, 4, 5].includes(d.room)) {
        d.on = !(s.pic === 2 && d.room === 2)
        d.frac = +d.on
      }
  }
  function composePhoto() {
    const small = iw <= 700 && ih > 570,
      top = small ? 119 : ih < 570 ? 60 : 38,
      left = leftMargin() + (small ? 8 : 20),
      right = small ? 8 : $('#panel').offsetWidth + (ih < 570 ? 20 : 46),
      gap = small ? 7 : 19,
      space = iw - left - right,
      bot = small ? $('#panel').offsetHeight + 22 : top,
      height = Math.min((space - gap) / 1.5, ih - top - bot),
      w = 0.75 * height,
      y = top + (ih - top - bot - height) / 2,
      x = left + (space - gap - 2 * w) / 2
    for (const [i, el] of $$('#comparison>div').entries()) {
      Object.assign(el.style, {
        left: x + (w + gap) * i + 'px',
        top: y + 'px',
        width: w + 'px',
        height: height + 'px',
      })
      let img = el.querySelector('img')
      if (img.getAttribute('src') !== pics[s.pic]) img.src = pics[s.pic]
    }
    $('#modelFrame img').style.opacity = overlay / 100
    const mx = x + w + gap
    Object.assign(c.style, {
      left: mx + 'px',
      top: y + 'px',
      width: w + 'px',
      height: height + 'px',
    })
    fitTarget(w, height, true)
    return { mx, y, w, height }
  }
  let soundOn = true
  const foley = createSound({ components, live, feedsOn })
  const audio = () => foley.update(cam, inside())
  for (const event of ['pointerdown', 'pointerup', 'keydown', 'click']) {
    window.addEventListener(event, () => foley.unlock(), {
      capture: true,
      passive: true,
    })
  }
  const historyBar = timeline(
    svg,
    (value) => {
      model.renovation.update(value)
      if (s.trace === 'television' && !device(s.trace).installed) {
        s.trace = ''
        layer()
      }
      if (s.mode === 'walk' && !model.allowed(persp.position.x, persp.position.z)) {
        // A visitor may be standing on the footprint of a piece arriving in this frame.
        const [, a, b, c, d] = rooms[atRoom]
        for (let radius = 0.06; radius < 2.55; radius += 0.06) {
          for (let angle = 0; angle < 6.28; angle += 0.24) {
            const x = persp.position.x + Math.sin(angle) * radius,
              z = persp.position.z + Math.cos(angle) * radius
            if (x > a && x < b && z > c && z < d && model.allowed(x, z)) {
              persp.position.x = x
              persp.position.z = z
              return
            }
          }
        }
      }
    },
    position,
    (ri) => resetMode('walk', ri),
  )
  const names = {
    rooms: '房間導覽',
    control: '設備控制',
    feeds: '水電系統',
    section: '模型剖面',
    measure: '兩點量度',
    photo: '原相比對',
    settings: '顯示設定',
    about: '關於這個單位',
  }
  const levels = ['省電', '平衡', '高畫質', '極致']
  let targetKey = ''
  function fitTarget(w, h, detail) {
    const q = s.quality
    w = Math.round(w)
    h = Math.round(h)
    const key = [q, w, h, detail, devicePixelRatio].join('/')
    if (targetKey === key) return
    targetKey = key
    scale = Math.min(
      detail
        ? [1.25, 1.8, 2.6, 3.6][q]
        : Math.min(devicePixelRatio * [0.82, 1, 1.2, 1.72][q], [0.85, 1.15, 1.5, 2.1][q]),
      Math.sqrt(([1, 2.1, 3.7, 8.4][q] * 1e6) / (w * h)),
    )
    renderer.setPixelRatio(scale)
    renderer.setSize(w, h, false)
    composer.setPixelRatio(scale)
    composer.setSize(w, h)
    fx.material.uniforms.resolution.value.set(1 / c.width, 1 / c.height)
  }
  function quality(q) {
    s.quality = q
    if (matching()) composePhoto()
    else fitTarget(iw, ih, false)
    ao.configuration.aoSamples = [6, 8, 14, 24][q]
    ao.configuration.halfRes = q < 3
    const sh = model.sun.shadow,
      n = [512, 1024, 2048, 4096][q]
    if (sh.mapSize.x !== n) {
      sh.mapSize.set(n, n)
      sh.map?.dispose()
      sh.map = null
      sh.needsUpdate = true
    }
    autoFrames = []
    autoWait = performance.now() + 1700
  }
  function position() {
    const tall = ih > iw * 1.16,
      mobile = iw <= 700 || ih <= 570
    const margin = leftMargin()
    const right = drawer && (!mobile || ih <= 570) ? $('#panel').offsetWidth + 32 : 0
    const bottom =
      drawer && iw <= 700 && ih > 570
        ? $('#panel').offsetHeight
        : !drawer && !document.body.classList.contains('clean')
          ? $('#timeline').offsetHeight
          : 0
    let dx = (margin - right) / 2,
      dy = -bottom / 2 + (mobile && ih > 570 ? 20 : -10)
    const availW = iw - margin - right,
      availH = ih - bottom
    document.body.classList.toggle('compare', matching())
    if (!matching()) {
      Object.assign(c.style, { left: '', top: '', width: '', height: '' })
      fitTarget(iw, ih, false)
    }
    if (inside()) {
      cam = persp
      cam.clearViewOffset()
      cam.aspect = iw / ih
      cam.fov = (tall ? 85 : 67) / zoom
      cam.rotation.set(pitch, yaw, matching() ? views[s.pic][5] : 0, 'YXZ')
      if (matching()) {
        composePhoto()
        cam.fov = views[s.pic][6] / zoom
        cam.aspect = 0.75
      } else if (dx || dy) cam.setViewOffset(iw, ih, -dx, -dy, iw, ih)
    } else {
      cam = ortho
      let a = plan() ? 0 : s.az,
        b = plan() ? PI / 2 - 0.00001 : s.el
      let centre = new V(W / 2, plan() ? 0 : 1.26, D / 2).add(pan)
      const usefulHeight = Math.max(140, availH - (mobile && ih > 570 ? 221 : ih < 570 ? 122 : 154))
      base = Math.max(
        ((plan() ? 8.14 : 8.66) * ih) / usefulHeight,
        ((plan() ? 6.89 : 9.68) * ih) / Math.max(180, availW),
      )
      const hh = base / (zoom * 2)
      cam.left = (-hh * iw) / ih
      cam.right = -cam.left
      cam.top = hh
      cam.bottom = -hh
      cam.position
        .set(Math.sin(a) * Math.cos(b), Math.sin(b), Math.cos(a) * Math.cos(b))
        .multiplyScalar(21)
        .add(centre)
      cam.lookAt(centre)
      cam.clearViewOffset()
      if (dx || dy) cam.setViewOffset(iw, ih, -dx, -dy, iw, ih)
    }
    cam.updateProjectionMatrix()
    cam.updateMatrixWorld()
    if (ao.camera !== cam) {
      ao.camera = cam
      ao.configureAOPass(ao.configuration.depthBufferType, !inside())
      ao.configureDenoisePass(ao.configuration.depthBufferType, !inside())
      ao.configureEffectCompositer(ao.configuration.depthBufferType, !inside())
    }
    $('#compass svg').style.transform = 'rotate(' + (((plan() ? 0 : s.az) * 180) / PI + 135) + 'deg)'
  }
  function zoomBy(v) {
    zoom = T.MathUtils.clamp(zoom * v, inside() ? 0.86 : 0.45, inside() ? 2.6 : 8)
    position()
  }
  function layer() {
    model.updateView(s)
    floor.visible = shade.visible = !inside()
    shade.visible = !inside() && !plan()
    floor.material.uniforms.night.value = +s.night
    floor.material.uniforms.plan.value = +plan()
    renderer.toneMappingExposure = s.night ? 1.15 : inside() ? 0.94 : 0.93
    if (s.cut < 100) {
      plane.normal.set(s.section === 'x' ? -1 : 0, s.section === 'y' ? -1 : 0, s.section === 'z' ? -1 : 0)
      plane.constant = ({ x: W, y: H, z: D }[s.section] * s.cut) / 100
      renderer.clippingPlanes = [plane]
    } else renderer.clippingPlanes = []
    scene.background = new T.Color(s.night ? 0x26393c : 0xeeeae4)
    for (let l of links) {
      l.enabled = filters.has(l.type)
      l.g.visible = !l.suppressed && l.enabled && (l.id !== 'television' || device('television').installed)
      const kettleSocket = s.trace === 'kettle' && l.id === device('kettle').source.source.id
      const hotSupply = ['tap4', 'shower'].includes(s.trace) && l.id === 'heater' && l.type !== 'hot'
      l.focus = !s.trace || l.id === s.trace || kettleSocket || hotSupply
      l.isolated = !!s.trace
      l.indoor = inside()
      l.eye = cam.position
      const radius = l.indoor ? 0.41 : 1
      for (const part of l.g.children) {
        if (part.isInstancedMesh) continue
        if (part.geometry.type === 'CylinderGeometry') part.scale.set(radius, 1, radius)
        else part.scale.setScalar(0.027 * radius)
      }
      l.preview = s.preview
    }
  }
  function sync() {
    for (let t of ['iso', 'plan', 'walk', 'fly'])
      $('[data-a="' + t + '"]').classList.toggle('active', s.mode === t)
    $('#daybar')
      .querySelectorAll('button')
      .forEach((b, i) => b.classList.toggle('active', +s.night === i))
    for (let b of $$('#rail button'))
      b.classList.toggle(
        'active',
        b.dataset.a === drawer ||
          (b.dataset.a === 'feeds' && s.systems) ||
          (b.dataset.a === 'section' && s.cut < 100),
      )
    document.body.classList.toggle('inside', inside())
    document.body.classList.toggle('night', s.night)
    document.body.classList.toggle('drawer', !!drawer)
    historyBar.panel(!!drawer)
    const badge = $('#flowBadge')
    badge.hidden = !(inside() && s.systems && drawer !== 'feeds')
    $('#flowText').textContent = s.trace
      ? rooms[device(s.trace).room][0] + ' · ' + device(s.trace).name
      : '全屋水電'
    const soundBtn = $('#tools [data-a="sound"]')
    soundBtn.innerHTML = icon(soundOn ? 'Volume2' : 'VolumeX')
    soundBtn.setAttribute('aria-pressed', String(soundOn))
    soundBtn.title = soundBtn.ariaLabel = soundOn ? '靜音' : '開啟設備音效'
    $('#help').innerHTML =
      icon('Mouse') +
      (inside()
        ? 'WASD 移動 · 拖曳環視' + (s.mode === 'fly' ? ' · Q/E 升降' : '') + '\n點按設備操作 · Esc 返回'
        : plan()
          ? '拖曳平移 · 滾輪縮放\n點選房間進入室內'
          : '拖曳旋轉 · 右鍵平移\n滾輪縮放 · 點選房間漫遊')
    position()
    layer()
    labels()
  }
  function resetMode(mode, ri = 0) {
    s.mode = mode
    s.az = 2.19
    s.el = PI / 4
    s.cut = 100
    zoom = 1
    pan.set(0, 0, 0)
    measure = []
    overlay = 0
    if (inside()) {
      const r = rooms[ri]
      persp.position.set(r[5], s.eye, r[6])
      yaw = ri === 1 && historyBar.value >= 9 ? -1.02 : r[7]
      pitch = ri === 1 ? -0.38 : ri === 2 ? -0.35 : ri === 0 ? -0.207 : r[8]
      atRoom = ri
      s.room = ri
      $('#mini select').value = ri
    }
    if (drawer === 'control' || drawer === 'rooms' || drawer === 'photo' || (drawer === 'feeds' && inside()))
      closePanel()
    sync()
  }
  function labels() {
    $('#labels').innerHTML =
      !inside() && s.labels && !s.systems && drawer !== 'measure' && s.cut === 100
        ? rooms
            .map(([n, a, b, c, d], i) =>
              i === 5 && !plan()
                ? ''
                : `<button class="label" data-a="room:${i}" data-room="${i}">${n}${plan() ? '<small>約 ' + ((b - a) * (d - c)).toFixed(1) + ' m²</small>' : ''}</button>`,
            )
            .join('')
        : ''
  }
  function screen(v) {
    const p = v.clone().project(cam)
    return [((p.x + 1) * iw) / 2, ((1 - p.y) * ih) / 2, p.z]
  }
  function format(m) {
    return s.unit === 'mm'
      ? Math.round(m * 1000) + ' mm'
      : s.unit === 'ft'
        ? (m / 0.3048).toFixed(2) + ' 呎'
        : m.toFixed(2) + ' m'
  }
  function drawUI() {
    for (let n of $$('.label')) {
      let r = rooms[+n.dataset.room],
        p = screen(new V(r[9], plan() ? 0.36 : 2.04, r[10]))
      n.style.left = p[0] + 'px'
      n.style.top = p[1] + 'px'
    }
    let html = ''
    function dim(a, b, str, color = '#537568') {
      let [x, y] = screen(new V(...a)),
        [u, v] = screen(new V(...b))
      html += `<path d="M${x} ${y} L${u} ${v}" stroke="${color}" stroke-width="1.45"/><circle cx="${x}" cy="${y}" r="3" fill="${color}"/><circle cx="${u}" cy="${v}" r="3" fill="${color}"/>`
      if (str)
        html += `<text x="${(x + u) / 2}" y="${(y + v) / 2 - 7}" text-anchor="middle" transform="rotate(${Math.abs(x - u) < 1 ? -90 : 0} ${(x + u) / 2} ${(y + v) / 2})">${str}</text>`
    }
    if (plan()) {
      for (let [x, z, u, v] of [
        [0.11, -0.06, 2.25, -0.06],
        [3.06, -0.06, 4.4, -0.06],
        [5.02, 2.9, 5.02, 4.24],
        [5.02, 5.73, 5.02, 6.37],
        [1.67, 6.87, 2.31, 6.87],
      ]) {
        let [a, b] = screen(new V(x, 0, z)),
          [f, g] = screen(new V(u, 0, v))
        html += `<path d="M${a} ${b}L${f} ${g}" stroke="#b3daec" stroke-width="${(0.084 * ih * zoom) / base}"/>`
      }
      dim([-0.06, 0, -0.46], [W + 0.06, 0, -0.46], '約 ' + format(W + 0.12))
      dim([-0.54, 0, -0.06], [-0.54, 0, D + 0.06], '約 ' + format(D + 0.12))
      for (let [a, b] of [
        [0, 2.55],
        [2.65, 5.2],
        [5.3, D],
      ])
        dim([5.39, 0, a], [5.39, 0, b], format(b - a))
      dim([0, 0, 7.22], [2.38, 0, 7.22], format(2.38))
      dim([2.48, 0, 7.22], [W, 0, 7.22], format(2.48))
      for (let d of model.doors) {
        if (!d.installed) continue
        let a = d.g.localToWorld(new V()),
          b = d.g.parent.localToWorld(new V(d.g.position.x + d.len, 0, d.g.position.z)),
          end = d.g.parent.localToWorld(
            new V(d.g.position.x, 0, d.g.position.z - Math.sign(d.max) * Math.abs(d.len)),
          )
        if (d.fold) {
          const mid = d.fold.localToWorld(new V()),
            tip = d.fold.localToWorld(new V(d.len / 2, 0, 0))
          let [x, y] = screen(a),
            [u, v] = screen(mid),
            [j, k] = screen(tip),
            [l, h] = screen(b)
          html += `<path d="M${x} ${y}L${l} ${h}" stroke="#897459" stroke-dasharray="3 3"/><path d="M${x} ${y}L${u} ${v}L${j} ${k}" fill="none" stroke="#74482b" stroke-width="2"/><circle cx="${u}" cy="${v}" r="2.8" fill="#976944"/>`
          continue
        }
        let [x, y] = screen(b),
          [u, v] = screen(end),
          r = Math.hypot(x - u, y - v) / Math.sqrt(2)
        html += `<path d="M${x} ${y} A ${r} ${r} 0 0 ${d.max * d.len < 0 ? 1 : 0} ${u} ${v}" fill="none" stroke="#827b6c" stroke-dasharray="4 3"/>`
      }
    }
    if (measure.length) {
      let a = measure[0],
        b = measure[1] || a
      dim(a.toArray(), b.toArray(), a === b ? '起點' : '約 ' + format(a.distanceTo(b)), '#e57232')
    }
    $('#dims').innerHTML = html
    if (inside()) {
      const { x, z } = cam.position
      let i = rooms.findIndex(([, a, b, c, d]) => x >= a && x <= b && z >= c && z <= d)
      if (i >= 0 && i !== atRoom && (joy.some(Boolean) || keys.size)) {
        atRoom = i
        if (drawer !== 'control') s.room = i
        $('#mini select').value = i
      }
      $('#mini svg').innerHTML =
        rooms
          .map(
            ([, a, b, c, d], j) =>
              `<rect data-a="room:${j}" x="${a}" y="${c}" width="${b - a}" height="${d - c}" fill="${j === atRoom ? '#ccab79' : '#f0eee9'}" stroke="#816e5a" stroke-width=".055"/>`,
          )
          .join('') +
        `<path d="M0 -.56L.24 .21L0 .12L-.24 .21Z" fill="#b6582e" transform="translate(${x} ${z}) rotate(${(-yaw * 180) / PI})" pointer-events="none"/>`
    }
  }

  function status(d) {
    if (!d.installed) return '尚未安裝'
    if (!d.on) return d.kind === 'pin' ? '已拔出' : d.kind === 'wc' ? '待用' : '已關'
    if (d.fold && d.on < 1) return '摺合 ' + Math.round(d.on * 100) + '%'
    if (d.kind === 'pin') return '已插入'
    if (!live(d))
      return d.kind === 'tap' || d.kind === 'wc'
        ? '停水'
        : d === device('kettle') && !device('kplug').on
          ? '未插電'
          : '未供電'
    if (d.kind === 'tap') return d.on + '% · ' + (live(device('heater')) && d.room === 4 ? '暖水' : '冷水')
    if (d.kind === 'heater' && !feedsOn.water) return '停水待機'
    if (d.kind === 'wc') return '沖水中'
    return d.kind === 'plug' ? '已通電' : '已開'
  }
  function toggle(id) {
    const d = device(id)
    if (!d.installed) return toast('這個階段尚未安裝' + d.name)
    if (d.kind === 'wc') {
      if (!feedsOn.flush) {
        toast('沖廁供水已關閉')
        return
      }
      d.timer = 0
      d.on = true
    } else d.on = d.kind === 'tap' ? (d.on ? 0 : 80) : !d.on
    foley.action(d)
    toast(d.name + '　' + status(d))
    panel()
  }
  const switcher = (action, label, on, detail = '') =>
    `<button class="action" data-a="${action}" aria-pressed="${!!on}">${label}<small>${detail}</small><i class="toggle ${on ? 'on' : ''}"></i></button>`
  const tabs = (array, fn) => '<div class="tabs">' + array.map((n, i) => btn(...fn(n, i))).join('') + '</div>'
  const row = (a, b) => '<div class="pair"><span>' + a + '</span><b>' + b + '</b></div>'
  const slider = (key, value, min, max) =>
    `<input aria-label="${key}" type="range" min="${min}" max="${max}" data-range="${key}" value="${value}">`
  function panel(reset = false) {
    audio()
    const h = $('#panel'),
      scroll = reset ? 0 : $('#scroll')?.scrollTop || 0
    if (!drawer) {
      h.classList.remove('open')
      h.innerHTML = ''
      return
    }
    h.classList.add('open')
    let html = '',
      r = rooms[s.room]
    switch (drawer) {
      case 'rooms':
        html =
          '<small>選擇房間進入室內，深色為房間位置。</small>' +
          rooms
            .map(
              ([n, a, b, c, d], i) =>
                `<button class="wide room" data-a="room:${i}">${planKey(i)}${n}<small>${(b - a).toFixed(2)} × ${(d - c).toFixed(2)} m</small>${icon('ChevronRight')}</button>`,
            )
            .join('') +
          '<p>尺寸均為推算淨值。睡房 B、廚房和玄關的間隔按現有相片補全，位置可再調整。</p>' +
          switcher('labels', '顯示房名', s.labels)
        break
      case 'control':
        html =
          tabs(rooms, ([n], i) => ['select:' + i, '', n, n, s.room === i ? 'active' : '']) +
          btn('room:' + s.room, 'Footprints', '進入' + r[0], '', 'wide soft')
        if (historyBar.value > 0 && historyBar.value < 9) html += '<small>只列出目前已安裝的設備。</small>'
        for (let d of components.filter((d) => d.room === s.room && d.installed)) {
          html += switcher('dev:' + d.id, d.name, d.on, status(d))
          if (d.fold)
            html +=
              slider(d.id, Math.round(+d.on * 100), 0, 100).replace(
                'aria-label="door4"',
                'aria-label="浴室摺門開度"',
              ) + btn('foldView', 'DoorOpen', '近看雙摺門', '', 'wide soft')
          if (d.kind === 'tap') html += slider(d.id, d.on, 0, 100)
          if (d.kind === 'ac' && d.on)
            html += tabs(['低風', '中風', '高風'], (n, i) => [
              'speed:' + d.id + ':' + i,
              '',
              n,
              n,
              (d.speed || 1) === i * 0.5 + 0.5 ? 'active' : '',
            ])
        }
        html +=
          btn('feeds', 'PlugZap', '管理供電及供水', '', 'wide soft') +
          btn('clear', 'RotateCcw', '還原全部設備', '', 'wide soft') +
          '<small>這些是虛擬操作。可直接按模型上的電掣、電器、門窗或水龍頭。</small>'
        break
      case 'feeds':
        html =
          (inside() ? '<small>收起面板後可繼續漫遊。按畫面上的 × 隱藏走線。</small>' : '') +
          switcher('systems', '顯示全屋走線', s.systems) +
          switcher('preview', '預覽全部流向', s.preview) +
          '<small>' +
          (s.preview
            ? '箭頭示意供應和排放方向。關閉總掣或分路可停止相應動畫。'
            : '箭頭跟隨設備開關與供應狀態。選擇一項設備即可直接操作。') +
          '</small>' +
          '<small>彩色線為模擬接駁，穿牆顯示。暗線、分路與管徑未經現場核實，請勿用作施工依據。</small>'
        if (s.systems) {
          html +=
            '<div class="subhead">追蹤設備</div><select id="trace" aria-label="追蹤設備"><option value="">全部設備</option>' +
            components
              .filter((d) => (d.installed || d.id !== 'television') && links.some((l) => l.id === d.id))
              .map(
                (d) =>
                  `<option value="${d.id}" ${s.trace === d.id ? 'selected' : ''}>${rooms[d.room][0]} · ${d.name}</option>`,
              )
              .join('') +
            '</select>'
          if (s.trace) {
            let d = device(s.trace)
            html +=
              '<p>' +
              (feeds[d.feed] || d.name) +
              ' · ' +
              status(d) +
              '<br>' +
              (d.ref ? '設備外觀有照片參考' : '設備位置按戶型推算') +
              '，走線為示意。</p>' +
              (d.installed
                ? switcher('dev:' + d.id, d.name, d.on, status(d))
                : '<small>此階段僅預覽設計路徑，尚未安裝設備。</small>')
          }
          for (let [id, [n, col]] of Object.entries(pipeTypes))
            html += switcher(
              'filter:' + id,
              '<span class="dot" style="background:' + col + '"></span>' + n,
              filters.has(id),
            )
        }
        html +=
          '<div class="subhead">配電及供水控制</div>' +
          Object.entries(feeds)
            .map(([id, n]) => switcher('feed:' + id, n, feedsOn[id]))
            .join('') +
          btn('control', 'Lightbulb', '返回設備控制', '', 'wide soft')
        break
      case 'measure':
        html =
          '<small>在模型上點兩個位置。平面圖會對齊地面，靠近牆角時自動吸附。再次點按開始新量度。</small>' +
          row(
            '直線距離',
            measure.length === 2
              ? '約 ' + format(measure[0].distanceTo(measure[1]))
              : measure.length
                ? '選擇終點'
                : '選擇起點',
          ) +
          tabs(['m', 'mm', 'ft'], (u) => [
            'unit:' + u,
            '',
            u === 'ft' ? '呎' : u,
            '',
            s.unit === u ? 'active' : '',
          ]) +
          btn('erase', 'RotateCcw', '清除量度', '', 'wide soft') +
          '<p>模型尺寸屬推算，實際長度以現場量度為準。</p>'
        break
      case 'section':
        html =
          '<small>全高牆身約 2.79 米。剖面只在手動調整時生效。</small>' +
          '<p>調整剖切位置查看室內，切到 100% 可復原。</p>' +
          tabs(['y', 'x', 'z'], (k, i) => [
            'axis:' + k,
            '',
            ['水平', '左右', '前後'][i],
            '',
            s.section === k ? 'active' : '',
          ]) +
          '<small id="cutval">' +
          s.cut +
          '%</small>' +
          slider('cut', s.cut, 3, 100) +
          btn('uncut', 'RotateCcw', '復原剖面', '', 'wide soft')
        break
      case 'photo':
        html =
          '<div id="roomCaption">' +
          ['客廳望窗', '客廳望入口', '睡房 A', '浴室'][s.pic] +
          '</div>' +
          tabs(pics, (_, i) => [
            'pic:' + i,
            '',
            '0' + (i + 1),
            '原相 0' + (i + 1),
            i === s.pic ? 'active' : '',
          ]) +
          '<div class="subhead">原相疊合 <small id="opacity">' +
          overlay +
          '%</small></div>' +
          slider('overlay', overlay, 0, 100) +
          '<small>左側為原相，右側為同一比例的 3D 機位。拉動滑桿比較輪廓。尺寸及相機位置為推算。</small>' +
          btn('match', 'LocateFixed', '重設比對機位', '', 'wide accent') +
          btn('close', 'Footprints', '返回全螢幕漫遊', '', 'wide soft')
        break
      case 'settings':
        html =
          '<div class="subhead">即時畫質</div>' +
          tabs(['自動', ...levels], (n, i) => [
            'quality:' + (i - 1),
            '',
            n,
            '',
            s.level === (i ? i - 1 : 'auto') ? 'active' : '',
          ]) +
          '<small id="perf"></small><small id="geometry">全場景約 ' +
          Math.round(triangles).toLocaleString('en-US') +
          ' 個三角面（含外景及隱藏部件）</small><p>自動模式按畫面解像度及持續幀時間調整陰影、環境遮蔽與像素密度。</p>' +
          switcher('labels', '房間標籤', s.labels) +
          switcher('building', '窗外棚架與綠網', s.building) +
          switcher('aged', '浴室使用痕跡', s.aged) +
          switcher('sound', '設備音效', soundOn) +
          '<div class="subhead">漫遊眼高 <small id="eyev">' +
          s.eye.toFixed(2) +
          ' m</small></div>' +
          slider('eye', s.eye * 100, 110, 195) +
          btn('hide', 'EyeOff', '隱藏介面', '', 'wide soft')
        break
      case 'about':
        html =
          (__GALLERY__ ? '<strong>太子唐樓</strong><p>兩房一廳 · 室內設計模擬</p>' :
          '<strong>太子唐樓</strong><p>廣東道 1168–1174 號<br>按照 28Hse #4095213 的空置現況重建。</p>') +
          row('放盤實用面積', '379 平方呎') +
          row('推算外牆中心線', '5.08 × 6.93 m') +
          row('推算樓底', '2.79 m') +
          row(
            '房間淨面積合計',
            '約 ' + rooms.reduce((a, [, x, X, z, Z]) => a + (X - x) * (Z - z), 0).toFixed(2) + ' m²',
          ) +
          '<p>客廳、睡房 A 和浴室有原相參考。暫將相片 03 放在側窗房。廚房連接玄關和浴室，這段動線、第二房及管線均為推算。方位依客廳西南向估算。全部尺寸未經現場測量。</p><small>材質來源 · Poly Haven / Wooden Floor 01、Dirty Tiles（CC0）<br>圖示 · Lucide　圖形 · Three.js / N8AO</small>' +
          (__GALLERY__ ? '' : btn('photo', 'Images', '查看原相', '', 'wide soft'))
        break
    }
    h.innerHTML =
      '<div class="row">' +
      names[drawer] +
      btn('close', 'X', '', '關閉') +
      '</div><div id="scroll">' +
      html +
      '</div>'
    $('#scroll').scrollTop = scroll
  }
  function closePanel() {
    if (drawer === 'measure') measure = []
    if (drawer === 'feeds' && !inside()) s.systems = false
    drawer = ''
    panel()
    sync()
  }
  function openPanel(k) {
    if (__GALLERY__ && k === 'photo') return
    if (k === drawer) {
      closePanel()
      return
    }
    if (drawer === 'measure') measure = []
    if (k === 'photo') {
      matchView()
      panel(true)
      sync()
      return
    }
    if (k === 'feeds') {
      if (!s.systems) s.trace = ''
      s.systems = true
      s.cut = 100
      if (plan()) resetMode('iso')
    }
    if (k === 'control') {
      s.room = inside() ? atRoom : s.room
    }
    if (k === 'section' && (inside() || plan())) resetMode('iso')
    if (k !== 'feeds' && (!inside() || k === 'section')) s.systems = false
    drawer = k
    panel(true)
    sync()
  }
  buttons('#rail', [
    ['rooms', 'DoorOpen', '房間導覽'],
    ['control', 'Lightbulb', '設備控制'],
    ['feeds', 'PlugZap', '水電系統'],
    ['section', 'Scissors', '模型剖面'],
    ['measure', 'Ruler', '空間量度'],
    ...(__GALLERY__ ? [] : [['photo', 'Images', '原相比對']]),
  ])
  buttons('#modes', [
    ['iso', 'Box', '全屋 45°'],
    ['plan', 'Map', '平面圖'],
    ['walk', 'Footprints', '漫遊'],
    ['fly', 'Orbit', '自由'],
  ])
  buttons('#daybar', [
    ['day', 'Sun', '日間'],
    ['night', 'Moon', '夜間'],
  ])
  buttons('#tools', [
    ['sound', 'Volume2', '', '設備音效'],
    ['settings', 'Settings2', '', '顯示設定'],
    ['expand', 'Maximize', '', '全螢幕'],
    ['hide', 'EyeOff', '', '隱藏介面'],
  ])
  $('[data-i]').outerHTML = icon('Info')
  buttons('#zooms', [
    ['home', 'Scan', '', '重設視角'],
    ['in', 'Plus', '', '放大'],
    ['out', 'Minus', '', '縮小'],
  ])
  $('#mini select').innerHTML = rooms.map(([n], i) => `<option value="${i}">${n}</option>`).join('')
  $('#mini select').onchange = (e) => {
    historyBar.free()
    resetMode(s.mode, +e.target.value)
  }
  $('#compass').onclick = () => {
    s.az = 2.19
    sync()
  }
  document.addEventListener('click', (e) => {
    const a = e.target.closest('[data-a]')?.dataset.a
    if (!a) return
    let [op, v] = a.split(':')
    if (['room', 'photo', 'iso', 'plan', 'walk', 'fly', 'foldView'].includes(op)) historyBar.free()
    if (names[op]) return openPanel(op)
    if (['iso', 'plan', 'walk', 'fly'].includes(op)) {
      if (op === 'fly' && inside()) {
        s.mode = 'fly'
        sync()
        return
      }
      const keepFlow = s.systems && (op === 'walk' || op === 'fly')
      if (inside() || op === 'walk' || op === 'fly' || drawer === 'section') closePanel()
      if (keepFlow) s.systems = true
      else if (drawer !== 'feeds') s.systems = false
      resetMode(op)
      return
    }
    switch (op) {
      case 'close':
        closePanel()
        return
      case 'night':
      case 'day':
        s.night = op === 'night'
        break
      case 'expand':
        if (document.fullscreenElement) document.exitFullscreen()
        else document.documentElement.requestFullscreen?.().catch(() => toast('瀏覽器未提供全螢幕'))
        return
      case 'hide':
        if (matching()) closePanel()
        document.body.classList.toggle('clean')
        position()
        return
      case 'in':
      case 'out':
        zoomBy(op === 'in' ? 1.18 : 1 / 1.18)
        return
      case 'home':
        resetMode(s.mode, inside() ? atRoom : 0)
        break
      case 'foldView': {
        resetMode('walk', 4)
        persp.position.set(1.21, 1.28, 5.77)
        yaw = -PI / 2
        pitch = -0.061
        drawer = 'control'
        s.room = 4
        panel(true)
        sync()
        return
      }
      case 'room':
        resetMode('walk', +v)
        return
      case 'select':
        s.room = +v
        panel(true)
        return
      case 'dev':
        toggle(v)
        return
      case 'speed':
        device(v).speed = 0.5 + Number(a.split(':')[2]) * 0.5
        foley.speed(device(v))
        break
      case 'sound':
        if (!window.AudioContext && !window.webkitAudioContext) return toast('此瀏覽器不支援音效')
        soundOn = !soundOn
        foley.setEnabled(soundOn)
        audio()
        break
      case 'feed':
        feedsOn[v] = !feedsOn[v]
        foley.breaker(v)
        break
      case 'clear':
        s.trace = ''
        components.forEach((o) => {
          o.on = o.init
          o.speed = 1
          o.timer = 0
        })
        for (let k in feedsOn) feedsOn[k] = true
        toast('全部設備已復原')
        break
      case 'dismissFlow':
        s.systems = false
        break
      case 'systems':
      case 'aged':
      case 'building':
      case 'preview':
      case 'labels':
        s[op] = !s[op]
        break
      case 'filter':
        if (filters.has(v)) filters.delete(v)
        else filters.add(v)
        break
      case 'unit':
        s.unit = v
        break
      case 'erase':
        measure = []
        break
      case 'axis':
        s.section = v
        s.cut = 50
        break
      case 'uncut':
        s.cut = 100
        break
      case 'quality':
        s.level = +v < 0 ? 'auto' : +v
        quality(s.level === 'auto' ? 2 : s.level)
        break
      case 'pic':
        s.pic = +v
      case 'match':
        matchView()
        break
    }
    panel()
    sync()
  })
  $('#panel').addEventListener('input', (e) => {
    const k = e.target.dataset.range,
      v = +e.target.value
    if (k === 'overlay') {
      overlay = v
      $('#opacity').textContent = v + '%'
      $('#modelFrame img').style.opacity = v / 100
      return
    }
    if (k === 'cut') {
      s.cut = v
      $('#cutval').textContent = v + '%'
      sync()
    } else if (k === 'eye') {
      s.eye = v / 100
      $('#eyev').textContent = s.eye.toFixed(2) + ' m'
      if (inside()) cam.position.y = s.eye
    } else if (k) {
      let d = device(k)
      const moved = Boolean(d.on) !== Boolean(v)
      d.on = d.fold ? v / 100 : v
      if (d.fold) {
        if (performance.now() - (d.lastRoll || -1000) > 450) foley.action(d)
        d.lastRoll = performance.now()
      } else if (moved) foley.action(d)
      e.target.previousElementSibling.setAttribute('aria-pressed', String(!!v))
      audio()
      e.target.previousElementSibling.querySelector('small').textContent = status(d)
      e.target.previousElementSibling.querySelector('i').classList.toggle('on', !!v)
    }
  })
  $('#panel').addEventListener('change', (e) => {
    if (e.target.id === 'trace') {
      s.trace = e.target.value
      filters.clear()
      Object.keys(pipeTypes).forEach((k) => filters.add(k))
      layer()
      panel()
    }
  })

  function hit(e) {
    const rect = c.getBoundingClientRect()
    ray.setFromCamera(
      {
        x: ((e.clientX - rect.left) / rect.width) * 2 - 1,
        y: 1 - ((e.clientY - rect.top) / rect.height) * 2,
      },
      cam,
    )
    if (drawer === 'measure' && plan()) {
      const point = ray.ray.intersectPlane(new T.Plane(new V(0, 1, 0), 0), new V())
      return { point }
    }
    const targets = []
    model.root.traverseVisible((o) => {
      if (o.isMesh) targets.push(o)
    })
    for (let it of ray.intersectObjects(targets, false)) {
      if (s.cut < 100 && plane.distanceToPoint(it.point) < 0) continue
      let o = it.object
      while (o && !o.userData.device && !o.userData.panel) o = o.parent
      return {
        point: it.point,
        dev: device(o?.userData.device),
        panel: o?.userData.panel,
        feed: o?.userData.feed,
      }
    }
    return {}
  }
  function tap(e) {
    let { point, dev, panel: p, feed } = hit(e)
    if (drawer === 'measure') {
      if (!point) return toast('請點選牆身或地面')
      if (plan())
        for (let [, a, b, c, d] of rooms) {
          for (let x of [a, b])
            for (let z of [c, d]) if (Math.hypot(point.x - x, point.z - z) < 0.09) point.set(x, 0, z)
        }
      if (measure.length === 2) measure = []
      measure.push(point)
      panel()
      return
    }
    if (feed) {
      feedsOn[feed] = !feedsOn[feed]
      foley.breaker(feed)
      toast(feeds[feed] + '　' + (feedsOn[feed] ? '已開' : '已關'))
      panel()
      return
    }
    if (dev) {
      toggle(dev.id)
    } else if (p) openPanel(p)
  }
  const distance = () => {
    const [a, b] = touches.values()
    return Math.hypot(a[0] - b[0], a[1] - b[1])
  }
  c.oncontextmenu = (e) => e.preventDefault()
  c.onpointerdown = (e) => {
    touches.set(e.pointerId, [e.clientX, e.clientY])
    c.setPointerCapture(e.pointerId)
    if (touches.size === 2) pinch = distance()
    drag = {
      x: e.clientX,
      y: e.clientY,
      pan: e.button === 2 || e.shiftKey,
      moved: touches.size > 1,
    }
    $('#hover').classList.remove('show')
  }
  let hoverAt = 0
  c.onpointermove = (e) => {
    if (!drag) {
      if (performance.now() - hoverAt < 65 || e.pointerType !== 'mouse') return
      hoverAt = performance.now()
      let { dev, panel: p } = hit(e),
        el = $('#hover')
      el.classList.toggle('show', !!(dev || p) && drawer !== 'measure')
      el.style.left = Math.min(e.clientX + 15, iw - 185) + 'px'
      el.style.top = Math.max(6, e.clientY - 40) + 'px'
      el.textContent = dev ? dev.name + ' · ' + status(dev) : p ? '配電及供水控制' : ''
      c.style.cursor = drawer === 'measure' ? 'crosshair' : dev || p ? 'pointer' : 'grab'
      return
    }
    touches.set(e.pointerId, [e.clientX, e.clientY])
    const dx = e.clientX - drag.x,
      dy = e.clientY - drag.y
    if (touches.size === 2) {
      const n = distance()
      zoomBy(n / Math.max(1, pinch))
      pinch = n
      drag.moved = true
      return
    }
    if (Math.abs(dx) + Math.abs(dy) > 3) drag.moved = true
    if (!drag.moved) return
    if (inside()) {
      yaw -= (dx * 0.004) / zoom
      pitch = T.MathUtils.clamp(pitch - (dy * 0.004) / zoom, -1.54, 1.54)
    } else if (plan() || drag.pan) {
      let right = new V().setFromMatrixColumn(cam.matrixWorld, 0),
        up = new V().setFromMatrixColumn(cam.matrixWorld, 1)
      pan.addScaledVector(right, (-dx * base) / zoom / ih)
      pan.addScaledVector(up, (dy * base) / zoom / ih)
    } else {
      s.az -= dx * 0.008
      s.el = T.MathUtils.clamp(s.el + dy * 0.006, 0.06, 1.57)
      layer()
    }
    drag.x = e.clientX
    drag.y = e.clientY
    position()
  }
  c.onpointerleave = () => $('#hover').classList.remove('show')
  c.onpointerup = (e) => {
    touches.delete(e.pointerId)
    if (drag && !drag.moved && e.button === 0) tap(e)
    if (touches.size) {
      let [x, y] = [...touches.values()][0]
      drag = { x, y, moved: true }
    } else drag = null
  }
  c.onpointercancel = () => {
    drag = null
    touches.clear()
  }
  c.onwheel = (e) => {
    e.preventDefault()
    zoomBy(Math.exp(-Math.sign(e.deltaY) * 0.105))
  }
  const joystick = $('#joy')
  joystick.onpointerdown = (e) => {
    joystick.setPointerCapture(e.pointerId)
    joystick.onpointermove(e)
  }
  joystick.onpointermove = (e) => {
    if (!joystick.hasPointerCapture(e.pointerId)) return
    let b = joystick.getBoundingClientRect(),
      x = e.clientX - b.left - 47,
      y = e.clientY - b.top - 47,
      f = Math.max(32, Math.hypot(x, y))
    joy = [x / f, y / f]
    $('#joy div').style.transform = `translate(${joy[0] * 32}px,${joy[1] * 32}px)`
  }
  joystick.onpointerup = joystick.onpointercancel = () => {
    joy = [0, 0]
    $('#joy div').style.transform = ''
  }
  onkeydown = (e) => {
    if (e.key === 'Escape') {
      document.body.classList.remove('clean')
      position()
      if (drawer) closePanel()
      else if (inside() && s.systems) {
        s.systems = false
        sync()
      } else if (inside()) {
        historyBar.free()
        resetMode('iso')
      } else {
        s.systems = false
        s.cut = 100
        sync()
      }
      return
    }
    if (!e.target.matches('input,select')) keys.add(e.code)
  }
  onkeyup = (e) => keys.delete(e.code)
  onblur = () => {
    keys.clear()
    joystick.onpointerup()
  }
  function move(dt) {
    const k = (a, b) => +(keys.has(a) || keys.has(b))
    let x = k('KeyD', 'ArrowRight') - k('KeyA', 'ArrowLeft') + joy[0],
      z = k('KeyS', 'ArrowDown') - k('KeyW', 'ArrowUp') + joy[1],
      y = k('KeyE') - k('KeyQ')
    if (!x && !z && !y) return
    let dir = new V(x, 0, z).applyAxisAngle(new V(0, 1, 0), yaw)
    if (s.mode === 'fly') dir.y = y - z * Math.sin(pitch)
    dir.clampLength(0, 1).multiplyScalar(dt * (keys.has('ShiftLeft') ? 2.5 : 1.35))
    let p = persp.position
    if (s.mode === 'fly') p.add(dir).clamp(new V(-4, -1, -4), new V(W + 4, 6, D + 4))
    else {
      if (model.allowed(p.x + dir.x, p.z)) p.x += dir.x
      if (model.allowed(p.x, p.z + dir.z)) p.z += dir.z
    }
    cam.updateMatrixWorld()
  }
  onresize = () => {
    iw = innerWidth
    ih = innerHeight
    quality(s.quality)
    position()
  }
  let last = performance.now()
  let activeUntil = performance.now() + 12000
  const wake = () => {
    activeUntil = performance.now() + 2250
  }
  for (const action of [
    'pointerdown',
    'wheel',
    'keydown',
    'resize',
    'change',
    'input',
    'visibilitychange',
    'click',
  ])
    window.addEventListener(action, wake, true)
  function loop(now) {
    const moving =
      historyBar.playing ||
      drag ||
      touches.size ||
      keys.size ||
      joy.some(Boolean) ||
      drawer === 'settings' ||
      s.systems ||
      components.some((d) => ['ac', 'fan', 'tap', 'wc'].includes(d.kind) && live(d))
    if (moving) wake()
    if (now > activeUntil) {
      last = now
      lastfps = now
      frames = 0
      requestAnimationFrame(loop)
      return
    }
    const elapsed = now - last,
      dt = Math.min(0.063, elapsed * 0.001)
    last = now
    frames++
    historyBar.tick(elapsed * 0.001)
    if (inside()) move(dt)
    model.tick(now * 0.001, dt)
    audio()
    if (device('toilet').done) {
      device('toilet').done = false
      panel()
    }
    if (now - lastfps >= 950) {
      fps = Math.round((frames * 1000) / (now - lastfps))
      lastfps = now
      frames = 0
    }
    if (s.level === 'auto' && now > autoWait && !document.hidden && elapsed < 500) {
      autoFrames.push(elapsed)
      if (autoFrames.length >= 65) {
        const p = autoFrames.sort((a, b) => a - b)[50]
        if (p > 35 && s.quality > 0) quality(s.quality - 1)
        else if (p < 18.5 && s.quality < 3 && now - autoWait > 5000) quality(s.quality + 1)
        else autoFrames = []
      }
    }
    if (now - refresh > 70 || drag || measure.length) {
      drawUI()
      refresh = now
    }
    if ($('#perf'))
      $('#perf').textContent =
        'WebGL 2 · ' + levels[s.quality] + ' · ' + fps + ' FPS · ' + c.width + ' × ' + c.height
    if (s.quality >= 1) composer.render(dt)
    else renderer.render(scene, cam)
    requestAnimationFrame(loop)
  }
  c.addEventListener('webglcontextlost', (e) => {
    e.preventDefault()
    toast('圖形裝置暫停，正在恢復')
  })
  c.addEventListener('webglcontextrestored', () => {
    quality(1)
    sync()
  })
  quality(iw < 700 ? 1 : 2)
  if (location.hash !== '#original') document.querySelector('[data-step="11"]').click()
  const entry = Number(new URLSearchParams(location.search).get('room'))
  resetMode('walk', Number.isInteger(entry) && entry >= 0 && entry < 5 ? entry : 0)
  loop(performance.now())
  $('#loading').remove()
}
try {
  init()
} catch (e) {
  console.error(e)
  $('#loading').textContent = '模型載入失敗 · ' + e.message
}
