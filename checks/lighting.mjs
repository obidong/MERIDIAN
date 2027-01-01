import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
import fs from 'node:fs'
import assert from 'node:assert/strict'
const old=process.argv.includes('--before'),full=process.argv.includes('--full')
const folder=old?'checks/v3':'checks/v4'
fs.mkdirSync(folder,{recursive:true})
const width=full?1920:1360,height=width*9/16
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--no-first-run']})
const views={
 lake:{x:-.25,y:1.62,z:-5.94,w:-1.64,yaw:.06,pitch:.08,time:21.7},
 hall:{}, brass:{x:1.62,y:1.74,z:.41,yaw:-.64,pitch:-.11},
 desk:{x:-2.38,y:1.56,z:-.12,yaw:.52,pitch:-.27},
 carpet:{x:.35,y:1.18,z:.9,yaw:.31,pitch:-.84},
 platform:{x:-.25,z:-6.52,w:-1.64,yaw:-1.23,pitch:.16},
 sun:{x:-.25,z:-6.52,w:-1.64,yaw:.17,pitch:.23},
 blue:{x:.25,z:-6.12,w:3.8,yaw:-.23,pitch:.18},
 amber:{w:-3.8,yaw:.29,pitch:-.011},night:{w:3.8,yaw:-.28,pitch:.07},
 cut:{rot:{XW:-38,YW:21,ZW:-7,XY:14,XZ:-13,YZ:6}},
 shelf:{x:3.1,y:1.36,z:-1.82,yaw:-1.87,pitch:.09},
}
try{
 const page=await browser.newPage({viewport:{width,height},offline:true})
 const errors=[]
 page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
 page.on('pageerror',e=>errors.push(e.message))
 await page.goto(pathToFileURL(old?'checks/v3/Meridian.html':'Meridian.html').href+'#test')
 await page.waitForFunction(()=>window.show,null,{timeout:16000})
 await page.keyboard.press('h')
 for(const [name,value] of Object.entries(views)){
   if(process.argv.slice(2).some(a=>a[0]!=='-')&&!process.argv.includes(name))continue
   await page.evaluate(props=>window.show(props),{x:0,y:1.62,z:3.18,w:0,rot:{},yaw:0,pitch:-.061,time:21.7,...value})
   if(errors.length)throw Error(errors[0].slice(0,1100))
   await page.screenshot({path:folder+'/'+name+(full?'HD':'')+'.png'})
 }
 assert.deepEqual(errors,[])
 console.log('offline views OK',folder)
}finally{await browser.close()}