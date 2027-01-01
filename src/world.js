import * as T from 'three'
import {edge,forestLamps} from './space.js'
const circle=Math.PI*2,pi=Math.PI,half=pi/2
const {sin,cos}=Math
const V=(...args)=>new T.Vector3(...args)
const Y=V(0,1,0),axis=V(),normal=V()
const brass=0xe3ab56,dull=0xa47339,oak=0xad6235,wood=0x874529,walnut=0x542c21,cream=0xffe0a5,iron=0x203032,navy=0x204447,teal=0x397b77,chalk=0xe8c780,glass=0xb5f8fc
const solid=0,grain=1,gold=2,emit=3,rug=4,atlas=5,stone=7,plaster=8
const leather=11,paper=12,lens=13,glaze=14,plantLeaf=15
// Rounded edges use real face loops. Dimensions and normals are corrected
// before the common object transform, independently for every cuboid.
const bevelG=new T.BoxGeometry(1,1,1,3,3,3)
const boxG=new T.BoxGeometry(),ballG=new T.SphereGeometry(1,20,12),quad=new T.PlaneGeometry(),simple=new T.DodecahedronGeometry(1,0)
const geomCache=new Map()
function geometry(key,f){
 if(!geomCache.has(key))geomCache.set(key,f())
 return geomCache.get(key)
}
function hash(n){return (Math.sin(n*137.213+17.92)*39829.1321%1+1)%1}
export function makeWorld(){
 let seed=41
 function rand(a=0,b=1){return a+(b-a)*hash(++seed)}
 const pick=t=>t[Math.floor(rand(0,t.length))]
 const pieces=[]
 let positions=[],normals=[],uvs=[],indices=[],data=[],cuts=[],zone=[-99,99,0]
 function flush(){
   if(!positions.length)return
   let g=new T.BufferGeometry()
   const add=(id,a,n)=>g.setAttribute(id,new T.Float32BufferAttribute(a,n))
   add('position',positions,3);add('normal',normals,3);add('uv',uvs,2);add('paint',data,4);add('span',cuts,3);g.setIndex(indices)
   pieces.push(g)
   positions=[];normals=[];uvs=[];data=[];indices=[];cuts=[]
 }
 function layer(id){
   flush()
   zone=([[-100,100,0],[-5.65,-edge,1],[-edge,edge,1],[edge,5.65,1]])[id]||[id.w-1.43,id.w+1.43,0]
 }
 // Primitives are combined per field interval to keep draw calls low.
 const m=new T.Matrix4(),nm=new T.Matrix3(),rot=new T.Quaternion(),e=new T.Euler()
 const a=V(),b=V(),v=V()
 const stack=[new T.Matrix4()]
 function group(x,y,z,ry,fn,rx=0,rz=0){
   const mat=new T.Matrix4().makeRotationFromEuler(new T.Euler(rx,ry,rz,'YXZ')).setPosition(x,y,z)
   stack.push(stack.at(-1).clone().multiply(mat));fn();stack.pop()
 }
 function put(g,x,y,z,w,h,d,color,kind=0,rx=0,ry=0,rz=0){
   const edge=g===boxG&&Math.min(w,h,d)>.015?Math.min(.012,.125*Math.min(w,h,d)):0
   if(edge)g=bevelG
   const p=g.attributes.position,n=g.attributes.normal,u=g.attributes.uv
   if(rx?.isQuaternion)rot.copy(rx)
   else rot.setFromEuler(e.set(rx,ry,rz,'YXZ'))
   m.compose(a.set(x,y,z),rot,b.set(w,h,d)).premultiply(stack.at(-1))
   nm.getNormalMatrix(m)
   const offset=positions.length/3
   const cr=(color>>16&255)/255,cg=(color>>8&255)/255,cb=(color&255)/255,tx=rand(),ty=rand()
   if(g.index){for(let j=0;j<g.index.count;j++)indices.push(offset+g.index.array[j])}
   for(let j=0;j<p.count;j++){
     if(!g.index)indices.push(j+offset)
     v.fromBufferAttribute(p,j)
     normal.fromBufferAttribute(n,j)
     let s=u.getX(j),t=u.getY(j)
     if(edge){
       const core=(a,d)=>Math.sign(a)*(.5-edge/d)
       const bevel=a=>Math.abs(a)>.49?Math.sign(a):0
       const nx=bevel(v.x),ny=bevel(v.y),nz=bevel(v.z)
       const t1=edge/Math.hypot(nx,ny,nz)
       v.set(core(v.x,w)+t1*nx/w,core(v.y,h)+t1*ny/h,core(v.z,d)+t1*nz/d)
       s=.5+(Math.abs(normal.x)>.5?-normal.x*v.z:(normal.z===-1?-v.x:v.x))
       t=.5+(Math.abs(normal.y)>.5?-normal.y*v.z:v.y)
     }
     if(kind===grain){
       if(g===boxG||edge){
         const horiz=Math.abs(normal.x)>.5?d:w,vert=Math.abs(normal.y)>.5?d:h
         s*=horiz*.39;t*=vert*.53
         if(horiz<vert)[s,t]=[t,s]
       }else {s*=2;t*=Math.max(.34,h*.65);[s,t]=[t,s]}
       s+=tx;t+=ty
     }
     if(edge)normal.set(Math.abs(p.getX(j))>.49?Math.sign(v.x)*w:0,Math.abs(p.getY(j))>.49?Math.sign(v.y)*h:0,Math.abs(p.getZ(j))>.49?Math.sign(v.z)*d:0)
     v.applyMatrix4(m);normal.applyNormalMatrix(nm)
     positions.push(v.x,v.y,v.z);normals.push(normal.x,normal.y,normal.z);uvs.push(s,t)
     data.push(cr,cg,cb,kind);cuts.push(zone[0],zone[1],zone[2])
   }
   if(positions.length>220000)flush()
 }
 function box(x,y,z,w,h,d,c,k=grain,...r){put(boxG,x,y,z,w,h,d,c,k,...r)}
 function ball(x,y,z,w,h,d,c,k=0,...r){put(ballG,x,y,z,w,h,d,c,k,...r)}
 function rod(a,b,r,c,k=gold,r2=r,seg=12){
   axis.set(b[0]-a[0],b[1]-a[1],b[2]-a[2]);const H=axis.length()
   const g=geometry('c'+seg+'_'+(r2/r).toFixed(3),()=>new T.CylinderGeometry(r2/r,1,1,seg))
   put(g,(a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2,r,H,r,c,k,rot.setFromUnitVectors(Y,axis.normalize()))
 }
 function cyl(x,y,z,r,h,c,k=gold,r2=r,seg=36){rod([x,y-h/2,z],[x,y+h/2,z],r,c,k,r2,seg)}
 function ring(x,y,z,r,t,c,k=gold,rx=0,ry=0,rz=0,seg=72){
   const g=geometry('r'+seg+'_'+(t/r).toFixed(5),()=>new T.TorusGeometry(1,t/r,7,seg))
   put(g,x,y,z,r,r,r,c,k,rx,ry,rz)
 }
 function lamp(x,y,z,scale=1){
   const l=scale
   cyl(x,y+.025*l,z,.18*l,.05*l,iron,gold,.16*l)
   cyl(x,y+.066*l,z,.16*l,.045*l,brass,gold,.093*l)
   cyl(x,y+.34*l,z,.026*l,.56*l,brass)
   ball(x,y+.14*l,z,.077*l,.12*l,.077*l,dull,gold)
   cyl(x,y+.6*l,z,.115*l,.084*l,iron)
   ball(x,y+.698*l,z,.214*l,.20*l,.214*l,0xffd592,emit)
   cyl(x,y+.826*l,z,.228*l,.14*l,0x155451,glaze,.14*l)
   for(let h of [.756,.89])ring(x,y+h*l,z,(h>.8?.14:.228)*l,.01*l,brass,gold,half)
   ball(x,y+.912*l,z,.031*l,.05*l,.031*l,brass,gold)
 }
 function books(x,y,z,num,standing){
   for(let j=0;j<num;j++){
     const t=rand(.039,.095),l=rand(.21,.31),h=rand(.29,.405)
     const c=pick([0xcc9054,0x923021,0x203d43,0x415e59,0x45262c,0x47301e,0x775031,0x947343,0x653029])
     if(standing){
       box(x+t/2,y+h/2,z,t*.98,h,l,c,leather)
       for(let v of [.12,.68,.91])box(x+t/2,y+h*v,z+l/2,t*.9,.008,.006,brass,gold)
       x+=t
     }else{
       group(x,y+t*.5,z,rand(-.2,.2),()=>{
         box(0,0,0,h,t,l,c,leather)
         box(.006,0,.006,h-.012,t*.75,l,0xd5b078,paper)
       })
       y+=t
     }
   }
 }
 function cabinet(x,y,z,l,h,n,ry){
  group(x,y,z,ry,()=>{
   box(0,h/2,-.22,l,h,.056,walnut)
   for(let a of [-1,1])box(a*(l/2-.043),h/2,0,.08,h,.53,wood)
   for(let i=0;i<=n;i++){
    const yf=h*i/n
    box(0,yf,0,l+.05,.064,.53,wood)
    box(0,yf,.267,l+.06,.016,.012,dull,gold)
    if(i<n){
     books(-l/2+.12,yf+.04,.08,Math.floor(rand(.42,.7)*l/.08),true)
     if(i%2===0)books(l/2-.38,yf+.04,.04,4,false)
     else{ball(l/2-.37,yf+.205,.07,.14,.16,.14,pick([teal,0x75372a]),glaze);cyl(l/2-.37,yf+.37,.07,.08,.1,dull)}
    }
   }
   box(0,h+.06,0,l+.13,.08,.61,oak)
  })
 }
 const leafG=new T.PlaneGeometry(1,1,6,13)
 for(let i=0;i<leafG.attributes.position.count;i++){
   const u=leafG.attributes.uv.getX(i)*2-1,t=leafG.attributes.uv.getY(i)
   const swell=Math.pow(Math.max(0,Math.sin(t*Math.PI)),.79)
   leafG.attributes.position.setXYZ(i,t*2,.42*Math.sin(t*3.54)+.159*Math.abs(u)*swell-.14*t,u*swell*(.52-t*.19))
 }
 leafG.computeVertexNormals()
 function plant(x,y,z,s){
   cyl(x,y+.17*s,z,.15*s,.32*s,0x8f472e,glaze,.22*s)
   cyl(x,y+.32*s,z,.233*s,.05*s,0xb0693b,stone)
   cyl(x,y+.352*s,z,.211*s,.015*s,0x341906,stone)
   for(let j=0;j<21;j++){
     const an=rand(0,circle),h=rand(.32,.95)*s,rr=rand(.12,.38)*s
     group(x,y+.32*s,z,an,()=>{
      rod([0,0,0],[rr,h,0],.007*s,0x34533e,solid)
      for(let q of [1,.69]){
       const d=.21*s*q
       put(leafG,rr*q,h*q,0,d,d,d,pick([0x668442,0x2f6335,0x97ad42,0x536d2a,0x2a7a45]),plantLeaf,rand(-.62,.62),rand(-1,1),rand(-.36,.73))
      }
     })
   }
 }
 function telescope(){
   group(2.73,.014,-1.07,-.92,()=>{
     for(let i=0;i<3;i++){
       const a=circle*i/3
       group(0,0,0,a,()=>{
         for(let f of [-.047,.047])rod([f,.045,.644],[f,1.42,.107],.046,oak,grain,.041,8)
         rod([0,.04,.644],[0,.635,.412],.042,brass,gold,.036)
         for(let y of [.11,.57,1.29])box(0,y,.658-.39*y,.19,.084,.106,brass,gold,-.375)
         rod([0,.6,0],[0,.41,.495],.016,brass)
       })
     }
     for(let [y,r,h,c] of [[.45,.021,.41,dull],[1.42,.233,.145,iron],[1.48,.251,.028,brass],[1.554,.094,.12,dull],[1.63,.13,.065,brass]])cyl(0,y,0,r,h,c)
     group(0,1.77,0,0,()=>{
       rod([-.29,0,0],[.29,0,0],.133,brass)
       for(let x of [-.285,.285])rod([x,0,0],[x*1.16,0,0],.077,iron)
       const pipe=(z,l,r,c,r2=r)=>rod([0,0,z],[0,0,z+l],r,c,gold,r2,48)
       pipe(-1.04,1.615,.185,0xd59b42,.127)
       pipe(.564,.315,.085,brass,.052);pipe(.845,.12,.069,iron)
       pipe(-1.138,.104,.221,iron)
       rod([0,0,-1.15],[0,0,-1.122],.189,0x134257,lens,.189,48)
       rod([0,0,.966],[0,0,.977],.053,0x184963,lens,.053,36)
       ball(0,0,.976,.047,.047,.008,0x164061,lens)
       for(const [z,r] of [[.564,.137],[.623,.091],[.85,.08],[.969,.063],[-1.148,.207],[-.936,.209]])ring(0,0,z,r,.007,brass,gold)
       for(let i=0;i<36;i++){
         const a=i*circle/36
         const x=Math.cos(a),y=Math.sin(a)
         rod([x*.078,y*.078,.855],[x*.078,y*.078,.947],.004,0x785538,gold,.004,5)
         rod([x*.19,y*.19,-.693],[x*.19,y*.19,-.693+(i%6?.02:.066)],.003,0x38291e,gold,.003,5)
       }
       for(let x of [-1,1]){
         rod([0,-.074,.56],[x*.153,-.074,.56],.018,brass,gold)
         rod([x*.125,-.074,.56],[x*.166,-.074,.56],.051,dull,gold,.05,28)
         ring(x*.166,-.074,.56,.04,.006,brass,gold,0,half)
         ring(.323*x,0,0,.067,.009,brass,gold,0,half)
       }
       for(let a of [-1.116,-.957,-.77,-.243,-.13,.3,.5,.57,.65,.92])pipe(a,.036,a< -1?.227:a<.59?.165-a*.04:.081,a<-.2?brass:iron)
       rod([0,.233,-.36],[0,.233,.22],.04,iron)
       for(let z of [-.26,.16])cyl(0,.18,z,.023,.148,brass)
     },.315)
   })
 }
 function study(){
   group(-3.34,0,-1.68,.15,()=>{
     for(let x of [-1.035,1.035])for(let z of [-.44,.44]){
       cyl(x,.41,z,.048,.824,wood,grain,.081,12)
       for(let y of [.069,.64])cyl(x,y,z,.085,.071,brass)
     }
     box(0,.748,0,2.41,.198,1.02,walnut)
     for(let x of [-.79,0,.79]){
      box(x,.744,.516,.745,.151,.065,oak)
      ball(x,.746,.563,.04,.028,.037,brass,gold)
     }
     box(0,.854,0,2.63,.098,1.21,oak)
     box(0,.899,.04,1.3,.021,.895,0x235054,leather)
     put(quad,.043,.915,.08,.695,.695,1,0xf8eac4,atlas,-half,-.16)
     for(let v of [-1,1]){
       box(.0,.911,.04+v*.419,1.24,.002,.003,brass,gold)
       box(v*.614,.911,.04,.003,.002,.848,brass,gold)
     }
     group(.415,.924,.302,.32,()=>{
       cyl(0,0,0,.116,.025,brass,gold,.116,52)
       cyl(0,.015,0,.1,.009,navy,solid,undefined,48)
       ring(0,.023,0,.104,.008,brass,gold,half)
       for(let j=0;j<24;j++)group(0,.021,0,j*circle/24,()=>box(0,.001,.083,.003,.002,j%3?.008:.021,cream,gold))
       box(0,.026,.037,.012,.004,.088,0xb9371d,solid)
       box(0,.026,-.037,.012,.004,.088,cream,gold)
       cyl(0,.031,0,.014,.008,brass,gold)
     })
     rod([-.33,.932,.34],[.04,.932,.426],.013,iron,gold)
     rod([.04,.932,.426],[.109,.932,.441],.014,brass,gold,.003)
     lamp(.87,.906,.09,1.13)
     books(-.91,.907,.24,4,false);books(-1.24,.907,-.32,7,true)
     cyl(-.525,.996,.316,.093,.165,teal,glaze,.082)
     for(let j=0;j<8;j++)rod([-.53,.99,.32],[-.53+rand(-.11,.11),rand(1.18,1.38),.32+rand(-.1,.1)],.009,rand()<.5?brass:walnut,grain)
     for(let j=0;j<3;j++)rod([-.49,.95+j*.023,-.33+j*.026],[.3,.95+j*.023,-.33+j*.026],.04,cream,plaster)
   })
   plant(-4.69,.04,-3.6,1.81);plant(4.6,.02,1.8,1.29)
   plant(-1.46,.024,-3.91,.93)
   cabinet(5.019,.08,-2.688,2.72,2.63,5,-half)
   cabinet(-5.015,.08,2.73,2.73,2.64,5,half)
   cabinet(1.965,.08,3.968,3.1,1.017,2,pi)
   cabinet(-2.81,.08,3.96,2.54,1.017,2,pi)
   lamp(2.86,1.21,3.888,1.17);plant(-2.2,1.2,3.91,1.07)
   telescope()
 }

 function hanging(x,z,h,r){
   cyl(x,(h+5.55)/2,z,.014,5.55-h,dull)
   ball(x,h,z,r,r,r,0xffd595,emit)
   for(let s of [-1,1]){
     cyl(x,h+s*r*.866,z,r*.53,.067,brass)
     cyl(x,h+s*r*1.05,z,r*.23,.092,iron)
   }
   for(let a of [0,.79,1.57,2.36])ring(x,h,z,r+.003,.009,dull,gold,0,a)
   ring(x,h,z,r*1.26,.013,brass,gold,half)
 }
 function interior(){
   // Non-structural decor occupies a shorter W interval than the shell.
   for(let s of [-1,1]){
     hanging(3.03*s,-2.39,3.376,.243)
     hanging(3.68*s,2.95,3.03,.212)
     hanging(4.236*s,-2.79,3.664,.123)
   }
   box(0,.024,-.592,4.492,.016,4.618,0x4a1610,plaster)
   put(quad,0,.034,-.592,4.478,4.608,1,0xffffff,rug,-half)
   for(let s of [-1,1])for(let j=0;j<142;j++)box(-2.212+j*.031,.028,s*2.336-.592,.023,.007,rand(.052,.106),cream,plaster)
   study()
 }
 function grove(){
   cyl(0,-.058,0,10.765,.121,0x655329,21,10.765,96)
   for(let i=0;i<540;i++){
     const a=rand(0,circle),r=Math.sqrt(rand())*10.32
     const x=cos(a)*r,z=sin(a)*r
     if(Math.abs(x-.63*z-.54*sin(z*1.26))<1.08||Math.hypot(x+2.7,z+5.1)<1.1)continue
     const l=.041+.37*rand()**5
     put(simple,x,-.018,z,l,l*.56,l*.8,pick([0x757355,0x6d6555,0x7c735b,0x7a745f]),stone,rand(-.2,.23),a,rand(-.23,.26))
   }
   for(let j=0;j<26;j++){
    const z=j*.627-7.94
    cyl(z*.63+.54*sin(z*1.26),.016,z,rand(.53,.91),.046,0xa6926c,stone,.56,8)
   }
   for(let [x,z] of forestLamps){
     cyl(x,.435,z,.135,.89,0x4f4230,stone,.094,8)
     cyl(x,.104,z,.225,.21,0x504638,stone,.167,8)
     cyl(x,.936,z,.215,.087,iron,gold,.206,8)
     cyl(x,.98,z,.215,.031,brass,gold,.202,8)
     cyl(x,1.175,z,.134,.351,0xffbc5e,emit,.134,8)
     cyl(x,1.456,z,.291,.219,iron,gold,.041,8)
     for(let y of [1.04,1.175,1.31])ring(x,y,z,.137,.006,dull,gold,half,0,0,8)
     for(let j=0;j<4;j++)cyl(x+.141*cos(half*j),1.175,z+.141*sin(half*j),.012,.377,dull,gold,.013,6)
     cyl(x,1.333,z,.235,.034,brass,gold,.247,8)
     ball(x,1.587,z,.037,.066,.037,brass,gold)
   }
 }
 function night(){
   flush();zone=[2.14,99,0]
   for(let i=0;i<323;i++){
     const r=rand(1.2,16.5),a=rand(-pi,pi),s=rand(.019,.242)
     if(sin(a)<-.7&&cos(a)>-.18&&cos(a)<.58)continue
     put(simple,r*cos(a),rand(4.6,15),r*sin(a),s,s*rand(.46,1.56),s,rand()<.044?glass:0x396074,rand()<.05?emit:stone,a,r,a)
   }
   flush();zone=[edge,100,1]
   for(let r of [1.46,1.61,2.833,5.29,5.55,6.95,7.32,9.46,10.1])ring(0,.013,0,r,.018,0x7bdbec,r===5.55||r===7.32?emit:gold,half,0,0,128)
   for(let j=0;j<48;j++)group(0,.011,0,j*circle/48,()=>{
     box(0,0,6.123,j%3===0?.046:.02,.014,j%3===0?1.51:.39,brass,gold)
   })
 }
 layer(0)
 cyl(0,-.42,0,10.81,.834,0x48545a,stone,10.81,128)
 for(let r of [10.69,10.41])ring(0,.009,0,r,.039,brass,gold,half,0,0,160)
 for(let j=0;j<40;j++){
   const a=circle*j/40
   cyl(10.584*cos(a),.106,10.584*sin(a),.147,.224,dull,gold,.11,12)
   ball(10.584*cos(a),.241,10.584*sin(a),.082,.089,.082,cream,emit)
 }
 flush();zone=[-1.06,1.06,1.42];interior()
 layer(1);grove()
 layer(3);night()
 
 flush()
 return pieces
}