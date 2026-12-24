// Loot: a slot, a moment it wakes, what it does, and sometimes a catch

import { PAL, spray, twinkle, vfx } from '../art/effects.js';
import { game } from '../core/game.js';
import { AC, sfx, tone } from '../core/sound.js';
import { me } from '../core/state.js';
import { $, any, rnd } from '../core/util.js';
import { anim, wait } from '../fight/clock.js';
import { disable, hurt, pop } from '../fight/hurt.js';
import { allDown } from '../fight/launch.js';
import { push } from '../fight/push.js';
import { TS, tc, tf } from '../fight/state.js';
import { DIRS, close, foes, gap, pals, walk } from '../fight/units.js';
import { SPELL, rise } from '../heroes/mage.js';
import { haul } from '../heroes/rook.js';
import { GEAR } from './gear.js';
import { hud } from '../ui/hud.js';
import { flash, spill } from '../world/stuff.js';
import { flamey } from '../world/walk.js';
import { bolt } from '../world/water.js';

// Loot: an item is a slot, a moment it wakes, what it does, and sometimes a catch
export const SLOT = {
  staff: 'Staff',
  coat: 'Coat',
  boots: 'Boots',
  ring: 'Ring',
  hook: 'Hook for Rook',
  armor: 'Armor for Rook',
};
const MINE = ['staff', 'coat', 'boots', 'ring'];
export const HIS = ['hook', 'armor'];
export const RAR = { common: '#b9b2a6', rare: '#6fb4ff', cursed: '#e0609c', legendary: '#ffc04a' };
const LEG = { coat: 'coat', moth: 'coat', staff: 'staff', coin: 'ring' };
// v: how often it comes up. t: who it lands on, as [plural, words]. need: only works on that one enemy.
const WHEN = {
  strike: { v: 1, s: 'strike someone', t: [1, 'they'], need: 1 },
  cast: { v: 1, s: 'cast a spell', t: [0, 'the enemy nearest your target'], mine: 1 },
  shove: { v: 0.9, s: 'shove someone', h: 'hooks, swings or shoves someone', t: [1, 'they'], need: 1 },
  hit: { v: 0.8, s: 'get hit', h: 'gets hit', t: [0, 'whoever did it'], need: 1 },
  kill: { v: 0.6, s: 'kill something', h: 'kills something' },
  elem: { v: 0.6, s: 'start your turn in water, ice or fire', h: 'starts a turn in water, ice or fire' },
  dark: { v: 0.7, s: 'end your turn in the dark, lantern off', h: 'ends a turn in the dark' },
  out: { v: 0.5, s: 'are near a light going out', h: 'is near a light going out' },
  boom: { v: 0.5, s: 'see something explode', h: 'sees something explode' },
  low: { v: 0.3, s: 'drop to 3 health or less', h: 'drops to 3 health or less' },
};
const near130 = (u, o) =>
  close(
    foes().filter(f => !f.hang && Math.hypot(f.x - (o.x ?? u.x), f.y - (o.y ?? u.y)) < 130),
    { x: o.x ?? u.x, y: o.y ?? u.y },
  );
const S1 = (t, one, many) => t[1] + ' ' + (t[0] ? many : one);
export const EFF = {
  burn: {
    v: 2,
    c: '#ff7a30',
    a: ['Cinder', 'Ember', 'Scorching'],
    d: (t, p) => S1(t, 'catches', 'catch') + ' fire',
    ok: (u, f) => f && !f.wet,
    go(u, f, p) {
      f.burning = Math.max(f.burning, p + 1);
      spray(f.x, f.y - 8, 22, 60, PAL.fire, { up: 20 });
      sfx('fire', f.x);
      if (f.booze) {
        f.booze = 0;
        hurt(f, 3, 'The oil goes up!');
      }
    },
  },
  soak: {
    v: 1.1,
    c: '#58b8ea',
    a: ['Drowned', 'Rain-Soaked', 'Tidal'],
    d: t => S1(t, 'gets', 'get') + ' soaked',
    ok: (u, f) => f && !f.wet,
    go(u, f) {
      f.wet = 2;
      f.burning = 0;
      vfx('splash', f.x, f.y, 0.5, { p: 'water', r: 12 });
      spill(f.x, f.y, 1, 4, 8);
      pop(f.x, f.y - 10, 'Soaked', '#9adcff');
    },
  },
  slow: {
    v: 1,
    c: '#b09060',
    a: ['Leaden', 'Muddy', 'Heavy'],
    d: t => S1(t, 'gets', 'get') + ' slowed',
    ok: (u, f) => f && !f.slow,
    go(u, f) {
      f.slow = 1;
      pop(f.x, f.y - 10, 'Slowed', '#d8c090');
    },
  },
  chain: {
    v: 2.8,
    c: '#8fa8ff',
    a: ['Storm', 'Forked', 'Crackling'],
    d: (t, p) => 'lightning jumps to another enemy for ' + (1 + p),
    ok: (u, f, o) =>
      !!near130(u, { x: f ? f.x : u.x, y: f ? f.y : u.y }) &&
      foes().filter(q => q != o.f && !q.hang).length > 0,
    go(u, f, p, o) {
      const a = f && f.hp > 0 ? f : u;
      const g = close(
        foes().filter(q => q != o.f && !q.hang),
        a,
      );
      bolt(a.x, a.y - 9, g.x, g.y - 9, 0.4);
      flash.push({ x: g.x, y: g.y, i: 2.6, w: 2 });
      sfx('shock', g.x);
      hurt(g, 1 + p);
      if (!game.over && g.wet && g.hp > 0) disable(g, 'stun');
    },
  },
  knock: {
    v: 2,
    c: '#d8a060',
    a: ['Ram’s', 'Stubborn', 'Thundering'],
    d: (t, p) => S1(t, 'gets', 'get') + ' knocked back' + (p > 1 ? ' a long way' : ''),
    ok: (u, f) => !!f,
    async go(u, f, p) {
      const a = (Math.round(Math.atan2(f.y - u.y, f.x - u.x) / (Math.PI / 4)) + 8) % 8;
      vfx('ring', f.x, f.y, 0.3, { p: 'light', r: 16 });
      await push(f, ...DIRS[a], p + 1);
    },
  },
  pull: {
    v: 1.6,
    c: '#c878d8',
    a: ['Lonely', 'Grasping', 'Hungry'],
    d: (t, p, h) => S1(t, 'gets', 'get') + ' dragged to ' + (h ? 'him' : 'you'),
    ok: (u, f) => f && gap(f, u.tx, u.ty) > 1,
    async go(u, f) {
      vfx('ring', f.x, f.y, 0.35, { p: 'dark', r: 18 });
      await drag1(f, u);
    },
  },
  ftrail: {
    v: 1.8,
    c: '#ff5a20',
    a: ['Coalwalker', 'Smoldering', 'Brimstone'],
    d: (t, p, h) =>
      (h ? 'his' : 'your') + ' steps leave fire until the end of ' + (h ? 'his' : 'your') + ' next turn',
    ok: u => u.trail != 'fire',
    go(u) {
      u.trail = 'fire';
      u.trailR = game.round + 1;
      pop(u.x, u.y - 8, 'Fire trail', '#ff9a4a');
    },
  },
  itrail: {
    v: 1.1,
    c: '#a8dcf4',
    a: ['Winter', 'Frostbitten', 'Glass'],
    d: (t, p, h) =>
      (h ? 'his' : 'your') + ' steps leave ice until the end of ' + (h ? 'his' : 'your') + ' next turn',
    ok: u => u.trail != 'ice',
    go(u) {
      u.trail = 'ice';
      u.trailR = game.round + 1;
      pop(u.x, u.y - 8, 'Ice trail', '#dff4ff');
    },
  },
  mana: {
    v: 2,
    c: '#5b8df0',
    a: ['Thirsty', 'Moonlit', 'Singing'],
    d: (t, p) => 'you gain ' + (1 + p) + ' mana',
    ok: () => me.mana < 10,
    go(u, f, p) {
      me.mana = Math.min(10, me.mana + 1 + p);
      pop(me.x, me.y, '+' + (1 + p) + ' mana', '#9fc0ff');
    },
  },
  heal: {
    v: 2.8,
    c: '#7ad07a',
    a: ['Merciful', 'Mending', 'Kindly'],
    d: (t, p, h) => (h ? 'he heals ' : 'you heal ') + p,
    ok: u => u.hp < u.max,
    go(u, f, p) {
      u.hp = Math.min(u.max, u.hp + p);
      pop(u.x, u.y, '+' + p, '#9af09a');
      twinkle(u.x, u.y - 9, 5, 9, 'soul');
    },
  },
  ap: {
    v: 5,
    c: '#f2d27a',
    a: ['Restless', 'Quickened', 'Sleepless'],
    d: (t, p, h) => (h ? 'he gets' : 'you get') + ' an extra action',
    ok: u => u.hp > 0,
    go(u) {
      if (game.myTurn) u.ap++;
      else u.more = (u.more || 0) + 1;
      pop(u.x, u.y, '+1 action', '#ffe08a');
    },
  },
  cheap: {
    v: 2,
    c: '#c0a0ff',
    a: ['Thrifty', 'Whispering', 'Remembered'],
    d: (t, p) => 'your next spell costs ' + (1 + p) + ' less',
    ok: () => !me.cheap,
    go(u, f, p) {
      me.cheap = 1 + p;
      pop(me.x, me.y, 'Cheaper spell', '#d8c8ff');
    },
  },
  dbl: {
    v: 2.8,
    c: '#f0484a',
    a: ['Spiteful', 'Cruel', 'Vengeful'],
    d: (t, p, h) => (h ? 'his' : 'your') + ' next strike hits double',
    ok: u => !u.dbl,
    go(u) {
      u.dbl = 1;
      pop(u.x, u.y, 'Double next', '#ff9a88');
    },
  },
  hide: {
    v: 3.4,
    c: '#7a6a9a',
    a: ['Quiet', 'Moth-Eaten', 'Vanishing'],
    d: (t, p, h) => (h ? 'he vanishes until he attacks' : 'you vanish until you attack'),
    ok: u => !u.hidden,
    go(u) {
      u.hidden = 2;
      u.seen = [u.tx, u.ty];
      if (u == me) game.lamp = 0;
      sfx('dark', u.x);
      vfx('swirl', u.x, u.y - 5, 0.5, { r: 22 });
    },
  },
  raise: {
    v: 5,
    c: '#5ae08c',
    a: ['Gravewarden’s', 'Mourning', 'Unquiet'],
    d: () => 'the nearest body gets up and fights for you',
    ok: (u, f, o) => !game.bones.length && !!lastBody(u, o),
    async go(u, f, p, o) {
      sfx('raise', u.x);
      await rise(lastBody(u, o));
    },
  },
};
const lastBody = (u, o) =>
  close(
    game.corpses.filter(c => Math.hypot(c.x - (o.x ?? u.x), c.y - (o.y ?? u.y)) < 120),
    { x: o.x ?? u.x, y: o.y ?? u.y },
  );
const NOUN = {
  staff: ['Staff', 'Crook', 'Rod', 'Branch'],
  coat: ['Coat', 'Shroud', 'Mantle', 'Robe'],
  boots: ['Boots', 'Treads', 'Slippers', 'Heels'],
  ring: ['Ring', 'Band', 'Signet', 'Knot'],
  hook: ['Hook', 'Claw', 'Anchor', 'Talon'],
  armor: ['Mail', 'Plate', 'Harness', 'Jerkin'],
};
const WHO = [
  'Maren',
  'Old Tobb',
  'Isolde',
  'Captain Varr',
  'Sister Wren',
  'Hollis',
  'Greta',
  'The Miller',
  'Pell',
  'Ansgar',
  'Dove',
  'Little Osk',
];
const OF = {
  strike: 'of the First Blow',
  cast: 'of Old Words',
  shove: 'of the Long Drop',
  hit: 'of Bruises',
  kill: 'of Last Breaths',
  elem: 'of High Water',
  dark: 'of Midnight',
  out: 'of Dying Light',
  boom: 'of Loud Mornings',
  low: 'of the Last Stand',
};
const CURSE = ['hp', 'cost', 'weak', 'dim', 'sting'];

// Some pairs do nothing useful together, so they never get made
const makes = (s, w, e) => {
  const his = HIS.includes(s);
  if (his && (WHEN[w].mine || (e == 'cheap' && w == 'shove'))) return false;
  if ((w == 'strike' || w == 'shove') && e == 'pull') return false;
  if (his && w == 'shove' && e == 'knock') return false;
  if (
    (w == 'elem' && e == 'soak') ||
    (w == 'hit' && e == 'pull') ||
    (w == 'low' && (e == 'slow' || e == 'soak' || e == 'itrail')) ||
    (w == 'dark' && e == 'dbl' && 0) ||
    (w == 'boom' && e == 'ap' && 0)
  )
    return false;
  return true;
};
const worth = (w, e, p) => WHEN[w].v * EFF[e].v * (p > 1 ? 1.5 : 1);
function forge(r, slots) {
  for (let i = 0; i < 400; i++) {
    const s = any(slots);
    const w = any(Object.keys(WHEN));
    const e = any(Object.keys(EFF));
    const p = Math.random() < (r == 'common' ? 0.25 : 0.55) ? 2 : 1;
    const q = worth(w, e, p);
    if (!makes(s, w, e)) continue;
    if (r == 'common' ? q > 1.45 || q < 0.5 : r == 'rare' ? q < 1.45 || q > 3 : q < 2.3) continue;
    const it = { s, w, e, p, r };
    if (r == 'cursed') {
      const l = CURSE.filter(c => !(HIS.includes(s) && (c == 'cost' || c == 'dim')));
      it.c = any(l);
      if (it.c == 'cost') it.ce = any([0, 1, 2, 3, 4, 5]);
      if (it.c == 'weak') it.ce = any(['fire', 'arrows']);
    }
    const a = any(EFF[e].a) + ' ' + any(NOUN[s]);
    const k = Math.random();
    it.n =
      k < 0.35 ? any(WHO) + '’s ' + a.replace(/^Gravewarden’s |^Ram’s /, '') : k < 0.7 ? a + ' ' + OF[w] : a;
    return it;
  }
  return null;
}
const legend = k => {
  const g = GEAR.find(g => g.k == k);
  return { leg: k, s: LEG[k], r: 'legendary', n: g.n };
};
export const slotName = i => SLOT[i.s][0].toLowerCase() + SLOT[i.s].slice(1);
const SALTS = () => ({ s: 'salts', n: 'Smelling Salts', r: 'legendary' });
export const tells = it => {
  if (it.s == 'salts') return 'Brings back someone who’s down for good. Works once.';
  if (it.leg) return GEAR.find(g => g.k == it.leg).t;
  const h = HIS.includes(it.s);
  const w = WHEN[it.w];
  const t = w.t || [0, 'the nearest enemy'];
  return (
    (h ? 'When Rook ' + (w.h || w.s.replace(/^strike/, 'strikes')) : 'When you ' + w.s) +
    ', ' +
    EFF[it.e].d(t, it.p, h) +
    '.'
  );
};
export const curse = it =>
  !it.c
    ? ''
    : {
        hp: '2 less health',
        cost: it.ce != null && SPELL[it.ce] ? SPELL[it.ce].n + ' costs 2 more' : '',
        weak: it.ce == 'fire' ? 'Fire hurts twice as much' : 'Arrows hurt 1 more',
        dim: 'Your lantern burns much dimmer',
        sting: 'Costs 1 health each time',
      }[it.c];
export function cards() {
  const n = game.run.n;
  const o = [];
  const slots = game.run.rook ? [...MINE, ...HIS] : MINE;
  const own = [...game.run.items, ...game.run.pack].map(i => i.leg).filter(Boolean);
  const big = n == 5 || n == 10;
  for (let g = 0; o.length < 3 && g < 200; g++) {
    let it = null;
    const x = Math.random();
    const lg = big && n == 10 && !o.length ? 1 : 0.05 + n * 0.006;
    if (x < lg) {
      const l = GEAR.map(q => q.k).filter(k => !own.includes(k) && !o.some(c => c.leg == k));
      if (l.length) it = legend(any(l));
    }
    if (!it) {
      const y = Math.random();
      const c = big ? 0 : Math.max(0.15, 0.62 - n * 0.06);
      it = forge(y < c ? 'common' : y < c + (1 - c) * 0.68 ? 'rare' : 'cursed', slots);
    }
    if (!it || o.some(c => c.s == it.s || (c.e && c.e == it.e))) continue;
    o.push(it);
  }
  if (n > 2 && game.run.rook && Math.random() < 0.07) o[2] = SALTS();
  for (const i of o) i.lv = n;
  return o;
}
// ---- items going off ----
const worn = u =>
  game.run ? game.run.items.filter(i => (HIS.includes(i.s) ? game.mate : me) == u && !i.leg) : [];
export const cursed = (u, c) => worn(u).filter(i => i.c == c);
export function proc(w, u, o = {}) {
  if (!game.run || !game.fight || game.over || !u || u.bad || u.kind == 'bones' || u.hp <= 0) return;
  for (const it of worn(u))
    if (it.w == w && it.at != game.round) {
      it.at = game.round;
      game.todo.push([it, u, o]);
    }
}
export const boom = (x, y) => {
  for (const u of pals()) proc('boom', u, { x, y });
};
export function lightsOut() {
  if (!game.run) return;
  for (const l of game.lights) {
    const on = l.on && !l.kicked && !l.fall;
    if (l.was && !on && flamey(l))
      for (const u of pals()) if (Math.hypot(l.x - u.x, l.y - u.y) < 95) proc('out', u);
    l.was = on;
  }
  for (const l of game.lit0)
    if (!game.lights.includes(l) && l.was) {
      l.was = false;
      for (const u of pals()) if (Math.hypot(l.x - u.x, l.y - u.y) < 95) proc('out', u);
    }
  game.lit0 = [...game.lights];
}
// Runs whatever woke up, one at a time, once the thing that woke it has finished
export async function settle() {
  await allDown();
  if (!game.run) return;
  lightsOut();
  for (let g = 0; game.todo.length && g < 14; g++) {
    if (game.over) break;
    const [it, u, o] = game.todo.shift();
    const k = EFF[it.e];
    if (u.hp <= 0 || u.hang) {
      it.at = 0;
      continue;
    }
    const f = o.f && o.f.hp > 0 && o.f.x > 0 && !o.f.hang ? o.f : WHEN[it.w].need ? null : near130(u, o);
    if (!k.ok(u, f, o) && !(it.e == 'chain' && WHEN[it.w].need && !f && foes().length)) {
      it.at = 0;
      continue;
    }
    shine(it, u);
    await k.go(u, f, it.p, o);
    if (it.c == 'sting' && !game.over && u.hp > 1) hurt(u, 1);
    await wait(0.12);
    lightsOut();
  }
  game.todo = [];
  hud();
}
// The icon lights up every time. The name only shows the first time in a run.
function shine(it, u) {
  const b = $('kit').querySelector(`[data-s=${it.s}]`);
  if (b)
    b.animate(
      [
        { background: EFF[it.e].c, transform: 'scale(1.25)' },
        { background: '#0e0a0ccc', transform: 'none' },
      ],
      700,
    );
  for (let i = 0; i < 7; i++)
    game.parts.push({
      x: u.x + rnd(-7, 7),
      y: u.y - rnd(2, 16),
      vx: rnd(-8, 8),
      vy: -14,
      a: 0,
      l: rnd(0.3, 0.7),
      s: EFF[it.e].c,
      z: 2,
    });
  if (AC && game.snd && AC.state == 'running') tone(1320, 1760, 0.16, 0.035, u.x, 0, 'triangle');
  if (!it.seen) {
    it.seen = 1;
    pop(u.x, u.y - 14, it.n, RAR[it.r], 1);
  }
}
export async function drag1(f, by) {
  const q = haul(f, by);
  for (const [a, b] of q.path) {
    if (!walk(f.tx + a, f.ty + b)) {
      q.hit = 0;
      break;
    }
    const x = f.x;
    const y = f.y;
    await anim(0.07, k => {
      f.x = x + a * TS * k;
      f.y = y + b * TS * k;
    });
    f.tx += a;
    f.ty += b;
    f.x = tc(f.tx);
    f.y = tf(f.ty);
  }
  if (q.hit && q.hit != 'wall') await push(f, ...q.d, 1, 1);
}
