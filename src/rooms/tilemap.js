// Small scenes, built from a tile map

import { GEMS, H, P, W, WB, WH, brick, floor, prop, solid, wood } from '../art/paint.js';
import { game } from '../core/game.js';
import { N, R, clamp, sh } from '../core/util.js';
import { mapStuff } from '../world/marks.js';

// Small scenes for the run: one idea each, built from a tile map
// # wall  . floor  space nothing  o pillar  r low rock  R tall block  S slab  T tree  L lava
function buildMap(map, m) {
  const w = game.room.w;
  const h = game.room.h;
  const tile = (x, y) => (map[Math.max(0, (y >> 4) - 4)] || '')[x >> 4] || ' ';
  const jag = (x, y, k) => (m.jag ? (N(x * 0.17, y * 0.17, k) - 0.5) * m.jag : 0);
  const T0 = (x, y) =>
    m.jag
      ? tile(clamp(x + jag(x, y, 3), 0, w - 1) | 0, clamp(y + jag(x, y, 5), WB + 4, h - 1) | 0)
      : tile(x, y);
  const land = (x, y) => y >= WB && (m.pit ? !m.pit(x, y) : T0(x, y) != ' ');
  floor(0, 0, W, H, () => ({ c: [0, 0, 0], g: ' ', gl: 3 }));
  if (m.rk)
    for (let x = 0; x < w; x++) {
      let e = -99;
      for (let y = WB; y < h; y++) {
        if (land(x, y)) {
          e = y;
          continue;
        }
        const d = y - e;
        if (d < 44 && R(x, y, 7) > (d - 20) / 24)
          P(
            x,
            y,
            sh(
              m.rk,
              (1 - d / 52) *
                (0.45 + 0.6 * N(x * 0.16, y * 0.05, 2) + 0.2 * N(x * 0.5, y * 0.3, 4)) *
                (d < 3 ? 1.4 : 1),
            ),
            0,
            clamp((N(x * 0.16 + 0.2, y * 0.05, 2) - N(x * 0.16, y * 0.05, 2)) * 4, -0.7, 0.7),
            0.85,
            R((x / 6) | 0, (y / 8) | 0) < 0.5 ? '#' : '%',
            4,
          );
      }
    }
  floor(0, WB, w, h, (x, y) => {
    if (!land(x, y)) return;
    if (tile(x, y) == 'L') {
      const n = N(x * 0.08, y * 0.1, 3);
      const q = N(x * 0.21, y * 0.25, 4);
      const e = N(x * 0.21, y * 0.25 + 1.2, 4) > 0.6 || q > 0.56;
      return {
        c:
          q > 0.6
            ? [46, 18, 18, 121]
            : e
              ? [150, 34, 14, 121]
              : [(214 - 30 * n) | 0, (58 + 70 * n) | 0, (16 + 16 * n) | 0, 121],
        g: q > 0.6 ? '%' : '≈',
      };
    }
    return m.floor(x, y);
  });
  if (m.back)
    solid(0, WB - 12, w, WB, WH, m.back, (x, y) => sh(m.st, 0.6 + 0.25 * R(x, y)), { gf: '#', gt: '▒' });
  const hf = (x, y) => {
    const t = tile(x, y);
    const u = (x % 16) - 7.5;
    const v = (y % 16) - 7.5;
    return t == '#'
      ? y >= h - 16
        ? y < h - 12
          ? 0
          : 12
        : m.wh
          ? m.wh(x, y)
          : 34
      : t == 'o'
        ? u * u + v * v * 2.2 < 54
          ? 42
          : 0
        : t == 'T'
          ? u * u + v * v * 2 < 12
            ? 20
            : 0
          : t == 'r'
            ? u * u * 0.8 + v * v * 1.6 < 48 + 14 * R(x >> 4, y >> 4)
              ? 8 + 3 * N(x * 0.3, y * 0.3, x >> 4)
              : 0
            : t == 'R'
              ? Math.abs(v) < 7
                ? 28
                : 0
              : t == 'S'
                ? Math.abs(v) < 6
                  ? 11
                  : 0
                : 0;
  };
  const face = (x, z, y, H1) => {
    const t = tile(x, y);
    return t == 'o'
      ? sh(
          m.st,
          (z > 37 ? 1.3 : (x + 2) % 4 < 1 ? 0.65 : 0.98) * (z % 14 == 0 ? 0.55 : 1) * (0.86 + 0.2 * R(x, z)),
        )
      : t == 'T'
        ? sh([92, 66, 48], 0.6 + 0.6 * R(x, z))
        : t == 'r'
          ? sh(m.rk || m.st, 0.55 + 0.6 * N(x * 0.3, z * 0.2, 3))
          : t == 'R'
            ? m.block(x, z, y)
            : t == 'S'
              ? brick(m.st, x, z, 22, 9)
              : m.face
                ? m.face(x, z)
                : brick(m.st, x, z);
  };
  const top = (x, y) => {
    const t = tile(x, y);
    return t == 'r'
      ? sh(m.cap || m.rk || m.st, 0.9 + 0.3 * R(x, y))
      : t == 'R' && m.lid
        ? m.lid(x, y)
        : t == '#'
          ? sh(m.cap || m.st, m.cap ? 0.8 + 0.2 * R(x, y) : 0.5 + 0.2 * R(x, y))
          : sh(m.st, 1 + 0.25 * R(x, y));
  };
  if (m.brk) mapStuff(map, m.brk);
  solid(0, WB + 4, w, h, hf, face, top, {
    gf: (x, z) => (R((x / 6) | 0, (z / 8) | 0) < 0.6 ? '#' : '%'),
    gt: '▒',
    nx: x => 0,
  });
  for (let y = 4; y < h / 16; y++)
    for (let x = 0; x < w / 16; x++) if (tile(x * 16, y * 16) == 'T') pine(x * 16 + 8, y * 16 + 11);
}
const pine = (x, y) => {
  const n = (30 + R(x, y) * 8) | 0;
  const rows = [];
  for (let i = 0; i < n; i++) {
    const w = Math.max(1, (i % 9) * 0.8 + i * 0.32) | 0;
    const s = 11 - w;
    let q = '';
    for (let k = 0; k < 23; k++)
      q +=
        Math.abs(k - 11) > w
          ? '.'
          : (i % 9 < 3 && Math.abs(k - 11) < w) || k - 11 == -w
            ? 'W'
            : R(k, i, x) < 0.5
              ? 'n'
              : 'N';
    rows.push(q);
  }
  prop(rows, { n: [24, 58, 62], N: [38, 84, 80], W: [196, 214, 232] }, x, y, 10, '♠');
};
export const books = (x, z) => {
  const s = z % 10;
  const b = Math.floor((x + ((z / 10) | 0) * 3) / 3);
  return s < 1 || x % 16 < 1
    ? [70, 42, 28]
    : s > 8 - R(b, (z / 10) | 0) * 3
      ? [22, 14, 14]
      : sh(GEMS[(R(b, (z / 10) | 0, 7) * 6) | 0], 0.42 + 0.25 * R(b, 3));
};
export const planks = (c, x, y) => {
  const r = y >> 3;
  const o = ((x + R(r, 2) * 60) | 0) % 46;
  return {
    c: sh(
      c,
      y % 8 < 1 || o < 1
        ? 0.45
        : 0.66 + 0.25 * R(r, ((x + R(r, 2) * 60) / 46) | 0) + 0.16 * N(x * 0.08, y * 0.9, 2),
    ),
    g: y % 8 < 1 ? '-' : '.',
    gl: 30,
  };
};
export const flags = (c, x, y, s = 18) => {
  const r = (y / s) | 0;
  const q = x + ((r & 1) * s) / 2;
  const b = (q / s) | 0;
  const u = q - b * s;
  const v = y - r * s;
  const ck = Math.abs(N(x * 0.08, y * 0.08, 6) - 0.5) < 0.012;
  return {
    c: u < 1 || v < 1 || ck ? sh(c, 0.36) : sh(c, 0.62 + 0.32 * R(b, r, 3) + 0.12 * R(x, y)),
    nx: u < 2 ? -0.35 : 0,
    ny: v < 2 ? -0.35 : 0,
    g: u < 4 ? '·' : R(b, r) < 0.3 ? ',' : '.',
    gl: 40,
  };
};
// Height: rows 4 to 6 are up top, rows 7 and 8 are the wall holding it up, with stairs and a ladder cut through.
export const upTop = y => !!game.room.high && y < 7;
export const isUp = u => !!game.room.high && u.y < 112;
export const LAND = 9;
export const LIP = 112;
export const FOOT = 144;
export function highFace() {
  for (let X = 1; X < 20; X++) {
    const st = X == 1 || X == 2;
    const la = X == 16;
    for (let x = X * 16; x < X * 16 + 16; x++)
      for (let y = LIP; y < FOOT; y++) {
        const z = FOOT - 1 - y;
        const u = x % 16;
        if (st) {
          const k = (y - LIP) % 6;
          const e = x == 16 || x == 47;
          P(
            x,
            y,
            sh(e ? [84, 54, 34] : [176, 124, 78], k < 1 ? 1.25 : k < 4 ? 0.92 - 0.006 * (y - LIP) : 0.42),
            0,
            0,
            0,
            k < 4 ? '=' : '_',
            30,
          );
          continue;
        }
        game.occ[y * W + x] = la ? 0 : 20;
        const post = (x + 4) % 48 < 7;
        const beam = z > 26;
        const c =
          post || beam
            ? wood([132, 86, 52], x, z, 2)
            : sh([92, 60, 44], 0.62 + 0.3 * R(x >> 3, 3) + 0.1 * R(x, z));
        P(
          x,
          y,
          sh(c, (z > 29 ? 1.45 : 1) * (post ? 1.12 : 1) * (x % 8 < 1 && !post && !beam ? 0.6 : 1)),
          la ? 0 : z,
          post ? clamp((((x + 4) % 48) - 3) * 0.25, -0.8, 0.8) : 0,
          1,
          post ? '|' : beam ? '=' : '#',
        );
        if (la && (u == 3 || u == 12 || ((y - LIP) % 5 < 2 && u > 3 && u < 12)))
          P(x, y, sh([226, 178, 108], (y - LIP) % 5 == 1 && u > 3 && u < 12 ? 0.7 : 1), 0, 0, 0, 'H', 30);
      }
  }
}
export const farShot = () => {
  game.farC = game.col.slice();
  for (let i = 0; i < W * H; i++)
    game.farC[i * 4 + 3] =
      game.nrm[i * 4 + 3] == 3 || game.nrm[i * 4 + 3] == 4 ? 0 : 128 + (game.col[i * 4 + 3] >> 1);
};
export const small = (name, map, m, o) => ({
  name,
  w: 336,
  h: 288,
  small: 1,
  fx: 0.8,
  start: [168, 190],
  moon: [0, 0, 0],
  md: [1, 2],
  fight: [
    [5, 11],
    [14, 9],
  ],
  fuel: () => 0.3,
  ...o,
  make() {
    buildMap(map, m);
    farShot();
    o.deco();
  },
});
export const POND = (x, y) =>
  ((x - 168) / 84) ** 2 + ((y - 184) / 50) ** 2 + 0.3 * N(x * 0.05, y * 0.05, 7) < 1.12;
