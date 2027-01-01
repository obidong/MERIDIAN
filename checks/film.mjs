import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import fs from 'node:fs'
import assert from 'node:assert/strict'
import {length,tourLine} from '../src/tour.js'
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--ignore-gpu-blocklist','--enable-unsafe-swiftshader','--no-first-run']})
const quick=process.argv.includes('--stills')
try{
 const page=await browser.newPage({viewport:{width:1920,height:1080}})
 const errors=[]
 page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
 page.on('pageerror',e=>errors.push(e.message))
 await page.goto(pathToFileURL('Meridian.html').href+'#test')
 await page.waitForFunction(()=>window.show)
 await page.mouse.move(2,2)
 const frame=async time=>{
   await page.evaluate(([direct,title])=>{
     window.show({direct})
     const info=document.getElementById('tourinfo')
     info.hidden=direct===0
     info.textContent=title
   },[time,tourLine(time)])
   return page.screenshot({type:'jpeg',quality:95,timeout:20000})
 }
 fs.writeFileSync('Meridian-Preview.jpg',await frame(0))
 await page.addStyleTag({content:`nav,#objective,.hints,.key,#mini span{display:none!important}
    #instrument{bottom:26px;width:454px}#place{font-size:22px}#pos,#tilt{font-size:19px}.readout{gap:29px}
    #forms,#lakeView,#groveView{display:none}
    #tourinfo{transition:none;top:38px;padding:10px 27px;font-size:20px;border-radius:32px;background:#0b1a20bb}
    #mini{width:229px}.identity{transform:scale(1.18);transform-origin:top left}`})
 if(quick){
   for(const t of [0,2,4,7.3,9,10,12,13.5,16.7,19,20.8,22.7,25,27,29.6,31,32.5,34.2,36.7,39,43.9,45.3,49,51.3]){
      fs.writeFileSync('checks/t'+t+'.jpg',await frame(t))
   }
 }else{
   const fps=30
   const encode=spawn('ffmpeg',['-hide_banner','-loglevel','error','-y','-f','image2pipe','-vcodec','mjpeg','-framerate',String(fps),'-i','-','-an','-vf','scale=out_color_matrix=bt709:out_range=tv,format=yuv420p','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-c:v','libx264','-threads','6','-preset','fast','-crf','20','-movflags','+faststart','Meridian.mp4'],{stdio:['pipe','ignore','inherit'],windowsHide:true})
   const done=once(encode,'exit')
   for(let i=0;i<length*fps;i++){
     const data=await frame(i/fps)
     if(!encode.stdin.write(data))await once(encode.stdin,'drain')
     if(i%150===0)console.log('rendered',i,'frames')
   }
   encode.stdin.end()
   assert.equal((await done)[0],0)
 }
 assert.deepEqual(errors,[])
}finally{await browser.close()}