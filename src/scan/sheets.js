import * as T from 'three'
import {sectionBuilder} from '../cells.js'

import {bins} from './bins.js'
export function createSheets(scene){
 const groups=scene.children.map(m=>m.userData.solid).filter(g=>{
   if(!g||g.userData.falling)return false
   return g.userData.forest||Math.abs(g.attributes.span.getX(0)+1.06)<.01
 })
 const geom=new T.BufferGeometry()
 let buff=new Float32Array(8*6*12000),ptr=0,arr
 function bind(){
   if(arr)geom.dispose()
   arr=new T.InterleavedBuffer(buff,8).setUsage(T.DynamicDrawUsage)
   geom.setAttribute('position',new T.InterleavedBufferAttribute(arr,3,0))
   geom.setAttribute('cutW',new T.InterleavedBufferAttribute(arr,1,3))
   geom.setAttribute('paint',new T.InterleavedBufferAttribute(arr,4,4))
 }
 bind()
 const line=new Float64Array(16)
 const treeLines=[]
 let narrow=false,treeOnly=false
 function push(i,e){
   if(ptr+8>buff.length){
     const b=new Float32Array(buff.length*2)
     b.set(buff);buff=b;bind()
   }
   buff[ptr++]=line[i];buff[ptr++]=line[i+1];buff[ptr++]=line[i+2];buff[ptr++]=line[i+3]+e
   buff[ptr++]=line[i+4];buff[ptr++]=line[i+5];buff[ptr++]=line[i+6];buff[ptr++]=line[i+7]
 }
 function cut(g,k,height){
   const a=g.attributes,p=a.position.array,paint=a.paint.array,idx=g.index.array
   const span=a.span.array,lo=span[0],hi=span[1],skew=span[2]
   const {head,flat,bin}=bins(g,k),b=bin(height)
   function hit(i,j,s){
     const from=i*3,to=j*3
     const u=(height-p[from+k])/(p[to+k]-p[from+k])
     for(let d=0;d<3;d++){
       line[s+d]=p[from+d]+(p[to+d]-p[from+d])*u
       line[s+d+4]=paint[i*4+d]+(paint[j*4+d]-paint[i*4+d])*u
     }
     line[s+k]=height
     line[s+3]=skew*(.054*line[s]+.027*line[s+2])
     line[s+7]=paint[i*4+3]
   }
   for(let t=head[b];t<head[b+1];t++){
     const offset=flat[t],i=idx[offset],j=idx[offset+1],l=idx[offset+2]
     const x=p[3*i+k]<height,y=p[3*j+k]<height,z=p[3*l+k]<height
     if(x===y&&y===z)continue
     if(x===y){hit(l,i,0);hit(l,j,8)}
     else if(y===z){hit(i,l,0);hit(i,j,8)}
     else {hit(j,l,0);hit(j,i,8)}
     if(treeOnly){
       if(line[7]===16||line[7]===17||line[7]===6)treeLines.push([line[0],line[2],line[8],line[10],line[7]])
       if(narrow){
         const w=.205
         line[3]=line[11]=-3.8
         push(0,-w);push(8,-w);push(8,w);push(0,-w);push(8,w);push(0,w)
         continue
       }
     }
     push(0,lo);push(8,lo);push(8,hi);push(0,lo);push(8,hi);push(0,hi)
   }
 }
 // Cover the thin reference band at the actual polygon intersection.
 // Only closed bark contours get a cap. Leaves are open geometry.
 function caps(q){
   const net=new Map(),edges=[]
   const key=(x,z)=>Math.round(1e6*x)+','+Math.round(1e6*z)
   function vertex(x,z){
     const id=key(x,z)
     if(!net.has(id))net.set(id,{p:new T.Vector2(x,z),edges:[]})
     return net.get(id)
   }
   for(const [x,z,u,v,k] of treeLines)if(k===16){
     const a=vertex(x,z),b=vertex(u,v)
     if(a===b)continue
     const edge={a,b,used:false};edges.push(edge);a.edges.push(edge);b.edges.push(edge)
   }
   for(const e of edges){
     if(e.used)continue
     let n=e.a,edge=e
     const loop=[]
     do{
       loop.push(n.p)
       edge.used=true;n=n===edge.a?edge.b:edge.a
       edge=n.edges.find(j=>!j.used)
     }while(edge&&n!==e.a&&loop.length<12000)
     if(n!==e.a||loop.length<3)continue
     const faces=T.ShapeUtils.triangulateShape(loop,[])
     for(const face of faces)for(const h of [-.205,.205])for(const j of face){
       const p=loop[j]
       line.set([p.x,q.value,p.y,-3.8,.99,.803,.53,26],0)
       push(0,h)
     }
   }
 }
 function slice(q,spot,detail){
   ptr=0;treeLines.length=0;treeOnly=spot==='tree';narrow=treeOnly&&!detail
   const k='XYZ'.indexOf(q.axis)
   if(k>=0)for(const g of groups){
     if(spot==='tree'&&!g.name.endsWith(' 0'))continue
     if(spot==='all'&&g.userData.forest&&!/^SDF|^Maple/.test(g.name))continue
     if(g.boundingBox.min.getComponent(k)>q.value||g.boundingBox.max.getComponent(k)<q.value)continue
     cut(g,k,q.value)
   }
   if(narrow)caps(q)
   geom.setDrawRange(0,ptr/8)
   arr.clearUpdateRanges()
   if(ptr)arr.addUpdateRange(0,ptr)
   arr.needsUpdate=true
   return ptr/24
 }
 return {geom,slice,groups,treeLines}
}
const frontNames=new Set(['oculus','wing','rim','dial','pilaster','frieze'])
export const front=b=>b.center[2]<-2.95&&frontNames.has(b.name)
const coreNames=new Set(['spire','spireBand','spireCap','flute','farArch','plinth','orbit','stud','starMark','altar'])
export const core=b=>!coreNames.has(b.name)
export function sections(data){
 const shell=sectionBuilder(data)
 // Keep all tetrahedra in the front complex including both reveals of its wall.
 return {geom:shell.geom,slice:(q,spot,detail)=>shell.slice(q,spot==='wall'?front:!detail&&q.axis!=='W'?core:null)}
}