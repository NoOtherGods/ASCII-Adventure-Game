// The Broken Span

import {
  FIRE,
  H,
  LAN,
  LEAD,
  P,
  W,
  WB,
  WH,
  box,
  brick,
  cyl,
  floor,
  lit,
  pal,
  prop,
  wall,
  wood,
} from '../art/paint.js';
import { game } from '../core/game.js';
import { N, R, clamp, sh, shuf } from '../core/util.js';
import { brazier, keg, spots } from './kit.js';
import { rooms } from './list.js';
import { dropBridge, ring } from '../world/things.js';

rooms.push({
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
  // Named boxes of squares: left, top, right, bottom
  zones: {
    hall: [1, 6, 6, 16],
    door: [8, 6, 12, 13],
    span: [13, 9, 16, 11],
    east: [17, 6, 27, 12],
    far: [19, 13, 27, 16],
    rope: [14, 14, 17, 15],
  },
  // How a fight here can start. diff: how many points of enemies more or less than usual
  openings: [
    { t: 'They hold the bridge.', us: ['hall'], them: ['span', 'east'] },
    { t: 'They came in behind you.', us: ['east'], them: ['door', 'hall'] },
    { t: 'They’re on both sides of you.', us: ['span'], them: ['hall', 'east'], diff: -1 },
    { t: 'You’re halfway over the rope bridge.', us: ['rope'], them: ['door', 'far'], diff: -1, edge: 1 },
    { t: 'They haven’t noticed you yet.', us: ['hall'], them: ['east'], doze: 1, diff: 2 },
    { t: 'They haven’t noticed you yet.', us: ['far'], them: ['door', 'span'], doze: 1, diff: 2 },
    { t: 'You and Rook got split up.', us: ['hall'], mate: ['far'], them: ['door', 'east'], duo: 1 },
    { t: 'They’re waiting out in the ruins.', us: ['door'], them: ['far', 'east'] },
  ],
});
