import {surfaces} from './surface.js'
// All passes render linear HDR values. Frame maps slice coordinates into XYZW.
const basis=`
uniform mat4 frame4;
uniform vec4 planeN;
uniform float offset4;
vec3 project4(vec4 p){return (p*frame4).xyz;}
`
export const vertex=basis+`
attribute vec4 paint;
attribute vec3 span;
#ifdef CUT_PRISM
attribute float cutW;
#endif
varying vec4 vC;
varying vec3 vP,vN,vS;
varying float vW;
varying vec2 vU;
uniform float tick;
void main(){
 vC=paint;vU=uv;
 vec3 p=position;
 #ifdef CUT_PRISM
   vW=cutW;
 #else
   float flow=smoothstep(.015,.12,abs(planeN.w));
   if(paint.a==6.||paint.a==16.||paint.a==17.){
     float h=smoothstep(1.45,6.9,p.y);
     vec2 g=vec2(sin(p.y*.93+p.z*.66+tick*.94),cos(p.x*.97+p.y*.46+tick*1.39));
     float swish=sin(1.34*tick+p.z*.66+p.x*.79)+.42*sin(tick*.74+p.y*.61);
     p.xz+=flow*h*(g*vec2(.054,.029)+vec2(.051,.026)*swish);
     if(paint.a==6.){
       float rustle=sin(dot(position,vec3(7.3,9.1,4.2))+tick*3.3);
       p.y+=flow*uv.y*(.020*rustle+.011*swish);
       p.x+=flow*uv.y*.018*swish;
     }
   }
   if(paint.a==9.||paint.a==18.||paint.a==20.){
     float gust=sin(position.z*1.92+position.x*1.13+tick*1.86)+.42*cos(4.27*position.x+3.07*tick);
     p.xz+=vec2(.118,.062)*gust*min(pow(max(.0,p.y),1.24),1.)*flow;
   }
   vW=(offset4-dot(p,planeN.xyz))/planeN.w;
 #endif
 vP=p;vN=normal;
 #ifdef ARCH
   vS=vec3(1.,1.,0.);
   vU=vec2(.277*p.x+.151*p.y+.13*vW, .218*p.z+.47*p.y-.191*vW);
 #else
   float w=vW-span.z*(.054*p.x+.027*p.z);
   vS=vec3(w-span.x,span.y-w,span.z);
 #endif
 gl_Position=projectionMatrix*viewMatrix*vec4(project4(vec4(p,vW)),1.);
}
`
const mask=`

varying float vW;
varying vec4 vC;
varying vec3 vP,vN,vS;
varying vec2 vU;
vec3 checkCut(){
 if(min(vS.x,vS.y)<-.00002||abs(vW)>5.68) discard;
 return vec3(1.);
}
`
export const shadowFrag=mask+`
void main(){checkCut();gl_FragColor=vec4(1.);}
`
const shade=basis+`
uniform mat4 lightVP;
uniform sampler2D shadowTex;
uniform vec3 eye,sun,localEye;
uniform float eyeW;
uniform float night,tick,skyMix,auroraLevel;
float phaseAt(float w){return skyMix<0.?smoothstep(1.13,3.43,w):skyMix;}
uniform sampler2D fleck;
float depthTest(vec3 t,vec2 o){
 return step(t.z,texture2D(shadowTex,t.xy+o).r);
}
vec3 shadowPos(vec3 at){
 return (lightVP*vec4(at,1.)).xyz*.5+.5;
}
float visibility(vec3 at,float bias){
 vec3 t=shadowPos(at);
 if(any(greaterThan(abs(t.xy-.5),vec2(.5))))return 1.;
 t.z-=bias;
 vec2 f=fract(t.xy*2048.-.5);
 t.xy-=f/2048.;
 vec2 o=vec2(1./2048.,0.);
 return mix(mix(depthTest(t,o.yy),depthTest(t,o.xy),f.x),
            mix(depthTest(t,o.yx),depthTest(t,o.xx),f.x),f.y);
}
float pow2(float a){return a*a;}
vec3 lightColor(){return mix(vec3(4.63,2.53,1.13),vec3(.43,.78,1.3),night);}
`
export const materialFrag=mask+shade+surfaces+`
 // The walkable W interval ends at ±5. Use a narrow rim beyond that limit.
 // Fine ruled lines on the swept faces help read distance along W.
 float wRim=5.68-abs(vW);
 float width=max(.001,fwidth(vW));
 vec3 trim=mix(vec3(.99,.49,.13),vec3(.24,.77,.95),phase);
 float line=1.-smoothstep(.0,width+.009,abs(fract(vW+.5)-.5));
 float reveal=1.-smoothstep(.06,.82,abs(planeN.w));
 color*=mix(1.,.44+.56*smoothstep(0.,1.19,wRim),reveal);
 if(k==3)color*=1.-reveal*.83;
 float hatch=texture2D(fleck,vec2(vW*.57,dot(vP,vec3(.34,.71,.62)))).g;
 color*=1.+(hatch-.53)*reveal*.3;
 color+=trim*(.123*line*reveal*step(width,.2)+1.88*exp(-wRim*41.));
 float dist=distance(sliceP,localEye);
 float fog=1.-exp(-.0044*dist);
 color=mix(color,mix(vec3(.78,.502,.255),vec3(.093,.27,.485),phase),fog);
 float edge=min(vS.x,vS.y);
 if(vS.z>.5&&edge<.056&&vC.a!=6.&&vC.a!=9.&&vC.a<16.){
   color+=mix(vec3(1.,.41,.08),vec3(.22,.85,1.),phase)*1.76*exp(-edge*66.);
 }
 gl_FragColor=vec4(color,1.);
}
`
export const screenVert=`
varying vec2 vU;
void main(){vU=uv;gl_Position=vec4(position.xy,0.,1.);}
`
const rays=`
varying vec2 vU;
uniform mat3 orient;
uniform vec2 screenSize;
uniform vec2 frustum;
vec3 ray(){return orient*vec3((vU*2.-1.)*frustum,-1.);}
`
export const skyFrag=rays+shade+`
uniform sampler2D ridge,air,water;
float hash(vec2 p){return fract(52.982*fract(dot(p,vec2(.06711056,.00583715))));}
float azimuth(vec3 d){return .5+atan(d.x,-d.z)*.159154943;}
vec3 distant(vec3 dir,float phase,float rough){
 float y=max(dir.y,0.);
 float el=asin(min(y,.9999999));
 float d=length(dir-sun);
 float az=azimuth(dir);
 // Read the integrated density, single scattering and skylight terms.
 // A small directional flow in hemisphere space moves the cloud field.
 float time=tick*.005;
 vec3 wind=normalize(dir+vec3(.052*sin(time),0.,.025*sin(time*1.46))*y);
 vec2 cloudUV=vec2(azimuth(wind),asin(clamp(wind.y,0.,.9999999))*.6366198);
 vec3 vol=textureLod(air,cloudUV,rough).rgb;
 float tau=smoothstep(.022,.19,y);
 vec3 horizon=vec3(1.12,.568,.339);
 vec3 zenith=vec3(.044,.173,.413);
 vec3 clear=mix(horizon,vec3(.073,.29,.581),1.-exp(-6.95*y));
 clear=mix(clear,zenith,smoothstep(.19,.93,y));
 float warm=exp(-2.47*d),aureole=1./(.018+17.*d*d);
 clear+=vec3(1.,.612,.243)*(.68*warm+.023*aureole);
 float opacity=vol.x*tau;
 vec3 body=(vec3(.032,.058,.132)*vol.x+vec3(.17,.257,.345)*vol.z);
 body+=vec3(1.32,.83,.443)*vol.y*(.76+1.3*warm);
 body+=vec3(.36,.17,.067)*vol.x*warm;
 vec3 c=clear*(1.-opacity)+tau*body;
 c=mix(c,horizon+vec3(.65,.49,.225)*warm,.51*exp(-6.5*y));
 c+=vec3(1.,.655,.27)*(.051*aureole+6.*(1.-smoothstep(.019,.022,d)))*(1.-.945*opacity);
 if(phase>0.){
   vec3 sky=mix(vec3(.076,.246,.399),vec3(.002,.009,.044),1.-exp(-5.75*y));
   vec2 starP=vec2(az,el*.16)*vec2(1420.,1420.);
   float s=hash(floor(starP));
   float stars=step(.988,s)*(1.-smoothstep(.0,.276+.15*hash(floor(starP)+1.),length(fract(starP)-.5)));
   sky+=stars*(.62+1.73*hash(floor(starP)-1.))*exp(-rough);
   float folded=.33+.132*sin(az*36.+tick*.09)+.089*sin(az*85.-tick*.07);
   float wave=texture2D(fleck,vec2(az*3.4,y*.042+tick*.013)).r;
   float strands=texture2D(fleck,vec2(az*12.+.016*y,tick*.002+y*.012)).r;
   float ribbon=exp(-abs(folded-y)*8.3)*smoothstep(-.085,.015,y-folded);
   sky+=auroraLevel*mix(vec3(.012,.68,.455),vec3(.13,.15,.71),smoothstep(-.06,.25,y-folded))*wave*(.48+strands)*ribbon;
   sky+=auroraLevel*vec3(.017,.24,.19)*wave*exp(-22.*abs(folded-y));
   vec3 center=normalize(vec3(.241,.401,-1.));
   vec3 side=normalize(cross(center,vec3(0.,1.,0.)));
   vec3 up=cross(side,center);
   vec2 pt=vec2(dot(dir,side),dot(dir,up));
   float r=length(pt);
   if(dot(center,dir)>0.){
    sky+=vec3(.164,.56,.71)*exp(-18.*abs(r-.138));
    vec2 ring=vec2(.912*pt.x+.41*pt.y,-.41*pt.x+.912*pt.y);
    float a=length(ring*vec2(1.,5.12));
    if(r<.139){
      vec3 N=vec3(pt/.139,sqrt(max(.0,1.-r*r/(.139*.139))));
      float band=.34+.69*texture2D(fleck,vec2(.02*N.x,ring.y*2.55)).x;
      sky=vec3(.17,.62,.877)*(band*max(0.,dot(N,normalize(vec3(-.68,.51,.12))))+.13+pow(1.-N.z,3.));
    }
    if(a>.181&&a<.32&&(r>.139||ring.y<0.))sky+=vec3(.49,.85,.962)*(.55+.356*sin(316.*a)+.17*sin(1257.*a))*(a>.285?.33:.9);
   }
   sky=sky*(1.-opacity*.38)+vec3(.025,.055,.118)*vol.z;
   c=mix(c,sky,phase);
 }
 float v=el*1.84;
 if(v<1.){
   vec3 range=textureLod(ridge,vec2(az,v),rough).rgb;
   float h=range.x,depth=range.y;
   // Depth and color are independent of the filtered coverage in B.
   vec3 ground=mix(vec3(.016,.036,.054),vec3(.203,.243,.358),depth*depth);
   ground*=.52+.88*h;
   float snow=smoothstep(.34,.95,h)*smoothstep(.65,.95,depth);
   ground+=vec3(.269,.244,.221)*snow;
   float fog=clamp(.031+depth*.32+.33*exp(-19.*y),0.,1.);
   vec3 glow=vec3(.424,.413,.462)+vec3(.771,.418,.186)*warm;
   vec3 far=mix(ground,glow,fog)+vec3(1.,.51,.182)*.007/(.024+d*d*4.5);
   vec3 moon=vec3(.004,.015,.035)+depth*vec3(.045,.077,.166)*(.69+h*.77)+vec3(.053,.157,.245)*exp(-16.*y);
   moon+=vec3(.06,.115,.22)*snow;
   c=mix(c,mix(far,moon,phase),range.b);
 }
 return c;
}
void main(){
 vec4 ray4=frame4*vec4(normalize(ray()),0.);
 vec3 dir=normalize(ray4.xyz+vec3(.0,.0,-.000001));
 float phase=phaseAt(eyeW+ray4.w*11.);
 vec3 col;
 if(dir.y<0.){
   float t=(-.61-eye.y)/min(dir.y,-.0002);
   vec2 p=eye.xz+dir.xz*t;
   vec2 flow=tick*vec2(-.018,.009);
   vec2 n=texture2D(water,p*.046+flow*.23).rg-.5;
   n+=.58*(texture2D(water,(p+vec2(.18*p.y,.12*p.x))*.119-flow*.62).rg-.5);
   n+=.47*(texture2D(water,p*.46+flow*1.3).rg-.5);
   vec3 N=normalize(vec3(n.x*.058,1.,n.y*.096));
   vec3 reflected=reflect(dir,N);reflected.y=abs(reflected.y);
   float fresnel=.054+.842*pow(clamp(1.+dot(dir,N),.0,1.),4.);
   vec3 waterColor=mix(vec3(.007,.093,.118),vec3(.002,.036,.053),phase);
   col=mix(waterColor,distant(reflected,phase,1.42),fresnel);
   float lobe=length(reflected-sun);
   col+=vec3(1.,.65,.32)*(1.-phase)*(.29*exp(-lobe*lobe*332.)+3.8*exp(-lobe*lobe*2190.));
   float shore=exp(-abs(dir.y)*64.);
   col=mix(col,distant(vec3(dir.x,0.,dir.z),phase,1.1),.85*shore);
 }else col=distant(dir,phase,.14);
 // When the ray looks down W, the ordinary sky direction becomes undefined.
 // Fade to a star field centered on that pole instead of stretching a horizon.
 float pole=smoothstep(.82,.999,abs(ray4.w));
 vec3 poleInk=mix(vec3(.21,.087,.036),vec3(.015,.065,.16),phase);
 float sparks=step(.988,hash(floor(ray4.xz*750.+ray4.yy*217.)));
 col=mix(col,poleInk*(.91+.39*texture2D(fleck,ray4.xy*2.+ray4.zz).r)+sparks*.32,pole);
 gl_FragColor=vec4(col,1.);
}
`

export const postFrag=rays+shade+`
uniform sampler2D hdr,zBuffer,bloom;
float getZ(vec2 uv){
 float d=texture2D(zBuffer,uv).x;
 return 4./(100.-d*99.96);
}
float hash(vec2 p){return fract(52.982*fract(dot(p,vec2(.06711056,.00583715))));}
vec3 aces(vec3 x){
 return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),.0,1.);
}
void main(){
 vec3 col=texture2D(hdr,vU).rgb;
 vec3 dir=ray();
 float z=getZ(vU),rnd=hash(gl_FragCoord.xy);
 vec3 view=normalize(dir);
 float dist=min(18.,z*length(dir));
 float occ=0.;
 if(z<32.){
   vec3 pos=z*dir;
   vec3 a=dFdx(pos),b=dFdy(pos);
   vec3 N=normalize(cross(a,b));
   if(dot(N,dir)>0.)N=-N;
   vec2 o=vec2(cos(rnd*6.283),sin(rnd*6.283));
   for(int i=0;i<12;i++){
     vec2 uv=vU+o*(.031+float(i)*.027)/(frustum*max(.8,z)*2.);
     float l=getZ(uv);
     vec3 dv=orient*vec3((uv*2.-1.)*frustum,-1.)*l-pos;
     float r=length(dv);
     occ+=max(0.,dot(dv,N)/max(.01,r)-.087)*max(0.,1.-r*1.6)*smoothstep(.0,.015,r);
     o=mat2(-.737,.675,-.675,-.737)*o;
   }
 }
 col*=1.-clamp(occ*.171,0.,.65);
 float shaft=0.;
 vec3 P=localEye;
 vec3 src=(lightVP*vec4(P,1.)).xyz*.5+.5;
 vec3 stepS=(lightVP*vec4(view,0.)).xyz*.5*dist/14.;
 vec3 uvw=src+rnd*stepS;
 for(int i=0;i<14;i++){
    shaft+=step(uvw.z,texture2D(shadowTex,uvw.xy).r);
    uvw+=stepS;
 }
 float cosT=max(0.,dot((frame4*vec4(view,0.)).xyz,sun));
 col+=lightColor()*dist*.00015*shaft*(.24+pow(cosT,9.)*.95);
 vec3 glow=texture2D(bloom,vU).rgb;
 col+=glow*.238;
 vec2 d=vU-.5;
 col*=1.07-.89*dot(d,d);
 col=aces(col*.806);
 col=pow(col,vec3(.4545));
 col=mix(vec3(dot(col,vec3(.215,.71,.075))),col,1.074);
 col+=.017*(rnd-.5);
 gl_FragColor=vec4(col,1.);
}
`
export const blurFrag=`
varying vec2 vU;
uniform vec2 axis;
uniform sampler2D img;
uniform float high;
vec3 tap(vec2 p){
 vec3 c=texture2D(img,p).rgb;
 return min(vec3(7.),max(c-vec3(high),vec3(.0)));
}
void main(){
 vec3 c=tap(vU)*.227027;
 c+=(tap(vU+1.3846*axis)+tap(vU-1.3846*axis))*.316216;
 c+=(tap(vU+axis*3.23077)+tap(vU-axis*3.23077))*.07027;
 gl_FragColor=vec4(c,1.);
}
`
export const dustVert=basis+`
uniform float tick,pixelSize;

varying float heat;
void main(){
 vec3 p=position;
 p.y=mod(position.y+tick*.072,6.);
 p.x+=sin(tick*.46+position.y*37.)*.31;
 p.z+=cos(tick*.63+position.x*54.)*.35;
 float w=sin(position.x*71.+position.z*167.)*5.;
 vec4 seed=vec4(p,w);
 float dist4=abs(dot(seed,planeN)-offset4);
 p=project4(seed);
 vec4 mv=viewMatrix*vec4(p,1.);
 gl_Position=projectionMatrix*mv;
 gl_PointSize=clamp(pixelSize*(.009+.007*sin(p.y*41.))/max(.15,-mv.z),1.,6.);
 heat=(1.-smoothstep(.0,1.64,dist4))*smoothstep(.3,2.,-mv.z)*(.48+.39*sin(p.z*56.+tick));
}
`
export const dustFrag=`
uniform float night;
varying float heat;
void main(){
 gl_FragColor=vec4(mix(vec3(1.66,1.12,.4),vec3(.27,1.42,1.96),night),
    heat*(1.-smoothstep(.15,.49,length(gl_PointCoord-.5))));
}
`