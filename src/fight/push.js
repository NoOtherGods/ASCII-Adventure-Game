// Being pushed, and into what

import { vfx } from '../art/effects.js';
import { W } from '../art/paint.js';
import { SHOW } from '../core/flags.js';
import { game } from '../core/game.js';
import { beat, sfx } from '../core/sound.js';
import { me } from '../core/state.js';
import { clamp, rnd } from '../core/util.js';
import { tumble } from './cliffs.js';
import { anim, wait } from './clock.js';
import { DOORC, doorOut, warp } from './doors.js';
import { daze, hurt, pop, scorch } from './hurt.js';
import { flightQ } from './launch.js';
import { TS, tc, tf } from './state.js';
import { DIRS, along, at, hotTile, open, unitAt, walk } from './units.js';
import { T2, cap1 } from './words.js';
import { CLS } from '../heroes/heroes.js';
import { fixed, jerk, snapChain, tied } from '../heroes/rook.js';
import { LAND, upTop } from '../rooms/tilemap.js';
import { WRECK, bloodTrail, thingAt } from '../world/marks.js';
import { gap0, ignite, say, sparks } from '../world/stuff.js';
import { DOORFLY, burstKeg, kegAt } from '../world/things.js';
import { icy } from '../world/water.js';
import { thud, wreck } from '../world/wreck.js';

export function slide(u, dx, dy, n, grip, A) {
  let x = u.tx;
  let y = u.ty;
  let ran = 0;
  let wp = u.nod || (A == null && tied(u.of || u)) ? 1 : 0;
  let door = 0;
  const path = [];
  const end = q => {
    q.door = door;
    if ((door || u.soft) && /^(wall|bar|smash|body)$/.test(q.hit)) {
      q.soft = q.dmg;
      q.dmg = 0;
    }
    return q;
  };
  for (let i = 0; i < n || (!grip && icy(x, y) && i < 14); i++) {
    if (A != null) [dx, dy] = along(A, i);
    const X = x + dx;
    const Y = y + dy;
    if (i >= n) ran++;
    if (upTop(y) && !upTop(Y) && (u.sent || !open(X, Y))) {
      const lx = clamp(X, 1, 19);
      return end({ d: [dx, dy], path, ran, hit: 'drop', land: [lx, LAND], dmg: 3 });
    }
    if (vt(X, Y) && (u.sent || !rail(x, y, X, Y))) {
      path.push([X, Y]);
      return end({ d: [dx, dy], path, ran, hit: 'fall', edge: [x, y], dmg: 0 });
    }
    const v = unitAt(X, Y, u.of || u);
    if (v)
      return end({
        d: [dx, dy],
        path,
        ran,
        hit: 'body',
        v,
        dmg: u.sent0 ? 4 : u.sent ? 2 : 1 + (ran ? 1 : 0),
      });
    const th = (u.sent || u.soft || door) && !open(X, Y) && thingAt(X, Y);
    if (th) {
      path.push([X, Y]);
      return end({ d: [dx, dy], path, ran, hit: 'smash', th, dmg: u.sent0 ? 4 : 2 });
    }
    if ((!u.sent && rail(x, y, X, Y) && !hotTile(X, Y)) || (!walk(X, Y) && !at(u.of || u, X, Y))) {
      const rh = game.room.hit ? game.room.hit(X, Y) : '';
      const hearth = rh == 'hearth' && game.lights.some(l => l.sz == 12 && l.on);
      const bar = rh == 'bar';
      return end({
        d: [dx, dy],
        path,
        ran,
        keg: kegAt(X, Y),
        hit: hearth ? 'hearth' : bar ? 'bar' : 'wall',
        dmg: (hearth || u.sent0 ? 4 : 2) + (ran ? 1 : 0),
      });
    }
    path.push([X, Y]);
    x = X;
    y = Y;
    const o = !wp && doorOut(X, Y);
    if (o) {
      const w = unitAt(o.tx, o.ty, u.of || u);
      if (w) return end({ d: [dx, dy], path, ran, hit: 'body', v: w, dmg: 2 });
      wp = door = 1;
      path.push([o.tx, o.ty, 1]);
      x = o.tx;
      y = o.ty;
      A = null;
      [dx, dy] = DIRS[o.A];
      n = Math.max(n, i + 1 + DOORFLY);
      continue;
    }
    if (hotTile(X, Y) && !(u.sent && i < n - 1))
      return game.room.lava && game.col[(tf(Y) * W + tc(X)) * 4 + 3] == 121
        ? { d: [dx, dy], path, ran, hit: 'lava', dmg: 4 }
        : game.room.hit && game.room.hit(X, Y) == 'hearth'
          ? { d: [dx, dy], path, ran, hit: 'hearth', dmg: 4 }
          : { d: [dx, dy], path, ran, hit: 'fire', dmg: u.sent0 ? 3 : 2 };
  }
  return end({ d: [dx, dy], path, ran, dmg: 0 });
}
export const vt = (x, y) =>
  x >= 0 && y >= 0 && x < game.RW / TS && y < game.RH / TS && gap0(tf(y) * W + tc(x));
export const rail = (x, y, X, Y) => game.occ[((tf(y) + tf(Y)) >> 1) * W + ((tc(x) + tc(X)) >> 1)] > 5;
// Off the balcony: it hurts you, and it hurts whoever you land on
async function fallOff(u, [X, Y]) {
  const a = u.x;
  const b = u.y;
  const x = tc(X);
  const y = tf(Y);
  const under = unitAt(X, Y, u);
  sfx('whoosh', a);
  if (!u.weak) beat(0.5, x, y);
  await anim(0.34, k => {
    u.x = a + (x - a) * Math.min(1, k * 1.3);
    u.y = b + (y - b) * k * k;
    u.drop = -9 * Math.sin(Math.min(1, k * 1.6) * 3.14);
  });
  u.drop = 0;
  let to = [X, Y];
  if (under || (!walk(X, Y) && !at(u, X, Y))) {
    let q = null;
    for (let v = LAND; v < LAND + 4; v++)
      for (let w = X - 3; w <= X + 3; w++)
        if (walk(w, v) && !hotTile(w, v)) {
          const d = Math.hypot(w - X, v - Y);
          if (!q || d < q.d) q = { d, t: [w, v] };
        }
    if (q) to = q.t;
  }
  u.tx = to[0];
  u.ty = to[1];
  game.shake = 7;
  sfx('big', x);
  vfx('ring', x, y, 0.4, { p: 'light', r: 24 });
  for (let i = 0; i < 16; i++)
    game.parts.push({
      x: x + rnd(-9, 9),
      y: y + rnd(-3, 3),
      vx: rnd(-34, 34),
      vy: rnd(-16, -2),
      a: 0,
      l: rnd(0.4, 0.9),
      s: '#8a7260',
      z: rnd(1, 3),
    });
  if (under) {
    hurt(
      under,
      3,
      T2(u, 'You land right on top of ', '% lands right on top of ') + (under == me ? 'you' : under.n) + '!',
    );
  }
  if (to[0] != X || to[1] != Y) {
    await anim(0.12, k => {
      u.x = x + (tc(to[0]) - x) * k;
      u.y = y + (tf(to[1]) - y) * k;
    });
  }
  u.x = tc(to[0]);
  u.y = tf(to[1]);
  if (!game.over) hurt(u, 3, under ? '' : T2(u, 'You fall off the balcony.', '% falls off the balcony.'));
  await wait(0.15);
}
export async function push(...a) {
  const q = await push0(...a);
  if (q && q.keg) await burstKeg(q.keg, a[0]);
  return q;
}
async function push0(...a) {
  const u = a[0];
  if (u.fly) {
    const f = u.fly;
    u.fly = 0;
    if (!a[4]) {
      a[3] = Math.max(a[3], f.N);
      u.sent = 1;
      try {
        return await push(...a);
      } finally {
        u.sent = 0;
      }
    }
  } else if (u.flying && !u.sent) {
    await flightQ;
    if (game.over || u.hp <= 0 || u.hang) return { path: [] };
  }
  u.thrown = 1;
  try {
    return await push1(...a);
  } finally {
    u.thrown = 0;
  }
}
async function push1(u, dx, dy, n, grip, A) {
  CLS[u.cls]?.lets?.(u);
  const kin = tied(u);
  const from = [u.tx, u.ty];
  if (u.kind == 'shield') u.open = 1;
  const q = slide(u, dx, dy, n, grip, A);
  [dx, dy] = q.d || [dx, dy];
  for (const [X, Y, w] of q.path) {
    if (w) {
      await warp(u, X, Y);
      if (u.bad) {
        pop(u.x, u.y - 10, 'Through!', DOORC[0][1]);
        hurt(u, 2, cap1(u.n) + ' goes in one door and out the other.');
        if (game.over || u.hp <= 0) return q;
      }
      continue;
    }
    const a = u.x;
    const b = u.y;
    if (q.hit == 'smash' && X == q.path[q.path.length - 1][0] && Y == q.path[q.path.length - 1][1]) {
      wreck(q.th, a, b, Math.atan2(dy, dx));
      if (!open(X, Y)) continue;
    }
    if (u.sent) bloodTrail(u, a, b, tc(X), tf(Y));
    await anim(q.ran ? 0.06 : 0.09, k => {
      u.x = a + (tc(X) - a) * k;
      u.y = b + (tf(Y) - b) * k;
    });
    u.tx = X;
    u.ty = Y;
    if (SHOW.carry && u.sent && !u.wet && hotTile(X, Y) && !u.lit) {
      u.lit = 1;
      sfx('fire', u.x);
      sparks(u.x, u.y - 8, 16, 50);
      pop(u.x, u.y - 6, 'Caught fire!', '#ffb060');
    }
  }
  if (u.lit) {
    u.lit = 0;
    if (q.hit != 'fall') {
      scorch(u, 2);
      if (q.hit == 'body' && q.v.hp > 0) {
        scorch(q.v, 2);
        sfx('fire', q.v.x);
      }
      ignite(u.x, u.y, 0.7, 0, true);
    }
  }
  if (u.sent) thud(u, q);
  if (q.hit == 'drop') {
    if (kin && fixed(kin)) snapChain(u);
    await fallOff(u, q.land);
    if (kin && !fixed(kin) && !game.over)
      await jerk(kin, dx, dy, { ...q, hit: '', path: [from, ...q.path] }, u);
    return q;
  }
  if (q.hit == 'fall') {
    await tumble(u, q.edge, dx, dy);
    q.gone = u.hp <= 0;
    await jerk(kin, dx, dy, q, u);
    return q;
  }
  if (u.bad && q.path.length) await jerk(kin, dx, dy, { ...q, path: [from, ...q.path] }, u);
  if (q.soft) {
    game.shake = Math.max(game.shake, 5);
    sfx('hit', u.x);
    if (!u.sent) thud(u, q);
    say(
      T2(u, 'You go flying out of the door', '% goes flying out of the door') +
        (q.hit == 'body'
          ? ' into ' + (q.v == me ? 'you' : q.v.n) + '!'
          : q.hit == 'smash'
            ? ', straight through ' + WRECK[q.th.k].n + '!'
            : ' and bounces off something hard.'),
    );
    if (q.hit == 'body' && q.v.hp > 0) hurt(q.v, q.soft);
    if (q.hit == 'bar' && !game.over && u.hp > 0) daze(u);
    return q;
  }
  if (!q.dmg) return q;
  const g = T2(u, 'You got', '% got');
  hurt(
    u,
    q.dmg,
    q.hit == 'body'
      ? T2(u, 'You crash into ', '% crashes into ') + (q.v == me ? 'you' : q.v.n) + '.'
      : g +
          (q.hit == 'hearth'
            ? ' slammed into the hearth!'
            : q.hit == 'lava'
              ? ' shoved into the molten fire!'
              : q.hit == 'bar'
                ? ' slammed into the bar and stunned.'
                : q.hit == 'fire'
                  ? ' knocked into the fire.'
                  : q.ran
                    ? ' sent sliding into the wall.'
                    : q.hit == 'smash'
                      ? ' thrown straight through ' + WRECK[q.th.k].n + '!'
                      : q.keg
                        ? ' slammed into a barrel, and it bursts!'
                        : ' slammed into something solid.'),
  );
  if (q.hit == 'body') hurt(q.v, q.dmg);
  if (game.over || u.hp <= 0) return q;
  if (q.hit == 'hearth' || q.hit == 'fire' || q.hit == 'lava') scorch(u, q.hit == 'lava' ? 2 : 1);
  if (q.hit == 'bar') daze(u);
  return q;
}
