import {createStage} from './render.js'
import {axes,settings,sectionName,cycle} from './space.js'
import {duration,guidePose,parts,caption} from './film.js'
import {annotate} from './diagrams.js'
import {clamp} from '../space.js'

const $=id=>document.getElementById(id)
const set=(id,t)=>{if($(id).textContent!==t)$(id).textContent=t}
const pad=n=>String(n).padStart(2,'0')
const timestamp=t=>pad(Math.floor(t/60))+':'+pad(Math.floor(t%60))
export function createPlayer(canvas,context,enter,release){
 const root=$('scan'),port=$('port'),scrub=$('scanRange'),source=$('sourcePanel'),labels=$('scanLines'),ruler=$('ruler')
 const directions=[...root.querySelectorAll('[data-dir]')],views=[...root.querySelectorAll('[data-spot]')]
 const speeds=[1,1.5,2,.25,.5]
 let opened=false,stage,guide=false,elapsed=0,rate=1,playing=false,dirty=true,state=settings('Y','wall'),oldHud,drag=null,scale=1,rev=false
 let trackKey=''
 function size(){
   if(!opened)return
   context().resize(scale)
   trackKey='';dirty=true
 }
 new ResizeObserver(size).observe(port)
 function show(play=true){
   if(!context())return
   if(!opened){
    enter();oldHud=$('hud').hidden
    $('hud').hidden=true
    $('toast').classList.remove('visible')
    if(!stage)stage=createStage(context())
    opened=true;root.hidden=false;port.prepend(canvas)
    size()
   }
   playing=play
   if(guide&&elapsed>=duration&&playing)elapsed=0
   dirty=true
   paint()
 }
 function close(){
   if(!opened)return
   opened=false;playing=false;drag=null
   root.hidden=true
   $('hud').before(canvas)
   $('hud').hidden=oldHud
   context().resize(1);release()
 }
 function breakAway(){
   if(guide){
     const {axis,spot,value,yaw,pitch,zoom}=state
     state={...settings(axis,spot),value,yaw,pitch,zoom}
     guide=false
   }
   dirty=true
 }
 function select(axis,spot=state.spot){
   breakAway()
   const prev=state
   state=settings(axis,spot)
   if(state.axis===prev.axis){
     state.value=clamp(prev.value,state.lo,state.hi)
     if(state.spot==='tree'&&prev.spot!=='tree')state.value=.1
   }
   state.guides=prev.guides
   trackKey='';dirty=true
 }
 function startFilm(){
   if(guide){breakAway();playing=false;return}
   elapsed=0;guide=true;playing=true;rate=1;rev=false
   state=guidePose(0);dirty=true
 }
 function jump(v){
   playing=false
   if(guide){elapsed=clamp(v,0,duration);state=guidePose(elapsed)}
   else state.value=clamp(v,state.lo,state.hi)
   dirty=true
 }
 function toggle(){
   if(guide&&!playing){
     if(elapsed>=duration&&!rev)elapsed=0
     else if(elapsed<=0&&rev)elapsed=duration
   }
   playing=!playing;dirty=true
 }
 function range(){
   const lo=guide?0:state.lo,hi=guide?duration:state.hi,v=guide?elapsed:state.value
   const key=[guide,lo,hi,state.axis,scrub.clientWidth].join('-')
   if(key!==trackKey){
     trackKey=key
     const unit=guide?'s':axes[state.axis].unit
     scrub.min=lo;scrub.max=hi;scrub.step=.001
     scrub.setAttribute('aria-label',guide?'导览进度':state.axis+' 轴位置')
     const ticks=guide?parts:[lo,...axes[state.axis].anchors.filter(j=>j>lo+.31&&j<hi-.31),hi]
     const size=scrub.clientWidth,stop=size/(hi-lo)
     let last=-60
     ruler.replaceChildren()
     for(const [i,n] of ticks.entries()){
       const t=(n-lo)*stop
       const add=tag=>{
         const el=document.createElement(tag)
         el.style.left=100*(n-lo)/(hi-lo)+'%';ruler.append(el)
         return el
       }
       add('i')
       if(i&&i!==ticks.length-1&&(t-last<Math.max(40,size*.056)||size-t<Math.max(64,size*.075)))continue
       const label=add('span')
       label.textContent=guide?timestamp(n):Number(n.toFixed(2))+(unit==='°'?'°':'')
       if(i===0)label.className='first'
       else if(i===ticks.length-1)label.className='last'
       last=t+(i===0?21:0)
     }
   }
   scrub.value=v
   scrub.setAttribute('aria-valuetext',guide?timestamp(v):v.toFixed(2)+' '+axes[state.axis].unit)
   scrub.parentElement.style.setProperty('--at',100*(v-lo)/(hi-lo)+'%')
 }
 function paint(){
   const {axis,spot,value,detail,guides}=state
   root.classList.toggle('isFilm',guide)
   for(const el of directions)el.setAttribute('aria-pressed',String(el.dataset.dir===axis))
   for(const el of views){
     const key=el.dataset.spot
     el.hidden=key==='tree'?axis!=='Y':key==='wall'?!['Y','R','W'].includes(axis):false
     el.setAttribute('aria-pressed',String(key===spot))
   }
   $('film').setAttribute('aria-pressed',String(guide))
   const filmText=guide?'退出导览':'导览'
   if($('film').querySelector('span').textContent!==filmText)$('film').querySelector('span').textContent=filmText
   $('film').setAttribute('aria-label',guide?'退出导览':'完整导览')
   $('runScan').setAttribute('aria-label',playing?'暂停':'播放')
   const glyph=playing?'#scanPause':'#play'
   if($('runScan').querySelector('use').getAttribute('href')!==glyph)$('runScan').querySelector('use').setAttribute('href',glyph)
   $('reverseScan').classList.toggle('back',guide?rev:state.dir<0)
   $('reverseScan').setAttribute('aria-pressed',String(guide?rev:state.dir<0))
   set('rate',rate+'×')
   set('axisName',axis==='R'?'θ':axis)
   set('axisValue',value.toFixed(axis==='R'?1:2).replace('-','−'))
   set('units',axes[axis].unit)
   set('scanKicker',axis==='R'?'YW 旋转':axes[axis].name+'扫描')
   set('projection',axis==='R'&&value===90?'X · W · Z':axis==='R'&&value===0?'X · Y · Z':axes[axis].basis)
   const wallAt=value<.39?'墙脚与门槛':value<2.24?'门洞与圆窗':value<3.4?'侧窗高度':value<4.95?'圆窗上部':'窗楣与墙顶'
   set('stageName',spot==='inside'?'切片内的视野':spot==='wall'&&axis==='Y'?wallAt:spot==='tree'?(value<.36?'根系':value<1.73?'树干':value<3.61?'主枝分叉':'树冠'):sectionName(axis,value))
   const [title,text]=caption(state)
   set('filmChapter',title)
   set('insight',text)
   set('sideText',spot==='tree'?'横线是当前高度。下图是同一棵枫树的横截面。':axis==='Y'?'三条线标出相同的高度 Y。右图上下方向是 W，三层同时可见。':axis==='R'?'亮线表示竖直方向，圆点是固定的旋转中心。':axis==='W'?'在 XYZ 空间中看同一座天文台的不同截面。':'金线是俯视图里的扫描位置。')
   $('showMore').hidden=spot!=='tree'&&!(spot==='all'&&'XYZ'.includes(axis))
   set('showMore',spot==='tree'?'完整 W 跨度':'陈设与林地')
   $('showMore').setAttribute('aria-pressed',String(detail))
   $('markToggle').hidden=spot==='inside'
   $('markToggle').setAttribute('aria-pressed',String(guides))
   $('emptyNote').hidden=true
   range()
   stage.render(state)
   $('emptyNote').hidden=spot==='inside'||stage.count>0
   annotate(source,labels,stage,state)
   dirty=false
 }
 function tick(dt){
   if(!opened)return
   if(playing){
     if(guide){
       elapsed=clamp(elapsed+dt*rate*(rev?-1:1),0,duration)
       state=guidePose(elapsed)
       if(elapsed===duration&&!rev||elapsed===0&&rev)playing=false
     }else state=cycle(state,dt,rate)
     dirty=true
   }
   if(dirty)paint()
 }
 function key(e){
   const k=e.code
   if(k==='Escape'||k==='KeyY'){if(!e.repeat)close();return}
   if(k==='Space'){
     e.preventDefault()
     if(!e.repeat)toggle()
   }
   if(k==='ArrowRight'||k==='ArrowLeft'){
     e.preventDefault()
     jump((guide?elapsed:state.value)+(k==='ArrowRight'?1:-1)*(guide?.25:state.axis==='R'?1:.025))
   }
   if(e.repeat)return
   if(k==='KeyD')startFilm()
   if(k==='KeyR')home()
   if(/^Digit[1-5]$/.test(k))select(['X','Y','Z','W','R'][Number(k.at(-1))-1])
 }
 function home(){
   breakAway()
   const {yaw,pitch,zoom}=settings(state.axis,state.spot)
   Object.assign(state,{yaw,pitch,zoom})
 }
 $('openScan').onclick=()=>show(true)
 $('scanExit').onclick=close
 $('runScan').onclick=toggle
 $('film').onclick=startFilm
 $('orbitHome').onclick=home
 $('markToggle').onclick=()=>{state.guides=!state.guides;dirty=true}
 $('showMore').onclick=()=>{state.detail=!state.detail;dirty=true}
 $('reverseScan').onclick=()=>{if(guide)rev=!rev;else state.dir*=-1;dirty=true}
 $('rate').onclick=()=>{rate=speeds[(speeds.indexOf(rate)+1)%speeds.length];dirty=true}
 scrub.oninput=e=>jump(e.target.valueAsNumber)
 for(const el of directions)el.onclick=()=>select(el.dataset.dir)
 for(const el of views)el.onclick=()=>select(state.axis,el.dataset.spot)
 port.addEventListener('pointerdown',e=>{
    if(e.target.closest('button')||drag)return
    breakAway()
    port.setPointerCapture(e.pointerId)
    drag=[e.pointerId,e.clientX,e.clientY]
 })
 port.addEventListener('pointermove',e=>{
    if(!drag||drag[0]!==e.pointerId)return
    const speed=state.spot==='inside'?-1:1
    state.yaw+=speed*(e.clientX-drag[1])*4.8/port.clientWidth
    state.pitch=clamp(state.pitch+speed*(e.clientY-drag[2])*2.8/port.clientHeight,-1.39,1.43)
    drag=[e.pointerId,e.clientX,e.clientY];dirty=true
 })
 port.onlostpointercapture=()=>drag=null
 port.onwheel=e=>{
    if(e.ctrlKey)return
    e.preventDefault();breakAway()
    state.zoom=clamp(state.zoom*Math.exp(-e.deltaY*.0014),.52,2.6)
 }
 function frame(t,quality=1){
   if(!opened)show(false)
   guide=true;elapsed=clamp(t,0,duration);playing=elapsed<duration
   state=guidePose(elapsed)
   if(scale!==quality){scale=quality;size()}
   paint()
 }
 return {get opened(){return opened},show,close,tick,key,frame,inspect:()=>({...state,playing,guide,elapsed,count:stage?.count})}
}