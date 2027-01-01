import {chromium} from 'playwright-core'
import fs from 'node:fs'
import assert from 'node:assert/strict'
import {pathToFileURL} from 'node:url'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {woodlandPose,forestLength,shotAt} from '../src/woodland-tour.js'
import {clearance} from '../src/space.js'
const record=process.argv.includes('--record')
const samples=process.argv.includes('--quick')?1:2
const rushes=process.argv.includes('--rushes')
const out='checks/forest/film'
fs.mkdirSync(out,{recursive:true})
let min=99,bad=[]
for(let i=0;i<forestLength*120;i++){
 const t=i/120,p=woodlandPose(t)
 const c=clearance(p.x,p.z,p.w,p.y)
 min=Math.min(min,c)
 if(c<0)bad.push(t)
}
console.log('Min clearance',min,'obstructions',bad.length,bad[0],bad.at(-1))
if(record)assert(min>=0)
const browser=await chromium.launch({headless:true,channel:'chrome',args:['--enable-unsafe-swiftshader','--no-first-run','--ignore-gpu-blocklist','--disable-background-timer-throttling']})
try{
 const width=record?1920:960
 const page=await browser.newPage({viewport:{width,height:width*9/16},offline:true})
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 page.on('console',e=>{if(e.type()==='error')errors.push(e.text())})
 page.on('request',r=>{if(/^https?:/.test(r.url()))errors.push('external request')})
 await page.goto(pathToFileURL('Meridian.html').href+'#test')
 await page.waitForFunction(()=>window.show,null,{timeout:26000})
 await page.keyboard.press('h')
 await page.mouse.move(0,0)
 const frame=async t=>{
   const poses=[]
   const N=record?samples:1
   for(let j=0;j<N;j++){
     const dt=t+(j+.5)/N/30*.62
     const v=woodlandPose(shotAt(dt)===shotAt(t)?dt:t)
     v.capture=true;poses.push(v)
   }
   const data=await page.evaluate(({poses,record})=>{
     const scene=document.getElementById('scene')
     if(!window.accum){
       const target=document.createElement('canvas');target.width=innerWidth;target.height=innerHeight
       window.accum=target.getContext('2d',{alpha:false})
       window.accum.imageSmoothingQuality='high'
       if(record)window.groveSize?.(1.375)
     }
     const ctx=window.accum
     for(let j=0;j<poses.length;j++){
       window.show(poses[j])
       ctx.globalAlpha=1/(j+1)
       ctx.drawImage(scene,0,0,innerWidth,innerHeight)
     }
     return ctx.canvas.toDataURL('image/jpeg',record?.977:.93).split(',')[1]
   },{poses,record})
   if(errors.length)throw Error(errors.join(' ').slice(0,1200))
   return Buffer.from(data,'base64')
 }
 if(!record){
   if(rushes){
     const times=[6.81,7.5,8,8.5,8.75,9,9.5,10,10.5,11,11.5,12,13.5,15.5,16.5,17.5,18,19,20,21,22,23,25.2,27,28,30,31,32.1,33.2,34.8,35.9,37,38,39,39.6,41.1]
     for(const [id,t] of times.entries())fs.writeFileSync(out+'/r'+id+'.jpg',await frame(t))
   }else for(let t=0;t<forestLength;t+=1)fs.writeFileSync(out+'/'+t+'.jpg',await frame(t))
 }else{
  const fps=30,path='Meridian-Amber-Grove.mp4'
  const encoder=spawn('ffmpeg',['-hide_banner','-loglevel','error','-y','-f','image2pipe','-vcodec','mjpeg','-framerate',String(fps),'-i','-','-an','-vf','scale=out_color_matrix=bt709:out_range=tv,format=yuv420p','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-c:v','libx264','-preset','medium','-threads','6','-crf','17','-maxrate','20M','-bufsize','32M','-movflags','+faststart',path],{windowsHide:true,stdio:['pipe','ignore','inherit']})
  const done=once(encoder,'exit')
  try{
    for(let i=0;i<fps*forestLength;i++){
      const img=await frame(i/fps)
      if(!encoder.stdin.write(img))await once(encoder.stdin,'drain')
      if(i%90===0)console.log('frame',i,'/',fps*forestLength)
      if(i%30===0)fs.writeFileSync(out+'/'+i/30+'.jpg',img)
    }
  }finally{encoder.stdin.end()}
  assert.equal((await done)[0],0)
 }
 assert.deepEqual(errors,[])
}finally{await browser.close()}