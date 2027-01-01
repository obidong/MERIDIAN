import * as T from 'three'

// A finite solid is a map of a four-dimensional parameter grid (u,v,r,w)
// into world XYZW. Tessellate only its 3D boundary, including both end cells.
// Each cube uses the same Freudenthal diagonal on every shared face.
export function boundaryBuilder(){
 const coords=[],tets=[],blocks=[]
 function cube(o,a,b,c){
   const end=o+a+b+c
   tets.push(o,o+a,o+a+b,end, o,o+a,o+a+c,end,
             o,o+b,o+b+a,end, o,o+b,o+b+c,end,
             o,o+c,o+c+a,end, o,o+c,o+c+b,end)
 }
 function solid(name,stations,paint,kind,point,U=1,V=1,R=1,loop=false){
   const start=coords.length/4,du=1,dv=U+1,dr=dv*(V+1),dw=dr*(R+1)
   const tint=[(paint>>16&255)/255,(paint>>8&255)/255,(paint&255)/255,kind]
   let previous
   for(let j=0;j<stations.length;j++){
     const min=[Infinity,Infinity,Infinity,Infinity],max=min.map(()=>-Infinity)
     for(let k=0;k<=R;k++)for(let y=0;y<=V;y++)for(let x=0;x<=U;x++){
       const p=point(loop&&x===U?0:x/U,y/V,k/R,stations[j])
       for(let t=0;t<4;t++){
         coords.push(p[t])
         min[t]=Math.min(min[t],p[t]);max[t]=Math.max(max[t],p[t])
       }
     }
     if(j){
       const o=start+(j-1)*dw,index=tets.length
       for(let x=0;x<U;x++)for(let y=0;y<V;y++){
         const z=o+x+y*dv
         cube(z,du,dv,dw);cube(z+R*dr,du,dv,dw)
         for(let k=0;k<R;k++){
           if(j===1)cube(z+k*dr,du,dv,dr)
           if(j===stations.length-1)cube(z+k*dr+dw,du,dv,dr)
         }
       }
       for(let k=0;k<R;k++){
         for(let x=0;x<U;x++){
           const z=o+x+k*dr
           cube(z,du,dr,dw);cube(z+V*dv,du,dr,dw)
         }
         if(!loop)for(let y=0;y<V;y++){
           const z=o+y*dv+k*dr
           cube(z,dv,dr,dw);cube(z+U, dv,dr,dw)
         }
       }
       const center=[],half=[]
       for(let t=0;t<4;t++){
         const a=Math.min(min[t],previous.min[t]),b=Math.max(max[t],previous.max[t])
         center.push((a+b)*.5);half.push((b-a)*.5)
       }
       blocks.push({name,tint,center,half,index,end:tets.length,o,count:dw*2})
     }
     previous={min,max}
   }
 }
 return {solid,finish:()=>({points:new Float64Array(coords),cells:new Uint32Array(tets),blocks})}
}

// The 16 sign cases of a tetrahedron. Every intersection is empty, a
// triangle or a quadrilateral. Order the four hits cyclically before splitting.
const patterns=Array.from({length:16},(_,bits)=>{
 const a=[],b=[]
 for(let i=0;i<4;i++)(bits&(1<<i)?a:b).push(i)
 if(!a.length||!b.length)return []
 if(a.length===2)return [a[0],b[0],a[0],b[1],a[1],b[1],a[1],b[0]]
 const [one,other]=a.length===1?[a,b]:[b,a]
 return other.flatMap(i=>[one[0],i])
})
const stride=8
export function sectionBuilder({points,cells,blocks}){
 const dist=new Float64Array(points.length/4)
 const hit=new Float64Array(16)
 let out=new Float32Array(stride*65536),used=0,color
 const geom=new T.BufferGeometry()
 let interleaved
 function attach(){
   if(interleaved)geom.dispose()
   interleaved=new T.InterleavedBuffer(out,stride).setUsage(T.DynamicDrawUsage)
   geom.setAttribute('position',new T.InterleavedBufferAttribute(interleaved,3,0))
   geom.setAttribute('cutW',new T.InterleavedBufferAttribute(interleaved,1,3))
   geom.setAttribute('paint',new T.InterleavedBufferAttribute(interleaved,4,4))
 }
 attach()
 function write(k){
   out[used++]=hit[k];out[used++]=hit[k+1];out[used++]=hit[k+2];out[used++]=hit[k+3]
   out[used++]=color[0];out[used++]=color[1];out[used++]=color[2];out[used++]=color[3]
 }
 function triangle(i,j,k){
   // A slice through a vertex or a complete layer may collapse two edges.
   if((hit[i]===hit[j]&&hit[i+1]===hit[j+1]&&hit[i+2]===hit[j+2]&&hit[i+3]===hit[j+3])||
      (hit[i]===hit[k]&&hit[i+1]===hit[k+1]&&hit[i+2]===hit[k+2]&&hit[i+3]===hit[k+3])||
      (hit[k]===hit[j]&&hit[k+1]===hit[j+1]&&hit[k+2]===hit[j+2]&&hit[k+3]===hit[j+3]))return
   if(used+24>out.length){
     const next=new Float32Array(out.length*2);next.set(out);out=next;attach()
   }
   write(i);write(j);write(k)
 }
 function slice(q,include=null){
   const [x,y,z,w]=q.n,h=q.offset
   used=0
   for(const block of blocks){
     if(include&&!include(block))continue
     const a=block.center,b=block.half
     const sep=x*a[0]+y*a[1]+z*a[2]+w*a[3]-h
     if(Math.abs(sep)>Math.abs(x)*b[0]+Math.abs(y)*b[1]+Math.abs(z)*b[2]+Math.abs(w)*b[3]+1e-9)continue
     color=block.tint
     const last=block.o+block.count
     for(let i=block.o;i<last;i++){
       const k=i*4
       const d=x*points[k]+y*points[k+1]+z*points[k+2]+w*points[k+3]-h
       dist[i]=Math.abs(d)<1e-10?0:d
     }
     for(let t=block.index;t<block.end;t+=4){
       const bits=(dist[cells[t]]<0)|((dist[cells[t+1]]<0)<<1)|((dist[cells[t+2]]<0)<<2)|((dist[cells[t+3]]<0)<<3)
       if(!bits||bits===15)continue
       const edges=patterns[bits]
       for(let r=0;r<edges.length;r+=2){
         let i=cells[t+edges[r]],j=cells[t+edges[r+1]]
         if(i>j){const temp=i;i=j;j=temp}
         const u=dist[i]/(dist[i]-dist[j])
         i*=4;j*=4
         for(let s=0;s<4;s++)hit[r*2+s]=u===1?points[j+s]:points[i+s]+u*(points[j+s]-points[i+s])
       }
       triangle(0,4,8)
       if(edges.length===8)triangle(0,8,12)
     }
   }
   geom.setDrawRange(0,used/stride)
   interleaved.clearUpdateRanges()
   if(used)interleaved.addUpdateRange(0,used)
   interleaved.needsUpdate=true
   return used/(3*stride)
 }
 return {geom,slice}
}