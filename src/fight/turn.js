// Turns

import { moveBody } from '../art/bodies.js';
import { game } from '../core/game.js';
import { moment } from '../core/hooks.js';
import { sfx } from '../core/sound.js';
import { me } from '../core/state.js';
import { rnd } from '../core/util.js';
import { foeTurn, runsAndShoots } from '../enemies/act.js';
import { leaderOut, swarm } from '../enemies/boss.js';
import { dm } from '../enemies/kinds.js';
import { gripPlans, plan, shoveSays, stands, stride, tgn } from '../enemies/plan.js';
import { fallBack, planAll } from '../enemies/squads.js';
import { anim, wait } from './clock.js';
import { doorRay, seep } from './doors.js';
import { crumble, hurt, scorch } from './hurt.js';
import { smashPath } from './launch.js';
import { flood, trace, walkTo } from './move.js';
import { push, slide } from './push.js';
import { HR, canAim, inPath, los, unseen } from './sight.js';
import { TS, TW, tc, tf } from './state.js';
import { reachOf } from './strike.js';
import { DIRS, at, close, foes, hotTile, look, near, open, pals, prey } from './units.js';
import { T2, cap1 } from './words.js';
import { tornLoose } from '../heroes/archer.js';
import { CL, mag, wiz } from '../heroes/heroes.js';
import { RANGE, melt, meltNear } from '../heroes/mage.js';
import { unchair } from '../heroes/mimic.js';
import { paceOf, popOff, sly } from '../heroes/thief.js';
import { guardOf } from '../heroes/warrior.js';
import { isUp } from '../rooms/tilemap.js';
import { coinReady, has, inDark, markTurn } from '../run/gear.js';
import { proc, settle } from '../run/loot.js';
import { onTheirOwn } from '../run/strangers.js';
import { hud } from '../ui/hud.js';
import { smokeAge } from '../world/smoke.js';
import { forecast, stormHits, weather } from '../world/storm.js';
import { hide, ice, nearFire, say, wet } from '../world/stuff.js';
import { cone, explode } from '../world/things.js';
import { under4 } from '../world/water.js';

// The raised dead take their own turn, right before the enemies do
async function bonesTurn() {
  for (const u of [...game.bones]) {
    if (game.over || u.hp <= 0) continue;
    await wait(0.2);
    const m = flood(u, 5);
    let best = null;
    for (const f of foes())
      if (!f.hang)
        for (const [a, b] of DIRS) {
          const k = (f.ty - b) * TW + f.tx - a;
          const v = m.get(k);
          if (!v) continue;
          const q = slide({ ...f, of: f }, a, b, 2).hit == 'fall';
          const s = (q ? 4 : 0) + (f.kind == 'caller' ? 1.5 : 0) + (f.hp <= u.dmg ? 1 : 0) - v.d * 0.2;
          if (!best || s > best.s) best = { s, k, f, a, b, q };
        }
    if (best) {
      await walkTo(u, trace(m, best.k));
      look(u, best.a, best.b);
      const x = u.x;
      const y = u.y;
      sfx('bones', x);
      await anim(0.16, k => {
        const q = Math.sin(k * 3.14) * 6;
        u.x = x + best.a * q;
        u.y = y + best.b * q;
      });
      u.x = x;
      u.y = y;
      if (best.q) {
        say(cap1(u.n) + ' shoves ' + best.f.n + '.');
        await push(best.f, best.a, best.b, 2);
      } else hurt(best.f, u.dmg, cap1(u.n) + ' claws ' + best.f.n + '.');
    } else {
      const f = close(
        foes().filter(f => !f.hang),
        u,
      );
      if (f) {
        const M = flood(u, 60);
        let g = null;
        for (const [k, v] of M) {
          const d = Math.max(Math.abs((k % TW) - f.tx), Math.abs(((k / TW) | 0) - f.ty)) * 10 + v.d;
          if (!g || d < g.d) g = { k, d };
        }
        if (g) await walkTo(u, trace(M, g.k).slice(0, 5));
      }
    }
    if (--u.left <= 0 && u.hp > 0 && !game.over) {
      say(u.pet ? 'Your imp crumbles away.' : 'The bones fall still again.');
      crumble(u);
    }
    await wait(0.15);
  }
}
export const reveal = () => {
  if (game.hero.chair) unchair(game.hero);
  if (game.hero.hidden) {
    game.hero.hidden = false;
    if (game.hero == me) game.lamp = me.dark ? 0 : 1;
  }
};
export const farOf = i => RANGE[i] * (game.hero && isUp(game.hero) ? 1.35 : 1);

export const doAct = moment('doAct', async function (f, n = 1) {
  if (game.lock || game.over || game.hero.ap < n) return;
  game.lock = true;
  const kept = game.stay || (game.pan ? 1 : 0);
  game.stay = 0;
  game.lookT = null;
  hide();
  game.hero.ap -= n;
  hud();
  moveBody(game.hero);
  await f();
  seep();
  await settle();
  game.lock = false;
  if (kept) game.pan = null;
  const free1 = game.hero.walked && game.hero.left > 0 && game.hero.hp > 0;
  game.hero.walked = 0;
  if (!game.over && (game.hero.ap <= 0 || game.hero.hp <= 0) && !free1) {
    const o = game.team.find(u => u != game.hero && u.hp > 0 && u.ap > 0);
    if (o) game.lead = o;
  }
  refresh();
});
export const switchTo = u => {
  if (game.lock || game.over || !u || u == game.hero || u.hp <= 0) return;
  if (onTheirOwn() && u == game.mate) {
    say(u.n + ' doesn’t know you yet, and fights on their own.');
    return;
  }
  game.lead = u;
  game.spell = -1;
  hide();
  game.pan = null;
  say(
    u == me
      ? 'You’re up.'
      : CL(u).up
        ? CL(u).up(u)
        : mag(u)
          ? 'Ember is up. Set something up, or set something off.'
          : sly(u)
            ? 'Wren is up. ' +
              (u.loot
                ? 'Holding a stolen ' + u.loot.n + '.'
                : 'Get beside someone and steal what they’re about to do.')
            : u.n + ' is up. Hook someone and he keeps hold of them.',
  );
  refresh();
};
// Picked something to aim and everyone's off the screen: slide the view over until the nearest one shows. Never moves a view the player dragged there
export const mateSays = () => (game.hero == me ? game.mate.n : 'your ' + CL(me).role.toLowerCase());

async function suffer(u) {
  if (u.hp <= 0) return;
  if (u.burning > 0) {
    u.burning--;
    hurt(u, u.booze ? 2 : 1, T2(u, 'You’re burning. Water on yourself puts it out.', '% is burning.'));
    u.booze = 0;
    await wait(u.weak ? 0.2 : 0.4);
  } else if (!u.hang && hotTile(u.tx, u.ty) && !u.wet) {
    hurt(u, 1, T2(u, 'You’re standing in fire.', '% is standing in fire.'));
    scorch(u, 1);
    await wait(u.weak ? 0.2 : 0.4);
  }
  if (u.wet) u.wet--;
}
const caught = async () => {
  while (!game.over && me.hp <= 0 && !me.down && coinReady()) await wait(0.1);
};
// A friend who hasn't done a thing this turn gets a chance first: one press switches to them, the next ends it
let askedEnd = 0;
let askedT = null;
export const pressEnd = () => {
  if (game.lock || game.over) return;
  const o =
    !onTheirOwn() &&
    game.team.find(u => u != game.hero && u.hp > 0 && !u.hang && !u.stun && u.ap >= 2 && !u.walked);
  if (o && (askedEnd != game.round || askedT != game.team)) {
    askedEnd = game.round;
    askedT = game.team;
    switchTo(o);
    say(
      (o == me ? 'You haven’t' : o.n + ' hasn’t') +
        ' done anything yet. Press End turn again to skip ' +
        (o == me ? 'yourself.' : 'them.'),
    );
    return;
  }
  endTurn();
};
export const endTurn = moment('endTurn', async function () {
  if (game.lock || game.over) return;
  askedEnd = 0;
  game.lock = true;
  game.spell = -1;
  game.pan = null;
  hide();
  const end = () => {
    game.lock = false;
    for (const f of game.mob) f.act = false;
    hud();
  };
  const was = game.hero;
  hud();
  for (const u of pals()) {
    if (u.trail && u.trailR <= game.round) u.trail = '';
    if (inDark(u) && (u != me || me.dark) && !u.hang) proc('dark', u);
  }
  await settle();
  if (game.over) return end();
  game.myTurn = false;
  if (has('moth') && me.hp > 0 && !me.hang && me.dark && !me.hidden && inDark(me)) {
    me.hidden = 2;
    me.seen = [me.tx, me.ty];
    sfx('dark', me.x);
    for (let i = 0; i < 22; i++)
      game.parts.push({
        x: me.x + rnd(-9, 9),
        y: me.y - 8 + rnd(-10, 10),
        vx: rnd(-8, 8),
        vy: rnd(-14, 2),
        a: 0,
        l: rnd(0.5, 1.3),
        s: '#2a2234',
        z: rnd(1, 3),
      });
    say('You fold into the dark.');
    await wait(0.45);
  }
  await bonesTurn();
  await swarm();
  for (const e of foes().sort(
    (a, b) => (b.weak || 0) - (a.weak || 0) || (a.kind == 'caller') - (b.kind == 'caller'),
  )) {
    if (game.over) break;
    if (e.hp <= 0) continue;
    game.foe = e;
    e.act = true;
    const tg = e.plan && e.plan.tg;
    game.hero = tg && tg.hp > 0 ? tg : close(prey(), e);
    hud();
    await wait(e.kind == 'runt' ? 0.03 : e.weak ? 0.12 : game.duo ? 0.3 : 0.5);
    await suffer(e);
    if (game.over) break;
    if (e.hp <= 0) continue;
    e.lost = !!(e.frozen || e.stun || e.blind || e.hang);
    const pk = e.plan && e.plan.k;
    await foeTurn();
    await fallBack(e, pk);
    await settle();
    await caught();
    e.act = false;
    if (game.over) break;
    if (e.wary) e.wary--;
    if (e.guarded) e.guarded--;
    if (e.pin) e.pin--;
    if (e.seenIt) e.seenIt--;
    e.slow = 0;
    e.open = 0;
    await wait(e.weak ? 0.08 : 0.2);
  }
  for (const z of [...game.fuses]) if (!game.over && --z.n <= 0) await popOff(z);
  if (!game.over) {
    await weather();
    await settle();
  }
  if (game.over) return end();
  game.links = game.links.filter(l => --l.n > 0 && l.a.hp > 0 && l.b.hp > 0);
  await wait(0.2);
  for (const u of game.team) {
    u.ready = 0;
    u.guard = 0;
    if (u.ward == 'reel') u.ward = 0;
  }
  game.fogs = game.fogs.filter(f => --f.n > 0);
  smokeAge();
  for (const l of game.lights) if (l.low) l.low--;
  for (const u of [...game.team, ...game.bones]) {
    await suffer(u);
    if (game.over) return end();
  }
  for (const o of [...game.walls]) if (--o.n < 0) melt(o);
  meltNear();
  game.round++;
  if (game.bellRest) game.bellRest--;
  for (const o of [...game.props]) if (o.k == 'barrel' && nearFire(o.x, o.y, 12)) await explode(o);
  if (game.over) return end();
  forecast();
  for (const u of pals()) {
    u.ap = (game.duo ? 2 : 3) - (u.daze ? 1 : 0) + (u.more || 0);
    u.daze = u.more = 0;
    u.left = paceOf(u);
  }
  game.myTurn = true;
  for (const u of pals())
    if (!u.hang && (u.burning || hotTile(u.tx, u.ty) || under4(u.tx, u.ty).some(i => wet[i] || ice[i])))
      proc('elem', u);
  await settle();
  if (game.over) return end();
  if (wiz()) wiz().mana = Math.min(10, wiz().mana + 2);
  for (const u of pals()) CL(u).turn && CL(u).turn(u);
  markTurn();
  await caught();
  if (game.over) return end();
  game.lead = was.hp > 0 ? was : pals()[0];
  game.hero = game.lead;
  planAll();
  sfx('turn');
  end();
  refresh();
});
// Whoever they were after died on your turn: they pick somebody else now, while you can still see it and do something about it
function rethink() {
  if (!game.myTurn || game.over || !pals().length) return;
  const keep = [game.hero, game.foe];
  for (const e of foes()) {
    const t = e.plan && e.plan.tg;
    if (!t || t.hp > 0) continue;
    game.foe = e;
    plan();
  }
  [game.hero, game.foe] = keep;
}
// Red spots: everywhere each enemy could land what it has planned. Darker means more of them.
export const refresh = moment('refresh', function () {
  tornLoose();
  if (!game.hero) return;
  rethink();
  if (game.lead && game.lead.hp > 0) game.hero = game.lead;
  else game.hero = game.lead = pals()[0] || game.hero;
  if (!game.over && game.myTurn) gripPlans();
  if (game.over || !foes().length) {
    hud();
    return;
  }
  game.zone = [];
  game.reachMe = game.hero.hang ? new Map() : flood(game.hero, reachOf(game.hero));
  const z = new Map();
  const keep = game.hero;
  const F0 = game.foe;
  for (const u of game.team) u.inc = u.edge = 0;
  for (const e of foes()) {
    game.foe = e;
    e.sure = false;
    const p = e.plan;
    if (!p || !p.tg || e.hang || e.blind || e.stun || e.frozen || (e.kind == 'runt' && leaderOut())) continue;
    game.hero = p.tg;
    if (game.hero.hp <= 0 || unseen()) continue;
    if (p.k == 'grab') {
      e.sure = Math.hypot(e.x - game.hero.x, e.y - game.hero.y) < HR && los(e, game.hero);
      if (e.sure) game.hero.inc += 1;
      continue;
    }
    const m = flood(e, stride());
    if (runsAndShoots(e, m)) {
      e.sure = true;
      if (!guardOf(game.hero, e.x, e.y)) game.hero.inc += dm(e) - (game.hero.guard ? 1 : 0);
      continue;
    }
    const w = e.weak ? 0.5 : 1;
    const mel = p.k == 'slash' || p.k == 'shove' || p.k == 'nip' || p.k == 'drain';
    if (p.k == 'shoot') {
      const seat = { ...game.hero };
      for (const k of [...game.reachMe.keys()]) {
        const x = k % TW;
        const y = (k / TW) | 0;
        seat.x = tc(x);
        seat.y = tf(y);
        const lit =
          (game.hero == me && game.lamp) ||
          !inDark(seat) ||
          foes().some(f => f.kind == 'lamp' && Math.hypot(f.x - seat.x, f.y - seat.y) < 60);
        const d = Math.hypot(e.x - seat.x, e.y - seat.y);
        if (d > 20 && d < 205 && los(e, seat) && (d < 50 || lit) && p.tg == keep)
          z.set(k, (z.get(k) || 0) + 0.5);
      }
      e.sure = p.spot ? los(e, game.hero) : canAim(e, game.hero);
      const R = e.sure && doorRay(e, inPath(e, game.hero));
      if (R) {
        if (R.v && !R.v.bad && !guardOf(R.v, tc(R.o.tx), tf(R.o.ty))) R.v.inc += 5;
      } else if (e.sure) {
        // The arrow takes the first body in its way, which isn't always the one it's meant for
        const v = inPath(e, game.hero);
        if (!v.bad && !guardOf(v, e.x, e.y)) v.inc += v.guard ? 2 : 3;
      }
      continue;
    }
    let hit = false;
    const R0 = p.k == 'hex' && doorRay(e, p);
    for (let y = 4; y < game.RH / TS - 1; y++)
      for (let x = 1; x < game.RW / TS - 1; x++) {
        if (!open(x, y)) continue;
        const c = { x: tc(x), y: tf(y) };
        if (
          mel
            ? DIRS.some(([a, b]) => m.has((y + b) * TW + x + a))
            : p.k == 'order'
              ? p.o == 'huddle' && near({ ...c, hp: 1 }, p.x, p.y, 19)
              : p.k == 'kick'
                ? m.has(p.to) && game.lights.includes(p.l) && cone(c, p.l, p.a)
                : p.k == 'cut'
                  ? game.lights.includes(p.l) && near({ ...c, hp: 1 }, p.l.x, p.l.y, p.l.big ? 28 : 17)
                  : p.k == 'prop'
                    ? game.props.includes(p.o) && m.has(p.to) && p.z(c.x, c.y)
                    : p.k == 'hex'
                      ? R0
                        ? near({ ...c, hp: 1 }, R0.x, R0.y, 13)
                        : near({ ...c, hp: 1 }, p.x, p.y, 13)
                      : p.k == 'booze' && near({ ...c, hp: 1 }, p.x, p.y, 19)
        ) {
          const k = y * TW + x;
          if (!game.duo || ((game.reachMe.has(k) || at(keep, x, y)) && (p.tg == keep || !mel)))
            z.set(k, (z.get(k) || 0) + w);
          if (at(game.hero, x, y)) hit = true;
        }
      }
    e.sure = hit;
    let wh = e;
    if (hit && mel) {
      const q = stands(m).sort((a, b) => a.d - b.d)[0];
      if (q) wh = { x: tc(q.k % TW), y: tf((q.k / TW) | 0) };
    }
    // Where you'd be shoved from here and now, not from where you stood when they thought of it
    if (hit && p.k == 'shove') {
      const q = stands(m).sort((a, b) => b.v - a.v || a.d - b.d)[0];
      if (q) {
        wh = { x: tc(q.k % TW), y: tf((q.k / TW) | 0) };
        p.dmg = q.v >= 5 ? 0 : e.weak ? Math.min(1, Math.round(q.v)) : Math.round(q.v);
        if (p.n && q.v >= 1) p.n = shoveSays(q.v, tgn());
        if (q.v >= 5 && !guardOf(game.hero, wh.x, wh.y)) game.hero.edge = 1;
      }
    }
    e.fling = null;
    if (hit && p.k == 'slash' && !guardOf(game.hero, wh.x, wh.y)) {
      const q = smashPath(e, game.hero);
      e.fling = q;
      if (q && q.hit == 'fall') game.hero.edge = 1;
      else if (q) game.hero.inc += q.dmg;
    }
    if (hit && p.dmg && !guardOf(game.hero, wh.x, wh.y))
      game.hero.inc += Math.max(p.dmg > 1 && game.hero.guard ? p.dmg - 1 : p.dmg, 0);
  }
  // The ringleader's firebomb catches anyone near the spot, not only the one it's meant for
  for (const e of foes()) {
    const p = e.plan;
    if (
      e.kind != 'boss' ||
      !p ||
      p.k != 'order' ||
      p.o != 'huddle' ||
      e.stun ||
      e.frozen ||
      e.blind ||
      e.hang
    )
      continue;
    for (const u of pals())
      if (!(u == p.tg && e.sure) && near(u, p.x, p.y, 17) && !guardOf(u, e.x, e.y)) u.inc += u.guard ? 2 : 3;
  }
  // And the weather
  for (const u of pals()) stormHits(u);
  // Bombs about to go off count too, whoever planted them
  for (const z of game.fuses)
    if (z.n <= 1)
      for (const u of pals())
        if (!u.hang && near(u, (z.u || z).x, (z.u || z).y, 27)) u.inc += u.guard ? 2 : 3;
  for (const u of game.team)
    if (u.ward && u.inc > 0)
      u.inc = Math.max(
        0,
        u.inc -
          Math.max(
            0,
            ...foes()
              .filter(e => e.sure && e.plan && e.plan.tg == u)
              .map(e => (e.plan.k == 'shoot' ? 3 : e.plan.dmg || 0)),
          ),
      );
  game.hero = keep;
  for (const [k, w] of z) game.zone.push([k % TW, (k / TW) | 0, w]);
  game.foe = F0 && F0.hp > 0 && F0.x > 0 && !game.duo ? F0 : close(foes(), game.hero);
  hud();
});
