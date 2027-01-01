import {createPlayer} from './scan/player.js'
import {createLesson,lakePose} from './lesson.js'
import {setup} from './view.js'
import {start,clamp,SITES,field,region,closest,collect,move,limit,PLANES,plane,crossSection,clearance,zero} from './space.js'
import {rotations} from './rotation.js'
import {cartography} from './map.js'
import {direct,length,tourLine} from './tour.js'
import {woodlandPose,forestLength} from './woodland-tour.js'

const $=id=>document.getElementById(id)
const p=start(),held=new Set()
const gates=[$('gateNeg'),$('gateMid'),$('gatePos')]
const stops=[-1.64,0,1.64]
let comparing=false
function compare(i){
 if(outing)vistaReturn()
 stop();spin.reset();spin.toggle(false);clearKeys()
 desired=stops[i];comparing=true
}
const scene=$('scene'),hud=$('hud'),big=$('map'),guide=$('instructions'),end=$('win')
const plot=cartography($('plot'),$('bigplot'))
const signed=n=>(n>=.005?'+':n<=-.005?'−':'')+Math.abs(n).toFixed(2)
const setText=(id,s)=>{if($(id).textContent!==s)$(id).textContent=s}
let view,destination=null,tour=null,drag=null,toastTime=0,joystick=[0,0],desired=0
const spin=rotations(p,stop)
let outing=0,returnPose=null,woodlandMode=false
const lesson=createLesson(scene,()=>view,clearKeys,()=>{last=performance.now();view.render(p)})
const scanner=createPlayer(scene,()=>view,()=>{clearKeys();stop();spin.toggle(false)},()=>{last=performance.now();view.render(p)})
function setOuting(step){
  outing=step
  $('lakeView').querySelector('span').textContent=['去湖边','看极光','回原位'][step]
  if(!step)returnPose=null
}
function vistaReturn(){
 if(!returnPose)return
 Object.assign(p,returnPose,{time:p.time,found:p.found})
 setOuting(0);spin.sync();desired=p.w
}
function vista(){
 stop();clearKeys();comparing=false;spin.toggle(false)
 if(!outing)returnPose=structuredClone(p)
 if(outing===2){
   vistaReturn()
 }else{
   Object.assign(p,start(),lakePose(outing?3.8:-1.64),{time:p.time,found:p.found})
   setOuting(outing+1)
 }
 spin.sync();desired=p.w
}
let shiftHeld=0,last=0,recent=0,winPending=false,frameNo=0
let controlled=false,previewTour=false
const demo=location.hash==='#test'
const activeDialog=()=>document.querySelector('dialog[open]')
function say(s,seconds=2.1){
 setText('toast',s);$('toast').classList.add('visible');toastTime=p.time+seconds
}
function stop(){
 if(tour===null)return
 tour=null;desired=p.w;spin.sync();p.fov=0;woodlandMode=false
 $('tour').classList.remove('playing')
 $('tour').innerHTML='<svg><use href="#play"/></svg><span>漫游</span>'
 $('tourinfo').hidden=true
}
function clearKeys(){
 held.clear();drag=null;joystick=[0,0];shiftHeld=0;$('stick').firstElementChild.style.transform=''
}
function home(fresh=false){
 stop();clearKeys();destination=null;comparing=false;setOuting(0)
 const {time,found}=p
 Object.assign(p,start(),{time})
 if(!fresh)p.found=found
 winPending=false;desired=0;spin.sync(true)
 $('toast').classList.remove('visible')
 if(fresh)say('星核已复位')
}
function toggleTour(forest=false){
 const useGrove=forest===true
 if(tour!==null){const wasSame=woodlandMode===useGrove;stop();if(wasSame)return}
 woodlandMode=useGrove
 comparing=false;clearKeys();setOuting(0);tour=0
 if(woodlandMode)Object.assign(p,woodlandPose(0),{found:p.found})
 else direct(p,0)
 spin.sync()
 $('tour').classList.add('playing')
 $('tour').innerHTML='<svg><use href="#stop"/></svg><span>结束</span>'
 setText('tourinfo',woodlandMode?'琥珀林  ·  移动即可接管':tourLine(0));$('tourinfo').hidden=false;spin.toggle(false)
 $('toast').classList.remove('visible')
}
function target(){
 return destination&&!p.found[destination.id]?destination:closest(p)
}
function openPanel(panel){
 if(activeDialog())activeDialog().close()
 clearKeys()
 spin.toggle(false)
 if(panel===big){
   const b=target()
   $('destinations').replaceChildren(...SITES.map(site=>{
    const btn=document.createElement('button')
    btn.innerHTML=site.star+' · '+site.title+'<small>'+(p.found[site.id]?'已收集':'W '+signed(site.w))+'</small>'
    btn.style.color=site.hex;btn.disabled=p.found[site.id];btn.classList.toggle('selected',b===site)
    btn.onclick=()=>{
      stop();destination=site;big.close()
      say('追踪「'+site.star+'」 · W '+signed(site.w))
    }
    return btn
   }))
 }
 panel.showModal()
}
async function fullscreen(){
 try{
   if(document.fullscreenElement)await document.exitFullscreen()
   else await document.documentElement.requestFullscreen()
 }catch{say('浏览器未允许全屏')}
}
function inputs(){
 $('lakeView').onclick=vista
 $('groveView').onclick=()=>toggleTour(true)
 gates.forEach((g,i)=>g.onclick=()=>compare(i))
 for(const btn of document.querySelectorAll('dialog button.close'))btn.onclick=()=>btn.closest('dialog').close()
 for(const panel of document.querySelectorAll('dialog'))panel.addEventListener('click',e=>{
   if(e.target!==panel)return
   const r=panel.getBoundingClientRect()
   if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)panel.close()
 })
 $('help').onclick=()=>openPanel(guide)
 $('tour').onclick=toggleTour
 $('reset').onclick=()=>home()
 $('again').onclick=$('replay').onclick=()=>{activeDialog().close();home(true)}
 $('full').onclick=fullscreen
 $('mini').onclick=$('objective').onclick=()=>openPanel(big)
 $('follow').onclick=()=>{destination=null;big.close();say('已切换到最近的星核')}
 $('dimension').oninput=e=>{stop();comparing=false;desired=+e.target.value}
 for(const [id,k] of [['rise','Space'],['drop','KeyV'],['acrossL','BracketLeft'],['acrossR','BracketRight']]){
   const btn=$(id)
   btn.onpointerdown=e=>{stop();btn.setPointerCapture(e.pointerId);held.add(k)}
   btn.onlostpointercapture=()=>held.delete(k)
 }
 for(let [id,sign] of [['minus',-1],['plus',1]]){
   const button=$(id)
   button.onpointerdown=e=>{button.setPointerCapture(e.pointerId);stop();shiftHeld=sign;desired=clamp(desired+.14*sign,-limit,limit)}
   button.onlostpointercapture=()=>shiftHeld=0
   button.onclick=e=>{if(!e.detail){stop();desired=clamp(desired+.25*sign,-limit,limit)}}
 }
 document.addEventListener('keydown',e=>{
  if(e.metaKey||e.altKey||e.ctrlKey)return
  const k=e.code
  if(scanner.opened){scanner.key(e);return}
  if(lesson.opened){if(!e.repeat)lesson.key(e);return}
  if(activeDialog()){
    if((k==='KeyM'&&big.open)||(k==='Slash'&&guide.open))activeDialog().close()
    return
  }
  if(['ArrowDown','ArrowUp','ArrowLeft','ArrowRight'].includes(k)&&e.target.tagName==='INPUT')return
  if(['KeyW','KeyS','KeyA','KeyD','KeyQ','KeyE','KeyZ','KeyC','Space','KeyV','BracketLeft','BracketRight','ArrowDown','ArrowUp','ArrowLeft','ArrowRight','ShiftLeft','ShiftRight'].includes(k)){
   e.preventDefault();held.add(k);stop();return
  }
  if(e.repeat)return
  if(k==='KeyX')spin.reset()
  if(k==='KeyG')spin.toggle()
  if(/^(Digit|Numpad)[1-6]$/.test(k)){stop();spin.choose(PLANES[Number(k.at(-1))-1])}
  if(/^(Digit|Numpad)[7-9]$/.test(k))compare(Number(k.at(-1))-7)
  if(k==='KeyY')scanner.show()
  if(k==='KeyI')lesson.show()
  if(k==='KeyL')vista()
  if(k==='KeyB')toggleTour(true)
  if(k==='KeyM')openPanel(big)
  if(k==='Slash'||k==='F1'){e.preventDefault();openPanel(guide)}
  if(k==='KeyT')toggleTour()
  if(k==='KeyH')hud.hidden=!hud.hidden
  if(k==='KeyR')home()
  if(k==='KeyF')fullscreen()
  if(k==='Escape'){stop();spin.toggle(false);hud.hidden=false}
 })
 addEventListener('keyup',e=>held.delete(e.code))
 addEventListener('blur',clearKeys)
 addEventListener('visibilitychange',()=>{clearKeys();last=performance.now()})
 scene.addEventListener('pointerdown',e=>{
   if(scanner.opened||lesson.opened||drag)return
   stop();document.activeElement.blur()
   scene.setPointerCapture(e.pointerId);drag={id:e.pointerId,x:e.clientX,y:e.clientY,right:e.button===2}
 })
 scene.onpointermove=e=>{
   if(!drag||e.pointerId!==drag.id)return
   let dx=e.clientX-drag.x,dy=e.clientY-drag.y
   if(drag.right)spin.adjust(dx*234/innerWidth)
   else{
    p.yaw-=dx*2.69/Math.max(450,innerWidth)
    p.pitch=clamp(p.pitch-dy*1.98/Math.max(480,innerHeight),-1.32,1.36)
   }
   drag.x=e.clientX;drag.y=e.clientY
 }
 scene.onlostpointercapture=()=>drag=null
 scene.oncontextmenu=e=>e.preventDefault()
 addEventListener('wheel',e=>{
   if(scanner.opened||lesson.opened||activeDialog()||e.ctrlKey)return
   e.preventDefault();stop();comparing=false
   desired=clamp(desired+clamp(e.deltaY*(e.deltaMode===0?.0056:.16),-.9,.9),-limit,limit)
 },{passive:false})
 const pad=$('stick')
 function stick(e){
   const r=pad.getBoundingClientRect(),x=e.clientX-r.left-r.width/2,y=e.clientY-r.top-r.height/2
   const l=Math.max(Math.hypot(x,y),r.width*.335)
   joystick=[x/l,-y/l]
   pad.firstElementChild.style.transform='translate('+joystick[0]*r.width*.335+'px,'+-joystick[1]*r.height*.335+'px)'
 }
 pad.onpointerdown=e=>{stop();pad.setPointerCapture(e.pointerId);stick(e)}
 pad.onpointermove=e=>{if(pad.hasPointerCapture(e.pointerId))stick(e)}
 pad.onlostpointercapture=()=>{joystick=[0,0];pad.firstElementChild.style.transform=''}
 addEventListener('resize',()=>{if(!view||scanner.opened||lesson.opened)return;view.resize(view.scale);if(controlled){update();view.render(p)}})
}
function tick(dt){
 p.time+=dt
 if(toastTime<p.time)$('toast').classList.remove('visible')
 if(tour!==null){
   tour+=dt
   if(woodlandMode){
     Object.assign(p,woodlandPose(tour),{found:p.found})
     if(tour>=forestLength)stop()
   }else{
     direct(p,tour)
     setText('tourinfo',tourLine(tour))
     if(tour>=length)stop()
   }
   return
 }
 const key=c=>held.has('Key'+c)||held.has(c)?1:0
 const tilt=key('C')-key('Z')
 const w=key('E')-key('Q')+shiftHeld
 spin.tick(dt,tilt)
 desired=clamp(desired+w*2.81*dt,-limit,limit)
 if(!w&&Math.abs(desired-p.w)>.0001&&Math.abs(plane(p).n[3])>.999999){
   for(let b of SITES)if(Math.abs(desired-b.w)<.127){desired=b.w;break}
 }
 if(w||Math.abs(desired-p.w)<.003)comparing=false
 let diff=(desired-p.w)*(1-Math.exp(-(comparing?4.5:13)*dt))
 if(Math.abs(desired-p.w)<.003)diff=desired-p.w
 const n=Math.max(1,Math.ceil(Math.abs(diff)/.061))
 for(let i=0;i<n;i++){
   let next=p.w+diff/n
   if(clearance(p.x,p.z,next,p.y)<0){
    desired=p.w
    if(p.time>recent){
      const site=SITES.find(b=>Math.hypot(p.x-b.x,p.z-b.z)<.63&&Math.abs(next-b.w)<1.431)
      const hint=site?'移开一步，避开「'+site.star+'」的底座':region(field(p.x,p.z,next))===1?'先离开墙边或家具，再移动切面':'前方有障碍，请横移几步再切片'
      say(hint);recent=p.time+2.45
    }
    break
   }
   p.w=next
 }
 p.yaw+=(key('ArrowLeft')-key('ArrowRight'))*dt*1.61
 let x=key('D')-key('A')+joystick[0],z=key('W')-key('S')+key('ArrowUp')-key('ArrowDown')+joystick[1]
 const lift=key('Space')-key('V'),across=key('BracketRight')-key('BracketLeft')
 const speed=(key('ShiftLeft')||key('ShiftRight')?4.48:2.62)*dt/Math.max(1,Math.hypot(x,z,lift,across))
 const old=p.w
 if((x||z||lift||across)&&move(p,x*speed,z*speed,lift*speed,across*speed)){
   p.step+=Math.hypot(x,z)*speed*3.27
   desired=clamp(desired+p.w-old,-limit,limit)
 }else if((x||z||lift||across)&&p.time>recent&&(p.y<.62||p.y>4.56)){
   say('到达高度边界，反向移动或按 R 返回');recent=p.time+2.45
 }else if((x||z||lift||across)&&Math.abs(p.w)>4.95&&p.time>recent){
   say('已到 W 边缘，按 X 放平切面');recent=p.time+2.45
 }
 p.bob+=(((x||z) ? .021*Math.sin(p.step) : 0)-p.bob)*(1-Math.exp(-15*dt))
 const item=collect(p)
 if(item){
   if(destination===item)destination=null
   say('已收集「'+item.star+'」  '+p.found.filter(Boolean).length+' / 3')
   if(p.found.every(Boolean))winPending=p.time+1.1
 }
 if(winPending&&p.time>winPending){winPending=false;$('toast').classList.remove('visible');openPanel(end)}
}
const dots=SITES.map(b=>{
 const icon=document.createElement('i')
 icon.style.left=(50+b.w*10)+'%';icon.style.setProperty('--c',b.hex)
 $('dots').append(icon);return icon
})
function update(){
 const b=target(),now=SITES[region(field(p.x,p.z,p.w))]
 if(big.open)plot(p,b,true)
 if(hud.hidden)return
 setText('place',p.z< -8.9&&Math.abs(p.x)<1.9?'湖畔':now.title)
 const horizontal=Math.abs(plane(p).n[3])>.9999
 gates.forEach((g,i)=>g.classList.toggle('current',horizontal&&Math.abs(p.w-stops[i])<.077))
 hud.style.setProperty('--accent',now.hex)
 setText('pos','W '+signed(p.w))
 spin.show(tour!==null||previewTour)
 $('dimension').value=tour===null?desired:p.w
 $('hand').style.left=(p.w+limit)*10+'%'
 dots.forEach((el,i)=>el.hidden=p.found[i])
 setText('goal',b?'收集星核　'+p.found.filter(Boolean).length+' / 3':'星轨已合拢')
 if(b){
   const q=plane(p),{u,v,z,d}=crossSection(p,b,q)
   const turn=Math.atan2(u,-z)+p.yaw
   let hint=Math.hypot(u,v,z).toFixed(1)+' m'
   if(Math.abs(d)>.20)hint=Math.abs(q.n[3])>.99999?'W '+signed(b.w):'法向 '+signed(d)
   else if(Math.abs(v)>1.15)hint=(v>0?'上升 ':'下降 ')+Math.abs(v).toFixed(1)+' m'
   setText('range',b.star+'　·　'+hint)
   $('compass').firstElementChild.style.transform='rotate('+turn+'rad)'
   $('objective').style.setProperty('--goal',b.hex)
   $('compass').hidden=false
 }else{
   setText('range','已收集 3 / 3')
   $('compass').hidden=true
 }
 if(++frameNo%2===0||controlled)plot(p,b)
}
function frame(now){
 if(controlled)return
 const dt=clamp((now-last)*.001,0,.055);last=now
 if(scanner.opened){scanner.tick(dt);requestAnimationFrame(frame);return}
 if(lesson.opened){lesson.frame(dt);requestAnimationFrame(frame);return}
 if(!activeDialog())tick(dt)
 update();view.render(p);requestAnimationFrame(frame)
}
async function init(){
 const openGuide=lessonFirst||location.hash==='#explain'
 if(scene.getContext('webgl2',{antialias:false,alpha:false,powerPreference:'high-performance',preserveDrawingBuffer:demo})){
   try{view=await setup(scene,textures)}catch(e){
     if(!stillViews.window)throw e
     console.warn('使用离线插图模式',e.message)
   }
 }
 inputs()
 if(openGuide||!view)lesson.show(0)
 else {
   lesson.started()
   if(scanFirst||location.hash==='#axis')scanner.show(!matchMedia('(prefers-reduced-motion: reduce)').matches&&!demo)
 }
 if(demo&&view){
  window.scanTest={frame:(t,scale=1)=>{controlled=true;scanner.frame(t,scale)},inspect:scanner.inspect}
  window.state4=p
  window.forestStats=view.forestStats
  window.groveSize=n=>view.resize(n)
  window.show=(props={})=>{
   if(scanner.opened)scanner.close()
   if(lesson.opened)lesson.exit()
   controlled=true;previewTour='direct' in props
   if('direct' in props){direct(p,props.direct);p.time=props.direct}
   else{
     if('rot' in props)props.rot={...zero(),...props.rot}
     Object.assign(p,props)
   }
   desired=p.w;spin.sync();update();view.render(p)
  }
  window.resume4=()=>{if(controlled){controlled=false;previewTour=false;last=performance.now();requestAnimationFrame(frame)}}
  window.step4=(n,keys)=>{
    held.clear();keys.forEach(k=>held.add(k))
    for(let i=0;i<n;i++)tick(1/60)
    held.clear();update();view.render(p)
  }
 }
 last=performance.now()
 frame(last)
 $('boot').remove()
}
init().catch(e=>{
 console.error(e)
 $('boot').textContent='启动失败，请在开启硬件加速的新版 Chrome 或 Edge 中打开。'
})