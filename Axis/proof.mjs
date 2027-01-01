import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
import fs from 'node:fs'
const b=await chromium.launch({channel:'chrome',headless:true,args:['--ignore-gpu-blocklist','--no-first-run','--enable-unsafe-swiftshader']})
try{
 const p=await b.newPage({viewport:{width:1440,height:850},offline:true})
 const errs=[]
 p.on('pageerror',e=>{errs.push(e.message);console.log(e.message)})
 p.on('console',m=>{if(m.type()==='error')errs.push(m.text())})
 p.on('request',r=>{if(r.url().startsWith('http'))errs.push('external request')})
 await p.goto(pathToFileURL('Meridian-Axis.html').href+'#test')
 await p.waitForFunction(()=>window.scanTest,null,{timeout:9000})
 const snap=async n=>{await p.waitForTimeout(120);await p.screenshot({path:'Axis/preview/'+n+'.jpg',quality:94})}
 await snap('start')
 await p.locator('[data-spot="tree"]').click();await snap('sapling')
 await p.locator('[data-spot="wall"]').click();await snap('wall')
 for(const [w,h] of [[390,844],[844,390],[320,675],[1280,720]]){
    await p.setViewportSize({width:w,height:h});await snap('size'+w)
 }
 for(const t of [0,2.5,4.9,5,7.7,9.4,11.4,14,18,21.5,26,27.6,30,32,34.5,35.95,36.1,38,40,41.6,43,45.5,46.7,49.5,51,53.97]){
    await p.evaluate(v=>window.scanTest.frame(v),t)
    await snap('p'+t)
 }
 assert.deepEqual(errs,[])
}finally{await b.close()}