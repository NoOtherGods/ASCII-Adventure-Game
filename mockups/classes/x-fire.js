// ---------- Fire and smoke: one sheet of moving air over the whole room. Everything that burns feeds it, everyone who moves stirs it ----------
const Blaze=(()=>{
const N1=W/2,N2=H/2,ok=!!HF,E=new Uint8Array(N1*N2*4);let pr,tx,cu,live=0,puffs=[],gu=[0,0,0,0,0];const was=new WeakMap();
const HEAD=`#version 300 es
precision highp float;precision highp int;precision highp sampler2D;out vec4 o;const vec2 G=vec2(${N1}.,${N2}.);uniform sampler2D uV,uQ,uE,uP,uDv;uniform float uD,uT;
float h1(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float n2(vec2 p){vec2 i=floor(p),f=p-i;f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}
`;
const SRC={
adv:`void main(){vec2 p=gl_FragCoord.xy,v=texelFetch(uV,ivec2(p),0).xy;o=texture(uQ,(p-uD*v)/G);}`,
force:`uniform vec4 uM[16],uB[6],uG;uniform vec2 uA;uniform int uN,uK;
float cu(ivec2 p){return texelFetch(uV,p+ivec2(1,0),0).y-texelFetch(uV,p-ivec2(1,0),0).y-texelFetch(uV,p+ivec2(0,1),0).x+texelFetch(uV,p-ivec2(0,1),0).x;}
void main(){ivec2 p=ivec2(gl_FragCoord.xy);vec2 v=texelFetch(uV,p,0).xy,f=vec2(p);vec4 q=texelFetch(uQ,p,0);
 v.y-=uD*(min(q.x,1.2)*230.+q.y*7.);v+=uD*uA*(.3+min(1.,q.y*2.)+q.x);v.x+=uD*(n2(vec2(f.x*.09,f.y*.09+uT*1.6))-.5)*(q.x*520.+q.y*55.);
 float c=cu(p);vec2 g=vec2(abs(cu(p+ivec2(1,0)))-abs(cu(p-ivec2(1,0))),abs(cu(p+ivec2(0,1)))-abs(cu(p-ivec2(0,1))));g/=length(g)+1e-3;v+=uD*8.*c*vec2(g.y,-g.x);
 for(int i=0;i<uN;i++){vec2 d=(f-uM[i].xy)/vec2(5.,8.);float k=exp(-dot(d,d));v+=(uM[i].zw*1.15-v)*k*min(1.,uD*30.)*min(1.,length(uM[i].zw)*.06);}
 for(int i=0;i<uK;i++){vec2 d=f-uB[i].xy;float l=length(d)+.5;v+=d/l*uB[i].z*exp(-l*l/(uB[i].w*uB[i].w));}
 if(uG.z!=0.||uG.w!=0.){vec2 d=f-uG.xy;v+=uD*uG.zw*exp(-dot(d,d)/5200.);}
 v*=exp(-uD*1.6);if(p.x<1||p.y<1||p.x>${N1-2}||p.y>${N2-2})v*=0.;o=vec4(clamp(v,-240.,240.),0,1);}`,
// x heat, y smoke, z how much of the heat is ghost fire, w where on the floor it came from (so people can stand in front of it)
src:`void main(){ivec2 p=ivec2(gl_FragCoord.xy);vec4 q=max(texelFetch(uQ,p,0),0.),e=texelFetch(uE,p,0);vec2 f=vec2(p);float b=q.w/(q.x+q.y+1e-4),gh=q.z/(q.x+1e-4);
 float t=max(0.,q.x-uD*(.9+q.x*1.15+n2(f*.24+vec2(0,uT*3.))*1.75));q.x=t;
 float s=e.r*1.32*(.25+1.2*n2(vec2(f.x*.4+uT*2.,f.y*.34+uT*7.)));if(s>q.x){q.x=s;b=e.a*331.5;gh=e.b;}
 if(e.g>0.){float w=e.g*uD*4.5*(.4+1.2*n2(f*.13+vec2(uT*.7,uT*.4)));b=mix(b,e.a*331.5,w/(q.x+q.y+w+1e-4));q.y+=w;}
 q.y*=exp(-uD*.8);q.y=min(q.y,1.1);if(p.y<2||p.x<2||p.x>${N1-3})q*=.6;q.z=gh*q.x;q.w=b*(q.x+q.y);o=q;}`,
div:`void main(){ivec2 p=ivec2(gl_FragCoord.xy);o=vec4(.5*(texelFetch(uV,p+ivec2(1,0),0).x-texelFetch(uV,p-ivec2(1,0),0).x+texelFetch(uV,p+ivec2(0,1),0).y-texelFetch(uV,p-ivec2(0,1),0).y));}`,
jac:`float P(ivec2 p){return texelFetch(uP,clamp(p,ivec2(0),ivec2(G)-1),0).x;}void main(){ivec2 p=ivec2(gl_FragCoord.xy);o=vec4((P(p+ivec2(1,0))+P(p-ivec2(1,0))+P(p+ivec2(0,1))+P(p-ivec2(0,1))-texelFetch(uDv,p,0).x)*.25);}`,
grad:`float P(ivec2 p){return texelFetch(uP,clamp(p,ivec2(0),ivec2(G)-1),0).x;}void main(){ivec2 p=ivec2(gl_FragCoord.xy);o=vec4(texelFetch(uV,p,0).xy-.5*vec2(P(p+ivec2(1,0))-P(p-ivec2(1,0)),P(p+ivec2(0,1))-P(p-ivec2(0,1))),0,1);}`};
const go=n=>{cu=pr[n];gl.useProgram(cu.p)},L=n=>n in cu.u?cu.u[n]:cu.u[n]=gl.getUniformLocation(cu.p,n),to=t=>{gl.bindFramebuffer(gl.FRAMEBUFFER,t.b);gl.viewport(0,0,N1,N2);gl.drawArrays(gl.TRIANGLES,0,3)};
const tie=m=>{let i=0;for(const n in m){const l=L(n);if(l==null)continue;gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,m[n]);gl.uniform1i(l,i++)}gl.activeTexture(gl.TEXTURE15)};
const wipe=()=>{if(!tx)return;for(const t of[...tx.v,...tx.q,...tx.p,tx.d]){gl.bindFramebuffer(gl.FRAMEBUFFER,t.b);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT)}puffs=[];gu=[0,0,0,0,0];live=0};
function make(){pr={};for(const n in SRC){const p=gl.createProgram();gl.attachShader(p,mk(gl.VERTEX_SHADER,`#version 300 es
void main(){vec2 p=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.);gl_Position=vec4(p,0,1);}`));gl.attachShader(p,mk(gl.FRAGMENT_SHADER,HEAD+SRC[n]));gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw new Error(n+gl.getProgramInfoLog(p));pr[n]={p,u:{}}}
  const h=()=>hfbo(N1,N2);tx={v:[h(),h()],q:[h(),h()],p:[h(),h()],d:h(),e:tex()};wipe();put(tx.e,N1,N2,E);T.uFq=tx.q[0].t}
// Paint a soft spot of heat or smoke. x,y in room pixels, base is the floor it stands on.
function spot(x,y,rx,ry,heat,smoke,base,g){const X=x/2,Y=y/2,a=Math.max(.8,rx/2),b=Math.max(.8,ry/2),B=Math.max(1,Math.min(255,base/1.3))|0;for(let v=Math.max(0,Math.ceil(Y-b));v<=Math.min(N2-1,Y+b);v++)for(let u=Math.max(0,Math.ceil(X-a));u<=Math.min(N1-1,X+a);u++){const d=((u-X)/a)**2+((v-Y)/b)**2;if(d>1)continue;const j=(v*N1+u)*4,k=1-d*.75,h=heat*k*255,s=smoke*k*255;if(h>=E[j]&&h>0){E[j]=Math.min(255,h);E[j+2]=g?255:0;E[j+3]=B}if(s>E[j+1]){E[j+1]=Math.min(255,s);if(!E[j])E[j+3]=B}}}
function feed(es,t){E.fill(0);let any=0;const F=SHOW.fire,S=SHOW.smoke;
  for(const l of lights)if(l.type=='fire'&&!l.kicked&&l.k>.05){any=1;const y=l.y-l.z+(l.z>12?7:3),k=l.k*(.82+.18*Math.sin(t*3+l.s)),r=l.sz*(l.sz>8?.95:.8);if(F)spot(l.x,y,r,Math.min(4,1.5+l.sz*.2),Math.min(1,.66+l.sz*.02)*k,0,l.y+5,l.g);if(S)spot(l.x,y-14,r*.7,3,0,.1*k,l.y+5)}
  for(let i=0;i<burn.length;i++)if(burn[i]>0){any=1;const x=i%FW*FC+4,y=(i/FW|0)*FC+6,k=Math.min(1,age[i]*3,burn[i]*1.1),q=N(i*1.7,t*1.3,41);if(F)spot(x+(R(i,5)-.5)*4,y,4+3*R(i,3),3,(.55+.7*q*(.4+R(i,3)))*k*(fuel[i]>1?1.2:1),0,y+4,ghost[i]);if(S&&q>.45)spot(x,y-16,4,3,0,.12*k,y+4)}
  if(S)for(let i=0;i<smk.length;i++)if(smk[i]&&!hotT[i]){any=1;const x=tc(i%TW),y=tf(i/TW|0),d=smk[i]>1?1:.6;spot(x+Math.sin(t*.8+i)*3,y+Math.cos(t*.6+i*2)*2-3,10,7,0,.62*d,y+3)}
  for(const u of es)if(u.burning&&u.hp>0&&u.x>0&&!u.drop){any=1;const k=u.weak?.7:1;if(F){spot(u.x-5*k,u.y-3,3.4,3.5,.85*k,0,u.y+1);spot(u.x+5*k,u.y-6*k,3.4,3.5,.8*k,0,u.y+1);spot(u.x,u.y-16*k,4,3,.7*k,0,u.y+1)}if(S)spot(u.x,u.y-20*k,4,3,0,.25,u.y+1)}
  for(const q of art)if(q.p=='fire'&&!q.wait){if(q.k=='comet'){any=1;if(F)spot(q.x,q.y,6,5,1,0,q.y+14);if(S)spot(q.x,q.y,4,3,0,.5,q.y+14)}else if((q.k=='burst'||q.k=='ring'&&(q.r||0)>28)&&!q.fed){q.fed=1;puff(q.x,q.y+4,(q.r||18)*.7,1,q.k=='ring'?150:110)}}
  for(const q of puffs){any=1;const a=q.a/q.l;if(F&&q.h)spot(q.x,q.y,q.r*(1-a*.3),q.r*.6*(1-a*.3),q.h*(1-a*.5),0,q.y+q.r*.6+4,q.g);if(S)spot(q.x,q.y-4,q.r,q.r*.6,0,(q.s==null?.9:q.s)*(1-a*.5),q.y+q.r*.6+4)}
  return any}
const puff=(x,y,r,h,imp,o={})=>{if(puffs.length<10)puffs.push({x,y,r,h,imp,a:0,l:.16,...o})};
const blow=(x,y,a,b,l=.7)=>{gu=[x/2,y/2,a,b,l]};
function step(dt,t,es){if(!ok||!SHOW.fire&&!SHOW.smoke){T.uFq=T.uOv;Blaze.on=0;return}if(!tx)make();
  const any=feed(es,t);live=any?4:live-dt;Blaze.on=live>0?1:0;if(live<=0)return;const d=Math.min(dt,1/30);if(d<=0)return;
  const M=[],B=[];for(const u of es){const p=was.get(u);if(p&&SHOW.bend&&u.x>0&&M.length<64){let a=(u.x-p[0])/2/Math.max(dt,.004),b=(u.y-p[1])/2/Math.max(dt,.004);const l=Math.hypot(a,b);if(l>1.5&&Math.hypot(u.x-p[0],u.y-p[1])<30){const k=Math.min(1,130/l);M.push(u.x/2,(u.y-9)/2,a*k,b*k)}}was.set(u,[u.x,u.y])}
  for(const q of puffs)if(!q.done&&B.length<24){q.done=1;B.push(q.x/2,q.y/2,q.imp,q.r*.8)}puffs=puffs.filter(q=>(q.a+=dt)<q.l);
  put(tx.e,N1,N2,E);const{v,q,p}=tx,sw=a=>a.reverse(),D=()=>{gl.uniform1f(L('uD'),d);gl.uniform1f(L('uT'),t%500)};
  go('adv');D();tie({uV:v[0].t,uQ:v[0].t});to(v[1]);sw(v);
  go('force');D();tie({uV:v[0].t,uQ:q[0].t});const wn=wx&&wx.gust?wx.gust:room.out?[.5,0]:[0,0];gl.uniform2f(L('uA'),wn[0]*26+(N(t*.13,1,95)-.5)*(room.out?30:9),wn[1]*20);gl.uniform1i(L('uN'),M.length/4);if(M.length)gl.uniform4fv(L('uM'),M);gl.uniform1i(L('uK'),B.length/4);if(B.length)gl.uniform4fv(L('uB'),B);gl.uniform4f(L('uG'),gu[0],gu[1],...(gu[4]>0?[gu[2],gu[3]]:[0,0]));gu[4]-=dt;to(v[1]);sw(v);
  go('div');tie({uV:v[0].t});to(tx.d);go('jac');for(let i=0;i<[6,9,12][rich?qual:0];i++){tie({uP:p[0].t,uDv:tx.d.t});to(p[1]);sw(p)}
  go('grad');tie({uV:v[0].t,uP:p[0].t});to(v[1]);sw(v);
  go('adv');D();tie({uV:v[0].t,uQ:q[0].t});to(q[1]);sw(q);go('src');D();tie({uQ:q[0].t,uE:tx.e});to(q[1]);sw(q);T.uFq=q[0].t}
return{ok,on:0,step,puff,blow,wipe}})();
// ---------- Smoke as a rule: it hangs where a fire burned out and just above one still burning. Arrows through it may miss ----------
let smk=new Uint8Array(TW*20),hotT=new Uint8Array(TW*20),smkT=0;
function smokeReset(){smk.fill(0);hotT.fill(0);smkT=0;Blaze.wipe()}
function smokeStep(dt){hotT.fill(0);for(let i=0;i<burn.length;i++)if(burn[i]>0){const k=(i/FW>>1)*TW+(i%FW>>1);if(k<hotT.length)hotT[k]++}
  for(let k=0;k<hotT.length;k++){if(hotT[k]<2){hotT[k]=0;continue}smk[k]=2;if(k>=TW&&(k/TW|0)>4)smk[k-TW]=2}if(!fight&&(smkT+=dt)>2.5){smkT=0;smokeAge()}}
const smokeAge=()=>{for(let k=0;k<smk.length;k++)if(smk[k]&&!hotT[k])smk[k]--};
const smoky=(x,y)=>{const k=(y/TS|0)*TW+(x/TS|0);return!!SHOW.smoke&&smk[k]>0&&!hotT[k]};
// One square of smoke is a 1 in 4 miss, two is half, three or more is 3 in 4. Your own square doesn't count.
const missOver=(a,pts)=>{const s=new Set();for(const[x,y]of pts){const k=(y/TS|0)*TW+(x/TS|0);if(k!=(a.y/TS|0)*TW+(a.x/TS|0)&&smoky(x,y))s.add(k)}return Math.min(3,s.size)*.25};
const missOdds=(a,b)=>{if(!SHOW.smoke)return 0;const n=Math.ceil(Math.hypot(b.x-a.x,b.y-a.y)/4)||1,p=[];for(let i=1;i<=n;i++)p.push([a.x+(b.x-a.x)*i/n,a.y+(b.y-a.y)*i/n]);return missOver(a,p)};
// An arrow that loses its way: past them, and into whatever's behind
async function strayArrow(a,b){const A=Math.atan2(b.y-a.y,b.x-a.x)+(Math.random()<.5?-1:1)*rnd(.13,.22),c=Math.cos(A),s=Math.sin(A);let x=a.x,y=a.y;const far=Math.hypot(b.x-a.x,b.y-a.y)+70;for(let i=0;i<far;i+=3){if(solidAt(x+c*3,y+s*3))break;x+=c*3;y+=s*3}const q=vfx('arrow',a.x,a.y-9,9,{dir:A});sfx('whoosh',a.x);await anim(Math.max(.12,Math.hypot(x-a.x,y-a.y)/480),k=>{q.x=a.x+(x-a.x)*k;q.y=a.y-9+(y-a.y)*k});q.l=.25;sfx('hit',x);pop(b.x,b.y-8,'Missed!','#d8d4e0')}
const inSmoke=(x,y)=>smoky(x,y)?'#b8b4c4':null;
