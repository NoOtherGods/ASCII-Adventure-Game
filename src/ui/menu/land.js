// The menu's ground, grass, fire pit and far country

import { N, R, clamp } from '../../core/util.js';
import { Brush } from './brush.js';

export const Land = (() => {
  const { HD, HW, HH, CX, FX, FZ, GY, TW, TH } = Brush;
  const { STONE, OAK, GRASS, EARTH, BLOOM, px1, at1, lv, one, beam, leaf1, bloom, pine } = Brush;
  const pathAt = z => -33 + (z < 40 ? z * 0.13 : 5.2 - (z - 40) * (z - 40) * 0.0042 - (z - 40) * 0.08);
  const PONDS = [
    [-80, 66, 31, 8.5],
    [62, 76, 40, 9],
    [-126, 36, 24, 4.5],
    [138, 7, 38, 7],
    [156, 19, 30, 10],
    [168, 34, 24, 13],
    [156, 50, 32, 12],
    [128, 66, 42, 11],
    [4, 104, 46, 10],
    [-158, 98, 40, 9],
  ];
  const pondAt = (x, z) => {
    const n = (N((x + 300) * 0.06, (z + 90) * 0.2, 12) - 0.5) * 0.5;
    let m = 9;
    for (const [a, b, c, d] of PONDS) m = Math.min(m, Math.hypot((x - a) / c, (z - b) / d) + n);
    return m;
  };
  const yardAt = (x, z) =>
    1 - Math.hypot((x - 4) / 122, (z - 34) / 60) + (N((x + 300) * 0.035, z * 0.09, 2) - 0.5) * 0.5;
  const tuft = (x, z, l, s, big = 1) => {
    const n = 3 + ((R(s, 1, 7) * 3) | 0);
    for (let i = 0; i < n; i++) {
      const h = (4 + R(s, i + 2, 7) * 6) * big;
      const ln = (i - (n - 1) / 2) * 0.42 + (R(s, i, 8) - 0.5) * 0.3;
      for (let Y = 0; Y < h; Y++) {
        const f = Y / h;
        at1(
          x + (i - (n >> 1)) * 1.3 + ln * f * f * 4,
          Y,
          lv(R(s, 9, 7) < 0.25 ? [92, 138, 62] : GRASS, l + f * 2 - 0.5),
          z,
          ln * 0.5,
          0.3 + f * 0.45,
          Y > 1 ? 61 : 10,
        );
      }
    }
  };
  function ground() {
    // ground: broad flat patches of a few tones, then things standing on it
    for (let y = 196 * HD; y < HH; y++) {
      const z = y / HD - GY;
      for (let x = 0; x < HW; x++) {
        const X = x / HD - FX;
        const yd = yardAt(X, z);
        if (
          z <
          -20 -
            N(x * 0.011, 7, 161) * 20 +
            N(x * 0.05, 8, 161) * 5 +
            (Math.abs(x - 180) < 130 ? Math.pow((x - 180) / 32, 2) * 0.9 - 2 : 8)
        )
          continue;
        const n = N(x * 0.017, y * 0.045, 3);
        const m = N(x * 0.06, y * 0.16, 4);
        let c;
        let ny = 0.85;
        if (yd > 0.1) {
          const l =
            2.75 +
            (n > 0.6 ? 0.55 : n < 0.38 ? -0.5 : 0) +
            (m > 0.72 ? 0.35 : m < 0.24 ? -0.4 : 0) -
            (yd < 0.15 ? 0.7 : 0);
          c = lv(EARTH, l);
        } else
          c = lv(
            GRASS,
            2.1 + (n > 0.58 ? 0.5 : n < 0.36 ? -0.45 : 0) + (m > 0.68 ? 0.35 : m < 0.3 ? -0.35 : 0),
          );
        px1(x, y, c, z, 0, 0, ny);
      }
    }
    // the path: rounded cobbles, bigger as they come closer
    for (let z = 3.5, r = 0; z < TH - GY + 2; r++) {
      const rh = 2 + z * 0.012;
      const wd = 12.5 + z * 0.055;
      const c0 = pathAt(z);
      const sw = 5 + z * 0.022;
      for (let q = z - rh; q < z + rh; q += 0.5)
        for (let X = -wd - 3; X < wd + 3; X += 0.5) {
          const c1 = pathAt(q);
          const x = (FX + c1 + X) * HD;
          const y = (GY + q) * HD;
          if (Math.abs(X) < wd - 2 + N(X * 0.12 + 40, q * 0.3, 57) * 5)
            px1(x, y, lv([116, 84, 68], 1.9 + (N(X * 0.4 + 40, q * 0.6, 58) > 0.6 ? 0.5 : 0)), q, 0, 0, 0.6);
        }
      for (let X = -wd + (r & 1) * sw * 0.45 - R(r, 3, 5) * 2, i = 0; X < wd - 1; i++) {
        const w = sw * (0.8 + R(r, i, 5) * 0.5);
        const cx = (FX + c0 + X + w / 2) * HD;
        const cy = (GY + z) * HD;
        const a = (w * HD) / 2 - 0.1;
        const b = rh * HD - 0.6;
        const c = one(STONE, r, i, 6);
        const k = R(r, i, 8);
        if (k > (i == 0 || X + w > wd - 1 ? 0.3 : 0.03))
          for (let v = -Math.ceil(b); v <= b; v++)
            for (let u = -Math.ceil(a); u <= a; u++) {
              const e = Math.pow(Math.abs(u / a), 3) + Math.pow(Math.abs(v / b), 3);
              if (e > 1) continue;
              const top = Math.pow(Math.abs(u / a), 3) + Math.pow(Math.abs((v - 1) / b), 3) > 1 && v < 0;
              const bot = Math.pow(Math.abs(u / a), 3) + Math.pow(Math.abs((v + 1.5) / b), 3) > 1 && v > 0;
              px1(
                cx + u,
                cy + v,
                lv(c, (top ? 4.6 : bot ? 1.5 : 3) + (k - 0.5) * 0.9),
                z + v / HD,
                0,
                (u / a) * 0.5,
                top ? 1 : bot ? 0.4 : 0.85,
              );
            }
        else for (let j = 0; j < 4; j++) leaf1((cx - CX + R(j, r, 9) * 8 - 4) | 0, 2, z, GRASS, 2.5, j);
        X += w;
      }
      z += rh * 2;
    }
    // last night's rain
    for (let y = 232 * HD; y < HH; y++) {
      const z = y / HD - GY;
      for (let x = 0; x < HW; x++) {
        const X = x / HD - FX;
        const d = pondAt(X, z);
        if (d < 1.12) {
          const up = pondAt(X, z - 0.6) >= 1;
          px1(
            x,
            y,
            d > 1 ? lv(EARTH, 1.1) : up ? [150, 170, 196] : [14, 20, 34],
            z,
            0,
            0,
            1,
            d > 1 || up ? 10 : 40,
          );
        }
      }
    }
    // pebbles, each with a lit crown and a shadow
    for (let i = 0; i < 540; i++) {
      const X = (R(i, 1, 21) - 0.5) * 300;
      const z = 6 + R(i, 2, 21) * 200;
      if (
        yardAt(X, z) < 0.12 ||
        pondAt(X, z) < 1.2 ||
        Math.abs(X - pathAt(z)) < 15 + z * 0.05 ||
        Math.hypot(X, (z - FZ) * 2) < 22
      )
        continue;
      const r = R(i, 3, 21) < 0.16 ? 3 : R(i, 3, 21) < 0.5 ? 2 : 1;
      const c = one(STONE, i, 4, 21);
      const x = Math.round(X * HD);
      for (let u = -r - 1; u <= r + 1; u++) px1(CX + x + u, (GY + z) * HD + 1, lv(EARTH, 1), z, 0, 0, 0.7);
      for (let v = 0; v <= r; v++)
        for (let u = -r + (v == r && r > 1 ? 1 : 0); u <= r - (v == r && r > 1 ? 1 : 0); u++)
          at1(x + u, v, lv(c, v == r ? 4.4 : u == r ? 1.8 : 3), z, u * 0.25, v == r ? 0.9 : 0.3);
    }
    // hills behind and firs
    for (const [a, b, h, s] of [
      [-452, -24, 300, 1],
      [470, 12, 256, 7],
      [-524, 16, 240, 4],
      [524, -32, 220, 8],
    ])
      pine(a, b / 2, h, s);
    // fence
    for (const [a, b] of [[-524, -240]]) {
      for (const Y0 of [13, 26])
        for (let x = a; x < b; x++) {
          const sg = Math.round(Math.sin((x - a) * 0.0715) * 1.5 + R(Math.floor((x - a) / 44), Y0, 14) * 3);
          for (let i = 0; i < 5; i++)
            at1(x, Y0 + 4 - i + sg, beam(x, i, 5, Y0), 11.5, 0, i == 0 ? 0.85 : i == 4 ? -0.4 : 0);
        }
      for (let p = a; p < b; p += 44)
        for (let Y = 0; Y < 38 + R(p, 1, 15) * 4; Y++)
          for (let u = 0; u < 7; u++) {
            if (Y > 35 && (u == 0 || u == 6)) continue;
            at1(
              p + u,
              Y,
              lv(OAK, Y > 35 ? 4.4 : u == 0 ? 4 : u == 6 ? 1 : N(u * 1.7, Y * 0.1, p & 31) > 0.5 ? 3 : 2.2),
              12,
              (u - 3) * 0.2,
              Y > 35 ? 0.8 : 0,
            );
          }
    }
  }
  function grow() {
    // signpost on the road
    for (let Y = 0; Y < 76; Y++)
      for (let x = 0; x < 6; x++)
        at1(
          -346 + x,
          Y,
          lv(OAK, Y > 73 ? 4.6 : x == 0 ? 4.2 : x == 5 ? 1 : N(x, Y * 0.08, 29) > 0.5 ? 3 : 2.3),
          44,
          (x - 2.5) * 0.25,
          0,
        );
    for (const [Y0, d, w] of [
      [54, 1, 48],
      [36, -1, 40],
    ])
      for (let Y = 0; Y < 13; Y++)
        for (let x = 0; x < w - Math.abs(Y - 6) * 1.3; x++) {
          const e = Y == 12 || Y == 0;
          at1(
            -343 + d * (x - 8),
            Y0 + Y,
            lv(
              [164, 110, 68],
              Y == 12
                ? 4.7
                : Y == 0
                  ? 1
                  : Y > 3 && Y < 9 && x > 12 && x < w - 14 && (x * 7 + Y * 3) % 5 < 2
                    ? 1.3
                    : N(x * 0.07, Y * 1.5, Y0) > 0.6
                      ? 3.4
                      : 2.8,
            ),
            45,
            0,
            e ? 0.6 : 0,
          );
        }
    // grass standing up, back to front, thick along the edges
    {
      const L = [];
      for (let i = 0; i < 11600; i++) {
        const X = (R(i, 1, 81) - 0.5) * TW;
        const z = 2 + Math.pow(R(i, 2, 81), 0.8) * 212;
        const y = yardAt(X, z);
        if (
          y > 0.13 - R(i, 4, 81) * 0.06 ||
          pondAt(X, z) < 1.12 ||
          Math.abs(X - pathAt(z)) < 13.5 + z * 0.055 ||
          (z < 8 && X > -94 && X < 72)
        )
          continue;
        L.push([X * HD, z, i, y]);
      }
      L.sort((a, b) => a[1] - b[1]);
      for (const [x, z, i, y] of L) {
        const n = N((x + 900) * 0.012, z * 0.06, 83);
        const k = R(i, 5, 81);
        if (k < 0.018) {
          const c = BLOOM[(R(i, 6, 81) * 5) | 0];
          tuft(x, z, 1.8, i);
          for (let j = 0; j < 3; j++) bloom((x - 4 + j * 4) | 0, 7 + ((R(i, j, 82) * 5) | 0), z, c);
        } else if (k < 0.024) {
          for (let v = 0; v < 4; v++)
            (at1(x, v, [226, 212, 196], z, 0, 0.2), at1(x + 1, v, [186, 170, 166], z, 0, 0.2));
          for (let v = 0; v < 4; v++)
            for (let u = -3 + (v >> 1); u <= 4 - (v >> 1); u++)
              at1(
                x + u,
                4 + v,
                lv([212, 76, 62], v == 0 ? 2 : v == 3 ? 4.4 : (u + v * 3) % 4 == 0 ? 5 : 3.2),
                z,
                u * 0.15,
                0.3 + v * 0.2,
              );
        } else
          tuft(
            x,
            z,
            1.35 + (n > 0.55 ? 0.75 : n < 0.36 ? -0.35 : 0.2) + (y > 0.02 ? 0.4 : 0) + R(i, 7, 81) * 0.4,
            i,
            z > 95 ? 1.35 : 1,
          );
      }
    }
  }
  function pit() {
    // the fire pit
    for (let i = 0; i < 17; i++) {
      const a = ((i + 0.5) / 17) * 6.283 - 1.57;
      const x = Math.cos(a) * 31;
      const z = FZ + Math.sin(a) * 6.8;
      const ra = 6 + R(i, 1, 61) * 2.4;
      const rb = ra * 0.78;
      const c = one(STONE, i, 2, 61);
      for (let v = -Math.ceil(rb); v <= rb; v++)
        for (let u = -Math.ceil(ra); u <= ra; u++) {
          const d = Math.pow(Math.abs(u / ra), 2.4) + Math.pow(Math.abs(v / rb), 2.4);
          if (d < 1)
            at1(
              x + u,
              rb + v,
              lv(c, d > 0.72 ? (v > 0 ? 4.5 : 1.2) : v < -rb * 0.3 ? 2.2 : 3 + (R(i, 3, 61) - 0.5) * 0.6),
              z + 1,
              (u / ra) * 0.8,
              (v / rb) * 0.8,
            );
        }
    }
    for (let v = -9; v <= 9; v++)
      for (let u = -23; u <= 23; u++)
        if ((u * u) / 529 + (v * v) / 76 < 1) {
          const h = N(u * 0.3 + 9, v * 0.5 + 9, 62) > 0.5;
          px1(
            CX + u,
            (GY + FZ) * HD + v - 2,
            h ? [255, 108, 28] : [42, 26, 28],
            FZ + v / 2,
            0,
            0,
            1,
            h ? 20 : 10,
          );
        }
    for (const [a, b, c, d] of [
      [-24, 2, 10, 20],
      [24, 3, -10, 22],
      [-14, -3, 17, 14],
      [15, 5, -20, 6],
    ])
      for (let i = 0; i <= 70; i++) {
        const f = i / 70;
        const x = a + (c - a) * f;
        const Y = 2 + d * f;
        for (let w = 0; w < 7; w++) {
          const h = f > 0.35 && N(i * 0.22, w * 0.7, 64) > 0.5;
          at1(
            x,
            Y + w,
            h
              ? [255, 104, 30]
              : lv(
                  [104, 68, 54],
                  w == 6 ? 4.4 : w == 0 ? 0.8 : f < 0.05 ? 4.6 : N(i * 0.1, w * 2, 65) > 0.5 ? 2.8 : 1.9,
                ),
            FZ + b,
            0,
            (w - 3) * 0.25,
            h ? 20 : 10,
          );
        }
      }
  }
  // An old keep up the valley, where the lights are still on
  function keep(F) {
    for (let x = 170; x < 420; x++) {
      const h = 366 - 34 * Math.exp(-Math.pow((x - 292) / 46, 2)) - N(x * 0.09, 5, 151) * 7;
      for (let y = h | 0; y < 436; y++) F(x, y, 2, 0, x > 292 ? 100 : 40);
    }
    const T = [
      [262, 12, 318, 12],
      [276, 26, 312, 0],
      [282, 10, 292, 16],
      [300, 16, 300, 22],
      [320, 9, 324, 11],
      [312, 18, 328, 0],
      [246, 20, 334, 0],
    ];
    for (const [x, w, y0, c] of T) {
      for (let y = y0; y < 346; y++)
        for (let u = 0; u < w; u++) F(x + u, y, 2, 0, u > w * 0.6 ? 100 : u > w * 0.25 ? 50 : 0);
      if (!c) for (let u = 0; u < w; u++) for (let v = 0; v < 3; v++) u % 5 < 3 && F(x + u, y0 - v, 2, 0, 70);
      for (let v = 0; v < c; v++)
        for (let u = -1 - (w * (1 - v / c)) / 2; u <= (w * (1 - v / c)) / 2 + 1; u++)
          F(x + w / 2 + u, y0 - v, 2, 0, u > 1 ? 100 : 0);
      for (let k = 0; k < 3; k++)
        if (R(k, x, 152) < 0.7)
          for (const v of [0, 1]) F(x + 2 + R(k, x, 153) * (w - 4), y0 + 5 + k * 8 + v, 4, 0);
    }
  }
  function far() {
    // far country: a range with snow on it, then woods inside woods
    const FA = new Uint8Array(HW * HH * 4);
    const F = (x, y, l, g, k = 0) => {
      x |= 0;
      y |= 0;
      if (x < 0 || y < 0 || x >= HW || y >= HH) return;
      const j = (y * HW + x) * 4;
      FA[j] = l * 60;
      FA[j + 1] = g;
      FA[j + 2] = k;
      FA[j + 3] = 255;
    };
    {
      let r = [];
      for (let x = 0; x < HW; x++)
        r.push(
          372 -
            Math.pow(N(x * 0.0052, 1, 71), 1.3) * (x > 640 ? 95 : 150) -
            Math.abs(N(x * 0.021, 1, 72) - 0.5) * 54 -
            N(x * 0.09, 1, 73) * 9,
        );
      for (let x = 0; x < HW; x++) {
        const h = r[x];
        const sl = r[Math.min(HW - 1, x + 5)] - r[Math.max(0, x - 5)];
        for (let y = h | 0; y < 440; y++) {
          const d = y - h;
          const rd = N(x * 0.05 + d * 0.045, y * 0.012, 76) - 0.5 + sl * 0.03;
          const sn = d < 34 - (h - 270) * 0.42 + (N(x * 0.12, y * 0.05, 77) - 0.5) * 34;
          F(x, y, 1, clamp(d * 1.6, 0, 255), (sn ? 128 : 0) + (rd > 0.06 ? 100 : rd > -0.1 ? 50 : 0));
        }
      }
    }
    for (const [l, y0, am, hh, n] of [
      [2, 378, 44, 34, 330],
      [3, 412, 36, 64, 250],
    ]) {
      if (l == 3) keep(F);
      for (let i = 0; i < n; i++) {
        const x = R(i, l, 73) * HW;
        const b = y0 - N(x * 0.007, l, 74) * am + 24;
        const H = hh * (0.55 + R(i, l, 75) * 0.85);
        for (let v = 0; v < H; v++) {
          const t = v / H;
          const w = (H - v) * 0.2 * (1.12 - 0.5 * ((v % 8) / 8)) + 0.6;
          for (let u = -w; u <= w; u++)
            F(x + u, b - v, l, clamp(v * 2.2, 0, 255), u > w * 0.25 ? 100 : u < -w * 0.3 ? 0 : 50);
        }
        for (let y = b | 0; y < 436; y++) for (let u = -10; u < 10; u++) F(x + u, y, l, 0);
      }
    }
    // a few windows in the valley
    for (let i = 0; i < 9; i++) {
      const x = 180 + R(i, 3, 78) * 170 + (i > 5 ? 560 : 0);
      const y = 372 + R(i, 4, 78) * 22;
      F(x, y, 4, 0);
      F(x + 1, y, 4, 0);
      F(x, y + 1, 4, 0);
      F(x + 1, y + 1, 4, 0);
    }
    return FA;
  }
  return { ground, grow, pit, far, pondAt };
})();
