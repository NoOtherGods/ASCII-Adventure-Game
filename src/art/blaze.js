// Fire and smoke: one sheet of moving air over the whole room

import { H, W } from './paint.js';
import { SHOW } from '../core/flags.js';
import { game } from '../core/game.js';
import { HF, T, gl, hfbo, mk, put, putPart, tex } from '../core/gpu.js';
import { N, R } from '../core/util.js';
import { TW, tc, tf } from '../fight/state.js';
import { hotT, smk } from '../world/smoke.js';
import { FC, FW, age, burn, fuel, ghost } from '../world/stuff.js';

// Fire and smoke: one sheet of moving air over the whole room. Everything that burns feeds it, everyone who moves stirs it
export const Blaze = (() => {
  const N1 = W / 2;
  const N2 = H / 2;
  const DEEP1 = H / 320; // where it stands is kept in one byte, so a tall map needs bigger steps
  const ok = !!HF;
  const E = new Uint8Array(N1 * N2 * 4);
  let pr;
  let tx;
  let cu;
  let live = 0;
  let puffs = [];
  let gu = [0, 0, 0, 0, 0];
  const was = new WeakMap();
  const HEAD = `#version 300 es
precision highp float;precision highp int;precision highp sampler2D;out vec4 o;const vec2 G=vec2(${N1}.,${N2}.);uniform sampler2D uV,uQ,uE,uP,uDv;uniform float uD,uT;
float h1(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float n2(vec2 p){vec2 i=floor(p),f=p-i;f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}
`;
  const SRC = {
    adv: `void main(){vec2 p=gl_FragCoord.xy,v=texelFetch(uV,ivec2(p),0).xy;o=texture(uQ,(p-uD*v)/G);}`,
    force: `uniform vec4 uM[16],uB[6],uG;uniform vec2 uA;uniform int uN,uK;
float cu(ivec2 p){return texelFetch(uV,p+ivec2(1,0),0).y-texelFetch(uV,p-ivec2(1,0),0).y-texelFetch(uV,p+ivec2(0,1),0).x+texelFetch(uV,p-ivec2(0,1),0).x;}
void main(){ivec2 p=ivec2(gl_FragCoord.xy);vec2 v=texelFetch(uV,p,0).xy,f=vec2(p);vec4 q=texelFetch(uQ,p,0);
 v.y-=uD*(min(q.x,1.2)*230.+q.y*7.);v+=uD*uA*(.3+min(1.,q.y*2.)+q.x);v.x+=uD*(n2(vec2(f.x*.09,f.y*.09+uT*1.6))-.5)*(q.x*520.+q.y*55.);
 float c=cu(p);vec2 g=vec2(abs(cu(p+ivec2(1,0)))-abs(cu(p-ivec2(1,0))),abs(cu(p+ivec2(0,1)))-abs(cu(p-ivec2(0,1))));g/=length(g)+1e-3;v+=uD*8.*c*vec2(g.y,-g.x);
 for(int i=0;i<uN;i++){vec2 d=(f-uM[i].xy)/vec2(5.,8.);float k=exp(-dot(d,d));v+=(uM[i].zw*1.15-v)*k*min(1.,uD*30.)*min(1.,length(uM[i].zw)*.06);}
 for(int i=0;i<uK;i++){vec2 d=f-uB[i].xy;float l=length(d)+.5;v+=d/l*uB[i].z*exp(-l*l/(uB[i].w*uB[i].w));}
 if(uG.z!=0.||uG.w!=0.){vec2 d=f-uG.xy;v+=uD*uG.zw*exp(-dot(d,d)/5200.);}
 v*=exp(-uD*1.6);if(p.x<1||p.y<1||p.x>${N1 - 2}||p.y>${N2 - 2})v*=0.;o=vec4(clamp(v,-240.,240.),0,1);}`,
    // x heat, y smoke, z how much of the heat is ghost fire, w where on the floor it came from (so people can stand in front of it)
    src: `void main(){ivec2 p=ivec2(gl_FragCoord.xy);vec4 q=max(texelFetch(uQ,p,0),0.),e=texelFetch(uE,p,0);vec2 f=vec2(p);float b=q.w/(q.x+q.y+1e-4),gh=q.z/(q.x+1e-4);
 float t=max(0.,q.x-uD*(.9+q.x*1.15+n2(f*.24+vec2(0,uT*3.))*1.75));q.x=t;
 float s=e.r*1.32*(.25+1.2*n2(vec2(f.x*.4+uT*2.,f.y*.34+uT*7.)));if(s>q.x){q.x=s;b=e.a*${(331.5 * DEEP1).toFixed(1)};gh=e.b;}
 if(e.g>0.){float w=e.g*uD*4.5*(.4+1.2*n2(f*.13+vec2(uT*.7,uT*.4)));b=mix(b,e.a*${(331.5 * DEEP1).toFixed(1)},w/(q.x+q.y+w+1e-4));q.y+=w;}
 q.y*=exp(-uD*.8);q.y=min(q.y,1.1);if(p.y<2||p.x<2||p.x>${N1 - 3})q*=.6;q.z=gh*q.x;q.w=b*(q.x+q.y);o=q;}`,
    div: `void main(){ivec2 p=ivec2(gl_FragCoord.xy);o=vec4(.5*(texelFetch(uV,p+ivec2(1,0),0).x-texelFetch(uV,p-ivec2(1,0),0).x+texelFetch(uV,p+ivec2(0,1),0).y-texelFetch(uV,p-ivec2(0,1),0).y));}`,
    jac: `float P(ivec2 p){return texelFetch(uP,clamp(p,ivec2(0),ivec2(G)-1),0).x;}void main(){ivec2 p=ivec2(gl_FragCoord.xy);o=vec4((P(p+ivec2(1,0))+P(p-ivec2(1,0))+P(p+ivec2(0,1))+P(p-ivec2(0,1))-texelFetch(uDv,p,0).x)*.25);}`,
    grad: `float P(ivec2 p){return texelFetch(uP,clamp(p,ivec2(0),ivec2(G)-1),0).x;}void main(){ivec2 p=ivec2(gl_FragCoord.xy);o=vec4(texelFetch(uV,p,0).xy-.5*vec2(P(p+ivec2(1,0))-P(p-ivec2(1,0)),P(p+ivec2(0,1))-P(p-ivec2(0,1))),0,1);}`,
  };
  const go = n => {
    cu = pr[n];
    gl.useProgram(cu.p);
  };
  const L = n => (n in cu.u ? cu.u[n] : (cu.u[n] = gl.getUniformLocation(cu.p, n)));
  const to = t => {
    gl.bindFramebuffer(gl.FRAMEBUFFER, t.b);
    gl.viewport(0, 0, N1, N2);
    const w = game.win;
    if (w) {
      gl.enable(gl.SCISSOR_TEST);
      gl.scissor(w[0] >> 1, w[1] >> 1, (w[2] - w[0]) >> 1, (w[3] - w[1]) >> 1);
    }
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    if (w) gl.disable(gl.SCISSOR_TEST);
  };
  const tie = m => {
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
  const wipe = () => {
    if (!tx) return;
    for (const t of [...tx.v, ...tx.q, ...tx.p, tx.d]) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, t.b);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
    }
    puffs = [];
    gu = [0, 0, 0, 0, 0];
    live = 0;
  };
  function make() {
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
    const h = () => hfbo(N1, N2);
    tx = { v: [h(), h()], q: [h(), h()], p: [h(), h()], d: h(), e: tex() };
    wipe();
    put(tx.e, N1, N2, E);
    T.uFq = tx.q[0].t;
  }
  // Paint a soft spot of heat or smoke. x,y in room pixels, base is the floor it stands on.
  function spot(x, y, rx, ry, heat, smoke, base, g) {
    const X = x / 2;
    const Y = y / 2;
    const a = Math.max(0.8, rx / 2);
    const b = Math.max(0.8, ry / 2);
    const B = Math.max(1, Math.min(255, DEEP1 > 1 ? Math.ceil(base / 1.3 / DEEP1) : base / 1.3)) | 0;
    for (let v = Math.max(0, Math.ceil(Y - b)); v <= Math.min(N2 - 1, Y + b); v++)
      for (let u = Math.max(0, Math.ceil(X - a)); u <= Math.min(N1 - 1, X + a); u++) {
        const d = ((u - X) / a) ** 2 + ((v - Y) / b) ** 2;
        if (d > 1) continue;
        const j = (v * N1 + u) * 4;
        const k = 1 - d * 0.75;
        const h = heat * k * 255;
        const s = smoke * k * 255;
        if (h >= E[j] && h > 0) {
          E[j] = Math.min(255, h);
          E[j + 2] = g ? 255 : 0;
          E[j + 3] = B;
        }
        if (s > E[j + 1]) {
          E[j + 1] = Math.min(255, s);
          if (!E[j]) E[j + 3] = B;
        }
      }
  }
  function feed(es, t) {
    E.fill(0);
    let any = 0;
    const F = SHOW.fire;
    const S = SHOW.smoke;
    for (const l of game.lights)
      if (l.type == 'fire' && !l.kicked && l.k > 0.05) {
        any = 1;
        const y = l.y - l.z + (l.z > 12 ? 7 : 3);
        const k = l.k * (0.82 + 0.18 * Math.sin(t * 3 + l.s));
        const r = l.sz * (l.sz > 8 ? 0.95 : 0.8);
        if (F)
          spot(
            l.x,
            y,
            r,
            Math.min(4, 1.5 + l.sz * 0.2),
            Math.min(1, 0.66 + l.sz * 0.02) * k,
            0,
            l.y + 5,
            l.g,
          );
        if (S) spot(l.x, y - 14, r * 0.7, 3, 0, 0.1 * k, l.y + 5);
      }
    for (let i = 0; i < burn.length; i++)
      if (burn[i] > 0) {
        any = 1;
        const x = (i % FW) * FC + 4;
        const y = ((i / FW) | 0) * FC + 6;
        const k = Math.min(1, age[i] * 3, burn[i] * 1.1);
        const q = N(i * 1.7, t * 1.3, 41);
        if (F)
          spot(
            x + (R(i, 5) - 0.5) * 4,
            y,
            4 + 3 * R(i, 3),
            3,
            (0.55 + 0.7 * q * (0.4 + R(i, 3))) * k * (fuel[i] > 1 ? 1.2 : 1),
            0,
            y + 4,
            ghost[i],
          );
        if (S && q > 0.45) spot(x, y - 16, 4, 3, 0, 0.12 * k, y + 4);
      }
    if (S)
      for (let i = 0; i < smk.length; i++)
        if (smk[i] && !hotT[i]) {
          any = 1;
          const x = tc(i % TW);
          const y = tf((i / TW) | 0);
          const d = smk[i] > 1 ? 1 : 0.6;
          spot(
            x + Math.sin(t * 0.8 + i) * 3,
            y + Math.cos(t * 0.6 + i * 2) * 2 - 3,
            10,
            7,
            0,
            0.62 * d,
            y + 3,
          );
        }
    for (const u of es)
      if (u.burning && u.hp > 0 && u.x > 0 && !u.drop) {
        any = 1;
        const k = u.weak ? 0.7 : 1;
        if (F) {
          spot(u.x - 5 * k, u.y - 3, 3.4, 3.5, 0.85 * k, 0, u.y + 1);
          spot(u.x + 5 * k, u.y - 6 * k, 3.4, 3.5, 0.8 * k, 0, u.y + 1);
          spot(u.x, u.y - 16 * k, 4, 3, 0.7 * k, 0, u.y + 1);
        }
        if (S) spot(u.x, u.y - 20 * k, 4, 3, 0, 0.25, u.y + 1);
      }
    for (const q of game.art)
      if (q.p == 'fire' && !q.wait) {
        if (q.k == 'comet') {
          any = 1;
          if (F) spot(q.x, q.y, 6, 5, 1, 0, q.y + 14);
          if (S) spot(q.x, q.y, 4, 3, 0, 0.5, q.y + 14);
        } else if ((q.k == 'burst' || (q.k == 'ring' && (q.r || 0) > 28)) && !q.fed) {
          q.fed = 1;
          puff(q.x, q.y + 4, (q.r || 18) * 0.7, 1, q.k == 'ring' ? 150 : 110);
        }
      }
    for (const q of puffs) {
      any = 1;
      const a = q.a / q.l;
      if (F && q.h)
        spot(
          q.x,
          q.y,
          q.r * (1 - a * 0.3),
          q.r * 0.6 * (1 - a * 0.3),
          q.h * (1 - a * 0.5),
          0,
          q.y + q.r * 0.6 + 4,
          q.g,
        );
      if (S)
        spot(q.x, q.y - 4, q.r, q.r * 0.6, 0, (q.s == null ? 0.9 : q.s) * (1 - a * 0.5), q.y + q.r * 0.6 + 4);
    }
    return any;
  }
  const puff = (x, y, r, h, imp, o = {}) => {
    if (puffs.length < 10) puffs.push({ x, y, r, h, imp, a: 0, l: 0.16, ...o });
  };
  const blow = (x, y, a, b, l = 0.7) => {
    gu = [x / 2, y / 2, a, b, l];
  };
  function step(dt, t, es) {
    if (!ok || (!SHOW.fire && !SHOW.smoke)) {
      T.uFq = T.uOv;
      Blaze.on = 0;
      return;
    }
    if (!tx) make();
    const any = feed(es, t);
    live = any ? 4 : live - dt;
    Blaze.on = live > 0 ? 1 : 0;
    if (live <= 0) return;
    const d = Math.min(dt, 1 / 30);
    if (d <= 0) return;
    const M = [];
    const B = [];
    for (const u of es) {
      const p = was.get(u);
      if (p && SHOW.bend && u.x > 0 && M.length < 64) {
        let a = (u.x - p[0]) / 2 / Math.max(dt, 0.004);
        let b = (u.y - p[1]) / 2 / Math.max(dt, 0.004);
        const l = Math.hypot(a, b);
        if (l > 1.5 && Math.hypot(u.x - p[0], u.y - p[1]) < 30) {
          const k = Math.min(1, 130 / l);
          M.push(u.x / 2, (u.y - 9) / 2, a * k, b * k);
        }
      }
      was.set(u, [u.x, u.y]);
    }
    for (const q of puffs)
      if (!q.done && B.length < 24) {
        q.done = 1;
        B.push(q.x / 2, q.y / 2, q.imp, q.r * 0.8);
      }
    puffs = puffs.filter(q => (q.a += dt) < q.l);
    game.win ? putPart(tx.e, N1, 2, E) : put(tx.e, N1, N2, E);
    const { v, q, p } = tx;
    const sw = a => a.reverse();
    const D = () => {
      gl.uniform1f(L('uD'), d);
      gl.uniform1f(L('uT'), t % 500);
    };
    go('adv');
    D();
    tie({ uV: v[0].t, uQ: v[0].t });
    to(v[1]);
    sw(v);
    go('force');
    D();
    tie({ uV: v[0].t, uQ: q[0].t });
    const wn = game.wx && game.wx.gust ? game.wx.gust : game.room.out ? [0.5, 0] : [0, 0];
    gl.uniform2f(L('uA'), wn[0] * 26 + (N(t * 0.13, 1, 95) - 0.5) * (game.room.out ? 30 : 9), wn[1] * 20);
    gl.uniform1i(L('uN'), M.length / 4);
    if (M.length) gl.uniform4fv(L('uM'), M);
    gl.uniform1i(L('uK'), B.length / 4);
    if (B.length) gl.uniform4fv(L('uB'), B);
    gl.uniform4f(L('uG'), gu[0], gu[1], ...(gu[4] > 0 ? [gu[2], gu[3]] : [0, 0]));
    gu[4] -= dt;
    to(v[1]);
    sw(v);
    go('div');
    tie({ uV: v[0].t });
    to(tx.d);
    go('jac');
    for (let i = 0; i < [6, 9, 12][game.rich ? game.qual : 0]; i++) {
      tie({ uP: p[0].t, uDv: tx.d.t });
      to(p[1]);
      sw(p);
    }
    go('grad');
    tie({ uV: v[0].t, uP: p[0].t });
    to(v[1]);
    sw(v);
    go('adv');
    D();
    tie({ uV: v[0].t, uQ: q[0].t });
    to(q[1]);
    sw(q);
    go('src');
    D();
    tie({ uQ: q[0].t, uE: tx.e });
    to(q[1]);
    sw(q);
    T.uFq = q[0].t;
  }
  return { ok, on: 0, step, puff, blow, wipe };
})();
