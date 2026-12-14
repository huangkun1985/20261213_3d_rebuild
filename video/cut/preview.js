// Browser-only edit decision list. No recording, encoding or scene render.
const $=id=>document.getElementById(id)
const ctx=$('frame').getContext('2d',{alpha:false}),v=$('source'),a=$('foley')
const assets={},pad=n=>String(n).padStart(2,'0'),clock=s=>pad(Math.floor(s/60))+':'+pad(Math.floor(s%60))
const clamp=x=>Math.min(1,Math.max(0,x)),smooth=x=>clamp(x)**2*(3-2*clamp(x))
let playing=false,muted=false,dragging=false,now=0,lastCut=-1,loaded=false,raf=0
function load(id,path){
 const im=assets[id]=new Image();im.src=path;return im.decode()
}
function label(str,x,y,size,align='left',color='#f3ecdd',weight=500,spacing=2){
 ctx.textAlign=align;ctx.textBaseline='middle';ctx.fillStyle=color;ctx.font=weight+' '+size+'px HanHK,sans-serif'
 ctx.letterSpacing=spacing+'px';ctx.fillText(str,x,y)
}
function poly(g,points){
 g.beginPath()
 for(let j=0;j<points.length;j+=2)g.lineTo(points[j],points[j+1])
 g.closePath();g.clip()
}
// Re-block the rear wall from the known corner coordinates. Translating the side regions
// keeps pipe clips, towels, WC, fan and the basin rigid instead of squeezing the entire gate.
function wet(g,img,photo=false,body=0){
 const h=photo?960:1280, W=img.videoWidth||img.naturalWidth,H=img.videoHeight||img.naturalHeight
 const [l,r,coreL,coreR]=photo?[210,545,329,458]:[104,528,241,416]
 const d=Math.round((r-l)*(room.oldWidth-room.width)/room.oldWidth/2)
 const x=[0,l,coreL,coreR,r,720],dx=[d,l+d,coreL,coreR,r-d,720-d]
 g.save()
 // The centre datum remains fixed across the three stages and while the vanity is seated.
 for(let i=0;i<5;i++){
  g.drawImage(img,x[i]*W/720,0,(x[i+1]-x[i])*W/720,H,dx[i],0,dx[i+1]-dx[i],h)
 }
 function rigid(side,points){
  g.save();g.translate(side*d,0);poly(g,points);g.drawImage(img,0,0,720,h);g.restore()
 }
 if(photo){
  rigid(-1,[505,76,704,76,704,489,526,489,532,315,495,315,495,140])
  rigid(-1,[519,542,692,542,720,578,720,960,617,960,487,680,480,581,526,580])
  rigid(1,[20,190,258,190,258,338,217,380,20,380])
  rigid(1,[12,412,209,412,209,532,246,532,246,596,205,596,190,795,12,795])
 }else if(body>=30){
  if(body>=30.75)rigid(-1,[501,740,680,740,720,760,720,1280,595,1280,469,988,469,849,460,824,460,804,518,803])
  if(body>=31.25)rigid(-1,[466,210,640,210,640,620,502,620,502,478,458,478,458,280])
  if(body>=32.25)rigid(1,[0,609,81,609,82,761,146,761,146,849,76,849,76,1019,0,1019])
  if(body>=33)rigid(1,[0,295,155,295,161,509,99,559,0,557])
 }
 // Keep the threshold in the foreground. Only the unphotographed slivers beyond the
 // source field of view use a temporary jamb treatment.
 for(const side of [0,1]){
  g.save()
  if(side){g.translate(720,0);g.scale(-1,1)}
  const shade=g.createLinearGradient(0,0,d,0)
  shade.addColorStop(0,'#aea694');shade.addColorStop(.7,'#dad3c6');shade.addColorStop(.96,'#c9bfae');shade.addColorStop(1,'#867b69')
  g.fillStyle=shade;g.fillRect(0,0,d,h)
  if(!side){
   for(let x=5;x<d-1;x+=10){g.fillStyle='#0002';g.fillRect(x,0,1,h);g.fillStyle='#fff4';g.fillRect(x+1,0,1,h)}
   g.fillStyle=shade;g.fillRect(0,h*.58,d,23);g.fillStyle='#0002';g.fillRect(0,h*.58+22,d,2)
  }
  const shadow=g.createLinearGradient(d,0,d+22,0)
  shadow.addColorStop(0,'#160c0036');shadow.addColorStop(1,'#160c0000')
  g.fillStyle=shadow;g.fillRect(d,0,22,h)
  g.restore()
 }
 g.restore()
}
function opener(t){
 const j=Math.min(3,Math.floor(t/2)),local=t-j*2
 const p=smooth((local-.49)/.88),x=Math.round(720*(1-p))
 ctx.fillStyle='#201f1b';ctx.fillRect(0,0,720,1280)
 ctx.drawImage(assets['before'+j],0,160,720,960)
 ctx.save();ctx.translate(0,160);ctx.beginPath();ctx.rect(x,0,720-x,960);ctx.clip()
 if(j===3)wet(ctx,assets.after3,true)
 else ctx.drawImage(assets['after'+j],0,0,720,960)
 ctx.restore()
 if(x>0&&x<720){ctx.fillStyle='#ebe2cd';ctx.fillRect(x-1,160,3,960)}
 label(views[j],46,88,37)
 label(pad(j+1)+'  /  04',673,89,25,'right','#d6bf99',400)
 if(p<.88)label('裝修前　實拍',46,1182,26)
 if(p>.12)label('裝修後　3D 模擬',674,1182,26,'right')
}
function equipment(s){
 ctx.drawImage(assets.bare,0,0)
 // The original kitchen frame contains the detached top of the chopping board.
 ctx.drawImage(assets.bare,350,628,13,32,333,628,13,32)
 for(const [at,,parts] of kitchen){
  if(s<at)break
  const f=1-(1-clamp((s-at)/.145))**3
  for(let [x,y,path] of parts){
   ctx.save();ctx.translate(x,y);poly(ctx,path)
   ctx.globalAlpha=clamp(f*1.7);ctx.translate(0,-6*(1-f))
   ctx.drawImage(assets.dressed,0,0);ctx.restore()
  }
 }
}
function paint(s){
 if(!loaded)return
 let note=''
 if(s<8){
  opener(s);note=views[Math.floor(s/2)]+'　／　實拍與模擬'
 }else if(s>=44.23&&s<46){
  equipment(s);note=kitchen.findLast(e=>e[0]<=s)?.[1]||'廚房設備'
 }else if(v.readyState>=2){
  if(s>=12&&s<20||s>=38&&s<42)wet(ctx,v,false,s-8)
  else ctx.drawImage(v,0,0,720,1280)
  for(const [start,end,str] of cards)if(s>=start&&s<end){
   const title=str==='午光'
   ctx.save();ctx.globalAlpha=Math.min(1,(s-start)*5,(end-s)*5)
   label(str,360,title?155:111,title?72:34,'center','#322d26',500,title?14:4)
   if(title)label('太子　廣東道',360,233,22,'center','#312a23',400)
   ctx.restore()
  }
 }
 const m=mapTime(s,1);now=m.time
 $('seek').value=now;$('time').textContent=clock(now)+' / 00:56'
 $('current').textContent=pad(m.i+1)+'　'+(note||edits[m.i][2])
 if(lastCut!==m.i){
  lastCut=m.i
  document.querySelectorAll('#chapters button').forEach((b,i)=>b.classList.toggle('active',i===m.i))
 }
}
// Audition two short accents from the existing ASMR stem at their new landing points.
const accents=[[45.33,58.97,.31],[45.63,48.26,.34]].map(([at,src,len])=>{
 const sample=new Audio(a.src);sample.preload='auto';sample.volume=.56
 sample.addEventListener('loadedmetadata',()=>{sample.currentTime=src},{once:true})
 return {at,src,len,sample}
})
let prev=0
function fx(s){
 for(const {at,src,len,sample} of accents){
  if(prev<at&&s>=at&&s-prev<.12&&!muted){
   sample.currentTime=src;sample.playbackRate=1.07;sample.play().catch(()=>{})
  }
  if(!sample.paused&&(sample.currentTime>=src+len||s<at||s>at+len+.05||muted))sample.pause()
 }
 prev=s
}
function pause(){
 for(const {sample} of accents)sample.pause()
 playing=false;cancelAnimationFrame(raf);a.pause();v.pause();$('play').textContent=now>=duration?'重播':'播放'
}
function sync(s,force=false){
 const m=mapTime(s,1)
 if(a.playbackRate!==m.speed)a.playbackRate=m.speed
 if(v.playbackRate!==m.speed)v.playbackRate=m.speed
 const target=Math.min(59.98,Math.max(0,s-8))
 if(force||(!v.seeking&&Math.abs(v.currentTime-target)>.095))v.currentTime=target
 if(playing&&s>=8&&s<67.96){
  if(v.paused)v.play().catch(()=>{})
 }else v.pause()
}
function jump(t){
 if(!loaded)return
 const s=mapTime(Math.min(duration,Math.max(0,t))).source
 prev=s;fx(s);a.currentTime=s;sync(s,true);paint(s)
}
function tick(){
 if(!playing)return
 let s=a.currentTime
 if(a.ended||s>=67.993){paint(68);pause();return}
 sync(s);paint(s);fx(s)
 raf=requestAnimationFrame(tick)
}
function play(){
 if(!loaded||playing)return
 if(now>=55.99)jump(0)
 playing=true;$('play').textContent='暫停';sync(a.currentTime)
 a.play().catch(err=>{if(err.name!=='AbortError'){pause();$('current').textContent='請按播放以開始'}})
 raf=requestAnimationFrame(tick)
}
function toggle(){if(playing)pause();else play()}
function replay(t){jump(t);play()}
for(const [t,,name] of edits.slice(0,-1)){
 const b=document.createElement('button')
 b.innerHTML='<time>'+clock(t)+'</time>'+name;b.onclick=()=>replay(t)
 $('chapters').appendChild(b)
}
$('seek').oninput=e=>jump(+e.target.value)
$('seek').onpointerdown=()=>{dragging=playing;pause()}
window.addEventListener('pointerup',()=>{if(dragging){dragging=false;play()}})
$('play').onclick=$('stage').onclick=toggle
$('full').onclick=()=>document.fullscreenElement?document.exitFullscreen():$('stage').requestFullscreen()
$('sound').onclick=()=>{muted=!muted;a.muted=muted;$('sound').textContent=muted?'開啟聲音':'靜音'}
$('bath').onclick=()=>{pause();$('check').showModal()}
$('close').onclick=()=>$('check').close()
$('kitchen').onclick=()=>replay(35.84)
document.addEventListener('keydown',e=>{
 if($('check').open||e.target.matches('input,button,a'))return
 if(e.code==='Space'){e.preventDefault();toggle()}
 if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();jump(now+(e.key==='ArrowRight'?1:-1)*(e.shiftKey?1/24:1))}
})
v.onseeked=()=>paint(a.currentTime)
a.onended=()=>{paint(68);pause()}
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()})
const waitFor=(el)=>el.readyState>=2?Promise.resolve():new Promise((ok,bad)=>{el.addEventListener('loadeddata',ok,{once:true});el.addEventListener('error',bad,{once:true})})
Promise.all([document.fonts.load('500 36px HanHK','午光廣東道'),waitFor(a),waitFor(v),
 ...views.flatMap((_,j)=>[load('before'+j,'../0'+(j+1)+'.webp'),load('after'+j,'../output/compare/final/0'+(j+1)+'.png')]),
 load('bare','../output/day/nightSelect/0440.png'),load('dressed','../output/day/nightSelect/0444.png')
]).then(()=>{
 loaded=true;v.muted=true;wet($('mock').getContext('2d'),assets.after3,true)
 $('play').disabled=false;$('play').textContent='播放';paint(0)
 if(location.hash==='#kitchen')jump(36.12)
 if(location.hash==='#bath')jump(34.02)
}).catch(e=>{$('current').textContent='未能載入本機素材';console.error(e)})

