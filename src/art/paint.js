// Painting rooms into buffers that hold colour, height and direction

import { game } from '../core/game.js';
import { N, R, clamp, sh } from '../core/util.js';

export const W = 480;
export const H = 320;
export const WB = 60;
export const WH = 48;
export const CW = 6;
export const CH = 8;
export const GC = W / CW;
export const GR = H / CH;
export const CHARS =
  ' !"#$%&\'()*+,-./0123456789:;<=>?@ABCDEFGHIJKLMNOPQRSTUVWXYZ[\\]^_`abcdefghijklmnopqrstuvwxyz{|}~≈░▒▓█·♣†○◊■▲♦│─┼';
export const GI = c => Math.max(0, CHARS.indexOf(c));

export function P(x, y, c, h = 0, nx = 0, ny = 0, g = ' ', gloss = 0, fl = 0) {
  x |= 0;
  y |= 0;
  if (x < 0 || y < 0 || x >= W || y >= H) return;
  const i = y * W + x;
  const j = i * 4;
  game.col[j] = clamp(c[0], 0, 255);
  game.col[j + 1] = clamp(c[1], 0, 255);
  game.col[j + 2] = clamp(c[2], 0, 255);
  game.col[j + 3] = c[3] || 0;
  game.nrm[j] = 128 + nx * 127;
  game.nrm[j + 1] = 128 + ny * 127;
  game.nrm[j + 2] = h;
  game.nrm[j + 3] = gloss;
  game.gly[i] = GI(g);
  game.glf[i] = fl;
}
export const floor = (x0, y0, x1, y1, f) => {
  for (let y = y0; y < y1; y++)
    for (let x = x0; x < x1; x++) {
      const r = f(x, y);
      if (r) P(x, y, r.c, 0, r.nx || 0, r.ny || 0, r.g, r.gl || 0, r.f || 0);
    }
};
// Any solid thing: a height for each ground point, a front face and a top.
export function solid(x0, y0, x1, y1, hf, face, top, o = {}) {
  const hh = typeof hf == 'function' ? hf : () => hf;
  for (let y = y0; y < y1; y++)
    for (let x = x0; x < x1; x++) {
      const h = hh(x, y) | 0;
      if (h <= 0) continue;
      if (x >= 0 && x < W && y < H && y >= 0) game.occ[y * W + x] = h;
      P(x, y - h, top(x, y, h), h, 0, o.slope || 0, typeof o.gt == 'function' ? o.gt(x, y) : o.gt || '.');
      const n = y + 1 < y1 ? hh(x, y + 1) | 0 : 0;
      for (let z = n; z < h; z++) {
        const nx = o.nx ? o.nx(x, y) : 0;
        P(
          x,
          y - z,
          face(x, z, y, h),
          z,
          nx,
          Math.sqrt(1 - nx * nx) * (o.fy || 1),
          typeof o.gf == 'function' ? o.gf(x, z) : o.gf || '#',
        );
      }
    }
}
export const box = (x, y, w, d, h, f, t, o) => solid(x, y, x + w, y + d, h, f, t, o);
export const cyl = (cx, cy, r, h, f, t, o = {}) =>
  solid(
    cx - r,
    cy - r,
    cx + r + 1,
    cy + r + 1,
    (x, y) => ((x - cx) ** 2 + ((y - cy) * 1.5) ** 2 <= r * r + 1 ? h : 0),
    f,
    t,
    { ...o, nx: x => clamp((x - cx) / (r + 0.5), -0.95, 0.95) },
  );
export const wall = (x0, z0, x1, z1, f, g = '#') => {
  for (let z = z0; z < z1; z++)
    for (let x = x0; x < x1; x++) {
      const c = f(x, z);
      if (c)
        P(
          x,
          WB - 1 - z,
          c,
          z,
          c[4] || 0,
          1 - Math.abs(c[4] || 0) * 0.3,
          typeof g == 'function' ? g(x, z) : g,
        );
    }
};
export function prop(rows, pal, cx, gy, b = 0, g = 'o') {
  const n = rows.length;
  rows.forEach((r, i) => {
    for (let k = 0; k < r.length; k++) {
      const c = pal[r[k]];
      if (c) {
        const z = n - 1 - i;
        const u = (k - (r.length - 1) / 2) / (r.length / 2);
        P(cx - (r.length >> 1) + k, gy - b - z, c, b + z, u * 0.7, 0.75, g);
      }
    }
  });
}
export const lit = (x, y, z, c, r, i, type, o = {}) => {
  const l = { x, y, px: x, py: y, z, c, r, i, type, k: 1, on: true, s: R(x, y, 9) * 99, ...o };
  game.lights.push(l);
  return l;
};
// Paint something, remembering what was underneath, so it can be taken away again.
export const get = i => [
  ...game.col.subarray(i * 4, i * 4 + 4),
  ...game.nrm.subarray(i * 4, i * 4 + 4),
  game.occ[i],
  game.gly[i],
  game.glf[i],
];
export const removable = (x0, y0, w, h, f) => {
  const a = [];
  for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) a.push([y * W + x, get(y * W + x)]);
  f();
  const d = a.map(([i, b]) => [i, b, get(i)]).filter(([, b, c]) => b.some((v, k) => v != c[k]));
  return () => {
    for (const [i, b, c] of d) {
      if (get(i).every((v, k) => v == c[k])) {
        game.col.set(b.slice(0, 4), i * 4);
        game.nrm.set(b.slice(4, 8), i * 4);
        game.gly[i] = b[9];
        game.glf[i] = b[10];
      }
      if (game.occ[i] == c[8]) game.occ[i] = b[8];
    }
  };
};
export const FIRE = [1, 0.48, 0.16];
export const CAN = [1, 0.62, 0.28];
export const LAN = [1, 0.66, 0.32];
export const GHO = [0.16, 0.9, 0.78];
// Materials
export const wood = (c, x, y, s = 0) => sh(c, 0.78 + 0.3 * N(x * 0.09, y * 0.9, s) + 0.12 * R(x, y, s));
export const brick = (c, x, z, bw = 15, bh = 8) => {
  const r = Math.floor(z / bh);
  const q = x + ((r & 1) * bw) / 2 + R(r, 3) * 4;
  const b = Math.floor(q / bw);
  const u = q - b * bw;
  const v = z - r * bh;
  if (u < 1 || v < 1) return sh(c, 0.38);
  const k = 0.78 + 0.4 * R(b, r, 5) + 0.16 * R(x, z);
  const o = sh(c, v > bh - 2 ? k * 1.22 : v < 2 ? k * 0.76 : k);
  o[4] = u < 2 ? -0.6 : u > bw - 2 ? 0.6 : 0;
  return o;
};
export const LEAD = [20, 16, 24];
export const GEMS = [
  [255, 60, 66],
  [255, 176, 48],
  [60, 110, 255],
  [46, 214, 140],
  [182, 84, 255],
  [90, 206, 255],
];
export const pal = {
  k: [22, 16, 20],
  w: [238, 224, 196],
  y: [255, 214, 110, 230],
  b: [112, 70, 40],
  B: [150, 98, 56],
  g: [70, 150, 92],
  G: [120, 210, 140],
  r: [170, 50, 46],
  R: [220, 84, 66],
  p: [126, 84, 170],
  c: [74, 140, 170],
  C: [140, 206, 226],
  s: [150, 150, 158],
  S: [206, 206, 214],
  o: [190, 120, 54],
  m: [60, 226, 214, 190],
  M: [170, 255, 240, 240],
  v: [122, 60, 226, 110],
  V: [196, 150, 255, 150],
  t: [214, 196, 160],
};
export const candle = (x, y, b, hh = 5, g = 0) => {
  const rows = Array(hh).fill('ww');
  prop(rows, pal, x, y, b, 'i');
  lit(x, y, b + hh + 2, g ? GHO : CAN, g ? 92 : 88, 0.85, 'candle', { sz: g ? 3 : 2.4, g });
};
