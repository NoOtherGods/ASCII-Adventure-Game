// The inn on the front page: every room in the game, stacked up and leaning on each other

import { N, R, clamp } from '../../core/util.js';
import { Brush } from './brush.js';
import { Folk } from './folk.js';
import { House } from './house.js';
import { Wings } from './wings.js';

export const Inn = (() => {
  const { STONE, SLATE, OAK, W, lv, mix3, one, lamp, masonry, beam, line1, stroke, disc } = Brush;
  const {
    WARM,
    stone,
    plaster,
    timber,
    hb,
    jetty,
    slope,
    gable,
    finial,
    cone,
    round,
    pane,
    leafW,
    vines,
    lantern,
    bulbs,
    bunting,
  } = House;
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
  const LEAVES = [
    [128, 48, 56],
    [176, 62, 46],
    [216, 110, 46],
    [240, 170, 70],
  ];
  const WINE = [
    [132, 62, 84],
    [148, 70, 78],
    [118, 58, 92],
    [158, 84, 84],
  ];

  // --- a tree that was here first ---
  function tree() {
    const bark = (x, Y, u, w) =>
      lv(
        [104, 74, 62],
        u < -w * 0.5 ? 3.8 : u > w * 0.45 ? 1.2 : N(u * 0.7 + 30, Y * 0.06, 44) > 0.55 ? 3 : 2,
      );
    for (let Y = 140; Y < 226; Y++) {
      const w = 9 + Math.pow((Y - 226) / 86, 2) * 6;
      const c = -38 + Math.sin(Y * 0.045) * 5;
      for (let u = -w; u <= w; u++) W(c + u, Y, bark(c + u, Y, u, w), -10, u / w, 0);
    }
    for (const p of [
      [
        [-38, 206],
        [-62, 226],
        [-92, 236],
      ],
      [
        [-38, 212],
        [-18, 230],
        [4, 244],
      ],
      [
        [-40, 220],
        [-44, 246],
        [-36, 268],
      ],
    ])
      stroke(p, 7, [104, 74, 62], -10);
    const B = [
      [-88, 240, 26],
      [-4, 250, 24],
      [-66, 262, 30],
      [-24, 272, 30],
      [-46, 292, 26],
      [-104, 226, 16],
      [-46, 244, 24],
      [12, 236, 15],
      [-74, 226, 16],
      [-20, 238, 17],
    ];
    B.forEach(([x, Y, r], k) => {
      const n = r * r * 0.42;
      for (let i = 0; i < n; i++) {
        const a = R(i, k, 111) * 6.283;
        const d = Math.sqrt(R(i, k, 112)) * r;
        const u = Math.cos(a) * d;
        const v = Math.sin(a) * d * 0.82;
        const hi = clamp((v / r) * 1.3 + (u / r) * 0.5, -1, 1);
        leafW(
          x + u,
          Y + v,
          -9 + (i / n) * 3,
          LEAVES[clamp(Math.floor(N((x + u) * 0.07 + 40, (Y + v) * 0.09, 113) * 3.4 + hi * 0.9), 0, 3)],
          1.5 + (i / n) * 0.5 + hi * 1.7,
          (R(i, k, 114) * 16) | 0,
        );
      }
    });
    lantern(-90, 208, -3, PARTY[0], 12);
    lantern(-58, 212, -3, PARTY[2], 14);
    lantern(-14, 206, -3, PARTY[1], 18);
    lantern(4, 214, -3, PARTY[0], 10);
  }

  // --- the clock tower: too tall, and it knows it ---
  function clock() {
    stone(12, 54, 122, 168, -3, 201, WINE, 5, 3, 8, 6);
    for (let Y = 124; Y < 168; Y++)
      for (const [a, w] of [
        [11, 6],
        [49, 6],
      ])
        for (let u = 0; u < w; u++)
          W(
            a + u,
            Y,
            lv(
              STONE[1],
              Y % 9 == 0 ? 1 : Y % 9 == 8 ? 4.4 : u == 0 ? 3.8 : u == w - 1 ? 1.8 : 3 - ((Y / 9) & 1) * 0.4,
            ),
            -2,
            u ? 0 : -0.5,
            0,
          );
    pane(20, 138, 12, 18, -3, 'books', { arch: 1, bx: 2 });
    for (let v = 0; v < 8; v++)
      for (let x = 6 + v; x < 60 - v; x++)
        W(x, 169 - v, lv([138, 86, 56], v == 0 ? 4 : (x + v) % 8 == 0 ? 1 : 2.4), -1, 0, -0.5);
    plaster(4, 62, 170, 206, 0, 203, [198, 160, 128]);
    timber(4, 62, 170, 206, 0, 'xx', 204, [128, 72, 52], 5);
    const hot = [255, 232, 168];
    disc(33, 188, 17, (x, Y, u, v, d) => {
      const a = ((Math.atan2(u, v) / 6.2832) * 12 + 12.5) % 1;
      const tick = d > 10 && d < 13 && a > 0.36 && a < 0.64;
      W(
        x,
        Y,
        d > 13.4
          ? lv([214, 160, 74], d > 16 ? 1.4 : v > 4 ? 4.6 : v < -8 ? 2 : 3.2)
          : tick
            ? [110, 52, 30]
            : d < 5
              ? [255, 244, 200]
              : hot,
        d > 13.4 ? 3 : 2,
        d > 13.4 ? u / 20 : 0,
        d > 13.4 ? v / 20 : 0,
        d > 13.4 ? 10 : 33,
      );
    });
    lamp(33, 188, 14, WARM, 60, 1.7);
    const t = cone(33, 39, 206, 66, 1, 15, 205, WINE, 0.34);
    finial(t[0], t[1] - 3, 2);
    for (let i = 0; i < 16; i++) W(t[0] - 7 + i, t[1] + 6, lv([210, 160, 80], i > 11 ? 4.4 : 3), 2, 0, 0.3);
    for (let k = 0; k < 3; k++)
      for (let j = -k; j <= k; j++) W(t[0] + 11 - k, t[1] + 6 + j, lv([210, 160, 80], j > 0 ? 4 : 2.4), 2);
    // a hatch in the hat
    pane(27, 222, 9, 10, 5, 'orb', { arch: 1, bx: 1, by: 0, f: 2, sill: 0 });
  }

  function books() {
    const wall = masonry(140, 150, 211, 6, 4, 10, 8);
    round(-176, 21, 0, 142, 2, (x, Y) => wall(x, Y));
    for (const Y of [44, 92])
      for (let u = -23; u <= 23; u++)
        for (let v = 0; v < 5; v++)
          W(
            -176 + u,
            Y + v - Math.round((1 - (u * u) / 530) * 2),
            lv(STONE[2], v == 4 ? 4.6 : v == 0 ? 1.2 : 3),
            5,
            u / 24,
            v == 4 ? 0.8 : 0,
          );
    pane(-186, 14, 16, 24, 4.5, 'books', { arch: 1 });
    pane(-180, 60, 16, 24, 4.5, 'books', { arch: 1 });
    pane(-186, 106, 16, 24, 4.5, 'books', { arch: 1 });
    // the reading room, hanging over
    for (let v = 0; v < 9; v++)
      for (let u = -21 - v; u <= 21 + v; u++)
        W(-176 + u, 134 + v, lv([138, 86, 56], (u + 60) % 9 < 2 ? 1 : v == 8 ? 4 : 2.5), 5, u / 32, -0.5);
    round(-176, 28, 142, 178, 5, (x, Y) => {
      const u = x % 14;
      const b = u < 4 || Y > 31 || Y < 3;
      const n = N(x * 0.06, Y * 0.08, 212);
      return {
        c: b
          ? beam(u < 4 ? Y : x, u < 4 ? u : (Y + 1) % 5, 5, 7)
          : lv([176, 150, 138], n > 0.6 ? 3.6 : n < 0.4 ? 2.5 : 3.1),
        nx: 0,
        ny: 0,
      };
    });
    pane(-193, 148, 34, 22, 8, 'books', { bx: 4, glow: 2 });
    const t = cone(-176, 37, 178, 62, 6, -11, 213, SLATE, 0.3);
    finial(t[0], t[1] - 3, 8);
    pane(-178, 192, 9, 11, 11, 'warm', { arch: 1, f: 2, bx: 1, by: 0, sill: 0 });
    // a telescope out of the side of it
    stroke(
      [
        [-152, 158],
        [-128, 170],
      ],
      5,
      [204, 156, 78],
      9,
    );
    stroke(
      [
        [-132, 167],
        [-122, 172],
      ],
      7,
      [222, 176, 92],
      9,
    );
    vines(
      520,
      -200,
      -152,
      0,
      132,
      5,
      214,
      (x, Y) =>
        !(x > -190 && x < -160 && ((Y > 8 && Y < 42) || (Y > 54 && Y < 88) || (Y > 100 && Y < 134))) &&
        N(x * 0.06, Y * 0.04, 215) > 0.42 + Y * 0.0016,
    );
  }

  function door() {
    const D = -68;
    for (let Y = 0; Y < 48; Y++)
      for (let x = -22; x <= 22; x++) {
        const v = Math.max(0, Y - 25);
        const d = v ? Math.hypot(x, v) : Math.abs(x);
        if (d > 21.5) continue;
        if (d > 14.5) {
          const q = v ? (Math.atan2(v, x) / 3.1416) * 9 : Y / 6 + 20;
          const a = Math.floor(q);
          const f = q % 1;
          const e = f < 0.14 || d < 15.3;
          W(
            D + x,
            Y,
            e
              ? [34, 29, 40]
              : lv(
                  one(STONE, a, x < 0 ? 1 : 2, 8),
                  (d > 20.4 ? 4.4 : f > 0.84 ? 4.2 : f < 0.3 ? 2 : 3.2) + (R(a, x < 0, 3) - 0.5) * 0.7,
                ),
            4,
            x < 0 ? -0.3 : 0.3,
            d > 20 ? 0.6 : 0.1,
          );
        } else if (x < -6) {
          const u = x + 15;
          W(
            D + x,
            Y,
            Y % 17 > 11 && Y % 17 < 15
              ? lv([110, 114, 132], Y % 17 == 14 ? 4.4 : 2.6)
              : lv([158, 96, 56], u % 4 == 0 ? 0.9 : u % 4 == 1 ? 3.8 : 2.7),
            3,
            0.5,
            0,
          );
        } else {
          let c = mix3([255, 214, 120], [240, 142, 54], Math.floor((Y / 44) * 5) / 4);
          if (Y < 5) c = lv([196, 120, 64], (x + Y * 2 + 60) % 9 < 1 ? 1.8 : 3.6);
          // the bar, its bottles, someone's hat on the hook
          else if (Y < 15 && x > 2) c = lv([150, 70, 36], Y == 14 ? 4 : (x + Y) % 5 == 0 ? 1.4 : 2.4);
          else if (Y > 24 && Y < 33 && x > 4 && Y != 25)
            c =
              (x & 1) + (Y > 30) * 2 > 1
                ? c
                : lv(
                    [
                      [70, 170, 100],
                      [220, 90, 60],
                      [240, 200, 90],
                    ][(x >> 1) % 3],
                    3.2,
                  );
          else if (Y == 24 && x > 3) c = [120, 56, 32];
          W(D + x, Y, c, 2, 0, 0, 32);
        }
      }
    lamp(D, 18, 14, WARM, 78, 2.2);
    for (let s = 0; s < 2; s++) {
      const w = 23 + s * 5;
      for (let u = -w; u <= w; u++)
        for (let v = 0; v < 10; v++) {
          const i = Math.floor((u + 60 + s * 9) / 14);
          const e = (u + 60 + s * 9) % 14 == 0 || Math.abs(u) == w;
          const t = v > 4;
          W(
            D + u,
            3 - s * 7 - v + 5 - 5 + (t ? 9 : 0) - (t ? 0 : 0),
            e ? [40, 34, 44] : lv(one(STONE, i, s, 3), t ? (v == 5 ? 4.9 : 3.7) : v == 4 ? 1 : 2.1),
            5 + s * 3,
            0,
            t ? 0.95 : 0,
          );
        }
    }
    lantern(-94, 24, 8, WARM, 5, 2, 56);
    hb(-99, -91, 38, 3, 7, 3);
    // the sign
    hb(-42, -8, 45, 3, 7, 4, [96, 98, 118]);
    for (const x of [-36, -16]) for (let i = 0; i < 3; i++) W(x + (i & 1), 44 - i, [150, 154, 172], 7);
    for (let Y = 0; Y < 23; Y++)
      for (let x = 0; x < 28; x++) {
        const m = Math.min(x, 27 - x, Y, 22 - Y);
        if (m == 0 && (x < 2 || x > 25) && (Y < 2 || Y > 20)) continue;
        const dx = Math.abs(x - 13.5);
        const y = Y - 3;
        const wf =
          y < 0 || y > 17
            ? 0
            : y < 7
              ? 3.4 + Math.sqrt(y) * 1.2
              : 6.4 * Math.pow(1 - (y - 7) / 11, 0.8) + Math.sin(y * 1.1 + (x > 13 ? 2 : 0)) * 0.8;
        const fl = dx < wf;
        W(
          -40 + x,
          19 + Y,
          fl
            ? dx < wf * 0.5 && y < 11
              ? dx < wf * 0.25 && y < 7
                ? [255, 246, 196]
                : [255, 204, 92]
              : [244, 120, 44]
            : m < 3
              ? lv([172, 112, 62], m == 0 ? 1.4 : Y > 19 || x < 2 ? 4.6 : 3.2)
              : lv([72, 42, 52], (x + Y * 3) % 11 == 0 ? 2.4 : 3),
          8,
          0,
          m < 3 && Y > 19 ? 0.6 : 0,
          fl ? 33 : 10,
        );
      }
    lamp(-26, 30, 16, WARM, 40, 1.1);
  }

  function hall() {
    slope(-74, 20, 130, 54, -1, 0.1, 0.12, 5, 221);
    stone(-152, 60, 0, 50, 0, 222);
    for (const [e, s] of [
      [-154, 1],
      [50, -1],
    ])
      for (let r = 0; r < 5; r++) {
        const w = r & 1 ? 13 : 9;
        const x0 = s > 0 ? e : e + 13 - w;
        for (let v = 0; v < 10; v++)
          for (let u = 0; u < w; u++)
            W(
              x0 + u,
              r * 10 + v,
              v == 0 ? [34, 29, 40] : lv([150, 138, 136], v == 9 ? 4.6 : v == 1 ? 1.8 : u < 2 ? 3.7 : 3),
              1,
              0,
              v == 9 ? 0.7 : 0,
            );
      }
    plaster(-156, 64, 54, 92, 3, 223);
    timber(-156, 64, 54, 92, 3, '/  -  \\ ', 224);
    jetty(-156, 64, 48, 3, 225);
    plaster(-150, 58, 96, 132, 4, 226, [186, 158, 140]);
    timber(-150, 58, 96, 132, 4, 'x v  x v', 227, [112, 66, 50]);
    jetty(-152, 60, 90, 4, 228);
    door();
    // ground floor
    pane(0, 15, 34, 22, 1, 'kitchen', { bx: 4, box: 1, glow: 2 });
    // first floor
    pane(-147, 63, 18, 20, 4, 'brew', { arch: 1 });
    pane(-113, 63, 22, 18, 4, 'bottles', { shut: 6, box: 1 });
    pane(-74, 62, 48, 22, 4, 'warm', { bx: 4, drape: [206, 84, 52], glow: 2.2, sill: 1 });
    pane(-10, 63, 18, 20, 4, 'orb', { arch: 1 });
    pane(26, 58, 14, 26, 4, 'warm', { bx: 2, sill: 0 });
    // second floor
    pane(-140, 104, 26, 20, 5, 'frost', { bx: 2, by: 0, wood: [150, 190, 214], stone: [190, 220, 240] });
    for (let x = -145; x < -109; x += 1) {
      const l = 2 + R(x >> 1, 3, 231) * 10 * (x & 1 ? 1 : 0.6);
      for (let i = 0; i < l; i++)
        W(x, 98 - i, lv([176, 220, 246], i > l - 3 ? 4.6 : x & 1 ? 3.4 : 2.4), 9, 0, 0.3);
      for (let i = 0; i < 3 + R(x >> 2, 4, 231) * 2; i++)
        W(x, 99 + i, lv([214, 232, 250], i > 1 ? 4 : 3), 9.4, 0, 0.8);
    }
    pane(-94, 105, 20, 18, 5, 'arms', { shut: 5, paint: [150, 60, 52] });
    pane(-54, 104, 34, 20, 5, 'warm', { bx: 4, glow: 2 });
    pane(-6, 105, 18, 18, 5, 'dark', { shut: 5 });
    pane(28, 105, 20, 18, 5, 'plant', { box: 1 });
    // the big gable and its coloured glass
    gable(-104, 48, 128, 72, 5, (x, Y, u, e) => {
      const n = N(u * 0.06 + 9, Y * 0.07, 232);
      const l = 3.1 + (n > 0.6 ? 0.5 : n < 0.36 ? -0.5 : 0) - (e < 9 ? 0.7 : 0);
      W(x, Y, lv([196, 172, 146], l), 5);
    });
    hb(-152, -56, 128, 6, 6.5, 233);
    for (const s of [-1, 1])
      line1(-104 + s * 32, 134, -104 + s * 12, 176, (x, Y, i) => {
        for (let k = 0; k < 5; k++) W(x + k - 2, Y, beam(i, k, 5, 11), 6);
      });
    pane(-118, 137, 29, 29, 6, 'glass', { round: 1, f: 4, wood: STONE[1], glow: 2.4 });
    pane(-108, 176, 8, 9, 6, 'warm', { arch: 1, f: 2, bx: 1, by: 0, sill: 0 });
    // the drowned chapel leaks
    for (let Y = 100; Y < 134; Y++)
      if (N(Y * 0.3, 1, 234) > 0.35) W(-104 + Math.round(Math.sin(Y * 0.3)), Y, [120, 180, 216], 7, 0, 0.6);
    // dormers
    for (const [x, k] of [
      [-46, 'warm'],
      [-4, 'brew'],
    ]) {
      gable(x, 12, 138, 16, 2, (a, Y) => W(a, Y, lv([170, 140, 120], 2.8), 2), 4, WINE);
      for (let Y = 128; Y < 140; Y++)
        for (let u = -10; u <= 10; u++) W(x + u, Y + 3, lv([150, 120, 104], Math.abs(u) > 8 ? 1.4 : 2.6), 2);
      pane(x - 5, 134, 11, 12, 3, k, { arch: 1, f: 2, bx: 1, by: 0, sill: 0 });
    }
    // balcony, held up by hope
    for (let x = 20; x < 66; x++)
      for (let i = 0; i < 4; i++)
        W(
          x,
          53 + i,
          lv([150, 96, 60], i == 3 ? 4.6 : i == 0 ? 1 : x % 7 == 0 ? 1.4 : 2.8),
          9,
          0,
          i == 3 ? 0.9 : 0,
        );
    for (const x of [22, 60])
      stroke(
        [
          [x, 42],
          [x + (x < 40 ? 5 : -5), 53],
        ],
        3,
        OAK,
        8,
      );
    for (let x = 20; x < 66; x += 5)
      for (let Y = 57; Y < 68; Y++)
        for (let u = 0; u < 2; u++) W(x + u, Y, lv([164, 108, 68], u ? 1.8 : Y == 62 ? 4.4 : 3.4), 10);
    hb(19, 67, 67, 3, 10.4, 235, [170, 112, 70]);
    vines(260, 40, 66, 74, 128, 7, 236, (x, Y) => N(x * 0.07, Y * 0.05, 237) > 0.5 + (64 - x) * 0.012);
    vines(
      260,
      -156,
      -128,
      40,
      100,
      7,
      238,
      (x, Y) => N(x * 0.08, Y * 0.06, 239) > 0.55 && !(Y > 60 && Y < 86),
    );
  }

  function paint() {
    Wings.crag();
    tree();
    clock();
    hall();
    books();
    Wings.theater();
    Wings.forge();
    Wings.span();
    Folk.lively();
    Folk.cellar();
    bulbs(-148, 166, -108, 200, 6, 8, 9, PARTY);
    bunting(-122, 98, 22, 98, 4, 12, FLAGS);
    Folk.props();
  }
  return { paint };
})();
