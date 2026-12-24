// The menu's paint box: pixels, stone, beams, slates, leaves, barrels and firs

import { N, R, clamp } from '../../core/util.js';

// Painted twice as fine as the world it's lit in. Whole shapes with a light side and a dark side, never speckle
export const Brush = (() => {
  const TW = 560;
  const TH = 448;
  const FX = 280;
  const GY = 232;
  const FZ = 44;
  const GW = 160;
  const GH = 240;
  const GX = FX - 72;
  const GT = 50;
  let A;
  let B;
  // lamps throw their colour on whatever is near them; parts are the bits that move
  let lamps = [];
  let parts = [];
  const fresh = () => {
    A = new Uint8Array(HW * HH * 4);
    B = new Uint8Array(HW * HH * 4);
    lamps = [];
    parts = [];
  };
  const HD = 2;
  const HW = TW * HD;
  const HH = TH * HD;
  const CX = FX * HD;
  const BY = GY * HD;
  const LV = [0.3, 0.5, 0.74, 1, 1.24, 1.52];
  const px1 = (x, y, c, z, Y, nx = 0, ny = 0, id = 10) => {
    x = Math.round(x);
    y = Math.round(y);
    if (x < 0 || y < 0 || x >= HW || y >= HH) return;
    const j = (y * HW + x) * 4;
    A[j] = clamp(c[0], 0, 255);
    A[j + 1] = clamp(c[1], 0, 255);
    A[j + 2] = clamp(c[2], 0, 255);
    A[j + 3] = id;
    B[j] = 128 + nx * 127;
    B[j + 1] = 128 + ny * 127;
    B[j + 2] = clamp(z + 64, 0, 255);
    B[j + 3] = clamp(Y * 2, 0, 255);
  };
  // x and Y count fine pixels from the middle of the yard and up from the ground; z is world depth
  const at1 = (x, Y, c, z, nx, ny, id) => px1(CX + x, BY + z * HD - Y, c, z, Y / HD, nx, ny, id);
  // The same, for walls: the height on the wall is the height on the screen, whatever the depth
  const W = (x, Y, c, z = 0, nx = 0, ny = 0, id = 10) => px1(CX + x, BY - Y, c, z, Y / HD, nx, ny, id);
  const lamp = (x, Y, z, c, r, i = 1) => lamps.push([CX + x, BY - Y, z, c, r, i]);
  const part = (x, Y, w, h, n, fps, draw) => parts.push({ x: CX + x, y: BY - Y - h, w, h, n, fps, draw });
  const lv = (c, l) => {
    l = clamp(l, 0, 5);
    const i = l | 0;
    const f = l - i;
    const m = LV[i] + (f ? f * (LV[i + 1] - LV[i]) : 0);
    return [
      c[0] * m + (l > 3 ? (l - 3) * 7 : 0),
      c[1] * m + (l > 3 ? (l - 3) * 4 : 0),
      c[2] * m + (l < 3 ? (3 - l) * 7 : 0),
    ];
  };
  const mix3 = (a, b, t) => [0, 1, 2].map(i => a[i] + (b[i] - a[i]) * t);
  const one = (l, x, y, s) => l[(R(x, y, s) * l.length) | 0];
  const STONE = [
    [122, 116, 128],
    [138, 122, 116],
    [106, 112, 132],
    [132, 112, 106],
    [116, 122, 124],
  ];
  const SLATE = [
    [92, 100, 128],
    [106, 98, 126],
    [84, 108, 122],
    [100, 104, 136],
    [118, 102, 118],
  ];
  const OAK = [124, 76, 50];
  const LIME = [206, 182, 146];
  const PINE = [42, 98, 92];
  const GRASS = [54, 108, 64];
  const EARTH = [132, 94, 72];
  const TEAL = [48, 112, 116];
  // Coursed stone: every block its own size, colour, worn corners, lit top edge
  function masonry(w, h, s, rh = 8, rv = 6, sw = 14, sv = 15, pal = STONE) {
    const rows = [];
    for (let y = 0, r = 0; y < h; r++) {
      const H = rh + ((R(r, 1, s) * rv) | 0);
      const cut = [];
      for (let x = -((R(r, 2, s) * sw) | 0), i = 0; x < w; i++) {
        const W = sw + ((R(i, r, s + 1) * sv) | 0);
        cut.push([x, W, i]);
        x += W;
      }
      const map = new Uint8Array(w);
      cut.forEach(([x, W], i) => {
        for (let u = Math.max(0, x); u < x + W && u < w; u++) map[u] = i;
      });
      rows.push({ y, H, cut, map });
      y += H;
    }
    return (x, Y) => {
      let q = rows[0];
      for (const r of rows)
        if (Y >= r.y) q = r;
        else break;
      x = clamp(x, 0, w - 1);
      const i = q.map[x];
      const [x0, W] = q.cut[i];
      const u = x - x0;
      const v = Y - q.y;
      const c = one(pal, i, q.y, s + 2);
      const b = Math.floor(R(i, q.y, s + 3) * 3) * 0.3 - 0.3;
      if (
        !u ||
        !v ||
        ((u == 1 || u == W - 1) && (v == 1 || v == q.H - 1) && R(u + i * 7, v + q.y, s + 4) < 0.8)
      )
        return { c: [34, 29, 40], nx: 0, ny: -0.2 };
      let l = 3 + b;
      let nx = 0;
      let ny = 0;
      if (v == q.H - 1) {
        l += 1.2;
        ny = 0.7;
      } else if (v == 1) {
        l -= 1.1;
        ny = -0.5;
      }
      if (u == 1) {
        l += 0.5;
        nx = -0.6;
      } else if (u == W - 1) {
        l -= 0.8;
        nx = 0.6;
      }
      if (!nx && !ny) {
        const n = N(x * 0.16 + i * 9, Y * 0.24, s + 5);
        l += n > 0.7 ? 0.5 : n < 0.27 ? -0.55 : 0;
        if (
          R(i, q.y, s + 6) < 0.16 &&
          Math.abs(u - W * 0.55 - Math.sin(v * 0.9) * 1.4) < 0.6 &&
          v > q.H * 0.35
        )
          l = 1.2;
      }
      return { c: lv(c, l), nx, ny };
    };
  }
  // A beam: a is along the grain, b across it
  const beam = (a, b, w, s = 0, c = OAK) => {
    let l = b == 0 ? 4.3 : b == w - 1 ? 1 : 2.8;
    if (b > 0 && b < w - 1) {
      const n = N(a * 0.05, b * 2.3 + s * 7, s);
      l += n > 0.66 ? 0.6 : n < 0.36 ? -0.8 : 0;
      const k = (((a + s * 37) % 61) + 61) % 61;
      if (k < 4 && Math.abs(b - w / 2) < 1.6) l = k == 0 || k == 3 ? 1.4 : 2.2;
    }
    return lv(c, l);
  };
  const hbeam = (x0, x1, Y, h, z, s, c) => {
    for (let x = x0; x < x1; x++)
      for (let i = 0; i < h; i++)
        at1(
          x,
          Y + h - 1 - i,
          x == x0 || x == x1 - 1 ? lv(c || OAK, 1.2) : beam(x, i, h, s, c),
          z,
          0,
          i == 0 ? 0.8 : i == h - 1 ? -0.6 : 0,
        );
  };
  const vbeam = (x, Y0, Y1, w, z, s, c) => {
    for (let Y = Y0; Y < Y1; Y++)
      for (let i = 0; i < w; i++)
        at1(x + i, Y, beam(Y, i, w, s, c), z, i == 0 ? -0.6 : i == w - 1 ? 0.6 : 0, 0);
  };
  const line1 = (x0, Y0, x1, Y1, f) => {
    const n = Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(Y1 - Y0)));
    for (let i = 0; i <= n; i++) f(x0 + ((x1 - x0) * i) / n, Y0 + ((Y1 - Y0) * i) / n, i);
  };
  // Slates with rounded lips, one row lapped over the next; v runs up the slope
  const slate = (x, v, s = 0, pal = SLATE, w = 13, h = 9, wet = 0.74) => {
    const r = Math.floor(v / h);
    const o = (r & 1) * 7 + ((R(r, 1, s) * 3) | 0);
    const X = x + 2000 + o;
    const i = Math.floor(X / w);
    const u = X % w;
    const q = v - r * h;
    const c = one(pal, i, r, s + 1);
    const m = N(x * 0.022, v * 0.05, s + 4) + (R(i, r, s + 5) - 0.5) * 0.3;
    const moss = m > wet;
    const k = moss ? [92, 118, 88] : c;
    const b = Math.floor(R(i, r, s + 2) * 3) * 0.45 - 0.45;
    const cn = Math.min(u, w - 1 - u);
    if ((q == 0 && cn < 3) || (q == 1 && cn < 1) || u == 0) return { c: lv(k, 0.6), nx: 0, ny: -0.1 };
    if (q == 0) return { c: lv(k, 1.2), nx: 0, ny: 0.1 };
    if (q == 1 || (q == 2 && cn < 2)) return { c: lv(k, 4.4 + b * 0.5), nx: 0, ny: 0.85 };
    if (q >= h - 2) return { c: lv(k, q == h - 1 ? 1 : 1.8), nx: 0, ny: 0.5 };
    return {
      c: lv(k, 2.8 + b + (u < 3 ? 0.4 : u > w - 3 ? -0.4 : 0)),
      nx: u < 2 ? -0.4 : u > w - 3 ? 0.4 : 0,
      ny: 0.72,
    };
  };
  // One leaf, a few pixels, lit from above
  const LEAF = [
    ['.ab.', 'abbc', '.cc.'],
    ['ab.', 'bbc', '.c.'],
    ['.a..', 'abbc', 'bbcc', '.cc.'],
    ['aa', 'bc'],
    ['.aab', 'abbc', 'cc..'],
  ];
  const leaf1 = (x, Y, z, c, l, k, id = 62) => {
    const g = LEAF[k % 5];
    const f = k & 8;
    g.forEach((r, j) => {
      for (let i = 0; i < r.length; i++) {
        const q = r[f ? r.length - 1 - i : i];
        if (q != '.')
          at1(
            x + i,
            Y - j,
            lv(c, l + (q == 'a' ? 1.1 : q == 'c' ? -1.1 : 0)),
            z,
            (i - 1.5) * 0.28,
            q == 'a' ? 0.8 : q == 'c' ? -0.3 : 0.35,
            id,
          );
      }
    });
  };
  const ivy = (n, x0, x1, Y0, Y1, z, s, ok) => {
    const P = [];
    for (let i = 0; i < n; i++) {
      const x = x0 + R(i, 1, s) * (x1 - x0);
      const Y = Y0 + R(i, 2, s) * (Y1 - Y0);
      if (ok(x, Y)) P.push([x | 0, Y | 0, i]);
    }
    P.forEach(([x, Y, i], j) => {
      const f = j / P.length;
      leaf1(
        x,
        Y,
        z,
        R(i, 3, s) < 0.05 ? [186, 82, 60] : R(i, 4, s) < 0.3 ? [72, 130, 70] : [52, 108, 68],
        1.3 + f * 2.1 + R(i, 5, s) * 0.6,
        (R(i, 6, s) * 16) | 0,
      );
    });
  };
  const BLOOM = [
    [236, 84, 92],
    [250, 190, 84],
    [240, 226, 232],
    [196, 120, 226],
    [255, 136, 72],
  ];
  const bloom = (x, Y, z, c) => {
    at1(x, Y, lv(c, 3.6), z, 0, 0.6, 62);
    at1(x + 1, Y, lv(c, 4.6), z, 0, 0.8, 62);
    at1(x, Y - 1, lv(c, 2.3), z, 0, 0.2, 62);
    at1(x + 1, Y - 1, lv(c, 3), z, 0, 0.3, 62);
  };
  function barrel(x, z, h = 32, w = 24) {
    for (let Y = 0; Y < h; Y++)
      for (let u = 0; u < w; u++) {
        const n = (u - w / 2 + 0.5) / (w / 2);
        const bu = 1 - Math.pow((Y - h / 2) / (h / 2), 2) * 0.14;
        if (Math.abs(n) > bu) continue;
        const m = n / bu;
        const hoop = Math.abs(Y - 6) < 1.6 || Math.abs(Y - h + 7) < 1.6;
        const st = Math.floor((Math.asin(clamp(m, -1, 1)) / 3.1416 + 0.5) * 7);
        const e =
          Math.floor((Math.asin(clamp((u + 1.5 - w / 2) / (w / 2) / bu, -1, 1)) / 3.1416 + 0.5) * 7) != st;
        const l = 3.6 - Math.abs(m + 0.25) * 2.2;
        at1(
          x + u,
          Y,
          hoop
            ? lv([112, 118, 140], l + (Y == 7 || Y == h - 6 ? 0.9 : 0))
            : lv([146, 92, 58], e ? l - 1.3 : l + (R(st, x, 3) - 0.5) * 0.6),
          z + Math.sqrt(Math.max(0, 1 - n * n)) * 2.5,
          m * 0.85,
          0,
        );
      }
    const r = w / 2 - 2;
    for (let v = -4; v <= 4; v++)
      for (let u = -r; u <= r; u++) {
        const d = (u * u) / (r * r) + (v * v) / 18;
        if (d <= 1)
          at1(
            x + w / 2 + u,
            h + v + 1,
            lv([146, 92, 58], d > 0.72 ? (v > 0 ? 3 : 4.6) : (u + 40) % 5 == 0 ? 1.6 : 2.6),
            z,
            0,
            0.9,
          );
      }
  }
  function crate(x, z, w, h, s = 0) {
    for (let Y = 0; Y < h; Y++)
      for (let u = 0; u < w; u++) {
        const m = Math.min(u, w - 1 - u, Y, h - 1 - Y);
        const dg = Math.abs(u - (Y * w) / h) < 3;
        let c;
        if (m < 4)
          c = lv([158, 108, 66], m == 0 ? 1.2 : m == 1 && (u < 2 || Y > h - 3) ? 4.4 : m == 3 ? 1.8 : 3.2);
        else if (dg) c = lv([158, 108, 66], Math.abs(u - (Y * w) / h) < 2 ? 3.4 : 1.4);
        else c = lv([124, 82, 54], Y % 7 == 0 ? 1 : Y % 7 == 6 ? 3.3 : 2.4);
        at1(x + u, Y, c, z, u < 2 ? -0.4 : u > w - 3 ? 0.4 : 0, Y > h - 3 ? 0.5 : 0);
      }
    for (let v = 0; v < 8; v++)
      for (let u = 0; u < w; u++)
        at1(x + u, h + v, lv([170, 118, 74], v == 0 ? 4.6 : v == 7 ? 1.5 : u % 9 == 0 ? 1.6 : 3), z, 0, 0.9);
    for (const [a, b] of [
      [2, 2],
      [w - 3, 2],
      [2, h - 3],
      [w - 3, h - 3],
    ])
      at1(x + a, b, [190, 190, 200], z, 0, 0.4);
  }
  // A fir: skirts of needles, each hanging tooth with a lit side and a bright tip
  function pine(x, z, H, s) {
    for (let Y = 0; Y < H * 0.2; Y++)
      for (let u = -4; u <= 4; u++)
        at1(
          x + u,
          Y,
          lv([96, 68, 56], u < -2 ? 3.6 : u > 2 ? 1.2 : N(u * 2, Y * 0.12, s) > 0.5 ? 2.8 : 1.9),
          z,
          u * 0.2,
          0,
        );
    let top = 0;
    let tx1 = x;
    const n = Math.max(6, (H / 21) | 0);
    for (let i = 0; i < n; i++) {
      const f = i / n;
      const Y0 = H * (0.09 + f * 0.8);
      const hh = H * 0.23 * (1 - f * 0.42);
      const ww = H * 0.225 * Math.pow(1 - f * 0.93, 0.86) + 3;
      const tw = 6 + (1 - f) * 4;
      const of = R(i, 1, s) * tw;
      const cx = (R(i, 2, s) - 0.5) * 4;
      for (let u = -ww | 0; u <= ww; u++) {
        const a = Math.abs(u) / ww;
        const t = (u + 400 + of) / tw;
        const ti = Math.floor(t);
        const fr = t - ti;
        const dp = (5 + R(ti, i, s + 1) * 9) * (1 - f * 0.5);
        const lo = Y0 + a * a * hh * 0.34 - dp * (1 - Math.abs(fr * 2 - 1));
        const hi = Y0 + hh * (1 - a * 0.96) + R(u >> 1, i, s + 2) * 3;
        if (!u && hi > top) {
          top = hi;
          tx1 = x + cx;
        }
        for (let Y = Math.ceil(lo); Y < hi; Y++) {
          const v = Y - lo;
          const g = v / (hi - lo);
          const st = (u * 3 + Y * 2 + ti * 5) % 7;
          let l =
            v < 2
              ? 4.3
              : v < 5
                ? 3.6 - (fr > 0.6 ? 1 : 0)
                : 2.9 - (fr > 0.55 ? 1 : 0) - g * 1.5 + (st == 0 ? 0.7 : 0);
          if (a > 0.86 && v > 2) l -= 0.5;
          l += (u / ww) * 0.5;
          at1(
            x + cx + u,
            Y,
            lv(PINE, l),
            z + (1 - a) * 4,
            clamp(u / ww, -1, 1) * 0.7,
            v < 2 ? 0.85 : 0.4,
            60,
          );
        }
      }
    }
    for (let i = 0; i < 16; i++)
      for (let u = -(i >> 2); u <= i >> 2; u++)
        at1(tx1 + u, top + 3 - i, lv(PINE, i < 4 ? 3.6 : u <= 0 ? 3.2 : 2), z, u * 0.2, 0.5, 60);
  }
  // A thick line through some points, lit along its top
  const stroke = (pts, w, c, z, id = 10) => {
    for (let k = 1; k < pts.length; k++) {
      const [x0, Y0] = pts[k - 1];
      const [x1, Y1] = pts[k];
      const up = Math.abs(Y1 - Y0) > Math.abs(x1 - x0);
      line1(x0, Y0, x1, Y1, (x, Y) => {
        for (let i = 0; i < w; i++) {
          const o = i - (w - 1) / 2;
          const l = w < 2 ? 3 : i == w - 1 ? 1.5 : i == 0 ? 4 : 3;
          if (up) W(x + o, Y, lv(c, l), z, (o / w) * 1.2, 0.1, id);
          else W(x, Y - o, lv(c, l), z, 0, -(o / w) * 1.2, id);
        }
      });
    }
  };
  const disc = (x, Y, r, f) => {
    for (let v = -Math.ceil(r); v <= r; v++)
      for (let u = -Math.ceil(r); u <= r; u++) {
        const d = Math.hypot(u, v);
        if (d <= r) f(x + u, Y + v, u, v, d);
      }
  };
  // Dark lines behind every edge, the way they'd be inked by hand
  function ink(x0, y0, w, h) {
    const o = new Uint8Array(w * h * 4);
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const j = ((y0 + y) * HW + x0 + x) * 4;
        const k = (y * w + x) * 4;
        const id = A[j + 3];
        let m = 1;
        if (id && id != 40 && id != 61 && y0 + y > 0 && y0 + y < HH - 1) {
          const z = B[j + 2] + 2;
          const f = q => A[q + 3] && A[q + 3] != 61 && A[q + 3] != 62 && B[q + 2] > z;
          if (f(j - 4) || f(j + 4) || f(j - HW * 4) || f(j + HW * 4)) m = id > 29 && id < 40 ? 0.35 : 0.42;
        }
        o[k] = A[j] * m;
        o[k + 1] = A[j + 1] * m;
        o[k + 2] = A[j + 2] * m + (m < 1 ? 5 : 0);
        o[k + 3] = id;
      }
    return o;
  }
  // Everything the lamps light up, and where the moon can't reach
  function glow() {
    const f = new Float32Array(HW * HH * 3);
    for (const [lx, ly, lz, c, r, i] of lamps) {
      const x0 = Math.max(0, Math.floor(lx - r));
      const x1 = Math.min(HW - 1, Math.ceil(lx + r));
      const y0 = Math.max(0, Math.floor(ly - r));
      const y1 = Math.min(HH - 1, Math.ceil(ly + r));
      for (let y = y0; y <= y1; y++)
        for (let x = x0; x <= x1; x++) {
          const q = y * HW + x;
          const j = q * 4;
          if (!A[j + 3]) continue;
          const dx = lx - x;
          const dY = y - ly;
          const d2 = dx * dx + dY * dY;
          if (d2 > r * r) continue;
          const dz = clamp((lz - B[j + 2] + 64) * 2, -30, 16);
          const nx = (B[j] - 128) / 127;
          const ny = (B[j + 1] - 128) / 127;
          const nz = Math.sqrt(Math.max(0, 1 - nx * nx - ny * ny));
          const l = Math.sqrt(d2 + dz * dz) + 1;
          const n = clamp(((nx * dx + ny * dY + nz * dz) / l) * 0.75 + 0.32, 0, 1);
          const e = 1 - d2 / (r * r);
          const a = (i * n * e * e) / (1 + d2 / (r * r * 0.07));
          f[q * 3] += c[0] * a;
          f[q * 3 + 1] += c[1] * a;
          f[q * 3 + 2] += c[2] * a;
        }
    }
    const o = new Uint8Array(HW * HH * 4);
    for (let y = 0; y < HH; y++)
      for (let x = 0; x < HW; x++) {
        const q = y * HW + x;
        const j = q * 4;
        for (let i = 0; i < 3; i++) o[j + i] = Math.min(255, Math.sqrt(f[q * 3 + i] / 4) * 255);
        let s = 255;
        if (A[j + 3])
          for (const d of [2, 4, 7, 11, 16]) {
            const X = x + Math.round(d * 0.6);
            if (y < d || X >= HW) break;
            const k = ((y - d) * HW + X) * 4;
            if (A[k + 3] && B[k + 2] - B[j + 2] > 1.5 + d * 0.1) {
              s = 90;
              break;
            }
          }
        o[j + 3] = s;
      }
    return o;
  }
  function bake() {
    const cut = (s, { x, y, w, h }) => {
      const o = new Uint8Array(w * h * 4);
      for (let v = 0; v < h; v++)
        o.set(s.subarray(((y + v) * HW + x) * 4, ((y + v) * HW + x + w) * 4), v * w * 4);
      return o;
    };
    const lay = (s, d, { x, y, w, h }) => {
      for (let v = 0; v < h; v++) d.set(s.subarray(v * w * 4, (v + 1) * w * 4), ((y + v) * HW + x) * 4);
    };
    const G = glow();
    const out = parts.map(p => {
      const a = cut(A, p);
      const b = cut(B, p);
      const f = [];
      for (let i = 0; i < p.n; i++) {
        p.draw(i, i / p.n);
        f.push([ink(p.x, p.y, p.w, p.h), cut(B, p)]);
        lay(a, A, p);
        lay(b, B, p);
      }
      return { x: p.x, y: p.y, w: p.w, h: p.h, fps: p.fps, f, at: -1 };
    });
    const r = { A: ink(0, 0, HW, HH), B, G, parts: out };
    A = B = null;
    return r;
  }
  return {
    TW,
    TH,
    FX,
    GY,
    FZ,
    GW,
    GH,
    GX,
    GT,
    HD,
    HW,
    HH,
    CX,
    BY,
    STONE,
    SLATE,
    OAK,
    LIME,
    PINE,
    GRASS,
    EARTH,
    TEAL,
    BLOOM,
    px1,
    at1,
    W,
    lv,
    mix3,
    one,
    lamp,
    part,
    masonry,
    beam,
    hbeam,
    vbeam,
    line1,
    stroke,
    disc,
    slate,
    leaf1,
    ivy,
    bloom,
    barrel,
    crate,
    pine,
    fresh,
    bake,
  };
})();
