// Fights leave marks: burned floors, cracks, blood

import { GI, H, W, WB, get } from '../art/paint.js';
import { SHOW } from '../core/flags.js';
import { game } from '../core/game.js';
import { N, rnd } from '../core/util.js';
import { TS, tc, tf } from '../fight/state.js';
import { FH, FW, chunk, flat, pud, shards } from './stuff.js';
import { icy } from './water.js';

export let pris = null;
export let stain = null;
export let hotWas = null;
export function marksReset() {
  pris = game.col.slice();
  stain = new Uint8Array(W * H);
  game.embers = [];
  game.pools = [];
  hotWas = new Uint8Array(FW * FH);
  game.rub = new Uint8Array(W * H);
}
export const WRECK = {
  table: {
    n: 'the table',
    m: 'wood',
    c: [
      [214, 158, 102],
      [172, 118, 74],
      [232, 182, 122],
      [146, 100, 64],
    ],
  },
  stool: {
    n: 'a stool',
    m: 'wood',
    c: [
      [210, 152, 96],
      [168, 114, 70],
      [230, 178, 118],
    ],
  },
  pew: {
    n: 'the pew',
    m: 'wood',
    c: [
      [196, 134, 86],
      [156, 102, 66],
      [220, 164, 108],
    ],
  },
  books: {
    n: 'the bookcase',
    m: 'paper',
    c: [
      [222, 208, 176],
      [240, 230, 204],
      [150, 44, 44],
      [52, 84, 150],
      [60, 120, 84],
      [118, 76, 46],
    ],
  },
  slab: {
    n: 'the tomb',
    m: 'stone',
    c: [
      [150, 162, 168],
      [104, 118, 126],
      [190, 200, 204],
    ],
  },
};
// Call this just before painting something breakable: it remembers the bare floor underneath
export function stuff(k, x0, y0, x1, y1, h) {
  const X0 = Math.max(0, x0 - 3);
  const X1 = Math.min(W - 1, x1 + 3);
  const Y0 = Math.max(WB, y0 - h - 14);
  const Y1 = Math.min(H - 1, y1 + 2);
  const s = [];
  for (let y = Y0; y <= Y1; y++) for (let x = X0; x <= X1; x++) s.push([y * W + x, get(y * W + x)]);
  game.decor.push({ k, x0, y0, x1, y1, s });
}
export function mapStuff(map, brk) {
  for (let r = 0; r < map.length; r++)
    for (let c = 0; c < map[r].length; c++) {
      const t = map[r][c];
      if (!brk[t] || map[r][c - 1] == t) continue;
      let n = 1;
      while (map[r][c + n] == t) n++;
      stuff(brk[t], c * 16, (r + 4) * 16, (c + n) * 16 - 1, (r + 5) * 16 - 1, t == 'R' ? 28 : 11);
    }
}
export const gapTo = (o, x, y) =>
  Math.hypot(Math.max(o.x0 - x, 0, x - o.x1), Math.max(o.y0 - y, 0, y - o.y1));
export const thingAt = (X, Y) => {
  if (!SHOW.wreck) return null;
  let b = null;
  for (const o of game.decor) {
    const d = gapTo(o, tc(X), tf(Y));
    if (d <= 8 && (!b || d < b.d)) b = { d, o };
  }
  return b && b.o;
};
export const keepU = i => {
  const j = i * 4;
  for (let k = 0; k < 4; k++) {
    game.under[0][j + k] = game.col[j + k];
    game.under[1][j + k] = game.nrm[j + k];
  }
  game.under[2][i] = game.gly[i];
  game.under[3][i] = game.glf[i];
};
export const touched = () => {
  game.dirty = true;
  if (!game.gdirty) game.gdirty = 0.12;
};
// Solid floor: not a wall, not a drop, not water, not lava
const solidF = i => flat(i) && game.nrm[i * 4 + 3] <= 190 && !(game.room.lava && game.col[i * 4 + 3] == 121);
// One pixel of floor, mixed toward a color. Flat floor only.
export const dab = (x, y, c, k, gl0, keep = 1) => {
  x |= 0;
  y |= 0;
  if (x < 0 || y < WB || x >= W || y >= H) return false;
  const i = y * W + x;
  const j = i * 4;
  if (!solidF(i)) return false;
  for (let q = 0; q < 3; q++) game.col[j + q] = Math.min(255, game.col[j + q] * (1 - k) + c[q] * k);
  if (gl0 != null) game.nrm[j + 3] = gl0;
  if (keep) keepU(i);
  return true;
};
export const letter = (x, y, g, rx = 2, ry = 3) => {
  const k = GI(g);
  for (let v = -ry; v <= ry; v++)
    for (let u = -rx; u <= rx; u++) {
      const X = (x + u) | 0;
      const Y = (y + v) | 0;
      const i = Y * W + X;
      if (X >= 0 && Y >= WB && X < W && Y < H && solidF(i)) {
        game.gly[i] = k;
        game.glf[i] = 0;
        game.under[2][i] = k;
        game.under[3][i] = 0;
      }
    }
};
const slope = a => {
  a = ((a % 3.1416) + 3.1416) % 3.1416;
  return a < 0.4 || a > 2.74 ? '-' : a < 1.17 ? '\\' : a < 1.97 ? '|' : '/';
};
// Burned: toward a third of the floor's own color, never plain black
export function char1(x, y, k) {
  x |= 0;
  y |= 0;
  if (x < 0 || y < WB || x >= W || y >= H) return;
  const j = (y * W + x) * 4;
  dab(x, y, [pris[j] * 0.2 + 9, pris[j + 1] * 0.17 + 6, pris[j + 2] * 0.19 + 9], k, 0);
}
export function burnMark(x, y, r) {
  if (!SHOW.char) return;
  const s = Math.random() * 99;
  for (let v = -r; v <= r; v++)
    for (let u = (-r * 1.4) | 0; u <= r * 1.4; u++) {
      const a = Math.atan2(v * 1.4, u);
      const d = Math.hypot(u, v * 1.4) / (r * 1.4);
      const e = 0.42 + 0.62 * N(a * 3.2 + s, s, 3) + 0.22 * N(a * 11 + s, 2, s);
      if (d < e) char1(x + u, y + v, Math.min(0.9, (1 - d / e) * 1.5) * (0.75 + 0.25 * Math.random()));
    }
  for (let i = 0; i < r * 1.2; i++) {
    const a = rnd(0, 6.28);
    const d = rnd(0, r * 0.8);
    letter(x + Math.cos(a) * d * 1.3, y + Math.sin(a) * d * 0.8, Math.random() < 0.5 ? '%' : '░');
    if (i & 1)
      game.embers.push({
        x: (x + Math.cos(a) * d * 1.3) | 0,
        y: (y + Math.sin(a) * d * 0.8) | 0,
        a: 0,
        l: rnd(3, 9),
      });
  }
  touched();
}
// Cracks: jagged lines out from a point. White in ice, glowing in the forge.
export function crack(x, y, r, n) {
  if (!SHOW.crack) return;
  const ice0 = icy((x / TS) | 0, (y / TS) | 0);
  const lava = game.room.lava;
  const a0 = rnd(0, 6.28);
  const run = (X, Y, a, len, w) => {
    const p0 = len;
    for (let i = 0; i < len; i++) {
      if (Math.random() < 0.3) a += rnd(-0.75, 0.75);
      X += Math.cos(a);
      Y += Math.sin(a) * 0.72;
      const i0 = (Y | 0) * W + (X | 0);
      const j = i0 * 4;
      if (X < 0 || Y < WB || X >= W || Y >= H || !solidF(i0)) return;
      const k = 1 - (i / p0) * 0.6;
      if (ice0) dab(X, Y, [232, 250, 255], 0.85 * k, 120);
      else {
        const c = [pris[j] * 0.16 + 4, pris[j + 1] * 0.15 + 4, pris[j + 2] * 0.17 + 6];
        dab(X, Y, c, 0.92 * k, 0);
        if (w && i < p0 * 0.45)
          dab(
            X + (Math.abs(Math.sin(a)) > 0.7 ? 1 : 0),
            Y + (Math.abs(Math.sin(a)) > 0.7 ? 0 : 1),
            c,
            0.8 * k,
            0,
          );
        if (lava && i < p0 * 0.6) {
          const q = (Y | 0) * W + (X | 0);
          if (flat(q)) {
            game.col[q * 4] = 255;
            game.col[q * 4 + 1] = 96 + 70 * k;
            game.col[q * 4 + 2] = 28;
            game.col[q * 4 + 3] = 150 * k;
            keepU(q);
          }
        } else
          dab(
            X,
            Y + (w && i < p0 * 0.45 ? 2 : 1),
            [
              Math.min(255, pris[j] * 1.3 + 10),
              Math.min(255, pris[j + 1] * 1.3 + 10),
              Math.min(255, pris[j + 2] * 1.3 + 10),
            ],
            0.4 * k,
          );
      }
      if (i % 5 == 2) letter(X, Y, slope(a), 2, 3);
      if (w && Math.random() < 0.09)
        run(X, Y, a + (Math.random() < 0.5 ? -1 : 1) * rnd(0.5, 1.1), ((len - i) * 0.6) | 0, 0);
    }
  };
  for (let i = 0; i < n; i++)
    run(x + rnd(-1, 1), y + rnd(-1, 1), a0 + (i * 6.283) / n + rnd(-0.3, 0.3), (r * rnd(0.6, 1.15)) | 0, 1);
  if (r > 13)
    for (let i = 0; i < r * 0.8; i++) {
      const a = rnd(0, 6.28);
      const d = rnd(1, r * 0.5);
      chunk({
        k: 'bit',
        x: x + Math.cos(a) * d,
        y: y + Math.sin(a) * d * 0.7,
        z: 2,
        vx: Math.cos(a) * rnd(10, 50),
        vy: Math.sin(a) * rnd(8, 36),
        vz: rnd(20, 70),
        c: ice0
          ? '#dff4ff'
          : '#' +
            [0, 1, 2]
              .map(q =>
                Math.min(255, (pris[((y | 0) * W + (x | 0)) * 4 + q] * 1.1) | 0)
                  .toString(16)
                  .padStart(2, '0'),
              )
              .join(''),
        w: 1,
      });
    }
  touched();
}
// The same, on the face of a wall
export function wallCrack(x, y, dx, dy) {
  if (!SHOW.crack) return;
  const X = (x + dx * 15) | 0;
  const Y = (y + dy * 14) | 0;
  const o = game.occ[Math.max(0, Math.min(H - 1, Y)) * W + Math.max(0, Math.min(W - 1, X))];
  if (!(o > 18 || Y < WB + 4)) return;
  const cx = x + dx * 12;
  const cy = y - 13 + Math.min(0, dy * 8);
  for (let i = 0; i < 7; i++) {
    let a = i * 0.9 + rnd(-0.3, 0.3);
    let px = cx;
    let py = cy;
    for (let k = 0; k < rnd(7, 15); k++) {
      if (Math.random() < 0.35) a += rnd(-0.8, 0.8);
      px += Math.cos(a);
      py += Math.sin(a);
      const q = (py | 0) * W + (px | 0);
      const j = q * 4;
      if (px < 0 || py < 0 || px >= W || py >= H || game.nrm[j + 2] < 2) break;
      for (let c = 0; c < 3; c++) game.col[j + c] *= 0.3;
      if (game.nrm[j + W * 4 + 2] > 1)
        for (let c = 0; c < 3; c++)
          game.col[j + W * 4 + c] = Math.min(255, game.col[j + W * 4 + c] * 1.2 + 6);
    }
  }
  shards(cx, cy + 13, 10, ['#8a8480', '#5a5450', '#b0a8a0'], 10);
  touched();
}
// What comes out of whoever got hit
const PAINTS = [
  [232, 70, 120],
  [60, 190, 220],
  [240, 190, 60],
  [130, 90, 230],
  [90, 210, 130],
];
export const inside = u =>
  u.kind == 'bones'
    ? [[168, 158, 142], 0]
    : u.kind == 'imp'
      ? [[34, 20, 38], 40]
      : u.cls == 'painter'
        ? [PAINTS[(Math.random() * 5) | 0], 140]
        : [[126 + rnd(-14, 16), 7, 12], 150];
export function splat(x, y, r, a, st, c, g, k = 0.82) {
  for (let v = -r - 1; v <= r + 1; v++)
    for (let u = (-r * st - 1) | 0; u <= r * st + 1; u++) {
      const d = (u / (r * st)) ** 2 + (v / r) ** 2;
      if (d > 1 + (Math.random() - 0.5) * 0.5) continue;
      const X = x + Math.cos(a) * u - Math.sin(a) * v;
      const Y = y + (Math.sin(a) * u + Math.cos(a) * v) * 0.75;
      if (dab(X, Y, c, k, g, 0)) {
        const i = (Y | 0) * W + (X | 0);
        stain[i] = 1;
        pud[i] = pud[i] || 1;
      }
    }
}
export function gore(u, n, dead) {
  if (!SHOW.gore || n <= 0 || u.x < 0 || u.hang) return;
  const a = game.myTurn ? game.hero : game.mob.find(e => e.act);
  const [c, g] = inside(u);
  const A = a && a != u ? Math.atan2(u.y - a.y, u.x - a.x) : null;
  goreAt(u.x, u.y, A, n, c, g);
  if (dead && u.kind != 'bones' && !u.weak)
    game.pools.push({ x: u.x, y: u.y + 1, r: 1, R: rnd(9, 13), s: Math.random() * 99, c, g, u });
}
export function goreAt(x, y, A, n, c, g) {
  const h =
    '#' +
    c
      .map(v =>
        Math.min(255, (v * 1.5) | 0)
          .toString(16)
          .padStart(2, '0'),
      )
      .join('');
  for (let i = 0; i < Math.min(26, 5 + n * 3); i++) {
    const q = A == null ? rnd(0, 6.28) : A + rnd(-0.55, 0.55) * (Math.random() < 0.3 ? 2 : 1);
    const v = rnd(14, 38 + n * 13);
    chunk({
      k: 'bit',
      x,
      y,
      z: rnd(7, 14),
      vx: Math.cos(q) * v,
      vy: Math.sin(q) * v * 0.75,
      vz: rnd(5, 60),
      c: h,
      w: Math.random() < 0.35 ? 2 : 1,
      gore: [c, g],
      r: rnd(0.6, 1.5 + Math.min(1.3, n * 0.2)),
      ga: q,
      gs: 1 + Math.min(2.4, v / 42),
    });
  }
}
export const goreLand = f => {
  splat(f.x, f.y, f.r, f.ga, f.gs, f.gore[0], f.gore[1]);
  if (f.r > 1.5) letter(f.x, f.y, '*', 1, 2);
  touched();
};
// Dragged or flung along the ground while bleeding
export const bloodTrail = (u, a, b, x, y) => {
  if (!SHOW.gore || (u.hp > 3 && !u.dying) || u.kind == 'bones') return;
  const [c, g] = inside(u);
  const n = Math.hypot(x - a, y - b);
  for (let i = 0; i < n; i += 1)
    if (Math.random() < 0.62)
      splat(
        a + ((x - a) * i) / n + rnd(-2.5, 2.5),
        b + ((y - b) * i) / n + rnd(-1.5, 1.5),
        0.7,
        0,
        1.4,
        c,
        g,
        0.5,
      );
  touched();
};
