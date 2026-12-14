import { chromium } from 'playwright'
import { pathToFileURL } from 'node:url'
import { existsSync } from 'node:fs'
import assert from 'node:assert/strict'
const browser = await chromium.launch({ headless: true, channel: 'chrome' })
try {
  const p = await browser.newPage({ viewport: { width: 1340, height: 820 } })
  const errors = []
  p.on('pageerror', (e) => errors.push(e.message))
  p.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text())
  })
  await p.goto(pathToFileURL('video/index.html').href)
  const audit = await p.evaluate(() => {
    const keys = new Set(sheets.flatMap((s) => s.layers.map((a) => a.n)))
    const fixed = sheets
      .slice(31 * 24, 34 * 24)
      .map((s) => JSON.stringify(s.layers.find((l) => l.n === 407 && l.clip?.includes('465px 808px'))))
    const exposure = sheets.slice(96, 192).every((s) => s.layers[0].n === 95 && s.layers[0].alpha === 1)
    const buried = sheets.slice(6.125 * 24, 8 * 24).map((s) => s.layers.filter((l) => l.n === 76))
    const sealed = sheets[191].layers.map((a) => a.role)
    const modules = sheets
      .slice(660, 684)
      .map((s) => s.layers.filter((l) => l.role?.startsWith('panel')).length)
    const excluded = sheets.some((s) => s.layers.some((l) => l.n >= 332 && l.n < 345))
    return {
      pipesStay: buried[0].length === 4 && buried.every((s) => JSON.stringify(s) === JSON.stringify(buried[0])),
      covers: ['infill', 'lining0', 'lining1', 'joint', 'ports'].every((item) => sealed.includes(item)),
      modules: [...new Set(modules)],
      excluded,
      vanityPresent: fixed.every(Boolean),
      keys: [...keys],
      fixed: new Set(fixed).size,
      exposure,
      removals: edit.events.filter((e) => e.mode === 'out').every((e) => e.sound),
      last: sheets.at(-1).layers,
    }
  })
  for (const n of audit.keys) assert.ok(existsSync('output/day/select/' + String(n).padStart(4, '0') + '.png'))
  console.log({ ...audit, keys: audit.keys.length })
  assert.ok(audit.pipesStay && audit.covers && audit.vanityPresent && !audit.excluded)
  assert.deepEqual(audit.modules, [0, 1, 2, 3, 4])
  assert.equal(audit.fixed, 1)
  assert.ok(audit.exposure && audit.removals)
  assert.deepEqual(audit.last, [{ n: 719, alpha: 1 }])
  await p.click('#play')
  await p.waitForFunction(() => player.play, null, { timeout: 4500 })
  await p.evaluate(() => {
    window.stats = { peak: 0, count: 0, missing: 0, rms: [], skips: 0, blocks: 0 }
    let prev = 0
    const v = new Float32Array(2048)
    function sample() {
      if (!player.play) return
      track.meter.getFloatTimeDomainData(v)
      let energy = 0
      for (let i = 0; i < v.length; i++) {
        stats.peak = Math.max(stats.peak, Math.abs(v[i]))
        energy += v[i] ** 2
      }
      const x = player.frame
      stats.rms[Math.floor(x / 48)] = (stats.rms[Math.floor(x / 48)] || 0) + energy / v.length
      stats.blocks++
      if (x !== prev) {
        stats.count++
        stats.skips += Math.max(0, x - prev - 1)
        prev = x
        if ([...root.querySelectorAll('img')].some((im) => !im.complete || !im.naturalWidth)) stats.missing++
      }
      requestAnimationFrame(sample)
    }
    sample()
  })
  await p.waitForFunction(() => player.frame === 1440 && !player.play, null, { timeout: 69000 })
  const v = await p.evaluate(() => stats)
  console.log('playback', v)
  assert.ok(v.rms.every((x) => x > 0.01) && v.rms.length === 30)
  assert.equal(await p.locator('#scene img').first().getAttribute('data-id'), '719')
  await p.setViewportSize({ width: 390, height: 820 })
  assert.ok(await p.evaluate(() => document.body.scrollWidth <= innerWidth))
  await p.click('nav button:nth-child(7)')
  await p.waitForFunction(() => player.frame > 745 && player.play)
  await p.click('#play')
  await p.click('#prev')
  const w = await p.evaluate(() => player.frame)
  await p.keyboard.press('ArrowRight')
  assert.equal(await p.evaluate(() => player.frame), w + 1)
  await p.uncheck('#music')
  await p.uncheck('#foley')
  await p.click('nav button:nth-child(2)')
  await p.waitForTimeout(450)
  assert.ok(
    await p.evaluate(() => {
      const a = new Float32Array(2048)
      track.meter.getFloatTimeDomainData(a)
      return a.every((x) => Math.abs(x) < 0.00001)
    }),
  )
  await p.check('#foley')
  await p.waitForTimeout(335)
  await p.click('#play')
  console.log(errors)
  assert.deepEqual(errors, [])
  console.log('PASS')
} finally {
  await browser.close()
}
