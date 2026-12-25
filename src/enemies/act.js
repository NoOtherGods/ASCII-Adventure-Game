// Enemies doing what they said they would

import { PAL } from '../art/effects.js';
import { game } from '../core/game.js';
import { sfx } from '../core/sound.js';
import { me } from '../core/state.js';
import { rnd } from '../core/util.js';
import { bossTurn, reinforce } from './boss.js';
import { KIND, dm } from './kinds.js';
import { MOVES, PASS } from './moves.js';
import { stands, stride } from './plan.js';
import { badSpot, sneakUp, wise } from './squads.js';
import { climb } from '../fight/cliffs.js';
import { anim, wait } from '../fight/clock.js';
import { hurt, pop, scorch } from '../fight/hurt.js';
import { flood, trace, walkTo } from '../fight/move.js';
import { push, vt } from '../fight/push.js';
import { canAim, inPath, los, shows, unseen } from '../fight/sight.js';
import { TW, tc, tf } from '../fight/state.js';
import { react } from '../fight/strike.js';
import { reveal } from '../fight/turn.js';
import { DIRS, gap, look, pals } from '../fight/units.js';
import { T2, cap1 } from '../fight/words.js';
import { snapChain } from '../heroes/rook.js';
import { guardOf, shieldHit } from '../heroes/warrior.js';
import { upTop } from '../rooms/tilemap.js';
import { unsafe } from '../world/storm.js';
import { say, shards, steam } from '../world/stuff.js';
import { flamey } from '../world/walk.js';

export async function advance(goal, msg, n = 4) {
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
export const press = () =>
  game.over || game.hero.hidden || game.hero.hp <= 0 || game.foe.hp <= 0
    ? 0
    : advance([game.hero.tx, game.hero.ty], '', 3);
// Find somewhere with a view, but out of reach. aims: needs to see who they're shooting
// The spot they'd shoot from, out of everywhere they can walk to. can: is there one at all
function shootFrom(m, { far, aims }) {
  let can = 0;
  let b = null;
  for (const [k, v] of m) {
    const x = k % TW;
    const y = (k / TW) | 0;
    const g = Math.min(...pals().map(u => gap(u, x, y)));
    const s =
      (Math.hypot(tc(x) - game.hero.x, tf(y) - game.hero.y) < far &&
      los({ x: tc(x), y: tf(y) }, game.hero) &&
      (!aims || shows(game.hero) || Math.hypot(tc(x) - game.hero.x, tf(y) - game.hero.y) < 48)
        ? ((can = 1), 4)
        : 0) -
      Math.abs(g - 5) -
      v.d * 0.1 +
      (upTop(y) ? 3.5 : 0) -
      (unsafe(x, y) ? 6 : 0) -
      (DIRS.some(([a, b]) => vt(x + a, y + b)) ? 1.5 : 0) -
      (wise()
        ? badSpot(game.foe, x, y) * 0.5 + (aims && inPath({ x: tc(x), y: tf(y) }, game.hero)?.bad ? 2.5 : 0)
        : 0);
    if (!b || s > b.s) b = { k, s };
  }
  return { can, b };
}
// An archer who's been taunted runs up and shoots in the same turn. The warnings ask this, so that's never a surprise
export function runsAndShoots(e, m) {
  const K = KIND[e.kind].keepsAway;
  if (!e.mad || !K || !K.aims || e.plan.k != 'advance') return false;
  const { can, b } = shootFrom(m, K);
  if (!can) return false;
  const from = { ...e, tx: b.k % TW, ty: (b.k / TW) | 0, x: tc(b.k % TW), y: tf((b.k / TW) | 0) };
  return canAim(from, game.hero) && !inPath(from, game.hero).bad;
}
async function keepAway(p, N, m, K) {
  const { aims } = K;
  const { can, b } = shootFrom(m, K);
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
    aims &&
    canAim(game.foe, game.hero) &&
    !inPath(game.foe, game.hero).bad
  ) {
    p.k = 'shoot';
    p.dmg = dm(game.foe);
    return foeTurn();
  }
  return;
}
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
  if (p.k == 'idle') {
    game.foe.dozing = 0;
    sfx('hex', game.foe.x);
    pop(game.foe.x, game.foe.y, '!', '#ff8a78', 1);
    say(N + ' spots you.');
    await wait(game.foe.weak ? 0.2 : 0.4);
    return;
  }
  const K = KIND[F.kind];
  const mv = MOVES[p.k];
  await K.before?.();
  if (mv && mv.blind && (await mv.go(p, { F, N })) != PASS) return;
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
  const m = flood(game.foe, stride());
  const w = K.keepsAway;
  if (w && (w.aims || p.k == 'flee' || p.k == 'advance')) return keepAway(p, N, m, w);
  if (mv && !mv.blind && (await mv.go(p, { F, N, m })) != PASS) return;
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
    const v = K.swings || ' slashes ';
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
  return advance([game.hero.tx, game.hero.ty]);
}
