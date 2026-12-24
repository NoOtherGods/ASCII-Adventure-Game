// Light worked out once, when the floor is made: as many lamps as we like, soft shadows, and light with a picture in it.
// The live lights (fires, lanterns, spells) go on top.

import { H, W } from '../art/paint.js';
import { game } from '../core/game.js';
import { T, gl, hfbo, mk, put, tex } from '../core/gpu.js';

const V0 = `#version 300 es
void main(){vec2 p=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.);gl_Position=vec4(p,0,1);}`;
const HEAD = `#version 300 es
precision highp float;precision highp int;precision highp sampler2D;
uniform sampler2D uNrm,uOcc,uPic;uniform vec4 uL;uniform vec3 uC,uO,uU,uV,uD;uniform float uSoft,uAirK;out vec4 o;
const ivec2 S=ivec2(${W},${H});
float hs(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float oc(vec2 p){return texelFetch(uOcc,clamp(ivec2(p),ivec2(0),S-1),0).r*255.;}
vec4 nr(ivec2 p){return texelFetch(uNrm,clamp(p,ivec2(0),S-1),0);}
vec3 nor(vec4 b){vec2 n=(b.rg*255.-128.)/127.;return vec3(n,sqrt(max(0.,1.-dot(n,n))));}
bool gone(vec4 b){int k=int(b.a*255.+.5);return k==3||k==4;}
// Where a line from Q toward the source goes through the picture. xy: the spot on it, z: how far
vec3 hit(vec3 Q,vec3 D){vec3 N=cross(uU,uV);float t=dot(uO-Q,N)/dot(D,N);vec3 h=Q+D*t-uO;return vec3(dot(h,uU)/dot(uU,uU),dot(h,uV)/dot(uV,uV),t);}
vec3 pic(vec3 h){if(h.z<=0.||abs(h.x)>=1.||abs(h.y)>=1.)return vec3(0);vec3 c=texture(uPic,h.xy*.5+.5).rgb;return c*c;}
`;
const SRC = {
  // A lamp with some size to it, so its shadows go soft further away
  lamp: `void main(){ivec2 p=ivec2(gl_FragCoord.xy);vec4 b=nr(p);if(gone(b)){o=vec4(0);return;}float h=b.b*255.;vec3 n=nor(b),Q=vec3(gl_FragCoord.x,gl_FragCoord.y+h,h)+n*1.6;
 vec3 d=uL.xyz-Q;float D=length(d);if(D>uL.w){o=vec4(0);return;}float at=1.-D*D/(uL.w*uL.w);at*=at;at/=1.+D*D/2200.;float nd=max(0.,(dot(n,d/D)+.25)/1.25),s=0.,j=hs(gl_FragCoord.xy);
 for(int i=0;i<7;i++){float a=(float(i)+j)*2.4,r=sqrt((float(i)+.5)/7.)*uSoft;vec3 e=d+vec3(cos(a)*r,sin(a)*r,0.);float k=1.;for(int m=0;m<22;m++){vec3 q=Q+e*(float(m)+.5)/23.;if(oc(q.xy)>q.z+.8){k=0.;break;}}s+=k;}
 o=vec4(uC*at*(nd*s/7.+.05),0);}`,
  // Light with a picture in it: a window, or a hole in the roof
  cast: `void main(){ivec2 p=ivec2(gl_FragCoord.xy);vec4 b=nr(p);if(gone(b)){o=vec4(0);return;}float h=b.b*255.;vec3 n=nor(b),Q=vec3(gl_FragCoord.x,gl_FragCoord.y+h,h)+n*1.2,c=vec3(0);
 float t=0.,j=hs(gl_FragCoord.yx);for(int i=0;i<6;i++){float a=(float(i)+j)*2.4,r=sqrt((float(i)+.5)/6.)*uSoft;vec3 g=hit(Q,normalize(uD+vec3(cos(a),0.,sin(a))*r));c+=pic(g);t=max(t,g.z);}
 if(c==vec3(0)){o=vec4(0);return;}float s=1.;for(int m=0;m<44;m++){vec3 q=Q+uD*t*(float(m)+.5)/46.;if(oc(q.xy)>q.z+.8){s=0.;break;}}
 o=vec4(uC*c/6.*s*max(.22,dot(n,uD)),0);}`,
  // The same light hanging in the dust on its way down
  beam: `void main(){ivec2 p=ivec2(gl_FragCoord.xy)*2;vec4 b=nr(p);float h=gone(b)?0.:b.b*255.;vec3 v=vec3(0);float j=hs(gl_FragCoord.xy);
 for(int k=0;k<26;k++){float z=h+(150.-h)*(float(k)+j)/26.;vec3 P=vec3(float(p.x)+.5,float(p.y)+z+.5,z),g=hit(P,uD),c=pic(g);if(c==vec3(0))continue;float s=1.;for(int m=0;m<10;m++){vec3 q=P+uD*g.z*(float(m)+.5)/11.;if(oc(q.xy)>q.z+.8){s=0.;break;}}v+=c*s*exp(-z/95.);}
 o=vec4(uC*v/26.*uAirK*.17,0);}`,
  halo: `void main(){ivec2 p=ivec2(gl_FragCoord.xy)*2;float h=nr(p).b*255.;vec3 v=vec3(0);float j=hs(gl_FragCoord.xy);
 for(int k=0;k<7;k++){float z=h+(70.-h)*(float(k)+j)/7.;vec3 P=vec3(float(p.x)+.5,float(p.y)+z+.5,z),d=uL.xyz-P;float D=length(d);if(D>uL.w)continue;float at=1.-D/uL.w;at*=at;at/=1.+D*D/900.;float s=1.;for(int m=0;m<7;m++){vec3 q=P+d*(float(m)+.5)/8.;if(oc(q.xy)>q.z+.8){s=0.;break;}}v+=uC*at*s;}
 o=vec4(v/7.*uAirK,0);}`,
  // Corners and the feet of things are darker, because less light finds its way in
  nook: `void main(){ivec2 p=ivec2(gl_FragCoord.xy);vec4 b=nr(p);float h=b.b*255.;vec3 n=nor(b);vec2 Q=vec2(gl_FragCoord.x,gl_FragCoord.y+h)+n.xy*2.;float a=0.,j=hs(gl_FragCoord.xy);
 for(int i=0;i<12;i++){float k=(float(i)+j)/12.*6.2832;vec2 d=vec2(cos(k),sin(k));float m=0.;for(int s=1;s<7;s++){float r=float(s)*float(s)*1.1;m=max(m,clamp((oc(Q+d*r)-h-1.)/(r+3.),0.,1.));}a+=m;}
 o=vec4(0,0,0,1.-.8*a/12.);}`,
};
const GP = {};
for (const k in SRC) {
  const p = gl.createProgram();
  gl.attachShader(p, mk(gl.VERTEX_SHADER, V0));
  gl.attachShader(p, mk(gl.FRAGMENT_SHADER, HEAD + SRC[k]));
  gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
  GP[k] = p;
}
const BK = hfbo(W, H);
const AIR = hfbo(W / 2, H / 2);
T.uBk = BK.t;
T.uAir = AIR.t;
const sheet = tex(gl.LINEAR);
let lamps = [];
let casts = [];
export const Glow = {
  due: 0,
  clear() {
    Glow.due = 1;
    lamps = [];
    casts = [];
  },
  // x, y: where it stands. z: how high up. air: how much the dust round it shows
  lamp(x, y, z, c, r, i, { soft = 7, air = 1 } = {}) {
    lamps.push({ L: [x, y, z, r], c: c.map(v => v * i), soft, air });
  },
  // o: middle of the picture. u, v: half its width and height, as directions. d: toward the light. f(a, b): its colours, a and b from 0 to 1
  cast(o, u, v, d, i, w, h, f, { soft = 0.02, air = 1, c = [1, 1, 1] } = {}) {
    const n = Math.hypot(...d);
    const pic = new Uint8Array(w * h * 4);
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const q = f(x, y);
        if (q) pic.set([q[0], q[1], q[2], 255], (y * w + x) * 4);
      }
    casts.push({ o, u, v, d: d.map(k => k / n), c: c.map(k => k * i), pic, w, h, soft, air });
  },
  bake() {
    if (!Glow.due) return;
    Glow.due = 0;
    let p;
    const go = k => {
      p = GP[k];
      gl.useProgram(p);
      ['uNrm', 'uOcc', 'uPic'].forEach((n, i) => {
        gl.activeTexture(gl.TEXTURE0 + i);
        gl.bindTexture(gl.TEXTURE_2D, i == 2 ? sheet : T[n]);
        gl.uniform1i(gl.getUniformLocation(p, n), i);
      });
      gl.activeTexture(gl.TEXTURE15);
    };
    const set = (n, v) => {
      const l = gl.getUniformLocation(p, n);
      if (v.length) gl['uniform' + v.length + 'fv'](l, v);
      else gl.uniform1f(l, v);
    };
    const into = (t, k) => {
      gl.bindFramebuffer(gl.FRAMEBUFFER, t.b);
      gl.viewport(0, 0, t.w, t.h);
      return ([x0, y0, x1, y1]) => {
        gl.scissor(
          Math.max(0, x0 / k) | 0,
          Math.max(0, y0 / k) | 0,
          Math.max(1, (x1 - x0) / k) | 0,
          Math.max(1, (y1 - y0) / k) | 0,
        );
        gl.drawArrays(gl.TRIANGLES, 0, 3);
      };
    };
    const round = ({ L: [x, y, z, r] }) => [x - r, y - z - r, x + r, y + r];
    // Everywhere a picture could land
    const fan = q => {
      const xs = [];
      const ys = [];
      for (const a of [-1, 1])
        for (const b of [-1, 1]) {
          const P = [0, 1, 2].map(i => q.o[i] + q.u[i] * a + q.v[i] * b);
          const t = P[2] / Math.max(0.05, q.d[2]);
          xs.push(P[0], P[0] - q.d[0] * t);
          ys.push(P[1] - P[2], P[1] - q.d[1] * t);
        }
      return [Math.min(...xs) - 20, Math.min(...ys) - 60, Math.max(...xs) + 20, Math.max(...ys) + 20];
    };
    const pic = q => {
      put(sheet, q.w, q.h, q.pic);
      for (const [n, v] of [
        ['uO', q.o],
        ['uU', q.u],
        ['uV', q.v],
        ['uD', q.d],
        ['uC', q.c],
        ['uSoft', q.soft],
        ['uAirK', q.air],
      ])
        set(n, v);
    };
    gl.clearColor(0, 0, 0, 1);
    for (const t of [BK, AIR]) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, t.b);
      gl.clear(gl.COLOR_BUFFER_BIT);
    }
    gl.enable(gl.SCISSOR_TEST);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE);
    gl.colorMask(true, true, true, false);
    let at = into(BK, 1);
    go('lamp');
    for (const l of lamps) {
      set('uL', l.L);
      set('uC', l.c);
      set('uSoft', l.soft);
      at(round(l));
    }
    go('cast');
    for (const q of casts) {
      pic(q);
      at(fan(q));
    }
    at = into(AIR, 2);
    go('halo');
    for (const l of lamps)
      if (l.air) {
        set('uL', [...l.L.slice(0, 3), l.L[3] * 0.7]);
        set('uC', l.c);
        set('uAirK', l.air * 0.14);
        at(round(l));
      }
    go('beam');
    for (const q of casts)
      if (q.air) {
        pic(q);
        at(fan(q));
      }
    gl.disable(gl.BLEND);
    gl.colorMask(false, false, false, true);
    at = into(BK, 1);
    go('nook');
    at([0, 0, W, H]);
    gl.colorMask(true, true, true, true);
    gl.disable(gl.SCISSOR_TEST);
    game.fresh = 1;
  },
};
