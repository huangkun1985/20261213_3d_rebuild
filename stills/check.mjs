import { chromium } from 'playwright'
import { strict as assert } from 'node:assert'
import { readFileSync, mkdirSync, readdirSync, statSync, existsSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
const dir = 'renders/'
const out = 'output/playwright/'
mkdirSync(out, { recursive:true })
const files = readdirSync(dir).filter(x=>/^0[1-7]-.*\.png$/.test(x)).sort()
assert.equal(files.length,7)
for (const f of files) {
 const src = dir+f, thumb = src.replace('.png','.webp')
 const data = readFileSync(src)
 assert.deepEqual([data.readUInt32BE(16),data.readUInt32BE(20),data[24]],[3072,4096,16])
 if(!existsSync(thumb)||statSync(thumb).mtimeMs<statSync(src).mtimeMs)
   execFileSync('ffmpeg',['-v','error','-y','-i',src,'-vf','scale=960:1280:flags=lanczos','-quality','93',thumb])
 console.log(f,data.length)
}
const browser = await chromium.launch({channel:'chrome',headless:true})
try{
 const page = await browser.newPage({viewport:{width:1440,height:900}})
 const errors=[]
 page.on('pageerror',e=>errors.push(String(e)))
 await page.goto(new URL('../renders/index.html',import.meta.url).href)
 const figs = page.locator('figure')
 assert.equal(await figs.count(),7)
 await page.evaluate(()=>Promise.all([...document.querySelectorAll('figure img')].map(im=>im.decode())))
 const rect = await figs.first().boundingBox()
 await page.screenshot({path:out+'album.png',clip:{x:0,y:0,width:1440,height:Math.ceil(rect.y+rect.height+20)}})
 await figs.first().locator('button').click()
 for (const [i,f] of files.entries()){
  const img = page.locator('#large')
  await img.evaluate(e=>e.decode())
  assert.ok((await img.getAttribute('src')).endsWith(f))
  assert.deepEqual(await img.evaluate(e=>[e.naturalWidth,e.naturalHeight]),[3072,4096])
  await page.mouse.move(2,2)
  await page.screenshot({path:out+'render-'+f.slice(0,2)+'.png'})
  await page.click('#size')
  assert.equal((await img.boundingBox()).width,3072)
  assert.ok(await page.locator('#frame').evaluate(e=>e.scrollHeight>e.clientHeight&&e.scrollTop>0))
  await page.keyboard.press('ArrowRight')
 }
 assert.ok((await page.locator('#large').getAttribute('src')).endsWith(files[0]))
 await page.keyboard.press('Escape')
 await page.locator('#viewer').waitFor({state:'hidden'})
 await page.setViewportSize({width:390,height:844})
 await figs.last().locator('button').click()
 await page.locator('#large').evaluate(e=>e.decode())
 assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth && document.querySelector('nav').scrollWidth<=innerWidth))
 await page.click('#quit')
 assert.deepEqual(errors,[])
 console.log('7 originals, thumbnails, zoom, arrow keys, mobile layout passed')
}finally{await browser.close()}
