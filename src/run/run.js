// A run from the first room to the last

import { card, dress } from '../art/dress.js';
import { game } from '../core/game.js';
import { me } from '../core/state.js';
import { $, any, clamp } from '../core/util.js';
import { BOSSROOM, bossBand } from '../enemies/boss.js';
import { KIND } from '../enemies/kinds.js';
import { squadIn } from '../enemies/squads.js';
import { lately, startFight } from '../fight/deal.js';
import { pals } from '../fight/units.js';
import { CLS, mag } from '../heroes/heroes.js';
import { driftCarry } from '../heroes/mage.js';
import { rooms } from '../rooms/list.js';
import { load } from '../rooms/load.js';
import { LOOT } from './gear.js';
import { inn } from './inn.js';
import { hint, stranger, unmet, wayHome } from './known.js';
import { HIS, RAR, SLOT, cards } from './loot.js';
import { PACK, bare, best, home, keepHome, saved, store } from './save.js';
import { joinPanel, joinRow } from './strangers.js';

// ---- the run ----
// Some pairs hit harder than others. Those meet a bit more trouble, so every pair has the same odds.
const HARD = 1.47;
export const POW = () => {
  const a = CLS[game.run.cls].pow || 1;
  const b = game.run.mate ? CLS[game.run.mate].pow || 1 : a;
  return (a + b) / 2;
};
const SPOT = [
  ['bandit', 4, 1],
  ['shield', 3, 1],
  ['archer', 3, 1],
  ['hound', 2, 1],
  ['lamp', 2, 1],
  ['leech', 2, 2],
  ['caller', 4, 2],
  ['captain', 6, 6],
];
const BUD2 = [0, 9, 12];
const BUDGET = LOOT ? [0, 3, 4, 9, 10, 12, 12, 13, 14, 15, 16] : [0, 4, 6, 9, 10, 11, 11, 11, 11, 12, 12];
function band(n) {
  if (n % 10 == 0) return bossBand(n);
  const alone = !game.run.rook && n > 2;
  if (alone && n == 5) return ['captain', any(['hound', 'leech', 'lamp'])];
  if (alone && n == 10) return ['captain', any(['archer', 'hound', 'lamp'])];
  if (n == 1 && !game.run.rook)
    return any([
      ['bandit', 'leech'],
      ['archer', 'hound'],
      ['shield', 'hound'],
      ['shield', 'leech'],
      ['hound', 'hound'],
      ['lamp', 'hound'],
    ]);
  if (n == 5)
    return [
      'captain',
      ...any([
        ['shield', 'archer'],
        ['bandit', 'hound'],
        ['archer', 'hound', 'leech'],
        ['shield', 'hound', 'hound'],
        ['lamp', 'bandit'],
      ]),
      ...(POW() > 1.25 ? ['hound'] : []),
    ];
  if (n == 10)
    return [
      'captain',
      'caller',
      ...any([
        ['shield', 'archer', 'hound'],
        ['archer', 'archer', 'leech'],
        ['shield', 'lamp', 'hound'],
      ]),
    ];
  const want = Math.round(
    ((game.run.rook && BUD2[n]) || BUDGET[n] || 18 + (n - 10)) *
      (alone ? 0.46 : 1) *
      POW() *
      (n > 2 ? HARD : 1),
  );
  const top =
    (n < 3 ? (game.run.rook ? n + 2 : 3) : alone ? 3 : n < 7 ? 5 : 6) +
    (n > 3 ? Math.round((POW() * HARD - 1) * 4) : 0);
  let best = null;
  for (let i = 0; i < 80; i++) {
    const g = [];
    let c = 0;
    while (g.length < top) {
      const l = SPOT.filter(
        ([k, v, r]) =>
          n >= r &&
          c + v <= want + 1 &&
          g.filter(q => q == k).length < (v < 3 ? 2 : k == 'caller' || k == 'captain' ? 1 : 2),
      );
      if (!l.length) break;
      const [k, v] = any(l);
      g.push(k);
      c += v;
    }
    const Q = n > 1 && squadIn(g);
    const d =
      Math.abs(c - want) +
      Math.random() * 0.9 +
      (game.run.last == g.slice().sort() + '' ? 3 : 0) -
      (Q && Q.n <= n ? 1.2 - (Q.t == game.run.squad ? 2 : 0) - (Q.g.includes('lamp') ? 0.5 : 0) : 0);
    if (!best || d < best.d) best = { g, d };
  }
  game.run.last = best.g.slice().sort() + '';
  game.run.squad = (n > 1 && squadIn(best.g)?.t) || '';
  return best.g;
}

export function beginRun(s) {
  game.run = {
    cls: 'mage',
    mate: s && s.n ? 'rook' : null,
    n: 1,
    items: [],
    pack: [],
    falls: { m: 0, r: 0 },
    rook: false,
    pick: null,
    went: [],
    left: null,
    gone: false,
    ask: '',
    note: '',
    ri: 0,
    ...s,
  };
  if (game.run.pick || game.run.ask) {
    load(0);
    $('hud').hidden = true;
    game.run.ask ? ask() : loot();
    return;
  }
  nextRound();
}
export function nextRound() {
  if (game.run.join) {
    joinPanel();
    return;
  }
  const n = game.run.n;
  if (
    !LOOT &&
    game.run.seed &&
    rooms[game.run.ri] &&
    Array.isArray(game.run.grp) &&
    game.run.grp.every(k => KIND[k])
  ) {
    game.run.hold = null;
    game.run.rook = !!game.run.mate;
    store();
    shut();
    startFight(game.run.rook);
    return;
  }
  game.run.seed = (1 + Math.random() * 2e9) | 0;
  game.run.lately = JSON.stringify(lately);
  game.run.rook = !!game.run.mate;
  game.run.note = '';
  const a = rooms.map((q, i) => i).filter(i => rooms[i].small);
  if (n % 10 == 0) game.run.ri = BOSSROOM;
  else {
    if (n > 3) a.push(3);
    const l = a.filter(i => !game.run.went.includes(i));
    game.run.ri = any((l.length ? l : a).filter(i => n > 1 || !rooms[i].wx));
    game.run.went.unshift(game.run.ri);
    game.run.went.length = Math.min(game.run.went.length, 5);
  }
  game.run.hold = null;
  if (!LOOT) game.run.grp = band(n);
  else if (game.run.left && n >= game.run.left.at && n % 5) game.run.grp = ['lost', any(['hound', 'lamp'])];
  else {
    game.run.grp = band(n);
    const p = n > 1 && home.lost.find(p => p.ri == game.run.ri && n >= p.n - 3);
    if (p) {
      game.run.hold = p;
      if (game.run.grp.every(k => KIND[k].weak)) game.run.grp[0] = 'bandit';
    }
  }
  for (const i of [...game.run.items, ...game.run.pack]) i.at = 0;
  store();
  shut();
  startFight(game.run.rook);
}
const itemWord = i =>
  HIS.includes(i.s)
    ? 'Rook’s ' + (i.s == 'hook' ? 'hook' : 'armor')
    : i.s == 'salts'
      ? 'your Smelling Salts'
      : 'your ' + i.s;
export const lostBefore = () =>
  game.run.hold ? 'Someone here is wearing ' + itemWord(game.run.hold.items[0]) + '. Take it back! ' : '';
export const shut = () => {
  $('loot').hidden = true;
  $('loot').className = '';
};
export function panel(h, cls = '') {
  $('loot').className = cls;
  $('loot').innerHTML = h;
  $('loot').hidden = false;
  $('loot').scrollTop = 0;
}
const things = n => n + ' thing' + (n == 1 ? '' : 's');
const bag = () => `Your gear<small>pack ${game.run.pack.length} of ${PACK}</small>`;
function loot() {
  game.run.pick = game.run.pick || cards();
  store();
  const n = game.run.n;
  const T1 =
    n == 10
      ? 'You beat all ten rounds. Take one, then see how long you can last.'
      : n == 2
        ? 'Round 2 cleared. Take one. Someone is waiting for you in the next room.'
        : 'Round ' + n + ' cleared. Take one.';
  panel(
    `<h2>${T1}</h2>${game.run.note ? `<p class="note">${game.run.note}</p>` : ''}<div class="cards">${game.run.pick
      .map((it, i) =>
        card(
          it,
          i,
          game.run.items.find(q => q.s == it.s),
        ),
      )
      .join(
        '',
      )}</div><div class="row stick"><button data-i="bag">${bag()}</button>${n % 10 ? '' : '<button data-i="won">Go home<small>keep everything</small></button>'}<button data-i="no">Take nothing</button></div>`,
    'pick',
  );
}
// Tapping a card for a slot you already use asks one more question
function wearOr(i) {
  const it = game.run.pick[i];
  const old = game.run.items.find(q => q.s == it.s);
  const full = game.run.pack.length >= PACK;
  if (it.s == 'salts') {
    if (full) {
      game.run.note = 'Your pack is full, so there’s no room for that.';
      loot();
      return;
    }
    took(it, false);
    return;
  }
  if (!old && !(game.run.gone && HIS.includes(it.s))) {
    took(it, true);
    return;
  }
  panel(
    `<h2>${it.n}</h2><div class="cards">${card(it, 'none').replace('<i>', '<i>New: ')}${old ? card(old, 'none').replace('<i>', '<i>Wearing now: ') : ''}</div><div class="row">${game.run.gone && HIS.includes(it.s) ? '' : `<button data-i="wear${i}">Wear the new one<small>${full ? 'the old one gets left behind' : 'the old one goes in your pack'}</small></button>`}${full ? '' : `<button data-i="pack${i}">Put it in the pack</button>`}<button data-i="back">Back</button></div>`,
    'pick',
  );
}
const wear = it => {
  const old = game.run.items.find(q => q.s == it.s);
  game.run.items = game.run.items.filter(q => q != old);
  game.run.items.push(it);
  if (old && game.run.pack.length < PACK) game.run.pack.push(old);
};
function took(it, on) {
  on ? wear(it) : game.run.pack.push(it);
  game.run.pick = null;
  game.run.n++;
  game.run.seed = 0;
  dress();
  nextRound();
}
// Going down: the first time leaves a wound, the second time somebody has to decide
const HURT = '2 less health for the rest of the run. One more fall and ';
export function runEnd() {
  if (!$('loot').hidden) return;
  if (!pals().length) {
    dead();
    return;
  }
  if (game.run.n > best()) best(game.run.n);
  if (!LOOT) {
    onward();
    return;
  }
  const L = [];
  if (game.run.hold) {
    game.run.pack.push(...game.run.hold.items);
    home.lost = home.lost.filter(p => p != game.run.hold);
    keepHome();
    L.push(
      'You got ' +
        (game.run.hold.items.length > 1
          ? things(game.run.hold.items.length) + ' of yours'
          : itemWord(game.run.hold.items[0])) +
        ' back. Check your pack.',
    );
    game.run.hold = null;
  }
  if (game.run.left && game.run.grp.includes('lost')) {
    const k = game.run.left.items;
    game.run.pack.push(...k);
    game.run.left = null;
    L.push(k.length ? 'You take back what Rook was wearing.' : 'Rook had nothing on him.');
  }
  if (game.mate && game.mate.hp <= 0) {
    if (game.run.falls.r) game.run.ask = 'r';
    else {
      game.run.falls.r = 1;
      L.push('Rook is back on his feet, but he’s hurt: ' + HURT + 'he won’t get up.');
    }
  }
  if (me.hp <= 0) {
    if (game.run.falls.m) game.run.ask = 'm';
    else {
      game.run.falls.m = 1;
      L.push('Rook gets you back on your feet, but you’re hurt: ' + HURT + 'you won’t get up.');
    }
  }
  game.run.note = L.join(' ');
  game.run.ask ? ask() : loot();
}
// Without loot: straight on to the next fight. Fall twice and you're out for good.
function onward() {
  const met = game.run.meet && game.run.mate;
  const n = game.run.n;
  const M = game.mate && game.mate.n;
  const t = [];
  const you = CLS[game.run.cls];
  game.run.meet = '';
  if (me.hp <= 0) {
    if (game.run.falls.m) {
      t.push(
        (mag(me) ? 'Ember' : you.n) +
          ' doesn’t get up this time. You’re ' +
          M +
          ' now, and you’re on your own.',
      );
      game.run.cls = game.run.mate;
      game.run.mate = null;
      game.run.falls = { m: game.run.falls.r, r: 0 };
      game.run.lone = 0;
    } else {
      game.run.falls.m = 1;
      t.push(
        M +
          ' gets you back on your feet, but you’re hurt: 2 less health for the rest of the run. One more fall and ' +
          M +
          ' goes on without you.',
      );
    }
  } else if (game.mate && game.mate.hp <= 0) {
    if (game.run.falls.r) {
      game.run.mate = null;
      game.run.falls.r = 0;
      game.run.lone = 0;
      t.push(M + ' isn’t getting up this time. You’re on your own.');
    } else {
      game.run.falls.r = 1;
      t.push(
        M +
          ' is back up, but hurt: 2 less health for the rest of the run. One more fall and you’re on your own.',
      );
    }
  }
  // On your own, the odds of running into somebody grow the longer you last
  else if (!game.run.mate) {
    game.run.lone = (game.run.lone || 0) + 1;
    if (Math.random() < 0.1 + 0.2 * game.run.lone) {
      game.run.mate = stranger();
      game.run.falls.r = 0;
      game.run.lone = 0;
      game.run.meet =
        'Somebody’s in trouble in here. It’s ' +
        CLS[game.run.mate].n +
        ', the ' +
        CLS[game.run.mate].role +
        '. They’re on their own until you’ve won this together.';
      t.push('You hear fighting up ahead. Somebody’s in trouble.');
    }
  }
  if (met && game.run.mate == met) game.run.join = 1;
  const hb = wayHome(t);
  game.run.n++;
  game.run.seed = 0;
  store();
  panel(
    `<h2>${n == 10 ? 'You beat all ten rounds!' : 'Round ' + n + ' cleared.'}</h2>${t.map(q => `<p class="note">${q}</p>`).join('')}${driftCarry()}${n == 10 ? '<p>You can go home, or see how long you last.</p>' : ''}<div class="row">${hb || n != 10 ? hb : '<button data-i="home10">Go home</button>'}${game.run.join ? joinRow() : `<button data-i="next">Round ${n + 1}</button>`}</div>`,
  );
}
function ask() {
  store();
  const r = game.run.ask == 'r';
  const n = game.run.items.length + game.run.pack.length;
  const s = game.run.pack.some(i => i.s == 'salts');
  const his = game.run.items.filter(i => HIS.includes(i.s));
  const b = (k, t, d, off) =>
    `<button data-i="${k}"${off ? ' disabled' : ''}>${t}<small>${d}</small></button>`;
  const salt = b(
    'salts',
    'Use the Smelling Salts',
    s ? (r ? 'He gets up and you both go on.' : 'You get up and you both go on.') : 'You don’t have any.',
    !s,
  );
  panel(
    `<h2>${r ? 'Rook isn’t getting up.' : 'You’re not getting up.'}</h2><p>${r ? 'That’s twice now. It’s quiet, and it’s just you.' : 'That’s twice now. Rook is standing over you.'}</p><div class="ask">${r ? b('home', 'Drag him home', 'The run ends. You both live, and you keep ' + (n ? (n > 1 ? 'all ' + things(n) : 'the 1 thing') : 'nothing, because that’s what you have') + (n ? ' you’re carrying.' : '.')) + salt + b('leave', 'Leave him', 'You go on alone. ' + (his.length ? his.map(i => i.n).join(' and ') + ' stay' + (his.length > 1 ? '' : 's') + ' with him.' : 'He stays here.')) : b('home', 'Let Rook drag you home', 'The run ends and you live. He can’t carry you and everything else, so half of it stays here.') + salt}</div>`,
  );
}
function goHome(half) {
  const all = [...game.run.items, ...game.run.pack];
  const where = rooms[game.run.ri] ? rooms[game.run.ri].name : 'the dark';
  const gone = [];
  if (half)
    for (let k = Math.ceil(all.length / 2); k--;)
      gone.push(all.splice((Math.random() * all.length) | 0, 1)[0]);
  if (gone.length) {
    gone.sort(
      (a, b) =>
        'coat staff boots ring armor hook salts'.indexOf(a.s) -
        'coat staff boots ring armor hook salts'.indexOf(b.s),
    );
    home.lost.unshift({ ri: game.run.ri, n: game.run.n, items: bare(gone) });
    home.lost.length = Math.min(4, home.lost.length);
  }
  home.items.push(...bare(all));
  keepHome();
  const r = game.run.ask;
  game.run = null;
  store();
  dress();
  const ul = l => `<ul>${l.map(i => `<li style="color:${RAR[i.r]}">${i.n}</li>`).join('')}</ul>`;
  panel(
    `<h2>${r == 'r' ? 'You got Rook home.' : r == 'm' ? 'Rook got you home.' : 'You walked out alive.'}</h2>${all.length ? `<p>In your chest now:</p>${ul(all)}` : '<p>Nothing to put in the chest this time.</p>'}${gone.length ? `<p>Left behind in ${where}. Somebody will pick it up:</p>${ul(gone)}` : ''}<div class="row"><button data-i="new">New run</button><button data-i="leave">Leave</button></div>`,
  );
}
// Before a run: wear anything from the chest. Good gear starts you deeper, so the early rounds never turn into a joke.
let chosen = [];
const startAt = () => clamp(Math.max(0, ...chosen.map(i => (i.s == 'salts' ? 0 : i.lv || 1))) - 2, 1, 8);
export function newRun() {
  game.run = null;
  shut();
  chosen = [];
  LOOT && home.items.length ? chest() : inn();
}
function chest() {
  const y = $('loot').scrollTop;
  const o = Object.keys(SLOT);
  const l = home.items.map((it, i) => [it, i]).sort((a, b) => o.indexOf(a[0].s) - o.indexOf(b[0].s));
  const n = startAt();
  panel(
    `<h2>Your chest</h2><p>Pick what to take. If you die out there, it’s gone.</p><div class="cards">${l.map(([it, i]) => card(it, 'c' + i, null, chosen.includes(it))).join('')}</div><div class="row stick"><button data-i="set">Start at round ${n}<small>${n > 1 ? 'your gear is too good for the easy ones' : chosen.length ? things(chosen.length) + ' picked' : 'taking nothing'}</small></button><button data-i="leave">Not now</button></div>`,
    'pick',
  );
  $('loot').scrollTop = y;
}
function dead(why = '') {
  const hi = game.run.nu
    ? 'You were bringing ' + CLS[game.run.nu.c].n + ' home. ' + CLS[game.run.nu.c].n + ' is still out there.'
    : game.run.solo && unmet().length
      ? 'Somebody’s still out there.'
      : hint();
  const run0 = !why && game.run.rook;
  const n = game.run.n;
  const b = best(n - 1);
  const t = [...game.run.items, ...game.run.pack]
    .map(i => `<li style="color:${RAR[i.r]}">${i.n}</li>`)
    .join('');
  game.run = null;
  store();
  dress();
  panel(
    `<h2>You died on round ${n}.</h2><p>${why ? why + ' ' : ''}${run0 ? 'Nobody was left to carry you out. ' : ''}${b ? 'Your best is ' + b + ' round' + (b > 1 ? 's' : '') + ' cleared.' : 'Everyone starts somewhere.'}${t ? ' You lost:' : ''}</p>${t ? `<ul>${t}</ul>` : ''}${hi ? `<p class="note">${hi}</p>` : ''}<div class="row"><button data-i="new">New run</button><button data-i="leave">Leave</button></div>`,
  );
}
function gearSheet() {
  const ed = !!game.run.pick;
  panel(
    `<h2>What you’re wearing</h2>${game.run.items.length ? `<div class="cards">${game.run.items.map(i => card(i, 'none')).join('')}</div>` : '<p>Nothing yet.</p>'}<h2>In your pack: ${game.run.pack.length} of ${PACK}</h2>${game.run.pack.length ? `<p>${ed ? 'Tap something to swap it in.' : 'You can swap things between fights.'}</p><div class="cards">${game.run.pack.map((i, k) => card(i, ed && i.s != 'salts' && !(game.run.gone && HIS.includes(i.s)) ? 'p' + k : 'none')).join('')}</div>` : '<p>Empty.</p>'}<div class="row stick"><button data-i="${ed ? 'back' : 'x'}">Back${ed ? '' : ' to the fight'}</button></div>`,
    'pick',
  );
}
$('kit').onclick = () => {
  if (game.run && !game.lock) gearSheet();
};
$('loot').onclick = e => {
  const b = e.target.closest('button');
  if (!b || b.disabled) return;
  const i = b.dataset.i;
  const num = +i.replace(/\D/g, '');
  if (i == 'none') return;
  if (i == 'x') shut();
  else if (i == 'next') nextRound();
  else if (i == 'new') newRun();
  else if (i == 'go') {
    const s = saved();
    shut();
    beginRun(s);
  } else if (i == 'leave' && !(game.run && game.run.ask)) {
    game.run = null;
    shut();
    load(0);
    runLabel();
  } else if (i == 'set') {
    home.items = home.items.filter(q => !chosen.includes(q));
    keepHome();
    beginRun({
      n: startAt(),
      items: chosen.filter(q => q.s != 'salts'),
      pack: chosen.filter(q => q.s == 'salts'),
    });
  } else if (/^c\d/.test(i)) {
    const it = home.items[num];
    chosen = chosen.includes(it)
      ? chosen.filter(q => q != it)
      : [...chosen.filter(q => q.s != it.s || it.s == 'salts'), it];
    chest();
    $('loot').querySelector(`[data-i=${i}]`).focus({ preventScroll: true });
  } else if (game.run && game.run.ask) {
    const r = game.run.ask == 'r';
    if (i == 'home') goHome(!r);
    else if (i == 'salts') {
      game.run.pack.splice(
        game.run.pack.findIndex(q => q.s == 'salts'),
        1,
      );
      game.run.ask = '';
      game.run.note =
        (r ? 'Rook coughs and sits up. He’s' : 'You cough and sit up. You’re') +
        ' still hurt, and that was the last of it.';
      loot();
    } else if (i == 'leave') {
      game.run.ask = '';
      game.run.gone = true;
      game.run.left = {
        at: game.run.n + 2 + ((Math.random() * 2) | 0),
        items: game.run.items.filter(q => HIS.includes(q.s)),
      };
      game.run.items = game.run.items.filter(q => !HIS.includes(q.s));
      game.run.rook = false;
      game.run.note = 'You don’t look back.';
      loot();
    }
  } else if (game.run && game.run.pick) {
    if (i == 'bag') gearSheet();
    else if (i == 'back') loot();
    else if (i == 'won') goHome(false);
    else if (/^p\d/.test(i)) {
      const it = game.run.pack.splice(num, 1)[0];
      wear(it);
      dress();
      store();
      gearSheet();
    } else if (/^wear/.test(i)) took(game.run.pick[num], true);
    else if (/^pack/.test(i)) took(game.run.pick[num], false);
    else if (i == 'no') {
      game.run.pick = null;
      game.run.n++;
      game.run.seed = 0;
      nextRound();
    } else wearOr(num);
  }
};
export const runLabel = () => {
  const s = saved();
  $('rg').textContent = s ? 'Run: round ' + (s.pick ? s.n + 1 : s.n) : 'Start a run';
};
$('rg').onclick = () => {
  const s = saved();
  if (!s) {
    newRun();
    return;
  }
  const c = s.items.length + (s.pack || []).length;
  panel(
    `<h2>You have a run going, on round ${s.pick ? s.n + 1 : s.n}.</h2><div class="row"><button data-i="go">Keep going</button><button data-i="new">Start over${c ? `<small>lose the ${things(c)} you have</small>` : ''}</button></div><button data-i="leave">Not now</button>`,
  );
};
