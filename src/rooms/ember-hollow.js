// Ember Hollow

import { CH, CW, FIRE, LAN, box, cyl, floor, lit, pal, prop, solid, wood } from '../art/paint.js';
import { N, R, clamp, sh } from '../core/util.js';
import { brazier } from './kit.js';
import { rooms } from './list.js';

rooms.push({
  name: 'Ember Hollow',
  fx: 0.5,
  start: [150, 206],
  amb: [0.075, 0.09, 0.16],
  moon: [0, 0, 0],
  md: [1, 2],
  fog: [0.05, 0.09, 0.13],
  fuel: (x, y) =>
    x > 166 && x < 204 && y > 158 && y < 176 ? 0.95 : N(x * 0.045 + 3, y * 0.05, 8) > 0.7 ? 0.45 : 0,
  make() {
    const W = 336;
    const H = 304;
    const rk = [104, 94, 112];
    const inside = (x, y) => {
      const a = Math.atan2((y - 184) * 1.25, x - 168);
      const r = Math.hypot(x - 168, (y - 184) * 1.25);
      return (
        r < 132 + 22 * N(Math.cos(a) * 2.6 + 9, Math.sin(a) * 2.6 + 9, 4) * 1.3 - 8 + 4 * N(x * 0.2, y * 0.2)
      );
    };
    const pool = (x, y) =>
      ((x - 232) / 62) ** 2 + ((y - 228) / 38) ** 2 + 0.35 * N(x * 0.06, y * 0.06, 7) - 0.17;
    floor(0, 0, W, H, (x, y) => {
      const n = N(x * 0.05, y * 0.05, 1);
      const m = N(x * 0.16, y * 0.2, 2);
      const d = pool(x, y);
      if (d < 1) return { c: sh([38, 142, 164], 1.15 - 0.5 * (1 - Math.min(1, d))), g: '~', gl: 200, f: 2 };
      if (d < 1.16) return { c: sh([140, 124, 110], 0.8 + 0.3 * R(x, y)), ny: -0.35, g: ',' };
      const moss = N(x * 0.045 + 3, y * 0.05, 8) > 0.7;
      const c = moss ? [72, 92, 84] : [112, 94, 98];
      const pe = R(x >> 1, y >> 1, 4) > 0.988;
      return {
        c: sh(pe ? [140, 126, 134] : c, 0.62 + 0.4 * n + 0.22 * m + 0.1 * R(x, y)),
        nx: (m - N(x * 0.16 + 0.2, y * 0.2, 2)) * 2.4,
        ny: (m - N(x * 0.16, y * 0.2 + 0.2, 2)) * 2.4,
        g: moss
          ? R((x / CW) | 0, (y / CH) | 0) < 0.5
            ? '"'
            : ','
          : R((x / CW) | 0, (y / CH) | 0, 2) < 0.72
            ? '.'
            : '`',
        f: moss ? 1 : 0,
      };
    });
    solid(
      0,
      20,
      W,
      H,
      (x, y) =>
        inside(x, y) ? 0 : y > 232 ? Math.max(6, 30 - (y - 232) * 0.5) : 46 + 5 * N(x * 0.13, y * 0.1),
      (x, z) => {
        const s = N(x * 0.12, z * 0.05, 3) * 0.7 + N(x * 0.4, z * 0.22, 5) * 0.4;
        const o = sh(rk, 0.45 + 0.75 * s + (z < 3 ? -0.15 : 0));
        return o;
      },
      (x, y) => sh([70, 62, 82], 0.6 + 0.4 * N(x * 0.1, y * 0.1)),
      {
        gf: (x, z) => (R((x / CW) | 0, (z / CH) | 0) < 0.6 ? '#' : '%'),
        gt: (x, y) => (R((x / CW) | 0, (y / CH) | 0) < 0.4 ? '▒' : '░'),
        nx: x => clamp((N(x * 0.12 + 0.15, 1, 3) - N(x * 0.12, 1, 3)) * 5, -0.7, 0.7),
      },
    );
    // stalagmites
    const mite = (cx, cy, r, h) => (
      (r = Math.round(r * 1.25)),
      (h *= 0.72),
      solid(
        cx - r,
        cy - r,
        cx + r + 1,
        cy + r,
        (x, y) => {
          const d =
            Math.hypot(x - cx + (R(cx, cy) - 0.5) * 4, (y - cy) * 1.5) /
            (r * (0.72 + 0.4 * N(Math.atan2(y - cy, x - cx) * 1.6 + 7, cx)));
          return d < 1 ? h * (1 - d * d) ** 1.6 * (0.7 + 0.5 * N(x * 0.42, cy, cx)) + 2 : 0;
        },
        (x, z) => sh([128, 108, 112], 0.4 + 0.75 * N(x * 0.55, z * 0.07, 6) + 0.25 * (z / h)),
        (x, y, z) => sh([150, 134, 142], 0.7 + 0.3 * N(x * 0.3, y * 0.3)),
        {
          gf: (x, z) => (z > h * 0.6 ? '^' : 'A'),
          gt: '^',
          slope: 0.55,
          nx: x => clamp(((x - cx) / r) * 1.1 + (N(x * 0.5, cx, 2) - 0.5) * 0.6, -0.85, 0.85),
        },
      )
    );
    mite(92, 132, 9, 34);
    mite(80, 142, 6, 18);
    mite(206, 126, 10, 42);
    mite(222, 134, 6, 20);
    mite(66, 212, 8, 30);
    mite(118, 262, 9, 26);
    mite(176, 244, 6, 20);
    mite(288, 176, 8, 32);
    // campfire
    floor(110, 160, 166, 196, (x, y) => {
      const d = ((x - 138) / 22) ** 2 + ((y - 178) / 14) ** 2;
      if (d < 1) return { c: sh([48, 36, 38], 0.6 + 0.6 * R(x, y)), g: ':' };
    });
    for (let i = 0; i < 11; i++) {
      const a = (i / 11) * 6.283;
      cyl(
        Math.round(138 + Math.cos(a) * 15),
        Math.round(178 + Math.sin(a) * 10),
        3,
        4,
        (x, z) => sh([150, 140, 146], 0.7 + 0.3 * R(x, z)),
        (x, y) => sh([160, 150, 154], 0.8 + 0.3 * R(x, y)),
        { gf: 'o', gt: 'o' },
      );
    }
    prop(['...bB..b..', '.bBBb.Bb..', 'bBbkBBbBb.', '.BbBBkbBBb'], pal, 138, 181, 0, 'x');
    lit(138, 179, 15, FIRE, 235, 2.8, 'fire', { sz: 9, fh: 24 });
    // log seats, bedroll, pack, cookpot
    for (const [x, y, w] of [
      [96, 186, 24],
      [124, 206, 30],
    ])
      box(
        x,
        y,
        w,
        7,
        7,
        (a, z) => (a == x || a == x + w - 1 ? [196, 148, 92] : wood([112, 72, 46], a, z * 2)),
        (a, b) => wood([130, 84, 52], a, b * 2),
        { gf: '=', gt: '=' },
      );
    floor(166, 158, 204, 176, (x, y) => {
      const e = x < 168 || x > 201 || y < 160 || y > 173;
      return {
        c: sh(
          x > 191 ? [214, 196, 160] : e ? [80, 34, 44] : (x >> 2) % 3 ? [146, 54, 58] : [196, 110, 70],
          0.85 + 0.2 * R(x, y),
        ),
        g: x > 191 ? '0' : '=',
      };
    });
    prop(
      ['..kk..', '.boob.', 'bBBBBb', 'bByyBb', 'bBBBBb', 'bBBBBb'].map(r => r.replace(/y/g, 't')),
      pal,
      212,
      164,
      0,
      '&',
    );
    // lantern post
    box(
      247,
      166,
      3,
      3,
      30,
      (x, z) => wood([120, 80, 50], z, x),
      () => [150, 100, 64],
      { gf: '|', gt: 'T' },
    );
    prop(['kkkkkk'], { k: [96, 66, 44] }, 244, 168, 28, '-');
    lit(241, 170, 20, LAN, 150, 1.5, 'lantern');
    // crystals
    const cry = (x, y, n) => {
      for (let i = 0; i < n; i++) {
        const dx = (i - (n - 1) / 2) * 6;
        const h = (10 + R(x, i) * 14) | 0;
        const rows = [];
        for (let k = 0; k < h; k++)
          rows.push(
            k == 0 ? '..V..' : k < 3 ? '.VVv.' : k == h - 1 ? '.Vvp.' : (k + i) % 5 == 4 ? 'VVvpp' : 'VVvvp',
          );
        prop(rows, pal, (x + dx) | 0, y + (i & 1 ? 3 : 0), 0, '♦');
      }
      lit(x, y + 4, 12, [0.6, 0.3, 1], 120, 1.35, 'steady');
    };
    cry(258, 118, 4);
    cry(70, 172, 3);
    cry(168, 98, 3);
    const mush = (x, y, b) => {
      prop(
        b ? ['..MMM..', '.MmmmM.', 'mmmmmmm', '...w...', '...w...', '...w...'] : ['.MM.', 'mmmm', '.ww.'],
        pal,
        x,
        y,
        0,
        '♣',
      );
      if (b) lit(x, y + 3, 9, [0.14, 0.85, 0.9], 84, 1, 'steady', { near: 1 });
    };
    brazier(192, 190);
    mush(178, 206, 1);
    mush(186, 210);
    mush(172, 212);
    mush(284, 204, 1);
    mush(277, 208);
    mush(196, 266, 1);
    mush(203, 269);
    mush(104, 240, 1);
    mush(97, 243);
    mush(110, 246);
  },
});
