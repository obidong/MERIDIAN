import {settings} from './space.js'
import {clamp} from '../space.js'
const smooth=(a,b,t)=>{const f=clamp((t-a)/(b-a),0,1);return f*f*(3-2*f)}
const mix=(a,b,t)=>a+(b-a)*t
export const duration=54
export const parts=[0,5,11,27,36,46.5,54]
export function guidePose(t){
 const T=clamp(t,0,duration)
 const move=(a,b,u,v)=>mix(u,v,smooth(a,b,T))
 let state
 const make=(axis,spot,value,yaw,pitch,zoom,chapter,note)=>{
   state={...settings(axis,spot),value,yaw,pitch,zoom,chapter,note}
 }
 if(T<5){
   const w=move(.12,1.66,-1.64,0)+move(1.82,3.46,0,1.64)-move(3.76,5,0,1.64)
   make('W','wall',w,-.225,.12,.94,'01　沿 W 翻页','先沿 W 看同一面墙。中门变圆窗，两扇侧窗降低，形成双门。')
 }else if(T<11){
   make('R','wall',move(5.3,10.65,0,90),-.225,.12,.94,'02　交换方向','绕 YW 平面转过 90°，让 W 成为画面里的上下方向。')
 }else if(T<27){
   let y=T<13.8?move(11,13.8,2.7,.10):T<17.6?move(14.2,17.55,.1,1.62):T<21.5?move(18.9,21.45,1.62,2.86):move(22.14,26.91,2.86,5.88)
   const note=T<13.88?'现在只改变高度 Y。沿三条横线看，同一高度会切到不同的门窗。':
      T<15.14?'贴近地面，中门和双门都有开口，圆窗下方仍是墙。':
      T<19.1?'扫过窗台后，中间这层也出现了开口。三处 W 同时可见。':
      T<22.3?'扫到侧窗高度，留意左右两处开口如何与上方连通。':'越过门楣，开口逐渐收拢。继续上移，有些位置已高于墙顶。'
   make('Y','wall',y,-.225,.12,.94,'03　扫描前墙',note)
 }else if(T<36){
   const y=move(27.2,35.73,.4,6.46)
   make('Y','all',y,move(27,36,-.57,.79),move(27,36,.26,.56),1.22,'04　看整座天文台',T<32.85?'旋转观察角度，能看到四面墙围起来的空间。':'扫过横梁后，穹顶和天窗出现在截面里。')
 }else if(T<46.5){
   const y=T<39.5?move(36.43,39.5,.066,1.47):T<43.1?move(39.8,43.05,1.47,3.2):move(43.1,46.42,3.2,5.38)
   make('Y','tree',y,.39,.949,move(37.1,39.62,1.23,2.21)-move(40.75,43.5,0,1.35),'05　树根到树冠',T<40.64?'在 W = −3.80 附近取一薄层。沿 Y 上移，根系收拢成一根主干。':'越过分叉，一个截面分成多个截面。再往上，能切到更多枝叶。')
 }else{
   const y=move(46.68,53.68,.72,3.72)
   make('Y','inside',y,0,.0,.985,'06　站在切片里','固定 X、Z 和 W，只改变高度 Y。画面上方是正 W，下方是负 W。')
 }
 return state
}
export function caption(s){
 if(s.note)return [s.chapter,s.note]
 if(s.spot==='tree')return ['枫树横截面',s.detail?'显示模型沿 W 的完整跨度。长条来自树在这个方向上的延展。':'在 W = −3.80 附近取一层薄片。向上扫，追踪树根、分叉与树冠。']
 if(s.axis==='R')return ['改变扫描方向','0° 时固定 W，90° 时固定 Y。旋转中心位于 Y = 2.70 米、W = 0。']
 if(s.axis==='Y'){
   const v=s.value
   if(s.spot==='inside')return ['视野内的 W','上方朝向星环庭，下方朝向琥珀林。拖动画面可以环顾四周。']
   if(s.spot==='wall')return ['同一高度的三种开口',v<.39?'切面还在窗台下方。看金线与蓝线上的开口。':v<2.24?'切面穿过中间的圆窗。三条横线分别对应三处 W。':v<3.4?'切面穿过两侧小窗，它们和其他 W 上的门洞相连。':v<4.95?'切面越过了两侧小窗，中间的大窗仍在。':'切面接近墙顶，门窗轮廓逐渐消失。']
   return ['沿 Y 扫描',s.detail?'完整视图还包括沿 W 延展的树干、叶片和陈设。':'此刻固定高度，W 成为竖直方向。向上扫到 5 米，观察穹顶。']
 }
 if(s.axis==='W')return ['沿 W 扫描',s.spot==='wall'?'保持熟悉的上下方向，依次观察中门、圆窗和双门。':'在 XYZ 中观察建筑随 W 出现和退去。切到第一人称可以看到完整环境。']
 return ['沿 '+s.axis+' 扫描',s.axis==='X'?'固定左右位置，W 接替 X 成为横向。':'固定前后位置，W 接替 Z 成为纵深方向。']
}