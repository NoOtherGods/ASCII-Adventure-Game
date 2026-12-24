// Wrecking things

import { Blaze } from '../art/blaze.js';
import { W } from '../art/paint.js';
import { SHOW } from '../core/flags.js';
import { game } from '../core/game.js';
import { ox } from '../core/loop.js';
import { sfx } from '../core/sound.js';
import { N, rnd } from '../core/util.js';
import { refresh } from '../fight/turn.js';
import {
  WRECK,
  char1,
  crack,
  dab,
  gapTo,
  hotWas,
  inside,
  keepU,
  letter,
  pris,
  splat,
  stain,
  touched,
  wallCrack,
} from './marks.js';
import { charBits, rubble } from './rubble.js';
import { FC, FW, age, burn, ci, flat, fuel, ignite, isWater, pud, shards, sparks, wet } from './stuff.js';

// ---- Wrecking things ----
export function wreck(o, x, y, A) {
  if (!game.decor.includes(o)) return;
  game.decor = game.decor.filter(q => q != o);
  const w = WRECK[o.k];
  const cx = (o.x0 + o.x1) / 2;
  const cy = (o.y0 + o.y1) / 2;
  for (const [i, b] of o.s) {
    const h = game.nrm[i * 4 + 2];
    const X = i % W;
    const Y = (i / W) | 0;
    const in0 = X >= o.x0 - 1 && X <= o.x1 + 1;
    if (in0 && Y >= o.y0 - 1 && Y <= o.y1 + 1) game.occ[i] = b[8];
    if (h > 0 && in0 && Y + h >= o.y0 - 1 && Y + h <= o.y1 + 1) {
      game.col.set(b.slice(0, 4), i * 4);
      game.nrm.set(b.slice(4, 8), i * 4);
      game.gly[i] = b[9];
      game.glf[i] = b[10];
      const j = i * 4;
      for (let q = 0; q < 4; q++) pris[j + q] = b[q];
      keepU(i);
    }
  }
  game.lights = game.lights.filter(l => {
    const on = l.type == 'candle' && l.x >= o.x0 - 1 && l.x <= o.x1 + 1 && l.y >= o.y0 - 1 && l.y <= o.y1 + 2;
    if (on && l.on) sparks(l.x, l.y - l.z, 8, 30);
    return !on;
  });
  const W2 = o.x1 - o.x0;
  const H2 = o.y1 - o.y0;
  const hx = c => '#' + c.map(v => v.toString(16).padStart(2, '0')).join('');
  shards(cx, cy, 8, w.c.map(hx), Math.min(46, 16 + W2));
  sfx('big', cx);
  sfx(w.m == 'stone' ? 'shatter' : 'hit', cx);
  if (o.k == 'table') sfx('glass', cx);
  game.shake = Math.max(game.shake, 6);
  const push0 = A == null ? [0, 0] : [Math.cos(A) * 8, Math.sin(A) * 5];
  rubble(o, w, cx + push0[0] * 0.5, cy + push0[1] * 0.5, W2, H2);
  // What is left of wood and paper burns
  if (w.m != 'stone')
    for (let Y = o.y0; Y <= o.y1 + 3; Y += 6)
      for (let X = o.x0; X <= o.x1; X += 6) {
        const i = ci(X, Y);
        if (i >= 0 && !wet[i]) fuel[i] = Math.max(fuel[i], w.m == 'paper' ? 0.98 : 0.9);
      }
  if (w.m == 'paper')
    for (let i = 0; i < 34; i++)
      game.parts.push({
        x: cx + rnd(-0.5, 0.5) * W2,
        y: cy - rnd(4, 26),
        vx: rnd(-24, 24),
        vy: rnd(-30, -4),
        gv: 26,
        a: 0,
        l: rnd(0.8, 2),
        pal: ['#6a6252', '#b0a68c', '#e8dfc4', '#fff8e4'],
        z: rnd(1, 3),
      });
  for (let i = 0; i < 14; i++)
    game.parts.push({
      x: cx + rnd(-0.5, 0.5) * W2,
      y: cy + rnd(-6, 4),
      vx: rnd(-26, 26),
      vy: rnd(-20, -4),
      a: 0,
      l: rnd(0.6, 1.5),
      s: w.m == 'stone' ? '#8a9298' : '#8a7260',
      z: rnd(2, 4),
    });
  touched();
  game.gdirty = 0.02;
  if (o.k == 'table')
    for (const q of game.decor.filter(
      q => q.k == 'stool' && gapTo(o, (q.x0 + q.x1) / 2, (q.y0 + q.y1) / 2) < 14,
    ))
      wreck(q);
}
export const wreckNear = (x, y, r) => {
  if (SHOW.wreck)
    for (const o of [...game.decor])
      if (gapTo(o, x, y) < r) wreck(o, x, y, Math.atan2((o.y0 + o.y1) / 2 - y, (o.x0 + o.x1) / 2 - x));
};
// Someone who got launched comes down
export function thud(u, q) {
  const c = Math.cos(q.A || 0);
  const s = Math.sin(q.A || 0);
  if (q.hit == 'fall' || q.hit == 'drop') return;
  if (q.hit == 'wall' && q.d) wallCrack(u.x, u.y, ...q.d);
  crack(u.x, u.y, q.hit ? 17 : 14, q.hit ? 7 : 6);
}
// Wood and books that sit in fire long enough give way, and what's left burns on
function eaten(dt) {
  if (!SHOW.wreck) return;
  for (const o of [...game.decor]) {
    const m = WRECK[o.k].m;
    if (m == 'stone') continue;
    let hot = 0;
    for (let y = o.y0 - 5; y <= o.y1 + 9 && !hot; y += 7)
      for (let x = o.x0 - 6; x <= o.x1 + 6; x += 7) {
        const i = ci(x, y);
        if (i >= 0 && burn[i] > 0) {
          hot = 1;
          break;
        }
      }
    if (!hot) {
      o.hot = Math.max(0, (o.hot || 0) - dt * 0.3);
      continue;
    }
    o.hot = (o.hot || 0) + dt;
    const cx = (o.x0 + o.x1) / 2;
    const cy = (o.y0 + o.y1) / 2;
    if (SHOW.fire && Math.random() < dt * 5) Blaze.puff(rnd(o.x0, o.x1), cy - 4, 7, 0.8, 25);
    if (o.hot > (m == 'paper' ? 2 : 3)) {
      sfx('big', cx);
      wreck(o, cx, cy, -1.57);
      for (let x = o.x0 + 4; x <= o.x1 - 2; x += 12) ignite(x, cy + rnd(-2, 3), 0.8, 0, true);
      if (game.fight && !game.lock && !game.over) refresh();
    }
  }
}
export function marksStep(dt, es) {
  if (!pris) return;
  charBits(dt);
  eaten(dt);
  if (SHOW.char)
    for (let i = 0; i < burn.length; i++) {
      const x = (i % FW) * FC;
      const y = ((i / FW) | 0) * FC;
      if (burn[i] > 0) {
        hotWas[i] = 1;
        if (age[i] > 0.3)
          for (let k = 0; k < 4; k++)
            if (Math.random() < dt * 60) {
              const a = rnd(0, 6.28);
              const d = Math.sqrt(Math.random()) * 7.5;
              char1(x + 4 + Math.cos(a) * d, y + 4 + Math.sin(a) * d * 0.8, 0.3);
              game.dirty = true;
            }
      } else if (hotWas[i]) {
        hotWas[i] = 0;
        letter(x + 4, y + 4, Math.random() < 0.5 ? '%' : '░', 3, 4);
        touched();
        if (game.embers.length < 220)
          for (let k = 0; k < 4; k++) {
            const X = (x + rnd(0, 8)) | 0;
            const Y = (y + rnd(0, 8)) | 0;
            if (flat(Y * W + X) && !isWater(X, Y) && !wet[i])
              game.embers.push({ x: X, y: Y, a: 0, l: rnd(3, 10) });
          }
      }
    }
  game.embers = game.embers.filter(e => (e.a += dt) < e.l && !wet[ci(e.x, e.y)]);
  game.pools = game.pools.filter(p => {
    const m = (p.r += dt * (p.R - p.r) * 0.9 + dt * 0.4) | 0;
    if (p.u && p.u.x < 0) return false;
    for (let i = 0; i < 26; i++) {
      const a = rnd(0, 6.28);
      const e = p.r * (0.62 + 0.6 * N(a * 1.6 + p.s, p.s, 4));
      const d = Math.sqrt(Math.random()) * e;
      const X = p.x + Math.cos(a) * d * 1.35;
      const Y = p.y + Math.sin(a) * d * 0.75;
      if (dab(X, Y, p.c, 0.75, p.g, 0)) {
        const q = (Y | 0) * W + (X | 0);
        stain[q] = 1;
        pud[q] = pud[q] || 1;
      }
    }
    touched();
    return p.r < p.R;
  });
  // Walk through it and you leave footprints
  if (SHOW.gore)
    for (const u of es) {
      if (!(u.hp > 0) || u.x < 0 || u.thrown || u.drop) continue;
      const i = (u.y | 0) * W + (u.x | 0);
      if (stain[i] && pud[i] < 2) u.bf = 7;
      if (!u.bf) continue;
      const l = u.bp || (u.bp = [u.x, u.y, 0]);
      const d = Math.hypot(u.x - l[0], u.y - l[1]);
      if (d < 6) continue;
      const a = Math.atan2(u.y - l[1], u.x - l[0]);
      const s = l[2] ? 1 : -1;
      const [c, g] = inside(u);
      u.bp = [u.x, u.y, !l[2]];
      if (d < 20) {
        splat(
          u.x - Math.sin(a) * 2.6 * s,
          u.y + Math.cos(a) * 2 * s,
          0.8,
          a,
          1.7,
          u.cls == 'painter' ? c : [112, 8, 12],
          g,
          0.09 * u.bf,
        );
        u.bf--;
        touched();
      }
    }
}
export const emberItems = (list, t) => {
  if (game.embers.length)
    list.push({
      y: -1e3,
      f: () => {
        for (const e of game.embers) {
          const k = (1 - e.a / e.l) * (0.55 + 0.45 * Math.sin(t * 5 + e.x * 3.7 + e.y));
          if (k < 0.12) continue;
          ox.fillStyle = k > 0.7 ? '#ffc050' : k > 0.4 ? '#ff7a22' : '#b8300e';
          ox.globalAlpha = Math.min(1, k * 1.6);
          ox.fillRect(e.x, e.y, 1, 1);
        }
        ox.globalAlpha = 1;
      },
    });
};
