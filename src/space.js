import {frameClearance} from './structure.js'
export const limit=5, edge=2.42, radius=10.55, eyeLevel=1.62
export const SITES=[
 {id:0,x:-2.7,z:-5.1,w:-3.8,color:0xff863d,title:'琥珀林',star:'落日',hex:'#ffac70'},
 {id:1,x:0,z:-2.55,w:0,color:0xffce71,title:'天文台',star:'日心',hex:'#ffdc91'},
 {id:2,x:2.8,z:-5.25,w:3.8,color:0x66eaff,title:'星环庭',star:'弦月',hex:'#82eaff'}
]
export const clamp=(v,a,b)=>Math.max(a,Math.min(b,v))
export const rad=Math.PI/180
export const field=(x,z,w)=>w-.054*x-.027*z
export const region=d=>d< -edge?0:d>edge?2:1

export const PLANES=['XW','YW','ZW','XY','XZ','YZ']
export const zero=()=>Object.fromEntries(PLANES.map(name=>[name,0]))
export function wrap(a){
 if(a>=-180&&a<=180)return a
 return a-360*Math.floor((a+180)/360)
}
export function start(){
 return {x:0,y:eyeLevel,z:3.18,w:0,fov:0,rot:zero(),yaw:0,pitch:-.061,bob:0,step:0,found:[false,false,false],time:0}
}
export const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2]+a[3]*b[3]
const origin=p=>[p.x,p.y,p.z,p.w]
const pairs=PLANES.map(name=>[...name].map(letter=>'XYZW'.indexOf(letter)))
// Columns form an oriented orthonormal frame in world XYZW.
// Intrinsic Givens rotations, in a fixed order. A later XY/XZ/YZ rotation
// changes the basis within the slice but leaves its normal invariant.
export function frame(rot){
 const axes=[[1,0,0,0],[0,1,0,0],[0,0,1,0],[0,0,0,1]]
 for(let k=0;k<6;k++){
   const theta=rot[PLANES[k]]*rad
   if(!theta)continue
   const [i,j]=pairs[k],a=axes[i],b=axes[j]
   const c=Math.cos(theta),s=Math.sin(theta)
   for(let h=0;h<4;h++){
     const x=a[h]*c+b[h]*s
     b[h]=b[h]*c-a[h]*s
     a[h]=x
   }
 }
 return axes
}
export const world=(axes,v)=>axes[0].map((_,i)=>axes[0][i]*v[0]+axes[1][i]*v[1]+axes[2][i]*v[2]+axes[3][i]*v[3])
export const local=(axes,v)=>axes.map(a=>dot(a,v))
export function plane(p){
 const axes=frame(p.rot),n=axes[3],eye=origin(p),at=local(axes,eye)
 return {axes,n,eye,offset:at[3],camera:at.slice(0,3)}
}
export const height=(p,b)=>1.455+.051*Math.sin(p.time*2+b.x)
export function crossSection(p,b,q=plane(p)){
 const [u,v,z,d]=local(q.axes,[b.x-p.x,height(p,b)-p.y,b.z-p.z,b.w-p.w])
 return {u,v,z,d}
}
export function distance(p,b){
 return Math.hypot(b.x-p.x,height(p,b)-p.y,b.z-p.z,b.w-p.w)
}
export function closest(p){
 let best=null,d=Infinity
 for(let b of SITES)if(!p.found[b.id]&&distance(p,b)<d){best=b;d=distance(p,b)}
 return best
}
// Signed clearance of the player's capsule from occupied portions of the slice.
const boxes=[
 [-3.36,-1.68,1.34,.61],[2.73,-1.07,.56,.53],
 [4.97,-2.68,.42,1.41],[-4.97,2.52,.37,1.46],[1.94,3.93,1.58,.44],[-2.89,3.9,1.28,.46]]
const trees=[[-5.4,-2.85],[4.25,-4.5],[3.68,1.6],[-4.9,3.5],[-.9,6.9],[-.3,-8.0],[7,3.8]]
export const forestLamps=[-1,1].flatMap(s=>[-7.8,-3.46,-.32,3.04,6.4].map(z=>[.63*z+s*1.54,z]))
export {boxes,trees}
export function clearance(x,z,w,y=eyeLevel){
 const f=field(x,z,w),area=region(f)
 let d=Math.min(radius-Math.hypot(x,z),y-.45,4.73-y,limit-Math.abs(w))
 d=Math.min(d,frameClearance(x,y,z,w))
 if(Math.abs(w-1.42*(.054*x+.027*z))<1.06)for(const [a,b,c,e] of boxes){
   d=Math.min(d,Math.max(Math.abs(x-a)-c,Math.abs(z-b)-e)-.21)
 }
 if(area===0){
   for(const [a,b] of trees)d=Math.min(d,Math.hypot(x-a,z-b)-.685)
   if(y<1.93)for(const [a,b] of forestLamps)d=Math.min(d,Math.hypot(x-a,z-b)-.368)
 }
 for(const b of SITES)if(Math.abs(w-b.w)<1.43){
   const t=(w-b.w)/1.43
   const r=.15+.51*Math.sqrt(1-t*t)
   d=Math.min(d,Math.hypot(x-b.x,z-b.z)-r)
 }
 return d
}
// Steps along the first three basis directions stay in the current slice.
// The fourth parameter translates along the normal, even when W lies in the slice.
export function move(p,right,forward,lift=0,across=0){
 const c=Math.cos(p.yaw),s=Math.sin(p.yaw),axes=frame(p.rot)
 const localStep=[right*c-forward*s,lift,-right*s-forward*c,across]
 function pass(delta){
   const x=p.x+delta[0],y=p.y+delta[1],z=p.z+delta[2],w=p.w+delta[3]
   if(clearance(x,z,w,y)<-1e-8)return false
   p.x=x;p.y=y;p.z=z;p.w=w
   return true
 }
 if(pass(world(axes,localStep)))return true
 // Sliding uses local axes too, never an accidental step normal to the slice.
 let moved=false
 for(let i=0;i<4;i++)if(localStep[i])moved=pass(axes[i].map(t=>t*localStep[i]))||moved
 return moved
}
export function collect(p){
 for(let b of SITES)if(!p.found[b.id]&&distance(p,b)<1.52&&Math.abs(crossSection(p,b).d)<.20){
   p.found[b.id]=true;return b
 }
 return null
}
// Coordinates of all cut edges, grouped by the eight possible cubical cells.
// The output polygons form a closed boundary for a generic slice of a tesseract.
export function cutCube(p,b,time,size,q=plane(p)){
 const v=[],faces=Array.from({length:8},()=>[])
 const {u,v:up,z,d}=crossSection(p,b,q)
 for(let i=0;i<16;i++){
   let a=[0,1,2,3].map(k=>(i>>k&1)?size:-size)
   for(const [j,k,r] of [[0,3,time*.62+.67],[1,2,.82],[0,1,time*.24],[2,3,time*.34+.22]]){
     const t=a[j]*Math.cos(r)-a[k]*Math.sin(r)
     a[k]=a[k]*Math.cos(r)+a[j]*Math.sin(r);a[j]=t
   }
   const t=local(q.axes,a)
   v.push([u+t[0],up+t[1],z+t[2],d+t[3]+1e-9])
 }
 for(let i=0;i<16;i++)for(let k=0;k<4;k++)if(!(i>>k&1)){
   const a=v[i],e=v[i|(1<<k)]
   if((a[3]>0)===(e[3]>0))continue
   const t=a[3]/(a[3]-e[3]),hit=[0,1,2].map(n=>a[n]+(e[n]-a[n])*t)
   for(let j=0;j<4;j++)if(j!==k)faces[j*2+(i>>j&1)].push(hit)
 }
 return faces.filter(a=>a.length>=3)
}