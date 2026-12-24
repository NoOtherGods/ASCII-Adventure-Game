// Every kind of enemy

import { PAL, spray } from '../art/effects.js';
import { sfx } from '../core/sound.js';
import { pop } from '../fight/hurt.js';
import { say } from '../world/stuff.js';

export const dm = u => (KIND[u.kind].dmg || 2) + (u.vet || 0);
export const KIND = {
  bandit: { n: 'the bandit', tag: 'Bandit', hp: 16, row: 6, step: 4, bottles: 1, dmg: 3 },
  caller: { n: 'the summoner', tag: 'Summoner', hp: 8, row: 18, step: 3 },
  imp: { n: 'the imp', tag: 'Imp', pl: 'Imps', hp: 2, row: 24, one: 1, step: 5, weak: 1, dmg: 1 },
  captain: {
    n: 'the captain',
    tag: 'Captain',
    hp: 22,
    row: 49,
    step: 4,
    bottles: 1,
    dmg: 4,
    tip: 'The captain hits for 4 and takes a lot of killing. Use the room.',
  },
  shield: {
    n: 'the shieldbearer',
    tag: 'Shieldbearer',
    hp: 9,
    row: 31,
    step: 3,
    dmg: 2,
    tip: 'Their shield stops hits from the front. Get behind them, or shove them to open their guard.',
  },
  archer: {
    n: 'the archer',
    tag: 'Archer',
    hp: 7,
    row: 37,
    step: 3,
    dmg: 3,
    tip: 'Archers need to see you. Break the line, or stand in the dark with your lantern off.',
  },
  lamp: {
    n: 'the lamplighter',
    tag: 'Lamplighter',
    hp: 7,
    row: 43,
    step: 4,
    dmg: 2,
    tip: 'The lamplighter relights fires and finds people hiding. Their lantern bursts when they die.',
  },
  hound: {
    n: 'the hound',
    tag: 'Hound',
    pl: 'Hounds',
    hp: 4,
    row: 55,
    one: 1,
    step: 6,
    weak: 1,
    dmg: 2,
    tip: 'Hounds are fast and can smell you when you’re hidden.',
  },
  lost: { n: 'Rook', tag: 'Rook', hp: 22, row: 12, step: 4, dmg: 3 },
  leech: {
    n: 'the leech',
    tag: 'Leech',
    pl: 'Leeches',
    hp: 3,
    row: 56,
    one: 1,
    step: 4,
    weak: 1,
    dmg: 1,
    tip: 'Leeches drink your mana. Kill one and you get it back.',
  },
  runt: { n: 'the runt', tag: 'Runt', pl: 'Runts', hp: 3, row: 81, one: 1, step: 4, weak: 1, dmg: 1 },
  boss: {
    n: 'the ringleader',
    tag: 'Ringleader',
    hp: 26,
    row: 82,
    step: 3,
    dmg: 4,
    tip: 'The ringleader hides behind the runts. Any runt right beside them takes the hit instead.',
  },
};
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
