// Rook, before he's himself again

import { game } from '../../core/game.js';
import { sfx } from '../../core/sound.js';
import { advance } from '../act.js';
import { KIND } from '../kinds.js';
import { foeMove } from '../moves.js';
import { tgn } from '../plan.js';
import { anim, wait } from '../../fight/clock.js';
import { hurt } from '../../fight/hurt.js';
import { HR, los } from '../../fight/sight.js';
import { gap, look } from '../../fight/units.js';
import { T2 } from '../../fight/words.js';
import { drag1 } from '../../run/loot.js';

KIND.lost = {
  n: 'Rook',
  tag: 'Rook',
  hp: 22,
  row: 12,
  step: 4,
  dmg: 3,
  think({ add, t, d }) {
    if (d < HR && gap(game.foe, game.hero.tx, game.hero.ty) > 1 && los(game.foe, game.hero))
      add('grab', 'Hook ' + t + ' in, 1', 2.6, { dmg: 1 });
  },
};

foeMove('grab', async (_p, { F }) => {
  const h = game.hero;
  if (Math.hypot(F.x - h.x, F.y - h.y) >= HR || !los(F, h))
    return advance([h.tx, h.ty], 'Rook’s hook can’t reach ' + tgn() + '.');
  look(F, h.x - F.x, h.y - F.y);
  sfx('chain', F.x);
  const a = { x: F.x, y: F.y };
  game.chainFx = { a: F, b: a };
  await anim(0.18, k => {
    a.x = F.x + (h.x - F.x) * k;
    a.y = F.y + (h.y - F.y) * k;
  });
  game.chainFx = { a: F, b: h };
  hurt(h, 1, T2(h, 'Rook hooks you and hauls you in.', 'Rook hooks % and hauls them in.'));
  if (!game.over && h.hp > 0 && !h.hang) await drag1(h, F);
  game.chainFx = null;
  await wait(0.2);
  return;
});
