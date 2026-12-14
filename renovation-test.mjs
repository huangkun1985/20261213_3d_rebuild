import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { mkdirSync } from 'node:fs'
const folder = 'output/renovation/'
mkdirSync(folder, { recursive: true })
const browser = await chromium.launch({ channel: 'chrome', headless: true })
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } })
  page.setDefaultTimeout(12000)
  const errors = []
  page.on('pageerror', (e) => {
    errors.push(e.message.slice(0, 300))
    console.log(e.message.slice(0, 300), e.stack.slice(0, 400))
  })
  page.on('console', (e) => {
    if (e.type() === 'error') {
      errors.push(e.text().slice(0, 450))
      console.log(errors.at(-1))
    }
  })
  await page.goto(new URL('index.html', import.meta.url).href)
  const snap = async (id) => {
    await page.mouse.move(0, 0)
    await page.waitForTimeout(390)
    await page.screenshot({ path: folder + id + '.png' })
  }
  const click = async (a) =>
    page
      .locator('[data-a="' + a + '"]')
      .first()
      .click()
  const step = async (i) => page.click('[data-step="' + i + '"]')
  const room = async (n) => page.selectOption('#mini select', String(n))
  await page.locator('#loading').waitFor({ state: 'detached' })
  await snap('start')
  for (let i of [11, 0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]) {
    await step(i)
    if ([1, 2, 6, 7, 11].includes(i)) await snap('step' + i)
    assert.equal(await page.inputValue('#progress'), String(i))
  }
  for (let i of [1, 2, 3, 4, 5, 0]) {
    await room(i)
    await snap('home' + i)
  }
  await click('control')
  await click('dev:television')
  assert.match(await page.locator('[data-a="dev:television"]').innerText(), /已開/)
  await click('close')
  await click('feeds')
  await page.selectOption('#trace','television')
  await click('feed:socket')
  assert.match(await page.locator('[data-a="dev:television"]').innerText(), /未供電/)
  await click('feed:socket')
  await click('close')
  await click('dismissFlow')
  await page.click('#collapseBuild')
  await snap('tv')
  await page.click('#unfold')
  await click('plan')
  await snap('plan')
  await click('iso')
  await snap('model')
  await click('room:4')
  await step(3)
  await snap('membrane')
  await click('control')
  assert.equal(await page.locator('[data-a="dev:tap4"]').count(), 0)
  await click('close')
  await step(11)
  await click('control')
  assert.equal(await page.locator('[data-a="dev:tap4"]').count(), 1)
  await click('close')
  await room(0)
  await page.locator('#progress').fill('6.49')
  await snap('boards')
  await page.locator('#progress').fill('5.26')
  await snap('skim')
  await step(7)
  await page.selectOption('#rate', '4')
  await page.click('#rehearse')
  await page.waitForFunction(() => document.querySelector('#progress').value === '7')
  await page.waitForTimeout(390)
  assert.equal(await page.inputValue('#progress'), '7')
  await page.click('#director')
  for (const [i, r] of [
    [3, 4],
    [6, 0],
    [8, 3],
    [9, 4],
    [10, 1],
    [11, 0],
  ]) {
    await step(i)
    assert.equal(await page.inputValue('#mini select'), String(r))
  }
  await page.click('#director')
  await page.setViewportSize({ width: 390, height: 844 })
  await step(11)
  await snap('mobile')
  await page.selectOption('#rate', '4')
  await page.click('#playBuild')
  await page.waitForTimeout(820)
  await page.click('#playBuild')
  const v = await page.inputValue('#progress')
  assert.ok(+v > 0 && +v < 10)
  await page.waitForTimeout(360)
  assert.equal(await page.inputValue('#progress'), v)
  await page.click('#playBuild')
  await page.waitForFunction(() => document.querySelector('#progress').value === '11', null, { timeout: 40000 })
  await snap('complete')
  await page.setViewportSize({ width: 844, height: 390 })
  await snap('landscape')
  await page.setViewportSize({ width: 1920, height: 1200 })
  await click('settings')
  await click('quality:3')
  await click('close')
  await room(0)
  await click('control')
  await click('dev:light0')
  await click('close')
  await click('hide')
  for (const [i, name] of [
    [0, 'living'],
    [1, 'kids'],
    [2, 'main'],
    [4, 'bath'],
    [3, 'kitchen'],
  ]) {
    if (i)
      await page.locator('#mini select').evaluate((el, i) => {
        el.value = String(i)
        el.dispatchEvent(new Event('change', { bubbles: true }))
      }, i)
    await page.waitForTimeout(700)
    await page.screenshot({
      path: folder + 'finished-' + name + '.png',
      style: '#restore{display:none!important;}',
    })
  }
  console.log('Captured furnished rooms')
  assert.deepEqual(errors, [])
  console.log('Renovation OK')
} finally {
  await browser.close()
}
