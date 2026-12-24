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
// hall: built by somebody, so it has straight walls. The rest are caves
const PLACES = {
  start: { n: 'The way in', x: 10, y: 50, r: 7, q: 5, rk: [104, 84, 76] },
  camp: { n: 'The night shift', x: 12, y: 32, r: 9, q: 6, rk: [122, 90, 70] },
  cave: { n: 'The Glitter', x: 15, y: 14, r: 12, q: 7, rk: [134, 104, 104] },
  flood: { n: 'Somebody’s church', x: 42, y: 52, r: 11, q: 5.5, rk: [96, 106, 122], hall: 1 },
  books: { n: 'Part of somebody’s library', x: 73, y: 52, r: 10, q: 5.5, rk: [112, 84, 70], hall: 1 },
  nook: { n: 'Nobody’s corner', x: 35, y: 9, r: 5, q: 4, rk: [96, 82, 104] },
  ship: { n: 'The Sure Thing', x: 54, y: 27, r: 25, q: 14, rk: [82, 94, 112] },
  door: { n: 'A door', x: 81, y: 11, r: 6, q: 4.5, rk: [92, 92, 108] },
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
      y: p.y + (p.hall ? 0 : Math.round(rnd(-j, j))),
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
        if (p.hall) {
          // Straight at the back and sides. The front is wherever it broke off
          const u = Math.abs(x / 2 - p.x);
          const v = y / 2 - p.y;
          if (u < p.r && v > -p.q && v < p.q - 1.6 * N(x * 0.13, seed, 8)) put(x, y, FLOOR);
          continue;
        }
        const w = k == 'ship' ? 0.3 : 0.5;
        if (d + (N(x * 0.11, y * 0.11, seed) - 0.5) * w < 1) put(x, y, FLOOR);
      }
  }
  const cut = any(SPARE);
  const roads = [];
  for (const [a, b] of ROADS) {
    if (a + '-' + b == cut) continue;
    // The way to the door leaves from the far side of the split
    // and you go into a hall at the side, never through its back wall
    const gate = (p, o) => (p.hall ? { x: p.x + Math.sign(o.x - p.x) * (p.r + 0.5), y: p.y } : p);
    const A = b == 'door' ? { x: P.ship.x + (flip ? -21 : 21), y: P.ship.y - 5 } : gate(P[a], P[b]);
    const B = gate(P[b], P[a]);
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
  // The church is under water, all but the aisle and the step up to the altar
  const F = P.flood;
  for (let y = 0; y < CY; y++)
    for (let x = 0; x < CX; x++) {
      const u = Math.abs(x / 2 - F.x);
      const v = y / 2 - F.y;
      if (at(x, y) != FLOOR || u > F.r || Math.abs(v) > F.q) continue;
      const n = N(x * 0.2, y * 0.2, 9) * 0.9;
      if (u > (v < -2.6 ? 4.6 : 3.4) - n || v > 3.6 + n) M[y * CX + x] = WATER;
    }
  wetAt(P.cave, 4 * f, 2.2, 5.6, 3.1);
  // Right under the captain's windows, so they burn in the water
  wetAt(S, -13.5 * f, 5.4, 7.5, 3.4);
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
