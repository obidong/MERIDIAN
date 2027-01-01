import * as T from 'three'
import {bins} from './scan/bins.js'

// A face has one common span per draw call. Evaluate the 4D plane equation
// on its swept XYZ bounds. This test requires no choice of dependent axis.
export function intersects(g,q){
 const {min,max}=g.boundingBox,s=g.attributes.span.array,n=q.n
 const a=n[0]+.054*s[2]*n[3],b=n[1],c=n[2]+.027*s[2]*n[3]
 const base=a*(min.x+max.x)+b*(min.y+max.y)+c*(min.z+max.z)+n[3]*(s[0]+s[1])-2*q.offset
 const reach=Math.abs(a)*(max.x-min.x+.16)+Math.abs(b)*(max.y-min.y)+Math.abs(c)*(max.z-min.z)+Math.abs(n[3])*(s[1]-s[0])
 return Math.abs(base)<=reach+1e-6
}

// Near n.w = 0, intersect the nine edges of each swept triangle with the
// hyperplane in double precision. The two hits on an edge can share XYZ
// yet differ in W. Carry W explicitly through to the vertex shader.
export function prismSection(g,q){
 const n=q.n,attrs=g.attributes,xyz=attrs.position.array,idx=g.index.array
 const a=attrs.span.array,skew=a[2],lo=Math.max(-12,a[0]),hi=Math.min(12,a[1])
 const nx=n[0]+.054*skew*n[3],ny=n[1],nz=n[2]+.027*skew*n[3],nw=n[3]
 const bias=nw*lo-q.offset,range=nw*(hi-lo)
 // Axis scans can reject most triangles without first touching every vertex.
 const k=n.findIndex((v,i)=>i!==3&&Math.abs(v)===1)
 if(k>=0&&n.every((v,j)=>j===k||Math.abs(v)<1e-12)){
    return axialPrism(g,k,q.offset/n[k],lo,hi,skew)
 }
 const d=new Float64Array(xyz.length/3)
 for(let i=0;i<d.length;i++){
   const value=nx*xyz[i*3]+ny*xyz[i*3+1]+nz*xyz[i*3+2]+bias
   d[i]=Math.abs(value)<1e-11?1e-11:value
 }
 const output=[],index=[]
 const fields=['position','normal','uv','paint','span']
 const base=fields.map(key=>attrs[key].array),sizes=fields.map(key=>attrs[key].itemSize)
 function hit(i,j,t,h){
   const start=output.length
   for(let r=0;r<5;r++){
     const src=base[r],size=sizes[r]
     for(let k=0;k<size;k++){
       const v=src[i*size+k]
       output.push(v+t*(src[j*size+k]-v))
     }
   }
   output.push(h+skew*(.054*output[start]+.027*output[start+2]))
 }
 function edge(i,j){
   const u=d[i],v=d[j],w=u+range,x=v+range
   if((u<0)!==(w<0))hit(i,i,0,lo-u/nw)
   const lower=(u<0)!==(v<0),upper=(w<0)!==(x<0)
   const reverse=(nw>=0)===(u<v)
   if(upper&&reverse)hit(i,j,w/(w-x),hi)
   if(lower)hit(i,j,u/(u-v),lo)
   if(upper&&!reverse)hit(i,j,w/(w-x),hi)
 }
 const mn=Math.min(0,range),mx=Math.max(0,range)
 for(let j=0;j<idx.length;j+=3){
   const i=idx[j],k=idx[j+1],l=idx[j+2]
   if(Math.min(d[i],d[k],d[l])+mn>=0||Math.max(d[i],d[k],d[l])+mx<0)continue
   const start=output.length/16
   edge(i,k);edge(k,l);edge(l,i)
   for(let v=start+2;v<output.length/16;v++)index.push(start,v-1,v)
 }
 if(!index.length)return null
 const result=new T.BufferGeometry(),buffer=new T.InterleavedBuffer(new Float32Array(output),16)
 let offset=0
 fields.forEach((key,i)=>{
   result.setAttribute(key,new T.InterleavedBufferAttribute(buffer,sizes[i],offset))
   offset+=sizes[i]
 })
 result.setAttribute('cutW',new T.InterleavedBufferAttribute(buffer,1,15))
 result.setIndex(index)
 return result
}
function axialPrism(g,k,value,lo,hi,skew){
 const p=g.attributes.position.array,idx=g.index.array
 if(!g.boundingBox)g.computeBoundingBox()
 if(g.boundingBox.min.getComponent(k)>value||g.boundingBox.max.getComponent(k)<value)return null
 const {bin,head,flat}=bins(g,k),bucket=bin(value)
 const fields=['position','normal','uv','paint','span']
 const arrays=fields.map(name=>g.attributes[name].array)
 const widths=[3,3,2,4,3]
 const row=new Float32Array(64)
 let output=new Float32Array(64*Math.max(1,Math.min(3200,head[bucket+1]-head[bucket]))),used=0
 function sample(a,b,to){
   const t=(value-p[3*a+k])/(p[3*b+k]-p[3*a+k])
   let pos=to
   for(let i=0;i<arrays.length;i++){
     const src=arrays[i],w=widths[i]
     for(let d=0;d<w;d++){
       const v=src[a*w+d]
       row[pos++]=v+t*(src[b*w+d]-v)
     }
   }
   row[to+k]=value
   const dw=skew*(.054*row[to]+.027*row[to+2])
   row[to+15]=lo+dw
   row.copyWithin(48-to,to,to+15)
   row[48-to+15]=hi+dw
 }
 for(let i=head[bucket];i<head[bucket+1];i++){
   const j=flat[i],x=idx[j],y=idx[j+1],z=idx[j+2]
   const X=p[x*3+k]<value,Y=p[y*3+k]<value,Z=p[z*3+k]<value
   if(X===Y&&X===Z)continue
   if(X===Y){sample(z,x,0);sample(z,y,16)}
   else if(Y===Z){sample(x,y,0);sample(x,z,16)}
   else{sample(y,z,0);sample(y,x,16)}
   if(used===output.length){
     const next=new Float32Array(2*output.length);next.set(output);output=next
   }
   output.set(row,used);used+=64
 }
 if(!used)return null
 const geometry=new T.BufferGeometry(),buffer=new T.InterleavedBuffer(output.subarray(0,used),16)
 const quads=used/64
 const indices=quads>16383?new Uint32Array(quads*6):new Uint16Array(quads*6)
 for(let i=0;i<quads;i++){
   const a=4*i,j=6*i
   indices[j]=a;indices[j+1]=a+1;indices[j+2]=a+2;indices[j+3]=a;indices[j+4]=a+2;indices[j+5]=a+3
 }
 let offset=0
 for(let i=0;i<fields.length;i++){
   geometry.setAttribute(fields[i],new T.InterleavedBufferAttribute(buffer,widths[i],offset))
   offset+=widths[i]
 }
 geometry.setAttribute('cutW',new T.InterleavedBufferAttribute(buffer,1,15))
 geometry.setIndex(new T.BufferAttribute(indices,1))
 return geometry
}