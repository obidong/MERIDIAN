import {section,panel,opening} from './structure.js'
const tau=Math.PI*2
const {sin,cos,max,min,sqrt,abs}=Math
const lerp=(a,b,t)=>a+(b-a)*t
function context(node){
 const w=node.clientWidth,h=node.clientHeight,s=min(2,Math.max(1.25,devicePixelRatio))
 const cw=Math.round(w*s),ch=Math.round(h*s)
 if(cw!==node.width||ch!==node.height){node.width=cw;node.height=ch}
 const c=node.getContext('2d')
 if(w<3||h<3)return
 c.setTransform(cw/w,0,0,ch/h,0,0);c.clearRect(0,0,w,h)
 return {c,w,h}
}
function oval(c,x,y,a,b,fill,stroke,width=1){
 c.beginPath();c.ellipse(x,y,max(.01,a),max(.01,b),0,0,tau)
 if(fill){c.fillStyle=fill;c.fill()}
 if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke()}
}
function path(c,pts,ink,width=1,fill=null){
 c.beginPath();pts.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y))
 if(fill){c.closePath();c.fillStyle=fill;c.fill()}
 if(ink){c.strokeStyle=ink;c.lineWidth=width;c.stroke()}
}
function text(c,txt,x,y,color,size=13,align='center',weight=400){
 c.font=weight+' '+size+'px "Microsoft YaHei","PingFang SC",sans-serif';c.fillStyle=color
 c.textAlign=align;c.textBaseline='middle';c.fillText(txt,x,y)
}
function random(seed=197){
 return ()=>{seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296}
}
function stops(g,values){
 for(const [x,v] of values)g.addColorStop(x,v)
 return g
}
let peel,pulp
function fruit(){
 const make=()=>{
   const node=document.createElement('canvas')
   node.width=node.height=768
   const c=node.getContext('2d');c.translate(384,384);c.scale(3.79,3.79)
   oval(c,0,0,100,100,'#dd8120');c.clip();return [node,c]
 }
 let rng=random(),[map,c]=make()
 peel=map
 c.fillStyle=stops(c.createRadialGradient(-42,-57,0,-31,-38,148),[[0,'#ffd37b'],[.25,'#ffac26'],[.54,'#ed7414'],[.79,'#bb4814'],[.93,'#8c310d'],[1,'#592814']])
 c.fillRect(-102,-102,204,204)
 for(let i=0;i<12400;i++){
   let r=sqrt(rng())*100,a=tau*rng(),x=cos(a)*r,y=sin(a)*r
   oval(c,x,y,.17+rng()*.46,.19+rng()*.44,'#88210632')
   oval(c,x-.16,y+.31,.27,.27,'#fff7bc47')
 }
 ;[map,c]=make();pulp=map
 oval(c,0,0,99,99,'#ffaa29','#ffe096')
 oval(c,0,0,95,95,'#fff2be')
 for(let j=0;j<10;j++){
   const a=tau*j/10+.22
   c.save();c.rotate(a)
   c.beginPath();c.moveTo(7,0);c.quadraticCurveTo(8,-2,15,-4);c.lineTo(80,-25)
   c.bezierCurveTo(94,-27,94,27,80,25)
   c.lineTo(14,4);c.quadraticCurveTo(10,3,7,0);c.closePath()
   c.fillStyle=stops(c.createRadialGradient(0,0,10,0,0,84),[[0,'#ffbc4b'],[.72,j%2?'#ff8615':'#ff9417'],[1,'#ef690e']])
   c.fill();c.clip()
   for(let i=0;i<360;i++){
     let x=7+85*sqrt(rng()),y=(rng()-.5)*x*.67
     c.save();c.translate(x,y);c.rotate((rng()-.5)*.4+y/x)
     oval(c,0,0,rng()*6,rng()*1.35,rng()>.38?'#ffde742e':'#e5511127','#fff2a738',.19)
     c.restore()
   }
   c.restore()
 }
}
export function orange(canvas,value){
 const o=context(canvas)
 if(!o)return
 if(!peel)fruit()
 const {c,w,h}=o
 const x=w*.246,y=h*.527,z=w*.761,r=min(w*.176,h*.271)
 const ink='#ffedc3',cut='#9de4ce',line='#bad3c452'
 const small=w<480
 const f=small?11.5:14
 c.fillStyle=stops(c.createRadialGradient(x,y,18,x,y,w),[[0,'#28534e'],[.54,'#173936'],[1,'#112d2d']]);c.fillRect(0,0,w,h)
 c.save();c.strokeStyle='#cee3cb0c';c.lineWidth=.7
 c.beginPath()
 for(let a=0;a<w;a+=26){c.moveTo(a,0);c.lineTo(a,h)}
 for(let a=0;a<h;a+=26){c.moveTo(0,a);c.lineTo(w,a)}
 c.stroke();c.restore()
 const t=value/100,l=sqrt(max(0,1-t*t)),ry=.306,depth=sqrt(1-ry*ry)
 const yc=y-r*t*depth
 oval(c,x,y+r*.975,r*.85,r*.082,'#00000024')
 c.save();c.globalAlpha=.29;c.drawImage(peel,x-r,y-r,2*r,2*r);c.restore()
 c.setLineDash([4,4])
 oval(c,x,y,r,r,null,'#eee3bd88')
 oval(c,x,y,r*.48,r,null,'#eee3bd44')
 c.setLineDash([])
 const d=r*1.095
 const corners=[[x-d,yc-r*.362],[x+d,yc-r*.362],[x+d*1.114,yc+r*.362],[x-d*1.114,yc+r*.362]]
 path(c,corners,cut,.8,'#9de4ce2b')
 // Orthographic projection of the sphere cap trimmed by a horizontal blade.
 // At screen x the visible sphere has height -y*cos(pitch)+z*sin(pitch).
 const outline=[]
 for(let j=0;j<=240;j++){
   const a=-1+2*j/240,b=sqrt(max(0,1-a*a))
   if(t<-b)continue
   let v=t>=b*depth?-b:-t*depth+ry*sqrt(max(0,l*l-a*a))
   outline.push([x+a*r,y+v*r])
 }
 if(outline.length){
   const boundary=outline.map(([u])=>[u,y+r*sqrt(max(0,1-((u-x)/r)**2))]).reverse()
   c.save();path(c,[...outline,...boundary],null);c.clip()
   c.drawImage(peel,x-r,y-r,2*r,2*r);c.restore()
 }
 c.drawImage(pulp,x-l*r,yc-l*r*ry,2*r*l,2*r*l*ry)
 oval(c,x,yc,l*r,l*r*ry,null,ink,1.28)
 path(c,[corners[2],corners[3]],cut,1.3)
 
 const mid=w*.516
 c.save();c.setLineDash([3,4])
 path(c,[[x+l*r,yc],[mid,yc],[mid,y],[z-l*r-6,y]],cut,.93)
 c.restore()
 oval(c,x+l*r,yc,2.45,2.45,cut)
 oval(c,z,y,r,r,null,line)
 c.setLineDash([2,5]);oval(c,z,y,r*1.06,r*1.06,null,line);c.setLineDash([])
 c.drawImage(pulp,z-r*l,y-r*l,2*r*l,2*r*l)
 if(l<.04)oval(c,z,y,2.4,2.4,ink)
 text(c,'切开橙子',x,h*.922,ink,f)
 text(c,'蚂蚁看到的截面',z,h*.922,ink,f)
}
const sea='#1c675b',ink='#27413c',thin='#aebeb0',fire='#b65a27',soft='#dbe7dc'
function openingPath(c,b,X,Y){
 const signPow=(s,n)=>Math.sign(s)*abs(s)**(2/n)
 for(let i=0;i<=80;i++){
   let a=tau*i/80,x=X(b.center+b.radius*signPow(cos(a),b.power)),y=Y(b.cy+b.ry*signPow(sin(a),b.power))
   i?c.lineTo(x,y):c.moveTo(x,y)
 }
 c.closePath()
}
export function diagram(canvas,no,value,mode){
 const o=context(canvas);if(!o)return
 const {c,w,h}=o
 const f=w<310?11:12
 if(no===0){
   const cy=h*.46,r=min(w*.12,h*.298)
   path(c,[[w*.072,cy],[w*.928,cy]],thin,1)
   for(const [i,t] of [-.88,0,.88].entries()){
     const x=w*(.17+.33*i),a=r*sqrt(1-t*t)
     oval(c,x,cy,r,r,'#f9f6e9',thin)
     oval(c,x,cy,a,a,'#fed99e',fire,1)
     for(let j=0;j<10;j++){
       let a0=tau*j/10
       path(c,[[x,cy],[x+a*cos(a0),cy+a*sin(a0)]],'#fff7da',1.5)
     }
     oval(c,x,cy,2,2,'#fffaeb')
     text(c,['靠近一端','正中心','靠近另一端'][i],x,h-10,ink,f)
   }
   const u=w*(.5+.33*value/100)
   path(c,[[u-4,6],[u+4,6],[u,11]],null,1,sea)
 }else if(no===1){
   // Real doorway parameters projected onto a simplified frontal elevation.
   // The filmstrip stays in place while the cuts move through the wall.
   // Each small image uses exactly the same scalar samples as the mesh.
   const strips=[-1.64,0,1.64],height=h*.274
   for(const [j,u] of strips.entries()){
     const thumb=section(mode===1?0:u)
     const x=w*(.15+j*.35),zoom=min((w*.271)/(2*thumb.rx),height/thumb.h)
     const px=k=>x+(k-thumb.cx)*zoom,py=k=>height+2-k*zoom
     c.beginPath()
     c.rect(px(thumb.cx-thumb.rx),py(thumb.h),2*zoom*thumb.rx,thumb.h*zoom)
     for(const side of [-1,0,1]){
       const b=panel(thumb,side)
       if(b.radius>.001)openingPath(c,b,px,py)
     }
     c.fillStyle=abs(value-u)<.09?'#d3934b':'#9ab9b0';c.fill('evenodd')
     c.lineWidth=.83;c.strokeStyle=abs(value-u)<.09?fire:sea;c.stroke()
   }
   const marker=lerp(w*.15,w*.85,(value+1.64)/3.28)
   path(c,[[w*.15,height+9],[w*.85,height+9]],thin)
   oval(c,marker,height+9,3.5,3.5,fire)
   path(c,[[marker,height+10],[w*.5,height+19]],thin,.85)
   const s=section(mode===1?0:value)
   const scale=min((w-22)/13.38,(h-39-height)/6.34)
   const X=x=>w*.5+scale*(x-.23),Y=y=>h-18-y*scale
   c.beginPath()
   c.rect(X(s.cx-s.rx),Y(s.h),2*s.rx*scale,s.h*scale)
   for(let side of [-1,0,1]){
     const p=panel(s,side)
     if(p.radius>.001)openingPath(c,p,X,Y)
   }
   c.fillStyle='#c9ded4';c.fill('evenodd');c.lineWidth=1.1;c.strokeStyle=sea;c.stroke()
   for(const v of [-1,1])path(c,[[X(s.cx+v*s.split),Y(0)],[X(s.cx+v*s.split),Y(s.h)]],sea,1.2)
   path(c,[[X(s.cx-s.rx)-6,Y(0)],[X(s.cx+s.rx)+6,Y(0)]],ink,1.35)
   for(const side of [-1,0,1]){
     const b=panel(s,side),x=X(b.center)
     const open=Math.min(opening(b,.14),opening(b,1.73))>.313
     const status=open?'可走':b.radius<.05?'封闭':'窗'
     text(c,status,x,h-7,open?fire:ink,f,'center',open?600:400)
     if(open){
       oval(c,x,Y(1.57),.14*scale,.14*scale,fire)
       path(c,[[x,Y(1.37)],[x,Y(.69)]],fire,2.2)
       path(c,[[x-3,Y(.89)],[x,Y(1.25)],[x+3,Y(.89)]],fire,1.36)
       path(c,[[x-2.45,Y(.08)],[x,Y(.76)],[x+2.45,Y(.08)]],fire,1.8)
     }else if(b.radius>.02){
       const m=.87*min(b.radius,b.ry)*scale
       path(c,[[x-m,Y(b.cy)],[x+m,Y(b.cy)]],sea,.76)
     }
   }
 }else if(no===2){
   const left=12,right=w-12,cy=h*.47
   const X=x=>lerp(left,right,(x+3.8)/7.6)
   const g=stops(c.createLinearGradient(left,0,right,0),[[0,'#eea345'],[.64,'#ecd29d'],[.73,'#9e94ac'],[.86,'#51848c'],[1,'#113c53']])
   c.fillStyle=!mode?g:mode===1?'#eab05b':mode===2?'#18364e':'#16625d';c.beginPath();c.roundRect(left,cy-10,right-left,20,8);c.fill()

   text(c,mode?'−W':'日光',left,cy-26,ink,f,'left');text(c,mode?'+W':'夜空',right,cy-26,ink,f,'right')
   if(mode)text(c,['','固定日光','固定夜空','固定夜空与极光'][mode],w*.5,cy+28,ink,f)
   if(!mode)for(const u of [1.13,3.43]){
     const x=X(u)
     path(c,[[x,cy+12],[x,cy+18]],thin)
     text(c,'+'+u,x,cy+28,ink,11)
   }
   const x=X(value)
   path(c,[[x,cy-16],[x,cy+14]],ink,1.65)
   oval(c,x,cy,5,5,'#fbf8ed',ink,1.65)
 }else{
   const slope=Math.tan(value*tau/360),cx=w*.5,cy=h*.5
   const width=w*.365,range=(h-20)/2
   for(let j=0;j<3;j++){
     const y=lerp(cy-range,cy+range,j/3)
     c.fillStyle=['#c2d9e4','#d3e4d7','#f8dcad'][j]
     c.fillRect(cx-width,y,2*width,2*range/3)
     text(c,['夜空','圆窗','秋林'][j],cx-width-6,y+range/3,ink,f,'right')
   }
   const dz=range*slope*.79
   path(c,[[cx-width,cy+dz],[cx+width,cy-dz]],ink,2.1)
   oval(c,cx,cy,4,4,fire,'#fffced',1.5)
   for(const e of [-1,1]){
      oval(c,cx+width*e,cy-e*dz,3,3,ink)
   }
   text(c,'+W',cx+width+5,cy-range+3,sea,11,'left')
   text(c,'−W',cx+width+5,cy+range-3,sea,11,'left')
 }
}
// Spread out five samples along W and highlight the actual moving section.
// Keep the near edge and cutouts opaque so their depth order stays readable.
export function stackView(node,w0,constant){
 const o=context(node);if(!o)return
 const {c,w,h}=o
 const compact=w<520,ink='#e3eece',accent='#ffd092'
 const x=w*.5,y=h*.5
 c.fillStyle=stops(c.createLinearGradient(0,0,w,h),[[0,'#1b423d'],[1,'#0c282b']]);c.fillRect(0,0,w,h)
 const left=w*.169,right=w*.831,axisY=h*.792
 const center=u=>lerp(left,right,(u+1.64)/3.28)
 const scale=min(w/33,(h-82)/8.4)
 const along=scale*.442
 const samples=[-1.64,-.82,0,.82,1.64]
 const sorted=samples.filter(v=>abs(v-w0)>.24).concat(w0)
 for(let i=0;i<4;i++){
   const points=[]
   for(let j=0;j<=60;j++){
     const v=lerp(-1.64,1.64,j/60),s=section(constant?0:v)
     const side=i%2?1:-1
     points.push([center(v)+along*(s.cx+side*s.rx),h*.516+scale*(i<2?s.h*.5:-s.h*.5)+side*s.rx*scale*.136])
   }
   c.setLineDash([2,4]);path(c,points,'#80af9a',.8);c.setLineDash([])
 }
 for(const v of sorted){
   const active=v===w0,s=section(constant?0:v),cx=center(v)
   const top=h*.516-s.h*.5*scale
   c.save()
   c.translate(cx,top+scale*s.h)
   c.transform(along,.136*scale,0,-scale,0,0)
   const draw=(offset,fill,border)=>{
     c.save();c.translate(offset,0)
     c.beginPath()
     c.rect(s.cx-s.rx,0,s.rx*2,s.h)
     for(const side of [-1,0,1]){
       const b=panel(s,side)
       if(b.radius>.001)openingPath(c,b,x=>x,y=>y)
     }
     c.fillStyle=fill;c.fill('evenodd')
     c.strokeStyle=border;c.lineWidth=(active?1.66:1)/scale;c.stroke()
     for(const side of [-1,1]){
       path(c,[[s.cx+side*s.split,0],[s.cx+side*s.split,s.h]],border,.72/scale)
     }
     c.restore()
   }
   const offset=2.2/along
   draw(-offset,active?'#ab6934':'#255554',active?'#b97847':'#69968b')
   draw(0,active?'#e6a963':'#33665e',active?'#ffebc0':'#99c8ae')
   c.restore()
   if(active){
     path(c,[[cx,top+s.h*scale+1],[cx,axisY]],accent,1.6)
   }
 }
 path(c,[[left-10,axisY],[right+10,axisY]],'#9fcabc',1.1)
 path(c,[[right+6,axisY-3],[right+10,axisY],[right+6,axisY+3]],'#9fcabc',1.1)
 for(const v of samples)circleMark(center(v),axisY)
 function circleMark(x,y){oval(c,x,y,2.3,2.3,'#a2ceb9')}
 oval(c,center(w0),axisY,5,5,accent,'#564431')
 const size=compact?11:14
 for(const [j,label] of ['−1.64','W = 0','+1.64'].entries())text(c,label,[left,x,right][j],axisY+size*1.5,ink,size)
}