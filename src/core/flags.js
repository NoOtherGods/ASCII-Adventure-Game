// Switches for looks and features. TRIAL is 1 only in the demo

// What's switched on. Each look can be turned off alone, to compare. motion: 0 off, 1 cartoony, 2 heavy, 3 heavy with ragdolls
// Features still on trial are only switched on in the demo build. Once the user signs one off, give it TRIAL's place a plain 1.
const TRIAL = 0; /*TRIAL*/
export const SHOW = {
  bodies: 1,
  motion: 3,
  cloth: 1,
  round: 1,
  fill: 1,
  fire: 1,
  smoke: 1,
  bend: 1,
  shim: 1,
  carry: 1,
  char: 1,
  crack: 1,
  gore: 1,
  wreck: 1,
  alive: 1,
  ends: 1,
  enter: 1,
  weight: 1,
};
try {
  Object.assign(SHOW, JSON.parse(localStorage.getItem('show2') || '{}'));
} catch {}
