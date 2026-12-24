// What grows and what lies about: moss, pebbles, puddles, vines. All worked out from where you are, so it never repeats

import { N, R, sh } from '../core/util.js';

// Three greens for each place, dark to light, and how much of the ground it covers. The last is the flower colour
const MOSS = {
  start: [[34, 66, 48], [54, 98, 56], [104, 150, 74], 0.6, [240, 226, 160]],
  camp: [[52, 60, 38], [80, 88, 46], [128, 128, 66], 0.7, [226, 160, 80]],
  cave: [[24, 66, 66], [34, 98, 84], [84, 150, 108], 0.6, [150, 240, 255]],
  nook: [[30, 78, 60], [48, 120, 76], [120, 184, 94], 0.42, [255, 170, 190]],
  ship: [[34, 78, 66], [52, 112, 84], [110, 160, 104], 0.72, [255, 180, 150]],
  door: [[36, 86, 46], [58, 130, 60], [134, 196, 84], 0.36, [255, 240, 150]],
  flood: [[28, 72, 58], [44, 108, 76], [98, 164, 98], 0.6, [240, 240, 255]],
  books: [[50, 66, 44], [74, 96, 54], [120, 142, 74], 0.7, [255, 220, 160]],
};
export const mossAt = (k, x, y, s) =>
  N(x * 0.034 + 3, y * 0.05, s % 97) * 0.78 + 0.22 * N(x * 0.15, y * 0.2, 71) - MOSS[k][3];
export const mossOf = k => MOSS[k];
// Round stones: a lit side, a dark side and a shadow. Returns how bright, or 0 if there's no stone here
function pebble(x, y, n, odds) {
  const X = Math.floor(x / n);
  const Y = Math.floor(y / n);
  for (let b = -1; b < 2; b++)
    for (let a = -1; a < 2; a++) {
      const i = X + a;
      const j = Y + b;
      if (R(i, j, 81 + n) > odds) continue;
      const r = n * (0.16 + 0.2 * R(i, j, 82));
      const u = (x - (i + 0.25 + 0.5 * R(i, j, 83)) * n) / r;
      const v = ((y - (j + 0.25 + 0.5 * R(i, j, 84)) * n) / r) * 1.45;
      const d = u * u + v * v;
      if (d < 1) return u + v < -0.55 ? 1.5 : u + v > 0.75 ? 0.62 : 1.08 + 0.14 * R(i, j, 85);
      if (u * u + (v - 0.55) ** 2 < 1.1) return 0.5;
    }
  return 0;
}
// The ground everywhere nobody built anything
export function ground(k, c, x, y, seed) {
  const m = mossAt(k, x, y, seed);
  const M = MOSS[k];
  const sand = k == 'ship';
  if (m > 0) {
    // moss, thicker toward the middle, with a dark edge that lifts it off the ground
    const f = N(x * 0.42, y * 0.6, 73);
    const t = m < 0.012 ? 0 : m < 0.05 || f < 0.34 ? 1 : f > 0.66 ? 2 : 1;
    const bloom = m > 0.03 && R(x >> 1, y >> 1, 74) > 0.993;
    return {
      c: bloom ? M[4] : sh(M[t], (m < 0.012 ? 0.75 : 1) * (0.92 + 0.2 * R(x >> 1, y, 75))),
      ny: m < 0.02 ? 0.3 : (f - 0.5) * 0.8,
      nx: (N(x * 0.42 + 0.4, y * 0.6, 73) - f) * 1.6,
      g: bloom ? '*' : t == 2 ? '"' : ',',
      f: 1,
    };
  }
  const p = pebble(x, y, 13, sand ? 0.07 : 0.24) || pebble(x + 5, y + 3, 6, sand ? 0.05 : 0.1);
  if (p) return { c: sh(sand ? [176, 160, 146] : c, p * (sand ? 0.95 : 1.12)), g: 'o', gl: 24 };
  if (!sand) {
    const w = N(x * 0.04 + 40, y * 0.07, 76);
    if (w > 0.8) return { c: sh(c, 0.3), g: '~', gl: 150 };
    if (w > 0.775) return { c: sh(c, 0.5), ny: -0.4, g: ',', gl: 60 };
  }
  // earth in three flat tones, with small sharp grit
  const n = N(x * 0.05, y * 0.075, 2) + 0.35 * N(x * 0.17, y * 0.22, 4);
  let t = n > 0.86 ? 1.16 : n > 0.62 ? 1 : 0.84;
  const grit = R(x, y, 77);
  if (grit > 0.985) t *= 1.4;
  else if (grit < 0.02) t *= 0.62;
  if (sand) {
    // ripples only where the wind would've made them
    const calm1 = N(x * 0.014, y * 0.02, 78) < 0.5;
    const w = y * 0.2 + N(x * 0.016, y * 0.02, 6) * 9;
    const q = w % 1;
    if (!calm1 && q < 0.3) t *= q < 0.15 ? 1.22 : 0.8;
    return {
      c: sh([206, 168, 114], t * 0.86),
      ny: !calm1 && q < 0.15 ? -0.4 : 0,
      g: q < 0.3 ? '~' : '.',
      gl: 14,
    };
  }
  return { c: sh(c, t), nx: (n - 0.7) * 0.4, g: grit > 0.985 ? "'" : '.', gl: 14 };
}
// Vines down a wall, with leaves and the odd flower. x along it, z up it, h how tall the wall is
export function vine(k, x, z, h) {
  const M = MOSS[k];
  const top = h - z;
  if (top < 3 + 5 * N(x * 0.3, 4, 91)) return sh(M[top < 2 ? 2 : 1], 0.8 + 0.4 * R(x >> 1, z));
  const thick = k == 'flood' || k == 'nook' || k == 'door' || k == 'start' ? 0.4 : 0.66;
  for (let a = -1; a < 2; a++) {
    const i = Math.floor(x / 15) + a;
    if (R(i, 92) < thick) continue;
    const len = h * (0.25 + 0.75 * R(i, 93));
    if (top > len) continue;
    const cx = i * 15 + 3 + 9 * R(i, 94) + Math.sin(z * 0.22 + i) * 2.2;
    const d = x - cx;
    const s = z % 5;
    const side = ((z / 5) | 0) % 2 ? 1 : -1;
    if (R(i, (z / 5) | 0, 95) > 0.9 && s > 1 && s < 4 && Math.abs(d - side * 2) < 1.4) return M[4];
    if (d * side > 0.2 && d * side < 4.6 - Math.abs(s - 2) * 1.3) return sh(M[s > 2 ? 2 : 1], 1.05);
    if (Math.abs(d) < 0.9) return sh(M[0], 1.1);
  }
  return null;
}
