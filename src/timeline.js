import {
  Play,
  Pause,
  StepBack,
  StepForward,
  ChevronDown,
  ChevronsUp,
  RotateCcw,
  Clapperboard,
  Repeat1,
} from 'lucide'
const stops = [
  ['原況', '舊居原況', '保留原有兩房間隔，從放盤時的空置單位開始。'],
  ['毛坯', '清拆至毛坯', '拆去舊設備、室內門和飾面，保留結構及外窗。'],
  ['水電', '水電預埋', '按燈位和插座布置線管，廚廁預留供排水接點。'],
  ['泥水', '找平與防水', '修補牆地面，廚廁鋪設防水層，試水後才貼磚。'],
  ['鋪磚', '廚廁鋪磚', '逐排貼上淺色牆磚，地面改用啞光石紋磚。'],
  ['木工', '門套與天花', '安裝天花收邊、室內門套及浴室雙摺門。'],
  ['刮白', '批灰與油漆', '牆身批灰、打磨及上漆，兩間睡房各配一面色牆。'],
  ['木地板', '橡木地板', '從窗邊逐行鋪至門口，再沿牆裝上踢腳線。'],
  ['廚衛', '廚櫃與潔具', '組裝廚櫃及檯面，安裝洗面盆、坐廁與龍頭。'],
  ['電器', '燈具與電器', '裝上掣面、燈具、冷氣和廚衛電器，逐項試用。'],
  ['家具', '家具進場', '客飯廳放入梳化和餐桌，主人房配雙人床，兒童房設書桌。'],
  ['入伙', '兩房新居', '掛畫、床品與植栽就位。進入房間，看看一家三口的新居。'],
]
export function timeline(svg, change, layout, focus) {
  const host = document.createElement('section')
  host.id = 'timeline'
  host.setAttribute('aria-label', '裝修歷程')
  document.body.append(host)
  const last = stops.length - 1
  const button = (id, label, asset) =>
    `<button id="${id}" title="${label}" aria-label="${label}">${svg(asset)}</button>`
  host.innerHTML = `<button id="unfold" aria-label="展開裝修歷程">${svg(ChevronsUp)}裝修歷程<span></span></button>
 <div id="deck"><div class="transport">
 ${button('playBuild', '播放裝修延時', Play)}
 <div class="chapter"><div><b>裝修歷程</b><span id="stepCount"></span><strong id="work"></strong></div><div id="scope"></div></div>
 <select id="workMenu" aria-label="選擇裝修階段">${stops.map(([n, h], i) => `<option value="${i}">${String(i + 1).padStart(2, '0')}　${h}</option>`).join('')}</select>
 <button id="director" aria-label="跟隨工序切換房間" title="跟隨工序切換房間" aria-pressed="false">${svg(Clapperboard)}<span>跟隨工序</span></button>
 <button id="rehearse" aria-label="重播本段" title="只重播所選工序">${svg(Repeat1)}<span>重播本段</span></button>
 <div class="shuttle">${button('backBuild', '上一階段', StepBack)}${button('nextBuild', '下一階段', StepForward)}</div>
 <select id="rate" aria-label="延時播放速度" title="延時播放速度"><option value=".5">0.5×</option><option selected value="1">1×</option><option value="2">2×</option><option value="4">4×</option></select>
 ${button('collapseBuild', '收起裝修歷程', ChevronDown)}
 </div><div id="scrub">
 <input type="range" min="0" max="11" step=".001" value="0" aria-label="裝修進度" id="progress">
 <div class="stopList">${stops.map(([name, title], i) => `<button data-step="${i}" aria-label="${title}" title="${title}">${name}</button>`).join('')}</div>
 </div></div>`
  const $ = (id) => host.querySelector('#' + id)
  const nodes = [...host.querySelectorAll('[data-step]')]
  let target = last,
    follow = false,
    shot = -1
  const cuts = [
    [0, 0],
    [2.44, 4],
    [4.09, 0],
    [7.02, 3],
    [8.03, 4],
    [9.02, 2],
    [9.97, 1],
    [10.66, 0],
  ]
  function direct() {
    if (!follow) return
    const next = cuts.findLastIndex(([at]) => v >= at)
    if (next !== shot) {
      shot = next
      focus(cuts[next][1])
    }
  }
  let v = 0,
    running = false,
    index = -1,
    expanded = true,
    oldLabel = '',
    suspended = false
  function draw() {
    const step = Math.ceil(v)
    $('progress').value = v
    host.style.setProperty('--filled', (v / last) * 100 + '%')
    const label = running ? '暫停' : v === last ? '重播裝修延時' : '播放裝修延時'
    if (label !== oldLabel) {
      oldLabel = label
      $('playBuild').title = $('playBuild').ariaLabel = label
      $('playBuild').innerHTML = svg(running ? Pause : v === last ? RotateCcw : Play)
    }
    if (index !== step) {
      index = step
      $('stepCount').textContent = String(step + 1).padStart(2, '0') + ' / 12'
      $('work').textContent = stops[step][1]
      $('scope').textContent = stops[step][2]
      $('workMenu').value = step
      $('progress').setAttribute('aria-valuetext', stops[step][1])
      $('unfold').querySelector('span').textContent = stops[step][0]
      nodes.forEach((b, i) => {
        b.classList.toggle('done', i < step)
        b.setAttribute('aria-current', i === step ? 'step' : 'false')
      })
    }
    $('rehearse').disabled = v === 0
    $('backBuild').disabled = v === 0
    $('nextBuild').disabled = v === last
  }
  function go(t, auto = false) {
    v = Math.min(last, Math.max(0, t))
    if (!auto) target = last
    v = Math.min(target, v)
    running = auto && v < target
    change(v)
    direct()
    draw()
  }
  function show(value) {
    expanded = value
    host.classList.toggle('folded', !expanded)
    document.body.classList.toggle('buildingSteps', expanded)
    layout()
  }
  $('backBuild').onclick = () => go(Math.ceil(v) - 1)
  $('nextBuild').onclick = () => go(Math.floor(v) + 1)
  $('playBuild').onclick = () => {
    target = last
    go(v === last ? 0 : v, !running)
  }
  $('rehearse').onclick = () => {
    target = Math.ceil(v)
    go(target - 1, true)
  }
  $('director').onclick = () => {
    follow = !follow
    $('director').setAttribute('aria-pressed', String(follow))
    shot = -1
    direct()
  }
  $('collapseBuild').onclick = () => show(false)
  $('unfold').onclick = () => show(true)
  $('progress').oninput = (e) => go(+e.target.value)
  $('workMenu').onchange = (e) => go(+e.target.value)
  nodes.forEach((b, i) => (b.onclick = () => go(i)))
  document.body.classList.add('buildingSteps')
  draw()
  return {
    free() {
      follow = false
      shot = -1
      $('director').setAttribute('aria-pressed', 'false')
    },
    get value() {
      return v
    },
    get playing() {
      return running
    },
    panel(open) {
      suspended = open
      if (suspended && running) {
        running = false
        draw()
      }
    },
    tick(seconds) {
      if (running && !suspended && !document.hidden)
        go(v + (Math.min(0.18, seconds) * Number($('rate').value)) / 4.5, true)
    },
  }
}
