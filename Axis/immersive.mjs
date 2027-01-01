import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
import fs from 'node:fs'
import assert from 'node:assert/strict'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {start} from '../src/space.js'
const fps=30,duration=30
function pose(t){
 const p=start()
 const f=t/duration
 p.y=.24+(5.54-.24)*(.5-.5*Math.cos(f*Math.PI))
 p.x=.035;p.z=.46;p.w=0
 p.rot.YW=90;p.yaw=0;p.pitch=0;p.fov=67
 p.time=5.24
 return p
}
const record=process.argv.includes('--record')
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--no-first-run']})
try{
 const page=await browser.newPage({offline:true,viewport:{width:record?1920:1120,height:record?1080:630}})
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,400))})
 page.on('request',r=>{if(r.url().startsWith('http'))errors.push('Network access')})
 await page.goto(pathToFileURL('Meridian.html').href+'#test')
 await page.waitForFunction(()=>window.show)
 await page.keyboard.press('h')
 const frame=async t=>{
   const samples=record?2:1
   const poses=Array.from({length:samples},(_,j)=>pose(t+j*.48/fps))
   const data=await page.evaluate(({poses,record})=>{
     const scene=document.getElementById('scene')
     if(!window.ctx){
       const el=document.createElement('canvas');el.width=innerWidth;el.height=innerHeight
       window.ctx=el.getContext('2d',{alpha:false})
       ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high'
       if(record)window.groveSize(1.38)
     }
     for(const [j,p] of poses.entries()){
        window.show(p)
        ctx.globalAlpha=1/(1+j);ctx.drawImage(scene,0,0,innerWidth,innerHeight)
     }
     return ctx.canvas.toDataURL('image/jpeg',record?.976:.924).split(',')[1]
   },{poses,record})
   if(errors.length)throw Error(errors[0])
   return Buffer.from(data,'base64')
 }
 if(!record){
   for(let t=0;t<duration;t+=2)fs.writeFileSync('Axis/preview/eye'+t+'.jpg',await frame(t))
 }else{
   const proc=spawn('ffmpeg',['-hide_banner','-loglevel','error','-y','-f','image2pipe','-vcodec','mjpeg','-framerate',String(fps),'-i','-','-an','-vf','scale=out_color_matrix=bt709:out_range=tv,format=yuv420p','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-c:v','libx264','-threads','6','-crf','16','-preset','medium','-movflags','+faststart','Meridian-Y-Inside.mp4'],{stdio:['pipe','ignore','inherit'],windowsHide:true})
   const done=once(proc,'exit')
   try{
     for(let j=0;j<fps*duration;j++){
       const data=await frame(j/fps)
       if(!proc.stdin.write(data))await once(proc.stdin,'drain')
       if(!(j%150))console.log('Recorded',j,'of',fps*duration)
     }
   }finally{proc.stdin.end()}
   assert.equal((await done)[0],0)
 }
 assert.deepEqual(errors,[])
}finally{await browser.close()}