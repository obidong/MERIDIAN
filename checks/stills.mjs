import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
import fs from 'node:fs'
const b=await chromium.launch({channel:'chrome',headless:true,args:['--ignore-gpu-blocklist','--enable-unsafe-swiftshader']})
try{
 const p=await b.newPage({offline:true,viewport:{width:1060,height:580}})
 const errs=[]
 p.on('console',m=>{if(m.type()==='error')errs.push(m.text())})
 p.on('pageerror',e=>errs.push(e.message))
 await p.goto(pathToFileURL('Meridian.html').href+'#test')
 await p.waitForFunction(()=>window.show)
 const lake={yaw:.035,pitch:.12,z:-9.36}
 const states={window:{},one:{w:-1.64},two:{w:1.64},through:{z:-3.5,w:-1.64,pitch:.12,yaw:.035},lake:{...lake},night:{...lake,w:3.8},noLights:{...lake,w:3.8,auroraLevel:0},left:{rot:{XW:-38}},right:{rot:{XW:38}}}
 fs.mkdirSync('art/guide',{recursive:true})
 for(const [id,pose] of Object.entries(states)){
   const data=await p.evaluate(s=>{
    window.show(s)
    return document.querySelector('#scene').toDataURL('image/webp',.842).split(',')[1]
   },{x:0,y:1.62,z:3.18,w:0,rot:{},time:4.19,skyMix:-1,auroraLevel:1,pitch:.056,yaw:0,...pose})
   const bytes=Buffer.from(data,'base64')
   assert(bytes.length>5000)
   fs.writeFileSync('art/guide/'+id+'.webp',bytes)
 }
 console.log('Nine offline fallback stills ready')
 assert.deepEqual(errs,[])
}finally{await b.close()}