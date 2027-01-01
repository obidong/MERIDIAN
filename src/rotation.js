import {PLANES,zero,wrap,frame,local} from './space.js'
const $=id=>document.getElementById(id)
const vertices=Array.from({length:16},(_,j)=>[1,2,4,8].map(b=>(b&j)?1:-1))
function drawCube(rot){
 const c=$('glyph').getContext('2d'),basis=frame(rot)
 c.clearRect(0,0,200,156)
 const points=vertices.map(p=>{
   const [x,y,z,w]=local(basis,p)
   const f=108/(3.7-.76*w)
   return [100+(.83*x-.56*z)*f,78+(.36*x-.76*y+.53*z)*f,w]
 })
 for(const [i,v] of points.entries())for(let j=0;j<4;j++){
   let k=i|(1<<j)
   if(i===k)continue
   const u=points[k]
   c.strokeStyle=(u[2]+v[2])>0?'#ffe3a6':'#81d5cf'
   c.lineWidth=1.9;c.globalAlpha=.59+.09*(v[2]+u[2])
   c.beginPath();c.moveTo(v[0],v[1]);c.lineTo(u[0],u[1]);c.stroke()
 }
 c.globalAlpha=1
}
export function rotations(p,stop){
 let current='XW',aim=zero(),pair=false
 const controls=[]
 function choose(name){
   current=name
   for(const r of controls){
     r.row.classList.toggle('active',r.name===name)
     r.button.setAttribute('aria-pressed',String(r.name===name))
   }
   $('planeType').textContent=name+(name.includes('W')?' · 改变切片':' · 片内旋转')
 }
 function toggle(show=$('anglebox').hidden){
   $('anglebox').hidden=!show
   $('rotate').setAttribute('aria-expanded',String(show))
 }
 function startInput(){stop();pair=false}
 function adjust(delta){
   startInput()
   aim[current]=wrap(aim[current]+delta)
 }
 function reset(){startInput();aim=zero()}
 function single(){startInput();aim[current]=0}
 for(const [i,name] of PLANES.entries()){
   const row=document.createElement('div');row.className='axis'
   row.innerHTML='<button title="选择 '+name+'"><kbd>'+(i+1)+'</kbd>'+name+'</button><input type="range" step="1" min="-180" max="180" id="axis'+name+'" aria-label="'+name+' 角度" value="0"><output title="点击归零">0°</output>'
   $('axes').append(row)
   const [button,input,label]=row.children
   button.onclick=()=>choose(name)
   input.onpointerdown=input.onfocus=()=>choose(name)
   input.oninput=()=>{startInput();choose(name);aim[name]=Number(input.value)}
   label.onclick=()=>{choose(name);single()}
   controls.push({row,button,input,label,name})
 }
 $('rotate').onclick=$('tilt').onclick=()=>toggle()
 $('closeRot').onclick=()=>toggle(false)
 $('quarterL').onclick=()=>adjust(-90)
 $('quarterR').onclick=()=>adjust(90)
 $('single').onclick=single;$('flat').onclick=reset
 $('blend').onclick=()=>{
   startInput()
   aim={XW:-38,YW:21,ZW:-7,XY:14,XZ:-13,YZ:6};choose('XW')
 }
 $('pair').onclick=()=>{
   stop();pair=!pair
   if(pair){aim=zero();choose('XW')}
 }
 choose(current)
 return {
   toggle,reset,choose,adjust,
   sync(home=false){
     aim={...p.rot};pair=false
     if(home){choose('XW');toggle(false)}
   },
   tick(dt,step){
     if(step)adjust(step*66*dt)
     if(pair){
       aim.XW=wrap(aim.XW+26*dt)
       aim.YZ=wrap(aim.YZ-12*dt)
     }
     for(const name of PLANES){
       const delta=wrap(aim[name]-p.rot[name])
       p.rot[name]=Math.abs(delta)<.026?aim[name]:wrap(p.rot[name]+delta*(1-Math.exp(-14*dt)))
     }
   },
   show(auto){
     const selected=auto?PLANES.reduce((a,b)=>Math.abs(p.rot[a])>=Math.abs(p.rot[b])?a:b):current
     const active=PLANES.filter(n=>n!==selected&&Math.abs(p.rot[n])>.49).length
     const label=selected+' '+Math.round(p.rot[selected])+'°'+(active?' · '+(active+(Math.abs(p.rot[selected])>.49?1:0))+'面':'')
     if($('tilt').textContent!==label)$('tilt').textContent=label
     if($('anglebox').hidden)return
     if(auto&&selected!==current)choose(selected)
     for(const {input,label,name} of controls){
       if(input!==document.activeElement||!input.matches(':active'))input.value=auto?p.rot[name]:aim[name]
       label.textContent=Math.round(p.rot[name])+'°'
     }
     $('pair').classList.toggle('playing',pair)
     $('pair').textContent=pair?'停止':'双旋转'
     $('height4').textContent='Y '+p.y.toFixed(2)+' m  ·  Z / C 旋转  ·  X 归零'
     drawCube(p.rot)
   }
 }
}