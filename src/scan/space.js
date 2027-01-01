import {start,plane} from '../space.js'
export const axes={
 Y:{name:'高度',basis:'X · W · Z',range:[.07,6.82],home:.10,unit:'m',rot:'YW',anchors:[.1,.82,1.62,2.8,4.15,5.47,6.04]},
 X:{name:'左右',basis:'W · Y · Z',range:[-5.72,6.16],home:-2.3,unit:'m',rot:'XW',anchors:[-5.36,-3.84,-1.7,0,1.7,3.84,5.36]},
 Z:{name:'前后',basis:'X · Y · W',range:[-5.31,4.76],home:-4.2,unit:'m',rot:'ZW',anchors:[-5.08,-4.35,-2.55,0,2.25,4.35]},
 W:{name:'第四维',basis:'X · Y · Z',range:[-4.33,4.35],home:0,unit:'m',rot:null,anchors:[-3.8,-1.64,0,1.64,3.8]},
 R:{name:'旋转',basis:'X · YW · Z',range:[0,180],home:42,unit:'°',rot:'YW',anchors:[0,30,60,90,120,150,180]}
}

export const targets={
 Y:{all:[0,0,0,25.5],wall:[0,0,-4.67,16.4],tree:[-5.4,-3.8,-2.85,5.65]},
 X:{all:[0,2.9,0,21.5],wall:[0,2.72,-4.56,8.6],tree:[-4.0,3.3,-2.85,7.65]},
 Z:{all:[0,2.6,0,24.2],wall:[0,2.62,0,13.25],tree:[-5.4,3.6,-4,8.1]},
 W:{all:[0,3.1,0,25.9],wall:[0,2.70,-4.67,16.4],tree:[-5.4,3.45,-2.85,7.96]},
 R:{all:[0,0,0,24.4],wall:[0,0,-4.67,16.4],tree:[-5.4,0,-2.85,8.]}
}
export function scan(axis,value){
 const a=axes[axis],p=start()
 p.x=0;p.y=2.70;p.z=0;p.w=0
 if(axis==='R')p.rot.YW=value
 else{
   p[axis.toLowerCase()]=value
   if(a.rot)p.rot[a.rot]=90
 }
 const q=plane(p)
 return {...q,axis,value}
}
export function internalPose(axis,value,yaw,pitch){
 const a=axes[axis],p=start()
 if(axis==='R'){p.rot.YW=value;p.y=2.7}
 else{
   if(a.rot)p.rot[a.rot]=90
   p[axis.toLowerCase()]=value
 }
 p.yaw=yaw;p.pitch=pitch
 p.time=5.24
 return p
}
export function settings(axis,spot='all'){
 if(spot==='tree'&&axis!=='Y')spot='all'
 if(spot==='wall'&&!['Y','W','R'].includes(axis))spot='all'
 const a=axes[axis]
 const range=spot==='tree'?[.015,6.45]:spot==='wall'&&axis==='W'?[-2.32,2.32]:spot==='wall'&&axis==='Y'?[.07,6.04]:a.range
 const value=spot==='tree'?.10:a.home
 return {axis,spot,value,detail:false,guides:true,dir:1,lo:range[0],hi:range[1],pitch:spot==='inside'?.057:spot==='wall'?.15:spot==='tree'?.802:.375,yaw:spot==='inside'?0:spot==='wall'?-.21:spot==='tree'?.34:.52,zoom:1,panX:0,panY:0}
}
export function sectionName(axis,v){
 if(axis==='Y'){
   if(v<.38)return '门槛与树根'
   if(v<1.07)return '窗台与基座'
   if(v<2.23)return '门洞与树干'
   if(v<3.62)return '侧窗与分枝'
   if(v<4.98)return '窗楣与树冠'
   if(v<5.7)return '横梁与拱顶'
   return '穹顶与枝梢'
 }
 if(axis==='W')return v< -2.55?'琥珀林':v>2.55?'星环庭':v<-.94?'中门':v>1.39?'双门':'圆窗'
 if(axis==='X')return v< -4.91?'西侧墙体':v>4.91?'东侧墙体':'侧向剖面'
 if(axis==='Z')return v< -3.67?'入口立面':v>3.89?'后墙':'室内纵深'
 return '绕天文台中心旋转'
}

export function cycle(s,elapsed,rate=1){
 let width=s.hi-s.lo
 let travel=(s.value-s.lo)+(s.dir||1)*elapsed*width*rate/(s.axis==='R'?24:18)
 travel=((travel%(2*width))+2*width)%(2*width)
 const right=travel>width
 if(right)travel=2*width-travel
 return {...s,value:s.lo+travel,dir:(s.dir||1)*(right?-1:1)}
}