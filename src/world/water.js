// Puddles, ice and what they carry

import { twinkle } from '../art/effects.js';
import { W } from '../art/paint.js';
import { game } from '../core/game.js';
import { R, rnd } from '../core/util.js';
import { vt } from '../fight/push.js';
import { tc, tf } from '../fight/state.js';
import { DIRS, hotTile } from '../fight/units.js';
import { FC, FH, FW, bolts, burn, ci, flat, fuel, ice, ignite, pud, tint, wet } from './stuff.js';

export const cellPx = (i, f) => {
  const X = (i % FW) * FC;
  const Y = ((i / FW) | 0) * FC;
  for (let y = 0; y < FC; y++) for (let x = 0; x < FC; x++) f((Y + y) * W + X + x);
};
export const dry = i => {
  wet[i] = 0;
  ice[i] = 0;
  cellPx(i, q => {
    if (pud[q]) {
      pud[q] = 0;
      for (const [a, b] of [
        [game.col, game.under[0]],
        [game.nrm, game.under[1]],
      ])
        for (let k = 0; k < 4; k++) a[q * 4 + k] = b[q * 4 + k];
      game.gly[q] = game.under[2][q];
      game.glf[q] = game.under[3][q];
    }
  });
  game.dirty = true;
  game.gdirty = game.gdirty || 0.1;
};
export const freeze = i => {
  ice[i] = 1;
  wet[i] = 0;
  burn[i] = 0;
  cellPx(i, q => {
    if (pud[q] && flat(q))
      tint(
        q,
        0.72,
        R(q % W, (q / W) | 0) > 0.9 ? [250, 255, 255] : [150, 200, 226],
        R(((q % W) / 6) | 0, (q / W / 8) | 0) < 0.5 ? '*' : '-',
        140,
        1,
      );
  });
};
// Every wet cell joined to this spot: one puddle, however far it runs
export function joined(x, y) {
  const o = new Set();
  const q = [];
  for (let v = -8; v <= 8; v += 8)
    for (let u = -8; u <= 8; u += 8) {
      const i = ci(x + u, y + v);
      if (i >= 0 && wet[i] && !o.has(i)) {
        o.add(i);
        q.push(i);
      }
    }
  while (q.length) {
    const i = q.pop();
    const a = i % FW;
    const b = (i / FW) | 0;
    for (const [u, v] of DIRS) {
      const X = a + u;
      const Y = b + v;
      const k = Y * FW + X;
      if (X >= 0 && Y >= 0 && X < FW && Y < FH && wet[k] && !o.has(k)) {
        o.add(k);
        q.push(k);
      }
    }
  }
  return o;
}
export const under4 = (tx, ty) => [0, 1].flatMap(v => [0, 1].map(u => (ty * 2 + v) * FW + tx * 2 + u));
export const standsIn = (u, set) => under4(u.tx, u.ty).some(i => set.has(i));
export const icy = (x, y) => under4(x, y).filter(i => ice[i]).length > 1;
export const bolt = (x, y, X, Y, l = 0.28, c) => {
  const n = Math.max(3, (Math.hypot(X - x, Y - y) / 9) | 0);
  const p = [];
  for (let i = 0; i <= n; i++)
    p.push([
      x + ((X - x) * i) / n + (i && i < n ? rnd(-5, 5) : 0),
      y + ((Y - y) * i) / n + (i && i < n ? rnd(-5, 5) : 0),
    ]);
  bolts.push({ p, l, c });
};

const iceTile = (x, y) => {
  for (const i of under4(x, y)) {
    cellPx(i, q => {
      if (!pud[q] && flat(q)) pud[q] = 2;
    });
    freeze(i);
  }
  game.dirty = true;
};
export function leave(u, x, y) {
  if (!u.trail) return;
  if (u.trail == 'fire') {
    for (const [a, b] of [
      [-3, -3],
      [4, -3],
      [-3, 3],
      [4, 3],
    ]) {
      const i = ci(tc(x) + a, tf(y) + b);
      if (i >= 0 && fuel[i] < 0.3) fuel[i] = 0.3;
      ignite(tc(x) + a, tf(y) + b, 0.3, 0, true);
    }
  } else if (!vt(x, y) && !hotTile(x, y)) {
    iceTile(x, y);
    twinkle(tc(x), tf(y), 2, 7, 'ice');
  }
}
