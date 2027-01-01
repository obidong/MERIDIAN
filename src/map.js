import {section,roomOutline,levels} from './structure.js'
import {SITES,plane,limit,radius,clamp,world} from './space.js'
const tau=2*Math.PI
const {cos,sin}=Math
const circle=(r,w)=>Array.from({length:100},(_,i)=>[r*cos(tau*i/100),r*sin(tau*i/100),w])
// Intersect the player's constant-Y plane with the visible 3-flat. The
// remaining plane in XZW is clipped against the edges of the map cylinder.
export function footprint(p,q=plane(p)){
 const [a,,b,c]=q.n,L=Math.hypot(a,b,c)
 // Entire XZW volume is visible when the 4D normal is parallel to Y.
 if(L<1e-8)return null
 const normal=[a/L,b/L,c/L],h=normal[0]*p.x+normal[1]*p.z+normal[2]*p.w
 const value=v=>normal[0]*v[0]+normal[1]*v[1]+normal[2]*v[2]-h
 const hull=[]
 function clip(v,w){
   const u=value(v),z=value(w)
   if(Math.abs(u)<1e-9)hull.push(v)
   else if(Math.abs(z)>1e-9&&u*z<0)hull.push(v.map((n,i)=>n+(w[i]-n)*u/(u-z)))
 }
 for(let i=0;i<top.length;i++){
   const j=(i+1)%top.length
   clip(top[i],top[j]);clip(bottom[i],bottom[j]);clip(bottom[i],top[i])
 }
 if(hull.length<3)return []
 const center=[0,1,2].map(i=>hull.reduce((s,v)=>s+v[i],0)/hull.length)
 const skip=normal.map(Math.abs).indexOf(Math.max(...normal.map(Math.abs)))
 const u=(skip+1)%3,v=(skip+2)%3
 const angle=t=>Math.atan2(t[v]-center[v],t[u]-center[u])
 return hull.sort((a,b)=>angle(a)-angle(b))
}
const top=circle(radius,limit),bottom=circle(radius,-limit)
// Cut the walkable wall strips by the same equation as the scene.
// Sampling in W is used only for drawing the small map.
export function wallsOnMap(p,q=plane(p)){
 const walls=w=>roomOutline(w,p.y+.11,Math.max(.06,p.y-1.48)).map(([x,z,u,v])=>[[x,z,w],[u,v,w]])
 const [a,b,c,d]=q.n
 if(Math.hypot(a,c)<.00001)return walls(p.w)
 const distance=v=>a*v[0]+b*p.y+c*v[1]+d*v[2]-q.offset
 const lines=[]
 let last=[]
 for(let i=0;i<=100;i++){
   const w=-2.55+5.1*i/100
   const now=walls(w)
   if(last.length===now.length)for(let j=0;j<last.length;j++){
     const v=[...last[j],now[j][1],now[j][0]],hits=[]
     for(let k=0;k<4;k++){
       const l=v[k],r=v[(k+1)%4],u=distance(l),e=distance(r)
       if((u<0)!==(e<0))hits.push(l.map((x,t)=>x+(r[t]-x)*u/(u-e)))
     }
     if(hits.length===2)lines.push(hits)
   }
   last=now
 }
 return lines
}
export function cartography(mini,large){
 let yaw=.78,elev=.525,drag=null
 large.onpointerdown=e=>{large.setPointerCapture(e.pointerId);drag=[e.clientX,e.clientY]}
 large.onpointermove=e=>{
  if(!drag)return
  yaw-=(e.clientX-drag[0])*.011
  elev=clamp(elev+(e.clientY-drag[1])*.008,.12,1.46);drag=[e.clientX,e.clientY]
 }
 large.onlostpointercapture=()=>drag=null
 return (p,target,big=false)=>{
   let can=big?large:mini,c=can.getContext('2d')
   const W=can.clientWidth,H=can.clientHeight,ratio=Math.min(devicePixelRatio*1.45,3)
   if(!W||!H)return
   if(can.width!==Math.floor(W*ratio)||can.height!==Math.floor(H*ratio)){
     can.width=Math.floor(W*ratio);can.height=Math.floor(H*ratio)
   }
   c.setTransform(ratio,0,0,ratio,0,0);c.clearRect(0,0,W,H)
   const a=big?yaw:.664,t=big?elev:.524
   const k=Math.min(W/24,H/(2*(radius*sin(t)+7.9*cos(t))+2))
   const proj=([x,z,w])=>[W*.5+(cos(a)*x-sin(a)*z)*k,H*.5+k*((sin(a)*x+cos(a)*z)*sin(t)-w*cos(t)*1.42)]
   function path(arr,stroke,width=1,fill=null,closed=false){
     if(!arr.length)return
     c.beginPath()
     for(let v of arr)c.lineTo(...proj(v))
     if(closed)c.closePath()
     if(fill){c.fillStyle=fill;c.fill()}
     if(stroke){c.lineWidth=width;c.strokeStyle=stroke;c.stroke()}
   }
   const pale='#ffedcb77',faint='#ffe6a832',bright='#fff2c7'
   const suffix=[-limit,0,limit]
   for(let h of suffix){
     path(circle(radius,h),h===0?faint:pale,.85,!big&&h<0?'#0713195e':null,true)
     if(big||h===0){
       const lines=big?[-8,-4,0,4,8]:[0]
       for(let v of lines){
         let max=Math.sqrt(radius**2-v*v)
         path([[-max,v,h],[max,v,h]],faint,.7)
         path([[v,-max,h],[v,max,h]],faint,.7)
       }
     }
   }
   for(let j=0;j<12;j++){
     const x=radius*cos(tau*j/12),z=radius*sin(tau*j/12)
     path([[x,z,-limit],[x,z,limit]],faint,.8)
   }
   const corners=(s)=>[[s.cx-s.rx,s.front,s.w],[s.cx+s.rx,s.front,s.w],[s.cx+s.rx,s.back,s.w],[s.cx-s.rx,s.back,s.w]]
   const rims=levels.slice(1,-1).map(w=>corners(section(w)))
   for(let r of [rims[0],rims.at(-1)])path(r,pale,.78,null,true)
   for(let j=0;j<4;j++)path(rims.map(v=>v[j]),pale,.78)
   const q=plane(p)
   const hull=footprint(p,q)
   if(hull){
     path(hull,'#98eee9',1.24,'#78dede33',true)
     const center=[p.x,p.z,p.w]
     for(const scale of [.34,.68]){
       const ring=hull.map(v=>v.map((n,i)=>center[i]+(n-center[i])*scale))
       path(ring,'#a0fff955',.73,null,true)
     }
   }else{
     for(let w=-5;w<=5;w+=2.5)path(circle(radius,w),'#98eee9ab',1,'#78dede1c',true)
   }
   if(big){
     c.font='12px Consolas,monospace';c.fillStyle='#98eee9';c.textAlign='left'
     c.fillText('Y '+p.y.toFixed(2)+'  '+(hull?'':'全域'),5,16)
   }
   c.lineCap='round'
   for(const l of wallsOnMap(p,q))path(l,'#ffd58b',big?2.65:1.46)
   const pin=[p.x,p.z,p.w]
   if(target){
     c.setLineDash([2.5,3.5])
     path([pin,[target.x,target.z,target.w]],target.hex,1.3)
     c.setLineDash([])
   }
   c.font=(big?'12px':'10px')+' Consolas,monospace'
   c.textAlign='center';c.fillStyle=bright
   for(const [v,label] of [[[radius+1,0,0],'X'],[[0,radius+1,0],'Z'],[[0,0,limit+1.2],'W']]){
     if(label!=='W'&&!big)continue
     if(label==='W')path([[0,0,-5],v],pale,.74)
     const [x,y]=proj(v);c.fillText(label,x+5,y-1)
   }
   for(let b of SITES){
     const [x,y]=proj([b.x,b.z,b.w]),r=big?6:4
     c.save();c.translate(x,y);c.rotate(Math.PI/4);c.fillStyle=b.hex;c.strokeStyle=b.hex
     if(b===target){
       c.lineWidth=1.23
       const t=r+1.91+.74*sin(p.time*3.8)
       c.strokeRect(-t,-t,2*t,2*t)
     }
     if(p.found[b.id])c.strokeRect(-r,-r,2*r,2*r)
     else{c.shadowBlur=8;c.shadowColor=b.hex;c.fillRect(-r,-r,2*r,2*r)}
     c.restore()
     if(big){
       c.font='13px "Microsoft YaHei",sans-serif';c.fillStyle=b.hex;c.textAlign='left'
       c.fillText(b.star,x+14,y+3)
     }
   }
   const dir=(a,l)=>{
     const [x,,z,w]=world(q.axes,[-sin(a)*cos(p.pitch),sin(p.pitch),-cos(a)*cos(p.pitch),0])
     return [p.x+x*l,p.z+z*l,p.w+w*l]
   }
   path([dir(p.yaw-.6,3.7),pin,dir(p.yaw+.6,3.7)],'#fffbea9c',.8,'#fffbea35')
   const [x,y]=proj(pin),[fx,fy]=proj(dir(p.yaw,1))
   if(Math.hypot(fy-y,fx-x)<.001){
     c.beginPath();c.arc(x,y,big?6:4,0,tau);c.fillStyle='#fffef0';c.fill();return
   }
   c.save();c.translate(x,y);c.rotate(Math.atan2(fy-y,fx-x))
   c.scale(big?1.24:.94,big?1.24:.94)
   c.beginPath();c.moveTo(10,0);c.lineTo(-6,6);c.lineTo(-3.7,0);c.lineTo(-6,-6);c.closePath()
   c.fillStyle='#fffef0';c.strokeStyle='#142a2b';c.lineWidth=1.5;c.fill();c.stroke();c.restore()
 }
}