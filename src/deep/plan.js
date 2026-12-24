// Lays out a mine floor: which places there are, how they join up, and what's in them

import { N, any, clamp, rnd } from '../core/util.js';

// One cell is 8 pixels, half a fighting square
export const CX = 180;
export const CY = 120;
export const ROCK = 0;
export const FLOOR = 1;
export const PIT = 2;
export const WATER = 3;
export const PLANK = 4;

// Everything here is in fighting squares. The ship's cave is the big one, and the only way to the door
const PLACES = {
  start: { n: 'The way in', x: 10, y: 50, r: 7, q: 5, rk: [104, 84, 76] },
  camp: { n: 'The night shift', x: 12, y: 33, r: 8, q: 6, rk: [110, 86, 72] },
  cave: { n: 'The Glitter', x: 14, y: 14, r: 10, q: 6, rk: [96, 82, 124] },
  flood: { n: 'The wet end', x: 42, y: 51, r: 10, q: 5, rk: [76, 98, 104] },
  books: { n: 'Part of somebody’s library', x: 73, y: 52, r: 9, q: 5, rk: [104, 80, 70] },
  nook: { n: 'Nobody’s corner', x: 34, y: 9, r: 5, q: 4, rk: [96, 82, 104] },
  ship: { n: 'The Sure Thing', x: 54, y: 28, r: 25, q: 14, rk: [82, 94, 112] },
  door: { n: 'A door', x: 81, y: 11, r: 5, q: 4, rk: [92, 92, 108] },
};
const ROADS = [
  ['start', 'camp'],
  ['start', 'flood'],
  ['camp', 'cave'],
  ['camp', 'ship'],
  ['flood', 'ship'],
  ['flood', 'books'],
  ['books', 'ship'],
  ['cave', 'nook'],
  ['nook', 'ship'],
  ['ship', 'door'],
];
// Taking one of these away never cuts anywhere off
const SPARE = ['start-flood', 'camp-ship', 'nook-ship', 'books-ship'];

// Now and then the noise pinches something shut. Then it's thrown away and laid out again
export function planMine() {
  for (;;) {
    const p = layOut();
    if (allJoined(p)) return p;
  }
}
// Can you walk from the way in to everywhere, with room for your shoulders?
function allJoined({ M, P }) {
  const ok = (x, y) => {
    for (let v = -1; v <= 1; v++)
      for (let u = -1; u <= 1; u++) {
        const k = M[(y + v) * CX + x + u];
        if (k == ROCK || k == PIT) return false;
      }
    return true;
  };
  const s = [P.start.x * 2, P.start.y * 2];
  const been = new Set([s[1] * CX + s[0]]);
  const q = [s];
  for (const [x, y] of q)
    for (const [a, b] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ]) {
      const k = (y + b) * CX + x + a;
      if (been.has(k) || !ok(x + a, y + b)) continue;
      been.add(k);
      q.push([x + a, y + b]);
    }
  return Object.values(P).every(p => been.has(p.y * 2 * CX + p.x * 2));
}
function layOut() {
  const seed = (Math.random() * 9999) | 0;
  const flip = Math.random() < 0.5;
  const P = {};
  for (const k in PLACES) {
    const p = PLACES[k];
    const j = k == 'ship' ? 0 : 1.6;
    P[k] = {
      ...p,
      k,
      x: (flip ? 89 - p.x : p.x) + Math.round(rnd(-j, j)),
      y: p.y + Math.round(rnd(-j, j)),
    };
  }
  const M = new Uint8Array(CX * CY);
  const at = (x, y) => (x < 0 || y < 0 || x >= CX || y >= CY ? ROCK : M[y * CX + x]);
  const put = (x, y, v) => {
    if (x > 3 && y > 11 && x < CX - 4 && y < CY - 4) M[y * CX + x] = v;
  };
  for (const k in P) {
    const p = P[k];
    for (let y = 0; y < CY; y++)
      for (let x = 0; x < CX; x++) {
        const d = Math.hypot((x / 2 - p.x) / p.r, (y / 2 - p.y) / p.q);
        const w = k == 'ship' ? 0.3 : k == 'books' ? 0.12 : 0.5;
        if (d + (N(x * 0.11, y * 0.11, seed) - 0.5) * w < 1) put(x, y, FLOOR);
      }
  }
  const cut = any(SPARE);
  const roads = [];
  for (const [a, b] of ROADS) {
    if (a + '-' + b == cut) continue;
    // The way to the door leaves from the far side of the split
    const A = b == 'door' ? { x: P.ship.x + (flip ? -21 : 21), y: P.ship.y - 5 } : P[a];
    const B = P[b];
    const n = Math.ceil(Math.hypot(A.x - B.x, A.y - B.y) * 2);
    const l = [];
    const bend = rnd(-4, 4);
    for (let i = 0; i <= n; i++) {
      const t = i / n;
      const s = Math.sin(t * Math.PI);
      const e = (N(i * 0.13, seed, 4) - 0.5) * 5 * s;
      const ux = (B.y - A.y) / (n / 2);
      const uy = (A.x - B.x) / (n / 2);
      const X = clamp(A.x + (B.x - A.x) * t + ux * (bend * s + e), 3, 86);
      const Y = clamp(A.y + (B.y - A.y) * t + uy * (bend * s + e), 7, 56);
      l.push([X * 16 + 8, Y * 16 + 8]);
      const r = 3.4;
      for (let y = -4; y <= 4; y++)
        for (let x = -4; x <= 4; x++) if (Math.hypot(x, y) < r) put((X * 2 + x) | 0, (Y * 2 + y) | 0, FLOOR);
    }
    roads.push({ a, b, l });
  }
  // Water lies in the wet end and beside the ship. Shallow, so you can walk in it
  const wetAt = (p, dx, dy, r, q) => {
    for (let y = 0; y < CY; y++)
      for (let x = 0; x < CX; x++)
        if (
          at(x, y) == FLOOR &&
          Math.hypot((x / 2 - p.x - dx) / r, (y / 2 - p.y - dy) / q) +
            (N(x * 0.17, y * 0.17, 9) - 0.5) * 0.5 <
            1
        )
          M[y * CX + x] = WATER;
  };
  const S = P.ship;
  const f = flip ? -1 : 1;
  wetAt(P.flood, 0, 0.5, 8, 3.4);
  wetAt(S, -13 * f, 7.5, 7, 3);
  // A split in the ground on the far side of the ship. Two ways over it: the planks, or the long way round the end
  const crack = S.x + 16 * f;
  for (let y = (S.y - 14) * 2; y < (S.y + 7) * 2; y++) {
    const c = crack * 2 + (N(y * 0.12, seed, 6) - 0.5) * 9;
    const w = 3.2 + 1.6 * N(y * 0.2, seed, 7);
    for (let x = Math.ceil(c - w); x <= c + w; x++)
      if (at(x, y) != ROCK) M[y * CX + x] = Math.abs(y - (S.y - 4.5) * 2) < 2.2 ? PLANK : PIT;
  }
  return { M, P, roads, seed, flip, f, crack };
}
