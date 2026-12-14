import * as T from 'three'
import door1 from '../assets/sfx/door1.mp3'
import door2 from '../assets/sfx/door2.mp3'
import door3 from '../assets/sfx/door3.mp3'
import door6 from '../assets/sfx/door6.mp3'
import latch from '../assets/sfx/light_switch_turn_on.mp3'
import unlatch from '../assets/sfx/light_switch_turn_off.mp3'
import flush from '../assets/sfx/flush.mp3'
import fill from '../assets/sfx/fill.mp3'
import ac from '../assets/sfx/aircon.mp3'
import fan from '../assets/sfx/extractor.mp3'
import hood from '../assets/sfx/hood.mp3'

// Decode embedded CC0 recordings after the first user gesture. No external requests.
// See assets/sfx/CREDITS.md for original files and adaptations.
const clips = { door1, door2, door3, door6, latch, unlatch, flush, fill, ac, fan, hood }
const loopLevel = { ac: 0.36, fan: 0.38, hood: 0.35 }
const sources = {
  ac: [49.8, 102, 239, 0.056, 0.035],
  fan: [48, 130, 430, 0.05, 0.021],
  hood: [98, 193, 670, 0.046, 0.016],
  heater: [49.9, 165, 981, 0.01, 0.004],
  stove: [99.9, 388, 1265, 0.013, 0.007],
  kettle: [101, 700, 2180, 0.032, 0.005],
}

export function createSound({ components, live, feedsOn }) {
  let ctx,
    master,
    bath,
    noise,
    enabled = true,
    camera,
    inside = false,
    last = -1
  const samples = new Map(),
    voices = new Map()
  const right = new T.Vector3(),
    delta = new T.Vector3()
  const assign = (param, value, lag = 0.026) => param.setTargetAtTime(value, ctx.currentTime, lag)
  const now = () => ctx.currentTime
  function gain(to, level = 1) {
    const node = ctx.createGain()
    node.gain.value = level
    node.connect(to)
    return node
  }
  function filter(to, kind, freq, q = 0.77) {
    const n = ctx.createBiquadFilter()
    n.type = kind
    n.frequency.value = freq
    n.Q.value = q
    n.connect(to)
    return n
  }
  function loopSeam(buffer) {
    const size = Math.floor(0.2 * buffer.sampleRate),
      src = buffer.getChannelData(0)
    const out = ctx.createBuffer(1, src.length - size, buffer.sampleRate)
    const dest = out.getChannelData(0)
    dest.set(src.subarray(size))
    for (let i = 0; i < size; i++) {
      const j = dest.length - size + i,
        a = (i / size) * Math.PI * 0.5
      dest[j] = Math.cos(a) * dest[j] + Math.sin(a) * src[i]
    }
    return out
  }
  function load(id, data) {
    try {
      const bin = atob(data.slice(data.indexOf(',') + 1))
      return ctx
        .decodeAudioData(Uint8Array.from(bin, (c) => c.charCodeAt(0)).buffer)
        .then((b) => (id === 'fill' || loopLevel[id] ? loopSeam(b) : b))
        .catch(() => null)
    } catch {
      return Promise.resolve(null)
    }
  }
  function unlock() {
    const Engine = window.AudioContext || window.webkitAudioContext
    if (!Engine || !enabled) return
    if (!ctx) {
      ctx = new Engine({ latencyHint: 'interactive' })
      const protect = ctx.createDynamicsCompressor()
      protect.threshold.value = -13
      protect.ratio.value = 5
      protect.attack.value = 0.003
      protect.release.value = 0.19
      protect.connect(ctx.destination)
      master = gain(protect, 0.65)
      // Short stereo bathroom reflections. Direct sounds stay localised.
      const ir = ctx.createBuffer(2, Math.floor(ctx.sampleRate * 0.46), ctx.sampleRate)
      for (let ch = 0; ch < 2; ch++) {
        const a = ir.getChannelData(ch)
        for (let i = Math.round(ctx.sampleRate * 0.011); i < a.length; i++)
          a[i] = (Math.random() * 2 - 1) * Math.exp((-7 * i) / a.length)
      }
      bath = ctx.createConvolver()
      bath.buffer = ir
      bath.connect(gain(master, 0.23))
      noise = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 3.4), ctx.sampleRate)
      const a = noise.getChannelData(0)
      for (let i = 0; i < a.length; i++) a[i] = Math.random() * 2 - 1
      for (const [id, url] of Object.entries(clips)) samples.set(id, load(id, url))
    }
    if (ctx.state !== 'running') ctx.resume().catch(() => {})
  }
  function mute() {
    const on = enabled && !document.hidden
    if (!ctx) return
    assign(master.gain, on ? 0.65 : 0, 0.018)
    if (!on) {
      for (const v of [...voices.values()]) finish(v, 0.018)
    } else if (ctx.state === 'suspended') ctx.resume().catch(() => {})
    last = -1
  }
  document.addEventListener('visibilitychange', mute)
  function setEnabled(on) {
    enabled = Boolean(on)
    if (enabled) unlock()
    mute()
  }
  function locate(v) {
    if (!camera || !v) return
    if (v.d.g) v.d.g.getWorldPosition(delta)
    else delta.set(...(v.d.position || [2.4, 1, 3.4]))
    delta.sub(camera.position)
    const distance = delta.length()
    delta.normalize()
    right.setFromMatrixColumn(camera.matrixWorld, 0)
    const scale = inside ? 1 / (1 + 0.22 * Math.pow(Math.max(0, distance - 0.68), 1.45)) : 0.72
    assign(v.level.gain, scale)
    assign(v.filter.frequency, inside ? Math.max(1800, 14500 / (1 + distance * 0.44)) : 8600)
    if (v.pan) assign(v.pan.pan, T.MathUtils.clamp(delta.dot(right) * (inside ? 0.91 : 3.2), -0.91, 0.91))
  }
  function voice(d, key = d.id) {
    const prev = voices.get(key)
    if (prev) finish(prev, 0.05)
    const pan = ctx.createStereoPanner?.()
    if (pan) pan.connect(master)
    const level = gain(pan || master)
    if (d.room === 4) level.connect(bath)
    const lp = filter(level, 'lowpass', 11000, 0.6)
    const v = { d, key, pan, level, filter: lp, bus: gain(lp), nodes: [], motor: [], air: [], since: now() }
    voices.set(key, v)
    locate(v)
    return v
  }
  function finish(v, lag = 0.065) {
    if (v.ended) return
    v.ended = true
    voices.delete(v.key)
    assign(v.bus.gain, 0, lag)
    if (v.drive) assign(v.drive.playbackRate, 0.37, 0.31)
    for (const source of v.nodes) {
      try {
        source.stop(now() + lag * 5 + 0.02)
      } catch {}
    }
    setTimeout(
      () => {
        v.bus.disconnect()
        v.level.disconnect()
        v.pan?.disconnect()
      },
      Math.ceil(5200 * lag + 95),
    )
  }
  function source(v, node, to, time, duration) {
    node.connect(to)
    v.nodes.push(node)
    node.start(time)
    if (duration) node.stop(time + duration)
    return node
  }
  function hiss(v, frequency, volume, q = 1.4, loop = false, delay = 0, duration = 0.06) {
    const out = gain(v.bus, volume)
    const band = filter(out, 'bandpass', frequency, q)
    const n = ctx.createBufferSource()
    n.buffer = noise
    n.loop = loop
    n.playbackRate.value = 0.93 + 0.14 * Math.random()
    let time = now() + delay
    if (!loop) {
      out.gain.setValueAtTime(volume, time)
      out.gain.exponentialRampToValueAtTime(0.00001, time + duration)
    }
    source(v, n, band, time, loop ? 0 : duration + 0.012)
    return { out, band }
  }
  function thud(v, freq, vol, decay, delay = 0) {
    const time = now() + delay,
      o = ctx.createOscillator(),
      a = gain(v.bus, vol)
    o.frequency.setValueAtTime(freq, time)
    o.frequency.exponentialRampToValueAtTime(freq * 0.48, time + decay)
    a.gain.setValueAtTime(vol, time)
    a.gain.exponentialRampToValueAtTime(0.00002, time + decay)
    source(v, o, a, time, decay + 0.008)
  }
  function play(v, id, level, rate = 1, delay = 0, loop = false) {
    samples.get(id)?.then((buffer) => {
      if (v.ended || !enabled || document.hidden) return
      if (!buffer) {
        hiss(v, 1450, 0.075, 1, false, delay, 0.1)
        return
      }
      const node = ctx.createBufferSource()
      node.loop = loop
      node.buffer = buffer
      node.playbackRate.value = rate
      const out = gain(v.bus, level)
      if (loop && id === 'fill') v.fill = { node, out }
      else if (loop) v.drive = node
      source(v, node, out, Math.max(now(), v.since + delay))
    })
  }
  function impulse(d) {
    const v = voice(d, '!' + d.id)
    setTimeout(() => finish(v), 1600)
    return v
  }
  function click(v, on, rate = 1, level = 0.35, delay = 0) {
    play(v, on ? 'latch' : 'unlatch', level * (on ? 0.67 : 1), rate * (0.98 + Math.random() * 0.04), delay)
    thud(v, 242 * rate, 0.035, 0.064, delay)
  }
  function action(d) {
    if (!ctx || !enabled || document.hidden || !d) return
    const v = impulse(d),
      on = !!d.on
    if (d.kind === 'door') {
      const fold = d.room === 4,
        entry = d.room === 5
      if (fold) {
        // Two guide rollers move down a short rail, then the folded panels meet the stop.
        click(v, on, 1.18, 0.28)
        hiss(v, 1240, 0.18, 0.8, false, 0.044, 0.82)
        hiss(v, 301, 0.26, 1.95, false, 0.073, 0.76)
        for (let i = 0; i < 6; i++) thud(v, 238 + i * 14, 0.027, 0.048, 0.095 + i * 0.048)
        play(v, 'door3', 0.25, 1.32, 0.32)
        click(v, !on, 1.36, 0.13, 0.41)
      } else {
        const pitch = entry ? 0.78 : d.room === 3 ? 1.12 : 0.98
        play(v, on ? 'door1' : 'door2', entry ? 0.69 : 0.51, pitch, on ? 0 : 0.2)
        if (!on) thud(v, entry ? 106 : 154, 0.12, 0.21, 0.27)
        hiss(v, 490, 0.071, 4, false, 0.078, 0.59)
      }
    } else if (d.kind === 'window') {
      click(v, on, 1.39, 0.35)
      hiss(v, 1310, 0.086, 1, false, 0.052, 0.58)
      play(v, on ? 'door3' : 'door6', 0.21, 1.58, on ? 0.043 : 0.21)
      thud(v, 442, 0.042, 0.098, 0.29)
    } else if (d.kind === 'pin') {
      hiss(v, on ? 1630 : 980, 0.145, 1.3, false, 0, 0.2)
      click(v, on, 0.9, 0.4, 0.055)
      click(v, !on, 1.32, 0.21, 0.103)
    } else if (d.kind === 'tap') {
      hiss(v, 1880, 0.028, 2, false, 0, 0.22)
      thud(v, on ? 390 : 286, 0.026, 0.075)
      if (!on && feedsOn.water) {
        thud(v, 1540, 0.024, 0.067, 0.18)
        thud(v, 1150, 0.013, 0.05, 0.32)
      }
    } else if (d.kind === 'wc') {
      click(v, true, 0.72, 0.37)
      const current = voices.get(d.id)
      if (current) finish(current, 0.022)
    } else {
      const rate = d.kind === 'light' ? 1 : d.kind === 'plug' ? 1.16 : d.id === 'kettle' ? 0.81 : 1.24
      click(v, on, rate, d.kind === 'light' ? 0.48 : 0.32)
      if (d.kind === 'plug' || d.id === 'kettle') thud(v, 360, 0.03, 0.07, 0.024)
    }
    last = -1
  }
  function breaker(key) {
    if (!ctx || !enabled || document.hidden) return
    const water = key === 'water' || key === 'flush'
    const v = impulse({
      id: 'feed' + key,
      room: water ? 3 : 5,
      position: water ? [0.18, 0.55, 6.7] : [2.32, 2.12, 6.58],
    })
    if (water) {
      hiss(v, 506, 0.165, 3, false, 0, 0.38)
      thud(v, 260, 0.028, 0.08, 0.15)
    } else {
      click(v, feedsOn[key], 0.72, 0.52)
      play(v, 'door3', 0.19, 1.5, 0.045)
    }
    last = -1
  }
  function speed(d) {
    if (!ctx || !enabled || document.hidden || !d) return
    click(impulse(d), true, 1.31, 0.22)
    last = -1
  }
  function sustain(d) {
    const v = voice(d)
    v.bus.gain.value = 0
    if (d.kind === 'wc') {
      play(v, 'flush', 0.62)
      assign(v.bus.gain, 1, 0.012)
    } else if (d.kind === 'tap') {
      const shower = d.id === 'shower'
      play(v, 'fill', shower ? 0.34 : 0.51, shower ? 1.16 : d.room === 3 ? 1.02 : 0.89, 0, true)
      const a = hiss(v, shower ? 4230 : 1750, shower ? 0.046 : 0.026, 0.78, true)
      const b = hiss(v, shower ? 915 : 436, 0.045, 2.5, true)
      v.air.push(a, b)
      const tremolo = ctx.createOscillator()
      tremolo.frequency.value = shower ? 16.33 : 9.86
      source(v, tremolo, gain(b.out.gain, 0.012), now())
    } else {
      const id = sources[d.kind] ? d.kind : d.id
      const [fundamental, blade, whoosh, rawNoise, rawTone] = sources[id]
      // Fade in the recording from rest, retaining a quiet procedural motor layer.
      const hasField = !!loopLevel[id]
      if (hasField) play(v, id, loopLevel[id], 0.65, 0, true)
      const intensity = rawNoise * (hasField ? 0.43 : 1),
        buzz = rawTone * (hasField ? 0.23 : 1)
      // The body and fan pass tones are paired with broad air bands and bearing flutter.
      for (let [hz, amt] of [
        [fundamental, buzz * 0.39],
        [blade, buzz * 0.5],
        [blade * 2.013, buzz * 0.12],
        [blade * 3.01, buzz * 0.05],
      ]) {
        const tone = ctx.createOscillator()
        tone.frequency.value = hz * 0.43
        v.motor.push([tone, hz])
        source(v, tone, gain(v.bus, amt), now())
      }
      const a = hiss(v, whoosh, intensity, 0.71, true)
      const b = hiss(v, whoosh * 2.7, intensity * 0.57, 0.89, true)
      const c = hiss(v, blade, intensity, 3.2, true)
      v.air.push(a, b, c)
      const wobble = ctx.createOscillator()
      wobble.frequency.value = d.kind === 'fan' ? 3.34 : d.id === 'kettle' ? 7.87 : 1.12
      source(v, wobble, gain(a.out.gain, intensity * 0.18), now())
    }
    return v
  }
  function update(cam, indoors) {
    camera = cam
    inside = indoors
    if (!ctx || !enabled || document.hidden || !camera || now() - last < 0.033) return
    last = now()
    for (let d of components) {
      if (d.kind !== 'tap' && d.kind !== 'wc' && !sources[d.kind] && !sources[d.id]) continue
      const on = live(d) && (d.kind !== 'heater' || feedsOn.water)
      let v = voices.get(d.id)
      if (!on) {
        if (v) finish(v, d.kind === 'tap' ? 0.044 : d.kind === 'wc' ? 0.065 : 0.16)
        continue
      }
      if (!v) v = sustain(d)
      if (d.kind === 'tap') {
        const flow = Math.sqrt(Number(d.on) / 100)
        assign(v.bus.gain, flow, 0.068)
        assign(v.air[0].band.frequency, (d.id === 'shower' ? 3690 : 2010) * (0.65 + 0.55 * flow))
        if (v.fill)
          assign(
            v.fill.node.playbackRate,
            (0.78 + 0.25 * flow) * (d.id === 'shower' ? 1.22 : d.room === 3 ? 1.02 : 0.87),
            0.14,
          )
      } else if (d.kind !== 'wc') {
        const rate = d.kind === 'ac' ? 1 + ((d.speed || 1) - 1) * 0.47 : 1
        if (v.drive) assign(v.drive.playbackRate, rate * (1 + (d.room - 1) * 0.003), 0.33)
        const heating = d.id === 'kettle' ? Math.min(1, 0.15 + (now() - v.since) / 6) : 1
        assign(v.bus.gain, rate * heating, d.kind === 'ac' ? 0.36 : 0.18)
        for (let [tone, hz] of v.motor) assign(tone.frequency, hz * rate, 0.27)
      }
    }
    for (let v of voices.values()) locate(v)
  }
  return { unlock, setEnabled, update, action, breaker, speed }
}
