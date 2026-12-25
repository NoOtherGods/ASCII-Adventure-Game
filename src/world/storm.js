// Storms: always one round of warning

import { W } from '../art/paint.js';
import { game } from '../core/game.js';
import { ox } from '../core/loop.js';
import { beat, sfx } from '../core/sound.js';
import { me, raining } from '../core/state.js';
import { R, rnd } from '../core/util.js';
import { out } from '../core/view.js';
import { wait } from '../fight/clock.js';
import { daze, hurt } from '../fight/hurt.js';
import { flood, trace, walkTo } from '../fight/move.js';
import { push, rail, slide, vt } from '../fight/push.js';
import { TW, tc, tf } from '../fight/state.js';
import { all, foes, open } from '../fight/units.js';
import { T2, cap1 } from '../fight/words.js';
import { has, soakUp } from '../run/gear.js';
import { smk } from './smoke.js';
import { FW, flash, flat, say, sparks, wet } from './stuff.js';
import { explode } from './things.js';
import { bolt, joined, under4 } from './water.js';

// Storm: always one round of warning
const inStrike = (x, y) => !!(game.wx && game.wx.tiles && game.wx.tiles.has(y * TW + x));
const downwind = (x, y) => {
  if (!game.wx || !game.wx.gust || !game.room.out(tc(x), tf(y))) return false;
  const [a, b] = game.wx.gust;
  const U = x - a;
  const V = y - b;
  return !(game.occ[tf(V) * W + tc(U)] > 10 || rail(x, y, x + a, y + b)) && vt(x + a, y + b);
};
export const unsafe = (x, y) => inStrike(x, y) || downwind(x, y);
export const bank = () => {
  for (let i = 0; i < 40; i++) {
    const x = (13 + Math.random() * 16) | 0;
    const y = (5 + Math.random() * 13) | 0;
    if (open(x, y) && game.room.out(tc(x), tf(y))) {
      game.fogs.push({ x: tc(x), y: tf(y), r: 34, n: 3 });
      return;
    }
  }
};
export function forecast() {
  if (!game.room.out) return;
  game.wx = { n: game.round };
  if (game.wxKind == 'calm') return;
  if (game.wxKind == 'fog') {
    if (game.round % 2) bank();
    return;
  }
  if (game.wxKind == 'wind') {
    if (game.round % 2 == 0)
      game.wx.gust = [
        [0, 1],
        [0, -1],
        [1, 0],
        [-1, 0],
      ][(Math.random() * 4) | 0];
    return;
  }
  if (game.round % 2 == 0) {
    const L = all();
    const u = L[(Math.random() * L.length) | 0];
    let c = null;
    for (let i = 0; i < 60 && !c; i++) {
      const x =
        out(u) && Math.random() < 0.65 ? u.tx + ((Math.random() * 3 - 1) | 0) : (13 + Math.random() * 16) | 0;
      const y =
        out(u) && Math.random() < 0.65 ? u.ty + ((Math.random() * 3 - 1) | 0) : (5 + Math.random() * 13) | 0;
      if (open(x, y) && game.room.out(tc(x), tf(y))) c = [x, y];
    }
    if (c) {
      game.wx.at = c;
      game.wx.tiles = new Set();
      for (let v = -1; v < 2; v++)
        for (let u = -1; u < 2; u++)
          if (open(c[0] + u, c[1] + v)) game.wx.tiles.add((c[1] + v) * TW + c[0] + u);
      for (const i of joined(tc(c[0]), tf(c[1]))) {
        const X = (i % FW) >> 1;
        const Y = ((i / FW) | 0) >> 1;
        if (open(X, Y) && under4(X, Y).filter(q => wet[q]).length > 1) game.wx.tiles.add(Y * TW + X);
      }
    }
  }
  if (game.round % 3 == 0)
    game.wx.gust = [
      [0, 1],
      [0, -1],
      [1, 0],
    ][(Math.random() * 3) | 0];
}
// What the weather already on its way will do to somebody standing where they are
export function stormHits(u) {
  if (!game.wx || u.hang) return;
  if (game.wx.tiles && inStrike(u.tx, u.ty) && !(u == me && has('coat'))) u.inc += 4;
  const g = game.wx.gust;
  if (!g || !out(u) || game.occ[tf(u.ty - g[1]) * W + tc(u.tx - g[0])] > 10) return;
  const q = slide(u, ...g, 1);
  if (!q.path.length) return;
  if (q.hit == 'fall') u.edge = 1;
  else u.inc += q.dmg || 0;
}
export function thunder(x, y) {
  beat(0.35, x, y);
  sfx('thunder', x);
  game.sky = 1.3;
  game.shake = 9;
  game.hold = 0.06;
  for (let i = 0; i < 3; i++) {
    bolt(x + rnd(-50, 50), y - 230, x, y, 0.4);
    bolt(x + rnd(-8, 8), y - rnd(40, 90), x + rnd(-46, 46), y - rnd(0, 50), 0.3);
  }
  flash.push({ x, y, i: 9, w: 2, z: 46, r: 430 });
  sparks(x, y - 3, 60, 120);
}
export async function weather() {
  if (!game.wx) return;
  for (const e of foes())
    if (!e.lost && !e.hang && unsafe(e.tx, e.ty)) {
      const m = flood(e, 3);
      let b = null;
      for (const [k, v] of m) if (!unsafe(k % TW, (k / TW) | 0) && (!b || v.d < b.d)) b = { k, d: v.d };
      if (b) {
        say(cap1(e.n) + ' runs for safer ground.');
        await walkTo(e, trace(m, b.k));
      }
    }
  if (game.wx.at) {
    const t = game.wx.tiles;
    const x = tc(game.wx.at[0]);
    const y = tf(game.wx.at[1]);
    thunder(x, y);
    for (const k of t)
      if (Math.random() < 0.6)
        bolt(tc(k % TW), tf((k / TW) | 0), tc(k % TW) + rnd(-14, 14), tf((k / TW) | 0) + rnd(-10, 10), 0.4);
    say('Lightning strikes!');
    await wait(0.35);
    for (const u of all())
      if (!game.over && !u.hang && t.has(u.ty * TW + u.tx)) {
        if (u == me && has('coat')) {
          soakUp(5);
          continue;
        }
        hurt(u, 4, T2(u, 'Lightning hits you!', 'Lightning hits %!'));
        if (!game.over && u.hp > 0) daze(u);
      }
    for (const o of [...game.props])
      if (o.k == 'barrel' && Math.hypot(o.x - x, o.y - y) < 30) await explode(o);
    await wait(0.4);
  }
  if (game.wx.gust && !game.over) {
    const [a, b] = game.wx.gust;
    for (let i = 0; i < 70; i++)
      game.parts.push({
        x: rnd(game.room.small ? 0 : 210, game.RW) - a * 40,
        y: rnd(60, game.RH) - b * 40,
        vx: a * rnd(130, 260),
        vy: b * rnd(130, 260),
        a: 0,
        l: rnd(0.4, 0.9),
        s: '#8fa4b8',
        z: 1,
      });
    sfx('gust');
    for (let k = 0; k < smk.length; k++)
      if (smk[k] && out({ x: tc(k % TW), y: tf((k / TW) | 0) })) smk[k] = 0;
    say('A gust tears across the ' + (game.room.small ? 'roof.' : 'bridge.'));
    await wait(0.3);
    for (const u of all().sort((p, q) => (q.tx - p.tx) * a + (q.ty - p.ty) * b))
      if (!game.over && u.hp > 0 && !u.hang && out(u) && !(game.occ[tf(u.ty - b) * W + tc(u.tx - a)] > 10)) {
        const q = slide(u, a, b, 1);
        if (q.path.length) await push(u, a, b, 1);
      }
    await wait(0.25);
  }
  if (raining())
    for (const u of all())
      if (out(u)) {
        u.wet = 2;
        u.burning = 0;
      }
  game.wx = null;
}

export function storm(t, dt) {
  if (!game.room.out) return;
  game.sky *= Math.exp(-dt * (game.sky > 0.6 ? 5 : 3.2));
  if (game.sky < 0.01) game.sky = 0;
  if (raining() && Math.random() < dt * 0.16) game.sky = Math.max(game.sky, rnd(0.25, 0.7));
  if (game.sky > 0.2 && Math.random() < dt * 7) game.sky *= 1.5;
  const g = game.wx && game.wx.gust;
  const sx = g ? g[0] * 5 + 1.5 : 1.8;
  const k = g ? 1.5 : 1;
  ox.fillStyle = game.sky > 0.2 ? '#dfe8ff' : '#7f9ab8';
  if (raining())
    for (let i = 0; i < 190; i++) {
      const h = R(i, 1);
      const y = ((R(i, 2) * 380 + t * (300 + h * 160) * k) % 380) - 30;
      const x = ((R(i, 3) * 620 + y * sx * 0.12 + t * 30 * sx) % 620) - 60;
      if (!game.room.out(x, y + 12) && x < 214) continue;
      ox.globalAlpha = 0.13 + h * 0.09;
      ox.fillRect(x | 0, y | 0, 1, (4 + h * 5) | 0);
    }
  ox.globalAlpha = 1;
  if (raining())
    for (let i = 0; i < 5; i++) {
      const x = rnd(208, game.RW) | 0;
      const y = rnd(64, game.RH - 8) | 0;
      const q = y * W + x;
      if (game.room.out(x, y) && flat(q)) {
        ox.globalAlpha = 0.32;
        ox.fillStyle = '#b8cfe6';
        ox.fillRect(x - 1, y, 1, 1);
        ox.fillRect(x + 1, y, 1, 1);
        ox.fillRect(x, y - 1, 1, 1);
        ox.globalAlpha = 1;
      }
    }
  if (g && Math.random() < dt * 50)
    game.parts.push({
      x: rnd(game.room.small ? 0 : 200, game.RW),
      y: rnd(50, game.RH),
      vx: g[0] * 150,
      vy: g[1] * 150,
      a: 0,
      l: 0.4,
      s: '#a8bccc',
      z: 1,
    });
}
