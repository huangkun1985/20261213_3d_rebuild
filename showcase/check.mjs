import { chromium } from 'playwright'
import { pathToFileURL } from 'node:url'
import { resolve } from 'node:path'
import assert from 'node:assert/strict'
import { mkdirSync } from 'node:fs'
const url = process.argv[2]?.startsWith('http')
  ? process.argv[2]
  : pathToFileURL(resolve(process.argv[2] || 'showcase/index.html')).href
const browser = await chromium.launch({ channel: 'chrome', headless: true })
mkdirSync('output/pages-test', { recursive: true })
try {
  const page = await browser.newPage()
  const issues = []
  page.on('pageerror', (e) => issues.push(e.message))
  page.on('response', (r) => {
    if (r.status() >= 400) issues.push([r.url(), r.status()])
  })
  await page.goto(url, { waitUntil: 'load' })
  await page.evaluate(() => document.fonts.ready)
  for (const [width, height] of [
    [1366, 768],
    [390, 844],
    [844, 390],
    [320, 568],
  ]) {
    await page.setViewportSize({ width, height })
    await page.screenshot({ path: 'output/pages-test/' + width + '.jpg', quality: 84 })
    const fits = await page.locator('button:visible,a:visible').evaluateAll((els) =>
      els.every((b) => {
        let r = b.getBoundingClientRect()
        return r.left >= 0 && r.right <= innerWidth + 1 && r.top >= 0 && r.bottom <= innerHeight + 1
      }),
    )
    assert(fits, 'viewport ' + width)
  }
  await page.setViewportSize({ width: 390, height: 844 })
  await page.click('#toggle-map')
  await page.locator('#zones path').nth(1).click()
  await page.waitForFunction(() => document.querySelector('h1').textContent === '主睡房')
  await page.keyboard.press('ArrowRight')
  await page.waitForFunction(() => document.querySelector('h1').textContent === '兒童房')
  await page.click('#expand')
  await page.keyboard.press('Escape')
  await page.click('#about')
  await page.click('#infoBox .close')
  await page.click('#film')
  await page.waitForFunction(() => document.querySelector('video').currentTime > 0.15)
  console.log('movie', await page.locator('video').evaluate((v) => [v.duration, v.videoWidth, v.videoHeight]))
  await page.keyboard.press('Escape')
  await page.setViewportSize({ width: 1366, height: 768 })
  for (let i = 0; i < 5; i++) {
    await page.locator('#thumbs button').nth(i).click()
    await page.waitForFunction(
      (n) => document.querySelectorAll('#thumbs button')[n].getAttribute('aria-pressed') === 'true',
      i,
    )
  }
  await page.waitForTimeout(500)
  await page.screenshot({ path: 'output/pages-test/bath.jpg' })
  if (!process.argv.includes('--quick')) {
    await page.click('#tour')
    await page.waitForFunction(
      () => !document.querySelector('#loading') && document.querySelector('#mini select')?.value === '4',
      null,
      { timeout: 85000 },
    )
    if (page.url().includes('tour.html')) assert.equal(await page.locator('[data-a=photo]').count(), 0)
    console.log('3D bathroom loaded')
  }
  assert.deepEqual(issues, [])
  console.log('Gallery OK')
} finally {
  await browser.close()
}
