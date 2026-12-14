import {build} from 'esbuild'
import {chromium} from 'playwright'
import assert from 'node:assert/strict'
const {outputFiles}=await build({stdin:{contents:`
import * as T from 'three'
import {apartment,rooms} from './src/model.js'
const model=apartment(new T.Scene())
model.renovation.update(11)
model.tick(1,1)
model.root.updateMatrixWorld(true)
const visible=[],problems=[]
const visited=new Set()
for (const [i,[name,x,X,z,Z,px,pz]] of rooms.entries()){
 if(!model.allowed(px,pz))problems.push(['camera',name,px,pz])
}
// Check swept solids for each leaf against the tessellated furnishings including the dining area.
for(const {g} of model.renovation.parts){
 g.traverseVisible(o=>{
  if(!o.isMesh||visited.has(o.uuid))return
  visited.add(o.uuid)
  const p=o.geometry.attributes.position.clone().applyMatrix4(o.matrixWorld)
  const bounds=new T.Box3().setFromBufferAttribute(p)
  visible.push({p,bounds,n:o.name+' '+g.name,ix:o.geometry.index})
 })
}
for(const d of model.doors){
 const hits=new Set()
 for(let step=0;step<=30;step++){
  d.pivot.rotation.y=d.sign*d.max*step/30
  if(d.fold)d.fold.rotation.y=-2*d.pivot.rotation.y
  for(const leaf of (d.fold?[d.pivot,d.fold]:[d.pivot])){
   leaf.updateWorldMatrix(true,false)
   const len=d.len/(d.fold?2:1),iv=leaf.matrixWorld.clone().invert()
   const door=new T.Box3(new T.Vector3(Math.min(0,len),.008,-.045),new T.Vector3(Math.max(0,len),2.11,.045))
   const world=door.clone().applyMatrix4(leaf.matrixWorld), tri=new T.Triangle()
   for(const {p,bounds,n,ix} of visible){
    if(hits.has(n)||!world.intersectsBox(bounds))continue
    for(let i=0;i<(ix?.count||p.count);i+=3){
     tri.a.fromBufferAttribute(p,ix?ix.getX(i):i).applyMatrix4(iv)
     tri.b.fromBufferAttribute(p,ix?ix.getX(i+1):i+1).applyMatrix4(iv)
     tri.c.fromBufferAttribute(p,ix?ix.getX(i+2):i+2).applyMatrix4(iv)
     if(door.intersectsTriangle(tri)){problems.push([d.id,step,n,tri.a.toArray()]);hits.add(n);break}
    }
   }
  }
 }
}
window.check={meshes:visible.length,problems}
`,resolveDir:process.cwd()},bundle:true,write:false,loader:{'.bin':'binary','.jpg':'dataurl','.webp':'dataurl','.mp3':'dataurl'}})
const browser=await chromium.launch({channel:'chrome',headless:true})
try{
 const p=await browser.newPage()
 p.on('pageerror',e=>console.warn(e.message))
 await p.addScriptTag({content:outputFiles[0].text})
 const report=await p.evaluate(()=>window.check)
 console.log(JSON.stringify(report))
 assert.ok(report.meshes>120)
 assert.equal(report.problems.length,0)
}finally{await browser.close()}

