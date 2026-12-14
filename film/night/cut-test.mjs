import { chromium } from 'playwright'
import { pathToFileURL } from 'node:url'
import assert from 'node:assert/strict'
const browser=await chromium.launch({channel:'chrome',headless:true})
try {
 const p=await browser.newPage({viewport:{width:1360,height:840}})
 p.on('console',m=>console.log(m.text().slice(0,220)));p.on('pageerror',m=>console.log(m.message))
 await p.goto(pathToFileURL('video/preview.html').href)
 await p.waitForFunction(()=>loaded,null,{timeout:5000})
 console.log(await p.evaluate(()=>[a.duration,v.duration,document.fonts.check('500 36px HanHK'),document.body.scrollHeight]))
 await p.screenshot({path:'output/cut/page.png'})
 await p.click('#bath')
 await p.locator('#check').screenshot({path:'output/cut/check.png'})
 await p.click('#close')
 for(const s of [13.9,15.1,38.5,41.6,44.19,44.51,44.82,45.14,45.44,45.85,67.9]){
  await p.evaluate(s=>jump(mapTime(s,1).time),s)
  await p.waitForFunction(()=>!v.seeking&&v.readyState>=2)
  await p.waitForTimeout(65)
  await p.locator('#stage').screenshot({path:'output/cut/t'+s+'.png'})
 }
 await p.click('#kitchen')
 await p.waitForTimeout(2600)
 console.log(await p.evaluate(()=>[now,v.currentTime,a.currentTime,v.muted,a.muted,playing]))
 await p.click('#play')
 await p.setViewportSize({width:390,height:844})
 await p.screenshot({path:'output/cut/mobile.png'})
 assert(await p.evaluate(()=>document.body.scrollWidth<=390))
}finally {await browser.close()}
