// Paints a mine floor: rock, dirt, rails, water, and everything lying about

import { GHO, H, P, W, WB, box, brick, floor, lit, pal, prop, wood } from '../art/paint.js';
import { game } from '../core/game.js';
import { N, R, clamp, sh } from '../core/util.js';
import { CX, CY, FLOOR, PIT, PLANK, ROCK, WATER, planMine } from './plan.js';
import { wreckShip } from './ship.js';
import { brazier, keg } from '../rooms/kit.js';
import { rooms } from '../rooms/list.js';
import { books, flags, planks } from '../rooms/tilemap.js';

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
const TALL = 42;

rooms.push({
  name: 'The Old Mine',
  w: W,
  h: H,
  fx: 0.8,
  start: [160, 800],
  amb: [0.19, 0.2, 0.31],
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
      const v = cell(
        x + (((N(x * 0.09, y * 0.09, 3) - 0.5) * 15) | 0),
        y + (((N(x * 0.09, y * 0.09, 5) - 0.5) * 13) | 0),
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
      return { c: sh([34, 74, 84], 0.7 + 0.5 * n + (R(x >> 2, y >> 1) > 0.97 ? 0.4 : 0)), g: '~', gl: 225 };
    }
    if (p.k == 'books' && N(x * 0.06, y * 0.06, 12) < 0.72) return planks([146, 94, 62], x, y);
    if (p.k == 'flood' && N(x * 0.05, y * 0.05, 13) < 0.66) return flags([104, 118, 120], x, y, 20);
    // Flat tones with clean edges: sand in the ship's cave, trodden dirt and stone everywhere else
    const big = N(x * 0.022, y * 0.034, 2) + 0.28 * N(x * 0.07, y * 0.1, 4);
    const lay = big > 0.86 ? 1.14 : big > 0.66 ? 1 : big > 0.44 ? 0.88 : 0.76;
    const heap = N(x * 0.035, y * 0.05, 30) > 0.7 && R(x >> 1, y >> 1, 5) > 0.9;
    if (p.k == 'ship') {
      const w = y * 0.2 + N(x * 0.016, y * 0.02, 6) * 9 + 0.5 * N(x * 0.06, y * 0.05, 7);
      const crest = (w % 1) + (N(x * 0.03, Math.floor(w) * 3.1, 8) > 0.46 ? 0 : 9);
      return {
        c: sh([176, 146, 104], 0.8 * lay * (heap ? 1.25 : crest < 0.14 ? 1.2 : crest < 0.3 ? 0.84 : 1)),
        ny: crest < 0.14 ? -0.35 : crest < 0.3 ? 0.3 : 0,
        g: crest < 0.3 ? '~' : '.',
        gl: 14,
      };
    }
    const [id, e] = plate(x + 90, (y * 1.25) | 0);
    const slab = N(x * 0.03, y * 0.04, 33) > 0.52;
    const c = sh(rk(x, y), 0.92);
    return {
      c: heap
        ? sh(c, 1.25 * lay)
        : slab
          ? sh(c, e < 1.2 ? 0.5 : (0.84 + 0.1 * ((id * 3) | 0)) * (e < 3 ? 1.12 : 1))
          : sh(c, lay * 0.86),
      nx: slab ? (id - 0.5) * 0.4 : 0,
      ny: slab ? (((id * 7) % 1) - 0.5) * 0.4 : 0,
      g: heap ? 'o' : slab && e < 1.2 ? ',' : '.',
      gl: 14,
    };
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
function walls(K, rk) {
  const up = new Uint8Array(W);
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
        rockTop(base, x, y, edge ? 1.05 : 0.8),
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
  if (k == 'books' && z < 38) return books(x, z);
  if (k == 'flood') return brick([92, 112, 116], x, z, 20, 10);
  if (k != 'ship' && k != 'cave' && k != 'door' && k != 'nook') {
    // timber holding the roof up
    const u = x % 58;
    if (u < 6) return sh(POST, (u < 1 ? 0.5 : u > 4 ? 0.6 : 1) * (0.75 + 0.3 * N(x, z * 0.2, 2)));
    if (z > h - 8) return sh(POST, (z > h - 2 ? 1.2 : 0.8) * (0.75 + 0.3 * N(x * 0.12, z, 3)));
  }
  const [id, e] = plate(x + 40, (z * 1.5 + 200) | 0);
  const c = sh(base, (e < 1.2 ? 0.45 : e < 3 ? 1.1 : 0.72 + 0.12 * ((id * 4) | 0)) * (z < 4 ? 0.72 : 1));
  if (k == 'cave' && id > 0.84 && e > 1.4) return e > 5 ? [190, 140, 255, 90] : [120, 78, 214, 40];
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
      if (dryAt(K, x, y, r) && !taken.some(t => Math.hypot(t[0] - x, t[1] - y) < t[2] + (r || 9))) {
        taken.push([x, y, r || 9]);
        return [x, y];
      }
    }
    return null;
  };
  const taken = [];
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
  put(L.camp, 0, -8, 14, fire);
  // Right in the break, where the light comes down
  camp(sx, sy + 4);
  mine.fires.push([sx, sy + 4]);
  put(L.books, 30, 0, 14, brazier);
  put(L.door, -58 * f, 14, 10, (x, y) => brazier(x, y, 1));
  put(L.start, -50, -30, 10, lamp);
  put(L.start, 40, -30, 10, lamp);
  put(L.start, 20, 26, 14, cart);
  put(L.camp, 60, 20, 9, keg);
  put(L.camp, -70, 24, 9, keg);
  put(L.flood, -90, -30, 10, lamp);
  put(L.flood, 100, -20, 9, keg);
  put(L.books, -60, 20, 9, keg);
  // Somebody's been reading in here: piles of books with a candle on top, up against the shelves
  for (const [a, b] of [
    [-104, -8],
    [-52, -44],
    [4, -52],
    [66, -34],
    [108, 6],
    [-20, 40],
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
    [L.flood, 40, -44],
    [L.nook, 0, 30],
    [S, 260 * f, 130],
    [S, -200 * f, 150],
  ])
    put(p, a, b, 9, shrooms);
  const pend = [L.start, L.camp, L.flood, S, S, S, L.door];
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
  lit(x, y + 1, 15, [0.6, 0.4, 0.2], 125, R(x, 9) * 6, 'candle');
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
  prop(['b.....B', '.bb.BB.', '..bBb..', '.BB.bb.'], pal, x, y + 2, 0, 'x');
  lit(x, y, 9, [1, 0.5, 0.18], 210, 2.1, 'fire', { sz: 8, fh: 22 });
}
function lamp(x, y) {
  for (let z = 0; z < 32; z++)
    for (let k = 0; k < 3; k++)
      P(x + k - 1, y - z, sh(POST, (k ? 0.75 : 1.15) * (0.8 + 0.3 * R(k, z))), z, k - 1, 0.6, '|');
  for (let k = 0; k < 9; k++) P(x + k, y - 31, sh(POST, 0.9), 31, 0, 0.7, '-');
  prop(['.kk.', 'kyyk', 'kyyk', 'kyyk', '.kk.'], pal, x + 8, y, 23, '0');
  game.occ[y * W + x] = game.occ[y * W + x - 1] = 30;
  lit(x + 8, y + 2, 25, [1, 0.62, 0.28], 140, 1.35, 'candle');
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
  lit(x, y + 5, 12, [0.6, 0.32, 1], 135, 1.5, 'steady');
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
  lit(x, y + 3, 9, [GHO[0], 0.8, 0.9], 95, 1.1, 'steady', { near: 1 });
}
function stalagmite(x, y) {
  const h = 16 + ((R(x, y) * 16) | 0);
  for (let z = 0; z < h; z++) {
    const w = Math.max(1, (1 - z / h) * 7 + (N(z * 0.4, x) - 0.5) * 2);
    for (let k = -w | 0; k <= w; k++)
      P(
        x + k,
        y - z,
        sh([122, 112, 124], (0.95 - (k / w) * 0.3) * (0.75 + 0.35 * R(k, z))),
        z,
        k / (w + 1),
        0.7,
        'A',
      );
  }
  for (let a = -5; a < 6; a++) for (let b = -3; b < 2; b++) game.occ[(y + b) * W + x + a] = h;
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
  lit(x, y + 10, 16, [0.5, 0.86, 1], 150, 1.6, 'steady');
}
