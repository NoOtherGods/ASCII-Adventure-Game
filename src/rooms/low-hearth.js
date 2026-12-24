// The Low Hearth

import {
  CH,
  CW,
  FIRE,
  LAN,
  LEAD,
  WB,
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
import { N, R, sh, shuf } from '../core/util.js';
import { brazier, keg, shell, sides, south, spots } from './kit.js';
import { rooms } from './list.js';
import { stuff } from '../world/marks.js';

rooms.push({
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
      const c = band == 8 ? [206, 152, 74] : band == 6 ? [42, 60, 86] : dia ? [222, 160, 84] : [150, 38, 44];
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
  // Named boxes of squares: left, top, right, bottom
  zones: { n: [5, 6, 12, 8], s: [6, 14, 14, 17], w: [1, 7, 5, 16], e: [15, 9, 19, 15], mid: [7, 9, 12, 12] },
  // How a fight here can start. diff: how many points of enemies more or less than usual
  openings: [
    { t: 'A plain old brawl.', us: ['s'], them: ['n'] },
    { t: 'They came in through the front.', us: ['n'], them: ['s', 'e'] },
    { t: 'They’re on both sides of you.', us: ['mid'], them: ['w', 'e'], diff: -1 },
    { t: 'They haven’t noticed you yet.', us: ['w'], them: ['e'], doze: 1, diff: 2 },
    { t: 'They haven’t noticed you yet.', us: ['e'], them: ['w'], doze: 1, diff: 2 },
    { t: 'You and Rook got split up.', us: ['w'], mate: ['e'], them: ['mid', 'n'], duo: 1 },
    { t: 'Backs against the bar.', us: ['e'], them: ['w', 's'] },
  ],
});
