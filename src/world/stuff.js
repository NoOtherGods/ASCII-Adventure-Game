// Breaking, burning and spilling

import { dye } from '../art/dress.js';
import { flame } from '../art/flames.js';
import { FIRE, GHO, GI, H, W, WB, pal, prop } from '../art/paint.js';
import { game } from '../core/game.js';
import { cv } from '../core/gpu.js';
import { ox } from '../core/loop.js';
import { sfx } from '../core/sound.js';
import { calm, ct, me } from '../core/state.js';
import { $, N, R, clamp, rnd } from '../core/util.js';
import { anim } from '../fight/clock.js';
import { pop } from '../fight/hurt.js';
import { all, dist } from '../fight/units.js';
import { selfy } from '../fight/words.js';
import { free, glyphs, ui, upload } from '../rooms/load.js';
import { FOOT, LIP, isUp } from '../rooms/tilemap.js';
import { HIS } from '../run/loot.js';
import { crack, goreLand } from './marks.js';
import { smokeReset, smokeStep } from './smoke.js';
import { folk, useRoom } from './things.js';
import { face, flamey, route, toggle } from './walk.js';
import { cellPx, freeze } from './water.js';
import { marksStep, wreckNear } from './wreck.js';

// Breaking, burning and spilling
// The floor is a grid of 8px cells. Each knows how well it burns, how long it has left, and if it is wet.
export const FC = 8;
export const FW = W / FC;
export const FH = H / FC;
export const GRAV = 270;
export let ice;
export let bolts = [];
export let fuel;
export let burn;
export let age;
let en;
export let wet;
export let ghost;
export let pud;
let fly = [];
export let puddles = [];
export let flash = [];
export let tips = [];

export const ci = (x, y) => (x < 0 || y < 0 || x >= W || y >= H ? -1 : ((y / FC) | 0) * FW + ((x / FC) | 0));

export const say = t => {
  t = selfy(t);
  if (game.tlog) game.tlog('say', t);
  $('tip').textContent = t;
  game.sayT = clamp(0.9 + t.length / 28, 1.8, 4.2);
  game.tipOn = false;
};
export function resetFx() {
  smokeReset();
  if (game.sayT > 0) {
    game.sayT = 0;
    $('tip').textContent = '';
  }
  const n = FW * FH;
  fuel = new Float32Array(n);
  ice = new Uint8Array(n);
  game.fogs = [];
  bolts = [];
  burn = new Float32Array(n);
  age = new Float32Array(n);
  en = new Float32Array(n);
  wet = new Uint8Array(n);
  ghost = new Uint8Array(n);
  pud = new Uint8Array(W * H);
  fly = [];
  puddles = [];
  flash = [];
  tips = [];
  for (let y = 0; y < FH; y++)
    for (let x = 0; x < FW; x++) {
      const X = x * FC + 4;
      const Y = y * FC + 4;
      const q = Y * W + X;
      fuel[y * FW + x] =
        game.occ[q] > 2 || gap0(q) || game.nrm[q * 4 + 2] > 45 || game.nrm[q * 4 + 3] > 190 || Y < WB + 2
          ? 0
          : game.room.fuel(X, Y);
    }
  if (game.room.ice)
    for (let i = 0; i < n; i++) {
      const X = (i % FW) * FC + 4;
      const Y = ((i / FW) | 0) * FC + 4;
      if (game.room.ice(X, Y) && flat(Y * W + X)) {
        cellPx(i, q => {
          if (flat(q) && game.room.ice(q % W, (q / W) | 0)) pud[q] = 2;
        });
        freeze(i);
      }
    }
  for (const [x, y, R0] of game.room.pools || []) puddles.push({ x, y, t: 1, r: R0 * 0.8, R: R0, s: x });
}
export const isWater = (x, y) => game.nrm[((y | 0) * W + (x | 0)) * 4 + 3] > 190;
export const steam = (x, y, n) => {
  for (let i = 0; i < n; i++)
    game.parts.push({
      x: x + rnd(-6, 6),
      y: y + rnd(-4, 3),
      vx: rnd(-6, 6),
      vy: rnd(-26, -9),
      a: 0,
      l: rnd(0.6, 1.5),
      s: '#c6d4da',
      z: rnd(1, 3),
    });
};
export const sparks = (x, y, n, v, g) => {
  for (let i = 0; i < n; i++) {
    const a = rnd(0, 6.28);
    game.parts.push({
      x,
      y,
      vx: Math.cos(a) * rnd(0.2, 1) * v,
      vy: Math.sin(a) * rnd(0.2, 1) * v - 14,
      a: 0,
      l: rnd(0.25, 1),
      g,
    });
  }
};
export function ignite(x, y, e, g, force) {
  const i = ci(x, y);
  if (i < 0 || gap0((y | 0) * W + (x | 0)) || burn[i] > 0 || wet[i] || game.occ[(y | 0) * W + (x | 0)] > 2)
    return;
  if (isWater(x, y)) {
    steam(x, y, 3);
    return;
  }
  if (fuel[i] <= 0) {
    if (!force) return;
    burn[i] = rnd(0.5, 1.1);
    en[i] = 0;
  } else {
    burn[i] = 1.6 + fuel[i] * rnd(1.5, 4);
    en[i] = e;
  }
  age[i] = 0;
  ghost[i] = g ? 1 : 0;
}
export function douse(x, y, r, damp = 1) {
  let n = 0;
  for (let v = -r; v <= r; v += FC)
    for (let u = -r; u <= r; u += FC)
      if (u * u + v * v * 1.6 <= r * r) {
        const i = ci(x + u, y + v);
        if (i < 0) continue;
        if (damp) wet[i] = 1;
        if (burn[i] > 0) {
          burn[i] = 0;
          n++;
          steam(x + u, y + v, 5);
        }
      }
  for (const l of game.lights)
    if (l.on && flamey(l) && l.type != 'swing' && Math.hypot(l.x - x, l.y - y) < r + 4) {
      l.on = false;
      n++;
      steam(l.x, l.y - l.z, 14);
    }
  fly.forEach(f => {
    if (f.k == 'coal' && Math.hypot(f.x - x, f.y - y) < r) f.life = 0;
  });
  ui();
  return n;
}
export function chunk(o) {
  if (fly.length < 260) fly.push({ z: 4, vx: 0, vy: 0, vz: 0, life: 9, ...o });
}
export function shards(x, y, z, cols, n) {
  for (let i = 0; i < n; i++) {
    const a = rnd(0, 6.28);
    const v = rnd(8, 72);
    chunk({
      k: 'bit',
      x,
      y,
      z: z + 2,
      vx: Math.cos(a) * v,
      vy: Math.sin(a) * v * 0.7,
      vz: rnd(20, 95),
      c: cols[i % cols.length],
      w: Math.random() < 0.35 ? 2 : 1,
    });
  }
}
// Water and oil run off the balcony and onto whoever's under it
function pour(x, t) {
  const c = t ? '#8fd0f0' : '#e8a040';
  sfx(t ? 'water' : 'whoosh', x);
  anim(0.45, () => {
    for (let i = 0; i < 4; i++)
      game.parts.push({
        x: x + rnd(-11, 11),
        y: LIP + rnd(-2, 4),
        vx: 0,
        vy: rnd(70, 120),
        a: 0,
        l: 0.42,
        s: Math.random() < 0.3 ? '#ffffff' : c,
        z: rnd(1, 3),
      });
  }).then(() => {
    spill(x, FOOT + 15, t, 10, 15);
    if (game.fight)
      for (const u of all())
        if (u.hp > 0 && !isUp(u) && u.y >= FOOT && Math.hypot(u.x - x, u.y - FOOT - 13) < 21) {
          if (t) {
            u.wet = 2;
            u.burning = 0;
            u.booze = 0;
            pop(u.x, u.y - 10, 'Soaked', '#9adcff');
          } else {
            u.booze = 1;
            pop(u.x, u.y - 10, 'Oiled', '#ffc070');
          }
        }
    if (t) douse(x, FOOT + 14, 14, 0);
  });
}
export function spill(x, y, t, n, R0) {
  if (game.room.high && R0 >= 8 && y < LIP && y + R0 > LIP - 6) pour(x, t);
  puddles.push({ x, y, t, r: 2, R: R0, s: Math.random() * 99 });
  for (let i = 0; i < n; i++) {
    const a = rnd(0, 6.28);
    const v = rnd(10, 60);
    chunk({
      k: 'drop',
      x,
      y,
      vx: Math.cos(a) * v,
      vy: Math.sin(a) * v * 0.7,
      vz: rnd(30, 100),
      c: t ? '#a9d8f0' : '#e8a040',
      t,
      w: 1,
    });
  }
}
function smash(b) {
  const water = b.t == 1;
  shards(b.x, b.y, b.z, water ? ['#d8f2ff', '#8cc4e0', '#ffffff'] : ['#5fbf74', '#2f7a48', '#c8ffd4'], 18);
  spill(b.x, b.y, b.t, 16, water ? 17 : 14);
  game.shake = Math.max(game.shake, 2);
  if (water) {
    if (douse(b.x, b.y, 27)) say('The water puts it out.');
    return;
  }
  const hot =
    game.lights.some(
      l => l.k > 0.4 && flamey(l) && l.type != 'swing' && Math.hypot(l.x - b.x, l.y - b.y) < 18,
    ) || nearFire(b.x, b.y, 16);
  if (hot) {
    puddles[puddles.length - 1].lit = 1;
    flash.push({ x: b.x, y: b.y, i: 2.6, g: 0 });
    sparks(b.x, b.y - 3, 26, 60);
    say('The booze catches fire.');
  }
}
export const nearFire = (x, y, r) => {
  for (let v = -r; v <= r; v += FC)
    for (let u = -r; u <= r; u += FC) {
      const i = ci(x + u, y + v);
      if (i >= 0 && burn[i] > 0) return true;
    }
  return false;
};
export function throwAt(t, tx, ty) {
  const x = me.x;
  const y = me.y + 1;
  const d = Math.hypot(tx - x, ty - y) || 1;
  const k = Math.min(1, 170 / d);
  const T = clamp((d * k) / 170, 0.28, 0.8);
  face(tx - x, ty - y);
  game.path = null;
  chunk({
    k: 'bottle',
    t,
    x,
    y,
    z: 12,
    vx: ((tx - x) * k) / T,
    vy: ((ty - y) * k) / T,
    vz: (GRAV * T) / 2 - 12 / T,
    w: 3,
  });
}
function kick(l) {
  let a = Math.atan2(l.by - me.y, l.bx - me.x);
  a = (Math.round(a / (Math.PI / 4)) * Math.PI) / 4;
  const dx = Math.cos(a);
  const dy = Math.sin(a);
  face(dx, dy);
  tips.push({ l, dx, dy, t: 0 });
  l.kicked = true;
  game.hold = 0.05;
  game.shake = 3;
}
function landed(q) {
  const { l, dx, dy } = q;
  const x = l.bx;
  const y = l.by;
  const on = l.k > 0.3;
  l.kick();
  game.lights = game.lights.filter(o => o != l);
  const fx = Math.round(x + dx * 8);
  const fy = Math.round(y + dy * 6);
  const side = Math.abs(dx) > 0.3;
  let rows = side
    ? ['......ss', '.....sSS', 'ssssssSS', '.....sSS', '......ss']
    : ['.sSSs.', 'ssSSss', '.ssss.', '..ss..', '..ss..', '..ss..'];
  if (dx < -0.3) rows = rows.map(v => [...v].reverse().join(''));
  if (!side && dy > 0) rows = rows.reverse();
  prop(rows, pal, fx, fy, 0, 'U');
  game.dirty = true;
  game.gdirty = 0.01;
  game.shake = 4;
  for (let i = 0; i < 34; i++) {
    const v = rnd(22, 150);
    const s = rnd(-0.42, 0.42) + Math.atan2(dy, dx);
    chunk({
      k: 'coal',
      x: x + dx * 9,
      y: y + dy * 7,
      z: 7,
      vx: Math.cos(s) * v,
      vy: Math.sin(s) * v * 0.85,
      vz: rnd(15, 85),
      g: l.g,
      hot: on,
      life: rnd(2, 5.5),
      w: Math.random() < 0.4 ? 2 : 1,
    });
  }
  if (on) {
    sparks(x + dx * 10, y - 4, 40, 70, l.g);
    flash.push({ x: x + dx * 14, y: y + dy * 12, i: 2.4, g: l.g });
    say(l.g ? 'Ghost-fire spills across the floor.' : 'Hot coals scatter across the floor.');
  }
  ui();
}
function crash(l) {
  sfx('glass', l.px);
  sfx('big', l.px);
  game.lights = game.lights.filter(o => o != l);
  const x = l.px;
  const y = l.py;
  shards(x, y, 2, ['#ffd98a', '#fff2c4', '#3a2620'], 20);
  sparks(x, y - 2, 36, 80);
  spill(x, y, 0, 14, l.big ? 26 : 15);
  if (l.k > 0.3) {
    puddles[puddles.length - 1].lit = 1;
    flash.push({ x, y, i: 3, g: 0 });
    say('The lantern smashes and the oil catches.');
  }
  game.shake = 5;
  game.hold = 0.06;
  crack(x, y, l.big ? 24 : 12, 7);
  if (l.big) wreckNear(x, y, 14);
  ui();
}
function perform(a) {
  if (!game.lights.includes(a.l) || a.l.kicked || a.l.fall) return;
  if (a.t == 'kick') kick(a.l);
  else {
    face(a.l.x - me.x, a.l.y - me.y);
    a.l.fall = 1;
    a.l.v = 0;
  }
}

export function order(t, l) {
  if (game.fight) {
    useRoom(t, l);
    return;
  }
  const reach = t == 'kick' ? 17 : 44;
  game.act = { t, l };
  if (dist(l) < reach) {
    perform(game.act);
    game.act = null;
  } else game.path = route(l.bx ?? l.x, l.by ?? l.y);
}
// Small menu over whatever was tapped
export const hide = () => {
  $('menu').hidden = true;
};
export function menu(l) {
  const m = $('menu');
  m.replaceChildren();
  const add = (t, f) => {
    const b = document.createElement('button');
    b.textContent = t;
    b.onclick = () => {
      hide();
      game.pan = null;
      f();
      cv.focus({ preventScroll: true });
    };
    m.append(b);
  };
  if (l.kick) add('Kick over', () => order('kick', l));
  else add('Cut down', () => order('cut', l));
  if (!game.fight) add(l.on ? 'Put out' : 'Light', () => toggle(l));
  const q = cv.getBoundingClientRect();
  const k = (game.scale * q.width) / cv.width;
  m.hidden = false;
  m.style.left = clamp((l.x - game.cam[0]) * k, 100, q.width - 100) + 'px';
  m.style.top = Math.max(60, (l.y - l.z - game.cam[1]) * k - 14) + 'px';
}
export function tint(i, k, c, g, gloss, fl) {
  const j = i * 4;
  game.col[j] = game.col[j] * (1 - k) + c[0] * k;
  game.col[j + 1] = game.col[j + 1] * (1 - k) + c[1] * k;
  game.col[j + 2] = game.col[j + 2] * (1 - k) + c[2] * k;
  game.nrm[j + 3] = gloss;
  game.gly[i] = GI(g);
  game.glf[i] = fl;
  game.dirty = true;
  if (!game.gdirty) game.gdirty = 0.25;
}
export const gap0 = i => game.nrm[i * 4 + 3] == 3 || game.nrm[i * 4 + 3] == 4;
export const flat = i =>
  game.nrm[i * 4 + 2] == 0 && !gap0(i) && game.nrm[i * 4 + 3] < 190 && ((i / W) | 0) >= WB;
export function fx(dt) {
  for (const q of tips) q.t += dt;
  tips = tips.filter(q => q.t < 0.17 || (landed(q), false));
  for (const l of [...game.lights])
    if (l.fall) {
      l.v += GRAV * 1.3 * dt;
      l.z -= l.v * dt;
      if (l.z <= 2) crash(l);
    }
  if (game.act && !game.path) {
    if (dist(game.act.l) < (game.act.t == 'kick' ? 24 : 60)) perform(game.act);
    game.act = null;
  }
  flash = flash.filter(f => (f.i -= dt * f.i * 5 + dt * 0.2) > 0.05);
  // anything in the air: fall, bounce, settle
  fly = fly.filter(f => {
    f.life -= dt;
    if (!f.rest) {
      const ox0 = f.x;
      const oy = f.y;
      f.x += f.vx * dt;
      f.y += f.vy * dt;
      f.vz -= GRAV * dt;
      f.z += f.vz * dt;
      const X = f.x | 0;
      const Y = f.y | 0;
      const o = X < 0 || Y < 0 || X >= W || Y >= H ? 99 : Y < WB ? 48 : game.occ[Y * W + X];
      if (o > f.z + 1 && o > 2) {
        if (f.k == 'bottle') {
          f.x = ox0;
          f.y = oy;
          smash(f);
          return false;
        }
        f.x = ox0;
        f.y = oy;
        f.vx *= -0.3;
        f.vy *= -0.3;
      }
      if (f.z <= 0 && X >= 0 && Y >= 0 && X < W && Y < H && gap0(Y * W + X)) {
        f.c = f.k == 'bit' ? '#2a3038' : f.c;
        return f.z > -110;
      }
      if (f.z <= 0) {
        f.z = 0;
        if (f.k == 'bottle') {
          smash(f);
          return false;
        }
        if (f.k == 'drop') {
          const i = (f.y | 0) * W + (f.x | 0);
          if (flat(i)) {
            pud[i] = 1;
            tint(i, 0.4, f.t ? [60, 84, 104] : [120, 72, 24], '~', 165, 1);
          }
          return false;
        }
        if (isWater(f.x, f.y)) {
          if (f.k == 'coal' && f.hot) steam(f.x, f.y, 2);
          game.parts.push({ x: f.x, y: f.y, vx: 0, vy: 0, a: 0, l: 0.6, r: 1 });
          return false;
        }
        if (f.k == 'coal' && f.hot && Math.random() < 0.5)
          ignite(f.x, f.y, rnd(0.45, 0.95), f.g, Math.random() < 0.6);
        if (f.vz < -45 && !f.gore) {
          f.vz *= -0.36;
          f.vx *= 0.5;
          f.vy *= 0.5;
          if (f.k == 'coal' && f.hot) sparks(f.x, f.y, 1, 22, f.g);
        } else {
          f.rest = 1;
          f.life = f.k == 'coal' ? f.life : 0;
        }
      }
    }
    if (f.life > 0) return true;
    const i = (f.y | 0) * W + (f.x | 0);
    if (flat(i)) {
      if (f.gore) goreLand(f);
      else if (f.k == 'coal') tint(i, 0.8, [26, 20, 22], ',', 0, 0);
      else {
        const n = parseInt(f.c.slice(1), 16);
        tint(i, 0.85, [n >> 16, (n >> 8) & 255, n & 255], "'", 150, 0);
      }
    }
    return false;
  });
  for (const f of game.fogs)
    if (Math.random() < dt * 7)
      game.parts.push({
        x: f.x + rnd(-f.r, f.r) * 0.8,
        y: f.y + rnd(-f.r, f.r) * 0.6,
        vx: rnd(-5, 5),
        vy: rnd(-7, -1),
        a: 0,
        l: rnd(1.6, 3),
        s: game.i7++ % 3 ? '#5c6c7c' : '#7f8f9c',
        z: rnd(3, 6),
      });
  bolts = bolts.filter(b => (b.l -= dt) > 0);
  // puddles creep outward and shine
  puddles = puddles.filter(q => {
    q.r += dt * (q.R - q.r) * 9 + dt * 3;
    const m = Math.ceil(q.r * 1.4);
    for (let v = -m; v <= m; v++)
      for (let u = -m; u <= m; u++) {
        const x = (q.x + u) | 0;
        const y = (q.y + v) | 0;
        const i = y * W + x;
        if (x < 0 || y < 0 || x >= W || y >= H || pud[i] > 1 || !flat(i)) continue;
        const e = q.r * (0.65 + 0.6 * N(Math.atan2(v, u) * 1.7 + q.s, q.s));
        if (u * u + v * v * 2.2 > e * e) continue;
        pud[i] = 2;
        tint(i, 0.5, q.t ? [44, 66, 88] : [104, 58, 18], '~', 168, 1);
        const c = ci(x, y);
        if (q.t) {
          wet[c] = 1;
          burn[c] = 0;
        } else if (!wet[c]) {
          fuel[c] = 1.3;
          if (q.lit) ignite(x, y, 0.8);
        }
      }
    return q.r < q.R;
  });
  // fire
  const bt = game.fight ? (game.tick > 0 ? dt * 3 : game.lock ? dt : 0) : dt;
  game.tick = Math.max(0, game.tick - dt * 3);
  let hot = 0;
  for (let i = 0; i < burn.length; i++)
    if (burn[i] > 0) {
      hot++;
      burn[i] -= bt;
      age[i] += dt;
      const cx = i % FW;
      const cy = (i / FW) | 0;
      const X = cx * FC;
      const Y = cy * FC;
      if (age[i] > 0.35 && en[i] > 0)
        for (const [u, v] of [
          [1, 0],
          [-1, 0],
          [0, 1],
          [0, -1],
        ]) {
          const nx = cx + u;
          const ny = cy + v;
          if (nx < 0 || ny < 0 || nx >= FW || ny >= FH) continue;
          const n = ny * FW + nx;
          if (burn[n] > 0 || wet[n] || fuel[n] <= 0) continue;
          const boost = fuel[n] > 1;
          if (Math.random() < bt * (boost ? 9 : 1.1 * fuel[n])) {
            const e = boost ? 0.75 : en[i] - rnd(0.42, 0.75) / fuel[n];
            if (e > 0) ignite(nx * FC + 4, ny * FC + 4, e, ghost[i]);
          }
        }
      if (age[i] > 0.3)
        for (let k = 0; k < 3; k++)
          if (Math.random() < dt * 60) {
            const q = ((Y + rnd(-1, FC + 1)) | 0) * W + ((X + rnd(-1, FC + 1)) | 0);
            if (flat(q) && fuel[i] > 0) tint(q, 0.45, [20, 14, 16], Math.random() < 0.5 ? '%' : '.', 0, 0);
          }
      if (Math.random() < dt * 1.5)
        game.parts.push({
          x: X + rnd(0, 8),
          y: Y - 4,
          vx: rnd(-6, 6),
          vy: rnd(-34, -14),
          a: 0,
          l: rnd(0.5, 1.4),
          g: ghost[i],
        });
      if (Math.random() < dt * 1.3 && game.parts.length < 420)
        game.parts.push({
          x: X + rnd(0, 8),
          y: Y - 12,
          vx: rnd(-3, 7),
          vy: rnd(-20, -10),
          a: 0,
          l: rnd(1.2, 2.6),
          s: '#3a3338',
          z: rnd(1.5, 3),
        });
      if (burn[i] <= 0) {
        fuel[i] = 0;
        for (let k = 0; k < 3; k++)
          game.parts.push({
            x: X + rnd(0, 8),
            y: Y,
            vx: rnd(-2, 4),
            vy: rnd(-13, -6),
            a: 0,
            l: rnd(1.5, 3),
            s: '#4a444a',
            z: 1,
          });
      }
    }
  marksStep(dt, folk ? folk() : []);
  smokeStep(dt);
  const m = ci(me.x, me.y);
  if (!game.fight && m >= 0 && burn[m] > 0 && !(game.sayT > 0.6)) {
    say("You're standing in the fire.");
    sparks(me.x, me.y - 6, 5, 26);
  }
  if (game.dirty) {
    upload();
    game.dirty = false;
  }
  if (game.gdirty > 0 && (game.gdirty -= dt) <= 0) {
    glyphs();
    game.gdirty = 0;
  }
  // While you're holding an aim, the line about where it goes stays put
  if (game.sayT > 0 && !(game.aiming && game.kickO) && (game.sayT -= dt) <= 0) $('tip').textContent = '';
  game.shake = Math.max(0, game.shake - dt * 14);
  // the cat wants no part of this
  if (hot && nearFire(ct.x, ct.y, 24)) {
    let x = 0;
    let y = 0;
    for (let i = 0; i < burn.length; i++)
      if (burn[i] > 0) {
        const u = ct.x - ((i % FW) * FC + 4);
        const v = ct.y - (((i / FW) | 0) * FC + 4);
        const d = u * u + v * v + 4;
        if (d < 2500) {
          x += u / d;
          y += v / d;
        }
      }
    const l = Math.hypot(x, y) || 1;
    const v = 100 * dt;
    x = (x / l) * v;
    y = (y / l) * v;
    if (free(ct.x + x, ct.y)) ct.x += x;
    if (free(ct.x, ct.y + y)) ct.y += y;
    ct.flip = x < 0 ? 1 : 0;
    ct.w += dt * 12;
    ct.f = (ct.w | 0) % 2;
    game.trail = [];
    return true;
  }
}
export function fxItems(list, t) {
  for (let i = 0; i < burn.length; i++)
    if (burn[i] > 0) {
      const X = (i % FW) * FC + 4;
      const Y = ((i / FW) | 0) * FC + 6;
      const k = Math.min(1, age[i] * 3, burn[i] * 1.1) * (fuel[i] > 1 ? 1.25 : 1);
      list.push({
        y: Y,
        f: () =>
          flame(
            {
              type: 'fire',
              x: X,
              y: Y + 4,
              z: 0,
              k: clamp(k, 0, 1.3),
              sz: 3.4 + 1.6 * R(i, 5),
              fh: 6 + 13 * R(i, 3) ** 1.5,
              g: ghost[i],
              s: i * 1.7,
            },
            t,
          ),
      });
    }
  for (const f of fly)
    list.push({
      y: f.y,
      f: () => {
        const x = f.x | 0;
        const y = (f.y - f.z) | 0;
        if (f.k == 'bottle') {
          ox.fillStyle = 'rgba(0,0,0,.45)';
          ox.fillRect(x - 1, f.y | 0, 3, 1);
          ox.save();
          ox.translate(x, y);
          ox.rotate(Math.round(t * 14) * 0.785);
          ox.fillStyle = f.t ? '#8fc8e6' : '#4fae66';
          ox.fillRect(-2, -2, 4, 5);
          ox.fillStyle = f.t ? '#d8f2ff' : '#a8e8b4';
          ox.fillRect(-1, -5, 2, 3);
          ox.restore();
          return;
        }
        if (f.k == 'coal') {
          const h = f.hot ? f.life : 0;
          ox.fillStyle =
            h > 2
              ? f.g
                ? '#b8ffec'
                : '#ffd070'
              : h > 1
                ? f.g
                  ? '#3cd0be'
                  : '#ff7a24'
                : h > 0.3
                  ? f.g
                    ? '#1a6a74'
                    : '#a02c18'
                  : '#1a1416';
        } else ox.fillStyle = f.c;
        ox.fillRect(x, y, f.w, f.w > 1 ? 2 : 1);
      },
    });
  for (const q of tips)
    list.push({
      y: q.l.by + 0.5,
      f: () => {
        const a = clamp(q.t / 0.17, 0, 1) ** 2 * 1.5;
        const x = q.l.bx;
        const y = q.l.by;
        const hx = x + q.dx * Math.sin(a) * 13;
        const hy = y - Math.cos(a) * 13 + q.dy * Math.sin(a) * 8;
        ox.strokeStyle = '#4a4048';
        ox.lineWidth = 3;
        ox.beginPath();
        ox.moveTo(x, y);
        ox.lineTo(hx, hy);
        ox.stroke();
        ox.fillStyle = '#8a7a80';
        ox.fillRect((hx - 4) | 0, (hy - 2) | 0, 8, 4);
        if (q.l.k > 0.3) {
          ox.fillStyle = q.l.g ? '#b8ffec' : '#ffd070';
          ox.fillRect((hx - 3 + q.dx * 3) | 0, (hy - 4) | 0, 6, 3);
        }
      },
    });
}
// Many burning cells share a few lights
export function fxLights(add, t) {
  if (game.run && game.fight && Math.random() < 0.05)
    for (const i of game.run.items)
      if (i.r != 'common' && i.r != 'rare' && Math.random() < 0.5) {
        const u = HIS.includes(i.s) ? game.mate : me;
        if (u && u.hp > 0 && u.x > 0)
          game.parts.push({
            x: u.x + rnd(-6, 6),
            y: u.y - rnd(0, 17),
            vx: 0,
            vy: -9,
            a: 0,
            l: 0.8,
            pal: ['#3a2010', dye(i.s), dye(i.s), '#ffffff'],
            z: 1,
            gv: -5,
          });
      }
  const m = {};
  for (let i = 0; i < burn.length; i++)
    if (burn[i] > 0) {
      const x = (i % FW) * FC + 4;
      const y = ((i / FW) | 0) * FC + 6;
      const k = Math.min(1, age[i] * 3, burn[i] * 1.1);
      const q = ((x / 48) | 0) + ',' + ((y / 40) | 0) + ',' + ghost[i];
      const o = m[q] || (m[q] = { x: 0, y: 0, w: 0, g: ghost[i] });
      o.x += x * k;
      o.y += y * k;
      o.w += k;
    }
  for (const f of flash)
    add(
      f.x,
      f.y,
      f.z || 14,
      f.r || 170,
      f.w ? (f.w == 2 ? [0.45, 0.65, 1] : [1, 0.95, 0.8]) : f.g ? GHO : FIRE,
      f.i,
      6,
    );
  Object.values(m)
    .filter(o => o.w > 0.05)
    .sort((a, b) => b.w - a.w)
    .slice(0, 7)
    .forEach((o, i) => {
      const s = 1 - Math.exp(-o.w / 5);
      add(
        o.x / o.w + calm * 3 * (N(t * 7, i) - 0.5),
        o.y / o.w + 3,
        13,
        80 + 95 * s,
        o.g ? GHO : FIRE,
        1.35 * s * (1 + calm * 0.4 * (N(t * 9, i * 7) - 0.5)),
        7,
      );
    });
}
