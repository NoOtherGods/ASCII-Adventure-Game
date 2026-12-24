// What the fight is doing right now

import { W } from '../art/paint.js';

// The fight
// Turn-based on 16px tiles, any number a side. `hero` is whoever on your side is acting or being targeted; `foe` is the enemy in focus.
export const TS = 16;
export const TW = W / TS;
export const tc = t => t * TS + 8;
export const tf = t => t * TS + 11;
