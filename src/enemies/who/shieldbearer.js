// The shieldbearer: nothing gets through from the front. Steps in front of archers and summoners

import { game } from '../../core/game.js';
import { advance } from '../act.js';
import { KIND } from '../kinds.js';
import { foeMove } from '../moves.js';
import { coverSpot, wardOf, wise } from '../squads.js';
import { trace, walkTo } from '../../fight/move.js';
import { look } from '../../fight/units.js';
import { say } from '../../world/stuff.js';

KIND.shield = {
  n: 'the shieldbearer',
  tag: 'Shieldbearer',
  hp: 9,
  row: 31,
  step: 3,
  dmg: 2,
  tip: 'Their shield stops hits from the front. Get behind them, or shove them to open their guard.',
  cost: 3, // out of what a room can spend
  swing: 'Bash',
  swings: ' bashes ',
  alsoThink({ E, add, st }) {
    if (!game.foe.mad && !st.length && wise()) {
      const w = wardOf(E, game.hero);
      if (w) add('screen', 'Covering ' + w.n, 1.1, { ward: w });
    }
  },
};

foeMove('screen', async (p, { F, N, m }) => {
  const w = p.ward;
  const q = w && w.hp > 0 && coverSpot(game.foe, w, game.hero, m);
  if (!q) return advance([game.hero.tx, game.hero.ty]);
  say(N + ' steps in front of ' + w.n + '.');
  await walkTo(game.foe, trace(m, q.k));
  look(F, game.hero.x - F.x, game.hero.y - F.y);
  return;
});
