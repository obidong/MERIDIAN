import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
import fs from 'node:fs'
import assert from 'node:assert/strict'
const old=process.argv.includes('--before')
const folder='checks/forest/'+(old?'before':'after')
fs.mkdirSync(folder,{recursive:true})
const width=process.argv.includes('--full')?1920:1280,height=width*9/16
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--ignore-gpu-blocklist','--enable-unsafe-swiftshader','--no-first-run']})
const views={
 cut:{w:0,rot:{XW:35}},reverse:{w:0,rot:{XW:-35}},slope:{w:0,rot:{XW:42},pitch:.26},
 gate:{yaw:.29,pitch:-.02},walk:{x:-.7,z:.53,yaw:.34,pitch:.04},
 hero:{x:-1.32,z:.46,yaw:1.,pitch:.4},root:{x:-3.85,z:-1.32,y:.64,yaw:.8,pitch:-.039},
 fork:{x:-3.54,z:-1.93,y:1.84,yaw:1.117,pitch:.47},
 top:{x:-3.95,z:-2.04,y:1.57,yaw:1.05,pitch:1.073},
 close:{x:-3.81,z:-2.12,y:3.23,yaw:1.43,pitch:.48},
 back:{x:-7.46,z:-4.26,y:1.74,yaw:-2.06,pitch:.44},
 rim:{x:.83,z:-2.54,y:1.88,yaw:-1.05,pitch:.19},
 fern:{x:-.11,z:-.12,y:.68,yaw:-.795,pitch:-.278},
 sweep:{x:.68,z:2.68,y:1.63,yaw:-.918,pitch:.58},
 cross:{w:-3.65,rot:{XW:90},x:-5.4,z:1.28,y:1.5,pitch:.23}
}
try{
 const p=await browser.newPage({viewport:{width,height},offline:true})
 const errs=[]
 p.on('pageerror',e=>errs.push(e.message));p.on('console',e=>{if(e.type()==='error')errs.push(e.text())})
 const timer=performance.now()
 await p.goto(pathToFileURL(old?'checks/forest/previous.html':'Meridian.html').href+'#test')
 await p.waitForFunction(()=>window.show,null,{timeout:35000})
 console.log('Ready in ms',Math.round(performance.now()-timer))
 await p.keyboard.press('h')
 for(const [name,q] of Object.entries(views)){
   if(process.argv.slice(2).some(a=>a[0]!=='-')&&!process.argv.includes(name))continue
   const ms=await p.evaluate(props=>{const t=performance.now();window.show(props);return performance.now()-t},{x:0,y:1.62,z:3.18,w:-3.8,rot:{},yaw:0,pitch:-.061,time:4.17,...q})
   if(errs.length)throw Error(errs[0].slice(0,1200))
   await p.screenshot({path:folder+'/'+name+(width>1280?'HD':'')+'.jpg',quality:97})
   console.log(name,Math.round(ms))
 }
 assert.deepEqual(errs,[])
}finally{await browser.close()}