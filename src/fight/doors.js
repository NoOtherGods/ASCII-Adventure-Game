// Painted doors: in one, out the other

import { dot } from '../art/effects.js';
import { W, WB } from '../art/paint.js';
import { game } from '../core/game.js';
import { ox } from '../core/loop.js';
import { sfx } from '../core/sound.js';
import { rnd } from '../core/util.js';
import { anim } from './clock.js';
import { tc, tf } from './state.js';
import { DIRS, all } from './units.js';
import { burn, ci, flash, ice, ignite, sparks, spill, wet } from '../world/stuff.js';

export const DOORC = [
  ['#ff5fb8', '#ffc4ea', '#5a0f48'],
  ['#3fe0c8', '#c8fff2', '#0a4a4c'],
];
export const doorOut = (x, y) => {
  if (game.doors.length < 2) return null;
  const i = game.doors.findIndex(d => d.tx == x && d.ty == y);
  return i < 0 ? null : game.doors[1 - i];
};
export const og = () => game.org || game.hero;
// The first door a straight line crosses, and where that line ends up after it
export function doorRay(a, b, far = 200) {
  if (game.doors.length < 2) return null;
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const L = Math.hypot(dx, dy) || 1;
  const h = game.doors
    .map((d, i) => {
      const X = tc(d.tx) - a.x;
      const Y = tf(d.ty) - a.y;
      return { d, o: game.doors[1 - i], t: (X * dx + Y * dy) / L, q: Math.abs(X * dy - Y * dx) / L };
    })
    .filter(q => q.t > 9 && q.t < L - 5 && q.q < 8)
    .sort((p, q) => p.t - q.t)[0];
  return h && { ...h, ...doorShot(h.o, far, a) };
}
export function doorShot(o, far = 200, not) {
  const [c, s] = DIRS[o.A];
  const l = Math.hypot(c, s);
  const p = [];
  let x = tc(o.tx);
  let y = tf(o.ty);
  for (let i = 0; i < far; i += 4) {
    const v = all().find(u => !u.hang && u.hp > 0 && Math.hypot(u.x - x, u.y - y) < 9);
    if (v) return { x: v.x, y: v.y, v, p };
    const X = x + (c / l) * 4;
    const Y = y + (s / l) * 4;
    if (X < 6 || Y < WB || X > game.RW - 6 || Y > game.RH - 6 || game.occ[(Y | 0) * W + (X | 0)] > 15) break;
    x = X;
    y = Y;
    p.push([x, y]);
  }
  return { x, y, v: null, p };
}
export async function warp(u, x, y) {
  const a = game.doors.findIndex(d => d.tx == u.tx && d.ty == u.ty);
  const X = u.x;
  const Y = u.y;
  const puff = (x, y, i) => {
    for (let k = 0; k < 16; k++) {
      const q = rnd(0, 6.28);
      game.parts.push({
        x: x + Math.cos(q) * 8,
        y: y + Math.sin(q) * 5,
        vx: Math.cos(q) * 26,
        vy: Math.sin(q) * 14 - 26,
        a: 0,
        l: 0.5,
        s: DOORC[i][k & 1],
        z: 2,
      });
    }
    flash.push({ x, y, i: 1.6, w: 1 });
  };
  sfx('light', X);
  puff(X, Y, Math.max(0, a));
  await anim(0.09, k => {
    u.drop = k * 9;
  });
  u.tx = x;
  u.ty = y;
  u.x = tc(x);
  u.y = tf(y);
  puff(u.x, u.y, a == 0 ? 1 : 0);
  sfx('whoosh', u.x);
  await anim(0.09, k => {
    u.drop = 9 - k * 9;
  });
  u.drop = 0;
}
// Fire and water leak through on their own
export function seep() {
  if (game.doors.length < 2) return;
  for (const i of [0, 1]) {
    const d = game.doors[i];
    const o = game.doors[1 - i];
    const x = tc(d.tx);
    const y = tf(d.ty);
    const X = tc(o.tx);
    const Y = tf(o.ty);
    const a = ci(x, y);
    const b = ci(X, Y);
    const [c, s] = DIRS[o.A];
    if (burn[a] > 0 && !(burn[b] > 0) && !wet[b]) {
      for (let k = 0; k < 3; k++) ignite(X + c * k * 9, Y + s * k * 9, 0.7, 0, true);
      sparks(X, Y - 4, 16, 50);
      sfx('fire', X);
    } else if (wet[a] && !ice[a] && !wet[b]) {
      spill(X, Y, 1, 8, 13);
      spill(X + c * 16, Y + s * 16, 1, 6, 12);
    }
  }
}

export function drawDoor(d, i, t) {
  const [c, l, k] = DOORC[i];
  const x = tc(d.tx);
  const y = tf(d.ty) - 2;
  const on = game.doors.length > 1;
  const [a, b] = DIRS[d.A];
  const age = Math.min(1, (d.t = (d.t || 0) + 0.03));
  for (let v = -8; v <= 8; v++)
    for (let u = -9; u <= 9; u++) {
      const q = Math.hypot(u / 9, v / 7);
      if (q > 1.04 * age) continue;
      const g = Math.atan2(v, u);
      const n = Math.sin(g * 3 + q * 9 - t * (on ? 4 : 1.2));
      if (q > 0.84) dot(x + u, y + v, 1, 1, n > 0.2 ? l : c);
      else if (on && n > 0.55) dot(x + u, y + v, 1, 1, q < 0.45 ? l : c);
      else dot(x + u, y + v, 1, 1, q < 0.4 ? '#0a0612' : k);
    }
  for (let j = 0; j < 3; j++) {
    const s = 12 + j * 4 + (on ? (((t * 7) | 0) % 4) * 0.6 : 0);
    const X = x + a * s * (a && b ? 0.75 : 1);
    const Y = y + b * s * (a && b ? 0.75 : 0.95);
    const m = [-b, a];
    ox.globalAlpha = on ? 1 - j * 0.26 : 0.45;
    for (let w = -2; w <= 2; w++)
      dot((X + m[0] * w - a * Math.abs(w) - 1) | 0, (Y + m[1] * w - b * Math.abs(w) - 1) | 0, 2, 2, l);
  }
  ox.globalAlpha = 1;
}
