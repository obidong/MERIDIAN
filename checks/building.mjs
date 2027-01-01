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

const views=[
 {w:-1.64},{w:-.75},{w:.88},{w:1.49},{w:2.24},{w:3.8,yaw:-.28,pitch:.09},
 {rot:{XW:90}},{rot:{YW:90}},{rot:{ZW:90}},
 {z:9.5,y:3.67,pitch:-.19,w:-1.58},{z:9.5,y:3.67,pitch:-.19},{z:9.5,y:3.67,pitch:-.19,w:1.58},
 {pitch:1.15,w:0},{pitch:1.15,w:1.64},{rot:{XW:-30,YW:31,ZW:-12,XY:-12},pitch:.13}]
for(const [i,q] of views.entries()){
 await page.evaluate(q=>window.show({x:0,y:1.62,z:3.18,w:0,pitch:-.061,yaw:0,rot:{},time:1.1,...q}),q)
 await page.screenshot({path:'checks/str'+i+'.jpg',quality:94})
}
await page.keyboard.press('h')
for(const [i,w] of [[4,-1.64],[0,0],[10,1.64]]){
 await page.evaluate(w=>window.show({x:0,y:1.62,z:3.18,w,pitch:-.061,yaw:0,rot:{},time:1.1}),w)
 await page.screenshot({path:'checks/clean'+i+'.jpg',quality:98})
}
}finally{await browser.close()}