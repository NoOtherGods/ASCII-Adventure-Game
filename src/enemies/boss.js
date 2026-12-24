// The boss room: runts that move as one, and the ringleader telling them how

import { dot, vfx } from '../art/effects.js';
import { SP, skin, stamp } from '../art/sprites.js';
import { SHOW } from '../core/flags.js';
import { game } from '../core/game.js';
import { ox } from '../core/loop.js';
import { sfx } from '../core/sound.js';
import { me } from '../core/state.js';
import { any, rnd } from '../core/util.js';
import { KIND, dm } from './kinds.js';
import { stands, stride } from './plan.js';
import { anim, wait } from '../fight/clock.js';
import { hurt, pop, scorch } from '../fight/hurt.js';
import { flood, trace, walkTo } from '../fight/move.js';
import { vt } from '../fight/push.js';
import { los, unseen } from '../fight/sight.js';
import { TS, TW, tc, tf } from '../fight/state.js';
import {
  DIRS,
  all,
  close,
  foes,
  gap,
  hotTile,
  look,
  near,
  pals,
  prey,
  stood,
  unit,
  walk,
} from '../fight/units.js';
import { T2 } from '../fight/words.js';
import { guardOf, shieldHit } from '../heroes/warrior.js';
import { boom } from '../run/loot.js';
import { POW } from '../run/run.js';
import { hud } from '../ui/hud.js';
import { flash, ignite, say } from '../world/stuff.js';

KIND.runt = { n: 'the runt', tag: 'Runt', pl: 'Runts', hp: 3, row: 81, one: 1, step: 4, weak: 1, dmg: 1 };
KIND.boss = {
  n: 'the ringleader',
  tag: 'Ringleader',
  hp: 26,
  row: 82,
  step: 3,
  dmg: 4,
  tip: 'The ringleader hides behind the runts. Any runt right beside them takes the hit instead.',
  smashes: 1,
};

// The boss room: a crowd of runts that moves as one, and the ringleader telling them how
const RP = {
  k: [26, 18, 22],
  h: [120, 84, 60],
  H: [178, 126, 84],
  s: [226, 180, 142],
  r: [150, 44, 48],
  R: [214, 74, 66],
  e: [255, 230, 150],
  w: [236, 240, 244],
  l: [60, 48, 54],
};
[
  ['..l..l..', '..k..k..'],
  ['.l....l.', '.k....k.'],
  ['...ll...', '...kk...'],
].forEach((g, f) =>
  stamp(
    [
      '............',
      '...kkkkk....',
      '..kHHhhhk...',
      '..khhhhhk...',
      '..kssssskk..',
      '..kesesk.w..',
      '..kssssk.w..',
      '.kRRrrrkwk..',
      '.krRrrrsk...',
      '..krrrrk....',
      ...g.map(q => '..' + q + '..'),
    ],
    f,
    81,
    RP,
  ),
);
skin(82, {
  ...SP,
  h: [36, 26, 40],
  H: [92, 58, 96],
  s: [232, 184, 150],
  r: [176, 28, 48],
  R: [246, 74, 78],
  c: [40, 30, 48],
  C: [92, 64, 96],
  b: [60, 36, 30],
  g: [255, 214, 110],
  l: [46, 36, 52],
  o: [30, 22, 30],
});
export const BOSSROOM = 9;
export const boss = () => game.mob.find(u => u.kind == 'boss' && u.hp > 0);
export const runts = () => foes().filter(u => u.kind == 'runt');
export const leaderOut = () => {
  const b = boss();
  return !!b && !!(b.stun || b.blind || b.frozen || b.hang);
};
export const bossBand = n => {
  const duo = !!game.run.mate;
  const k = Math.floor(n / 10) - 1;
  return ['boss', ...Array(Math.min(8, (duo ? 8 : 5) + k + (POW() > 1.12 ? 1 : 0))).fill('runt')];
};
export function bossSetup() {
  const b = boss();
  if (!b) return;
  game.waiting = game.duo ? 7 : 3;
  b.hp = b.max = Math.round((game.duo ? 38 : 22) * (game.run ? POW() : 1));
}
export const shieldRunt = b =>
  runts().find(u => gap(u, b.tx, b.ty) <= 1 && !u.hang && !u.stun && !u.frozen && !u.blind);
const ORDERS = {
  all: t => '“Everyone on ' + t + '!”',
  heave: t => '“Shove ' + t + '!”',
  huddle: () => '“Back to me!” and a firebomb, 3',
};
export function bossPlan() {
  const b = game.foe;
  const keep = game.hero;
  const seen = [];
  for (const a of prey()) {
    game.hero = a;
    if (!unseen()) seen.push(a);
  }
  game.hero = keep;
  const R = runts();
  const spots = [];
  if (game.waiting > 0 && R.length < 6) {
    const c = [];
    for (let y = 5; y < game.RH / TS - 1; y++)
      for (let x = 1; x < game.RW / TS - 1; x++)
        if (
          walk(x, y) &&
          !hotTile(x, y) &&
          !DIRS.some(([q, w]) => vt(x + q, y + w)) &&
          Math.min(...pals().map(u => gap(u, x, y))) > 3 &&
          gap(b, x, y) < 8
        )
          c.push([x, y, gap(b, x, y) + rnd(0, 3)]);
    c.sort((p, q) => p[2] - q[2]);
    spots.push(...c.slice(0, Math.min(2, game.waiting)));
  }
  const base = spots.length ? { spots } : {};
  if (!seen.length) {
    b.plan = { k: 'search', n: 'Searching', tg: close(prey(), b) || keep, ...base };
    return;
  }
  const near1 = seen
    .slice()
    .sort((p, q) => Math.hypot(p.x - b.x, p.y - b.y) - Math.hypot(q.x - b.x, q.y - b.y))[0];
  const tg = Math.random() < 0.6 ? near1 : any(seen);
  game.hero = near1;
  const st = stands(flood(b, stride()));
  game.hero = keep;
  const was = b.order;
  if (st.length && (R.length < 2 || (was != 'slash' && Math.random() < 0.55))) {
    b.order = 'slash';
    b.plan = {
      k: 'slash',
      n: (near1.guard ? 'Slash ' : 'Launch ') + (near1 == me ? 'you' : near1.n) + ', ' + dm(b),
      tg: near1,
      dmg: dm(b),
      ...base,
    };
    return;
  }
  const o = ['all', 'heave', 'huddle'].filter(
    k => k != was && (k == 'huddle' ? R.length != 1 && los(b, near1) : R.length),
  );
  const k = game.round == 1 && R.length ? 'all' : o.length ? any(o) : R.length ? 'all' : 'huddle';
  const t = k == 'huddle' ? near1 : tg;
  b.order = k;
  b.plan = {
    k: 'order',
    o: k,
    n: R.length || k != 'huddle' ? ORDERS[k](t == me ? 'you' : t.n) : 'Firebomb, 3',
    tg: t,
    x: t.x,
    y: t.y,
    dmg: k == 'huddle' ? 3 : 0,
    ...base,
  };
}
// What each runt does about it
export function runtPlan() {
  const r = game.foe;
  const b = boss();
  if (!b || !b.plan || b.plan.k != 'order') return false;
  const p = b.plan;
  const keep = game.hero;
  if (p.o == 'huddle') {
    r.plan = { k: 'huddle', to: b, n: '' };
    return true;
  }
  game.hero = p.tg;
  if (game.hero.hp <= 0 || unseen()) {
    game.hero = keep;
    return false;
  }
  const st = stands(flood(r, stride()));
  if (!st.length) r.plan = { k: 'advance', tg: p.tg, n: '' };
  else if (
    p.o == 'heave' &&
    runts().filter(u => u != r && u.plan && u.plan.k == 'shove' && u.plan.by == game.round).length < 3
  ) {
    const v = Math.max(...st.map(q => q.v));
    r.plan = { k: 'shove', tg: p.tg, n: '', by: game.round, dmg: v >= 5 ? 0 : Math.min(1, Math.round(v)) };
  } else r.plan = { k: 'nip', tg: p.tg, n: '', dmg: dm(r) };
  game.hero = keep;
  return true;
}
// They all set off at once
export async function swarm() {
  const b = boss();
  const R = runts();
  if (!b || !R.length) return;
  const out = leaderOut();
  if (out) {
    let n = 0;
    for (const r of R)
      if (r.plan && !r.stun && !r.frozen && !r.blind && !r.hang) {
        r.plan = { k: 'idle1', n: '' };
        n++;
      }
    if (n) {
      say('Nobody’s giving orders. The runts look at each other.');
      for (const r of R) pop(r.x, r.y - 4, '?', '#e8dcc8');
      await wait(0.6);
    }
    return;
  }
  if (b.plan && b.plan.k == 'order') {
    b.act = true;
    sfx('bell', b.x);
    vfx('ring', b.x, b.y - 8, 0.5, { p: 'light', r: 40 });
    pop(b.x, b.y - 10, '!', '#ffd27a', 1);
    say('The ringleader shouts, and every runt moves.');
    hud();
    await wait(0.4);
    b.act = false;
  }
  if (game.doors.length > 1 || game.watching || game.links.length || game.team.some(u => u.chair)) return;
  const go = [];
  for (const r of R.slice().sort((p, q) => {
    const t = (p.plan && (p.plan.tg || p.plan.to)) || me;
    return Math.hypot(p.x - t.x, p.y - t.y) - Math.hypot(q.x - t.x, q.y - t.y);
  })) {
    const p = r.plan;
    if (
      !p ||
      r.stun ||
      r.frozen ||
      r.blind ||
      r.hang ||
      r.burning ||
      !['nip', 'shove', 'advance', 'huddle'].includes(p.k)
    )
      continue;
    const t = p.to || p.tg;
    if (!t || t.hp <= 0 || t.hidden) continue;
    game.foe = r;
    game.hero = p.to ? game.hero : t;
    let best = null;
    const m = flood(r, 60);
    const mx = stride();
    if (!p.to && p.k != 'advance') {
      const s = stands(m)
        .filter(q => m.get(q.k).d <= mx)
        .sort((a, b) => (p.k == 'shove' ? b.v - a.v || a.d - b.d : a.d - b.d))[0];
      if (s) best = s.k;
    }
    let pth;
    if (best != null) pth = trace(m, best);
    else {
      let c = null;
      for (const [k, v] of m) {
        const d = Math.max(Math.abs((k % TW) - t.tx), Math.abs(((k / TW) | 0) - t.ty)) * 10 + v.d;
        if (!c || d < c.d) c = { k, d };
      }
      pth = trace(m, c.k).slice(0, mx);
    }
    r.went = 1;
    if (!pth.length) continue;
    const e = pth[pth.length - 1];
    r.tx = e[0];
    r.ty = e[1];
    go.push({ r, pth, x: r.x, y: r.y });
  }
  if (!go.length) return;
  const n = Math.max(...go.map(g => g.pth.length));
  await Promise.all(
    go.map(async (g, i) => {
      await wait(i * 0.03);
      let a = g.x;
      let c = g.y;
      for (const [x, y] of g.pth) {
        look(g.r, tc(x) - a, tf(y) - c);
        await anim(0.09, k => {
          g.r.x = a + (tc(x) - a) * k;
          g.r.y = c + (tf(y) - c) * k - Math.sin(k * 3.14) * 2;
          g.r.f = k < 0.5 ? 1 : 0;
        });
        a = tc(x);
        c = tf(y);
        if (i < 3) sfx('imp', a);
      }
      g.r.x = a;
      g.r.y = c;
      g.r.f = 0;
    }),
  );
  await wait(0.1);
}
export async function reinforce(spots) {
  let n = 0;
  for (const [x, y] of spots) {
    if (game.waiting <= 0) break;
    const v = stood(x, y);
    if (v || !walk(x, y)) {
      if (v && !v.bad)
        say(
          T2(
            v,
            'You’re standing in the way. That one has to wait.',
            '% is standing in the way. That one has to wait.',
          ),
        );
      continue;
    }
    game.waiting--;
    n++;
    const u = unit('runt', x, y);
    game.mob = game.mob.filter(q => q.hp > 0 || q.kind != 'runt');
    game.mob.push(u);
    for (let i = 0; i < 10; i++)
      game.parts.push({
        x: u.x + rnd(-7, 7),
        y: u.y,
        vx: rnd(-20, 20),
        vy: -12,
        a: 0,
        l: 0.5,
        s: '#8a7a6a',
        z: 2,
      });
  }
  if (n) {
    sfx('imp', spots[0][0] * TS);
    say(
      (n > 1 ? 'Two more runts run' : 'Another runt runs') +
        ' in. ' +
        (game.waiting ? game.waiting + ' still waiting.' : 'That’s the last of them.'),
    );
    await wait(0.3);
  }
}
export async function bossTurn(p) {
  const b = game.foe;
  const F = b;
  if (p.o == 'huddle') {
    look(b, p.x - b.x, p.y - b.y);
    const a = b.x;
    const c = b.y - 12;
    sfx('whoosh', a);
    let o = null;
    const q = vfx('comet', a, c, 9, { p: 'fire', dir: Math.atan2(p.y - c, p.x - a) });
    const d = Math.hypot(p.x - a, p.y - c);
    await anim(Math.max(0.2, d / 200), k => {
      q.x = a + (p.x - a) * k;
      q.y = c + (p.y - c) * k - Math.sin(k * 3.14) * 20;
      if (!o) flash.push((o = { x: q.x, y: q.y, i: 1.6 }));
      o.x = q.x;
      o.y = q.y + 8;
      o.i = 1.6;
    });
    q.l = 0;
    sfx('boom', p.x);
    boom(p.x, p.y);
    game.shake = 7;
    vfx('burst', p.x, p.y - 6, 0.7, { p: 'fire', r: 24 });
    vfx('ring', p.x, p.y, 0.45, { p: 'fire', r: 30 });
    flash.push({ x: p.x, y: p.y, i: 4 });
    for (let y = -8; y <= 8; y += 8) for (let x = -8; x <= 8; x += 8) ignite(p.x + x, p.y + y, 0.6, 0, true);
    let h = 0;
    for (const u of all())
      if (u != b && near(u, p.x, p.y, 17)) {
        h = 1;
        const w = !u.bad && guardOf(u, b.x, b.y);
        if (w) shieldHit(w, u, 3);
        else {
          hurt(u, 3, T2(u, 'The firebomb goes off on top of you.', 'The firebomb goes off on %.'));
          if (!game.over && u.hp > 0) scorch(u, 1);
        }
        if (game.over) return;
      }
    if (!h) say('The firebomb hits empty floor.');
    await wait(0.3);
  }
  if (game.over || b.hp <= 0) return;
  const m = flood(b, stride());
  let best = null;
  for (const [k, v] of m) {
    const x = k % TW;
    const y = (k / TW) | 0;
    const g = Math.min(...pals().map(u => gap(u, x, y)));
    const r = Math.min(9, ...runts().map(u => gap(u, x, y)));
    const s =
      -Math.abs(g - 5) * 1.1 -
      Math.max(0, r - 1) * 0.8 -
      v.d * 0.15 -
      (DIRS.some(([a, c]) => vt(x + a, y + c)) ? 2 : 0);
    if (!best || s > best.s) best = { k, s };
  }
  if (best) await walkTo(b, trace(m, best.k));
}
// No ringleader, no gang
export function bossDown() {
  const b = game.mob.find(u => u.kind == 'boss' && u.hp <= 0 && !u.gone);
  if (!b) return;
  b.gone = 1;
  game.waiting = 0;
  const R = game.mob.filter(u => u.kind == 'runt' && u.hp > 0);
  for (const r of R) {
    r.hp = 0;
    pop(r.x, r.y - 4, 'Run!', '#ffe9b0');
    const a = r.x;
    const c = r.y;
    const q = Math.atan2(c - b.y || 1, a - b.x || 1);
    anim(0.9, k => {
      r.x = a + Math.cos(q) * 130 * k * k;
      r.y = c + Math.sin(q) * 90 * k * k - Math.abs(Math.sin(k * 22)) * 3;
      r.f = ((k * 14) | 0) % 2;
      r.drop = 0;
      if (Math.random() < 0.3)
        game.parts.push({ x: r.x, y: r.y, vx: 0, vy: -8, a: 0, l: 0.4, s: '#8a7a6a', z: 2 });
    }).then(() => {
      r.x = r.y = -99;
    });
  }
  if (R.length) say('The ringleader’s down. The runts take one look and run for it.');
}
export function bossItems(list, t) {
  for (const b of game.mob)
    if (b.kind == 'boss' && b.x > 0 && !b.drop) {
      const f = b.flip ? -1 : 1;
      if (!SHOW.bodies)
        list.push({
          y: b.y + 0.2,
          f: () => {
            const x = b.x | 0;
            const y = (b.y - 20) | 0;
            dot(x - 6, y, 13, 2, '#120a12');
            dot(x - 4, y - 3, 9, 3, '#120a12');
            dot(x - 5, y, 11, 1, '#8a1c34');
            dot(x - 3, y - 3, 7, 2, '#b02840');
            dot(x - 3, y - 1, 7, 1, '#ffd66e');
            dot(x - f * 4, y - 6, 2, 5, '#fff0c0');
            dot(x - f * 5, y - 7, 2, 3, '#ff6a5a');
            dot(x + f * 6, (b.y - 11) | 0, 4, 3, '#ffd66e');
            dot(x + f * 9, (b.y - 12) | 0, 2, 5, '#ffe9a0');
          },
        });
      const g = shieldRunt(b);
      if (g && !game.lock && !game.over)
        for (const r of runts())
          if (gap(r, b.tx, b.ty) <= 1)
            list.push({
              y: -1,
              f: () => {
                ox.globalAlpha = 0.55 + 0.2 * Math.sin(t * 5);
                for (let i = 0; i < 8; i++)
                  dot(
                    (b.x + ((r.x - b.x) * i) / 8) | 0,
                    (b.y - 4 + ((r.y - b.y) * i) / 8) | 0,
                    1,
                    1,
                    '#ffd27a',
                  );
                ox.globalAlpha = 1;
              },
            });
    }
}
