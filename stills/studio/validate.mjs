import {chromium} from 'playwright'
import {pathToFileURL} from 'node:url'
import fs from 'node:fs'
import assert from 'node:assert/strict'
const master=fs.readFileSync('output/studio/Canton-Road.png')
assert.equal(master.readUInt32BE(16),3072)
assert.equal(master.readUInt32BE(20),4096)
assert.equal(master.readUInt8(24),16)
const browser=await chromium.launch({channel:'chrome',headless:true})
try{
 for(const [width,height,deviceScaleFactor] of [[1340,928,1],[390,844,3]]){
  const p=await browser.newPage({viewport:{width,height},deviceScaleFactor})
  let errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  await p.goto(pathToFileURL('renders/afternoon.html').href)
  await p.locator('img').evaluate(el=>el.decode())
  const pic=p.locator('img')
  assert.equal(await pic.evaluate(img=>img.naturalWidth),3072)
  const bounds=await pic.boundingBox()
  assert.ok(bounds.x>=0&&bounds.y>0&&bounds.y+bounds.height<=height)
  await p.mouse.click(width/2,height/2)
  assert.equal(await p.locator('#pixel').getAttribute('aria-pressed'),'true')
  const a=await pic.boundingBox()
  assert.ok(Math.abs(a.width*deviceScaleFactor-3072)<1)
  await p.mouse.move(width/2,height/2)
  await p.mouse.down()
  await p.mouse.move(width/2+82,height/2+57,{steps:5})
  await p.mouse.up()
  const b=await pic.boundingBox()
  assert.ok(b.x>a.x+75&&b.y>a.y+51)
  await p.keyboard.press('Escape')
  assert.equal(await p.locator('#fit').getAttribute('aria-pressed'),'true')
  assert.ok(await p.evaluate(()=>document.body.scrollWidth<=innerWidth))
  assert.deepEqual(errors,[])
  console.log('Passed',width,height,deviceScaleFactor,'fit, 1:1 physical pixels, pan, reset')
  await p.close()
 }
}finally{await browser.close()}
