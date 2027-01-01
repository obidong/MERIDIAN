import fs from 'node:fs'
import assert from 'node:assert/strict'
import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
import {createHash} from 'node:crypto'
import {duration,guidePose} from '../src/scan/film.js'

const width=1920,height=1080,fps=30
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--no-first-run','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--disable-background-timer-throttling','--disable-renderer-backgrounding']})
const folder='Axis/work/scan'
const s=i=>folder+'/'+String(i).padStart(5,'0')+'.jpg'
const preview=process.argv.includes('--preview')
const doc='Meridian-Axis.html'
try{
 const page=await browser.newPage({viewport:{width,height},offline:true})
 const messages=[]
 page.on('pageerror',e=>messages.push(e.message))
 page.on('console',m=>{if(m.type()==='error')messages.push(m.text())})
 page.on('request',r=>{if(r.url().startsWith('http'))messages.push(r.url())})
 await page.goto(pathToFileURL(doc).href+'#test')
 await page.waitForFunction(()=>window.scanTest,null,{timeout:36000})
 await page.addStyleTag({content:`
 #scan{--head:110px;--foot:162px;--g:60px;--side:397px}
 #scan button{transition:none}
 #scan .footKey,.scanActions button,#reverseScan,#rate{display:none!important}
 .scanActions:after{content:'Y 轴扫描   /   54 s';font:18px Georgia,"Microsoft YaHei";color:#9bb8b6;letter-spacing:.12em}
 #scanTitle{font-size:25px;gap:32px}
 #filmChapter{font-size:28px}
 #sideText{font-size:19px;letter-spacing:.03em}
 .directions button span{font-size:21px}
 .indicia{font-size:18px}
 #axisRead{margin-top:14px}
 #stageName{font-size:29px;margin-bottom:17px}
 #runScan{background:transparent;color:var(--sand);width:37px}
 .track{height:53px}
 #ruler span{font-size:18px}
 .scanSide{margin-block:26px 20px}
 #scanBottom{padding-block:10px}
 `})
 await page.mouse.move(2,2)
 await page.evaluate(()=>document.fonts.ready)
 fs.mkdirSync(folder,{recursive:true})
 const timeline=Array.from({length:duration*fps},(_,i)=>guidePose(i/fps))
 const version=()=>createHash('sha256').update(fs.readFileSync(doc)).digest('hex')
 const meta={width,height,fps,frames:timeline.length,source:version()}
 const manifest=folder+'/meta.json'
 if(!preview){
  if(fs.existsSync(manifest))assert.deepEqual(meta,JSON.parse(fs.readFileSync(manifest,'utf8')))
  else fs.writeFileSync(manifest,JSON.stringify(meta))
 }
 const ids=preview?[0,51,100,241,418,546,652,755,901,1031,1110,1237,1335,1463,1563,1619]:timeline.map((_,i)=>i)
 let n=0
 const start=Date.now()
 for(const i of ids){
   const dest=preview?'Axis/preview/v'+i+'.jpg':s(i)
   if(!preview&&fs.existsSync(dest)&&fs.statSync(dest).size>40000)continue
   const {axis,value,lost,visible}=await page.evaluate(t=>{
     scanTest.frame(t,1.3)
     const active=scanTest.inspect()
     return {axis:active.axis,value:active.value,lost:document.getElementById('scene').getContext('webgl2').isContextLost(),visible:document.getElementById('axisValue').textContent}
   },i/fps)
   assert.equal(axis,timeline[i].axis)
   assert(Math.abs(value-timeline[i].value)<1e-7)
   assert.equal(visible,value.toFixed(axis==='R'?1:2).replace('-','−'))
   assert(!lost)
   const bytes=await page.screenshot({type:'jpeg',quality:96,timeout:20000})
   if(messages.length)throw Error(messages.join(' ').slice(0,1100))
   assert(bytes.length>40000&&bytes.readUInt16BE(0)===0xffd8&&bytes.readUInt16BE(bytes.length-2)===0xffd9)
   fs.writeFileSync(dest,bytes);n++
   if(n%180===0||n===1)console.log(i,'of',timeline.length,'elapsed',((Date.now()-start)*.001).toFixed(1))
 }
 if(!preview)fs.writeFileSync('Axis/work/time.json',JSON.stringify(timeline))
 console.log(n,'frames captured, no external requests')
}finally{await browser.close()}