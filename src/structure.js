// The same W stations describe the solid, walkable openings, and map.
// Coordinates are metres. No camera orientation or time enters this model.
const {abs,cos,sin,PI,min,max,hypot}=Math
const mix=(a,b,t)=>a+(b-a)*t
const unit=x=>min(1,max(0,x))
export const extent=2.55
export const levels=[-2.55,-2.35,-2.14,-1.92,-1.64,-1.4,-1.1,-.85,-.6,-.3,0,.28,.52,.76,1,1.26,1.49,1.72,1.94,2.14,2.35,2.55]
function knot(w){
 const a=abs(w),f=unit((extent-a)/.61)
 const dawn=unit((-w-.08)/1.17),dusk=unit((w-.28)/1.21)
 const bend=sin(1.28*w),flare=1-cos(w*1.34)
 return {
   w,f,cx:.38*bend,rx:5.36+.52*bend+.27*flare,
   front:-4.35+.67*bend-.27*flare,back:4.35+.29*flare-.19*bend,
   h:5.38+.44*flare+.2*bend,
   split:2.812-.61*dusk-.305*dawn,
   slit:unit(.064+.47*flare+.4*(1-f)),
   crest:.64+.86*flare-.31*bend,
   mainX:2.31*(1-dusk)*(1-.32*dawn),
   mainLow:mix(.39,0,dawn)+2.73*dusk,
   mainTop:mix(4.95,5.38,dawn)-1.83*dusk,
   sideX:.55*(1-dusk)+1.23*dusk,
   sideLow:2.24*(1-dusk),sideTop:3.4+1.21*dusk,
   sideHalf:.99+.38*bend+.32*flare,
   sideZ:.88*bend-.2*flare
 }
}
const profiles=levels.map(knot)
export function section(w){
 const i=levels.findIndex(x=>x>=w)
 if(i<0)return profiles.at(-1)
 if(!i||levels[i]===w)return profiles[i]
 const a=profiles[i-1],b=profiles[i],u=(w-a.w)/(b.w-a.w),s={}
 for(const key of Object.keys(a))s[key]=mix(a[key],b[key],u)
 return s
}
export function panel(s,side,back=false){
 const center=s.cx+(side?side*(s.rx+s.split)*.5:0)
 const half=side?(s.rx-s.split)*.5:s.split
 const x=side?s.sideX:s.mainX
 let lo=side?s.sideLow:s.mainLow,top=side?s.sideTop:s.mainTop
 let radius=x
 if(back){
   lo=side?2.25:1.75
   top=side?3.65:4.83
   radius=side?.54:1.52-.4*sin(s.w*1.4)
 }
 const power=back?2:2+2.4*unit(1-lo/(side?2.24:.39))
 return {center,half,radius,lo,top,power,cy:(top+lo)*.5,ry:(top-lo)*.5,z:back?s.back:s.front}
}
// Width of the opening at head / foot level. The perimeter is meshed as
// a closed superellipse, including jambs and the full wall thickness.
export function opening(p,y,f=1){
 if(!f||!p.radius)return 0
 const k=(y/f-p.cy)/p.ry
 return p.radius*max(0,1-abs(k)**p.power)**(1/p.power)
}
export function roomOutline(w,y,foot=y){
 const s=section(w),segments=[]
 if(!s.f||foot>s.h*s.f||y<0)return segments
 for(const back of [false,true]){
   for(const side of [-1,0,1]){
     const p=panel(s,side,back)
     const r=min(opening(p,y,s.f),opening(p,foot,s.f))
     segments.push([p.center-p.half,p.z,p.center-r,p.z],[p.center+r,p.z,p.center+p.half,p.z])
   }
 }
 for(const side of [-1,1]){
   const x=s.cx+s.rx*side
   if(y<=3.58*s.f){
     segments.push([x,s.front,x,s.sideZ-s.sideHalf],[x,s.sideZ+s.sideHalf,x,s.back])
   }else segments.push([x,s.front,x,s.back])
 }
 return segments
}
export function roofY(s,u){return s.h+s.crest*(1-u*u)}
export const spireLevels=[2.28,2.52,2.9,3.28,3.62,3.94,4.24,4.71,5.16,5.59]
export function spire(i,w){
 const a=i*PI/6
 const t=unit((w-2.28)/3.31),f=sin(t*PI)
 const orbit=8.43+.59*cos(5.5*t+.85*i)
 const b=a+.132*sin(5*t+i*.77)
 const h=1.4+4.65*(.5+.5*sin(i*1.62+4.8*t))
 return {x:orbit*cos(b),z:orbit*sin(b),a:b,h:h*f,r:(.29+.24*cos(2.5*t-i*.44)**2)*f,f}
}
export function frameClearance(x,y,z,w){
 let d=Infinity
 const s=section(w)
 if(s.f>0){
   const low=max(.06,y-1.48),high=y+.11
   for(const [a,b,c,e] of roomOutline(w,high,low)){
     const dx=max(min(a,c)-x,x-max(a,c),0),dz=max(min(b,e)-z,z-max(b,e),0)
     d=min(d,hypot(dx,dz)-.313)
   }
   const r=abs(x-s.cx)/s.rx
   if(z>s.front-.26&&z<s.back+.26&&s.slit<.99&&r>=s.slit-.035&&r<1.06){
     const h=roofY(s,r)*s.f
     d=min(d,abs(y-h)-.37)
   }
 }
 if(w>2.28)for(let i=0;i<12;i++){
   const a=spire(i,w)
   if(y-1.48<a.h+1.35*a.f)d=min(d,hypot(x-a.x,z-a.z)-1.33*a.r-.2)
 }
 return d
}