// Everyone and everything that moves on the front page, and what's been left lying about

import { R, clamp } from '../../core/util.js';
import { Brush } from './brush.js';
import { House } from './house.js';

export const Folk = (() => {
  const { STONE, at1, W, lv, mix3, lamp, part, beam, stroke, disc, barrel, crate } = Brush;
  const { GREEN, sag, guy, shade } = House;
  const wave = (i, n, k = 1) => Math.sin((i / n) * 6.2832 * k);
  // --- things that move, and things lying about ---
  function lively() {
    // supper dancing behind the first floor glass
    part(-78, 58, 56, 30, 8, 7, i => {
      const s = shade(-73, 62, 46, 20, 4);
      [
        [-62, 0, 0],
        [-48, 3, 2],
        [-36, 6, 1],
      ].forEach(([x, o, k]) => {
        const a = wave(i + o, 8);
        const h = 62 + Math.max(0, Math.round(Math.abs(a) * 2.6));
        const X = Math.round(x + a * 2);
        for (let v = 0; v < 9; v++) for (let u = -3 + (v > 6); u <= 3 - (v > 6); u++) s(X + u, h + v);
        for (let v = 9; v < 15; v++) for (let u = -2; u <= 2; u++) s(X + u, h + v);
        if (k == 1) for (let u = -4; u <= 4; u++) s(X + u, h + 14);
        if (k == 2) for (let v = 15; v < 18; v++) for (let u = -1; u <= 1; u++) s(X + u, h + v);
        for (let j = 0; j < 7; j++)
          (s(X + 3 + (j >> 1), h + 7 + Math.round(j * a)),
            s(X - 3 - (j >> 1), h + 7 - Math.round(j * a)),
            s(X + 3 + (j >> 1), h + 6 + Math.round(j * a)));
      });
    });
    // and a disagreement on the second
    part(-58, 100, 42, 28, 8, 10, i => {
      const s = shade(-53, 105, 32, 18, 5);
      const f = [0, 0, 1, 2, 3, 2, 1, 0][i];
      const A = -46;
      const B = -30 + (f > 1 ? 2 : 0);
      for (const [X, l] of [
        [A, f],
        [B, f > 1 ? 2 : 0],
      ])
        for (let v = 0; v < 15; v++)
          for (let u = -3 + (v > 8); u <= 3 - (v > 8); u++)
            if (v != 8) s(Math.round(X + u + (l * v) / 14), 105 + v);
      const cx = A + 4 + f * 3;
      const cY = 121 - f * f * 0.6;
      for (let u = 0; u < 7; u++)
        (s(cx + u, cY),
          s(cx + u, cY - 1),
          u % 6 == 0 && [2, 3, 4, 5].forEach(k => s(cx + u, cY - k)),
          u < 2 && [1, 2, 3, 4, 5].forEach(k => s(cx + u, cY + k)));
      if (f == 3)
        for (const [a, b] of [
          [0, 3],
          [2, 1],
          [3, 4],
          [-2, 4],
        ])
          s(B + a, 117 + b, [255, 250, 220]);
    });
    // the cook
    part(-4, 10, 42, 32, 8, 7, i => {
      const s = shade(1, 15, 32, 21, 1);
      const X = 10;
      for (let v = 0; v < 8; v++)
        for (let u = -4; u <= 4; u++) s(X + u, 15 + v, u > -3 && u < 3 ? [196, 156, 120] : [110, 48, 30]);
      for (let v = 8; v < 13; v++) for (let u = -2; u <= 2; u++) s(X + u, 15 + v, [150, 82, 50]);
      for (let v = 13; v < 18; v++)
        for (let u = -3 - (v > 14); u <= 3 + (v > 14); u++) s(X + u, 15 + v, [240, 214, 180]);
      const t = i / 8;
      for (let u = 0; u < 12; u++) s(X + 4 + u, 21 + (i == 0 ? 1 : 0), [70, 34, 26]);
      for (let u = 6; u < 14; u++) s(X + 4 + u, 20 + (i == 0 ? 1 : 0), [50, 28, 26]);
      const h = Math.sin(t * 3.1416) * 12;
      for (let u = -3; u <= 3; u++)
        for (let v = 0; v < 2; v++)
          s(
            X + 14 + (Math.abs(Math.cos(t * 6.28)) > 0.5 ? u : v),
            23 + h + (Math.abs(Math.cos(t * 6.28)) > 0.5 ? v : u),
            [226, 150, 70],
          );
    });
    // someone came down through the roof
    disc(
      -24,
      156,
      8,
      (x, Y, u, v, d) =>
        d < 6.5 + R(x, Y >> 1, 271) * 2 &&
        W(x, Y, d > 5.5 ? lv([150, 100, 64], 3) : [20, 14, 22], -2 + (d > 5.5 ? 1 : 0)),
    );
    part(-38, 148, 28, 34, 10, 9, i => {
      const s = wave(i, 10);
      for (const [x, d] of [
        [-28, -1],
        [-20, 1],
      ]) {
        const p = [
          [x, 154],
          [x + d * 2 + s, 163],
          [x + d * 3 + s * 5, 172],
        ];
        stroke(p.slice(0, 2), 6, [84, 78, 132], 1);
        stroke(p.slice(1), 5, [226, 214, 200], 1);
        for (let v = 2; v < 9; v += 3)
          for (let u = -2; u <= 2; u++)
            W(x + d * 2 + s + ((d + s * 4) * v) / 9 + u, 163 + v, lv([206, 52, 48], u < 0 ? 4 : 2.6), 1);
        for (let u = -3; u < 6; u++)
          for (let v = 0; v < 4 - (u > 3 ? 1 : 0); v++)
            W(
              p[2][0] + u,
              172 + v,
              lv([128, 76, 50], v == 3 ? 4.4 : u < -1 ? 3.4 : 2.4),
              2,
              0,
              v == 3 ? 0.7 : 0,
            );
      }
    });
    // fishing for whatever is in the barrel
    part(38, 34, 34, 56, 6, 4, i => {
      const b = i == 4 ? 2 : i == 5 ? 1 : 0;
      const g = guy(46, 62, 8, {
        top: [60, 120, 122],
        leg: [70, 84, 110],
        hair: [226, 222, 214],
        hL: [7, 4],
        hR: [8, 6],
        fL: [2, -4],
        fR: [4, -4],
      });
      stroke(
        [
          [g.R[0], g.R[1]],
          [58, 80 + b],
          [65, 84 + b * 2],
        ],
        1,
        [190, 130, 70],
        11,
      );
      for (let Y = 34; Y < 84 + b * 2; Y++) W(65, Y, [206, 214, 230], 11);
      for (let u = -5; u <= 5; u++)
        for (let v = 0; v < 2; v++) W(46 + u, 79 + v, lv([170, 130, 70], v ? 4 : 2.6), 9);
    });
    // washing, hung from a tree because why not
    part(-94, 176, 102, 36, 8, 6, i => {
      const c = [
        [210, 206, 220],
        [196, 70, 60],
        [90, 140, 170],
        [226, 190, 100],
        [200, 200, 214],
      ];
      let k = 0;
      sag(-92, 206, 6, 204, 10, (x, Y, j) => {
        W(x, Y, lv([200, 180, 150], 3), -2);
        if (j % 19 != 8) return;
        const m = k++;
        const w = [11, 13, 8, 13, 10][m];
        const h = [15, 14, 17, 13, 9][m];
        for (let v = 0; v < h; v++) {
          const o = Math.round(wave(i + m * 1.7 - v * 0.2, 8) * (v / h) * 3);
          for (let u = 0; u < w; u++) {
            const shirt = m == 1 || m == 3;
            if (shirt && v > 5 && (u < 3 || u > w - 4)) continue;
            if (m == 2 && v > 5 && Math.abs(u - (w >> 1)) < 1) continue;
            W(
              x + u + o - 4,
              Y - v,
              lv(
                c[m],
                (v < 2 ? 4.2 : u < 2 ? 3.8 : u > w - 3 ? 1.8 : 3) + wave(i + u * 0.7 - v * 0.2, 8) * 0.4,
              ),
              -1,
              0,
              0.1,
            );
          }
        }
      });
    });
    // the cat on the ridge, and its opinion
    part(-2, 178, 30, 24, 8, 5, i => {
      const c = [44, 38, 56];
      const s = wave(i, 8);
      disc(10, 188, 5, (x, Y, u, v) => W(x, Y, lv(c, u > 1 && v > 0 ? 4 : 2.4), 1));
      disc(13, 194, 3.6, (x, Y, u, v) => W(x, Y, lv(c, v > 1 ? 4 : 2.6), 1));
      for (const u of [10, 15])
        for (let v = 0; v < 3; v++) W(u + (v < 2 ? (u < 12 ? 1 : 0) : 0), 197 + v, lv(c, 3.4), 1);
      for (const u of [12, 15]) W(u, 194, i == 3 ? lv(c, 1) : [214, 240, 110], 1, 0, 0, i == 3 ? 10 : 33);
      stroke(
        [
          [6, 185],
          [2, 184],
          [0 + s * 1.5, 189 + s],
          [2 + s * 3, 194],
        ],
        2,
        c,
        1,
      );
    });
  }

  function cellar() {
    // the crypt: one door off its hinge, and green light
    for (let v = 0; v < 22; v++)
      for (let x = 0; x < 42; x++) {
        const o = x + v * 0.28;
        const f = x < 4 || x > 37 || v > 18 || v < 2;
        const hole = x > 20 && !f;
        const X = -146 + o;
        const st = v % 5;
        if (hole)
          W(
            X,
            v - 6,
            mix3([150, 255, 170], [18, 70, 50], clamp(v / 14, 0, 1)).map(k => k * (st == 0 ? 0.6 : 1)),
            6,
            0,
            0.3,
            33,
          );
        else
          W(
            X,
            v - 6,
            f
              ? lv([128, 122, 136], v > 20 || x == 0 ? 4.4 : x > 39 || v == 0 ? 1.4 : 3)
              : lv([120, 78, 56], x % 6 == 0 ? 1 : v == 6 || v == 14 ? 4 : 2.6),
            f ? 8 : 7,
            0,
            0.6,
          );
      }
    for (let v = 0; v < 20; v++)
      for (let u = 0; u < 15; u++)
        W(
          -100 + u * 0.8 + v * 0.1,
          v - 5,
          lv([120, 78, 56], u % 5 == 0 ? 1 : v == 5 || v == 13 ? 4 : v == 19 ? 4.4 : 2.7),
          9,
          0.4,
          0.2,
        );
    lamp(-114, 8, 18, GREEN, 64, 2.8);
    part(-134, -2, 36, 38, 10, 7, i => {
      const s = wave(i, 10);
      const b = [232, 230, 208];
      const o = Math.round(s);
      // a skull that has heard there's a party
      disc(-110, 11 + o, 6, (x, Y, u, v) => {
        if (v < -3 && Math.abs(u) > 3) return;
        const hole = Math.abs(Math.abs(u) - 2.5) < 1.2 && Math.abs(v) < 1.6;
        const gap = v < -3 && (u & 1) == 0;
        W(
          x,
          Y,
          hole
            ? v == 0
              ? [140, 255, 170]
              : [24, 40, 34]
            : gap
              ? [40, 44, 40]
              : lv(b, v > 3 ? 4.6 : u > 3 ? 2 : 3.4),
          9,
          u / 8,
          v / 8,
          hole && v == 0 ? 33 : 10,
        );
      });
      const x = Math.round(-122 + s * 4);
      stroke(
        [
          [-120, 3],
          [-122 + s, 13],
          [x, 22],
        ],
        3,
        b,
        9,
      );
      for (let u = -4; u <= 4; u++) for (let v = 0; v < 4; v++) W(x + u, 22 + v, lv(b, u < -1 ? 4 : 2.8), 9);
      for (const [u, h] of [
        [-4, 5],
        [-1, 7],
        [2, 6],
      ])
        for (let v = 0; v < h; v++)
          for (let k = 0; k < 2; k++) W(x + u + k, 26 + v, v == 3 ? lv(b, 1.4) : lv(b, k ? 2.6 : 4.2), 9);
      for (let v = 0; v < 4; v++) W(x + 5 + (v >> 1), 23 + v, lv(b, 3), 9);
    });
  }

  // somebody else's wagon, and sheep that came with the field
  function meadow() {
    // a mill on the rise, turning whether or not there's wind
    const mx = -376;
    const base = 62;
    for (let v = 0; v < 50; v++) {
      const w = 13 - v * 0.09;
      for (let u = -w; u <= w; u++) {
        const n = u / w;
        const brick = v % 5 == 0 || Math.round(u + 40 + (Math.floor(v / 5) & 1) * 4) % 8 == 0;
        W(
          mx + u,
          base + v,
          lv([196, 180, 168], (brick ? 1.9 : 3) - n * 0.9 + (v < 3 ? -1 : 0)),
          -26,
          n * 0.8,
          0,
        );
      }
    }
    for (let v = 0; v < 15; v++)
      for (let u = -15 + v; u <= 15 - v; u++)
        W(
          mx + u,
          base + 50 + v,
          lv([150, 76, 70], v == 0 ? 1 : v % 4 == 0 ? 1.8 : u < 0 ? 3 : 3.8),
          -25,
          u / 18,
          0.5,
        );
    for (const [x, Y, w, h] of [
      [-3, 30, 6, 8],
      [-4, 0, 9, 14],
    ])
      for (let v = 0; v < h; v++)
        for (let u = 0; u < w; u++)
          W(
            mx + x + u,
            base + Y + v,
            v == h >> 1 || u == w >> 1 ? [90, 44, 30] : [255, 178, 84],
            -25,
            0,
            0,
            33,
          );
    lamp(mx, base + 34, -14, [1, 0.56, 0.2], 40, 1.4);
    lamp(mx, base + 5, -10, [1, 0.56, 0.2], 46, 1.6);
    part(mx - 36, base + 14, 74, 74, 12, 9, i => {
      for (let k = 0; k < 4; k++) {
        const a = ((k + i / 12) * 6.2832) / 4;
        const [c, s] = [Math.cos(a), Math.sin(a)];
        for (let r = 0; r < 34; r += 0.5)
          for (let q = -1; q < 7; q += 0.5) {
            const wood = q < 1;
            if (!wood && r < 8) continue;
            const lat = !wood && ((r | 0) % 6 == 0 || q > 6);
            W(
              mx + c * r - s * q,
              base + 51 + s * r + c * q,
              wood || lat
                ? lv([140, 96, 68], q < 0 ? 3.8 : 2.6)
                : lv([216, 204, 190], r > 31 ? 2 : 3 + s * 0.8),
              -20,
              0,
              0.1,
            );
          }
      }
      disc(mx, base + 51, 3, (x, Y, u, v) => W(x, Y, lv([150, 104, 70], v > 0 ? 4 : 2), -19));
    });
    const X = -430;
    const z = 22;
    const S = (x, Y, c, nx = 0, ny = 0, id = 10, d = 0) => at1(X + x, Y, c, z + d, nx, ny, id);
    for (let v = 0; v < 40; v++) {
      const w = v < 14 ? 38 : 38 * Math.sqrt(1 - Math.pow((v - 14) / 27, 2)) * 0.5 + 19;
      for (let u = -w; u <= w; u++) {
        const rib = (((u + 60) % 15) + 15) % 15;
        const sag = Math.abs(rib - 7.5) / 7.5;
        const patch = u > 6 && u < 17 && v > 12 && v < 23;
        S(
          38 + u,
          24 + v,
          patch
            ? lv([160, 84, 74], (u + v) % 4 == 0 ? 4 : 2.8)
            : lv([204, 184, 158], rib < 1.5 ? 1.7 : 2.4 + sag * 1.2 + (v > 30 ? 0.8 : 0) - (v < 5 ? 0.8 : 0)),
          u / 60,
          v / 44,
        );
      }
    }
    for (let u = 0; u < 14; u++)
      for (let v = 0; v < 24; v++)
        if (Math.hypot(u - 7, Math.max(0, v - 15)) < 7.5) S(-2 + u, 25 + v, [255, 176, 82], 0, 0, 33, 0.4);
    for (let x = -4; x < 82; x++)
      for (let v = 0; v < 14; v++)
        S(x, 12 + v, beam(x, v % 7, 7, v > 6 ? 3 : 5, [150, 92, 60]), 0, v == 13 ? 0.7 : 0, 10, 1);
    for (const c of [12, 64])
      disc(c, 11, 12, (x, Y, u, v, d) => {
        const sp = (Math.abs(Math.sin(Math.atan2(v, u) * 4)) * d) / 4 < 0.8;
        if (d > 9 || d < 3 || sp)
          S(
            x,
            Y,
            lv([164, 112, 70], d > 11 ? (v > 0 ? 4.2 : 1.2) : d > 9 ? 2.8 : d < 3 ? 4 : 2.2),
            u / 14,
            v / 14,
            10,
            3,
          );
      });
    stroke(
      [
        [X - 30, 4 - z * 2],
        [X - 4, 16 - z * 2],
      ],
      3,
      [150, 100, 64],
      z,
    );
    lamp(X + 4, 34 - z * 2, z + 14, [1, 0.56, 0.2], 90, 2.4);
    for (const [x, d, f] of [
      [-520, 34, 1],
      [-486, 44, -1],
      [-548, 48, 1],
      [-330, 52, -1],
    ]) {
      const c = [216, 212, 222];
      for (const u of [-6, -2, 3, 7]) for (let v = 0; v < 5; v++) at1(x + u, v, lv([60, 50, 62], 3), d);
      for (let k = 0; k < 9; k++)
        disc(R(k, x + 600, 281) * 18 - 9, R(k, x + 600, 282) * 7 - 3, 5, (a, b, u, v) =>
          at1(x + a, 11 + b, lv(c, v > 2 ? 4.4 : v < -2 ? 1.8 : 3), d + 0.5, u / 8, 0.3 + v / 9),
        );
      disc(0, 0, 4, (a, b, u, v) =>
        at1(
          x + f * 12 + a,
          13 + b,
          a == f && b == 1 ? [240, 230, 200] : lv([66, 54, 66], v > 1 ? 4.4 : 2.8),
          d + 1.5,
          u / 6,
          v / 6,
        ),
      );
      for (let u = -3; u <= 3; u++) at1(x + f * 11 + u, 17, lv(c, 4), d + 1.6, 0, 0.7);
    }
  }
  function props() {
    crate(-278, 5, 32, 26);
    crate(-272, 3, 24, 20);
    barrel(-240, 8);
    barrel(-216, 9, 30, 22);
    barrel(-228, 17, 26, 21);
    barrel(54, 9, 30, 23);
    barrel(150, 9, 24, 19);
    crate(-20, 7, 20, 14);
    // stones with names on, by the tower
    for (const [x, h, s] of [
      [-318, 26, 0],
      [-296, 20, 3],
      [-342, 22, -3],
    ])
      for (let Y = 0; Y < h; Y++)
        for (let u = -8; u <= 8; u++) {
          const t = Y - h + 8;
          if (t > 0 && Math.hypot(u, t) > 8.4) continue;
          at1(
            x + u + (Y * s) / 20,
            Y,
            Y > 8 && Y < h - 6 && Y % 4 == 0 && Math.abs(u) < 5
              ? lv(STONE[2], 1.2)
              : lv(STONE[2], u < -6 ? 4 : u > 6 ? 1.4 : Y < 4 ? 2 : 3),
            6,
            u / 12,
            t > 4 ? 0.6 : 0,
          );
        }
    for (const [x0, z, r] of [
      [-98, 9, 8],
      [-108, 13, 6],
      [-40, 9, 7],
      [42, 13, 6],
    ])
      for (let v = 0; v < r * 1.5; v++)
        for (let u = -r; u <= r; u++) {
          const b = (v - r * 0.72) / (r * 0.8);
          const a = u / r;
          if (a * a + b * b > 1) continue;
          const rib = Math.abs(Math.sin(a * 4.4));
          at1(
            x0 + u,
            v,
            lv([232, 124, 48], (rib < 0.25 ? 1.7 : 3.2) + b * 1.1 - (a > 0.6 ? 0.8 : 0)),
            z,
            a * 0.7,
            0.2 + b * 0.5,
          );
          if (v >= r * 1.5 - 1.5 && Math.abs(u) < 1.5)
            for (let k = 1; k < 4; k++) at1(x0 + u, v + k, lv([84, 120, 64], 3 + k * 0.4), z, 0, 0.4);
        }
    // whatever they caught
    part(56, 6, 22, 24, 6, 6, i => {
      const s = wave(i, 6) * 1.6;
      for (let v = 0; v < 13; v++) {
        const w = v < 5 ? 2.6 - v * 0.2 : (v - 4) * 0.62;
        for (let u = -w; u <= w; u++)
          if (!(v > 9 && Math.abs(u) < (v - 9) * 0.9))
            W(65 + u + (s * v) / 10, 13 + v, lv([98, 158, 170], u < 0 ? 4 : 2.2), 13);
      }
    });
  }

  return { lively, cellar, meadow, props };
})();
