// The big rooms: tavern, cave, chapel, bridge

import {
  CAN,
  CH,
  CW,
  FIRE,
  GEMS,
  H,
  LAN,
  LEAD,
  P,
  W,
  WB,
  WH,
  box,
  brick,
  candle,
  cyl,
  floor,
  lit,
  pal,
  prop,
  solid,
  wall,
  wood,
} from '../art/paint.js';
import { game } from '../core/game.js';
import { N, R, clamp, sh, shuf } from '../core/util.js';
import { brazier, keg, shell, sides, south, spots } from './kit.js';
import { stuff } from '../world/marks.js';
import { dropBridge, ring } from '../world/things.js';

export const rooms = [
  {
    name: 'The Low Hearth',
    fx: 0.8,
    start: [168, 206],
    amb: [0.12, 0.095, 0.13],
    moon: [2.6, 2.7, 3.4],
    md: [0.75, 2.1],
    fog: [0.05, 0.04, 0.05],
    hit: (X, Y) => (X > 8 && X < 12 && Y < 5 ? 'hearth' : X > 13 && Y > 5 && Y < 8 ? 'bar' : ''),
    cold: [
      [41, 60],
      [97, 60],
    ],
    fight: [
      [10, 14],
      [12, 7],
    ],
    crew: {
      us: [
        [11, 13],
        [13, 13],
      ],
      them: [
        ['bandit', 12, 8],
        ['caller', 7, 7],
        ['imp', 9, 8],
      ],
    },
    barrels: [
      [28, 84],
      [30, 104],
      [298, 262],
      [312, 250],
      [276, 268],
    ],
    fuel: (x, y) => (((x - 168) / 64) ** 2 + ((y - 172) / 36) ** 2 < 1 ? 0.95 : 0.36),
    make() {
      const W = 336;
      const H = 304;
      const pl = [126, 78, 46];
      const tim = [92, 54, 34];
      const pla = [148, 120, 92];
      const st = [118, 108, 108];
      floor(0, WB, W, H, (x, y) => {
        const r = Math.floor(y / 10);
        const q = x + R(r, 1) * 70;
        const b = Math.floor(q / 62);
        const u = q - b * 62;
        const v = y - r * 10;
        const e = v < 1 || u < 1;
        return {
          c: e ? sh(pl, 0.36) : sh(wood(pl, x, y, r), (0.72 + 0.38 * R(b, r, 2)) * (v == 1 ? 1.2 : 1)),
          ny: v < 2 ? 0.3 : 0,
          g: u < 7 ? '+' : R((x / CW) | 0, (y / CH) | 0) < 0.62 ? '-' : '=',
          gl: 14,
        };
      });
      const rug = (x, y) => ((x - 168) / 64) ** 2 + ((y - 172) / 36) ** 2;
      floor(100, 130, 236, 212, (x, y) => {
        const d = rug(x, y);
        if (d > 1) return;
        const a = Math.sqrt(d);
        const band = Math.floor(a * 9);
        const dia = (Math.abs(x - 168) + Math.abs(y - 172) * 1.6) % 22 < 3;
        const c =
          band == 8 ? [206, 152, 74] : band == 6 ? [42, 60, 86] : dia ? [222, 160, 84] : [150, 38, 44];
        return { c: sh(c, 0.8 + 0.28 * R(x, y)), g: band == 8 ? '%' : dia ? '*' : ':' };
      });
      shell(
        (x, z) =>
          z < 11
            ? brick(st, x, z)
            : x % 56 < 6 || z > 43 || (z > 10 && z < 14)
              ? [...wood(tim, z, x)]
              : sh(pla, 0.8 + 0.2 * N(x * 0.2, z * 0.2) + 0.12 * R(x, z)),
        (x, y) => wood(tim, x, y),
        { gf: (x, z) => (z < 11 ? '#' : x % 56 < 6 ? '|' : z > 43 ? '=' : '.'), gt: '=' },
      );
      // moonlit windows
      for (const wx of [28, 84])
        wall(
          wx,
          16,
          wx + 26,
          41,
          (x, z) => {
            const u = x - wx;
            const v = z - 16;
            if (u < 2 || u > 23 || v < 2 || v > 22) return wood(tim, x, z);
            return u == 12 || u == 13 || v == 12 ? LEAD : [150, 190, 255, 200];
          },
          '+',
        );
      // hearth
      wall(130, 0, 206, 48, (x, z) => brick([132, 116, 110], x, z, 13, 8));
      wall(126, 31, 210, 36, (x, z) => sh(wood(tim, x, z), z > 34 ? 1.6 : 1.15), '=');
      wall(
        144,
        0,
        192,
        27,
        (x, z) => {
          const a = ((x - 168) / 24) ** 2 + (Math.max(0, z - 12) / 14) ** 2;
          if (a > 1) return;
          return z < 3 ? [70, 40, 34] : [30 + 60 * (1 - z / 27), 14 + 12 * (1 - z / 27), 14];
        },
        ' ',
      );
      box(
        136,
        WB,
        64,
        5,
        4,
        (x, z) => brick(st, x, z, 11, 5),
        (x, y) => sh(st, 0.9 + 0.2 * R(x, y)),
        { gt: '_' },
      );
      prop(['..bBBb..', 'bBbkbBBb', 'BbBBbbBb'], pal, 168, WB + 3, 4, '=');
      lit(168, WB + 7, 15, FIRE, 250, 2.5, 'fire', { sz: 12, fh: 22 });
      candle(134, WB, 36, 4);
      candle(202, WB, 36, 6);
      prop(['.rr.', 'rRRr', 'rrrr', '.kk.'], pal, 150, WB, 36, 'o');
      prop(['ss.', 'sSs', 'sSs'], pal, 184, WB, 36, 'u');
      // bottle shelves
      for (const z0 of [17, 31]) {
        wall(222, z0 - 2, 314, z0, (x, z) => sh(wood(tim, x, z), 1.5), '_');
        for (let x = 226, i = 0; x < 311; x += 6, i++) {
          const c = ['g', 'r', 'c', 'p', 'o'][(R(x, z0) * 5) | 0];
          if (R(x, z0, 3) < 0.86)
            prop(
              [
                `.k.`,
                `.${c}.`,
                `${c}${c.toUpperCase() in pal ? c.toUpperCase() : 'w'}${c}`,
                `${c}${c}${c}`,
                `${c}${c}${c}`,
                ...(i & 1 ? [`${c}${c}${c}`, `${c}${c}${c}`] : []),
              ],
              pal,
              x,
              WB,
              z0,
              '!',
            );
        }
      }
      // bar
      const bar = [120, 68, 42];
      box(
        224,
        104,
        98,
        13,
        15,
        (x, z) => (z > 12 ? sh(bar, 1.4) : x % 14 < 2 || z < 2 ? sh(bar, 0.55) : wood(bar, x, z)),
        (x, y) => sh(wood(bar, x, y), 1.35 + (y == 104 ? 0.3 : 0)),
        { gf: x => (x % 14 < 2 ? '|' : 'H'), gt: '=' },
      );
      prop(['.www', 'oooB', 'oyoB', 'ooo.'], pal, 246, 112, 15, 'u');
      prop(['.www', 'oooB', 'ooo.'], pal, 290, 113, 15, 'u');
      prop(['.k.', '.g.', 'gGg', 'ggg', 'ggg'], pal, 303, 110, 15, '!');
      candle(268, 112, 15, 5);
      for (const x of [238, 264, 292])
        (stuff('stool', x - 6, 128, x + 6, 136, 8),
          cyl(
            x,
            132,
            6,
            8,
            (a, z) => sh(wood(bar, a, z), z > 5 ? 1.2 : 0.6),
            (a, y) => wood([150, 60, 48], a, y),
            { gf: '|', gt: 'o' },
          ));
      // tables
      const tab = (cx, cy) => {
        stuff('table', cx - 17, cy - 11, cx + 17, cy + 11, 11);
        cyl(
          cx,
          cy,
          17,
          11,
          (x, z) => (z > 8 ? sh(wood(tim, x, z), 1.7) : sh(tim, 0.35 + 0.1 * R(x, z))),
          (x, y) => sh(wood([150, 96, 56], x, y), 1.05),
          { gf: '"', gt: 'O' },
        );
        candle(cx, cy, 11, 5);
        prop(['.www', 'oooB', 'oyoB', 'ooo.'], pal, cx - 10, cy + 2, 11, 'u');
        prop(['.tt.', 'tttt', 'SSSS'], pal, cx + 10, cy + 1, 11, '%');
        for (const [dx, dy] of [
          [-27, -2],
          [27, 3],
        ])
          (stuff('stool', cx + dx - 6, cy + dy - 4, cx + dx + 6, cy + dy + 4, 7),
            cyl(
              cx + dx,
              cy + dy,
              6,
              7,
              (a, z) => sh(wood(tim, a, z), 1),
              (a, y) => wood([140, 88, 52], a, y),
              { gf: '|', gt: 'o' },
            ));
      };
      for (const [x, y] of spots(
        [
          [66, 142],
          [262, 206],
          [74, 232],
        ],
        [
          [180, 238],
          [120, 112],
        ],
        2,
        3,
        32,
      ))
        tab(x, y);
      // barrels
      const barrel = (x, y) =>
        cyl(
          x,
          y,
          9,
          19,
          (a, z) => (z % 8 == 4 || z > 17 ? [124, 120, 122] : wood([146, 88, 46], a * 3, z, x)),
          (a, y2) => sh([112, 66, 38], 0.8 + 0.3 * R(a, y2)),
          { gf: (a, z) => (z % 8 == 4 ? '=' : '('), gt: '@' },
        );
      barrel(28, 84);
      barrel(30, 104);
      barrel(298, 262);
      barrel(312, 250);
      barrel(276, 268);
      for (const [x, y] of spots(
        [
          [94, 184],
          [240, 166],
          [150, 238],
        ],
        [
          [120, 120],
          [206, 222],
          [44, 188],
          [296, 176],
          [170, 116],
        ],
        2,
        3,
      ))
        brazier(x, y);
      if (game.mix)
        for (const [x, y] of spots(
          [],
          [
            [112, 152],
            [204, 128],
            [132, 212],
            [292, 156],
            [232, 240],
            [52, 196],
            [166, 250],
          ],
          1,
          2,
        ))
          keg(x, y);
      sides(
        (x, y) => wood(tim, y, x),
        (x, z) => brick(st, x, z),
        { gt: '#', gf: '#' },
      );
      south(
        (x, y) => wood(tim, x, y),
        (x, z) => sh(tim, 0.7),
        { gt: '=', gf: '=' },
      );
      for (const [x, y, z, q, a] of game.mix
        ? shuf([
            [122, 206, 38, 150, 2.5],
            [214, 152, 40, 140, 2],
            [210, 256, 36, 165, 3],
            [84, 112, 38, 145, 2],
            [158, 150, 40, 150, 2],
            [272, 142, 38, 145, 2.5],
            [112, 254, 36, 155, 3],
          ]).slice(0, 3)
        : [
            [122, 206, 38, 150, 2.5],
            [214, 152, 40, 140, 2],
            [210, 256, 36, 165, 3],
          ])
        lit(x, y, z, LAN, q, a == 2 ? 1.1 : 1.3, 'swing', { amp: a });
      candle(30, 104, 19, 5);
    },
  },
  {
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
          r <
          132 + 22 * N(Math.cos(a) * 2.6 + 9, Math.sin(a) * 2.6 + 9, 4) * 1.3 - 8 + 4 * N(x * 0.2, y * 0.2)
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
              k == 0
                ? '..V..'
                : k < 3
                  ? '.VVv.'
                  : k == h - 1
                    ? '.Vvp.'
                    : (k + i) % 5 == 4
                      ? 'VVvpp'
                      : 'VVvvp',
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
  },
  {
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
  },
  {
    name: 'The Broken Span',
    w: 480,
    h: 320,
    start: [104, 196],
    amb: [0.085, 0.105, 0.19],
    moon: [1.1, 1.5, 2.5],
    md: [0.6, 2.6],
    fog: [0.05, 0.07, 0.1],
    fight: [
      [5, 11],
      [14, 9],
    ],
    crew: {
      us: [
        [9, 10],
        [8, 13],
      ],
      them: [
        ['bandit', 14, 9],
        ['caller', 18, 8],
      ],
    },
    rope: [208, 224, 304, 256],
    pools: [
      [330, 150, 17],
      [296, 208, 12],
      [432, 176, 21],
      [424, 118, 13],
      [352, 216, 17],
      [250, 164, 12],
      [380, 248, 13],
    ],
    out: (x, y) => x > 207 || y < 48,
    fuel: (x, y) =>
      x > 18 && x < 196 && y > 156 && y < 181 ? 0.95 : x > 150 && x < 196 && y > 222 && y < 250 ? 0.6 : 0,
    make() {
      const MAP = [
        '',
        '',
        '',
        '',
        '#............      ,,,,,,,,',
        '#............    ,,,,,,,,,,,',
        '#............    ,,,,,,,,,,,,',
        '#............    ,,,,,,,,,,,,',
        '#............,.,,,,,,,,,,,,,,',
        '#............,,,,,,,,,,,,,,,,',
        '#............,,,,,,,,,,,,,,,,',
        '#............,,.,,,,,,,,,,,,',
        '#............    ,,,,,,,,,,,,',
        '#............     ,,,,,,,,,,',
        '#............rrrrrr,,,,,,,,,',
        '#............rrrrrr,,,,,,,,,',
        '#...........      ,,,,,,,,',
        '#.........         ,,,,,',
      ].map(v => v.padEnd(30));
      const tile = (x, y) => (MAP[y >> 4] || '')[x >> 4] || ' ';
      const jag = (x, y, k) => (N(x * 0.17, y * 0.17, k) - 0.5) * 6.5;
      const land = (x, y) => {
        if (x < 14) return y < 272;
        if (x < 208 && y < 72) return true;
        const t = tile(x, y);
        if (t == 'r') return false;
        const u = tile(clamp(x + jag(x, y, 3), 0, 479) | 0, clamp(y + jag(x, y, 5), 0, 319) | 0);
        return (
          (u != ' ' && u != 'r') ||
          (t != ' ' && t != 'r' && x % 16 > 3 && x % 16 < 13 && y % 16 > 3 && y % 16 < 13)
        );
      };
      const st = [124, 120, 130];
      const wetS = [84, 96, 116];
      const rk = [92, 88, 104];
      floor(0, 0, W, H, () => ({ c: [0, 0, 0], g: ' ', gl: 3 }));
      // cliff faces fall away into the cloud
      for (let x = 0; x < W; x++) {
        let e = -99;
        for (let y = WB; y < H; y++) {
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
                rk,
                (1 - d / 52) *
                  (0.45 + 0.6 * N(x * 0.16, y * 0.05, 2) + 0.2 * N(x * 0.5, y * 0.3, 4)) *
                  (d < 3 ? 1.35 : 1),
              ),
              0,
              clamp((N(x * 0.16 + 0.2, y * 0.05, 2) - N(x * 0.16, y * 0.05, 2)) * 4, -0.7, 0.7),
              0.85,
              R((x / 6) | 0, (y / 8) | 0) < 0.5 ? '#' : '%',
              4,
            );
        }
      }
      floor(0, WB, W, H, (x, y) => {
        if (!land(x, y)) return;
        const o = x > 207;
        const sz = o ? 20 : 18;
        const rr = Math.floor(y / sz);
        const q = x + ((rr & 1) * sz) / 2 + R(rr, 4) * 5;
        const b = Math.floor(q / sz);
        const u = q - b * sz;
        const v = y - rr * sz;
        const rough = x > 300;
        const ck = Math.abs(N(x * 0.08, y * 0.08, 6) - 0.5) < 0.014;
        if (x > 18 && x < 196 && y > 156 && y < 181) {
          const e = y < 159 || y > 177;
          const m = Math.abs(((x + 4) % 26) - 13) + Math.abs(y - 168.5);
          return {
            c: sh(
              e ? [198, 150, 76] : m < 6 ? [214, 164, 90] : [112, 28, 52],
              (0.7 + 0.3 * R(x, y)) * (N(x * 0.09, y * 0.09, 9) < 0.27 ? 0.5 : 1),
            ),
            g: e ? '=' : m < 6 ? '+' : ':',
          };
        }
        if (rough) {
          const n = N(x * 0.06, y * 0.06, 1);
          const m = N(x * 0.2, y * 0.2, 2);
          const gr = N(x * 0.05 + 7, y * 0.06, 8) > 0.63;
          return {
            c: sh(gr ? [58, 84, 82] : [86, 90, 108], 0.6 + 0.42 * n + 0.25 * m),
            nx: (m - N(x * 0.2 + 0.2, y * 0.2, 2)) * 2.6,
            ny: (m - N(x * 0.2, y * 0.2 + 0.2, 2)) * 2.6,
            g: gr
              ? R((x / 6) | 0, (y / 8) | 0) < 0.5
                ? '"'
                : ','
              : R((x / 6) | 0, (y / 8) | 0, 2) < 0.7
                ? '.'
                : '`',
            gl: 52,
            f: gr ? 1 : 0,
          };
        }
        return {
          c:
            u < 1 || v < 1 || ck
              ? sh(o ? wetS : st, 0.36)
              : sh(o ? wetS : st, 0.62 + 0.34 * R(b, rr, 3) + 0.12 * R(x, y)),
          nx: u < 2 ? -0.35 : u > sz - 2 ? 0.35 : 0,
          ny: v < 2 ? -0.35 : 0,
          g: u < 4 ? '·' : R(b, rr) < 0.35 ? ',' : '.',
          gl: o ? 84 : 22,
        };
      });
      // rope bridge
      const wd = [128, 84, 50];
      for (let x = 208; x < 304; x++) {
        const sag = (Math.sin(((x - 208) / 96) * 3.14) * 5) | 0;
        for (let y = 226; y < 254; y++) {
          const p = (x - 208) % 7;
          if (p > 5) continue;
          P(
            x,
            y + (sag >> 1) - 1,
            sh(wd, (p == 0 ? 1.25 : 0.8) + 0.25 * R(((x - 208) / 7) | 0, y >> 3)),
            0,
            0,
            p == 0 ? -0.3 : 0,
            'H',
            30,
          );
        }
        for (const y of [224, 254]) {
          P(x, y - 9 + sag, [150, 122, 82], 8, 0, 0.7, '-');
          P(x, y - 8 + sag, [96, 74, 48], 7, 0, 0.7, '-');
          if ((x - 208) % 14 == 0)
            for (let z = 0; z < 8; z++) P(x, y - z + (sag >> 1), [110, 86, 56], z, 0, 0.7, '|');
        }
      }
      // gatehouse wall, windows, banners
      box(
        0,
        WB - 12,
        208,
        12,
        WH,
        (x, z) => brick(st, x, z, 18, 9),
        (x, y) => sh(st, 0.55 + 0.25 * R(x, y)),
        { gf: '#', gt: '▒' },
      );
      for (const wx0 of [24, 84, 160]) {
        const cx = wx0 + 11.5;
        wall(
          wx0 - 3,
          10,
          wx0 + 27,
          47,
          (x, z) => {
            const u = (x - cx) / 12;
            const v = z > 32 ? (z - 32) / 12 : 0;
            const U = (x - cx) / 15;
            const V = z > 32 ? (z - 32) / 15 : 0;
            if (U * U + V * V > 1) return;
            if (u * u + v * v > 1 || z < 13) return sh([158, 156, 166], 0.9 + 0.2 * R(x, z));
            if (Math.abs(x - cx) < 1 || (z - 13) % 9 == 0) return LEAD;
            return [...(R((x - wx0) >> 2, z >> 2, wx0) < 0.18 ? [120, 150, 255] : [96, 140, 220]), 200];
          },
          '+',
        );
      }
      for (const bx of [60, 132])
        wall(
          bx,
          8,
          bx + 14,
          42,
          (x, z) => {
            const u = x - bx;
            if (z < 12 && Math.abs(u - 6.5) > z - 6) return;
            return sh(
              u < 1 || u > 12 || z > 40
                ? [206, 160, 82]
                : Math.hypot(u - 6.5, z - 27) < 4
                  ? [214, 170, 90]
                  : [126, 30, 40],
              0.8 + 0.25 * N(u * 0.5, z * 0.1),
            );
          },
          (x, z) => '║|'[1],
        );
      for (const x of [72, 148]) {
        prop(['ss', 'ss', '.s'], pal, x, WB, 20, 'Y');
      }
      lit(56, WB + 3, 30, FIRE, 130, 1.15, 'fire', { sz: 3.4, fh: 13 });
      lit(153, WB + 3, 30, FIRE, 130, 1.15, 'fire', { sz: 3.4, fh: 13 });
      // ruined east wall and inner pillars
      const ruin = (x, y, w, d, h) =>
        box(
          x,
          y,
          w,
          d,
          (a, b) => Math.max(8, h * (0.55 + 0.6 * N(a * 0.13, b * 0.16, x))),
          (a, z) => brick(st, a + (z % 2), z, 12, 7),
          (a, b) => sh(st, 0.7 + 0.35 * R(a, b)),
          { gf: '#', gt: '▒' },
        );
      ruin(194, WB, 13, 64, 46);
      ruin(194, 196, 13, 26, 24);
      box(
        0,
        WB,
        14,
        212,
        (x, y) => (y > 230 ? 26 : WH),
        (x, z) => brick(st, x, z),
        (x, y) => sh(st, 0.5 + 0.2 * R(x, y)),
        { gf: '#', gt: '▒' },
      );
      const pil = (x, y, h) => {
        cyl(
          x,
          y,
          10,
          4,
          () => sh(st, 0.9),
          (a, b) => sh(st, 0.9 + 0.2 * R(a, b)),
          { gf: '#', gt: '.' },
        );
        cyl(
          x,
          y,
          7,
          h,
          (a, z) =>
            sh(
              [150, 146, 158],
              (z > h - 5 ? 1.2 : (a - x + 20) % 4 < 1 ? 0.6 : 0.9) *
                (z % 15 == 0 ? 0.55 : 1) *
                (0.86 + 0.2 * R(a, z)),
            ),
          (a, b) => sh(st, 0.8 + 0.4 * R(a, b)),
          { gf: (a, z) => (z > h - 6 ? '=' : '|'), gt: 'O' },
        );
      };
      pil(152, 120, 42);
      pil(56, 232, 20);
      pil(152, 204, 42);
      for (let i = 0; i < 22; i++) {
        const x = (20 + R(i, 1) * 170) | 0;
        const y = (74 + R(i, 2) * 176) | 0;
        if (game.occ[y * W + x] < 1 && land(x, y))
          prop(R(i, 3) < 0.5 ? ['ss', 'SS'] : ['s'], pal, x, y, 0, '.');
      }
      // bridge parapets, broken in places
      const par = (x, y, w) =>
        box(
          x,
          y,
          w,
          5,
          a => 7 + 4 * R(a >> 3, y),
          (a, z) => brick(wetS, a, z, 11, 5),
          (a, b) => sh(wetS, 1.1 + 0.2 * R(a, b)),
          { gf: '#', gt: '=' },
        );
      par(208, 128, 20);
      par(262, 128, 24);
      par(208, 193, 34);
      par(270, 193, 18);
      const post = (x, y, c) => {
        box(
          x,
          y,
          3,
          3,
          27,
          (a, z) => [70, 66, 78],
          () => [100, 96, 108],
          { gf: '|', gt: 'T' },
        );
        prop(['kkkkkk'], { k: [80, 76, 88] }, x - 3, y + 2, 26, '-');
        lit(x - 6, y + 4, 19, c || LAN, c ? 170 : 140, c ? 2.1 : 1.5, 'lantern', {});
      };
      post(246, 133);
      post(296, 184);
      post(446, 150, [1, 0.16, 0.1]);
      post(322, 96);
      // standing stones, dead tree
      const stone = (x, y, h) =>
        box(
          x,
          y,
          13,
          7,
          (a, b) => h - Math.abs(a - x - 6) * 0.9 + 3 * R(a, 1),
          (a, z) => {
            const q = a - x - 6;
            if (
              h > 20 &&
              z > 6 &&
              z < h - 7 &&
              ((Math.abs(q) < 1 && z % 9 < 7) ||
                (Math.abs(q) == 2 && z % 9 == 3) ||
                (Math.abs(q) == 3 && z % 9 == 5))
            )
              return [90, 255, 225, 190];
            return sh([98, 102, 122], 0.6 + 0.5 * N(a * 0.3, z * 0.12, x));
          },
          (a, b) => sh([120, 124, 144], 0.9 + 0.2 * R(a, b)),
          { gf: '%', gt: '^', slope: 0.2 },
        );
      stone(410, 206, 28);
      stone(322, 246, 22);
      stone(300, 96, 24);
      stone(424, 84, 18);
      for (const [x, y] of [
        [416, 216],
        [328, 256],
        [306, 106],
      ])
        lit(x, y, 13, [0.12, 0.85, 0.78], 112, 1.15, 'steady', { near: 1 });
      cyl(
        438,
        104,
        4,
        34,
        (a, z) => sh([84, 70, 72], 0.6 + 0.5 * N(a * 0.6, z * 0.15)),
        () => [70, 60, 64],
        { gf: '|', gt: 'Y' },
      );
      prop(
        [
          'b......b...b..',
          '.b..b..b..b...',
          '..b..b.b.b..bb',
          '...bb.bb.bbb..',
          '.....bbbb.....',
          '......bb......',
        ],
        { b: [88, 74, 78] },
        438,
        107,
        30,
        'Y',
      );
      // bell frame
      for (const x of [352, 389])
        box(
          x,
          108,
          4,
          4,
          44,
          (a, z) => wood([110, 76, 50], z, a),
          () => [130, 92, 60],
          { gf: '|', gt: 'T' },
        );
      prop(
        [
          'bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb',
          'kkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkk',
        ].map(v => v.slice(4)),
        { b: [136, 96, 62], k: [80, 54, 36] },
        373,
        112,
        42,
        '=',
      );
      box(
        360,
        107,
        26,
        5,
        4,
        (a, z) => brick(st, a, z, 9, 4),
        (a, b) => sh(wetS, 1),
        { gf: '#', gt: '_' },
      );
      game.props.push({
        k: 'bell',
        x: 373,
        y: 111,
        z: 20,
        tap: 18,
        reach: 36,
        verb: 'Ring the bell',
        use(u) {
          return ring(u, this);
        },
      });
      for (const x of [206, 305])
        for (const y of [224, 254])
          box(
            x - 1,
            y - 2,
            4,
            4,
            15,
            (a, z) => wood([120, 82, 52], z, a),
            () => [150, 108, 70],
            { gf: 'I', gt: 'o' },
          );
      for (const x of [207, 305])
        game.props.push({
          k: 'rope',
          x,
          y: 239,
          z: 4,
          tap: 12,
          reach: 30,
          verb: 'Cut the bridge',
          use: () => dropBridge(),
        });
      // fire and oil
      for (const [x, y] of spots(
        [
          [42, 126],
          [176, 146],
          [92, 250],
          [116, 110],
        ],
        [
          [36, 182],
          [88, 198],
          [62, 92],
          [128, 184],
          [176, 92],
          [160, 238],
        ],
        3,
        4,
      ))
        brazier(x, y);
      for (const [x, y] of spots(
        [
          [30, 206],
          [136, 150],
          [120, 228],
          [184, 246],
          [340, 186],
        ],
        [
          [62, 150],
          [98, 136],
          [174, 178],
          [90, 92],
          [290, 152],
          [392, 190],
          [350, 136],
          [416, 152],
          [36, 92],
          [240, 176],
        ],
        4,
        7,
      ))
        keg(x, y);
      const [hx, hy] = game.mix
        ? shuf([
            [100, 168],
            [84, 134],
            [124, 196],
            [66, 192],
          ])[0]
        : [100, 168];
      lit(hx, hy, 42, [1, 0.68, 0.34], 230, 2.3, 'swing', { amp: 4, big: 1 });
    },
  },
];
