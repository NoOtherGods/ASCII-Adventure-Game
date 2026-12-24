// Vesper: calls a number

import { tallOf } from '../art/bodies.js';
import { dot } from '../art/effects.js';
import { SP, skin } from '../art/sprites.js';
import { game } from '../core/game.js';
import { ox } from '../core/loop.js';
import { beat, sfx } from '../core/sound.js';
import { me } from '../core/state.js';
import { $ } from '../core/util.js';
import { blocked, clang } from '../enemies/kinds.js';
import { anim, wait } from '../fight/clock.js';
import { hurt, pop } from '../fight/hurt.js';
import { inPath, los, shows } from '../fight/sight.js';
import { beside } from '../fight/strike.js';
import { doAct, reveal } from '../fight/turn.js';
import { foes, gap, look } from '../fight/units.js';
import { T2, cap1 } from '../fight/words.js';
import { CLS } from './heroes.js';
import { imbHit } from './mage.js';
import { swings } from './warrior.js';
import { B, hud } from '../ui/hud.js';
import { flash, say } from '../world/stuff.js';

// Vesper, the Executioner: calls a number. Land someone on it exactly and they're done
skin(
  94,
  {
    ...SP,
    h: [62, 56, 82],
    H: [112, 104, 142],
    s: [34, 30, 44],
    r: [150, 30, 52],
    R: [220, 60, 80],
    c: [70, 62, 92],
    C: [116, 106, 146],
    b: [44, 36, 40],
    g: [226, 226, 236],
    l: [44, 40, 52],
    o: [26, 22, 30],
  },
  (q, i) => (i >= 5 && i <= 7 ? q.replace(/e/g, 'g') : q),
);
// The boss is too big to drop in one go: landing on the number costs him this much instead, once a turn
const BITE = 6;
export const AXE = 41;
const NICK = 42;
export const AXR = 112;
const vesper = () => game.team.find(u => u.cls == 'executioner' && u.hp > 0);
export function onNumber(u) {
  const v = vesper();
  if (!v || !u.bad || u.hp <= 0 || u.hp != v.num || game.over || (u.kind == 'boss' && v.bit)) return false;
  const big = u.kind == 'boss' && u.hp > BITE;
  v.cnt = (v.cnt || 0) + 1;
  const x = u.x;
  const y = u.y;
  if (!v.up) {
    v.up = 1;
    v.max2 = Math.min(12, v.max2 + 1);
  }
  pop(x, y - 20, String(v.num) + '!', '#ffffff', 1);
  beat(1, x, y);
  game.shake = 14;
  flash.push({ x, y, i: 7, w: 1 });
  sfx('bell', x);
  sfx('boom', x);
  swings.push({ x, y, A: -Math.PI / 2, t: 0, n: 12 });
  if (!v.paid && game.myTurn) {
    v.paid = 1;
    v.ap++;
    pop(v.x, v.y - 6, '+1 action', '#ffe08a');
  }
  if (big) {
    v.bit = 1;
    u.hp -= BITE;
    pop(u.x, u.y - 8, '-' + BITE, '#ffe08a', 1);
    say(T2(v, 'You call it. ', '% calls it. ') + 'The ringleader takes ' + BITE + ' and stays standing.');
    return true;
  }
  say(T2(v, 'You call it. ', '% calls it. ') + cap1(u.n) + ' was on ' + v.num + '.');
  u.hp = 0;
  return true;
}
const chop = (f, n, why) => {
  if (blocked(f, game.hero.x, game.hero.y)) {
    clang(f);
    return;
  }
  hurt(f, n + (f.frozen ? 4 : 0), why);
  f.frozen = 0;
  imbHit(game.hero, f);
};
export function nick(f) {
  if (!f || !f.bad || gap(f, game.hero.tx, game.hero.ty) > 1) {
    say('Tap someone right next to Vesper.');
    return;
  }
  game.spell = -1;
  doAct(async () => {
    const h = game.hero;
    const a = h.x;
    const b = h.y;
    reveal();
    h.locked = 1;
    look(h, f.x - a, f.y - b);
    await anim(0.12, k => {
      const q = Math.sin(k * 3.14) * 0.3;
      h.x = a + (f.x - a) * q;
      h.y = b + (f.y - b) * q;
    });
    h.x = a;
    h.y = b;
    chop(f, 1, 'Just a nick.');
    await wait(0.15);
  });
}
export function cleave() {
  const l = beside();
  if (!l.length) {
    say('Nobody next to Vesper.');
    return;
  }
  doAct(async () => {
    const h = game.hero;
    reveal();
    h.locked = 1;
    sfx('whoosh', h.x);
    for (let i = 0; i < 4; i++) swings.push({ x: h.x, y: h.y, A: (i * Math.PI) / 2, t: -i * 0.03, n: 4 });
    await wait(0.14);
    game.shake = 5;
    for (const f of l) if (!game.over && f.hp > 0) chop(f, 2, 'The axe goes all the way round.');
    await wait(0.2);
  });
}
export function axe(f) {
  if (!f || !f.bad) {
    say('Tap an enemy.');
    return;
  }
  if (Math.hypot(f.x - game.hero.x, f.y - game.hero.y) > AXR) {
    say('Too far away.');
    return;
  }
  if (!los(game.hero, f)) {
    say('Something is in the way.');
    return;
  }
  game.spell = -1;
  doAct(async () => {
    const h = game.hero;
    reveal();
    h.locked = 1;
    look(h, f.x - h.x, f.y - h.y);
    sfx('whoosh', h.x);
    const u = inPath(h, f);
    const d = Math.hypot(u.x - h.x, u.y - h.y);
    axeFx = { x: h.x, y: h.y - 9, a: 0 };
    await anim(Math.max(0.12, d / 260), k => {
      axeFx = { x: h.x + (u.x - h.x) * k, y: h.y - 9 + (u.y - h.y) * k - Math.sin(k * 3.14) * 6, a: k * 16 };
    });
    if (u.bad) chop(u, 2, 'The hatchet finds ' + u.n + '.');
    else say((u == me ? 'You’re' : u.n + ' is') + ' in the way. Vesper pulls the throw.');
    const X = u.x;
    const Y = u.y;
    await anim(0.18, k => {
      axeFx = { x: X + (h.x - X) * k, y: Y - 9 + (h.y - Y) * k, a: 16 + k * 12 };
    });
    axeFx = null;
    await wait(0.1);
  });
}
let axeFx = null;
CLS.executioner = {
  pow: 1.32,
  n: 'Vesper',
  role: 'Executioner',
  hp: 10,
  row: 94,
  c: '#e6e2f0',
  tool: 'the axe',
  big: 'Calls a number. Anyone left on exactly that much health dies.',
  how: '<p><b>Number</b> Free. Pick it before your first hit of the turn. Any hit, by anyone, that leaves an enemy on exactly that number finishes them. It starts at 4 at most, and the first execution each turn lets it go 1 higher.</p><p>The first execution each turn gives back an action.</p><p><b>Nick</b> 1 damage. <b>Cleave</b> 2 to everyone beside you. <b>Hatchet</b> 2 from a distance. <b>Strike</b> 3.</p><p>The boss is too big to drop in one go. Landing on the number costs him 6 instead, once a turn.</p><p>It’s all sums. Fire, friends and walls count too.</p>',
  init: u => {
    u.num = 3;
    u.max2 = 4;
    u.up = 0;
    u.locked = 0;
    u.paid = 0;
    u.bit = 0;
  },
  turn: u => {
    u.up = 0;
    u.locked = 0;
    u.paid = 0;
    u.bit = 0;
  },
  str: () => 3,
  up: u => 'Vesper is up. The number is ' + u.num + '.',
  st: u => 'number ' + u.num,
  hud() {
    B(0, 'Number ' + game.hero.num, game.hero.locked ? 'set this turn' : 'tap to change', 0, 0, '#ffffff');
    if (!game.lock && !game.over) $('c0').disabled = !!game.hero.locked;
    B(1, 'Nick', '1 damage', !beside().length, game.spell == NICK);
    B(4, 'Cleave', '2 around', !beside().length);
    B(5, 'Hatchet', '2, throw', 0, game.spell == AXE);
  },
  arm(i) {
    if (i == 0) {
      if (game.hero.locked) {
        say('The number’s set until next turn.');
        return;
      }
      game.hero.num = (game.hero.num % game.hero.max2) + 1;
      sfx('step', game.hero.x);
      const h = foes().filter(f => [1, 2, 3].includes(f.hp - game.hero.num)).length;
      say(
        'The number is ' +
          game.hero.num +
          '. ' +
          (h
            ? h + ' of them ' + (h > 1 ? 'are' : 'is') + ' one hit away from it.'
            : 'Nobody is one hit away from it yet.'),
      );
      hud();
      return;
    }
    if (i == 4) {
      cleave();
      return;
    }
    if (i == 1) {
      const l = beside();
      if (l.length == 1) {
        nick(l[0]);
        return;
      }
    }
    const k = i == 1 ? NICK : AXE;
    game.spell = game.spell == k ? -1 : k;
    if (game.spell == k) say(k == NICK ? 'Tap who to nick.' : 'Tap who to throw at.');
    hud();
  },
  tap(f) {
    game.spell == NICK ? nick(f) : axe(f);
  },
  says: u => {
    if (!u.bad) return '';
    const n = game.spell == NICK ? 1 : 2;
    if (
      game.spell == NICK
        ? gap(u, game.hero.tx, game.hero.ty) > 1
        : Math.hypot(u.x - game.hero.x, u.y - game.hero.y) > AXR
    )
      return '';
    return u.hp - n == game.hero.num
      ? u.kind == 'boss' && game.hero.num > BITE
        ? game.hero.bit
          ? u.hp + ' to ' + (u.hp - n)
          : 'BIG HIT, ' + (n + BITE)
        : u.kind == 'boss' && game.hero.bit
          ? u.hp + ' to ' + (u.hp - n)
          : 'EXECUTE'
      : u.hp + ' to ' + Math.max(0, u.hp - n);
  },
  range: () => (game.spell == AXE ? AXR : 26),
  gear(u, x, y) {
    dot(x, y - 9, 1, 14, '#6a4a34');
    dot(x - 3, y - 10, 3, 6, '#c8ccd8');
    dot(x - 4, y - 9, 1, 4, '#ffffff');
    dot(x + 1, y - 9, 2, 3, '#8a90a2');
  },
  over(u, list, t) {
    list.push({
      y: 998,
      f: () => {
        const F = '7px ui-monospace,Menlo,monospace';
        ox.textAlign = 'center';
        for (const f of foes()) {
          if (f.hang || !shows(f)) continue;
          const d = f.hp - u.num;
          const on = d > 0 && d <= 3 && !game.over && !(f.kind == 'boss' && u.bit);
          if (!on) continue;
          const x = f.x | 0;
          const y = (f.y - (tallOf(f) + 7)) | 0;
          ox.fillStyle = '#0c0a14';
          ox.fillRect(x - 5, y - 5, 11, 9);
          ox.fillStyle = ((t * 3) | 0) % 2 ? '#ffffff' : '#ffd27a';
          ox.font = F;
          ox.fillText('-' + d, x + 0.5, y + 2);
        }
        ox.textAlign = 'start';
        if (axeFx) {
          const c = Math.cos(axeFx.a);
          const s = Math.sin(axeFx.a);
          for (let i = -4; i <= 4; i++) dot(axeFx.x + c * i, axeFx.y + s * i, 1, 1, '#6a4a34');
          dot(axeFx.x + c * 4 - 1, axeFx.y + s * 4 - 1, 4, 4, '#e8ecf6');
        }
      },
    });
  },
};
