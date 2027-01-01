import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
const b=await chromium.launch({channel:'chrome',headless:true,args:['--disable-webgl']})
try{
 const page=await b.newPage({offline:true,viewport:{width:800,height:930}})
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 page.on('console',m=>{if(m.type()==='error') errors.push(m.text())})
 page.on('request',r=>{if(r.url().startsWith('http'))errors.push(r.url())})
 await page.goto(pathToFileURL('折光天文台-四维切片原理.html').href)
 page.setDefaultTimeout(6000)
 await page.waitForFunction(()=>!document.getElementById('boot'))
 assert(await page.locator('#enterWorld').isDisabled())
 const tap=s=>page.locator(s).click()
 for(const i of [1,2,3]){
   await tap('[data-page="'+i+'"]')
   for(const v of [-1,0,1]){
     await page.locator('#labRange').fill(String([1,1.64,3.8,48][i]*v))
     await page.waitForFunction(()=>document.getElementById('labFallback').naturalWidth>0)
   }
   if(i===1){
     await tap('#spread')
     await page.waitForFunction(()=>!document.getElementById('citrus').hidden)
     await tap('#spread')
   }
 }
 await tap('#bookNext')
 await page.waitForFunction(()=>document.getElementById('lessonNum').textContent==='01')
 assert.deepEqual(errors,[])
 console.log('No WebGL: fallback images, diagrams and control tests passed')
}finally{await b.close()}