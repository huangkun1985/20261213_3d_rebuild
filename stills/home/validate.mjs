import {chromium} from 'playwright'
import {pathToFileURL} from 'node:url'
import fs from 'node:fs'
import assert from 'node:assert/strict'
const ids=['Salon','Bedroom-A','Bedroom-B','Kitchen','Bath']
for(const id of ids){
const master=fs.readFileSync('renders/'+id+'.png')
assert.equal(master.readUInt32BE(16),1920)
assert.equal(master.readUInt32BE(20),1080)
assert.equal(master.readUInt8(24),16)
}
const browser=await chromium.launch({channel:'chrome',headless:true})
try{
 for(const [width,height,deviceScaleFactor] of [[1340,928,1],[390,844,3],[320,694,2],[844,390,2]]){
  const p=await browser.newPage({viewport:{width,height},deviceScaleFactor})
  let errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  await p.goto(pathToFileURL('renders/home.html').href)
  await p.locator('img').evaluate(el=>el.decode())
  const pic=p.locator('img')
  assert.equal(await pic.evaluate(img=>img.naturalWidth),1920)
  const bounds=await pic.boundingBox()
  assert.ok(bounds.x>=0&&bounds.y>0&&bounds.y+bounds.height<=height)
  await p.mouse.click(width/2,height/2)
  assert.equal(await p.locator('#pixel').getAttribute('aria-pressed'),'true')
  const a=await pic.boundingBox()
  assert.ok(Math.abs(a.width*deviceScaleFactor-1920)<1)
  await p.mouse.move(width/2,height/2)
  await p.mouse.down()
  await p.mouse.move(width/2+82,height/2+57,{steps:5})
  await p.mouse.up()
  const b=await pic.boundingBox()
  if(a.width>width+154)assert.ok(b.x>a.x+75)
  assert.ok(a.height<height-130?Math.abs(a.y-b.y)<1:b.y>a.y+51)
  await p.keyboard.press('Escape')
  assert.equal(await p.locator('#fit').getAttribute('aria-pressed'),'true')
  const stops=p.locator('[data-room]')
  assert.equal(await stops.count(),ids.length)
  for(const [i,id] of ids.entries()){
   await stops.nth(i).click()
   await p.waitForFunction(url=>document.querySelector('img').getAttribute('src')===url,id+'.png')
   await pic.evaluate(el=>el.decode())
   assert.equal(await pic.evaluate(el=>el.naturalHeight),1080)
   assert.equal(await p.locator('#original').getAttribute('href'),id+'.png')
   assert.equal(await stops.nth(i).getAttribute('aria-current'),'page')
   const r=await pic.boundingBox()
   assert.ok(r.x>=0&&r.y>0&&r.y+r.height<=height)
  }
  for(const [key,img] of [['ArrowRight','Salon.png'],['ArrowLeft','Bath.png']]){
   await p.keyboard.press(key)
   await p.waitForFunction(url=>document.querySelector('img').getAttribute('src')===url,img)
  }
  await p.locator('#fit').click()
  assert.equal(await p.locator('#fit').getAttribute('aria-pressed'),'true')
  assert.ok(await p.evaluate(()=>document.body.scrollWidth<=innerWidth))
  assert.deepEqual(errors,[])
  console.log('Passed',width,height,deviceScaleFactor,'fit, 1:1 physical pixels, pan, reset')
  await p.close()
 }
}finally{await browser.close()}
