// Seeing what an enemy is planning: tap them, or hold a finger on them if a tap would hit

import { game } from '../core/game.js';
import { cv } from '../core/gpu.js';
import { around } from '../core/hooks.js';
import { drag, toMap } from '../core/input.js';
import { keep1, read1 } from '../core/keep.js';
import { foes } from '../fight/units.js';
import { tagged, tapped } from './targets.js';
import { say } from '../world/stuff.js';

const HOLD = 380;
let timer = 0;
const stop1 = () => clearTimeout(timer);
cv.addEventListener('pointerdown', e => {
  stop1();
  if (!game.fight || game.lock || game.over || game.intro || game.aiming || !drag) return;
  const mine = drag;
  const p = { clientX: e.clientX, clientY: e.clientY };
  timer = setTimeout(() => {
    if (drag != mine || drag.m || game.lock || game.over || !game.cam) return;
    const u = tagged(p.clientX, p.clientY) || tapped(foes(), ...toMap(p));
    if (!u || !u.bad) return;
    game.peek = u;
    drag.held = 1; // letting go doesn't count as a tap
    keep1('peeked', 1);
  }, HOLD);
});
for (const n of ['pointerup', 'pointercancel']) addEventListener(n, stop1);
cv.addEventListener('contextmenu', e => {
  if (game.fight) e.preventDefault();
});
// Say it once, at the start of somebody's second turn ever
around('refresh', next => () => {
  next();
  if (game.round != 2 || game.over || game.eyesOnly || read1('peeked')) return;
  keep1('peeked', 1);
  say('Tap an enemy to see what they’re planning. If they’re right beside you, hold.');
});
