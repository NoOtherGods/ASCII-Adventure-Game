// The summoner: hexes from afar and calls imps. Known as `caller` in the code

import { PAL, spray, vfx } from '../../art/effects.js';
import { game } from '../../core/game.js';
import { sfx } from '../../core/sound.js';
import { rnd } from '../../core/util.js';
import { KIND } from '../kinds.js';
import { foeMove } from '../moves.js';
import { anim, wait } from '../../fight/clock.js';
import { doorRay } from '../../fight/doors.js';
import { hurt, pop, scorch } from '../../fight/hurt.js';
import { los } from '../../fight/sight.js';
import { tc, tf } from '../../fight/state.js';
import { all, close, foes, gap, hotTile, look, near, stood, unit, walk } from '../../fight/units.js';
import { T2 } from '../../fight/words.js';
import { flash, say, sparks } from '../../world/stuff.js';
import { bolt } from '../../world/water.js';

KIND.caller = {
  n: 'the summoner',
  tag: 'Summoner',
  hp: 8,
  row: 18,
  step: 3,
  cost: 4, // out of what a room can spend
  shoots: 1,
  keepsAway: { far: 145 },
  think({ E, add, t, d }) {
    const soak =
      game.hero.booze ||
      foes().some(
        u =>
          u != E &&
          u.plan &&
          u.plan.k == 'booze' &&
          u.plan.tg == game.hero &&
          !u.stun &&
          !u.blind &&
          !u.frozen,
      );
    if (d < 150 && los(game.foe, game.hero))
      add('hex', soak ? 'Light the booze on ' + t + ', 4' : 'Hex ' + t + ', 2', soak ? 3.6 : 2, {
        x: game.hero.x,
        y: game.hero.y,
        dmg: soak ? 4 : 2,
      });
    if (!game.foe.mad && gap(game.foe, game.hero.tx, game.hero.ty) <= 2) add('flee', 'Backing away', 2.3);
    add('advance', 'Watching', 0.2);
    return true;
  },
  lastly({ E, add, seen }) {
    if (
      !game.foe.mad &&
      game.round >= (game.foe.next || 0) &&
      (game.foe.calls || 0) < 3 &&
      foes().filter(f => f.weak).length < 3 &&
      game.mob.length < 7
    ) {
      game.hero = close([...seen], game.foe);
      const c = [];
      for (let y = game.foe.ty - 3; y <= game.foe.ty + 3; y++)
        for (let x = game.foe.tx - 3; x <= game.foe.tx + 3; x++)
          if (
            walk(x, y) &&
            !hotTile(x, y) &&
            gap(game.foe, x, y) > 0 &&
            los(game.foe, { x: tc(x), y: tf(y) })
          )
            c.push([x, y, Math.hypot(tc(x) - game.hero.x, tf(y) - game.hero.y) + rnd(0, 50)]);
      c.sort((a, b) => a[2] - b[2]);
      if (c.length > 1) add('summon', 'Calling 2 imps', 2.9, { spots: c.slice(0, 2) });
    }
  },
};

KIND.imp = { n: 'the imp', tag: 'Imp', pl: 'Imps', hp: 2, row: 24, one: 1, step: 5, weak: 1, dmg: 1 };

foeMove(
  'summon',
  async p => {
    sfx('summon', game.foe.x);
    game.foe.next = game.round + 4;
    game.foe.calls = (game.foe.calls || 0) + 1;
    for (const [x, y] of p.spots) {
      vfx('pillar', tc(x), tf(y) + 2, 0.8, { r: 8, h: 30 });
      vfx('ring', tc(x), tf(y), 0.6, { p: 'soul', r: 18 });
    }
    look(game.foe, p.spots[0][0] - game.foe.tx, p.spots[0][1] - game.foe.ty);
    await anim(0.35, k => {
      for (const [x, y] of p.spots)
        game.parts.push({
          x: tc(x) + rnd(-6, 6),
          y: tf(y),
          vx: 0,
          vy: -26 * k - 8,
          a: 0,
          l: 0.5,
          s: '#7affb0',
          z: 1,
        });
    });
    let n = 0;
    for (const [x, y] of p.spots) {
      const v = stood(x, y);
      if (v || !walk(x, y)) {
        if (v && v.hp > 0)
          say(
            T2(
              v,
              'You’re standing on the mark. Nothing comes through.',
              '% is blocking the mark. Nothing comes through.',
            ),
          );
        continue;
      }
      const i = unit('imp', x, y);
      game.mob.push(i);
      n++;
      flash.push({ x: i.x, y: i.y, i: 2, g: 1 });
      sparks(i.x, i.y - 4, 14, 40, 1);
    }
    if (n) say(n > 1 ? 'Two imps claw their way in.' : 'An imp claws its way in.');
    await wait(0.4);
    return;
  },
  { blind: true },
);

foeMove('hex', async (p, { F }) => {
  sfx('hex', game.foe.x);
  look(game.foe, p.x - game.foe.x, p.y - game.foe.y);
  let a = game.foe.x;
  let b = game.foe.y - 18;
  let o = null;
  const R = doorRay(game.foe, p);
  if (R) {
    const X = tc(R.d.tx);
    const Y = tf(R.d.ty) - 6;
    await anim(Math.max(0.15, Math.hypot(X - a, Y - b) / 260), k =>
      spray(a + (X - a) * k, b + (Y - b) * k, 3, 20, PAL.soul, { gv: -20, l: 0.6 }),
    );
    sfx('light', X);
    a = tc(R.o.tx);
    b = tf(R.o.ty) - 8;
    p.x = R.x;
    p.y = R.y;
    say('The hex goes in one door and out the other.');
  }
  const back = game.hero.ready && near(game.hero, p.x, p.y, 14);
  await anim(Math.max(0.2, Math.hypot(p.x - a, p.y - b) / 230), k => {
    const X = a + (p.x - a) * k;
    const Y = b + (p.y - 8 - b) * k;
    spray(X, Y, 2, 22, PAL.soul, { gv: -20, l: 0.7 });
    if (k >= 1) {
      vfx('burst', X, Y, 0.5, { p: 'soul', r: 15 });
      vfx('ring', X, Y + 8, 0.4, { p: 'soul', r: 20 });
    }
    for (let i = 0; i < 3; i++)
      game.parts.push({ x: X + rnd(-3, 3), y: Y + rnd(-3, 3), vx: 0, vy: 0, a: 0, l: 0.35, g: 1 });
    if (!o) flash.push((o = { x: X, y: Y, i: 1.6, g: 1 }));
    o.x = X;
    o.y = Y + 8;
    o.i = 1.6;
  });
  if (back) {
    game.hero.ready = 0;
    game.foe.seenIt = 2;
    bolt(p.x, p.y - 8, a, b, 0.4);
    hurt(game.foe, 3, T2(game.hero, 'You throw the hex straight back.', '% throws the hex straight back.'));
    await wait(0.3);
    return;
  }
  sparks(p.x, p.y - 6, 26, 60, 1);
  let h = 0;
  for (const u of all())
    if (u != F && near(u, p.x, p.y, 13)) {
      h = 1;
      if (u.booze) {
        u.booze = 0;
        pop(u.x, u.y - 14, 'Ignited!', '#ffb060');
        sfx('fire', u.x);
        hurt(u, 4, T2(u, 'The hex lights the booze on you!', 'The hex lights the booze on %!'));
        scorch(u);
      } else hurt(u, 2, T2(u, 'The hex burns you.', 'The hex burns %.'));
    }
  if (!h) say('The hex hits empty floor.');
  await wait(0.3);
  return;
});
