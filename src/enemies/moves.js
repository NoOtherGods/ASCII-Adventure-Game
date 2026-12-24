// What enemies can do with their turn. A move is a name and what happens. Moves only one enemy has are in that enemy's file.
// `blind` moves happen even when they can't see anyone. A move that turns out to be impossible gives PASS, and they walk instead

import { game } from '../core/game.js';
import { press } from './act.js';
import { wait } from '../fight/clock.js';
import { hurt, scorch } from '../fight/hurt.js';
import { trace, walkTo } from '../fight/move.js';
import { react } from '../fight/strike.js';
import { look, near } from '../fight/units.js';
import { T2 } from '../fight/words.js';
import { flash, shards, sparks } from '../world/stuff.js';
import { boozeBy, cutBy, kickBy } from '../world/things.js';
import { bolt } from '../world/water.js';

export const MOVES = {};
export const PASS = 'pass';
export const foeMove = (name, go, o = {}) => (MOVES[name] = { go, ...o });

// The room as a weapon, for anyone with hands
foeMove('kick', async (p, { m }) => {
  if (!game.lights.includes(p.l) || p.l.kicked || !m.has(p.to)) return PASS;
  if (!(await walkTo(game.foe, trace(m, p.to)))) return;
  await kickBy(game.foe, p.l);
  return press();
});

foeMove('cut', async p => {
  if (!game.lights.includes(p.l) || p.l.fall) return PASS;
  await cutBy(game.foe, p.l);
  return press();
});

foeMove('prop', async (p, { m }) => {
  if (!game.props.includes(p.o) || !m.has(p.to)) return PASS;
  if (!(await walkTo(game.foe, trace(m, p.to)))) return;
  if (game.hero.ready && p.z(game.hero.x, game.hero.y) && p.o.k != 'bell') await react('lantern');
  await p.o.use(game.foe);
  return game.over ? 0 : press();
});

foeMove('booze', async p => {
  game.foe.bottles--;
  if (game.hero.ready && near(game.hero, p.x, p.y, 22)) {
    game.hero.ready = 0;
    game.foe.seenIt = 2;
    look(game.foe, p.x - game.foe.x, p.y - game.foe.y);
    const x = game.foe.x + (p.x - game.foe.x) * 0.12;
    const y = game.foe.y + (p.y - game.foe.y) * 0.12;
    await wait(0.15);
    bolt(game.hero.x, game.hero.y - 10, x, y - 16);
    shards(x, y, 18, ['#5fbf74', '#c8ffd4'], 18);
    flash.push({ x, y, i: 4 });
    sparks(x, y - 14, 50, 80);
    game.foe.wet = 0;
    hurt(
      game.foe,
      3,
      T2(game.hero, 'You blast the bottle over their own head!', '% blasts the bottle over their own head!'),
    );
    scorch(game.foe);
    await wait(0.5);
    return;
  }
  await boozeBy(game.foe, p.x, p.y);
  return press();
});
