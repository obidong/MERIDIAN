import * as T from 'three'
import {FXAAShader} from 'three/addons/shaders/FXAAShader.js'
import {cutCube,SITES,plane,crossSection,clamp} from './space.js'
import {intersects,prismSection} from './prism.js'
import {architecture} from './observatory.js'
import {sectionBuilder} from './cells.js'
import {buildForest,forestStats,windfall} from './forest.js'
import {makeWorld} from './world.js'
import * as gl from './shaders.js'
const vec=(...args)=>new T.Vector3(...args)
const v2=(...args)=>new T.Vector2(...args)
function relics(scene,U){
 const nodes=SITES.map(b=>{
  const g=new T.BufferGeometry(),wire=new T.BufferGeometry()
  g.setAttribute('position',new T.BufferAttribute(new Float32Array(576),3))
  g.setAttribute('color',new T.BufferAttribute(new Float32Array(576),3))
  wire.setAttribute('position',new T.BufferAttribute(new Float32Array(576),3))
  const mesh=new T.Mesh(g,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}))
  const lines=new T.LineSegments(wire,new T.LineBasicMaterial({color:new T.Color(b.color).multiplyScalar(6)}))
  const corona=new T.Mesh(new T.PlaneGeometry(1.74,1.74),new T.ShaderMaterial({
   uniforms:{tint:{value:new T.Color(b.color)}},
   vertexShader:`varying vec2 c;void main(){
   c=uv-.5; vec4 v=modelViewMatrix*vec4(0.,0.,0.,1.);
   gl_Position=projectionMatrix*(v+vec4(position.xy,0.,0.));}`,
   fragmentShader:`uniform vec3 tint;varying vec2 c;void main(){
    float r=length(c);gl_FragColor=vec4(tint*1.25,.51*pow(max(0.,1.-r*2.),2.));}`,
   blending:T.AdditiveBlending,transparent:true,depthWrite:false
  }))
  const obj=new T.Group();obj.add(mesh,lines,corona);scene.add(obj)
  for(let m of obj.children)m.frustumCulled=false
  return {obj,g,wire,corona,lines}
 })
 return (p,q)=>{
  SITES.forEach(b=>{
   let {obj,g,wire,corona,lines}=nodes[b.id]
   let d=crossSection(p,b,q)
   const faces=p.found[b.id]?[]:cutCube(p,b,p.time+b.id*.45,.204,q)
   let active=faces.length>0
   U.live.value.setComponent(b.id,active?1:0)
   obj.visible=active
   if(!active)return
   obj.position.fromArray(q.camera)
   corona.position.set(d.u,d.v,d.z)
   let A=0,B=0
   const put=(a,l,v)=>a.setXYZ(l,v.x,v.y,v.z)
   const up=vec(1,1.5,.25).normalize()
   for(let points of faces){
     let vs=points.map(pt=>vec(...pt))
     const center=vs.reduce((p,v)=>p.add(v),vec()).divideScalar(vs.length)
     const x=vs[0].clone().sub(center).normalize()
     const n=vs[1].clone().sub(vs[0]).cross(vs[2].clone().sub(vs[0])).normalize()
     const y=n.clone().cross(x)
     if(n.dot(center.clone().sub(vec(d.u,d.v,d.z)))<0)n.negate()
     const ang=v=>{let w=v.clone().sub(center);return Math.atan2(w.dot(y),w.dot(x))}
     vs.sort((a,b)=>ang(a)-ang(b))
     const c=new T.Color(b.color).multiplyScalar(.26+1.61*(1.+n.dot(up))*.5)
     for(let i=0;i<vs.length;i++){
      const v=vs[i],w=vs[(i+1)%vs.length]
      for(const pt of [center,v,w]){
       put(g.attributes.position,A,pt);g.attributes.color.setXYZ(A++,c.r,c.g,c.b)
      }
      put(wire.attributes.position,B++,v);put(wire.attributes.position,B++,w)
     }
   }
   g.setDrawRange(0,A);wire.setDrawRange(0,B)
   g.attributes.position.needsUpdate=g.attributes.color.needsUpdate=wire.attributes.position.needsUpdate=true
  })
 }
}
export async function setup(canvas,images){
 const renderer=new T.WebGLRenderer({canvas,antialias:false,alpha:false,powerPreference:'high-performance',preserveDrawingBuffer:location.hash==='#test'})
 renderer.autoClear=false
 const scene=new T.Scene(),extras=new T.Scene(),camera=new T.PerspectiveCamera(60,1,.04,100)
 const shade=new T.OrthographicCamera(-13,13,12,-12,.1,85)
 const U={}
 const set=(k,v)=>U[k]={value:v}
 await Promise.all(Object.entries(images).map(async([key,url])=>{
   const texture=await new T.TextureLoader().loadAsync(url)
   texture.wrapS=T.RepeatWrapping
   texture.wrapT=['ridge','air'].includes(key)?T.ClampToEdgeWrapping:T.RepeatWrapping
   if(['oak','chart','rug','alloy','water','bark'].includes(key))texture.anisotropy=8
   set(key,texture)
 }))
 set('tick',0);set('night',0);set('skyMix',-1);set('auroraLevel',1);set('pixelSize',1)
 set('screenSize',v2(1,1));set('frustum',v2());set('orient',new T.Matrix3())
 set('eye',vec());set('live',vec());set('sun',vec(-.182,.218,-1).normalize())
 set('lightVP',new T.Matrix4());set('frame4',new T.Matrix4());set('planeN',new T.Vector4())
 set('offset4',0);set('eyeW',0);set('localEye',vec())
 const drawRelics=relics(extras,U)
 const mat=(vs,fs)=>new T.ShaderMaterial({uniforms:U,vertexShader:vs,fragmentShader:fs,side:T.DoubleSide})
 const surface=mat(gl.vertex,gl.materialFrag),depth=mat(gl.vertex,gl.shadowFrag)
 const cutSurface=mat(gl.vertex,gl.materialFrag),cutDepth=mat(gl.vertex,gl.shadowFrag)
 cutSurface.defines={CUT_PRISM:1};cutDepth.defines={CUT_PRISM:1}
 const structure=architecture(),shell=sectionBuilder(structure)
 const buildingMat=mat(gl.vertex,gl.materialFrag),buildingDepth=mat(gl.vertex,gl.shadowFrag)
 buildingMat.defines={CUT_PRISM:1,ARCH:1};buildingDepth.defines={CUT_PRISM:1,ARCH:1}
 const building=new T.Mesh(shell.geom,buildingMat)
 building.frustumCulled=false
 const halfFloat=renderer.extensions.has('EXT_color_buffer_float')?T.HalfFloatType:T.UnsignedByteType
 const hdr=new T.WebGLRenderTarget(8,8,{type:halfFloat,depthTexture:new T.DepthTexture(8,8)})
 const shadow=new T.WebGLRenderTarget(2048,2048,{depthTexture:new T.DepthTexture(2048,2048)})
 const small=()=>new T.WebGLRenderTarget(8,8,{type:halfFloat,depthBuffer:false})
 const a=small(),b=small(),ldr=new T.WebGLRenderTarget(8,8,{depthBuffer:false})
 set('tDiffuse',ldr.texture);set('resolution',v2())
 set('hdr',hdr.texture);set('zBuffer',hdr.depthTexture);set('shadowTex',shadow.depthTexture)
 set('img',hdr.texture);set('axis',v2());set('high',1);set('bloom',b.texture)
 const quad=new T.PlaneGeometry(2,2)
 function screen(fs){
   const m=mat(gl.screenVert,fs);m.depthWrite=false;m.depthTest=false
   const mesh=new T.Mesh(quad,m);mesh.frustumCulled=false;return mesh
 }
 // The post target has one mip level. Explicit LOD avoids undefined
 // derivatives when neighbouring FXAA searches finish on different steps.
 const aa=FXAAShader.fragmentShader.replaceAll('vUv','vU')
   .replace('_SubpixelBlending = 1.0','_SubpixelBlending = 0.7')
   .replace('texture( tex2D, uv )','textureLod( tex2D, uv, 0.0 )')
   .replace(/if \( ShouldSkipPixel\( luminance \) \) \{\s*return Sample\( tex2D, uv \);\s*\}/,'if (!ShouldSkipPixel(luminance)) {')
   .replace('return Sample( tex2D, uv );','} return Sample( tex2D, uv );')
 const smooth=screen(aa)
 const sky=screen(gl.skyFrag),post=screen(gl.postFrag),blur=screen(gl.blurFrag)
 const flora=buildForest(woodland)
 const drifting=windfall();drifting.computeBoundingBox();drifting.boundingBox.expandByScalar(4)
 for(let g of [...makeWorld(),...flora,drifting]){
   let m=new T.Mesh(g,surface)
   m.frustumCulled=false;if(!g.boundingBox)g.computeBoundingBox();m.userData.solid=g
   scene.add(m)
 }
 const dust=new T.BufferGeometry()
 const positions=[]
 for(let i=0;i<1750;i++)positions.push(Math.sin(i*245.21)*10,Math.sin(i*13.473)*3+3,Math.cos(i*132.43)*10)
 dust.setAttribute('position',new T.Float32BufferAttribute(positions,3))
 const motes=mat(gl.dustVert,gl.dustFrag)
 motes.transparent=true;motes.blending=T.AdditiveBlending;motes.depthWrite=false
 const pts=new T.Points(dust,motes);pts.frustumCulled=false;extras.add(pts)
 let w,h,scale,shadowKey='',cutKey=''
 function resize(s=1){
   const width=canvas.clientWidth||innerWidth,height=canvas.clientHeight||innerHeight
   const limit=location.hash==='#test'?8500000:2650000
   const ratio=Math.min(1.8,Math.max(devicePixelRatio,width<1100?1.43:1),Math.sqrt(limit/(width*height)))*s
   scale=s;w=Math.round(width*ratio);h=Math.round(height*ratio)
   camera.aspect=w/h
   camera.fov=clamp(60/Math.pow(camera.aspect/1.63,.32),54,88)
   camera.updateProjectionMatrix()
   renderer.setSize(w,h,false);hdr.setSize(w,h);ldr.setSize(w,h);U.resolution.value.set(1/w,1/h)
   const t=Math.tan(camera.fov*Math.PI/360)
   U.frustum.value.set(t*camera.aspect,t)
   U.screenSize.value.set(w,h);U.pixelSize.value=h
   a.setSize(Math.ceil(w*.25),Math.ceil(h*.25));b.setSize(a.width,a.height)
 }
 resize()
 function render(p){
   let q=plane(p)
   let step=clamp((p.w-1.13)/2.3,0,1)
   U.skyMix.value=p.skyMix??-1
   U.auroraLevel.value=p.auroraLevel??1
   U.night.value=U.skyMix.value<0?step*step*(3.-2.*step):U.skyMix.value
   U.tick.value=p.time
   U.frame4.value.fromArray(q.axes.flat())
   U.planeN.value.fromArray(q.n);U.offset4.value=q.offset
   U.eye.value.set(p.x,p.y,p.z);U.eyeW.value=p.w
   camera.position.fromArray(q.camera)
   camera.position.y+=p.bob
   U.localEye.value.copy(camera.position)
   camera.rotation.set(p.pitch,p.yaw,0,'YXZ');camera.updateMatrixWorld()
   const field=p.fov?clamp(p.fov/Math.pow(Math.min(1,camera.aspect/1.64),.32),40,90):clamp(60/Math.pow(camera.aspect/1.63,.32),54,88)
   if(Math.abs(camera.fov-field)>.000001){
     camera.fov=field;camera.updateProjectionMatrix()
     const t=Math.tan(camera.fov*Math.PI/360)
     U.frustum.value.set(t*camera.aspect,t)
   }
   U.orient.value.setFromMatrix4(camera.matrixWorld)
   drawRelics(p,q)
   const steep=Math.abs(q.n[3])<.015
   if(!steep&&intersects(drifting,q))drifting.userData.flow(p.time)
   const slice=[...q.n,q.offset].map(k=>k.toFixed(7)).join('/')+steep
   if(slice!==cutKey){
     cutKey=slice
     building.visible=shell.slice(q)>0
     for(const mesh of scene.children){
       const g=mesh.userData.solid
       if(mesh.geometry!==g)mesh.geometry.dispose()
       mesh.geometry=g;mesh.visible=intersects(g,q)&&!(steep&&g.userData.falling)
       mesh.material=steep?cutSurface:surface
       if(steep&&mesh.visible){
         const clipped=prismSection(g,q)
         if(clipped)mesh.geometry=clipped
         else mesh.visible=false
       }
     }
   }
   const windKey=!steep&&scene.children.some(mesh=>mesh.visible&&mesh.userData.solid.userData.forest)?Math.floor(p.time*(p.capture?120:20)):0
   const key=slice+'/'+windKey+'/'+q.axes.flat().map(v=>v.toFixed(5)).join('/')
   if(key!==shadowKey){
     shadowKey=key
     const light=U.sun.value
     const sun=q.axes.slice(0,3).map(a=>light.x*a[0]+light.y*a[1]+light.z*a[2])
     shade.position.fromArray(sun)
     if(shade.position.lengthSq()<1e-8)shade.position.set(.1,1,.1)
     shade.position.normalize().multiplyScalar(40)
     shade.up.set(0,1,0)
     if(Math.abs(shade.position.y)>39.95)shade.up.set(0,0,1)
     const r=13+3*(1-Math.abs(q.n[3]))
     shade.left=shade.bottom=-r;shade.right=shade.top=r;shade.updateProjectionMatrix()
     shade.lookAt(0,0,0);shade.updateMatrixWorld()
     U.lightVP.value.multiplyMatrices(shade.projectionMatrix,shade.matrixWorldInverse)
     renderer.setRenderTarget(shadow);renderer.clear()
     scene.overrideMaterial=steep?cutDepth:depth;renderer.render(scene,shade);scene.overrideMaterial=null
     building.material=buildingDepth;renderer.render(building,shade);building.material=buildingMat
   }
   renderer.setRenderTarget(hdr);renderer.clear()
   renderer.render(sky,camera)
   renderer.render(scene,camera)
   renderer.render(building,camera)
   renderer.render(extras,camera)
   U.img.value=hdr.texture;U.high.value=.78;U.axis.value.set(1.42/a.width,0.)
   renderer.setRenderTarget(a);renderer.render(blur,camera)
   U.img.value=a.texture;U.high.value=0;U.axis.value.set(0.,1.42/a.height)
   renderer.setRenderTarget(b);renderer.render(blur,camera)
   renderer.setRenderTarget(ldr);renderer.render(post,camera)
   renderer.setRenderTarget(null);renderer.render(smooth,camera)
 }
 return {render,resize,camera,renderer,forestStats,structure,scene,uniforms:U,get scale(){return scale}}
}