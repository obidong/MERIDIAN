import {build} from 'esbuild'
import fs from 'node:fs'
import assert from 'node:assert/strict'
const read=f=>fs.readFileSync(f,'utf8')
const file='Meridian.html'
const {outputFiles:[{text:js}]}=await build({entryPoints:['src/main.js'],format:'iife',bundle:true,write:false,minify:true,charset:'utf8',legalComments:'none',target:'es2020'})
const tex={}
for(const [name,file] of Object.entries({oak:'packed/oak.webp',fleck:'packed/fleck.webp',ridge:'packed/range.webp',air:'packed/sky.webp',water:'water.jpg',alloy:'packed/metal.jpg',chart:'packed/chart.webp',rug:'packed/rug.webp',bark:'grove/bark.webp'})){
 const mime=file.endsWith('webp')?'image/webp':file.endsWith('png')?'image/png':'image/jpeg'
 tex[name]='data:'+mime+';base64,'+fs.readFileSync('art/'+file).toString('base64')
}
const woodland=[0,1,2].map(j=>['acer','fibre'].map(k=>fs.readFileSync('art/grove/'+k+j+'.bin').toString('base64')))
const stills={}
for(const id of ['one','window','two','lake','noLights','night','left','right','through']){
 const path='art/guide/'+id+'.webp'
 if(fs.existsSync(path))stills[id]='data:image/webp;base64,'+fs.readFileSync(path).toString('base64')
}
if(process.argv.includes('--release'))assert.equal(Object.keys(stills).length,9)
for(const mode of ['game','lesson','scan']){
 const guide=mode==='lesson',scanFirst=mode==='scan'
 const dest=scanFirst?'Meridian-Axis.html':guide?'折光天文台-四维切片原理.html':file
 const doc=read('src/page.tpl')
 .replace('<title>折光天文台 · MERIDIAN 4D</title>',scanFirst?'<title>折光天文台 · Y 轴扫描</title>':guide?'<title>折光天文台 · 四维切片原理</title>':'<title>折光天文台 · MERIDIAN 4D</title>')
 .replace('<LESSON/>',()=>read('src/lesson.tpl'))
 .replace('<SCAN/>',()=>read('src/scan/player.tpl'))
 .replace('<STYLE/>',()=>'<style>'+read('src/ui.css')+read('src/lesson.css')+read('src/scan/scan.css')+'</style>')
 .replace('<SCRIPT/>',()=>'<!-- Three.js\n'+read('node_modules/three/LICENSE')+'-->\n<script>const woodland='+JSON.stringify(woodland)+',scanFirst='+scanFirst+',lessonFirst='+guide+',stillViews='+JSON.stringify(stills)+',textures='+JSON.stringify(tex)+';\n'+js.replace(/<\/script/gi,'<\\/script')+'</script>')
 fs.writeFileSync(dest,'\uFEFF'+doc,'utf8')
 let bytes=fs.readFileSync(dest)
 assert.equal(bytes.subarray(0,3).toString('hex'),'efbbbf')
 let result=new TextDecoder('utf-8',{fatal:true}).decode(bytes)
 assert(!result.includes('\uFFFD')&&result.includes('折光天文台')&&result.includes('<meta charset="UTF-8">'))
 for(const t of ['立体地图','星轨已合拢','移开一步，避开','四维旋转','法向移动','已到 W 边缘','湖与极光','同一颗橙子','试试斜着切'])assert(result.includes(t),t)
 assert(!/[A-Za-z]:[\\/]Users[\\/]/i.test(result))
 for(const name of ['page.tpl','main.js','space.js','rotation.js'])assert(!read('src/'+name).includes('??'))
 console.log('Verified',dest,bytes.length)
}