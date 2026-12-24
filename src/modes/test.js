// Today's test

import { game } from '../core/game.js';
import { keep1, read1 } from '../core/keep.js';
import { audio } from '../core/sound.js';
import { Track } from '../core/track.js';
import { $, any, shuf } from '../core/util.js';
import { startFight } from '../fight/deal.js';
import { pals } from '../fight/units.js';
import { CLS } from '../heroes/heroes.js';
import { rooms } from '../rooms/list.js';
import { load } from '../rooms/load.js';
import { howOf } from '../run/inn.js';
import { panel, shut } from '../run/run.js';
import { Title } from '../ui/menu.js';

// Today's test: two people, three short fights, on the dev link only. Every fight there is written down so it can be talked about later
export const Test = (() => {
  const DEV = /^night\.|^localhost$/.test(location.hostname) || location.protocol == 'file:';
  const EASY = [
    ['bandit', 'hound'],
    ['hound', 'hound'],
    ['archer', 'hound'],
    ['shield', 'leech'],
  ];
  const MID = [
    ['bandit', 'archer'],
    ['shield', 'caller'],
    ['lamp', 'bandit'],
    ['hound', 'hound', 'hound'],
    ['bandit', 'leech'],
  ];
  const HARD = [
    ['captain', 'hound'],
    ['bandit', 'caller'],
    ['shield', 'archer', 'hound'],
    ['captain', 'archer'],
    ['bandit', 'shield'],
  ];
  let cur = null;
  let live = false;
  const day = () => {
    const d = new Date();
    return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate();
  };
  // People you've tested least come up first, so everyone gets a turn
  function pick() {
    const seen = read1('tseen') || {};
    const L = shuf(Object.keys(CLS)).sort((a, b) => (seen[a] || 0) - (seen[b] || 0));
    const who = [L[0], L[1]];
    const R = shuf([...rooms.keys()].filter(i => rooms[i].fight && i != 9)).slice(0, 3);
    return {
      id: Date.now().toString(36),
      day: day(),
      who,
      i: 0,
      f: [any(EASY), any(MID), any(HARD)].map((g, i) => ({ ri: R[i], g })),
      res: [],
    };
  }
  const keep = () => keep1('ttest', cur);
  function intro1() {
    audio();
    cur = read1('ttest');
    if (!cur || cur.i > 2 || cur.day != day() || cur.who.some(c => !CLS[c])) {
      cur = pick();
      keep();
    }
    const [a, b] = cur.who;
    panel(
      `<h2>Today’s test</h2><p>${CLS[a].n} and ${CLS[b].n}. ${cur.i ? 'You’re on fight ' + (cur.i + 1) + ' of 3.' : 'Three short fights, about 10 minutes.'} Then tell Claude you played it.</p>` +
        [a, b]
          .map(c => `<h2>${CLS[c].n}, the ${CLS[c].role}</h2><div class="how">${howOf(c)}</div>`)
          .join('') +
        `<p class="note">What you do in these fights is saved so Claude can ask you about it.</p><div class="row stick"><button data-i="ttgo">Start fight ${cur.i + 1}</button><button data-i="tthome">Not now</button></div>`,
    );
  }
  function go() {
    shut();
    const f = cur.f[cur.i];
    game.run = null;
    game.mine = cur.who[0];
    game.who2 = cur.who[1];
    game.ri = f.ri;
    game.room = rooms[game.ri];
    live = true;
    game.stageG = f.g;
    try {
      startFight(1);
    } finally {
      game.stageG = null;
    }
    $('ttl').textContent = 'Fight ' + (cur.i + 1) + ' of 3 · ' + game.room.name;
  }
  function next() {
    if (!live || !cur || !$('loot').hidden) return;
    live = false;
    const won = !!pals().length;
    cur.res.push(won ? 'Won' : 'Lost');
    cur.i++;
    keep();
    if (cur.i < 3) {
      panel(
        `<h2>${won ? 'You won that one.' : 'They got you.'}</h2><p>${won ? '' : 'That’s fine, the test keeps going. '}Everyone’s healed up. Fight ${cur.i + 1} of 3 is next.</p><div class="row"><button data-i="ttgo">Next fight</button><button data-i="tthome">Stop here</button></div>`,
      );
      return;
    }
    const s = read1('tseen') || {};
    for (const c of cur.who) s[c] = (s[c] || 0) + 1;
    keep1('tseen', s);
    panel(
      `<h2>That’s the test.</h2><p>${cur.res.map((r, i) => 'Fight ' + (i + 1) + ': ' + r).join('<br>')}</p><p id="tsv"></p><div class="row"><button data-i="ttnew">Another test</button><button data-i="tthome">Back to the menu</button></div>`,
    );
    note();
  }
  const note = sent => {
    const e = $('tsv');
    if (e)
      e.textContent = !Track.on()
        ? 'Saving is off in Options, so Claude can’t see these fights.'
        : !Track.waiting
          ? 'Saved. Go tell Claude you played it.'
          : sent
            ? 'Couldn’t save yet. It’ll try again next time you’re online.'
            : 'Saving your fights…';
  };
  if (DEV) {
    const b = document.createElement('button');
    b.id = 'ttest';
    b.textContent = 'Today’s Test';
    $('tnew').before(b);
    b.onclick = intro1;
    Track.tag = () => (live ? { id: cur.id, n: cur.i + 1 } : null);
    Track.told = note;
    $('loot').addEventListener(
      'click',
      e => {
        const b = e.target.closest('button');
        const i = b && b.dataset.i;
        if (!/^tt(go|new|home)$/.test(i || '')) return;
        e.stopImmediatePropagation();
        if (i == 'ttgo') Title.on ? Title.leave(go) : go();
        else if (i == 'ttnew') {
          cur = null;
          keep1('ttest', null);
          intro1();
        } else {
          shut();
          live = false;
          if (!Title.on) {
            load(0);
            Title.open();
          }
        }
      },
      true,
    );
  }
  return {
    over() {
      Track.over();
      if (live) setTimeout(next, 1600);
    },
    next,
    get live() {
      return live;
    },
    quit() {
      live = false;
    },
    get rec() {
      return Track.rec;
    },
    DEV,
  };
})();
