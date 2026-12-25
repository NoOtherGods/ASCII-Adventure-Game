// Ember as main has it: spells and mana

import { Blaze } from '../art/blaze.js';
import { castColor } from '../art/bodies.js';
import { PAL, SCH, spray, vfx } from '../art/effects.js';
import { H, P, W } from '../art/paint.js';
import { game } from '../core/game.js';
import { ox } from '../core/loop.js';
import { sfx } from '../core/sound.js';
import { me } from '../core/state.js';
import { R, clamp, rnd } from '../core/util.js';
import { out } from '../core/view.js';
import { aimAt } from '../fight/aim.js';
import { anim, wait } from '../fight/clock.js';
import { doorOut, doorShot, og } from '../fight/doors.js';
import { disable, hurt, scorch } from '../fight/hurt.js';
import { push, slide } from '../fight/push.js';
import { fogged, los } from '../fight/sight.js';
import { TS, TW, tc, tf } from '../fight/state.js';
import { doAct, farOf, reveal } from '../fight/turn.js';
import { DIRS, all, close, foes, hotTile, look, walk } from '../fight/units.js';
import { T2 } from '../fight/words.js';
import { EL } from './ember-mixes.js';
import { CLS, mag } from './heroes.js';
import { CAST } from './mage-spells.js';
import { sly } from './thief.js';
import { wedge } from './warrior.js';
import { FOOT, LIP } from '../rooms/tilemap.js';
import { cursed, proc } from '../run/loot.js';
import { store } from '../run/save.js';
import { onTheirOwn } from '../run/strangers.js';
import { B } from '../ui/hud.js';
import { smk } from '../world/smoke.js';
import { FW, burn, ci, flash, ice, ignite, nearFire, say, spill, steam, wet } from '../world/stuff.js';
import { explode, vtRope } from '../world/things.js';
import { flamey } from '../world/walk.js';
import { joined, standsIn, under4 } from '../world/water.js';

CLS.mage = {
  pow: 1.3,
  n: 'Ember',
  role: 'Drifter',
  hp: 8,
  row: 0,
  c: '#ff9a4a',
  tool: 'the staff',
  big: 'Fire, water and lightning, plus whatever the room has to give.',
  how: '<p><b>The room</b> Every room lends two more spells. After a fight, one of them can come along to the next.</p><p><b>Fire</b> 5 damage to whoever it hits dead on, and it sends them flying. 3 to every enemy around them.</p><p><b>Combos</b> Soak someone, then shock or freeze them. Burn what’s soaked in booze.</p><p><b>Sources</b> Once a turn, a spell is free if you’re right by what it’s made of: fire by a fire, water by a puddle. Otherwise it still costs less.</p><p><b>Friends</b> Tap a friend with a spell to help them instead.</p>',
};

export const SPELL = [
  {
    n: 'Fire',
    b: 6,
    c: '#ff9a4a',
    t: 'Tap an enemy to hit them hard, or the middle of a crowd to burn them all.',
  },
  { n: 'Water', b: 4, c: '#7cc8ee', t: 'Pick a direction. It knocks people back.' },
  { n: 'Light', b: 3, c: '#fff0b8', t: 'Pick where to flash. It blinds anyone close.' },
  { n: 'Shadow', b: 4, c: '#b79af0', t: '' },
  { n: 'Frost', b: 4, c: '#bfe6f6', t: 'Pick a spot. Wet things freeze solid.' },
  { n: 'Shock', b: 4, c: '#8fa8ff', t: 'Pick a target. Water carries it, so check your own feet.' },
  { n: 'Riptide', b: 5, c: '#4fd0c0', t: 'Pick a direction. Everyone wet gets swept that way.' },
  { n: 'Ice Wall', b: 4, c: '#cfeeff', t: 'Pick a spot for a wall. Fire melts it.' },
  { n: 'Raise', b: 5, c: '#8affb8', t: 'Pick a body to raise. It fights for 3 turns.' },
];
export const RANGE = [140, 0, 100, 0, 100, 115, 0, 104, 96];

// ---- price of magic ----
export function price(i) {
  const c = game.hero;
  const litN = q => game.lights.filter(l => l.on && flamey(l) && Math.hypot(l.x - c.x, l.y - c.y) < q);
  let off = 0;
  let src = null;
  if (i == 0) {
    let b = 0;
    for (let v = -40; v <= 40; v += 8)
      for (let u = -40; u <= 40; u += 8) {
        const k = ci(c.x + u, c.y + v);
        if (k >= 0 && burn[k] > 0) b++;
      }
    const L = litN(48)
      .filter(l => !l.low)
      .map(l => [l, l.type == 'fire' ? (l.sz > 8 ? 4 : 3) : 1])
      .sort((a, b) => b[1] - a[1])[0];
    const bv = Math.min(4, Math.ceil(b / 5));
    if (L && L[1] >= bv) {
      src = L[0];
      off = L[1];
    } else off = bv;
    if (c.wet) off -= 1;
    if (out(c) && !game.room.small) off -= 1;
  }
  if (i == 1 || i == 6) {
    let w = 0;
    for (let v = -32; v <= 32; v += 8)
      for (let u = -32; u <= 32; u += 8) {
        const k = ci(c.x + u, c.y + v);
        if (k >= 0 && wet[k]) w++;
      }
    if (w > 2) off += 2;
    if (
      (game.room.barrels || []).some(b => Math.hypot(b[0] - c.x, b[1] - c.y) < 44) ||
      (out(c) && !game.room.small)
    )
      off += 2;
  }
  if (i == 2) off = Math.min(2, litN(64).length >> 1);
  if (i == 3) off = foes().some(f => f.blind) ? 3 : Math.max(0, 3 - litN(72).length);
  if (i == 4 || i == 7) {
    if ((game.room.cold || []).some(b => Math.hypot(b[0] - c.x, b[1] - c.y) < 72)) off += 2;
    if (joined(c.x, c.y).size) off += 1;
  }
  if (i == 5)
    off = Math.min(
      2,
      game.lights.filter(l => (l.kick || l.type == 'swing') && Math.hypot(l.x - c.x, l.y - c.y) < 52).length +
        (out(c) && !game.room.small ? 2 : 0),
    );
  if (i == 8) off = Math.min(2, game.corpses.filter(b => Math.hypot(b.x - c.x, b.y - c.y) < 40).length);
  // Right beside plenty of what it's made of, the first spell each turn costs nothing
  if (mag(c) && off >= 2 && !c.freeUp) return { c: 0, src, free: 1 };
  return {
    c: Math.max(
      1,
      clamp(SPELL[i].b - off, i ? 1 : 2, SPELL[i].b + 1) -
        (c.cheap || 0) +
        2 * cursed(me, 'cost').filter(q => q.ce == i).length,
    ),
    src,
  };
}
export const draw2 = async (l, c) => {
  if (!l)
    for (let i = 0; i < burn.length; i++)
      if (
        burn[i] > 0 &&
        Math.hypot((i % FW) * 8 + 4 - game.hero.x, ((i / FW) | 0) * 8 + 4 - game.hero.y) < 44
      )
        burn[i] = Math.min(burn[i], 0.3);
  if (l) {
    l.low = 2;
    await anim(0.25, k => {
      for (let i = 0; i < 3; i++)
        game.parts.push({
          x: l.x + (game.hero.x - l.x) * k + rnd(-3, 3),
          y: l.y - l.z + (game.hero.y - 9 - l.y + l.z) * k + rnd(-3, 3),
          vx: 0,
          vy: -6,
          a: 0,
          l: 0.35,
          g: c,
        });
    });
  }
};
export const BALL = 5;

export async function rise(b) {
  game.corpses = game.corpses.filter(c => c != b);
  const X = (b.x / TS) | 0;
  const Y = (b.y / TS) | 0;
  const o = [[X, Y], ...DIRS.map(([a, c]) => [X + a, Y + c])].find(([a, c]) => walk(a, c) && !hotTile(a, c));
  vfx('ring', b.x, b.y, 0.7, { p: 'soul', r: 24 });
  vfx('pillar', b.x, b.y + 3, 1, { r: 10, h: 38 });
  for (const q of [-13, 13]) vfx('pillar', b.x + q, b.y + 2, 0.8, { r: 4, h: 18, wait: 0.12 });
  vfx('skull', b.x, b.y - 6, 1.1, { wait: 0.15 });
  spray(b.x, b.y - 4, 22, 40, PAL.soul, { gv: -60, l: 1.4 });
  await anim(0.7, k => {
    for (let i = 0; i < 3; i++)
      game.parts.push({
        x: b.x + rnd(-9, 9),
        y: b.y + rnd(-3, 3),
        vx: 0,
        vy: -30 * k - 6,
        a: 0,
        l: 0.6,
        g: 1,
      });
  });
  b.undo();
  game.dirty = true;
  game.gdirty = 0.01;
  if (!o) {
    say('There is no room for it to stand.');
    return;
  }
  const [hp, dmg] = { bandit: [7, 3], captain: [9, 4], caller: [5, 2], imp: [4, 2], hound: [4, 2] }[
    b.kind
  ] || [6, 3];
  game.bones = [
    {
      kind: 'bones',
      n: 'Bones',
      weak: 1,
      tx: o[0],
      ty: o[1],
      x: tc(o[0]),
      y: tf(o[1]),
      hp,
      max: hp,
      dmg,
      left: 3,
      ap: 0,
      mana: 0,
      drop: 0,
      hang: null,
      grabbed: 0,
      burning: 0,
      wet: 0,
      booze: 0,
      inc: 0,
      f: 0,
      d: 0,
      flip: 0,
    },
  ];
  flash.push({ x: b.x, y: b.y, i: 3, g: 1 });
  say('The bones stand up. They fight for you for 3 turns.');
  await wait(0.3);
}
// ---- Riptide, Ice Wall, Raise ----
export const washed = u =>
  u != game.hero &&
  u.hp > 0 &&
  !u.hang &&
  Math.hypot(u.x - og().x, u.y - og().y) < 125 &&
  (u.wet > 0 || under4(u.tx, u.ty).some(i => wet[i] && !ice[i]));
export const corpseAt = (x, y) =>
  game.corpses
    .filter(b => Math.hypot(b.x - x, b.y - 3 - y) < 16)
    .sort((a, b) => Math.hypot(a.x - x, a.y - y) - Math.hypot(b.x - x, b.y - y))[0];
// Remember a patch of the room so it can be put back later
export function patch(x0, y0, w, h) {
  const o = [];
  for (let y = Math.max(0, y0); y < Math.min(H, y0 + h); y++)
    for (let x = Math.max(0, x0); x < Math.min(W, x0 + w); x++) {
      const i = y * W + x;
      const j = i * 4;
      o.push([
        i,
        ...game.col.subarray(j, j + 4),
        ...game.nrm.subarray(j, j + 4),
        game.occ[i],
        game.gly[i],
        game.glf[i],
      ]);
    }
  return () => {
    for (const q of o) {
      const i = q[0];
      const j = i * 4;
      for (let k = 0; k < 4; k++) {
        game.col[j + k] = q[1 + k];
        game.nrm[j + k] = q[5 + k];
      }
      game.occ[i] = q[9];
      game.gly[i] = q[10];
      game.glf[i] = q[11];
    }
  };
}
// Three tiles across the line from you to where you tapped
export const wallAt = (x, y) => {
  const X = (x / TS) | 0;
  const Y = (y / TS) | 0;
  const a = Math.atan2(y - og().y, x - og().x) + Math.PI / 2;
  const [u, v] = DIRS[(Math.round(a / (Math.PI / 4)) + 8) % 8];
  return [
    [X, Y],
    [X + u, Y + v],
    [X - u, Y - v],
  ].filter(([a, b]) => walk(a, b) && !hotTile(a, b) && !vtRope(a, b));
};
export function raiseIce(tx, ty) {
  const X = tx * TS;
  const Y = ty * TS + 14;
  const undo = patch(X, ty * TS, 16, 16);
  for (let x = 0; x < 16; x++) {
    const h = 12 + ((R((tx * 16 + x) >> 1, ty) * 4) | 0);
    for (let z = 0; z < h; z++) {
      const e = x == 0 || x == 15;
      const t = z > h - 3;
      const c = t
        ? [236, 250, 255]
        : e
          ? [92, 140, 172]
          : R((tx * 16 + x) >> 2, (Y - z) >> 1) > 0.78
            ? [214, 242, 255]
            : [136, 190, 220];
      P(X + x, Y - z, c, z, (x - 7.5) / 11, t ? -0.6 : 0.75, t ? '=' : '#', 140);
      game.occ[(Y - z) * W + X + x] = 18;
    }
  }
  game.dirty = true;
  game.gdirty = game.gdirty || 0.05;
  game.walls.push({ tx, ty, n: 2, undo });
  for (let i = 0; i < 8; i++)
    game.parts.push({
      x: X + rnd(0, 16),
      y: Y - rnd(0, 14),
      vx: rnd(-9, 9),
      vy: rnd(-20, -4),
      a: 0,
      l: rnd(0.4, 1),
      s: '#e8f8ff',
      z: 1,
    });
}
export function melt(o) {
  game.walls = game.walls.filter(q => q != o);
  o.undo();
  game.dirty = true;
  game.gdirty = 0.02;
  const x = tc(o.tx);
  const y = tf(o.ty);
  steam(x, y - 4, 8);
  spill(x, y, 1, 6, 11);
}
export const meltNear = () => {
  let n = 0;
  for (const o of [...game.walls])
    if (nearFire(tc(o.tx), tf(o.ty), 16)) {
      melt(o);
      n++;
    }
  if (n) say('The fire melts the ice wall into a puddle.');
};

export async function cast(i, x, y) {
  const D =
    game.doors.length > 1 &&
    i != 3 &&
    i < 6 &&
    game.doors.find(d => Math.hypot(tc(d.tx) - x, tf(d.ty) - y) < 11);
  if (game.room.high && y >= LIP && y < FOOT && game.occ[(y | 0) * W + (x | 0)] > 4) y = FOOT + 8;
  const p = price(i);
  if (p.c > game.hero.mana) {
    say('Not enough mana. Get closer to a source.');
    return;
  }
  if (RANGE[i]) {
    if (Math.hypot(x - game.hero.x, y - game.hero.y) > farOf(i)) {
      say('Too far away.');
      return;
    }
    if (!los(game.hero, { x, y })) {
      say('Something is in the way.');
      return;
    }
    if (fogged(game.hero, { x, y }) && i != 4) {
      say('You can’t see through the steam.');
      return;
    }
  }
  if (i == 6 && !all().some(washed)) {
    say('Nobody near you is wet. Soak them first.');
    return;
  }
  if (i == 7 && !wallAt(x, y).length) {
    say('There’s no room for a wall there.');
    return;
  }
  if (i == 8 && !corpseAt(x, y)) {
    say('Tap one of the glowing bodies.');
    return;
  }
  if (i == 8 && game.bones.length) {
    say('You can only hold up one body at a time.');
    return;
  }
  game.spell = -1;
  await doAct(async () => {
    const thru = async () => {
      const o = doorOut(D.tx, D.ty);
      const R = doorShot(o, 125, game.hero);
      const q = vfx('lance', game.hero.x, game.hero.y - 9, 9, {
        dir: Math.atan2(y - game.hero.y, x - game.hero.x),
      });
      await anim(0.16, k => {
        q.x = game.hero.x + (x - game.hero.x) * k;
        q.y = game.hero.y - 9 + (y - game.hero.y + 6) * k;
      });
      q.l = 0;
      sfx('light', x);
      game.org = { x: tc(o.tx), y: tf(o.ty) };
      x = R.x;
      y = R.y;
    };
    game.hero.mana -= p.c;
    if (p.free) game.hero.freeUp = 1;
    castColor(game.hero, i);
    vfx('sigil', game.hero.x, game.hero.y, 0.6, { p: SCH[i] });
    spray(game.hero.x, game.hero.y - 4, 10, 26, PAL[SCH[i]], { gv: -70 });
    sfx(['fire', 'water', 'light', 'dark', 'frost', 'shock', 'tide', 'wall', 'raise'][i], x);
    look(game.hero, x - game.hero.x, y - game.hero.y);
    game.hero.cheap = 0;
    if (D) await thru();
    try {
      await CAST[i](x, y, i == 0 ? p.src : null);
    } finally {
      game.org = null;
    }
    proc('cast', game.hero, {
      x,
      y,
      f:
        i == 3
          ? null
          : close(
              foes().filter(f => !f.hang && Math.hypot(f.x - x, f.y - y) < 70),
              { x, y },
            ),
    });
  }, 1);
}

// The mage helping a friend: tap them instead of an enemy
export const FR = {
  0: 'next 2 hits burn',
  1: 'soak, stops fire',
  3: 'hide them',
  4: 'ice armor',
  5: 'next 2 hits shock',
};
export function bless(i, u) {
  const p = price(i);
  if (game.lock || game.over) return;
  if (onTheirOwn() && u == game.mate) {
    say(u.n + ' doesn’t know you yet. Win this first.');
    return;
  }
  const me = game.hero;
  if (p.c > me.mana) {
    say('Not enough mana. Get closer to a source.');
    return;
  }
  if (Math.hypot(u.x - me.x, u.y - me.y) > 125) {
    say('Too far away.');
    return;
  }
  if (!los(me, u)) {
    say('Something is in the way.');
    return;
  }
  if (i == 4 && u.ward) {
    say(u.n + ' is already protected.');
    return;
  }
  if (i == 3 && u.hang) {
    say(u.n + ' is hanging off a ledge. Get them up first.');
    return;
  }
  if (i == 3 && u.hidden == 1) {
    say(u.n + ' is already hidden.');
    return;
  }
  game.spell = -1;
  doAct(async () => {
    me.mana -= p.c;
    if (p.free) me.freeUp = 1;
    me.cheap = 0;
    const P = SCH[i];
    vfx('sigil', me.x, me.y, 0.6, { p: P });
    look(me, u.x - me.x, u.y - me.y);
    sfx(['fire', '', '', 'dark', 'frost', 'shock'][i], u.x);
    const a = me.x;
    const b = me.y - 10;
    await anim(0.25, k =>
      spray(a + (u.x - a) * k, b + (u.y - 9 - b) * k, 3, 18, PAL[P], { gv: -20, l: 0.6 }),
    );
    vfx('ring', u.x, u.y, 0.5, { p: P, r: 24 });
    flash.push({ x: u.x, y: u.y, i: 2 });
    if (i == 0 || i == 5) {
      u.imb = { k: i ? 'bolt' : 'fire', n: 2 };
      say(
        i
          ? u.n + ' crackles. The next 2 hits shock, and stun anyone wet.'
          : u.n + '’s weapon catches fire. The next 2 hits burn.',
      );
    } else if (i == 4) {
      u.ward = 'ice';
      vfx('crystals', u.x, u.y + 4, 0.7, { r: 12, n: 7 });
      say('Ice closes over ' + u.n + '. The next hit does nothing.');
    } else {
      vfx('swirl', u.x, u.y - 4, 0.75, { r: 32 });
      for (const l of game.lights)
        if (l.on && flamey(l) && Math.hypot(l.x - u.x, l.y - u.y) < 72) l.on = false;
      u.hidden = 1;
      u.seen = [u.tx, u.ty];
      say(
        T2(u, 'You disappear. ', '% disappears. ') +
          (sly(u) ? 'Wren can walk right up to them now.' : 'The next strike does triple.'),
      );
    }
    await wait(0.35);
  });
}
// A hit from someone the mage has lit up
export function imbHit(u, f) {
  const m = u.imb;
  if (!m || game.over || f.hp <= 0 || !f.bad) return;
  if (--m.n <= 0) u.imb = null;
  if (m.k == 'fire') {
    sfx('fire', f.x);
    if (f.booze) {
      f.booze = 0;
      hurt(f, 3, 'The booze goes up!');
    }
    if (f.hp > 0) scorch(f, 2);
    return;
  }
  const w = f.wet || standsIn(f, joined(f.x, f.y));
  sfx('shock', f.x);
  vfx('star', f.x, f.y - 9, 0.4, { p: 'bolt', r: 18, n: 8 });
  hurt(f, w ? 3 : 1, w ? 'The water carries it. Stunned!' : 'The shock jumps across.');
  if (w && !game.over && f.hp > 0) disable(f, 'stun');
}

// Ember, the Drifter: always fire, water and shock. The rest comes from the room.
CLS.mage.init = CLS.mage.turn = u => {
  u.freeUp = 0;
};
export const GUST = 36;
export const FLARE = 37;
const GIFTS = [
  [FLARE, 2],
  [8, 3],
  [2, 6],
  [GUST, 6],
  [4, 7],
  [GUST, 3],
  [FLARE, 2],
  [8, 3],
  [FLARE, 3],
  [GUST, 2],
];
const giftN = i => (i >= 36 ? DRIFT[i].n : SPELL[i].n);
export const gifts = () => [
  ...new Set([
    ...(GIFTS[game.ri] || [2, 3]),
    ...(game.run && game.run.carry != null && game.run.carry >= 0 ? [game.run.carry] : []),
  ]),
];
export const knows = i => i == 0 || i == 1 || i == 5 || gifts().includes(i);
export const driftSlot = i => {
  const g = gifts().filter(q => q >= 36);
  const free = [8, 7, 6, 3, 2, 4].filter(k => !knows(k));
  return g.find((q, k) => free[k] == i);
};
export function driftHud() {
  const g = gifts().filter(q => q >= 36);
  for (const i of [2, 3, 4, 6, 7, 8]) {
    const k = driftSlot(i);
    if (k) {
      const D = DRIFT[k];
      const n = D.count();
      B(
        i,
        D.n,
        D.c + ' mana',
        game.hero.mana < D.c || (D.need && !n),
        game.kickO && game.kickO.k == D.n,
        D.need && n ? '#ff9a4a' : '',
      );
    }
  }
}
export const driftCarry = () => {
  const w = game.team.find(u => u.cls == 'mage');
  if (game.newE && game.run) {
    game.run.hands = w && w.hp > 0 ? [...(w.hands || [])] : [];
    store();
    return game.run.hands.length
      ? `<p class="note">Ember’s still holding ${game.run.hands.map(k => EL[k].n.toLowerCase()).join(' and ')}. It comes along to the next room.</p>`
      : '';
  }
  if (!w || w.hp <= 0) return '';
  const g = gifts();
  if (!g.includes(game.run.carry)) game.run.carry = g[0];
  return `<p class="note">Ember can take one spell along to the next room:</p><div class="row">${g.map(i => `<button data-i="carry:${i}" aria-pressed="${i == game.run.carry}">${giftN(i)}</button>`).join('')}</div>`;
};
// Gust: everything in front of you goes that way. People, flames, fog.
const GUR = 88;
export const inGust = (A, u) => {
  const d = Math.hypot(u.x - game.hero.x, u.y - game.hero.y);
  let q = Math.atan2(u.y - game.hero.y, u.x - game.hero.x) - A;
  q = Math.atan2(Math.sin(q), Math.cos(q));
  return u != game.hero && !u.hang && d < GUR && Math.abs(q) < 0.62 && los(game.hero, u);
};
export const gustWay = A => DIRS[(Math.round(A / (Math.PI / 4)) + 8) % 8];
export function gust(A) {
  doAct(async () => {
    const h = game.hero;
    const c = Math.cos(A);
    const s = Math.sin(A);
    const [a, b] = gustWay(A);
    h.mana -= DRIFT[GUST].c;
    reveal();
    look(h, c, s);
    vfx('sigil', h.x, h.y, 0.6, { p: 'bolt' });
    sfx('gust', h.x);
    Blaze.blow(h.x + c * 40, h.y + s * 40, c * 900, s * 900);
    for (let k = 0; k < smk.length; k++)
      if (smk[k] && inGust(A, { x: tc(k % TW), y: tf((k / TW) | 0) })) smk[k] = 0;
    game.shake = 4;
    for (let i = 0; i < 70; i++) {
      const q = A + rnd(-0.6, 0.6);
      const d = rnd(4, 30);
      game.parts.push({
        x: h.x + Math.cos(q) * d,
        y: h.y - 5 + Math.sin(q) * d,
        vx: Math.cos(q) * rnd(120, 240),
        vy: Math.sin(q) * rnd(120, 240),
        a: 0,
        l: rnd(0.25, 0.55),
        s: i & 1 ? '#dfeaf4' : '#8fa4b8',
        z: 1,
      });
    }
    const n0 = game.fogs.length;
    game.fogs = game.fogs.filter(f => !inGust(A, { x: f.x, y: f.y }));
    const lit = [];
    for (let y = -GUR; y <= GUR; y += 8)
      for (let x = -GUR; x <= GUR; x += 8) {
        const u = { x: h.x + x, y: h.y + y };
        const i = ci(u.x, u.y);
        if (i >= 0 && burn[i] > 0 && inGust(A, u)) lit.push(u);
      }
    await wait(0.18);
    // Fire doesn't go out, it runs
    for (const u of lit.slice(0, 26))
      for (const k of [8, 16, 24]) if (Math.random() < 0.7) ignite(u.x + c * k, u.y + s * k, 0.6, 0, true);
    if (lit.length) sfx('fire', h.x + c * 40);
    const l = all()
      .filter(u => inGust(A, u))
      .sort((p, q) => (q.x - p.x) * c + (q.y - p.y) * s);
    for (const u of l) {
      if (game.over || u.hp <= 0) continue;
      if (u.kind == 'shield') u.open = 1;
      await push(u, a, b, 3);
    }
    say(
      l.length
        ? lit.length
          ? 'The wind takes them, and the fire goes with it.'
          : 'The wind takes them.'
        : lit.length
          ? 'The fire runs with the wind.'
          : n0 > game.fogs.length
            ? 'The air clears.'
            : 'A big wind, and nobody in it.',
    );
    await wait(0.2);
  });
}
// Flare-up: every flame near you leaps at whoever's next to it
const FLR = 138;
const flames = () => {
  const o = game.lights
    .filter(
      l =>
        l.on &&
        l.k > 0.2 &&
        !l.kicked &&
        !l.fall &&
        flamey(l) &&
        Math.hypot(l.x - game.hero.x, l.y - game.hero.y) < FLR,
    )
    .map(l => ({ x: l.x, y: l.y, r: l.sz > 8 ? 34 : 27 }));
  for (let y = 8; y < game.RH; y += 8)
    for (let x = 8; x < game.RW; x += 8) {
      const i = ci(x, y);
      if (burn[i] > 0 && Math.hypot(x - game.hero.x, y - game.hero.y) < FLR) o.push({ x, y, r: 20 });
    }
  for (const u of all()) if (u.burning > 0 && u.hp > 0 && !u.hang) o.push({ x: u.x, y: u.y, r: 20, u });
  return o;
};
export const flareHits = () => {
  const f = flames();
  return all().filter(
    u => u.hp > 0 && !u.hang && !u.wet && f.some(q => Math.hypot(q.x - u.x, q.y - u.y) < q.r),
  );
};
export function flare() {
  const l = flareHits();
  doAct(async () => {
    const h = game.hero;
    const f = flames();
    h.mana -= DRIFT[FLARE].c;
    reveal();
    vfx('sigil', h.x, h.y, 0.6, { p: 'fire' });
    sfx('fire', h.x);
    await wait(0.16);
    game.shake = 6;
    sfx('boom', h.x);
    const big = f.filter((q, i) => i % Math.ceil(f.length / 9) == 0);
    for (const q of big) {
      vfx('burst', q.x, q.y - 6, 0.6, { p: 'fire', r: 20, wait: rnd(0, 0.12) });
      spray(q.x, q.y - 6, 14, 90, PAL.fire, { up: 40 });
      flash.push({ x: q.x, y: q.y, i: 3 });
    }
    await wait(0.16);
    for (const u of l) {
      if (game.over || u.hp <= 0) continue;
      hurt(u, 3, T2(u, 'The fire leaps at you.', 'The fire leaps at %.'));
      if (!game.over && u.hp > 0) scorch(u, 1);
    }
    for (const o of [...game.props])
      if (!game.over && o.k == 'barrel' && f.some(q => Math.hypot(q.x - o.x, q.y - o.y) < q.r))
        await explode(o);
    if (!l.length) say('Every flame jumps. Nobody was close enough.');
    await wait(0.25);
  });
}
export const DRIFT = {
  [GUST]: {
    n: 'Gust',
    c: 3,
    count: () => 1,
    arm() {
      if (game.hero.mana < 3) {
        say('Not enough mana. Get closer to a source.');
        return;
      }
      aimAt(
        {
          hint: 'Pull back anywhere and let go. The wind pushes everyone 3 spots, and fire runs with it.',
          says: A => {
            const l = all().filter(u => inGust(A, u));
            return l.length
              ? 'Blows ' + l.map(u => (u == me ? 'you' : u.n)).join(' and ') + ' that way.'
              : 'Nobody in the way.';
          },
          draw(A, t) {
            wedge(game.hero.x, game.hero.y - 2, A, GUR, 0.62, '#dfeaf4', 0.22);
            const [a, b] = gustWay(A);
            for (const u of all().filter(u => inGust(A, u))) {
              const q = slide(u, a, b, 3);
              const c = q.hit == 'fall' || q.hit == 'drop' ? '#5ab4ff' : q.hit ? '#ff8a3a' : '#ffd27a';
              for (const [x, y] of q.path) {
                ox.globalAlpha = 0.34;
                ox.fillStyle = c;
                ox.fillRect(x * TS + 2, y * TS + 2, TS - 4, TS - 4);
              }
            }
          },
          go: gust,
        },
        'Gust',
      );
    },
  },
  [FLARE]: {
    n: 'Flare-up',
    c: 3,
    need: 1,
    count: () => flareHits().filter(u => u.bad).length,
    arm() {
      if (game.hero.mana < 3) {
        say('Not enough mana. Get closer to a source.');
        return;
      }
      const l = flareHits().filter(u => !u.bad);
      if (l.length && !game.hero.sureF) {
        game.hero.sureF = 1;
        say(
          (l.includes(game.hero)
            ? game.hero == me
              ? 'You’re'
              : 'Ember is'
            : l[0] == me
              ? 'You’re'
              : l[0].n + ' is') + ' next to a fire too. Press again to do it anyway.',
        );
        return;
      }
      game.hero.sureF = 0;
      flare();
    },
  },
};
