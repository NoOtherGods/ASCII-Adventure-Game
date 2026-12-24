// Every kind of enemy

import { PAL, spray } from '../art/effects.js';
import { sfx } from '../core/sound.js';
import { pop } from '../fight/hurt.js';
import { say } from '../world/stuff.js';

export const dm = u => (KIND[u.kind].dmg || 2) + (u.vet || 0);
// Each enemy adds itself from its file in enemies/who/. Besides its numbers it can have:
//   think(w)       its own ideas each turn. Give true if it never does anything else
//   alsoThink(w)   ideas for when the usual ones are already on the table
//   lastly(w)      one more idea, after looking at everybody
//   before()       something it does first, whatever it chose
//   keepsAway      fights from a distance
export const KIND = {};
export const isBlade = u => u.kind == 'bandit' || u.kind == 'captain';
export const unaware = f => !!(f.plan && f.plan.k == 'idle');
// A raised shield covers the side it faces, until something knocks it aside
export const blocked = (f, x, y) => {
  if (f.kind != 'shield' || f.open || f.frozen || f.stun || f.blind || f.hang || unaware(f)) return false;
  let q = Math.atan2(y - f.y, x - f.x) - ((f.fa || 0) * Math.PI) / 4;
  q = Math.atan2(Math.sin(q), Math.cos(q));
  return Math.abs(q) < 1.2;
};
export const clang = f => {
  sfx('clang', f.x);
  pop(f.x, f.y - 10, 'Blocked', '#d8e4f4');
  spray(f.x + Math.cos((f.fa || 0) * 0.785) * 8, f.y - 9, 12, 60, PAL.light, { gv: 120 });
  say('The shield stops it. Get behind them, or shove them first.');
};
