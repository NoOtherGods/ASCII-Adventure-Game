// The archer: needs to see you, and keeps their distance

import { vfx } from '../../art/effects.js';
import { game } from '../../core/game.js';
import { sfx } from '../../core/sound.js';
import { me } from '../../core/state.js';
import { KIND, blocked, clang, dm } from '../kinds.js';
import { PASS, foeMove } from '../moves.js';
import { anim, wait } from '../../fight/clock.js';
import { doorRay } from '../../fight/doors.js';
import { hurt } from '../../fight/hurt.js';
import { canAim, inPath, los, shows } from '../../fight/sight.js';
import { tc, tf } from '../../fight/state.js';
import { gap, look } from '../../fight/units.js';
import { T2, cap1 } from '../../fight/words.js';
import { guardOf, shieldHit } from '../../heroes/warrior.js';
import { missOdds, strayArrow } from '../../world/smoke.js';
import { flash, say } from '../../world/stuff.js';

KIND.archer = {
  n: 'the archer',
  tag: 'Archer',
  hp: 7,
  row: 37,
  step: 3,
  dmg: 3,
  tip: 'Archers need to see you. Break the line, or stand in the dark with your lantern off.',
  cost: 3, // out of what a room can spend
  shoots: 1,
  keepsAway: { far: 195, aims: 1 },
  think({ add, t, d }) {
    if (canAim(game.foe, game.hero) && !inPath(game.foe, game.hero).bad && !doorRay(game.foe, game.hero))
      add('shoot', 'Shoot ' + t + ', ' + dm(game.foe), 2.5 * (1 - missOdds(game.foe, game.hero) * 0.6), {
        dmg: dm(game.foe),
      });
    if (!game.foe.mad && gap(game.foe, game.hero.tx, game.hero.ty) <= 2) add('flee', 'Backing away', 2.2);
    add(
      'advance',
      los(game.foe, game.hero) && !shows(game.hero) ? 'Can’t see ' + t : 'Looking for a shot',
      0.3 - d / 900,
    );
    return true;
  },
};

foeMove(
  'shoot',
  async (p, { F, N }) => {
    if (p.spot ? !los(game.foe, game.hero) : !canAim(game.foe, game.hero)) {
      say(
        N +
          (los(game.foe, game.hero)
            ? ' can’t see ' + (game.hero == me ? 'you' : game.hero.n) + ' in the dark.'
            : ' loses the shot.'),
      );
      await wait(0.35);
    } else {
      let u = inPath(game.foe, game.hero);
      let a = game.foe.x;
      let b = game.foe.y - 10;
      let X = u.x;
      let Y = u.y - 9;
      const R = doorRay(game.foe, u);
      if (R) {
        X = tc(R.d.tx);
        Y = tf(R.d.ty) - 7;
      }
      look(game.foe, X - a, Y - b);
      await wait(0.18);
      if (!R && Math.random() < missOdds(game.foe, u)) {
        say('The smoke spoils the shot. It misses ' + (u == me ? 'you' : u.n) + '.');
        await strayArrow(game.foe, u);
        await wait(0.3);
        return;
      }
      sfx('whoosh', a);
      const q = vfx('arrow', a, b, 9, { dir: Math.atan2(Y - b, X - a) });
      if (R) {
        await anim(Math.max(0.08, Math.hypot(X - a, Y - b) / 480), k => {
          q.x = a + (X - a) * k;
          q.y = b + (Y - b) * k;
        });
        sfx('light', X);
        flash.push({ x: X, y: Y, i: 2, w: 1 });
        u = R.v;
        a = tc(R.o.tx);
        b = tf(R.o.ty) - 7;
        X = R.x;
        Y = R.y - 7;
        q.x = a;
        q.y = b;
        q.dir = Math.atan2(Y - b, X - a);
      }
      await anim(Math.max(0.1, Math.hypot(X - a, Y - b) / 480), k => {
        q.x = a + (X - a) * k;
        q.y = b + (Y - b) * k;
      });
      q.l = 0;
      if (R) {
        if (!u) say('The arrow goes in one door and out the other, into nothing.');
        else if (!u.bad && guardOf(u, a, b + 7)) shieldHit(guardOf(u, a, b + 7), u, dm(F));
        else
          hurt(
            u,
            dm(F) + 2,
            u.bad
              ? cap1(u.n) + ' gets the arrow instead!'
              : 'The arrow comes out of the door at ' + (u == me ? 'you' : u.n) + '.',
          );
        await wait(0.3);
        return;
      }
      if (u == game.hero && game.hero.ready) {
        game.hero.ready = 0;
        game.foe.seenIt = 2;
        flash.push({ x: X, y: Y, i: 2, w: 1 });
        const z = vfx('arrow', X, Y, 9, { dir: Math.atan2(b - Y, a - X) });
        await anim(0.2, k => {
          z.x = X + (a - X) * k;
          z.y = Y + (b - Y) * k;
        });
        z.l = 0;
        hurt(
          game.foe,
          3,
          T2(game.hero, 'You knock the arrow straight back.', '% knocks the arrow straight back.'),
        );
      } else if (blocked(u, F.x, F.y)) clang(u);
      else
        hurt(
          u,
          dm(F),
          u == me
            ? 'An arrow hits you.'
            : u.bad
              ? cap1(u.n) + ' walked into the arrow!'
              : 'An arrow hits ' + u.n + '.',
        );
      await wait(0.3);
      return;
    }

    return PASS;
  },
  { blind: true },
);
