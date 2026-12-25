// Rook: hook, chain, throw

import { vfx } from '../art/effects.js';
import { H, W } from '../art/paint.js';
import { game } from '../core/game.js';
import { sfx } from '../core/sound.js';
import { me } from '../core/state.js';
import { rnd } from '../core/util.js';
import { gripBy, plan } from '../enemies/plan.js';
import { aimHint, calledOff } from '../fight/aim.js';
import { climb, tumble } from '../fight/cliffs.js';
import { anim, wait } from '../fight/clock.js';
import { hurt, pop, scorch } from '../fight/hurt.js';
import { allDown, fling, smasher } from '../fight/launch.js';
import { flood } from '../fight/move.js';
import { push, slide, vt } from '../fight/push.js';
import { HR, los } from '../fight/sight.js';
import { TS, TW, tc, tf } from '../fight/state.js';
import { beside } from '../fight/strike.js';
import { doAct, refresh, reveal } from '../fight/turn.js';
import { DIRS, at, foes, gap, hotTile, look, open, unitAt, walk } from '../fight/units.js';
import { T2, cap1 } from '../fight/words.js';
import { nailed } from './archer.js';
import { CLS, rk } from './heroes.js';
import { imbHit } from './mage.js';
import { isUp, upTop } from '../rooms/tilemap.js';
import { proc } from '../run/loot.js';
import { hud } from '../ui/hud.js';
import { WRECK } from '../world/marks.js';
import { flash, ice, say, sparks, wet } from '../world/stuff.js';
import { under4 } from '../world/water.js';

CLS.rook = {
  pow: 1.13,
  n: 'Rook',
  role: 'Chainwarden',
  hp: 10,
  row: 12,
  c: '#aeb8c4',
  tool: 'the chain',
  big: 'Decides where everyone stands.',
  how: '<p><b>Hook</b> grabs someone and keeps hold. They can’t hit Rook while he has them, but strong ones break loose after a turn or two. Walk, and they get dragged along.</p><p><b>Friends</b> Hook one to reel them in. The next hit meant for them misses.</p><p><b>Throw</b> spins them round, hits everyone close, then lets go whichever way you aim.</p><p><b>Chain</b> ties someone to a wall for 3 turns, or to another enemy. Anyone else who runs across the chain trips and loses their attack.</p><p><b>Yank</b> flies to a wall or an enemy. Do it while holding someone and they smash into everyone on the way.</p>',
  lets: () => letGo(),
  arm(i) {
    game.linkA = null;
    const arm1 = (k, t) => {
      game.spell = game.spell == k ? -1 : k;
      if (game.spell == k) say(t);
      hud();
    };
    if (i == 0) {
      if (held()) aimThrow();
      else arm1(HOOK, 'Pick who to drag to Rook. Friends too.');
    } else if (i == 1) {
      if (held()) {
        const f = held();
        letGo();
        game.spell = -1;
        say('Rook lets go of ' + f.n + '.');
        refresh();
      }
    } else if (i == 4) {
      game.linkA = held();
      if (!game.linkA && !foes().some(linkable)) say('Nobody in reach to chain.');
      else arm1(LINK, game.linkA ? PICK2 : 'Pick who to chain.');
    } else if (i == 5) {
      game.yanks = yankable();
      arm1(
        YANK,
        held()
          ? 'Pick a spot. ' + cap1(held().n) + ' comes too, and smashes into everyone on the way.'
          : 'Pick a glowing spot. Rook can fly over gaps.',
      );
    } else if (i == 2) sweep();
    else if (i == 3) guard();
  },
};

export const HOOK = 10;

// ---- Rook: hook and chain ----
export function haul(u, by) {
  const s = { tx: u.tx, ty: u.ty, of: u, nod: 1 };
  if (u.hang) return { path: [], hang: 1 };
  let path = [];
  for (let i = 0; i < 6; i++) {
    if (gap(s, by.tx, by.ty) <= 1) break;
    const X = Math.sign(by.tx - s.tx);
    const Y = Math.sign(by.ty - s.ty);
    let q = null;
    let d = null;
    for (const e of [
      [X, Y],
      [X, 0],
      [0, Y],
    ]) {
      if (!e[0] && !e[1]) continue;
      const r = slide(s, ...e, 1, 1);
      if (!q || (q.hit == 'wall' && r.hit != 'wall')) {
        q = r;
        d = e;
      }
      if (r.hit != 'wall') break;
    }
    if (q.hit == 'wall')
      for (const e of X && Y
        ? []
        : X
          ? [
              [X, 1],
              [X, -1],
            ]
          : [
              [1, Y],
              [-1, Y],
            ]) {
        const r = slide(s, ...e, 1, 1);
        if (!r.hit) {
          q = r;
          d = e;
          break;
        }
      }
    if (q.hit) return { path, hit: q.hit, d, v: q.v };
    path.push(d);
    s.tx += d[0];
    s.ty += d[1];
  }
  return { path };
}
export const hookable = u =>
  u != game.hero && u.hp > 0 && Math.hypot(u.x - game.hero.x, u.y - game.hero.y) <= HR && los(game.hero, u);
export const stuckHook = u => {
  if (u.hang || gap(u, game.hero.tx, game.hero.ty) <= 1 || (game.room.high && isUp(game.hero) && !isUp(u)))
    return false;
  const q = haul(u, game.hero);
  return q.hit == 'wall' && !q.path.length;
};
export function hookSays(u) {
  const q = haul(u, game.hero);
  const e = q.path.reduce((p, d) => ({ tx: p.tx + d[0], ty: p.ty + d[1] }), u);
  return u.hang
    ? u.bad
      ? 'knock them loose'
      : 'pull up to safety'
    : game.room.high && isUp(game.hero) && !isUp(u)
      ? 'up to you'
      : !u.bad
        ? q.path.length
          ? 'reel in, next hit misses'
          : 'already close'
        : q.hit == 'drop'
          ? 'down, 3 damage'
          : q.hit == 'fall'
            ? !u.bad
              ? 'over the edge!'
              : u.weak || u.grabbed || u.hp <= 4
                ? 'off the cliff!'
                : 'over the edge'
            : q.hit == 'fire' || q.hit == 'hearth' || q.hit == 'lava'
              ? 'into the fire'
              : q.hit == 'body'
                ? 'into ' + (q.v == me && game.hero != me ? 'you' : q.v == game.hero ? 'Rook' : q.v.n)
                : stuckHook(u)
                  ? 'blocked'
                  : gap(e, game.hero.tx, game.hero.ty) > 1
                    ? 'pull closer, no grip'
                    : u.bad
                      ? 'grab'
                      : q.path.length
                        ? 'drag close'
                        : 'already close';
}
async function hoist(u, r) {
  let q = null;
  for (let y = 4; y < 7; y++)
    for (let x = 1; x < 20; x++)
      if (walk(x, y) && !hotTile(x, y)) {
        const d = Math.hypot(x - r.tx, y - r.ty) + (y < 6 ? 0.3 : 0);
        if (!q || d < q.d) q = { d, x, y };
      }
  if (!q) return;
  const a = u.x;
  const b = u.y;
  say(T2(u, 'Rook hauls you up onto the balcony.', 'Rook hauls % up onto the balcony.'));
  await anim(0.3, k => {
    u.x = a + (tc(q.x) - a) * k;
    u.y = b + (tf(q.y) - b) * k;
    u.drop = -12 * Math.sin(k * 3.14);
  });
  u.drop = 0;
  u.tx = q.x;
  u.ty = q.y;
  u.x = tc(q.x);
  u.y = tf(q.y);
}
export function hook(u) {
  if (game.lock || game.over) return;
  if (held()) {
    say('Rook is already holding ' + held().n + '.');
    return;
  }
  if (!hookable(u)) {
    say(los(game.hero, u) ? 'Too far for the chain.' : 'Something is in the way.');
    return;
  }
  if (stuckHook(u)) {
    say(
      'Something low is in the way, so the chain can’t pull ' +
        (u == me ? 'you' : u.n) +
        '. Try from another spot.',
    );
    return;
  }
  reveal();
  game.spell = -1;
  doAct(async () => {
    const r = game.hero;
    look(r, u.x - r.x, u.y - r.y);
    sfx('chain', r.x);
    game.chainFx = { a: r, b: { x: r.x, y: r.y } };
    await anim(Math.max(0.1, Math.hypot(u.x - r.x, u.y - r.y) / 420), k => {
      game.chainFx.b = { x: r.x + (u.x - r.x) * k, y: r.y + (u.y - r.y) * k };
    });
    game.chainFx.b = u;
    game.shake = 3;
    sparks(u.x, u.y - 9, 12, 50);
    if (u.bad) proc('shove', r, { f: u });
    await wait(0.08);
    if (u.hang && !u.bad) {
      await climb(u);
      say(T2(u, 'Rook hauls you up.', 'Rook hauls % up.'));
      game.chainFx = null;
      return;
    }
    if (u.bad) {
      hurt(u, 1, 'The hook bites into ' + u.n + '.');
      imbHit(r, u);
      if (game.over || u.hp <= 0) {
        game.chainFx = null;
        await wait(0.3);
        return;
      }
    }
    if (game.room.high && isUp(r) && !isUp(u)) {
      if (tied(u)) snapChain(u); // no chain reaches up here
      await hoist(u, r);
      game.chainFx = null;
      grab(u, r);
      await wait(0.25);
      return;
    }
    const q = haul(u, r);
    for (const [a, b] of q.path) {
      if (!walk(u.tx + a, u.ty + b)) {
        q.hit = 0;
        break;
      }
      const x = u.x;
      const y = u.y;
      await anim(0.07, k => {
        u.x = x + a * TS * k;
        u.y = y + b * TS * k;
      });
      u.tx += a;
      u.ty += b;
      u.x = tc(u.tx);
      u.y = tf(u.ty);
      if (u.bad && (await jerk(tied(u), a, b, { path: [[u.tx - a, u.ty - b]] }, u))) {
        q.hit = 0;
        break;
      }
      if (game.over || u.hp <= 0) break;
    }
    if (!u.bad) {
      game.chainFx = null;
      if (q.path.length && !game.over && u.hp > 0) {
        if (u.ward != 'ice') u.ward = 'reel';
        for (let i = 0; i < 14; i++)
          game.parts.push({
            x: u.x + rnd(-8, 8),
            y: u.y - rnd(0, 18),
            vx: rnd(-20, 20),
            vy: -14,
            a: 0,
            l: rnd(0.3, 0.7),
            s: '#ffd27a',
            z: 1,
          });
        say(
          T2(
            u,
            'Rook reels you in. The next hit meant for you misses.',
            'Rook reels % in. The next hit meant for them misses.',
          ),
        );
      } else say(T2(u, 'You’re already as close as you can get.', '% is already as close as they can get.'));
      await wait(0.25);
      return;
    }
    if (q.hit && q.hit != 'wall' && !game.over && u.hp > 0) {
      if (q.hit == 'fall') game.chainFx = null;
      await push(u, ...q.d, 1, 1);
    }
    game.chainFx = null;
    grab(u, r);
    await wait(0.25);
  });
}
export function sweep() {
  if (!foes().some(f => gap(f, game.hero.tx, game.hero.ty) <= 1)) {
    say('Nobody is close enough to sweep.');
    return;
  }
  game.spell = -1;
  doAct(async () => {
    const r = game.hero;
    sfx('chain', r.x);
    sfx('whoosh', r.x);
    await anim(0.32, k => {
      const a = k * 7.5;
      game.chainFx = { a: r, b: { x: r.x + Math.cos(a) * 23, y: r.y + Math.sin(a) * 17 } };
      look(r, Math.cos(a), Math.sin(a));
    });
    game.chainFx = null;
    game.shake = 4;
    for (const f of foes().filter(f => gap(f, r.tx, r.ty) <= 1)) {
      if (game.over || f.hp <= 0) continue;
      proc('shove', r, { f });
      const dx = Math.sign(f.tx - r.tx);
      const dy = Math.sign(f.ty - r.ty);
      hurt(f, 1, 'The chain sweeps them back.');
      imbHit(r, f);
      if (!game.over && f.hp > 0 && !f.hang) await push(f, dx, dy, 1);
    }
    await wait(0.25);
  });
}
export function guard() {
  if (game.hero.guard) return;
  doAct(async () => {
    game.hero.guard = 1;
    sfx('chain', game.hero.x);
    for (let i = 0; i < 14; i++)
      game.parts.push({
        x: game.hero.x + rnd(-9, 9),
        y: game.hero.y - rnd(0, 18),
        vx: 0,
        vy: -9,
        a: 0,
        l: rnd(0.4, 0.9),
        s: '#c8d4e0',
        z: 1,
      });
    const w = game.hero;
    const keep = game.foe;
    let n = 0;
    for (const f of foes()) {
      if (
        f.hang ||
        f.kind == 'boss' ||
        f.kind == 'runt' ||
        gripBy(f) == w ||
        (f.plan && f.plan.k == 'robbed')
      )
        continue;
      f.dozing = 0;
      const p0 = f.plan;
      game.foe = f;
      game.tauntBy = w;
      plan();
      game.tauntBy = null;
      game.hero = w;
      if (f.plan && f.plan.tg == w) {
        n++;
        pop(f.x, f.y - 10, 'At Rook!', '#ff8a78');
      } else f.plan = p0;
    }
    game.foe = keep;
    game.hero = w;
    say(
      'Rook rattles the chain. ' +
        (n
          ? (n > 1 ? n + ' of them turn' : 'One of them turns') + ' on Rook, and hits do 1 less.'
          : 'Hits do 1 less.'),
    );
    await wait(0.3);
  });
}

// Rook: two chains. One in his hand, holding someone; one to leave behind, on a wall or between two people
export const LINK = 13;
export const YANK = 14;
export const linkOf = u => game.links.find(l => l.a == u || l.b == u);
export const tied = u => {
  const l = linkOf(u);
  return l && (l.a == u ? l.b : l.a);
};
export const PICK2 = 'Now tap a glowing wall, or another enemy.';
export const fixed = p => p.post || p.cls == 'rook' || nailed(p);
// Who Rook has hold of. It only lasts while they're right beside him and he's on his feet.
export const held = () => {
  const l = game.links.find(l => l.hold);
  if (!l) return null;
  const f = l.a;
  const r = rk();
  if (f.hp <= 0 || f.hang || !r || r.hp <= 0 || r.hang || (!game.lock && gap(f, r.tx, r.ty) > 1)) {
    game.links = game.links.filter(q => q != l);
    return null;
  }
  return f;
};
export const letGo = () => {
  game.links = game.links.filter(l => !l.hold);
};
export const snapChain = u => {
  game.links = game.links.filter(l => l.a != u && l.b != u);
  sfx('chain', u.x);
  pop(u.x, u.y - 8, 'Loose', '#dfe8f0');
};
function grab(u, r) {
  if (!u.bad || game.over || r.cls != 'rook' || u.hp <= 0 || u.hang || r.hp <= 0) return;
  if (tied(u)) {
    say('The hook bites, but ' + u.n + ' is chained already, so Rook can’t keep hold.');
    return;
  }
  if (u.loose === game.round - 1) {
    say(cap1(u.n) + ' is braced this time. Rook drags them, but can’t keep hold until next turn.');
    return;
  }
  u.pulls = 0;
  if (gap(u, r.tx, r.ty) > 1) {
    if (isUp(u) == isUp(r)) say('Something’s in between, so Rook can’t get a grip on ' + u.n + '.');
    return;
  }
  game.links.push({ a: u, b: r, n: 1 / 0, len: 1, hold: 1 });
  say('Rook has hold of ' + u.n + '. They can’t hit Rook now. Walk and they come too, or throw them.');
}
// Anything solid an enemy could be chained to
export function anchors(u) {
  const o = [];
  for (let y = u.ty - 4; y <= u.ty + 4; y++)
    for (let x = u.tx - 4; x <= u.tx + 4; x++) {
      if (
        x < 0 ||
        y < 3 ||
        x >= game.RW / TS ||
        y >= game.RH / TS ||
        gap(u, x, y) < 1 ||
        open(x, y) ||
        vt(x, y) ||
        hotTile(x, y) ||
        game.props.some(p => Math.hypot(p.x - tc(x), p.y - tf(y)) < 14) ||
        (game.occ[Math.min(H - 1, tf(y)) * W + tc(x)] < 6 &&
          game.occ[Math.min(H - 1, tf(y) - 5) * W + tc(x)] < 6)
      )
        continue;
      if (!DIRS.some(([a, b]) => open(x + a, y + b) && gap(u, x + a, y + b) <= 3)) continue;
      const w = { post: 1, hp: 1, tx: x, ty: y, x: tc(x), y: tf(y) };
      if (upTop(y) != upTop(u.ty) && y < 7) continue;
      o.push(w);
    }
  return o;
}
export function chainWall(u, w) {
  game.spell = -1;
  game.linkA = null;
  doAct(async () => {
    const r = game.hero;
    game.links = game.links.filter(l => l.hold && l.a != u);
    look(r, u.x - r.x, u.y - r.y);
    sfx('chain', u.x);
    game.chainFx = { a: r, b: u };
    await wait(0.12);
    game.chainFx = { a: u, b: { x: u.x, y: u.y } };
    await anim(0.2, k => {
      game.chainFx.b = { x: u.x + (w.x - u.x) * k, y: u.y + (w.y - u.y) * k };
    });
    sfx('clang', w.x);
    sparks(w.x, w.y - 8, 14, 50);
    game.shake = 3;
    game.chainFx.b = w;
    for (let i = 0; i < 3 && gap(w, u.tx, u.ty) > 2; i++) {
      const e = DIRS.map(([a, b]) => [u.tx + a, u.ty + b])
        .filter(([x, y]) => walk(x, y) && !hotTile(x, y) && gap(w, x, y) < gap(w, u.tx, u.ty))
        .sort((p, q) => Math.hypot(p[0] - w.tx, p[1] - w.ty) - Math.hypot(q[0] - w.tx, q[1] - w.ty))[0];
      if (!e) break;
      const x = u.x;
      const y = u.y;
      await anim(0.08, k => {
        u.x = x + (tc(e[0]) - x) * k;
        u.y = y + (tf(e[1]) - y) * k;
      });
      u.tx = e[0];
      u.ty = e[1];
    }
    game.chainFx = null;
    const len = Math.max(2, gap(w, u.tx, u.ty));
    game.links.push({ a: u, b: w, n: 3, len });
    say(cap1(u.n) + ' is chained to the wall for 3 turns. They can only go ' + len + ' spots from it.');
    await wait(0.25);
  });
}
// ---- throwing: aimed like a barrel ----
function aimThrow() {
  const f = held();
  if (!f || game.lock || game.over) return;
  if (game.wasK == 'hurl') {
    game.wasK = '';
    calledOff(1);
    return;
  }
  game.spell = -1;
  game.arm = -1;
  game.linkA = null;
  game.kickO = { hurl: f, x: game.hero.x, y: game.hero.y };
  game.kickA = null;
  say((game.kickSaid = aimHint()));
  hud();
}
const ringed = f => foes().filter(v => v != f && !v.hang && gap(v, rk().tx, rk().ty) <= 1);
// A throw that looks like it goes through somebody does hit them
const flingAt = (f, A) => {
  const r = rk();
  const go = a => slide({ ...f, of: f, sent0: 1, sent: 1, tx: r.tx, ty: r.ty }, 0, 0, 4, 0, a);
  if (go(A).hit) return A;
  for (const v of foes()) {
    if (v == f || v.hang || v.hp <= 0) continue;
    const dx = v.x - r.x;
    const dy = v.y - r.y;
    const t = dx * Math.cos(A) + dy * Math.sin(A);
    if (t < 8 || t > 72 || Math.abs(dx * Math.sin(A) - dy * Math.cos(A)) > 9) continue;
    const a = Math.atan2(dy, dx);
    if (go(a).v == v) return a;
  }
  return A;
};
export function hurlPath(o, A) {
  A = flingAt(o.hurl, A);
  const f = o.hurl;
  const r = rk();
  const q = slide({ ...f, of: f, sent0: 1, sent: 1, tx: r.tx, ty: r.ty }, 0, 0, 4, 0, A);
  const p = q.path.map(([x, y]) => ({ X: tc(x), Y: tf(y) }));
  if (q.land) p.push({ X: tc(q.land[0]), Y: tf(q.land[1]), end: 'drop' });
  if (!p.length) p.push({ X: r.x + Math.cos(A) * 10, Y: r.y + Math.sin(A) * 8 });
  const e = p[p.length - 1];
  e.q = q;
  e.end = q.hit == 'drop' ? 'drop' : q.hit == 'fall' ? 'gone' : q.hit ? 'hit' : '';
  e.v = q.v;
  return p;
}
export function hurlSays(f, q) {
  const n = ringed(f).length;
  const on = q.land && unitAt(...q.land, f);
  return (
    (q.hit == 'fall'
      ? 'Over the edge!'
      : q.hit == 'drop'
        ? 'Off the balcony' +
          (on ? ', onto ' + (on == me ? 'you' : on.n) + '. 3 damage each.' : '. 3 damage.')
        : q.hit == 'body'
          ? 'Into ' + (q.v == me ? 'you' : q.v.n) + '. ' + q.dmg + ' damage each.'
          : q.hit == 'lava' || q.hit == 'hearth' || q.hit == 'fire'
            ? 'Into the fire!'
            : q.hit == 'smash'
              ? 'Through ' + WRECK[q.th.k].n + '. ' + q.dmg + ' damage.'
              : q.hit
                ? 'Into something solid. ' + q.dmg + ' damage.'
                : 'Thrown clear. 1 damage.') +
    (n ? ' Hits ' + (n > 1 ? n + ' others' : 'one other') + ' on the way round.' : '')
  );
}
export function hurl(A) {
  const f = held();
  if (game.lock || game.over || !f) return;
  A = flingAt(f, A);
  game.spell = -1;
  doAct(async () => {
    f.sent0 = 1;
    try {
      const r = game.hero;
      const a0 = Math.atan2(f.y - r.y, f.x - r.x);
      let turn = A - a0;
      while (turn < 0) turn += 6.283;
      turn += 6.283;
      letGo();
      say('Rook swings ' + f.n + ' round. There they go!');
      sfx('chain', r.x);
      game.chainFx = { a: r, b: f };
      const hitt = new Set(ringed(f));
      const x0 = f.x;
      const y0 = f.y;
      await anim(0.62, k => {
        const e = k * k * (1.6 - 0.6 * k);
        const a = a0 + turn * e;
        f.x = r.x + Math.cos(a) * 22;
        f.y = r.y + Math.sin(a) * 16;
        f.drop = -7 * Math.sin(k * 3.14);
        look(r, Math.cos(a), Math.sin(a));
        if (Math.random() < 0.6)
          game.parts.push({ x: f.x, y: f.y - 4, vx: 0, vy: 0, a: 0, l: 0.35, s: '#aeb8c4', z: 3 });
      });
      sfx('whoosh', r.x);
      f.drop = 0;
      for (const v of hitt) {
        if (game.over || v.hp <= 0) continue;
        hurt(v, 2, cap1(f.n) + ' slams into ' + v.n + '.');
        if (!game.over && v.hp > 0)
          await push(v, ...DIRS[(Math.round(Math.atan2(v.y - r.y, v.x - r.x) / (Math.PI / 4)) + 8) % 8], 1);
      }
      if (!game.over) {
        const t = [f.tx, f.ty];
        f.tx = r.tx;
        f.ty = r.ty;
        const q = slide({ ...f, of: f, sent: 1 }, 0, 0, 4, 0, A);
        let z = q;
        if (!q.path.length && q.hit != 'fall' && q.hit != 'drop') {
          [f.tx, f.ty] = t;
          hurt(f, q.dmg || 1, cap1(f.n) + ' hits it hard.');
          if (q.hit == 'body' && !game.over && q.v.hp > 0) hurt(q.v, q.dmg);
          // They bounce off it and go down where they were standing
          const [bx, by] = [f.x, f.y];
          if (f.hp > 0 && !game.over) {
            f.thrown = 1;
            await anim(0.16, k => {
              f.x = bx + (x0 - bx) * k;
              f.y = by + (y0 - by) * k;
            });
            f.thrown = 0;
          }
        } else {
          z = (await fling(f, A, 4)) || q;
          if (!z.hit && !game.over && f.hp > 0) hurt(f, 1);
        }
        // Whoever they land on goes flying too, unless they're built like a wall
        const v = z.hit == 'body' && z.v;
        if (v && v != r && !game.over && v.hp > 0 && !v.hang && v.x > 0) {
          if (v.kind && smasher(v)) say(cap1(v.n) + ' takes it standing up.');
          else {
            await allDown();
            if (!game.over && v.hp > 0 && !v.hang) await fling(v, Math.atan2(z.d[1], z.d[0]), 2);
          }
        }
        proc('shove', r, { f });
      }
      game.chainFx = null;
      game.shake = 5;
      await wait(0.2);
    } finally {
      f.sent0 = 0;
    }
  });
}
export const linkable = u =>
  foes().includes(u) &&
  !u.hang &&
  hookable(u) &&
  !tied(u) &&
  (!game.linkA || (u != game.linkA && Math.hypot(u.x - game.linkA.x, u.y - game.linkA.y) < 100));
export function pickLink(u) {
  if (!game.linkA) {
    game.linkA = u;
    if (!anchors(u).length && !foes().some(linkable)) {
      game.linkA = null;
      say('Nothing near them to chain them to.');
      return;
    }
    say(PICK2);
    hud();
    return;
  }
  const a = game.linkA;
  const b = u;
  game.linkA = null;
  game.spell = -1;
  doAct(async () => {
    game.links = game.links.filter(l => l.hold && l.a != a && l.a != b);
    look(game.hero, a.x - game.hero.x, a.y - game.hero.y);
    sfx('chain', a.x);
    game.chainFx = { a: game.hero, b: a };
    await wait(0.15);
    game.chainFx = { a, b: { x: a.x, y: a.y } };
    await anim(0.2, k => {
      game.chainFx.b = { x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k };
    });
    game.chainFx = null;
    sfx('clang', b.x);
    game.links.push({ a, b, n: 3, len: Math.max(1, gap(a, b.tx, b.ty)) });
    for (const u of [a, b]) sparks(u.x, u.y - 8, 8, 40);
    say('Chained for 3 turns. They can’t get any further apart than this.');
    await wait(0.2);
  });
}
// The chain is a leash: past its length, whoever moves drags the other the same way. If they can't follow, the mover gets pulled back.
// Returns true if the chain stopped them.
export async function jerk(p, dx, dy, q, u) {
  if (!p || game.dragging || game.over || p.hp <= 0 || p.hang) return;
  const l = p.post ? game.links.find(l => l.b == p) : linkOf(p);
  if (fixed(p)) {
    if (!l) return;
    if (l.hold || q.hit == 'fall') {
      if (q.hit == 'fall' || gap(p, u.tx, u.ty) > 1) snapChain(u);
      return;
    }
  }
  if (q.hit != 'fall' && (!l || gap(p, u.tx, u.ty) <= l.len)) return;
  game.dragging = true;
  sfx('chain', p.x);
  let held = false;
  if (q.hit == 'fall') {
    await wait(0.05);
    say('The chain takes ' + p.n + ' too!');
    const [ex, ey] = q.edge;
    const x = p.x;
    const y = p.y;
    const o = [[ex, ey], ...DIRS.map(([a, b]) => [ex + a, ey + b])].find(
      ([a, b]) => (walk(a, b) || at(p, a, b)) && vt(a + dx, b + dy),
    ) || [ex, ey];
    await anim(0.25, k => {
      p.x = x + (tc(o[0]) - x) * k;
      p.y = y + (tf(o[1]) - y) * k;
    });
    p.tx = o[0];
    p.ty = o[1];
    p.grabbed = p.grabbed || (q.gone ? 1 : 0);
    await tumble(p, o, dx, dy);
  } else {
    if (!fixed(p)) await push(p, dx, dy, gap(p, u.tx, u.ty) - l.len, 1);
    if (!game.over && p.hp > 0 && !p.hang && u.hp > 0 && !u.hang && gap(p, u.tx, u.ty) > l.len) {
      held = true;
      const t = [...q.path]
        .reverse()
        .find(
          ([x, y]) => walk(x, y) && !vt(x, y) && Math.max(Math.abs(p.tx - x), Math.abs(p.ty - y)) <= l.len,
        );
      if (t) {
        const x = u.x;
        const y = u.y;
        pop(u.x, u.y - 8, 'Held', '#dfe8f0');
        await anim(0.1, k => {
          u.x = x + (tc(t[0]) - x) * k;
          u.y = y + (tf(t[1]) - y) * k;
        });
        u.tx = t[0];
        u.ty = t[1];
      } else l.len = gap(p, u.tx, u.ty);
    }
  }
  game.dragging = false;
  return held;
}
const solidBy = (x, y) =>
  DIRS.some(([a, b]) => {
    const X = x + a;
    const Y = y + b;
    return foes().some(f => !f.hang && f != held() && at(f, X, Y)) || (!open(X, Y) && !vt(X, Y));
  });
export function yankable() {
  const m = new Map();
  for (let y = 4; y < game.RH / TS; y++)
    for (let x = 0; x < game.RW / TS; x++) {
      const p = { x: tc(x), y: tf(y) };
      const d = Math.hypot(p.x - game.hero.x, p.y - game.hero.y);
      if (d > 20 && d < HR + 8 && walk(x, y) && !hotTile(x, y) && los(game.hero, p) && solidBy(x, y))
        m.set(y * TW + x, d);
    }
  return m;
}
export function yank(x, y) {
  let b = null;
  for (const k of (game.yanks || yankable()).keys()) {
    const d = Math.hypot(tc(k % TW) - x, tf((k / TW) | 0) - y);
    if (d < 30 && (!b || d < b.d)) b = { d, k };
  }
  if (!b) {
    say('Rook needs something solid to hook onto. Tap a glowing spot.');
    return;
  }
  const X = b.k % TW;
  const Y = (b.k / TW) | 0;
  game.spell = -1;
  doAct(async () => {
    const r = game.hero;
    const a = r.x;
    const c = r.y;
    const tx = tc(X);
    const ty = tf(Y);
    const ball = held();
    const mow = ball ? mowed(tx, ty) : [];
    const hx = ball && ball.x;
    const hy = ball && ball.y;
    look(r, tx - a, ty - c);
    sfx('chain', a);
    game.chainFx = { a: r, b: { x: a, y: c } };
    await anim(0.14, k => {
      game.chainFx.b = { x: a + (tx - a) * k, y: c + (ty - c) * k };
    });
    sfx('whoosh', a);
    await anim(Math.max(0.16, Math.hypot(tx - a, ty - c) / 480), k => {
      r.x = a + (tx - a) * k;
      r.y = c + (ty - c) * k - Math.sin(k * 3.14) * 9;
      if (ball) {
        const w = Math.sin(k * 3.14);
        const q = Math.max(0, k - 0.12);
        ball.x = hx + (tx - a) * q - ((ty - c) / 90) * w * 5;
        ball.y = hy + (ty - c) * q - w * 7;
        for (const v of mow)
          if (!v.mown && (v.x - a) * (tx - a) + (v.y - c) * (ty - c) < k * ((tx - a) ** 2 + (ty - c) ** 2)) {
            v.mown = 1;
            sfx('big', v.x);
            game.shake = 9;
            pop(v.x, v.y - 10, 'CRASH!', '#ffd27a', 1);
            sparks(v.x, v.y - 9, 16, 70);
            flash.push({ x: v.x, y: v.y, i: 2, w: 1 });
          }
      }
      if (Math.random() < 0.5)
        game.parts.push({ x: r.x, y: r.y - 6, vx: 0, vy: 0, a: 0, l: 0.3, s: '#aeb8c4', z: 3 });
    });
    game.chainFx = null;
    r.x = tx;
    r.y = ty;
    r.tx = X;
    r.ty = Y;
    game.shake = 4;
    sfx('hit', r.x);
    vfx('ring', tx, ty, 0.3, { p: 'light', r: 18 });
    say('Rook lands hard.');
    if (ball) await ballLands(ball, mow, r, a, c);
    for (const f of beside()) {
      if (game.over || f.hp <= 0 || f == ball || mow.includes(f)) continue;
      const dx = f.tx - X;
      const dy = f.ty - Y;
      hurt(f, 1, 'Rook lands on top of ' + f.n + '.');
      if (!game.over && f.hp > 0 && !f.hang) await push(f, dx, dy, 1);
    }
    await wait(0.15);
  });
}

// ---- Rook's bigger moves: dragging people through things, the wrecking ball, the tripwire ----
// Where someone being dragged ends up: still beside Rook, and through anything nasty that's on the way
export function towTo(f, r, x, y) {
  const nasty = (X, Y) =>
    hotTile(X, Y) && f.scalded != game.round ? 3 : under4(X, Y).some(i => wet[i] || ice[i]) && !f.wet ? 1 : 0;
  const c = [];
  for (const [a, b] of DIRS) {
    const X = x + a;
    const Y = y + b;
    if (
      Math.max(Math.abs(X - f.tx), Math.abs(Y - f.ty)) > 1 ||
      (X == f.tx && Y == f.ty) ||
      (X == x && Y == y) ||
      vt(X, Y) ||
      (X == r.tx && Y == r.ty) ||
      !walk(X, Y)
    )
      continue;
    const n = nasty(X, Y);
    if (n) c.push([X, Y, n]);
  }
  c.sort((a, b) => b[2] - a[2]);
  return c[0] || [r.tx, r.ty];
}
// Once a turn, so nobody gets cooked by pacing up and down
export function towed(f, r) {
  if (f.hp <= 0) return;
  if (hotTile(f.tx, f.ty) && f.scalded != game.round) {
    f.scalded = game.round;
    const lava = game.room.lava && game.col[(tf(f.ty) * W + tc(f.tx)) * 4 + 3] == 121;
    sparks(f.x, f.y - 8, 18, 60);
    sfx('fire', f.x);
    game.shake = 5;
    hurt(f, lava ? 4 : 2, 'Rook drags ' + f.n + ' through the ' + (lava ? 'molten fire!' : 'fire!'));
    if (f.hp > 0) scorch(f, lava ? 2 : 1);
  } else if (!f.wet && !hotTile(f.tx, f.ty) && under4(f.tx, f.ty).some(i => wet[i])) {
    f.wet = 2;
    say('Rook drags ' + f.n + ' through the water. They’re soaked.');
  }
}
// Everyone in the way of Rook flying to a spot with somebody in tow
export const mowed = (tx, ty) => {
  const r = rk();
  const b = held();
  const dx = tx - r.x;
  const dy = ty - r.y;
  const L = Math.hypot(dx, dy) || 1;
  return foes().filter(v => {
    if (v == b || v.hang || (isUp(v) != isUp(r) && game.room.high)) return false;
    const t = ((v.x - r.x) * dx + (v.y - r.y) * dy) / L;
    return t > 4 && t < L + 14 && Math.abs((v.x - r.x) * dy - (v.y - r.y) * dx) / L < 13;
  });
};
async function ballLands(b, mow, r, a, c) {
  let q = null;
  for (const [u, v] of DIRS) {
    const X = r.tx + u;
    const Y = r.ty + v;
    if (!walk(X, Y) || vt(X, Y)) continue;
    const d = Math.hypot(tc(X) - a, tf(Y) - c) + (hotTile(X, Y) ? -20 : 0);
    if (!q || d < q.d) q = { d, X, Y };
  }
  if (q) {
    b.tx = q.X;
    b.ty = q.Y;
  } else {
    letGo();
    const m = flood(r, 4);
    for (const k of m.keys())
      if (walk(k % TW, (k / TW) | 0)) {
        b.tx = k % TW;
        b.ty = (k / TW) | 0;
        break;
      }
  }
  b.x = tc(b.tx);
  b.y = tf(b.ty);
  const A = Math.atan2(r.y - c, r.x - a);
  const D = DIRS[(Math.round(A / (Math.PI / 4)) + 8) % 8];
  for (const v of mow) {
    v.mown = 0;
    if (game.over || v.hp <= 0) continue;
    hurt(v, 3, cap1(b.n) + ' smashes into ' + v.n + '!');
    if (!game.over && v.hp > 0 && !v.hang) await push(v, ...D, 1);
  }
  if (mow.length && !game.over && b.hp > 0)
    hurt(b, Math.min(3, mow.length), 'Rook uses ' + b.n + ' as a wrecking ball!');
  if (!game.over && b.hp > 0 && hotTile(b.tx, b.ty)) towed(b, r);
}
// A chain between two people, or a person and a wall, trips any enemy who runs across it. Once each
const segCut = (a, b, c, d, A, B, C, D) => {
  const s = (x, y, X, Y, p, q) => (X - x) * (q - y) - (Y - y) * (p - x);
  return s(a, b, c, d, A, B) * s(a, b, c, d, C, D) <= 0 && s(A, B, C, D, a, b) * s(A, B, C, D, c, d) <= 0;
};
export async function tripped(u, x0, y0) {
  if (!u.bad || u.kind == 'boss' || u.hp <= 0 || game.over) return false;
  const l = game.links.find(
    l =>
      !l.hold &&
      l.a != u &&
      l.b != u &&
      !(l.trip || []).includes(u) &&
      segCut(x0, y0, u.x, u.y, l.a.x, l.a.y, l.b.x, l.b.y),
  );
  if (!l) return false;
  (l.trip = l.trip || []).push(u);
  u.f = 0;
  sfx('chain', u.x);
  sfx('hit', u.x);
  game.shake = 5;
  pop(u.x, u.y - 10, 'Tripped!', '#ffd27a', 1);
  sparks(u.x, u.y - 3, 10, 50);
  hurt(u, 1, cap1(u.n) + ' trips over the chain and goes down.');
  if (u.hp > 0) {
    const y = u.y;
    await anim(0.3, k => {
      u.drop = k < 0.5 ? -6 * Math.sin(k * 6.28) : 0;
    });
  }
  u.drop = 0;
  await wait(0.25);
  return true;
}
