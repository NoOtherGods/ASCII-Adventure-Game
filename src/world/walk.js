// Walking around, finding a way, nearby lights

import { H, W } from '../art/paint.js';
import { game } from '../core/game.js';
import { me } from '../core/state.js';
import { free, ui } from '../rooms/load.js';

export const flamey = l => l.type != 'steady';
export const nearest = (x, y, r, scr) => {
  let b = null;
  let d = r;
  for (const l of game.lights)
    if (flamey(l)) {
      const q = Math.hypot(l.x - x, l.y - (scr ? l.z + (l.fh || 0) * 0.3 : 0) - y);
      if (q < d) {
        d = q;
        b = l;
      }
    }
  return b;
};
export const toggle = l => {
  l.on = !l.on;
  ui();
};
// tap-to-walk: find a way round things, then straighten it into direct lines at any angle
const sees = (a, b) => {
  const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]));
  for (let i = 1; i <= n; i++)
    if (!free(a[0] + ((b[0] - a[0]) * i) / n, a[1] + ((b[1] - a[1]) * i) / n)) return false;
  return true;
};
// Eight facings. A turn must be clear before it happens, so he never flickers between two.
export const FACE = [
  [2, 0],
  [4, 0],
  [0, 0],
  [4, 1],
  [2, 1],
  [5, 1],
  [1, 0],
  [5, 0],
];
export const face = (x, y) => {
  const a = Math.atan2(y, x) / (Math.PI / 4);
  let d = a - game.sec;
  d -= Math.round(d / 8) * 8;
  if (Math.abs(d) > 0.68) game.sec = (Math.round(a) + 8) % 8;
  [me.d, me.flip] = FACE[game.sec];
};
export function route(tx, ty) {
  const g = 6;
  const w = (W / g) | 0;
  const h = (H / g) | 0;
  const id = (x, y) => y * w + x;
  const c = v => v * g + 3;
  const s = [(me.x / g) | 0, (me.y / g) | 0];
  const prev = new Int32Array(w * h).fill(-1);
  const q = [id(...s)];
  prev[q[0]] = q[0];
  let best = q[0];
  let bd = 1e9;
  for (let n = 0; n < q.length; n++) {
    const a = q[n];
    const x = a % w;
    const y = (a / w) | 0;
    const d = Math.hypot(c(x) - tx, c(y) - ty);
    if (d < bd) {
      bd = d;
      best = a;
    }
    for (const [i, j] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
      [1, 1],
      [1, -1],
      [-1, 1],
      [-1, -1],
    ]) {
      const X = x + i;
      const Y = y + j;
      if (X < 0 || Y < 0 || X >= w || Y >= h || prev[id(X, Y)] >= 0 || !free(c(X), c(Y))) continue;
      if (i && j && (!free(c(x), c(Y)) || !free(c(X), c(y)))) continue;
      prev[id(X, Y)] = a;
      q.push(id(X, Y));
    }
  }
  const r = [];
  for (let a = best; a != prev[a]; a = prev[a]) r.unshift([c(a % w), c((a / w) | 0)]);
  if (!r.length) return null;
  if (free(tx, ty) && sees(r[r.length - 1], [tx, ty])) r.push([tx, ty]);
  const z = [];
  let from = [me.x, me.y];
  let i = 0;
  while (i < r.length) {
    let j = Math.min(r.length - 1, i + (W > 480 ? 40 : 999));
    while (j > i && !sees(from, r[j])) j--;
    z.push(r[j]);
    from = r[j];
    i = j + 1;
  }
  return z;
}
