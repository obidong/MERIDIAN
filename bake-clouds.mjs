// Deterministic offline precomputation. No network, no image or HDRI service.
// Ray-march a 3D density field with sun extinction and a second ambient pass.
// Save radiometric terms instead of a final sky, so the game can relight it.
import {chromium} from 'playwright-core'
import fs from 'node:fs'
const browser=await chromium.launch({headless:true,channel:'chrome',args:['--ignore-gpu-blocklist','--enable-unsafe-swiftshader','--no-first-run']})
try{
const page=await browser.newPage({offline:true})
const draft=process.argv.includes('--draft')
const shader=`#version 300 es
precision highp float;
precision highp sampler3D;
uniform vec2 res;
uniform float part;
uniform sampler3D noiseVolume;
out vec4 frag;
vec3 sun=normalize(vec3(-.182,.218,-1.));
float noise3(vec3 p){
  vec3 i=floor(p),u=fract(p);
  u=u*u*(3.-2.*u);
  return textureLod(noiseVolume,(i+u+.5)/128.,0.).r-.5;
}
const mat3 spin=mat3(.0,.8,.6,-.8,.36,-.48,-.6,-.48,.64);
float shape(vec3 p,float detail){
  float alt=p.y+.0018*dot(p.xz,p.xz);
  float y=(alt-1.3)/1.18;
  if(y<=0.||y>=1.)return 0.;
  vec3 q=p*vec3(1.92,3.16,2.05)+vec3(9.,44.,65.);
  vec3 w=q*vec3(.32,.16,.36);
  float front=noise3(w+4.8);
  q.x+=y*.32+front*.58;
  q.z+=front*.22;
  float base=.137-smoothstep(.03,.74,y)*.24-1.15*pow(abs(y-.36),2.);
  base-=.53*exp(-y*18.);
  float weather=1.04*front+.42*noise3(w*1.92);
  vec3 hole=p-vec3(-1.08,1.72,-6.6);
  hole.x+=.44*noise3(p*.6);
  float cutout=.87*exp(-.128*hole.x*hole.x-.021*hole.z*hole.z);
  float f=base+weather-cutout+noise3(q)*.87;
  q=spin*q*2.03;
  f+=.411*noise3(q);
  if(f<-.41)return 0.;
  q=spin*q*2.12;
  f+=.241*noise3(q);
  if(detail>.0){
    q=spin*q*2.05;
    f+=.186*noise3(q);
    q=spin*q*2.09;
    f+=.127*noise3(q);
    if(detail>.64){
      q=spin*q*2.11;
      f+=.092*noise3(q)+.053*noise3(spin*q*2.14);
    }
  }
  return smoothstep(.02,.385,f)*smoothstep(.0,.07,y);
}
float sunlight(vec3 p){
  float tau=0.;
  float delta=.03;
  float t=.018;
  for(int k=0;k<8;k++){
    tau+=shape(p+sun*t,.3)*delta;
    t+=delta*1.28;
    delta*=1.63;
  }
  return .69*exp(-tau*5.8)+.31*exp(-tau*1.23);
}
float startAt(float h,float y){
  return 2.*h/(sqrt(y*y+.0072*h*(1.-y*y))+y);
}
void main(){
  vec2 coord=vec2(gl_FragCoord.x,gl_FragCoord.y+part)/res;
  float a=(coord.x-.5)*6.28318530718,el=coord.y*1.57079632679;
  vec3 dir=vec3(sin(a)*cos(el),sin(el),-cos(a)*cos(el));
  float t=startAt(1.3,dir.y),maxT=startAt(2.48,dir.y);
  float delta=(maxT-t)/float(STEPS);
  float seed=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
  t+=delta*seed;
  vec3 result=vec3(0.);
  for(int j=0;j<STEPS;j++){
    vec3 p=t*dir;
    float d=shape(p,1.);
    if(d>.0001){
      float a=1.-exp(-d*delta*7.25);
      float vis=sunlight(p);
      float height=(p.y+.0018*dot(p.xz,p.xz)-1.3)/1.18;
      float sky=exp(-(.63*shape(p+vec3(0.,.105,0.),0.)+.64*shape(p+vec3(0.,.32,0.),0.)));
      float ambient=.26+height*.41+.35*sky;
      result+=(1.-result.x)*a*vec3(1.,vis,ambient);
      if(result.x>.9985)break;
    }
    t+=delta;
  }
  frag=vec4(result,1.);
}`
const raw=await page.evaluate(async({shader,draft})=>{
 const width=draft?3072:6144,height=width/4,rows=64
 const canvas=document.createElement('canvas')
 canvas.width=width;canvas.height=rows
 const gl=canvas.getContext('webgl2',{antialias:false,depth:false,preserveDrawingBuffer:true})
 let seed=141511
 const volume=new Uint8Array(128**3)
 for(let i=0;i<volume.length;i++){
   seed=(Math.imul(seed,1664525)+1013904223)>>>0
   volume[i]=seed>>>24
 }
 const tex=gl.createTexture()
 gl.bindTexture(gl.TEXTURE_3D,tex)
 gl.texImage3D(gl.TEXTURE_3D,0,gl.R8,128,128,128,0,gl.RED,gl.UNSIGNED_BYTE,volume)
 gl.texParameteri(gl.TEXTURE_3D,gl.TEXTURE_MIN_FILTER,gl.LINEAR)
 gl.texParameteri(gl.TEXTURE_3D,gl.TEXTURE_MAG_FILTER,gl.LINEAR)
 const prog=gl.createProgram()
 function compile(type,text){
   const obj=gl.createShader(type)
   gl.shaderSource(obj,text);gl.compileShader(obj)
   if(!gl.getShaderParameter(obj,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(obj))
   gl.attachShader(prog,obj)
 }
 compile(gl.VERTEX_SHADER,'#version 300 es\nvoid main(){gl_Position=vec4(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.,0.,1.);}')
 compile(gl.FRAGMENT_SHADER,shader.replaceAll('STEPS',draft?'56':'128'))
 gl.linkProgram(prog)
 if(!gl.getProgramParameter(prog,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(prog))
 gl.useProgram(prog)
 gl.uniform2f(gl.getUniformLocation(prog,'res'),width,height)
 const dst=document.createElement('canvas');dst.width=width;dst.height=height
 const ctx=dst.getContext('2d')
 let buf=new Uint8Array(rows*width*4)
 for(let i=0;i<height;i+=rows){
   gl.uniform1f(gl.getUniformLocation(prog,'part'),i)
   gl.drawArrays(gl.TRIANGLES,0,3)
   gl.readPixels(0,0,width,rows,gl.RGBA,gl.UNSIGNED_BYTE,buf)
   if(gl.getError()||gl.isContextLost())throw Error('GPU error at row '+i)
   // row zero of the atlas is the horizon; Three.js flips uploaded images.
   for(let y=0;y<rows;y+=1){
     const line=new Uint8ClampedArray(buf.buffer,y*width*4,width*4)
     ctx.putImageData(new ImageData(line,width,1),0,height-1-i-y)
   }
   await new Promise(resolve=>setTimeout(resolve,1))
 }
 return dst.toDataURL('image/webp',.977).split(',')[1]
},{shader,draft})
const atlas=Buffer.from(raw,'base64')
if(atlas.length<20000||atlas.toString('ascii',8,12)!=='WEBP')throw Error('Unexpected cloud atlas')
fs.writeFileSync('art/sky.webp',atlas)
console.log('Cloud transmittance atlas',atlas.length)
}finally{await browser.close()}