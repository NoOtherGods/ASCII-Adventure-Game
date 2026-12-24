// Helping someone back up

import { game } from '../core/game.js';
import { me } from '../core/state.js';
import { wait } from './clock.js';
import { TW } from './state.js';
import { doAct } from './turn.js';
import { gap, look } from './units.js';
import { T2 } from './words.js';
import { stepTo } from '../ui/targets.js';
import { flash, say } from '../world/stuff.js';

export const bodyOf = () => game.team.find(u => u.down && u != game.hero);
export const helpWay = u => {
  if (gap(u, game.hero.tx, game.hero.ty) <= 1) return game.hero.ap > 1 ? 'now' : 'tired';
  let b = null;
  if (game.reachMe)
    for (const [k, v] of game.reachMe)
      if (v.d && gap(u, k % TW, (k / TW) | 0) <= 1 && (!b || v.d < b.d)) b = { k, d: v.d };
  return b;
};
export async function goHelp(u = bodyOf()) {
  if (!u || game.lock || game.over || game.hero.hang) return;
  const w = helpWay(u);
  if (w == 'now') {
    helpUp();
    return;
  }
  if (w == 'tired') {
    say('Helping someone up takes 2 actions. Do it first thing next turn.');
    return;
  }
  if (!w) {
    say('Too far to reach this turn. Get closer first.');
    return;
  }
  await stepTo(w.k);
  if (game.over || game.lock || !u.down) return;
  if (gap(u, game.hero.tx, game.hero.ty) <= 1 && game.hero.ap > 1) helpUp();
  else if (gap(u, game.hero.tx, game.hero.ty) <= 1)
    say('You’re next to them. Helping takes 2 actions, so do it next turn.');
}
export const fallen = () => game.team.find(u => u.down && gap(u, game.hero.tx, game.hero.ty) <= 1);
export function helpUp() {
  const u = fallen();
  if (!u || game.hero.ap < 2 || game.lock || game.over) return;
  doAct(async () => {
    look(game.hero, u.x - game.hero.x, u.y - game.hero.y);
    await wait(0.4);
    u.hp = 3;
    u.down = 0;
    u.f = 0;
    u.ap = 0;
    flash.push({ x: u.x, y: u.y, i: 2, w: 1 });
    say(
      T2(
        u,
        game.hero.n + ' pulls you back to your feet.',
        (game.hero == me ? 'You pull' : game.hero.n + ' pulls') + ' % back to their feet.',
      ),
    );
  }, 2);
}
