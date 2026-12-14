const $ = (id) => document.getElementById(id)
const rooms = [
  ['客廳', 'Salon', 0, 55, '日光從窗邊長櫈延伸到亞麻沙發，照亮橡木地板。', 'M0 0H98V205H0Z'],
  ['主睡房', 'Bedroom-A', 2, 60, '橡木格柵沿床頭展開，兩盞小燈留給睡前閱讀。', 'M98 104H200V210H98Z'],
  ['兒童房', 'Bedroom-B', 1, 55, '窗邊書桌接着矮床，房間中央留給孩子玩耍。', 'M98 0H200V104H98Z'],
  ['廚房', 'Kitchen', 3, 42, '水槽設在窗下，備餐枱和爐具沿牆排開。', 'M38 205H98V274H38Z'],
  ['浴室', 'Bath', 4, 56, '窄身洗手櫃靠牆，窗下的綠磚呼應廚櫃色調。', 'M98 210H200V274H98Z'],
]
const imagePath = (i) => '../renders/' + rooms[i][1] + '-preview.jpg'
const less = matchMedia('(prefers-reduced-motion: reduce)')
let current = 0,
  request = 0,
  fade
const shot = $('still'),
  layer = $('next'),
  tour = $('tour'),
  tourURL = tour.getAttribute('href')
for (const [i, [name, , , , , path]] of rooms.entries()) {
  let b = document.createElement('button'),
    img = document.createElement('img'),
    text = document.createElement('span')
  img.alt = ''
  img.src = imagePath(i)
  text.textContent = name
  b.append(img, text)
  b.onclick = () => choose(i)
  $('thumbs').append(b)
  const area = document.createElementNS('http://www.w3.org/2000/svg', 'path')
  area.setAttribute('d', path)
  area.setAttribute('tabindex', '0')
  area.setAttribute('role', 'button')
  area.setAttribute('aria-label', name)
  const title = document.createElementNS('http://www.w3.org/2000/svg', 'title')
  title.textContent = name
  area.append(title)
  area.onclick = () => {
    if ($('toggle-map').getAttribute('aria-expanded') === 'true') $('toggle-map').focus()
    choose(i)
  }
  area.onkeydown = (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault()
      area.onclick()
    }
  }
  $('zones').append(area)
}
function mapOpen(open) {
  document.querySelector('aside').classList.toggle('open', open)
  $('toggle-map').setAttribute('aria-expanded', String(open))
}
function describe(i) {
  const [name, key, id, pos, detail] = rooms[i]
  $('name').textContent = name
  $('note').textContent = detail
  document.title = '午光 ｜ ' + name + ' · 太子唐樓'
  tour.href = tourURL + '?room=' + id
  for (const group of [$('thumbs'), $('zones')])
    Array.from(group.children).forEach((b, n) => b.setAttribute('aria-pressed', String(i === n)))
}
async function choose(value, record = true) {
  const i = (current = (value + rooms.length) % rooms.length),
    token = ++request
  mapOpen(false)
  const [name, key, id, pos, detail] = rooms[i]
  if (record) history.replaceState(null, '', '#' + key)
  const img = $('thumbs').children[i].querySelector('img')
  try {
    await img.decode()
  } catch {
    if (token === request) $('note').textContent = '圖片未能載入，請再點一下縮圖。'
    return
  }
  if (token !== request) return
  fade?.cancel()
  describe(i)
  layer.src = img.src
  layer.style.setProperty('--pos', pos + '%')
  if (!less.matches && shot.src !== img.src) {
    fade = layer.animate([{ opacity: 0 }, { opacity: 1 }], {
      duration: 380,
      easing: 'ease-out',
      fill: 'forwards',
    })
    try {
      await fade.finished
    } catch {
      return
    }
  }
  if (token !== request) return
  shot.src = img.src
  shot.style.setProperty('--pos', pos + '%')
  shot.alt = name + '。' + detail
  fade?.cancel()
}
describe(0)
const hashRoom = () =>
  choose(
    Math.max(
      0,
      rooms.findIndex((r) => r[1] === location.hash.slice(1)),
    ),
    false,
  )
window.addEventListener('hashchange', hashRoom)
hashRoom()
$('prev').onclick = () => choose(current - 1)
$('forward').onclick = () => choose(current + 1)
$('toggle-map').onclick = () => mapOpen($('toggle-map').getAttribute('aria-expanded') !== 'true')
$('info').onclick = $('about').onclick = () => {
  mapOpen(false)
  $('infoBox').showModal()
}
const video = document.querySelector('video')
$('film').onclick = () => {
  mapOpen(false)
  $('filmBox').showModal()
  if (!video.src) video.src = video.dataset.src
  video.play().catch(() => {})
}
$('filmBox').onclose = () => video.pause()
for (const box of document.querySelectorAll('dialog')) {
  box.querySelector('button').onclick = () => box.close()
  box.onclick = (e) => {
    if (e.target === box) {
      const r = box.getBoundingClientRect()
      if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) box.close()
    }
  }
}
function focusImage(on) {
  mapOpen(false)
  document.querySelector('main').classList.toggle('focus', on)
  $('expand').setAttribute('aria-pressed', String(on))
  $('back').hidden = !on
  $(on ? 'back' : 'expand').focus()
}
$('expand').onclick = () => focusImage(true)
$('back').onclick = () => focusImage(false)
window.addEventListener('keydown', (e) => {
  if (document.querySelector('dialog[open]') || e.metaKey || e.ctrlKey || e.altKey) return
  if (e.key === 'Escape') {
    mapOpen(false)
    if (!$('back').hidden) focusImage(false)
  }
  if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
    e.preventDefault()
    choose(current + (e.key === 'ArrowRight' ? 1 : -1))
  }
})
let start
$('scene').onpointerdown = (e) => {
  start = [e.clientX, e.clientY]
  $('scene').setPointerCapture(e.pointerId)
  mapOpen(false)
}
$('scene').onpointerup = (e) => {
  if (!start) return
  const dx = e.clientX - start[0],
    dy = e.clientY - start[1]
  start = null
  if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.4) choose(current + (dx < 0 ? 1 : -1))
}
$('scene').ondragstart = () => false
