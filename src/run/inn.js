// Who you are tonight, and who comes with you

import { bodyFace } from '../art/bodies.js';
import { spr } from '../art/sprites.js';
import { SHOW } from '../core/flags.js';
import { game } from '../core/game.js';
import { keep1, read1 } from '../core/keep.js';
import { $, any, shuf } from '../core/util.js';
import { startFight } from '../fight/deal.js';
import { CLS } from '../heroes/heroes.js';
import { THIEFHOW } from '../heroes/thief.js';
import { rooms } from '../rooms/big.js';
import { load } from '../rooms/load.js';
import { known, strangers, unmet } from './known.js';
import { beginRun, newRun, panel, shut } from './run.js';
import { store } from './save.js';
import { Title } from '../ui/menu.js';
import { say } from '../world/stuff.js';

// The inn: who you are tonight, and who comes with you
export const faces = {};
export const face1 = c => {
  if (faces[c]) return faces[c];
  if (SHOW.bodies) return (faces[c] = bodyFace(c));
  const k = document.createElement('canvas');
  k.width = 16;
  k.height = 20;
  const x = k.getContext('2d');
  const d = x.createImageData(16, 20);
  const q = CLS[c].row * 20;
  for (let y = 0; y < 20; y++)
    for (let i = 0; i < 64; i++) d.data[y * 64 + i] = spr[((q + y) * 64 + (i >> 2)) * 4 + (i & 3)];
  x.putImageData(d, 0, 0);
  return (faces[c] = k.toDataURL());
};
export const innCard = (c, k, on) =>
  `<button data-i="${k}" aria-pressed="${!!on}"><img class="ic face" src="${face1(c)}" alt=""><b>${CLS[c].role} <i style="color:${CLS[c].c}">${CLS[c].n}</i></b><small>${CLS[c].big}</small></button>`;
// The same three are sitting there until you actually go out
const crowd = () => {
  let o = read1('inn');
  const all = known();
  if (!Array.isArray(o) || o.some(c => !all.includes(c)) || all.some(c => !o.includes(c))) {
    o = shuf(all.slice());
    keep1('inn', o);
  }
  return o;
};
const offers = c =>
  crowd()
    .filter(q => q != c)
    .slice(0, 3);
let innMe = 'mage';
export function inn() {
  game.run = null;
  if (game.ri || game.fight) load(0);
  panel(
    `<h2>Who are you tonight?</h2><div class="cards inn">${known()
      .map(c => innCard(c, 'me:' + c))
      .join('')}</div>${strangers()}<div class="row stick"><button data-i="leave">Not now</button></div>`,
    'pick',
  );
}
function innMate() {
  panel(
    `<h2>You’re the ${CLS[innMe].role}. Who’s coming with you?</h2><div class="cards inn">${offers(innMe)
      .map(c => innCard(c, 'with:' + c))
      .join(
        '',
      )}</div>${unmet().length ? strangers() : '<p class="note">These three stay until you’ve gone out.</p>'}<div class="row stick"><button data-i="with:"${unmet().length ? ' class="solo"' : ''}>Go alone<small>${unmet().length ? 'harder, but you might meet someone new' : 'much harder, until you meet someone'}</small></button><button data-i="inn">Back</button></div>`,
    'pick',
  );
}
export const howOf = c => (c == 'thief' ? THIEFHOW.match(/<div class="how">(.*?)<\/div>/)[1] : CLS[c].how);
const howCard = (l, go) =>
  panel(
    l
      .map(
        c =>
          `<h2>${CLS[c].n}, the ${CLS[c].role}</h2><div class="how">${l.length < 2 ? howOf(c).replace(/<p><b>Cover.*?<\/p>/, '') : howOf(c)}</div>`,
      )
      .join('') +
      `<div class="row stick"><button data-i="${go}">Let’s go</button><button data-i="${go == 'prgo' ? 'prac' : 'inn'}">Back</button></div>`,
  );
// Practice: any two people, any room
let pr = { me: 'mage', with: 'rook', ri: -1 };
{
  const q = read1('practice');
  if (q && CLS[q.me]) pr = q;
}
function practice() {
  const L = known();
  if (!L.includes(pr.me)) pr.me = 'mage';
  if (pr.with && (!L.includes(pr.with) || pr.with == pr.me)) pr.with = L.find(c => c != pr.me);
  const row1 = (k, sel, l) =>
    `<div class="cards mini">${l.map(c => `<button data-i="${k}:${c}" aria-pressed="${sel == c}">${c ? `<img class="face" src="${face1(c)}" alt="">${CLS[c].role}` : 'Nobody'}</button>`).join('')}</div>`;
  const y = $('loot').scrollTop;
  panel(
    `<h2>Practice fight</h2><p>You are</p>${row1('pm', pr.me, L)}<p>With</p>${row1('pw', pr.with || '', [...L.filter(c => c != pr.me), ''])}<p>Where</p><div class="cards mini">${[
      -1,
      ...rooms.keys(),
    ]
      .filter(i => i < 0 || rooms[i].fight)
      .map(
        i =>
          `<button data-i="pn:${i}" aria-pressed="${pr.ri == i}">${i < 0 ? 'Anywhere' : rooms[i].name}</button>`,
      )
      .join(
        '',
      )}</div><div class="row stick"><button data-i="prgo">Fight</button><button data-i="prhow">How they play</button><button data-i="leave">Not now</button></div>`,
    'pick',
  );
  $('loot').scrollTop = y;
}
function prFight() {
  keep1('practice', pr);
  shut();
  game.run = null;
  game.mine = pr.me;
  game.who2 = pr.with || 'rook';
  const l = [...rooms.keys()].filter(i => rooms[i].fight);
  game.ri = pr.ri < 0 ? any(l) : pr.ri;
  game.room = rooms[game.ri];
  startFight(!!pr.with);
}
$('pr').onclick = practice;
$('loot').addEventListener(
  'click',
  e => {
    const b = e.target.closest('button');
    if (!b) return;
    const i = b.dataset.i || '';
    const [k, v] = i.split(':');
    const f = {
      me() {
        innMe = v;
        innMate();
      },
      with() {
        innWith = v;
        howCard(v ? [innMe, v] : [innMe], 'out');
      },
      inn,
      out() {
        keep1('inn');
        keep1('hintn', (read1('hintn') || 0) + 1);
        beginRun({ cls: innMe, mate: innWith || null, solo: innWith ? 0 : 1 });
      },
      prac: practice,
      prgo: prFight,
      prhow() {
        howCard(pr.with ? [pr.me, pr.with] : [pr.me], 'prgo');
      },
      pm() {
        pr.me = v;
        practice();
      },
      pw() {
        pr.with = v;
        practice();
      },
      pn() {
        pr.ri = +v;
        practice();
      },
      tnew() {
        shut();
        Title.leave(newRun);
      },
      home10() {
        game.run = null;
        store();
        shut();
        load(0);
        say('Home, all in one piece.');
      },
      carry() {
        game.run.carry = +v;
        store();
        for (const q of $('loot').querySelectorAll('[data-i^=carry]')) q.setAttribute('aria-pressed', q == b);
      },
      hi() {
        innMe = v;
        innMate();
      },
    }[k];
    if (f) {
      e.stopImmediatePropagation();
      f();
    }
  },
  true,
);
let innWith = '';
