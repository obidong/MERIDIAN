import fs from 'node:fs'
import assert from 'node:assert/strict'
import {buildForest,forestStats,windfall} from '../src/forest.js'
import {woodlandPose,forestLength} from '../src/woodland-tour.js'
import {clearance,plane,dot,start,trees} from '../src/space.js'
import {intersects,prismSection} from '../src/prism.js'
const files=[0,1,2].map(i=>['acer','fibre'].map(k=>fs.readFileSync('art/grove/'+k+i+'.bin').toString('base64')))
const models=buildForest(files)
const drift=windfall()
for(let j=0;j<=60;j++){
 drift.userData.flow(j/31)
 assert(drift.attributes.position.array.every(Number.isFinite))
}
console.log('Vegetation counts',forestStats)
assert.equal(forestStats.maples,trees.length)
assert(forestStats.leaves>35000)
for(const mesh of models){
 const {position,normal,paint,span}=mesh.attributes
 const count=position.count
 assert.equal(paint.count,count)
 assert.equal(span.count,count)
 assert.equal(normal.count,count)
 assert(mesh.index.array.every(id=>id<count))
 assert.equal(mesh.index.count%3,0)
 for(const attr of Object.values(mesh.attributes))assert(attr.array.every(Number.isFinite))
 mesh.computeBoundingBox()
 if(mesh.name.startsWith('SDF')){
   const box=mesh.boundingBox
   assert(box.min.y<-.05&&box.max.y>4.8)
   const map=new Map()
   for(let j=0;j<mesh.index.count;j+=3){
     for(let k=0;k<3;k++){
       const v=mesh.index.array[j+k],u=mesh.index.array[j+(k+1)%3]
       const id=Math.min(v,u)*65536+Math.max(v,u)
       map.set(id,(map.get(id)||0)+1)
     }
   }
   assert.equal(count-map.size+mesh.index.count/3,2)
   for(const n of map.values())assert.equal(n,2)
 }
}
for(const axis of ['XW','YW','ZW']){
 const p={...start(),x:-5.4,z:-2.85,w:-3.8,y:3.55}
 p.rot[axis]=90
 const q=plane(p)
 let n=0
 for(const m of models)if(intersects(m,q)){
   const clipped=prismSection(m,q)
   if(!clipped)continue
   const {position,cutW}=clipped.attributes
   n+=position.count
   for(let i=0;i<position.count;i+=6){
     const xyz=[position.getX(i),position.getY(i),position.getZ(i),cutW.getX(i)]
     assert(Math.abs(dot(xyz,q.n)-q.offset)<.00003)
   }
   clipped.dispose()
 }
 assert(n>0)
}
let distance=1
for(let j=0;j<forestLength*120;j++){
 const p=woodlandPose(j/120)
 const d=clearance(p.x,p.z,p.w,p.y)
 assert(d>=0)
 distance=Math.min(distance,d)
}
console.log('Sealed trunks, foliage buffers, near-vertical slices and 5040 camera positions verified. Min clearance',distance)