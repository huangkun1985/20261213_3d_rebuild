// Good Times by Alex-Productions. Source and attribution in video/rehearsal/music.txt.
// The player schedules directly on the audio device clock. No soundtrack or video bounce.
function createTrack(ctx) {
  let buses,
    master,
    noise,
    musicLevel,
    playing = [],
    index = 0,
    base
  const notes = [],
    buffers = {},
    mutes = [false, false],
    R = ctx.sampleRate
  const bus = (target, gain = 1) => {
    const g = ctx.createGain()
    g.gain.value = gain
    g.connect(target)
    return g
  }
  const limiter = ctx.createDynamicsCompressor()
  Object.assign(limiter.threshold, { value: -10 })
  limiter.knee.value = 6
  limiter.ratio.value = 7
  limiter.attack.value = 0.002
  limiter.release.value = 0.144
  const meter = ctx.createAnalyser()
  meter.fftSize = 2048
  limiter.connect(meter)
  meter.connect(ctx.destination)
  master = bus(limiter, 1.04)
  let seed = 98765
  const rnd = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  noise = ctx.createBuffer(1, R * 2, R)
  let a = noise.getChannelData(0)
  for (let i = 0; i < a.length; i++) a[i] = rnd() * 2 - 1
  const loaded = Promise.all(
    Object.entries(clips).map(async ([name, b64]) => {
      const bin = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0))
      buffers[name] = await ctx.decodeAudioData(bin.buffer)
    }),
  )
  function arm() {
    buses = mutes.map((m) => bus(master, m ? 0 : 1))
    musicLevel = bus(buses[0], 0.49)
    buses[1].gain.value = mutes[1] ? 0 : 0.21
  }
  // A single continuous guitar phrase. The final chord falls at 56 s as the living room lights come on.
  function startMusic(from) {
    const src=ctx.createBufferSource()
    src.buffer=buffers.goodTimes
    const t=base+from, end=base+60
    const g=bus(musicLevel,0)
    src.connect(g)
    g.gain.setValueAtTime(0,t)
    g.gain.linearRampToValueAtTime(1,t+Math.min(0.024,(end-t)/3))
    g.gain.setValueAtTime(1,end-Math.min(0.05,(end-t)/3))
    g.gain.linearRampToValueAtTime(0,end)
    src.start(t,72+from,60-from)
    playing.push(src)
  }
  function hit(
    t,
    len,
    type,
    v,
    f,
    end,
    cut,
    pan = 0,
    group = 0,
    attack = 0.002,
    send = 0,
    offset = 0,
    lpEnd = 0,
  ) {
    const raw = type === 'noise' || buffers[type]
    const src = raw ? ctx.createBufferSource() : ctx.createOscillator()
    if (raw) {
      src.buffer = type === 'noise' ? noise : buffers[type]
      src.playbackRate.value = f
    } else {
      src.type = type
      src.frequency.setValueAtTime(f, t)
      if (end) src.frequency.exponentialRampToValueAtTime(end, t + Math.min(0.109, len * 0.83))
    }
    let tail = src
    if (cut) {
      const filter = ctx.createBiquadFilter()
      filter.type = cut < 0 ? 'highpass' : 'lowpass'
      filter.frequency.setValueAtTime(Math.abs(cut), t)
      if (lpEnd) filter.frequency.exponentialRampToValueAtTime(lpEnd, t + len * 0.76)
      tail.connect(filter)
      tail = filter
    }
    const gain = ctx.createGain(),
      p = ctx.createStereoPanner()
    p.pan.value = pan
    let env = gain.gain
    env.setValueAtTime(0.00001, t)
    env.linearRampToValueAtTime(v, t + attack)
    if (type === 'sawtooth' || type === 'triangle') env.linearRampToValueAtTime(v * 0.57, t + len * 0.53)
    env.exponentialRampToValueAtTime(0.00001, t + len)
    tail.connect(gain)
    gain.connect(p)
    p.connect(buses[group])

    if (raw) src.start(t, offset)
    else src.start(t)
    src.stop(t + len + 0.01)
    playing.push(src)
  }
  const note = (at, fn, group = 0) => notes.push({ at, fn, group })
  // Each removal has a grab, variable-length scrape and a spatially separated release.
  for (const e of edit.events) {
    if (!e.sound) continue
    let n =
      e.mode === 'run' && e.sound !== 'brush'
        ? Math.round(e.d / (e.sound === 'board' ? 0.25 : 0.1875))
        : e.mode === 'run'
          ? 6
          : 1
    for (let j = 0; j < n; j++) {
      const s = e.sound,
        dir = (j % 2 ? 1 : -1) * 0.28,
        rate = 0.91 + 0.22 * rnd(),
        offset = rnd() * 0.63
      const at = e.at + (j * e.d) / n
      note(
        at,
        (t) => {
          const fx = (dt, len, name, v, pitch, cut, pan, attack = 0.002, off = 0, sweep = 0) =>
            hit(t + dt, len, name, v, pitch, 0, cut, pan, 1, attack, 0, off, sweep)
          const snap = (dt, vol = 0.32) => fx(dt, 0.187, 'door2', vol, 1.25 * rate, 3100, dir)
          if (s === 'panel') {
            fx(0.015, 0.264, 'noise', 0.094, 1, 1390, -0.1, 0.118, offset, 570)
            fx(0.143, 0.23, 'door2', 0.41, 0.95 * rate, 2600, dir)
          } else if (['pull', 'strip', 'scrape'].includes(s)) {
            const big = s !== 'strip'
            fx(0, 0.158, 'door1', 0.49, rate * 1.38, 5800, -0.16, 0.002, 0.188)
            fx(0.01, big ? 0.364 : 0.21, 'noise', 0.28, 1, 900, 0.3, 0.081, offset, 5350)
            fx(0.092, big ? 0.274 : 0.154, 'door6', 0.61, 1.22 * rate, 4800, 0.27, 0.004, 0.463)
          } else if (s === 'brush' || s === 'cloth' || s === 'soft') {
            fx(0, 0.38, 'noise', s === 'brush' ? 0.145 : 0.092, 1, 3700, dir, 0.064, offset, 421)
            if (s !== 'brush') {
              snap(0.125, 0.18)
            }
          } else if (s === 'switch' || s === 'click' || s === 'check') {
            fx(0.04, 0.12, 'light_switch_turn_on', 0.17, rate, 4200, 0.16, 0.002, 0.079)
          } else if (s === 'water' || s === 'drain') {
            fx(
              0,
              s === 'water' ? 0.84 : 0.29,
              'fill',
              0.68,
              s === 'water' ? 1.07 : 0.72,
              5500,
              0.16,
              0.054,
              0.137,
            )
          } else {
            snap(0.024, s === 'board' ? 0.37 : 0.48)
            if (s === 'board') fx(0.078, 0.129, 'door1', 0.258, 1.98 * rate, 3000, 0.22, 0.002, 0.2)
          }
        },
        1,
      )
    }
  }
  note(57.625, (t) => hit(t, 0.14, 'light_switch_turn_on', 0.17, 1, 0, 4000, 0.22, 1, 0.001, 0, 0.08), 1)
  notes.sort((a, b) => a.at - b.at)
  function stop() {
    const t = ctx.currentTime
    for (const b of buses || []) {
      b.gain.cancelScheduledValues(t)
      b.gain.setTargetAtTime(0, t, 0.004)
    }
    for (const src of playing) src.stop(t + 0.022)
    const g = buses
    setTimeout(() => {
      g?.forEach((b) => b.disconnect())
    }, 90)
    playing = []
  }
  function start(from) {
    stop()
    arm()
    base = ctx.currentTime + 0.055 - from
    startMusic(from)
    index = notes.findIndex((n) => n.at >= from - 0.0001)
    if (index < 0) index = notes.length
    tick()
  }
  function tick() {
    while (index < notes.length && base + notes[index].at < ctx.currentTime + 0.35) {
      let n = notes[index++]
      if (base + n.at > ctx.currentTime - 0.015) n.fn(Math.max(ctx.currentTime, base + n.at))
    }
  }
  return {
    loaded,
    start,
    stop,
    tick,
    meter,
    notes,
    time: () => ctx.currentTime - base,
    mute(i, value) {
      mutes[i] = value
      if (buses) buses[i].gain.setTargetAtTime(value ? 0 : i === 1 ? 0.21 : 1, ctx.currentTime, 0.01)
    },
  }
}
