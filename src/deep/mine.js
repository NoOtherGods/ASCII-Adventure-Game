// Paints a mine floor: rock, dirt, rails, water, and everything lying about

import { CAN, H, P, W, WB, box, brick, floor, lit, pal, prop, wood } from '../art/paint.js';
import { game } from '../core/game.js';
import { N, R, clamp, sh } from '../core/util.js';
import { Glow } from './glow.js';
import { ground, vine } from './green.js';
import { church, library, moonHole, wayIn } from './halls.js';
import { CX, CY, FLOOR, PIT, PLANK, ROCK, WATER, planMine } from './plan.js';
import { wreckShip } from './ship.js';
import { brazier, keg } from '../rooms/kit.js';
import { rooms } from '../rooms/list.js';
import { flags, planks } from '../rooms/tilemap.js';

// Rock in flat plates with a light side and a dark side, worked out once and repeated
const PL = 384;
const plate = (() => {
  const G = 24;
  const n = PL / G;
  const o = new Float32Array(PL * PL * 2);
  const pt = [];
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) pt.push([R(x, y, 51), R(x, y, 52), R(x, y, 53)]);
  for (let y = 0; y < PL; y++)
    for (let x = 0; x < PL; x++) {
      let a = 1e9;
      let b = 1e9;
      let id = 0;
      const cx = (x / G) | 0;
      const cy = (y / G) | 0;
      for (let v = -1; v < 2; v++)
        for (let u = -1; u < 2; u++) {
          const p = pt[((cy + v + n) % n) * n + ((cx + u + n) % n)];
          const d = Math.hypot((cx + u + p[0]) * G - x, ((cy + v + p[1]) * G - y) * 1.35);
          if (d < a) {
            b = a;
            a = d;
            id = p[2];
          } else if (d < b) b = d;
        }
      o[(y * PL + x) * 2] = id;
      o[(y * PL + x) * 2 + 1] = b - a;
    }
  // [which plate, how far from its edge]
  return (x, y) => {
    const i = ((((y % PL) + PL) % PL) * PL + (((x % PL) + PL) % PL)) * 2;
    return [o[i], o[i + 1]];
  };
})();
const rockTop = (c, x, y, k) => {
  const [id, e] = plate(x, y);
  const lit1 = e < 3.4 && plate(x - 2, y - 2)[0] != id;
  const t = k * (0.62 + 0.13 * ((id * 4) | 0));
  return sh(c, e < 1.1 ? t * 0.42 : lit1 ? t * 1.42 : t);
};
export let mine = null; // the floor you're on: where everything is
const TALL = 64;

rooms.push({
  name: 'The Old Mine',
  w: W,
  h: H,
  fx: 0.8,
  start: [160, 800],
  amb: [0.15, 0.17, 0.3],
  fog: [0.05, 0.075, 0.12],
  moon: [0, 0, 0],
  md: [1, 2],
  fight: [
    [10, 50],
    [14, 50],
  ],
  fuel: (x, y) => (mine.near(x, y).k == 'books' ? 0.8 : 0.12),
  make,
});
function make() {
  Glow.clear();
  mine = planMine();
  const { M, P: L, roads, f, crack } = mine;
  const all = Object.values(L);
  mine.near = (x, y) => {
    let b = all[0];
    let d = 1e9;
    for (const p of all) {
      const q = Math.hypot((x / 16 - p.x) / p.r, (y / 16 - p.y) / p.q);
      if (q < d) {
        d = q;
        b = p;
      }
    }
    return b;
  };
  // What each pixel is. Edges wander, so nothing looks like squares
  const K = new Uint8Array(W * H);
  const cell = (x, y) => M[clamp(y >> 3, 0, CY - 1) * CX + clamp(x >> 3, 0, CX - 1)];
  for (let y = WB; y < H; y++)
    for (let x = 0; x < W; x++) {
      const k = cell(x, y);
      if (k == PLANK) {
        K[y * W + x] = k;
        continue;
      }
      // Halls keep their walls straight
      const q = all.find(
        p => p.hall && Math.abs(x / 16 - p.x) < p.r + 1.5 && Math.abs(y / 16 - p.y) < p.q + 2,
      );
      const w = q ? clamp((y / 16 - q.y - q.q + 3) / 2, 0, 1) : 1;
      const v = cell(
        x + (((N(x * 0.09, y * 0.09, 3) - 0.5) * 15 * w) | 0),
        y + (((N(x * 0.09, y * 0.09, 5) - 0.5) * 13 * w) | 0),
      );
      K[y * W + x] = v == PLANK ? PIT : v;
    }
  // Stone changes colour from one place to the next, a little at a time
  const C = new Float32Array(CX * CY * 3);
  for (let y = 0; y < CY; y++)
    for (let x = 0; x < CX; x++) {
      let n = 0;
      const o = [0, 0, 0];
      for (const p of all) {
        const w = 1 / (0.2 + Math.hypot((x / 2 - p.x) / p.r, (y / 2 - p.y) / p.q)) ** 5;
        n += w;
        for (let i = 0; i < 3; i++) o[i] += p.rk[i] * w;
      }
      for (let i = 0; i < 3; i++) C[(y * CX + x) * 3 + i] = o[i] / n;
    }
  const rk = (x, y) => {
    const i = ((y >> 3) * CX + (x >> 3)) * 3;
    return [C[i], C[i + 1], C[i + 2]];
  };
  floors(K, rk);
  rails(
    roads.filter(r => /start-camp|camp-ship|start-flood|flood-ship/.test(r.a + '-' + r.b)),
    K,
  );
  walls(K, rk);
  strew(L, f, crack, K);
  buried(K);
  // Past the edge there's only more rock
  game.farC = new Uint8Array(W * H * 4);
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      const c = rockTop([96, 90, 112], x, y, 0.5);
      game.farC.set([...c.slice(0, 3), 128], (y * W + x) * 4);
    }
}
function floors(K, rk) {
  floor(0, 0, W, H, (x, y) => {
    const k = K[y * W + x];
    if (k == ROCK) return { c: sh(rk(x, y), 0.3), g: ' ' };
    if (k == PIT) return { c: [0, 0, 0], g: ' ', gl: 3 };
    if (k == PLANK) {
      const e = K[(y + 2) * W + x] != PLANK || K[(y - 2) * W + x] != PLANK;
      const g = x % 7 < 1;
      return {
        c: g ? [26, 18, 16] : sh([150, 104, 66], (e ? 0.5 : 0.78) + 0.3 * R((x / 7) | 0, 4) + 0.1 * R(x, y)),
        g: g ? '|' : '=',
        gl: 20,
      };
    }
    const p = mine.near(x + (N(x * 0.05, y * 0.05, 8) - 0.5) * 60, y);
    if (k == WATER) {
      const n = N(x * 0.06, y * 0.09, 3);
      if (p.k == 'cave' && N(x * 0.045, y * 0.07, 41) > 0.6) {
        // ice, where it's thickest, with cracks through it
        const [id, e] = plate(x * 1.4, (y * 2) | 0);
        return {
          c: sh([150, 206, 232], e < 1.3 ? 1.25 : 0.62 + 0.2 * id),
          nx: (id - 0.5) * 0.5,
          g: '/',
          gl: 140,
        };
      }
      if (p.k == 'flood')
        return {
          c: sh([30, 78, 92], 0.74 + 0.3 * ((((x / 20) | 0) + ((y / 20) | 0)) & 1)),
          g: '~',
          gl: 225,
          f: 2,
        };
      return { c: sh([26, 78, 96], 0.7 + 0.5 * n), g: '~', gl: 225, f: 2 };
    }
    if (p.hall) {
      // The boards and the flagstones stop where the hall broke off
      const e =
        Math.max(Math.abs(x / 16 - p.x) - p.r, y / 16 - p.y - p.q + 1.2) + N(x * 0.12, y * 0.12, 12) * 1.4;
      if (e < 0.6) return p.k == 'books' ? planks([158, 100, 62], x, y) : flags([122, 130, 142], x, y, 20);
    }
    return ground(p.k, sh(rk(x, y), 1.2), x, y, mine.seed);
  });
  // The sides of the crack, going down
  for (let x = 0; x < W; x++) {
    let e = -99;
    for (let y = WB; y < H; y++) {
      if (K[y * W + x] != PIT) {
        e = y;
        continue;
      }
      const d = y - e;
      if (d > 58) continue;
      // Broken shelves, each one darker, until there's nothing to see
      const [id, q] = plate(x, (y * 1.6) | 0);
      if (d > 26 + ((id * 4) | 0) * 10) continue;
      P(
        x,
        y,
        sh(rk(x, y), (d < 3 ? 1.35 : 0.95) * (1 - d / 66) * (q < 1.4 ? 0.45 : 0.68 + 0.4 * id)),
        0,
        (id - 0.5) * 0.9,
        0.8,
        '%',
        4,
      );
    }
  }
}
// The rock's full of things too: roots, old bones, seams of ore, and the front doors of whoever lives in there
function buried(K) {
  const rock = (x, y, a, b) => {
    for (const [u, v] of [
      [0, 0],
      [-a, 0],
      [a, 0],
      [0, -b],
      [0, b],
    ])
      if (y + v < 0 || y + v >= H || x + u < 0 || x + u >= W || K[((y + v) | 0) * W + ((x + u) | 0)] != ROCK)
        return false;
    return true;
  };
  const dot = (x, y, c, g = '#') => {
    x |= 0;
    y |= 0;
    if (x < 1 || y < 1 || x >= W - 1 || y >= H - 1) return;
    const i = (y * W + x) * 4;
    P(x, y, c, game.nrm[i + 2] ?? 0, 0, 0, g);
  };
  mine.homes = [];
  const seen = [];
  for (let i = 0; i < 900; i++) {
    const x = (R(i, 101, mine.seed) * W) | 0;
    const y = (R(i, 102, mine.seed) * H) | 0;
    const kind = R(i, 103);
    if (!rock(x, y, 26, 26) || !rock(x, y + 60, 8, 1) || seen.some(q => Math.hypot(q[0] - x, q[1] - y) < 46))
      continue;
    seen.push([x, y]);
    if (kind < 0.24 && mine.homes.every(h => Math.hypot(h[0] - x, h[1] - y) > 90)) {
      // a round door with a window, a step and a lamp
      for (let b = -9; b < 6; b++)
        for (let a = -10; a < 11; a++) {
          const d = Math.hypot(a, b * 1.15);
          if (d > 9.6) continue;
          const win = Math.hypot(a, b + 2) < 3.4;
          dot(
            x + a,
            y + b,
            d > 7.6
              ? sh([150, 124, 104], a + b < 0 ? 1.2 : 0.7)
              : win
                ? a == 0 || b == -2
                  ? [70, 44, 30]
                  : [255, 196, 92, 190]
                : sh(
                    [
                      [150, 62, 52],
                      [58, 116, 96],
                      [74, 90, 160],
                    ][i % 3],
                    a % 4 == 0 ? 0.6 : 1,
                  ),
            win ? '0' : 'H',
          );
        }
      dot(x + 5, y + 1, [255, 224, 130, 120]);
      for (let a = -7; a < 8; a++)
        for (let b = 6; b < 9; b++) dot(x + a, y + b, sh([140, 130, 136], b == 6 ? 1.2 : 0.7));
      mine.homes.push([x, y]);
      Glow.lamp(x, y + 60, 70, [1, 0.6, 0.24], 80, 0.7, { soft: 4, air: 0.3 });
    } else if (kind < 0.62) {
      // roots, reaching down
      let X = x;
      const lean = R(i, 104) - 0.5;
      for (let k = 0; k < 26; k++) {
        X += lean + (N(k * 0.3, i) - 0.5) * 1.8;
        for (let w = 0; w < (k < 9 ? 3 : k < 18 ? 2 : 1); w++)
          dot(X + w, y - 13 + k, sh([132, 98, 78], w ? 0.7 : 1.2), '|');
        if (k % 7 == 6)
          for (let q = 1; q < 6; q++)
            dot(X + (i % 2 ? q : -q), y - 13 + k + q * 0.6, sh([132, 98, 78], 0.95), '/');
      }
    } else if (kind < 0.72) {
      // a curled-up fossil
      for (let k = 0; k < 90; k++) {
        const g = k * 0.17;
        const m = 1 + k * 0.095;
        dot(x + Math.cos(g) * m, y + Math.sin(g) * m * 0.85, sh([200, 190, 176], k % 6 < 1 ? 0.6 : 1), '@');
      }
    } else if (kind < 0.8) {
      // somebody very big
      for (let k = -14; k < 15; k++) dot(x + k, y + Math.sin(k * 0.14) * 3, [204, 196, 180], '=');
      for (let k = -12; k < 13; k += 4)
        for (let q = 0; q < 8 - Math.abs(k) * 0.25; q++)
          dot(x + k + q * 0.4, y + 2 + q + Math.sin(k * 0.14) * 3, sh([196, 188, 172], 1 - q * 0.06), '|');
    } else {
      // a pocket of ore
      const c = [
        [255, 190, 80],
        [90, 220, 220],
        [190, 120, 255],
      ][i % 3];
      for (let k = 0; k < 9; k++) {
        const a = x + (R(i, k, 5) - 0.5) * 24;
        const b = y + (R(i, k, 6) - 0.5) * 16;
        dot(a, b, [...sh(c, 1.1).slice(0, 3), 70], '*');
        dot(a + 1, b, sh(c, 0.7));
        dot(a, b + 1, sh(c, 0.5));
      }
    }
  }
}
function rails(roads, K) {
  for (const { l } of roads) {
    let run = 0;
    for (let i = 1; i < l.length; i++) {
      const [a, b] = l[i - 1];
      const [c, d] = l[i];
      const n = Math.ceil(Math.hypot(c - a, d - b) * 2);
      const ux = ((d - b) / n) * 2;
      const uy = ((a - c) / n) * 2;
      for (let j = 0; j < n; j++, run += 0.5) {
        const X = a + ((c - a) * j) / n;
        const Y = b + ((d - b) * j) / n;
        // stretches of it have gone missing
        if (N(run * 0.012, l.length, 31) > 0.68) continue;
        const tie = run % 9 < 2.6;
        for (let w = tie ? -9 : -6; w <= (tie ? 9 : 6); w += 0.5) {
          const rail = Math.abs(Math.abs(w) - 5.4) < 0.7;
          if (!tie && !rail) continue;
          const x = (X + ux * w) | 0;
          const y = (Y + uy * w * 0.8) | 0;
          if (K[y * W + x] != FLOOR) continue;
          if (rail) P(x, y, sh([150, 146, 158], 0.8 + 0.3 * R(x, y)), 0, 0, 0, '=', 90);
          else if (game.nrm[(y * W + x) * 4 + 3] != 90)
            P(x, y, sh([98, 68, 48], 0.7 + 0.4 * R((run / 9) | 0, 3)), 0, 0, 0, '-', 10);
        }
      }
    }
  }
}
// Rock never hides the floor behind it: it only gets tall once there's room to
// How far into the rock each spot is, so it can go dark behind the edges and leave the caves standing out
function depth(K) {
  const d = new Uint8Array(CX * CY).fill(60);
  for (let y = 0; y < CY; y++)
    for (let x = 0; x < CX; x++) if (K[(y * 8 + 4) * W + x * 8 + 4] != ROCK) d[y * CX + x] = 0;
  const ease1 = (x, y, a, b) => {
    const v = (d[clamp(y + b, 0, CY - 1) * CX + clamp(x + a, 0, CX - 1)] || 0) + 1;
    if (v < d[y * CX + x]) d[y * CX + x] = v;
  };
  for (let y = 0; y < CY; y++)
    for (let x = 0; x < CX; x++) (ease1(x, y, -1, 0), ease1(x, y, 0, -1), ease1(x, y, -1, -1));
  for (let y = CY - 1; y >= 0; y--)
    for (let x = CX - 1; x >= 0; x--) (ease1(x, y, 1, 0), ease1(x, y, 0, 1), ease1(x, y, 1, 1));
  return d;
}
const deepAt = (d, x, y) => {
  const X = clamp(x / 8 - 0.5, 0, CX - 1.01);
  const Y = clamp(y / 8 - 0.5, 0, CY - 1.01);
  const i = (Y | 0) * CX + (X | 0);
  const u = X % 1;
  const v = Y % 1;
  return (d[i] * (1 - u) + d[i + 1] * u) * (1 - v) + (d[i + CX] * (1 - u) + d[i + CX + 1] * u) * v;
};
const into = (d, x, y) => clamp(1.15 - deepAt(d, x, y) * 0.11, 0.5, 1);
const dusk = (c, d, x, y) => {
  const k = clamp(deepAt(d, x, y) * 0.12, 0, 0.75);
  return [c[0] * (1 - k) + 58 * k, c[1] * (1 - k) + 62 * k, c[2] * (1 - k) + 112 * k];
};
function walls(K, rk) {
  const up = new Uint8Array(W);
  const deep = depth(K);
  for (let y = WB; y < H; y++)
    for (let x = 0; x < W; x++) {
      const k = K[y * W + x];
      if (k != ROCK) {
        up[x] = 0;
        continue;
      }
      if (up[x] < 200) up[x]++;
      const rough = ((plate(x, y)[0] * 3) | 0) * 3;
      const h = Math.min(TALL - 6 + rough, up[x] < 3 ? 3 : up[x] - 1);
      game.occ[y * W + x] = h;
      const base = rk(x, y);
      const edge = up[x] < 60 && up[x] > h;
      const id = plate(x, y)[0];
      P(
        x,
        y - h,
        rockTop(dusk(base, deep, x, y), x, y, (edge ? 1.15 : 0.95) * into(deep, x, y - h)),
        h,
        (id - 0.5) * 0.9,
        (((id * 7) % 1) - 0.5) * 0.9,
        R((x / 6) | 0, (y / 8) | 0) < 0.6 ? '#' : '%',
      );
      if (y + 1 >= H || K[(y + 1) * W + x] == ROCK) continue;
      const p = mine.near(x, y);
      for (let z = 0; z < h; z++) {
        const nx = clamp((N(x * 0.14 + 0.2, z * 0.1, 18) - N(x * 0.14, z * 0.1, 18)) * 4, -0.7, 0.7);
        P(x, y - z, cliff(p.k, base, x, z, h), z, nx, 0.85, z % 8 < 1 ? '=' : '#');
      }
    }
}
const POST = [140, 98, 62];
function cliff(k, base, x, z, h) {
  if (k != 'books' && z > 4) {
    const v = vine(k, x, z, h);
    if (v) return v;
  }
  if (k == 'books') return z < 14 ? brick([128, 112, 106], x, z, 14, 7) : wood([112, 72, 48], z * 0.6, x, 3);
  if (k == 'flood') return brick([128, 132, 146], x, z, 20, 10);
  if (k != 'ship' && k != 'cave' && k != 'door' && k != 'nook') {
    // timber holding the roof up
    const u = x % 58;
    if (u < 6) return sh(POST, (u < 1 ? 0.5 : u > 4 ? 0.6 : 1) * (0.75 + 0.3 * N(x, z * 0.2, 2)));
    if (z > h - 8) return sh(POST, (z > h - 2 ? 1.2 : 0.8) * (0.75 + 0.3 * N(x * 0.12, z, 3)));
  }
  const [id, e] = plate(x + 40, (z * 1.5 + 200) | 0);
  const c = sh(base, (e < 1.2 ? 0.45 : e < 3 ? 1.1 : 0.72 + 0.12 * ((id * 4) | 0)) * (z < 4 ? 0.72 : 1));
  // seams of crystal: a bright edge, a deep middle
  if (k == 'cave' && id > 0.8 && e > 1.2) {
    const top = plate(x + 40, ((z + 2) * 1.5 + 200) | 0)[0] != id;
    return e < 2.6 ? (top ? [206, 170, 246, 26] : [126, 84, 190, 8]) : [82, 58, 134, 4];
  }
  return c;
}
const dryAt = (K, x, y, r = 9) => {
  for (const [a, b] of [
    [0, 0],
    [-r, 0],
    [r, 0],
    [0, -r],
    [0, r],
  ])
    if (K[((y + b) | 0) * W + ((x + a) | 0)] != FLOOR) return false;
  return true;
};
function strew(L, f, crack, K) {
  const px = (p, dx, dy) => [(p.x * 16 + 8 + dx) | 0, (p.y * 16 + 11 + dy) | 0];
  // Look around a spot for dry ground, so nothing ends up inside a wall
  const spot = (p, dx, dy, r) => {
    for (let i = 0; i < 60; i++) {
      const a = i * 2.4;
      const [x, y] = px(p, dx + Math.cos(a) * i * 1.6, dy + Math.sin(a) * i * 1.2);
      if (Math.abs(x - mine.shipAt[0]) < 200 && y > mine.shipAt[1] - 96 && y < mine.shipAt[1] + 40) continue;
      if (dryAt(K, x, y, r) && !taken.some(t => Math.hypot(t[0] - x, t[1] - y) < t[2] + (r || 9))) {
        taken.push([x, y, r || 9]);
        return [x, y];
      }
    }
    return null;
  };
  const taken = [];
  mine.shipAt = [0, -999];
  const put = (p, dx, dy, r, make1) => {
    const s = spot(p, dx, dy, r);
    if (s) make1(...s);
    return s;
  };
  const S = L.ship;
  const [sx, sy] = px(S, -4 * 16 * f, -30);
  // Whatever's under the ship stays clear
  for (let i = -170; i <= 170; i += 20) taken.push([sx + i, sy, 40]);
  wreckShip(sx, sy, f);
  mine.shipAt = [sx, sy];
  mine.fires = [];
  const fire = (x, y) => {
    camp(x, y);
    mine.fires.push([x, y]);
  };
  church(L.flood, K, f, taken);
  library(L.books, K, f, taken);
  wayIn(L.start, K);
  put(L.camp, 0, -8, 14, fire);
  // Somebody's camped by the ice
  const cosy = put(L.cave, -74 * f, 18, 16, fire);
  if (cosy) bedroll(cosy[0] - 26 * f, cosy[1] + 14, K);
  const at1 = (p, dx, dy) => [p.x * 16 + 8 + dx, p.y * 16 + 8 + dy];
  moonHole(...at1(L.cave, 70 * f, 30), 62, 3.2, 3);
  moonHole(...at1(L.camp, 60 * f, 10), 30, 4.4, 9, 1.6);
  moonHole(...at1(L.nook, 0, 6), 34, 5, 5);
  moonHole(sx + 6, sy + 24, 74, 1.3, 7, 3);
  moonHole(...at1(S, -330 * f, 40), 44, 1.8, 12, 2.4);
  // Cold light along the backs of the caves, so the rock behind everything shows
  for (const [p, c, i, n] of [
    [S, [0.26, 0.44, 1], 0.8, 7],
    [L.cave, [0.5, 0.26, 1], 0.7, 4],
    [L.camp, [1, 0.46, 0.18], 0.7, 3],
    [L.start, [0.3, 0.46, 1], 0.6, 2],
    [L.nook, [0.16, 0.6, 0.8], 0.8, 2],
    [L.door, [0.24, 0.5, 1], 0.9, 3],
  ])
    for (let k = 0; k < n; k++) {
      const u = ((k + 0.5) / n) * 2 - 1;
      const [x, y] = at1(p, u * p.r * 15, -Math.sqrt(1 - u * u * 0.9) * p.q * 16 + 44);
      Glow.lamp(x | 0, y | 0, 58, c, 215, i, { soft: 12, air: 0.25 });
    }
  // Right in the break, where the light comes down
  camp(sx, sy + 4);
  mine.fires.push([sx, sy + 4]);
  put(L.door, -58 * f, 14, 10, (x, y) => brazier(x, y, 1));
  put(L.start, -50, -30, 10, lamp);
  put(L.start, 40, -30, 10, lamp);
  put(L.start, 20, 26, 14, cart);
  put(L.camp, 60, 20, 9, keg);
  put(L.camp, -70, 24, 9, keg);
  put(L.books, -60, 50, 9, keg);
  put(L.books, 70, 56, 9, keg);
  // Somebody's been reading in here: piles of books with a candle on top, up against the shelves
  for (const [a, b] of [
    [-136, -40],
    [-84, -56],
    [88, -56],
    [138, -36],
    [-130, 58],
    [20, 62],
  ])
    put(L.books, a, b, 7, pile);
  for (const [a, b] of [
    [-250, 90],
    [-120, 100],
    [40, 90],
    [140, 60],
    [-300, 10],
    [90, 150],
  ])
    put(S, a * f, b, 9, keg);
  for (const [a, b] of [
    [-330, 60],
    [150, 120],
    [330, -40],
    [-60, 150],
  ])
    put(S, a * f, b, 11, lamp);
  for (const [p, a, b, n] of [
    [L.cave, -90, -30, 5],
    [L.cave, 20, -60, 6],
    [L.cave, 100, 10, 4],
    [L.cave, -10, 50, 5],
    [L.nook, 20, -20, 4],
    [L.nook, -40, 14, 3],
    [S, 330 * f, 60, 5],
    [S, -340 * f, -70, 4],
  ])
    put(p, a, b, 12, (x, y) => crystals(x, y, n));
  for (const [p, a, b] of [
    [L.cave, 60, 50],
    [L.cave, -60, 40],
    [L.cave, 130, 40],
    [L.cave, 20, 90],
    [L.nook, 0, 30],
    [S, 260 * f, 130],
    [S, -200 * f, 150],
  ])
    put(p, a, b, 9, shrooms);
  const pend = [
    L.start,
    L.camp,
    L.camp,
    L.cave,
    L.cave,
    L.cave,
    L.cave,
    L.cave,
    L.cave,
    S,
    S,
    S,
    S,
    S,
    L.door,
    L.nook,
  ];
  pend.forEach((p, i) => put(p, (R(i, 41) - 0.5) * p.r * 24, (R(i, 42) - 0.5) * p.q * 22, 10, stalagmite));
  litter(K, sx, sy);
  const [dx, dy] = spot(L.door, 0, -14, 16) || px(L.door, 0, 0);
  door(dx, dy);
  mine.door = [dx, dy + 14];
  mine.spot = spot;
  mine.crackX = crack * 16;
}
const BITS = {
  plank: [['bBBBbBBBBb', '.bbbbbbb..'], { b: [92, 60, 40], B: [150, 104, 66] }],
  plank2: [['......bB', '....bBb.', '..bBb...', 'bBb.....'], { b: [92, 60, 40], B: [150, 104, 66] }],
  coins: [['...yY..', '.yYyyY.', 'yYyyYyY'], { y: [255, 206, 92, 40], Y: [206, 140, 48] }],
  skull: [['.www.', 'wwwww', 'wkwkw', '.www.', '.w.w.'], { w: [222, 212, 186], k: [40, 30, 36] }],
  shell: [['.pP.', 'pPpP', '.pp.'], { p: [232, 168, 160], P: [255, 214, 200] }],
  star: [['..o..', 'ooOoo', '.oOo.', 'o...o'], { o: [226, 110, 70], O: [255, 160, 104] }],
  bottle: [
    ['..kGGGg', 'wGGGGg.', '..ggg..'],
    { G: [92, 170, 130], g: [44, 104, 86], w: [236, 226, 196], k: [130, 90, 60] },
  ],
  rope: [['.rRRr.', 'Rr..rR', 'RrRRrR', '.rRRr.'], { r: [140, 108, 72], R: [196, 160, 110] }],
  crate: [
    ['bBBBBBBb', 'BbbbbbbB', 'bBBBBBBb', 'kbkkkkbk', 'bBBbbBBb', 'bBbBBbBb', 'bbBBBBbb', 'kkkkkkkk'],
    { b: [120, 80, 50], B: [178, 126, 78], k: [58, 38, 30] },
  ],
  pick: [
    ['.sSSs....', 's...bs...', '.....b...', '......b..', '.......b.'],
    { s: [120, 120, 136], S: [190, 194, 210], b: [134, 92, 58] },
  ],
  ore: [
    ['..sS..', '.sSys.', 'sSySsS', 'ssSsss'],
    { s: [84, 80, 96], S: [126, 122, 140], y: [255, 190, 84, 60] },
  ],
};
// Things that came down with the ship, thickest round the wreck, and what the miners put down
function pile(x, y) {
  prop(
    [
      '....w......',
      '....w......',
      '...www.....',
      '..RrrrrrR..',
      '..pppppppR.',
      '.GggggggG..',
      '.pppppppp..',
      '..YyyyyyyY.',
      '..ppppppppY',
      '.BbbbbbbbB.',
      '.pppppppppB',
    ],
    {
      w: [250, 240, 214],
      R: [196, 74, 60],
      r: [146, 48, 46],
      G: [74, 150, 110],
      g: [48, 104, 82],
      Y: [214, 160, 70],
      y: [160, 112, 48],
      B: [86, 116, 190],
      b: [58, 78, 140],
      p: [226, 212, 176],
    },
    x,
    y,
    0,
    '=',
  );
  Glow.lamp(x, y + 1, 17, CAN, 105, 0.8, { soft: 4 });
}
function litter(K, sx, sy) {
  const SEA = [
    'plank',
    'plank2',
    'coins',
    'skull',
    'shell',
    'star',
    'bottle',
    'rope',
    'crate',
    'plank',
    'shell',
  ];
  const PIT1 = ['pick', 'ore', 'ore', 'plank', 'rope', 'crate'];
  for (let i = 0; i < 520; i++) {
    const x = (R(i, 61, mine.seed) * W) | 0;
    const y = (WB + 30 + R(i, 62, mine.seed) * (H - WB - 60)) | 0;
    if (!dryAt(K, x, y, 11)) continue;
    const sea = mine.near(x, y).k == 'ship';
    if (sea && R(i, 63) < Math.hypot(x - sx, (y - sy) * 1.4) / 420) continue;
    if (Math.abs(x - sx) < 190 && Math.abs(y - sy) < 44) continue;
    const l = sea ? SEA : PIT1;
    const [rows, col] = BITS[l[(R(i, 64) * l.length) | 0]];
    prop(R(i, 65) < 0.5 ? rows : rows.map(q => [...q].reverse().join('')), col, x, y, 0, '%');
  }
}
function camp(x, y) {
  for (let i = 0; i < 11; i++) {
    const a = (i / 11) * 6.28;
    const X = (x + Math.cos(a) * 11) | 0;
    const Y = (y + Math.sin(a) * 7) | 0;
    prop(['.ss.', 'ssss', 'SSss'], { s: [118, 112, 122], S: [84, 78, 90] }, X, Y, 0, 'o');
  }
  // logs to sit on
  for (const s of [-1, 1])
    box(
      x + s * 27 - 9,
      y - 2,
      19,
      7,
      7,
      (a, z) =>
        a - x - s * 27 < -7 ? sh([214, 160, 104], z == 3 ? 0.7 : 1) : wood([128, 84, 54], z * 2, a, 5),
      (a, b) => wood([158, 106, 66], b * 2, a, 5),
      { gf: '=', gt: '=' },
    );
  // low enough that they don't throw a shadow right across the room
  for (let b = -2; b < 5; b++)
    for (const s of [-1, 1]) for (let a = -9; a < 10; a++) game.occ[(y + b) * W + x + s * 27 + a] = 3;
  Glow.lamp(x, y + 8, 22, [1, 0.5, 0.2], 270, 1.7, { soft: 6, air: 0.3 });
  prop(['b.....B', '.bb.BB.', '..bBb..', '.BB.bb.'], pal, x, y + 2, 0, 'x');
  lit(x, y, 9, [1, 0.5, 0.18], 210, 2.1, 'fire', { sz: 10, fh: 30 });
}
function bedroll(x, y, K) {
  for (let v = 0; v < 17; v++)
    for (let u = 0; u < 36; u++) {
      if (K[((y + v) | 0) * W + ((x + u - 18) | 0)] != FLOOR) continue;
      const e = u < 2 || v < 2 || v > 14;
      P(
        x + u - 18,
        y + v,
        sh(
          u > 26 ? [226, 208, 172] : e ? [96, 34, 46] : (u >> 2) % 3 ? [172, 52, 58] : [232, 140, 72],
          0.85 + 0.2 * R(u, v),
        ),
        0,
        0,
        0,
        '=',
      );
    }
}
function lamp(x, y) {
  for (let z = 0; z < 32; z++)
    for (let k = 0; k < 3; k++)
      P(x + k - 1, y - z, sh(POST, (k ? 0.75 : 1.15) * (0.8 + 0.3 * R(k, z))), z, k - 1, 0.6, '|');
  for (let k = 0; k < 9; k++) P(x + k, y - 31, sh(POST, 0.9), 31, 0, 0.7, '-');
  prop(['.kk.', 'kyyk', 'kyyk', 'kyyk', '.kk.'], pal, x + 8, y, 23, '0');
  game.occ[y * W + x] = game.occ[y * W + x - 1] = 30;
  lit(x + 8, y + 2, 25, [1, 0.62, 0.28], 140, 1, 'candle');
}
function crystals(x, y, n) {
  for (let i = 0; i < n; i++) {
    const dx = ((i - (n - 1) / 2) * 6) | 0;
    const h = (12 + R(x, i) * 20) | 0;
    const rows = [];
    for (let k = 0; k < h; k++)
      rows.push(
        k == 0 ? '..V..' : k < 3 ? '.VVv.' : k == h - 1 ? '.Vvp.' : (k + i) % 5 == 4 ? 'VVvpp' : 'VVvvp',
      );
    prop(rows, pal, x + dx, y + (i & 1 ? 3 : 0), 0, '♦');
  }
  for (let a = -n * 3; a < n * 3; a++) for (let b = -3; b < 3; b++) game.occ[(y + b) * W + x + a] = 12;
  Glow.lamp(x, y + 7, 15, [0.62, 0.26, 1], 118, 1.25, { soft: 9, air: 1 });
}
function shrooms(x, y) {
  for (const [a, b, big] of [
    [0, 0, 1],
    [8, 4, 0],
    [-7, 5, 0],
  ])
    prop(
      big ? ['..MMM..', '.MmmmM.', 'mmmmmmm', '...w...', '...w...', '...w...'] : ['.MM.', 'mmmm', '.ww.'],
      pal,
      x + a,
      y + b,
      0,
      '♣',
    );
  Glow.lamp(x, y + 4, 9, [0.08, 0.85, 0.95], 84, 0.9, { soft: 6, air: 0.9 });
}
function stalagmite(x, y) {
  // Built up in dripping skirts, lit down the left side
  const h = 26 + ((R(x, y) * 30) | 0);
  const r = 7 + h * 0.13;
  for (let z = 0; z < h; z++) {
    const t = z / h;
    const step = (z + ((x * 7) % 5)) % 7;
    const w = Math.max(0.6, (1 - t) * r * (0.78 + (7 - step) * 0.05) + (N(z * 0.4, x) - 0.5) * 1.6);
    for (let k = -w | 0; k <= w; k++) {
      const u = k / (w + 0.5);
      const drip = step == 0 || (step == 1 && R(x + k, (z / 7) | 0) > 0.5);
      const tone = u < -0.55 ? 1.35 : u < 0.1 ? 1.05 : u < 0.6 ? 0.76 : 0.52;
      P(x + k, y - z, sh([150, 124, 122], tone * (drip ? 0.55 : step == 6 ? 1.2 : 1)), z, u, 0.7, 'A', 30);
    }
  }
  for (let a = -r | 0; a <= r; a++) for (let b = -4; b < 2; b++) game.occ[(y + b) * W + x + a] = h;
}
function cart(x, y) {
  box(
    x - 12,
    y - 8,
    25,
    13,
    15,
    (a, z) =>
      z < 5
        ? Math.hypot(((a - x + 40) % 14) - 6, z - 2) < 3.4
          ? [70, 66, 78]
          : [18, 14, 18]
        : z % 5 == 0
          ? [60, 54, 62]
          : sh([140, 126, 128], 0.7 + 0.3 * N(a * 0.3, z, 3)),
    (a, b) => (R(a >> 1, b >> 1) > 0.86 ? [255, 206, 96, 60] : sh([86, 72, 66], 0.6 + 0.5 * R(a, b))),
    { gf: '#', gt: '*' },
  );
}
// A door with nothing round it. Light comes out from under it
function door(x, y) {
  box(
    x - 15,
    y - 5,
    31,
    6,
    44,
    (a, z) => {
      const u = Math.abs(a - x);
      if (u > 11 || z > 38) return wood([190, 132, 78], a, z, 3);
      if (u > 10 || z > 37 || z < 1) return [190, 240, 255, 240];
      if (Math.hypot(a - x - 7, z - 18) < 1.8) return [255, 220, 120, 60];
      const pn = u > 2 && u < 9 && ((z > 5 && z < 16) || (z > 21 && z < 34));
      return sh([54, 118, 128], (pn ? 0.72 : 1.05) * (0.85 + 0.2 * N(a, z * 0.2, 4)));
    },
    () => [208, 150, 92],
    { gf: 'H', gt: '=' },
  );
  lit(x, y + 10, 16, [0.5, 0.86, 1], 120, 0.8, 'steady');
  // It's lit from the other side, and that light gets out
  Glow.cast(
    [x, y + 3, 19],
    [11, 0, 0],
    [0, 0, 18],
    [0, -1, 0.3],
    7,
    22,
    36,
    (a, b) => {
      const e = a < 2 || a > 19 || b > 33;
      return e ? [200, 244, 255] : b % 16 < 2 || a == 10 ? null : [70, 150, 170];
    },
    { soft: 0.015, air: 2 },
  );
  Glow.lamp(x, y + 8, 30, [0.4, 0.8, 1], 210, 0.6);
}
