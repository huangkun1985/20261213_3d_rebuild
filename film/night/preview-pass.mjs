import {chromium} from 'playwright'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
const browser=await chromium.launch({channel:'chrome',headless:true})
try{
 const p=await browser.newPage()
 const errors=[]
 p.on('pageerror',err=>errors.push(String(err)))
 await p.goto(pathToFileURL('video/index.html').href)
 await p.waitForFunction(()=>loaded)
 await p.evaluate(()=>{
   window.progress=[];window.drift=[];window.unmuted=false
   window.timer=setInterval(()=>{
    if(!v.muted)window.unmuted=true
    if(playing&&a.currentTime>8.25)window.drift.push(Math.abs(a.currentTime-8-v.currentTime))
    const s=document.querySelector('#current').innerText
    if(s!==progress.at(-1))progress.push(s)
   },40)
 })
 const start=Date.now()
 await p.click('#play')
 await p.waitForFunction(()=>!playing&&now>55.99,null,{timeout:66000})
 const data=await p.evaluate(()=>{clearInterval(window.timer);return [progress,Math.max(...drift),window.unmuted,a.muted]})
 console.log('elapsed',Date.now()-start,data,errors)
 assert.equal(errors.length,0)
 assert.ok(data[0].some(s=>s.includes('電熱水壺')))
 assert.ok(!data[2]&&!data[3])
}finally{await browser.close()}
