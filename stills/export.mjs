// Bake world-space geometry straight from the app. No photographs or UI are exported.
import { build } from 'esbuild'
import { chromium } from 'playwright'
import { mkdirSync, writeFileSync } from 'node:fs'
mkdirSync('output/stills', { recursive: true })
const browser = await chromium.launch({ channel: 'chrome' })
try {
  const page = await browser.newPage()
  page.on('console', (m) => {
    if (m.type() === 'error') console.error(m.text().slice(0, 240))
  })
  const bundle = await build({
    stdin: {
      contents: `
 import {apartment} from './src/model.js'
 import * as T from 'three'
 import {GLTFExporter} from 'three/addons/exporters/GLTFExporter.js'
 import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
 window.bake=async ()=>{
   const scene=new T.Scene()
   const wait=new Promise(done=>T.DefaultLoadingManager.onLoad=done)
   const m=apartment(scene)
   m.updateView({mode:'walk',night:false,aged:true,building:true,systems:false})
   m.tick(0,1)
   await wait
   const out=new T.Scene(),groups=new Map()
   m.root.updateMatrixWorld(true)
   m.root.traverseVisible(o=>{
     if(!o.isMesh||o.material.side===T.BackSide)return
     const material=o.material
     let label=material.name || material.color.getHexString()
     if(material.roughness===1.56)label='Oak'
     if(material.color.getHexString()==='e2e1d9'&&material.normalMap)label='BathFloor'
     if(material.color.getHexString()==='faefd9')label='Plaster'
     if(material.customProgramCacheKey().includes('bathGlaze'))label='Glaze'
     if(material.transparent&&material.map)label='Patina'
     let parent=o,device='',fold=false
     while(parent){if(parent.name==='Bathroom • folding leaf pivot')fold=true;if(parent.userData.device)device=parent.userData.device;parent=parent.parent}
     if(fold)device="fold4";const key=material.uuid+device
     if(!groups.has(key)){
       const mat=material.clone()
       mat.name=label
       if(['Oak','BathFloor','Plaster'].includes(label))mat.map=mat.bumpMap=mat.normalMap=mat.roughnessMap=null
       groups.set(key,{mat,items:[],name:(device||'House')+'_'+label})
     }
     for(let i=0;i<(o.isInstancedMesh?o.count:1);i++){
       const M=o.matrixWorld.clone()
       if(o.isInstancedMesh){const local=new T.Matrix4();o.getMatrixAt(i,local);M.multiply(local)}
       let geo=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone()
       geo.applyMatrix4(M)
       for(const a of Object.keys(geo.attributes))if(!['normal','position','uv'].includes(a))geo.deleteAttribute(a)
       if(!geo.attributes.normal)geo.computeVertexNormals()
       if(!geo.attributes.uv)geo.setAttribute('uv',new T.Float32BufferAttribute(new Float32Array(geo.attributes.position.count*2),2))
       if(M.determinant()<0)for(const a of Object.values(geo.attributes)){
         for(let j=0;j<a.count;j+=3)for(let k=0;k<a.itemSize;k++){
           const n=j*a.itemSize+k,v=a.array[n];a.array[n]=a.array[n+a.itemSize];a.array[n+a.itemSize]=v
         }
       }
       groups.get(key).items.push(geo)
     }
   })
   for(const {items,mat,name} of groups.values()){
     const o=new T.Mesh(mergeGeometries(items),mat);o.name=name;out.add(o)
   }
   const data=await new GLTFExporter().parseAsync(out,{binary:true,maxTextureSize:2048})
   window.bytes=new Uint8Array(data)
   return data.byteLength
 }
 `,
      resolveDir: process.cwd(),
    },
    bundle: true,
    write: false,
    loader: { '.jpg': 'dataurl' },
  })
  await page.addScriptTag({ content: bundle.outputFiles[0].text })
  const size = await page.evaluate(() => window.bake())
  const chunks = []
  for (let off = 0; off < size; off += 2 ** 21) {
    const b64 = await page.evaluate((off) => {
      const buf = window.bytes.subarray(off, off + 2 ** 21)
      let str = ''
      for (let i = 0; i < buf.length; i += 32768) str += String.fromCharCode(...buf.subarray(i, i + 32768))
      return btoa(str)
    }, off)
    chunks.push(Buffer.from(b64, 'base64'))
  }
  writeFileSync('output/stills/flat.glb', Buffer.concat(chunks))
  console.log('Exported', size)
} finally {
  await browser.close()
}
