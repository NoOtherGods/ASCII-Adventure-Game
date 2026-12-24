// Every mix the new Ember can make

import { Blaze } from '../art/blaze.js';
import { PAL, spray, vfx } from '../art/effects.js';
import { game } from '../core/game.js';
import { sfx } from '../core/sound.js';
import { rnd } from '../core/util.js';
import { wait } from '../fight/clock.js';
import { disable, scorch } from '../fight/hurt.js';
import { push } from '../fight/push.js';
import { los } from '../fight/sight.js';
import { DIRS, foes } from '../fight/units.js';
import { solidAt } from './archer.js';
import { CAST } from './mage-spells.js';
import { boom } from '../run/loot.js';
import { burnMark, crack } from '../world/marks.js';
import { thunder } from '../world/storm.js';
import { douse, flash, ignite, say, shards, spill, steam } from '../world/stuff.js';
import { bolt, freeze, joined } from '../world/water.js';
import { wreckNear } from '../world/wreck.js';

// The new Ember: no spells and no mana. Take it out of the room, hold two, throw them or mix them
// newE says which Ember is in the game: the new one, or the old one with spells and mana. The game uses the new one everywhere; the demo can swap between them
export const TAKE = 60;
export const THROWN = 61;
export const MIXED = 63;
export const TKR = 66;
export const THR = 132;
export const EL = {
  fire: { n: 'Fire', c: '#ff8a3a', p: 'fire', d: '5 damage', l: [1, 0.5, 0.18] },
  spark: { n: 'Small flame', c: '#ffc46a', p: 'fire', d: '3 damage', l: [1, 0.65, 0.3] },
  water: { n: 'Water', c: '#6fc4f4', p: 'water', d: 'soak, push', l: [0.25, 0.55, 1] },
  ice: { n: 'Ice', c: '#cfeeff', p: 'ice', d: 'chill', l: [0.55, 0.8, 1] },
  bolt: { n: 'Bolt', c: '#a9b4ff', p: 'bolt', d: '2, wet 4', l: [0.55, 0.6, 1] },
  wind: { n: 'Wind', c: '#dfeaf4', p: 'light', d: 'blow 3', l: [0.4, 0.45, 0.5] },
};
export const kinOf = k => (k == 'spark' ? 'fire' : k);
export const mixKey = h => (h.every(k => k == 'spark') ? 'spark+spark' : h.map(kinOf).sort().join('+'));
const inR = (x, y, r) =>
  foes()
    .filter(f => f.hp > 0 && !f.hang && Math.hypot(f.x - x, f.y - y) < r)
    .sort((a, b) => Math.hypot(b.x - x, b.y - y) - Math.hypot(a.x - x, a.y - y));
const away = (u, x, y) => {
  const a = Math.atan2(u.y - y, u.x - x);
  return Math.hypot(u.x - x, u.y - y) < 4
    ? DIRS[(Math.round(Math.atan2(u.y - game.hero.y, u.x - game.hero.x) / (Math.PI / 4)) + 8) % 8]
    : DIRS[(Math.round(a / (Math.PI / 4)) + 8) % 8];
};
const soak1 = u => {
  u.wet = 2;
  u.burning = 0;
  u.booze = 0;
  vfx('splash', u.x, u.y, 0.5, { p: 'water', r: 12 });
};
// Someone right in the line a wave or a gust goes down
const inWave = (u, x, y, w = 17) => {
  const h = game.hero;
  const a = Math.atan2(y - h.y, x - h.x);
  const c = Math.cos(a);
  const s = Math.sin(a);
  const q = (u.x - h.x) * c + (u.y - h.y) * s;
  return (
    u != h &&
    u.hp > 0 &&
    !u.hang &&
    q > 4 &&
    q < 118 &&
    Math.abs((u.x - h.x) * s - (u.y - h.y) * c) < w &&
    los(h, u)
  );
};
const waveDir = (x, y) =>
  DIRS[(Math.round(Math.atan2(y - game.hero.y, x - game.hero.x) / (Math.PI / 4)) + 8) % 8];
// n: name, d: what it does on the button, hit: who it lands on, dmg: how hard, go: the rest of it
const near44 = (x, y) => inR(x, y, 46);
const near30 = (x, y) => inR(x, y, 32);
export const line44 = (x, y) => foes().filter(u => inWave(u, x, y));
export const one = (x, y) => inR(x, y, 17).slice(-1);
export const MIXES = {
  'fire+fire': {
    n: 'Inferno',
    d: '8 to a crowd',
    hit: near30,
    dmg: 8,
    p: 'fire',
    r: 36,
    why: 'The inferno burns %.',
    go(x, y) {
      for (let i = 0; i < 26; i++) ignite(x + rnd(-22, 22), y + rnd(-15, 15), 0.8, 0, true);
      burnMark(x, y, 24);
    },
    then: u => scorch(u, 2),
  },
  // Two candles don't make an inferno. For that you need a real fire
  'spark+spark': {
    n: 'Flare',
    d: '6, close group',
    hit: (x, y) => inR(x, y, 20),
    dmg: 6,
    p: 'fire',
    r: 20,
    why: 'The flare burns %.',
    go(x, y) {
      ignite(x, y, 0.8, 0, true);
      ignite(x + 8, y, 0.8, 0, true);
    },
    then: u => scorch(u, 1),
  },
  'fire+water': {
    n: 'Steam',
    d: '3, blinds, hides',
    hit: near30,
    dmg: 3,
    p: 'water',
    r: 34,
    why: 'The steam scalds %.',
    self: 1,
    go(x, y) {
      game.fogs.push({ x, y, r: 40, n: 3 });
      steam(x, y, 60);
      if (Math.hypot(x - game.hero.x, y - game.hero.y) > 46) {
        game.fogs.push({ x: game.hero.x, y: game.hero.y, r: 26, n: 2 });
        steam(game.hero.x, game.hero.y, 26);
      }
      say('Steam everywhere. Nobody can shoot through it.');
    },
    then: u => disable(u, 'blind'),
  },
  'fire+wind': {
    n: 'Fire wave',
    d: '6 down a line',
    hit: line44,
    dmg: 6,
    p: 'fire',
    r: 0,
    why: 'The fire wave rolls over %.',
    async go(x, y) {
      const h = game.hero;
      const a = Math.atan2(y - h.y, x - h.x);
      const c = Math.cos(a);
      const s = Math.sin(a);
      Blaze.blow(h.x + c * 50, h.y + s * 50, c * 900, s * 900);
      sfx('gust', x);
      for (let d = 16; d < 118; d += 9) {
        const X = h.x + c * d;
        const Y = h.y + s * d;
        if (solidAt(X, Y)) break;
        for (const w of [-9, 0, 9]) ignite(X - s * w, Y + c * w, 0.6, 0, true);
        spray(X, Y - 4, 7, 50, PAL.fire, { a, w: 0.8, up: 15 });
        flash.push({ x: X, y: Y, i: 1.8 });
        await wait(0.02);
      }
    },
    then: u => scorch(u, 1),
  },
  'bolt+water': {
    n: 'Live water',
    d: '5 and stun, all',
    hit: near44,
    dmg: 5,
    p: 'bolt',
    r: 44,
    why: 'The water carries it. Stunned!',
    async go(x, y) {
      spill(x, y, 1, 20, 24);
      for (const u of near44(x, y)) soak1(u);
      await wait(0.2);
      sfx('shock', x);
      for (const u of near44(x, y)) bolt(x, y - 4, u.x, u.y - 9, 0.4);
    },
    then: u => disable(u, 'stun'),
  },
  'ice+water': {
    n: 'Deep freeze',
    d: '2, freeze all',
    hit: near30,
    dmg: 2,
    p: 'ice',
    r: 32,
    why: '% is frozen solid. Shatter them.',
    go(x, y) {
      spill(x, y, 1, 8, 18);
      vfx('crystals', x, y + 4, 0.85, { r: 20, n: 10 });
      setTimeout(() => {
        for (const i of joined(x, y)) freeze(i);
      }, 120);
    },
    then: u => {
      u.burning = 0;
      disable(u, 'frozen');
    },
  },
  'fire+ice': {
    n: 'Crack',
    d: '11 to one',
    hit: one,
    dmg: 11,
    p: 'ice',
    r: 16,
    why: 'Hot, then cold, and % cracks.',
    go(x, y) {
      shards(x, y, 8, ['#e8f8ff', '#a8d8ee', '#ffb060'], 24);
      sfx('shatter', x);
    },
  },
  'bolt+fire': {
    n: 'Blast',
    d: '6, throws them',
    hit: near30,
    dmg: 6,
    p: 'fire',
    r: 36,
    why: 'The blast throws %.',
    go(x, y) {
      sfx('boom', x);
      boom(x, y);
      game.shake = 10;
      crack(x, y, 24, 8);
      burnMark(x, y, 20);
      wreckNear(x, y, 24);
    },
    then: async (u, x, y) => {
      const [a, b] = away(u, x, y);
      await push(u, a, b, 3);
    },
  },
  'bolt+wind': {
    n: 'Chain bolt',
    d: '5, jumps to 4',
    hit: (x, y) => {
      const o = one(x, y);
      let a = o[0];
      while (a && o.length < 4) {
        const b = foes()
          .filter(f => !f.hang && !o.includes(f) && Math.hypot(f.x - a.x, f.y - a.y) < 72)
          .sort((p, q) => Math.hypot(p.x - a.x, p.y - a.y) - Math.hypot(q.x - a.x, q.y - a.y))[0];
        if (!b) break;
        o.push((a = b));
      }
      return o;
    },
    dmg: 5,
    p: 'bolt',
    r: 0,
    why: 'The bolt jumps to %.',
    async go(x, y, l) {
      let a = game.hero;
      for (const u of l) {
        for (let i = 0; i < 2; i++) bolt(a.x, a.y - 9, u.x, u.y - 9, 0.35);
        flash.push({ x: u.x, y: u.y - 8, i: 2.6, w: 2 });
        sfx('shock', u.x);
        a = u;
        await wait(0.1);
      }
    },
    then: u => {
      if (u.wet) disable(u, 'stun');
    },
  },
  'ice+wind': {
    n: 'Hail',
    d: '4, slows',
    hit: near44,
    dmg: 4,
    p: 'ice',
    r: 46,
    why: 'The hail batters %.',
    go(x, y) {
      sfx('gust', x);
      for (let i = 0; i < 70; i++)
        game.parts.push({
          x: x + rnd(-50, 20),
          y: y + rnd(-34, 24),
          vx: rnd(50, 130),
          vy: rnd(-10, 20),
          a: 0,
          l: rnd(0.4, 1),
          s: '#e8f8ff',
          z: 1,
        });
    },
    then: u => {
      u.slow = 1;
      u.burning = 0;
    },
  },
  'water+wind': {
    n: 'Big wave',
    d: '2, push, soak',
    hit: line44,
    dmg: 2,
    p: 'tide',
    r: 0,
    why: 'The wave hits %.',
    async go(x, y) {
      const [a, b] = waveDir(x, y);
      sfx('tide', x);
      for (let d = 18; d < 112; d += 20)
        vfx('wave', game.hero.x + a * d, game.hero.y + b * d, 0.6, { dx: a, dy: b });
      for (let q = 30; q < 110; q += 22) spill(game.hero.x + a * q, game.hero.y + b * q, 1, 4, 9);
      await wait(0.2);
    },
    then: async (u, x, y) => {
      soak1(u);
      await push(u, ...waveDir(x, y), 4);
    },
  },
  'bolt+ice': {
    n: 'Cold snap',
    d: '7, stuns one',
    hit: one,
    dmg: 7,
    p: 'bolt',
    r: 18,
    why: '% locks up. Stunned!',
    go(x, y) {
      for (let i = 0; i < 3; i++) bolt(game.hero.x, game.hero.y - 10, x, y - 9, 0.35);
      sfx('shock', x);
    },
    then: u => {
      u.slow = 1;
      disable(u, 'stun');
    },
  },
  'water+water': {
    n: 'Flood',
    d: '2, soak, push',
    hit: near44,
    dmg: 2,
    p: 'water',
    r: 44,
    why: 'The flood knocks % back.',
    go(x, y) {
      spill(x, y, 1, 26, 30);
      douse(x, y, 34, 0);
      sfx('tide', x);
    },
    then: async (u, x, y) => {
      soak1(u);
      await push(u, ...away(u, x, y), 3);
    },
  },
  'ice+ice': {
    n: 'Ice wall',
    d: 'chills, blocks',
    wall: 1,
    hit: near30,
    dmg: 2,
    p: 'ice',
    r: 0,
    why: 'The cold off the wall bites %.',
    async go(x, y) {
      const had = new Set(game.walls);
      await CAST[7](x, y);
      for (const w of game.walls) if (!had.has(w)) w.n = 4;
    },
    then: u => {
      u.slow = 1;
    },
  },
  'bolt+bolt': {
    n: 'Thunder',
    d: '10, stuns',
    hit: one,
    dmg: 10,
    p: 'bolt',
    r: 26,
    why: 'The whole sky lands on %.',
    go: (x, y) => thunder(x, y),
    then: u => disable(u, 'stun'),
  },
  'wind+wind': {
    n: 'Twister',
    d: '2, throws them 5',
    hit: near30,
    dmg: 2,
    p: 'light',
    r: 36,
    why: 'The twister grabs %.',
    go(x, y) {
      sfx('gust', x);
      Blaze.blow(x, y, 700, -300);
      for (let i = 0; i < 90; i++) {
        const a = rnd(0, 6.28);
        const d = rnd(6, 34);
        game.parts.push({
          x: x + Math.cos(a) * d,
          y: y + Math.sin(a) * d * 0.6,
          vx: -Math.sin(a) * 150,
          vy: Math.cos(a) * 90 - 20,
          a: 0,
          l: rnd(0.3, 0.7),
          s: i & 1 ? '#dfeaf4' : '#8fa4b8',
          z: 1,
        });
      }
    },
    then: async (u, x, y) => push(u, ...away(u, x, y), 5),
  },
};
