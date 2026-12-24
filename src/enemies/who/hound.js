// Hounds: fast, and they can smell you

import { game } from '../../core/game.js';
import { sfx } from '../../core/sound.js';
import { me } from '../../core/state.js';
import { KIND } from '../kinds.js';
import { wait } from '../../fight/clock.js';
import { unseen } from '../../fight/sight.js';
import { reveal } from '../../fight/turn.js';
import { say } from '../../world/stuff.js';

KIND.hound = {
  n: 'the hound',
  tag: 'Hound',
  pl: 'Hounds',
  hp: 4,
  row: 55,
  one: 1,
  step: 6,
  weak: 1,
  dmg: 2,
  tip: 'Hounds are fast and can smell you when you’re hidden.',
  cost: 2, // out of what a room can spend
  async before() {
    if (game.hero.hidden && !unseen()) {
      reveal();
      sfx('imp', game.foe.x);
      say('The hound sniffs ' + (game.hero == me ? 'you' : game.hero.n) + ' out.');
      await wait(0.4);
    }
  },
};
