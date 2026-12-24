// Leeches: they drink mana

import { game } from '../../core/game.js';
import { me } from '../../core/state.js';
import { KIND } from '../kinds.js';
import { mag } from '../../heroes/heroes.js';

KIND.leech = {
  n: 'the leech',
  tag: 'Leech',
  pl: 'Leeches',
  hp: 3,
  row: 56,
  one: 1,
  step: 4,
  weak: 1,
  dmg: 1,
  tip: 'Leeches drink your mana. Kill one and you get it back.',
  cost: 2, // out of what a room can spend
  think({ add, st, d }) {
    if (mag(game.hero) && game.hero.mana > 0) {
      if (st.length) add('drain', 'Drink ' + Math.min(3, game.hero.mana) + ' mana', 2.6);
      add('advance', 'After ' + (game.hero == me ? 'your' : game.hero.n + '’s') + ' mana', 0.9 - d / 400);
      return true;
    }
  },
};
