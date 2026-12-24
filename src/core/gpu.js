// The graphics card: shaders, textures, passes

import { CH, CHARS, CW, GC, GR, H, W, WB } from '../art/paint.js';
import { BH, BW, BX, BY } from '../art/sprites.js';
import { game } from './game.js';
import { $ } from './util.js';

// GPU
export const cv = $('cv');
export const gl = cv.getContext('webgl2', {
  antialias: false,
  alpha: false,
  powerPreference: 'high-performance',
});
if (!gl) {
  $('tip').textContent = 'This needs WebGL 2, which this browser has turned off.';
  throw new Error('no webgl2');
}
const COMMON = `#version 300 es
precision highp float;precision highp int;precision highp sampler2D;
uniform sampler2D uFar,uCol,uNrm,uSpr,uOcc,uLight,uScene,uOv,uB1,uB2,uGly,uFont,uSrc;
uniform vec4 uEnt[16];uniform vec4 uBox[16];uniform float uDrop[16];uniform float uRound,uFill;uniform int uEn;uniform float uSky;uniform vec2 uCam2;uniform float uT;uniform float uRich,uFr,uRain,uFx;uniform vec2 uBeam;uniform sampler2D uRad,uGi,uVol,uCell,uGv,uFq;uniform vec4 uFs;uniform sampler2D uBk,uAir;uniform int uMode;uniform vec2 uR;out vec4 o;
const ivec2 S=ivec2(${W},${H});
struct G{vec3 c;float e;vec3 n;float h;float gl;int id;int vd;};
vec4 fq(vec2 f){return texture(uFq,f/vec2(S));}
float by4(ivec2 p){int x=p.x&3,y=p.y&3;int m[16]=int[16](0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5);return(float(m[y*4+x])+.5)/16.;}
// Flame color runs from soot red to near white, in hard steps
vec4 flameC(vec4 q,float di){float t=clamp(q.x,0.,1.3)*5.6+(di-.5)*.8;if(t<1.)return vec4(0);vec3 k=t<2.?vec3(.42,.035,.006):t<3.?vec3(1.25,.17,.015):t<4.?vec3(1.75,.46,.04):t<5.4?vec3(2.1,.92,.12):vec3(2.5,1.7,.55);if(q.z>q.x*.5)k=vec3(k.b*1.1+k.g*.12,k.r*.62+k.g*.4,k.r*.6+k.g*.25);return vec4(k*.8,t<2.?.36:t<3.?.66:.88);}
vec4 enc(vec3 c){return vec4(sqrt(clamp(c,0.,6.)/6.),1.);}vec3 dec(vec4 c){return c.rgb*c.rgb*6.;}
float hs(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hs(i),hs(i+vec2(1,0)),f.x),mix(hs(i+vec2(0,1)),hs(i+1.),f.x),f.y);}
vec3 mist(vec2 f){vec2 w=f-uCam2*.45;float a=ns(w*.018+vec2(uT*.05,uT*.012)),b=ns(w*vec2(.04,.055)-vec2(uT*.07,0.)),d=ns(w*.11+uT*.06);float m=smoothstep(.2,.95,a*.6+b*.32+d*.18);
 vec3 c=mix(vec3(.012,.019,.044),vec3(.045,.075,.15),m)+uSky*vec3(.5,.62,1.1)*(m*m*1.1+.03);vec2 v=(f-uCam2*.3)/19.;vec2 vi=floor(v),vf=fract(v)-vec2(hs(vi+3.),hs(vi+9.));if(hs(vi)>.93&&m<.6)c+=vec3(1.,.5,.16)*.5*step(length(vf*19.),.9)*(.6+.4*sin(uT*2.+vi.x*7.));return c;}
G getG(ivec2 p){p=clamp(p,ivec2(0),S-1);vec4 a=texelFetch(uCol,p,0),b=texelFetch(uNrm,p,0);G g;g.c=a.rgb*a.rgb;g.e=a.a;g.h=b.b*255.;
 vec2 n=(b.rg*255.-128.)/127.;g.n=vec3(n,sqrt(max(0.,1.-dot(n,n))));g.gl=b.a;g.id=-1;int mk=int(b.a*255.+.5);g.vd=mk==3?1:0;float by=float(p.y)+g.h-.5;if(mk==3||mk==4){by=-1.;g.gl=0.;}
 for(int i=0;i<uEn;i++){vec4 e=uEnt[i];ivec2 q=p-ivec2(floor(e.x),floor(e.y+uDrop[i]))+ivec2(${BX},${BY});if(float(q.x)<uBox[i].x||float(q.y)<uBox[i].y||float(q.x)>uBox[i].z||float(q.y)>uBox[i].w)continue;float ey=e.y+max(0.,float(q.y-${BY}));if(uDrop[i]>0.)ey=e.y;float fl=texelFetch(uSpr,ivec2(i*${BW}+q.x,q.y+${BH}),0).b*255.,lz=-1.; // someone lying down: every pixel knows its own spot on the floor, and low things, or the edge of what they lie against, never cover them
  if(fl>.5&&uDrop[i]<=0.){ey=e.y+(fl-128.)*.5;lz=max(0.,ey-e.y-float(q.y-${BY}));if(g.id<0&&g.vd==0&&(g.h<6.||by-ey<7.))ey=max(ey,by);}if(ey<by)continue; // a leg stuck out toward us lies on the floor, not behind it
  vec4 s=texelFetch(uSpr,ivec2(i*${BW}+q.x,q.y),0);
  if(s.a>.5){by=ey;g.c=s.rgb*s.rgb;g.e=s.a>.9?1.5:0.;g.h=lz>=0.?lz:max(0.,float(${BY}-q.y));vec2 m=texelFetch(uSpr,ivec2(i*${BW}+q.x,q.y+${BH}),0).rg*2.-1.;float mz=sqrt(max(0.,1.-dot(m,m)));g.n=uRound>.5?normalize(vec3(m.x,mz*.8+.12,.38-m.y*.75)):normalize(vec3(float(q.x-${BX})/8.*1.1,.75,.4));g.gl=0.;g.id=i;g.vd=0;}}
 return g;}
`;
// A big map's still lights are worked out once and kept in a picture (deep/glow.js). It's just looked up here
const BIG = W > 480;
const OC = 'float oc(vec2 p){return texelFetch(uOcc,clamp(ivec2(p),ivec2(0),S-1),0).r*255.;}';
const CONE =
  'float cone(vec2 v){float l=length(v);return smoothstep(.74,.95,dot(v,uBeam)/max(l,.01))*smoothstep(3.,16.,l);}';
const FS = {
  // What every surface sends back out: its color times the light on it, plus anything that glows.
  rad: `void main(){ivec2 p=ivec2(gl_FragCoord.xy)*2;vec3 c=vec3(0);for(int i=0;i<4;i++){ivec2 q=p+ivec2(i&1,i>>1);G g=getG(q);if(g.vd==1)continue;float m=max(g.c.r,max(g.c.g,g.c.b))+.02;vec3 a=mix(g.c,g.c/m*min(m,.8),.45);c+=a*min(dec(texelFetch(uLight,q,0)),4.)+g.c*g.e*2.6;vec4 v=texelFetch(uOv,q,0);c=mix(c,c+v.rgb*v.rgb*2.2,v.a);if(uFs.w*uFs.x>.5)c+=flameC(fq(vec2(q)),.5).rgb*.8;}o=vec4(c*.25,1);}`,
  // Bounced light: each spot looks around in every direction and gathers what the lit surfaces send its way.
  gi: `uniform int uRays;uniform float uMix;${OC}
vec3 rd(vec2 q){return texture(uRad,q/vec2(S)).rgb;}
void main(){ivec2 pp=ivec2(gl_FragCoord.xy),p=pp*2;G g=getG(p);if(g.vd==1){o=vec4(0,0,0,0);return;}
 vec2 Q=vec2(p)+vec2(.5,g.h+.5);vec3 sum=vec3(0);float jt=hs(vec2(pp)+uFr*vec2(7.13,3.71));
 for(int i=0;i<uRays;i++){float a=(float(i)+jt)/float(uRays)*6.2832;vec2 d=vec2(cos(a),sin(a));float t=2.5*(1.+.5*hs(vec2(pp.yx)+uFr*5.3+float(i)));
  for(int k=0;k<11;k++){vec2 P=Q+d*t;if(P.x<0.||P.y<0.||P.x>=float(S.x)||P.y>=float(S.y))break;float h=oc(P);
   if(h>g.h+2.){float z=min(g.h+3.,h-1.),f=max(0.,(dot(g.n.xy,d)+.55)/1.55);sum+=rd(vec2(P.x,P.y-(d.y<0.?z:h)))*(d.y<0.?1.:.25)*f*2.6/(1.+t/70.);break;}
   vec3 v=normalize(vec3(d*t,h-g.h));float cr=max(0.,(dot(g.n,v)+.42)/1.42);sum+=rd(vec2(P.x,P.y-h))*cr*(.42+.58*clamp(-v.z,0.,1.))/(1.+t/42.);t*=1.42;}}
 sum/=float(uRays)*2.4;vec4 q=texelFetch(uGi,pp,0);o=vec4(mix(q.rgb,sum,abs(q.a*64.-g.h)>3.?max(uMix,.5):uMix),g.h/64.);}`,
  // Light in the air: dust, fog and smoke catch every beam, and anything solid cuts a dark shaft through it.
  vol: `uniform vec4 uLp[24];uniform vec4 uLc[24];uniform int uN,uZ;uniform vec3 uMoon,uFog;uniform vec2 uMd;uniform vec4 uFg[6];uniform float uMix;${OC}${CONE}
void main(){ivec2 pp=ivec2(gl_FragCoord.xy),p=pp*2;G g=getG(p);vec3 v=vec3(0),mo=vec3(0);float j=hs(vec2(pp)+uFr*vec2(3.17,9.31)),j2=hs(vec2(pp.yx)+uFr*vec2(5.7,1.9)),top=54.,z0=g.h,len=(top-z0)/54.;
 for(int k=0;k<uZ;k++){float z=mix(z0,top,(float(k)+j)/float(uZ));vec3 P=vec3(float(p.x)+.5,float(p.y)+z+.5,z);
  float n1=ns(P.xy*.028+vec2(uT*.13,-uT*.05)+z*.03),n2=ns(P.xy*.075-vec2(uT*.2,uT*.07)+z*.05);float den=(.25+1.7*n1*n1+.55*n2)*exp(-z/44.);
  for(int i=0;i<6;i++){vec4 f=uFg[i];if(f.w<=0.)continue;vec2 e=P.xy-f.xy;den+=f.z*exp(-dot(e,e)/(f.w*f.w)-z/60.);}
  for(int i=0;i<uN;i++){vec3 d=uLp[i].xyz-P;float D=length(d),R=uLp[i].w,cn=1.;if(i==0){float q=cone(-d.xy);R=mix(60.,225.,q);cn=mix(.2,8.,q);}if(D>R)continue;float at=1.-D/R;at*=at;at/=1.+D*D/(i==0?5200.:1500.);
   float sh=1.;for(int m=0;m<9;m++){vec3 q=P+d*(float(m)+j2)/9.;if(oc(q.xy)>q.z+.6){sh=0.;break;}}
   if(sh>0.)for(int e=0;e<uEn;e++){if(i==0&&e==0)continue;vec2 c=uEnt[e].xy-vec2(0,1);float t=clamp(dot(c-P.xy,d.xy)/max(1.,dot(d.xy,d.xy)),0.,1.);if(length(P.xy+d.xy*t-c)<4.5&&P.z+d.z*t<(e==1?7.:18.))sh*=.12;}
   v+=uLc[i].rgb*at*sh*den*cn;}
  v+=uSky*vec3(.4,.5,.9)*den*.12*(uRain>0.&&(p.x>207||p.y<48)?1.:.15);}
 if(uMoon.r>0.)for(int k=0;k<9;k++){float z=mix(z0,50.,(float(k)+j)/9.),Y=float(p.y)+z,t=(Y-${WB}.)/uMd.y,h=z+t;if(t<0.||h>47.)continue;vec2 w0=vec2(float(p.x)-t*uMd.x,${WB - 1}.-h);vec4 w=texelFetch(uCol,clamp(ivec2(w0),ivec2(0),S-1),0);if(abs(w.a*255.-200.)>=1.)continue;
   vec3 d=vec3(-uMd.x,-uMd.y,1.)*t,P=vec3(float(p.x),Y,z);float sh=1.;for(int m=1;m<9;m++){vec3 q=P+d*(float(m)-j2)/9.;if(q.y>${WB + 1}.&&oc(q.xy)>q.z+.6){sh=0.;break;}}
   vec2 c=uEnt[0].xy-P.xy;float tt=clamp(dot(c,d.xy)/max(1.,dot(d.xy,d.xy)),0.,1.);if(length(d.xy*tt-c)<4.5&&P.z+d.z*tt<18.)sh*=.1;mo+=w.rgb*w.rgb*sh*(.55+.8*ns(vec2(float(p.x),Y)*.05+uT*.15));}
 v=v/float(uZ)*len*.17*(.5+uFog*4.)+mo/9.*uMoon*.17;o=vec4(mix(texelFetch(uVol,pp,0).rgb,v,uMix),1);}`,
  // Pick a letter for each cell by matching the shape of the light falling across it.
  cell: `void main(){ivec2 k=ivec2(gl_FragCoord.xy),b=k*ivec2(${CW},${CH});vec4 y=texelFetch(uGly,k,0);int gi=int(y.r*255.+.5),fl=int(y.g*255.+.5);
 bool vo=getG(b+ivec2(3,4)).vd==1;if(vo){float w=ns(vec2(k)*vec2(.16,.3)+vec2(uT*.12,0.));gi=w>.62?95:w>.46?94:0;}
 if(fl==2){float w=ns(vec2(k)*vec2(.5,.9)+vec2(uT*.7,-uT*.5));gi=w<.36?13:w<.62?94:95;}
 float s[6];float mx=0.,mn=9.;for(int i=0;i<6;i++){vec3 c=vec3(0);for(int j=0;j<4;j++)c+=dec(texelFetch(uScene,b+ivec2((i%2)*3+(j&1)*2,min(7,(i/2)*3+(j>>1))),0));s[i]=pow(dot(c*.25,vec3(.35,.5,.15)),.5);mx=max(mx,s[i]);mn=min(mn,s[i]);}
 float ct=(mx-mn)/(mx+.05),tone=clamp(mx*1.05,0.,1.);int old=int(texelFetch(uCell,k,0).r*255.+.5),best=gi;float bc=1e9;
 float keep=.55*(1.-smoothstep(.3,.75,ct))*smoothstep(.1,.26,tone)*(1.-.45*smoothstep(.7,1.,tone));if(fl==2||vo)keep=.6;
 for(int g=0;g<${CHARS.length};g++){vec4 a=texelFetch(uGv,ivec2(g,0),0),e=texelFetch(uGv,ivec2(g,1),0);if(a.a<.5&&g!=gi)continue;float cs=0.;
  float v[6]=float[6](a.r,a.g,a.b,e.r,e.g,e.b);for(int i=0;i<6;i++){float w=tone*tone*mix(1.,(s[i]-mn)/(mx-mn+.001),smoothstep(.12,.4,ct)),q=v[i]-w;cs+=q*q;}
  if(g==gi)cs-=keep;if(g==old)cs-=.07;if(cs<bc){bc=cs;best=g;}}
 vec2 gr=vec2(s[1]+s[3]+s[5]-s[0]-s[2]-s[4],s[4]+s[5]-s[0]-s[1])/(mx*3.+.1);o=vec4(float(best)/255.,float(fl)/255.,clamp(gr*.5+.5,0.,1.));}`,
  light: `uniform vec4 uLp[24];uniform vec4 uLc[24];uniform int uN;uniform vec3 uAmb,uMoon;uniform vec2 uMd;${OC}${CONE}
void main(){ivec2 p=ivec2(gl_FragCoord.xy);G g=getG(p);if(g.vd==1){o=vec4(0,0,0,1);return;}vec3 Q=vec3(gl_FragCoord.x,gl_FragCoord.y+g.h,g.h)+g.n*1.6;
 vec2 j=vec2(hs(gl_FragCoord.xy),hs(gl_FragCoord.yx+71.))-.5;float j0=hs(gl_FragCoord.xy+17.);
 bool ri=uRich>.5,ic=ri&&g.id<0&&abs(g.gl*255.-140.)<1.;vec3 sum=uAmb*(ri?.5:1.)*(.8+.4*g.n.z)+uSky*vec3(.34,.42,.75)*max(.15,dot(g.n,normalize(vec3(-.5,.35,.8))));if(g.id>=0)sum+=uFill*vec3(.95,.93,1.08)*(.35+.65*max(0.,dot(g.n,normalize(vec3(-.45,.6,.65)))));
 for(int i=0;i<uN;i++){vec3 L=uLp[i].xyz;float r=uLp[i].w;vec3 d=L-Q;float D=length(d),cn=1.;if(i==0&&ri){float q=cone(-d.xy);r=mix(104.,230.,q);cn=mix(.55,2.1,q);}if(D>r)continue;
  float at=1.-D*D/(r*r);at*=at;at/=1.+D*D/(ri?(cn>1.?5200.:950.):2600.);at*=cn*(ri?1.45:1.);d.xy+=j*uLc[i].w;float nd=ic?.5:max(0.,(dot(g.n,d/D)+.32)/1.32),s=1.;
  if(nd>0.){int n=int(clamp(length(d.xy)/3.,3.,44.));for(int k=0;k<n;k++){vec3 q=Q+d*(float(k)+j0)/float(n);if(oc(q.xy)>q.z+.6){s=0.;break;}}
   for(int e=0;e<uEn;e++){if(e==g.id||(i==0&&e==0))continue;vec2 c=uEnt[e].xy-vec2(0,1);float t=clamp(dot(c-Q.xy,d.xy)/max(1.,dot(d.xy,d.xy)),0.,1.);float z=Q.z+d.z*t;s*=1.-.88*(1.-smoothstep(3.,5.,length(Q.xy+d.xy*t-c)))*step(z,e==1?7.:17.);}}
  sum+=uLc[i].rgb*at*(nd*s+(ri?.03:.085));
  // a bright edge on anyone standing between you and a light
  if(ri&&g.id>=0&&s>.2&&!(i==0&&g.id==0)){vec2 e=normalize(vec2(d.x,d.y-d.z*.6)+.01);if(getG(p+ivec2(round(e*1.3))).id!=g.id)sum+=uLc[i].rgb*at*s*(d.y<0.?2.2:.7);}}
 if(ri){vec3 b=vec3(0);float w=0.;vec2 h=gl_FragCoord.xy*.5-.5;ivec2 i0=ivec2(floor(h));for(int v=-1;v<=2;v++)for(int u=-1;u<=2;u++){ivec2 q=i0+ivec2(u,v);if(q.x<0||q.y<0||q.x>=S.x/2||q.y>=S.y/2)continue;vec4 t=texelFetch(uGi,q,0);vec2 e=vec2(q)-h;float k=exp(-dot(e,e)*.55)*(abs(t.a*64.-g.h)<3.5?1.:.02);b+=t.rgb*k;w+=k;}b/=max(w,.001);sum+=b*mix(.6,1.05,uFx);}
 if(uMoon.r>0.){float t=(Q.y-${WB}.)/uMd.y,z=Q.z+t;vec2 q=vec2(Q.x-t*uMd.x,${WB - 1}.-z);if(t>0.&&z<48.){vec4 w=texelFetch(uCol,ivec2(q),0);
  if(abs(w.a*255.-200.)<1.){vec3 d=vec3(-uMd.x,-uMd.y,1.)*t;float s=1.;for(int k=1;k<30;k++){vec3 m=Q+d*(float(k)-j0)/30.;if(m.y>${WB + 1}.&&oc(m.xy)>m.z+.6){s=0.;break;}}
   vec2 c=uEnt[0].xy-Q.xy;if(g.id!=0){float tt=clamp(dot(c,d.xy)/dot(d.xy,d.xy),0.,1.);if(length(d.xy*tt-c)<4.&&Q.z+d.z*tt<17.)s*=.15;}
   sum+=w.rgb*w.rgb*uMoon*s*(ri&&g.id>=0?1.7:max(.25,dot(g.n,normalize(d))));}}}
 ${BIG ? `vec4 bk=texelFetch(uBk,g.id>=0?clamp(ivec2(p.x,int(uEnt[g.id].y)),ivec2(0),S-1):p,0);float hot=smoothstep(0.,.5,(bk.r-bk.b)/(bk.r+bk.b+.01)),ft=1.-hot*.13*ns(vec2(uT*5.,floor(gl_FragCoord.x*.012)*7.+floor(gl_FragCoord.y*.016)*3.));if(g.id<0)for(int e=0;e<uEn;e++){vec2 v=(Q.xy-uEnt[e].xy+vec2(0,1))*vec2(1.,1.7);ft*=1.-.5*smoothstep(9.,3.,length(v))*step(g.h,3.);}sum=sum*mix(1.,bk.a,.75)+bk.rgb*bk.a*ft*(g.id>=0?.8+.35*g.n.z:1.);` : ''}
 o=enc(sum);}`,
  scene: `uniform vec4 uLp[24];uniform vec4 uLc[24];uniform int uN;uniform vec3 uMoon,uFog;uniform vec2 uMd;
vec3 li(ivec2 p){return dec(texelFetch(uLight,clamp(p,ivec2(0),S-1),0));}
vec2 drops(vec2 f){vec2 r=vec2(0);for(int k=0;k<2;k++){vec2 v=f/vec2(15.,11.)+float(k)*.5,i=floor(v);float h=hs(i+float(k)*31.),t=uT*(.7+.5*h)+h*9.,ph=fract(t);vec2 c=(vec2(hs(i+floor(t)),hs(i+floor(t)+7.))*.5+.25-fract(v))*vec2(15.,15.);float d=length(c),R=ph*7.;r+=c/(d+.1)*sin((d-R)*2.4)*exp(-abs(d-R)*.9)*(1.-ph);}return r;}
float net(vec2 f){vec2 a=f*vec2(.085,.13);float x=ns(a+vec2(uT*.31,uT*.17)),y=ns(a*1.35+vec2(-uT*.27,uT*.21)+9.);return pow(max(0.,1.-abs(x-y)*1.9),9.);}
bool wat(ivec2 q){q=clamp(q,ivec2(0),S-1);return texelFetch(uNrm,q,0).a>.75;}
vec3 mirror(ivec2 p,vec2 f,G g,bool out_){bool w=g.gl>.7,pd=g.gl>.5;vec2 of=vec2(0);if(out_)of+=drops(f)*(pd?1.7:.7);
 if(w)of+=vec2(ns(vec2(f.x*.09,f.y*.33-uT*1.1))-.5,ns(vec2(f.x*.13+uT*.5,f.y*.25))-.5)*6.;else if(!pd)of+=vec2(ns(f*.55)-.5,ns(f*.4+5.)-.5)*vec2(3.5,8.);else of+=(vec2(ns(f*.2+uT*.6),ns(f*.2-uT*.5+4.))-.5)*1.6;
 vec3 c=vec3(0);bool hit=false;for(int e=0;e<uEn;e++){int h=p.y+int(of.y*.4)-int(uEnt[e].y);if(h<1||h>${BY}||uDrop[e]>0.)continue;int x=p.x+int(of.x)-int(uEnt[e].x)+${BX};if(x<0||x>=${BW})continue;vec4 t=texelFetch(uSpr,ivec2(e*${BW}+x,${BY}-h),0);if(t.a>.5){c=t.rgb*t.rgb*(li(ivec2(uEnt[e].xy)-ivec2(0,h))+.06);hit=true;}}
 if(!hit)for(int h=1;h<${BIG ? 86 : 48};h++){ivec2 q=p+ivec2(int(of.x*min(1.,float(h)*.14)),int(of.y*min(1.,float(h)*.1))-2*h);if(q.y<0)break;if(q.x<0||q.x>=S.x)continue;vec4 n=texelFetch(uNrm,q,0);if(n.b>0.&&abs(n.b*255.-float(h))<1.1){vec4 a=texelFetch(uCol,q,0);vec3 k=a.rgb*a.rgb;c=k*(li(q)+.05)+k*a.a*2.1;hit=true;break;}}
 if(!hit&&out_)c=mix(vec3(.003,.005,.012),vec3(.014,.024,.05),ns(f*.03+uT*.05))+uSky*vec3(.5,.62,1.1)*(.1+.75*ns(f*vec2(.09,.16)+uT*.4)*ns(f*.05+3.));
 for(int i=0;i<uN;i++){float dy=f.y-uLp[i].y,dx=abs(f.x-uLp[i].x),R=uLp[i].w>300.?130.:64.;if(dy<1.||dy>R||dx>R*.45)continue;vec4 v=texelFetch(uOv,clamp(ivec2(f.x+of.x,2.*uLp[i].y-f.y+of.y),ivec2(0),S-1),0);if(v.a>.3&&(pd||w))c=max(c,v.rgb*v.rgb*2.2*v.a);
  float a=exp(-dx*dx/(pd?22.:60.)-pow(dy-uLp[i].z,2.)/(pd?420.:900.));c+=uLc[i].rgb*a*(pd?.8:.3)*(1.+of.x*.12)*smoothstep(.0,.25,max(li(p).r,li(p).b));}
 return c;}
void main(){ivec2 p=ivec2(gl_FragCoord.xy);vec2 f=gl_FragCoord.xy;G g=getG(p);vec3 l=li(p);bool ri=uRich>.5,od=uRain>0.&&(p.x>207||p.y<48);
 if(ri&&g.id<0&&g.gl>.75){vec2 e=(vec2(ns(f*.14+uT*.5),ns(f*.14-uT*.45+7.))-.5)*7.;ivec2 q=p+ivec2(e);G k=getG(q);if(k.gl>.75&&k.id<0)g.c=k.c;}
 if(uMode==0){float m=max(l.r,max(l.g,l.b))+1e-4,b=float(((p.x&1)*2+(p.y&1)*3)%4)/4.+.125;float q=(floor(sqrt(m)*13.+b)/13.);l*=q*q/m;}
 ${BIG ? 'if(abs(g.e*255.-200.)<1.&&g.id<0){float q=dot(g.c,vec3(.33));g.c=mix(vec3(q),g.c,1.25);g.e*=1.7;}' : ''}
 vec3 c=g.c*l+g.c*g.e*1.9;
 if(g.vd==1)c=mist(f);
 vec3 c0=c;if(ri&&g.vd==0){
  if(g.gl>.02&&g.id<0){float a=g.gl>.75?.62:g.gl>.5?.95:g.gl>.3?.34:g.gl*.35;c=c*(g.gl>.5&&g.gl<.75?.4:g.gl>.75?.72:1.)+mirror(p,f,g,od)*a;}
  
  else if(uRain==0.){float n=0.;int b=p.y+int(g.h);for(int i=1;i<4;i++){n+=wat(ivec2(p.x,b+i*6))?1.:0.;}if(n>0.&&g.h>1.)c+=g.c*(l+.12)*vec3(.5,1.25,1.3)*net(f*1.15+vec2(0,g.h))*n*.4*exp(-g.h/26.);}
  if(g.id<0&&abs(g.gl*255.-140.)<1.){float v=net(f*vec2(1.4,1.9)-uT*vec2(3.6,2.)),d=ns(f*.3);c+=l*vec3(.12,.5,.85)*(.1+.35*d+v*.45)+pow(hs(floor(f)),40.)*l*2.5*step(.6,sin(uT*2.+hs(f.yx)*6.3));}
 vec3 ad=max(c-c0,vec3(0));c=min(c,c0)+ad*uFx/(1.+dot(c0+ad*.5,vec3(.3,.5,.2))*.9);
 }else if(g.gl>0.&&g.id<0){bool w=g.gl>.7;float rp=w?(ns(vec2(f.x*.09,f.y*.33-uT*1.1))-.5)*7.:(hs(f)-.5)*1.5;vec3 rf=vec3(0);
  for(int h=1;h<46;h++){ivec2 q=p+ivec2(int(rp*min(1.,float(h)*.12)),-2*h);if(q.y<0)break;G k=getG(q);if(k.h>0.&&abs(k.h-float(h))<1.1){rf=k.c*(li(q)+.05)+k.c*k.e*1.6;break;}}
  c+=rf*g.gl*(w?.75:g.gl>.5?.95:.3);
  for(int i=0;i<uN;i++){vec2 d=f+vec2(rp*1.6,0)-vec2(uLp[i].x,uLp[i].y+uLp[i].z);float a=exp(-d.x*d.x/30.-d.y*d.y/520.);c+=uLc[i].rgb*a*g.gl*(w?.55*smoothstep(.3,.75,ns(vec2(f.x*.12,f.y*.5-uT*1.6)))+.1:.07);}
  if(w){float k=ns(vec2(f.x*.11+uT*.25,f.y*.3-uT*.35))*ns(vec2(f.x*.17-uT*.3,f.y*.42+uT*.2));c+=l*vec3(.35,.8,.9)*smoothstep(.42,.6,k)*.42;}}
 if(g.gl>.75&&g.id<0){int up=9,sd=9;for(int i=1;i<7;i++){if(up>8&&!wat(p-ivec2(0,i)))up=i;if(sd>8&&i<4&&(!wat(p+ivec2(i,0))||!wat(p-ivec2(i,0))||!wat(p+ivec2(0,i))))sd=i;}
  float wv=ns(vec2(f.x*.16,uT*.7))*2.2;if(up<4)c*=.28;else if(float(up)<4.6+wv*.6)c+=(l+.05)*vec3(.5,.8,.82)*.75;else if(sd<2)c+=(l+.05)*vec3(.4,.7,.74)*.55;
  float gl=ns(vec2(f.x*.06+uT*.12,f.y*.42-uT*.22))*ns(vec2(f.x*.11-uT*.16,f.y*.5));c+=l*vec3(.55,.85,.9)*smoothstep(.5,.62,gl)*.4;}
 vec4 ov=texelFetch(uOv,p,0);${BIG ? 'if(ov.a>.94&&ov.a<.998)c=ov.rgb*ov.rgb*(l+.05);else ' : ''}c=mix(c,ov.rgb*ov.rgb*2.3,ov.a);
 // fire and smoke: in front of whatever stands behind where it's burning, behind whatever stands in front
 if(uFs.w>.5){vec4 q=fq(f);float bs=q.w/(q.x+q.y+.001),sb=g.id>=0?uEnt[g.id].y:g.vd==1?0.:float(p.y)+g.h,fr=smoothstep(sb-6.,sb-2.,bs),di=by4(p);
  float s=1.-exp(-q.y*2.3);s=floor(s*7.+di)/7.;c=mix(c,(vec3(.25,.24,.27)+q.x*vec3(.5,.16,.03))*(l*.7+.1),clamp(s,0.,1.)*.84*fr*(g.id>=0?.6:1.)*uFs.y);
  vec4 k=flameC(q,di);k.a*=step(.5,fr)*uFs.x*(g.id>=0?.86:1.);c=mix(c,k.rgb,k.a);}
 for(int i=0;i<uN;i++){vec2 d=f-vec2(uLp[i].x,uLp[i].y-uLp[i].z);c+=uLc[i].rgb*(exp(-length(d)/9.)*.09+exp(-length(d)/34.)*.022);}
 float fg=ns(f*vec2(.022,.04)+vec2(uT*.1,uT*.03))*ns(f*.05-vec2(uT*.07,0.));c+=uFog*fg*l*(ri?.4:.75);
 if(ri){vec2 u=f/vec2(S),e=1.1/vec2(S);vec3 hz=(texture(uVol,u+e).rgb+texture(uVol,u-e).rgb+texture(uVol,u+vec2(e.x,-e.y)).rgb+texture(uVol,u+vec2(-e.x,e.y)).rgb)*.25;c+=hz*uFx*(g.id>=0?.3:1.)/(1.+dot(c+hz*.6,vec3(.3,.5,.2))*1.1);}
 ${BIG ? `{vec3 a=texture(uAir,f/vec2(S)).rgb*(.45+1.1*ns(f*.035+vec2(uT*.1,-uT*.06))*(.6+.8*ns(f*.11-vec2(uT*.13,uT*.05))));c+=a*(g.id>=0?.45:1.)/(1.+dot(c+a*.5,vec3(.3,.5,.2))*.8);}` : ''}
 if(uMoon.r>0.&&!ri){vec3 b=vec3(0);float jj=hs(f);for(int k=0;k<14;k++){float h=(float(k)+jj)*3.4,t=(f.y+h-${WB}.)/uMd.y,z=h+t;if(t<0.||z>47.)continue;vec4 w=texelFetch(uCol,clamp(ivec2(f.x-t*uMd.x,${WB - 1}.-z),ivec2(0),S-1),0);if(abs(w.a*255.-200.)<1.)b+=w.rgb*w.rgb;}c+=b/14.*uMoon*.07*(.65+.7*ns(f*.07+uT*.2));}
 o=enc(c);}`,
  blur: `uniform vec2 uDir;uniform float uTh;void main(){vec2 s=vec2(textureSize(uSrc,0)),uv=gl_FragCoord.xy/uOut;vec3 c=vec3(0);float w=0.;for(int i=-6;i<=6;i++){float g=exp(-float(i*i)/14.);vec3 v=dec(texture(uSrc,uv+uDir*float(i)/s));c+=max(vec3(0),v-uTh)*g;w+=g;}o=enc(c/w);}`,
  final: `uniform vec2 uCam;uniform float uS,uVh;uniform float uMk[16];
uniform vec3 uTone;
vec3 beyond(vec2 f){vec2 f0=floor(f),i=floor(f/uR),q=f0-i*uR;if(i!=vec2(0)&&hs(i+4.)>.5)q.x=uR.x-1.-q.x;vec4 a=texelFetch(uFar,ivec2(q),0);vec2 od=max(max(-f,f-uR),vec2(0));float d=length(od),far=smoothstep(0.,420.,d);vec3 mi=mist(f);if(a.a<.25)return mi;
 vec3 l=uTone*1.5+vec3(.035,.035,.05);vec2 g=floor(f/120.);for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){vec2 k=g+vec2(x,y);float h=hs(k+17.);if(h<.45)continue;vec2 v=(f0-(k+.2+.6*vec2(hs(k+2.),hs(k+5.)))*120.)*vec2(1.,1.35);l+=mix(vec3(1.,.55,.24),uTone*7.,step(.8,h))*exp(-dot(v,v)/2300.)*(.5+.09*sin(uT*(5.+h*4.)+h*40.))*(.6+.4*h);}
 vec3 m=a.rgb*a.rgb,c=m*l*mix(.8,.5,far)+m*max(0.,a.a-.51)*1.1;return mix(c,mi,.1+.3*far)+vec3(.004,.004,.007);}
bool sp(int i,ivec2 q){if(q.x<0||q.y<0||q.x>=${BW}||q.y>=${BH})return false;return texelFetch(uSpr,ivec2(i*${BW}+q.x,q.y),0).a>.5;}
float gm(int i,vec2 u){vec2 c=vec2(i%16,i/16);return texture(uFont,(c+clamp(u,.02,.98))/vec2(16.,8.)).r;}
uniform vec4 uTh[16];uniform vec2 uTk[16];uniform int uTn;
bool own(ivec2 q,vec4 h,float ty){vec2 f=vec2(q)+.5;if(abs(f.x-h.x-.5)>h.z)return false;if(ty>.5)return abs(f.y-h.y)<=h.w&&texelFetch(uOv,q,0).a>.55;float z=texelFetch(uNrm,q,0).b*255.;return z>0.&&abs(f.y+z-h.y)<=h.w;}
void main(){vec2 f=vec2(gl_FragCoord.x,uVh-gl_FragCoord.y)/uS+uCam;ivec2 p=ivec2(floor(f));vec2 uv=f/vec2(S);vec3 bl=dec(texture(uB1,uv))*.55+dec(texture(uB2,uv))*.6;vec3 c=vec3(0);
 if(p.x>=0&&p.y>=0&&p.x<int(uR.x)&&p.y<int(uR.y)){vec2 ff=fract(f)-.5,aa=clamp(ff*uS+sign(ff)*(.5-.5*uS),-.5,.5);float hx=0.;if(uFs.w*uFs.z>.5){float he=min(1.,fq(f+vec2(0,9)).x+fq(f+vec2(0,18)).x)*step(fq(f).x,.2);hx=floor((ns(vec2(f.x*.1,f.y*.24+uT*9.))-.5)*he*3.6+.5);}vec3 px=dec(texture(uScene,(vec2(p)+vec2(hx,0)+.5+aa*step(vec2(.5)-.5/uS,abs(ff)))/vec2(S)));ivec2 k=p/ivec2(${CW},${CH});vec2 u=(f-vec2(k*ivec2(${CW},${CH})))/vec2(${CW},${CH});
  vec4 y=texelFetch(uGly,k,0);int gi=int(y.r*255.+.5),fl=int(y.g*255.+.5);
  vec3 av=vec3(0);float oa=0.;ivec2 b=k*ivec2(${CW},${CH});for(int i=0;i<6;i++){ivec2 q=b+ivec2(1+(i%2)*3,1+(i/2)*3);av+=dec(texelFetch(uScene,q,0));oa=max(oa,texelFetch(uOv,q,0).a);if(uFs.w*uFs.x>.5)oa=max(oa,step(.3,fq(vec2(q)).x));}av/=6.;
  bool vo=getG(p).vd==1;if(vo){float w=ns(vec2(k)*vec2(.16,.3)+vec2(uT*.12,0.));gi=w>.62?95:w>.46?94:0;}
  if(fl==2){float w=ns(vec2(k)*vec2(.5,.9)+vec2(uT*.7,-uT*.5));gi=w<.36?13:w<.62?94:95;}
  bool ri=uRich>.5;vec2 gr=vec2(0);if(ri){vec4 z=texelFetch(uCell,k,0);gr=(z.ba-.5)*2.;if(uMode==1)gi=int(z.r*255.+.5);}
  if(uMode==0){c=px;if(fl>0&&getG(p).id<0)c+=av*gm(gi,u)*(fl==2?.16:.6);}
  else{G g=getG(p);if(g.id>=0||texelFetch(uOv,p,0).a>.9&&oa<.2)c=px*1.1;else{
   if(oa>.25){float n=hs(vec2(k)+floor(uT*9.));float m=max(av.r,max(av.g,av.b));gi=m>1.6?(n<.5?32:6):m>.8?(n<.5?10:62):m>.3?(n<.5?94:7):14;}
   float a=gm(gi,u);float m=max(av.r,max(av.g,av.b))+.001;if(ri){float em=dot(gr,vec2(gm(gi,u-vec2(.09,0))-gm(gi,u+vec2(.09,0)),gm(gi,u-vec2(0,.07))-gm(gi,u+vec2(0,.07))));c=px*(vo?.75:.2)+av*.05+a*(av*1.3+px*1.55+av/m*.02)*(1.-clamp(em*2.2,-.9,.6));}
   else c=px*(vo?.75:.17)+av*.05+a*(av*2.7+av/m*.03);}}}
 else{c=beyond(f);if(uMode==1){vec2 k=floor(f/vec2(${CW}.,${CH}.));vec2 u=f/vec2(${CW}.,${CH}.)-k;vec3 v=beyond((k+.5)*vec2(${CW}.,${CH}.));float n=hs(k);int gi=n<.3?14:n<.55?94:n<.8?7:3;c=c*.45+v*gm(gi,u)*1.5;}}
 if(f.x>=0.&&f.y>=0.&&f.x<uR.x&&f.y<uR.y){float e=min(min(f.x,uR.x-f.x),min(f.y,uR.y-f.y)),w=1.-smoothstep(4.,72.,e);if(w>0.&&getG(p).id<0)c=mix(c,max(c,beyond(f)),w);}
 for(int i=0;i<uTn;i++){vec4 h=uTh[i];if(abs(f.x-h.x)>h.z+3.||f.y>h.y+h.w+3.||f.y<h.y-h.w-34.||own(p,h,uTk[i].x))continue;if(own(p+ivec2(1,0),h,uTk[i].x)||own(p-ivec2(1,0),h,uTk[i].x)||own(p+ivec2(0,1),h,uTk[i].x)||own(p-ivec2(0,1),h,uTk[i].x)){float k=uTk[i].y;c=mix(c,mix(vec3(1.,.62,.18),vec3(1.7,1.35,.7),k),clamp(k*1.1,.0,1.));}}
 // Who's who: enemies are ringed in red, and anyone behind scenery shows through it
 for(int i=0;i<uEn;i++){float m=uMk[i];if(m<.05)continue;ivec2 q=p-ivec2(floor(uEnt[i].x),floor(uEnt[i].y+uDrop[i]))+ivec2(${BX},${BY});if(float(q.x)<uBox[i].x-2.||float(q.y)<uBox[i].y-2.||float(q.x)>uBox[i].z+2.||float(q.y)>uBox[i].w+2.)continue;bool ally=m>5.;vec3 k=ally?vec3(.06,.55,2.3):vec3(1.9,.1,.05);if(ally)m-=6.;
  if(sp(i,q)){if(getG(clamp(p,ivec2(0),S-1)).id<0){vec3 t=texelFetch(uSpr,ivec2(i*${BW}+q.x,q.y),0).rgb;c=mix(c,t*t*1.1+k*.16,.72);}continue;}
  if(getG(clamp(p,ivec2(0),S-1)).id>=0)continue;
  bool a=sp(i,q+ivec2(1,0))||sp(i,q-ivec2(1,0))||sp(i,q+ivec2(0,1))||sp(i,q-ivec2(0,1));bool far=sp(i,q+ivec2(1,1))||sp(i,q+ivec2(-1,1))||sp(i,q+ivec2(1,-1))||sp(i,q-ivec2(1,1))||sp(i,q+ivec2(2,0))||sp(i,q-ivec2(2,0))||sp(i,q+ivec2(0,2))||sp(i,q-ivec2(0,2));
  if(a)c=mix(c,k*(uFill>0.?.62:1.),min(1.,.8*m));else if(far)c=mix(c,k,(uFill>0.?.07:.3)*min(1.,m));}
 vec2 od=max(max(-f,f-uR),vec2(0));c+=bl*exp(-(od.x+od.y)/7.);c=1.-exp(-c*1.6);c=pow(c,vec3(.56));c=mix(c,c*c*(3.-2.*c),.45);float lm=dot(c,vec3(.3,.59,.11));c=max(vec3(0),mix(vec3(lm),c,1.14));vec2 v=gl_FragCoord.xy/vec2(uVw,uVh)-.5;c*=1.-dot(v,v)*.55;c+=(hs(gl_FragCoord.xy)-.5)/200.;o=vec4(c,1);}`,
};
FS.blur = 'uniform vec2 uOut;' + FS.blur;
FS.final = 'uniform float uVw;' + FS.final;
export const mk = (t, s) => {
  const h = gl.createShader(t);
  gl.shaderSource(h, s);
  gl.compileShader(h);
  if (!gl.getShaderParameter(h, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(h));
  return h;
};
const progs = {};
for (const k in FS) {
  const p = gl.createProgram();
  gl.attachShader(
    p,
    mk(
      gl.VERTEX_SHADER,
      `#version 300 es
void main(){vec2 p=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.);gl_Position=vec4(p,0,1);}`,
    ),
  );
  gl.attachShader(p, mk(gl.FRAGMENT_SHADER, COMMON + FS[k]));
  gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
  progs[k] = { p, u: {} };
}
let cur;
export const use = k => {
  cur = progs[k];
  gl.useProgram(cur.p);
};
export const U = n => (n in cur.u ? cur.u[n] : (cur.u[n] = gl.getUniformLocation(cur.p, n)));
gl.bindVertexArray(gl.createVertexArray());
gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
export const tex = (f = gl.NEAREST) => {
  const t = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, t);
  for (const [a, b] of [
    [gl.TEXTURE_MIN_FILTER, f],
    [gl.TEXTURE_MAG_FILTER, f],
    [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE],
    [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE],
  ])
    gl.texParameteri(gl.TEXTURE_2D, a, b);
  return t;
};
export const put = (t, w, h, d, i = gl.RGBA8, f = gl.RGBA) => {
  gl.bindTexture(gl.TEXTURE_2D, t);
  gl.texImage2D(gl.TEXTURE_2D, 0, i, w, h, 0, f, gl.UNSIGNED_BYTE, d);
};
// Send only the part near the screen. d is the whole picture, k how much smaller than the map it is
export const putPart = (t, w, k, d, f = gl.RGBA) => {
  const q = game.win;
  const [x, y] = [(q[0] / k) | 0, (q[1] / k) | 0];
  gl.bindTexture(gl.TEXTURE_2D, t);
  gl.pixelStorei(gl.UNPACK_ROW_LENGTH, w);
  gl.pixelStorei(gl.UNPACK_SKIP_PIXELS, x);
  gl.pixelStorei(gl.UNPACK_SKIP_ROWS, y);
  gl.texSubImage2D(
    gl.TEXTURE_2D,
    0,
    x,
    y,
    ((q[2] - q[0]) / k) | 0,
    ((q[3] - q[1]) / k) | 0,
    f,
    gl.UNSIGNED_BYTE,
    d,
  );
  for (const n of [gl.UNPACK_ROW_LENGTH, gl.UNPACK_SKIP_PIXELS, gl.UNPACK_SKIP_ROWS]) gl.pixelStorei(n, 0);
};
export const T = {
  uCol: tex(),
  uNrm: tex(),
  uOcc: tex(),
  uSpr: tex(),
  uFar: tex(),
  uGly: tex(),
  uOv: tex(),
  uFont: tex(gl.LINEAR),
};
put(T.uSpr, BW * 16, BH * 2, null);
const fbo = (w, h, f) => {
  const t = tex(f);
  put(t, w, h, null);
  const b = gl.createFramebuffer();
  gl.bindFramebuffer(gl.FRAMEBUFFER, b);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
  return { t, b, w, h };
};
export const HF = gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float');
export const hfbo = (w, h) => {
  if (!HF) return fbo(w, h, gl.LINEAR);
  const t = tex(gl.LINEAR);
  gl.bindTexture(gl.TEXTURE_2D, t);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, w, h, 0, gl.RGBA, gl.HALF_FLOAT, null);
  const b = gl.createFramebuffer();
  gl.bindFramebuffer(gl.FRAMEBUFFER, b);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
  if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) != gl.FRAMEBUFFER_COMPLETE) return fbo(w, h, gl.LINEAR);
  return { t, b, w, h };
};
export const RD = hfbo(W / 2, H / 2);
export const GB = [hfbo(W / 2, H / 2), hfbo(W / 2, H / 2)];
export const VO = [hfbo(W / 2, H / 2), hfbo(W / 2, H / 2)];
export const CE = [fbo(GC, GR, gl.NEAREST), fbo(GC, GR, gl.NEAREST)];
export const FL = fbo(W, H, gl.NEAREST);
export const FSc = fbo(W, H, gl.LINEAR);
export const A1 = fbo(W / 2, H / 2, gl.LINEAR);
export const B1 = fbo(W / 2, H / 2, gl.LINEAR);
export const A2 = fbo(W / 4, H / 4, gl.LINEAR);
export const B2 = fbo(W / 4, H / 4, gl.LINEAR);
{
  const c = document.createElement('canvas');
  c.width = 16 * 30;
  c.height = 8 * 40;
  const x = c.getContext('2d');
  x.fillStyle = '#000';
  x.fillRect(0, 0, c.width, c.height);
  x.fillStyle = '#fff';
  x.font = 'bold 38px Menlo,Consolas,"DejaVu Sans Mono",monospace';
  x.textAlign = 'center';
  x.textBaseline = 'middle';
  [...CHARS].forEach((h, i) => {
    x.save();
    x.beginPath();
    x.rect((i % 16) * 30, (i >> 4) * 40, 30, 40);
    x.clip();
    x.fillText(h, (i % 16) * 30 + 15, (i >> 4) * 40 + 21);
    x.restore();
  });
  gl.bindTexture(gl.TEXTURE_2D, T.uFont);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, c);
  // how much ink each letter has in each sixth of its cell, so letters can be matched to light
  const L = [...CHARS];
  const n = L.length;
  const d = x.getImageData(0, 0, c.width, c.height).data;
  const ink = L.map((h, i) => {
    const v = [0, 0, 0, 0, 0, 0];
    for (let y = 0; y < 40; y++)
      for (let u = 0; u < 30; u++)
        v[(((y * 3) / 40) | 0) * 2 + (u > 14 ? 1 : 0)] +=
          d[(((i >> 4) * 40 + y) * c.width + (i % 16) * 30 + u) * 4];
    return v;
  });
  const m = Math.max(...ink.flat());
  const b = new Uint8Array(n * 8);
  const use = new Set(' .·\'`,-:;~=+*^"/\\|()<>!%#_◊');
  L.forEach((h, i) => {
    for (let k = 0; k < 6; k++) b[((k > 2 ? n : 0) + i) * 4 + (k % 3)] = Math.min(255, (ink[i][k] / m) * 330);
    b[i * 4 + 3] = use.has(h) ? 255 : 0;
  });
  T.uGv = tex();
  put(T.uGv, n, 2, b);
}
export const bind = m => {
  let i = 0;
  for (const n in m) {
    const l = U(n);
    if (l == null) continue;
    gl.activeTexture(gl.TEXTURE0 + i);
    gl.bindTexture(gl.TEXTURE_2D, m[n]);
    gl.uniform1i(l, i++);
  }
  gl.activeTexture(gl.TEXTURE15);
};
export const draw = (f, w, h, k = 0) => {
  gl.bindFramebuffer(gl.FRAMEBUFFER, f);
  gl.viewport(0, 0, w, h);
  // On a big map, only the part near the screen gets worked out. k is how much smaller this picture is than the map
  const q = k && game.win;
  if (q) {
    gl.enable(gl.SCISSOR_TEST);
    gl.scissor(
      (q[0] / k) | 0,
      (q[1] / k) | 0,
      Math.ceil((q[2] - q[0]) / k) + 1,
      Math.ceil((q[3] - q[1]) / k) + 1,
    );
  }
  gl.drawArrays(gl.TRIANGLES, 0, 3);
  if (q) gl.disable(gl.SCISSOR_TEST);
};
