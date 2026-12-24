// Gear: each piece changes what you can do

import { game } from '../core/game.js';
import { beat, sfx } from '../core/sound.js';
import { me } from '../core/state.js';
import { rnd } from '../core/util.js';
import { disable, hurt, pop, scorch } from '../fight/hurt.js';
import { tc, tf } from '../fight/state.js';
import { DIRS, hotTile, open, stood } from '../fight/units.js';
import { hud } from '../ui/hud.js';
import { flash, nearFire, say, sparks } from '../world/stuff.js';

// ---- Gear: each piece changes what you can do ----
export const GEAR = [
  {
    k: 'coat',
    n: 'Stormcoat',
    t: 'Lightning fills your mana and can’t hurt you. Your own Shock counts too.',
  },
  { k: 'moth', n: 'Moth Cloak', t: 'End your turn in the dark, lantern off, and enemies lose sight of you.' },
  { k: 'staff', n: 'Thief’s Staff', t: 'A strike steals fire, water or ice. Your next strike passes it on.' },
  {
    k: 'coin',
    n: 'Dead Man’s Coin',
    t: 'The first time you’d die, you’re back where your turn began. Once a fight.',
  },
];

export let gear = new Set();
try {
  gear = new Set(JSON.parse(localStorage.getItem('gear') || '[]').filter(k => GEAR.some(g => g.k == k)));
} catch {}
// Loot is switched off while we find out if the fights alone are fun. Set to 1 to bring gear, the pack, the chest and lost gear back.
export const LOOT = 0;
export const has = k => (!LOOT ? false : game.run ? game.run.items.some(i => i.leg == k) : gear.has(k));
export const coinReady = () => game.fight && has('coin') && !me.spent;
export const HELD = { fire: '#ff9a4a', water: '#7cc8ee', ice: '#dff4ff' };
export const inDark = u =>
  !game.lights.some(
    l =>
      l.on &&
      !l.deco &&
      l.k > 0.2 &&
      Math.hypot(l.x - u.x, l.y - u.y) < (l.type == 'fire' || l.big ? 58 : 42),
  ) &&
  !nearFire(u.x, u.y, 26) &&
  !u.burning;
export const markTurn = () => {
  me.back = [me.tx, me.ty, me.hp];
};
export function soakUp(n) {
  me.mana = Math.min(10, me.mana + n);
  pop(me.x, me.y, '+' + n + ' mana', '#9fc0ff', 1);
  sfx('light', me.x);
  sparks(me.x, me.y - 9, 30, 70);
  flash.push({ x: me.x, y: me.y, i: 3, w: 2 });
  say('Your Stormcoat drinks the lightning. ' + n + ' mana.');
}
export function flipCoin() {
  me.spent = 1;
  const [x, y, h] = me.back || [me.tx, me.ty, me.max];
  const o = [
    [x, y],
    ...DIRS.map(([a, b]) => [x + a, y + b]),
    ...DIRS.map(([a, b]) => [x + a * 2, y + b * 2]),
  ].find(([a, b]) => open(a, b) && !hotTile(a, b) && !stood(a, b)) || [x, y];
  const puff = () => {
    for (let i = 0; i < 30; i++)
      game.parts.push({
        x: me.x + rnd(-8, 8),
        y: me.y - 8 + rnd(-10, 10),
        vx: rnd(-14, 14),
        vy: rnd(-24, 4),
        a: 0,
        l: rnd(0.4, 1.2),
        s: i % 3 ? '#d8a83a' : '#fff0b0',
        z: rnd(1, 3),
      });
  };
  if (!me.drop) puff();
  me.hp = Math.max(3, h);
  me.hang = null;
  me.drop = 0;
  me.down = 0;
  me.burning = 0;
  me.booze = 0;
  me.f = 0;
  me.tx = o[0];
  me.ty = o[1];
  me.x = tc(o[0]);
  me.y = tf(o[1]);
  puff();
  flash.push({ x: me.x, y: me.y, i: 4, w: 1 });
  sfx('bell', me.x);
  beat(0.7, me.x, me.y);
  pop(me.x, me.y, 'Not yet', '#ffe08a', 1);
  say('The coin goes cold. You’re back where your turn began.');
  hud();
}
// The staff takes what's on them, or gives what it holds
export function pilfer(f, ice) {
  if (me.held) {
    const h = me.held;
    if (f.hp <= 0) return;
    me.held = '';
    if (h == 'fire') {
      f.wet = 0;
      f.slow = 0;
      scorch(f, 2);
      pop(f.x, f.y - 14, 'Set alight!', '#ffb060');
      sfx('fire', f.x);
      if (f.booze) {
        f.booze = 0;
        hurt(f, 3, 'The booze goes up!');
      } else say('You pass the fire on to ' + f.n + '.');
    } else if (h == 'water') {
      f.wet = 2;
      f.burning = 0;
      pop(f.x, f.y - 14, 'Soaked', '#9adcff');
      sfx('water', f.x);
      say('You pass the water on. Now shock or freeze ' + f.n + '.');
    } else if (f.wet) {
      f.wet = 0;
      const ok = disable(f, 'frozen');
      pop(f.x, f.y - 14, ok ? 'Frozen!' : 'Braced', '#dff4ff');
      sfx('frost', f.x);
      if (ok) say('The stolen ice locks ' + f.n + ' solid.');
    } else {
      f.slow = 1;
      pop(f.x, f.y - 14, 'Chilled', '#dff4ff');
      sfx('frost', f.x);
      say('The stolen ice slows ' + f.n + '.');
    }
    return;
  }
  const h = ice ? 'ice' : f.burning ? 'fire' : f.wet ? 'water' : '';
  if (!h) return;
  me.held = h;
  f.burning = h == 'fire' ? 0 : f.burning;
  if (h == 'water') f.wet = 0;
  const c = HELD[h];
  for (let i = 0; i < 16; i++)
    game.parts.push({
      x: f.x + rnd(-6, 6),
      y: f.y - rnd(2, 18),
      vx: (me.x - f.x) * 2 + rnd(-6, 6),
      vy: (me.y - f.y) * 2 - 8,
      a: 0,
      l: 0.45,
      s: c,
      z: 2,
    });
  pop(me.x, me.y - 6, 'Stole ' + h, c);
  say('Your staff drinks the ' + h + '. Your next strike passes it on.');
}
