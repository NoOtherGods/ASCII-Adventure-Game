// The places people made, before they got lost: a church, a library, the way in. Each one is laid out like a picture:
// something bright at the back, something coloured on the floor, warm light against cold

import { CAN, FIRE, GEMS, LAN, LEAD, P, W, WB, box, brick, cyl, lit, pal, prop, wood } from '../art/paint.js';
import { N, R, clamp, sh } from '../core/util.js';
import { Glow } from './glow.js';
import { FLOOR, ROCK } from './plan.js';
import { brazier } from '../rooms/kit.js';
import { books } from '../rooms/tilemap.js';

// Paint on the back wall. by: the first row of floor in front of it
const hang = (by, x0, z0, x1, z1, f, g = '#') => {
  for (let z = z0; z < z1; z++)
    for (let x = x0; x < x1; x++) {
      const c = f(x, z);
      if (c) P(x, by - 1 - z, c, z, c[4] || 0, 1 - Math.abs(c[4] || 0) * 0.3, g);
    }
};
// The first row of floor under the back wall, if the wall's there and tall enough all the way across
const backAt = (K, x0, x1, y) => {
  let at = 0;
  for (let x = x0; x <= x1; x += 2) {
    let v = y;
    while (v > WB && K[v * W + x] != ROCK) v--;
    if (at && Math.abs(v + 1 - at) > 2) return 0;
    at = Math.max(at, v + 1);
    for (let k = 0; k < 62; k += 4) if (K[(v - k) * W + x] != ROCK) return 0;
  }
  return at;
};
const wick = (x, y, b, hh = 5) => {
  prop(Array(hh).fill('ww'), pal, x, y, b, 'i');
  prop(['.y.', 'yYy', '.y.'], { y: [255, 190, 90, 220], Y: [255, 246, 200, 255] }, x, y, b + hh, '*');
  Glow.lamp(x, y + 1, b + hh + 4, CAN, 100, 0.5, { soft: 4, air: 0.6 });
};
const archy = (x, z, cx, w, z0, z1, grow = 0) => {
  const ar = z1 - w / 2;
  const u = (x - cx) / (w / 2 + grow);
  const v = z > ar ? (z - ar) / (w / 2 + grow) : 0;
  return u * u + v * v <= 1 && z >= z0 - grow;
};
// Stained glass, one window. Every one has its own picture
function glass(x, z, w, h, n) {
  const cx = (w - 1) / 2;
  const dx = x - cx;
  const rz = Math.hypot(dx, z - (h - w / 2));
  const gem = (i, k = 1) => [...sh(GEMS[((i % 6) + 6) % 6], k).slice(0, 3), 200];
  if (rz < w / 2 - 2) {
    // a wheel at the top
    const s = Math.floor((Math.atan2(z - (h - w / 2), dx) / 6.2832 + 1) * 8) % 8;
    const q = rz / (w / 2 - 2);
    if (Math.abs(q - 0.36) < 0.05 || Math.abs(q - 0.92) < 0.05) return LEAD;
    return q < 0.36 ? gem(1, 1.1) : gem(s % 2 ? n : n + 2);
  }
  if (Math.abs(dx) < 0.8 && z < h - w) return LEAD;
  // tall panes, with a sun, a fish, a tree or a boat worked into them
  const u = Math.abs(dx) / cx;
  const y = z / (h - w / 2);
  const sun = Math.hypot(dx, z - (h - w) * 0.55) / (w * 0.36);
  if (sun < 1) {
    if (sun > 0.86) return LEAD;
    const petal = (Math.sin(Math.atan2(z - (h - w) * 0.55, dx) * (n % 2 ? 6 : 4)) + 1) / 2;
    return sun < 0.35 ? gem(1, 1.15) : petal > 0.5 ? gem(n + 3) : gem(0);
  }
  const wave = Math.floor(y * 9 + Math.sin(dx * 0.5 + n) * 0.7);
  if ((z + ((Math.sin(dx * 0.5 + n) * 2) | 0)) % 6 == 0) return LEAD;
  return gem(u > 0.62 ? n + 4 : wave % 2 ? 2 : n + 5, 0.9);
}
function window1(by, cx, w, z0, z1, n) {
  const x0 = Math.round(cx - w / 2);
  hang(by, x0 - 4, z0 - 4, x0 + w + 4, z1 + 4, (x, z) => {
    if (archy(x, z, cx - 0.5, w, z0, z1)) return glass(x - x0, z - z0, w, z1 - z0, n);
    if (archy(x, z, cx - 0.5, w, z0, z1, 3)) return sh([176, 172, 182], 0.8 + 0.25 * R(x >> 2, z >> 2));
  });
  const h = z1 - z0;
  Glow.cast(
    [cx, by + 1, (z0 + z1) / 2],
    [w / 2, 0, 0],
    [0, 0, h / 2],
    [-0.3, -1, 0.62],
    n == 9 ? 8 : 10,
    w,
    h,
    (x, z) => (archy(x + x0, z + z0, cx - 0.5, w, z0, z1) ? glass(x, z, w, h, n) : null),
    { soft: 0.004, air: 1.05 },
  );
}
export function church(p, K, f, taken) {
  const cx = p.x * 16 + 8;
  const by = backAt(K, cx - 60, cx + 60, p.y * 16);
  if (!by) return;
  const st = [128, 132, 146];
  const wet = (x, y) => K[(y | 0) * W + (x | 0)] != FLOOR;
  // carpet down the middle, soaked at the end
  for (let y = by + 20; y < by + 160; y++)
    for (let x = cx - 18; x < cx + 19; x++) {
      if (wet(x, y) || y - by > 140 + 9 * N(x * 0.2, 1, 3)) continue;
      const u = Math.abs(x - cx);
      const m = (u + Math.abs(((y - by) % 30) - 15)) | 0;
      P(
        x,
        y,
        sh(u > 15 || m < 5 || m == 8 ? [222, 170, 84] : [156, 32, 48], 0.72 + 0.26 * R(x, y)),
        0,
        0,
        0,
        u > 15 ? '|' : ':',
        12,
      );
    }
  for (const [dx, w, z0, z1, n] of [
    [0, 46, 12, 62, 9],
    [-68, 30, 14, 56, 2],
    [68, 30, 14, 56, 3],
    [-122, 30, 14, 56, 4],
    [122, 30, 14, 56, 5],
  ]) {
    const b = backAt(K, cx + dx - (w >> 1) - 4, cx + dx + (w >> 1) + 4, p.y * 16);
    if (b) window1(b, cx + dx, w, z0, z1, n);
  }
  // the altar, up a step
  box(
    cx - 40,
    by + 2,
    81,
    20,
    5,
    (x, z) => brick(st, x, z, 13, 5),
    (x, y) => sh(st, 1 + 0.15 * R(x, y)),
    { gf: '#', gt: '_' },
  );
  box(
    cx - 25,
    by + 4,
    51,
    11,
    19,
    (x, z) =>
      z > 15
        ? [222, 170, 84]
        : Math.abs(x - cx) < 3 || (z > 8 && z < 12 && Math.abs(x - cx) < 8)
          ? [232, 180, 96]
          : [142, 30, 46],
    (x, y) => sh([232, 222, 212], 0.9 + 0.12 * R(x, y)),
    { gf: 'M', gt: '=' },
  );
  for (const [a, h] of [
    [-20, 4],
    [-12, 8],
    [13, 8],
    [21, 5],
  ])
    wick(cx + a, by + 11, 19, h);
  prop(
    ['.ooo.', 'oYRYo', '.ooo.', '..o..', '..o..', '.ooo.'],
    { o: [220, 164, 76], R: [255, 80, 70, 160], Y: [255, 226, 140, 60] },
    cx,
    by + 12,
    19,
    'Y',
  );
  taken.push([cx, by + 14, 46]);
  const pillar = (x, y, h) => {
    if (K[(y | 0) * W + x] == ROCK) return;
    cyl(
      x,
      y,
      12,
      5,
      () => sh(st, 0.9),
      (a, b) => sh(st, 0.95 + 0.2 * R(a, b)),
      { gf: '#', gt: '.' },
    );
    cyl(
      x,
      y,
      8,
      h,
      (a, z) =>
        sh(
          [160, 160, 174],
          (z > h - 5 ? 1.25 : (((a - x + 20) % 4) | 0) < 1 ? 0.6 : 0.95) *
            (z % 16 == 0 ? 0.55 : 1) *
            (0.88 + 0.16 * R(a, z)),
        ),
      (a, b) => sh(st, 0.8 + 0.4 * R(a, b)),
      { gf: '|', gt: 'O' },
    );
    taken.push([x, y, 15]);
  };
  // the broken ones are part of how you know something happened here
  for (const [a, b, h] of [
    [-52, 44, 52],
    [52, 44, 52],
    [-52, 104, 52],
    [52, 104, 26],
    [-112, 72, 20],
    [112, 72, 52],
    [-112, 126, 44],
    [112, 126, 15],
  ])
    pillar(cx + a, by + b, h);
  const pew = (x, y, w) => {
    if ([0, w].some(k => K[y * W + x + k] == ROCK)) return;
    box(
      x,
      y,
      w,
      5,
      13,
      (a, z) => (z > 10 ? [166, 102, 60] : sh(wood([116, 70, 46], a, z), (a - x) % 9 < 1 ? 0.5 : 1)),
      (a, b) => wood([152, 96, 58], a, b),
      { gf: 'H', gt: '=' },
    );
    box(
      x,
      y + 5,
      w,
      6,
      6,
      (a, z) => wood([98, 58, 40], a, z),
      (a, b) => wood([140, 84, 52], a, b),
      { gf: '"', gt: '=' },
    );
    taken.push([x + w / 2, y + 4, w / 2 + 4]);
  };
  for (const [a, b] of [
    [-100, 46],
    [66, 100],
    [-100, 100],
    [130, 104],
  ])
    pew(cx + a, by + b, 32);
  for (const [a, b] of [
    [-29, 40],
    [29, 40],
    [-29, 122],
    [29, 122],
  ])
    if (!wet(cx + a, by + b)) {
      brazier(cx + a, by + b, 1);
      taken.push([cx + a, by + b, 9]);
    }
  lit(cx, by + 78, 46, LAN, 200, 1.5, 'swing', { amp: 12 });
  // the water's lit from underneath, a little
  for (const s of [-1, 1]) Glow.lamp(cx + s * 128, by + 100, 8, [0.1, 0.62, 0.66], 130, 0.7, { air: 0.5 });
}
export function library(p, K, f, taken) {
  const cx = p.x * 16 + 8;
  const by = backAt(K, cx - 40, cx + 40, p.y * 16);
  if (!by) return;
  const tim = [100, 60, 38];
  const st = [140, 122, 114];
  const x0 = cx - 150;
  const x1 = cx + 150;
  // shelves from end to end, floor to ceiling, with a beam along the top
  for (let x = x0; x < x1; x++) {
    const b = backAt(K, x, x, p.y * 16);
    if (!b) continue;
    hang(b, x, 0, x + 1, 62, (a, z) =>
      z > 56 || z < 3
        ? sh(wood(tim, a, z), z > 60 ? 1.7 : 1.2)
        : (a - x0) % 50 < 5
          ? sh(wood(tim, z, a), (a - x0) % 50 < 1 ? 1.5 : 1)
          : books(a, z),
    );
  }
  // the hearth
  hang(by, cx - 40, 0, cx + 40, 62, (x, z) => brick(st, x, z, 13, 8));
  hang(by, cx - 46, 36, cx + 46, 42, (x, z) => sh(wood(tim, x, z), z > 40 ? 1.9 : 1.3), '=');
  hang(
    by,
    cx - 26,
    0,
    cx + 26,
    32,
    (x, z) => {
      if (((x - cx) / 26) ** 2 + (Math.max(0, z - 13) / 18) ** 2 > 1) return;
      return z < 3 ? [84, 44, 34] : [40 + 80 * (1 - z / 32), 16 + 18 * (1 - z / 32), 14];
    },
    ' ',
  );
  box(
    cx - 34,
    by,
    69,
    5,
    4,
    (x, z) => brick(st, x, z, 11, 5),
    (x, y) => sh(st, 0.95 + 0.2 * R(x, y)),
    { gt: '_' },
  );
  prop(['...bBBb...', '.bBbkbBBb.', 'bBbBBbbBbb'], pal, cx, by + 3, 4, '=');
  lit(cx, by + 8, 16, FIRE, 270, 2.7, 'fire', { sz: 12, fh: 24 });
  // something over the fire: whoever's library it was
  hang(by, cx - 11, 45, cx + 11, 60, (x, z) => {
    const u = Math.abs(x - cx + 0.5);
    if (u > 9 || z < 47 || z > 57) return [226, 170, 80];
    return Math.hypot(u, z - 53) < 3 ? [226, 178, 140] : z < 50 ? [150, 44, 50] : [48, 70, 74];
  });
  for (const [a, h] of [
    [-38, 6],
    [-31, 3],
    [34, 5],
  ])
    wick(cx + a, by, 42, h);
  // tall windows, and it's always a clear night outside them
  const pane = (u, v, w, h) =>
    u % 9 == 0 || v % 11 == 0 || u == w - 1 || v == h - 1 ? null : [214 - v * 0.8, 226, 255];
  for (const a of [-125, -75, 75, 125]) {
    const wx = cx + a - 14;
    const b = backAt(K, wx - 4, wx + 32, p.y * 16);
    if (!b) continue;
    hang(b, wx - 4, 10, wx + 32, 58, (x, z) => {
      const u = x - wx;
      const v = z - 14;
      if (u < 0 || u > 27 || v < 0 || v > 39) return sh(wood(tim, x, z), 1.5);
      const c = pane(u, v, 28, 40);
      if (!c) return LEAD;
      if (Math.hypot(u - 19, v - 29) < 4.5 && a == -75) return [255, 250, 226, 255];
      return R(x, z, 3) > 0.985 ? [255, 255, 255, 255] : [86 + v, 122 + v, 214, 200];
    });
    Glow.cast(
      [wx + 14, b + 1, 34],
      [14, 0, 0],
      [0, 0, 20],
      [-0.36, -1, 0.72],
      3.1,
      28,
      40,
      (u, v) => pane(u, v, 28, 40),
      {
        soft: 0.006,
        air: 1.7,
        c: [0.5, 0.68, 1.15],
      },
    );
  }
  // the rug
  const ry = by + 84;
  for (let y = ry - 42; y < ry + 42; y++)
    for (let x = cx - 76; x < cx + 77; x++) {
      const d = ((x - cx) / 74) ** 2 + ((y - ry) / 40) ** 2;
      if (d > 1 || K[y * W + x] != FLOOR) continue;
      const band = Math.floor(Math.sqrt(d) * 9);
      const dia = (Math.abs(x - cx) + Math.abs(y - ry) * 1.6) % 24 < 3;
      const c = band == 8 ? [222, 164, 80] : band == 6 ? [38, 62, 98] : dia ? [232, 172, 88] : [166, 38, 46];
      P(x, y, sh(c, 0.82 + 0.24 * R(x, y)), 0, 0, 0, band == 8 ? '%' : ':', 6);
    }
  const table = (x, y) => {
    if (K[y * W + x] != FLOOR) return;
    cyl(
      x,
      y,
      17,
      11,
      (a, z) => (z > 8 ? sh(wood(tim, a, z), 1.8) : sh(tim, 0.36 + 0.1 * R(a, z))),
      (a, b) => sh(wood([168, 108, 62], a, b), 1.05),
      { gf: '"', gt: 'O' },
    );
    wick(x + 2, y, 11, 5);
    prop(
      ['.RRRr', 'rpppp', 'GGGGg', 'ppppg'],
      { R: [200, 70, 60], r: [140, 44, 44], G: [70, 150, 120], g: [40, 96, 80], p: [230, 216, 180] },
      x - 9,
      y + 3,
      11,
      '=',
    );
    for (const s of [-1, 1])
      if (K[(y + 2) * W + x + s * 28] == FLOOR)
        cyl(
          x + s * 28,
          y + 2,
          6,
          7,
          (a, z) => wood(tim, a, z),
          (a, b) => wood([166, 46, 48], a, b),
          { gf: '|', gt: 'o' },
        );
    taken.push([x, y, 36]);
  };
  table(cx - 108, by + 74);
  table(cx + 108, by + 74);
  // a chair by the fire, still warm
  box(
    cx + 46,
    by + 26,
    18,
    6,
    20,
    (x, z) => sh([150, 44, 50], z > 17 ? 1.35 : 0.75 + 0.2 * N(x * 0.3, z * 0.2)),
    (x, y) => sh([186, 62, 60], 1),
    { gf: 'M', gt: '=' },
  );
  box(
    cx + 46,
    by + 32,
    18,
    8,
    9,
    (x, z) => sh([130, 38, 46], z > 6 ? 1.3 : 0.8),
    (x, y) => sh([176, 56, 56], 0.95 + 0.1 * R(x, y)),
    { gf: 'M', gt: '=' },
  );
  taken.push([cx + 55, by + 33, 16], [cx, by + 8, 34]);
  for (const [a, b, i] of [
    [-58, 50, 1.1],
    [62, 118, 1.1],
  ])
    lit(cx + a, by + b, 42, LAN, 150, i, 'swing', { amp: 3 });
}
// Steps down from somewhere with a night sky
export function wayIn(p, K) {
  const cx = p.x * 16 + 8;
  const by = backAt(K, cx - 18, cx + 18, p.y * 16);
  if (!by) return;
  const w = 26;
  const arch = (x, z, g = 0) => archy(x, z, cx - 0.5, w, 0, 46, g);
  hang(by, cx - 22, 0, cx + 22, 54, (x, z) => {
    if (arch(x, z)) {
      // you can see out
      const hill = 15 + 5 * Math.sin(x * 0.22) + 3 * Math.sin(x * 0.5);
      if (z < 9) return z % 3 == 0 ? [120, 116, 132] : sh([92, 88, 106], 0.5 + z * 0.06);
      if (z < hill) return [26, 34, 66, 90];
      if (Math.hypot(x - cx - 5, z - 36) < 4) return [255, 248, 220, 255];
      return R(x, z, 6) > 0.97 ? [255, 255, 255, 255] : [60 + z, 96 + z, 190, 200];
    }
    if (arch(x, z, 7)) return brick([150, 142, 150], x, z, 9, 7);
  });
  Glow.cast(
    [cx, by + 1, 25],
    [13, 0, 0],
    [0, 0, 23],
    [-0.12, -1, 0.5],
    3.6,
    26,
    46,
    (x, z) => (arch(x + cx - 13, z) && z > 6 ? [220, 232, 255] : null),
    {
      soft: 0.02,
      air: 1.6,
      c: [0.55, 0.72, 1.15],
    },
  );
}
// A hole in the roof, and the moon coming through it. seed changes its shape
export function moonHole(x, y, r, i, seed, air = 1.3) {
  const n = 96;
  Glow.cast(
    [x + 34, y - 46, 150],
    [r, 0, 0],
    [0, r * 0.62, 0],
    [0.24, -0.34, 1],
    i,
    n,
    n,
    (a, b) => {
      const u = (a / n) * 2 - 1;
      const v = (b / n) * 2 - 1;
      const g = Math.atan2(v, u);
      const d = Math.hypot(u, v) / (0.74 + 0.36 * N(Math.cos(g) * 1.7 + 5, Math.sin(g) * 1.7 + 5, seed));
      // roots and leaves hang over the edge
      if (d > 0.9 || (d > 0.3 && N(u * 7 + 20, v * 7 + 20, seed + 1) > 0.66)) return null;
      const k = clamp((0.92 - d) * 5, 0.35, 1);
      return [206 * k, 226 * k, 255 * k];
    },
    { soft: 0.02, air, c: [0.6, 0.82, 1.2] },
  );
}
