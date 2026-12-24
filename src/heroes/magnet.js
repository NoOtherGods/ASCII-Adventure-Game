// Juno: plus and minus

import { tallOf } from '../art/bodies.js';
import { dot, vfx } from '../art/effects.js';
import { SP, skin } from '../art/sprites.js';
import { game } from '../core/game.js';
import { ox } from '../core/loop.js';
import { beat, sfx } from '../core/sound.js';
import { $ } from '../core/util.js';
import { anim, wait } from '../fight/clock.js';
import { hurt, pop } from '../fight/hurt.js';
import { push } from '../fight/push.js';
import { los } from '../fight/sight.js';
import { beside } from '../fight/strike.js';
import { doAct, reveal } from '../fight/turn.js';
import { foes, gap, look } from '../fight/units.js';
import { cap1 } from '../fight/words.js';
import { CLS } from './heroes.js';
import { B, hud } from '../ui/hud.js';
import { flash, say, sparks } from '../world/stuff.js';
import { bolt } from '../world/water.js';

// Juno, the Magnet: marks people plus or minus. Opposites slam together, matches fly apart
skin(88, {
  ...SP,
  h: [230, 232, 240],
  H: [255, 255, 255],
  s: [172, 120, 88],
  r: [196, 40, 48],
  R: [250, 96, 88],
  c: [60, 70, 104],
  C: [104, 122, 170],
  b: [54, 46, 58],
  g: [120, 190, 255],
  l: [58, 64, 88],
  o: [38, 38, 52],
});
const PLUS = 38;
const MINUS = 39;
export const FLIP = 40;
export const MGR = 130;
const MC = { 1: ['#ff5a4a', '#ffd0c4'], [-1]: ['#4aa0ff', '#cfe6ff'] };
export const marked = () => foes().filter(u => u.mag && !u.hang);
// Who snaps to who
export function snapPlan() {
  const M = marked();
  const used = new Set();
  const pairs = [];
  const apart = [];
  const lone = [];
  const D = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  const c = [];
  for (const a of M) for (const b of M) if (a.mag > 0 && b.mag < 0) c.push([a, b, D(a, b)]);
  c.sort((p, q) => p[2] - q[2]);
  for (const [a, b] of c)
    if (!used.has(a) && !used.has(b)) {
      used.add(a).add(b);
      pairs.push([a, b]);
    }
  const rest = M.filter(u => !used.has(u));
  for (const u of rest) {
    const o = M.filter(v => v != u && v.mag == u.mag).sort((p, q) => D(u, p) - D(u, q))[0];
    o ? apart.push([u, o]) : lone.push(u);
  }
  return { pairs, apart, lone };
}
export const dirTo = (a, b) => Math.atan2(b.y - a.y, b.x - a.x);
export const slamFor = (a, b) => Math.min(5, 2 + Math.max(0, gap(a, b.tx, b.ty) - 1));
export function markMag(u, s) {
  if (!u || !u.bad || Math.hypot(u.x - game.hero.x, u.y - game.hero.y) > MGR) {
    say(u ? 'Too far away.' : 'Tap an enemy.');
    return;
  }
  if (!los(game.hero, u)) {
    say('Something is in the way.');
    return;
  }
  game.spell = -1;
  doAct(async () => {
    const h = game.hero;
    const l = foes().filter(f => gap(f, u.tx, u.ty) <= 1 && !f.hang);
    reveal();
    look(h, u.x - h.x, u.y - h.y);
    sfx('shock', h.x);
    const q = vfx('lance', h.x, h.y - 9, 9, { dir: dirTo(h, u) });
    await anim(0.16, k => {
      q.x = h.x + (u.x - h.x) * k;
      q.y = h.y - 9 + (u.y - h.y) * k;
    });
    q.l = 0;
    vfx('ring', u.x, u.y, 0.35, { p: s > 0 ? 'fire' : 'bolt', r: 26 });
    for (const f of l) {
      f.mag = s;
      pop(f.x, f.y - 10, s > 0 ? '+' : '−', MC[s][0], 1);
      sparks(f.x, f.y - 9, 8, 40);
    }
    say(
      (l.length > 1 ? l.length + ' of them are ' : cap1(u.n) + ' is ') + (s > 0 ? 'plus' : 'minus') + ' now.',
    );
    await wait(0.2);
  });
}
export function flipMag(u) {
  if (!u || !u.mag) {
    say('Tap someone who’s marked.');
    return;
  }
  u.mag = -u.mag;
  sfx('step', u.x);
  pop(u.x, u.y - 10, u.mag > 0 ? '+' : '−', MC[u.mag][0], 1);
  sparks(u.x, u.y - 9, 8, 40);
  hud();
}
export function snapAll() {
  const P0 = snapPlan();
  if (!marked().length) {
    say('Nobody is marked yet.');
    return;
  }
  doAct(async () => {
    const h = game.hero;
    reveal();
    sfx('shock', h.x);
    vfx('ring', h.x, h.y - 6, 0.5, { p: 'bolt', r: 70 });
    game.shake = 4;
    await wait(0.2);
    for (const [a, b] of P0.pairs) {
      if (game.over) return;
      if (a.hp <= 0 || b.hp <= 0 || a.hang || b.hang) continue;
      const d0 = gap(a, b.tx, b.ty);
      const n = slamFor(a, b);
      bolt(a.x, a.y - 9, b.x, b.y - 9, 0.3);
      const s1 = Math.floor((d0 - 1) / 2);
      if (s1 > 0) {
        await push(a, 0, 0, s1, 1, dirTo(a, b));
        if (game.over) return;
      }
      if (a.hp > 0 && b.hp > 0 && !a.hang && gap(a, b.tx, b.ty) > 1) {
        await push(b, 0, 0, gap(a, b.tx, b.ty) - 1, 1, dirTo(b, a));
        if (game.over) return;
      }
      if (a.hp <= 0 || b.hp <= 0 || a.hang || b.hang || gap(a, b.tx, b.ty) > 2) continue;
      const x = (a.x + b.x) / 2;
      const y = (a.y + b.y) / 2 - 8;
      game.shake = 8;
      sfx('clang', x);
      sfx('big', x);
      flash.push({ x, y, i: 4, w: 1 });
      vfx('star', x, y, 0.35, { p: 'bolt', r: 22, n: 10 });
      if (n > 3) beat(0.4, x, y);
      const ax = a.x;
      const ay = a.y;
      const bx = b.x;
      const by = b.y;
      await anim(0.12, k => {
        const q = Math.sin(k * 3.14) * 0.35;
        a.x = ax + (bx - ax) * q;
        a.y = ay + (by - ay) * q;
        b.x = bx - (bx - ax) * q;
        b.y = by - (by - ay) * q;
      });
      a.x = ax;
      a.y = ay;
      b.x = bx;
      b.y = by;
      hurt(a, n, cap1(a.n) + ' and ' + b.n + ' slam together.');
      if (!game.over) hurt(b, n);
    }
    for (const [u, o] of P0.apart)
      if (!game.over && u.hp > 0 && !u.hang)
        await push(u, 0, 0, 3, 1, dirTo(o.x == u.x && o.y == u.y ? h : o, u));
    for (const u of P0.lone)
      if (!game.over && u.hp > 0 && !u.hang) {
        const d = gap(u, h.tx, h.ty);
        if (u.mag < 0) {
          if (d > 1) await push(u, 0, 0, d - 1, 1, dirTo(u, h));
          if (!game.over && u.hp > 0 && gap(u, h.tx, h.ty) <= 1) {
            hurt(u, 2, cap1(u.n) + ' flies over and hits Juno’s boots.');
          }
        } else await push(u, 0, 0, 4, 1, dirTo(h, u));
      }
    await wait(0.2);
  });
}
export function repel() {
  const l = beside().filter(f => !f.hang);
  if (!l.length) {
    say('Nobody next to Juno.');
    return;
  }
  doAct(async () => {
    const h = game.hero;
    reveal();
    sfx('whoosh', h.x);
    vfx('ring', h.x, h.y, 0.4, { p: 'bolt', r: 40 });
    game.shake = 5;
    for (const f of l)
      if (!game.over && f.hp > 0) {
        if (f.kind == 'shield') f.open = 1;
        hurt(f, 1, 'Everyone gets thrown back.');
        if (!game.over && f.hp > 0) await push(f, Math.sign(f.tx - h.tx), Math.sign(f.ty - h.ty), 3);
      }
    await wait(0.15);
  });
}
CLS.magnet = {
  pow: 0.93,
  n: 'Juno',
  role: 'Magnet',
  hp: 9,
  row: 88,
  c: '#8fc4ff',
  tool: 'the gauntlet',
  big: 'Marks people plus or minus, then lets them find each other.',
  how: '<p><b>Plus</b> and <b>Minus</b> mark someone, and anyone right beside them.</p><p><b>Snap</b> Opposites fly together and slam: 2 damage, and 1 more for every spot between them, up to 5. Matches fly apart.</p><p>A single minus flies to Juno. A single plus flies away.</p><p><b>Flip</b> Swap someone’s mark. Free, once a turn.</p><p><b>Repel</b> Throw everyone beside Juno back 3.</p>',
  init: u => {
    u.flp = 0;
  },
  turn: u => {
    u.flp = 0;
  },
  str: () => 2,
  up: () => 'Juno is up. ' + (marked().length ? 'Marks are on.' : 'Mark somebody.'),
  hud() {
    const p = snapPlan();
    const n = p.pairs.reduce((n, [a, b]) => n + slamFor(a, b) * 2, 0);
    B(0, 'Plus', 'mark', 0, game.spell == PLUS, '#ff5a4a');
    B(1, 'Minus', 'mark', 0, game.spell == MINUS, '#4aa0ff');
    B(4, 'Flip', game.hero.flp ? 'done' : 'free', !marked().length || game.hero.flp, game.spell == FLIP);
    if (marked().length && !game.hero.flp && !game.lock && !game.over) $('c4').disabled = false;
    B(
      5,
      'Snap',
      n ? n + ' damage' : marked().length ? 'throws them' : 'no marks',
      !marked().length,
      0,
      n ? '#ffe08a' : '',
    );
    B(2, 'Repel', '3 back', !beside().length);
  },
  arm(i) {
    if (i == 5) {
      snapAll();
      return;
    }
    if (i == 2) {
      repel();
      return;
    }
    const k = i == 0 ? PLUS : i == 1 ? MINUS : FLIP;
    if (k == FLIP && game.hero.flp) {
      say('Once a turn.');
      return;
    }
    game.spell = game.spell == k ? -1 : k;
    if (game.spell == k)
      say(k == FLIP ? 'Tap who to flip.' : 'Tap who to mark. Anyone right beside them gets it too.');
    hud();
  },
  tap(f) {
    if (game.spell == FLIP) {
      if (f && f.mag) {
        game.spell = -1;
        game.hero.flp = 1;
      }
      flipMag(f);
    } else markMag(f, game.spell == PLUS ? 1 : -1);
  },
  says: u =>
    !u.bad
      ? ''
      : game.spell == FLIP
        ? u.mag
          ? 'flip'
          : ''
        : Math.hypot(u.x - game.hero.x, u.y - game.hero.y) > MGR
          ? ''
          : game.spell == PLUS
            ? 'plus'
            : 'minus',
  range: () => (game.spell == FLIP ? 0 : MGR),
  gear(u, x, y) {
    dot(x - 1, y - 4, 2, 2, '#c8d2e4');
    dot(x - 1, y - 7, 1, 3, '#ff5a4a');
    dot(x + 1, y - 7, 1, 3, '#4aa0ff');
    dot(x - 1, y - 8, 1, 1, '#fff');
    dot(x + 1, y - 8, 1, 1, '#fff');
  },
  over(u, list, t) {
    list.push({
      y: 998,
      f: () => {
        for (const f of marked()) {
          const [c, l] = MC[f.mag];
          const x = f.x | 0;
          const y = (f.y - (tallOf(f) + 7) + Math.sin(t * 4 + f.x) * 1.5) | 0;
          ox.fillStyle = '#0c0a14';
          ox.fillRect(x - 4, y - 4, 9, 9);
          ox.fillStyle = c;
          ox.fillRect(x - 3, y - 3, 7, 7);
          ox.fillStyle = '#fff';
          ox.fillRect(x - 2, y, 5, 1);
          if (f.mag > 0) ox.fillRect(x, y - 2, 1, 5);
        }
        if (game.hero == u && !game.lock && !game.over)
          for (const [a, b] of snapPlan().pairs) {
            const d = Math.hypot(b.x - a.x, b.y - a.y);
            for (let q = 8 + ((t * 26) % 6); q < d - 8; q += 6) {
              ox.fillStyle = q < d / 2 ? '#ff9a8a' : '#9accff';
              ox.fillRect((a.x + ((b.x - a.x) * q) / d) | 0, (a.y - 7 + ((b.y - a.y) * q) / d) | 0, 2, 2);
            }
          }
      },
    });
  },
};
