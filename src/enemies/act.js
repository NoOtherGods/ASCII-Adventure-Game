// Enemies doing what they said they would

import { PAL, spray, vfx } from '../art/effects.js';
import { game } from '../core/game.js';
import { sfx } from '../core/sound.js';
import { me } from '../core/state.js';
import { rnd } from '../core/util.js';
import { bossTurn, reinforce } from './boss.js';
import { blocked, clang, dm } from './kinds.js';
import { stands, stride, tgn } from './plan.js';
import { badSpot, coverSpot, sneakUp, wise } from './squads.js';
import { climb } from '../fight/cliffs.js';
import { anim, wait } from '../fight/clock.js';
import { doorRay } from '../fight/doors.js';
import { hurt, pop, scorch } from '../fight/hurt.js';
import { flood, trace, walkTo } from '../fight/move.js';
import { push, vt } from '../fight/push.js';
import { HR, canAim, inPath, los, shows, unseen } from '../fight/sight.js';
import { TW, tc, tf } from '../fight/state.js';
import { react } from '../fight/strike.js';
import { reveal } from '../fight/turn.js';
import { DIRS, all, gap, look, near, pals, stood, unit, walk } from '../fight/units.js';
import { T2, cap1 } from '../fight/words.js';
import { snapChain } from '../heroes/rook.js';
import { guardOf, shieldHit } from '../heroes/warrior.js';
import { upTop } from '../rooms/tilemap.js';
import { drag1 } from '../run/loot.js';
import { missOdds, strayArrow } from '../world/smoke.js';
import { unsafe } from '../world/storm.js';
import { flash, say, shards, sparks, steam } from '../world/stuff.js';
import { boozeBy, cutBy, kickBy } from '../world/things.js';
import { flamey } from '../world/walk.js';
import { bolt } from '../world/water.js';

async function advance(goal, msg, n = 4) {
  if (msg) say(msg);
  if (await sneakUp(goal, Math.min(n, stride()))) return;
  const m = flood(game.foe, 60);
  let best = null;
  for (const [k, v] of m) {
    const d = Math.max(Math.abs((k % TW) - goal[0]), Math.abs(((k / TW) | 0) - goal[1])) * 10 + v.d;
    if (!best || d < best.d) best = { k, d };
  }
  if (best) await walkTo(game.foe, trace(m, best.k).slice(0, Math.min(game.foe.mad ? 99 : n, stride())));
}
const press = () =>
  game.over || game.hero.hidden || game.hero.hp <= 0 || game.foe.hp <= 0
    ? 0
    : advance([game.hero.tx, game.hero.ty], '', 3);
export async function foeTurn() {
  const p = game.foe.plan || { k: 'advance' };
  const F = game.foe;
  const N = cap1(game.foe.n);
  game.foe.last = p.k;
  if (F.went) {
    F.went = 0;
    if (p.k == 'advance' || p.k == 'huddle' || (p.k != 'idle' && gap(F, game.hero.tx, game.hero.ty) > 1))
      return;
  }
  if (F.kind == 'runt' && p.k == 'idle1') return;
  if (p.k == 'robbed' && !game.foe.hang && !game.foe.frozen && !game.foe.stun) {
    say(N + ' looks for something that isn’t there anymore.');
    await anim(game.foe.weak ? 0.35 : 0.6, k => look(F, Math.cos(k * 9), Math.sin(k * 9)));
    return;
  }
  if (game.foe.hang) {
    say(N + ' climbs back up.');
    await climb(game.foe);
    return;
  }
  if (game.foe.frozen) {
    game.foe.frozen = 0;
    game.foe.wet = 1;
    say(N + ' spends the turn breaking out of the ice.');
    shards(game.foe.x, game.foe.y, 6, ['#e8f8ff', '#a8d8ee'], 16);
    await wait(0.5);
    return;
  }
  if (game.foe.stun) {
    game.foe.stun = 0;
    say(N + ' is stunned and loses a turn.');
    await wait(game.foe.weak ? 0.3 : 0.6);
    return;
  }
  if (game.hero.ready && game.foe.seenIt > 0 && !unseen()) {
    game.hero.ready = 0;
    say(N + ' saw that trick last time, and holds back.');
    await wait(0.6);
    return;
  }
  if (game.foe.blind) {
    game.foe.blind = 0;
    game.foe.stun = 0;
    say(N + ' swings at nothing, still blinded.');
    await anim(game.foe.weak ? 0.3 : 0.5, k => look(F, Math.cos(k * 9), Math.sin(k * 9)));
    return;
  }
  if (p.k == 'held') {
    game.foe.pulls = (game.foe.pulls || 0) + 1;
    say(p.out ? N + ' breaks loose from the chain!' : N + ' struggles, but can’t get loose.');
    sfx('chain', F.x);
    const a = F.x;
    await anim(0.35, k => {
      F.x = a + Math.sin(k * 25) * 2;
    });
    F.x = a;
    if (p.out) {
      snapChain(F);
      F.pulls = 0;
      F.loose = game.round;
    }
    return;
  }
  if (game.foe.burning && game.foe.hp <= 4 && !game.foe.weak && Math.random() < 0.75) {
    game.foe.burning = 0;
    say(N + ' rolls to put the fire out.');
    steam(game.foe.x, game.foe.y, 8);
    await wait(0.6);
    return;
  }
  if (game.foe.kind == 'boss' && p.spots) await reinforce(p.spots);
  if (p.k == 'order') return bossTurn(p);
  if (p.k == 'huddle') {
    await advance([p.to.tx, p.to.ty]);
    return;
  }
  if (p.k == 'summon') {
    sfx('summon', game.foe.x);
    game.foe.next = game.round + 4;
    game.foe.calls = (game.foe.calls || 0) + 1;
    for (const [x, y] of p.spots) {
      vfx('pillar', tc(x), tf(y) + 2, 0.8, { r: 8, h: 30 });
      vfx('ring', tc(x), tf(y), 0.6, { p: 'soul', r: 18 });
    }
    look(game.foe, p.spots[0][0] - game.foe.tx, p.spots[0][1] - game.foe.ty);
    await anim(0.35, k => {
      for (const [x, y] of p.spots)
        game.parts.push({
          x: tc(x) + rnd(-6, 6),
          y: tf(y),
          vx: 0,
          vy: -26 * k - 8,
          a: 0,
          l: 0.5,
          s: '#7affb0',
          z: 1,
        });
    });
    let n = 0;
    for (const [x, y] of p.spots) {
      const v = stood(x, y);
      if (v || !walk(x, y)) {
        if (v && v.hp > 0)
          say(
            T2(
              v,
              'You’re standing on the mark. Nothing comes through.',
              '% is blocking the mark. Nothing comes through.',
            ),
          );
        continue;
      }
      const i = unit('imp', x, y);
      game.mob.push(i);
      n++;
      flash.push({ x: i.x, y: i.y, i: 2, g: 1 });
      sparks(i.x, i.y - 4, 14, 40, 1);
    }
    if (n) say(n > 1 ? 'Two imps claw their way in.' : 'An imp claws its way in.');
    await wait(0.4);
    return;
  }
  if (p.k == 'idle') {
    game.foe.dozing = 0;
    sfx('hex', game.foe.x);
    pop(game.foe.x, game.foe.y, '!', '#ff8a78', 1);
    say(N + ' spots you.');
    await wait(game.foe.weak ? 0.2 : 0.4);
    return;
  }
  if (game.foe.kind == 'hound' && game.hero.hidden && !unseen()) {
    reveal();
    sfx('imp', game.foe.x);
    say('The hound sniffs ' + (game.hero == me ? 'you' : game.hero.n) + ' out.');
    await wait(0.4);
  }
  if (p.k == 'relight' && game.lights.includes(p.l) && !p.l.on) {
    const m = flood(game.foe, stride() + 2);
    let b = null;
    for (const [k, v] of m)
      if (Math.hypot(tc(k % TW) - p.l.x, tf((k / TW) | 0) - p.l.y) < 30 && (!b || v.d < b.d))
        b = { k, d: v.d };
    if (b) {
      if (!(await walkTo(game.foe, trace(m, b.k)))) return;
      look(game.foe, p.l.x - game.foe.x, p.l.y - game.foe.y);
      p.l.on = true;
      game.foe.lit1 = 1;
      sfx('fire', p.l.x);
      sparks(p.l.x, p.l.y - p.l.z, 18, 40);
      say(N + ' lights it again.');
      await wait(0.4);
      return;
    }
  }
  if (p.k == 'shoot') {
    if (p.spot ? !los(game.foe, game.hero) : !canAim(game.foe, game.hero)) {
      say(
        N +
          (los(game.foe, game.hero)
            ? ' can’t see ' + (game.hero == me ? 'you' : game.hero.n) + ' in the dark.'
            : ' loses the shot.'),
      );
      await wait(0.35);
    } else {
      let u = inPath(game.foe, game.hero);
      let a = game.foe.x;
      let b = game.foe.y - 10;
      let X = u.x;
      let Y = u.y - 9;
      const R = doorRay(game.foe, u);
      if (R) {
        X = tc(R.d.tx);
        Y = tf(R.d.ty) - 7;
      }
      look(game.foe, X - a, Y - b);
      await wait(0.18);
      if (!R && Math.random() < missOdds(game.foe, u)) {
        say('The smoke spoils the shot. It misses ' + (u == me ? 'you' : u.n) + '.');
        await strayArrow(game.foe, u);
        await wait(0.3);
        return;
      }
      sfx('whoosh', a);
      const q = vfx('arrow', a, b, 9, { dir: Math.atan2(Y - b, X - a) });
      if (R) {
        await anim(Math.max(0.08, Math.hypot(X - a, Y - b) / 480), k => {
          q.x = a + (X - a) * k;
          q.y = b + (Y - b) * k;
        });
        sfx('light', X);
        flash.push({ x: X, y: Y, i: 2, w: 1 });
        u = R.v;
        a = tc(R.o.tx);
        b = tf(R.o.ty) - 7;
        X = R.x;
        Y = R.y - 7;
        q.x = a;
        q.y = b;
        q.dir = Math.atan2(Y - b, X - a);
      }
      await anim(Math.max(0.1, Math.hypot(X - a, Y - b) / 480), k => {
        q.x = a + (X - a) * k;
        q.y = b + (Y - b) * k;
      });
      q.l = 0;
      if (R) {
        if (!u) say('The arrow goes in one door and out the other, into nothing.');
        else if (!u.bad && guardOf(u, a, b + 7)) shieldHit(guardOf(u, a, b + 7), u, dm(F));
        else
          hurt(
            u,
            dm(F) + 2,
            u.bad
              ? cap1(u.n) + ' gets the arrow instead!'
              : 'The arrow comes out of the door at ' + (u == me ? 'you' : u.n) + '.',
          );
        await wait(0.3);
        return;
      }
      if (u == game.hero && game.hero.ready) {
        game.hero.ready = 0;
        game.foe.seenIt = 2;
        flash.push({ x: X, y: Y, i: 2, w: 1 });
        const z = vfx('arrow', X, Y, 9, { dir: Math.atan2(b - Y, a - X) });
        await anim(0.2, k => {
          z.x = X + (a - X) * k;
          z.y = Y + (b - Y) * k;
        });
        z.l = 0;
        hurt(
          game.foe,
          3,
          T2(game.hero, 'You knock the arrow straight back.', '% knocks the arrow straight back.'),
        );
      } else if (blocked(u, F.x, F.y)) clang(u);
      else
        hurt(
          u,
          dm(F),
          u == me
            ? 'An arrow hits you.'
            : u.bad
              ? cap1(u.n) + ' walked into the arrow!'
              : 'An arrow hits ' + u.n + '.',
        );
      await wait(0.3);
      return;
    }
  }
  if (unseen()) {
    await advance(game.hero.seen || [game.hero.tx, game.hero.ty], N + ' searches where they last saw you.');
    if (gap(game.foe, game.hero.tx, game.hero.ty) <= (game.foe.kind == 'lamp' ? 4 : 1) && game.hero.hidden) {
      reveal();
      say(game.foe.kind == 'lamp' ? 'The lamplighter’s light finds you.' : N + ' found you.');
    } else {
      const l = game.lights.find(
        l => !l.on && flamey(l) && !l.kicked && Math.hypot(l.x - game.foe.x, l.y - game.foe.y) < 44,
      );
      if (l && !game.foe.weak) {
        l.on = true;
        say(N + ' relights the ' + (l.kick ? 'brazier' : l.type == 'swing' ? 'lantern' : 'fire') + '.');
      }
    }
    return;
  }
  if (p.k == 'grab') {
    const h = game.hero;
    if (Math.hypot(F.x - h.x, F.y - h.y) >= HR || !los(F, h))
      return advance([h.tx, h.ty], 'Rook’s hook can’t reach ' + tgn() + '.');
    look(F, h.x - F.x, h.y - F.y);
    sfx('chain', F.x);
    const a = { x: F.x, y: F.y };
    game.chainFx = { a: F, b: a };
    await anim(0.18, k => {
      a.x = F.x + (h.x - F.x) * k;
      a.y = F.y + (h.y - F.y) * k;
    });
    game.chainFx = { a: F, b: h };
    hurt(h, 1, T2(h, 'Rook hooks you and hauls you in.', 'Rook hooks % and hauls them in.'));
    if (!game.over && h.hp > 0 && !h.hang) await drag1(h, F);
    game.chainFx = null;
    await wait(0.2);
    return;
  }
  const m = flood(game.foe, stride());
  if (p.k == 'screen') {
    const w = p.ward;
    const q = w && w.hp > 0 && coverSpot(game.foe, w, game.hero, m);
    if (!q) return advance([game.hero.tx, game.hero.ty]);
    say(N + ' steps in front of ' + w.n + '.');
    await walkTo(game.foe, trace(m, q.k));
    look(F, game.hero.x - F.x, game.hero.y - F.y);
    return;
  }
  if (p.k == 'hex') {
    sfx('hex', game.foe.x);
    look(game.foe, p.x - game.foe.x, p.y - game.foe.y);
    let a = game.foe.x;
    let b = game.foe.y - 18;
    let o = null;
    const R = doorRay(game.foe, p);
    if (R) {
      const X = tc(R.d.tx);
      const Y = tf(R.d.ty) - 6;
      await anim(Math.max(0.15, Math.hypot(X - a, Y - b) / 260), k =>
        spray(a + (X - a) * k, b + (Y - b) * k, 3, 20, PAL.soul, { gv: -20, l: 0.6 }),
      );
      sfx('light', X);
      a = tc(R.o.tx);
      b = tf(R.o.ty) - 8;
      p.x = R.x;
      p.y = R.y;
      say('The hex goes in one door and out the other.');
    }
    const back = game.hero.ready && near(game.hero, p.x, p.y, 14);
    await anim(Math.max(0.2, Math.hypot(p.x - a, p.y - b) / 230), k => {
      const X = a + (p.x - a) * k;
      const Y = b + (p.y - 8 - b) * k;
      spray(X, Y, 2, 22, PAL.soul, { gv: -20, l: 0.7 });
      if (k >= 1) {
        vfx('burst', X, Y, 0.5, { p: 'soul', r: 15 });
        vfx('ring', X, Y + 8, 0.4, { p: 'soul', r: 20 });
      }
      for (let i = 0; i < 3; i++)
        game.parts.push({ x: X + rnd(-3, 3), y: Y + rnd(-3, 3), vx: 0, vy: 0, a: 0, l: 0.35, g: 1 });
      if (!o) flash.push((o = { x: X, y: Y, i: 1.6, g: 1 }));
      o.x = X;
      o.y = Y + 8;
      o.i = 1.6;
    });
    if (back) {
      game.hero.ready = 0;
      game.foe.seenIt = 2;
      bolt(p.x, p.y - 8, a, b, 0.4);
      hurt(game.foe, 3, T2(game.hero, 'You throw the hex straight back.', '% throws the hex straight back.'));
      await wait(0.3);
      return;
    }
    sparks(p.x, p.y - 6, 26, 60, 1);
    let h = 0;
    for (const u of all())
      if (u != F && near(u, p.x, p.y, 13)) {
        h = 1;
        if (u.booze) {
          u.booze = 0;
          pop(u.x, u.y - 14, 'Ignited!', '#ffb060');
          sfx('fire', u.x);
          hurt(u, 4, T2(u, 'The hex lights the booze on you!', 'The hex lights the booze on %!'));
          scorch(u);
        } else hurt(u, 2, T2(u, 'The hex burns you.', 'The hex burns %.'));
      }
    if (!h) say('The hex hits empty floor.');
    await wait(0.3);
    return;
  }
  if ((game.foe.kind == 'caller' && (p.k == 'flee' || p.k == 'advance')) || game.foe.kind == 'archer') {
    const far = game.foe.kind == 'archer' ? 195 : 145;
    let can = 0;
    let b = null;
    for (const [k, v] of m) {
      const x = k % TW;
      const y = (k / TW) | 0;
      const g = Math.min(...pals().map(u => gap(u, x, y)));
      const s =
        (Math.hypot(tc(x) - game.hero.x, tf(y) - game.hero.y) < far &&
        los({ x: tc(x), y: tf(y) }, game.hero) &&
        (game.foe.kind != 'archer' ||
          shows(game.hero) ||
          Math.hypot(tc(x) - game.hero.x, tf(y) - game.hero.y) < 48)
          ? ((can = 1), 4)
          : 0) -
        Math.abs(g - 5) -
        v.d * 0.1 +
        (upTop(y) ? 3.5 : 0) -
        (unsafe(x, y) ? 6 : 0) -
        (DIRS.some(([a, b]) => vt(x + a, y + b)) ? 1.5 : 0) -
        (wise()
          ? badSpot(game.foe, x, y) * 0.5 +
            (game.foe.kind == 'archer' && inPath({ x: tc(x), y: tf(y) }, game.hero)?.bad ? 2.5 : 0)
          : 0);
      if (!b || s > b.s) b = { k, s };
    }
    if (!can)
      return advance(
        [game.hero.tx, game.hero.ty],
        N + ' comes looking for ' + (game.hero == me ? 'you' : game.hero.n) + '.',
      );
    say(
      game.foe.mad
        ? N + ' goes for ' + (game.hero == me ? 'you' : game.hero.n) + '.'
        : N + ' keeps their distance.',
    );
    const ok = await walkTo(game.foe, trace(m, b.k));
    if (
      ok &&
      game.foe.mad &&
      p.k == 'advance' &&
      game.foe.kind == 'archer' &&
      canAim(game.foe, game.hero) &&
      !inPath(game.foe, game.hero).bad
    ) {
      p.k = 'shoot';
      p.dmg = dm(game.foe);
      return foeTurn();
    }
    return;
  }
  if (p.k == 'slash' || p.k == 'shove' || p.k == 'nip' || p.k == 'drain') {
    const st = stands(m).sort((a, b) => (p.k == 'shove' ? b.v - a.v || a.d - b.d : a.d - b.d))[0];
    if (!st)
      return advance(
        [game.hero.tx, game.hero.ty],
        T2(game.hero, N + ' can’t reach you.', N + ' can’t reach ' + game.hero.n + '.'),
      );
    if (!(await walkTo(game.foe, trace(m, st.k)))) return;
    look(game.foe, st.dx, st.dy);
    const a = game.foe.x;
    const b = game.foe.y;
    await anim(0.16, k => {
      const q = Math.sin(k * 3.14) * 6;
      F.x = a + st.dx * q;
      F.y = b + st.dy * q;
    });
    game.foe.x = a;
    game.foe.y = b;
    if (await react('melee')) return;
    if (game.hero.ward == 'reel' && (p.k == 'shove' || p.k == 'drain')) {
      hurt(game.hero, 1);
      await wait(0.3);
      return;
    }
    {
      const w = (p.k == 'shove' || p.k == 'drain') && guardOf(game.hero, F.x, F.y);
      if (w) {
        shieldHit(w, game.hero, p.k == 'shove' ? 2 : 1);
        await wait(0.3);
        return;
      }
    }
    const D = dm(game.foe);
    const v = game.foe.kind == 'shield' ? ' bashes ' : game.foe.kind == 'lamp' ? ' hits ' : ' slashes ';
    if (p.k == 'drain') {
      const n = Math.min(3, game.hero.mana);
      game.hero.mana -= n;
      game.foe.stole = (game.foe.stole || 0) + n;
      sfx('dark', game.foe.x);
      pop(game.hero.x, game.hero.y, '-' + n + ' mana', '#9fc0ff');
      for (let i = 0; i < 18; i++)
        game.parts.push({
          x: game.hero.x + rnd(-6, 6),
          y: game.hero.y - rnd(2, 16),
          vx: (game.foe.x - game.hero.x) * 2,
          vy: (game.foe.y - game.hero.y) * 2 - 8,
          a: 0,
          l: 0.45,
          pal: PAL.water,
          z: 2,
          gv: 0,
        });
      say(
        'The leech drinks ' +
          n +
          ' of ' +
          (game.hero == me ? 'your' : game.hero.n + '’s') +
          ' mana. Kill it to get it back.',
      );
      await wait(0.3);
    } else if (p.k == 'nip')
      hurt(game.hero, D, T2(game.hero, N + ' bites you.', N + ' bites ' + game.hero.n + '.'));
    else if (p.k == 'slash') {
      hurt(game.hero, D, T2(game.hero, N + v + 'you.', N + v + game.hero.n + '.'));
      if (game.foe.kind == 'lamp' && game.hero.booze && game.hero.hp > 0) {
        game.hero.booze = 0;
        scorch(game.hero);
        say('The lantern lights the booze!');
      }
    } else {
      say(T2(game.hero, N + ' shoves you.', N + ' shoves ' + game.hero.n + '.'));
      await push(game.hero, st.dx, st.dy, 2);
    }
    return;
  }
  if (p.k == 'kick' && game.lights.includes(p.l) && !p.l.kicked && m.has(p.to)) {
    if (!(await walkTo(game.foe, trace(m, p.to)))) return;
    await kickBy(game.foe, p.l);
    return press();
  }
  if (p.k == 'cut' && game.lights.includes(p.l) && !p.l.fall) {
    await cutBy(game.foe, p.l);
    return press();
  }
  if (p.k == 'prop' && game.props.includes(p.o) && m.has(p.to)) {
    if (!(await walkTo(game.foe, trace(m, p.to)))) return;
    if (game.hero.ready && p.z(game.hero.x, game.hero.y) && p.o.k != 'bell') await react('lantern');
    await p.o.use(game.foe);
    return game.over ? 0 : press();
  }
  if (p.k == 'booze') {
    game.foe.bottles--;
    if (game.hero.ready && near(game.hero, p.x, p.y, 22)) {
      game.hero.ready = 0;
      game.foe.seenIt = 2;
      look(game.foe, p.x - game.foe.x, p.y - game.foe.y);
      const x = game.foe.x + (p.x - game.foe.x) * 0.12;
      const y = game.foe.y + (p.y - game.foe.y) * 0.12;
      await wait(0.15);
      bolt(game.hero.x, game.hero.y - 10, x, y - 16);
      shards(x, y, 18, ['#5fbf74', '#c8ffd4'], 18);
      flash.push({ x, y, i: 4 });
      sparks(x, y - 14, 50, 80);
      game.foe.wet = 0;
      hurt(
        game.foe,
        3,
        T2(
          game.hero,
          'You blast the bottle over their own head!',
          '% blasts the bottle over their own head!',
        ),
      );
      scorch(game.foe);
      await wait(0.5);
      return;
    }
    await boozeBy(game.foe, p.x, p.y);
    return press();
  }
  return advance([game.hero.tx, game.hero.ty]);
}
