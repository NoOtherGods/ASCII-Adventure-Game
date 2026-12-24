// Odd: that chair wasn't there a minute ago

import { dot } from '../art/effects.js';
import { SP, skin, stamp } from '../art/sprites.js';
import { game } from '../core/game.js';
import { ox } from '../core/loop.js';
import { beat, sfx } from '../core/sound.js';
import { me } from '../core/state.js';
import { rnd } from '../core/util.js';
import { aimAt } from '../fight/aim.js';
import { anim, wait } from '../fight/clock.js';
import { disable, finish, hurt, pop } from '../fight/hurt.js';
import { push, rail, vt } from '../fight/push.js';
import { los } from '../fight/sight.js';
import { TS, tc, tf } from '../fight/state.js';
import { beside } from '../fight/strike.js';
import { doAct, reveal } from '../fight/turn.js';
import { DIRS, gap, hotTile, look, pals, unitAt, walk } from '../fight/units.js';
import { CLS } from './heroes.js';
import { B, hud } from '../ui/hud.js';
import { tapped } from '../ui/targets.js';
import { say } from '../world/stuff.js';

// Odd, the Mimic: that chair wasn't there a minute ago
skin(100, {
  ...SP,
  h: [120, 74, 44],
  H: [176, 118, 70],
  s: [196, 150, 110],
  r: [84, 52, 32],
  R: [134, 90, 54],
  c: [110, 70, 42],
  C: [160, 108, 66],
  b: [60, 38, 26],
  g: [255, 226, 120],
  l: [84, 54, 36],
  o: [54, 34, 24],
});
{
  const K = { k: [24, 14, 10], b: [96, 58, 34], B: [150, 98, 58], H: [198, 140, 86], e: [255, 240, 170] };
  stamp(
    [
      '.kkkkkkkk...',
      '.kHBHBBHk...',
      '.kBbBbbBk...',
      '.kHBHBBHk...',
      '.kBbBbbBk...',
      '.kBkkkkBk...',
      '.kHHHHHHHkk.',
      '.kBBBBBBBBk.',
      '.kkkkkkkkkk.',
      '.kbk....kbk.',
      '.kbk....kbk.',
      '.kk......kk.',
    ],
    0,
    106,
    K,
  );
  stamp(
    [
      '.kkkkkkkk...',
      '.kHBHBBHk...',
      '.kBeBbeBk...',
      '.kHBHBBHk...',
      '.kBbBbbBk...',
      '.kBkkkkBk...',
      '.kHHHHHHHkk.',
      '.kBBBBBBBBk.',
      '.kkkkkkkkkk.',
      '.kbk....kbk.',
      '.kbk....kbk.',
      '.kk......kk.',
    ],
    1,
    106,
    K,
  );
}
const TONGUE = 43;
export const TGR = 100;
const ROLLN = 6;
export const chairBy = u =>
  u.bad && u.hp > 0 && !u.hang && game.team.find(c => c.chair && c.hp > 0 && gap(c, u.tx, u.ty) <= 1);
export function beChair() {
  if (game.hero.chair) return;
  doAct(async () => {
    const h = game.hero;
    h.chair = 1;
    h.hidden = 1;
    h.seen = [h.tx, h.ty];
    h.f = 0;
    if (h == me) game.lamp = 0;
    sfx('hit', h.x);
    for (let i = 0; i < 14; i++)
      game.parts.push({
        x: h.x + rnd(-8, 8),
        y: h.y - rnd(0, 16),
        vx: rnd(-12, 12),
        vy: rnd(-20, 0),
        a: 0,
        l: 0.5,
        s: i % 2 ? '#b07646' : '#6a4024',
        z: 2,
      });
    say('Odd is a chair now. The first one to come close gets bitten.');
    await wait(0.25);
  });
}
export const unchair = h => {
  if (h.chair) {
    h.chair = 0;
    for (let i = 0; i < 10; i++)
      game.parts.push({
        x: h.x + rnd(-8, 8),
        y: h.y - rnd(0, 14),
        vx: rnd(-20, 20),
        vy: rnd(-26, 0),
        a: 0,
        l: 0.4,
        s: '#b07646',
        z: 2,
      });
  }
};
export async function chomp(c, u) {
  unchair(c);
  c.hidden = false;
  if (c == me) game.lamp = me.dark ? 0 : 1;
  look(c, u.x - c.x, u.y - c.y);
  pop(c.x, c.y - 8, 'CHOMP', '#ffe08a', 1);
  sfx('big', c.x);
  beat(0.5, u.x, u.y);
  const a = c.x;
  const b = c.y;
  await anim(0.14, k => {
    const q = Math.sin(k * 3.14) * 0.6;
    c.x = a + (u.x - a) * q;
    c.y = b + (u.y - b) * q;
  });
  c.x = a;
  c.y = b;
  hurt(u, 7, 'The chair bites ' + u.n + '!');
  if (!game.over && u.hp > 0 && disable(u, 'stun')) pop(u.x, u.y - 10, 'Stunned', '#ffe08a');
  await wait(0.3);
}
// Rolling: a line, straight through the small ones, stopping at the first big one
export function rollLine(h, A) {
  const [dx, dy] = DIRS[(Math.round(A / (Math.PI / 4)) + 8) % 8];
  const p = [];
  const over1 = [];
  let x = h.tx;
  let y = h.ty;
  let land = null;
  for (let i = 0; i < ROLLN; i++) {
    const X = x + dx;
    const Y = y + dy;
    const v = unitAt(X, Y, h);
    if ((v && !v.weak) || (!v && (!walk(X, Y) || vt(X, Y) || hotTile(X, Y) || rail(x, y, X, Y))))
      return { p: land ? p.slice(0, land) : [], v: v || null, dx, dy, over1 };
    if (v) {
      if (!v.bad) return { p: land ? p.slice(0, land) : [], v, dx, dy, over1 };
      over1.push(v);
    }
    p.push([X, Y]);
    if (!v) land = p.length;
    x = X;
    y = Y;
  }
  return { p: land ? p.slice(0, land) : [], v: null, dx, dy, over1 };
}
export function rollTo(A) {
  const h = game.hero;
  const q = rollLine(h, A);
  if (!q.p.length && !(q.v && q.v.bad)) {
    say('No room to roll that way.');
    return;
  }
  doAct(async () => {
    reveal();
    unchair(h);
    sfx('whoosh', h.x);
    const a = h.x;
    const b = h.y;
    const e = q.p[q.p.length - 1] || [h.tx, h.ty];
    const hitt = new Set();
    await anim(0.07 + 0.055 * q.p.length, k => {
      h.x = a + (tc(e[0]) - a) * k;
      h.y = b + (tf(e[1]) - b) * k;
      h.drop = -Math.abs(Math.sin(k * 9)) * 4;
      h.d = ((k * 12) | 0) % 2 ? 0 : 1;
      for (const f of q.over1)
        if (!hitt.has(f) && Math.hypot(f.x - h.x, f.y - h.y) < 12) {
          hitt.add(f);
          hurt(f, 3, 'Flat.');
        }
    });
    h.drop = 0;
    h.tx = e[0];
    h.ty = e[1];
    h.x = tc(e[0]);
    h.y = tf(e[1]);
    if (game.over || !q.v || !q.v.bad || q.v.hp <= 0) {
      await wait(0.1);
      return;
    }
    game.shake = 6;
    if (q.v.kind == 'shield') q.v.open = 1;
    hurt(q.v, 2, 'A barrel, at full speed.');
    if (!game.over && q.v.hp > 0) await push(q.v, q.dx, q.dy, 2);
    await wait(0.15);
  });
}
export function tongue(f) {
  if (!f || Math.hypot(f.x - game.hero.x, f.y - game.hero.y) > TGR) {
    say(f ? 'Too far away.' : 'Tap someone.');
    return;
  }
  if (!los(game.hero, f)) {
    say('Something is in the way.');
    return;
  }
  game.spell = -1;
  doAct(async () => {
    const h = game.hero;
    look(h, f.x - h.x, f.y - h.y);
    sfx('whoosh', h.x);
    const a = { x: h.x, y: h.y };
    tongueFx = { a: h, b: a };
    await anim(0.14, k => {
      a.x = h.x + (f.x - h.x) * k;
      a.y = h.y + (f.y - h.y) * k;
    });
    tongueFx.b = f;
    const keep = h.chair;
    if (f.bad) hurt(f, 1);
    if (!game.over && f.hp > 0) {
      const n = gap(f, h.tx, h.ty) - 1;
      if (n > 0) await push(f, 0, 0, n, 1, Math.atan2(h.y - f.y, h.x - f.x));
    }
    tongueFx = null;
    if (keep && f.bad && !game.over && f.hp > 0 && !f.hang && gap(f, h.tx, h.ty) <= 1) {
      await chomp(h, f);
    } else {
      reveal();
      unchair(h);
      say('Odd’s tongue drags ' + (f == me ? 'you' : f.n) + ' in.');
    }
    await wait(0.15);
  });
}
let tongueFx = null;
export const edible = f =>
  f.bad && !f.hang && gap(f, game.hero.tx, game.hero.ty) <= 1 && f.hp <= 4 && f.kind != 'boss';
export function swallow(f) {
  doAct(async () => {
    const h = game.hero;
    const n = Math.min(3, h.max - h.hp);
    reveal();
    unchair(h);
    look(h, f.x - h.x, f.y - h.y);
    sfx('grab', h.x);
    const a = f.x;
    const b = f.y;
    await anim(0.24, k => {
      f.x = a + (h.x - a) * k;
      f.y = b + (h.y - b) * k;
      f.drop = -Math.sin(k * 3.14) * 8;
    });
    pop(h.x, h.y - 8, 'Gulp', '#a8ffb0', 1);
    h.hp += n;
    if (h.dig < 2) {
      h.dig++;
    }
    f.hp = 0;
    f.x = a;
    f.y = b;
    say('Odd swallows ' + f.n + ' whole.' + (n ? ' ' + n + ' health back.' : ''));
    finish(f, true);
    hud();
    await wait(0.25);
  });
}
export function classItems(list, t) {
  if (tongueFx)
    list.push({
      y: 998,
      f: () => {
        const { a, b } = tongueFx;
        const d = Math.hypot(b.x - a.x, b.y - a.y) || 1;
        for (let i = 0; i < d; i += 1.5)
          dot(
            a.x + ((b.x - a.x) * i) / d,
            a.y - 9 + ((b.y - a.y) * i) / d + Math.sin(i * 0.3 + t * 20) * 1.2,
            2,
            2,
            i % 6 < 3 ? '#ff7a9a' : '#e0506e',
          );
      },
    });
}
CLS.mimic = {
  pow: 1.1,
  n: 'Odd',
  role: 'Mimic',
  hp: 9,
  row: 100,
  c: '#e8b478',
  tool: 'big teeth',
  big: 'Turns into a chair, and waits for somebody to come close.',
  how: '<p><b>Chair</b> Nobody knows it’s Odd. The first enemy to come close gets bitten: 7 damage and stunned.</p><p><b>Tongue</b> Pull someone over. Do it as a chair and Odd bites right away.</p><p><b>Roll</b> Barrel across the room. Flattens the small ones for 3, and knocks a big one back.</p><p><b>Swallow</b> Anyone beside Odd with 4 health or less is dinner. Heals 3.</p>',
  init: u => {
    u.chair = 0;
  },
  str: u => 3,
  up: () => 'Odd is up. ' + (game.hero.chair ? 'Still a chair.' : 'Nobody’s looking.'),
  st: u => (u.chair ? 'a chair' : ''),
  hud() {
    const e = beside().filter(edible);
    B(
      0,
      'Chair',
      game.hero.chair ? 'shh' : 'hide',
      game.hero.chair,
      !!game.hero.chair,
      game.hero.chair ? '#ffe08a' : '',
    );
    B(1, 'Tongue', game.hero.chair ? 'and bite' : 'pull', 0, game.spell == TONGUE);
    B(4, 'Roll', 'pull to aim', 0, game.kickO && game.kickO.k == 'roll');
    B(5, 'Swallow', e.length ? 'heals 3' : '4 health or less', !e.length, 0, e.length ? '#a8ffb0' : '');
  },
  arm(i) {
    if (i == 0) beChair();
    else if (i == 1) {
      game.spell = game.spell == TONGUE ? -1 : TONGUE;
      if (game.spell == TONGUE) say('Tap who to pull over. Friends too.');
      hud();
    } else if (i == 4)
      aimAt(
        {
          hint: 'Pull back anywhere and let go to roll.',
          says: A => {
            const q = rollLine(game.hero, A);
            return q.over1.length
              ? 'Flattens ' + q.over1.length + '.'
              : q.v && q.v.bad
                ? 'Knocks ' + q.v.n + ' back.'
                : q.p.length
                  ? 'Rolls ' + q.p.length + ' spots.'
                  : 'No room that way.';
          },
          draw(A, t) {
            const q = rollLine(game.hero, A);
            for (const [x, y] of [...q.p, ...(q.v && q.v.bad ? [[q.v.tx, q.v.ty]] : [])]) {
              ox.globalAlpha = 0.3 + 0.1 * Math.sin(t * 6);
              ox.fillStyle = (q.v && q.v.bad) || q.over1.length ? '#ff8a3a' : '#ffd27a';
              ox.fillRect(x * TS + 1, y * TS + 1, TS - 2, TS - 2);
            }
          },
          go: rollTo,
        },
        'roll',
      );
    else {
      const l = beside()
        .filter(edible)
        .sort((a, b) => b.hp - a.hp);
      if (l[0]) swallow(l[0]);
    }
  },
  tap(f, x, y) {
    tongue(
      f ||
        tapped(
          pals().filter(u => u != game.hero),
          x,
          y,
        ),
    );
  },
  says: u => (Math.hypot(u.x - game.hero.x, u.y - game.hero.y) > TGR ? '' : 'pull'),
  range: () => TGR,
  friends: 1,
  over(u, list, t) {
    if (u.chair) u.f = t % 3.7 < 0.18 ? 1 : 0;
  },
  gear(u, x, y) {
    if (u.chair) return;
    dot(u.x - 2, u.y - 10, 5, 1, '#fff6e0');
    dot(u.x - 2, u.y - 9, 1, 1, '#fff6e0');
    dot(u.x + 2, u.y - 9, 1, 1, '#fff6e0');
  },
};
