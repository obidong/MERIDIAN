import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
import fs from 'node:fs'
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--enable-webgl','--no-first-run']})
try{
const page=await browser.newPage({viewport:{width:1280,height:720}})
page.on('console',msg=>console.log(msg.text().slice(0,1600)))
page.on('pageerror',e=>console.log(e.message))
console.time('init')
await page.goto(pathToFileURL('Meridian.html').href+'#test')
await page.waitForFunction(()=>window.show)
console.timeEnd('init')
console.log(await page.evaluate(()=>{let g=document.querySelector('#scene').getContext('webgl2');return g.getParameter(g.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL)}))
for(const [name,w,angle,yaw,pitch] of [['start',0,0,0,-.061],['grove',-3.8,0,.29,-.011],['night',3.8,0,-.28,.07],['cut',0,-40,0,-.04]]){
 console.time(name)
 await page.evaluate(props=>window.show(props),{w,rot:{XW:angle},yaw,pitch})
 await page.screenshot({path:'checks/'+name+'.jpg',quality:94})
 console.timeEnd(name)
}
}finally{await browser.close()}
