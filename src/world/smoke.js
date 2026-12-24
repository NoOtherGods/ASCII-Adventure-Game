// Smoke as a rule: it hangs where a fire burned out, and makes shots miss

import { Blaze } from '../art/blaze.js';
import { vfx } from '../art/effects.js';
import { SHOW } from '../core/flags.js';
import { game } from '../core/game.js';
import { sfx } from '../core/sound.js';
import { rnd } from '../core/util.js';
import { anim } from '../fight/clock.js';
import { pop } from '../fight/hurt.js';
import { TS, TW } from '../fight/state.js';
import { solidAt } from '../heroes/archer.js';
import { FW, burn } from './stuff.js';

// Smoke as a rule: it hangs where a fire burned out and just above one still burning. Arrows through it may miss
export let smk = new Uint8Array(TW * 20);
export let hotT = new Uint8Array(TW * 20);
let smkT = 0;
export function smokeReset() {
  smk.fill(0);
  hotT.fill(0);
  smkT = 0;
  Blaze.wipe();
}
export function smokeStep(dt) {
  hotT.fill(0);
  for (let i = 0; i < burn.length; i++)
    if (burn[i] > 0) {
      const k = ((i / FW) >> 1) * TW + ((i % FW) >> 1);
      if (k < hotT.length) hotT[k]++;
    }
  for (let k = 0; k < hotT.length; k++) {
    if (hotT[k] < 2) {
      hotT[k] = 0;
      continue;
    }
    smk[k] = 2;
    if (k >= TW && ((k / TW) | 0) > 4) smk[k - TW] = 2;
  }
  if (!game.fight && (smkT += dt) > 2.5) {
    smkT = 0;
    smokeAge();
  }
}
export const smokeAge = () => {
  for (let k = 0; k < smk.length; k++) if (smk[k] && !hotT[k]) smk[k]--;
};
const smoky = (x, y) => {
  const k = ((y / TS) | 0) * TW + ((x / TS) | 0);
  return !!SHOW.smoke && smk[k] > 0 && !hotT[k];
};
// One square of smoke is a 1 in 4 miss, two is half, three or more is 3 in 4. Your own square doesn't count.
export const missOver = (a, pts) => {
  const s = new Set();
  for (const [x, y] of pts) {
    const k = ((y / TS) | 0) * TW + ((x / TS) | 0);
    if (k != ((a.y / TS) | 0) * TW + ((a.x / TS) | 0) && smoky(x, y)) s.add(k);
  }
  return Math.min(3, s.size) * 0.25;
};
export const missOdds = (a, b) => {
  if (!SHOW.smoke) return 0;
  const n = Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / 4) || 1;
  const p = [];
  for (let i = 1; i <= n; i++) p.push([a.x + ((b.x - a.x) * i) / n, a.y + ((b.y - a.y) * i) / n]);
  return missOver(a, p);
};
// An arrow that loses its way: past them, and into whatever's behind
export async function strayArrow(a, b) {
  const A = Math.atan2(b.y - a.y, b.x - a.x) + (Math.random() < 0.5 ? -1 : 1) * rnd(0.13, 0.22);
  const c = Math.cos(A);
  const s = Math.sin(A);
  let x = a.x;
  let y = a.y;
  const far = Math.hypot(b.x - a.x, b.y - a.y) + 70;
  for (let i = 0; i < far; i += 3) {
    if (solidAt(x + c * 3, y + s * 3)) break;
    x += c * 3;
    y += s * 3;
  }
  const q = vfx('arrow', a.x, a.y - 9, 9, { dir: A });
  sfx('whoosh', a.x);
  await anim(Math.max(0.12, Math.hypot(x - a.x, y - a.y) / 480), k => {
    q.x = a.x + (x - a.x) * k;
    q.y = a.y - 9 + (y - a.y) * k;
  });
  q.l = 0.25;
  sfx('hit', x);
  pop(b.x, b.y - 8, 'Missed!', '#d8d4e0');
}
export const inSmoke = (x, y) => (smoky(x, y) ? '#b8b4c4' : null);
