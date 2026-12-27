// Somebody you've just run into fights their own fight

import { Bot } from '../bots/bot.js';
import { game } from '../core/game.js';
import { around } from '../core/hooks.js';
import { me } from '../core/state.js';
import { Track } from '../core/track.js';
import { $ } from '../core/util.js';
import { wait } from '../fight/clock.js';
import { endTurn, refresh } from '../fight/turn.js';
import { CLS } from '../heroes/heroes.js';
import { bombsGo, paceOf } from '../heroes/thief.js';
import { load } from '../rooms/load.js';
import { innCard } from './inn.js';
import { nextRound, panel } from './run.js';
import { hud } from '../ui/hud.js';
import { say } from '../world/stuff.js';

// ---- Somebody you've just run into fights their own fight. You're only a team once it's over and you say yes ----
export let theirs = 0;
let acting = null;
let turnId = 0;
export const onTheirOwn = () =>
  !!(game.fight && game.run && game.run.meet && game.mate && game.mate.late && game.team.includes(game.mate));
{
  around(
    'doAct',
    next =>
      (...a) =>
        (acting = next(...a)),
  );
  around('dealFight', next => (...a) => {
    theirs = 0;
    turnId++;
    next(...a);
    if (onTheirOwn()) {
      game.mate.ap = game.mate.left = 0;
      game.lead = me;
      refresh();
    }
  });
  // You're down and they're still up: they fight on without you
  around('refresh', next => () => {
    next();
    if (onTheirOwn() && me.hp <= 0 && game.mate.hp > 0 && !game.over && !theirs) {
      const id = turnId;
      setTimeout(() => {
        if (id == turnId && onTheirOwn() && me.hp <= 0 && !game.over && !game.lock && !theirs) endTurn();
      }, 600);
    }
  });
  around('endTurn', next => async () => {
    if (game.lock || game.over || theirs) return;
    if (game.fuses.length) {
      const id = turnId;
      await bombsGo();
      if (game.over || id != turnId) return;
    }
    const own = onTheirOwn();
    if (own && game.mate.hp > 0) {
      const id = turnId;
      await theirTurn();
      if (game.over || id != turnId) return;
    }
    await next();
    if (own && !game.over && onTheirOwn()) {
      game.mate.ap = game.mate.left = 0;
      if (me.hp > 0) game.lead = me;
      refresh();
    }
  });
}
async function theirTurn() {
  const id = turnId;
  const u = game.mate;
  const mark = n => {
    game.lead = game.hero = u;
    u.left = n;
  };
  theirs = 1;
  game.lock = true;
  u.ap = 2;
  mark(paceOf(u));
  say(u.n + ' fights on.');
  try {
    refresh();
    game.lock = true;
    await wait(0.3);
    for (let i = 0, same = 0; i < 8 && !game.over && u.hp > 0 && u.ap > 0 && same < 2; i++) {
      game.lead = game.hero = u;
      const ap = u.ap;
      const at0 = u.tx + ',' + u.ty;
      game.lock = false;
      refresh();
      const o = Bot.moves(u);
      if (!o.length || o[0][0] < 0.3) break;
      acting = null;
      Track.as('on their own, ' + o[0][2]);
      o[0][1]();
      if (acting) await acting;
      if (id != turnId) return;
      game.lock = true;
      if (u.ap == ap && u.tx + ',' + u.ty == at0) same++;
      await wait(0.15);
    }
  } finally {
    if (id != turnId) return;
    theirs = 0;
    game.spell = -1;
    game.kickO = null;
    u.ap = u.left = 0;
    game.lead = me.hp > 0 ? me : u;
    game.lock = false;
    if (!game.over) refresh();
    else hud();
  }
}
export const joinRow = () => {
  const c = CLS[game.run.mate];
  return `<button data-i="join" class="hot1">Team up with ${c.n}</button><button data-i="nojoin">Go on alone</button>`;
};
export const joinPanel = () => {
  load(0);
  $('hud').hidden = true;
  panel(
    `<h2>${CLS[game.run.mate].n} wants to come along.</h2><div class="cards inn">${innCard(game.run.mate, 'join')}</div><div class="row">${joinRow()}</div>`,
  );
};
$('loot').addEventListener(
  'click',
  e => {
    const b = e.target.closest('button');
    const i = b && b.dataset.i;
    if (!game.run || (i != 'join' && i != 'nojoin')) return;
    e.stopImmediatePropagation();
    game.run.join = 0;
    if (i == 'nojoin') {
      game.run.mate = null;
      game.run.nu = null;
      game.run.lone = 0;
    }
    nextRound();
  },
  true,
);
