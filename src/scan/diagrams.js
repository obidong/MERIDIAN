import * as T from 'three'
import {section,panel} from '../structure.js'
import {clamp} from '../space.js'
import {axes} from './space.js'

const honey='#efc483',pale='#f8e9c6',aqua='#76dae8',muted='#9cbbb5',soft='#8fbfb944',mint='#7fd6bd',ink='#07141b'
const markers=[[1.64,aqua,'双门'],[0,pale,'圆窗'],[-1.64,honey,'中门']]
const {min,max,abs,sin,cos,PI}=Math
function init(node){
 const w=node.clientWidth,h=node.clientHeight
 if(!w||!h)return null
 const r=min(2.5,max(devicePixelRatio,1.6))
 const x=Math.round(w*r),y=Math.round(h*r)
 if(node.width!==x||node.height!==y){node.width=x;node.height=y}
 const c=node.getContext('2d')
 c.setTransform(x/w,0,0,y/h,0,0)
 c.clearRect(0,0,w,h)
 return {c,w,h,f:clamp(w/15,11,18)}
}
function stroke(c,pts,ink,width=1,fill=null){
 c.beginPath()
 for(let [x,y] of pts)c.lineTo(x,y)
 if(fill){c.closePath();c.fillStyle=fill;c.fill()}
 if(ink){c.strokeStyle=ink;c.lineWidth=width;c.stroke()}
}
function circle(c,x,y,r,col){
 c.beginPath();c.arc(x,y,r,0,2*PI);c.fillStyle=col;c.fill()
}
function text(c,s,x,y,f,color=pale,align='left'){
 c.fillStyle=color;c.textAlign=align;c.textBaseline='middle';c.font=f+'px "Microsoft YaHei",sans-serif';c.fillText(s,x,y)
}
function rect(c,x,y,w,h,col){c.fillStyle=col;c.fillRect(x,y,w,h)}
function bore(c,b,X,Y){
 const pow=a=>Math.sign(a)*Math.pow(abs(a),2/b.power)
 for(let j=0;j<=64;j++){
   const u=j*PI/32,x=X(b.center+b.radius*pow(cos(u))),y=Y(b.cy+b.ry*pow(sin(u)))
   j===0?c.moveTo(x,y):c.lineTo(x,y)
 }
 c.closePath()
}
function plate(c,x,y,w,h,W,H,accent){
 const a=section(W)
 const gain=min((w-7)/13.6,(h-4)/6.48)
 const X=k=>x+w*.5+gain*(k-.17)
 const Y=k=>y+h-2-gain*k
 c.beginPath();c.rect(X(a.cx-a.rx),Y(a.h),2*gain*a.rx,a.h*gain)
 for(const side of [-1,0,1]){
   const b=panel(a,side)
   if(b.radius>.001)bore(c,b,X,Y)
 }
 c.fillStyle='#16494b';c.fill('evenodd')
 c.lineWidth=1.07;c.strokeStyle='#84bdb2';c.stroke()
 for(const side of [-1,1])stroke(c,[[X(a.cx+side*a.split),Y(0)],[X(a.cx+side*a.split),Y(a.h)]],soft)
 if(H!==null){
   stroke(c,[[x+2,Y(H)],[x+w-4,Y(H)]],accent,1.65)
   circle(c,x+w-4,Y(H),2.6,accent)
 }
}
function guide(c,w,h,f,s){
 if(h<165){
   for(let i=0;i<3;i++){
     const [v,col,name]=markers[2-i],l=w/3
     plate(c,i*l,0,l,h-23,v,s.value,col)
     text(c,name,i*l+l*.5,h-11,11,col,'center')
   }
   return
 }
 for(let j=0;j<3;j++){
   const [W,color,name]=markers[j],height=h/3,y=j*height
   text(c,name,2,y+f*.76,f,color)
   text(c,'W '+(W>0?'+':'')+W.toFixed(2),w-3,y+f*.76,f,muted,'right')
   plate(c,0,y+f+3,w,height-f-10,W,s.value,color)
   if(j!==2)stroke(c,[[0,y+height-2],[w,y+height-2]],soft)
 }
}
function treeFigure(stage){
 const tex=document.createElement('canvas');tex.width=520;tex.height=670
 const c=tex.getContext('2d')
 const x=u=>260+(u+5.4)*81,y=v=>635-v*79
 const g=stage.deco.groups.find(g=>g.name==='SDF trunk 0')
 const p=g.attributes.position.array,idx=g.index.array
 for(let j=0;j<idx.length;j+=3){
   const a=3*idx[j],b=3*idx[j+1],d=3*idx[j+2]
   stroke(c,[[x(p[a]),y(p[a+1])],[x(p[b]),y(p[b+1])],[x(p[d]),y(p[d+1])]],'#d5b884',.95,'#d5b884')
 }
 for(const group of stage.deco.groups.filter(g=>g.name==='Maple 0')){
   const a=group.attributes.position.array
   for(let j=0;j<a.length;j+=24)circle(c,x(a[j]),y(a[j+1]),2.8,'#e7844666')
 }
 return tex
}
function tree(c,w,h,f,s,stage){
 const detail=h>195
 const height=detail?h*.53:h
 const scale=min(height/670,w/(detail?520:1040))
 const a=520*scale,b=670*scale,x=detail?(w-a)/2:0
 c.drawImage(stage.srcTree??=treeFigure(stage),x,height-b,a,b)
 const y=height-(35+79*s.value)*scale
 stroke(c,[[x+2,y],[x+a-2,y]],aqua,2)
 circle(c,x+a-2,y,3,aqua)
 const u=detail?w*.5:w*.75,v=detail?height+(h-height)*.49:height/2
 const r=min((detail?w*.45:w*.245),detail?(h-height)*.4:h*.45)
 for(const t of [.48,.91]){
   c.strokeStyle=soft;c.lineWidth=.85
   c.beginPath();c.arc(u,v,r*t,0,PI*2);c.stroke()
 }
 const X=x=>u+(x+5.4)*r/3.44,Y=z=>v+(z+2.85)*r/3.44
 for(const [x,z,a,b,k] of stage.deco.treeLines){
   stroke(c,[[X(x),Y(z)],[X(a),Y(b)]],k===16?pale:k===6?'#e88c5088':honey,k===16?1.65:1.05)
 }
 if(detail)text(c,'W −3.80  ·  俯视',u,h-f*.51,f*.93,muted,'center')
}
function axisDiagram(c,w,h,f,s){
 const H=min(h,w*1.4),y=h*.5,x=w*.5
 if(s.axis==='W'){
   const b=min(2.32,max(-2.32,s.value))
   plate(c,0,y-H*.31,w,H*.54,b,null,pale)
   text(c,'W '+b.toFixed(2)+'  /  门窗参照',x,y+H*.32,f*.91,muted,'center')
   return
 }
 const r=min(w*.412,h*.37)
 if(s.axis==='R'){
   const a=s.value*PI/180
   c.setLineDash([3,3])
   stroke(c,[[x-r,y],[x+r,y]],soft)
   stroke(c,[[x,y-r],[x,y+r]],soft)
   c.setLineDash([])
   text(c,'W',x+6,y-r,f,aqua)
   text(c,'Y',x+r-6,y+f,f,honey,'right')
   c.strokeStyle=soft;c.lineWidth=1
   c.beginPath();c.arc(x,y,r*.84,0,PI*2);c.stroke()
   const dx=cos(a)*r*.94,dy=-sin(a)*r*.94
   stroke(c,[[x-dx,y-dy],[x+dx,y+dy]],pale,2)
   circle(c,x+dx,y+dy,3,honey);circle(c,x,y,2.7,aqua)
   if(h>200)text(c,'Y 2.70  ·  W 0',x,y+r+f*1.39,f,muted,'center')
   return
 }
 const u=(s.value-s.lo)/(s.hi-s.lo)
 c.strokeStyle='#8fbeb7';c.lineWidth=1.4;c.strokeRect(x-r,y-r*.8,r*2,1.6*r)
 c.fillStyle='#1964644d';c.fillRect(x-r,y-r*.8,r*2,1.6*r)
 if(s.axis==='X')stroke(c,[[x-r+u*2*r,y-r],[x-r+u*2*r,y+r]],honey,2.2)
 else stroke(c,[[x-r*1.12,y-.87*r+1.74*r*u],[x+r*1.12,y-.87*r+1.74*r*u]],honey,2.2)
 if(h>200)text(c,'俯视  ·  X / Z',x,y+r+1.32*f,f,muted,'center')
}
export function annotate(left,overlay,stage,s){
 const a=init(left),b=init(overlay)
 if(!a||!b)return
 if(s.spot==='tree')tree(a.c,a.w,a.h,a.f,s,stage)
 else if(s.axis==='Y')guide(a.c,a.w,a.h,a.f,s)
 else axisDiagram(a.c,a.w,a.h,a.f,s)
 if(!s.guides||s.spot==='inside')return
 const {c,w,h}=b,f=clamp(w*.0143,11,22)
 const cp=stage.camera,scale=min(w,h)
 if(s.axis==='Y'&&s.spot==='wall'&&Math.abs(s.yaw)<1.09){
    for(const [v,col] of markers){
      const p=section(v)
      const pt=new T.Vector3(p.cx+p.rx,v,p.front).sub(stage.center).project(cp)
      const x=w*(pt.x+1)/2,y=h*(1-pt.y)/2
      const msg='W '+(v>0?'+':'')+v.toFixed(2)
      if(y>h*.094&&y<h*.903&&x>w*.36&&x<w-f*4.7&&p.h*p.f>=s.value){
        const end=min(w-f*4.69,x+scale*.074)
        stroke(c,[[x,y],[end,y]],col,1)
        circle(c,x,y,2.5,col)
        text(c,msg,end+5,y,f,col)
      }
    }
 }
 // Camera-space orientation triad, including the visible W direction.
 const r=clamp(scale*.064,20,55),x=r+f*2.22,y=h-r-f*1.68
 const coords=s.axis==='X'?['W','Y','Z']:s.axis==='Z'?['X','Y','W']:s.axis==='Y'?['X','W','Z']:s.axis==='R'?['X',s.value===90?'W':'U','Z']:['X','Y','Z']
 const q=cp.quaternion.clone().invert()
 for(let i=0;i<3;i++){
   const d=new T.Vector3(i===0?1:0,i===1?1:0,i===2?1:0).applyQuaternion(q)
   if(Math.hypot(d.x,d.y)<.34)continue
   const color=[honey,aqua,mint][i]
   stroke(c,[[x,y],[x+d.x*r,y-d.y*r]],color,1.4)
   circle(c,x+d.x*r,y-d.y*r,2,color)
   text(c,coords[i],x+(r+f)*d.x,y-(r+f)*d.y,f,color,'center')
 }
 circle(c,x,y,2.85,pale)
}