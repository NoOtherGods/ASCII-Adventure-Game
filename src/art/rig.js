// Every person is a small jointed figure, posed fresh each frame

import { H, W } from './paint.js';
import { BH, BW, BX, BY } from './sprites.js';
import { SHOW } from '../core/flags.js';
import { game } from '../core/game.js';
import { free } from '../rooms/load.js';
import { gap0 } from '../world/stuff.js';

// Bodies: every person is a small jointed figure, posed fresh each frame and drawn as pixels
// Local space: f = forward, s = their right, z = up. A cell is BW x BH with the feet at BX,BY.
// Top half of the sheet holds color (alpha: 0 empty, .8 solid, 1 glowing), bottom half holds which way each pixel faces.
export const Rig = (() => {
  const N = 16;
  const SW = BW * N;
  const sheet = new Uint8Array(SW * BH * 2 * 4);
  const cr = new Uint8Array(BW * BH * 3);
  const cg = new Uint8Array(BW * BH);
  const nx = new Float32Array(BW * BH);
  const ny = new Float32Array(BW * BH);
  const zb = new Float32Array(BW * BH);
  const sil = typeof document == 'undefined' ? null : document.createElement('canvas');
  const sx = sil && ((sil.width = SW), (sil.height = BH), sil.getContext('2d'));
  const sd = sx && sx.createImageData(SW, BH);
  const hex = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));
  const mix = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);
  const cl = (v, a, b) => (v < a ? a : v > b ? b : v);
  // Four tones from one color: shade leans violet, light leans warm
  const mat = (c, o = {}) => {
    const b = hex(c);
    return {
      t: [
        mix(
          b.map(v => v * 0.42),
          [38, 22, 58],
          0.3,
        ),
        mix(
          b.map(v => v * 0.7),
          [52, 32, 64],
          0.14,
        ),
        b,
        mix(b, [255, 244, 214], o.hi ?? 0.34),
      ].map(q => q.map(v => v | 0)),
      g: 0,
      ...o,
    };
  };
  const skin = (c, o) => {
    const m = mat(c, o);
    const b = m.t[2];
    m.t[0] = mix(b, [70, 30, 60], 0.42).map(v => v | 0);
    m.t[1] = mix(b, [90, 40, 60], 0.2).map(v => v | 0);
    return m;
  };
  const glow = c => ({ t: [0, 0, 0, 0].map(() => hex(c)), g: 1 });
  let A = 0;
  let ca = 1;
  let sa = 0;
  let Q = null;
  let x0;
  let x1;
  let y0;
  let y1;
  let T = 0;
  let ex = 0;
  let ey = 0;
  // ---- Pixels ----
  const wipe = () => {
    cg.fill(0);
    zb.fill(-1e9);
    x0 = BW;
    y0 = BH;
    x1 = y1 = -1;
  };
  const px = (x, y, z, m, k, a, b) => {
    const i = y * BW + x;
    if (z <= zb[i]) return;
    zb[i] = z;
    let c = m.t[k];
    if (m.fn) {
      c = m.fn(x, y, k, m, c);
      if (!c) return;
    }
    cr[i * 3] = c[0];
    cr[i * 3 + 1] = c[1];
    cr[i * 3 + 2] = c[2];
    cg[i] = m.g ? 2 : 1;
    nx[i] = a;
    ny[i] = b;
    if (x < x0) x0 = x;
    if (x > x1) x1 = x;
    if (y < y0) y0 = y;
    if (y > y1) y1 = y;
  };
  const tone = (a, b, c) => {
    const l = -0.5 * a - 0.66 * b + 0.56 * c;
    return l < -0.02 ? 0 : l < 0.52 ? 1 : l < 0.9 ? 2 : 3;
  };
  // Local point to cell: squash, bend about the hips, tumble, turn, lift
  const at3 = p => {
    let [f, s, z] = p;
    if (Q.M) {
      const m = Q.M;
      const o = Q.o;
      z -= Q.h0;
      return [
        m[0][0] * f + m[1][0] * s + m[2][0] * z + o[0],
        m[0][1] * f + m[1][1] * s + m[2][1] * z + o[1],
        Math.max(Q.fl ? 0.7 : -99, m[0][2] * f + m[1][2] * s + m[2][2] * z + o[2]),
      ];
    }
    z *= Q.sq;
    const w = 1 / Math.sqrt(Q.sq);
    f *= w;
    s *= w;
    z -= Q.pv;
    let c = Math.cos(Q.pitch);
    let q = Math.sin(Q.pitch);
    let f1 = f * c + z * q;
    let z1 = -f * q + z * c;
    c = Math.cos(Q.roll);
    q = Math.sin(Q.roll);
    const s1 = s * c + z1 * q;
    z1 = -s * q + z1 * c;
    z1 += Q.pv + Q.hop;
    if (Q.fl && z1 < 0) z1 = 0;
    return [f1 * ca - s1 * sa, f1 * sa + s1 * ca, z1];
  };
  const toC = w => [BX + w[0] + ex, BY - w[2] + w[1] * 0.5 + ey, w[1] * 0.87 + w[2] * 0.5];
  const P = p => toC(at3(p));
  const capC = (a, b, ra, rb, m) => {
    ra = Math.max(0.56, ra);
    rb = Math.max(0.56, rb);
    const r = Math.max(ra, rb);
    const X0 = Math.max(0, Math.floor(Math.min(a[0], b[0]) - r));
    const X1 = Math.min(BW - 1, Math.ceil(Math.max(a[0], b[0]) + r));
    const Y0 = Math.max(0, Math.floor(Math.min(a[1], b[1]) - r));
    const Y1 = Math.min(BH - 1, Math.ceil(Math.max(a[1], b[1]) + r));
    const dx = b[0] - a[0];
    const dy = b[1] - a[1];
    const l = dx * dx + dy * dy;
    for (let y = Y0; y <= Y1; y++)
      for (let x = X0; x <= X1; x++) {
        const X = x + 0.5 - a[0];
        const Y = y + 0.5 - a[1];
        const t = l < 0.01 ? 0 : cl((X * dx + Y * dy) / l, 0, 1);
        const q = ra + (rb - ra) * t;
        const u = (X - dx * t) / q;
        const v = (Y - dy * t) / q;
        const d = u * u + v * v;
        if (d > 1) continue;
        const n = Math.sqrt(1 - d);
        px(x, y, a[2] + (b[2] - a[2]) * t + n * q, m, tone(u, v, n), u, v);
      }
  };
  const cap = (a, b, ra, rb, m) => capC(P(a), P(b), ra, rb, m);
  const ball = (p, r, m) => {
    const q = P(p);
    capC(q, q, r, r, m);
  };
  // A ball squashed along the body's own axes: heads, chests, bellies
  const egg = (p, rs, rz, m) => {
    const q = P(p);
    const up = P([p[0], p[1], p[2] + 1]);
    const ux = up[0] - q[0];
    const uy = up[1] - q[1];
    const l = Math.hypot(ux, uy) || 1;
    const k = ux / l;
    const j = uy / l;
    const h = Math.max(rs * 0.8, rz * Math.min(1, l + 0.1));
    const R = Math.max(rs, h) + 1;
    for (let y = Math.max(0, (q[1] - R) | 0); y <= Math.min(BH - 1, q[1] + R); y++)
      for (let x = Math.max(0, (q[0] - R) | 0); x <= Math.min(BW - 1, q[0] + R); x++) {
        const X = x + 0.5 - q[0];
        const Y = y + 0.5 - q[1];
        const a = (X * k + Y * j) / h;
        const b = (-X * j + Y * k) / rs;
        const d = a * a + b * b;
        if (d > 1) continue;
        const n = Math.sqrt(1 - d);
        const u = X / R;
        const v = Y / R;
        px(x, y, q[2] + n * rs, m, tone(u * 1.1, v * 1.1, n), u, v);
      }
  };
  const triC = (a, b, c, m, dk = 0) => {
    const D = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
    if (Math.abs(D) < 0.2) return;
    const uz = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
    const vz = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
    let n = [uz[1] * vz[2] - uz[2] * vz[1], uz[2] * vz[0] - uz[0] * vz[2], uz[0] * vz[1] - uz[1] * vz[0]];
    let l = Math.hypot(...n) || 1;
    if (n[2] < 0) l = -l;
    n = n.map(v => v / l);
    const k = Math.max(0, tone(n[0], n[1], n[2]) - dk);
    for (
      let y = Math.max(0, Math.floor(Math.min(a[1], b[1], c[1])));
      y <= Math.min(BH - 1, Math.max(a[1], b[1], c[1]));
      y++
    )
      for (
        let x = Math.max(0, Math.floor(Math.min(a[0], b[0], c[0])));
        x <= Math.min(BW - 1, Math.max(a[0], b[0], c[0]));
        x++
      ) {
        const X = x + 0.5;
        const Y = y + 0.5;
        const w1 = ((X - a[0]) * (c[1] - a[1]) - (Y - a[1]) * (c[0] - a[0])) / D;
        const w2 = ((b[0] - a[0]) * (Y - a[1]) - (b[1] - a[1]) * (X - a[0])) / D;
        if (w1 < -0.06 || w2 < -0.06 || w1 + w2 > 1.06) continue;
        px(x, y, a[2] + w1 * uz[2] + w2 * vz[2], m, k, n[0], n[1]);
      }
  };
  const tri = (a, b, c, m, dk) => triC(P(a), P(b), P(c), m, dk);
  const quad = (a, b, c, d, m, dk) => {
    tri(a, b, c, m, dk);
    tri(a, c, d, m, dk);
  };
  const dot3 = (p, m, k = 2, bias = 1) => {
    const q = P(p);
    const x = Math.floor(q[0]);
    const y = Math.floor(q[1]);
    if (x >= 0 && y >= 0 && x < BW && y < BH) px(x, y, q[2] + bias, m, k, 0, 0);
  };
  // Dark line around the figure, and a crease wherever one part passes in front of another
  const INK = [20, 13, 24];
  const outline = () => {
    const X0 = Math.max(1, x0 - 1);
    const X1 = Math.min(BW - 2, x1 + 1);
    const Y0 = Math.max(1, y0 - 1);
    const Y1 = Math.min(BH - 2, y1 + 1);
    for (let y = Y0; y <= Y1; y++)
      for (let x = X0; x <= X1; x++) {
        const i = y * BW + x;
        if (cg[i] == 1) {
          const z = zb[i] + 2.6;
          if (
            (cg[i - 1] == 1 && zb[i - 1] > z) ||
            (cg[i + 1] == 1 && zb[i + 1] > z) ||
            (cg[i - BW] == 1 && zb[i - BW] > z) ||
            (cg[i + BW] == 1 && zb[i + BW] > z)
          ) {
            cr[i * 3] *= 0.5;
            cr[i * 3 + 1] *= 0.46;
            cr[i * 3 + 2] *= 0.56;
          }
        } else if (!cg[i] && (cg[i - 1] == 1 || cg[i + 1] == 1 || cg[i - BW] == 1 || cg[i + BW] == 1))
          cg[i] = 3;
      }
    for (let y = Y0; y <= Y1; y++)
      for (let x = X0; x <= X1; x++) {
        const i = y * BW + x;
        if (cg[i] == 3) {
          cr[i * 3] = INK[0];
          cr[i * 3 + 1] = INK[1];
          cr[i * 3 + 2] = INK[2];
          nx[i] = ny[i] = 0;
        }
      }
    x0 = X0;
    x1 = X1;
    y0 = Y0;
    y1 = Y1;
  };
  // ---- Joints ----
  const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
  const lerp = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
  const nrm3 = a => {
    const l = Math.hypot(...a) || 1;
    return a.map(v => v / l);
  };
  const bend = (a, b, l1, l2, way) => {
    let d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
    let l = Math.hypot(...d) || 0.01;
    const m = l1 + l2 - 0.05;
    if (l > m) {
      b = add(
        a,
        d.map(v => (v / l) * m),
      );
      l = m;
    }
    const h = Math.sqrt(Math.max(0, l1 * l1 - (l * l) / 4));
    const n = nrm3(way);
    return [[(a[0] + b[0]) / 2 + n[0] * h, (a[1] + b[1]) / 2 + n[1] * h, (a[2] + b[2]) / 2 + n[2] * h], b];
  };
  // ---- Cloth: ropes and sheets that hang in the real room, so they trail behind whoever wears them ----
  const rope = (R, k, n, len, pins, o = {}) => {
    let c = R.cl[k];
    const W = pins.map(p => {
      const w = at3(p);
      return [R.x + w[0], R.y + w[1] * 0.5, w[2]];
    });
    const cols = W.length;
    if (!c || c.n != n || R.warp || !(SHOW.cloth ?? 1)) {
      c = R.cl[k] = { n, p: [] };
      for (let j = 0; j < cols; j++)
        for (let i = 0; i < n; i++)
          c.p.push(
            [W[j][0] - ca * i * 0.3 * (o.back || 0), W[j][1], Math.max(0.6, W[j][2] - i * len), 0, 0, 0].map(
              (v, q, a) => (q < 3 ? v : a[q - 3]),
            ),
          );
    }
    const g = o.g ?? -300;
    const damp = o.damp ?? 0.9;
    const steps = R.dt > 0 && (SHOW.cloth ?? 1) ? 2 : 0;
    const h = R.dt / 2;
    for (let s = 0; s < steps; s++) {
      const wind = (Math.sin(T * 1.7 + R.id) + Math.sin(T * 3.1 + R.id * 2)) * (o.wind ?? 5);
      for (let j = 0; j < cols; j++)
        for (let i = 0; i < n; i++) {
          const p = c.p[j * n + i];
          if (!i) {
            const k = (s + 1) / steps;
            p[0] = W[j][0];
            p[1] = W[j][1];
            p[2] = W[j][2];
            p[3] = p[0];
            p[4] = p[1];
            p[5] = p[2];
            continue;
          }
          const vx = (p[0] - p[3]) * damp;
          const vy = (p[1] - p[4]) * damp;
          const vz = (p[2] - p[5]) * damp;
          p[3] = p[0];
          p[4] = p[1];
          p[5] = p[2];
          p[0] += vx + (wind - ca * (o.back || 0) * 30) * h * h * 6;
          p[1] += vy + -sa * (o.back || 0) * 15 * h * h * 6;
          p[2] += vz + g * h * h;
        }
      for (let it = 0; it < 4; it++) {
        for (let j = 0; j < cols; j++)
          for (let i = 1; i < n; i++) {
            pull(c.p[j * n + i - 1], c.p[j * n + i], len, i == 1);
          }
        if (cols > 1)
          for (let i = 1; i < n; i++)
            for (let j = 1; j < cols; j++) {
              const w = (o.w || 2) * (1 + ((o.flare || 0) * i) / n);
              pull(c.p[(j - 1) * n + i], c.p[j * n + i], w, 0);
            }
        for (const p of c.p) {
          if (p[2] < 0.6) p[2] = 0.6;
          if (o.clear && p[2] < o.top) {
            const X = p[0] - R.x;
            const Y = (p[1] - R.y) * 2;
            const b = X * ca + Y * sa;
            const lim = -o.clear;
            if (b > lim) {
              const e = b - lim;
              p[0] -= ca * e;
              p[1] -= sa * e * 0.5;
            }
          }
        }
      }
    }
    const o2 = [];
    for (let j = 0; j < cols; j++) {
      const l = [];
      for (let i = 0; i < n; i++) {
        const p = c.p[j * n + i];
        l.push(toC([p[0] - R.x, (p[1] - R.y) * 2, p[2]]));
      }
      o2.push(l);
    }
    return cols > 1 ? o2 : o2[0];
  };
  const pull = (a, b, len, fix) => {
    const dx = b[0] - a[0];
    const dy = (b[1] - a[1]) * 1.4;
    const dz = b[2] - a[2];
    const l = Math.hypot(dx, dy, dz) || 0.01;
    const e = ((l - len) / l) * (fix ? 1 : 0.5);
    b[0] -= dx * e;
    b[1] -= (dy / 1.4) * e;
    b[2] -= dz * e;
    if (!fix) {
      a[0] += dx * e;
      a[1] += (dy / 1.4) * e;
      a[2] += dz * e;
    }
  };
  const ribbon = (l, ra, rb, m) => {
    for (let i = 1; i < l.length; i++)
      capC(l[i - 1], l[i], ra + ((rb - ra) * (i - 1)) / l.length, ra + ((rb - ra) * i) / l.length, m);
  };
  const cloth = (g, m, rag) => {
    for (let j = 1; j < g.length; j++)
      for (let i = 1; i < g[0].length; i++) {
        const a = g[j - 1][i - 1];
        const b = g[j][i - 1];
        let c = g[j][i];
        let d = g[j - 1][i];
        if (rag && i == g[0].length - 1) {
          const k = 0.35 + (0.65 * ((j * 7 + rag) % 3)) / 2;
          const q = 0.35 + (0.65 * ((j * 7 - 7 + rag) % 3)) / 2;
          c = lerp(b, c, k);
          d = lerp(a, d, q);
        }
        triC(a, b, c, m, j & 1);
        triC(a, c, d, m, j & 1);
      }
  };
  // ---- How a body holds itself. Numbers blend, so nothing ever snaps. ----
  // hz hips, ln lean, rl sway, tw chest twist, hy/hp head turn and nod, hand r/l from the chest, foot r/l on the floor, w weapon direction
  const KEYS = [
    'hz',
    'ln',
    'rl',
    'tw',
    'hy',
    'hp',
    'rf',
    'rs',
    'rz',
    'lf',
    'ls',
    'lz',
    'af',
    'as',
    'az',
    'bf',
    'bs',
    'bz',
    'wf',
    'ws',
    'wz',
    'pitch',
    'roll',
    'hop',
    'sq',
  ];
  const stand = (S, R) => {
    const b = Math.sin(T * 2.1 + R.id);
    const st = S.st || {};
    const h = S.leg * (1 - (st.crouch || 0));
    return {
      hz: h + b * 0.22,
      ln: (st.lean || 0.04) + b * 0.012,
      rl: (st.sway || 0) * Math.sin(T * 0.9 + R.id),
      tw: st.tw || 0,
      hy: 0.12 * Math.sin(T * 0.6 + R.id * 3),
      hp: st.nod || 0,
      rf: 0.8,
      rs: S.sh + 0.7,
      rz: -S.arm * 0.86 + b * 0.2,
      lf: 0.8,
      ls: -S.sh - 0.7,
      lz: -S.arm * 0.86 + b * 0.2,
      af: st.wide ? -0.8 : 0,
      as: S.hip + (st.wide || 0),
      az: 0,
      bf: st.wide ? 1.4 : 0,
      bs: -S.hip - (st.wide || 0),
      bz: 0,
      wf: 0.2,
      ws: 0,
      wz: 1,
      pitch: 0,
      roll: 0,
      hop: 0,
      sq: 1 + b * 0.006,
      ...(st.pose ? st.pose(b, S, R) : {}),
    };
  };
  const run = (q, S, R, v) => {
    const k = cl(v / 70, 0.35, 1.25);
    const p = R.ph;
    const c = Math.cos(p);
    const s = Math.sin(p);
    const st = (5.6 * k * S.leg) / 9;
    q.af = c * st;
    q.bf = -c * st;
    q.az = Math.max(0, -s) * 4.4 * k;
    q.bz = Math.max(0, s) * 4.4 * k;
    q.as = S.hip * 0.8;
    q.bs = -S.hip * 0.8;
    q.hz =
      S.leg * (0.93 - ((S.st && S.st.crouch) || 0) * 0.6) +
      Math.abs(c) * -0.9 * k +
      0.5 +
      Math.abs(s) * 0.9 * k;
    q.ln = 0.12 + 0.2 * k * (S.dash || 1);
    q.tw = -c * 0.34 * k;
    q.hy = c * 0.2 * k;
    q.rl = s * 0.05;
    if (!S.keepR) {
      q.rf = -c * 4.2 * k + 0.5;
      q.rz = -S.arm * 0.7 + Math.abs(c) * 1.2;
    }
    if (!S.keepL) {
      q.lf = c * 4.2 * k + 0.5;
      q.lz = -S.arm * 0.7 + Math.abs(c) * 1.2;
    }
    return q;
  };
  const ease = k => k * k * (3 - 2 * k);
  const seg = (k, a, b) => cl((k - a) / (b - a), 0, 1);
  const ACTS = {
    slash: {
      d: 0.5,
      f(q, S, k) {
        const w = ease(seg(k, 0, 0.22));
        const h = ease(seg(k, 0.22, 0.38));
        const r = ease(seg(k, 0.62, 1));
        const a = 1 - r;
        q.tw += (0.95 * w - 1.9 * h) * a;
        q.ln += (-0.15 * w + 0.42 * h) * a;
        q.rf += (-3 * w + 8 * h) * a;
        q.rs += (2 * w - S.sh * 1.5 * h) * a;
        q.rz += (S.arm * 1.15 * w - S.arm * 0.75 * h) * a;
        q.wf += (-0.9 * w + 2.4 * h) * a;
        q.wz += (0.5 * w - 1.5 * h) * a;
        q.ws += (0.6 * w - 1.5 * h) * a;
        q.af += (-1.5 * w + 4.4 * h) * a;
        q.bf -= 2 * h * a;
        q.hz -= 1.1 * h * a;
        q.sq += (0.06 * w - 0.09 * h) * a;
      },
    },
    chop: {
      d: 0.7,
      f(q, S, k) {
        const w = ease(seg(k, 0, 0.32));
        const h = ease(seg(k, 0.32, 0.46));
        const r = ease(seg(k, 0.7, 1));
        const a = 1 - r;
        q.ln += (-0.32 * w + 0.95 * h) * a;
        q.rf += (-2 * w + 8 * h) * a;
        q.rs += -S.sh * 0.7 * w * a;
        q.rz += (S.arm * 1.75 * w - S.arm * 1.35 * h) * a;
        q.lf += (-2 * w + 8 * h) * a;
        q.ls += S.sh * 0.9 * w * a;
        q.lz += (S.arm * 1.7 * w - S.arm * 1.35 * h) * a;
        q.wf += (-1.2 * w + 2.9 * h) * a;
        q.wz += (0.5 * w - 2.1 * h) * a;
        q.af += 3.6 * h * a;
        q.bf -= 2.4 * h * a;
        q.hz += (0.7 * w - 2 * h) * a;
        q.sq += (0.12 * w - 0.18 * h) * a;
        q.hop += Math.sin(seg(k, 0.2, 0.46) * 3.14) * 2.4 * a;
      },
    },
    stab: {
      d: 0.42,
      f(q, S, k) {
        const w = ease(seg(k, 0, 0.2));
        const h = ease(seg(k, 0.2, 0.34));
        const a = 1 - ease(seg(k, 0.58, 1));
        q.tw += (0.7 * w - 1.5 * h) * a;
        q.ln += (-0.1 * w + 0.5 * h) * a;
        q.rf += (-3 * w + 9 * h) * a;
        q.rs -= S.sh * 0.8 * h * a;
        q.rz += (S.arm * 0.5 * w + 0.6 * h) * a;
        q.wf += (1 * w + 1.2 * h) * a;
        q.wz -= 1.1 * w * a;
        q.af += 5.4 * h * a;
        q.bf -= 3 * h * a;
        q.hz -= 1.6 * h * a;
      },
    },
    cast: {
      d: 0.75,
      f(q, S, k) {
        const w = ease(seg(k, 0, 0.3));
        const h = ease(seg(k, 0.3, 0.42));
        const a = 1 - ease(seg(k, 0.72, 1));
        q.ln += (-0.2 * w + 0.4 * h) * a;
        q.lf += (1 * w + 6 * h) * a;
        q.ls += S.sh * 0.7 * w * a;
        q.lz += (S.arm * 0.7 * w + S.arm * 0.2 * h) * a;
        q.rz += S.arm * 0.8 * w * a;
        q.rf += (-1 * w + 2 * h) * a;
        q.wf += (-0.3 * w + 0.9 * h) * a;
        q.hop += 1.6 * Math.sin(seg(k, 0.05, 0.42) * 3.14) * a;
        q.sq += (0.08 * w - 0.12 * h) * a;
        q.bf -= 2 * h * a;
        q.af += 2 * h * a;
        q.hp -= 0.2 * w * a;
      },
    },
    shoot: {
      d: 0.72,
      f(q, S, k) {
        const w = ease(seg(k, 0, 0.42));
        const h = seg(k, 0.46, 0.5);
        const a = 1 - ease(seg(k, 0.75, 1));
        q.tw += 1.05 * w * a;
        q.lf += (S.arm * 0.95 - q.lf) * w * a;
        q.ls += (0 - q.ls) * w * a;
        q.lz += (-0.4 - q.lz) * w * a;
        q.rf += (1.5 - 4 * w * (1 - h) - 3 * h - q.rf) * w * a;
        q.rs += (S.sh * 0.8 - q.rs) * w * a;
        q.rz += (0.2 - q.rz) * w * a;
        q.af -= 2 * w * a;
        q.bf += 2.6 * w * a;
        q.hy -= 0.95 * w * a;
        q.draw = w * (1 - h) * a;
        q.ln -= 0.08 * h * a;
      },
    },
    toss: {
      d: 0.55,
      f(q, S, k) {
        const w = ease(seg(k, 0, 0.32));
        const h = ease(seg(k, 0.32, 0.46));
        const a = 1 - ease(seg(k, 0.65, 1));
        q.tw += (1 * w - 1.8 * h) * a;
        q.rf += (-5 * w + 11 * h) * a;
        q.rz += (S.arm * 1.4 * w - S.arm * 0.5 * h) * a;
        q.lf += (4 * w - 6 * h) * a;
        q.lz += (S.arm * 0.6 * w - S.arm * 0.5 * h) * a;
        q.ln += (-0.25 * w + 0.65 * h) * a;
        q.af += 4 * h * a;
        q.bf -= 1.8 * h * a;
        q.wf += (-1 * w + 2 * h) * a;
      },
    },
    brace: {
      d: 0.5,
      f(q, S, k) {
        const w = ease(seg(k, 0, 0.15)) * (1 - ease(seg(k, 0.6, 1)));
        q.hz -= 1.6 * w;
        q.ln += 0.18 * w;
        q.lf += 3.4 * w;
        q.lz += S.arm * 0.5 * w;
        q.ls += S.sh * 0.7 * w;
        q.bf += 2 * w;
        q.af -= 2.6 * w;
      },
    },
  };
  const FACES = {
    '2,0': 0,
    '4,0': 1,
    '0,0': 2,
    '0,1': 2,
    '4,1': 3,
    '2,1': 4,
    '5,1': 5,
    '1,0': 6,
    '1,1': 6,
    '5,0': 7,
  };
  const state = new WeakMap();
  let ids = 0;
  const get = u => {
    let R = state.get(u);
    if (!R) {
      R = {
        id: ++ids * 1.37,
        x: u.x,
        y: u.y,
        A: 0,
        ph: 0,
        v: 0,
        cl: {},
        act: null,
        hit: 9,
        fly: 0,
        land: 9,
        spin: 0,
        px: u.x,
        py: u.y,
        q: null,
        warp: 1,
        dt: 0,
        hopv: 0,
        trail: [],
      };
      R.A = (FACES[u.d + ',' + (u.flip || 0)] ?? 2) * 0.7854;
      state.set(u, R);
    }
    return R;
  };
  const acts = (u, k) => {
    const R = get(u);
    if (SHOW.motion && !(R.act && R.act.t < 0.2)) R.act = { k, t: 0 };
  };
  // ---- Ragdolls: fifteen weights tied together with string. Positions are in the room; depth counts double so that lengths stay true. ----
  // 0 hips 1 chest 2 head 3,4 shoulders 5,6 right arm 7,8 left arm 9,10 hip joints 11,12 right leg 13,14 left leg
  const LINK = [
    [0, 1],
    [0, 3],
    [0, 4],
    [1, 3],
    [1, 4],
    [3, 4],
    [0, 9],
    [0, 10],
    [9, 10],
    [9, 3],
    [10, 4],
    [9, 4],
    [10, 3],
    [1, 9],
    [1, 10],
    [1, 2],
    [2, 3],
    [2, 4],
    [3, 5],
    [5, 6],
    [4, 7],
    [7, 8],
    [9, 11],
    [11, 12],
    [10, 13],
    [13, 14],
  ];
  const LEAST = [
    [2, 0, 0.86],
    [3, 6, 0.4],
    [4, 8, 0.4],
    [9, 12, 0.45],
    [10, 14, 0.45],
    [12, 14, 0.12],
    [6, 0, 0.3],
    [8, 0, 0.3],
  ];
  const sub3 = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  function ragStart(u, S, R, J, v, own) {
    const p = [
      J.pel,
      J.ch,
      J.hd,
      J.R,
      J.L,
      J.eR,
      J.hR,
      J.eL,
      J.hL,
      J.hipR,
      J.hipL,
      J.kR,
      J.fR,
      J.kL,
      J.fL,
    ].map(q => {
      const w = at3(q);
      return [u.x + w[0], u.y * 2 + w[1], w[2]];
    });
    const c = p[1];
    const k = (Math.random() < 0.5 ? -1 : 1) * rnd1(1.5, 4);
    const l = Math.hypot(v[0], v[1]) || 1;
    const ax = [-v[1] / l, v[0] / l];
    // everyone gets the same push, plus a spin about the hips and some looseness
    const r = p.map((q, i) =>
      // as thick as each part is drawn, so nothing sinks: head, body, shoulders and hips, knees, feet, the rest
      i == 2 ? S.hr * 1.05 : i < 2 ? S.sh * 0.6 + 1.2 : [3, 4, 9, 10].includes(i) ? 2 : i > 10 ? 1.6 : 1.4,
    );
    p.forEach((q, i) => (q[2] = Math.max(r[i], q[2])));
    R.rag = {
      p,
      own: own || 0,
      t: 0,
      calm: 0,
      hit: 0,
      r,
      v: p.map((q, i) => {
        const z = q[2] - p[0][2];
        const s = q[0] * -ax[1] + q[1] * ax[0] - (p[0][0] * -ax[1] + p[0][1] * ax[0]);
        return [
          v[0] + (v[0] / l) * z * rnd1(3, 5.5) * (l > 20 ? 1 : 0) - ax[0] * k + rnd1(-22, 22),
          v[1] + (v[1] / l) * z * rnd1(3, 5.5) * (l > 20 ? 1 : 0) - ax[1] * k + rnd1(-22, 22),
          v[2] - s * rnd1(2, 3.5) + rnd1(-18, 18),
        ];
      }),
      len: LINK.map(([a, b]) => Math.hypot(...sub3(p[a], p[b]))),
      reach: [S.tor + S.neck, S.arm, S.arm, S.leg, S.leg, S.leg * 2, S.arm, S.arm],
    };
  }
  // Open air: floor, or a drop, or the railing beside one
  const airy = (x, y) => {
    if (free(x, y)) return true;
    for (const [a, b] of [
      [0, 0],
      [10, 0],
      [-10, 0],
      [0, 10],
      [0, -10],
    ]) {
      const X = (x + a) | 0;
      const Y = (y + b) | 0;
      if (X >= 0 && Y >= 0 && X < game.RW && Y < game.RH && gap0(Y * W + X)) return true;
    }
    return false;
  };
  const rnd1 = (a, b) => a + Math.random() * (b - a);
  // Is something nearer to us covering this point? Low things like rugs and rubble don't count, people lie on top of those
  const LOW = 6;
  const covered = (x, y, z) => {
    const X = x | 0;
    const Y = (y - z) | 0;
    if (X < 0 || Y < 0 || X >= W || Y >= H) return false;
    const i = (Y * W + X) * 4;
    const m = game.nrm[i + 3];
    return m != 3 && m != 4 && game.nrm[i + 2] >= LOW && Y + game.nrm[i + 2] > y + 1;
  };
  const NUDGE = [2, 4, 7, 10, 14].flatMap(d =>
    [
      [0, -1],
      [-0.7, -0.7],
      [0.7, -0.7],
      [-1, 0],
      [1, 0],
      [-0.7, 0.7],
      [0.7, 0.7],
      [0, 1],
    ].map(([a, b]) => [a * d, b * d]),
  );
  // Nobody comes to rest half under a table or the front wall: a limb that would be covered slides to the nearest open floor
  function toSight(q, r) {
    const y = q[1] / 2;
    if (q[2] > 12 || !covered(q[0], y + r * 0.5, q[2] - r)) return;
    for (const [a, b] of NUDGE) {
      if (covered(q[0] + a, y + b + r * 0.5, q[2] - r) || !airy(q[0] + a, y + b)) continue;
      q[0] += a * 0.35;
      q[1] += b * 0.7;
      return;
    }
  }
  function ragStep(u, R, dt) {
    const g = R.rag;
    const p = g.p;
    const n = 3;
    const h = Math.min(dt, 0.034) / n;
    const air = u.drop > 0 || !!u.hang;
    const lip = u.hang && u.lip;
    if (h <= 0) return;
    g.t += dt;
    let sp = 0;
    if (lip) {
      const d = u.drop - (g.d0 || 0);
      g.d0 = u.drop;
      for (const q of p) q[2] += d;
      g.lt = (g.lt || 0) + dt;
    }
    for (let s = 0; s < n; s++) {
      const old = p.map(q => [...q]);
      for (let i = 0; i < 15; i++) {
        const v = g.v[i];
        v[2] -= (air && !lip ? 0 : 700) * h;
        if (lip) for (let k = 0; k < 3; k++) v[k] *= 0.985;
        for (let k = 0; k < 3; k++) p[i][k] += v[k] * h;
      }
      if (g.grab) {
        const k = 0.5;
        const q = p[1];
        q[0] += (g.grab[0] - q[0]) * k;
        q[1] += (g.grab[1] * 2 - q[1]) * k;
        q[2] += (g.grab[2] - q[2]) * k;
      }
      for (let it = 0; it < 7; it++) {
        LINK.forEach(([a, b], i) => {
          const d = sub3(p[b], p[a]);
          const l = Math.hypot(...d) || 0.01;
          const e = ((l - g.len[i]) / l) * 0.5;
          for (let k = 0; k < 3; k++) {
            p[a][k] += d[k] * e;
            p[b][k] -= d[k] * e;
          }
        });
        if (lip) {
          const q = p[6];
          const k = Math.min(1, 0.12 + g.lt * 3);
          const to = [lip[0], lip[1] * 2, u.drop];
          for (let j = 0; j < 3; j++) q[j] += (to[j] - q[j]) * k;
        }
        LEAST.forEach(([a, b, m], i) => {
          const d = sub3(p[b], p[a]);
          const l = Math.hypot(...d) || 0.01;
          const w = g.reach[i] * m;
          if (l < w) {
            const e = ((l - w) / l) * 0.4;
            for (let k = 0; k < 3; k++) {
              p[a][k] += d[k] * e;
              p[b][k] -= d[k] * e;
            }
          }
        });
        if (!air)
          for (let i = 0; i < 15; i++) {
            if (it % 3 == 0 && !g.grab) toSight(p[i], g.r[i]);
            if (p[i][2] < g.r[i]) p[i][2] = g.r[i];
          }
      }
      for (let i = 0; i < 15; i++)
        for (let k = 0; k < 3; k++) g.v[i][k] = cl((p[i][k] - old[i][k]) / h, -420, 420) * 0.999;
      if (!air)
        for (let i = 0; i < 15; i++)
          if (p[i][2] <= g.r[i] + 0.05) {
            const v = g.v[i];
            const q = 700 * h;
            if (old[i][2] > g.r[i] + 0.4) {
              const f = (old[i][2] - p[i][2]) / h;
              if (f > 60) {
                v[2] = Math.max(v[2], f * 0.45);
                if (i < 3 && f > g.hit) g.hit = f;
              }
            }
            v[0] *= 0.955;
            v[1] *= 0.955;
          }
      // The body lands: all of it comes back up, less each time, and tips over a little as it does
      const fall = -g.v.reduce((a, v) => a + v[2], 0) / 15;
      g.fall = air || fall < 0 ? 0 : Math.max(g.fall || 0, fall);
      if (g.fall > 45 && !g.grab && Math.min(p[0][2] - g.r[0], p[1][2] - g.r[1]) < 1.5 && (g.bn || 0) < 4) {
        const up = Math.min(135, g.fall * [0.85, 0.65, 0.5, 0.4][g.bn || 0]);
        const k = (rnd1(-3, 3) * up) / 90;
        g.hit = Math.max(g.hit, g.fall);
        g.fall = 0;
        g.bn = (g.bn || 0) + 1;
        for (let i = 0; i < 15; i++) {
          const v = g.v[i];
          v[2] = Math.max(v[2], up * rnd1(0.85, 1.1) + (p[i][0] - p[0][0]) * k);
        }
      }
      if (g.own) {
        // flying free: walls stop limbs, and the person goes where the hips go
        if (!g.grab)
          for (let i = 0; i < 15; i++) {
            const q = p[i];
            const o = old[i];
            const v = g.v[i];
            if (q[2] < 34 && typeof free == 'function' && !airy(q[0], q[1] / 2) && airy(o[0], o[1] / 2)) {
              const fx = !airy(q[0], o[1] / 2);
              const f = Math.hypot(v[0], v[1]);
              if (fx) {
                q[0] = o[0];
                v[0] *= -0.5;
              } else {
                q[1] = o[1];
                v[1] *= -0.5;
              }
              if (i < 3 && f > 120) g.wall = Math.max(g.wall || 0, f);
            }
          }
        const X = p[0][0];
        const Y = p[0][1] / 2;
        if (typeof free != 'function' || airy(X, Y)) {
          u.x = X;
          u.y = Y;
        } else if (!g.grab) {
          const dx = u.x - X;
          const dy = u.y * 2 - p[0][1];
          const k = 0.2;
          for (const q of p) {
            q[0] += dx * k;
            q[1] += dy * k;
          }
          for (const v of g.v) {
            v[0] *= 0.8;
            v[1] *= 0.8;
          }
        }
      } else {
        const X = u.x - p[0][0];
        const Y = u.y * 2 - p[0][1];
        const D = Math.hypot(X, Y);
        const k = lip ? 0.02 : Math.max(u.thrown ? 0.16 : 0.05, D > 9 ? 1 - 9 / D : 0);
        const dx = X * k;
        const dy = Y * k;
        for (const q of p) {
          q[0] += dx;
          q[1] += dy;
        }
      }
      // nobody's arm belongs inside a wall
      if (!air && !g.grab && typeof free == 'function' && airy(p[0][0], p[0][1] / 2))
        for (let i = 1; i < 15; i++) {
          const q = p[i];
          for (let k = 0; k < 4 && q[2] < 34 && !airy(q[0], q[1] / 2); k++) {
            q[0] += (p[0][0] - q[0]) * 0.3;
            q[1] += (p[0][1] - q[1]) * 0.3;
          }
        }
    }
    for (const v of g.v) sp += Math.hypot(...v) / 15;
    g.calm = sp < 26 && !g.grab && !u.thrown ? g.calm + dt : 0;
    g.sp = sp;
  }
  // Which way the chest is lying decides how everything worn on it is drawn
  function ragPose(u, S, R) {
    const p = R.rag.p;
    const z = nrm3(sub3(p[1], p[0]));
    let s = sub3(p[3], p[4]);
    const k = dot(s, z);
    s = nrm3(s.map((v, i) => v - z[i] * k));
    const f = cross(s, z);
    const M = [f, s, z];
    const h0 = S.leg;
    Q = {
      M,
      h0,
      fl: !(u.drop > 0 || u.hang),
      o: [p[0][0] - u.x, p[0][1] - u.y * 2, p[0][2]],
      sq: 1,
      pv: 0,
      pitch: 0,
      roll: 0,
      hop: 0,
    };
    const L = i => {
      const d = sub3(p[i], p[0]);
      return [dot(d, f), dot(d, s), dot(d, z) + h0];
    };
    const q = { ...R.q, ln: 0, rl: 0, tw: 0, hy: 0, hp: 0, draw: 0, hz: h0 };
    const J = {
      S,
      q,
      pel: [0, 0, h0],
      ch: L(1),
      hd: L(2),
      R: L(3),
      L: L(4),
      eR: L(5),
      hR: L(6),
      eL: L(7),
      hL: L(8),
      hipR: L(9),
      hipL: L(10),
      kR: L(11),
      fR: L(12),
      kL: L(13),
      fL: L(14),
      hc: 1,
      hs: 0,
    };
    J.w = nrm3(add(nrm3(sub3(J.hR, J.eR)), [0.3, 0, 0.25]));
    return J;
  }
  function ragEnd(u, S, R) {
    const p = R.rag.p;
    const z = nrm3(sub3(p[1], p[0]));
    const a = Math.atan2(z[1], z[0]) - R.A;
    const k = Math.acos(cl(z[2], -1, 1));
    R.rag = null;
    R.up = 0;
    R.gp = Math.cos(a) * k;
    R.gr = Math.sin(a) * k;
    R.gz = p[0][2];
    R.land = 9;
    R.fly = 0;
    R.q = stand(S, R);
    R.q.pitch = R.gp;
    R.q.roll = R.gr;
    R.q.hop = R.gz - S.leg - S.tor * 0.2;
  }
  const hangOn = (q, S, R, u) => {
    const k = Math.sin(T * 7 + R.id);
    q.rz = q.lz = S.arm * (u.cling ? 0.05 : 0.95);
    q.rf = q.lf = u.cling ? S.arm * 0.7 : 2;
    q.rs = S.sh;
    q.ls = -S.sh;
    q.af = k * 2.4;
    q.bf = -q.af;
    q.az = Math.max(0, k) * 1.5 - 1;
    q.bz = Math.max(0, -k) * 1.5 - 1;
    q.hz = S.leg;
    q.ln = 0;
    q.rl = 0.07 * Math.sin(T * 2.3 + R.id);
    q.wz = -1;
    q.hp = -0.35;
    return q;
  };
  // Work out what this person is doing from how they moved, then ease toward that pose
  function think(u, S, dt) {
    const R = get(u);
    R.S = S;
    const mo = SHOW.motion;
    R.dt = Math.min(0.034, dt);
    let dx = u.x - R.px;
    let dy = u.y - R.py;
    let D = Math.hypot(dx, dy);
    R.warp = D > 40 || !R.q;
    if (R.warp) D = dx = dy = 0;
    R.px = R.x = u.x;
    R.py = R.y = u.y;
    const v = dt > 0 ? D / dt : 0;
    if (SHOW.weight && mo && dt > 0) {
      const g = v - R.v;
      const to = u.thrown || u.hp <= 0 ? 0 : g > 30 && R.v < 60 ? 0.5 : g < -24 && R.v > 14 ? -0.62 : 0;
      R.lean = (R.lean || 0) + (to - (R.lean || 0)) * Math.min(1, dt * (to ? 16 : 6));
      if (g < -24 && R.v > 38 && !R.skid && !u.thrown) {
        R.skid = 1;
        R.scuff = 1;
      } else if (v > 30) R.skid = 0;
      R.rec = Math.max(0, (R.rec || 0) - dt);
    }
    R.v += (v - R.v) * Math.min(1, dt * 22);
    R.ph += (D * 0.36) / (S.leg / 9);
    const want = (FACES[u.d + ',' + (u.flip || 0)] ?? 2) * 0.7854;
    let da = want - R.A;
    da -= Math.round(da / 6.2832) * 6.2832;
    R.A += mo ? da * Math.min(1, dt * 16) : da;
    const thrown =
      mo &&
      !R.warp &&
      (u.thrown ||
        (v > 150 &&
          !u.weak &&
          !u.act &&
          !R.act &&
          !(typeof game.hero != 'undefined' && u == game.hero && game.myTurn))) &&
      v > 20;
    if (thrown) {
      if (!R.fly) {
        R.fly = 0.001;
        R.spin = 0;
        R.dir = Math.atan2(dy, dx);
      }
      R.fly += dt;
      R.land = 9;
    } else if (R.fly && v < 30) {
      R.land = 0;
      R.far = R.fly;
      R.fly = 0;
      R.dust = 1;
    }
    if (mo == 3) {
      const dead = u.down || u.dying || u.hp <= 0;
      const g = R.rag;
      if (!g && !u.hang && !R.warp && (thrown || (dead && !R.laid))) {
        const a = R.hitA ?? R.A + 3.14;
        const h = R.hit < 0.6;
        R.want = thrown
          ? [cl(dx / dt, -230, 230), cl((dy * 2) / dt, -400, 400), u.soft ? 170 : 80]
          : [Math.cos(a) * (h ? 75 : 14), Math.sin(a) * (h ? 120 : 20), h ? 70 : 10];
        R.fly = 0;
      }
      if (!dead) R.laid = 0;
      if (g && u.hang) {
        R.fly = 0;
        R.land = 9;
        if (g.lt > 1) {
          R.rag = null;
          R.up = null;
          R.q = hangOn(stand(S, R), S, R, u);
          R.q.lz = -S.arm * 0.6;
          R.q.ls = -S.sh - 2;
        }
      } else if (g) {
        R.fly = 0;
        R.land = 9;
        if (
          (!g.own && !thrown && v > 30 && !dead) ||
          (!dead && (g.calm > 0.35 || (g.t > 3.2 && !g.grab)) && !g.grab && !u.thrown)
        )
          ragEnd(u, S, R);
      }
    } else if (R.rag) ragEnd(u, S, R);
    R.land += dt;
    R.hit += dt;
    if (R.act) {
      R.act.t += dt;
      if (R.act.t > ACTS[R.act.k].d) {
        R.rec = /slash|chop|stab|toss/.test(R.act.k) ? 0.45 : 0;
        R.act = null;
      }
    }
    let q = stand(S, R);
    let fast = 14;
    if (!mo) {
      q = stand(S, { id: 0 });
      if (u.f == 1 || u.f == 2) {
        q.af = u.f == 1 ? 3 : -3;
        q.bf = -q.af;
        q[u.f == 1 ? 'bz' : 'az'] = 1.5;
      }
      R.v = 0;
    }
    const back = R.dir != null ? R.dir - R.A : Math.PI;
    const bf = Math.cos(back);
    const bs = Math.sin(back);
    const heavy = mo >= 2;
    if (mo == 3 && R.rag) R.act = null;
    if (mo && !R.fly && R.v > 9 && !u.hang) run(q, S, R, R.v);
    if (R.act && mo) (ACTS[R.act.k].f(q, S, R.act.t / ACTS[R.act.k].d), (fast = 40));
    if (SHOW.weight && mo && !R.rag && !u.hang) {
      const l = R.lean || 0;
      const e = (R.rec || 0) / 0.45;
      q.ln += l + 0.3 * e;
      q.hz -= Math.abs(l) * 4 + S.leg * 0.24 * Math.sin(e * 3.14);
      q.af += l < 0 ? -l * 7 : 0;
      if (e) {
        q.hp += 0.22 * e;
        q.rz -= 1.5 * e;
      }
    }
    if (u.down || u.dying || u.hp <= 0) {
      q.pitch = -1.5;
      q.hop = -S.leg + 2.4;
      q.rs = S.sh + 3;
      q.rz = -2;
      q.ls = -S.sh - 4;
      q.lz = -4;
      q.as += 1.5;
      q.bs -= 1;
      q.bf = 2;
      q.hy = 0.5;
      fast = heavy ? 7 : 10;
    } else if (u.hang && u.drop > 0) hangOn(q, S, R, u);
    else if (R.fly) {
      const w = T * (heavy ? 9 : 26) + R.id;
      fast = 30;
      if (heavy) {
        q.pitch = -bf * 0.75;
        q.roll = bs * 0.75;
        q.ln = 0.9 * (bf < 0 ? 1 : -0.4);
        q.rf = q.lf = 6;
        q.rz = q.lz = -1;
        q.af = q.bf = 5;
        q.az = 4;
        q.bz = 3;
        q.hop = 2.2;
      } else {
        R.spin += dt * 13;
        q.pitch = bf * R.spin;
        q.roll = bs * R.spin;
        q.hop = 3 + Math.sin(Math.min(1, R.fly * 5) * 1.57) * 7;
        q.rf = Math.sin(w) * 6;
        q.rz = 3 + Math.cos(w) * 4;
        q.rs = S.sh + 3;
        q.lf = Math.sin(w + 2) * 6;
        q.lz = 3 + Math.cos(w + 2) * 4;
        q.ls = -S.sh - 3;
        q.af = Math.sin(w + 1) * 5;
        q.az = 2 + Math.cos(w) * 2;
        q.bf = -q.af;
        q.bz = 2;
        q.sq = 1.12;
        fast = 60;
      }
    } else if (R.land < (heavy ? 1.25 : 0.8) && mo) {
      const L = R.land;
      fast = heavy ? 16 : 24;
      if (heavy) {
        const g = ease(seg(L, 0.65, 1.25));
        const d = 1 - g;
        q.pitch = (bf > 0 ? 1.45 : -1.45) * d;
        q.hop = (-S.leg + 2.5) * d;
        q.rs += 3 * d;
        q.ls -= 3 * d;
        q.rz += 2 * d;
        q.hz -= 4 * Math.sin(g * 3.14);
        q.ln += 0.6 * Math.sin(g * 3.14);
        q.sq = 1 - 0.16 * Math.max(0, 1 - L * 9);
      } else {
        const b = L < 0.34 ? Math.abs(Math.sin((L / 0.34) * 6.28)) * (L < 0.17 ? 5 : 2.2) : 0;
        const g = ease(seg(L, 0.42, 0.8));
        const d = 1 - g;
        R.spin *= L < 0.1 ? 1 : 0.8;
        q.pitch = (bf > 0 ? 1.4 : -1.4) * d;
        q.hop = b + (-S.leg + 3) * d;
        q.sq =
          1 -
          0.3 * Math.max(0, 1 - Math.abs(L - 0.02) * 14) -
          0.18 * Math.max(0, 1 - Math.abs(L - 0.19) * 14) +
          0.14 * Math.sin(seg(L, 0.6, 0.8) * 3.14);
        q.af += 3 * d * Math.sin(L * 30);
        q.bf -= 3 * d * Math.sin(L * 30);
        q.rs += 3 * d;
        q.ls -= 3 * d;
        q.rz += 4 * d;
        q.lz += 4 * d;
      }
    }
    if (R.up != null) {
      R.up += dt;
      const e = ease(seg(R.up, 0, 0.95));
      const d = 1 - e;
      if (R.v > 30 || e >= 1) R.up = null;
      else {
        q.pitch = R.gp * d;
        q.roll = R.gr * d;
        q.hop = (R.gz - S.leg - S.tor * 0.2) * d;
        q.hz -= S.leg * 0.35 * Math.sin(e * 3.14);
        q.ln += 0.5 * Math.sin(e * 3.14);
        q.rz -= 2 * d;
        q.lz -= 2 * d;
        fast = 16;
      }
    }
    if (mo && R.hit < 0.45 && !R.fly && R.land > 0.3 && !u.down) {
      const h = R.hit;
      const e = Math.exp(-h * 8) * Math.cos(h * (heavy ? 11 : 19));
      const a = (R.hitA ?? R.A + 3.14) - R.A;
      const k = (heavy ? 0.75 : 0.6) * e;
      q.pitch += Math.cos(a) * k * 0.75;
      q.roll += Math.sin(a) * k * 0.75;
      q.ln -= 0.35 * e;
      q.sq *= 1 - (heavy ? 0.05 : 0.2) * Math.exp(-h * 13);
      q.rz += 5 * e;
      q.lz += 5 * e;
      q.hp -= 0.5 * e;
      fast = 60;
    }
    if (u.stun && mo) {
      q.rl += 0.16 * Math.sin(T * 5);
      q.hp += 0.35;
      q.hy += Math.sin(T * 5) * 0.5;
      q.lz -= 1;
    }
    if (!R.q || R.warp || !mo) R.q = q;
    else {
      const k = 1 - Math.exp(-dt * fast);
      for (const n of KEYS) {
        let e = q[n] - R.q[n];
        if ((n == 'pitch' || n == 'roll') && !R.fly) e -= Math.round(e / 6.2832) * 6.2832;
        R.q[n] += e * k;
      }
      R.q.draw = q.draw || 0;
    }
    return R;
  }
  // ---- The common figure. Each person's own drawing adds to it. ----
  function joints(S, q) {
    const hz = q.hz;
    const hipR = [0, S.hip, hz];
    const hipL = [0, -S.hip, hz];
    const up = [Math.sin(q.ln) * S.tor, Math.sin(q.rl) * S.tor, Math.cos(q.ln) * S.tor];
    const ch = add([0, 0, hz], up);
    const c = Math.cos(q.tw);
    const s = Math.sin(q.tw);
    const side = k => [ch[0] - s * S.sh * k, ch[1] + c * S.sh * k, ch[2] - 0.6];
    const R = side(1);
    const L = side(-1);
    const hd = add(ch, [
      Math.sin(q.ln + q.hp * 0.5) * S.neck + 0.5 + (S.poke || 0),
      Math.sin(q.rl) * S.neck,
      S.neck,
    ]);
    const hand = (sh, f, sd, z, w) =>
      bend(sh, add(ch, [f, sd, z]), S.arm / 2, S.arm / 2, [-0.75, w * 0.55, -0.35]);
    const [eR, hR] = hand(R, q.rf, q.rs, q.rz, 1);
    const [eL, hL] = hand(L, q.lf, q.ls, q.lz, -1);
    const leg = (h, f, sd, z) => bend(h, [f, sd, z + 1.1], S.leg / 2, S.leg / 2, [1, 0, 0.1]);
    const [kR, fR] = leg(hipR, q.af, q.as, q.az);
    const [kL, fL] = leg(hipL, q.bf, q.bs, q.bz);
    return {
      S,
      q,
      pel: [0, 0, hz],
      ch,
      hd,
      R,
      L,
      eR,
      hR,
      eL,
      hL,
      hipR,
      hipL,
      kR,
      fR,
      kL,
      fL,
      w: nrm3([q.wf, q.ws, q.wz]),
      hc: Math.cos(q.hy + q.tw * 0.4),
      hs: Math.sin(q.hy + q.tw * 0.4),
    };
  }
  const onHead = (J, f, s, z) => {
    const c = J.hc;
    const k = J.hs;
    const t = J.q.hp;
    const F = f * Math.cos(t);
    const Z = z - f * Math.sin(t) + Math.max(0, f) * 0.42;
    return add(J.hd, [F * c - s * k, F * k + s * c, Z]);
  };
  const legs = (J, m, boot, r = 1.5, r2 = 1.15) => {
    for (const [h, k, f] of [
      [J.hipR, J.kR, J.fR],
      [J.hipL, J.kL, J.fL],
    ]) {
      cap(h, k, r + 0.25, r, m);
      cap(k, add(f, [0, 0, 0.6]), r, r2, m);
      cap(f, add(f, [1.5, 0, -0.35]), r2 + 0.3, r2, boot);
    }
  };
  const arms = (J, sl, fo, hand, r = 1.3, r2 = 1.05, hr = 1.05) => {
    for (const [a, e, h] of [
      [J.R, J.eR, J.hR],
      [J.L, J.eL, J.hL],
    ]) {
      cap(a, e, r + 0.15, r, sl);
      cap(e, h, r, r2, fo);
      ball(h, hr, hand);
    }
  };
  const face = (J, skin, eye, o = {}) => {
    const r = J.S.hr;
    egg(J.hd, r, r * (o.long || 1.06), skin);
    if (o.eyes !== 0)
      for (const s of [1, -1]) {
        if (o.wink == s) continue;
        const e = onHead(J, r * 0.86, s * r * (o.gap || 0.42), o.ez || 0.1);
        dot3(e, eye, 2, 1.4);
        if (o.tall) dot3(add(e, [0, 0, 1]), eye, 2, 1.4);
        if (o.bags) dot3(add(e, [0, 0, -1]), o.bags, 2, 1.3);
      }
  };
  const hairCap = (J, m, o = {}) => {
    const r = J.S.hr;
    ball(onHead(J, -r * 0.28, 0, r * 0.34), r * (o.r || 1.07), m);
    if (o.back) cap(onHead(J, -r * 0.5, 0, 0), onHead(J, -r * 0.7, 0, -r * o.back), r * 0.85, r * 0.6, m);
  };
  return {
    reach(u, far) {
      const S = (state.get(u) || {}).S;
      return S ? Math.round(S.leg + S.tor + S.arm * (far ? 0.05 : 0.95)) : 8;
    },
    reset(u) {
      state.delete(u);
    },
    launch(u, v) {
      const R = get(u);
      if (R.rag) {
        R.rag.own = 1;
        for (const q of R.rag.v) {
          q[0] += v[0];
          q[1] += v[1];
          q[2] += v[2];
        }
      } else {
        R.want = v;
        R.own = 1;
      }
    },
    boxTop: () => y0,
    pass(a, b) {
      const R = state.get(a);
      if (R) {
        state.set(b, R);
        state.delete(a);
      }
    },
    N,
    sheet,
    sil,
    mat,
    skin,
    glow,
    hex,
    mix,
    cap,
    ball,
    egg,
    tri,
    quad,
    dot3,
    capC,
    triC,
    ribbon,
    cloth,
    rope,
    joints,
    onHead,
    legs,
    arms,
    face,
    hairCap,
    add,
    lerp,
    nrm3,
    P,
    at3,
    think,
    acts,
    get,
    ACTS,
    px,
    cl,
    seg,
    ease,
    time: () => T,
    W: () => [ca, sa],
    // Draw one person into cell i; returns the box of used pixels
    pose(u, S, dt, i, t, draw) {
      T = t;
      const R = think(u, S, dt);
      A = R.A;
      ca = Math.cos(A);
      sa = Math.sin(A);
      Q = { ...R.q, pv: S.leg + S.tor * 0.45, fl: !(u.drop > 0 || u.hang) };
      ex = u.x - Math.floor(u.x);
      ey = u.y - Math.floor(u.y);
      wipe();
      let J;
      if (R.rag) {
        ragStep(u, R, dt);
        if (R.rag.own) {
          R.px = R.x = u.x;
          R.py = R.y = u.y;
        }
        ex = u.x - Math.floor(u.x);
        ey = u.y - Math.floor(u.y);
        J = ragPose(u, S, R);
      } else {
        J = joints(S, R.q);
        if (R.want) {
          ragStart(u, S, R, J, R.want, R.own);
          R.want = null;
          R.own = 0;
        }
      }
      draw(J, R, u);
      outline();
      return this.flushTo(i, this.lies(u));
    },
    // On the floor, or on the way there or back
    lies(u) {
      const R = state.get(u);
      return !!R && !u.hang && !u.drop && (!!R.rag || R.up != null || !!R.laid || !!u.down || !!u.dying);
    },
    // flat: also note where on the floor each pixel is, so a leg toward us isn't hidden by what's behind it
    flushTo(i, flat) {
      for (let y = 0; y < BH; y++)
        for (let x = 0; x < BW; x++) {
          const k = y * BW + x;
          const j = (y * SW + i * BW + x) * 4;
          const j2 = j + SW * BH * 4;
          const g = cg[k];
          if (!g) {
            sheet[j + 3] = 0;
            if (sd) sd.data[j + 3] = 0;
            continue;
          }
          sheet[j] = cr[k * 3];
          sheet[j + 1] = cr[k * 3 + 1];
          sheet[j + 2] = cr[k * 3 + 2];
          sheet[j + 3] = g == 2 ? 255 : 204;
          sheet[j2] = 128 + nx[k] * 120;
          sheet[j2 + 1] = 128 + ny[k] * 120;
          const s = y + 0.5 - BY - ey;
          sheet[j2 + 2] = flat ? cl(128 + Math.max(-60, zb[k] + 0.5 * s) / 1.12, 1, 255) : 0;
          sheet[j2 + 3] = 255;
          if (sd) sd.data[j + 3] = 255;
        }
      return x1 < 0 ? [0, 0, -1, -1] : [x0, y0, x1, y1];
    },
    // Old sprite, with the same bounce and tumble
    flat(u, src, col, row, dt, i, t, S) {
      T = t;
      const R = think(u, S, dt);
      const q = R.q;
      wipe();
      const th = SHOW.motion
        ? (Math.sin(R.dir || 0) * 0 + (Math.cos(R.dir || 0) < 0 ? -1 : 1)) * (R.fly ? R.spin : 0) +
          q.roll * 0.5 +
          (R.land < 0.4 ? 0 : 0)
        : 0;
      const c = Math.cos(th);
      const s = Math.sin(th);
      const sq = SHOW.motion ? cl(q.sq, 0.6, 1.3) : 1;
      const w = 1 / Math.sqrt(sq);
      const hop = SHOW.motion
        ? Math.max(0, q.hop) + (R.v > 9 && !R.fly ? Math.abs(Math.sin(R.ph)) * 1.6 : 0)
        : 0;
      for (let y = 0; y < BH; y++)
        for (let x = 0; x < BW; x++) {
          const X = (x - BX) / w;
          const Y = (y - BY + hop) / sq + 8;
          const a = Math.floor(X * c + Y * s + 8.001);
          const b = Math.floor(-X * s + Y * c + 11.001);
          if (a < 0 || b < 0 || a > 15 || b > 19) continue;
          const k = ((row * 20 + b) * 64 + col * 16 + (u.flip ? 15 - a : a)) * 4;
          if (!src[k + 3]) continue;
          const j = y * BW + x;
          cg[j] = 1;
          cr[j * 3] = src[k];
          cr[j * 3 + 1] = src[k + 1];
          cr[j * 3 + 2] = src[k + 2];
          nx[j] = (a - 7.5) / 8;
          ny[j] = 0.55;
          if (x < x0) x0 = x;
          if (x > x1) x1 = x;
          if (y < y0) y0 = y;
          if (y > y1) y1 = y;
        }
      return this.flushTo(i);
    },
    show() {
      if (sx) sx.putImageData(sd, 0, 0);
    },
  };
})();
