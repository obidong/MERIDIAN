import {start} from './space.js'
// The same camera track drives both the in-game walk and the screen capture.
// Seconds, X, Y, Z, yaw, pitch, vertical field of view, W, XW angle.
export const forestLength=42
const shots=[
 [[0,0,1.62,3.18,0,-.061,58,0,35],
  [1.6,0,1.62,3.18,.077,.026,58,0,35],
  [3,-.065,1.64,2.82,.215,.09,57,-.41,34],
  [4.7,-.18,1.67,2.29,.308,.119,57,-3.72,2],
  [6.8,-.67,1.58,.28,.392,.06,54,-3.8,0]],
 [[6.8,-2.54,1.066,1.13,.65,-.074,51],
  [8.75,-3.04,1.054,-.05,.759,-.13,48],
  [11.45,-3.81,.904,-1.56,.886,-.114,49],
  [13.75,-3.63,1.55,-2.26,1.254,.32,53],
  [16.6,-3.65,2.02,-3.23,1.773,.659,53]],
 [[16.6,-4.08,1.88,-2.1,1.041,.91,57],
  [18.58,-4.35,2.17,-1.78,.751,1.102,58],
  [21.3,-5.09,2.57,-1.41,.27,1.025,56]],
 [[21.3,-7.88,1.43,-3.67,-1.86,.34,49],
  [23.75,-7.36,1.89,-4.32,-2.17,.38,49],
  [26.82,-6.42,2.13,-5.38,-2.72,.37,50]],
 [[26.82,.713,1.64,2.615,-1.03,.449,48],
  [29.89,1.66,2.18,2.514,-1.12,.745,53],
  [32.08,2.02,2.46,2.05,-1.28,.763,49]],
 [[32.08,-.235,.65,-.94,.496,-.07,52],
  [34.38,-.52,1.06,-1.64,.59,.102,50],
  [36.92,-.98,1.82,-2.45,.587,.22,54],
  [39.21,-.43,1.69,.487,.38,.083,56,-3.8,0],
  [40.69,-.12,1.62,2.62,.134,.022,58,-.61,29],
  [42,0,1.62,3.18,0,-.061,58,0,35]]
]
const starts=shots.map(s=>s[0][0])
export function shotAt(t){
 let j=starts.length-1
 while(j>0&&starts[j]>t)j--
 return j
}
function hermite(row,k,j,s){
 const a=row[j],b=row[j+1],before=row[Math.max(0,j-1)],after=row[Math.min(row.length-1,j+2)]
 const read=v=>v[k]??(k===7?-3.8:0)
 const diff=(x,y)=>(read(y)-read(x))/(y[0]-x[0])
 const m=(x,y,z)=>x===y||y===z?diff(x,z):diff(x,y)*diff(y,z)<=0?0:2/(1/diff(x,y)+1/diff(y,z))
 const v0=m(before,a,b),v1=m(a,b,after)
 return read(a)+(read(b)-read(a))*(3.-2.*s)*s*s+(b[0]-a[0])*s*(1-s)*((1-s)*v0-s*v1)
}
export function woodlandPose(seconds){
 const t=Math.max(0,Math.min(forestLength,seconds)),shot=shotAt(t),row=shots[shot]
 let j=0;while(j+2<row.length&&row[j+1][0]<=t)j++
 const v=(t-row[j][0])/(row[j+1][0]-row[j][0])
 const at=k=>hermite(row,k,j,v)
 const p=start()
 p.x=at(1);p.y=at(2);p.z=at(3);p.yaw=at(4);p.pitch=at(5);p.fov=at(6);p.w=at(7);p.rot.XW=at(8)
 p.time=t+4.17
 return p
}
export function forestCaption(t){
 return ['斜切进入琥珀林','树根与分叉','林下仰视','绕树观察','逆光下的红枫','林间石径'][shotAt(t)]
}