import assert from 'node:assert/strict'
import {pathToFileURL} from 'node:url'
import fs from 'node:fs'
import {chromium} from 'playwright-core'
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--no-first-run']})
const name='折光天文台-四维切片原理.html'
const errors=[]
try{
const p=await browser.newPage({viewport:{width:1350,height:840},offline:true})
p.setDefaultTimeout(8000)
p.on('pageerror',e=>{errors.push(e.message);console.log(e.message)})
p.on('console',e=>{if(e.type()==='error'){errors.push(e.text());console.log(e.text().slice(0,500))}})
p.on('request',r=>{if(r.url().match(/^https?:/))errors.push('external dependency')})
await p.goto(pathToFileURL(name).href)
await p.waitForFunction(()=>!document.getElementById('boot'))
const frame=()=>p.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve(true)))))
const tap=async s=>{await p.locator(s).click();await frame()}
const snap=async n=>{await frame();await p.waitForTimeout(240);await p.screenshot({path:'checks/learn-'+n+'.png'})}
const slide=async v=>{await p.locator('#labRange').fill(String(v));await frame()}
const label=()=>p.locator('#labNote').textContent()
const page=async i=>tap('[data-page="'+i+'"]')
const choice=async i=>tap('#labOptions button:nth-child('+(i+1)+')')
const fast=process.argv.includes('--fast')
assert(await p.locator('#lesson').isVisible())
await snap('orange')
await slide(0);assert((await label()).includes('最宽'))
await slide(-100);assert((await label()).includes('点'))
await tap('#bookNext');await snap('wall')
await tap('#spread');await snap('stack')
await slide(-1.42);await snap('stack-left');await tap('#spread')
await slide(-1.64);assert((await label()).includes('中央开口'))
await slide(1.64);assert((await label()).includes('左右'))
await choice(1);assert((await label()).includes('复制'))
await slide(0);await choice(0)
await page(2)
await slide(-1.64)
await snap('lake')
await tap('#walkout')
await p.waitForFunction(()=>document.querySelector('#labViewLabel').textContent.includes('固定在'))
await p.waitForFunction(()=>document.querySelector('#labNote').textContent.includes('走出了'),null,{timeout:20000})
await snap('outside')
assert.equal(await p.locator('#labRange').inputValue(),'-1.64')
await choice(2);await snap('night')
await choice(3);await snap('sky')
assert.equal(await p.locator('#labRange').inputValue(),'-1.64')
await choice(0);await slide(3.8)
await page(3);await snap('cut')
await slide(37);assert((await label()).includes('右边'))
await tap('#bookNext')
assert(await p.locator('#hud').isVisible())
await snap('hud')
await p.keyboard.press('l')
await snap('worldDay')
await p.keyboard.press('l')
await snap('worldNight')
await p.keyboard.press('l')
await tap('#learn')
assert(await p.locator('#lesson').isVisible())
await page(1)
await tap('#autoLab')
await p.waitForFunction(()=>Math.abs(+document.querySelector('#labRange').value)>.31)
await tap('#autoLab')
for(const [width,height] of (fast?[[390,844]]:[[1920,1080],[1280,720],[1024,768],[910,680],[810,950],[390,844],[320,640],[844,390]])){
 await p.setViewportSize({width,height})
 for(const i of [0,1,2,3]){
   await page(i)
   const overflow=await p.evaluate(()=>{const el=document.getElementById('lesson');return el.scrollWidth-el.clientWidth})
   assert(overflow<2,width+' '+i+' overflow '+overflow)
   if([390,1280,320,844].includes(width))await snap(width+'-'+i)
 }
}
assert.deepEqual(errors,[])
console.log('All four lessons, controls, return path and offline teaching views passed')
}finally{await browser.close()}