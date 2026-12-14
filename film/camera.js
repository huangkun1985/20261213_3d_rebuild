import * as T from 'three'
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js'
import {EffectComposer} from 'three/addons/postprocessing/EffectComposer.js'
import {OutputPass} from 'three/addons/postprocessing/OutputPass.js'
import {ShaderPass} from 'three/addons/postprocessing/ShaderPass.js'
import {FXAAShader} from 'three/addons/shaders/FXAAShader.js'
import {N8AOPass} from 'n8ao'
import {apartment} from '../src/model.js'
import {shots,state} from './shots.js'

window.prepare=async (width)=>{
 const height=width/9*16
 const r=new T.WebGLRenderer({powerPreference:'high-performance',preserveDrawingBuffer:true,alpha:false})
 r.setSize(width,height,false)
 const canvas=r.domElement
 document.body.append(canvas)
 const gl=r.getContext()
 const gpu=gl.getExtension('WEBGL_debug_renderer_info')
 const scene=new T.Scene()
 const pmrem=new T.PMREMGenerator(r), studio=new RoomEnvironment()
 scene.environment=pmrem.fromScene(studio,.04).texture
 pmrem.dispose();studio.dispose()
 r.shadowMap.enabled=true;r.shadowMap.type=T.PCFSoftShadowMap
 r.toneMapping=T.ACESFilmicToneMapping
 const ready=new Promise(done=>T.DefaultLoadingManager.onLoad=done)
 const m=apartment(scene)
 await ready
 const {sun}=m
 const sunRes=width<720?2048:4096
 sun.shadow.mapSize.set(sunRes,sunRes)
 Object.assign(sun.shadow.camera,{left:-4.95,right:4.95,top:4.95,bottom:-4.95})
 sun.shadow.camera.updateProjectionMatrix()
 sun.shadow.normalBias=.007
 const floor=new T.Mesh(new T.PlaneGeometry(120,120),new T.MeshStandardMaterial({color:0xdfdacf,roughness:1}))
 floor.position.set(2.48,-.265,3.41);floor.rotation.x=-Math.PI/2;floor.receiveShadow=true;scene.add(floor)
 const cam=new T.PerspectiveCamera(78,9/16,.025,95)
 const iso=new T.OrthographicCamera(-3,3,6,-6,.1,70)
 const composer=new EffectComposer(r),ao=new N8AOPass(scene,cam,width,height)
 Object.assign(ao.configuration,{aoRadius:.43,distanceFalloff:.78,intensity:3.1,aoSamples:width<720?12:28,denoiseSamples:10,halfRes:false,gammaCorrection:false})
 composer.addPass(ao);composer.addPass(new OutputPass())
 const fx=new ShaderPass(FXAAShader)
 fx.uniforms.resolution.value.set(1/width,1/height);composer.addPass(fx)
 const rim=new T.PointLight(0xffb969,0,2.28,1.64);rim.position.set(.32,1.3,2.96);scene.add(rim)
 const dining=new T.PointLight(0xffc98e,0,2.14,1.48);dining.position.set(1.76,1.75,4.4);scene.add(dining)
 const ambient=scene.children.find(o=>o.isHemisphereLight)
 const wallLights=scene.children.filter(o=>o.isPointLight&&o.position.y===1.88)
 const device=id=>m.components.find(d=>d.id===id)
 const mix=T.MathUtils.lerp
 const sat=(v)=>Math.max(0,Math.min(1,v))
 const baseSky=new T.Color(0xe2f7ff),nightSky=new T.Color(0x36587e)
 
 const glazing=new Set(),twilight=new T.Color(0x172945)
 let dome
 m.root.traverse(o=>{if(o.isMesh&&o.geometry.parameters?.radius===65)dome=o.material; if(o.material?.name==='Aged float glass')glazing.add(o.material)})
 window.shots=shots
 window.frame=(frame)=>{
   const {k,key,t,progress,fold,day}=state(frame/30)
   const plan=key==='plan'
   const camera=plan?iso:cam
   floor.visible=plan
   m.updateView({mode:plan?'iso':'walk',night:false,building:false,aged:true,systems:false})
   m.renovation.update(progress)
   for(const d of m.components){
      if(d.kind==='light')d.on=t>=30.5&&d.installed&&!plan
      if(d.kind==='door'){
       const open=d.id==='door4'?fold:d.id==='door5'?(key==='hall'?1:0):d.id==='door3'&&['galley','kit','kitchen'].includes(key)?0:1
       d.on=d.frac=d.target=d.from=open
      }
   }
   device('television').on=t>=38
   device('tap3').on=key==='kitchen'?65*sat((t-46.37)*6)*sat((47.91-t)*6):0
   device('fan').on=key==='bath'
   m.tick(t,1/30)
   if(plan){
     for(const d of m.components)if(d.kind==='light')d.g.visible=false
     const [a,e,h]=k
     iso.position.set(2.48+Math.sin(a)*21*Math.cos(e),1.22+Math.sin(e)*21,3.41+Math.cos(a)*21*Math.cos(e))
     iso.lookAt(2.48,1.22,3.41)
     iso.left=-h*9/32;iso.right=-iso.left;iso.top=h/2;iso.bottom=-h/2
   }else{
     cam.position.fromArray(k)
     cam.lookAt(k[3],k[4],k[5]);cam.fov=k[6]
   }
   if(ao.camera!==camera){
     ao.camera=camera; const db=ao.configuration.depthBufferType
     ao.configureAOPass(db,plan);ao.configureDenoisePass(db,plan);ao.configureEffectCompositer(db,plan)
   }
   camera.updateProjectionMatrix();camera.updateMatrixWorld()
   // Westering light, with a mild travel of the window shadows during construction.
   const after=progress>=9.02
   const windowSun=key==='suite'||key==='double'||key==='sage'
   const transit=t<4?.45:after?.74:Math.sin(t*.58)*.67
   sun.position.set(windowSun?12:2.1+transit*4.3,plan?16:6.9+transit*1.4,windowSun?1.4:-7.25)
   sun.intensity=plan?1.69:day*(after?2.13:2.32)
   sun.color.set(t<4?0xfff3dc:0xffe3b6)
   for(const mat of glazing){
     mat.color.set(0xe2f6fb).lerp(twilight,1-day**2.5)
     mat.opacity=mix(.84,.36,day)
   }
   if(dome)dome.color.copy(nightSky).lerp(baseSky,day)
   for(const light of wallLights)light.intensity*=day
   ambient.intensity=plan?1.47:(t<4?.71:after?.68:.78)*day+.11
   scene.environmentIntensity=(plan?.39:.205)*day+.045
   rim.intensity=after?mix(1.12,.27,day):0
   dining.intensity=after?mix(.96,.32,day):0
   r.toneMappingExposure=plan?.93:t<4?.899:t<30.5?.99:mix(.86,.80,day)
   composer.render(1/30)
 }
 window.capture=async (id)=>{
   window.frame(id)
   const file=await new Promise(done=>canvas.toBlob(done,'image/jpeg',.978))
   const response=await fetch('/f/'+id,{method:'POST',body:await file.arrayBuffer()})
   if(!response.ok)throw Error('send failed '+id)
 }
 return gpu?gl.getParameter(gpu.UNMASKED_RENDERER_WEBGL):'WebGL2'
}
