// The front page: a campfire outside the inn

import { spr } from '../art/sprites.js';
import { game } from '../core/game.js';
import { T, cv, gl, hfbo, mk, put, tex } from '../core/gpu.js';
import { AC, audio, hiss, sfx, tone } from '../core/sound.js';
import { calm } from '../core/state.js';
import { $, N, R, any, clamp, rnd } from '../core/util.js';
import { size } from '../core/view.js';
import { CLS } from '../heroes/heroes.js';
import { HELLO } from '../run/guests.js';
import { beginRun, newRun, panel, shut } from '../run/run.js';
import { saved } from '../run/save.js';
import { menuOpen } from './hud.js';
import { Brush } from './menu/brush.js';
import { Folk } from './menu/folk.js';
import { Inn } from './menu/inn.js';
import { Land } from './menu/land.js';

// The front page: a campfire outside the inn. The people round the fire are your save.
export const Title = (() => {
  const { TW, TH, FX, GY, FZ, GW, GH, GX, GT, HD, HW, HH, lv } = Brush;
  let on = false;
  let moving = [];
  let drop = 0;
  let puffs = [];
  let tx = null;
  let pr;
  let bufs = null;
  let vw = 0;
  let vh = 0;
  let k = 1;
  let org = [0, 0];
  let born = 0;
  let going = null;
  let seats = [];
  let pt = [0, 0, 0, 0];
  let look2 = [0, 0];
  let aim = [0, 0];
  let emb = [];
  let ov;
  let shot = null;
  let passer = null;
  let logT = 0;
  let tap = null;
  let chirp = 0;
  // --- the people: sat on a log, in their own clothes ---
  const FRW = 48;
  const FRH = 28;
  const FW = FRW * HD;
  const FH = FRH * HD;
  let atlas;
  let small;
  function sit(slot, c, flip) {
    const O = (x, y, p) => {
      x = slot * FRW + (flip ? FRW - 1 - x : x);
      const j = (y * FRW * 6 + x) * 4;
      if (x < 0 || y < 0 || y >= FRH) return;
      small[j] = p[0];
      small[j + 1] = p[1];
      small[j + 2] = p[2];
      small[j + 3] = 255;
    };
    if (!c) return;
    const r = CLS[c].row;
    const px = (x, y) => {
      const j = ((r + 2) * 20 + y) * 64 * 4 + x * 4;
      return spr[j + 3] ? [spr[j], spr[j + 1], spr[j + 2]] : null;
    };
    const leg = px(8, 17) || [60, 54, 80];
    const boot = px(8, 19) || [40, 30, 40];
    const D = 17;
    for (let y = 0; y < 17; y++)
      for (let x = 0; x < 16; x++) {
        const p = px(x, y);
        if (p) O(x + D, y + 4, p);
      }
    for (let x = 7; x < 15; x++)
      for (let y = 0; y < 4; y++) O(D + x, 19 + y, y == 0 || y == 3 ? [28, 22, 30] : leg);
    for (let y = 0; y < 5; y++)
      for (let x = 12; x < 16; x++) O(D + x, 22 + y, x == 12 || x == 15 ? [28, 22, 30] : leg);
    for (let x = 12; x < 18; x++) for (let y = 0; y < 2; y++) O(D + x, 26 + y, y ? [24, 18, 26] : boot);
  }
  function gather() {
    small = new Uint8Array(FRW * 6 * FRH * 4);
    const s = saved();
    const a = s ? s.cls || 'mage' : CLS[game.mine] ? game.mine : 'mage';
    const b = s ? (s.mate === undefined ? 'rook' : s.mate) : null;
    sit(0, a && CLS[a] ? a : null, 0);
    sit(1, b && CLS[b] ? b : null, 1);
    // someone to walk past the windows
    const w = any(Object.keys(CLS));
    for (let y = 0; y < 20; y++)
      for (let x = 0; x < 16; x++) {
        const j = ((CLS[w].row + 2) * 20 + y) * 64 * 4 + x * 4;
        if (spr[j + 3]) small[((y + 8) * FRW * 6 + 4 * FRW + x + 16) * 4 + 3] = 255;
      }
    seats = [
      { x: -28, z: 26, c: a },
      { x: 28, z: 26, c: b },
    ];
    grow();
    if (tx) put(tx.S, FW * 6, FH, atlas);
    $('tgo').hidden = !s;
    if (s) {
      const n = c => (c && CLS[c] ? CLS[c].n : '');
      $('tgo').innerHTML =
        `Continue<small>Round ${s.pick ? s.n + 1 : s.n}, ${n(a)}${n(b) ? ' and ' + n(b) : ', alone'}</small>`;
    }
    $('tnew').className = s ? '' : 'hot1';
  }
  // Doubles the sprites without blocky corners, and lays each person on a log
  function grow() {
    const w = FRW * 6;
    const h = FRH;
    const q = new Uint32Array(small.buffer);
    const W = w * 2;
    atlas = new Uint8Array(W * h * 2 * 4);
    const o = new Uint32Array(atlas.buffer);
    const put2 = (x, y, c) => {
      const j = (y * W + x) * 4;
      atlas[j] = Math.min(255, c[0]);
      atlas[j + 1] = Math.min(255, c[1]);
      atlas[j + 2] = Math.min(255, c[2]);
      atlas[j + 3] = 255;
    };
    for (let k = 0; k < 2; k++)
      for (let y = 0; y < 18; y++)
        for (let x = 8; x < 88; x++) {
          const X = k * FW + x;
          const Y = 38 + y;
          const cap = x < 17 || x > 79;
          const cx = x < 48 ? 12 : 83;
          const d = Math.hypot((x - cx) / 4.6, (y - 9) / 8.6);
          if (cap && d > 1 && (x < 12 || x > 83)) continue;
          put2(
            X,
            Y,
            cap && d <= 1
              ? d > 0.8
                ? lv([112, 76, 58], 1.6)
                : Math.abs(d - 0.45) < 0.1
                  ? lv([214, 162, 104], 2.1)
                  : lv([214, 162, 104], y < 7 ? 4 : 3)
              : lv(
                  [116, 78, 58],
                  y == 0
                    ? 4.7
                    : y == 1
                      ? 3.9
                      : y > 15
                        ? 0.6
                        : y > 12
                          ? 1.4
                          : N(x * 0.09, y * 1.1, 81 + k) > 0.6
                            ? 3.2
                            : N(x * 0.09, y * 1.1, 81 + k) < 0.3
                              ? 1.5
                              : 2.3,
                ),
          );
        }
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const P = q[y * w + x];
        const sl = (x / FRW) | 0;
        const at = (a, b) => (b < 0 || b >= h || a < sl * FRW || a >= (sl + 1) * FRW ? 0 : q[b * w + a]);
        const U = at(x, y - 1);
        const R1 = at(x + 1, y);
        const L1 = at(x - 1, y);
        const D1 = at(x, y + 1);
        const e = [P, P, P, P];
        if (L1 == U && L1 != D1 && U != R1) e[0] = U;
        if (U == R1 && U != L1 && R1 != D1) e[1] = R1;
        if (D1 == L1 && D1 != R1 && L1 != U) e[2] = L1;
        if (R1 == D1 && R1 != U && D1 != L1) e[3] = D1;
        for (let k = 0; k < 4; k++) if (e[k] >>> 24) o[(y * 2 + (k >> 1)) * W + x * 2 + (k & 1)] = e[k];
      }
    // the cat, curled up nose to tail and breathing
    const FUR = [236, 142, 64];
    const ell = (x, y, a, b) => (x * x) / (a * a) + (y * y) / (b * b);
    for (const f of [0, 1, 3]) {
      const m = new Map();
      const dot = (x, y, c) => {
        if (x >= 0 && x < 44 && y >= 0 && y < 26) m.set(y * 48 + x, c);
      };
      for (let y = 0; y < 26; y++)
        for (let x = 0; x < 44; x++) {
          const b = ell(x - 22, y - 15.5 + (f & 1) * 0.5, 16, 9.5 + (f & 1) * 0.5);
          if (b < 1 && y < 25) {
            const st =
              Math.abs(Math.sin((x * 0.95 + Math.abs(y - 15) * 0.35) * 0.55)) < 0.3 &&
              y < 15 &&
              x > 12 &&
              x < 33;
            dot(
              x,
              y,
              lv(FUR, (b > 0.8 ? (y < 14 ? 4.3 : 1.5) : y > 20 ? 1.9 : y < 11 ? 3.8 : 3) - (st ? 1.5 : 0)),
            );
          }
          const t = ell(x - 20, y - 21, 15, 3.4);
          if (t < 1 && y < 25)
            dot(
              x,
              y,
              lv(
                x < 9 ? [250, 236, 214] : FUR,
                (y < 20 ? 4.2 : y > 23 ? 1.5 : 3) - (x % 7 < 2 && x > 9 ? 1.2 : 0),
              ),
            );
          const up = f == 3 ? 5 : 0;
          const h = ell(x - 33, y - 16.5 + up, 7.4, 6);
          if (h < 1)
            dot(
              x,
              y,
              lv(
                (h > 0.35 && y > 18 - up) || (Math.abs(x - 34) < 2 && y > 17 - up) ? [250, 236, 214] : FUR,
                h > 0.8 ? (y < 15 - up ? 4.5 : 1.8) : 3.3,
              ),
            );
          for (const [ex, s] of [
            [29, -1],
            [37, 1],
          ]) {
            const u = Math.abs(x - ex - (y < 11 - up ? s * 0.5 : 0));
            const v = y - 6 + up;
            if (v >= 0 && v < 6 && u <= v * 0.55 + 0.4)
              dot(x, y, u < v * 0.55 - 1.1 ? [232, 132, 124] : lv(FUR, v < 2 ? 4.4 : 2.9));
          }
        }
      if (f == 3)
        for (const X of [30, 37])
          for (let i = 0; i < 2; i++)
            for (let j = 0; j < 3; j++)
              dot(X + i - (X > 33 ? 1 : 0), 10 + j, i == (X > 33 ? 0 : 1) ? [24, 18, 30] : [196, 240, 110]);
      else
        for (const [x, y] of [
          [29, 16],
          [30, 17],
          [31, 16],
          [36, 16],
          [37, 17],
          [38, 16],
        ])
          dot(x, y, [70, 34, 32]);
      dot(33, f == 3 ? 14 : 18, [226, 110, 110]);
      dot(34, f == 3 ? 14 : 18, [226, 110, 110]);
      if (f != 3) dot(28, 14, lv(FUR, 1.4));
      for (const [x, y] of [
        [33, 11],
        [33, 12],
        [31, 11],
        [36, 11],
      ])
        dot(x, y - (f == 3 ? 5 : 0), lv(FUR, 1.3));
      for (const [k, c] of m) put2((2 + f) * FW + 26 + (k % 48), 30 + ((k / 48) | 0), c);
      for (const [k] of m) {
        const x = k % 48;
        const y = (k / 48) | 0;
        for (const [a, b] of [
          [1, 0],
          [-1, 0],
          [0, -1],
        ])
          if (!m.has((y + b) * 48 + x + a) && x + a >= 0)
            put2((2 + f) * FW + 26 + x + a, 30 + y + b, [52, 26, 34]);
      }
    }
  }
  // --- shaders ---
  const HEAD = `#version 300 es
precision highp float;precision highp int;precision highp sampler2D;out vec4 o;
float h1(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float n2(vec2 p){vec2 i=floor(p),f=p-i;f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*n2(p);p=p*2.03+7.1;a*=.5;}return s;}
float by(ivec2 p){int x=p.x&3,y=p.y&3;int m[16]=int[16](0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5);return(float(m[y*4+x])+.5)/16.;}
const vec2 G=vec2(${GW}.,${GH}.);
`;
  const SRC = {
    adv: `uniform sampler2D uV,uQ;uniform float uD;uniform vec4 uK;void main(){vec2 p=gl_FragCoord.xy,v=texelFetch(uV,ivec2(p),0).xy;o=texture(uQ,(p-uD*v)/G)*uK;}`,
    force: `uniform sampler2D uV,uQ;uniform float uD,uT,uW;uniform vec4 uP;
float cu(ivec2 p){return texelFetch(uV,p+ivec2(1,0),0).y-texelFetch(uV,p-ivec2(1,0),0).y-texelFetch(uV,p+ivec2(0,1),0).x+texelFetch(uV,p-ivec2(0,1),0).x;}
void main(){ivec2 p=ivec2(gl_FragCoord.xy);vec2 v=texelFetch(uV,p,0).xy,f=vec2(p);vec4 q=texelFetch(uQ,p,0);
 v.y-=uD*(q.x*300.+q.y*26.);float up=1.-f.y/G.y;v.x+=uD*(uW*(4.+up*26.)*(.3+min(1.,q.y*2.))+(n2(vec2(f.x*.05,f.y*.05+uT*1.3))-.5)*(q.x*420.+q.y*60.));
 float c=cu(p);vec2 g=vec2(abs(cu(p+ivec2(1,0)))-abs(cu(p-ivec2(1,0))),abs(cu(p+ivec2(0,1)))-abs(cu(p-ivec2(0,1))));g/=length(g)+1e-3;v+=uD*7.*c*vec2(g.y,-g.x);
 vec2 d=f-uP.xy;v+=uP.zw*exp(-dot(d,d)/90.);
 v*=exp(-uD*.55);if(p.x<1||p.y<1||p.x>${GW - 2}||p.y>${GH - 2})v*=0.;o=vec4(clamp(v,-260.,260.),0,1);}`,
    src: `uniform sampler2D uQ;uniform float uD,uT,uB;void main(){ivec2 p=ivec2(gl_FragCoord.xy);vec4 q=texelFetch(uQ,p,0);vec2 f=vec2(p);
 float cool=uD*(.8+q.x*.75+n2(f*.17+vec2(0,uT*3.))*1.1);float t=max(0.,q.x-cool);q.y+=(q.x-t)*.30*smoothstep(.75,.1,q.x);q.x=t;
 vec2 d=(f-vec2(72.,${GY + FZ - GT}.-4.))/vec2(10.+uB*3.,4.2);float s=exp(-dot(d,d)*1.4)*(.45+.95*n2(vec2(f.x*.32+uT*2.,uT*7.)))*(1.+uB*.8);q.x=max(q.x,min(s*1.25,1.6));
 vec2 c=(f-vec2(${FX + 98 - GX}.,${GY - 72 - GT}.))/vec2(4.5,3.);q.y+=uD*5.*exp(-dot(c,c))*(.5+n2(vec2(uT*1.7,3.)));
 q.y*=exp(-uD*.42);q.y=min(q.y,1.2);if(p.y<3||p.x<2||p.x>${GW - 3})q*=.6;o=q;}`,
    div: `uniform sampler2D uV;void main(){ivec2 p=ivec2(gl_FragCoord.xy);o=vec4(.5*(texelFetch(uV,p+ivec2(1,0),0).x-texelFetch(uV,p-ivec2(1,0),0).x+texelFetch(uV,p+ivec2(0,1),0).y-texelFetch(uV,p-ivec2(0,1),0).y));}`,
    jac: `uniform sampler2D uP,uDv;void main(){ivec2 p=ivec2(gl_FragCoord.xy),m=ivec2(G)-1;float a=texelFetch(uP,clamp(p+ivec2(1,0),ivec2(0),m),0).x+texelFetch(uP,clamp(p-ivec2(1,0),ivec2(0),m),0).x+texelFetch(uP,clamp(p+ivec2(0,1),ivec2(0),m),0).x+texelFetch(uP,clamp(p-ivec2(0,1),ivec2(0),m),0).x;o=vec4((a-texelFetch(uDv,p,0).x)*.25);}`,
    grad: `uniform sampler2D uV,uP;void main(){ivec2 p=ivec2(gl_FragCoord.xy),m=ivec2(G)-1;vec2 v=texelFetch(uV,p,0).xy;v-=.5*vec2(texelFetch(uP,min(p+ivec2(1,0),m),0).x-texelFetch(uP,max(p-ivec2(1,0),ivec2(0)),0).x,texelFetch(uP,min(p+ivec2(0,1),m),0).x-texelFetch(uP,max(p-ivec2(0,1),ivec2(0)),0).x);o=vec4(v,0,1);}`,
    vol: `uniform sampler2D uB,uS;uniform vec2 uO;uniform float uT,uFi;uniform vec4 uL[3],uC[3],uLa;uniform int uZ;
const float GY=${GY}.,FX=${FX}.;const vec3 FC=vec3(1.,.46,.14),WC=vec3(1.,.6,.27);
float mask(int i,vec2 u){ivec2 q=ivec2(floor(u*2.));if(q.x<0||q.x>=${FW}||q.y<0||q.y>=${FH})return 0.;return texelFetch(uS,ivec2(i*${FW}+q.x,${FH - 1}-q.y),0).a;}
// Does anyone round the fire stand between this point and the flame? Exact, so shadows climb the walls properly.
float seen(vec3 P,vec3 L){float v=1.,dz=L.z-P.z;for(int i=0;i<3;i++){for(int j=0;j<2;j++){float cz=uC[i].z+float(j)*3.-1.5;if(abs(dz)<.6)continue;float k=(cz-P.z)/dz;if(k<=.03||k>=.97)continue;vec3 q=mix(P,L,k);v*=1.-mask(int(uC[i].w),vec2(q.x-uC[i].x+${FRW / 2}.,q.y));}}return v;}
void main(){vec2 v=gl_FragCoord.xy,p=floor(v)+uO;float di=by(ivec2(v));vec4 b=texelFetch(uB,clamp(ivec2(p*2.),ivec2(0),ivec2(${HW - 1},${HH - 1})),0);vec3 P=vec3(p.x,b.a*127.5,b.b*255.-64.);if(b.a<=0.&&b.b<=0.)P.z=-60.;
 float zz=max(P.z,-30.),st=(86.-zz)/float(uZ);vec3 vo=vec3(0);for(int i=0;i<uZ;i++){float z=zz+(float(i)+di)*st,Y=z+GY-p.y;if(Y<0.||Y>120.)continue;vec3 q=vec3(p.x,Y,z),L=uL[0].xyz-q;float d2=dot(L,L),de=(.25+exp(-Y/16.)*1.1)*(.4+1.2*n2(vec2(p.x*.045-uT*.22,Y*.08+z*.05)));vo+=FC*uFi*seen(q,uL[0].xyz)*de*st*2.6/(d2+240.);vec3 M=uLa.xyz-q;vo+=WC*uLa.w*de*st*.35/(dot(M,M)+60.);}o=vec4(vo,1);}`,
    scene: `uniform sampler2D uA,uB,uG,uFa,uS,uQ,uPv,uVo;uniform vec2 uO,uVs,uMo,uPar;uniform float uT,uFi,uFl,uW,uWarm;uniform vec4 uL[3],uC[3],uPs,uSh,uLa,uWx,uBo;uniform float uWet,uSno,uMi;
const float GY=${GY}.,FX=${FX}.;const vec3 FC=vec3(1.,.46,.14),WC=vec3(1.,.6,.27);
float mask(int i,vec2 u){ivec2 q=ivec2(floor(u*2.));if(q.x<0||q.x>=${FW}||q.y<0||q.y>=${FH})return 0.;return texelFetch(uS,ivec2(i*${FW}+q.x,${FH - 1}-q.y),0).a;}
// Does anyone round the fire stand between this point and the flame? Exact, so shadows climb the walls properly.
float seen(vec3 P,vec3 L){float v=1.,dz=L.z-P.z;for(int i=0;i<3;i++){for(int j=0;j<2;j++){float cz=uC[i].z+float(j)*3.-1.5;if(abs(dz)<.6)continue;float k=(cz-P.z)/dz;if(k<=.03||k>=.97)continue;vec3 q=mix(P,L,k);v*=1.-mask(int(uC[i].w),vec2(q.x-uC[i].x+${FRW / 2}.,q.y));}}return v;}
float pane(vec3 P,vec4 r,float zi,float hi){float k=-P.z/(zi-P.z);if(P.z<1.)return 0.;vec2 q=mix(P.xy,vec2((r.x+r.y)*.5,hi),k);float s=1.+k*2.5;return smoothstep(r.x-s,r.x+s,q.x)*smoothstep(r.y+s,r.y-s,q.x)*smoothstep(r.z-s,r.z+s,q.y)*smoothstep(r.w+s,r.w-s,q.y);}
vec3 stars(vec2 w){vec2 p=floor(w*2.);vec3 c=vec3(0);float band=exp(-pow((w.x*.42+w.y-268.)/46.,2.)),r=h1(p),th=.9978-band*.006;if(r>th){float m=(r-th)/(1.-th),tw=.65+.35*sin(uT*(1.+m*4.)+r*900.);c=mix(vec3(.5,.72,1.),vec3(1.,.86,.62),h1(p+3.))*m*m*tw*1.5;}
 vec2 g=floor(p/46.),o=floor(vec2(h1(g+.3),h1(g+7.7))*36.+5.),q=abs(p-g*46.-o);if(h1(g+19.)>.55){float tw=.5+.5*sin(uT*(.7+h1(g)*1.6)+h1(g+2.)*40.),a=q.x+q.y;float L=1.+floor(tw*3.);if(min(q.x,q.y)<.5&&a<=L)c+=mix(vec3(.45,.7,1.),vec3(1.,.84,.6),h1(g+4.))*(a<.5?2.4:.7*tw/a);}
 return c+vec3(.045,.05,.12)*band*floor((.35+fb(w*.045))*6.)/6.;}
float cld(vec2 p){return fb(vec2(p.x*.012+uT*.010,p.y*.034)+2.)*.66+fb(vec2(p.x*.034+uT*.018,p.y*.085))*.34;}
vec3 sky(vec2 p,vec2 w){float y=clamp((p.y-36.)/165.,0.,1.);vec3 c=mix(vec3(.007,.014,.062),vec3(.022,.082,.19),smoothstep(0.,.62,y));c=mix(c,vec3(.17,.13,.27),smoothstep(.5,.95,y));c=mix(c,vec3(.42,.20,.21),smoothstep(.82,1.1,y)*.8);vec2 m=p-uMo;float d=length(m);
 float ov=max(uWx.x,uWx.y*.9)*.17,cl=cld(p)+ov,cv=smoothstep(.49,.53,cl);c+=stars(p)*(1.-cv)*smoothstep(200.,140.,p.y)*smoothstep(23.,58.,d);
 c+=vec3(.20,.30,.50)*(exp(-max(0.,d-12.)/13.)*.5+exp(-d/62.)*.26);if(d<23.){vec2 u=m/23.;float lim=sqrt(max(0.,1.-dot(u,u))),cr=fb(m*.15+4.),k=1.;for(int i=0;i<5;i++){vec2 o=vec2(h1(vec2(i,3))-.5,h1(vec2(i,8))-.5)*1.25;float r=.1+.14*h1(vec2(i,5)),e=length((u-o)*vec2(1.,1.1));if(e<r)k=min(k,(u.x-o.x)*sign(-uMo.x+FX)*.0+(u.y-o.y)<-r*.35?.74:.86);else if(e<r+.05)k=max(k,1.1);}c=vec3(1.12,1.06,.9)*(cr>.54?.8:1.)*k*(lim>.55?1.12:lim>.3?.98:.82);}
 // clouds in a few flat tones, silver where they face the moon
 float up=cld(p+normalize(-m+.01)*4.)+ov,rim=clamp((cl-up)*9.+.35,0.,1.),dn=smoothstep(.49,.66+ov,cl);float t=floor((rim*.75+(1.-dn)*.35)*5.)/5.;vec3 cc=mix(vec3(.028,.045,.115),vec3(.13,.17,.32),t)+vec3(.62,.7,.86)*t*exp(-d/38.)*.9*max(0.,1.-ov*5.5);cc=mix(cc,cc+vec3(.17,.06,.07),smoothstep(.55,1.,y));c=mix(c,mix(cc,vec3(.05,.07,.13)*(.7+t*.9),min(ov*4.5,.75)),min(1.,cv*(.9+ov*.6)));c+=vec3(.42,.5,.8)*uFl*(.35+cv*.65*(.4+t));if(uBo.z>0.){float yy=p.y-uBo.y,s=uBo.w,jx=uBo.x+(n2(vec2(yy*.10,s))-.5)*34.+(n2(vec2(yy*.45,s+3.))-.5)*9.,b2=uBo.x+(n2(vec2(yy*.10,s))-.5)*34.+(yy-34.)*.7*sign(h1(vec2(s,2.))-.5)+(n2(vec2(yy*.4,s+8.))-.5)*11.;if(yy>0.&&yy<120.){float a=abs(p.x-jx);c+=vec3(2.6,2.8,3.6)*uBo.z*(a<.6?1.:0.)+vec3(.35,.42,.8)*uBo.z*exp(-a/5.);if(yy>34.&&yy<74.&&abs(p.x-b2)<.4)c+=vec3(1.5,1.7,2.4)*uBo.z;}}
 if(uSh.w>0.){vec2 a=p-uSh.xy,dr=vec2(.92,.39);float al=dot(a,dr),cr=abs(dot(a,vec2(-dr.y,dr.x)));if(al<0.&&al>-40.&&cr<.45)c+=vec3(.8,.9,1.2)*(1.+al/40.)*uSh.w*1.4;}return c;}
vec3 lit(vec3 P,vec3 n,vec3 al,float ao,vec4 gl){vec3 c=gl.rgb*gl.rgb*4.*uWarm*(.92+.08*sin(uT*2.3+P.x*.07)*sin(uT*3.7+P.y*.05));
 for(int i=0;i<3;i++){vec3 L=uL[i].xyz-P;float d2=dot(L,L);vec3 l=L/sqrt(d2);float nl=clamp(dot(n,l)*.82+.18,0.,1.);if(nl<.002)continue;c+=FC*uL[i].w*nl*uFi*(1350./(d2+260.)+2300./(d2+3600.))*(1.-smoothstep(150.,270.,sqrt(d2)))*seen(P+n*.8,uL[i].xyz)/3.;}
 vec3 L=uLa.xyz-P;float d2=dot(L,L);c+=WC*uLa.w*170./(d2+40.)*clamp(dot(n,normalize(L))*.7+.3,0.,1.);
 float w=pane(P,vec4(FX-41.,FX-27.,1.,20.),-22.,22.)*1.5+pane(P,vec4(FX+46.,FX+60.,1.,22.),-22.,24.)+pane(P,vec4(FX,FX+17.,8.,18.),-24.,30.)+pane(P,vec4(FX+82.,FX+101.,1.,16.),-22.,20.)*1.3;c+=WC*w*.62*exp(-P.z/42.)*(n.z*.3+max(0.,n.y))*uWarm;
 float shd=0.;if(P.z>-6.){float q=P.z+6.,sx=P.x-FX+q*.42,sy=P.y+q*.95,e=2.+q*.12;shd=max(smoothstep(-98.-e,-98.+e,sx)*smoothstep(32.+e,32.-e,sx)*smoothstep(90.+e,90.-e,sy),smoothstep(28.,34.,sx)*smoothstep(110.+e,110.-e,sx)*smoothstep(44.+e,44.-e,sy));}
 vec3 mc=vec3(.30,.50,.92);c+=mc*(max(0.,n.y*.85+n.x*sign(uMo.x-P.x)*.4-n.z*.12)*(1.-shd*.8)*(.25+.75*gl.a)*.62+.13*ao)*(1.-.42*max(uWx.x,uWx.y))+vec3(.75,.85,1.25)*uFl*(max(0.,n.y*.7+.3)+.1);return al*c*ao*(.72+.28*gl.a);}
void main(){vec2 v=gl_FragCoord.xy,p=floor(v)*.5+uO;ivec2 ip=ivec2(floor(p*2.+.1)),mx=ivec2(${HW - 1},${HH - 1});ip=clamp(ip,ivec2(0),mx);float di=by(ivec2(v));vec3 c;vec3 P;float id;
 vec4 a=texelFetch(uA,ip,0),b=texelFetch(uB,ip,0);{float s=(sin(uT*.9+p.x*.03+p.y*.012)+sin(uT*1.7+p.x*.05))*.5+uW*.7,H=max(0.,GY-p.y-14.);ivec2 q=clamp(ip+ivec2(int(floor(s*H*.03+.5)),0),ivec2(0),mx);vec4 a2=texelFetch(uA,q,0);if(int(a2.a*255.+.5)==60){a=a2;b=texelFetch(uB,q,0);}else if(int(a.a*255.+.5)==60)a.a=0.;}
 {float gust=max(0.,sin(uT*.75-p.x*.021+p.y*.01)+sin(uT*.41-p.x*.009))*.75+.25,w=sin(uT*3.1+p.x*.16+p.y*.31)*gust*(.8+uWx.z*2.+abs(uW)*.5);int o1=int(floor(w+.5));if(o1!=0){ivec2 q=clamp(ip+ivec2(o1,0),ivec2(0),mx);vec4 a2=texelFetch(uA,q,0);int i2=int(a2.a*255.+.5),i1=int(a.a*255.+.5);if(i1==61||i2==61||i1==62||i2==62){a=a2;b=texelFetch(uB,q,0);}}}
 id=floor(a.a*255.+.5);P=vec3(p.x,b.a*127.5,b.b*255.-64.);if(P.y<.3&&p.y>GY+8.)P.z=p.y-GY;vec3 n=vec3((b.rg-.5)*2.02,0);n.z=sqrt(max(0.,1.-dot(n.xy,n.xy)));vec3 al=a.rgb*a.rgb;float ao=1.;bool bg=id<.5;
 if(P.y<.5&&P.z>=0.&&P.z<9.&&abs(p.x-FX-10.)<100.)ao=.45+P.z*.061;
 int who=-1;for(int i=0;i<3;i++){vec4 k=uC[i];vec2 u=vec2(p.x-k.x+${FRW / 2}.,GY+k.z-p.y);float br=k.y;if(k.w<1.5&&u.y>9.)u.y+=br;if(mask(int(k.w),u)>.5&&(bg||P.z<k.z+1.)){vec4 s=texelFetch(uS,ivec2(int(k.w)*${FW}+int(u.x*2.),${FH - 1}-int(u.y*2.)),0);al=s.rgb*s.rgb;bg=false;id=10.;who=i;ao=1.;P=vec3(p.x,u.y,k.z);float l=mask(int(k.w),u-vec2(1,0))+mask(int(k.w),u-vec2(2.5,0)),r=mask(int(k.w),u+vec2(1,0))+mask(int(k.w),u+vec2(2.5,0)),up=mask(int(k.w),u+vec2(0,1)),dn=mask(int(k.w),u-vec2(0,1));n=normalize(vec3((l-r)*.42,(dn-up)*.5,.62));}
  else if(P.y<.5&&!bg){vec2 q=vec2((p.x-k.x)/(k.w<1.5?22.:8.),(P.z-k.z)/4.);ao*=1.-.6*smoothstep(1.2,.3,length(q));}}
 if(bg){vec2 s=p;c=sky(s,p);vec4 f=texelFetch(uFa,clamp(ip,ivec2(0),mx),0);for(int l=0;l<1;l++)if(f.a>.5){float y=floor(f.r*255./60.+.5),k=floor(f.b*255.+.5),sn=step(127.5,k);k=k>127.5?k-128.:k;float side=uMo.x>p.x?1.:0.,ls=k>75.?1.:k>25.?.5:0.;vec3 t;if(y>3.5)t=vec3(2.4,1.2,.35);else if(y<1.5){t=mix(vec3(.040,.072,.17),vec3(.10,.155,.30),ls);if(sn>.5)t=mix(vec3(.13,.20,.40),vec3(.46,.58,.82),ls);}else if(y<2.5)t=mix(vec3(.020,.050,.105),vec3(.042,.092,.155),ls);else t=mix(vec3(.010,.030,.052),vec3(.022,.060,.080),ls);
  if(y<3.5){float m=fb(vec2(p.x*.02+uT*.03*y,p.y*.06+y*5.)),lo=1.-f.g;t+=(y<1.5?vec3(.13,.13,.24):vec3(.05,.085,.15))*floor(smoothstep(.25,.8,m)*lo*lo*5.+.5)/5.*(y<1.5?.8:.9);}c=t;}P=vec3(p.x,60.,-60.);}
 else if(id>39.5&&id<40.5){float r=n2(vec2(p.x*.2,p.y*.8+uT*1.4))-.5,dx=floor(r*7.)*.5;float rg=0.;if(uWx.x>.02||uWet>.4){vec2 q=floor(v)+floor(uO*2.+.5),ce=vec2(22.,9.);for(int i=0;i<2;i++){vec2 qq=q+float(i)*vec2(11.,4.),k=floor(qq/ce);float h=h1(k+float(i)*31.),tt=uT*1.5+h*9.,ag=fract(tt);if(h1(k+floor(tt)*3.7+float(i))<max(uWx.x,.12)*.9){vec2 o=(k+.5)*ce+vec2(h1(k+floor(tt))-.5,0.)*10.;float e=length((qq-o)*vec2(1.,2.4));if(abs(e-ag*11.)<.8)rg=max(rg,1.-ag);}}dx+=floor(rg*2.);}float Y=p.y-GY;vec2 q=(vec2(p.x+dx,2.*GY-p.y+2.)-uO)*2.;c=vec3(.008,.012,.022);if(q.y>0.&&q.x>0.&&q.x<uVs.x)c+=texelFetch(uPv,ivec2(q),0).rgb*.62;else c+=sky(vec2(p.x+dx,2.*GY-p.y),p)*.6;
  for(int i=0;i<2;i++){float y=Y-uC[i].z;if(y>=0.&&P.z>uC[i].z&&mask(int(uC[i].w),vec2(p.x+dx-uC[i].x+${FRW / 2}.,y))>.5)c=texelFetch(uPv,clamp(ivec2((vec2(p.x+dx,GY+uC[i].z-y)-uO)*2.),ivec2(0),ivec2(uVs)-1),0).rgb*.6;}
  if(P.z>${FZ}.){vec2 g=vec2(p.x+dx-${GX}.,GY+${FZ}.-(Y-${FZ}.)-${GT}.);vec4 f=texture(uQ,clamp(g,vec2(1),G-1.)/G);c+=FC*vec3(1.,1.15,1.6)*smoothstep(.1,.8,f.x)*2.6;}
  vec3 h=normalize(normalize(uL[0].xyz-P)+vec3(0,.6,.8));c+=(vec3(.22,.32,.5)+FC*uFi*.3)*rg*.8+vec3(.5,.6,.9)*uFl*.25;{float tw=h1(floor(p*2.)+floor(uT*5.));c+=vec3(.6,.75,1.1)*step(.9965,tw)*(1.-uWx.x)*.9;}c+=FC*uFi*pow(max(0.,dot(normalize(vec3(r*.5,1.,r*.3)),h)),40.)*.5;}
 else if(id>40.5&&id<41.5){vec2 q=floor(p*2.);float s1=n2(vec2(q.x*.42,q.y*.055+uT*5.5)),s2=n2(vec2(q.x*.9+9.,q.y*.11+uT*8.)),k=floor((s1*.65+s2*.45)*5.)/4.;c=mix(vec3(.03,.08,.17),vec3(.42,.60,.86),k*k)*(.55+.45*smoothstep(0.,30.,P.y))+vec3(.3,.4,.5)*step(.86,s2)*.7+vec3(.35,.05,.02)*smoothstep(30.,38.,P.y);}
 else if(id>19.5&&id<20.5){float g=.45+.55*n2(p*.35+vec2(0,uT*1.1));c=vec3(1.9,.42,.05)*g*g*(.7+uFi*.5)+al*.02;}
 else if(id>29.5&&id<33.5&&id!=31.){float s=0.;if(uPs.w>0.){vec2 u=vec2(uPs.z>0.?p.x-uPs.x+24.:uPs.x+24.-p.x,P.y-uPs.y);s=mask(4,u);}float wn=floor(p.x/27.)*3.+floor(P.y/40.),fl=.84+.20*n2(vec2(uT*(2.2+h1(vec2(wn,1.))*2.),wn*7.))+.10*n2(vec2(uT*11.,wn*3.))-.22*step(.965,h1(vec2(floor(uT*9.),wn)));c=al*(id>32.5?vec3(1.25):vec3(1.6,1.35,1.))*fl*(1.-s*.8)*uWarm+al*.03;}
 else{if(who>=0)al=al*1.35+.012;else{float fr=n2(floor(p*2.)*.13)*.5+n2(floor(p*2.)*.45)*.22;if(uSno>0.&&n.y>.55-fr*.3&&fr<uSno*1.05-.12){float e=fr>uSno*1.05-.17?.80:1.;al=vec3(.60,.68,.84)*e*(.90+.10*step(.45,n2(floor(p*2.)*vec2(.05,.14)+4.)));}al*=1.-uWet*.34*step(.35,n.y);}c=lit(P,n,al,ao,who>=0?vec4(0,0,0,1):texelFetch(uG,ip,0));if(who<0&&uWet>.01&&n.y>.5){vec2 q=floor(p*2.);float gl=n2(vec2(q.x*.22,q.y*.9+uT*1.7)),nz=n2(q*.11+3.);if(P.y<.5){float dx=abs(p.x-FX+(gl-.5)*7.),dz=P.z-${FZ}.;c+=FC*uFi*uWet*step(.56,gl)*step(.40,nz)*exp(-dx/13.)*(dz>0.?exp(-dz/50.):exp(dz/12.))*1.5;float wx=abs(p.x-FX+34.+(gl-.5)*5.);c+=WC*uWet*step(.58,gl)*step(.4,nz)*exp(-wx/7.)*exp(-P.z/30.)*.9;c+=vec3(.16,.24,.42)*uWet*step(.86,gl)*step(.56,nz)*.45;}else c+=(vec3(.20,.30,.52)*(1.+uFl*4.)+FC*uFi*.10*step(P.y,72.))*uWet*step(.86,n.y)*step(.80,n2(vec2(floor(q.x/3.)*.31,q.y*.4+uT*.9)))*1.1;}if(who>=0)c+=al*FC*uFi*.5;if(id>30.5&&id<31.5)c+=vec3(.02,.034,.07)*step(.7,fract((p.x+P.y)*.05))+FC*uFi*.05;}
 if(!bg){float dd=clamp((-P.z-4.)/60.,0.,1.);c=mix(c,vec3(.02,.034,.06),dd*.6);}
 // smoke, then flame
 vec2 g=p-vec2(${GX}.,${GT}.);if(g.x>0.&&g.y>0.&&g.x<G.x&&g.y<G.y&&P.z<${FZ + 2}.){vec4 f=texture(uQ,(g+.25)/G);vec2 d=vec2(p.x-FX,p.y-(GY+${FZ - 14}.));float lf=uFi*1700./(dot(d,d)+900.);float s=1.-exp(-f.y*1.5);s=floor(s*6.+.5)/6.;float hi=smoothstep(GY-92.,GY-112.,p.y);c=mix(c,mix(vec3(.17,.16,.18)*(FC*lf*1.25+vec3(.24,.33,.52)*.62),vec3(.15,.19,.30)*(.7+s*.9)+vec3(.3)*uFl,hi),clamp(s*(1.+hi*.9),0.,1.)*mix(.62,.85,hi));
  float t=clamp(f.x,0.,1.3)*6.3;vec3 k=t<1.?vec3(0):t<2.?vec3(.42,.035,.006):t<3.?vec3(1.25,.17,.015):t<4.?vec3(2.1,.55,.045):t<5.2?vec3(3.,1.3,.17):vec3(3.6,2.5,.85);if(t>=1.)c=c*(t<2.?.75:t<3.?.4:.12)+k*.92;}
 // light hanging in the air, with everyone's shadow cut through it
 c+=texture(uVo,v/uVs).rgb*.30;
 {float y=p.y-GY,m=fb(vec2(p.x*.018+uT*.05,p.y*.07+sin(uT*.05)*2.)),lay=exp(-abs(y+6.)/17.)*smoothstep(60.,170.,abs(p.x-FX))+exp(-abs(y-120.)/40.)*.35;c+=vec3(.045,.066,.105)*smoothstep(.35,.8,m)*lay;if(uMi>.01){float m2=floor(smoothstep(.28,.75,fb(vec2(p.x*.014-uT*.09,p.y*.05+2.)))*6.)/6.,l2=exp(-abs(y-8.)/34.)*.75+exp(-abs(y-90.)/46.)*.5;vec2 d=p-vec2(FX,GY+36.);c=mix(c,vec3(.075,.11,.17)+FC*uFi*.15*exp(-length(d*vec2(.8,1.))/40.),uMi*m2*l2);}}
 if(uWx.x>.01||uWet>.05){vec2 q=floor(v)+floor(uO*2.+.5);vec3 rc=vec3(.17,.24,.38)*(1.+uFl*3.)+FC*uFi*.30*exp(-length(p-vec2(FX,GY+26.))/34.);
  for(int l=0;l<3;l++){float fl=float(l),sl=.10+uW*.05+uWx.y*.12+fl*.015,X=floor(q.x+floor(v.y)*sl+fl*131.),cw=6.-fl*.5,co=floor(X/cw),sp=470.+fl*190.,pe=88.+fl*30.,ln=8.+fl*7.+uWx.y*5.,yy=v.y-uT*sp-h1(vec2(co,fl))*pe*7.,n=floor(yy/pe),y=yy-n*pe,h=h1(vec2(co+n*17.,fl+4.));if(h<uWx.x*(.62-fl*.1)&&X-co*cw==floor(h1(vec2(co,n))*cw)&&y>pe-ln)c+=rc*(.45+fl*.38)*(.35+.65*(y-pe+ln)/ln);}
  if(!bg&&(P.y<.5||n.y>.7)){vec2 ce=P.y<.5?vec2(15.,7.):vec2(19.,9.),k=floor(q/ce);float h=h1(k),tt=uT*2.6+h*7.,ag=fract(tt);if(ag<.42&&h1(k+floor(tt)*1.7)<uWx.x*.75){vec2 o=k*ce+vec2(4.+floor(h1(k+floor(tt))*7.),4.),d=q-o;float s=floor(ag*9.);if(s<.5?abs(d.x)<.5&&d.y>-3.&&d.y<1.:abs(abs(d.x)-s)<.5&&abs(d.y+min(s,3.-s))<.5)c+=rc*1.9;}}
  float ey=GY-65.;if(p.y>ey&&p.y<GY+3.&&p.x>FX-78.&&p.x<FX+31.){float co=floor(q.x/7.),h=h1(vec2(co,77.)),f=fract(uT*(.8+h*.5)+h*13.);if(h1(vec2(co,floor(uT*(.8+h*.5)+h*13.)))<uWet*.5&&q.x-co*7.==3.&&abs(p.y-ey-f*f*67.)<1.2)c+=vec3(.34,.46,.68)+WC*.22;}}
 if(uWx.w>.01)for(int l=0;l<4;l++){float fl=float(l),z=1.+floor(fl*.5+.3),cs=17.+fl*9.;vec2 w=vec2(v.x+uO.x*(.6+fl*.3)+sin(uT*.7+fl*2.+v.y*.02)*7.-uT*(6.+uW*14.)*(1.+fl*.4),v.y-uT*(26.+fl*15.)),k=floor(w/cs);vec2 o=floor(vec2(h1(k+fl*9.),h1(k+fl*9.+4.))*(cs-3.)),d=floor(w)-k*cs-o;if(h1(k+fl*3.+8.)<uWx.w*.62&&d.x>=0.&&d.y>=0.&&d.x<z&&d.y<z)c=mix(c,vec3(.55,.66,.88)*(.5+fl*.18)+FC*uFi*.55*exp(-length(p-vec2(FX,GY+26.))/34.),.85);}
 for(int l=0;l<2;l++){float fl=float(l),up=uVs.y-1.-v.y,sw=(sin(uT*1.1+p.x*.04+fl)*3.+sin(uT*2.7+p.x*.09)*uWx.z*3.)+uW*4.+uWx.z*3.,X=floor(v.x)+uO.x*(.9+fl*.35)+fl*37.,w=5.-fl;float g=floor(X/w),hh=(5.+n2(vec2(g*.07,3.+fl))*20.+h1(vec2(g,5.+fl))*20.)*(.75+.4*fl),f=up/hh;float x=abs(fract((X+sw*f*f*1.5+(h1(vec2(g,2.))-.5)*f*9.)/w)-.5)*w;if(f<1.&&x<(1.-f)*w*.52+.3){c=mix(vec3(.004,.012,.014),vec3(.012,.044,.036),f*f)*(1.4-fl*.5)+FC*uFi*.09*f*f*exp(-abs(p.x-FX)/70.)+vec3(.02,.05,.09)*f*f*f+vec3(.2,.25,.34)*uSno*step(.72,f)*.5;}}
 o=vec4(max(c,0.),1);}`,
    blur: `uniform sampler2D uI;uniform vec2 uR,uDi;uniform float uTh;void main(){vec2 u=gl_FragCoord.xy/uR;vec3 c=vec3(0);float w=0.;for(int i=-5;i<=5;i++){float g=exp(-float(i*i)/11.);vec3 s=texture(uI,u+uDi*float(i)/uR).rgb;c+=max(vec3(0),s-uTh)*g;w+=g;}o=vec4(min(c/w,vec3(6.)),1);}`,
    fin: `uniform sampler2D uI,uB1,uB2,uQ,uTi,uFo;uniform vec2 uR,uVs,uO,uTp;uniform float uSc,uT,uIn,uOut,uTs,uFi,uZo;uniform int uMd;
float gm(int g,vec2 u){return texture(uFo,(vec2(g%16,g/16)+clamp(u,.04,.96))/vec2(16.,8.)).r;}
float st(vec2 q){if(q.x<0.||q.y<0.||q.x>=256.||q.y>=32.)return 0.;return texelFetch(uTi,ivec2(q),0).r;}
void main(){vec2 s=vec2(gl_FragCoord.x,uR.y-gl_FragCoord.y);vec2 dc=(vec2(${FX - 34}.,${GY - 12}.)-uO)*2.;vec2 f=s/uSc;f=mix(f,dc+(f-dc)/(1.+uZo*3.5),step(.0001,uZo));
 vec2 g=f*.5+uO-vec2(${GX}.,${GT}.);float he=0.;if(g.x>4.&&g.y>4.&&g.x<G.x-4.&&g.y<G.y-12.){float t=texture(uQ,(g+vec2(0,12))/G).x+texture(uQ,(g+vec2(0,5))/G).x;he=min(t,1.);f.x+=(n2(vec2(g.x*.12,g.y*.22+uT*9.))-.5)*he*2.6*step(texture(uQ,g/G).x,.2);}
 vec2 q=floor(f)+.5,fr=fract(f)-.5;vec2 aa=clamp((abs(fr)-.5)*uSc*(1.+uZo*3.)+.5,0.,.5)*sign(fr);vec3 c=texture(uI,(q+aa)/uVs).rgb;vec3 b1=texture(uB1,f/uVs).rgb,b2=texture(uB2,f/uVs).rgb;
 vec2 ce=vec2(3.,4.);vec2 k=floor((f*.5+uO)/ce),u=(f*.5+uO)/ce-k,cc=(k+.5)*ce;vec2 gg=cc-vec2(${GX}.,${GT}.);
 if(uMd==0){if(gg.x>2.&&gg.y>2.&&gg.x<G.x-2.&&gg.y<G.y-2.){vec4 d=texture(uQ,gg/G);float a=smoothstep(.06,.5,d.y)*smoothstep(.35,.1,d.x);if(a>.02){float n=d.y*1.4+h1(k+floor(uT*3.))*.18;int ch=n<.16?14:n<.3?26:n<.44?94:n<.6?95:96;vec2 z=vec2(gg.x-72.,gg.y-${GY + FZ - 14 - GT}.);c+=gm(ch,u)*a*(vec3(1.,.45,.14)*uFi*260./(dot(z,z)+700.)+vec3(.05,.07,.115));}}}
 else{vec3 av=texture(uI,(cc-uO)*2./uVs).rgb;float m=max(av.r,max(av.g,av.b)),n=pow(m,.42)+(h1(k)-.5)*.1;int ch=n<.12?0:n<.2?14:n<.28?7:n<.36?26:n<.46?94:n<.56?11:n<.68?10:n<.85?5:32;c=c*.3+av*gm(ch,u)*2.1;}
 c+=b1*.34+b2*.42;
 // the name, still burning
 {vec2 t=(s-uTp)/uTs;vec2 ti=floor(t*2.);float on=clamp(uIn*1.5-.35-t.x/115.*.9,0.,1.);if(t.x>-6.&&t.x<112.&&t.y>-16.&&t.y<20.&&on>0.){float ed=st(ti),he=0.;for(int i=1;i<22;i++){float fi=float(i);vec2 w=ti+vec2(floor((n2(vec2(ti.x*.15,(ti.y+fi)*.12+uT*3.2))-.5)*fi*.7+.5),fi);he=max(he,st(w)*(1.-fi/(5.+17.*n2(vec2(ti.x*.17,uT*2.1)))));}
   float ol=0.;for(int y=-1;y<=2;y++)for(int x=-1;x<=1;x++)ol=max(ol,st(ti-vec2(x,y)));float sh=max(st(ti-vec2(2,3)),st(ti-vec2(1,4)));float yy=ti.y/26.;vec3 hot=mix(vec3(2.5,.62,.07),vec3(3.2,2.5,1.25),smoothstep(0.,.85,yy+.12*floor(n2(ti*vec2(.2,.3)+vec2(0,uT*1.3))*4.-2.)/2.));float fk=.78+.22*uFi,ig=smoothstep(0.,.5,on)*(1.+2.5*smoothstep(1.,.3,on));
   if(ed>.5){float up=st(ti+vec2(0,-1)),lf=st(ti+vec2(-1,0)),dn=st(ti+vec2(0,1)),rt=st(ti+vec2(1,0));vec3 k=hot*(up<.5||lf<.5?1.7:dn<.5||rt<.5?.36:1.);c=mix(c,k*fk*ig,min(1.,on*3.));}else{if(he>0.&&ol<.5){float qz=floor(he*5.+n2(ti*.5+vec2(0,uT*8.))*.9)/5.;vec3 fc=qz>.75?vec3(2.6,1.1,.14):qz>.5?vec3(1.9,.5,.05):qz>.25?vec3(1.05,.17,.02):vec3(.34,.035,.012);if(qz>.1)c=mix(c,fc*fk,on*(qz>.25?.92:.55));}else c*=1.-.8*max(ol,sh*.7)*on;}}
  vec2 d=max(abs(t-vec2(52.,7.))-vec2(48.,4.),0.);c+=vec3(1.,.3,.06)*exp(-length(d)/9.)*.07*uFi*uIn;}
 c*=smoothstep(0.,1.,uIn*1.3);c=c*1.25;c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14);c=pow(clamp(c,0.,1.),vec3(1./2.15));float l=dot(c,vec3(.3,.59,.11));c=mix(vec3(l),c,1.16);
 vec2 vg=s/uR-.5;c*=1.-dot(vg,vg)*.36;c+=(h1(gl_FragCoord.xy)-.5)/255.;c=mix(c,vec3(1.,.62,.28),smoothstep(.55,1.,uZo)*.85);c*=1.-uOut;o=vec4(c,1);}`,
  };
  let cu;
  const go = n => {
    cu = pr[n];
    gl.useProgram(cu.p);
  };
  const L = n => (n in cu.u ? cu.u[n] : (cu.u[n] = gl.getUniformLocation(cu.p, n)));
  const f1 = (n, v) => gl.uniform1f(L(n), v);
  const f2 = (n, a, b) => gl.uniform2f(L(n), a, b);
  const tex1 = m => {
    let i = 0;
    for (const n in m) {
      const l = L(n);
      if (l == null) continue;
      gl.activeTexture(gl.TEXTURE0 + i);
      gl.bindTexture(gl.TEXTURE_2D, m[n]);
      gl.uniform1i(l, i++);
    }
    gl.activeTexture(gl.TEXTURE15);
  };
  const to = t => {
    gl.bindFramebuffer(gl.FRAMEBUFFER, t.b);
    gl.viewport(0, 0, t.w, t.h);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
  const wipe = t => {
    gl.bindFramebuffer(gl.FRAMEBUFFER, t.b);
    gl.clearColor(0, 0, 0, 1);
    gl.clear(gl.COLOR_BUFFER_BIT);
  };
  const LET = {
    F: [
      '###########',
      '.###.....##',
      '.###......#',
      '.###...#...',
      '.###..##...',
      '.#######...',
      '.###..##...',
      '.###...#...',
      '.###.......',
      '.###.......',
      '.###.......',
      '.###.......',
      '######.....',
    ],
    I: ['#####', ...Array(11).fill('.###.'), '#####'],
    R: [
      '#########..',
      '.###...###.',
      '.###....###',
      '.###....###',
      '.###...###.',
      '.#######...',
      '.###.###...',
      '.###..###..',
      '.###..###..',
      '.###...###.',
      '.###...###.',
      '.###....###',
      '#####....##',
    ],
    E: [
      '###########',
      '.###.....##',
      '.###......#',
      '.###...#...',
      '.###..##...',
      '.#######...',
      '.###..##...',
      '.###...#...',
      '.###.......',
      '.###......#',
      '.###.....##',
      '.###....###',
      '###########',
    ],
    L: [
      '#####......',
      ...Array(8).fill('.###.......'),
      '.###......#',
      '.###.....##',
      '.###....###',
      '###########',
    ],
    G: [
      '...#####.#.',
      '.###...###.',
      '.###.....#.',
      '###......#.',
      '###........',
      '###........',
      '###...#####',
      '###....###.',
      '###....###.',
      '###....###.',
      '.###...###.',
      '.###..####.',
      '...####..#.',
    ],
    H: [
      '#####.#####',
      ...Array(4).fill('.###...###.'),
      '.#########.',
      ...Array(6).fill('.###...###.'),
      '#####.#####',
    ],
    T: ['###########', '##..###..##', '#...###...#', ...Array(9).fill('....###....'), '..#######..'],
  };
  function make() {
    if (tx) return;
    Brush.fresh();
    Land.ground();
    Inn.paint();
    Land.grow();
    Folk.meadow();
    Land.pit();
    const art = Brush.bake();
    moving = art.parts;
    pr = {};
    for (const n in SRC) {
      const p = gl.createProgram();
      gl.attachShader(
        p,
        mk(
          gl.VERTEX_SHADER,
          `#version 300 es
void main(){vec2 p=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.);gl_Position=vec4(p,0,1);}`,
        ),
      );
      gl.attachShader(p, mk(gl.FRAGMENT_SHADER, HEAD + SRC[n]));
      gl.linkProgram(p);
      if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(n + gl.getProgramInfoLog(p));
      pr[n] = { p, u: {} };
    }
    tx = { A: tex(), B: tex(), G: tex(), F: tex(), S: tex(), T: tex() };
    put(tx.A, HW, HH, art.A);
    put(tx.B, HW, HH, art.B);
    put(tx.G, HW, HH, art.G);
    put(tx.F, HW, HH, Land.far());
    if (atlas) put(tx.S, FW * 6, FH, atlas);
    const t = new Uint8Array(128 * 16 * 4);
    let x = 0;
    for (const c of 'FIRELIGHT') {
      const g = LET[c];
      g.forEach((r, y) =>
        [...r].forEach((q, i) => {
          if (q == '#') t[(y * 128 + x + i) * 4] = 255;
        }),
      );
      x += g[0].length + 2;
    }
    {
      const g = (x, y) => (x < 0 || y < 0 || x > 127 || y > 15 ? 0 : t[(y * 128 + x) * 4]);
      const b = new Uint8Array(256 * 32 * 4);
      for (let y = 0; y < 16; y++)
        for (let x = 0; x < 128; x++) {
          const P = g(x, y);
          const U = g(x, y - 1);
          const r = g(x + 1, y);
          const l = g(x - 1, y);
          const d = g(x, y + 1);
          const e = [
            l == U && l != d && U != r ? U : P,
            U == r && U != l && r != d ? r : P,
            d == l && d != r && l != U ? l : P,
            r == d && r != U && d != l ? d : P,
          ];
          e.forEach((v, i) => (b[((y * 2 + (i >> 1)) * 256 + x * 2 + (i & 1)) * 4] = v));
        }
      put(tx.T, 256, 32, b);
    }
    const vs = gl.createProgram();
    gl.attachShader(
      vs,
      mk(
        gl.VERTEX_SHADER,
        `#version 300 es
in vec3 aP;in vec4 aC;uniform vec2 uVs;out vec4 k;void main(){k=aC;gl_PointSize=aP.z;gl_Position=vec4(aP.xy/uVs*2.-1.,0,1);}`,
      ),
    );
    gl.attachShader(
      vs,
      mk(
        gl.FRAGMENT_SHADER,
        `#version 300 es
precision highp float;in vec4 k;out vec4 o;void main(){o=k;}`,
      ),
    );
    gl.bindAttribLocation(vs, 0, 'aP');
    gl.bindAttribLocation(vs, 1, 'aC');
    gl.linkProgram(vs);
    pr.pts = { p: vs, u: {} };
    tx.pa = gl.createVertexArray();
    tx.pb = gl.createBuffer();
    const h = () => hfbo(GW, GH);
    tx.v = [h(), h()];
    tx.q = [h(), h()];
    tx.p = [h(), h()];
    tx.d = h();
    [...tx.v, ...tx.q, ...tx.p, tx.d].forEach(wipe);
  }
  function fit() {
    const w = cv.width;
    const h = cv.height;
    const wide = w > h * 1.05;
    const lo = Math.max(wide ? h / 382 : h / 560, w / (TW - 24)) / HD;
    const sc = Math.max(1, Math.ceil(lo), wide ? Math.floor(h / 400) : Math.round(w / 156 / HD));
    k = sc * HD;
    const W2 = Math.ceil(w / sc) + 2;
    const H2 = Math.ceil(h / sc) + 2;
    if (W2 != vw || H2 != vh) {
      vw = W2;
      vh = H2;
      if (bufs)
        for (const b of Object.values(bufs).flat()) {
          gl.deleteFramebuffer(b.b);
          gl.deleteTexture(b.t);
        }
      const q = (a, b) => hfbo(Math.max(2, a | 0), Math.max(2, b | 0));
      bufs = {
        s: [q(vw, vh), q(vw, vh)],
        v: q(vw / 2, vh / 2),
        a: [q(vw / 4, vh / 4), q(vw / 4, vh / 4)],
        b: [q(vw / 10, vh / 10), q(vw / 10, vh / 10)],
      };
      bufs.s.forEach(wipe);
    }
    const px = wide ? 0.645 : 0.5;
    const wv = vw / HD;
    const hv = vh / HD;
    org = [
      clamp(FX - wv * px, 0, TW - wv),
      clamp(GY + FZ + (wide ? 27 : Math.max(35, hv * 0.37)) - hv, wide ? 0 : -160, (wide ? 384 : TH) - hv),
    ];
    // the night opens on the rooftops and comes down to the fire
    if (wide) org[1] = Math.max(0, org[1] - Math.min(80, org[1]) * drop * drop * (3 - 2 * drop));
    org = org.map(v => Math.floor(v * HD) / HD);
    return wide;
  }
  const dot1 = (x, y, r, g, b, a, z = 1) => {
    x = Math.floor((x - org[0]) * HD);
    y = Math.floor((y - org[1]) * HD);
    if (x < 0 || y < 0 || x >= vw || y >= vh) return;
    const q = v => ((v * v) / 65025) * a * 5;
    ov.push(x + z / 2, y + z / 2, z, q(r), q(g), q(b), 0);
  };
  const solid = (x, y, c, z = 1) => {
    x = Math.floor((x - org[0]) * HD);
    y = Math.floor((y - org[1]) * HD);
    if (x >= 0 && y >= 0 && x < vw && y < vh) ov.push(x + z / 2, y + z / 2, z, c[0], c[1], c[2], 1);
  };
  // Weather comes and goes. wx eases toward what the sky is doing now
  const SKIES = {
    clear: { w: 0.26 },
    breezy: { w: 0.16, z: 1 },
    rain: { w: 0.22, x: 0.6, z: 0.25 },
    storm: { w: 0.14, x: 1, y: 1, z: 0.8 },
    snow: { w: 0.14, s: 1 },
    mist: { w: 0.08, m: 1 },
  };
  const wx = { x: 0, y: 0, z: 0, s: 0, m: 0, wet: 0, sno: 0, fl: 0, bo: 0, bx: 0, by: 0, bs: 0 };
  let now = '';
  let nextW = 0;
  let boltT = 0;
  let thun = 0;
  let popT = 6;
  let bats = [];
  let batT = 5;
  let fall = [];
  let eyes = [];
  let eyeT = 3;
  let catUp = 0;
  let catT = 8;
  const pickSky = () => {
    let q = Math.random();
    for (const k in SKIES) if ((q -= SKIES[k].w) < 0) return k;
    return 'clear';
  };
  function weather1(t, dt) {
    if (t > nextW) {
      let k;
      do k = pickSky();
      while (k == now);
      now = k;
      nextW = t + rnd(32, 58);
    }
    const g = SKIES[now];
    const e = (k, v, s) => (wx[k] += clamp(v - wx[k], -dt * s, dt * s));
    for (const k of 'xyzsm') e(k, g[k] || 0, 0.2);
    e('wet', wx.x > 0.15 ? 1 : 0, wx.x > 0.15 ? 0.12 : 0.028);
    e('sno', wx.s > 0.5 ? 0.82 : 0, wx.s > 0.5 ? 0.035 : 0.05);
    if (wx.y > 0.7 && calm == 1) {
      boltT -= dt;
      if (boltT < 0) {
        boltT = rnd(5, 13);
        wx.fl = 1;
        wx.bo = 1;
        wx.bx = org[0] + (rnd(0.08, 0.95) * vw) / HD;
        wx.by = org[1] - 6;
        wx.bs = rnd(0, 99);
        thun = rnd(0.5, 1.8);
        catUp = 2.5;
      }
    }
    wx.fl *= Math.exp(-dt * (wx.fl > 0.45 ? 9 : 3));
    if (wx.bo > 0.3 && Math.random() < dt * 7) wx.fl = Math.min(1, wx.fl + 0.45);
    wx.bo = Math.max(0, wx.bo - dt * 2.6);
    if (thun > 0 && (thun -= dt) <= 0 && game.snd && AC && AC.state == 'running') {
      hiss(520, 45, 2.6, 0.42, null, 0, 'lowpass');
      tone(56, 26, 1.9, 0.28, null);
    }
    // the fire spits, the cat looks up, eyes in the trees
    popT -= dt;
    if (popT < 0) {
      popT = rnd(4, 11);
      logT = Math.max(logT, rnd(0.25, 0.6));
      for (let i = 0; i < 14; i++)
        emb.push({
          x: FX + rnd(-6, 6),
          y: GY + FZ - rnd(6, 16),
          vx: rnd(-34, 34),
          vy: -rnd(30, 95),
          a: 0,
          l: rnd(0.8, 2.4),
          s: rnd(0, 99),
        });
    }
    catT -= dt;
    if (catT < 0) {
      catT = rnd(8, 18);
      catUp = rnd(1.5, 3.5);
    }
    catUp -= dt;
    eyeT -= dt;
    if (eyeT < 0) {
      eyeT = rnd(7, 16);
      const s = any([
        [-250, -34],
        [-190, -52],
        [-150, -26],
        [184, -40],
        [212, -58],
        [236, -30],
      ]);
      eyes.push({ x: FX + s[0] + rnd(-6, 6), y: GY + s[1], a: 0, l: rnd(3, 6), k: rnd(1, 2.4) });
    }
    eyes = eyes.filter(e => {
      e.a += dt;
      const b = Math.abs(e.a - e.k) < 0.09 || Math.abs(e.a - e.k - 0.3) < 0.07;
      if (!b && e.a > 0.15) for (const o of [0, 3.5]) dot1(e.x + o, e.y, 235, 210, 70, 0.55, 2);
      return e.a < e.l;
    });
    // bats across the moon
    batT -= dt;
    if (batT < 0) {
      batT = rnd(9, 22);
      if (wx.x < 0.3 && wx.s < 0.3) {
        const d = Math.random() < 0.5 ? 1 : -1;
        for (let i = 0, n = (1 + Math.random() * 4) | 0; i < n; i++)
          bats.push({
            x: d > 0 ? org[0] - 8 - i * rnd(7, 13) : org[0] + vw / HD + 8 + i * rnd(7, 13),
            y: org[1] + rnd(10, 46),
            d,
            s: rnd(0, 9),
            v: rnd(34, 48),
          });
      }
    }
    bats = bats.filter(b => {
      b.x += b.d * b.v * dt;
      const y = b.y + Math.sin(t * 2.1 + b.s) * 5 + Math.sin(t * 5 + b.s) * 1.5;
      const f = Math.sin(t * 17 + b.s);
      const c = [0.006, 0.008, 0.02];
      for (let i = -5; i <= 5; i++) {
        const a = Math.abs(i);
        const h = a < 2 ? 0 : Math.round((a - 1) * 0.55 * f * -1);
        solid(b.x + i / HD, y + h / HD, c);
        if (a < 4) solid(b.x + i / HD, y + (h + 1) / HD, c);
      }
      solid(b.x - 0.5, y - 0.5, c);
      solid(b.x + 0.5, y - 0.5, c);
      return b.d > 0 ? b.x < org[0] + vw / HD + 60 : b.x > org[0] - 60;
    });
    // leaves on the wind
    if (fall.length < 26 && Math.random() < dt * (0.5 + wx.z * 7))
      fall.push({
        x: org[0] + (rnd(-0.2, 0.9) * vw) / HD,
        y: org[1] + (rnd(-0.1, 0.5) * vh) / HD,
        s: rnd(0, 99),
        c: any([
          [0.42, 0.12, 0.03],
          [0.5, 0.24, 0.04],
          [0.24, 0.2, 0.05],
          [0.34, 0.07, 0.04],
        ]),
        g: GY + rnd(6, 90),
      });
    fall = fall.filter(e => {
      const w = 8 + wx.z * 46 + wind * 8;
      if (e.y < e.g) {
        e.x += (w + Math.sin(t * 2.3 + e.s) * 11) * dt;
        e.y += (11 + Math.sin(t * 3.1 + e.s) * 9 + wx.x * 20) * dt;
      } else {
        e.r = (e.r || 0) + dt;
        if (wx.z > 0.5 && e.r > 1) e.x += w * 0.7 * dt;
      }
      const d = Math.hypot(e.x - FX, e.y - GY - 30);
      const l = 0.16 + fi * 1.5 * Math.exp(-d / 44) + wx.fl;
      const f = Math.sin(t * 6 + e.s) > 0 || e.r;
      const c = e.c.map((v, i) => v * l * (i == 2 ? 1.7 : 1));
      solid(e.x, e.y, c, 2);
      if (f)
        solid(
          e.x + 1,
          e.y,
          c.map(v => v * 1.35),
          1,
        );
      return e.x < org[0] + vw / HD + 20 && (e.r || 0) < 7;
    });
  }
  const flies = [...Array(16)].map((_, i) => ({
    x: R(i, 1, 91) * TW,
    y: 210 + R(i, 2, 91) * 90,
    s: R(i, 3, 91) * 9,
  }));
  let fi = 1;
  let wind = 0;
  let lag = 0;
  let low = 0;
  let skip = 0;
  let owed = 0;
  // the tower tells the real time
  function hands() {
    const d = new Date();
    const m = d.getMinutes() / 60;
    for (const [a, l, w] of [
      [((d.getHours() % 12) + m) / 12, 6, 2],
      [m, 10, 1],
    ])
      for (let i = -1; i <= l; i++)
        solid(
          FX + (33 + Math.sin(a * 6.2832) * i) / HD,
          GY - (187 + Math.cos(a * 6.2832) * i) / HD,
          [0.04, 0.015, 0.02],
          w,
        );
  }
  // round puffs off the forge, in two flat tones
  function smoke(t, dt) {
    if (puffs.length < 26 && Math.random() < dt * 4.5) {
      const [x, y] = any([
        [169, 128],
        [192, 141],
        [201, 141],
      ]);
      puffs.push({ x: FX + x / HD, y: GY - y / HD, a: 0, l: rnd(4, 7), r: rnd(2.5, 4) });
    }
    puffs = puffs.filter(e => {
      e.a += dt;
      const f = e.a / e.l;
      e.y -= dt * (9 - f * 4);
      e.x += dt * (1.5 + wind * 9 * f + Math.sin(t * 1.3 + e.l * 9) * 2);
      const r = Math.round(e.r + f * 6);
      const k = 0.66 * (1 - f) * Math.min(1, e.a * 3);
      const g = Math.max(0, 0.7 - f * 3);
      for (let v = -r; v <= r; v += 2)
        for (let u = -r; u <= r; u += 2) {
          if (u * u + v * v > r * r) continue;
          const l = v - u < -r * 0.4 ? 0.95 : 0.5;
          const x = Math.floor((e.x - org[0]) * HD) + u;
          const y = Math.floor((e.y - org[1]) * HD) + v;
          if (x >= 0 && y >= 0 && x < vw && y < vh)
            ov.push(x + 1, y + 1, 2, (l + g) * k, (l * 0.86 + g * 0.3) * k, l * 0.92 * k, k);
        }
      return f < 1;
    });
  }
  // the wheel, the washing, the dancers: swap in the next drawing when it's due
  function turn(t) {
    gl.activeTexture(gl.TEXTURE15);
    for (const m of moving) {
      const i = Math.floor(t * m.fps * calm) % m.f.length;
      if (i == m.at) continue;
      m.at = i;
      [tx.A, tx.B].forEach((x, k) => {
        gl.bindTexture(gl.TEXTURE_2D, x);
        gl.texSubImage2D(gl.TEXTURE_2D, 0, m.x, m.y, m.w, m.h, gl.RGBA, gl.UNSIGNED_BYTE, m.f[i][k]);
      });
    }
  }
  function run1(t, dt) {
    if (low > 2 && (skip ^= 1) && !going) {
      owed = dt;
      return;
    }
    dt = Math.min(0.1, dt + owed);
    owed = 0;
    make();
    lag = lag * 0.97 + dt * 0.03;
    if (lag > 0.028 && t - born > 5 && low < 3) {
      low++;
      lag = 0;
    }
    if (!born) born = t;
    drop = calm < 1 ? 0 : clamp(1 - (t - born - 0.5) / 2.8, 0, 1);
    const wide = fit();
    const age = t - born;
    const In = calm < 1 ? 1 : Math.min(1, age / 2.6);
    const d = Math.min(dt, 1 / 30) || 1 / 60;
    gl.disable(gl.BLEND);
    wind = (N(t * 0.13, 1, 95) - 0.45) * 1.5 + wx.z * (0.6 + N(t * 0.6, 5, 95));
    logT = Math.max(0, logT - dt * 0.8);
    const fl =
      0.84 +
      0.34 * (N(t * 6, 2, 96) - 0.5) * 2 * calm +
      0.22 * (N(t * 15, 3, 96) - 0.5) * 2 * calm +
      logT * 0.5;
    fi += (fl * Math.min(1, age / 1.2 + 0.15) - fi) * Math.min(1, dt * 18);
    turn(t);
    // fluid
    const { v, q, p } = tx;
    const sw = a => a.reverse();
    go('adv');
    f1('uD', d);
    tex1({ uV: v[0].t, uQ: v[0].t });
    gl.uniform4f(L('uK'), 1, 1, 1, 1);
    to(v[1]);
    sw(v);
    go('force');
    f1('uD', d);
    f1('uT', t);
    f1('uW', wind);
    gl.uniform4f(L('uP'), pt[0] - GX, pt[1] - GT, pt[2], pt[3]);
    tex1({ uV: v[0].t, uQ: q[0].t });
    to(v[1]);
    sw(v);
    pt[2] *= 0.5;
    pt[3] *= 0.5;
    go('div');
    tex1({ uV: v[0].t });
    to(tx.d);
    go('jac');
    for (let i = 0; i < [16, 10, 6, 6][low]; i++) {
      tex1({ uP: p[0].t, uDv: tx.d.t });
      to(p[1]);
      sw(p);
    }
    go('grad');
    tex1({ uV: v[0].t, uP: p[0].t });
    to(v[1]);
    sw(v);
    go('adv');
    f1('uD', d);
    tex1({ uV: v[0].t, uQ: q[0].t });
    gl.uniform4f(L('uK'), 1, 1, 1, 1);
    to(q[1]);
    sw(q);
    go('src');
    f1('uD', d);
    f1('uT', t);
    f1('uB', logT);
    tex1({ uQ: q[0].t });
    to(q[1]);
    sw(q);
    // sparks and fireflies
    ov = [];
    if (emb.length < 90 && Math.random() < dt * (7 + logT * 160))
      emb.push({
        x: FX + rnd(-7, 7),
        y: GY + FZ - rnd(4, 14),
        vx: rnd(-9, 9),
        vy: -rnd(26, 60),
        a: 0,
        l: rnd(1.2, 3.6),
        s: rnd(0, 99),
      });
    emb = emb.filter(e => {
      e.a += dt;
      if (e.a > e.l) return false;
      e.vx += ((N(e.x * 0.04, e.y * 0.04 + t * 0.4, 97) - 0.5) * 120 + wind * 14 - e.vx * 0.8) * dt;
      e.vy += ((N(e.x * 0.04 + 9, e.y * 0.04 - t * 0.4, 98) - 0.55) * 70 - e.vy * 0.35) * dt;
      e.x += e.vx * dt;
      e.y += e.vy * dt;
      const f = 1 - e.a / e.l;
      const tw = 0.6 + 0.4 * Math.sin(t * 14 + e.s);
      dot1(e.x, e.y, 255, 90 + f * 120, 20 + f * 50, f * tw, f > 0.55 ? 2 : 1);
      return true;
    });
    for (const f of flies) {
      const x = f.x + Math.sin(t * 0.23 + f.s) * 22 + Math.sin(t * 0.7 + f.s * 3) * 6;
      const y = f.y + Math.sin(t * 0.31 + f.s * 2) * 9;
      const b = Math.max(0, Math.sin(t * 1.1 + f.s * 5));
      if (Math.hypot(x - FX, y - GY - FZ) > 52)
        dot1(x, y, 150, 235, 90, b * b * 0.6 * Math.max(0, 1 - wx.x * 2 - wx.s * 2), 2);
    }
    hands();
    smoke(t, dt);
    weather1(t, dt);
    for (let i = 0; i < 3; i++) {
      const a = t * (3 + i) + i * 2;
      dot1(
        FX - 47 + Math.sin(a) * 6 + Math.sin(a * 2.3) * 3,
        GY - 15 + Math.cos(a * 1.3) * 5,
        240,
        220,
        180,
        0.35,
      );
    }
    if (!shot && Math.random() < dt * 0.09)
      shot = { x: org[0] + (rnd(0.2, 0.9) * vw) / HD, y: org[1] + rnd(4, (vh / HD) * 0.2), a: 0 };
    if (shot) {
      shot.a += dt;
      shot.x += 190 * dt;
      shot.y += 80 * dt;
      if (shot.a > 0.8) shot = null;
    }
    if (!passer && Math.random() < dt * 0.22) {
      const w = any([
        [0, 17, 8],
        [13, 20, 29],
        [-37, -13, 31],
      ]);
      const r = Math.random() < 0.5;
      passer = { x: FX + (r ? w[0] : w[1]), e: FX + (r ? w[1] : w[0]), y: w[2], d: r ? 1 : -1 };
    }
    if (passer) {
      passer.x += passer.d * 13 * dt;
      if ((passer.x - passer.e) * passer.d > 0) passer = null;
    }
    aim[0] += (look2[0] - aim[0]) * Math.min(1, dt * 3);
    const s = bufs.s;
    const L0 = [];
    for (let i = 0; i < 3; i++)
      L0.push(
        FX + (N(t * 7, i, 99) - 0.5) * 9 * calm + (i - 1) * 2.2,
        9 + i * 2 + (N(t * 8, i + 4, 99) - 0.5) * 6 * calm + logT * 5,
        FZ + (N(t * 6, i + 8, 99) - 0.5) * 4 * calm,
        1,
      );
    const br = o => (Math.sin(t * 1.5 + o) > 0.55 ? 1 : 0);
    const C3 = [
      FX - 28,
      br(0),
      26,
      0,
      FX + 28,
      br(2),
      26,
      1,
      FX + 27,
      0,
      50,
      catUp > 0 ? 5 : 2 + (Math.sin(t * 1.7) > 0.1 ? 1 : 0),
    ];
    const LA = [FX - 47, 16, 12, 0.9 + 0.1 * Math.sin(t * 8)];
    go('vol');
    tex1({ uB: tx.B, uS: tx.S });
    f2('uO', ...org);
    f1('uT', t % 3000);
    f1('uFi', fi);
    gl.uniform4fv(L('uL'), L0);
    gl.uniform4fv(L('uC'), C3);
    gl.uniform4f(L('uLa'), ...LA);
    gl.uniform1i(L('uZ'), game.rich ? [12, 7, 4, 3][low] : 3);
    to(bufs.v);
    go('scene');
    tex1({ uA: tx.A, uB: tx.B, uG: tx.G, uFa: tx.F, uS: tx.S, uQ: q[0].t, uPv: s[0].t, uVo: bufs.v.t });
    f2('uO', ...org);
    f2('uVs', vw, vh);
    f2('uMo', ...(wide ? [FX + Math.min(101, (vw / HD) * 0.27), 140] : [FX + 63, 146]));
    f1('uT', t % 3000);
    f1('uFi', fi);
    f1('uW', wind);
    gl.uniform4f(L('uWx'), wx.x, wx.y, wx.z, wx.s);
    gl.uniform4f(L('uBo'), wx.bx, wx.by, wx.bo > 0.3 ? 1 : wx.bo * 2, wx.bs);
    f1('uFl', wx.fl);
    f1('uWet', wx.wet);
    f1('uSno', wx.sno);
    f1('uMi', wx.m);
    f1('uWarm', Math.min(1, Math.max(0, age - 0.3)));
    gl.uniform4fv(L('uL'), L0);
    gl.uniform4fv(L('uC'), C3);
    gl.uniform4f(
      L('uPs'),
      passer ? passer.x : 0,
      passer ? passer.y : 0,
      passer ? passer.d : 1,
      passer ? 1 : 0,
    );
    gl.uniform4f(
      L('uSh'),
      shot ? shot.x : 0,
      shot ? shot.y : 0,
      0,
      shot ? Math.sin((shot.a / 0.8) * 3.14) : 0,
    );
    gl.uniform4f(L('uLa'), ...LA);
    to(s[1]);
    if (ov.length) {
      go('pts');
      f2('uVs', vw, vh);
      gl.bindVertexArray(tx.pa);
      gl.bindBuffer(gl.ARRAY_BUFFER, tx.pb);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(ov), gl.STREAM_DRAW);
      for (const i of [0, 1]) {
        gl.enableVertexAttribArray(i);
        gl.vertexAttribPointer(i, 3 + i, gl.FLOAT, false, 28, i * 12);
      }
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      gl.drawArrays(gl.POINTS, 0, ov.length / 7);
      gl.disable(gl.BLEND);
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
      gl.bindVertexArray(null);
      gl.bindBuffer(gl.ARRAY_BUFFER, null);
    }
    sw(s);
    go('blur');
    const bl = (a, b, x, y, th) => {
      tex1({ uI: a.t });
      f2('uR', b.w, b.h);
      f2('uDi', x, y);
      f1('uTh', th);
      to(b);
    };
    bl(s[0], bufs.a[0], 1, 0, 0.55);
    bl(bufs.a[0], bufs.a[1], 0, 1, 0);
    bl(bufs.a[1], bufs.b[0], 1, 0, 0);
    bl(bufs.b[0], bufs.b[1], 0, 1, 0);
    go('fin');
    tex1({ uI: s[0].t, uB1: bufs.a[1].t, uB2: bufs.b[1].t, uQ: q[0].t, uTi: tx.T, uFo: T.uFont });
    const w = cv.width;
    const h = cv.height;
    const css = w / cv.clientWidth;
    let ts;
    let tp;
    if (wide) {
      ts = Math.max(2, Math.round((w * 0.36) / 208) * 2);
      tp = [w * 0.045 + (parseFloat(getComputedStyle($('ttl')).left) - 14 || 0) * css, h * 0.13];
    } else {
      ts = Math.max(2, Math.floor((w * 0.86) / 208) * 2);
      tp = [(w - ts * 104) / 2, h * 0.055];
    }
    let zo = 0;
    let ou = 0;
    if (going) {
      going.t = t - (going.s ??= t);
      const f = Math.min(1, going.t / (calm < 1 ? 0.3 : 1.25));
      zo = calm < 1 ? 0 : f * f * f;
      ou = calm < 1 ? f : Math.max(0, (f - 0.8) * 5);
    }
    f2('uR', w, h);
    f2('uVs', vw, vh);
    f2('uO', ...org);
    f1('uSc', k / HD);
    f1('uT', t % 3000);
    f1('uIn', In);
    f1('uOut', ou);
    f1('uFi', fi);
    f1('uZo', zo);
    f1('uTs', ts);
    f2('uTp', tp[0] | 0, tp[1] | 0);
    gl.uniform1i(L('uMd'), game.mode);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, w, h);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    night(dt, t);
    if (ou > 0.999) {
      const f = going.f;
      going = null;
      close();
      f();
    }
  }
  // crickets, an owl a long way off, and the fire spitting
  function night(dt, t) {
    if (!AC || !game.snd || AC.state != 'running') return;
    chirp -= dt;
    if (chirp < 0) {
      chirp = rnd(0.5, 1.6);
      const f = rnd(4100, 4700);
      for (let i = 0; i < 3; i++) tone(f, f, 0.035, 0.0035, null, i * 0.06, 'sine', 0.004);
    }
    if (Math.random() < dt * 0.03)
      for (const [o, l] of [
        [0, 0.35],
        [0.5, 0.18],
        [0.72, 0.5],
      ])
        tone(392, 370, l, 0.012, null, o, 'sine', 0.06);
    if (Math.random() < dt * 2.6)
      tone(rnd(900, 2600), 200, 0.025, rnd(0.004, 0.02), null, 0, 'square', 0.001);
  }
  const world = e => {
    const r = cv.getBoundingClientRect();
    const c = cv.width / r.width / k;
    return [(e.clientX - r.left) * c + org[0], (e.clientY - r.top) * c + org[1]];
  };
  cv.addEventListener(
    'pointerdown',
    e => {
      if (!on) return;
      e.stopImmediatePropagation();
      audio();
      const [x, y] = world(e);
      tap = [x, y];
      if (Math.hypot(x - FX, (y - (GY + FZ - 16)) * 0.7) < 17) {
        logT = 1;
        pt = [FX, GY + FZ - 8, rnd(-30, 30), -150];
        sfx('hit');
        for (let i = 0; i < 46; i++)
          emb.push({
            x: FX + rnd(-8, 8),
            y: GY + FZ - rnd(3, 16),
            vx: rnd(-46, 46),
            vy: -rnd(30, 120),
            a: 0,
            l: rnd(0.8, 3),
            s: rnd(0, 99),
          });
        return;
      }
      for (const s of seats)
        if (s.c && Math.abs(x - s.x - FX) < 13 && Math.abs(y - (GY + s.z - 13)) < 17) {
          const l = HELLO[s.c] || ['“Evening.”'];
          s.n = ((s.n ?? -1) + 1) % l.length;
          $('tsay').textContent = l[s.n];
          clearTimeout(s.h);
          s.h = setTimeout(() => ($('tsay').textContent = ''), 4200);
        }
    },
    true,
  );
  cv.addEventListener(
    'pointermove',
    e => {
      if (!on) return;
      e.stopImmediatePropagation();
      const [x, y] = world(e);
      if (tap) {
        pt = [x, y, clamp((x - tap[0]) * 14, -160, 160), clamp((y - tap[1]) * 14, -160, 160)];
        tap = [x, y];
      }
    },
    true,
  );
  for (const n of ['pointerup', 'pointercancel'])
    cv.addEventListener(
      n,
      e => {
        if (on) {
          tap = null;
          e.stopImmediatePropagation();
        }
      },
      true,
    );
  function open() {
    game.run = null;
    shut();
    on = true;
    born = 0;
    if (nextW < 1e8) nextW = 0;
    going = null;
    gather();
    document.body.classList.add('title');
    $('tm').hidden = false;
    $('topt').hidden = true;
    $('tmain').hidden = false;
    menuOpen(false);
    size();
  }
  function close() {
    on = false;
    $('tm').hidden = true;
    document.body.classList.remove('title');
    game.fresh = 1;
    size();
  }
  const leave = f => {
    if (going) return;
    audio();
    sfx('whoosh');
    going = { t: 0, f };
    $('tm').hidden = true;
  };
  return {
    get rain() {
      return wx.x * (1 + wx.y * 0.5);
    },
    get gust() {
      return wx.z;
    },
    set sky(k) {
      now = k;
      nextW = 1e9;
      const g = SKIES[k];
      for (const q of 'xyzsm') wx[q] = g[q] || 0;
      wx.wet = wx.x > 0.15 ? 1 : 0;
      wx.sno = wx.s ? 0.82 : 0;
    },
    get sky() {
      return now;
    },
    poke() {
      boltT = batT = eyeT = 0;
      catUp = 4;
    },
    open,
    close,
    frame: run1,
    leave,
    get on() {
      return on;
    },
    gather,
  };
})();
// buttons
const askNew = () => {
  const s = saved();
  if (s)
    panel(
      `<h2>Start over?</h2><p>${CLS[s.cls || 'mage'].n}’s run on round ${s.pick ? s.n + 1 : s.n} will be gone.</p><div class="row"><button data-i="x">Keep it</button><button data-i="tnew">Start over</button></div>`,
    );
  else Title.leave(newRun);
};
$('tnew').onclick = askNew;
$('tgo').onclick = () => {
  const s = saved();
  if (s) Title.leave(() => beginRun(s));
};
