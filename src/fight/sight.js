// Who can see and shoot whom

import { W } from '../art/paint.js';
import { game } from '../core/game.js';
import { me } from '../core/state.js';
import { clamp } from '../core/util.js';
import { all, foes, gap } from './units.js';
import { FOOT, isUp } from '../rooms/tilemap.js';
import { inDark } from '../run/gear.js';

export const HR = 104;

// The first person an arrow would meet on its way
export const inPath = (a, b) => {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const L = Math.hypot(dx, dy) || 1;
  return (
    all()
      .filter(u => u != a && !u.hang)
      .map(u => [
        ((u.x - a.x) * dx + (u.y - a.y) * dy) / L,
        Math.abs((u.x - a.x) * dy - (u.y - a.y) * dx) / L,
        u,
      ])
      .filter(([t, d, u]) => t > 6 && t <= L + 2 && (u == b || d < 6))
      .sort((p, q) => p[0] - q[0])
      .map(q => q[2])[0] || b
  );
};
export const shows = u =>
  (u == me && game.lamp) ||
  !inDark(u) ||
  foes().some(f => f.kind == 'lamp' && Math.hypot(f.x - u.x, f.y - u.y) < 60);
export const canAim = (a, u) => {
  const d = Math.hypot(a.x - u.x, a.y - u.y);
  return d > 20 && d < 205 && los(a, u) && !fogged(a, u) && (d < 50 || a.mad || shows(u));
};

export const fogged = (a, b) =>
  game.fogs.some(f => {
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const t = clamp(((f.x - a.x) * dx + (f.y - a.y) * dy) / (dx * dx + dy * dy || 1), 0, 1);
    return Math.hypot(a.x + dx * t - f.x, a.y + dy * t - f.y) < f.r - 7;
  });
export const unseen = () =>
  game.foe && game.foe.mad
    ? false
    : game.foe && game.foe.kind == 'hound' && gap(game.foe, game.hero.tx, game.hero.ty) <= 7
      ? false
      : game.hero.hidden || fogged(game.foe, game.hero);
export const los = (a, b) => {
  if ((game.room.high && a.y < FOOT != b.y < FOOT) || (game.room.high && isUp(a) != isUp(b))) return true;
  const n = Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / 3);
  for (let i = 1; i < n; i++) {
    const x = (a.x + ((b.x - a.x) * i) / n) | 0;
    const y = (a.y + ((b.y - a.y) * i) / n) | 0;
    if (game.occ[y * W + x] > 15) return false;
  }
  return true;
};
