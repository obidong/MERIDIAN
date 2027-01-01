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

const angles=[{XW:89},{XW:90},{XW:91},{YW:90},{ZW:90},{XY:27},{XZ:75},{YZ:30},{YW:45},{ZW:-23},{XW:165},{XW:-38,YW:21,ZW:-7,XY:14,XZ:-13,YZ:6}]
for(const [i,rot] of angles.entries()){
 await page.evaluate(rot=>window.show({rot}),rot)
 await page.screenshot({path:'checks/angle'+i+'.jpg',quality:93})
}
await page.locator('#rotate').click()
await page.evaluate(()=>window.show())
await page.screenshot({path:'checks/rot.jpg',quality:95})
for(const [width,height] of [[390,844],[844,390],[360,740]]){
 await page.setViewportSize({width,height})
 await page.evaluate(()=>window.show())
 await page.screenshot({path:'checks/rot'+width+'.jpg',quality:94})
}
}finally{await browser.close()}