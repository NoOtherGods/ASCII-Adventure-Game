// The Drowned Chapel

import {
  CAN,
  GEMS,
  LAN,
  LEAD,
  box,
  brick,
  candle,
  cyl,
  floor,
  lit,
  pal,
  prop,
  wall,
  wood,
} from '../art/paint.js';
import { game } from '../core/game.js';
import { N, R, sh } from '../core/util.js';
import { brazier, shell, sides, south } from './kit.js';
import { rooms } from './list.js';
import { stuff } from '../world/marks.js';

rooms.push({
  name: 'The Drowned Chapel',
  fx: 0.55,
  start: [168, 214],
  amb: [0.07, 0.1, 0.16],
  moon: [3.4, 3.5, 4],
  md: [0.55, 3.3],
  fog: [0.06, 0.12, 0.15],
  fuel: (x, y) => (x > 150 && x < 187 && y > 112 ? 0.95 : 0),
  make() {
    const W = 336;
    const H = 304;
    const st = [122, 126, 140];
    const wat = (x, y) => {
      const n = 8 * N(x * 0.07, y * 0.07, 3);
      return ((x < 104 - n || x > 232 + n) && y > 104) || y > 250 + n * 0.8;
    };
    floor(0, 0, W, H, (x, y) => {
      const r = Math.floor(y / 18);
      const q = x + (r & 1) * 9;
      const b = Math.floor(q / 18);
      const u = q - b * 18;
      const v = y - r * 18;
      if (wat(x, y))
        return {
          c: sh([34, 92, 104], u < 1 || v < 1 ? 0.42 : 0.72 + 0.34 * R(b, r, 3)),
          g: '~',
          gl: 225,
          f: 2,
        };
      const car = x > 150 && x < 187 && y > 112;
      if (car) {
        const e = x < 153 || x > 183;
        const m = (Math.abs(x - 168.5) + Math.abs((y % 28) - 14)) | 0;
        return {
          c: sh(
            e ? [206, 160, 82] : m < 5 ? [214, 164, 90] : m == 7 ? [214, 164, 90] : [126, 30, 46],
            0.72 + 0.3 * R(x, y),
          ),
          g: e ? '|' : m < 6 ? '+' : ':',
        };
      }
      const ck = Math.abs(N(x * 0.09, y * 0.09, 6) - 0.5) < 0.012;
      return {
        c: u < 1 || v < 1 || ck ? sh(st, 0.34) : sh(st, 0.62 + 0.3 * R(b, r, 3) + 0.12 * R(x, y)),
        nx: u < 2 ? -0.35 : u > 16 ? 0.35 : 0,
        ny: v < 2 ? -0.35 : 0,
        g: u < 4 ? '·' : R(b, r) < 0.3 ? ',' : '.',
        gl: 70,
      };
    });
    shell(
      (x, z) => brick(st, x, z, 20, 10),
      (x, y) => sh(st, 0.6 + 0.2 * R(x, y)),
      { gf: '#', gt: '▒' },
    );
    [
      [34, 30],
      [88, 30],
      [146, 44],
      [218, 30],
      [272, 30],
    ].forEach(([wx, ww], wi) => {
      const cx = wx + ww / 2 - 0.5;
      const top = 46;
      const z0 = wi == 2 ? 13 : 12;
      wall(
        wx - 3,
        z0 - 3,
        wx + ww + 3,
        48,
        (x, z) => {
          const ar = top - 14;
          const u = (x - cx) / (ww / 2);
          const v = z > ar ? (z - ar) / 14 : 0;
          const d = u * u + v * v * (z > ar ? 1 : 0);
          const U = (x - cx) / (ww / 2 + 3);
          const V = z > ar ? (z - ar) / 17 : 0;
          if (U * U + V * V > 1) return;
          if (d > 1 || z < z0) return sh([164, 162, 170], 0.9 + 0.2 * R(x, z));
          const rz = Math.hypot(x - cx, z - 30);
          if (wi == 2 && rz < 13) {
            const s = Math.floor((Math.atan2(z - 30, x - cx) / 6.283 + 1) * 8) % 8;
            const k = rz < 4 ? 1 : rz < 9 ? (s % 2 ? 0 : 3) : s % 2 ? 2 : 4;
            if (Math.abs(rz - 4) < 0.7 || Math.abs(rz - 9) < 0.7) return LEAD;
            return [...GEMS[k], 200];
          }
          const gx = Math.floor((x - wx + z * 0.5) / 7);
          const gz = Math.floor((z - (x - wx) * 0.5 + 40) / 7);
          if ((x - wx + (z >> 1)) % 7 == 0 || (z - ((x - wx) >> 1) + 42) % 7 == 0) return LEAD;
          return [...GEMS[(R(gx, gz, wi) * 6) | 0], 200];
        },
        (x, z) => '◊',
      );
    });
    // altar
    box(
      130,
      82,
      78,
      16,
      6,
      (x, z) => brick(st, x, z, 13, 6),
      (x, y) => sh(st, 0.95 + 0.15 * R(x, y)),
      { gf: '#', gt: '_' },
    );
    box(
      144,
      80,
      50,
      11,
      17,
      (x, z) =>
        z > 14
          ? [206, 160, 82]
          : Math.abs(x - 168.5) < 4 || (z > 7 && z < 11 && Math.abs(x - 168.5) < 9)
            ? [214, 164, 90]
            : [120, 28, 44],
      (x, y) => sh([220, 212, 206], 0.9 + 0.12 * R(x, y)),
      { gf: 'M', gt: '=' },
    );
    for (const [x, h] of [
      [149, 4],
      [156, 8],
      [181, 8],
      [188, 5],
    ]) {
      candle(x, 86, 17, h);
      Object.assign(game.lights.at(-1), { i: 0.42 });
    }
    prop(
      ['.yyy.', '.yRy.', '..y..', '..y..', '.yyy.'].map(r => r.replace(/y/g, 'o')),
      pal,
      168,
      88,
      17,
      'Y',
    );
    // pillars
    const pil = (x, y, h) => {
      cyl(
        x,
        y,
        12,
        5,
        (a, z) => sh(st, 0.9),
        (a, b) => sh(st, 0.9 + 0.2 * R(a, b)),
        { gf: '#', gt: '.' },
      );
      cyl(
        x,
        y,
        8,
        h,
        (a, z) => {
          const top = z > h - 5;
          return sh(
            [150, 150, 162],
            (top ? 1.2 : (a - x + 20) % 4 < 1 ? 0.6 : 0.9) *
              (z % 16 == 0 ? 0.55 : 1) *
              (0.86 + 0.2 * R(a, z)),
          );
        },
        (a, b) => sh(st, 0.8 + 0.4 * R(a, b)),
        { gf: (a, z) => (z > h - 6 ? '=' : '|'), gt: 'O' },
      );
    };
    for (const y of [136, 192]) for (const x of [116, 220]) pil(x, y, 46);
    pil(60, 160, 46);
    pil(276, 160, 24);
    pil(60, 226, 18);
    pil(276, 226, 46);
    // pews
    const pew = (x, y, w) => {
      stuff('pew', x, y, x + w - 1, y + 10, 13);
      box(
        x,
        y,
        w,
        5,
        13,
        (a, z) => (z > 10 ? [150, 92, 56] : sh(wood([104, 62, 42], a, z), (a - x) % 9 < 1 ? 0.5 : 1)),
        (a, b) => wood([140, 88, 54], a, b),
        { gf: 'H', gt: '=' },
      );
      box(
        x,
        y + 5,
        w,
        6,
        6,
        (a, z) => wood([90, 54, 38], a, z),
        (a, b) => wood([128, 78, 48], a, b),
        { gf: '"', gt: '=' },
      );
    };
    pew(28, 122, 34);
    pew(274, 118, 34);
    pew(28, 190, 26);
    pew(286, 190, 24);
    // ghost-fire braziers
    const braz = (x, y) => brazier(x, y, 1);
    braz(136, 122);
    braz(200, 122);
    braz(136, 234);
    braz(200, 234);
    for (const [x, y, h] of [
      [108, 100, 3],
      [113, 103, 6],
      [222, 101, 6],
      [228, 103, 3],
    ]) {
      prop(Array(h).fill('ww'), pal, x, y, 0, 'i');
      if (h > 4) lit(x, y + 2, h + 3, CAN, 80, 0.9, 'candle', { sz: 2.4 });
    }
    sides(
      (x, y) => sh(st, 0.55 + 0.2 * R(x, y)),
      (x, z) => brick(st, x, z),
      { gt: '▒', gf: '#' },
    );
    south(
      (x, y) => sh(st, 0.6),
      (x, z) => brick(st, x, z, 18, 6),
      { gt: '▒', gf: '#' },
    );
    lit(168, 164, 36, LAN, 205, 1.9, 'swing', { amp: 16 });
  },
});
