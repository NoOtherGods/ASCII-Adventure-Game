// Everyone you can play. Each one says how they look, what their buttons do, and what those do

import { game } from '../core/game.js';

// ---- Classes. Anyone on your side has a `cls`; each class says how it looks, what its buttons do and what a tap means. ----
// Move ids from 30 up belong to them.
// Each character adds themselves from their own file. Besides their numbers and words they can have:
//   init(u)     a fight starts       turn(u)    their turn starts
//   hud(no)     their buttons        arm(i)     button i was pressed
//   lets(u)     they were hit, thrown or knocked down, so whatever they were holding gets away
export const CLS = {};
export const mag = u => !!u && u.cls == 'mage' && !game.newE;
export const wiz = () => game.team.find(mag);
export const rk = () => game.team.find(u => u.cls == 'rook');
export const CL = (u = game.hero) => (u && CLS[u.cls]) || CLS.mage;
