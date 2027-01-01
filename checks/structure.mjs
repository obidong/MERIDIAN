import assert from 'node:assert/strict'
import {sectionBuilder} from '../src/cells.js'
import {architecture} from '../src/observatory.js'
import {section,panel,frameClearance} from '../src/structure.js'
import {wallsOnMap} from '../src/map.js'
import {start,plane,dot,PLANES} from '../src/space.js'
const scene=architecture()
const model=sectionBuilder(scene),p=start()
function slice(){
 const q=plane(p),count=model.slice(q)
 assert(count>0)
 const data=model.geom.attributes.position.data.array
 for(let i=0;i<count*24;i+=8){
   const h=q.n[0]*data[i]+q.n[1]*data[i+1]+q.n[2]*data[i+2]+q.n[3]*data[i+3]
   assert(Math.abs(h-q.offset)<4e-6)
 }
 for(let l of wallsOnMap(p,q))for(const [x,z,w] of l){
   assert(Math.abs(dot([x,p.y,z,w],q.n)-q.offset)<1e-6)
 }
}
// Independently ray-test the triangulated front facade at the head and foot.
function obstructed(x,y,z){
 const g=model.geom,arr=g.attributes.position.data.array
 for(let i=0;i<g.drawRange.count*8;i+=24){
   if(Math.abs(arr[i+2]-z)>.31)continue
   const dx=x-arr[i],dy=y-arr[i+1],bx=arr[i+8]-arr[i],by=arr[i+9]-arr[i+1]
   const cx=arr[i+16]-arr[i],cy=arr[i+17]-arr[i+1],det=bx*cy-cx*by
   if(Math.abs(det)<1e-10)continue
   const u=(dx*cy-dy*cx)/det,v=(bx*dy-by*dx)/det
   if(u>=-1e-6&&v>=-1e-6&&u+v<=1.000001)return true
 }
 return false
}
for(const [w,open] of [[-1.64,[false,true,false]],[0,[false,false,false]],[1.64,[true,false,true]]]){
 p.w=w;slice()
 const s=section(w)
 for(let k=-1;k<=1;k++){
   const {center:x,z}=panel(s,k)
   const openGeo=![.14,.73,1.61].some(y=>obstructed(x+.008,y,z))
   assert.equal(openGeo,open[k+1],'rendered aperture at W '+w+', bay '+k)
   assert.equal(frameClearance(x,1.62,z,w)>0,openGeo)
 }
}
p.w=0
for(const name of ['XW','YW','ZW'])for(const a of [-90,89.99,90,90.01]){
 p.rot=start().rot;p.rot[name]=a;slice()
}
for(let j=1;j<=25;j++){
 PLANES.forEach((k,i)=>p.rot[k]=147*Math.cos(j*1.39+i*3.23))
 p.w=Math.sin(j)*4.2;slice()
}
console.log('Building verified:',scene.cells.length/4,'boundary tetrahedra, 40 slices, physical gate openings agree with mesh')