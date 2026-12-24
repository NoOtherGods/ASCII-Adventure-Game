// The look around at the start of a fight

import { game } from '../core/game.js';
import { cv } from '../core/gpu.js';
import { calm } from '../core/state.js';
import { clamp, ease } from '../core/util.js';
import { Enter } from '../enemies/entrance.js';
import { foes, seenAt } from '../fight/units.js';

export const sweepIn = quick => {
  const a = seenAt();
  const f = foes();
  if (calm < 1 || !f.length) return;
  const mid = [0, 1].map(i => f.reduce((n, u) => n + (i ? u.y - 9 : u.x), 0) / f.length);
  game.intro = {
    t: 0,
    v: quick ? 2 : 1,
    a: [
      a[0] < game.RW / 2 ? game.RW * 0.86 : game.RW * 0.14,
      a[1] < game.RH / 2 ? game.RH * 0.8 : game.RH * 0.26,
    ],
    b: mid,
  };
};

export function sweepAt(dt) {
  const q = game.intro;
  q.t += dt * q.v;
  if (q.boss) return Enter.cam(q);
  const go = (a, b, k) => [0, 1].map(i => a[i] + (b[i] - a[i]) * ease(clamp(k, 0, 1)));
  if (q.t > 4.1) {
    game.intro = null;
    return seenAt();
  }
  return q.t < 1.9 ? go(q.a, q.b, (q.t - 0.25) / 1.65) : go(q.b, seenAt(), (q.t - 2.5) / 1.6);
}
for (const e of ['pointerdown', 'keydown'])
  addEventListener(
    e,
    ev => {
      if (game.intro) {
        game.intro = null;
        game.pan = null;
        if (ev.target == cv) ev.stopPropagation();
      }
    },
    true,
  );
