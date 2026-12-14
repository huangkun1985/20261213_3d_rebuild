const $ = (s) => document.querySelector(s),
  clamp = (x) => Math.min(1, Math.max(0, x)),
  pad = (x) => String(x).padStart(2, '0')
const stage = $('#stage'),
  film = $('#film'),
  root = $('#scene'),
  caption = $('#caption'),
  scrub = $('#scrub')
const chapters = [
  [0, '清拆'],
  [4, '管線預埋'],
  [8, '防水與鋪磚'],
  [12, '廚房木作'],
  [16, '髹漆與地板'],
  [26, '主臥木作'],
  [30, '浴室潔具'],
  [34, '廚房設備'],
  [38, '兩房布置'],
  [46, '客廳安家'],
  [52, '茶几近景'],
  [54, '日落亮燈'],
]
const cards = [
  [0.1, 2.25, '午光'],
  [4.05, 6.9, '管線預埋'],
  [8.125, 9.875, '防水試驗'],
  [16.05, 18.75, '批灰與髹漆'],
  [20.125, 22.75, '鋪設橡木地板'],
  [38.125, 40.125, '安家'],
]
const player = { frame: 0, play: false, waiting: false, session: 0 }
const path = (n) => '../output/day/select/' + String(n).padStart(4, '0') + '.png'
const refs = new Map()
function prefetch(n) {
  if (!refs.has(n)) {
    const img = new Image()
    img.src = path(n)
    const ready = img
      .decode()
      .then(() => true)
      .catch(() => false)
    refs.set(n, { img, ready })
  }
  return refs.get(n)
}
function boxes(r) {
  if (!r) return { clip: 'none', x: 0, y: 0, w: 720, h: 1280 }
  if (typeof r === 'string') {
    const xy = r.split(',').map((pair) => pair.trim().split(' ').map(Number))
    const xs = xy.map((a) => a[0]),
      ys = xy.map((a) => a[1])
    return {
      clip: 'polygon(' + xy.map(([x, y]) => x + 'px ' + y + 'px').join(',') + ')',
      x: Math.min(...xs),
      y: Math.min(...ys),
      w: Math.max(...xs) - Math.min(...xs),
      h: Math.max(...ys) - Math.min(...ys),
    }
  }
  let [x, y, a, b] = r
  return { clip: 'inset(' + [y, 720 - a, 1280 - b, x].join('px ') + 'px)', x, y, w: a - x, h: b - y }
}
function feather({ x, y, w, h }, r) {
  const line = (axis, start, end, limit) =>
    'linear-gradient(to ' +
    axis +
    ',transparent ' +
    (start <= 0 ? -r : start) +
    'px,black ' +
    (start <= 0 ? 0 : start + r) +
    'px,black ' +
    (end >= limit ? end : end - r) +
    'px,transparent ' +
    (end >= limit ? end + r : end) +
    'px)'
  return line('right', x, x + w, 720) + ',' + line('bottom', y, y + h, 1280)
}
const ease = (p) => 1 - (1 - clamp(p)) ** 3
// Layers stay opaque throughout installation. All positions are in the original 720 × 1280 camera gate.
function detail(n, r, role, style = {}) {
  return { n, clip: boxes(r).clip, alpha: 1, role, ...style }
}
function buildCovers(t, extra) {
  // Fixed bed for the waste stub. Backfill passes in front of the pipe, then stays under waterproofing.
  const floor = '323 974,392 971,423 1047,341 1051'
  const q = clamp(((t - 6.5) * 24) / 11)
  if (t >= 6.5) {
    extra.push(
      detail(95, floor, 'infill', {
        tone: 'brightness(.72) saturate(.57)',
        wipe: 'inset(0 0 ' + (1280 - 966 - 94 * q) + 'px 0)',
      }),
    )
  }
  // Inner edges sit behind the boxed cistern. Flanges and the joint catch light until skimmed.
  const face = ['528 266,614 153,614 1049,542 958,542 720,528 714', '612 155,726 4,726 1186,612 1048']
  for (let i = 0; i < 2; i++) {
    const p = clamp((t - 6.875 - i * 0.375) * 3)
    if (!p) continue
    const left = 1 - ease(p)
    extra.push(
      detail(95, face[i], 'lining' + i, {
        transform:
          'translate(' +
          -38 * left +
          'px,' +
          -9 * left +
          'px) perspective(950px) rotateY(' +
          left * 26 +
          'deg)',
        origin: (i ? 720 : 614) + 'px 610px',
        shadow: 'drop-shadow(-4px 2px ' + (3 + left * 15) + 'px #160f069c)',
        tone: 'brightness(' + (i ? 0.824 : 0.795) + ') saturate(.44)',
      }),
    )
  }
  if (t >= 7.625) {
    const fill = clamp(((t - 7.625) * 24) / 7)
    extra.push(
      detail(95, '596 176,634 124,634 1072,596 1027', 'joint', {
        tone: 'brightness(.956) saturate(.46)',
        soft: feather({ x: 596, y: 80, w: 38, h: 1030 }, 12),
        wipe: 'inset(0 0 ' + (1170 - 994 * fill) + 'px 0)',
      }),
    )
  }
}
function panels(t, extra) {
  // Every module is an entire prefabricated face from the same finished frame.
  const cuts = [92, 216, 338, 461, 585]
  for (let i = 0; i < 4; i++) {
    const p = clamp(((t - 27.5 - i * 0.25) * 24) / 5)
    if (!p) continue
    const a = cuts[i],
      b = cuts[i + 1],
      k = 1 - ease(p)
    const top = (x) => 572 + (x - 92) * 0.005,
      bot = (x) => 882 - (x - 92) * 0.028
    const poly = [
      [a, top(a)],
      [b + 1, top(b)],
      [b + 1, bot(b)],
      [a, bot(a)],
    ]
      .map((pair) => pair.join(' '))
      .join(',')
    extra.push(
      detail(346, poly, 'panel' + i, {
        origin: a + 'px 723px',
        transform:
          'translate(' +
          (-5 - (a - 92) * 0.012 + 32 * k) +
          'px,' +
          -13 * k +
          'px) scale(.989,1.012) perspective(780px) rotateY(' +
          -22 * k +
          'deg)',
        shadow:
          'drop-shadow(' +
          4 * k +
          'px ' +
          4 * k +
          'px ' +
          (0.6 + 10 * k) +
          'px rgba(22,12,5,' +
          (0.38 + 0.25 * k) +
          '))',
      }),
    )
  }
}
function layout(f) {
  const t = f / 24,
    shot = edit.shots.findLast((s) => s.at <= t),
    idx = edit.shots.indexOf(shot)
  let n = shot.plate,
    extra = [],
    action = '',
    main = 1
  for (const e of shot.events) {
    if (e.at > t + 0.00001) break
    const p = clamp((t - e.at) / e.d)
    action = e.label
    if (e.mode === 'run') {
      n = Math.round(e.frame + (e.last - e.frame) * p)
      continue
    }
    if (['screed', 'front', 'back', 'joint'].includes(e.mode) || e.mode.startsWith('module')) continue
    if (e.frame == null) continue
    if (shot.style === 'edit' && p >= 0.999) {
      n = e.frame
      continue
    }
    const box = boxes(e.rect),
      move = e.mode === 'out',
      rev = move ? p * p : 1 - ease(p)
    let transform = 'translate(' + e.dx * rev + 'px,' + e.dy * rev + 'px)',
      wipe = 'none',
      alpha = move ? 1 - p ** 2 : clamp(p * 3)
    if (['wipe', 'up', 'trace'].includes(e.mode)) {
      let gap = 1 - p
      wipe =
        e.mode === 'up'
          ? 'inset(' + (box.y + box.h * gap) + 'px 0 0 0)'
          : e.mode === 'trace'
            ? 'inset(0 ' + (720 - box.x - box.w * p) + 'px 0 0)'
            : 'inset(0 0 ' + (1280 - box.y - box.h * p) + 'px 0)'
      alpha = 1
      if (p === 1) wipe = 'none'
    }
    const soft =
      shot.style === 'edit' && e.rect
        ? feather(box, Math.min(31, box.h * 0.19, box.w * 0.17))
        : shot.style === 'fixture' && e.at === 30.25
          ? feather(box, 55)
          : shot.style === 'fixture' && [32.25, 33].includes(e.at)
            ? feather(box, 9)
            : 'none'
    if (move) {
      extra.push({ n, clip: box.clip, transform, wipe, alpha, soft })
      n = e.frame
    } else {
      if (shot.style === 'edit' && e.rect) {
        // Changing viewpoint is a stepped camera cut. Crossfading two different perspectives doubles window edges.
        const shift = [3, 6, 7, 9].includes(idx)
        if (shift) {
          if (p >= 0.45) n = e.frame
        } else extra.push({ n: e.frame, alpha: clamp((p - 0.23) * 1.45) })
      }
      extra.push({ n: e.frame, clip: box.clip, transform, wipe, alpha, soft })
    }
  }
  if (shot.style === 'rough') {
    extra.unshift(
      detail(95, '323 974,392 971,423 1047,341 1051', 'wasteBed', {
        tone: 'brightness(.43)',
        shadow: 'drop-shadow(0 -2px 1px #201912)',
      }),
    )
    buildCovers(t, extra)
  }
  if (idx === 2 && t < 8.70834) {
    // Carry both boards across the cut. Primer can cover only the area actually reached by the stroke.
    const stack = []
    buildCovers(t, stack)
    for (const a of stack) {
      const v = clamp((t - (a.role === 'infill' ? 8 : 8.375)) / 0.333)
      if (v === 1) continue
      if (v > 0) a.wipe = 'inset(0 0 ' + (a.role === 'infill' ? 337 : 1280) * v + 'px 0)'
      extra.push(a)
    }
  }
  if (t >= 27.5 && t < 28.5) panels(t, extra)
  if (t >= 28.5 && t < 28.75 && n === 331) n = 346
  // Keep small capped terminations accessible through the waterproofing and finish.
  // The mounted fixtures cover these positions; the finish is never a blank, sealed socket.
  if ((t >= 7.2083 && t < 12) || (t >= 30 && t < 34)) {
    const ports = [
      [564, 604, 6, '#366382'],
      [581, 605, 6, '#a35632'],
    ]
    if (t >= 7.5833) ports.push([684, 866, 8, '#366382'], [714, 871, 8, '#a35632'])
    const rings = ports
      .map(
        ([x, y, r, c]) =>
          'radial-gradient(ellipse ' +
          r +
          'px ' +
          r * 1.45 +
          'px at ' +
          x +
          'px ' +
          y +
          'px,' +
          c +
          ' 39%,#352d25 55%,#aba295 64%,#4d463b 80%,transparent 100%)',
      )
      .join(',')
    const portLayer = detail(95, null, 'ports', { paint: rings, shadow: 'drop-shadow(2px 3px 2px #2418058f)' })
    if (idx === 8) extra.unshift(portLayer)
    else extra.push(portLayer)
  }

  if (t >= 59.5) action = '亮燈定格'
  if (shot.style === 'fixture' && t >= 31.625 && t < 32.25) action = '鏡櫃與抽氣扇'
  if (shot.style === 'fixture' && t >= 33) action = '層架與綠植'
  return { idx, shot, action, layers: [{ n, alpha: main }, ...extra] }
}
const sheets = Array.from({ length: 1441 }, (_, i) => layout(i))
function warm(f, ahead) {
  const want = new Set()
  for (let i = f; i <= Math.min(1440, f + ahead); i++) for (const a of sheets[i].layers) want.add(a.n)
  for (const n of want) prefetch(n)
  if (refs.size > 45) for (const n of refs.keys()) if (!want.has(n)) refs.delete(n)
  return [...want].map((n) => refs.get(n).ready)
}
function draw(f) {
  player.frame = f
  const { layers, idx, action, shot } = sheets[f],
    t = f / 24
  while (root.childElementCount > layers.length) root.lastChild.remove()
  for (const [i, a] of layers.entries()) {
    if (!root.children[i]) {
      const el = document.createElement('div')
      el.className = 'layer'
      el.innerHTML = '<div class="reveal"><img class="plate" alt=""></div>'
      root.append(el)
    }
    const el = root.children[i],
      mask = el.firstChild,
      img = mask.firstChild
    if (img.dataset.id != a.n) {
      img.dataset.id = a.n
      img.src = prefetch(a.n).img.src
    }
    el.dataset.role = a.role || ''
    el.style.filter = a.shadow || 'none'
    img.style.filter = a.tone || 'none'
    img.style.visibility = a.paint ? 'hidden' : 'visible'
    mask.style.background = a.paint || 'none'
    mask.style.transformOrigin = a.origin || '50% 50%'
    el.style.opacity = a.alpha
    mask.style.maskImage = a.soft || 'none'
    mask.style.maskComposite = 'intersect'
    el.style.clipPath = a.wipe || 'none'
    mask.style.transform = a.transform || 'none'
    mask.style.clipPath = a.clip || 'none'
  }
  const card = cards.find(([a, b]) => a <= t && b > t)
  if (card && $('#type').checked) {
    const intro = card === cards[0]
    caption.className = intro ? 'intro' : ''
    if (caption.dataset.text !== card[2]) {
      caption.innerHTML = card[2] + (intro ? '<small>太子　廣東道</small>' : '')
      caption.dataset.text = card[2]
    }
    caption.style.opacity = clamp(Math.min(t - card[0], card[1] - t) * 5)
  } else caption.style.opacity = 0
  $('output').textContent = pad(Math.floor(t / 60)) + ':' + pad(Math.floor(t) % 60) + '.' + pad(f % 24)
  $('.index').textContent = pad(idx + 1)
  $('#state strong').textContent = shot.label
  $('#hint').textContent = action || '全景'
  scrub.value = f
  const ch = chapters.findLastIndex((c) => c[0] <= t)
  ;[...$('nav').children].forEach((b, i) => b.classList.toggle('current', i === ch))
}
let ctx, track, loopId
function pause() {
  ++player.session
  player.play = false
  player.waiting = false
  cancelAnimationFrame(loopId)
  track?.stop()
  $('#play').textContent = player.frame === 1440 ? '重播' : '播放'
}
function tick() {
  const f = Math.max(player.frame, Math.round(track.time() * 24))
  track.tick()
  if (f >= 1440) {
    draw(1440)
    pause()
    if ($('#loop').checked) play()
    return
  }
  if (f !== player.frame) {
    draw(f)
    if (f % 4 < 2) warm(f, 27)
  }
  loopId = requestAnimationFrame(tick)
}
async function play() {
  if (player.frame === 1440) draw(0)
  const gen = ++player.session
  player.waiting = true
  $('#play').textContent = '準備中'
  try {
    ctx ??= new AudioContext({ latencyHint: 'interactive' })
    const active = ctx.resume()
    track ??= createTrack(ctx)
    const frames = warm(player.frame, 29)
    const ok = await Promise.all([active, track.loaded, ...frames])
    if (gen !== player.session) return
    if (ok.includes(false)) throw Error('所需原畫格未齊全')
    track.mute(0, !$('#music').checked)
    track.mute(1, !$('#foley').checked)
    track.start(player.frame / 24)
    player.waiting = false
    player.play = true
    $('#play').textContent = '暫停'
    tick()
  } catch (e) {
    pause()
    $('#hint').textContent = e.message
    console.error(e)
  }
}
function seek(f, again = false) {
  pause()
  draw(Math.max(0, Math.min(1440, Math.round(f))))
  if (again && player.frame < 1440) play()
}
for (const [s, title] of chapters) {
  const b = document.createElement('button')
  b.innerHTML = '<span class="time">00:' + pad(s) + '</span>' + title
  b.onclick = () => seek(s * 24, true)
  $('nav').append(b)
}
function toggle() {
  player.play || player.waiting ? pause() : play()
}
stage.onclick = $('#play').onclick = toggle
$('#prev').onclick = () => seek(player.frame - 1)
$('#next').onclick = () => seek(player.frame + 1)
$('#full').onclick = () => (document.fullscreenElement ? document.exitFullscreen() : stage.requestFullscreen())
let resume = false
scrub.oninput = () => {
  resume ||= player.play || player.waiting
  seek(+scrub.value)
}
scrub.onchange = () => {
  if (resume && player.frame < 1440) play()
  resume = false
}
$('#music').onchange = (e) => track?.mute(0, !e.target.checked)
$('#foley').onchange = (e) => track?.mute(1, !e.target.checked)
$('#type').onchange = () => draw(player.frame)
document.addEventListener('keydown', (e) => {
  if (e.ctrlKey || e.altKey || e.metaKey) return
  if (e.code === 'Space') {
    e.preventDefault()
    if (!e.repeat) toggle()
  }
  if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
    e.preventDefault()
    seek(player.frame + (e.key === 'ArrowLeft' ? -1 : 1) * (e.shiftKey ? 12 : 1))
  }
  if (e.key === 'f') $('#full').click()
  if (e.key === 'Enter' && e.target === stage) toggle()
})
document.addEventListener('visibilitychange', () => {
  if (document.hidden) pause()
})
new ResizeObserver(() => {
  const scale = Math.min(stage.clientWidth / 720, stage.clientHeight / 1280)
  film.style.transform = 'scale(' + scale + ')'
  stage.style.setProperty('--px', (stage.clientWidth - 720 * scale) / 2 + 'px')
  stage.style.setProperty('--py', (stage.clientHeight - 1280 * scale) / 2 + 'px')
}).observe(stage)
draw(0)
warm(0, 28)
