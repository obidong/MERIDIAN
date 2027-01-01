import assert from 'node:assert/strict'
import {pathToFileURL} from 'node:url'
import {chromium} from 'playwright-core'
import {start,plane,clearance,SITES,cutCube,move,rad,PLANES,frame,world,local,dot,zero,crossSection,collect} from '../src/space.js'
import {intersects,prismSection} from '../src/prism.js'
import {makeWorld} from '../src/world.js'
import {footprint} from '../src/map.js'
import './structure.mjs'
import {direct,length} from '../src/tour.js'
const state=start()
for(let i=0;i<length*60;i++){
 direct(state,i/60)
 assert(clearance(state.x,state.z,state.w,state.y)>=0)
 for(const [x,z,w] of footprint(state)||[]){
  assert(Math.abs(dot(plane(state).n,[x,state.y,z,w])-plane(state).offset)<1e-8)
  assert(Math.abs(w)<5.0001)
 }
}
for(let a=-60;a<=60;a+=12){
 const p=start();p.rot.XW=a
 for(let i=0;i<24;i++){
  const polygons=cutCube(p,SITES[1],i*.26,.204)
  assert(polygons.length>=4&&polygons.length<=8)
  const all=new Set(polygons.flat(1))
  assert.equal(polygons.flat(1).length,all.size*3)
 }
 assert.equal(cutCube(p,SITES[0],.12,.204).length,0)
 move(p,.45,0)
 assert(Math.abs(p.w-.45*Math.sin(a*rad))<1e-8)
 assert(Math.abs(plane(p).offset)<1e-8)
}
const near=(a,b,eps=1e-8)=>assert(Math.abs(a-b)<eps, a+' != '+b)
const sequence=[0,45,89.99,90,90.01,135,180,-90,-180,360]
for(const name of PLANES)for(const t of sequence){
 const p=start();p.rot[name]=t
 const q=plane(p)
 const i='XYZW'.indexOf(name[0]),j='XYZW'.indexOf(name[1])
 near(q.axes[i][i],Math.cos(t*rad));near(q.axes[i][j],Math.sin(t*rad))
 near(q.axes[j][i],-Math.sin(t*rad));near(q.axes[j][j],Math.cos(t*rad))
 assert(move(p,.11,.15,.076))
 near(plane(p).offset,q.offset)
 assert(move(p,0,0,0,.21))
 near(plane(p).offset,q.offset+.21)
 const pts=footprint(p)
 if(name==='YW'&&Math.abs(t)===90)assert.equal(pts,null)
 else assert(pts.length>2)
}
for(let k=0;k<320;k++){
 const p=start()
 PLANES.forEach((n,i)=>p.rot[n]=180*Math.sin(k*23.35+i*12.512))
 const q=plane(p)
 q.axes.forEach((a,i)=>q.axes.forEach((b,j)=>near(dot(a,b),i===j?1:0)))
 const pt=[.62,2.5,-.8,1.17]
 local(q.axes,world(q.axes,pt)).forEach((s,j)=>near(s,pt[j]))
 const hull=footprint(p,q)
 for(const [x,z,w] of hull||[]){
   near(dot([x,p.y,z,w],q.n),q.offset)
   assert(Math.abs(w)<5.001)
 }
 // Check that every moving hypercube edge intersection is in the slice,
 // and that every geometric vertex belongs to three cell faces.
 const b={...SITES[1],x:p.x,z:p.z}
 const faces=cutCube(p,b,k/7,.204)
 assert(faces.length>=4&&faces.length<=8)
 assert.equal(faces.flat().length,new Set(faces.flat()).size*3)
 assert(faces.flat(2).every(Number.isFinite))
}
const all=makeWorld()
for(const g of all)g.computeBoundingBox()
for(const name of ['XW','YW','ZW'])for(const t of [89.7,90,90.3,-90]){
 const p=start();p.rot[name]=t
 const q=plane(p)
 let vertices=0
 for(const g of all)if(intersects(g,q)){
  const s=prismSection(g,q)
  if(!s)continue
  const {position,cutW}=s.attributes
  for(let i=0;i<position.count;i+=7){
   const pt=[position.getX(i),position.getY(i),position.getZ(i),cutW.getX(i)]
   near(dot(q.n,pt),q.offset,2e-5)
  }
  vertices+=position.count;s.dispose()
 }
 assert(vertices>60)
}
const camera=start();camera.rot.YW=90;camera.z=-1.37;camera.y=3.3
assert(!collect(camera));camera.y=1.455;assert(collect(camera))
console.log('6 planes, 320 mixed orientations, signed 90-degree prism sections passed')
console.log('4D geometry, movement, tour and map passed')
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--ignore-gpu-blocklist','--enable-unsafe-swiftshader','--no-first-run']})
const errors=[],requests=[]
try{
 const page=await browser.newPage({viewport:{width:1440,height:850}})
 page.on('pageerror',e=>errors.push(e.message))
 page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
 page.on('request',r=>{if(r.url().startsWith('http'))requests.push(r.url())})
 const go=async(id)=>page.locator('#'+id).click({timeout:7000})
 const press=async k=>page.keyboard.press(k)
 const snap=async name=>page.screenshot({path:'checks/'+name+'.jpg',quality:95})
 const live=async()=>page.evaluate(()=>({...window.state4}))
 const url=pathToFileURL('Meridian.html').href
 await page.goto(url+'#test');await page.waitForFunction(()=>window.show)
 await page.mouse.move(700,430);await page.mouse.down();await page.mouse.move(774,396,{steps:5});await page.mouse.up()
 assert((await live()).yaw<0)
 await page.mouse.wheel(0,-500)
 await page.waitForFunction(()=>state4.w<-.6)
 await page.keyboard.down('c');await page.waitForFunction(()=>state4.rot.XW>11);await page.keyboard.up('c')
 await press('x');await page.waitForFunction(()=>state4.rot.XW===0)
 await go('reset')
 await press('g')
 assert(await page.locator('#anglebox').isVisible())
 for(let i=0;i<6;i++){
   const name=PLANES[i]
   await press(String(i+1));await go('quarterR')
   await page.waitForFunction(n=>state4.rot[n]===90,name)
   assert.equal((await live()).rot[name],90)
   await go('single');await page.waitForFunction(n=>state4.rot[n]===0,name)
 }
 await go('pair')
 await page.waitForFunction(()=>state4.rot.XW>6&&state4.rot.YZ< -2)
 await go('pair');await go('blend')
 await page.waitForFunction(()=>state4.rot.XW===-38&&state4.rot.YW===21)
 assert(Object.values((await live()).rot).every(k=>k!==0))
 await snap('controls')
 await go('flat');await page.waitForFunction(()=>Object.values(state4.rot).every(n=>n===0))
 await page.locator('#axisZW').fill('90');await page.waitForFunction(()=>state4.rot.ZW===90)
 await page.keyboard.down('w');await page.waitForFunction(()=>state4.w<-.3);await page.keyboard.up('w')
 near((await live()).z,3.18)
 await page.keyboard.down(']');await page.waitForFunction(()=>state4.z<3);await page.keyboard.up(']')
 await go('reset')
 await page.keyboard.down('w');await page.waitForFunction(()=>state4.z<2);await page.keyboard.up('w')
 await go('reset');await go('mini')
 await page.waitForTimeout(100);await snap('map')
 const mp=await page.locator('#bigplot').boundingBox()
 let pixel=()=>page.locator('#bigplot').evaluate(c=>c.toDataURL())
 const before=await pixel()
 await page.mouse.move(mp.x+180,mp.y+100);await page.mouse.down();await page.mouse.move(mp.x+275,mp.y+160,{steps:6});await page.mouse.up()
 assert.notEqual(before,await pixel())
 await page.locator('#destinations button').last().click()
 await page.waitForFunction(()=>document.querySelector('#range').textContent.includes('弦月'))
 await go('help');await snap('guide');await press('Escape')
 await go('groveView')
 await page.waitForFunction(()=>state4.rot.XW>30)
 assert((await page.locator('#tourinfo').textContent()).includes('琥珀林'))
 await page.waitForFunction(()=>state4.w< -3.25,null,{timeout:22000})
 await press('b')
 assert(await page.locator('#tourinfo').isHidden())
 await go('reset')
 await go('tour')
 await page.waitForFunction(()=>state4.z<2.85);await press('s')
 assert(await page.locator('#tourinfo').isHidden())
 await go('reset');await press('h');assert(await page.locator('#hud').isHidden());await press('h')
 await press('r')
 await page.evaluate(()=>window.show())
 const step=async(n,...keys)=>page.evaluate(([n,keys])=>{step4(n,keys);return [state4.x,state4.z,state4.w,state4.found]},[n,keys])
 const setW=async w=>{
  await page.locator('#dimension').fill(String(w))
  await step(60)
 }
 await page.evaluate(()=>show({rot:{YW:89}}))
 await step(60,'KeyC')
 await press('2')
 await step(360,'KeyC')
 assert((await live()).rot.YW>115 && (await live()).rot.YW<132)
 await go('reset')
 await go('gateNeg');await step(120)
 near((await live()).w,-1.64)
 let crossing=await step(222,'KeyW')
 assert(crossing[1]<-6,'Central opening at W=-1.64')
 await go('reset')
 await press('9');await step(120)
 near((await live()).w,1.64)
 crossing=await step(202,'KeyW')
 assert(crossing[1]>-4.18,'Center closed at W=1.64')
 for(const [key,n] of [['KeyA',89],['KeyD',104]]){
  await go('reset');await press('9');await step(120)
  await step(n,key);crossing=await step(202,'KeyW')
  assert(crossing[1]<-5.22,'Pass through the '+key+' gate')
 }
 await go('reset');await press('7');await step(120);await press('8');await step(120)
 near((await live()).w,0)
 console.log('Preset keys and all three gate paths passed')
 let v=await step(110,'KeyW')
 assert.deepEqual(v[3],[false,true,false])
 await setW(-3.8)
 v=await step(84,'KeyA','KeyW')
 v=await step(18,'KeyW')
 console.log('Grove',v);assert.deepEqual(v[3],[true,true,false])
 await step(78,'KeyS','KeyD')
 await setW(3.8)
 const blocked=await live()
 assert(blocked.w> -1.43&&blocked.w<-.5,'Tapered base should stop this W sweep')
 assert(clearance(blocked.x,blocked.z,blocked.w,blocked.y)>=0)
 assert(clearance(blocked.x,blocked.z,blocked.w+.065,blocked.y)<0)
 await step(15,'KeyS')
 await setW(3.8)
 assert(Math.abs((await live()).w-3.8)<.01)
 v=await step(82,'KeyD','KeyW')
 v=await step(33,'KeyW')
 console.log('Night',v);assert.deepEqual(v[3],[true,true,true])
 await step(68)
 assert(await page.locator('#win').isVisible())
 await snap('won')
 await go('again')
 assert.deepEqual((await live()).found,[false,false,false])
 await page.evaluate(()=>resume4())
 for(let [width,height] of [[1920,1080],[1366,768],[850,1150],[390,844],[360,740],[844,390]]){
   await page.setViewportSize({width,height});await page.waitForTimeout(140)
   const bad=await page.evaluate(()=>[...document.querySelectorAll('#hud button,#stick')].filter(el=>{
     const r=el.getBoundingClientRect();return r.left<-1||r.right>innerWidth+1||r.top<-1||r.bottom>innerHeight+1
   }).map(el=>el.id))
   assert.deepEqual(bad,[],width+'px')
   if(width===390||width===844){
     await go('rotate');await page.waitForTimeout(100);await snap('panel'+width);await go('closeRot')
     await snap('size'+width)
     await go('help');await snap('guide'+width);await press('Escape')
   }
 }
 await page.goto(url)
 await page.waitForFunction(()=>!document.getElementById('boot'))
 assert.equal(await page.evaluate(()=>typeof window.show),'undefined')
 assert.deepEqual(requests,[]);assert.deepEqual(errors,[])
 console.log('Chrome file:// passed, all 3 stars collected, inputs, map, victory, restart, 6 viewports. No remote requests or console errors.')
}finally{
 if(errors.length)console.log(errors)
 await browser.close()
}