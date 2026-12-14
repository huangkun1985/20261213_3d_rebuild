import {build} from 'esbuild'
import {chromium} from 'playwright'
import fs from 'node:fs'
const dir='output/cycles/'
fs.mkdirSync(dir,{recursive:true})
const browser=await chromium.launch({channel:'chrome',headless:true})
try{
 const page=await browser.newPage()
 const bundle=await build({entryPoints:['film/cycles/collect.js'],write:false,bundle:true,loader:{'.jpg':'dataurl'},
 plugins:[{name:'tool-only',setup(b){
   b.onLoad({filter:/site[\\/]rig\.js$/},({path})=>{
    const src=fs.readFileSync(path,'utf8')
    const a=src.indexOf('export function hand('),end=src.indexOf('export function screw(')
    if(a<0||end<a)throw Error('rig signature')
    // Existing choreography expects a transform. No arm or hand geometry enters the exported scene.
    return {contents:src.slice(0,a)+'export function hand(){const h=new T.Group();h.userData.arm=new T.Group();return h}\n'+src.slice(end),loader:'js'}
   })
 }}]})
 await page.addScriptTag({content:bundle.outputFiles[0].text})
 await page.exposeFunction('save',async(name,data)=>{if(!/^[a-z0-9_]+\.(bin|json|png)$/.test(name))throw Error(name)
 if(name==='geo.bin')fs.appendFileSync(dir+name,Buffer.from(data,'base64'))
 else fs.writeFileSync(dir+name,name.endsWith('.png')?Buffer.from(data,'base64'):data)})
 fs.writeFileSync(dir+'geo.bin','')
 page.on('console',m=>console.log(m.text().slice(0,240)))
 await page.evaluate(()=>window.collect())
}finally{await browser.close()}
