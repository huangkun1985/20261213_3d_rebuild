import { chromium } from 'playwright'
import { pathToFileURL } from 'node:url'
import assert from 'node:assert/strict'
const browser = await chromium.launch({ channel: 'chrome', headless: true })
try {
  const page = await browser.newPage({ viewport: { width: 1360, height: 850 } })
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.goto(pathToFileURL('video/index.html').href)
  await page.waitForFunction(() => document.querySelector('video').duration === 60)
  await page.click('button[data-time="34"]')
  await page.waitForFunction(() => document.querySelector('video').currentTime > 34.2)
  await page.click('button[data-cut="clean"]')
  await page.waitForFunction(() => {
    const v = document.querySelector('video')
    return v.currentSrc.endsWith('Cycles-clean.mp4') && v.currentTime > 34.7 && v.readyState >= 3
  })
  await page.click('button[data-time="56"]')
  await page.waitForFunction(() => document.querySelector('video').currentTime > 56.7)
  await page.evaluate(() => document.querySelector('video').pause())
  await page.screenshot({ path: 'output/cycles/player.png' })
  await page.setViewportSize({ width: 390, height: 844 })
  await page.click('button[data-cut="60s"]')
  await page.waitForFunction(() => {
    const v = document.querySelector('video')
    return v.currentSrc.endsWith('Cycles-60s.mp4') && v.currentTime > 56.6 && v.readyState >= 2
  })
  assert.ok(await page.evaluate(() => document.body.scrollWidth <= innerWidth))
  assert.deepEqual(errors, [])
  console.log('Chrome file playback, both versions, chapter jumps, mobile width OK')
} finally {
  await browser.close()
}
