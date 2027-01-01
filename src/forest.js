import * as T from 'three'
import {edge,trees} from './space.js'

const {sin,cos,PI,sqrt,max,min,abs,hypot}=Math
const TAU=2*PI
const clamp=n=>min(1,max(0,n))
const lerp=(a,b,u)=>a+(b-a)*u
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z)
const radial=a=>V(cos(a),0,sin(a))
const Y=V(0,1,0)
export const forestStats={maples:0,branches:0,twigs:0,leaves:0,fronds:0,blades:0,fallen:0,berries:0,triangles:0}
const green=0x6e903b
function rng(seed){
  return (a=0,b=1)=>{
    seed=(Math.imul(seed,1664525)+1013904223)>>>0
    return lerp(a,b,seed/4294967296)
  }
}
function asRGB(hex){return [(hex>>16&255)/255,(hex>>8&255)/255,(hex&255)/255]}
function decode([source,skeleton]){
 const bytes=Uint8Array.from(atob(source),v=>v.charCodeAt(0)),buf=bytes.buffer
 const [tag,count,tris,tips]=new Uint32Array(buf,0,4)
 if(tag!==0x53444635||bytes.length!==16+10*count+6*tris+28*tips)throw Error('Invalid maple')
 const tangents=new Int8Array(Uint8Array.from(atob(skeleton),c=>c.charCodeAt(0)).buffer)
 if(tangents.length!==3*count)throw Error("Invalid cambium")
 return {count,tris,tips,tangents,xyz:new Int16Array(buf,16,count*3),normal:new Int8Array(buf,16+count*6,count*4),
    ao:new Uint8Array(buf,16+count*6,count*4),faces:new Uint16Array(buf,16+10*count,tris*3),shoots:new Float32Array(buf.slice(16+10*count+tris*6))}
}
// Indexed batches keep the ordinary projection and edge-on section paths
// identical. No leaf, grass or fern uses an alpha cutout or a billboard.
class Batch{
 constructor(objects,label,maxVertices=58000){
   this.label=label;this.all=objects;this.max=maxVertices
   this.p=new Float32Array(maxVertices*3);this.n=new Float32Array(maxVertices*3)
   this.color=new Float32Array(maxVertices*4);this.uv=new Float32Array(maxVertices*2)
   this.faces=new Uint16Array(maxVertices*7)
   this.count=0;this.used=0
 }
 space(n){
   if(n+this.count>this.max||this.used+7*n>this.faces.length)this.flush()
   return this.count
 }
 vertex(p,n,c,k,u,v,b=1){
   const index=this.count++
   const i3=3*index,i2=2*index,i4=4*index
   this.p[i3]=p.x;this.p[i3+1]=p.y;this.p[i3+2]=p.z
   this.n[i3]=n.x;this.n[i3+1]=n.y;this.n[i3+2]=n.z
   this.uv[i2]=u;this.uv[i2+1]=v
   this.color[i4]=c[0]*b;this.color[i4+1]=c[1]*b;this.color[i4+2]=c[2]*b;this.color[i4+3]=k
   return index
 }
 tri(a,b,c){this.faces[this.used++]=a;this.faces[this.used++]=b;this.faces[this.used++]=c}
 quad(a,b,c,d){this.tri(a,b,c);this.tri(a,c,d)}
 flush(){
    if(this.count<1)return
    const g=new T.BufferGeometry()
    const add=(name,ar,n)=>g.setAttribute(name,new T.BufferAttribute(ar.slice(0,this.count*n),n))
    g.name=this.label;g.userData.forest=true
    add('position',this.p,3);add('normal',this.n,3);add('paint',this.color,4);add('uv',this.uv,2)
    const spans=new Float32Array(this.count*3)
    for(let i=0;i<this.count;i++){spans[i*3]=-5.68;spans[i*3+1]=-edge;spans[i*3+2]=1}
    g.setAttribute('span',new T.BufferAttribute(spans,3))
    g.setIndex(new T.BufferAttribute(this.faces.slice(0,this.used),1))
    forestStats.triangles+=this.used/3
    this.all.push(g);this.used=this.count=0
 }
}
const golds=[0xe89f28,0xf3aa23,0xe78018,0xe75917,0xd24612,0xba2e08,0x93310d].map(asRGB)
const fall=[0xab4017,0xd38626,0x692112,0xcc5714,0xb38b32,0x9b3a1b].map(asRGB)
const bark=[0x604536,0x604439,0x775c42].map(asRGB)
const shades=[0x675425,0x938138,0x6f873c,0xa88638,0xb69648,0xb9a056,0x6d7330,0x8a6429].map(asRGB)
const twigColor=asRGB(0x714326)
const cross=V(),temp=V(),pos=V(),up=V()
function twig(batch,a,b,r0,r1,color=twigColor,k=17,res=4){
  const tangent=b.clone().sub(a).normalize()
  const axis=tangent.clone().cross(abs(tangent.y)>.965?V(1,0,0):Y).normalize()
  const side=tangent.clone().cross(axis)
  const base=batch.space(res*2)
  for(let j=0;j<res;j++){
    const t=j*TAU/res
    cross.copy(axis).multiplyScalar(cos(t)).addScaledVector(side,sin(t))
    batch.vertex(pos.copy(a).addScaledVector(cross,r0),cross,color,k,j/res,0)
    batch.vertex(pos.copy(b).addScaledVector(cross,r1),cross,color,k,j/res,1)
    const i=base+2*j,m=base+((j+1)%res)*2
    batch.quad(i,m,m+1,i+1)
  }
  if(k===17)forestStats.twigs++
}
// A palmately lobed leaf has its own 3D keel, curled points, and petiole.
// Counter-rotating tip normals break the rigid star shape under grazing light.
const fan=[
 [0,0,.0],[-.26,-.036,.021],[-.22,.131,.043],[-.47,.174,.10],[-.344,.246,.082],[-.504,.484,.12],[-.176,.397,.037],
 [-.261,.714,.08],[-.132,.627,.033],[0,1,-.059],[.127,.63,.02],[.258,.71,.069],[.18,.415,.034],[.51,.49,.094],
 [.348,.243,.087],[.457,.172,.114],[.214,.108,.027],[.265,-.03,.009]]
const simpleFan=[
 [0,0,0],[-.26,-.005,.028],[-.194,.121,.041],[-.475,.317,.069],[-.347,.327,.07],[-.362,.553,.12],
 [-.146,.411,.024],[-.159,.671,.049],[.025,1,-.059],[.139,.621,.036],[.112,.49,.017],
 [.415,.567,.08],[.343,.396,.032],[.482,.311,.083],[.193,.102,.024],[.259,.024,.046]]
// A small set of asymmetric, swept outlines. Each outline keeps a star-shaped
// kernel at the petiole junction, so every lobe is filled by a triangle fan.
const shapes=Array.from({length:11},(_,j)=>{
 const src=j%3===0?simpleFan:fan,r=rng(9349+859*j)
 const shape=[]
 let tilt=r(-.107,.093)
 for(let k=0;k<src.length;k++){
   const [x,y,z]=src[k],next=src[(k+1)%src.length]
   const point=[x*r(.93,1.08)+tilt*y*y,y*r(.951,1.04),z*r(.72,1.25)]
   shape.push(point)
   if(j<4&&hypot(next[0]-x,next[1]-y)>.215){
     const tx=lerp(x,next[0],.57),ty=lerp(y,next[1],.57)
     shape.push([tx*1.084+tilt*ty*ty,ty+.08*(ty-.27),z+.015])
   }
 }
 return shape
})
const leafT=V(),leafS=V(),leafN=V(),leafP=V()
function mapleLeaf(batch,origin,a,tilt,roll,size,color,shade,fold,variant=0,kind=6){
 const flat=kind===19
 const sa=sin(a),ca=cos(a)
 leafT.set(ca*cos(tilt),sin(tilt),sa*cos(tilt))
 leafS.set(-sa,0,ca).applyAxisAngle(leafT,roll)
 leafN.crossVectors(leafS,leafT).normalize()
 const outline=shapes[variant]
 const base=batch.space(outline.length+1)
 const vertex=(x,y,z)=>{
    const drop=flat?.027:fold*.32
    leafP.copy(origin).addScaledVector(leafT,size*y)
       .addScaledVector(leafS,x*size*(.87+.12*fold))
       .addScaledVector(leafN,size*((flat?.28:fold)*z-drop*y*y))
    up.copy(leafN).addScaledVector(leafT,2*drop*y)
       .addScaledVector(leafS,-x*fold*.91).normalize()
    batch.vertex(leafP,up,color,kind,x+.5,y,shade*(.89+.13*y))
 }
 vertex(0,.27,-.06)
 for(let i=0;i<outline.length;i++){
    const p=outline[i]
    vertex(p[0],p[1],p[2])
    batch.tri(base,base+1+i,base+1+(i+1)%outline.length)
 }
 if(flat)forestStats.fallen++
 else forestStats.leaves++
}
const designs=[
 [0,1.02,1.33,1.24,1.52],
 [2,1.16,3.7,1.02,1.8],
 [1,.97,2.47,1.31,2.97],
 [2,.87,1.56,1.19,2.8],
 [0,1.04,2.19,.97,2.35],
 [1,1.117,1.84,1.12,1.21],
 [0,.86,4.55,1.16,3.5]
]
function tree(objects,model,index){
 const [x,z]=trees[index],[shape,heightScale,angle,widthScale,hue]=designs[index]
 const rnd=rng(975731+index*2011)
 const wood=new Batch(objects,'SDF trunk '+index)
 const foliage=new Batch(objects,'Maple '+index)
 const shoots=new Batch(objects,'Ramification '+index)
 const root=V(x,-.025,z),pitch=sin(angle),yaw=cos(angle)
 function transform(v){
    const {x,y,z}=v
    return v.set(x*yaw+z*pitch,y,z*yaw-x*pitch)
 }
 const centre=(u,y,v)=>transform(V(u*widthScale,y*heightScale,v*widthScale)).add(root)
 for(let i=0;i<model.count;i++){
   let p=centre(model.xyz[i*3]/4096,model.xyz[i*3+1]/4096,model.xyz[i*3+2]/4096)
   let n=transform(V(model.normal[i*4]/widthScale,model.normal[i*4+1]/heightScale,model.normal[i*4+2]/widthScale)).normalize()
   const axis=transform(V(model.tangents[i*3],model.tangents[i*3+1],model.tangents[i*3+2])).normalize()
   wood.vertex(p,n,bark[shape],16,abs(axis.x),abs(axis.z),.59+.41*model.ao[i*4+3]/255)
 }
 for(let t=0;t<model.faces.length;t+=3)wood.tri(model.faces[t],model.faces[t+1],model.faces[t+2])
 wood.flush()
 forestStats.maples++;forestStats.branches+=model.tips
 const startAngle=rnd(0,TAU)
 for(let j=0;j<model.tips;j++){
   const offset=7*j,q=model.shoots
   const tip=centre(q[offset],q[offset+1],q[offset+2])
   const dir=transform(V(q[offset+3],q[offset+4],q[offset+5])).normalize()
   const family=hue+rnd(-.8,1.23)+(tip.y-4.6)*.14+.63*sin(tip.z*1.67+tip.x)
   const leaves=rnd(.88,1.11)
   const az=Math.atan2(dir.z,dir.x)
   const vigor=rnd(.68,1.23)*min(widthScale,1.17)
   const radius=rnd(.018,.022)
   const axial=dir.clone().multiplyScalar(.54*vigor)
   const main=tip.clone().add(axial).addScaledVector(Y,.16*vigor)
   const lower=tip.clone().addScaledVector(dir,-.024)
   const middle=tip.clone().lerp(main,.42).addScaledVector(radial(az+1.6),rnd(-.095,.095))
   twig(shoots,lower,middle,radius,.014,twigColor,17,6)
   twig(shoots,middle,main,.014,.008,twigColor,17,5)
   // Laterals grow in a spiral, then bear individually posed fans.
   const extent=rnd(6.2,8.3)
   for(let s=0;s<extent;s++){
     const m=s/extent
     const seed=m<.42?tip.clone().lerp(middle,m/.42):middle.clone().lerp(main,(m-.42)/.58)
     const a=az+s*2.4+startAngle+rnd(-.43,.43)
     const tipDir=radial(a).multiplyScalar(rnd(.4,.74)).addScaledVector(dir,.31).addScaledVector(Y,rnd(-.36,.53))
     const apex=seed.clone().addScaledVector(tipDir,vigor)
     const elbow=seed.clone().lerp(apex,.5).addScaledVector(Y,.103*vigor)
     twig(shoots,seed,elbow,.0105,.0066);twig(shoots,elbow,apex,.0066,.0028)
     const twigHue=family+rnd(-.78,.78)
     const strength=rnd(.74,1.11)
     const leafCount=Math.floor(rnd(9.9,14.5))
     for(let i=0;i<leafCount;i++){
       const t=(i+.62)/leafCount
       const anchor=t<.5?seed.clone().lerp(elbow,t*2):elbow.clone().lerp(apex,(t-.5)*2)
       const theta=a+(i%2?1:-1)*(rnd(.47,1.75)-.32*t)
       const tilt=rnd(-.86,.51)+.08*dir.y-.13*t
       const len=rnd(.098,.19)*leaves*sizeFactor(i,leafCount)
       const c=golds[max(0,min(6,Math.floor(twigHue+rnd(-.84,1.15))))]
       const shade=strength*rnd(.84,1.047)*(.85+.18*t)
       mapleLeaf(foliage,anchor,theta,tilt,rnd(-1.22,1.22),len,c,shade,rnd(.58,1.29),Math.floor(rnd(0,11)))
     }
   }
 }
 shoots.flush();foliage.flush()
}
function sizeFactor(i,n){return .85+.25*sin(PI*(i+1)/(n+1))}
const grassTone=[0x545622,0x758237,0xa18e44,0xb79747,0x979f42,0x677b35,0x67752d,0x414e22,0xc8a850].map(asRGB)
const darkGreen=asRGB(0x344627),curlGreen=asRGB(green)
function distancePath(x,z){return abs(x-.63*z-.54*sin(z*1.26))}
function scatter(batch,x,z,radius,color,r){
  const base=batch.space(6)
  const center=V(x,r.d,z)
  for(let n of [Y,Y.clone().negate(),V(1,0,0),V(0,0,1),V(-1,0,0),V(0,0,-1)]){
    batch.vertex(pos.copy(center).addScaledVector(n,radius),n,color,20,0,0,1)
  }
  for(let i=0;i<4;i++){
    const current=base+2+i,other=base+2+(i+1)%4
    batch.tri(base,current,other);batch.tri(base+1,other,current)
  }
  forestStats.berries++
}
function blade(batch,p,a,h,spread,width,c,kind,ambient,steps=3,arch=.23){
 const i=batch.space(steps*2+1)
 const tangent=radial(a),side=radial(a+PI*.5)
 for(let j=0;j<=steps;j++){
   const t=j/steps,ang=a+sin(13.1*p.x+3.7*p.z)*.54*t
   const u=spread*(.17*t+.83*t*t),y=h*(t+arch*sin(t*PI))
   leafP.copy(p).addScaledVector(tangent,u);leafP.y+=y
   const w=width*(1.-t*t)
   const d=h*(1+arch*PI*cos(PI*t))
   up.copy(tangent).multiplyScalar(-d).addScaledVector(Y,(.17+1.66*t)*spread).normalize()
   side.set(-sin(ang),.19*sin(h*64+t),cos(ang))
   batch.vertex(pos.copy(leafP).addScaledVector(side,-w),up,c,kind,0,t,ambient*(.58+.42*t))
   if(j!==steps)batch.vertex(pos.copy(leafP).addScaledVector(side,w),up,c,kind,1,t,ambient*(.58+.42*t))
   if(j){
     const m=i+(j-1)*2
     batch.tri(m,m+1,m+2)
     if(j!==steps)batch.tri(m+1,m+3,m+2)
   }
 }
 forestStats.blades++
}
function fern(batch,x,z,len,a,c,r){
 const base=V(x,.014,z),dir=radial(a),side=radial(a+.5*PI)
 const reach=r(.57,.96)*len, height=r(.16,.67)*len
 const at=t=>base.clone().addScaledVector(dir,t*reach).addScaledVector(Y,(height*t+len*.43*sin(t*2.82)))
 let last=base
 for(let j=1;j<=5;j++){
   const p=at(j/5);twig(batch,last,p,.0062-j*.00074,.0055-j*.00074,darkGreen,18,3);last=p
 }
 for(let j=1;j<13;j++)for(let sign of [-1,1]){
   const t=.104+j*.066+sign*.007
   const p=at(t)
   const dl=len*(.014+.155*Math.pow(sin(t*3.12),.81))
   const end=side.clone().multiplyScalar(sign*dl).addScaledVector(dir,dl*(.29+.46*t)).addScaledVector(Y,dl*(.48-t*.6))
   const k=batch.space(6),width=.11*dl
   const tangent=side.clone().multiplyScalar(-.39*sign).add(dir).normalize()
   const n=up.set(-.47*dir.x*cos(t*3),1,-.47*dir.z*cos(t*3)).addScaledVector(side,sign*.32).normalize()
   const brightness=r(.87,1.09)*(.83+.23*t)
   batch.vertex(p,n,c,18,.5,0,brightness)
   for(let u of [.32,.65])for(let v of [-1,1]){
     let h=width*v*(u>.5?.81:1.1)
     batch.vertex(pos.copy(p).addScaledVector(end,u).addScaledVector(tangent,h).addScaledVector(Y,dl*.11),n,c,18,.5+.5*v,u,brightness)
   }
   batch.vertex(pos.copy(p).add(end),n,c,18,.5,1,brightness)
   batch.tri(k,k+1,k+2);batch.quad(k+1,k+2,k+4,k+3);batch.tri(k+3,k+4,k+5)
 }
 forestStats.fronds++
}
function ground(objects){
 const rnd=rng(119073)
 const pick=palette=>palette[Math.floor(rnd(0,palette.length))]
 const herbs=new Batch(objects,'Meadow')
 const bushes=new Batch(objects,'Ferns and reeds')
 const litter=new Batch(objects,'Windfall')
 for(let i=0;i<6120;i++){
   const r=10.61*sqrt(rnd()),a=rnd(0,TAU),x=r*cos(a),z=r*sin(a)
   const path=distancePath(x,z),l=clamp((path-rnd(.69,.98))*1.97)
   if(l<.02||hypot(x+2.7,z+5.1)<.9)continue
   const trunk=min(...trees.map(([tx,tz])=>hypot(tx-x,tz-z)))
   if(trunk<.45)continue
   const field=.51+.21*cos(2.1*x+.29*z)*sin(2.21*z-x)+.15*sin(3.43*z+.6*x)+.12*sin(x*1.73)
   const factor=(.27+.85*l)*(.42+field*1.02)*clamp(trunk*1.04-.22)
   const high=rnd(.134,.417)*factor
   const species=rnd()
   let c=grassTone[Math.floor(min(8.,field*6+rnd(0,2.8)))]
   if(species<.34)c=pick(grassTone)
   const count=rnd(4,11)
   for(let j=0;j<count;j++){
     const d=rnd(0,TAU),m=high*rnd(.54,1.13)
     blade(herbs,V(x+.067*cos(d),-.008,z+.067*sin(d)),d,m,m*rnd(.14,1.39),rnd(.005,.0165),c,9,rnd(.79,1.14),5,rnd(.07,.42))
   }
   if(species>.938&&factor>.7){
     const p=V(x,.0,z),a=rnd(0,TAU),l=high*1.57
     const head=V(x+l*.36*cos(a),l,z+l*.36*sin(a))
     twig(herbs,p,head,.0035,.0015,c,18,3)
     const color=asRGB(rnd()<.6?0xeec671:0xf1d09d)
     for(let j=0;j<9;j++){
       const t=j/8
       const pivot=head.clone().addScaledVector(Y,l*t*.194)
       const theta=a+j*2.413
       blade(herbs,pivot,theta,.058*(1-t*.45),.047*(1-t*.72),.0063,color,18,1.,2,.083)
     }
   }
 }
 for(let i=0;i<176;i++){
   const r=10.35*sqrt(rnd()),a=rnd(0,TAU)
   const x=r*cos(a),z=r*sin(a)
   if(distancePath(x,z)<1.22||hypot(x+2.7,z+5.1)<1.13)continue
   const reach=rnd(.33,.994),count=rnd(6,11)
   const c=pick([asRGB(0x779041),asRGB(0x87a043),asRGB(0x9b8527),asRGB(0x507533),asRGB(0x597428)])
   if(i%2===0){
     for(let j=0;j<count;j++)fern(bushes,x,z,reach*rnd(.6,1.07),j*2.41+a,c,rnd)
   }else{
     for(let j=0;j<12;j++)blade(bushes,V(x,0,z),j*2.41+a,reach*rnd(.28,.72),reach*rnd(.26,.68),rnd(.023,.062),c,18,rnd(.78,1.02),6,rnd(.19,.54))
     if(i%3===0){
       const head=V(x+.097,.69*reach,z-.16)
       twig(bushes,V(x,.0,z),head,.012,.004,darkGreen,18,5)
       for(let j=0;j<11;j++){
         const p=head.clone().addScaledVector(radial(j*2.397),rnd(.014,.071));p.y+=rnd(-.04,.061)
         twig(bushes,head,p,.0037,.0028,curlGreen,18,3)
         scatter(bushes,p.x,p.z,rnd(.018,.029),asRGB(j%2?0xd13911:0xf85317),{d:p.y})
       }
     }
   }
 }
 for(let j=0;j<3450;j++){
   const r=sqrt(rnd())*10.58,d=rnd(0,TAU),x=r*cos(d),z=r*sin(d),path=distancePath(x,z)
   if(hypot(x+2.7,z+5.1)<.67||path<.49&&rnd()<.63)continue
   const height=path<.92?rnd(.0475,.053):rnd(.01,.038)
   mapleLeaf(litter,V(x,height,z),rnd(0,TAU),rnd(-.022,.076),rnd(-.14,.142),rnd(.064,.161),pick(fall),rnd(.78,1.15),.25,j%11,19)
 }
 herbs.flush();bushes.flush();litter.flush()
}
export function buildForest(sources){
 for(let key of Object.keys(forestStats))forestStats[key]=0
 const library=sources.map(decode)
 const objects=[]
 for(let i=0;i<trees.length;i++)tree(objects,library[designs[i][0]],i)
 ground(objects)
 return objects
}
// Scattered detached leaves follow a looping drag-limited descent. Analytic
// motion keeps the recorded path deterministic at a given simulation time.
export function windfall(){
 const objects=[],mesh=new Batch(objects,'Falling maple leaves')
 const rand=rng(13571)
 const tracks=[]
 for(const [tx,tz] of trees){
   for(let i=0;i<17;i++){
     const r=rand(.83,2.32),a=rand(0,TAU)
     const x=tx+cos(a)*r,z=tz+sin(a)*r
     const base=mesh.count
     mapleLeaf(mesh,V(0,0,0),a,0,.04,rand(.069,.142),golds[Math.floor(rand(0,6.98))],rand(.87,1.14),rand(.46,1.1),i%11,6)
     tracks.push({x,z,top:rand(4.6,6.35),phase:rand(0,1),rate:rand(.052,.108),a,base,end:mesh.count})
   }
 }
 mesh.flush()
 const g=objects[0],P=g.attributes.position,N=g.attributes.normal
 const srcP=P.array.slice(),srcN=N.array.slice()
 const mat=new T.Matrix3(),m=new T.Matrix4(),ang=new T.Euler()
 const tmp=V()
 g.name='Falling maple leaves';g.userData.falling=true
 g.userData.flow=t=>{
   for(let p of tracks){
     const u=(p.phase+t*p.rate)%1
     const t1=u*9.78+p.a
     const spin=sin(t1*3.9)*.49+cos(2.56*t1)*.26
     const dx=p.x+.78*u+.28*cos(t1*1.96)+.054*sin(t1*5.)
     const dz=p.z+.19*sin(t1*2.22)+.1*cos(t1*1.57)+.31*u
     const dy=(1-u)*p.top+.062*sin(t1*3.9)
     const size=clamp(min(u*16,(1-u)*12))
     ang.set(t1*1.85+spin,1.32*t1,spin*1.6,'YXZ')
     mat.setFromMatrix4(m.makeRotationFromEuler(ang))
     for(let i=p.base;i<p.end;i++){
       tmp.fromArray(srcP,i*3).applyMatrix3(mat).multiplyScalar(size)
       P.setXYZ(i,tmp.x+dx,tmp.y+dy,tmp.z+dz)
       tmp.fromArray(srcN,i*3).applyMatrix3(mat).toArray(N.array,i*3)
     }
   }
   P.needsUpdate=N.needsUpdate=true
 }
 g.userData.flow(0)
 return g
}