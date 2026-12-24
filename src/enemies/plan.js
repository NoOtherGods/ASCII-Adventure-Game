// Enemies list every option against everyone, score it, and take the best

import { game } from '../core/game.js';
import { me } from '../core/state.js';
import { rnd } from '../core/util.js';
import { bossPlan, runtPlan } from './boss.js';
import { KIND, dm, isBlade } from './kinds.js';
import { gangUp, wardOf, wise } from './squads.js';
import { doorRay } from '../fight/doors.js';
import { smasher } from '../fight/launch.js';
import { flood } from '../fight/move.js';
import { slide } from '../fight/push.js';
import { HR, canAim, inPath, los, shows, unseen } from '../fight/sight.js';
import { TW, tc, tf } from '../fight/state.js';
import { DIRS, close, foes, gap, hotTile, look, near, prey, walk } from '../fight/units.js';
import { mag } from '../heroes/heroes.js';
import { upTop } from '../rooms/tilemap.js';
import { missOdds } from '../world/smoke.js';
import { unsafe } from '../world/storm.js';
import { nearFire } from '../world/stuff.js';
import { cone, edgy, propPlan, snap } from '../world/things.js';
import { flamey } from '../world/walk.js';

// ---- enemies: list every option against everyone, score what it would do, take the best ----
function shoveWorth(dx, dy) {
  const q = slide(game.hero, dx, dy, 2);
  return q.hit == 'fall'
    ? game.hero.grabbed
      ? 6
      : 5
    : q.hit == 'hearth' || q.hit == 'lava'
      ? 4
      : q.hit == 'fire'
        ? 2.6
        : q.hit == 'drop'
          ? 4
          : q.dmg;
}
export const stride = () =>
  game.foe.pin ? 0 : (game.foe.slow ? 2 : KIND[game.foe.kind].step) * (game.foe.mad ? 2 : 1);
export function stands(m) {
  const o = [];
  for (const [a, b] of DIRS) {
    const x = game.hero.tx + a;
    const y = game.hero.ty + b;
    const k = y * TW + x;
    if (m.has(k))
      o.push({
        k,
        dx: -a,
        dy: -b,
        d: m.get(k).d + edgy(x, y, -a, -b) + (unsafe(x, y) ? 2 : 0),
        v: shoveWorth(-a, -b),
      });
  }
  return o;
}
export const tgn = () => (game.hero == me && !game.eyesOnly ? 'you' : game.hero.n);
// Whoever Rook has hold of can't go for Rook. They can still hit a friend who's in reach. Let go, and they think again
export const gripBy = u => {
  const l = u.kind != 'boss' && u.kind != 'runt' && game.links.find(l => l.hold && l.a == u);
  return l && l.b.hp > 0 ? l.b : null;
};
// They fight it: a captain gets loose after one turn, the others after two, the little ones never. Then they're ready for it for a turn
const heldPlan = u =>
  !u.weak && (u.pulls || 0) >= (u.kind == 'captain' ? 0 : 1)
    ? { k: 'held', n: 'Breaking loose', out: 1 }
    : { k: 'held', n: 'Held' };
export function gripPlans() {
  const h0 = game.hero;
  const f0 = game.foe;
  for (const e of foes()) {
    const p = e.plan;
    const g = gripBy(e);
    if (!p || p.k == 'robbed' || p.k == 'climb') continue;
    if (g ? p.tg == g || p.k == 'idle' || /^(advance|flee|screen|summon)$/.test(p.k) : p.k == 'held') {
      if (g) e.dozing = 0;
      game.foe = e;
      plan();
    }
  }
  game.hero = h0;
  game.foe = f0;
}
export function plan() {
  const m = flood(game.foe, stride());
  const o = [];
  const E = game.foe;
  const add = (k, n, sc, e = {}) =>
    o.push({
      k,
      n,
      tg: game.hero,
      s:
        sc +
        Math.random() * 0.6 -
        (E.last == k && k != 'nip' ? 0.7 : 0) +
        (game.hero.guard ? 2.2 : 0) +
        (game.duo ? (game.hero.kind == 'bones' ? -0.4 : game.hero.hp < 4 ? 0.5 : 0) : 0) +
        gangUp(E, game.hero, e.dmg),
      ...e,
    });
  const keep = game.hero;
  if (game.foe.hang) {
    game.foe.plan = { k: 'climb', n: 'Climbing back up' };
    return;
  }
  if (game.foe.dozing) {
    game.foe.plan = { k: 'idle', n: 'Unaware' };
    return;
  }
  if (game.foe.kind == 'boss') {
    bossPlan();
    return;
  }
  if (game.foe.kind == 'runt' && runtPlan()) return;
  const seen = [];
  const grip = gripBy(game.foe);
  for (const a of game.tauntBy ? [game.tauntBy] : prey()) {
    if (a == grip) continue;
    game.hero = a;
    if (game.tauntBy || !unseen()) {
      a.seen = [a.tx, a.ty];
      seen.push(a);
    }
  }
  if (grip && !seen.length) {
    game.foe.plan = heldPlan(game.foe);
    game.hero = keep;
    return;
  }
  if (!seen.length) {
    game.hero = close(prey(), game.foe) || keep;
    game.foe.plan = { k: 'search', n: 'Searching', tg: game.hero };
    game.hero = keep;
    return;
  }
  for (const a of seen) {
    game.hero = a;
    const t = tgn();
    const st = stands(m);
    const d = Math.hypot(game.hero.x - game.foe.x, game.hero.y - game.foe.y);
    if (game.foe.kind == 'leech' && mag(game.hero) && game.hero.mana > 0) {
      if (st.length) add('drain', 'Drink ' + Math.min(3, game.hero.mana) + ' mana', 2.6);
      add('advance', 'After ' + (game.hero == me ? 'your' : game.hero.n + '’s') + ' mana', 0.9 - d / 400);
      continue;
    }
    if (game.foe.weak) {
      const n = dm(game.foe);
      if (st.length) add('nip', 'Bite ' + t + ', ' + n, 2, { dmg: n });
      add('advance', 'Coming for ' + t, 0.4 - d / 400);
      continue;
    }
    if (game.foe.kind == 'archer') {
      if (canAim(game.foe, game.hero) && !inPath(game.foe, game.hero).bad && !doorRay(game.foe, game.hero))
        add('shoot', 'Shoot ' + t + ', ' + dm(game.foe), 2.5 * (1 - missOdds(game.foe, game.hero) * 0.6), {
          dmg: dm(game.foe),
        });
      if (!game.foe.mad && gap(game.foe, game.hero.tx, game.hero.ty) <= 2) add('flee', 'Backing away', 2.2);
      add(
        'advance',
        los(game.foe, game.hero) && !shows(game.hero) ? 'Can’t see ' + t : 'Looking for a shot',
        0.3 - d / 900,
      );
      continue;
    }
    if (game.foe.kind == 'lamp' && !game.foe.mad)
      for (const l of game.lights)
        if (
          !l.on &&
          flamey(l) &&
          !l.kicked &&
          !l.fall &&
          !E.lit1 &&
          [...m.keys()].some(k => Math.hypot(tc(k % TW) - l.x, tf((k / TW) | 0) - l.y) < 30)
        ) {
          add(
            'relight',
            'Relighting the ' + (l.kick ? 'brazier' : l.type == 'swing' ? 'lantern' : 'fire'),
            2.7,
            { l },
          );
          break;
        }
    if (game.foe.kind == 'caller') {
      const soak =
        game.hero.booze ||
        foes().some(
          u =>
            u != E &&
            u.plan &&
            u.plan.k == 'booze' &&
            u.plan.tg == game.hero &&
            !u.stun &&
            !u.blind &&
            !u.frozen,
        );
      if (d < 150 && los(game.foe, game.hero))
        add('hex', soak ? 'Light the booze on ' + t + ', 4' : 'Hex ' + t + ', 2', soak ? 3.6 : 2, {
          x: game.hero.x,
          y: game.hero.y,
          dmg: soak ? 4 : 2,
        });
      if (!game.foe.mad && gap(game.foe, game.hero.tx, game.hero.ty) <= 2) add('flee', 'Backing away', 2.3);
      add('advance', 'Watching', 0.2);
      continue;
    }
    if (
      game.foe.kind == 'lost' &&
      d < HR &&
      gap(game.foe, game.hero.tx, game.hero.ty) > 1 &&
      los(game.foe, game.hero)
    )
      add('grab', 'Hook ' + t + ' in, 1', 2.6, { dmg: 1 });
    if (st.length) {
      const D = dm(game.foe);
      const v =
        smasher(game.foe) && !game.hero.guard
          ? 'Launch '
          : game.foe.kind == 'shield'
            ? 'Bash '
            : game.foe.kind == 'lamp'
              ? 'Hit '
              : 'Slash ';
      add('slash', game.duo ? v + t + ', ' + D : v.trim() + ', ' + D + ' damage', 2.4, { dmg: D });
      const b = Math.max(...st.map(q => q.v));
      if (b >= 1)
        add(
          'shove',
          'Shove ' +
            t +
            (b >= 5
              ? ' off the edge'
              : b == 4 && upTop(game.hero.ty)
                ? ' off the balcony'
                : b > 2
                  ? ' into fire'
                  : ' into something') +
            (b >= 4 ? '' : ', ' + Math.round(b)),
          0.8 + Math.min(b, 2.6),
          { dmg: b >= 5 ? 0 : Math.round(b) },
        );
    }
    if (game.foe.kind == 'shield' && !game.foe.mad && !st.length && wise()) {
      const w = wardOf(E, game.hero);
      if (w) add('screen', 'Covering ' + w.n, 1.1, { ward: w });
    }
    if (!isBlade(game.foe) || game.foe.mad) {
      add('advance', 'Closing in', 0.4 - (game.duo ? d / 500 : 0));
      continue;
    }
    const foul = f => 1.2 * foes().filter(u => u != E && f(u)).length;
    for (const l of game.lights) {
      if (l.kick && l.on && !l.kicked)
        for (const [k] of m) {
          const x = k % TW;
          const y = (k / TW) | 0;
          const a = snap(Math.atan2(l.by - tf(y), l.bx - tc(x)));
          if (Math.hypot(l.bx - tc(x), l.by - tf(y)) < 25 && cone(game.hero, l, a)) {
            add('kick', 'Kick the brazier at ' + t, 2.9 - foul(u => cone(u, l, a)), { l, to: k, a, dmg: 2 });
            break;
          }
        }
      if (
        l.type == 'swing' &&
        l.on &&
        near(game.hero, l.x, l.y, l.big ? 26 : 15) &&
        Math.hypot(l.x - game.foe.x, l.y - game.foe.y) < 92
      )
        add(
          'cut',
          'Drop the ' + (l.big ? 'chandelier' : 'lantern') + ' on ' + t,
          3.1 - foul(u => near(u, l.x, l.y, l.big ? 26 : 15)),
          { l, dmg: 3 },
        );
    }
    if (game.foe.bottles > 0 && d > 34 && d < 130 && los(game.foe, game.hero)) {
      const f =
        game.hero.burning ||
        nearFire(game.hero.x, game.hero.y, 18) ||
        game.lights.some(
          l =>
            l.on && flamey(l) && l.type != 'swing' && Math.hypot(l.x - game.hero.x, l.y - game.hero.y) < 20,
        );
      add(
        'booze',
        f ? 'Throw booze on the fire by ' + t : 'Throw booze at ' + t,
        f ? 2.7 : foes().some(u => u.kind == 'caller') ? 2.5 : 1,
        { x: game.hero.x, y: game.hero.y, dmg: f ? 2 : 0 },
      );
    }
    propPlan(m, add);
    add('advance', 'Closing in', 0.4 - (game.duo ? d / 500 : 0));
  }
  if (
    game.foe.kind == 'caller' &&
    !game.foe.mad &&
    game.round >= (game.foe.next || 0) &&
    (game.foe.calls || 0) < 3 &&
    foes().filter(f => f.weak).length < 3 &&
    game.mob.length < 7
  ) {
    game.hero = close([...seen], game.foe);
    const c = [];
    for (let y = game.foe.ty - 3; y <= game.foe.ty + 3; y++)
      for (let x = game.foe.tx - 3; x <= game.foe.tx + 3; x++)
        if (walk(x, y) && !hotTile(x, y) && gap(game.foe, x, y) > 0 && los(game.foe, { x: tc(x), y: tf(y) }))
          c.push([x, y, Math.hypot(tc(x) - game.hero.x, tf(y) - game.hero.y) + rnd(0, 50)]);
    c.sort((a, b) => a[2] - b[2]);
    if (c.length > 1) add('summon', 'Calling 2 imps', 2.9, { spots: c.slice(0, 2) });
  }
  game.hero = keep;
  o.sort((a, b) => b.s - a.s);
  game.foe.plan = grip && (!o[0] || /^(advance|flee|screen)$/.test(o[0].k)) ? heldPlan(game.foe) : o[0];
  if (!game.foe.plan.tg) return;
  if (
    game.foe.kind == 'shield' &&
    !game.foe.open &&
    !game.foe.stun &&
    !game.foe.frozen &&
    !game.foe.blind &&
    o[0].tg
  )
    look(game.foe, o[0].tg.x - game.foe.x, o[0].tg.y - game.foe.y);
}
