// What the fight is doing right now

// The fight
// Turn-based on 16px tiles, any number a side. `hero` is whoever on your side is acting or being targeted; `foe` is the enemy in focus.
const TS = 16;
const TW = 30;
const tc = t => t * TS + 8;
const tf = t => t * TS + 11;
