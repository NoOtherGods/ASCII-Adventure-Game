// The lamplighter: relights fires and finds people hiding

import { game } from '../../core/game.js';
import { sfx } from '../../core/sound.js';
import { KIND } from '../kinds.js';
import { PASS, foeMove } from '../moves.js';
import { stride } from '../plan.js';
import { wait } from '../../fight/clock.js';
import { flood, trace, walkTo } from '../../fight/move.js';
import { TW, tc, tf } from '../../fight/state.js';
import { look } from '../../fight/units.js';
import { say, sparks } from '../../world/stuff.js';
import { flamey } from '../../world/walk.js';

KIND.lamp = {
  n: 'the lamplighter',
  tag: 'Lamplighter',
  hp: 7,
  row: 43,
  step: 4,
  dmg: 2,
  tip: 'The lamplighter relights fires and finds people hiding. Their lantern bursts when they die.',
  cost: 2, // out of what a room can spend
  swing: 'Hit',
  swings: ' hits ',
  think({ E, add, m }) {
    if (!game.foe.mad)
      for (const l of game.lights)
        if (
          !l.on &&
          flamey(l) &&
          !l.kicked &&
          !l.fall &&
          !E.lit1 &&
          [...m.keys()].some(k => Math.hypot(tc(k % TW) - l.x, tf((k / TW) | 0) - l.y) < 30)
        ) {
          add(
            'relight',
            'Relighting the ' + (l.kick ? 'brazier' : l.type == 'swing' ? 'lantern' : 'fire'),
            2.7,
            { l },
          );
          break;
        }
  },
};

foeMove(
  'relight',
  async (p, { N }) => {
    if (!game.lights.includes(p.l) || p.l.on) return PASS;
    const m = flood(game.foe, stride() + 2);
    let b = null;
    for (const [k, v] of m)
      if (Math.hypot(tc(k % TW) - p.l.x, tf((k / TW) | 0) - p.l.y) < 30 && (!b || v.d < b.d))
        b = { k, d: v.d };
    if (b) {
      if (!(await walkTo(game.foe, trace(m, b.k)))) return;
      look(game.foe, p.l.x - game.foe.x, p.l.y - game.foe.y);
      p.l.on = true;
      game.foe.lit1 = 1;
      sfx('fire', p.l.x);
      sparks(p.l.x, p.l.y - p.l.z, 18, 40);
      say(N + ' lights it again.');
      await wait(0.4);
      return;
    }

    return PASS;
  },
  { blind: true },
);
