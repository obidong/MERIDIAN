// The forest and smaller furnishings in the game have limited W intervals.
// For axis-aligned cuts, first intersect the source triangle in XYZ and
// then sweep just that segment over the identical affine W interval.
// Bucketing the immutable triangles makes the work proportional to the
// amount of detail at the current height rather than to the whole forest.
const cache=new WeakMap()
export function bins(g,k){
 let entry=cache.get(g)
 if(!entry){entry=[];cache.set(g,entry)}
 if(entry[k])return entry[k]
 const lo=g.boundingBox.min.getComponent(k),hi=g.boundingBox.max.getComponent(k)
 const count=Math.min(140,Math.ceil((hi-lo)*11)+1),v=g.attributes.position.array,idx=g.index.array
 const bin=t=>Math.min(count-1,Math.max(0,Math.floor((t-lo)*count/(hi-lo+1e-6))))
 const head=new Uint32Array(count+1)
 const n=idx.length/3,pairs=new Uint8Array(n*2)
 for(let i=0;i<n;i++){
   const a=v[3*idx[3*i]+k],b=v[3*idx[3*i+1]+k],c=v[3*idx[3*i+2]+k]
   const m=bin(Math.min(a,b,c)),M=bin(Math.max(a,b,c))
   pairs[2*i]=m;pairs[2*i+1]=M
   for(let s=m;s<=M;s++)head[s+1]++
 }
 for(let i=1;i<head.length;i++)head[i]+=head[i-1]
 const flat=new Uint32Array(head[count]),pos=head.slice()
 for(let i=0;i<n;i++)for(let s=pairs[2*i];s<=pairs[2*i+1];s++)flat[pos[s]++]=i*3
 return entry[k]={head,flat,bin}
}