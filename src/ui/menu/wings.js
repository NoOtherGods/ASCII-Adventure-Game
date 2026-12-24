// The parts of the inn on the front page that stick out: theater, forge, bridge and the crag with a face

import { N, R, clamp } from '../../core/util.js';
import { Brush } from './brush.js';
import { House } from './house.js';

export const Wings = (() => {
  const { STONE, W, lv, mix3, one, lamp, part, beam, stroke, disc } = Brush;
  const { WARM, RED, stone, planks, vb, slope, finial, pane, lantern, guy, chimney } = House;
  const PARTY = [
    [1, 0.62, 0.2],
    [1, 0.28, 0.2],
    [0.35, 0.8, 1],
    [0.5, 1, 0.45],
    [1, 0.45, 0.85],
  ];
  const FLAGS = [
    [206, 64, 56],
    [232, 178, 76],
    [70, 140, 150],
    [150, 90, 160],
  ];
  const MOSSY = [
    [84, 116, 104],
    [74, 104, 110],
    [98, 122, 96],
    [80, 98, 118],
  ];
  const wave = (i, n, k = 1) => Math.sin((i / n) * 6.2832 * k);
  // --- the theater ---
  function theater() {
    const gold = [230, 176, 82];
    stone(
      64,
      150,
      0,
      82,
      2,
      241,
      [
        [126, 52, 62],
        [138, 58, 62],
        [116, 48, 68],
      ],
      7,
      2,
      12,
      6,
    );
    for (const x of [64, 82, 122, 140])
      for (let Y = 0; Y < 78; Y++)
        for (let u = 0; u < 9; u++) {
          const cap = Y < 6 || Y > 70;
          W(
            x + u,
            Y,
            lv(
              [204, 178, 156],
              cap
                ? Y == 5 || Y == 77
                  ? 4.6
                  : Y == 71 || Y == 0
                    ? 1.4
                    : 3.2
                : [3.8, 4.4, 2, 3.8, 3, 1.8, 3, 2, 1.2][u],
            ),
            5,
            (u - 4) * 0.2,
            cap && Y % 6 == 5 ? 0.7 : 0,
          );
        }
    pane(92, 6, 28, 42, 3, 'stage', { arch: 1, bx: 1, by: 0, wood: gold, f: 3, sill: 0, glow: 2.6 });
    for (let s = 0; s < 3; s++)
      for (let x = 84 - s * 4; x < 130 + s * 4; x++)
        for (let v = 0; v < 4; v++)
          W(
            x,
            3 - s * 4 + v,
            lv([170, 44, 52], x < 88 - s * 4 || x > 125 + s * 4 ? 2 : v == 3 ? 4.4 : 2.6),
            7 + s * 2,
            0,
            v == 3 ? 0.9 : 0,
          );
    // the board: tonight's play
    for (let Y = 52; Y < 72; Y++)
      for (let x = 74; x < 140; x++) {
        const m = Math.min(x - 74, 139 - x, Y - 52, 71 - Y);
        W(x, Y, m < 4 ? lv(gold, m == 0 ? 1.4 : m == 3 ? 2 : 3) : [48, 24, 44], 9, 0, 0);
      }
    const FONT = {
      T: 'xxx/.x./.x./.x./.x.',
      O: 'xxx/x.x/x.x/x.x/xxx',
      N: 'x..x/xx.x/xxxx/x.xx/x..x',
      I: 'x/x/x/x/x',
      G: 'xxx/x../x.x/x.x/xxx',
      H: 'x.x/x.x/xxx/x.x/x.x',
    };
    let at = 81;
    for (const c of 'TONIGHT') {
      const g = FONT[c].split('/');
      g.forEach((r, j) =>
        [...r].forEach((q, i) => {
          if (q == 'x')
            for (const a of [0, 1])
              for (const b of [0, 1]) W(at + i * 2 + a, 66 - j * 2 + b, [255, 214, 120], 9, 0, 0, 33);
        }),
      );
      at += g[0].length * 2 + 2;
    }
    lamp(107, 58, 20, WARM, 60, 1.5);
    part(72, 50, 70, 24, 3, 5, i => {
      let k = 0;
      const bulb = (x, Y) => {
        const h = k++ % 3 == i;
        for (const [a, b] of [
          [0, 0],
          [1, 0],
          [0, 1],
          [1, 1],
        ])
          W(x + a, Y + b, h ? [255, 250, 214] : [214, 104, 40], 10, 0, 0, 33);
      };
      for (let x = 75; x < 139; x += 5) bulb(x, 70);
      for (let Y = 65; Y > 53; Y -= 5) bulb(138, Y);
      for (let x = 138; x > 74; x -= 5) bulb(x, 52);
      for (let Y = 55; Y < 69; Y += 5) bulb(74, Y);
    });
    for (let x = 60; x < 154; x++)
      for (let v = 0; v < 6; v++)
        W(
          x,
          77 + v,
          lv(gold, v == 5 ? 4.8 : v == 0 ? 1.2 : v == 2 && x % 6 < 3 ? 1.6 : 3),
          7,
          0,
          v == 5 ? 0.9 : 0,
        );
    // the dome, green with age
    for (let v = 0; v < 48; v++) {
      const f = v / 48;
      const w = 44 * Math.pow(Math.max(0, 1 - Math.pow(f, 2.1)), 0.62) * (1 + 0.07 * Math.sin(f * 6));
      for (let u = Math.ceil(-w); u <= w; u++) {
        const n = u / (w + 0.01);
        const a = (Math.asin(clamp(n, -1, 1)) / 3.1416 + 0.5) * 8;
        const rib = a % 1 < 0.13 || a % 1 > 0.93;
        const lap = v % 8;
        const l =
          3.5 -
          Math.abs(n - 0.25) * 1.9 +
          (lap == 7 ? 0.8 : lap == 0 ? -1 : 0) +
          (N(a * 3, v * 0.2, 243) > 0.66 ? 0.6 : 0);
        W(
          107 + u,
          83 + v,
          rib ? lv(gold, l) : lv(N(a * 2, v * 0.1, 244) > 0.62 ? [126, 128, 92] : [82, 152, 134], l),
          5 + Math.sqrt(1 - n * n) * 2,
          n * 0.8,
          0.3 + f * 0.6,
        );
      }
    }
    finial(107, 129, 8, gold, 14);
    for (const [x, m] of [
      [84, 1],
      [117, -1],
    ])
      disc(x + 6, 93, 8, (a, b, u, v, d) => {
        const eye =
          Math.abs(Math.abs(u) - 3) < 1.4 && Math.abs(v - 2 - (m > 0 ? 0 : -Math.abs(u) * 0.2)) < 1.2;
        const mouth = Math.abs(v + 3 - m * (u * u) * 0.12 + (m > 0 ? 0 : 1.4)) < 1.1 && Math.abs(u) < 5;
        W(
          a,
          b,
          eye || mouth
            ? [44, 22, 30]
            : lv(m > 0 ? [240, 214, 160] : [180, 190, 220], d > 6.8 ? 1.6 : v > 3 ? 4.6 : 3.2),
          10,
          u / 9,
          v / 9,
        );
      });
    for (const [x, s] of [
      [66, 0],
      [140, 2],
    ])
      part(x - 3, 22, 16, 48, 6, 7, i => {
        for (let v = 0; v < 44; v++) {
          const o = Math.round(wave(i + s - v * 0.16, 6) * (v / 44) * 2.4);
          if (v > 38 && Math.abs(((v - 38) * 1.4) | 0) > 99) continue;
          for (let u = 0; u < 9; u++) {
            if (v > 37 && Math.abs(u - 4) < v - 38) continue;
            const l = 3 + wave(i + s - v * 0.16 + u * 0.1, 6) * 0.9;
            W(
              x + u + o,
              68 - v,
              v == 0 || u == 0 || u == 8
                ? lv(gold, 3.4)
                : Math.abs(u - 4) + Math.abs(v - 18) < 4
                  ? lv(gold, 4)
                  : lv([190, 38, 46], l),
              11,
              0,
              0.1,
            );
          }
        }
      });
  }

  // --- the forge and its wheel ---
  function forge() {
    const soot = [
      [92, 70, 78],
      [104, 76, 76],
      [82, 68, 84],
      [112, 78, 72],
    ];
    const rust = [
      [156, 88, 62],
      [138, 80, 66],
      [170, 104, 66],
      [126, 84, 78],
    ];
    chimney(162, 15, 60, 120, -2, 251, soot, 1);
    chimney(188, 17, 60, 132, -3, 252, soot, 2);
    for (const [x, Y] of [
      [166, 92],
      [193, 104],
    ]) {
      for (let v = 0; v < 8; v++)
        for (let u = 0; u < 6; u++)
          W(x + u, Y + v, v == 4 || u == 3 ? [50, 26, 28] : [255, 128, 42], -1, 0, 0, 33);
      lamp(x + 3, Y + 4, 6, RED, 26, 1);
    }
    stone(151, 218, 0, 54, 1, 253, soot, 5, 3, 9, 6);
    for (let Y = 0; Y < 40; Y++)
      for (let x = -24; x <= 24; x++) {
        const v = Math.max(0, Y - 18);
        const d = v ? Math.hypot(x, v * 1.1) : Math.abs(x);
        if (d > 24) continue;
        if (d > 19) {
          const q = v ? (Math.atan2(v, x) / 3.1416) * 11 : Y / 6 + 20;
          W(
            184 + x,
            Y,
            q % 1 < 0.16 ? [34, 26, 32] : lv(one(STONE, Math.floor(q), x < 0 ? 5 : 6, 9), d > 23 ? 4 : 2.8),
            3,
            x / 30,
            0.2,
          );
        } else {
          const e = Math.hypot((x - 9) / 9, (Y - 12) / 11);
          W(
            184 + x,
            Y,
            e < 1
              ? mix3([255, 244, 176], [255, 104, 30], Math.floor(e * 4) / 3)
              : Y < 4
                ? [70, 34, 28]
                : mix3([150, 50, 26], [54, 24, 30], clamp((Y - 8) / 26, 0, 1)),
            0,
            0,
            0,
            e < 1 ? 20 : 33,
          );
        }
      }
    lamp(186, 14, 18, [1, 0.42, 0.12], 96, 2);
    for (let Y = 4; Y < 14; Y++)
      for (let u = -7; u <= 7; u++)
        if (Y > 10 ? u > -8 : Math.abs(u) < (Y < 6 ? 5 : 2))
          W(185 + u, Y - 3, lv([84, 84, 102], Y == 13 ? 4.8 : 2), 4, 0, Y == 13 ? 0.9 : 0);
    part(158, -2, 40, 44, 8, 9, i => {
      const up = [0, 1, 2, 3, 4, 4, 1, 0][i] / 4;
      const h = guy(172, 10, 4, {
        top: [78, 66, 92],
        leg: [84, 62, 58],
        hair: [60, 44, 48],
        skin: [206, 140, 100],
        fL: [-3, -10],
        fR: [3, -10],
        hL: [7, 2],
        hR: up > 0.5 ? [6, 18, 10, 10] : up > 0.1 ? [13, 12, 9, 8] : [13, 3, 8, 4],
        lean: up > 0.5 ? -1 : 1,
      });
      const [x, Y] = h.R;
      stroke(
        [
          [x, Y],
          [x + (up > 0.5 ? -5 : 5), Y + (up > 0.5 ? 5 : 1)],
        ],
        2,
        [150, 100, 60],
        5,
      );
      disc(x + (up > 0.5 ? -6 : 6), Y + (up > 0.5 ? 6 : 1), 3, (a, b, u, v) =>
        W(a, b, lv([130, 134, 156], v > 0 ? 4.4 : 2), 5),
      );
      if (i == 0 || i == 7)
        for (let k = 0; k < 9; k++)
          W(185 + (R(k, i, 254) - 0.5) * 22, 12 + R(k, i, 255) * 14, [255, 230, 130], 6, 0, 0, 33);
    });
    slope(146, 224, 54, 30, 4, 0.16, 0.16, 2, 256, rust, 12, 8, 2);
    // the wheel
    part(204, -8, 64, 66, 12, 8, i => {
      const a0 = (i / 12) * (6.2832 / 12) * -1;
      const c = [146, 98, 64];
      for (let v = -30; v <= 30; v++)
        for (let u = -30; u <= 30; u++) {
          const d = Math.hypot(u, v);
          if (d > 30.5) continue;
          const a = Math.atan2(v, u) - a0;
          const s6 = (((a / 6.2832) * 6 + 12) % 1) - 0.5;
          const s12 = (((a / 6.2832) * 12 + 24) % 1) - 0.5;
          const sp = Math.abs(s6) * d * 1.047 < 1.7;
          const pad = d > 23 && Math.abs(s12) * d * 0.52 < 1.5;
          const rim = (d > 24.5 && d < 27.6) || (d > 17 && d < 19);
          if (!(sp && d < 25) && !pad && !rim && d > 4) continue;
          const l =
            d < 4
              ? d < 1.6
                ? 1
                : 4
              : pad
                ? 3.6
                : rim
                  ? (v > 0 ? 3.8 : 2) + (Math.abs(s12) > 0.46 ? -1 : 0)
                  : s6 > 0
                    ? 3.4
                    : 2.2;
          W(236 + u, 24 + v, lv(v < -12 ? [104, 88, 80] : c, l), pad ? 6 : 5, u / 34, v / 34);
          if (pad && v < -10 && d > 28) W(236 + u, 23 + v, [170, 210, 236], 6, 0, 0.6);
        }
    });
    for (let x = 212; x < 236; x++)
      for (let v = 0; v < 4; v++) W(x, 22 + v, beam(x, v, 4, 9), 4, 0, v ? 0 : 0.7);
  }

  // --- the bridge nobody finished ---
  function span() {
    const Y0 = x => 148 - Math.sin(clamp((x - 58) / 190, 0, 1) * 3.1416) * 11;
    const rope = [176, 140, 98];
    for (let x = 58; x < 248; x++) {
      const y = Math.round(Y0(x));
      const gone = x > 140 && x < 172;
      if (!gone || (x % 9 == 0 && x < 150)) {
        const i = Math.floor((x - 58) / 6);
        const u = (x - 58) % 6;
        const t = Math.round((R(i, 1, 261) - 0.5) * 2.4);
        if (u)
          for (let v = 0; v < 4; v++)
            W(
              x,
              y + t - v,
              lv([158, 106, 70], v == 0 ? 4.6 : v == 3 ? 1 : u == 1 ? 3.6 : 2.6),
              4,
              0,
              v == 0 ? 0.8 : 0,
            );
      }
      const dip = gone ? Math.sin(((x - 140) / 32) * 3.14) * 7 : 0;
      for (const h of [16, 9])
        for (let k = 0; k < (h > 10 ? 2 : 1); k++)
          W(x, y + h - k - Math.round(dip * (h > 10 ? 1 : 0.4)), lv(rope, k ? 1.8 : 3.8), 5);
      if ((x - 58) % 14 == 0 && !gone) for (let v = 0; v < 15; v++) W(x, y + v, lv(rope, 2.6), 5);
    }
    for (const x of [140, 172])
      stroke(
        [
          [x, Y0(x)],
          [x + (x < 150 ? 5 : -4), Y0(x) - 12],
        ],
        2,
        [150, 100, 66],
        4,
      );
    for (const x of [58, 246]) {
      vb(x - 2, 136, 172, 5, 6, 262, [140, 92, 64]);
      lantern(x + (x < 99 ? 6 : -6), 156, 7, PARTY[0], 3, 1.6, 40);
    }
    // somebody missed the gap by a hand
    part(126, 100, 38, 44, 8, 8, i => {
      const s = wave(i, 8);
      guy(145, 118, 5, {
        top: [84, 126, 88],
        leg: [96, 74, 60],
        hair: [214, 176, 90],
        back: 1,
        hL: [-4, 21, -5, 14],
        hR: [1, 21, 5, 15],
        fL: [-3 - s * 4, -9 + Math.max(0, s) * 2, -4, -4],
        fR: [3 - s * 4, -9 + Math.max(0, -s) * 2, 4 - s, -4],
        lean: s * 0.7,
      });
    });
  }

  // --- the crag, with a face in it that never stops being sick ---
  function crag() {
    const top = x => {
      const P = [
        [206, 0],
        [222, 74],
        [236, 132],
        [250, 150],
        [262, 152],
        [300, 166],
        [330, 178],
        [372, 214],
        [430, 226],
        [500, 262],
        [570, 250],
      ];
      let i = 0;
      while (i < P.length - 2 && P[i + 1][0] < x) i++;
      const [a, b] = [P[i], P[i + 1]];
      return (
        a[1] +
        ((b[1] - a[1]) * (x - a[0])) / (b[0] - a[0]) +
        (N(x * 0.12, 3, 121) - 0.5) * 14 * (x > 262 || x < 246 ? 1 : 0.1)
      );
    };
    // slabs lying on slabs, none of them quite level
    for (let x = 206; x < 560; x++) {
      const t = top(x);
      for (let Y = 0; Y < t; Y++) {
        const wx = x + (N(x * 0.045, Y * 0.05, 141) - 0.5) * 16;
        const wY = Y + (N(x * 0.022 + 9, Y * 0.03, 142) - 0.5) * 20 - x * 0.16 + 140;
        const r = Math.floor(wY / 16);
        const fy = wY / 16 - r;
        const w = 20 + R(r, 2, 143) * 30;
        const q = (wx + R(r, 1, 143) * 60) / w;
        const c = Math.floor(q);
        const fx = (q - c) * w;
        const k = R(r, c, 144);
        const cut = fx > w * (0.35 + k * 0.4) + (fy - 0.5) * 9;
        let l = 2.1 + k * 0.8 - (cut ? 0.75 : 0);
        if (fy > 0.86) l += cut ? 0.8 : 1.5;
        else if (fy < 0.13) l -= 1.3;
        if (fx < 1.4) l = Math.min(l, 1.1);
        else if (fx < 3) l += 0.7;
        const n = N(x * 0.17, Y * 0.2, 145);
        if (n > 0.76) l += 0.4;
        const g = t - Y;
        const moss = fy > 0.7 && N(x * 0.05, Y * 0.05, 146) > 0.56 + (1 - fy) * 0.5;
        const turf = g < 4 + R(x >> 1, 1, 125) * 5;
        W(
          x,
          Y,
          turf || moss
            ? lv([72, 124, 76], g < 2 || fy > 0.9 ? 4.2 : 2.6)
            : lv(
                one(
                  [
                    [112, 108, 134],
                    [126, 112, 126],
                    [100, 110, 138],
                  ],
                  r,
                  c,
                  126,
                ),
                l,
              ),
          -12,
          cut ? 0.5 : -0.25,
          turf ? 0.8 : fy > 0.86 ? 0.75 : fy < 0.13 ? -0.4 : 0.1,
        );
      }
    }
    const rock = [118, 110, 132];
    // brow, nose, cheeks
    for (const [x0, Y0, x1, Y1, w] of [
      [254, 126, 276, 120, 9],
      [310, 128, 290, 120, 9],
      [281, 116, 277, 98, 8],
      [287, 116, 291, 98, 8],
      [258, 96, 254, 74, 8],
      [309, 96, 313, 74, 8],
    ])
      stroke(
        [
          [x0, Y0],
          [x1, Y1],
        ],
        w,
        rock,
        -9,
      );
    for (const x of [267, 299]) {
      disc(x, 109, 8, (a, b, u, v, d) =>
        W(
          a,
          b,
          d < 2.6 ? [255, 214, 120] : d < 4.4 ? [236, 92, 40] : [22, 16, 28],
          -11,
          0,
          0,
          d < 4.4 ? 33 : 10,
        ),
      );
      lamp(x, 109, -4, RED, 30, 1.6);
    }
    for (let Y = 62; Y < 96; Y++)
      for (let x = 260; x < 308; x++) {
        const u = (x - 284) / 23;
        const lip = 62 + u * u * 9;
        const up = 94 - u * u * 12;
        if (Y < lip || Y > up) continue;
        const f = Math.abs(((x - 260) % 9) - 4);
        const tooth = up - Y < 9 - f * 2 || (Y - lip < 7 - f * 1.8 && Math.abs(u) > 0.5);
        W(
          x,
          Y,
          tooth
            ? lv([222, 214, 196], f < 2 ? 3.6 : 2.4)
            : mix3([120, 34, 30], [30, 14, 24], clamp((Y - lip) / 16, 0, 1)),
          -11,
          0,
          0,
        );
      }
    for (let Y = 0; Y < 74; Y++) {
      const w = 9 + (74 - Y) * 0.05;
      const o = Y > 66 ? 0 : 0;
      for (let x = -w; x <= w; x++) W(284 + x + o, Y, [120, 170, 210], -8, x / w, 0.2, 41);
    }
    for (let i = 0; i < 26; i++) {
      const x = 268 + R(i, 1, 127) * 32;
      disc(x, 1 + R(i, 2, 127) * 7, 2 + R(i, 3, 127) * 2.6, (a, b, u, v) =>
        W(a, b, lv([190, 216, 236], v > 0 ? 4 : 2.6), -7, 0, 0.6),
      );
    }
    // things growing on ledges, some of them shining
    for (const [x, Y, w] of [
      [324, 60, 26],
      [226, 66, 16],
      [350, 110, 40],
      [246, 34, 14],
      [330, 24, 22],
      [400, 70, 50],
      [440, 150, 44],
    ]) {
      for (let u = -w / 2; u < w / 2; u++) {
        const d = 3 - Math.abs(u / w) * 4;
        for (let v = 0; v < 4 + d; v++)
          W(
            x + u,
            Y - v,
            v < 2 ? lv([80, 134, 78], v ? 3 : 4.4) : lv([120, 112, 134], v > 3 + d - 1 ? 0.8 : 2),
            -9,
            0,
            v < 2 ? 0.9 : -0.3,
          );
        if (R(u, x, 147) < 0.3)
          for (let v = 0; v < 6 + R(u, x, 148) * 14; v++)
            W(
              x + u + Math.round(Math.sin(v * 0.4)),
              Y - 3 - v,
              lv([60, 116, 74], v & 2 ? 3.4 : 2),
              -8.5,
              0,
              0.2,
              62,
            );
      }
      for (let k = 0; k < w / 9; k++) {
        const a = x - w / 2 + 4 + k * 8 + R(k, x, 149) * 4;
        const h = 3 + ((R(k, x, 150) * 5) | 0);
        for (let v = 0; v < h; v++) W(a, Y + v, [190, 220, 226], -8);
        for (let u = -3; u <= 3; u++)
          for (let v = 0; v < 3 - (Math.abs(u) >> 1); v++)
            W(a + u, Y + h + v, v ? [150, 255, 236] : [44, 170, 176], -8, 0, 0, 33);
        lamp(a, Y + h, -2, [0.2, 0.9, 0.95], 26, 1);
      }
    }
    // a goat. There's always a goat
    {
      const [x, Y] = [262, Math.round(top(262))];
      const c = [226, 220, 214];
      for (const u of [-6, -3, 4, 7])
        for (let v = -1; v < 6; v++) W(x + u, Y + v, lv(c, v < 1 ? 0.8 : u & 1 ? 2 : 3.2), -7);
      for (let v = 0; v < 8; v++)
        for (let u = -8 + (v > 6 ? 1 : 0); u <= 8; u++)
          W(x + u, Y + 6 + v, lv(c, v == 7 ? 4.6 : v < 2 ? 1.8 : 3.2), -7, 0, v == 7 ? 0.8 : 0);
      for (let v = 0; v < 6; v++)
        for (let u = 0; u < 6 - (v == 5 ? 2 : 0); u++)
          W(
            x - 13 + u,
            Y + 12 + v,
            u == 2 && v == 3 ? [30, 20, 30] : lv(c, v == 5 ? 4.4 : u < 2 ? 2.6 : 3.4),
            -6.5,
          );
      for (let v = 0; v < 4; v++) W(x - 12 + (v > 1 ? 1 : 0), Y + 11 - v, lv(c, 2.4), -6.5);
      for (let v = 0; v < 6; v++)
        (W(x - 9 + (v >> 1), Y + 18 + v, lv([150, 120, 90], 3.6), -6.5),
          W(x - 7 + (v * 2) / 3, Y + 17 + v, lv([150, 120, 90], 2.4), -6.5));
      for (let v = 0; v < 3; v++) W(x + 9, Y + 12 + v, lv(c, 4), -7);
    }
    // a hut nobody should have built there
    const h = Math.round(top(326)) - 6;
    for (let Y = 2; Y < h + 4; Y++)
      for (let u = 0; u < 11; u++)
        if (u < 2 || u > 8 || Y % 6 < 2)
          W(
            334 + u + Math.round(Math.sin(Y * 0.05) * 2),
            Y,
            lv([164, 116, 74], u == 0 || Y % 6 == 1 ? 4 : 2.4),
            -8,
            0,
            0.2,
          );
    planks(308, 344, h, h + 26, -9, 61, [116, 78, 62], 6);
    pane(320, h + 8, 12, 12, -9, 'warm', { bx: 2, sill: 0 });
    slope(302, 350, h + 26, 22, -7, 0.55, 0.55, 2, 62, MOSSY);
    lantern(304, h + 10, -5, PARTY[0], 6);
    for (const [x, b] of [
      [356, 26],
      [382, 34],
      [420, 30],
      [462, 40],
    ]) {
      const t = Math.round(top(x));
      for (let v = 0; v < b; v++) {
        const w = (b - v) * 0.26 * (1.15 - ((v % 7) / 7) * 0.5) + 0.5;
        for (let u = -w; u <= w; u++)
          W(
            x + u,
            t - 2 + v,
            lv([46, 104, 96], v % 7 < 2 ? 4 : u > w * 0.3 ? 1.6 : 2.6),
            -10,
            u / w,
            0.4,
            60,
          );
      }
    }
  }

  return { theater, forge, span, crag };
})();
