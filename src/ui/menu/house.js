// The menu's building kit: walls, roofs, towers, windows with a room behind each, lanterns and little people

import { N, R, clamp } from '../../core/util.js';
import { Brush } from './brush.js';

export const House = (() => {
  const { STONE, SLATE, OAK, LIME, TEAL, BLOOM, W, lv, mix3, one, lamp, part } = Brush;
  const { masonry, beam, hbeam, vbeam, line1, stroke, disc, slate, leaf1, bloom } = Brush;
  const WARM = [1, 0.56, 0.2];
  const RED = [1, 0.2, 0.12];
  const GREEN = [0.25, 1, 0.45];
  const BLUE = [0.3, 0.7, 1];
  const VIOLET = [0.75, 0.35, 1];
  const DARK = [30, 25, 38];
  const BRICK = [
    [158, 92, 74],
    [142, 80, 70],
    [170, 104, 80],
    [130, 84, 86],
  ];
  // --- walls ---
  const stone = (x0, x1, Y0, Y1, z, s, pal = STONE, rh = 6, rv = 4, sw = 9, sv = 9) => {
    const f = masonry(x1 - x0, Y1 - Y0 + 8, s, rh, rv, sw, sv, pal);
    for (let Y = Y0; Y < Y1; Y++)
      for (let x = x0; x < x1; x++) {
        const q = f(x - x0, Y - Y0);
        W(x, Y, q.c, z, q.nx, q.ny);
      }
  };
  const planks = (x0, x1, Y0, Y1, z, s, c = [124, 80, 58], w = 8) => {
    for (let Y = Y0; Y < Y1; Y++)
      for (let x = x0; x < x1; x++) {
        const i = Math.floor((x - x0) / w);
        const u = x - x0 - i * w;
        const n = N(u * 1.3 + i * 9, Y * 0.07, s);
        const nail = u == w >> 1 && (Y == Y0 + 3 || Y == Y1 - 4);
        W(
          x,
          Y,
          lv(
            c,
            nail
              ? 4.8
              : u == 0
                ? 0.7
                : u == 1
                  ? 3.8
                  : (n > 0.62 ? 3 : n < 0.3 ? 1.9 : 2.5) + R(i, 1, s) * 0.5,
          ),
          z,
          u == 1 ? -0.4 : 0,
          0,
        );
      }
  };
  // Old plaster: flat patches, a stain under the eaves, bricks where it has dropped off
  const plaster = (x0, x1, Y0, Y1, z, s, c = LIME, holes = 1) => {
    const br = masonry(x1 - x0, Y1 - Y0 + 4, s + 9, 3, 1, 7, 3, BRICK);
    for (let Y = Y0; Y < Y1; Y++)
      for (let x = x0; x < x1; x++) {
        const n = N(x * 0.04 + 50, Y * 0.06, s);
        const m = N(x * 0.13 + 50, Y * 0.16, s + 1);
        let l = 3.1 + (n > 0.62 ? 0.5 : n < 0.36 ? -0.55 : 0) + (m > 0.76 ? 0.3 : m < 0.2 ? -0.3 : 0);
        if (Y > Y1 - 7) l -= 0.7;
        if (Y < Y0 + 4) l -= 0.4;
        if (holes && n * 0.6 + m * 0.4 > 0.735) {
          const q = br(x - x0, Y - Y0);
          W(x, Y, q.c, z - 1, q.nx, q.ny);
        } else W(x, Y, lv(c, l), z);
      }
  };
  // Timber over the plaster. how: one letter a bay
  const timber = (x0, x1, Y0, Y1, z, how, s, c, w = 5) => {
    const n = how.length;
    const bw = (x1 - x0 - w) / n;
    [...how].forEach((k, i) => {
      const a = x0 + i * bw + w - 1;
      const b = x0 + (i + 1) * bw;
      const slash = (xa, Ya, xb, Yb, q) =>
        line1(xa, Ya, xb, Yb, (x, Y, j) => {
          for (let i = 0; i < 4; i++) W(x + i - 2, Y, beam(j, i, 4, s + q, c), z + 0.6);
        });
      if (k == '/' || k == 'x') slash(a, Y0 + 3, b, Y1 - 4, 1);
      if (k == '\\' || k == 'x') slash(b, Y0 + 3, a, Y1 - 4, 2);
      if (k == 'v') (slash(a, Y0 + 3, (a + b) / 2, Y1 - 4, 3), slash(b, Y0 + 3, (a + b) / 2, Y1 - 4, 4));
      if (k == '-') hb(a, b, (Y0 + Y1) >> 1, 4, z + 0.6, s, c);
    });
    for (let i = 0; i <= n; i++) vb(Math.round(x0 + i * bw), Y0, Y1, w, z + 1, s + i, c);
    hb(x0 - 1, x1 + 1, Y0, w, z + 1.4, s, c);
    hb(x0 - 1, x1 + 1, Y1 - w, w, z + 1.4, s + 5, c);
    for (let i = 0; i <= n; i++)
      for (const Y of [Y0 + 2, Y1 - 3]) W(Math.round(x0 + i * bw) + 2, Y, lv(OAK, 0.5), z + 1.4);
  };
  // hbeam and vbeam sit things on the ground; these hang them on the wall
  const hb = (x0, x1, Y, h, z, s, c) => {
    for (let x = Math.round(x0); x < x1; x++)
      for (let i = 0; i < h; i++)
        W(
          x,
          Y + h - 1 - i,
          x <= x0 || x >= x1 - 1 ? lv(c || OAK, 1.2) : beam(x, i, h, s, c),
          z,
          0,
          i == 0 ? 0.8 : i == h - 1 ? -0.6 : 0,
        );
  };
  const vb = (x, Y0, Y1, w, z, s, c) => {
    for (let Y = Y0; Y < Y1; Y++)
      for (let i = 0; i < w; i++)
        W(x + i, Y, beam(Y, i, w, s, c), z, i == 0 ? -0.6 : i == w - 1 ? 0.6 : 0, 0);
  };
  const jetty = (x0, x1, Y, z, s) => {
    hb(x0 - 3, x1 + 3, Y, 6, z + 3, s, [138, 86, 56]);
    for (let x = x0 + 3; x < x1 - 4; x += 13)
      for (let v = 1; v < 7; v++)
        for (let u = 0; u < 6; u++)
          if (v < 5 || (u > 0 && u < 5))
            W(
              x + u,
              Y - v,
              lv(OAK, u == 0 ? 3.8 : u == 5 ? 0.9 : v > 4 ? 1.2 : 2.6),
              z + 2.6,
              u ? 0.2 : -0.5,
              -0.3,
            );
  };
  // --- roofs ---
  // A slope facing us, leaning in at the ends by a and b, sagging in the middle
  const slope = (x0, x1, Y0, h, z, a, b, sag, s, pal = SLATE, tw = 10, th = 7, wet = 0.74) => {
    for (let x = x0; x < x1; x++) {
      const sg = Math.sin(((x - x0) / (x1 - x0)) * 3.14) * sag;
      for (let v = 0; v < h; v++) {
        if (x < x0 + v * a || x >= x1 - v * b) continue;
        const q = slate(x, v, s, pal, tw, th, wet);
        W(
          x,
          Y0 + v - Math.round((sg * v) / h),
          v < 2 ? lv(OAK, v ? 3.6 : 1.4) : q.c,
          z - v * 0.12,
          q.nx,
          v < 2 ? -0.2 : q.ny,
        );
      }
      for (let i = 1; i < 4; i++) W(x, Y0 - i, lv(OAK, i == 3 ? 0.5 : 2), z, 0, -0.5);
      if (x < x0 + h * a - 2 || x >= x1 - h * b + 2) continue;
      const u = (x - x0) % 11;
      for (let k = 0; k < 5; k++) {
        if (k == 4 && (u < 2 || u > 8)) continue;
        W(
          x,
          Y0 + h - 1 + k - Math.round(sg),
          lv(
            pal == SLATE ? [150, 96, 84] : pal[0],
            u == 0 ? 0.7 : u == 1 ? 3.6 : k == 4 ? 4.6 : k == 3 ? 3.9 : k < 1 ? 1.7 : 2.9,
          ),
          z - h * 0.12,
          0,
          0.9,
        );
      }
    }
  };
  // A gable: filled by wall(x, Y), its two thin roofs seen edge on
  const gable = (gx, hw, Y0, h, z, wall, o = 6, pal = SLATE, c = [150, 94, 60]) => {
    for (let Y = Y0; Y < Y0 + h; Y++) {
      const w = hw * (1 - (Y - Y0) / h);
      for (let x = Math.ceil(-w); x <= w; x++) wall(gx + x, Y, x, w - Math.abs(x));
    }
    for (let i = hw + o; i >= 0; i--)
      for (const s of [-1, 1]) {
        const T = Y0 + h + 8 - (i * h) / hw - Math.sin((i / (hw + o)) * 3.1) * 2.5;
        for (let t = 0; t < 14; t++) {
          const lap = (i + 3) % 8;
          let k;
          let ny = 0.8;
          if (t < 7) {
            k = lv(
              one(pal, Math.floor((i + 3) / 8), s, 35),
              t == 0 ? 4.7 : lap == 0 ? 0.8 : lap == 1 ? 4 : t > 4 ? 1.6 : 3,
            );
            ny = t == 0 ? 0.95 : 0.7;
          } else {
            const q = t - 7;
            k = lv(
              c,
              q == 0 ? 0.6 : q == 1 ? 4.4 : q == 6 ? 0.8 : (i + s) % 9 == 0 && q > 2 && q < 5 ? 1.4 : 2.8,
            );
            ny = q == 1 ? 0.3 : 0;
          }
          W(gx + s * i, T - t, k, z + 3, s * 0.5, ny);
        }
      }
    finial(gx, Y0 + h + 6, z + 4, c);
  };
  const finial = (x, Y, z, c = [226, 176, 84], h = 11) => {
    for (let i = 0; i < h; i++) {
      const w = i == 3 || i == 4 ? 2 : i < 2 ? 2 : 1;
      for (let u = -w; u <= w; u++)
        W(x + u, Y + i, lv(c, u < 0 ? 4.2 : u > 0 ? 1.8 : 3), z, u * 0.3, i == h - 1 ? 0.8 : 0.1);
    }
  };
  // A pointed hat of slates. bend leans the tip, flare spreads the brim
  const cone = (x, r, Y0, h, z, bend, s, pal = SLATE, flare = 0.25) => {
    for (let v = 0; v < h; v++) {
      const f = v / h;
      const w = r * (1 - f) * (1 - flare * Math.sin(f * 3.14)) + 0.7;
      const o = bend * f * f * (1.3 - 0.3 * f);
      for (let u = Math.ceil(-w); u <= w; u++) {
        const n = u / w;
        const a = Math.asin(clamp(n, -1, 1));
        const q = slate(Math.round(a * r * 0.75 * (1 - f * 0.55)) + 200, v, s, pal, 9, 7);
        const m =
          v < 2
            ? lv(OAK, v ? 3.4 : 1.2)
            : q.c.map(k => k * (n < -0.72 ? 0.8 : n > 0.8 ? 0.62 : n > 0.5 ? 0.84 : 1));
        W(
          x + u + o,
          Y0 + v - Math.round((1 - n * n) * r * 0.13),
          m,
          z + Math.sqrt(1 - n * n) * 3,
          n * 0.75,
          0.5,
        );
      }
    }
    return [Math.round(x + bend), Y0 + h];
  };
  // A round wall: wrap(x, Y) gives the flat pattern it is covered in
  const round = (x, r, Y0, Y1, z, wrap) => {
    for (let Y = Y0; Y < Y1; Y++)
      for (let u = -r; u <= r; u++) {
        const n = u / (r + 0.5);
        const q = wrap(Math.round(Math.asin(n) * r) + r * 2, Y - Y0);
        const m = n < -0.86 ? 0.7 : n > 0.86 ? 0.5 : n > 0.6 ? 0.75 : 1;
        W(
          x + u,
          Y,
          q.c.map(k => k * m),
          z + Math.sqrt(1 - n * n) * 2,
          clamp(n * 0.8 + q.nx * 0.4, -1, 1),
          q.ny,
        );
      }
  };
  // --- what's behind the glass. u across, v up; undefined leaves plain warm light ---
  const SPINE = [
    [196, 64, 48],
    [70, 120, 84],
    [66, 92, 156],
    [214, 158, 66],
    [140, 76, 132],
    [222, 200, 160],
  ];
  const flask = (u, v, x, c) => {
    const d = Math.hypot(u - x, (v - 3) * 1.1);
    if (d < 3) return lv(c, u < x - 0.5 && v > 3 ? 4.8 : 3.4);
    if (Math.abs(u - x) < 1 && v > 4 && v < 9) return lv(c, 4);
  };
  const INSIDE = {
    warm: () => undefined,
    books(u, v, w, h, s) {
      const r = Math.floor(v / 9);
      const q = v % 9;
      if (q == 0) return [82, 40, 26];
      let x = 0;
      for (let i = 0; x <= u; i++) {
        const b = 2 + ((R(i, r, s) * 3) | 0);
        if (u < x + b) {
          if (R(i, r, s + 1) < 0.14 || q > 4 + R(i, r, s + 2) * 4) return [140, 70, 34];
          return lv(
            one(SPINE, i, r, s + 3),
            u == x ? 4.4 : u == x + b - 1 ? 1.8 : q == 2 || q == 5 ? 4 : 3.1,
          );
        }
        x += b;
      }
    },
    bottles(u, v, w, h, s) {
      const r = Math.floor(v / 11);
      const q = v % 11;
      if (q < 1) return [86, 40, 26];
      const i = Math.floor(u / 5);
      const x = (u % 5) - 2;
      const c = one(
        [
          [70, 190, 110],
          [230, 90, 60],
          [90, 150, 230],
          [240, 190, 80],
        ],
        i,
        r,
        s,
      );
      if (q < 6 && Math.abs(x) < 2) return lv(c, x < 0 ? 4.6 : 2.6);
      if (q < 9 && x == 0) return lv(c, 3.4);
      return [176, 92, 38];
    },
    brew(u, v, w, h, s) {
      for (const [x, y, c] of [
        [5, 1, [90, 240, 120]],
        [w - 6, 1, [240, 110, 200]],
        [w / 2, 9, [90, 200, 255]],
      ]) {
        const f = flask(u, v - y, x, c);
        if (f) return f;
      }
      if (v == 9 && Math.abs(u - w / 2) < 5) return [40, 60, 40];
      const d = Math.hypot((u - w / 2) / w, (v - h * 0.4) / h);
      return mix3([176, 255, 150], [22, 92, 62], clamp(Math.floor(d * 9) / 5, 0, 1));
    },
    orb(u, v, w, h) {
      const d = Math.hypot(u - w / 2, v - 8);
      if (d < 4.6) return lv([214, 150, 255], u < w / 2 && v > 8 ? 5 : 4);
      if (v < 4 && Math.abs(u - w / 2) < 6 - v) return [58, 26, 66];
      if (Math.hypot(u - w * 0.2, v - h * 0.78) < 1.5 || Math.hypot(u - w * 0.8, v - h * 0.66) < 1.2)
        return [255, 230, 250];
      return mix3([206, 120, 246], [62, 26, 110], clamp(Math.floor(d / 3) / 5, 0, 1));
    },
    frost(u, v, w, h, s) {
      const e = Math.min(u, w - 1 - u, v, h - 1 - v);
      const n = N(u * 0.7, v * 0.7, s);
      if (e < 2 + n * 5) return n > 0.5 ? [232, 248, 255] : [168, 218, 246];
      const a = Math.abs(((u + v * 2) % 13) - 6);
      return a < 1 ? [206, 240, 255] : mix3([120, 206, 250], [40, 104, 190], Math.floor((v / h) * 4) / 4);
    },
    stage(u, v, w, h) {
      const c = Math.abs(u - w / 2) / w;
      if (c > 0.2 + (v / h) * 0.18) return lv([206, 40, 50], [1.6, 2.6, 4, 3.2][u % 4]);
      if (v > h - 5) return lv([236, 180, 80], u % 3 == 0 ? 2 : 3.6);
      return mix3([255, 236, 170], [244, 150, 64], Math.floor((v / h) * 4) / 4);
    },
    kitchen(u, v, w, h) {
      for (const [x, l] of [
        [5, 5],
        [11, 8],
        [17, 4],
        [23, 7],
      ]) {
        if (u == x && v > h - l) return [70, 34, 24];
        if (Math.hypot(u - x, (v - h + l + 2) * 1.3) < 3) return lv([110, 74, 60], u < x ? 4 : 2);
      }
      if (v < 3) return lv([150, 84, 44], v == 2 ? 4.4 : 2.4);
      return v > h * 0.55 ? [206, 104, 40] : [232, 136, 54];
    },
    arms(u, v, w, h) {
      const a = Math.abs(Math.abs(u - w / 2) - Math.abs(v - h * 0.5));
      const d = Math.hypot(u - w / 2, v - h * 0.5);
      if (d < 5) return d > 3.6 ? [240, 200, 110] : lv([170, 50, 44], u < w / 2 ? 4 : 2.6);
      if (a < 1 && d < h * 0.45) return d > h * 0.32 ? [90, 50, 34] : [250, 244, 230];
    },
    plant(u, v, w, h, s) {
      if (v < 5 && Math.abs(u - w / 2) < 3 + v * 0.4) return lv([180, 84, 50], u < w / 2 ? 4 : 2);
      for (let i = 0; i < 7; i++) {
        const a = (i - 3) * 0.42;
        const t = v - 5;
        const L = 7 + R(i, 1, s) * 7;
        if (t >= 0 && t < L && Math.abs(u - w / 2 - Math.sin(a) * t * (0.6 + t * 0.05)) < 1.3)
          return lv([64, 120, 60], i & 1 ? 3 : 1.6);
      }
    },
    glass(u, v, w, h) {
      const x = u - (w - 1) / 2;
      const y = v - (h - 1) / 2;
      const d = Math.hypot(x, y);
      const a = Math.atan2(y, x) / 6.2832 + 0.5;
      const k = d < 3.5 ? 0 : d < w * 0.33 ? 1 : 2;
      const n = [1, 8, 12][k];
      const i = Math.floor(a * n + (k == 2 ? 0.5 : 0)) % n;
      if (k && (a * n + (k == 2 ? 0.5 : 0)) % 1 < 0.7 / d + 0.03) return [26, 20, 36];
      if (Math.abs(d - 3.5) < 0.6 || Math.abs(d - w * 0.33) < 0.6) return [26, 20, 36];
      const c =
        k == 0
          ? [255, 214, 110]
          : k == 1
            ? [
                [36, 116, 240],
                [214, 44, 44],
              ][i & 1]
            : [
                [250, 160, 36],
                [34, 164, 96],
                [128, 56, 214],
              ][i % 3];
      return c.map(k => k * (y > 0 ? 0.95 : 0.72));
    },
    dark(u, v, w, h) {
      const s = (u + v) % 17;
      return s < 3 ? [86, 108, 156] : s < 4 ? [62, 80, 126] : v > h * 0.6 ? [34, 46, 82] : [26, 34, 64];
    },
  };
  const HUE = { brew: GREEN, orb: VIOLET, frost: BLUE, stage: [1, 0.36, 0.14], glass: [1, 0.6, 0.5] };
  // A window. o: arch, shut (width of the shutters), box (flowers), bars across and up, frame colour, sill
  function pane(x0, Y0, w, h, z, kind = 'warm', o = {}) {
    const F = o.f ?? 3;
    const wood = o.wood || OAK;
    const s = (x0 * 7 + Y0 * 13 + 9000) % 997;
    const inn = (u, v) => {
      if (u < 0 || v < 0 || u >= w || v >= h) return false;
      const r = w / 2;
      if (o.round) return Math.hypot(u - r + 0.5, v - r + 0.5) <= r;
      if (!o.arch || v < h - r) return true;
      return Math.hypot(u - r + 0.5, v - h + r) <= r;
    };
    if (o.shut)
      for (const d of [-1, 1])
        for (let v = -2; v < h + 2; v++)
          for (let i = 0; i < o.shut; i++) {
            const X = d < 0 ? x0 - F - 1 - i : x0 + w + F + i;
            const e = i == 0 || i == o.shut - 1 || v < 0 || v > h || Math.abs(v - h * 0.5) < 1;
            const q = ((v % 3) + 3) % 3;
            W(
              X,
              Y0 + v,
              lv(
                o.paint || TEAL,
                e ? (v == h + 1 ? 4.4 : i == 0 ? 3.6 : 3) : q == 2 ? 3.7 : q == 0 ? 1 : 2.4,
              ),
              z + 1,
              d * (i == o.shut - 1 ? 0.6 : 0),
              e ? 0.1 : 0.4,
            );
          }
    const cx = o.bx ?? (w > 30 ? 4 : 2);
    const cy = o.by ?? 1;
    for (let v = -F; v < h + F; v++)
      for (let u = -F; u < w + F; u++) {
        const X = x0 + u;
        const Y = Y0 + v;
        if (!inn(u, v)) {
          let d = 99;
          for (let a = -F; a <= F; a++)
            for (let b = -F; b <= F; b++)
              if (inn(u + a, v + b))
                d = Math.min(d, Math.max(Math.abs(a), Math.abs(b), Math.hypot(a, b) - 0.4));
          if (d > F) continue;
          const up = v >= h / 2;
          W(
            X,
            Y,
            lv(wood, d < 1.5 ? 1.6 : d < 2.5 ? (up ? 4.2 : 3) : 1.8),
            z + 1,
            u < 0 ? -0.5 : u >= w ? 0.5 : 0,
            up ? 0.5 : -0.3,
          );
          continue;
        }
        if (kind != 'glass') {
          const bx = cx > 1 && u % Math.round(w / cx) == 0 && u > 0 && u < w - 2;
          const by = cy > 0 && v == Math.round(h * (o.arch ? 0.5 : 0.56));
          if (bx || by) {
            W(X, Y, lv(wood, 1.7), z + 1);
            continue;
          }
        }
        let c = INSIDE[kind](u, v, w, h, s);
        const cu = Math.min(u, w - 1 - u);
        const top = h - 1 - v;
        const warm = !c;
        if (warm) {
          const d = Math.hypot(((u - w / 2) / w) * 1.25, (v - h * 0.42) / h);
          c = mix3([222, 96, 36], [255, 222, 128], Math.floor(clamp(1.12 - d * 1.25, 0, 1) * 5) / 5);
        }
        if (
          o.drape &&
          (cu < w * 0.13 + (top < h * 0.5 ? 2 : 0) - (Math.abs(top - h * 0.5) < 2 ? 1 : 0) ||
            top < 2 + (Math.sin(u * 0.8) > 0 ? 1 : 0))
        )
          c = lv(o.drape, u % 3 == 0 ? 2 : 3.2);
        W(X, Y, c, z, 0, 0, kind == 'dark' ? 31 : HUE[kind] || kind == 'books' ? 33 : 30);
      }
    if (kind != 'dark')
      lamp(x0 + w / 2, Y0 + h * 0.4, z + 12, HUE[kind] || WARM, Math.max(w, h) * 2.1, o.glow ?? 1.5);
    if (o.sill !== 0 && !o.round)
      for (let u = -F - 1; u < w + F + 1; u++)
        for (let i = 0; i < 3; i++)
          W(
            x0 + u,
            Y0 - F - i,
            lv(o.stone || STONE[1], i == 0 ? 4.4 : i == 1 ? 3 : 1),
            z + 2,
            0,
            i == 0 ? 0.9 : -0.2,
          );
    if (o.box) flowers(x0 - 2, w + 4, Y0 - F - 1, z + 4, s);
  }
  const flowers = (x0, w, Y, z, s) => {
    for (let x = 0; x < w; x++)
      for (let i = 0; i < 6; i++)
        W(
          x0 + x,
          Y - i,
          x % 10 == 0 ? lv(OAK, 1) : beam(x, i, 6, s & 7, [136, 84, 56]),
          z,
          0,
          i == 0 ? 0.6 : 0,
        );
    for (let i = 0; i < w * 1.3; i++)
      leafW(
        x0 - 1 + R(i, 1, s) * w,
        Y + 3 - ((R(i, 2, s) * 7) | 0) + (i > w ? 1 : 0),
        z + 0.5,
        R(i, 3, s) < 0.4 ? [78, 140, 72] : [54, 112, 64],
        1.6 + (i / w) * 1.3,
        (R(i, 4, s) * 16) | 0,
      );
    for (let i = 0; i < w * 0.4; i++)
      bloomW(x0 + R(i, 5, s) * w, Y + 3 - ((R(i, 6, s) * 6) | 0), z + 1, BLOOM[(R(i >> 1, 7, s) * 5) | 0]);
  };
  // leaf1 and bloom stand things on the ground at depth z; undo that for walls
  const leafW = (x, Y, z, c, l, k, id) => leaf1(Math.round(x), Math.round(Y + z * 2), z, c, l, k, id);
  const bloomW = (x, Y, z, c) => bloom(Math.round(x), Math.round(Y + z * 2), z, c);
  const vines = (
    n,
    x0,
    x1,
    Y0,
    Y1,
    z,
    s,
    ok,
    pal = [
      [52, 108, 68],
      [72, 130, 70],
      [186, 82, 60],
    ],
  ) => {
    const P = [];
    for (let i = 0; i < n; i++) {
      const x = x0 + R(i, 1, s) * (x1 - x0);
      const Y = Y0 + R(i, 2, s) * (Y1 - Y0);
      if (ok(x, Y)) P.push([x, Y, i]);
    }
    P.forEach(([x, Y, i], j) =>
      leafW(
        x,
        Y,
        z,
        pal[R(i, 3, s) < 0.06 ? 2 : R(i, 4, s) < 0.3 ? 1 : 0],
        1.3 + (j / P.length) * 2.1 + R(i, 5, s) * 0.6,
        (R(i, 6, s) * 16) | 0,
      ),
    );
  };
  // --- lights ---
  const lantern = (x, Y, z, c = WARM, hang = 4, glow = 1.6, r = 46) => {
    for (let i = 0; i < hang; i++) W(x, Y + 10 + i, [90, 90, 108], z);
    const hot = c.map(k => 26 + k * 215);
    const S = ['..#..', '.###.', '#####', '#ooo#', '#oOo#', '#oOo#', '#ooo#', '#####', '.###.'];
    S.forEach((r, j) => {
      for (let i = 0; i < 5; i++) {
        const k = r[i];
        if (k == '.') continue;
        W(
          x + i - 2,
          Y + 9 - j,
          k == '#'
            ? lv([104, 104, 124], i == 0 || j < 2 ? 4 : i == 4 ? 1.6 : 2.6)
            : k == 'O'
              ? [255, 232, 170]
              : hot,
          z,
          0,
          0,
          k == '#' ? 10 : 33,
        );
      }
    });
    lamp(x, Y + 5, z + 6, c, r, glow);
  };
  const sag = (x0, Y0, x1, Y1, d, f) => {
    const n = Math.ceil(Math.hypot(x1 - x0, Y1 - Y0));
    for (let i = 0; i <= n; i++) {
      const t = i / n;
      f(Math.round(x0 + (x1 - x0) * t), Math.round(Y0 + (Y1 - Y0) * t - 4 * d * t * (1 - t)), i, t);
    }
  };
  const bulbs = (x0, Y0, x1, Y1, d, z, every, pal) =>
    sag(x0, Y0, x1, Y1, d, (x, Y, i) => {
      W(x, Y, [44, 36, 48], z);
      if (i % every != every >> 1) return;
      const c = pal[((i / every) | 0) % pal.length];
      const hot = c.map(k => 40 + k * 215);
      for (const [a, b] of [
        [0, -1],
        [-1, -2],
        [0, -2],
        [1, -2],
        [-1, -3],
        [0, -3],
        [1, -3],
        [0, -4],
      ])
        W(x + a, Y + b, b == -2 && a < 1 ? [255, 236, 190] : hot, z, 0, 0, 33);
      lamp(x, Y - 3, z + 5, c, 26, 1);
    });
  const bunting = (x0, Y0, x1, Y1, d, z, pal) =>
    sag(x0, Y0, x1, Y1, d, (x, Y, i) => {
      W(x, Y, lv([200, 180, 150], 2.4), z);
      const u = (i % 11) - 5;
      const c = pal[((i / 11) | 0) % pal.length];
      for (let v = 1; v < 9 - Math.abs(u) * 1.7; v++)
        W(x, Y - v, lv(c, u < -1 ? 3.9 : u > 1 ? 2 : 3), z, u * 0.1, 0.1);
    });
  // --- little people: hands and feet given from the shoulder and hip ---
  const guy = (x, Y, z, o) => {
    const {
      top = [150, 60, 50],
      leg = [70, 62, 92],
      skin = [232, 176, 132],
      hair = [120, 66, 40],
      lean = 0,
      k = 1,
    } = o;
    const P = (a, b) => [x + a * k, Y + b * k];
    const limb = (a, b, m, w, c) => stroke(m ? [a, m, b] : [a, b], w, c, z);
    const sh = [lean, 9];
    for (const [f, d] of [
      [o.fL || [-2, -9], -1.5],
      [o.fR || [2, -9], 1.5],
    ]) {
      limb(P(d, 0), P(f[0], f[1]), f[2] !== undefined && P(f[2], f[3]), 3, leg);
      const q = P(f[0], f[1]);
      for (let i = 0; i < 4; i++)
        for (let j = 0; j < 2; j++) W(q[0] - 1 + i, q[1] - j, j ? [30, 22, 30] : [70, 46, 40], z);
    }
    const back = o.hL || [-5, 1];
    limb(
      P(sh[0] - 3, sh[1] - 1),
      P(back[0], back[1]),
      back[2] !== undefined && P(back[2], back[3]),
      2,
      lv(top, 2),
    );
    for (let v = 0; v < 10 * k; v++) {
      const c = x + (lean * v) / 9;
      for (let u = -3; u <= 3; u++)
        W(c + u, Y + v, lv(top, u == -3 ? 4 : u == 3 ? 1.6 : v < 2 ? 1.6 : 3), z, u * 0.2, 0.1);
    }
    const [hx, hy] = P(sh[0] + (o.nod || 0), 10);
    for (let v = 0; v < 7; v++)
      for (let u = -3; u <= 3; u++) {
        if ((v == 0 || v == 6) && Math.abs(u) == 3) continue;
        const h = v > 4 || (o.back ? 1 : u * (o.face || 1) < -1);
        const eye = !o.back && v == 3 && u == (o.face || 1) * 1;
        W(
          hx + u,
          hy + v,
          eye ? [40, 24, 34] : lv(h ? hair : skin, u == -3 ? 3.8 : u == 3 ? 2 : v == 6 ? 4.2 : 3),
          z,
          u * 0.2,
          v > 4 ? 0.5 : 0,
        );
      }
    const fr = o.hR || [5, 1];
    limb(P(sh[0] + 3, sh[1] - 1), P(fr[0], fr[1]), fr[2] !== undefined && P(fr[2], fr[3]), 2, top);
    for (const h of [back, fr]) {
      const q = P(h[0], h[1]);
      for (const [a, b] of [
        [0, 0],
        [1, 0],
        [0, 1],
        [1, 1],
      ])
        W(q[0] + a - 0.5, q[1] + b - 0.5, lv(skin, 3.4), z);
    }
    return { hx, hy, L: P(back[0], back[1]), R: P(fr[0], fr[1]) };
  };
  // Dark shapes behind a lit window
  const shade =
    (x0, Y0, w, h, z, id = 30) =>
    (x, Y, c = [96, 40, 24]) => {
      if (x >= x0 && x < x0 + w && Y >= Y0 && Y < Y0 + h) W(x, Y, c, z, 0, 0, id);
    };
  const chimney = (x, w, Y0, Y1, z, s, pal = BRICK, pots = 2) => {
    stone(x, x + w, Y0, Y1 - 6, z, s, pal, 4, 2, 6, 4);
    for (let Y = Y1 - 6; Y < Y1; Y++)
      for (let u = -2; u < w + 2; u++)
        W(
          x + u,
          Y,
          lv(STONE[0], Y == Y1 - 1 ? 4.8 : Y == Y1 - 6 ? 1.2 : u < 0 ? 3.8 : 3),
          z + 1,
          u < 0 ? -0.6 : u >= w ? 0.6 : 0,
          Y == Y1 - 1 ? 0.9 : 0,
        );
    for (let p = 0; p < pots; p++) {
      const a = x + ((p + 0.5) * w) / pots - 3;
      for (let v = 0; v < 8; v++)
        for (let i = 0; i < 6; i++)
          W(
            a + i,
            Y1 + v,
            lv([184, 104, 72], v == 7 ? 4.6 : v == 0 ? 1.4 : i < 2 ? 4 : i > 4 ? 1.6 : 3),
            z,
            (i - 2.5) * 0.25,
            v == 7 ? 0.9 : 0,
          );
    }
  };
  return {
    WARM,
    RED,
    GREEN,
    BLUE,
    VIOLET,
    DARK,
    BRICK,
    stone,
    planks,
    plaster,
    timber,
    hb,
    vb,
    jetty,
    slope,
    gable,
    finial,
    cone,
    round,
    pane,
    flowers,
    leafW,
    vines,
    lantern,
    sag,
    bulbs,
    bunting,
    guy,
    shade,
    chimney,
    disc,
    hbeam,
    vbeam,
    part,
  };
})();
