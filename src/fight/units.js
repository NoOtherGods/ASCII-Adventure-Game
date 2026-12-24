// Who's there and where they stand

import { W } from '../art/paint.js';
import { game } from '../core/game.js';
import { me } from '../core/state.js';
import { KIND } from '../enemies/kinds.js';
import { TS, tc, tf } from './state.js';
import { free } from '../rooms/load.js';
import { burn, ci } from '../world/stuff.js';
import { FACE } from '../world/walk.js';

export const dist = l => Math.hypot((l.bx ?? l.x) - who().x, (l.by ?? l.y) - who().y);

export const who = () => (game.fight && game.hero) || me;
export const seenAt = () => {
  const u = who();
  return u.x > 0 ? [u.x, u.y - 9] : game.fc || [me.x, me.y - 9];
};
export const all = () => [...game.team, ...game.bones, ...game.mob].filter(u => u.hp > 0);
export const foes = () => game.mob.filter(u => u.hp > 0);
export const pals = () => game.team.filter(u => u.hp > 0);
export const prey = () => [...pals(), ...game.bones.filter(u => u.hp > 0)];

export const DIRS = [
  [1, 0],
  [1, 1],
  [0, 1],
  [-1, 1],
  [-1, 0],
  [-1, -1],
  [0, -1],
  [1, -1],
];
export const at = (u, x, y) => u && u.tx == x && u.ty == y;
// On a big map a fight stays around where it broke out
const inArena = (x, y) =>
  !game.arena || (x >= game.arena[0] && y >= game.arena[1] && x <= game.arena[2] && y <= game.arena[3]);
export const open = (x, y) =>
  inArena(x, y) && x >= 0 && y >= 0 && x < game.RW / TS && y < game.RH / TS && free(tc(x), tf(y));
export const stood = (x, y) =>
  [...game.team, ...game.bones, ...game.mob].find(u => at(u, x, y) && (u.hp > 0 || u.down));
export const walk = (x, y) => open(x, y) && !stood(x, y);
export const hotTile = (x, y) => {
  if (game.room.lava && game.nrm && game.col[(tf(y) * W + tc(x)) * 4 + 3] == 121) return true;
  for (const [u, v] of [
    [2, 2],
    [10, 2],
    [2, 10],
    [10, 10],
  ]) {
    const i = ci(x * TS + u, y * TS + v);
    if (i >= 0 && burn[i] > 0) return true;
  }
  return game.lights.some(
    l => l.on && l.type == 'fire' && !l.kick && Math.hypot(l.x - tc(x), l.y - tf(y)) < 16,
  );
};

export const gap = (a, x, y) => Math.max(Math.abs(a.tx - x), Math.abs(a.ty - y));
export const near = (u, x, y, q) => u && u.hp > 0 && Math.hypot(u.x - x, u.y - y) < q;
export const close = (l, u) =>
  l.sort((a, b) => Math.hypot(a.x - u.x, a.y - u.y) - Math.hypot(b.x - u.x, b.y - u.y))[0];
export const look = (u, x, y) => {
  if (!x && !y) return;
  const a = (Math.round(Math.atan2(y, x) / (Math.PI / 4)) + 8) % 8;
  if (u == me) game.sec = a;
  u.fa = a;
  const was = u.flip;
  [u.d, u.flip] = FACE[a];
  if (u.kind == 'hound' || u.kind == 'leech') u.flip = Math.abs(x) < 0.01 ? was : x < 0 ? 1 : 0;
};

export const unitAt = (x, y, not) => all().find(v => v != not && !v.hang && at(v, x, y));
// Knock someone along. Ice keeps them sliding, and what they hit decides how much it hurts.
// A shove goes one of eight ways. A throw (A) goes at any angle, stepping tile to tile along it.
export const along = (A, i) => {
  const c = Math.cos(A);
  const s = Math.sin(A);
  const m = Math.max(Math.abs(c), Math.abs(s));
  const q = (v, k) => Math.round((v / m) * k);
  return [q(c, i + 1) - q(c, i), q(s, i + 1) - q(s, i)];
};

export const unit = (k, x, y) => ({
  kind: k,
  bad: 1,
  n: KIND[k].n,
  weak: KIND[k].weak || 0,
  tx: x,
  ty: y,
  x: tc(x),
  y: tf(y),
  hp: KIND[k].hp,
  max: KIND[k].hp,
  bottles: KIND[k].bottles || 0,
  drop: 0,
  hang: null,
  grabbed: 0,
  burning: 0,
  wet: 0,
  booze: 0,
  blind: 0,
  wary: 0,
  stun: 0,
  frozen: 0,
  slow: 0,
  seenIt: 0,
  f: 0,
  d: 0,
  flip: 0,
  last: '',
});
