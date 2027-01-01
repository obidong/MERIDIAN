import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
import {settings,scan,cycle,internalPose} from '../src/scan/space.js'
import {sections} from '../src/scan/sheets.js'
import {guidePose,duration} from '../src/scan/film.js'
import {architecture} from '../src/observatory.js'
import {plane,dot} from '../src/space.js'
const near=(a,b,eps=1e-6)=>assert(Math.abs(a-b)<eps,a+' != '+b)
const mesh=sections(architecture())
for(const [axis,vals] of Object.entries({
 Y:[.10,.39,.82,1.62,2.8,3.75,4.4,4.95,5.3,5.71,6.12,6.49],
 X:[-5.3,-3.15,-.1,1.02,3.81,5.47],
 Z:[-4.35,-2.55,0,3.28,4.47],
 W:[-3.8,-1.64,-.28,0,.28,1.64,3.8],
 R:[0,18,30,42,78,89,90,93,135,160,180]
})){
 for(const value of vals){
   const q=scan(axis,value),v=plane(internalPose(axis,value,0,0))
   near(dot(q.n,v.n),1);near(v.offset,q.offset)
   const n=mesh.slice(q,'all',false),pt=mesh.geom.attributes.position.data.array
   assert(n>0,axis+value)
   for(let i=0;i<24*n;i+=8){
     near(q.n[0]*pt[i]+q.n[1]*pt[i+1]+q.n[2]*pt[i+2]+q.n[3]*pt[i+3],q.offset,3e-6)
     if(axis!=='R')near(pt[i+'XYZW'.indexOf(axis)],value,3e-6)
   }
 }
 let s=settings(axis)
 for(let i=0;i<14000;i++){
   s=cycle(s,1/56,2)
   assert(s.value>=s.lo-.00001&&s.value<=s.hi+.00001)
 }
}
for(let i=0;i<duration*30;i++){
 const s=guidePose(i/30)
 assert(s.value>=s.lo-.001&&s.value<=s.hi+.001)
}
console.log('41 scan poses, four fixed coordinates, YW rotation and cyclic playback verified')
const b=await chromium.launch({headless:true,channel:'chrome',args:['--ignore-gpu-blocklist','--enable-unsafe-swiftshader','--no-first-run']})
try{
 const page=await b.newPage({viewport:{width:1366,height:768},offline:true})
 page.setDefaultTimeout(9000)
 const errors=[]
 page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,230))})
 page.on('pageerror',e=>errors.push(e.message));page.on('request',r=>{if(r.url().startsWith('http'))errors.push('External request')})
 const wait=()=>page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve(true)))))
 const tap=async selector=>{await page.locator(selector).click();await wait()}
 const key=async k=>{await page.keyboard.press(k);await wait()}
 const read=async()=>page.evaluate(()=>scanTest.inspect())
 const fill=async val=>{await page.locator('#scanRange').fill(String(val));await wait()}
 const snap=async name=>page.screenshot({path:'Axis/preview/'+name+'.jpg',quality:95})
 await page.goto(pathToFileURL('Meridian-Axis.html').href+'#test')
 await page.waitForFunction(()=>window.scanTest)
 assert.equal((await read()).axis,'Y')
 await fill(1.62)
 near((await read()).value,1.62)
 await key('Space')
 await page.waitForFunction(()=>scanTest.inspect().value>1.77)
 await key('Space')
 const max=(await read()).value
 await tap('#reverseScan');await tap('#rate');await tap('#runScan')
 await page.waitForFunction(t=>scanTest.inspect().value<t-.1,max)
 await tap('#runScan');assert.equal((await read()).playing,false)
 await tap('#markToggle');assert(!(await read()).guides)
 await tap('#markToggle')
 const spot=async name=>tap('[data-spot="'+name+'"]')
 for(const a of ['X','Z','W','R','Y']){
   await tap('[data-dir="'+a+'"]')
   assert.equal((await read()).axis,a)
   await spot('all');await fill(a==='R'?86:.6);assert((await read()).count>0)
   if('XYZ'.includes(a)){
     await tap('#showMore');assert((await read()).detail)
     await tap('#showMore')
   }
   await spot('inside')
   assert.equal((await read()).spot,'inside')
   await fill(a==='R'?55:1.2)
   await spot('all')
 }
 await spot('tree');await fill(2.74)
 assert((await read()).count>0)
 await tap('#showMore');assert((await read()).detail)
 await spot('wall');await fill(1.62)
 await snap('manual')
 const rot=(await read()).yaw
 await page.mouse.move(670,360);await page.mouse.down();await page.mouse.move(779,410,{steps:5});await page.mouse.up();await wait()
 assert.notEqual((await read()).yaw,rot)
 await page.mouse.wheel(0,-83);await page.waitForFunction(()=>scanTest.inspect().zoom>1.06)
 await tap('#orbitHome');near((await read()).yaw,rot)
 await tap('#film')
 await page.waitForFunction(()=>scanTest.inspect().playing)
 await fill(18)
 assert.equal((await read()).axis,'Y')
 near((await read()).value,1.62)
 await fill(40);assert.equal((await read()).spot,'tree')
 await fill(50);assert.equal((await read()).spot,'inside')
 await tap('#film');await spot('wall')
 await key('Escape');assert(await page.locator('#hud').isVisible())
 await page.keyboard.down('w');await page.waitForFunction(()=>state4.z<2.6);await page.keyboard.up('w')
 const old=await page.evaluate(()=>state4.z)
 await key('y');await fill(3.37);await tap('#scanExit')
 near(old,await page.evaluate(()=>state4.z))
 await tap('#openScan');await key('Space')
 for(let [width,height] of [[1920,1080],[1280,720],[1024,768],[820,1024],[390,844],[320,675],[844,390],[600,360]]){
   await page.setViewportSize({width,height});await wait()
   const errors=await page.evaluate(()=>[...document.querySelectorAll('#scan button,#scanRange,#sideText,#sourcePanel,#insight')].flatMap(el=>{
     const r=el.getBoundingClientRect()
     if(!r.width||!r.height)return []
     if(r.left< -1||r.right>innerWidth+1||r.top< -1||r.bottom>innerHeight+1)return [el.id||el.innerText]
     return []
   }))
   assert.deepEqual(errors,[],width+'px')
 }
 await page.setViewportSize({width:1280,height:720})
 await page.goto(pathToFileURL('Meridian-Axis.html').href)
 await page.waitForFunction(()=>!document.getElementById('boot'))
 assert(await page.locator('#scan').isVisible())
 await page.waitForFunction(()=>Number(document.querySelector('#scanRange').value)>.3)
 await key('Space')
 await tap('#scanExit');await key('y')
 assert(await page.locator('#scan').isVisible())
 assert.deepEqual(errors,[])
 console.log('Offline Chromium: controls, views, playback, preserved game pose, 8 layouts and release autoplay passed')
}finally{await b.close()}