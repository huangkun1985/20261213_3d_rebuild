import * as T from 'three'
import {apartment} from '../../src/model.js'
import {action} from '../site/action.js'
import {shots,state} from '../site/shots.js'
window.collect=async()=>{
 const scene=new T.Scene(),ready=new Promise(ok=>T.DefaultLoadingManager.onLoad=ok)
 const m=apartment(scene),act=action(scene,m)
 await ready
 const meta={geos:{},mats:{},shots:[],textures:{}}
 const buffers=[]
 let bytes=0
 function buf(a){if(!a)return null
   const b=new Uint8Array(a.buffer,a.byteOffset,a.byteLength)
   buffers.push(b);bytes+=b.byteLength
   return [bytes-b.byteLength,a.length]
 }
 const textures=new Map()
 function geom(g){
    if(!meta.geos[g.id]){
       const a=g.attributes
       meta.geos[g.id]=[buf(a.position.array),buf(a.normal?.array),buf(a.uv?.array),buf(g.index?new Uint32Array(g.index.array):null)]
    }
    return g.id
 }
 const texout=[]
 function material(a){
  if(meta.mats[a.id])return a.id
  const hex=a.color.getHexString(),map=a.map
  let tag=a.name||hex
  if(a===m.renovation.wood)tag='grey'
  else if(a===m.renovation.oak)tag='oak'
  else if(hex==='e2e1d9'&&a.normalMap)tag='tilefloor'
  else if(hex==='faefd9')tag='wall'
  else if(a.customProgramCacheKey().includes('bathGlaze'))tag='glaze'
  else if(map?.image===m.renovation.oak.map.image)tag='veneer'
  else if(['white','sage','membrane'].includes(a.customProgramCacheKey()))tag='paint'
  else if(a.transparent&&map)tag='overlay'
  else if(a.roughness>=.84&&a.bumpMap&&map)tag='weave'
  let tex
  if(map?.image instanceof HTMLCanvasElement&&!['wall','glaze','weave'].includes(tag)){
     if(!textures.has(map.image)){
        let name='map'+textures.size+'.png'
        texout.push([name,map.image.toDataURL('image/png').split(',')[1]])
        textures.set(map.image,name)
     }
     tex=textures.get(map.image)
  }
  meta.mats[a.id]={tag,hex,c:a.color.toArray(),r:a.roughness??.5,metal:a.metalness||0,emit:a.emissive?.toArray().map(v=>v*a.emissiveIntensity),alpha:a.opacity,tex,basic:!!a.isMeshBasicMaterial}
  return a.id
 }
 const device=id=>m.components.find(d=>d.id===id)
 for(let i=0;i<shots.length-1;i++){
   const [start,key]=shots[i],last=shots[i+1][0]*30
   const items=new Map(),frames=[]
   const begin=start*30
   for(let f=begin;f<last;f++){
     const shot=state(f/30),{progress,fold,k,day,t}=shot
     m.updateView({mode:'walk',night:false,building:false,aged:true,systems:false})
     m.renovation.update(progress)
     for(const d of m.components){
       if(d.kind==='light')d.on=t>=30.5&&d.installed
       if(d.kind==='door'){
         const open=d.id==='door4'?fold:d.id==='door5'?(key==='hall'?1:0):d.id==='door3'&&['galley','kit','kitchen'].includes(key)?0:1
         d.on=d.frac=d.target=d.from=open
       }
     }
     device('television').on=t>=38
     device('tap3').on=key==='kitchen'?65*T.MathUtils.clamp((t-46.37)*6,0,1)*T.MathUtils.clamp((47.91-t)*6,0,1):0
     device('fan').on=key==='bath'
     m.tick(t,1/30);act(shot)
     scene.updateMatrixWorld(true)
     frames.push([k,day])
     scene.traverseVisible(o=>{
       if(!o.isMesh||o.material.side===T.BackSide||o.geometry.drawRange.count===0)return
       if(o.material.transparent&&o.material.map&&o.material.isMeshBasicMaterial&&o.material.depthWrite===false)return
       for(let j=0;j<(o.isInstancedMesh?o.count:1);j++){
         const id=o.id*100000+j
         let M=o.matrixWorld
         if(o.isInstancedMesh){const L=new T.Matrix4();o.getMatrixAt(j,L);M=M.clone().multiply(L)}
         let e=items.get(id)
         if(!e){
           let parent=o,dev=''
           while(parent){if(parent.userData.device)dev=parent.userData.device;parent=parent.parent}
           e={g:geom(o.geometry),a:material(o.material),dev,track:[],prev:null}
           items.set(id,e)
         }
         const arr=M.elements
         if(!e.prev||e.prev.some((v,j)=>Math.abs(v-arr[j])>1e-7)){
           e.prev=arr.slice()
           e.track.push([f,arr.map(v=>+v.toFixed(7))])
         }
         e.last=f
       }
     })
     for(const e of items.values())if(e.prev&&e.last!==f){e.track.push([f,null]);e.prev=null}
   }
   const file={key,begin,last,frames,items:[...items.values()]}
   for(const e of file.items){delete e.prev;delete e.last}
   await window.save('shot'+i+'.json',JSON.stringify(file))
   meta.shots.push([i,key,begin,last]);console.log(key,items.size,bytes/1e6)
 }
 await window.save('meta.json',JSON.stringify(meta))
 for(const [name,b] of texout)await window.save(name,b)
 const all=new Uint8Array(bytes)
 let at=0
 for(const b of buffers){all.set(b,at);at+=b.length}
 for(let i=0;i<bytes;i+=2097152){
    const chunk=all.subarray(i,i+2097152)
    let s=''
    for(let j=0;j<chunk.length;j+=16384)s+=String.fromCharCode(...chunk.subarray(j,j+16384))
    await window.save('geo.bin',btoa(s))
 }
}
