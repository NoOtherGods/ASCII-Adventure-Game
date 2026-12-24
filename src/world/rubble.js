// What's left of furniture

import { H, P, W, WB } from '../art/paint.js';
import { game } from '../core/game.js';
import { N, R, rnd, sh } from '../core/util.js';
import { dab, keepU } from './marks.js';
import { FC, FW, age, burn, gap0 } from './stuff.js';

const PALE = [255, 226, 168];
function lump(x, y, a, o) {
  const { L, wd, th = 2, z = 0, tip = 0, c, inside: ok, top, kind = 1, g = '=' } = o;
  const ca = Math.cos(a);
  const sa = Math.sin(a);
  const sq = 0.72;
  const px = new Map();
  const R0 = Math.ceil(Math.max(L, wd) + 2);
  for (let v = -R0; v <= R0; v++)
    for (let u = -R0; u <= R0; u++) {
      const e = u * ca + v * sa;
      const f = -u * sa + v * ca;
      const q = ok(e, f);
      if (!q) continue;
      const h = Math.max(0, z + (e + L) * tip);
      const X = Math.round(x + u);
      const Y = Math.round(y + v * sq);
      const k = X + ',' + Math.round(Y - h);
      const old = px.get(k);
      if (!old || old.Y < Y) px.set(k, { X, Y, h, e, f, q });
    }
  // shadow first, then the edge, then the top
  for (const p0 of px.values())
    for (let i = 0; i <= 1 + (p0.h > 3); i++)
      dab(p0.X + 1 + i + p0.h * 0.35, p0.Y + th + i * 0.5, [7, 5, 8], 0.5, null);
  const put1 = (X, Y, h, cc, nx, ny) => {
    X |= 0;
    Y |= 0;
    if (X < 0 || Y < WB || X >= W || Y >= H) return;
    const i = Y * W + X;
    if (game.occ[i] > 2 || gap0(i) || (game.nrm[i * 4 + 2] > 9 && !game.rub[i])) return;
    P(X, Y, cc, Math.max(1, h), nx, ny, g, 18);
    game.rub[i] = kind;
    keepU(i);
  };
  for (const p0 of px.values()) {
    const sy = Math.round(p0.Y - p0.h);
    if (!px.has(p0.X + ',' + (sy + 1)))
      for (let t = 1; t <= th + 1; t++)
        put1(
          p0.X,
          sy + t,
          p0.h,
          t > th ? [16, 10, 12] : sh(p0.q == 2 ? PALE : c, p0.q == 2 ? 0.62 : 0.34 - 0.04 * t),
          0,
          0.9,
        );
    if (!px.has(p0.X - 1 + ',' + sy)) put1(p0.X - 1, sy, p0.h, [20, 12, 14], -0.6, 0.2);
    if (!px.has(p0.X + 1 + ',' + sy)) put1(p0.X + 1, sy, p0.h, [20, 12, 14], 0.6, 0.2);
    if (!px.has(p0.X + ',' + (sy - 1))) put1(p0.X, sy - 1, p0.h, [24, 15, 15], 0, -0.5);
  }
  for (const p0 of px.values()) {
    const sy = Math.round(p0.Y - p0.h);
    const up = !px.has(p0.X + ',' + (sy - 1));
    put1(
      p0.X,
      sy,
      p0.h + 1,
      p0.q == 2 ? sh(PALE, 0.92 + 0.16 * Math.random()) : top ? top(p0.e, p0.f, up) : sh(c, up ? 1.35 : 1),
      0,
      0,
    );
  }
}
// A snapped board: grain runs along it, the broken end is jagged and pale inside
const board = (x, y, a, L, wd, o = {}) => {
  const s = Math.random() * 99;
  const c = o.c || [150, 94, 54];
  const two = o.two;
  lump(x, y, a, {
    L,
    wd,
    th: 2,
    ...o,
    c,
    inside: (e, f) => {
      if (Math.abs(f) > wd) return 0;
      const j = L - 1 - 3.6 * R((f + 20) | 0, s | 0) * (o.jag ?? 1);
      const j2 = two ? L - 1 - 3 * R((f + 40) | 0, s | 0) : L - 0.5;
      return e > j || e < -j2 ? 0 : e > j - 1.7 || (two && e < -j2 + 1.7) ? 2 : 1;
    },
    top: (e, f, up) =>
      sh(
        c,
        (up ? 1.4 : 1) *
          (0.82 +
            0.24 * N(e * 0.12 + s, f * 1.3, 3) +
            (Math.abs(f) < 0.6 && R(e | 0, s | 0) < 0.7 ? -0.2 : 0.06)),
      ),
  });
};
// Part of a round top: planks across it, split along a ragged line
const roundTop = (x, y, a, r, cut, o = {}) => {
  const s = Math.random() * 99;
  const c = o.c || [212, 150, 94];
  lump(x, y, a, {
    L: r,
    wd: r,
    th: 3,
    ...o,
    c,
    inside: (e, f) => {
      if (e * e + f * f > r * r) return 0;
      const j = cut + 2.6 * (N(f * 0.55 + s, s, 2) - 0.5) * 2 + ((((f + 40) | 0) >> 2) & 1 ? 1.6 : 0);
      return e < j ? 0 : e < j + 1.3 ? 2 : 1;
    },
    top: (e, f, up) => {
      const seam = (((f + 60) % 5) + 5) % 5 < 1;
      const rim = e * e + f * f > (r - 1.8) ** 2;
      return sh(c, rim ? 1.36 : seam ? 0.5 : 0.86 + 0.26 * N(e * 0.13 + s, f * 1.1, 3));
    },
  });
};
const bookBit = (x, y, a, c, o = {}) => {
  if (o.open) {
    lump(x, y, a, {
      L: 5,
      wd: 3.4,
      th: 1,
      c: [214, 202, 172],
      g: '▒',
      inside: (e, f) => Math.abs(e) <= 4.5 && Math.abs(f) <= 3,
      top: (e, f) =>
        Math.abs(e) < 0.7
          ? [120, 104, 84]
          : ((f + 9) | 0) % 2 && Math.abs(e) > 1.2 && Math.abs(e) < 4
            ? [196, 182, 150]
            : [244, 236, 214],
      ...o,
    });
    return;
  }
  lump(x, y, a, {
    L: 4,
    wd: 2.6,
    th: 3,
    c: [226, 214, 184],
    g: '=',
    inside: (e, f) => Math.abs(e) <= 3.6 && Math.abs(f) <= 2.3,
    top: (e, f, up) =>
      e < -2.6 ? sh(c, 0.62) : Math.abs(e + 0.6) < 0.6 ? [222, 180, 92] : sh(c, up ? 1.35 : 1),
    ...o,
  });
};
const stoneBit = (x, y, r, c, z = 0) => {
  const s = Math.random() * 99;
  lump(x, y, rnd(0, 6), {
    L: r,
    wd: r,
    th: Math.max(2, (r * 0.8) | 0),
    z,
    c,
    kind: 2,
    g: r > 3 ? 'o' : '·',
    inside: (e, f) => Math.hypot(e, f * 1.15) < r * (0.72 + 0.4 * N(Math.atan2(f, e) * 1.4 + s, s, 2)),
    top: (e, f, up) => sh(c, (up ? 1.3 : 1.02) + 0.2 * (R(e | 0, f | 0) - 0.5)),
  });
};
export function rubble(o, w, cx, cy, W2, H2) {
  const c = w.c;
  const at = (u, v) => [cx + u, cy + v];
  const J = n => rnd(-n, n);
  const splints = n => {
    for (let i = 0; i < n; i++) {
      const [X, Y] = at(J(W2 * 0.72 + 4), J(H2 * 0.7 + 4));
      const a = J(3);
      const L = rnd(1.5, 4);
      for (let t = -L; t < L; t += 0.7) {
        dab(X + Math.cos(a) * t + 1, Y + Math.sin(a) * t * 0.7 + 1, [9, 6, 9], 0.5, null);
        const q = dab(
          X + Math.cos(a) * t,
          Y + Math.sin(a) * t * 0.7,
          sh(t > L - 1 ? PALE : c[i % c.length], 1.1),
          1,
          0,
        );
        if (q) game.rub[((Y + Math.sin(a) * t * 0.7) | 0) * W + ((X + Math.cos(a) * t) | 0)] = 1;
      }
    }
  };
  if (o.k == 'table') {
    splints(9);
    board(...at(-4, -8), 0.12 + J(0.15), 13, 2.2, { c: c[3], two: 1 });
    roundTop(...at(-12 + J(2), 0), 3.3 + J(0.25), 15, -2.5, { tip: 0.07 });
    roundTop(...at(13 + J(2), 1), -0.25 + J(0.25), 15, -1.5, { tip: 0.1, z: 1 });
    board(...at(-1, 8), 0.22 + J(0.15), 14, 2.3, { c: c[0], z: 1 });
    board(...at(2, -1), -0.75 + J(0.2), 13, 2.3, { c: c[2], z: 4, two: 1 });
    board(...at(-17, 10), -0.35 + J(0.2), 8, 2, { c: c[1] });
    board(...at(20, 10), 2.7 + J(0.2), 8, 2, { c: c[1], z: 1 });
  } else if (o.k == 'stool') {
    splints(5);
    board(...at(-7, 3), 0.5 + J(0.4), 6.5, 1.4, { c: c[1] });
    roundTop(...at(-2, -1), J(0.6), 7.5, -3, { th: 2, tip: 0.08 });
    board(...at(6, 2), -0.7 + J(0.4), 7, 1.5, { c: c[1], two: 1 });
    board(...at(1, 5), 0.1 + J(0.3), 6.5, 1.4, { c: c[2], z: 1 });
  } else if (o.k == 'pew') {
    splints(14);
    board(...at(-W2 * 0.25, -3), 0.14 + J(0.1), W2 * 0.27, 2.6, { c: c[0], tip: 0.16 });
    board(...at(W2 * 0.27, -2), 3 + J(0.12), W2 * 0.25, 2.6, { c: c[0], tip: 0.22 });
    board(...at(-W2 * 0.12, 4), -0.28 + J(0.1), W2 * 0.3, 2.1, { c: c[2], z: 1, two: 1 });
    board(...at(W2 * 0.25, 5), 0.5 + J(0.15), W2 * 0.2, 2, { c: c[1], z: 1 });
    board(...at(-W2 * 0.42, 5), 1.2, 6, 1.8, { c: c[1] });
    board(...at(W2 * 0.02, 0), -1 + J(0.3), 8, 1.5, { c: c[2], z: 4, two: 1 });
  } else if (o.k == 'books') {
    const wd = [168, 112, 70];
    const n = Math.round(W2 / 16);
    for (let i = 0; i < n; i++) {
      const u = -W2 / 2 + 8 + i * 16;
      board(...at(u + J(3), -4 + J(2)), (i & 1 ? 0.35 : -0.3) + J(0.15), 10, 2.1, {
        c: wd,
        tip: i & 1 ? 0.3 : 0.1,
        two: 1,
      });
      board(...at(u + J(4), 5 + J(2)), J(0.7), 8, 1.7, { c: [146, 94, 58] });
    }
    const l = [];
    for (let i = 0; i < n * 7; i++) l.push([J(W2 * 0.6), J(H2 * 0.65), i]);
    for (const [u, v, i] of l.sort((p, q) => p[1] - q[1]))
      bookBit(...at(u, v), J(3), c[2 + (i % 4)], {
        open: i % 4 == 0,
        z: Math.abs(u) < W2 * 0.35 && Math.abs(v) < 5 ? rnd(0, 4) : 0,
      });
  } else {
    for (let i = 0; i < 9; i++) stoneBit(...at(J(W2 * 0.62), J(H2 * 0.7)), rnd(1.2, 2.4), c[i % 3]);
    const n = Math.round(W2 / 6);
    for (let i = 0; i < n; i++)
      stoneBit(
        ...at(-W2 * 0.45 + (i * W2 * 0.9) / (n - 1 || 1) + J(2), J(H2 * 0.3)),
        rnd(3.6, 6.2),
        c[i % 3],
        i % 3 ? 0 : 2,
      );
  }
}
// Pieces blacken as they burn, with glowing edges that die down
export function charBits(dt) {
  if (!game.rub) return;
  for (let i = 0; i < burn.length; i++)
    if (burn[i] > 0 && age[i] > 0.25) {
      const x = (i % FW) * FC;
      const y = ((i / FW) | 0) * FC;
      for (let k = 0; k < 9; k++)
        if (Math.random() < dt * 60) {
          const X = (x + rnd(-1, 9)) | 0;
          const Y = (y + rnd(-8, 8)) | 0;
          const q = Y * W + X;
          if (X < 0 || Y < WB || X >= W || Y >= H || game.rub[q] != 1) continue;
          const j = q * 4;
          const hot = Math.random() < 0.05;
          for (let e = 0; e < 3; e++) game.col[j + e] = game.col[j + e] * 0.84 + [30, 23, 25][e] * 0.16;
          if (hot && game.embers.length < 260) game.embers.push({ x: X, y: Y, a: 0, l: rnd(4, 11) });
          keepU(q);
          game.dirty = true;
        }
    }
}
