// The new Ember: take it out of the room, hold two, throw or mix

import { castColor } from '../art/bodies.js';
import { PAL, dot, spray, vfx } from '../art/effects.js';
import { W } from '../art/paint.js';
import { Rig } from '../art/rig.js';
import { Bot } from '../bots/bot.js';
import { game } from '../core/game.js';
import { around } from '../core/hooks.js';
import { ox } from '../core/loop.js';
import { sfx } from '../core/sound.js';
import { me } from '../core/state.js';
import { rnd } from '../core/util.js';
import { out } from '../core/view.js';
import { blocked, clang } from '../enemies/kinds.js';
import { anim, wait } from '../fight/clock.js';
import { hurt, pop, scorch } from '../fight/hurt.js';
import { slide } from '../fight/push.js';
import { fogged, los } from '../fight/sight.js';
import { tc, tf } from '../fight/state.js';
import { doAct, reveal } from '../fight/turn.js';
import { DIRS, all, foes, look, near } from '../fight/units.js';
import { T2, cap1 } from '../fight/words.js';
import { EL, MIXED, MIXES, TAKE, THR, THROWN, TKR, kinOf, line44, mixKey, one } from './ember-mixes.js';
import { CLS } from './heroes.js';
import { CAST } from './mage-spells.js';
import { gust, gustWay, wallAt } from './mage.js';
import { ui } from '../rooms/load.js';
import { B, hud } from '../ui/hud.js';
import { tapFight } from '../ui/targets.js';
import { FH, FW, burn, ci, flash, ice, ignite, isWater, say, sparks, steam, wet } from '../world/stuff.js';
import { explode } from '../world/things.js';
import { flamey } from '../world/walk.js';
import { bolt, dry, joined, standsIn } from '../world/water.js';

// ---- What's in the room to take ----
let srcL = [];
let srcT = 0;
const pools1 = (a, n) => {
  const seen = new Set();
  const o = [];
  for (let i = 0; i < a.length; i++) {
    if (!(a[i] > 0) || seen.has(i)) continue;
    const q = [i];
    const l = [];
    seen.add(i);
    while (q.length) {
      const k = q.pop();
      l.push(k);
      for (const [u, v] of DIRS) {
        const X = (k % FW) + u;
        const Y = ((k / FW) | 0) + v;
        const j = Y * FW + X;
        if (X >= 0 && Y >= 0 && X < FW && Y < FH && a[j] > 0 && !seen.has(j)) {
          seen.add(j);
          q.push(j);
        }
      }
    }
    if (l.length >= n) {
      const b = l
        .map(k => [(k % FW) * 8 + 4, ((k / FW) | 0) * 8 + 4])
        .sort(
          (p, q) =>
            Math.hypot(p[0] - game.hero.x, p[1] - game.hero.y) -
            Math.hypot(q[0] - game.hero.x, q[1] - game.hero.y),
        )[Math.min(2, l.length - 1)];
      o.push({ x: b[0], y: b[1], l });
    }
  }
  return o;
};
const coldKick = l => {
  for (const e of game.mob)
    if (e.plan && e.plan.l == l && ['kick', 'cut'].includes(e.plan.k)) {
      e.plan.dmg = 0;
      e.plan.n = 'Kick cold ashes';
      pop(e.x, e.y - 10, '?', '#e8dcc8');
    }
};
function sources() {
  const h = game.hero;
  const o = [];
  const add = (k, x, y, go, q = {}) =>
    o.push({ k, x, y, go, far: !reach(q.gx ?? x, q.gy ?? y, q.near), ...q });
  const // What it stands on (a brazier, a table) doesn't block the view of itself, so only check up to just short of it
    reach = (x, y, near) => {
      const d = Math.hypot(x - h.x, y - h.y);
      if (d > TKR) return false;
      if (near || d < 24) return true;
      const k = (d - 22) / d;
      return los(h, { x: h.x + (x - h.x) * k, y: h.y + (y - h.y) * k });
    };
  for (const l of game.lights)
    if (l.on && flamey(l) && !l.deco && !l.kicked && !l.fall)
      add(
        l.type == 'fire' ? 'fire' : 'spark',
        l.x,
        l.y - (l.z || 0) - (l.type == 'fire' ? 7 : 2),
        () => {
          l.on = false;
          if (l.sz == 12) l.back = 3;
          coldKick(l);
          steam(l.x, l.y - (l.z || 0), 6);
          ui();
          return l.sz == 12
            ? 'The hearth goes dark. It’ll catch again in a few turns.'
            : 'The light goes out, and it’s yours.';
        },
        { gx: l.x, gy: l.y + (l.sz == 12 ? 14 : 0), near: l.sz == 12 || l.z > 10 },
      );
  for (const p of pools1(burn, 2))
    add(
      'fire',
      p.x,
      p.y - 5,
      () => {
        for (const i of p.l)
          if (Math.hypot((i % FW) * 8 + 4 - p.x, ((i / FW) | 0) * 8 + 4 - p.y) < 30) burn[i] = 0;
        return 'You pull the fire off the floor.';
      },
      { gx: p.x, gy: p.y },
    );
  for (const u of all())
    if (u.burning > 0 && u.hp > 0 && u != h)
      add(
        'fire',
        u.x,
        u.y - 14,
        () => {
          u.burning = 0;
          return u.bad ? 'You take the flames right off ' + u.n + '.' : u.n + ' stops burning.';
        },
        { gx: u.x, gy: u.y },
      );
  for (const p of pools1(wet, 3))
    add('water', p.x, p.y, () => {
      for (const i of p.l) if (Math.hypot((i % FW) * 8 + 4 - p.x, ((i / FW) | 0) * 8 + 4 - p.y) < 30) dry(i);
      return 'The puddle climbs up into your hand.';
    });
  if (!game.room.ice)
    for (const p of pools1(ice, 3))
      add('ice', p.x, p.y, () => {
        for (const i of p.l)
          if (Math.hypot((i % FW) * 8 + 4 - p.x, ((i / FW) | 0) * 8 + 4 - p.y) < 30) dry(i);
        return 'The ice comes up off the floor.';
      });
  for (const [x, y] of game.room.barrels || [])
    add('water', x, y - 6, () => 'A cold handful of water.', { gx: x, gy: y, near: 1 });
  for (const [x, y] of game.room.cold || [])
    if (!game.room.ice) add('ice', x, y, () => 'Cold enough to hold.', { near: 1 });
  let w = null;
  let la = null;
  for (let y = 8; y < game.RH; y += 8)
    for (let x = 8; x < game.RW; x += 8) {
      const d = Math.hypot(x - h.x, y - h.y);
      if (isWater(x, y) && !ice[ci(x, y)] && (!w || d < w.d)) w = { x, y, d };
      if (game.room.lava && game.col[(y * W + x) * 4 + 3] == 121 && (!la || d < la.d)) la = { x, y, d };
    }
  if (w) add('water', w.x, w.y, () => 'It comes up out of the pool.', { near: 1 });
  if (la) add('fire', la.x, la.y, () => 'You scoop it right off the lava.', { near: 1 });
  if (game.room.ice) add('ice', h.x + 15, h.y + 3, () => 'The ice cracks up off the floor.', { near: 1 });
  if (out(h)) {
    if (game.wxKind == 'storm') {
      add('bolt', h.x, h.y - 46, () => 'You pull lightning out of the sky.', { gx: h.x, gy: h.y, near: 1 });
      if (game.wx && game.wx.at)
        add(
          'bolt',
          tc(game.wx.at[0]),
          tf(game.wx.at[1]) - 8,
          () => {
            game.wx.at = game.wx.tiles = null;
            return 'You catch the lightning before it lands.';
          },
          { gx: h.x, gy: h.y, near: 1 },
        );
    } else if (game.wxKind == 'fog')
      add('water', h.x, h.y - 44, () => 'You wring the fog out.', { gx: h.x, gy: h.y, near: 1 });
    else add('wind', h.x, h.y - 46, () => 'You grab hold of the wind.', { gx: h.x, gy: h.y, near: 1 });
  }
  if (h == me ? !me.dark : !h.lit)
    add(
      'spark',
      h.x - 13,
      h.y - 6,
      () => {
        h.lit = 1;
        if (h == me) {
          me.dark = 1;
          game.lamp = 0;
        }
        return 'Your own lantern. It lights again next turn.';
      },
      { gx: h.x, gy: h.y, near: 1, own: 1 },
    );
  return o;
}
const hands = () => game.hero.hands || [];
const takeCost = () => (game.hero.took ? 1 : 0);
function takeIt(q) {
  const h = game.hero;
  if (h.hands.length > 1) {
    say('Both hands are full. Throw something first.');
    return;
  }
  game.spell = -1;
  const c = takeCost();
  h.took = 1;
  doAct(async () => {
    const E = EL[q.k];
    const x = q.x;
    const y = q.y;
    look(h, (q.gx ?? x) - h.x, (q.gy ?? y) - h.y);
    Rig.acts(h, 'cast');
    Rig.get(h).col = E.c;
    sfx({ fire: 'fire', spark: 'light', water: 'water', ice: 'frost', bolt: 'shock', wind: 'gust' }[q.k], x);
    flash.push({ x, y: y + 6, i: 3 });
    vfx('ring', x, y + 4, 0.3, { p: E.p, r: 16 });
    if (q.k == 'bolt') for (let i = 0; i < 3; i++) bolt(x + rnd(-12, 12), y - 60, h.x, h.y - 16, 0.35);
    const t = q.go();
    const pal = PAL[E.p] || PAL.light;
    await anim(0.34, k => {
      const e = k * k;
      for (let i = 0; i < 4; i++)
        game.parts.push({
          x: x + (h.x - x) * e + rnd(-5, 5) * (1 - k),
          y: y + (h.y - 14 - y) * e + rnd(-5, 5) * (1 - k),
          vx: rnd(-5, 5),
          vy: rnd(-9, 3),
          a: 0,
          l: rnd(0.25, 0.5),
          s: pal[(1 + Math.random() * (pal.length - 1)) | 0] || E.c,
          z: rnd(1, 3),
        });
    });
    h.hands.push(q.k);
    pop(h.x, h.y - 10, E.n, E.c, 1);
    const m = h.hands.length > 1 && MIXES[mixKey(h.hands)];
    say(t + (m ? ' Now you could mix them: ' + m.n + '.' : ''));
    await wait(0.1);
  }, c);
}
const canThrow = (x, y) => {
  if (Math.hypot(x - game.hero.x, y - game.hero.y) > THR) {
    say('Too far away. The dotted ring is how far you can throw.');
    return false;
  }
  if (!los(game.hero, { x, y })) {
    say('Something is in the way.');
    return false;
  }
  if (fogged(game.hero, { x, y }) && Math.hypot(x - game.hero.x, y - game.hero.y) > 30) {
    say('You can’t see through the steam.');
    return false;
  }
  return true;
};
const comet = async (x, y, p, r = 1) => {
  const h = game.hero;
  const d = Math.hypot(x - h.x, y - h.y);
  const c = vfx('comet', h.x, h.y - 12, 9, { p, dir: Math.atan2(y - h.y, x - h.x) });
  await anim(Math.max(0.14, d / 280), k => {
    c.x = h.x + (x - h.x) * k;
    c.y = h.y - 12 + (y - h.y + 6) * k - Math.sin(k * 3.14) * 8;
    spray(c.x, c.y, 2 * r, 18, PAL[p], { gv: -20, l: 0.6 });
  });
  c.l = 0;
};
function throwIt(i, x, y, f) {
  const h = game.hero;
  const k = h.hands[i];
  if (!k || game.lock || game.over || !h.ap) return;
  if (!canThrow(x, y)) return;
  game.spell = -1;
  h.hands.splice(i, 1);
  if (k == 'wind') {
    h.mana = 9;
    gust(Math.atan2(y - h.y, x - h.x));
    return;
  }
  doAct(async () => {
    look(h, x - h.x, y - h.y);
    const E = EL[k];
    castColor(h, { fire: 0, spark: 0, water: 1, ice: 4, bolt: 5 }[k]);
    vfx('sigil', h.x, h.y, 0.5, { p: E.p });
    sfx({ fire: 'fire', spark: 'fire', water: 'water', ice: 'frost', bolt: 'shock' }[k], h.x);
    if (k == 'fire') {
      await CAST[0](x, y, { x: h.x, y: h.y - 9, z: 0 });
      relight(x, y);
      return;
    }
    if (k != 'spark') {
      await CAST[{ water: 1, ice: 4, bolt: 5 }[k]](x, y);
      return;
    }
    reveal();
    await comet(x, y, 'fire');
    vfx('burst', x, y - 6, 0.45, { p: 'fire', r: 12 });
    flash.push({ x, y, i: 2.4 });
    relight(x, y);
    const u = one(x, y)[0];
    if (!u) {
      ignite(x, y, 0.8, 0, true);
      ignite(x + 7, y, 0.8, 0, true);
      say('It catches on the floor.');
    } else if (blocked(u, h.x, h.y)) {
      clang(u);
      scorch(u);
    } else {
      hurt(u, 3, T2(u, '', 'The flame catches %.'));
      if (!game.over && u.hp > 0) scorch(u);
    }
    for (const o of [...game.props])
      if (o.k == 'barrel' && Math.hypot(o.x - x, o.y - y) < 14) await explode(o);
    await wait(0.2);
  });
}
// Fire lights a cold brazier again
const relight = (x, y) => {
  for (const l of game.lights)
    if (!l.on && l.type == 'fire' && !l.kicked && !l.fall && Math.hypot(l.x - x, l.y - y) < 22) {
      l.on = true;
      l.back = 0;
      ui();
    }
};
function mixIt(x, y) {
  const h = game.hero;
  const m = MIXES[mixKey(h.hands)];
  if (h.hands.length < 2 || game.lock || game.over || !h.ap) return;
  if (!canThrow(x, y)) return;
  if (m.wall && !wallAt(x, y).length) {
    say('There’s no room for a wall there.');
    return;
  }
  const ks = [...h.hands];
  const l = m.hit(x, y);
  game.spell = -1;
  h.hands = [];
  doAct(async () => {
    reveal();
    look(h, x - h.x, y - h.y);
    Rig.acts(h, 'cast');
    Rig.get(h).col = EL[ks[1]].c;
    pop(h.x, h.y - 12, m.n + '!', EL[ks[0]].c, 1);
    for (const k of ks) vfx('sigil', h.x, h.y, 0.6, { p: EL[k].p });
    flash.push({ x: h.x, y: h.y, i: 2.5 });
    await anim(0.3, k => {
      for (const [i, e] of ks.entries()) {
        const a = k * 9 + i * 3.14;
        const r = 13 * (1 - k) + 2;
        const P = PAL[EL[e].p] || PAL.light;
        for (let j = 0; j < 2; j++)
          game.parts.push({
            x: h.x + Math.cos(a) * r,
            y: h.y - 20 + Math.sin(a) * r * 0.6,
            vx: 0,
            vy: -8,
            a: 0,
            l: 0.35,
            s: P[2 + j] || EL[e].c,
            z: 2,
          });
      }
    });
    if (m.hit != line44 && !m.wall) await comet(x, y, EL[ks[0]].p == 'light' ? EL[ks[1]].p : EL[ks[0]].p, 2);
    if (m.r) {
      vfx('ring', x, y + 2, 0.5, { p: m.p, r: m.r });
      vfx('burst', x, y - 6, 0.6, { p: m.p, r: (m.r * 0.7) | 0 });
      spray(x, y - 6, 40, 120, PAL[m.p] || PAL.light, { up: 25 });
      flash.push({ x, y, i: 4 });
      game.shake = Math.max(game.shake, 6);
    }
    await m.go(x, y, l);
    if (ks.some(k => kinOf(k) == 'fire') && m.p == 'fire') relight(x, y);
    for (const u of l) {
      if (game.over || u.hp <= 0) continue;
      if (m.dmg) hurt(u, m.dmg, m.why.replace('%', m.why[0] == '%' ? cap1(u.n) : u.n));
      if (!game.over && u.hp > 0 && m.then) await m.then(u, x, y);
    }
    if (m.p == 'fire' && m.r)
      for (const o of [...game.props])
        if (!game.over && o.k == 'barrel' && Math.hypot(o.x - x, o.y - y) < m.r - 6) await explode(o);
    if (!l.length && !m.wall && !m.self) say(m.n + ' hits nobody.');
    await wait(0.3);
  });
}
// ---- The class ----
const OLDE = { ...CLS.mage };
const NEWE = {
  pow: 1.55,
  big: 'Takes fire, water and lightning right out of the room.',
  how: '<p><b>Take</b> Everything you can grab lights up. Tap one and it’s yours. Lights go out when you take them. The first Take each turn is free.</p><p><b>Throw</b> You can hold two things. Throw either one, or save them for later. They even come with you to the next fight.</p><p><b>Mix</b> Throw both at once, for one action. It hits harder than throwing them one at a time.</p><p><b>Try</b> Fire and fire. Water and lightning. Fire and water.</p><p><b>Lantern</b> No fire around? Your own light gives a small flame every turn.</p>',
  init: u => {
    u.hands = game.run && Array.isArray(game.run.hands) ? game.run.hands.filter(k => EL[k]).slice(0, 2) : [];
    u.took = 0;
    u.lit = 0;
  },
  turn: u => {
    u.took = 0;
    u.lit = 0;
    if (u == me && me.dark) {
      me.dark = 0;
      if (!me.hidden) game.lamp = 1;
    }
    for (const l of game.lights)
      if (l.back > 0 && !--l.back && !l.on) {
        l.on = true;
        sfx('fire', l.x);
        sparks(l.x, l.y - l.z, 14, 40);
      }
  },
  str: () => 1,
  up: () => 'Ember is up.',
  walks: () => game.spell == TAKE,
  bar: u =>
    `<span>Holding ${[0, 1]
      .map(i => {
        const k = (u.hands || [])[i];
        return k
          ? `<b style="display:inline;font:inherit;color:${EL[k].c}">${EL[k].n}</b>`
          : '<b style="display:inline;font:inherit;opacity:.5">nothing</b>';
      })
      .filter((s, i) => i < 1 || (u.hands || []).length)
      .join(' + ')}</span>`,
  hud() {
    const H = hands();
    const full = H.length > 1;
    B(
      0,
      'Take',
      full ? 'hands full' : takeCost() ? '1 action' : 'free',
      full,
      game.spell == TAKE,
      !full && !takeCost() ? '#ffd27a' : '',
    );
    H.forEach((k, i) => B(i ? 4 : 1, EL[k].n, EL[k].d, 0, game.spell == THROWN + i, EL[k].c));
    if (!H.length) B(1, 'Throw', 'take first', 1);
    if (full) {
      const m = MIXES[mixKey(H)];
      B(5, m.n, m.d, 0, game.spell == MIXED, '#ffffff');
    }
  },
  arm(i) {
    const k = { 0: TAKE, 1: THROWN, 4: THROWN + 1, 5: MIXED }[i];
    if (k == null) return;
    if (game.spell == k) {
      game.spell = -1;
      say('');
      hud();
      return;
    }
    if (k == TAKE) {
      game.spell = TAKE;
      const n = sources().filter(q => !q.far).length;
      say(
        'Tap something that glows to take it. Dim ones are too far. ' +
          (n < 2 ? 'Walk closer for more.' : ''),
      );
    } else {
      game.spell = k;
      const m = k == MIXED && MIXES[mixKey(hands())];
      say(
        m
          ? m.wall
            ? 'Tap where the wall goes.'
            : m.hit == line44
              ? 'Tap which way it goes.'
              : m.n + '. Tap where it lands.'
          : hands()[k - THROWN] == 'wind' || hands()[k - THROWN] == 'water'
            ? 'Tap which way to throw it.'
            : 'Tap who to throw it at.',
      );
    }
    hud();
  },
  tap(f, x, y) {
    if (game.spell == TAKE) {
      const l = sources()
        .map(q => [Math.hypot(q.x - x, q.y - y), q])
        .filter(q => q[0] < 15)
        .sort((a, b) => a[1].far - b[1].far || a[0] - b[0])[0];
      if (l) {
        if (l[1].far) say('Too far, or something’s in the way. Get closer.');
        else takeIt(l[1]);
        return;
      }
      game.spell = -1;
      say('');
      hud();
      tapFight(x, y, null);
      return;
    }
    if (f) {
      x = f.x;
      y = f.y;
    }
    if (game.spell == MIXED) mixIt(x, y);
    else throwIt(game.spell - THROWN, x, y, f);
  },
  range: () => (game.spell == TAKE ? 0 : THR),
  // What it would do to each of them, if it landed on them
  says(u) {
    if (game.spell == TAKE || !u.bad) return '';
    if (Math.hypot(u.x - game.hero.x, u.y - game.hero.y) > THR || !los(game.hero, u)) return 'too far';
    const k = game.spell == MIXED ? null : hands()[game.spell - THROWN];
    if (k) {
      const w = u.wet || standsIn(u, joined(u.x, u.y));
      return k == 'fire'
        ? blocked(u, game.hero.x, game.hero.y)
          ? 'blocked'
          : '5 damage'
        : k == 'spark'
          ? blocked(u, game.hero.x, game.hero.y)
            ? 'blocked'
            : '3 damage'
          : k == 'bolt'
            ? w
              ? '4, stun'
              : '2 damage'
            : k == 'ice'
              ? w
                ? 'freeze'
                : 'slow'
              : k == 'water'
                ? 'soak, push'
                : 'blow away';
    }
    const m = MIXES[mixKey(hands())];
    if (!m) return '';
    const n = m.hit(u.x, u.y).length;
    return m.n + (m.dmg ? ', ' + m.dmg : '') + (n > 1 ? ' (hits ' + n + ')' : '');
  },
  over(u, list, t) {
    const H = u.hands || [];
    H.forEach((k, i) =>
      list.push({
        y: u.y + (i ? -0.2 : 0.4),
        f: () => {
          const a = t * 1.7 + i * 3.14;
          const x = u.x + Math.cos(a) * 11;
          const y = u.y - 15 + Math.sin(a) * 4;
          orb(k, x, y, t, 1);
          if (Math.random() < 0.25)
            game.parts.push({
              x,
              y,
              vx: rnd(-5, 5),
              vy: k == 'water' ? rnd(5, 18) : rnd(-20, -6),
              a: 0,
              l: rnd(0.2, 0.5),
              s: EL[k].c,
              z: 1,
            });
        },
      }),
    );
    if (u == game.hero && game.spell == TAKE && !game.lock && !game.over) {
      if (performance.now() > srcT) {
        srcT = performance.now() + 180;
        srcL = sources();
      }
      const q0 = srcL.slice();
      list.push({
        y: 997,
        f: () => {
          for (const q of q0) {
            const x = q.x | 0;
            const y = q.y | 0;
            if (q.far) {
              ox.globalAlpha = 0.75;
              orb(q.k, x, y, t, 0);
              ox.globalAlpha = 1;
              continue;
            }
            const r = 11 + Math.sin(t * 5 + x) * 1.3;
            ox.globalAlpha = 0.6;
            ox.fillStyle = '#0a0810';
            ox.beginPath();
            ox.ellipse(x + 0.5, y + 0.5, 11, 11, 0, 0, 7);
            ox.fill();
            ox.globalAlpha = 1;
            ox.strokeStyle = EL[q.k].c;
            ox.lineWidth = 1;
            ox.beginPath();
            ox.ellipse(x + 0.5, y + 0.5, r, r, 0, 0, 7);
            ox.stroke();
            orb(q.k, x, y, t, 1, 2);
          }
        },
      });
    }
  },
};
// Little pixel pictures of each thing
const ORB = {
  fire: ['..o..', '.oo..', '.oyo.', 'oywyo', 'oywyo', '.ooo.'],
  spark: ['..o..', '.oo..', '.oyo.', '.owo.', '..o..'],
  water: ['..b..', '..b..', '.bcb.', 'bcwcb', 'bcccb', '.bbb.'],
  ice: ['..i..', 'i.w.i', '.www.', 'iwwwi', '.www.', 'i.w.i', '..i..'],
  bolt: ['..vv', '.vv.', 'vwwv', '..wv', '.wv.', '.v..'],
  wind: ['.gg..', '...g.', 'gggg.', '.....', 'ggggg', '....g', '..gg.'],
};
const ORBC = {
  o: '#ff6a1e',
  y: '#ffc040',
  w: '#ffffff',
  b: '#2f86d8',
  c: '#7ad0ff',
  i: '#8fd0f0',
  v: '#8a96ff',
  g: '#dfeaf4',
};
function orb(k, x, y, t, big, z = 1) {
  const m = ORB[k];
  const h = m.length;
  const w = m[0].length;
  const X = (x - ((w * z) >> 1)) | 0;
  const Y = (y - ((h * z) >> 1) + (big && ((t * 6) | 0) % 2 && /fire|spark/.test(k) ? -1 : 0)) | 0;
  for (let j = 0; j < h; j++)
    for (let i = 0; i < w; i++) {
      const c = m[j][i];
      if (c != '.') dot(X + i * z, Y + j * z, z, z, ORBC[c]);
    }
}
const isNew = u => !!u && u.cls == 'mage' && !!game.newE;
export const setNew = v => {
  game.newE = v ? 1 : 0;
  for (const k in NEWE) delete CLS.mage[k];
  Object.assign(CLS.mage, OLDE, v ? NEWE : {});
};
setNew(/^night\.|^localhost$/.test(location.hostname) || location.protocol == 'file:');
// What she's holding lights her up
{
  around('foeLights', next => (add, t) => {
    next(add, t);
    for (const u of game.team)
      if (isNew(u) && u.hp > 0 && u.x > 0)
        (u.hands || []).forEach((k, i) => {
          const a = t * 1.7 + i * 3.14;
          add(
            u.x + Math.cos(a) * 11,
            u.y + Math.sin(a) * 4,
            16,
            k == 'wind' ? 50 : 88,
            EL[k].l,
            (k == 'spark' ? 0.8 : 1.25) + 0.15 * Math.sin(t * 9 + i),
            3,
          );
        });
  });
}
// So the bots can play it too, for checking how hard it is
{
  const m0 = Bot.moves;
  Bot.moves = h => {
    const o = m0(h);
    if (!isNew(h) || h.hang) return o;
    const F = foes().filter(
      f => !f.hang && Math.hypot(f.x - h.x, f.y - h.y) < THR && los(h, f) && !fogged(h, f),
    );
    const H = h.hands;
    const add = (v, f, k) => o.push([v + Math.random() * 0.4, f, k]);
    if (H.length < 2) {
      const inc = game.mob.filter(e => e.plan && e.plan.k == 'kick').map(e => e.plan.l);
      for (const q of sources())
        if (!q.far)
          add(
            (h.took ? 1.9 : 4.6) +
              { fire: 1.4, spark: 0.3, water: 0.3, bolt: 0.8, ice: 0.2, wind: 0.4 }[q.k] -
              (q.own ? 1 : 0) +
              (H.length && MIXES[mixKey([...H, q.k])].dmg > 3 ? 0.8 : 0),
            () => takeIt(q),
            'take ' + q.k,
          );
    }
    H.forEach((k, i) => {
      for (const f of F) {
        const w = f.wet;
        let v =
          k == 'fire'
            ? 4.2 +
              F.filter(q => q != f && near(q, f.x, f.y, 25)).length * 2 -
              (game.team.some(u => u != h && u.hp > 0 && near(u, f.x, f.y, 17)) ? 3 : 0)
            : k == 'spark'
              ? 2.8
              : k == 'bolt'
                ? w
                  ? 4.6
                  : 1.7
                : k == 'ice'
                  ? w
                    ? 3.6
                    : 1
                  : k == 'water'
                    ? 1.6
                    : 0;
        if (k == 'wind') {
          const [a, b] = gustWay(Math.atan2(f.y - h.y, f.x - h.x));
          const q = slide(f, a, b, 3);
          v = q.hit == 'fall' ? 6 : 1 + (q.dmg || 0) * 0.8;
        }
        if (blocked(f, h.x, h.y) && /fire|spark/.test(k)) v -= 2.5;
        add(
          v + ((k == 'fire' && f.hp <= 5) || (k == 'spark' && f.hp <= 3) ? 1 : 0),
          () => throwIt(i, f.x, f.y, f),
          'throw ' + k,
        );
      }
    });
    if (H.length > 1) {
      const m = MIXES[mixKey(H)];
      if (!m.wall)
        for (const f of F) {
          const l = m.hit(f.x, f.y);
          add(
            l.reduce(
              (s, u) => s + Math.min(m.dmg, u.hp) * 0.9 + (u.hp <= m.dmg ? 1.3 : 0) + (m.then ? 0.8 : 0),
              0,
            ),
            () => mixIt(f.x, f.y),
            m.n,
          );
        }
    }
    return o.sort((a, b) => b[0] - a[0]);
  };
}
