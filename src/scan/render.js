import * as T from 'three'
import {scan,targets,internalPose} from './space.js'
import {createSheets,sections} from './sheets.js'
const V=(...p)=>new T.Vector3(...p)
const v2=()=>new T.Vector2()
const glsl=`
uniform mat4 basis4;
uniform vec3 center;
uniform float wall;
uniform float isTree;
uniform vec3 marker;
uniform vec2 resolution;
uniform float guide;
uniform float highlight;
varying vec3 P;
varying float W;
varying vec4 color;
`
const vert=glsl+`
attribute vec4 paint;
attribute float cutW;
void main(){
  W=cutW;color=paint;
  P=(vec4(position,cutW)*basis4).xyz-center;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(P,1.);
}
`
const frag=glsl+`
uniform sampler2D detail;
uniform sampler2D grain;
uniform sampler2D bark;
float sat(float x){return clamp(x,0.,1.);}
float sq(float a){return a*a;}
float shine(float v,float p){return pow(sat(v),p);}
vec3 response(vec3 r,float metal){
  float y=r.y;
  vec3 s=vec3(.038,.046,.073);
  s+=vec3(.50,.73,.91)*smoothstep(.08,.7,y);
  s+=vec3(.77,.32,.089)*(1.-smoothstep(-.97,-.41,y));
  s+=vec3(1.36,.67,.23)*exp(-sq((y+.08)*12.));
  s+=vec3(2.3,1.21,.66)*shine(dot(r,normalize(vec3(-.9,.68,.73))),32.);
  s+=vec3(.88,1.29,1.74)*shine(dot(r,normalize(vec3(.79,.42,-.56))),24.);
  return s;
}
void main(){
  float m=color.a;
  vec3 norm=cross(dFdx(P),dFdy(P));
  vec3 N=normalize(norm+vec3(1e-12)),V=normalize(cameraPosition-P);
  if(dot(N,V)<0.)N=-N;
  float edge=pow(1.-sat(dot(N,V)),3.);
  vec3 key=normalize(vec3(-.54,.77,.89));
  vec3 rim=normalize(vec3(.53,.68,-.67));
  float d1=sat(dot(key,N)),d2=sat(dot(rim,N));
  vec3 diffuse=vec3(.12,.18,.25)+vec3(.98,.807,.628)*d1+vec3(.18,.56,.87)*d2;
  vec2 uv=(P.xz+vec2(.38,.57)*P.y)*.36;
  vec3 noise=texture2D(detail,uv).rgb;
  vec3 base=pow(max(color.rgb,.0),vec3(2.0));
  float metal=0.;
  if(abs(m-8.)<.1){
    base=mix(vec3(.008,.097,.112),vec3(.017,.206,.207),noise.r);
  }else if(abs(m-1.)<.1||abs(m-10.)<.1){
    vec3 oak=texture2D(grain,uv*vec2(.54,1.23)).rgb;
    base=mix(base*.73,vec3(.42,.165,.042),.28)*(.56+.84*oak.r);
  }else if(abs(m-16.)<.1||abs(m-17.)<.1){
    vec3 surface=texture2D(bark,uv*1.47).rgb;
    base=mix(vec3(.112,.029,.007),vec3(.93,.38,.08),surface.r)*(.88+.54*surface.g);
  }else if(abs(m-2.)<.1){
    metal=1.;base*=vec3(1.08,1.13,1.21);
  }
  float cool=smoothstep(-2.4,2.3,W);
  vec3 band=mix(vec3(1.04,.474,.129),vec3(.087,.734,.94),cool);
  vec3 spec=response(reflect(-V,N),metal);
  vec3 lighting=(.815+.35*noise.g)*(base*diffuse+spec*mix(vec3(.041),base*1.12,metal));
  lighting+=mix(vec3(.052,.061,.077),vec3(.52,.34,.112),metal)*edge;
  lighting+=edge*band*.26;
  if(abs(m-6.)<.1){lighting=base*(.67+.77*d1+.56*d2)+vec3(.072,.011,.0);}
  if(abs(m-3.)<.1)lighting=base*3.;
  float line=abs(fract(W*2.+.5)-.5);
  float fw=max(.003,fwidth(W)*2.);
  float minor=1.-smoothstep(.0,max(.014,fw),line);
  float stepEdge=abs(W-marker.y);
  float v=min(abs(W-marker.x),min(stepEdge,abs(W-marker.z)));
  float major=1.-smoothstep(.005,.012+fwidth(W),v);
  vec3 code=W<-.83?vec3(1.,.37,.025):W>.83?vec3(.075,.75,1.):vec3(1.,.81,.46);
  lighting+=guide*(band*minor*.087+code*major*1.36);
  if(abs(m-26.)<.01){lighting=base*vec3(1.,.9,.73)*(.74+.28*noise.g);}
  if(isTree>.5){
     float b=1.-smoothstep(.006,.014+fwidth(W),abs(W+3.8));
     lighting+=vec3(1.,.586,.086)*b*2.2*highlight;
  }
  gl_FragColor=vec4(lighting,1.);
}
`
const passVert=`varying vec2 U;void main(){U=uv;gl_Position=vec4(position.xy,0.,1.);}`
const composite=`
varying vec2 U;
uniform sampler2D base,depth;
uniform vec2 resolution;
uniform float zoom,ortho,gridOn;
uniform mat4 world;
uniform vec3 anchor;
uniform mat4 projInv;
uniform mat4 projection;
uniform vec3 cam;
uniform float ceiling;
uniform float cone;
uniform float dim;
float hash(vec2 x){return fract(52.982*fract(dot(x,vec2(.06711056,.00583715))));}
vec3 tonemap(vec3 c){c=max(vec3(0.),c);return clamp((c*(2.51*c+.03))/(c*(2.43*c+.59)+.14),0.,1.);}
vec3 positionAt(vec2 uv,float d){
  vec4 pt=projInv*vec4(uv*2.-1.,d*2.-1.,1.);
  return pt.xyz/pt.w;
}
float lattice(vec2 pos,float f){
  vec2 derivative=max(vec2(.00001),fwidth(pos*f));
  vec2 k=abs(fract(pos*f-.5)-.5)/derivative;
  return max(0.,1.-min(k.x,k.y))*(1.-smoothstep(.09,.52,max(derivative.x,derivative.y)));
}
vec3 environment(vec2 uv){
  vec2 p=uv-.5;
  p.x*=resolution.x/resolution.y;
  vec3 dir=normalize(mat3(world)*positionAt(uv,1.));
  vec3 c=mix(vec3(.0012,.0039,.0075),vec3(.011,.04,.052),exp(-dot(p,p)*3.8));
  c+=vec3(.01,.035,.064)*exp(-dot(p-vec2(.24,.2),p-vec2(.24,.2))*7.);
  c+=vec3(.061,.020,.003)*exp(-dot(p+vec2(.33,.17),p+vec2(.33,.17))*6.);
  vec2 dust=vec2(atan(dir.x,-dir.z),asin(dir.y))*362.;
  float h=hash(floor(dust));
  float s=step(.989,h)*(1.-smoothstep(.0,.37,length(fract(dust)-.5)));
  c+=s*vec3(.086,.121,.137)*(.2+.71*hash(floor(dust)+2.));
  float floorY=ceiling;
  float t=(floorY-cam.y)/min(-.001,dir.y);
  vec3 g=cam+t*dir;
  float grid=lattice(g.xz,1.)+.73*lattice(g.xz,.2);
  float edge=length(g.xz);
  float rings=1.-smoothstep(.0,max(.005,fwidth(edge)),min(abs(edge-6.44),abs(edge-6.6)));
  if(dir.y<-.001&&t>0.){
    c+=gridOn*(grid*vec3(.011,.039,.036)+rings*vec3(.079,.052,.019))*exp(-.0091*edge*edge);
  }
  return c;
}
void main(){
  float z=texture2D(depth,U).x;
  float rnd=hash(gl_FragCoord.xy);
  vec3 p=positionAt(U,z);
  vec3 n=normalize(cross(dFdx(p),dFdy(p))+vec3(.0000001));
  vec3 bg=environment(U);
  vec3 col=texture2D(base,U).rgb;
  float ao=0.;
  float dl=0.;
  vec2 v=vec2(cos(rnd*6.2832),sin(rnd*6.2832));
  vec2 stepUV=v*(resolution.y/resolution)/max(1.,-p.z)*projection[1][1];
  if(z<.999999){
    for(int i=0;i<16;i++){
      float len=.006+.023*float(i);
      vec2 off=U+stepUV*len;
      vec3 w=positionAt(off,texture2D(depth,off).r)-p;
      float r=length(w);
      ao+=max(0.,dot(w,n)/max(r,.001)-.058)*max(0.,1.-r*1.07)*smoothstep(.0,.014,r);
      stepUV=mat2(-.737,.675,-.675,-.737)*stepUV;
    }
    col*=1.-clamp(ao*.127,.0,.72);
    float fog=smoothstep(zoom*.96,zoom*1.51,-p.z);
    col=mix(col,bg,fog*.47);
  }else col=bg;
  vec3 glow=vec3(0.);
  vec2 tap=v;
  for(int j=0;j<12;j++){
    vec3 color=texture2D(base,U+tap*(2.+float(j)*2.1)/resolution).rgb;
    glow+=min(vec3(4.),max(vec3(0.),color-.73))*.014;
    tap=mat2(-.737,.675,-.675,-.737)*tap;
  }
  col+=glow;
  col*=1.08-.63*dot(U-.5,U-.5);
  gl_FragColor=vec4(pow(tonemap(col),vec3(.4545))+.012*(rnd-.5),1.);
}
`
export function createStage(view){
 const {renderer,uniforms,structure,scene:original}=view
 const stage=new T.Scene(),camera=new T.PerspectiveCamera(38,1,.1,112)
 const mesh=sections(structure),deco=createSheets(original)
 const u={detail:uniforms.fleck,grain:uniforms.oak,bark:uniforms.bark}
 const add=(n,v)=>u[n]={value:v}
 for(const [n,v] of Object.entries({center:V(),basis4:new T.Matrix4(),resolution:v2(),marker:V(-1.64,0,1.64),guide:1,isTree:0,wall:0,
    zoom:1,gridOn:1,ceiling:-5,world:new T.Matrix4(),cam:V(),anchor:V(),projInv:new T.Matrix4(),projection:new T.Matrix4(),dim:0,cone:0,highlight:1}))add(n,v)
 const mat=new T.ShaderMaterial({uniforms:u,vertexShader:vert,fragmentShader:frag,side:T.DoubleSide})
 const body=new T.Mesh(mesh.geom,mat),objects=new T.Mesh(deco.geom,mat)
 stage.add(body,objects)
 body.frustumCulled=objects.frustumCulled=false
 const type=renderer.extensions.has('EXT_color_buffer_float')?T.HalfFloatType:T.UnsignedByteType
 const target=new T.WebGLRenderTarget(8,8,{type,depthTexture:new T.DepthTexture(8,8),samples:renderer.capabilities.maxSamples>=4?4:0})
 const frame=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({uniforms:u,vertexShader:passVert,fragmentShader:composite,depthTest:false,depthWrite:false}))
 frame.frustumCulled=false
 add('base',target.texture);add('depth',target.depthTexture)
 let key='',count=0
 function resize(){
   const {width:w,height:h}=renderer.domElement
   if(target.width!==w||target.height!==h){
     target.setSize(w,h);u.resolution.value.set(w,h)
     camera.aspect=w/h;camera.updateProjectionMatrix()
   }
 }
 const eye=V(),ref=V()
 function render(s){
   const {axis,value,spot,yaw,pitch}=s
   if(spot==='inside'){
     const pose=internalPose(axis,value,yaw,pitch)
     pose.fov=62/s.zoom
     view.render(pose);return
   }
   resize()
   const q=scan(axis,value)
   const clip=spot==='wall',tree=spot==='tree'
   u.guide.value=axis==='Y'&&!tree&&s.guides!==false?1:0
   u.isTree.value=tree?1:0
   u.highlight.value=s.guides!==false?1:0
   u.wall.value=clip?1:0
   u.gridOn.value=s.guides===false?0:1
   u.basis4.value.fromArray(q.axes.flat())
   const k=[axis,value.toFixed(6),spot,s.detail!==false].join('/')
   if(k!==key){
      key=k
      const parts=tree?0:mesh.slice(q,spot,s.detail)
      const furnish=(tree||spot==='all'&&s.detail!==false)?deco.slice(q,spot,s.detail):0
      objects.visible=furnish>0
      body.visible=parts>0
      count=parts+furnish
   }
   const point=targets[axis][spot]
   let span=point[3]
   if(spot==='all'&&s.detail)span*=1.33
   if(spot==='tree'&&s.detail)span*=1.21
   const center=u.center.value.fromArray(point)
   if(axis==='R')center.y=2.7*Math.cos(value*Math.PI/180)
   const wide=camera.aspect
   if(wide<1.18&&clip)span*=1.24
   const camDist=.5*span/(Math.min(wide,clip?1.79:1.33)*Math.tan(camera.fov*Math.PI/360)*s.zoom)
   u.ceiling.value=clip?-3.3:tree?(s.detail?-2.6:-.51):axis==='W'||axis==='X'||axis==='Z'?-3.72:-5.97
   u.zoom.value=camDist
   const x=span*(s.panX||0),y=span*(s.panY||0)
   ref.set(Math.cos(yaw)*x-Math.sin(yaw)*Math.sin(pitch)*y,Math.cos(pitch)*y,-Math.sin(yaw)*x-Math.cos(yaw)*Math.sin(pitch)*y)
   eye.set(Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),Math.cos(yaw)*Math.cos(pitch))
   camera.position.copy(eye).multiplyScalar(camDist).add(ref)
   camera.lookAt(ref)
   camera.updateMatrixWorld()
   u.cam.value.copy(camera.position)
   u.world.value.copy(camera.matrixWorld)
   u.projInv.value.copy(camera.projectionMatrixInverse)
   u.projection.value.copy(camera.projectionMatrix)
   renderer.setRenderTarget(target);renderer.clear()
   renderer.render(stage,camera)
   renderer.setRenderTarget(null);renderer.clear();renderer.render(frame,camera)
 }
 return {render,camera,deco,center:u.center.value,get count(){return count}}
}