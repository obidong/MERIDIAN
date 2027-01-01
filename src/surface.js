// Material response evaluated in linear light. The filtered fields describe
// machining, wood height and scale-dependent roughness, independent of albedo.
export const surfaces=`
uniform sampler2D oak,rug,chart,alloy,bark;
uniform vec3 live;
const float PI=3.14159265;
float sat(float x){return clamp(x,0.,1.);}
float sqr(float x){return x*x;}
float fifth(float x){return sqr(sqr(x))*x;}
float periodic(vec2 uv){
  vec2 span=fwidth(uv);
  vec2 weave=cos(6.283185*uv)*(1.-smoothstep(vec2(.19),vec2(.59),span));
  return weave.x*(.71+.29*weave.y)+.73*weave.y;
}
// A height gradient on the tangent plane, with footprint-aware filtering.
vec3 bump(vec3 p,vec3 N,float height){
  vec3 dx=dFdx(p),dy=dFdy(p);
  vec3 x=cross(dy,N),y=cross(N,dx);
  float det=dot(dx,x);
  vec3 g=(dFdx(height)*x+dFdy(height)*y)*sign(det)/max(abs(det),1e-8);
  return normalize(N-g*min(1.,.46/max(.001,length(g)))+.00001);
}
vec3 fresnel(vec3 f0,float cosine){
  return mix(f0,vec3(1.),fifth(1.-sat(cosine)));
}
vec3 specular(vec3 N,vec3 V,vec3 L,float r,vec3 f0){
  vec3 H=normalize(V+L+vec3(1e-6));
  float nv=max(.04,dot(N,V)),nl=sat(dot(N,L)),nh=sat(dot(N,H));
  float a=sqr(max(.16,r)),a2=a*a;
  float D=a2/(PI*sqr(nh*nh*(a2-1.)+1.));
  float vis=.5/(nl*(nv*(1.-a)+a)+nv*(nl*(1.-a)+a)+.0002);
  return min(vec3(7.),fresnel(f0,dot(V,H))*(D*vis*nl));
}
// Approximate the reflection of the curved room, windows and broad area lights
// with a box-projected environment. The blur scales with lobe width.
vec3 environment(vec3 P,vec3 R,float rough,float inside,float phase,vec3 L){
  float blur=.025+.52*rough*rough;
  float up=smoothstep(-.23,.57,R.y);
  vec3 outdoors=mix(vec3(.086,.107,.112),vec3(.47,.61,.81),up);
  outdoors+=vec3(1.43,.88,.39)*exp(-abs(R.y-.085)*6.);
  outdoors+=vec3(3.,1.78,.62)*pow(sat(dot(L,R)),12.);
  outdoors*=mix(vec3(1.),vec3(.16,.54,1.16),phase);
  if(inside<.001)return outdoors;
  vec3 c=P-vec3(.0,2.67,.0);
  vec3 box=vec3(5.37,2.72,4.37);
  vec3 inv=sign(R+1e-6)/max(vec3(.00001),abs(R));
  vec3 span=abs(box*inv)-c*inv;
  float len=max(0.,min(span.x,min(span.y,span.z)));
  vec3 H=c+R*len;
  float f=blur*(.4+len);
  float skylight=(1.-smoothstep(.3-f,.37+f,abs(H.x)))*smoothstep(1.7,2.67,H.y);
  float back=1.-smoothstep(1.39-f,1.54+f,length(H.xy-vec2(0.,.38)));
  float front=1.-smoothstep(2.24-f,2.4+f,length(H.xy));
  float window=max(front*smoothstep(3.9,4.33,-H.z),back*smoothstep(3.9,4.33,H.z));
  float side=smoothstep(4.98,5.35,abs(H.x))*(1.-smoothstep(.94-f,1.35+f,abs(H.y)));
  side*=.87+.13*cos(5.67*H.z);
  float sky=max(skylight,max(window,side));
  vec3 room=mix(vec3(.11,.046,.019),vec3(.024,.024,.021),up);
  room+=vec3(.25,.117,.043)*exp(-abs(H.y+2.64)*1.7);
  room+=vec3(.065,.048,.032)*smoothstep(-.42,.11,R.y);
  room+=vec3(.097,.046,.019)*(.48+.52*cos(3.1*H.x+2.6*H.z))*smoothstep(.29,.86,abs(R.y));
  return mix(outdoors,mix(room,outdoors*vec3(1.32,1.18,.92),sat(sky)),inside);
}
vec3 fromLamp(vec3 pos,vec3 N,vec3 R,vec3 diffuse,vec3 f0,float rough,float power){
  vec3 d=pos-vP;
  float d2=dot(d,d);
  vec3 light=normalize(d+vec3(.00001));
  float spread=.027/(.11+d2)+.37*rough*rough*rough*rough;
  float lobe=exp(-max(1.-dot(light,R),0.)/spread);
  vec3 glint=f0*(lobe*1.47/((.28+d2)*(.13+rough*rough)));
  return vec3(1.,.488,.161)*power*(diffuse*(.057+sat(dot(N,light)))/(.14+d2)+glint);
}
void main(){
 checkCut();
 vec3 tint=vC.rgb;
 int k=int(vC.a+.1);
 vec3 V=normalize(eye-vP+vec3(1e-6));
 vec3 sliceP=project4(vec4(vP,vW));
 #ifdef ARCH
   vec3 flatN=normalize(cross(dFdx(sliceP),dFdy(sliceP))+vec3(0.,1e-16,0.));
   if(dot(flatN,localEye-sliceP)<0.)flatN=-flatN;
   vec3 N=(frame4*vec4(flatN,0.)).xyz;
   float normalWeight=length(N);
   N=normalize(N+vec3(0.,.00005,.000001));
 #else
   vec3 N=normalize(vN);
   if(dot(N,V)<0.)N=-N;
   float normalWeight=1.;
 #endif
 vec3 L=sun;
 vec2 st=vP.xz+vec2(.56,1.26)*vP.y+vec2(.12,-.17)*vW;
 vec3 t=texture2D(fleck,st*.213).rgb;
 vec3 f=texture2D(fleck,st*1.76).rgb;
 float rough=.52,metal=0.,height=0.,coat=.04,cloth=0.,bounce=0.,parentAO=1.;
 if(k==1||k==10){
   vec2 uv=vU;
   if(k==10)uv=vec2(.345*vP.x+.045*vP.z,.79*vP.z)+vW*.025;
   vec3 m=texture2D(oak,uv).rgb;
   float tone=smoothstep(.265,.9,m.g);
   tint*=vec3(.59,.53,.48)+m*vec3(.65,.62,.53);
   tint*=.885+.14*t.r;
   height=(m.g-.52)*.0028+f.g*.0004;
   rough=.51-.177*tone+.063*t.r;
   coat=.047;
 }else if(k==2){
   vec2 uv=st*.92;
   #ifndef ARCH
     uv=mix(uv,vU*vec2(1.56,.85),.84);
   #endif
   vec3 alloyTex=texture2D(alloy,uv).rgb;
   float scratches=max(0.,alloyTex.b-.64);
   float age=smoothstep(.59,.97,t.r*.82+.34*alloyTex.b);
   float bronze=smoothstep(.045,.33,tint.r-tint.b);
   tint*=.88+.2*alloyTex.b+.115*f.g;
   tint=mix(tint,tint*vec3(.46,.68,.72),age*bronze*.69);
   metal=.932-.33*age;
   rough=.175+.186*alloyTex.b+.145*age+.085*scratches;
   height=(alloyTex.r+alloyTex.g)*.00024+.00032*f.g+age*.00056;
 }else if(k==4){
   float thread=periodic(vU*vec2(610.,480.));
   tint=texture2D(rug,vU).rgb*(.884+.114*t.g+.04*thread);
   rough=.91;cloth=.12;
   height=.00072*thread+dot(tint,vec3(.0013))+.0015*f.r;
 }else if(k==5){
   tint*=texture2D(chart,vU).rgb*(.89+.18*t.r);
   rough=.84;coat=.016;height=f.r*.00047;
 }else if(k==6||k==19){
   vec2 delta=vU-vec2(.5,.19);
   float u=abs(delta.x),v=delta.y;
   float d=min(u,min(abs(v-u*.67),abs(v-u*2.43)));
   
   float ripple=abs(fract(v*11.6-u*5.64)-.5);
   float rib=1.-smoothstep(.002,.009+min(.19,fwidth(d)),d);
   rib+=.4*(1.-smoothstep(.0,.09,ripple))*sat(1.-25.*fwidth(d));
   tint*=.86+.14*t.r+.19*texture2D(fleck,vU*vec2(.86,.72)).r;
   tint.rb*=1.-.064*sin(vU.x*32.+vU.y*11.);
   tint=tint*(.74+.34*t.r+.14*f.g)+vec3(.17,.156,.032)*rib*(1.-sat(fwidth(d)*8.));
   height=rib*.00023+f.g*.00019;
   rough=.616;coat=.024;
   bounce=k==6?.792:.21;
   parentAO=k==6?.86:1.;
 }else if(k==16){
   vec3 wt=pow(abs(N),vec3(4.));
   wt/=max(.0001,wt.x+wt.y+wt.z);
   vec3 p=vP;
   p.xz+=.058*vec2(sin(p.y*2.18+p.z*3.1),sin(p.x*1.32-p.y*1.7));
   p+=.012*vec3(sin(p.y*5.61+p.x*11.3),cos(p.z*6.12-p.x*2.11),sin(p.x*8.34+p.y*2.2));
   vec2 scale=vec2(1.48,.49);
   vec2 side=smoothstep(vec2(.05),vec2(.81),vU);
   vec3 b=mix(texture2D(bark,p.zy*scale).rgb,texture2D(bark,p.yz*scale).rgb,side.y)*wt.x+
          mix(texture2D(bark,p.xz*scale).rgb,texture2D(bark,p.zx*scale).rgb,side.x)*wt.y+
          mix(texture2D(bark,p.xy*scale).rgb,texture2D(bark,p.yx*scale).rgb,side.x)*wt.z;
   float patina=smoothstep(.62,.934,b.b+.12*f.r);
   float moss=smoothstep(.51,.85,b.b+N.y*.15)*exp(-max(.0,vP.y)*1.43);
   float groove=smoothstep(.23,.7,b.r);
   tint*=.39+.68*b.g+.31*groove+.23*t.r;
   tint=mix(tint,vec3(.51,.525,.37)*(.55+.52*b.g),patina*.51);
   tint=mix(tint,vec3(.29,.38,.123)*(.56+.66*f.g),moss*.89);
   height=.011*b.r+.0026*b.g+.0021*moss;
   rough=.87-.18*b.g;coat=.034;
   parentAO=.97;
 }else if(k==17){
   tint*=.71+.37*f.r+.13*t.g;rough=.76;coat=.013;
 }else if(k==18||k==9){
   float vein=1.-smoothstep(.0,.127,abs(vU.x-.5));
   tint*=.84+.18*t.r+.09*f.g+.081*vein;
   rough=.81;coat=.016;
   height=vein*.00026;
   bounce=k==18?.63:.48;
   parentAO=mix(.61,1.,smoothstep(.025,.35,vP.y));
 }else if(k==20){
   rough=.285;coat=.063;
 }else if(k==21){
   vec3 soil=texture2D(bark,st*.52).rgb;
   tint*=.56+.37*t.r+.29*soil.g+.18*f.g;
   tint=mix(tint,vec3(.26,.32,.13),smoothstep(.48,.87,t.r+.09*f.r));
   height=.019*soil.r+.01*f.r;rough=.97;coat=.014;
 }else if(k==7){
   tint*=.46+.46*t.r+.38*f.g+t.b*.117;
   rough=.75-.33*t.r;
   if(vP.y<.02&&vP.y>-.02&&vC.b>.31){
     vec2 g=vP.xz+vec2(.33*floor(vP.z+.02),.02);
     vec2 j=abs(fract(g)-.5);
     float grout=smoothstep(.48,.5,max(j.x,j.y));
     tint*=1.-.55*grout;
     rough=.34+.074*f.g+.43*grout;
     height-=.004*grout;
   }
   height+=.0028*f.g+.004*t.g;
 }else if(k==8){
    tint*=.68+.28*f.g+.28*t.r;
    height=f.g*.0026+t.r*.003;
    rough=.87;coat=.019;

 }else if(k==11){
    float hide=texture2D(fleck,vU*vec2(1.3,1.06)).g;
    float worndown=smoothstep(.42,.501,max(abs(vU.x-.5),abs(vU.y-.5)));
    tint=tint*(.79+.28*hide+.18*t.r)+vec3(.128,.084,.034)*worndown*hide;
    height=hide*.00084+f.r*.00071;
    rough=.59-.19*hide;coat=.043;
 }else if(k==12){
    float striae=texture2D(oak,vec2(vP.x*.71+vP.z*.5,vP.y*2.5)).r;
    tint*=.56+.39*striae+.2*t.g;
    height=striae*.00081;
    rough=.86;coat=.013;
 }else if(k==13){
    tint*=.55;rough=.083;coat=.18;
 }else if(k==14){
    tint*=.85+.16*f.r+.14*t.r;rough=.215+.12*t.g;coat=.071;height=f.g*.00028;
 }else if(k==15){
    float s=abs(vU.x-.5);
    float vein=1.-smoothstep(.0,.026,s);
    float striae=pow(.5+.5*cos(vU.y*75.-s*19.),8.)*exp(-s*4.);
    tint=mix(tint*(.69+.54*vU.y+.18*f.r),vec3(.52,.57,.17),.51*vein+.23*striae);
    height=(vein+striae*.48)*.00084;rough=.41;
 }
 vec3 col=pow(max(tint,vec3(0.)),vec3(2.12));
 N=bump(vP,N,height);
 float phase=phaseAt(vW);
 float room=(1.-smoothstep(1.74,2.54,abs(vW)))*(1.-smoothstep(4.48,5.8,abs(vP.z)))*(1.-smoothstep(5.35,6.4,abs(vP.x)));
 float nl=sat(dot(N,L))*normalWeight;
 #ifdef ARCH
 float light=visibility(sliceP+flatN*.012,.00022+(1.-nl)*.00039);
 #else
 float light=visibility(sliceP+project4(vec4(N,0.))*.012,.00022+(1.-nl)*.00039);
 #endif
 vec3 R=reflect(-V,N);
 float nv=max(0.,dot(N,V));
 if(bounce>0.){
    nl=mix(nl,.21+.41*abs(dot(N,L)),.76);
    light=.09+.91*light;
 }
 vec3 sky=mix(vec3(.283,.352,.483),vec3(.066,.151,.303),phase);
 vec3 ambient=sky*(.75+.305*N.y)*mix(1.,.258,room);
 float ao=1.-.5*exp(-5.*max(vP.y,0.))*(1.-abs(N.y));
 ao*=1.-.45*room*exp(-3.6*abs(4.22-abs(vP.z)))*abs(N.y);
 ao*=1.-.45*room*exp(-3.6*abs(5.21-abs(vP.x)))*abs(N.y);
 ambient+=vec3(.084,.043,.019)*(.91-N.y*.48)*room;
 ambient+=vec3(.137,.099,.056)*max(0.,-N.z)*room*smoothstep(-2.,4.,-vP.z);
 vec3 diff=col*(1.-metal);
 vec3 f0=mix(vec3(coat),col,metal);
 if(k==13)f0=mix(vec3(.046,.121,.135),vec3(.32,.125,.314),fifth(1.-nv));
 vec3 env=environment(vP,R,rough,room,phase,L);
 vec3 envF=mix(f0,max(vec3(1.-rough),f0),fifth(1.-nv))*(1.-rough*.63);
 vec3 direct=mix(vec3(4.36,2.43,1.13),vec3(.42,.73,1.29),phase)*light;
 vec3 refl=specular(N,V,L,rough,f0);
 vec3 radiance=ambient*diff+env*envF;
 vec3 lamps=vec3(0.);
 if(room>.0){
   lamps+=fromLamp(vec3(-2.493,1.676,-1.723),N,R,diff,f0,rough,1.02);
   lamps+=fromLamp(vec3(sign(vP.x)*3.03,3.376,-2.39),N,R,diff,f0,rough,.82);
   lamps+=fromLamp(vec3(sign(vP.x)*3.68,3.03,2.95),N,R,diff,f0,rough,.69);
   lamps+=fromLamp(vec3(2.86,1.99,3.888),N,R,diff,f0,rough,.63);
   lamps*=room;
 }
 lamps+=fromLamp(vec3(.0,1.5,-2.55),N,R,diff,f0,rough,.28*live.y);
 lamps+=fromLamp(vec3(-2.7,1.52,-5.1),N,R,diff,f0,rough,.98*live.x);
 lamps+=fromLamp(vec3(2.8,1.56,-5.25),N,R,diff,f0,rough,.86*live.z).bgr*vec3(.86,1.7,1.);
 vec3 color=(radiance+lamps)*ao*parentAO+(diff*nl+refl*.86)*direct;
 if(bounce>.0){
   float back=clamp(.5-.5*dot(L,N),.0,1.);
   float facing=sat(dot(-V,L));
   float transmission=(.34+.66*back)*(.36+pow(facing,5.)*.96);
   vec3 sunlight=vec3(1.82,1.54,1.02);
   color+=col*bounce*(transmission*(.17+.83*light)*sunlight+vec3(.16,.112,.062));
 }
 if(k==16||k==17){
   color+=col*vec3(.28,.215,.153)*parentAO;
 }
 if(k==15)color+=pow(sat(dot(-V,L)),3.)*light*diff*vec3(.95,1.18,.66);
 color+=cloth*pow(1.-nv,3.)*(sky+direct*.31)*sqrt(col);
 if(vP.y<.07&&N.y>.81){
   float under=0.;
   float base=length(vP.xz-vec2(0.,-2.55));
   under=max(under,.85*(1.-smoothstep(.53,1.22,base))*live.y);
   under=max(under,.91*(1.-smoothstep(.51,1.27,length(vP.xz-vec2(-2.7,-5.1))))*live.x);
   under=max(under,.91*(1.-smoothstep(.51,1.27,length(vP.xz-vec2(2.8,-5.25))))*live.z);
   float desk=length((vP.xz-vec2(-3.34,-1.68))*vec2(.62,1.1));
   float leg=length(vP.xz-vec2(2.73,-1.07));
   under=max(under,room*(.63*(1.-smoothstep(.26,1.1,desk))+.55*(1.-smoothstep(.07,1.05,leg))));
   color*=1.-under*.95;
 }
 if(k==3){
   float shade=.57+.51*nv+.19*N.y;
   color=col*3.33*shade;
 }
`