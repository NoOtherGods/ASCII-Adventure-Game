// Spell art: hard-edged pixels, few colors, drawn at a hand-animated pace

import { game } from '../core/game.js';
import { ox } from '../core/loop.js';
import { rnd } from '../core/util.js';

export const PAL = {
  fire: ['#22060a', '#5c0a0c', '#a01608', '#cc3c06', '#e67a0c', '#f6bc30', '#fff0b0'],
  water: ['#06143c', '#0a2c74', '#0e4cae', '#1a7cd0', '#58b8ea', '#e0f8ff'],
  ice: ['#102a66', '#1a4e9c', '#2e80c4', '#7cc4ea', '#ecfaff'],
  bolt: ['#180e66', '#2c24c0', '#246cd0', '#70ccfa', '#ffffff'],
  light: ['#7c2c06', '#bc5c08', '#dc9c20', '#fadc78', '#fffbe8'],
  dark: ['#05020c', '#16082c', '#3a1078', '#7424c0', '#c870f4'],
  soul: ['#031a12', '#06402c', '#0a7a48', '#28bc78', '#bcffdc'],
  tide: ['#032a34', '#054e5a', '#087c74', '#2cb8a2', '#c4fff0'],
};
const NZ = (() => {
  let a = Float32Array.from({ length: 4096 }, () => Math.random());
  for (let k = 0; k < 3; k++) {
    const b = new Float32Array(4096);
    for (let y = 0; y < 64; y++)
      for (let x = 0; x < 64; x++) {
        let q = 0;
        for (let v = -1; v < 2; v++)
          for (let u = -1; u < 2; u++) q += a[((y + v) & 63) * 64 + ((x + u) & 63)];
        b[y * 64 + x] = q / 9;
      }
    a = b;
  }
  let lo = 1;
  let hi = 0;
  for (const v of a) {
    lo = Math.min(lo, v);
    hi = Math.max(hi, v);
  }
  return a.map(v => (v - lo) / (hi - lo));
})();
export const nz = (x, y) => NZ[(y & 63) * 64 + (x & 63)];
export const vfx = (k, x, y, l, o) => {
  const q = { k, x: x | 0, y: y | 0, a: 0, l, s: (Math.random() * 999) | 0, ...o };
  if (game.art.length < 60) game.art.push(q);
  return q;
};
export const dot = (x, y, w, h, c) => {
  ox.fillStyle = c;
  ox.fillRect(x | 0, y | 0, w, h);
};
// Flying pixels that cool through a palette, fall, and leave a short tail
export const spray = (x, y, n, v, pal, o = {}) => {
  for (let i = 0; i < n && game.parts.length < 900; i++) {
    const a = o.a == null ? rnd(0, 6.28) : o.a + rnd(-1, 1) * (o.w || 0.5);
    const q = rnd(0.25, 1) * v;
    game.parts.push({
      x: x + rnd(-3, 3),
      y: y + rnd(-3, 3),
      vx: Math.cos(a) * q,
      vy: Math.sin(a) * q * 0.8 - (o.up || 0),
      a: 0,
      l: rnd(0.3, 0.9) * (o.l || 1),
      pal,
      z: Math.random() < 0.35 ? 2 : 1,
      gv: o.gv == null ? 90 : o.gv,
    });
  }
};
// A noisy ball of anything: hot in the middle, eaten away from the inside as it dies. pal runs cold to hot.
function puffball(x, y, r, k, pal, s, o = {}) {
  const n = pal.length;
  const R1 = Math.ceil(r);
  const sc = o.sc || 26;
  const up = (k * sc) | 0;
  const hole = Math.max(0, k - 0.3) * (o.hole == null ? 1.9 : o.hole);
  for (let v = -R1; v <= R1; v++) {
    let c0 = -1;
    let x0 = 0;
    for (let u = -R1; u <= R1 + 1; u++) {
      let c = -1;
      if (u <= R1) {
        const d = Math.hypot(u, v * (o.sq || 1.1)) / r;
        if (d < 1.15) {
          const m = nz(u * 2 + s, v * 2 + s * 3 + up);
          const h =
            1.12 - d + (m - 0.5) * 0.95 - k * 0.62 - (1 - d) * hole + ((x + u + y + v) & 1 ? 0.035 : 0);
          if (h > 0) c = Math.min(n - 1, (h * n * (o.hot || 1.12) * (1 - k * 0.45)) | 0);
        }
      }
      if (c != c0) {
        if (c0 >= 0) dot(x + x0, y + v, u - x0, 1, pal[c0]);
        c0 = c;
        x0 = u;
      }
    }
  }
}
// Pixel line, no smoothing
export const line = (x, y, X, Y, w, c) => {
  const n = Math.max(Math.abs(X - x), Math.abs(Y - y), 1) | 0;
  ox.fillStyle = c;
  for (let i = 0; i <= n; i++)
    ox.fillRect(
      Math.round(x + ((X - x) * i) / n - (w - 1) / 2),
      Math.round(y + ((Y - y) * i) / n - (w - 1) / 2),
      w,
      w,
    );
};
const oval = (x, y, r, c, gap, z = 1, ph = 0) => {
  const n = Math.max(12, (r * 7) | 0);
  ox.fillStyle = c;
  for (let i = 0; i < n; i++)
    if (!gap || ((((i + ph) / n) * gap * 2) | 0) % 2)
      ox.fillRect(
        (x + Math.cos((i / n) * 6.283) * r) | 0,
        (y + Math.sin((i / n) * 6.283) * r * 0.58) | 0,
        z,
        z,
      );
};
const SKULL = ['.#####.', '#######', '#..#..#', '#..#..#', '###.###', '.#####.', '.#.#.#.'];
const ART = {
  // under the caster
  sigil(q, k) {
    const p = PAL[q.p];
    const n = p.length;
    const r = 6 + 9 * Math.min(1, k * 3.5);
    const on = k < 0.7 || ((q.a * 20) | 0) % 2;
    if (!on) return;
    oval(q.x, q.y, r, p[n - 3], 0);
    oval(q.x, q.y, r - 3, p[n - 2], 7, 1, (q.a * 60) | 0);
    for (let i = 0; i < 6; i++) {
      const a = i * 1.047 + q.a * 3;
      const h = (2 + (1 - k) * 7) | 0;
      dot(q.x + Math.cos(a) * r, q.y + Math.sin(a) * r * 0.58 - h, 1, h, p[n - 2]);
      dot(q.x + Math.cos(a) * r, q.y + Math.sin(a) * r * 0.58 - h, 1, 1, p[n - 1]);
    }
  },
  ring(q, k) {
    const p = PAL[q.p];
    const n = p.length;
    const r = q.r * (1 - (1 - k) ** 2.4);
    oval(q.x, q.y, r, p[Math.max(0, n - 1 - ((k * n) | 0))], k > 0.5 ? 9 : 0, k < 0.55 ? 2 : 1);
    if (k < 0.6) oval(q.x, q.y, r * 0.8, p[Math.max(0, n - 3 - ((k * 2) | 0))], 6);
  },
  burst(q, k) {
    puffball(q.x, q.y - ((k * q.r * 0.35) | 0), q.r * (0.45 + 0.6 * (1 - (1 - k) ** 3)), k, PAL[q.p], q.s);
    if (k < 0.75) {
      const p = PAL[q.p];
      const n = p.length;
      for (let i = 0; i < 9; i++) {
        const a = i * 0.698 + q.s;
        const d = q.r * (0.5 + k * 0.95) * (0.8 + 0.35 * nz(i * 9, q.s));
        const z = Math.max(1, ((1 - k) * 4) | 0);
        dot(
          q.x + Math.cos(a) * d - z / 2,
          q.y - 4 + Math.sin(a) * d * 0.75 - k * 9 - z / 2,
          z,
          z,
          p[Math.max(1, n - 2 - ((k * 4) | 0))],
        );
      }
    }
  },
  comet(q) {
    const p = PAL[q.p];
    const n = p.length;
    const a = q.dir;
    const c = Math.cos(a);
    const s = Math.sin(a);
    for (let i = 11; i >= 0; i--) {
      const z = Math.max(1, (q.z || 8) * (1 - i / 12));
      const w = Math.sin(i * 1.1 - q.a * 34) * i * 0.28;
      const x = q.x - c * i * 2.6 - s * w;
      const y = q.y - s * i * 2.6 + c * w - i * 0.25;
      dot(x - z / 2, y - z / 2, Math.ceil(z), Math.ceil(z), p[Math.max(1, n - 2 - ((i / 2.4) | 0))]);
    }
    dot(q.x - 2, q.y - 3, 5, 6, p[n - 2]);
    dot(q.x - 3, q.y - 2, 7, 4, p[n - 2]);
    dot(q.x - 1, q.y - 2, 3, 4, p[n - 1]);
  },
  lance(q) {
    const p = PAL.ice;
    const c = Math.cos(q.dir);
    const s = Math.sin(q.dir);
    line(q.x - c * 13, q.y - s * 13, q.x, q.y, 1, p[1]);
    line(q.x - c * 8, q.y - s * 8, q.x + c * 2, q.y + s * 2, 4, p[2]);
    line(q.x - c * 5, q.y - s * 5, q.x + c * 5, q.y + s * 5, 2, p[3]);
    line(q.x - c * 2, q.y - s * 2, q.x + c * 8, q.y + s * 8, 1, p[4]);
  },
  jet(q, k) {
    const p = PAL[q.p];
    const c = Math.cos(q.dir);
    const s = Math.sin(q.dir);
    const head = q.len * Math.min(1, k * 2.1);
    const tail = q.len * Math.max(0, k * 1.75 - 0.75);
    for (const [w, j] of [
      [9, 0],
      [7, 1],
      [5, 2],
      [2, 4],
    ])
      for (let d = tail; d < head; d += 1) {
        const f = Math.sin(d * 0.23 - q.a * 26) * 1.8;
        const z = Math.min(
          w + 1,
          w * (0.55 + 0.7 * nz((d * 3 - q.a * 260) | 0, j * 7 + q.s)) * Math.min(1, (d - tail) / 9 + 0.3),
        );
        const u = f + (nz((d * 2 - q.a * 200) | 0, q.s + 9) - 0.5) * 2;
        dot(
          q.x + c * d - s * u - z / 2,
          q.y + s * d + c * u - z / 2,
          Math.ceil(z),
          Math.ceil(z),
          p[j + (j == 2 && ((d + q.a * 60) | 0) % 7 < 2 ? 1 : 0)],
        );
      }
    if (k < 0.62)
      for (let i = 0; i < 9; i++) {
        const a = (i - 4) * 0.36;
        const d = 3 + nz(i * 11, (q.a * 300) | 0) * 7;
        dot(
          q.x + c * head + Math.cos(q.dir + a) * d,
          q.y + s * head + Math.sin(q.dir + a) * d - 2,
          2,
          2,
          p[i % 3 ? 5 : 4],
        );
      }
  },
  // a crown of water that jumps up and drops back
  splash(q, k) {
    const p = PAL[q.p];
    const n = p.length;
    const up = Math.sin(Math.min(1, k * 1.12) * 3.14);
    const r = q.r * (0.5 + 0.55 * k);
    const N = (q.r * 4) | 0;
    for (let i = 0; i < N; i++) {
      const a = (i / N) * 6.283 - 1.57;
      const back = Math.sin(a) < 0;
      const tip = nz(i * 5, q.s);
      const h = up * q.r * (back ? 0.5 : 0.62) * (0.35 + tip * 1.1);
      for (let v = 0; v < h; v++) {
        const e = v / q.r;
        const x = q.x + Math.cos(a) * (r + e * e * 9 + e * 3);
        const y = q.y + Math.sin(a) * r * 0.5 - v;
        if (!back || v > 1)
          dot(x, y, 2, 1, p[v > h - 2 ? n - 1 : v > h * 0.6 ? n - 2 : back ? 1 : v > h * 0.25 ? n - 3 : 2]);
      }
      if (i % 5 == 0 && up > 0.3) {
        const g = k * 1.5;
        const d = r + 4 + g * 7;
        dot(
          q.x + Math.cos(a) * d,
          q.y + Math.sin(a) * d * 0.5 - q.r * (1.15 * g * (2 - g)) * (0.6 + tip * 0.7),
          2,
          2,
          p[n - 1 - (i % 2)],
        );
      }
    }
    oval(q.x, q.y, r + 3 + k * 5, p[n - 2], k > 0.35 ? 8 : 0);
  },
  // a curling wave that rolls the way it shoves
  wave(q, k) {
    const p = PAL.tide;
    const h = 15 * Math.sin(Math.min(1, k * 1.1) * 3.14);
    const sx = q.dx * k * 38;
    const sy = q.dy * k * 38;
    const nx = -q.dy;
    const ny = q.dx;
    const m = Math.hypot(nx, ny) || 1;
    for (let i = -13; i <= 13; i++) {
      const e = 1 - (i / 14) ** 2;
      const H1 = h * e * (0.8 + 0.35 * nz(i * 4 + q.s, (q.a * 90) | 0));
      const x = q.x + sx + (nx / m) * i - q.dx * (1 - e) * 7;
      const y = q.y + sy + (ny / m) * i * 0.8 - q.dy * (1 - e) * 7;
      if (H1 < 2) continue;
      dot(x - 1, y - H1, 3, H1, p[1]);
      dot(x, y - H1 * 0.8, 1, H1 * 0.8, p[((i + q.a * 24) | 0) % 4 ? 2 : 3]);
      dot(x - 1 + q.dx * 2, y - H1 - 1, 3, 3, p[4]);
      if ((i & 3) == 0) dot(x + q.dx * (5 + k * 4), y - H1 + 2, 2, 2, p[4]);
    }
  },
  // crystals grow, hold, then break
  crystals(q, k) {
    const p = PAL.ice;
    const g = Math.min(1, k * 5);
    const fade = k > 0.75;
    for (let i = 0; i < q.n; i++) {
      if (fade && nz(i * 17, q.s) < (k - 0.75) * 4) continue;
      const a = (i / q.n) * 6.283 + q.s;
      const d = q.r * (0.35 + 0.6 * nz(i * 7, q.s));
      const h = (7 + 11 * nz(i * 23, q.s + 5)) * g * (q.h || 1);
      const x = q.x + Math.cos(a) * d;
      const y = q.y + Math.sin(a) * d * 0.55;
      const l = Math.cos(a) * 0.35;
      for (let j = 0; j < h; j++) {
        const w = Math.max(1, ((1 - j / h) * 5) | 0);
        dot(x + l * j - w / 2, y - j, w, 1, p[1]);
        if (w > 1) dot(x + l * j - w / 2 + 1, y - j, w - 1, 1, p[2]);
        dot(x + l * j - w / 2 + (w > 2 ? 1 : 0), y - j, 1, 1, j > h * 0.6 ? p[4] : p[3]);
      }
    }
  },
  flake(q, k) {
    const p = PAL.ice;
    const L = q.r * Math.min(1, k * 4);
    const c = p[k < 0.3 ? 4 : k < 0.65 ? 3 : 2];
    if (k > 0.8 && ((q.a * 20) | 0) % 2) return;
    for (let i = 0; i < 6; i++) {
      const a = i * 1.047 + 0.26;
      const x = Math.cos(a);
      const y = Math.sin(a) * 0.58;
      line(q.x, q.y, q.x + x * L, q.y + y * L, 1, c);
      for (const f of [0.45, 0.72])
        for (const s of [-0.7, 0.7])
          line(
            q.x + x * L * f,
            q.y + y * L * f,
            q.x + x * L * f + Math.cos(a + s) * L * 0.24,
            q.y + y * L * f + Math.sin(a + s) * L * 0.14,
            1,
            c,
          );
    }
  },
  arrow(q) {
    const c = Math.cos(q.dir);
    const s = Math.sin(q.dir);
    line(q.x - c * 14, q.y - s * 14, q.x - c * 8, q.y - s * 8, 1, '#6a5a48');
    line(q.x - c * 9, q.y - s * 9, q.x, q.y, 1, '#d8b888');
    line(q.x - c * 2, q.y - s * 2, q.x + c * 2, q.y + s * 2, 2, '#ffffff');
    line(q.x - c * 9, q.y - s * 9, q.x - c * 7, q.y - s * 7, 3, '#e8e0d0');
  },
  star(q, k) {
    const p = PAL[q.p];
    const n = p.length;
    for (let i = 0; i < q.n; i++) {
      const a = (i / q.n) * 6.283 + q.s + q.a * (q.spin || 0);
      const long = i % 2 ? 1 : 0.55;
      const L = q.r * long * (1 - (1 - k) ** 3);
      const b = L * Math.max(0, k * 1.5 - 0.5);
      for (const [w, j] of [
        [3, n - 3],
        [1, n - 1],
      ])
        if (w == 1 || k < 0.5)
          line(
            q.x + Math.cos(a) * b,
            q.y + Math.sin(a) * b * 0.8,
            q.x + Math.cos(a) * L,
            q.y + Math.sin(a) * L * 0.8,
            w,
            p[j],
          );
    }
    if (k < 0.35) {
      const z = ((1 - k * 2.8) * 9) | 0;
      dot(q.x - z, q.y - 1, z * 2 + 1, 3, p[n - 1]);
      dot(q.x - 1, q.y - z, 3, z * 2 + 1, p[n - 1]);
    }
  },
  glint(q, k) {
    const p = PAL[q.p];
    const n = p.length;
    const z = Math.round(Math.sin(k * 3.14) * q.r);
    dot(q.x - z, q.y, z * 2 + 1, 1, p[n - 2]);
    dot(q.x, q.y - z, 1, z * 2 + 1, p[n - 2]);
    dot(q.x, q.y, 1, 1, p[n - 1]);
  },
  // ribbons of dark winding in on you
  swirl(q, k) {
    const p = PAL.dark;
    for (let i = 0; i < 6; i++)
      for (let j = 0; j < 15; j++) {
        const u = j / 15;
        const g = k * 1.5 - u * 0.5;
        if (g < 0 || g > 1) continue;
        const a = i * 1.047 + g * 5.2 + q.s;
        const d = (1 - g) * q.r + 2;
        const z = Math.max(1, ((1 - u) * 5 * Math.sin(g * 3.14) + 1) | 0);
        dot(
          q.x + Math.cos(a) * d - z / 2,
          q.y + Math.sin(a) * d * 0.7 - g * 9 - z / 2,
          z,
          z,
          p[j < 2 ? 4 : j < 5 ? 3 : j < 10 ? 2 : 1],
        );
      }
  },
  // cold green fire climbing out of the ground
  pillar(q, k) {
    const p = PAL.soul;
    const h = q.h * Math.min(1, k * 3) * (k > 0.7 ? (1 - k) / 0.3 : 1);
    for (let v = 0; v < h; v++) {
      const e = v / h;
      const w = (1 - e) ** 0.6 * q.r * (0.6 + 0.7 * nz(v * 2, (q.s + q.a * 70) | 0));
      const o = (nz((v * 2 + 40 - q.a * 60) | 0, q.s) - 0.5) * 7 * e;
      for (const [f, j] of [
        [1, 1],
        [0.72, 2],
        [0.42, 3],
        [0.18, 4],
      ]) {
        const z = w * f;
        if (z >= 0.5) dot(q.x + o - z, q.y - v, z * 2, 1, p[j]);
      }
    }
  },
  skull(q, k) {
    if (k > 0.75 && ((q.a * 24) | 0) % 2) return;
    const y = q.y - 14 - k * 22;
    const p = PAL.soul;
    SKULL.forEach((r0, j) => {
      for (let i = 0; i < 7; i++) {
        const c = r0[i] == '#';
        dot(q.x - 7 + i * 2, y + j * 2, 2, 2, c ? p[j < 2 ? 4 : 3] : p[0]);
      }
    });
  },
};
export const SCH = ['fire', 'water', 'light', 'dark', 'ice', 'bolt', 'tide', 'ice', 'soul'];
const under0 = { sigil: 1, ring: 1, flake: 1 };
const MIST = ['#26323e', '#364350', '#475562', '#586673'];
export function artItems(list, dt) {
  for (const f of game.fogs)
    list.push({
      y: 996,
      f: () => {
        const T = (performance.now() / 170) | 0;
        ox.globalAlpha = 0.5;
        puffball(f.x, f.y - 7, f.r * 1.12, 0, MIST, (f.x | 0) * 7 + T, { sq: 1.35, hot: 1.05 });
        ox.globalAlpha = 1;
      },
    });
  game.art = game.art.filter(q => (q.a += dt) < q.l);
  for (const q of game.art) {
    if (q.wait > 0) {
      q.wait -= dt;
      q.a = 0;
      continue;
    }
    list.push({
      y: under0[q.k] ? -1 : q.k == 'crystals' || q.k == 'pillar' || q.k == 'wave' ? q.y + 0.4 : 997,
      f: () => {
        const a = q.a;
        q.a = ((a * 18) | 0) / 18;
        ART[q.k](q, Math.min(1, q.a / q.l));
        q.a = a;
      },
    });
  }
}
export const twinkle = (x, y, n, r, p) => {
  for (let i = 0; i < n; i++)
    vfx('glint', x + rnd(-r, r), y + rnd(-r, r) * 0.7, rnd(0.25, 0.5), {
      p,
      r: Math.random() < 0.4 ? 4 : 2,
      wait: rnd(0.01, 0.45),
    });
};
