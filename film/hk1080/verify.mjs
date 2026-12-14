import { chromium } from 'playwright'
import { pathToFileURL } from 'node:url'
import { resolve } from 'node:path'
import { execFileSync } from 'node:child_process'
import { strict as assert } from 'node:assert'
const test=process.argv.includes('--check')
const url=pathToFileURL(resolve(test?'output/hk1080/player.html':'video/index.html')).href
const movie=resolve(test?'output/hk1080/check.mp4':'video/Noon-ASMR-1080p.mp4')
const {streams:[v,a],format}=JSON.parse(execFileSync('ffprobe',['-v','error','-show_streams','-show_format','-of','json',movie]))
const length=test?9.5:56
assert.equal(+v.nb_frames,length*24)
assert.equal(+v.duration,length)
assert(Math.abs(+a.duration-length)<0.01)
assert.deepEqual([v.width,v.height,v.avg_frame_rate,v.pix_fmt,a.channels,a.sample_rate],[1080,1920,'24/1','yuv420p',2,'48000'])
console.log('AV:',v.nb_frames,v.width,v.height,format.duration,format.size,v.color_space,a.codec_name,a.bit_rate)
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--disable-gpu']})
try {
 const page=await browser.newPage({viewport:{width:1366,height:768}})
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 if(test) await page.route('**/player.html',async route=>{
   const fs=await import('node:fs')
   await route.fulfill({contentType:'text/html',body:fs.readFileSync('output/hk1080/player.html','utf8').replaceAll('Noon-ASMR-1080p.mp4','check.mp4').replace('./cut/','../../video/cut/').replace(' poster="hk1080-poster.jpg"','')})
 })
 await page.goto(url)
 await page.waitForFunction(()=>document.querySelector('video').readyState>=1)
 const result=await page.evaluate(async()=>{
  const v=document.querySelector('video')
  await document.fonts.ready
  return [v.duration,v.videoWidth,v.videoHeight,document.fonts.check('400 16px HanHK','午光'),v.muted]
 })
 assert.deepEqual(result,[length,1080,1920,true,false])
 for(const time of test?[0,6.5]:[0,9.5,30.75,34.25,51]){
  await page.locator('button[data-time="'+time+'"]').click()
  await page.waitForFunction(t=>{const v=document.querySelector('video');return v.readyState>=2&&!v.seeking&&!v.paused&&v.currentTime>t+.1},time)
  await page.locator('video').evaluate(v=>v.pause())
  assert.equal(Number(await page.locator('button.current').getAttribute('data-time')),time)
 }
 for(const [width,height] of [[1366,768],[390,844]]){
  await page.setViewportSize({width,height})
  const sizes=await page.evaluate(()=>[document.body.scrollWidth,document.body.scrollHeight])
  assert(sizes[0]<=width)
  console.log(width,sizes)
 }
 assert.equal(errors.length,0,errors.join('\n'))
 console.log('Chapter playback passed')
}finally{await browser.close()}
