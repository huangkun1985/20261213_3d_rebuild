import { chromium } from 'playwright'
import fs from 'node:fs'
import { execFileSync } from 'node:child_process'

const browser = await chromium.launch({ headless:true,channel:'chrome' })
try {
  const p = await browser.newPage()
  for(const path of ['cues','sounds','track']){
    let content = fs.readFileSync('video/rehearsal/'+path+'.js','utf8')
    if(path==='track') content=content.replace('ctx.currentTime + 0.055 - from','ctx.currentTime - from')
                                    .replace('ctx.currentTime + 0.35','ctx.currentTime + 61')
    await p.addScriptTag({content})
  }
  console.log(await p.evaluate(async()=>{
    const ctx = new OfflineAudioContext(2,60*48000,48000)
    const t=createTrack(ctx)
    await t.loaded
    t.start(0)
    window.stereo=await ctx.startRendering()
    return {duration:stereo.duration,notes:t.notes.length}
  }))
  const file='output/day/nightMix.f32'
  const fd=fs.openSync(file,'w')
  for(let sec=0;sec<60;sec++){
    const part=await p.evaluate(sec=>{
      let a=new Float32Array(96000)
      for(let c=0;c<2;c++){
        const data=stereo.getChannelData(c)
        for(let i=0;i<48000;i++) a[2*i+c]=data[sec*48000+i]
      }
      const b=new Uint8Array(a.buffer)
      let s=''
      for(let i=0;i<b.length;i+=16384) s+=String.fromCharCode(...b.subarray(i,i+16384))
      return btoa(s)
    },sec)
    fs.writeSync(fd,Buffer.from(part,'base64'))
  }
  fs.closeSync(fd)
  execFileSync('ffmpeg',['-v','error','-y','-f','f32le','-ar','48000','-ac','2','-i',file,'-c:a','pcm_s24le','output/day/nightMix.wav'])
} finally {await browser.close()}
