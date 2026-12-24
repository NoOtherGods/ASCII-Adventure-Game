// The wreck: a whole ship lying on the floor of a cave, broken in half so you can walk through the middle

import { P, W, prop, solid } from '../art/paint.js';
import { game } from '../core/game.js';
import { N, R, clamp, sh } from '../core/util.js';
import { Glow } from './glow.js';

const OAK = [122, 78, 50];
const RED = [150, 48, 44];
const GOLD = [226, 168, 72];

// cx, cy: the middle of the break. f: 1 or -1, which way the front points
export function wreckShip(cx, cy, f) {
  const u = x => (x - cx) * f; // along the ship: the back is below 0, the front above
  const tear = (y, s) => (N(y * 0.22, s, 3) - 0.5) * 20 + (N(y * 0.8, s, 5) - 0.5) * 9;
  const deep = a => {
    if (a < -176 || a > 172) return 0;
    if (a < 0) return 31 - Math.max(0, -a - 140) * 0.16;
    return 31 * Math.sqrt(Math.max(0, 1 - Math.max(0, (a - 60) / 112) ** 2.2));
  };
  const high = (a, v) => {
    const lean = v * 0.12;
    const d = a < -112 ? 66 : a < -34 ? 44 : 42 + Math.max(0, a - 90) * 0.24;
    return d + lean + (a < 0 ? -a * 0.03 : 0);
  };
  const hf = (x, y) => {
    const a = u(x);
    const v = y - cy;
    const w = deep(a);
    if (Math.abs(v) > w) return 0;
    if (a < 0 ? a > -34 + tear(y, 1) : a < 36 + tear(y, 2)) return 0;
    const rim = Math.abs(v) > w - 3 || (a < -112 && a > -116) ? 6 : 0;
    // rot has eaten through the deck here and there
    const hole = rim ? 0 : N(x * 0.09, y * 0.13, 11) > 0.76 ? 9 : 0;
    return Math.max(2, high(a, v) + rim - hole) | 0;
  };
  const face = (x, z, y, h) => {
    const a = u(x);
    const row = (z / 5) | 0;
    const b = Math.floor((x + R(row, 5) * 40) / 34);
    let k = 0.62 + 0.42 * R(b, row, 4) + 0.18 * N(x * 0.1, z * 0.8, 2);
    if (z % 5 == 0) k *= 0.42;
    else if (z % 5 == 4) k *= 1.22;
    if ((x + ((R(row, 5) * 40) | 0)) % 34 == 0) k *= 0.5;
    if (z > h - 3) return sh(GOLD, 0.55 + 0.3 * R(x >> 1, 2));
    // gun ports, with a light still on behind a few
    const g = ((a + 400) % 30) - 15;
    if (z > 18 && z < 27 && Math.abs(g) < 5 && Math.abs(a) > 44 && a < 130 && a > -112) {
      if (Math.abs(g) > 3.6 || z == 19 || z == 26) return sh(GOLD, 0.45);
      return R(Math.floor((a + 400) / 30), 8) > 0.72 ? [255, 150, 60, 150] : [16, 10, 14];
    }
    // the captain's windows
    if (a < -116 && a > -170 && z > 36 && z < 55) {
      const q = (a + 400) % 13;
      if (q < 2 || z < 38 || z > 53) return sh(GOLD, 0.7);
      if ((q | 0) == 7 || z == 46) return [70, 40, 26];
      return [255, 186 + 20 * R(x, z), 92, 190];
    }
    const c = z > 29 && z < 34 ? RED : z < 13 ? [82, 88, 70] : OAK;
    if (z < 13 && N(x * 0.3, z * 0.5, 6) > 0.62) return sh([72, 118, 92], 0.7 + 0.4 * R(x, z));
    return sh(c, k);
  };
  const top = (x, y) => {
    const a = u(x);
    const v = y - cy;
    if (Math.abs(v) > deep(a) - 3) return sh(GOLD, 0.62 + 0.25 * R(x >> 2, y));
    const r = (y / 4) | 0;
    return sh(
      [150, 108, 72],
      ((y & 3) == 0 ? 0.42 : 0.72) + 0.28 * R((x + R(r, 1) * 50) / 26, r) + 0.12 * N(x * 0.1, y, 4),
    );
  };
  solid(cx - 180, cy - 34, cx + 180, cy + 36, hf, face, top, {
    gf: (x, z) => (z % 5 ? '=' : '_'),
    gt: '=',
  });
  ribs(cx, cy);
  mast(cx - 74 * f, cy + 2, 128, f * 0.13, 1);
  mast(cx + 92 * f, cy + 1, 92, f * 0.22, 0);
  mast(cx - 146 * f, cy, 104, -f * 0.05, 0);
  spar(cx + 168 * f, cy + 2, f);
  // somebody carved at the front, still looking where they were going
  prop(
    ['..yyy..', '.yyyyy.', '.ykykY.', '.yyyyY.', '..yyY..', '.yyyyY.', 'yyyyyYY', '.yyyYY.', '..yYY..'],
    { y: [240, 188, 84], Y: [168, 112, 48], k: [60, 34, 22] },
    cx + 176 * f,
    cy + 8,
    30,
    '&',
  );
  // The hole it fell in through: one cold shaft of light on the break
  // The crew keeps its lamps lit
  for (const [a, z, i] of [
    [-74, 74, 3.4],
    [92, 72, 3.2],
    [-150, 88, 3],
    [-32, 58, 1.8],
    [44, 58, 1.6],
    [160, 64, 1.8],
  ])
    hung(cx + a * f, cy + 6, z, i);
  // The captain's windows throw their shape out across the sand and the water
  const wy = cy + 31;
  Glow.cast(
    [cx - 143 * f, wy, 45],
    [27, 0, 0],
    [0, 0, 9],
    [0, -1, 0.55],
    7,
    54,
    18,
    (a, b) => (a % 13 < 2 || a % 13 == 7 || b == 9 ? null : [255, 176, 84]),
    { soft: 0.012, air: 1.8 },
  );
  Glow.lamp(cx - 143 * f, wy + 12, 44, [1, 0.56, 0.2], 190, 1.7);
  // and every gun port with a lamp behind it
  for (let i = 0; i < 26; i++) {
    const a = i * 30 - 385;
    if (R(i, 8) > 0.72 && Math.abs(a) > 48 && a < 126 && a > -108)
      Glow.lamp(cx + a * f, cy + 40, 22, [1, 0.5, 0.18], 95, 1.2, { soft: 5 });
  }
  // cold light along the foot of the hull, so it stands off the ground
  Glow.lamp(cx + 120 * f, cy + 70, 60, [0.3, 0.5, 1], 260, 0.7, { air: 0 });
}
function hung(x, y, z, i) {
  prop(
    ['..k..', '.kkk.', '.yyy.', '.yyy.', '.kkk.'],
    { k: [54, 44, 48], y: [255, 214, 120, 230] },
    x,
    y,
    z - 3,
    '0',
  );
  Glow.lamp(x, y, z, [1, 0.6, 0.26], 215, i * 0.3, { soft: 5, air: 0.25 });
}
// Ribs of the hull standing up in the break
function ribs(cx, cy) {
  for (const [dx, s] of [
    [-19, 1],
    [-6, 1],
    [8, 1],
    [21, 1],
  ]) {
    const n = 30 + ((R(dx, 3) * 18) | 0);
    for (let z = 0; z < n; z++) {
      const v = cy - 27 - Math.sin((z / 46) * 2.2) * 5 * s;
      for (let k = 0; k < 4; k++)
        P(
          cx + dx + k,
          v - z,
          sh([118, 80, 54], (k == 0 ? 1.2 : k == 3 ? 0.5 : 0.85) * (0.8 + 0.3 * R(k, z))),
          z,
          (k - 1.5) * 0.4,
          0.7,
          '|',
        );
    }
    for (let y = -3; y < 1; y++)
      for (let k = 0; k < 4; k++) game.occ[(cy - 27 + y) * W + cx + dx + k] = Math.min(n, 40);
  }
}
function mast(x, y, n, lean, sail) {
  const foot = 40;
  if (sail)
    for (let z = foot + 34; z < foot + n - 8; z++) {
      const t = (z - foot - 34) / (n - 42);
      const w = 42 - t * 10;
      const X = x + z * lean;
      for (let k = -w | 0; k < w; k++) {
        const q = N((X + k) * 0.07, z * 0.06, 21);
        if (q > 0.66 || (t < 0.25 && N(k * 0.16, 3, 22) > t * 3 + 0.22)) continue;
        const fold = Math.sin(k * 0.24 + z * 0.05);
        P(
          (X + k) | 0,
          y - z,
          sh([206, 190, 160], 0.62 + 0.2 * fold + 0.14 * R(k >> 1, z >> 1)),
          Math.min(z, 250),
          fold * 0.45,
          0.75,
          '/',
        );
      }
    }
  for (let z = foot; z < foot + n; z++) {
    const X = (x + z * lean) | 0;
    const w = z < foot + n * 0.6 ? 3 : 2;
    for (let k = -w; k < w; k++)
      P(
        X + k,
        y - z,
        sh([128, 88, 58], (1.15 - (k + w) * 0.13) * (0.85 + 0.2 * R(k, z))),
        Math.min(z, 250),
        k / w,
        0.6,
        '|',
      );
  }
  for (const h of [foot + 32, foot + n - 8]) {
    const w = h < foot + 40 ? 46 : 34;
    for (let k = -w; k <= w; k++)
      for (let j = 0; j < 3; j++)
        P(
          (x + h * lean + k) | 0,
          y - h - j + ((k * 0.06) | 0),
          sh([116, 80, 52], 1.2 - j * 0.3),
          Math.min(h, 250),
          0,
          0.7,
          '-',
        );
  }
}
function spar(x, y, f) {
  for (let i = 0; i < 46; i++)
    for (let j = 0; j < 3; j++) {
      const z = clamp(48 + i * 0.5, 0, 250);
      P(x + i * f, (y - z - j) | 0, sh([128, 88, 58], 1.2 - j * 0.3), z, 0, 0.7, '-');
    }
}
