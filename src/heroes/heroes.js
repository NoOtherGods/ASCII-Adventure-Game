// Everyone you can play. Each one says how they look, what their buttons do, and what those do

import { game } from '../core/game.js';

// ---- Classes. Anyone on your side has a `cls`; each class says how it looks, what its buttons do and what a tap means. ----
// Files in classes/ add to this. Move ids from 30 up belong to them.
export const CLS = {
  mage: {
    pow: 1.3,
    n: 'Ember',
    role: 'Drifter',
    hp: 8,
    row: 0,
    c: '#ff9a4a',
    tool: 'the staff',
    big: 'Fire, water and lightning, plus whatever the room has to give.',
    how: '<p><b>The room</b> Every room lends two more spells. After a fight, one of them can come along to the next.</p><p><b>Fire</b> 5 damage to whoever it hits dead on, and it sends them flying. 3 to every enemy around them.</p><p><b>Combos</b> Soak someone, then shock or freeze them. Burn what’s soaked in booze.</p><p><b>Sources</b> Once a turn, a spell is free if you’re right by what it’s made of: fire by a fire, water by a puddle. Otherwise it still costs less.</p><p><b>Friends</b> Tap a friend with a spell to help them instead.</p>',
  },
  rook: {
    pow: 1.13,
    n: 'Rook',
    role: 'Chainwarden',
    hp: 10,
    row: 12,
    c: '#aeb8c4',
    tool: 'the chain',
    big: 'Decides where everyone stands.',
    how: '<p><b>Hook</b> grabs someone and keeps hold. They can’t hit Rook while he has them, but strong ones break loose after a turn or two. Walk, and they get dragged along.</p><p><b>Friends</b> Hook one to reel them in. The next hit meant for them misses.</p><p><b>Throw</b> spins them round, hits everyone close, then lets go whichever way you aim.</p><p><b>Chain</b> ties someone to a wall for 3 turns, or to another enemy. Anyone else who runs across the chain trips and loses their attack.</p><p><b>Yank</b> flies to a wall or an enemy. Do it while holding someone and they smash into everyone on the way.</p>',
  },
  thief: {
    pow: 0.9,
    n: 'Wren',
    role: 'Thief',
    hp: 8,
    row: 57,
    c: '#ff78b2',
    tool: 'the knife',
    big: 'Takes the move an enemy was about to do.',
    init: u => {
      u.loot = null;
      u.pops = 3;
    },
  },
};
export const mag = u => !!u && u.cls == 'mage' && !game.newE;
export const wiz = () => game.team.find(mag);
export const rk = () => game.team.find(u => u.cls == 'rook');
export const CL = (u = game.hero) => (u && CLS[u.cls]) || CLS.mage;
