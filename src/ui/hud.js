// The bar at the top and the buttons

import { dress } from '../art/dress.js';
import { game } from '../core/game.js';
import { moment } from '../core/hooks.js';
import { AC, RAIN, audio, setRain } from '../core/sound.js';
import { VARY, me } from '../core/state.js';
import { $ } from '../core/util.js';
import { KIND } from '../enemies/kinds.js';
import { calledOff } from '../fight/aim.js';
import { startFight } from '../fight/deal.js';
import { bodyOf, goHelp, helpWay } from '../fight/help.js';
import { flight1, flySays } from '../fight/launch.js';
import { shows } from '../fight/sight.js';
import { SHOVE, WAY, beside, mark, ready, strike, strikeDmg } from '../fight/strike.js';
import { pressEnd, refresh, switchTo } from '../fight/turn.js';
import { foes, pals } from '../fight/units.js';
import { hurtBad, pips } from '../fight/words.js';
import { CL, CLS, mag, rk, wiz } from '../heroes/heroes.js';
import { SPELL, driftHud, knows, price } from '../heroes/mage.js';
import { HOOK, LINK, YANK, held, linkOf, linkable, tied } from '../heroes/rook.js';
import { THIEFHOW, backTo, sly, thiefFight, thiefHud } from '../heroes/thief.js';
import { Test } from '../modes/test.js';
import { rooms } from '../rooms/list.js';
import { load, ui } from '../rooms/load.js';
import { GEAR, LOOT, gear, has, inDark } from '../run/gear.js';
import { panel, runEnd, runLabel, shut } from '../run/run.js';
import { armSpell } from './targets.js';
import { say } from '../world/stuff.js';
import { joined, standsIn } from '../world/water.js';

// One class button: slot, name, small text, off, lit, border
export function B(i, n, d, off, on, c) {
  if (game.hero.hang) {
    d = 'climb first';
    c = '';
  }
  const b = $('c' + i);
  b.hidden = false;
  b.innerHTML = n + `<small>${d}</small>`;
  b.disabled = game.over || game.lock || !!game.hero.hang || !game.hero.ap || !!off;
  b.style.borderColor = c || '';
  b.setAttribute('aria-pressed', !!on);
}
export const hud = moment('hud', function () {
  if (!game.fight) return;
  if (game.lookT && game.spell < 0 && !game.lock && !game.kickO) {
    if (game.pan == game.lookT) game.pan = null;
    game.lookT = null;
  }
  const st = u =>
    [
      u.burning && 'burning',
      u.wet && (u.bad ? 'wet (shock or freeze)' : 'wet'),
      u.booze && 'soaked in booze' + (u.bad ? ' (light it)' : ''),
      u.blind &&
        'blinded (hit now' + (game.team.some(q => mag(q) && q.hp > 0 && knows(3)) ? ', or use Shadow)' : ')'),
      u.stun && 'stunned (hit now)',
      u.frozen && 'frozen (shatter)',
      u.slow && 'slowed',
      u.hang && (u.bad ? 'hanging on (any hit drops them)' : 'hanging from the ledge'),
      u.hidden && (u.hidden == 1 ? 'hidden, next attack does triple' : 'hidden in the dark'),
      u == me && me.held && 'staff holds ' + me.held,
      u == me &&
        !u.hidden &&
        has('moth') &&
        me.dark &&
        (inDark(me) ? 'dark here, you’ll hide' : 'too bright to hide'),
      u == me &&
        !has('moth') &&
        me.dark &&
        foes().some(f => f.kind == 'archer') &&
        (shows(me) ? 'too bright here, archers see you' : 'dark here, archers can’t aim'),
      u.guard && 'guarding',
      u.dbl && 'next strike hits double',
      u.trail && 'leaving ' + u.trail,
      u == me && me.cheap && 'next spell ' + me.cheap + ' cheaper',
      u.bad &&
        tied(u) &&
        (tied(u).post
          ? 'chained to a wall, ' + linkOf(u).n + ' turn' + (linkOf(u).n > 1 ? 's' : '')
          : tied(u) == rk()
            ? 'held by ' + (rk() == me ? 'you' : 'Rook')
            : 'chained'),
      u.ready && 'ready',
      u.ward && (u.ward == 'ice' ? 'ice armor' : u.ward == 'reel' ? 'next hit misses' : 'shield up'),
      u.imb && 'hits ' + (u.imb.k == 'fire' ? 'burn' : 'shock') + ' (' + u.imb.n + ' left)',
      u.loot && 'holding a stolen ' + u.loot.n,
      u.bad && u.guarded && u.plan && u.plan.k != 'robbed' && 'watching their pockets',
      game.fuses.some(z => z.u == u) &&
        (game.fuses.some(z => z.u == u && z.n <= 1)
          ? 'carrying a bomb that goes off when you end your turn'
          : 'carrying a bomb'),
      !u.bad && CL(u).st && CL(u).st(u),
      u.pin && 'pinned down',
      u == game.hero &&
        !game.over &&
        mag(game.hero) &&
        foes().some(f => standsIn(game.hero, joined(f.x, f.y))) &&
        'in an enemy’s puddle (Shock hits you too)',
    ]
      .filter(Boolean)
      .join(', ');
  const wt =
    game.wx && !game.over
      ? [
          game.wx.at && 'Lightning will hit the blue spots.',
          game.wx.gust &&
            'A gust will blow everyone ' +
              (game.wx.gust[0]
                ? game.wx.gust[0] > 0
                  ? 'right'
                  : 'left'
                : game.wx.gust[1] > 0
                  ? 'down'
                  : 'up') +
              ' one spot.',
        ]
          .filter(Boolean)
          .join(' ')
      : '';
  const imps = foes().filter(f => f.weak);
  const big = foes().filter(f => !f.weak);
  const notes = [...pals(), ...big]
    .map(u => [u == me ? 'You' : u.bad ? u.tag || KIND[u.kind].tag : u.n, st(u)])
    .filter(a => a[1])
    .map(a => a.join(': '))
    .join('. ');
  $('hud').innerHTML =
    game.team
      .map(
        (u, i) =>
          `<button class="chip" data-u="${i}" aria-pressed="${u == game.hero && game.duo}">${u == me ? 'You' : u.n}${pips(u.hp, u.max, '#e2483a')}${hurtBad(u) ? '<i class="crk"></i><i class="crk"></i>' : ''}<em>${u.hp > 0 ? pips(u.ap, game.duo ? 2 : 3, '#f2d27a') : u.down ? 'down' : 'gone'}</em>${!game.lock && !game.over && (u.inc || u.edge) ? `<strong>${u.hang ? 'falls!' : u.edge ? (u.grabbed || u.hp - u.inc <= 3 ? 'falls!' : 'off the edge!') : '-' + u.inc}</strong>` : ''}</button>`,
      )
      .join('') +
    (rk() && held() ? `<span style="color:#e8b04a">Holding ${held().n}</span>` : '') +
    (wiz() ? `<span>Mana${pips(wiz().mana, 10, '#5b8df0')}</span>` : '') +
    game.team.map(u => (CL(u).bar ? CL(u).bar(u) : '')).join('') +
    game.bones
      .map(
        u =>
          `<span>${u.pet ? 'Your imp' : 'Bones'}${pips(u.hp, u.max, '#8affb8')} ${u.left} turn${u.left > 1 ? 's' : ''}</span>`,
      )
      .join('') +
    (game.over && !foes().length
      ? ''
      : big
          .filter(f => f.kind == 'boss')
          .map(f => `<span>${f.tag || KIND[f.kind].tag}${pips(f.hp, f.max, '#c98a3a')}</span>`)
          .join('')) +
    (!game.over && !game.lock && game.hero.left && !game.hero.hang
      ? `<span class="fs">${game.hero.left} free step${game.hero.left > 1 ? 's' : ''}</span>`
      : '') +
    (game.waiting > 0 && !game.over ? `<span>${game.waiting} more waiting</span>` : '') +
    (wt ? `<b style="color:#9fc0ff">${wt}</b>` : '') +
    (notes && !game.over ? `<b>${notes}</b>` : '');
  {
    const b = $('cxl');
    const go = !game.over && !game.lock;
    const o = go && game.hero.ap <= 0 && game.team.find(u => u != game.hero && u.hp > 0 && u.ap > 0);
    const c = go && (game.kickO || game.spell >= 0);
    b.hidden = !c && !o;
    b.u = c ? null : o || null;
    b.className = c ? '' : 'sw';
    b.textContent = c ? 'Cancel' : o ? 'Play ' + (o == me ? CLS[o.cls].n : o.n) + ' (' + o.ap + ' left)' : '';
  }
  const mt = !mag(game.hero);
  const no = game.over || game.lock || game.hero.hang || !game.hero.ap;
  $('fight').classList.toggle('mate', mt);
  if (mt) for (let i = 0; i < 9; i++) $('c' + i).hidden = true;
  if (mt && CL().hud) CL().hud(no);
  else if (mt && sly(game.hero)) thiefHud(no);
  else if (mt) {
    const hf = held();
    for (const i of [0, 2, 3, 4, 5]) $('c' + i).hidden = false;
    [
      [0, hf ? 'Throw' : 'Hook', hf ? 'aim it' : 'and hold'],
      [1, 'Let go', 'free'],
      [4, 'Chain', 'to a wall'],
      [5, 'Yank', hf ? 'swing them' : 'fly there'],
      [2, 'Sweep', 'around'],
      [3, 'Guard', 'taunt'],
    ].forEach(([i, n, d]) => {
      const b = $('c' + i);
      b.innerHTML = n + `<small>${d}</small>`;
      b.hidden = i == 1 && !hf;
      b.style.borderColor = hf && (i == 0 || i == 4) ? '#e8b04a' : '';
      b.disabled =
        no ||
        (i == 1 && !hf) ||
        (i == 4 && !hf && game.spell != LINK && !foes().some(linkable)) ||
        (i == 2 && (!!hf || !beside().length)) ||
        (i == 3 && game.hero.guard);
      b.setAttribute(
        'aria-pressed',
        (i == 0 && !!(game.kickO && game.kickO.hurl)) ||
          game.spell == [HOOK, -9, -9, -9, LINK, YANK][i] ||
          (i == 3 && !!game.hero.guard),
      );
    });
  } else
    SPELL.forEach((q, i) => {
      const b = $('c' + i);
      b.hidden = !knows(i);
      if (b.hidden) return;
      const p = game.over ? q.b : price(i).c;
      b.innerHTML = q.n + `<small>${p ? p + ' mana' : 'free!'}</small>`;
      b.style.borderColor = p < q.b ? q.c : '';
      b.disabled =
        game.over ||
        game.lock ||
        game.hero.ap < 1 ||
        (i == 8 && (!game.corpses.length || !!game.bones.length));
      b.setAttribute('aria-pressed', game.spell == i);
    });
  if (!mt) driftHud(no);
  const by = game.over ? null : mark();
  const sh = game.over ? [] : beside().filter(f => !f.hang);
  $('stk').innerHTML =
    (by && sly(game.hero) && backTo(by) ? 'Backstab' : 'Strike') +
    '<small>' +
    (by
      ? !strikeDmg(by)
        ? 'blocked'
        : strikeDmg(by) +
          (game.hero == me && me.held
            ? ' + ' + me.held
            : flight1(by, strikeDmg(by))
              ? ', ' + flySays(flight1(by, strikeDmg(by)))
              : ' damage')
      : 'get close') +
    '</small>';
  $('stk').disabled = no || !by;
  if (game.hero.hang) {
    $('stk').innerHTML = 'Climb up<small>2 actions</small>';
    $('stk').disabled = game.over || game.lock || game.hero.ap < 2;
  }
  $('shv').innerHTML =
    'Shove<small>' +
    (!sh.length
      ? 'get close'
      : game.spell == SHOVE && game.shoveTo
        ? 'tap a way'
        : sh.length > 1
          ? 'pick who'
          : 'any way') +
    '</small>';
  $('shv').disabled = no || !sh.length;
  $('shv').setAttribute('aria-pressed', game.spell == SHOVE);
  const hp = !game.over && bodyOf();
  $('hlp').hidden = !hp;
  if (hp) {
    const w = helpWay(hp);
    $('hlp').innerHTML =
      'Help up<small>' +
      (w == 'now' ? '2 actions' : w == 'tired' ? 'needs 2 actions' : w ? 'walk over' : 'too far') +
      '</small>';
    $('hlp').disabled = game.over || game.lock || !!game.hero.hang || !w || w == 'tired';
  }
  $('rdy').innerHTML = 'Ready<small>2 mana</small>';
  $('rdy').disabled = no || game.hero.mana < 2 || !!game.hero.ready;
  $('rdy').hidden = mt;
  $('lmp').hidden =
    mt ||
    !(
      has('moth') ||
      me.dark ||
      foes().some(f => f.kind == 'archer') ||
      (game.run && game.run.items.some(i => i.w == 'dark'))
    );
  $('lmp').innerHTML = 'Lantern<small>' + (me.dark ? 'off' : 'on') + '</small>';
  $('lmp').setAttribute('aria-pressed', !me.dark);
  $('lmp').disabled = game.over || game.lock;
  $('btl').innerHTML = 'Booze<small>' + (game.hero.bottles || 0) + ' left</small>';
  $('btl').disabled = no || !game.hero.bottles;
  $('btl').setAttribute('aria-pressed', game.spell == 9);
  $('end').disabled = game.lock && !game.over;
  $('end').textContent = game.over
    ? game.run
      ? pals().length
        ? LOOT
          ? 'Pick loot'
          : 'Go on'
        : 'What now?'
      : VARY && pals().length
        ? 'Next fight'
        : 'Fight again'
    : 'End turn';
});
// A label over each enemy: their health, and what they're planning if you tap them. While you aim a hook or shove, what that would do.
export const ints = Array.from({ length: 12 }, () => {
  const e = document.createElement('div');
  e.className = 'int';
  e.hidden = true;
  $('tags').before(e);
  return e;
});

$('rn').onclick = () => {
  game.rainK = (game.rainK + 1) % RAIN.length;
  $('rn').textContent = 'Rain: ' + RAIN[game.rainK].n;
  audio();
  setRain();
  if (!game.room.out) say('You’ll hear it on the Bridge.');
};
$('snd').onclick = () => {
  game.snd ^= 1;
  $('snd').setAttribute('aria-pressed', !!game.snd);
  if (game.snd) audio();
  else if (AC) AC.suspend();
};
$('lmp').onclick = () => {
  if (game.lock || game.over) return;
  me.dark ^= 1;
  if (me.hidden) {
  } else game.lamp = me.dark ? 0 : 1;
  for (const e of foes()) if (e.kind == 'archer') e.sure = 0;
  refresh();
};
const gearUi = () => {
  $('gear').innerHTML =
    '<b>Pick what to wear. Take it all if you like.</b>' +
    GEAR.map(
      g => `<button data-k="${g.k}" aria-pressed="${has(g.k)}">${g.n}<small>${g.t}</small></button>`,
    ).join('') +
    '<button data-k="">Done</button>';
  $('gr').textContent = gear.size ? 'Gear (' + gear.size + ')' : 'Gear';
};
gearUi();
$('gr').hidden = !LOOT;
$('gr').onclick = () => {
  gearUi();
  $('gear').hidden = !$('gear').hidden;
};
$('gear').onclick = e => {
  const b = e.target.closest('button');
  if (!b) return;
  const k = b.dataset.k;
  if (!k) {
    $('gear').hidden = true;
    return;
  }
  gear.has(k) ? gear.delete(k) : gear.add(k);
  try {
    localStorage.setItem('gear', JSON.stringify([...gear]));
  } catch {}
  gearUi();
  $('gear').querySelector(`[data-k=${k}]`).focus();
};
$('bk').onclick = () => {
  game.pan = null;
};
$('cxl').onclick = () => {
  const u = $('cxl').u;
  if (u) switchTo(u);
  else calledOff();
};
export const menuOpen = v => {
  $('ex').classList.toggle('open', v);
  $('mn').setAttribute('aria-expanded', v);
  $('mn').textContent = v ? 'Close menu' : 'Menu';
};
$('mn').onclick = () => menuOpen(!$('ex').classList.contains('open'));
$('ex').addEventListener('click', e => {
  if (/^(r\d|t\d|rst|go1?|gb|rg|th|pr)$/.test(e.target.id)) menuOpen(false);
});
$('go').onclick = () => {
  game.run = null;
  startFight(1);
};
$('th').onclick = () => {
  if (game.knowThief) {
    thiefFight();
    return;
  }
  game.knowThief = 1;
  panel(THIEFHOW);
};
$('gb').onclick = () => {
  game.run = null;
  game.ri = rooms.findIndex(q => q.high);
  game.room = rooms[game.ri];
  startFight(1);
};
$('go1').onclick = () => {
  game.run = null;
  startFight(0);
};
$('rch').onclick = () => {
  game.rich = game.rich ? 0 : 1;
  game.fresh = 1;
  game.qual = 2;
  game.slow = 0;
  ui();
};
let sureT = 0;
const unsure = () => {
  clearTimeout(sureT);
  sureT = 0;
  $('quit').textContent = 'Leave';
  $('quit').classList.remove('sure');
};
$('quit').onclick = () => {
  if (!sureT && !game.over) {
    $('quit').textContent = 'Sure?';
    $('quit').classList.add('sure');
    say('Tap it again to leave.' + (game.run ? ' You’ll come back to this same fight, from the start.' : ''));
    sureT = setTimeout(unsure, 5000);
    return;
  }
  unsure();
  Test.quit();
  const w = game.run;
  game.run = null;
  shut();
  if (w) dress();
  load(0);
  runLabel();
};
$('end').onclick = () =>
  game.over ? (Test.live ? Test.next() : game.run ? runEnd() : startFight(game.duo, true)) : pressEnd();
SPELL.forEach((q, i) => ($('c' + i).onclick = () => armSpell(i)));
$('stk').onclick = () => strike();
$('rdy').onclick = ready;
$('hlp').onclick = () => goHelp();
$('hud').onclick = e => {
  const b = e.target.closest('.chip');
  if (b && game.duo) switchTo(game.team[+b.dataset.u]);
};
$('btl').onclick = () => {
  if (game.lock || game.over) return;
  game.spell = game.spell == 9 ? -1 : 9;
  if (game.spell == 9) say('Tap where to throw it.');
  hud();
};
$('shv').onclick = () => {
  const s = beside().filter(f => !f.hang);
  if (game.lock || game.over || !game.hero.ap || !s.length) return;
  game.bigSh = 0;
  game.spell = game.spell == SHOVE ? -1 : SHOVE;
  game.shoveTo = s.length == 1 ? s[0] : null;
  if (game.spell == SHOVE) say(game.shoveTo ? WAY : 'Tap who to shove.');
  hud();
};
