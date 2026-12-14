import { build } from 'esbuild'
import { chromium } from 'playwright'
import { createServer } from 'node:http'
import { randomBytes } from 'node:crypto'
import { mkdirSync, writeFileSync, existsSync, renameSync } from 'node:fs'
import { shots } from './shots.js'
const [mode = 'proof', size = '360', begin = '0', end = '1800'] = process.argv.slice(2)
const dir = 'output/site/' + mode + '-' + size + '/'
mkdirSync(dir, { recursive: true })
const file = (id) => dir + String(id).padStart(4, '0') + '.jpg'
const bundle = await build({
  entryPoints: ['film/site/camera.js'],
  write: false,
  bundle: true,
  loader: { '.jpg': 'dataurl' },
})
const key = randomBytes(16).toString('hex')
const app = createServer(async (req, res) => {
  try {
    if (req.url === '/' + key) {
      res.writeHead(200, { 'Content-Type': 'text/html' })
      res.end('<!doctype html><meta charset="utf-8"><link rel="icon" href="data:,"><body>')
      return
    }
    if (!req.headers.referer?.endsWith('/' + key) || req.method !== 'POST' || !/^\/f\/\d{1,4}$/.test(req.url))
      return res.writeHead(404).end()
    const id = +req.url.slice(3),
      parts = []
    for await (const p of req) parts.push(p)
    const data = Buffer.concat(parts)
    if (data.readUInt16BE(0) !== 0xffd8 || data.readUInt16BE(data.length - 2) !== 0xffd9) throw Error('jpeg')
    writeFileSync(file(id) + '.tmp', data)
    renameSync(file(id) + '.tmp', file(id))
    res.writeHead(200)
    res.end()
  } catch (e) {
    console.error(e)
    res.writeHead(500)
    res.end()
  }
})
await new Promise((resolve) => app.listen(0, '127.0.0.1', resolve))
const browser = await chromium.launch({
  channel: 'chrome',
  headless: true,
  args: [
    '--enable-gpu',
    '--disable-background-timer-throttling',
    '--disable-renderer-backgrounding',
    '--disable-backgrounding-occluded-windows',
  ],
})
try {
  const page = await browser.newPage()
  const errors = []
  page.on('pageerror', (e) => {
    errors.push(e.message)
    console.log(e.message.slice(0, 240))
  })
  page.on('console', (m) => {
    if (m.type() === 'error') {
      errors.push(m.text())
      console.log(m.text().slice(0, 320))
    }
  })
  await page.goto('http://127.0.0.1:' + app.address().port + '/' + key)
  await page.addScriptTag({ content: bundle.outputFiles[0].text })
  console.log(await page.evaluate((w) => window.prepare(w), +size))
  const all = shots
    .slice(0, -1)
    .flatMap(([s], i) => [s * 30 + 4, (s + shots[i + 1][0]) * 15 + 3, shots[i + 1][0] * 30 - 6])
  let ids =
    mode === 'detail'
      ? begin.split(',').map(Number)
      : mode === 'proof'
        ? all
        : mode === 'bench'
          ? [
              0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 41, 58, 265, 452, 900, 1000, 1021, 1152, 1360, 1590, 1740,
              1741, 1742, 1743, 1744, 1745, 1746, 1747, 1748, 1749, 1750,
            ]
          : Array.from({ length: +end - +begin }, (_, i) => i + +begin).filter((i) => !existsSync(file(i)))
  const start = Date.now()
  for (let i = 0; i < ids.length; i += 15) {
    const f = ids.slice(i, i + 15)
    await page.evaluate(async (ids) => {
      for (const id of ids) await window.capture(id)
    }, f)
    const n = i + f.length
    console.log(
      f.at(-1),
      n + '/' + ids.length,
      ((Date.now() - start) / 1000).toFixed(1) + ' seconds',
      ((Date.now() - start) / n).toFixed(1) + ' ms/frame',
    )
    if (errors.length) throw Error('console errors')
  }
} finally {
  await browser.close()
  app.close()
}
