import {SITES} from './space.js'
import {boundaryBuilder} from './cells.js'
import {levels,section,panel,roofY,spireLevels,spire} from './structure.js'
const {PI,cos,sin,abs,max,min}=Math,TAU=2*PI
const contour=(x,s)=>Math.sign(x)*Math.pow(abs(x)<1e-10?0:abs(x),2/s.power)
const lerp=(a,b,u)=>a+(b-a)*u
const gold=0xe2b05d,bronze=0xa5703b,dark=0x462719,walnut=0x713821,oak=0xac6033,teal=0x234b4c,lapis=0x223a47
const wood=1,metal=2,lit=3,stone=7,plaster=8,floor=10
export function architecture(){
 const {solid,finish}=boundaryBuilder()
 const stations=levels.map(section)
 const room=(name,c,k,f,res=1,loop=false)=>solid(name,stations,c,k,f,res,1,1,loop)
 const wall=(side,back)=>{
   const name=back?'back':side?'wing':'oculus'
   const count=back?32:side?48:80
   const list=stations.map(s=>({...s,...panel(s,side,back)}))
   // The perimeter of each rectangular panel is connected to the inner
   // elliptical throat. Its vanishing radius seals the central opening.
   solid(name,list,side?teal:0x193d42,plaster,(u,v,r,s)=>{
     const a=u*TAU,x=cos(a),y=sin(a),t=1/max(abs(x),abs(y))
     const X=s.center+lerp(contour(x,s)*s.radius,x*t*s.half,v)
     const Y=lerp(s.cy+contour(y,s)*s.ry,s.h*(1+t*y)*.5,v)
     return [X,Y*s.f,s.z+(r-.5)*.185,s.w]
   },count,1,1,true)
   const scale=side?.59:back?.75:1
   for(const [d,e,t,c,k] of [[.0,.108,.143,gold,metal],[.098,.186,.162,walnut,wood],[.18,.214,.155,bronze,metal],[.348,.366,.108,gold,metal]]){
     solid('rim',list,c,k,(u,v,r,s)=>{
       const a=u*TAU,b=lerp(d,e,v)*scale-(d===0?.018*min(1,s.radius*5):0)
       return [s.center+contour(cos(a),s)*(s.radius+b),(s.cy+contour(sin(a),s)*(s.ry+b))*s.f,s.z+(r*2-1)*t,s.w]
     },count,1,1,true)
   }
   // The two solid door leaves open at the floor, so no decorative bar
   // crosses the threshold. Tick lengths encode the radial divisions.
   if(!back){
    const marks=side?24:72
    for(let j=0;j<marks;j++){
      solid('dial',list,j%6?gold:0xffdda0,j%6?metal:lit,(u,v,r,s)=>{
        const w=.009+(j%6===0?.013:0),a=(j/marks)*TAU+(u-.5)*w/scale
        const b=(.241+v*(j%6===0?.132:.053))*scale
        return [s.center+contour(cos(a),s)*(s.radius+b),(s.cy+contour(sin(a),s)*(s.ry+b))*s.f,s.z+.084+r*.042,s.w]
      })
    }
   }
 }
 for(const back of [false,true])for(const side of [-1,0,1])wall(side,back)
 for(const side of [-1,1]){
   for(const back of [false,true]){
     for(const outer of [true,false]){
       const pilaster=(c,k,width,depth,y0,y1)=>room('pilaster',c,k,(u,v,r,s)=>[
         s.cx+side*(outer?s.rx:s.split)+(u-.5)*width,lerp(y0,y1,v)*s.h*s.f,
         (back?s.back:s.front)+(r-.5)*depth,s.w])
       pilaster(walnut,wood,.172,.39,0,1.015)
       pilaster(gold,metal,.029,.407,.042,.958)
       for(const y of [.032,.216,.902,.971])pilaster(y===.216?bronze:oak,y===.216?metal:wood,.26,.426,y,y+.021)
     }
     room('frieze',oak,wood,(u,v,r,s)=>[
       s.cx+u*side*s.rx,(s.h-.216+.175*v)*s.f,(back?s.back:s.front)+(r-.5)*.29,s.w])
     // Casements and lintels share their physical jamb locations with the map.
     const wallZ=(s,u)=>lerp(s.sideZ+(back?1:-1)*s.sideHalf,back?s.back:s.front,u)
     for(const top of [false,true]){
      room('side',teal,plaster,(u,v,r,s)=>[
        s.cx+side*s.rx+(r-.5)*.165,
        (top?lerp(s.h-.92,s.h,v):v*1.22)*s.f,wallZ(s,u),s.w])
     }
     for(let j=0;j<=3;j++){
       room('mullion',j===0?oak:walnut,wood,(u,v,r,s)=>[
         s.cx+side*s.rx+(r-.5)*.25,v*s.h*s.f,wallZ(s,j/3)+(u-.5)*.12,s.w])
     }
     for(let j of [0,1,2]){
       room('casement',j===1?bronze:oak,j===1?metal:wood,(u,v,r,s)=>[
         s.cx+side*s.rx+(r-.5)*.218,((j===0?1.22:s.h-(j===1?1.93:.95))+(v-.5)*.096)*s.f,wallZ(s,u),s.w])
     }
   }
   room('lintel',teal,plaster,(u,v,r,s)=>[
     s.cx+side*s.rx+(r-.5)*.2,lerp(3.58,s.h,v)*s.f,s.sideZ+(u*2-1)*s.sideHalf,s.w])
   room('lintelTrim',gold,metal,(u,v,r,s)=>[
     s.cx+side*s.rx+(r-.5)*.267,(3.58+v*.06)*s.f,s.sideZ+(u*2-1)*s.sideHalf,s.w])
   const vault=(s,u,v,z)=>[
     s.cx+side*s.rx*u,(roofY(s,u)+v)*s.f,z,s.w]
   room('vault',dark,wood,(u,v,r,s)=>vault(s,lerp(s.slit,1,u),r*.11,lerp(s.front,s.back,v)),10)
   for(let i=0;i<7;i++){
     room('rib',i%3===0?oak:walnut,wood,(u,v,r,s)=>
       vault(s,lerp(s.slit,1,u),-.188+.222*r,lerp(s.front,s.back,i/6)+(v-.5)*.168),10)
   }
   for(let i=0;i<=4;i++){
     room('stringer',i===0?gold:walnut,i===0?metal:wood,(u,v,r,s)=>
       vault(s,lerp(s.slit,1,i/4)+.024*(u-.5),-.234+r*.273,lerp(s.front,s.back,v)))
   }
   room('skylight',0xffc26e,lit,(u,v,r,s)=>vault(s,s.slit+.008*(u-.5),-.244+r*.042,lerp(s.front,s.back,v)))
 }
 // Independent floorboards follow the moving sill and both side walls.
 for(let i=0;i<36;i++){
   room('plank',[oak,0x9e552c,0x914521,0x814228,0xa86539][(i*17)%5],floor,(u,v,r,s)=>[
     s.cx+(u*2-1)*(s.rx+.11),-.088+.108*r*s.f,lerp(s.front-.12,s.back+.12,(i+.012+v*.976)/36),s.w])
 }
 // A pointed 4D tower is bounded in W. Its base travels, summit bends
 // and coloured inlay follows the same polygonal faces.
 for(let i=0;i<12;i++){
   const samples=spireLevels.map(w=>({...spire(i,w),w}))
   function pier(name,c,k,low,high,bottom,top){
     solid(name,samples,c,k,(u,v,r,s)=>{
       const y=lerp(low(s),high(s),v)
       const a=u*TAU+s.a+.09*y
       const R=s.r*r*lerp(bottom,top,v)
       return [s.x+R*cos(a),y,s.z+R*sin(a),s.w]
     },8,1,1,true)
   }
   pier('plinth',lapis,stone,s=>0,s=>.56*s.f,1.68,1.24)
   pier('spire',0x365469,stone,s=>.48*s.f,s=>s.h,1,.64)
   pier('spireCap',0x57a9aa,metal,s=>s.h,s=>s.h+1.13*s.f,.69,0)
   for(const h of [0,1,2]){
     const start=s=>h===0?.56*s.f:s.h-(h-1)*.29*s.f
     pier('spireBand',h===2?0x67dbff:gold,h===2?lit:metal,start,s=>start(s)+.06*s.f,h? .78:1.29,h?.77:1.24)
   }
   for(let j of [-1,1]){
     solid('flute',samples,0x4beaff,lit,(u,v,r,s)=>{
       const y=lerp(.68*s.f,s.h-.32*s.f,v)
       const a=s.a+PI+.09*y+.131*j+.11*(u-.5)
       const R=s.r*(1.04-.36*v+.05*r)
       return [s.x+R*cos(a),y,s.z+R*sin(a),s.w]
     })
   }
 }
 // The two outer archways are bounded toroidal solids in XYZW.
 for(const side of [-1,1]){
   const samples=Array.from({length:17},(_,i)=>i/8-1)
   for(const i of [-1,0,1]){
     solid('farArch',samples,i?gold:side>0?0x67dbff:0xffb53e,i?metal:lit,(u,v,r,t)=>{
       const a=u*TAU,f=Math.sqrt(max(0,1-t*t)),b=2.93+.44*t+.156*i+(v-.5)*(i?.185:.07)*f
       return [(side>0?2.8:-2.7)+.69*t+b*cos(a),1.52+.44*t+(b+.34*t)*sin(a),
         (side>0?-7.47:-7.32)+.57*t+(r-.5)*.16*f+.62*t*cos(a),side*3.8+1.54*t]
     },68,1,1,true)
   }
 }
 // Solid stepped pedestals with ellipsoidal XYW armillary shells.
 // A vertical XW cut now yields another ring rather than a pair of lines.
 for(const b of SITES){
   const samples=Array.from({length:17},(_,i)=>({t:i/8-1,f:Math.sqrt(max(0,1-(i/8-1)**2))}))
   const pedestal=[[.058,.091,.65,.61,lapis,stone],[.128,.056,.58,.52,gold,metal],
     [.195,.09,.48,.38,lapis,stone],[.43,.39,.36,.24,teal,stone],[.657,.088,.25,.38,bronze,metal],
     [.721,.046,.405,.45,lapis,metal],[.764,.027,.43,.45,gold,metal],[.79,.032,.35,.32,lapis,metal]]
   for(const [mid,h,lo,hi,c,k] of pedestal)solid('altar',samples,c,k,(u,v,r,s)=>{
     const a=TAU*u,R=r*lerp(lo,hi,v)*s.f
     return [b.x+R*cos(a),(mid+(v-.5)*h)*(.53+.47*s.f),b.z+R*sin(a),b.w+s.t*1.43]
   },12,1,1,true)
   for(let i=0;i<12;i++)solid('stud',samples,gold,metal,(u,v,r,s)=>{
     const a=TAU*i/12+(u-.5)*.087,R=(lerp(.358,.234,v)+r*.019)*s.f
     return [b.x+R*cos(a),(.22+v*.408)*(.53+.47*s.f),b.z+R*sin(a),b.w+s.t*1.43]
   })
   for(const [R,d,tilt] of [[.628,.022,.05],[.681,.01,.05],[.539,.014,1.02]]){
     solid('orbit',samples,gold,metal,(u,v,r,s)=>{
       const a=TAU*u,rho=(R+(v*2-1)*d)*s.f,angle=tilt+s.t*.34
       const x=rho*cos(a),y=rho*sin(a),z=(2*r-1)*d*s.f
       return [b.x+x,1.419+y*cos(angle)-z*sin(angle),b.z+.13*x+y*sin(angle)+cos(angle)*z,b.w+s.t*R*1.18]
     },44,1,1,true)
   }
   for(let i=0;i<12;i++)solid('starMark',samples,b.color,lit,(u,v,r,s)=>{
     const a=i*TAU/12+s.t*.18+(u-.5)*.047* s.f,R=.654+(v-.5)*.086*s.f
     return [b.x+R*cos(a),1.419+R*sin(a),b.z+.13*R*cos(a)+.05*R*sin(a)+(r-.5)*.058*s.f,b.w+s.t*.094]
   })
 }
 return finish()
}