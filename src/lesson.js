import {orange,diagram,stackView} from './figures.js'
import {start,clamp} from './space.js'
import {opening,panel,section} from './structure.js'

const $=id=>document.getElementById(id)
const fmt=v=>(v>.001?'+':'')+v.toFixed(2).replace('-','−')
const chapters=[
 {key:'一颗橙子，一把刀',tag:'切面示意',label:'刀面的位置',low:-100,high:100,step:1,labels:['下端','中心','上端'],caption:'同一个球，越靠近中心，切出来的圆越大。',next:'看窗户变成门',choices:[]},
 {key:'沿第四个方向翻页',tag:'站在原地 · 只移动 W',label:'翻到哪一页 · W 位置',low:-1.64,high:1.64,step:.01,labels:['中门  −1.64','圆窗  0','双门  +1.64'],caption:'上方是三页墙面，下方是当前切面。',next:'湖与极光从哪来',choices:['各层开孔不同','每层都一样']},
 {key:'把风景和位置分开',tag:'同一片湖 · 固定机位',label:'第四维位置 W',low:-3.8,high:3.8,step:.01,labels:['−3.80','0','+3.80'],caption:'圆点是 W 位置。天空在 +1.13 到 +3.43 之间过渡。',next:'试试斜着切',choices:['随 W 变化','日光','夜空','夜空＋极光']},
 {key:'让不同的层相遇',tag:'XW 旋转 · 原地观察',label:'切面的倾角',low:-48,high:48,step:.5,labels:['左高  −48°','平切  0°','右高  +48°'],caption:'斜线表示切面，圆点是你。图上方的 W 更大。',next:'亲自探索',choices:[]}
]
export const lakePose=(w=0)=>({x:0,y:1.62,z:-9.36,w,yaw:.035,pitch:.12})
export function createLesson(scene,getView,clear,exitToWorld){
 const root=$('lesson'),stage=$('labStage'),slider=$('labRange'),note=$('labNote'),valueLabel=$('labValue')
 const pages=[...root.querySelectorAll('[data-page]')],articles=[...root.querySelectorAll('[data-article]')]
 const marks=[...root.querySelectorAll('[data-stop]')],dots=[...root.querySelectorAll('.pages i')]
 const canvas=$('citrus'),aux=$('profileDiagram')
 const values=[-68,0,0,-35],modes=[0,0,0,0]
 const pose=start()
 const reduce=matchMedia('(prefers-reduced-motion:reduce)').matches
 let spread=false,page=0,playing=false,period=0,from=0,to=0,mark=0,motion=false,currentTime=0,dirty=true,opened=false
 let previousHud=false,shown=false,walking=false,walkTime=0
 function updateSize(){
   if(!opened)return
   if(getView()&&page>0&&!scene.hidden)getView().resize(1)
   dirty=true
 }
 new ResizeObserver(updateSize).observe(stage)
 new ResizeObserver(()=>dirty=true).observe(aux)
 function stop(){
   motion=playing=walking=false
   $('walkout').setAttribute('aria-pressed','false')
   $('walkout').querySelector('span').textContent='从屋里走到湖边'
   if(opened)dirty=true
   $('autoLab').querySelector('span').textContent='自动演示'
   $('autoLab').querySelector('use').setAttribute('href','#play')
   $('autoLab').setAttribute('aria-label','自动演示')
 }
 function draw(){
   dirty=false
   const mode=modes[page],v=values[page],c=chapters[page]
   let tip='',label='',tag=c.tag
   const illustrated=page===0||page===1&&spread
   canvas.hidden=!illustrated
   scene.hidden=illustrated||!getView()
   $('labFallback').hidden=illustrated||!!getView()
   if(page===0){
     canvas.setAttribute('aria-label','左侧是切开的橙子，右侧是刀面上的圆')
     orange(canvas,v)
     const size=Math.sqrt(Math.max(0,1-(v/100)**2))
     label='圆的直径约 '+(size*10).toFixed(1)+' cm'
     tip=Math.abs(v)===100?'刀面刚碰到橙皮，截面只剩一个点。':Math.abs(v)<5?'这里最宽。再往另一头切，你会看到圆又慢慢变小。':'把橙子想成直径 10 厘米的球。拖动滑块，看看右边的圆怎样先变大、再变小。'
   }else{
     Object.assign(pose,start(),{time:currentTime,skyMix:-1,auroraLevel:1})
     if(page===1){
       pose.w=mode===1?0:v
       pose.pitch=.056
       const s=section(pose.w),m=panel(s,0),a=panel(s,1)
       const pass=x=>Math.min(opening(x,.14),opening(x,1.73))>.313
       label='W '+fmt(v)
       if(mode){
         tag='对照 · 重复同一页'
         tip='这里每页都复制 W = 0 的房间。即使换了页码，看到的也一直是圆窗。'
       }else if(pass(m)){
         tip='中央开口已经低到可以走过去。左右两扇小窗还悬在半空。'
       }else if(pass(a)){
         tip=m.radius<.01?'中间已经封住，左右窗台都降到了脚下，两边都能走。':'中间的孔快要合拢了，左右两侧已经低到可以通行。'
       }else if(v<-.11){
         tip='中央窗台还高出地面 '+Math.round(m.lo*100)+' 厘米。再往左一点，就够低了。'
       }else if(v>.29){
         tip='中央孔正缩小，左右两孔正降低。看侧窗的下沿，它们离地面还有 '+Math.round(a.lo*100)+' 厘米。'
       }else{
         tip='中央窗台离地 '+Math.round(m.lo*100)+' 厘米。看得见湖，却还不能直接走出去。试试“中门”。'
       }
     }else if(page===2){
       Object.assign(pose,lakePose(v))
       pose.skyMix=[-1,0,1,1][mode];pose.auroraLevel=mode===2?0:1
       label='W '+fmt(v)
       const beta=clamp((v-1.13)/2.30,0,1)
       const night=Math.round(100*beta*beta*(3-2*beta))
       tip=mode===1?'日光已固定。移动 W，山和湖还在，天空始终保持明亮。':mode===2?'夜空里仍有星球，极光单独关掉了。再点“夜空＋极光”比较。':mode===3?'在同一个 W 位置也能点亮极光。看水里的倒影，湖一直都在。':night===0?'视线越过外墙，眼前就是湖。向右拖过 +1.13，留意天空和倒影。':night===100?'这里的夜色最浓。试着点“日光”，不用移动就能看到同一片白天的湖。':'白天和夜晚正在混合，夜色占 '+night+'%。山脊的位置保持不变。'
       if(mode)tag='固定天空 · '+c.choices[mode]
       if(walking){
         const t=clamp((walkTime-.48)/5.46,0,1),u=t*t*(3-2*t)
         pose.z=3.18+(-9.36-3.18)*u
         tag='W 固定在 −1.64'
         tip=pose.z> -4.76?'只向前走，W 保持在 −1.64。透过中央的门，你已经能看到同一座山。':pose.z> -6?'现在穿过中门，墙在向画面两侧退去。':'你走出了天文台。整片湖出现了，W 和天空都没变。'
       }
     }else{
       pose.rot.XW=v
       label=(v>0?'+':'')+String(v).replace('-','−')+'°'
       tip=Math.abs(v)<.5?'平切时，左、中、右的 W 都是 0。你看到同一层里的房间。':Math.abs(v)<18?'切面刚刚倾斜。再转大一点，两端的 W 相差就会更大。':v<0?'现在左边的 W 更大，向着星空。右边的 W 更小，向着秋林。':'现在右边的 W 更大，向着星空。左边的 W 更小，向着秋林。'
     }
     if(page===1&&spread){
       canvas.setAttribute('aria-label','沿 W 展开的五层墙面，当前切片以金色标出')
       stackView(canvas,v,mode===1)
       tag='金色为当前层'
       if(mode===0)tip='墙的位置沿 W 展开了。移动金色切面，看中间的孔和两边的孔各自怎样变化。'
     }
     if(!getView()&&!illustrated){
       const id=walking?(pose.z>0?'one':pose.z> -5?'through':'lake'):page===1?(mode===1||Math.abs(v)<.79?'window':v<0?'one':'two'):page===2?(mode?[null,'lake','noLights','night'][mode]:v<2.25?'lake':'night'):v< -18?'left':v>18?'right':'window'
       if($('labFallback').dataset.view!==id){
         $('labFallback').dataset.view=id
         $('labFallback').src=stillViews[id]
       }
       tag='实景图 · 邻近截面'
       $('labFallback').alt=tip
     }
   }
   if(page===2)$('profileCaption').textContent=mode?'天空已固定，圆点仍表示你选的 W 位置。':c.caption
   $('labViewLabel').textContent=tag
   if(note.textContent!==tip)note.textContent=tip
   if(valueLabel.textContent!==label)valueLabel.textContent=label
   slider.value=v;slider.setAttribute('aria-valuetext',label)
   marks.forEach((el,i)=>el.setAttribute('aria-pressed',String(Math.abs(v-[c.low,0,c.high][i])<.00001)))
   diagram(aux,page,v,mode)
 }
 function set(v){
   const c=chapters[page]
   values[page]=clamp(Math.round(v/c.step)*c.step,c.low,c.high)
   dirty=true
 }
 function jump(t){
   stop()
   if(reduce){set(t);return}
   motion=true;mark=0;from=values[page];to=t
 }
 function mode(i){
   stop();modes[page]=i
   Array.from($('labOptions').children).forEach((el,index)=>el.setAttribute('aria-pressed',String(i===index)))
   dirty=true
 }
 function select(i){
   stop()
   page=i
   const c=chapters[i]
   root.scrollTop=0
   pages.forEach((el,j)=>{
     if(j===i)el.setAttribute('aria-current','step')
     else el.removeAttribute('aria-current')
     dots[j].classList.toggle('on',j===i)
     articles[j].hidden=j!==i
   })
   $('lessonTag').textContent=c.key;$('lessonNum').textContent='0'+(i+1)
   $('profileCaption').textContent=c.caption
   $('labLabel').textContent=c.label
   $('bookPrev').disabled=i===0
   $('bookNext').querySelector('span').textContent=i===3&&!getView()?'回到第一页':c.next
   $('walkout').hidden=page!==2
   $('spread').hidden=page!==1
   aux.classList.toggle('stack',page===1)
   canvas.hidden=page!==0
   scene.hidden=page===0||!getView()||page===1&&spread
   $('labFallback').hidden=page===0||!!getView()
   slider.min=c.low;slider.max=c.high;slider.step=c.step
   marks.forEach((el,j)=>el.textContent=c.labels[j])
   $('labOptions').replaceChildren(...c.choices.map((s,j)=>{
     const button=document.createElement('button')
     button.textContent=s;button.onclick=()=>mode(j)
     return button
   }))
   mode(modes[page])
   updateSize()
   draw()
   if(page!==0&&getView()&&!(spread&&page===1)){
     pose.time=page<3?5.24:currentTime
     getView().render(pose)
   }
 }
 function show(i=page){
   if(!opened){
     clear()
     previousHud=$('hud').hidden
     $('hud').hidden=true
     $('toast').classList.remove('visible')
     opened=true
     root.hidden=false
     stage.prepend(scene)
     $('enterWorld').textContent=getView()?(shown?'返回游戏  ↗':'进入游戏  ↗'):'静态讲解'
     $('enterWorld').disabled=!getView()
   }
   select(i)
 }
 function exit(){
   if(!getView())return
   stop()
   opened=false
   root.hidden=true
   $('hud').before(scene)
   $('hud').hidden=previousHud
   scene.hidden=false;getView().resize(1)
   shown=true;exitToWorld()
 }
 $('bookPrev').onclick=()=>select(Math.max(0,page-1))
 $('bookNext').onclick=()=>page===3?(getView()?exit():select(0)):select(page+1)
 $('enterWorld').onclick=exit
 $('learn').onclick=()=>{shown=true;show()}
 $('spread').onclick=()=>{
   spread=!spread;dirty=true
   $('spread').setAttribute('aria-pressed',String(spread))
   $('spread').querySelector('span').textContent=spread?'回到实景':'展开各层'
   if(!spread){scene.hidden=!getView();updateSize()}
 }
 $('walkout').onclick=()=>{
   if(walking){stop();return}
   mode(0);set(-1.64)
   walkTime=0;walking=true;dirty=true
   $('walkout').setAttribute('aria-pressed','true')
   $('walkout').querySelector('span').textContent='直接到湖边'
 }
 $('autoLab').onclick=()=>{
   if(playing){stop();return}
   if(page!==1)mode(0)
   stop()
   const c=chapters[page]
   period=Math.acos(clamp(-values[page]/c.high,-1,1))
   playing=true
   $('autoLab').querySelector('span').textContent='暂停'
   $('autoLab').querySelector('use').setAttribute('href','#stop')
   $('autoLab').setAttribute('aria-label','暂停演示')
 }
 marks.forEach((m,j)=>m.onclick=()=>jump([chapters[page].low,0,chapters[page].high][j]))
 pages.forEach((el,i)=>el.onclick=()=>select(i))
 slider.oninput=()=>{stop();set(slider.valueAsNumber)}
 function frame(dt){
   if(!opened)return
   currentTime+=dt
   if(walking){
     walkTime+=dt;dirty=true
     if(walkTime>=7.83)stop()
   }else if(playing){
     period+=dt*(page===0?.96:.59)
     set(-Math.cos(period)*chapters[page].high)
   }else if(motion){
     mark=Math.min(1,mark+dt*1.56)
     set(from+(to-from)*(mark*mark*(3-2*mark)))
     if(mark>=1)motion=false
   }
   if(dirty)draw()
   if(page&&getView()&&!(spread&&page===1)){
     // Freeze the comparison sample when inspecting equal sheets or sky.
     // The cut or lighting parameter can then change without moving the sun, water or star.
     pose.time=page===1||page===2?5.24:currentTime
     getView().render(pose)
   }
 }
 return {get opened(){return opened},show,exit,frame,
   key(e){
     if(e.code==='Escape'||e.code==='KeyI')exit()
     else if(e.target!==slider&&e.code==='ArrowLeft')select(Math.max(0,page-1))
     else if(e.target!==slider&&e.code==='ArrowRight')select(Math.min(3,page+1))
   },
   started(){shown=true}
 }
}