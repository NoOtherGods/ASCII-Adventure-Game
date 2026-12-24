// Who you know so far

import { game } from '../core/game.js';
import { keep1, read1 } from '../core/keep.js';
import { sfx } from '../core/sound.js';
import { $, any } from '../core/util.js';
import { CLS } from '../heroes/heroes.js';
import { load } from '../rooms/load.js';
import { face1, innCard } from './inn.js';
import { panel, shut } from './run.js';
import { store } from './save.js';

// Who you know. The real game starts with three people; the rest are out there, and you only meet them by going out alone
// Dev and the demo have everybody from the start
let LOCKS = /^(next\.)?firelight-rooms\.pages\.dev$/.test(location.hostname) || location.hash == '#locks';
const FIRST3 = ['mage', 'warrior', 'archer'];
const MEET = [
  ['rook', 'thief'],
  ['executioner', 'magnet'],
  ['mimic', 'painter'],
];
const WALK = 2;
export const known = () => {
  const all = Object.keys(CLS);
  if (!LOCKS) return all;
  const k = read1('known');
  return all.filter(c => FIRST3.includes(c) || (Array.isArray(k) && k.includes(c)));
};
export const unmet = () => Object.keys(CLS).filter(c => !known().includes(c));
// Out alone you run into someone new, the simpler ones to play first. If you left with company, you only find people you know
export const stranger = () => {
  const no = unmet();
  if (game.run.solo && !game.run.nu && no.length) {
    const t = MEET.find(t => t.some(c => no.includes(c) && c != game.run.cls));
    if (t) {
      const c = any(t.filter(c => no.includes(c) && c != game.run.cls));
      game.run.nu = { c, left: WALK, fresh: 2 };
      return c;
    }
  }
  return any(known().filter(c => c != game.run.cls));
};
// After each round: how far is home?
export function wayHome(t) {
  const u = game.run.nu;
  if (!u) return '';
  if (u.fresh == 2) {
    u.fresh = 1;
    return '';
  }
  const n = CLS[u.c].n;
  if (game.run.mate != u.c && game.run.cls != u.c) {
    game.run.nu = null;
    game.run.solo = 0;
    t.push(
      n +
        ' didn’t make it home this time. Go out alone again and you might find ' +
        n +
        ', or somebody else.',
    );
    return '';
  }
  if (game.run.n == 10) u.left = u.fresh = 0;
  if (u.fresh) {
    u.fresh = 0;
    t.push(
      (game.run.cls == u.c
        ? 'Get ' + n + ' home, even if it’s just you now.'
        : n + ' owes you one. Get ' + n + ' home and ' + n + ' will stick around.') +
        ' It’s ' +
        u.left +
        ' rounds back.',
    );
    return '';
  }
  if (u.left > 0) u.left--;
  if (u.left > 0) {
    t.push(
      (game.run.cls == u.c ? 'Keep going.' : n + ' is still with you.') + ' One more round and you’re home.',
    );
    return '';
  }
  t.push('You can see the inn from here.');
  return `<button data-i="nuhome" class="hot1">Take ${n} home</button>`;
}
function madeIt(c) {
  const k = known();
  if (!k.includes(c)) keep1('known', [...k, c]);
  const o = read1('inn');
  keep1('inn', [c, ...(Array.isArray(o) ? o : []).filter(q => q != c)]);
  game.run = null;
  store();
  shut();
  load(0);
  sfx('win');
  const left = unmet().length;
  panel(
    `<h2>${CLS[c].n} made it home!</h2><div class="cards inn">${innCard(c, 'hi:' + c)}</div><p>You can go out as ${CLS[c].n} now, or bring ${CLS[c].n} with you.</p>${left ? `<p class="note">${left} more ${left > 1 ? 'people are' : 'person is'} still out there somewhere.</p>` : '<p class="note">That’s everybody. The inn is full.</p>'}<div class="row"><button data-i="hi:${c}">Go out as ${CLS[c].n}</button><button data-i="leave">Stay a while</button></div>`,
  );
}
const HINTS = [
  'There are a few empty chairs in here. Maybe somebody’s out there on their own.',
  'People who go out alone don’t always come back alone.',
  'You might meet somebody new if you go out by yourself.',
];
export const hint = () => (LOCKS && unmet().length ? HINTS[(read1('hintn') || 0) % 3] : '');
export const strangers = () => {
  const l = unmet();
  return l.length
    ? `<div class="unmet" aria-label="${l.length} people you haven’t met"><span>${l.map(c => `<img src="${face1(c)}" alt="">`).join('')}</span><small>${hint()}</small></div>`
    : '';
};
{
  const s = document.createElement('style');
  s.textContent =
    '.unmet{display:flex;align-items:center;gap:12px;margin:8px 0;padding:8px 10px;border:2px dashed #4a3a34;text-align:left}.unmet span{display:flex;flex:none}.unmet img{width:30px;height:36px;object-fit:contain;image-rendering:pixelated;filter:brightness(0) drop-shadow(0 0 1px #c8842e);margin-right:-5px}.unmet small{font-size:15px;line-height:1.25;color:#e8c890}#loot .solo{border-color:#c8842e}#loot .hot1{background:var(--hot);color:#1c0d08}';
  document.head.append(s);
}
$('loot').addEventListener(
  'click',
  e => {
    const b = e.target.closest('button');
    if (b && b.dataset.i == 'nuhome' && game.run && game.run.nu) {
      e.stopImmediatePropagation();
      madeIt(game.run.nu.c);
    }
  },
  true,
);
