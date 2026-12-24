// ---------- Demo page for the new Ember: pick a room and play it for real ----

import { game } from '../core/game.js';
import { $ } from '../core/util.js';
import { size } from '../core/view.js';
import { Demo } from './demo.js';
import { endFight, startFight } from '../fight/deal.js';
import { pals } from '../fight/units.js';
import { setNew } from '../heroes/ember.js';
import { rooms } from '../rooms/list.js';

export const NewEmber = (() => {
  const R = [
    ['The inn', 'Hearth, braziers, candles, water barrels', 0, ['bandit', 'archer', 'hound']],
    ['Frozen pond', 'Ice everywhere, four fires', 4, ['hound', 'bandit', 'shield']],
    ['Stormy roof', 'Lightning straight out of the sky', 5, ['bandit', 'archer', 'bandit'], 'storm'],
    ['Windy bridge', 'Wind, and a long way down', 3, ['bandit', 'shield', 'archer', 'bandit'], 'wind'],
    ['The forge', 'Lava. Fire never runs out', 6, ['bandit', 'captain', 'archer']],
    ['The crypt', 'Four fires, and rows of candles', 7, ['caller', 'bandit', 'hound']],
    ['The library', 'Dry paper and small flames', 8, ['archer', 'bandit', 'leech']],
    ['The ringleader', 'The boss, and four fires', 9, ['boss', 'runt', 'runt', 'runt', 'runt']],
  ];
  let on = 0;
  let cur = 0;
  let who = 1;
  let el = null;
  function go(i) {
    cur = i;
    on = 1;
    const r = R[i];
    el = el || $('dm');
    document.body.classList.remove('demo');
    $('dm').hidden = true;
    $('dm').style.display = 'none';
    game.run = null;
    game.eyesOnly = 0;
    setNew(who);
    game.mine = 'mage';
    game.who2 = 'warrior';
    if (game.fight) endFight();
    game.ri = r[2];
    game.room = rooms[game.ri];
    const w0 = game.room.wx;
    if (r[4]) game.room.wx = r[4];
    game.stageG = r[3];
    document.body.classList.add('nember');
    try {
      startFight(1);
    } finally {
      game.stageG = null;
      game.room.wx = w0;
    }
    size();
    game.fresh = 1;
  }
  function back() {
    on = 0;
    document.body.classList.remove('nember');
    document.body.classList.add('demo');
    $('dm').hidden = false;
    $('dm').style.display = '';
    if (game.fight) endFight();
    $('hud').hidden = $('fight').hidden = true;
    setNew(0);
    game.mine = 'mage';
    game.eyesOnly = 1;
    Demo.S.tab = 'ember';
    Demo.stage();
    Demo.redraw();
  }
  const html = () =>
    `<header><button data-k="tab" data-v="home">‹ Back</button><h2>New Ember</h2></header><p>No spells and no mana. Ember takes fire, water, ice, lightning and wind out of the room, holds two, and throws them or mixes them. Mixes hit much harder. The first Take each turn is free.</p><nav class="fights">${R.map((r, i) => `<button data-k="ne" data-v="${i}"><b>${r[0]}</b><span>${r[1]}</span></button>`).join('')}</nav><div class="g g2" style="margin-top:8px"><button data-k="nw" data-v="1" aria-pressed="${who == 1}">New Ember</button><button data-k="nw" data-v="0" aria-pressed="${who == 0}">Today’s Ember</button></div>`;
  addEventListener(
    'click',
    e => {
      if (!on) return;
      const b = e.target.closest('button');
      if (!b) return;
      if (b.id == 'quit' && (game.over || b.classList.contains('sure'))) {
        e.stopImmediatePropagation();
        e.preventDefault();
        b.textContent = 'Leave';
        b.classList.remove('sure');
        back();
      } else if (b.id == 'end' && game.over) {
        e.stopImmediatePropagation();
        e.preventDefault();
        go(pals().length ? (cur + 1) % R.length : cur);
      }
    },
    true,
  );
  return {
    html,
    back,
    get on() {
      return on;
    },
    go,
    R,
    pick(v) {
      who = +v;
    },
  };
})();
