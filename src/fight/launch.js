// Big hits send people flying

import { PAL, spray } from '../art/effects.js';
import { W } from '../art/paint.js';
import { SHOW } from '../core/flags.js';
import { game } from '../core/game.js';
import { ox } from '../core/loop.js';
import { sfx } from '../core/sound.js';
import { me } from '../core/state.js';
import { KIND } from '../enemies/kinds.js';
import { stands, stride } from '../enemies/plan.js';
import { anim } from './clock.js';
import { hurt, pop, scorch } from './hurt.js';
import { flood } from './move.js';
import { push, slide } from './push.js';
import { tc, tf } from './state.js';
import { DIRS, hotTile, open, unitAt, walk } from './units.js';
import { cap1 } from './words.js';
import { WRECK, bloodTrail } from '../world/marks.js';
import { gap0, ignite } from '../world/stuff.js';
import { thud, wreck } from '../world/wreck.js';

// Big hits send people flying. If it goes limp, it matters: over railings, off ledges, into each other
// Any single hit this big launches an enemy. Of the enemies, only the captain and the ringleader can launch you, and they say so first.
export const LAUNCH = 5;
const flyFar = (u, n) => (u.kind == 'boss' ? 2 : Math.max(3, Math.min(6, n - 2)));
export const smasher = e => !!KIND[e.kind]?.smashes;
export let flightQ = Promise.resolve();
let aloft = 0;
let air = 0;
// A new fight forgets anyone still in the air from the last one. Otherwise it would wait for them forever
export const clearAir = () => {
  flightQ = Promise.resolve();
  aloft = 0;
  air++;
};
export const flyPath = (u, A, N) => slide({ ...u, of: u, sent: 1 }, 0, 0, N, 0, A);
// Where a hit this big would put them, or null if they'd stay put
export function flight1(f, n, by = game.hero) {
  if (!f || !f.bad || f.hang || n < LAUNCH || (n >= f.hp && f.kind != 'boss')) return null;
  const q = flyPath(f, Math.atan2(f.y - by.y, f.x - by.x), flyFar(f, n));
  return !q.path.length && q.hit == 'wall' ? null : q;
}
const viaFire = q =>
  !!SHOW.carry && !!q && q.hit != 'fall' && q.path.slice(0, -1).some(([x, y]) => hotTile(x, y));
export const flySays = q =>
  !q
    ? ''
    : viaFire(q)
      ? 'through the fire!'
      : q.hit == 'smash'
        ? 'through ' + WRECK[q.th.k].n + '!'
        : q.hit == 'fall'
          ? 'off the edge!'
          : q.hit == 'drop'
            ? 'off the balcony!'
            : q.hit == 'body'
              ? 'into ' + q.v.n
              : q.hit == 'lava' || q.hit == 'fire' || q.hit == 'hearth'
                ? 'into the fire!'
                : 'sends them flying';
// The captain's swing at you: from the spot they'd stand on
export function smashPath(e, h) {
  if (!smasher(e) || !e.plan || e.plan.k != 'slash' || h.guard || h.ward || h.hang) return null;
  const f = game.foe;
  const k = game.hero;
  game.foe = e;
  game.hero = h;
  const s = stands(flood(e, stride())).sort((a, b) => a.d - b.d)[0];
  game.foe = f;
  game.hero = k;
  if (!s) return null;
  const q = flyPath(h, Math.atan2(s.dy, s.dx), 3);
  return !q.path.length && q.hit == 'wall' ? null : q;
}
// Called the moment a hit lands. Returns what to do once we know whether they lived.
export function launchBy(u, n) {
  if (u.thrown || u.hang || u.x < 0) return null;
  const a = game.myTurn ? game.hero : game.mob.find(e => e.act);
  if (!a || a == u || a.x < 0) return null;
  if (
    u.bad
      ? n < LAUNCH
      : !(a.bad && smasher(a) && a.plan && a.plan.k == 'slash' && !u.guard && game.team.includes(u))
  )
    return null;
  return {
    A: Math.atan2(u.y - a.y, u.x - a.x),
    N: u.bad ? flyFar(u, n) : 3,
    tx: u.tx,
    ty: u.ty,
    x: u.x,
    y: u.y,
  };
}
export function launch(u, f, dead) {
  if (dead && (!u.bad || (u.weak && u.kind != 'runt'))) return;
  const g = dead && game.dying.find(g => g.of == u);
  aloft++;
  const mine1 = air;
  if (!dead) u.fly = f;
  Promise.resolve().then(() => {
    if (mine1 != air) return;
    if (!dead && u.fly != f) {
      aloft--;
      return;
    }
    u.fly = 0;
    if (!dead) u.flying = 1;
    flightQ = flightQ
      .then(() => (dead ? corpseFly(u, g || { x: f.x, y: f.y }, f) : sendOff(u, f)))
      .catch(e => console.error(e))
      .then(() => {
        u.flying = 0;
        if (mine1 == air) aloft--;
      });
  });
}
export const allDown = async () => {
  await 0;
  await 0;
  while (aloft > 0) {
    await flightQ;
    await 0;
  }
};
async function sendOff(u, f) {
  if (game.over || u.hp <= 0 || u.hang) return null;
  const q = flyPath(u, f.A, f.N);
  if (!q.path.length && q.hit == 'wall') return null;
  return fling(u, f.A, f.N);
}
// Off they go, limp, over railings and ledges and through fire. Returns what they hit
export async function fling(u, A, N) {
  let q = null;
  u.sent = 1;
  sfx('whoosh', u.x);
  try {
    q = await push(u, 0, 0, N, 0, A);
  } finally {
    u.sent = 0;
  }
  if (u.hp > 0 && !u.hang && u.x > 0 && unitAt(u.tx, u.ty, u)) {
    const o = DIRS.map(([a, b]) => [u.tx + a, u.ty + b]).find(([x, y]) => walk(x, y) && !hotTile(x, y));
    if (o) {
      u.tx = o[0];
      u.ty = o[1];
      u.x = tc(o[0]);
      u.y = tf(o[1]);
    }
  }
  return q;
}
// The dead fly too, and whoever they hit feels it
async function corpseFly(u, g, f) {
  const q = slide(
    { kind: u.kind, tx: f.tx, ty: f.ty, x: f.x, y: f.y, bad: 1, nod: 1, of: u, sent: 1 },
    0,
    0,
    f.N,
    0,
    f.A,
  );
  g.thrown = 1;
  sfx('whoosh', g.x);
  const to = q.hit == 'drop' ? [...q.path, q.land] : q.path;
  for (const [X, Y] of to) {
    const a = g.x;
    const b = g.y;
    if (q.hit == 'smash' && X == to[to.length - 1][0] && Y == to[to.length - 1][1]) {
      wreck(q.th, a, b, f.A);
      if (!open(X, Y)) continue;
    }
    bloodTrail({ kind: u.kind, cls: u.cls, dying: 1 }, a, b, tc(X), tf(Y));
    await anim(0.075, k => {
      g.x = a + (tc(X) - a) * k;
      g.y = b + (tf(Y) - b) * k;
    });
    if (SHOW.carry && hotTile(X, Y)) g.burning = 1;
  }
  if (q.hit == 'fall') {
    sfx('fall', g.x);
    await anim(0.7, k => {
      g.drop = k * k * 170;
    });
    game.dying = game.dying.filter(d => d != g);
    if (g.c) game.corpses = game.corpses.filter(c => c != g.c);
    g.x = g.y = -99;
    return;
  }
  thud(g, q);
  g.thrown = 0;
  g.t = 0;
  if (g.burning) {
    ignite(g.x, g.y, 0.7, 0, true);
    sfx('fire', g.x);
  }
  if (g.c) {
    g.c.x = g.x | 0;
    g.c.y = g.y | 0;
  }
  if (q.hit == 'body' && q.v.hp > 0 && !game.over) {
    pop(q.v.x, q.v.y - 10, 'Bowled over!', '#ffe08a');
    game.shake = Math.max(game.shake, 6);
    hurt(q.v, 2, cap1(u.n) + '’s body slams into ' + (q.v == me ? 'you' : q.v.n) + '.');
    if (g.burning && !game.over && q.v.hp > 0) scorch(q.v, 2);
  } else if (q.hit) {
    game.shake = Math.max(game.shake, 5);
    sfx('hit', g.x);
    spray(g.x, g.y - 8, 12, 60, PAL.light, { gv: 160 });
  }
}
// A bright trail of where they'd land
export function flyTiles(box, q, c, t) {
  if (!q) return;
  const P0 = q.hit == 'drop' ? [...q.path, q.land] : q.path;
  P0.forEach(([x, y], i) => {
    const k = i == P0.length - 1;
    ox.fillStyle = c;
    ox.globalAlpha = 0.95;
    const X = tc(x);
    const Y = tf(y) - 3 - (k ? 0 : Math.sin(((i + 1) / P0.length) * 3.14) * 9);
    if (k) {
      ox.strokeStyle = c;
      ox.lineWidth = 1;
      ox.beginPath();
      ox.ellipse(X, tf(y) - 2, 7 + Math.sin(t / 140), 4.5, 0, 0, 7);
      ox.stroke();
    } else ox.fillRect((X - 1) | 0, (Y - 1) | 0, 3, 3);
    ox.globalAlpha = 1;
  });
}
export const flyColor = q => (q && (q.hit == 'fall' || q.hit == 'drop') ? '#5ab4ff' : '#ffb04a');
export const overDrop = (x, y) =>
  x >= 0 && y >= 0 && x < game.RW && y < game.RH && gap0((y | 0) * W + (x | 0));
