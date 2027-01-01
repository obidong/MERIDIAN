import {build} from 'esbuild'
import fs from 'node:fs'
import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
const html=fs.readFileSync('Meridian.html','utf8')
const data=html.slice(html.indexOf('const woodland='),html.indexOf('};',html.indexOf(',textures='))+2)
const js=(await build({stdin:{contents:`
import {createStage} from './src/scan/render.js'
import {settings} from './src/scan/space.js'
import {setup} from './src/view.js'
setup(document.querySelector('canvas'),textures).then(game=>{
 const stage=createStage(game)
 window.show=(a,s,v,y,p,z,d=false)=>{let state=settings(a,s);state.value=v;if(y!=null)state.yaw=y;if(p!=null)state.pitch=p;if(z)state.zoom=z;state.detail=d;stage.render(state);return stage.count}
})`,resolveDir:process.cwd()},bundle:true,write:false,target:'es2020'})).outputFiles[0].text
fs.writeFileSync('Axis/work/proof.html','\uFEFF<!doctype html><meta charset="UTF-8"><style>*{margin:0}canvas{width:100vw;height:100vh;display:block}</style><canvas></canvas><script>'+data+js.replace(/<\/script/gi,'<\\/script')+'</script>')
const b=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader','--no-first-run','--ignore-gpu-blocklist']})
const views=[
 ['Y','wall',.13],['Y','wall',1.62],['Y','wall',2.86],['Y','wall',4.67],['Y','all',.25],['Y','all',1.62],['Y','all',2.87],['Y','all',4.43],['Y','all',5.62],['Y','all',6.1],['Y','tree',.08],['Y','tree',1.5],['Y','tree',2.56],['Y','tree',3.99],['Y','tree',5.14],['X','all',-3.31],['Z','all',-.61],['W','all',0],['R','all',38],['R','all',90],['Y','inside',1.62],['Y','inside',2.8],['Y','inside',4.89],['Y','inside',.26],['Y','all',1.62,-.23,.216,1.07,false],['R','wall',67],['W','wall',0],['W','wall',1.64],['W','all',-3.8],['Z','all',-4.31]
]
try{
const page=await b.newPage({viewport:{width:1280,height:720},offline:true})
const errors=[];page.on('console',m=>{if(m.type()==='error')errors.push(m.text());else if(m.type()==='warn')console.log(m.text().slice(0,230))});page.on('pageerror',e=>{errors.push(e.message);console.log(e.message)})
await page.goto(pathToFileURL('Axis/work/proof.html').href+'#test')
await page.waitForFunction(()=>window.show,null,{timeout:15000})
for(const [i,args] of views.entries()){
 if(process.argv.length>2&&!process.argv.includes(String(i)))continue
 const count=await page.evaluate(sets=>window.show(...sets),args)
 if(errors.length)throw Error(errors.join(' ').slice(0,1700))
 console.log(i,count)
 await page.screenshot({path:'Axis/preview/s'+i+'.jpg',quality:95})
}
}finally{await b.close()}