// Fenn: it's all about the path the arrow takes

import { PAL, dot, spray, vfx } from '../art/effects.js';
import { W, WB } from '../art/paint.js';
import { SP, skin } from '../art/sprites.js';
import { SHOW } from '../core/flags.js';
import { game } from '../core/game.js';
import { ox } from '../core/loop.js';
import { beat, sfx } from '../core/sound.js';
import { rnd } from '../core/util.js';
import { blocked, clang, unaware } from '../enemies/kinds.js';
import { aimAt } from '../fight/aim.js';
import { anim, wait } from '../fight/clock.js';
import { doorOut } from '../fight/doors.js';
import { disable, hurt, pop, scorch } from '../fight/hurt.js';
import { allDown, fling, flyPath, flySays } from '../fight/launch.js';
import { vt } from '../fight/push.js';
import { TS, tc, tf } from '../fight/state.js';
import { doAct, reveal } from '../fight/turn.js';
import { DIRS, at, foes, gap, hotTile, look, walk } from '../fight/units.js';
import { cap1, pips } from '../fight/words.js';
import { CLS } from './heroes.js';
import { imbHit } from './mage.js';
import { held, letGo } from './rook.js';
import { FOOT, LIP } from '../rooms/tilemap.js';
import { B, hud } from '../ui/hud.js';
import { inSmoke, missOver } from '../world/smoke.js';
import { burn, ci, flash, ice, ignite, say, shards, wet } from '../world/stuff.js';
import { explode } from '../world/things.js';

// Fenn, the Archer (Trick Shot): it's all about the path the arrow takes
skin(69, {
  ...SP,
  h: [40, 32, 42],
  H: [84, 68, 84],
  s: [150, 98, 66],
  r: [40, 120, 92],
  R: [92, 206, 150],
  c: [150, 132, 104],
  C: [222, 206, 172],
  b: [104, 62, 36],
  g: [240, 214, 130],
  l: [86, 70, 60],
  o: [60, 42, 32],
});
const HOP = 32;
const ELS = { fire: '#ff9a3a', water: '#58b8ea', ice: '#cfeeff' };
const lowAt = (x, y) => game.room.high && y > LIP - 10 && y < FOOT + 2;
export const solidAt = (x, y) =>
  x < 4 ||
  y < WB + 1 ||
  x > game.RW - 4 ||
  y > game.RH - 4 ||
  (!lowAt(x, y) && game.occ[(y | 0) * W + (x | 0)] > 15);
const elAt = (x, y) => {
  const i = ci(x, y);
  if (i < 0) return '';
  if (
    burn[i] > 0 ||
    game.lights.some(
      l => l.on && l.k > 0.2 && !l.kicked && !l.fall && l.type == 'fire' && Math.hypot(l.x - x, l.y - y) < 11,
    ) ||
    (game.room.lava && game.col[((y | 0) * W + (x | 0)) * 4 + 3] == 121)
  )
    return 'fire';
  return ice[i] ? 'ice' : wet[i] ? 'water' : '';
};
// Follow an arrow: straight until it meets something solid, then off it like a ball. Friends duck.
export function flight(a, A, bn = 2, len = 215) {
  let thru = 0;
  let x = a.x;
  let y = a.y - 1;
  let dx = Math.cos(A);
  let dy = Math.sin(A);
  let el = '';
  let n = 0;
  let ox0 = x;
  let oy0 = y;
  const p = [];
  const turns = [];
  for (let d = 0; d < len; d += 3) {
    let X = x + dx * 3;
    let Y = y + dy * 3;
    if (solidAt(X, Y)) {
      if (n >= bn)
        return { thru, p, x, y, el, n, turns, from: [ox0, oy0], end: 'wall', A: Math.atan2(dy, dx) };
      const fx1 = solidAt(X, y);
      const fy1 = solidAt(x, Y);
      if (fx1 || !fy1) dx = -dx;
      if (fy1 || !fx1) dy = -dy;
      n++;
      turns.push([x, y]);
      ox0 = x;
      oy0 = y;
      if (solidAt(x + dx * 3, y + dy * 3))
        return { thru, p, x, y, el, n, turns, from: [ox0, oy0], end: 'wall', A: Math.atan2(dy, dx) };
      continue;
    }
    x = X;
    y = Y;
    const D =
      !thru &&
      d > 9 &&
      game.doors.length > 1 &&
      game.doors.find(q => Math.hypot(tc(q.tx) - x, tf(q.ty) - y) < 8);
    if (D) {
      const o = doorOut(D.tx, D.ty);
      const q = DIRS[o.A];
      const l = Math.hypot(...q);
      p.push({ X: tc(D.tx), Y: tf(D.ty), el });
      thru = 1;
      ox0 = x = tc(o.tx);
      oy0 = y = tf(o.ty);
      dx = q[0] / l;
      dy = q[1] / l;
      p.push({ X: x, Y: y, el });
      continue;
    }
    const e = elAt(x, y);
    if (e && e != el) el = e == 'water' && el == 'fire' ? 'water' : e;
    const o = game.props.find(o => o.k == 'barrel' && Math.hypot(o.x - x, o.y - y) < 10);
    p.push({ X: x, Y: y, el });
    if (o && el == 'fire')
      return { thru, p, x, y, el, n, turns, from: [ox0, oy0], end: 'keg', o, A: Math.atan2(dy, dx) };
    const v = foes().find(u => Math.hypot(u.x - x, u.y - 2 - y) < 8 && !(d < 9 && gap(u, a.tx, a.ty) > 1));
    if (v) return { thru, p, x, y, el, n, turns, from: [ox0, oy0], end: 'hit', v, A: Math.atan2(dy, dx) };
  }
  return { thru, p, x, y, el, n, turns, from: [ox0, oy0], end: 'floor', A: Math.atan2(dy, dx) };
}
export const shotDmg = (h, q, b = 2) => {
  const f = q.v;
  if (blocked(f, ...q.from)) return 0;
  return (
    ((!q.n && !q.thru && gap(f, h.tx, h.ty) <= 1 ? 1 : b + q.n + (q.thru ? 2 : 0)) +
      (f.frozen ? 4 : unaware(f) ? 2 : 0)) *
    (h.hidden == 1 ? 3 : 1)
  );
};
function drawFlight(q, t, c0, dash) {
  let i = 0;
  for (const p of q.p) {
    if (i++ % (dash || 2)) continue;
    const c = ELS[p.el] || inSmoke(p.X, p.Y) || c0;
    ox.globalAlpha = 0.75;
    ox.fillStyle = '#000';
    ox.fillRect((p.X - 1.5) | 0, (p.Y - 7.5) | 0, 3, 3);
    ox.globalAlpha = 1;
    ox.fillStyle = c;
    ox.fillRect((p.X - 1) | 0, (p.Y - 7) | 0, 2, 2);
  }
  for (const [x, y] of q.turns) {
    ox.fillStyle = '#fff6c8';
    ox.fillRect((x - 3) | 0, (y - 6) | 0, 7, 1);
    ox.fillRect(x | 0, (y - 9) | 0, 1, 7);
  }
  if (q.v) {
    ox.strokeStyle = '#ff8a3a';
    ox.lineWidth = 2;
    ox.globalAlpha = 0.75 + 0.25 * Math.sin(t * 6);
    ox.beginPath();
    ox.ellipse(q.v.x, q.v.y, 11, 7, 0, 0, 7);
    ox.stroke();
  }
  ox.globalAlpha = 1;
  ox.lineWidth = 1;
}
const shotSays = (h, q, b) => {
  const n = q.v && shotDmg(h, q, b);
  const ms = shotMiss(h, q);
  return (
    (ms ? Math.round(100 - ms * 100) + '% to hit through the smoke. ' : '') +
    (q.end == 'keg'
      ? 'Blows up the barrel!'
      : !q.v
        ? 'Hits nobody.'
        : !n
          ? 'The shield stops it. Come in from behind.'
          : 'Hits ' +
            q.v.n +
            ' for ' +
            n +
            (q.n ? ', off ' + (q.n > 1 ? 'two walls' : 'a wall') : '') +
            (q.thru ? ', out of the door' : '') +
            '.' +
            (gap(q.v, h.tx, h.ty) <= 1 && !q.n ? ' Weak up close.' : '')) +
    (q.el && (q.v || q.end == 'keg') && n !== 0
      ? q.el == 'fire'
        ? ' It’s on fire.'
        : q.el == 'water'
          ? ' It soaks them.'
          : ' It chills them.'
      : '')
  );
};
// Send it down the line it was aimed on
const shotMiss = (h, q) =>
  q.v || q.end == 'keg'
    ? missOver(
        h,
        q.p.map(p => [p.X, p.Y]),
      )
    : 0;
async function loose(h, q, b = 2, sure) {
  const mo = sure ? 0 : shotMiss(h, q);
  if (mo && Math.random() < mo) {
    const p = q.p[Math.min(4, q.p.length - 1)];
    const A0 = Math.atan2(p.Y - h.y + 1, p.X - h.x);
    const v0 = q.v;
    let z = null;
    for (const d of [rnd(0.13, 0.24), -rnd(0.13, 0.24), 0.32, -0.32]) {
      z = flight(h, A0 + d, 0);
      if (z.v != v0 || !v0) break;
      z = null;
    }
    if (z) {
      await loose(h, z, b, 1);
      if (v0 && v0.hp > 0) pop(v0.x, v0.y - 8, 'Missed!', '#d8d4e0');
      if (!z.v) say('The smoke throws the shot off. It misses.');
      return false;
    }
  }
  let q0 = vfx('arrow', h.x, h.y - 9, 9, { dir: 0 });
  let lx = h.x;
  let ly = h.y - 1;
  sfx('whoosh', h.x);
  const N = q.p.length;
  if (N)
    await anim(Math.max(0.08, N / 170), k => {
      const i = Math.min(N - 1, (k * N) | 0);
      const p = q.p[i];
      if (Math.hypot(p.X - lx, p.Y - ly) > 20) {
        sfx('light', p.X);
        flash.push({ x: p.X, y: p.Y, i: 2, w: 1 });
      } else if (Math.hypot(p.X - lx, p.Y - ly) > 1) q0.dir = Math.atan2(p.Y - ly, p.X - lx);
      if (q.turns.length && q.turns.some(([x, y]) => Math.hypot(x - p.X, y - p.Y) < 5 && !q['t' + (x | 0)])) {
        const z = q.turns.find(([x, y]) => Math.hypot(x - p.X, y - p.Y) < 5);
        q['t' + (z[0] | 0)] = 1;
        sfx('clang', p.X);
        spray(p.X, p.Y - 7, 10, 60, PAL.light, { gv: 60 });
      }
      lx = p.X;
      ly = p.Y;
      q0.x = p.X;
      q0.y = p.Y - 7;
      if (p.el) spray(p.X, p.Y - 7, 2, 14, PAL[p.el], { gv: p.el == 'fire' ? -40 : 40, l: 0.5 });
    });
  q0.l = 0;
  const s = { x: q.x, y: q.y, A: q.A, u: null };
  game.shafts.push(s);
  const f = q.v;
  if (q.end == 'keg') {
    await explode(q.o);
    return;
  }
  if (q.el == 'fire' && q.end != 'hit') ignite(q.x, q.y, 0.5, 0);
  if (!f) {
    sfx('hit', q.x);
    say('It sticks in the ' + (q.end == 'wall' ? 'wall' : 'floor') + '.');
    return;
  }
  const n = shotDmg(h, q, b);
  const ic = f.frozen;
  if (!n) {
    clang(f);
    return;
  }
  s.u = f;
  if (ic) {
    f.frozen = 0;
    sfx('shatter', f.x);
    shards(f.x, f.y, 8, ['#e8f8ff', '#a8d8ee', '#ffffff'], 34);
  }
  if (q.n) {
    beat(q.n > 1 ? 0.7 : 0.35, f.x, f.y);
    pop(f.x, f.y - 12, q.n > 1 ? 'Double trick!' : 'Trick shot!', '#fff0b0', 1);
  }
  hurt(
    f,
    n,
    ic
      ? 'The ice shatters!'
      : q.n > 1
        ? 'Off two walls and straight into ' + f.n + '.'
        : q.n
          ? 'Off the wall and into ' + f.n + '.'
          : 'Fenn hits ' + f.n + '.',
  );
  imbHit(h, f);
  if (game.over || f.hp <= 0) return;
  if (q.el == 'fire') {
    if (f.booze) {
      f.booze = 0;
      hurt(f, 3, 'The booze goes up!');
    }
    if (f.hp > 0) scorch(f, 2);
  } else if (q.el == 'water') {
    f.wet = 2;
    f.burning = 0;
  } else if (q.el == 'ice') {
    if (f.wet) {
      f.wet = 0;
      if (disable(f, 'frozen')) say('Frozen solid.');
    } else f.slow = 1;
  }
}
const quiver = u => {
  if (u.shafts <= 0) {
    say('No arrows left. Call them back, or walk over them.');
    return false;
  }
  return true;
};
export function shoot(A) {
  const h = game.hero;
  if (!quiver(h)) return;
  doAct(async () => {
    const q = flight(h, A);
    look(h, Math.cos(A), Math.sin(A));
    h.shafts--;
    await wait(0.1);
    await loose(h, q);
    reveal();
    await wait(0.25);
  });
}
export const PINR = 135;
// Where Pin sends them: into whatever's within three steps, or two steps back if there's nothing there
export const pinWay = (f, A) => {
  const q = flyPath(f, A, 3);
  return q.hit ? { ...q, N: 3 } : { ...flyPath(f, A, 2), N: 2 };
};
const NAILS = ['wall', 'bar', 'hearth', 'body', 'fire', 'lava'];
// Nailed to one spot. Anything that drags, shoves or hooks them off it takes the nail out
export const nailed = u => !!(u.pin && u.nail && at(u, ...u.nail));
export function tornLoose() {
  for (const u of foes())
    if (u.pin && !nailed(u)) {
      u.pin = 0;
      if (u.hp > 0 && u.x > 0) pop(u.x, u.y - 10, 'Torn loose', '#fff0b0');
    }
}
export function pin(A) {
  const h = game.hero;
  if (!quiver(h)) return;
  doAct(async () => {
    const q = flight(h, A, 0, PINR);
    look(h, Math.cos(A), Math.sin(A));
    h.shafts--;
    await wait(0.14);
    const f = q.v;
    const ok = f && shotDmg(h, q, 1);
    const got = await loose(h, q, 1);
    reveal();
    if (got === false || !ok || game.over || f.hp <= 0 || f.hang) {
      await wait(0.2);
      return;
    }
    game.shake = 5;
    // A big enough hit already sent them flying. Let them land first
    await allDown();
    if (game.over || f.hp <= 0 || f.hang) return;
    const from = [f.tx, f.ty];
    const z = await fling(f, q.A ?? A, pinWay(f, q.A ?? A).N);
    if (
      !game.over &&
      f.hp > 0 &&
      !f.hang &&
      z &&
      NAILS.includes(z.hit) &&
      !z.door &&
      at(f, ...(z.path[z.path.length - 1] || from))
    ) {
      f.pin = 2;
      f.nail = [f.tx, f.ty];
      // Rook can't keep towing somebody who's nailed down
      if (held() == f) letGo();
      sfx('clang', f.x);
      pop(f.x, f.y - 10, 'Pinned', '#fff0b0', 1);
      say(cap1(f.n) + ' is nailed in place for 2 turns. Don’t stand next to them.');
    }
    await wait(0.25);
  });
}
// Watching a line: the first one of them to step on it gets shot, and stops there
export function watch(A) {
  const h = game.hero;
  if (!quiver(h)) return;
  doAct(async () => {
    const q = flight(h, A);
    h.shafts--;
    look(h, Math.cos(A), Math.sin(A));
    game.watching = { h, q, A };
    h.aimed = 1;
    sfx('light', h.x);
    say('Fenn draws and waits. The first one to cross that line gets shot and stops dead.');
    await wait(0.3);
  });
}
export const crosses = u =>
  game.watching &&
  u.bad &&
  u.hp > 0 &&
  game.watching.h.hp > 0 &&
  !game.watching.h.hang &&
  game.watching.q.p.some(p => Math.hypot(p.X - u.x, p.Y - u.y + 2) < 8);
export async function watchShot(u) {
  const { h, q } = game.watching;
  game.watching = null;
  h.aimed = 0;
  const i = q.p.findIndex(p => Math.hypot(p.X - u.x, p.Y - u.y + 2) < 8);
  look(h, Math.cos(q.A), Math.sin(q.A));
  pop(h.x, h.y - 8, 'Now!', '#fff0b0', 1);
  await wait(0.12);
  const n = q.turns.filter(([x, y]) => q.p.slice(0, i).some(p => Math.hypot(p.X - x, p.Y - y) < 4)).length;
  await loose(
    h,
    {
      ...q,
      p: q.p.slice(0, i + 1),
      x: u.x,
      y: u.y,
      v: u,
      end: 'hit',
      n,
      turns: q.turns.slice(0, n),
      from: n ? q.turns[n - 1] : [h.x, h.y],
      el: q.p[i].el,
    },
    3,
    1,
  );
  if (!game.over && u.hp > 0) say(cap1(u.n) + ' walks right into it, and stops.');
  await wait(0.25);
}
// Everything Fenn has shot comes home, through whoever's in between
// An arrow hits whoever it visibly goes through: anywhere from their feet to their head
const recallHits = (h, s) => {
  const dx = h.x - s.x;
  const dy = h.y - s.y;
  const L = Math.hypot(dx, dy) || 1;
  return foes().filter(f => {
    if (f == s.u) return true;
    for (let z = 0; z <= (f.weak ? 9 : 21); z += 3) {
      const X = f.x - s.x;
      const Y = f.y - z + 7 - s.y;
      const t = (X * dx + Y * dy) / L;
      if (t > -6 && t < L + 4 && Math.abs(X * dy - Y * dx) / L < 7) return true;
    }
    return false;
  });
};
export const recallDmg = h =>
  game.shafts.reduce(
    (n, s) =>
      n + recallHits(h, s.u ? { ...s, x: s.u.x, y: s.u.y } : s).reduce((q, f) => q + (f == s.u ? 2 : 1), 0),
    0,
  );
export function recall() {
  const h = game.hero;
  if (!game.shafts.length) {
    say('Fenn has every arrow already.');
    return;
  }
  doAct(async () => {
    reveal();
    sfx('light', h.x);
    vfx('ring', h.x, h.y, 0.4, { p: 'light', r: 26 });
    say('Fenn whistles.');
    await wait(0.18);
    const l = game.shafts;
    game.shafts = [];
    for (const s of l)
      if (s.u) {
        s.x = s.u.x;
        s.y = s.u.y;
      }
    const run1 = l.map(s => ({
      s,
      v: vfx('arrow', s.x, s.y - 7, 9, { dir: Math.atan2(h.y - s.y, h.x - s.x) }),
      hit: new Map(
        recallHits(h, s).map(f => [
          f,
          ((f.x - s.x) * (h.x - s.x) + (f.y - s.y) * (h.y - s.y)) /
            ((h.x - s.x) ** 2 + (h.y - s.y) ** 2 || 1),
        ]),
      ),
    }));
    sfx('whoosh', h.x);
    await anim(0.42, k => {
      for (const r of run1) {
        r.v.x = r.s.x + (h.x - r.s.x) * k;
        r.v.y = r.s.y + (h.y - r.s.y) * k - 7;
        for (const [f, t] of r.hit)
          if (k >= t) {
            r.hit.delete(f);
            if (!game.over && f.hp > 0) hurt(f, f == r.s.u ? 2 : 1);
          }
      }
    });
    for (const r of run1) r.v.l = 0;
    h.shafts = 3;
    pop(h.x, h.y, '3 arrows', '#fff0b0');
    await wait(0.2);
  });
}
export const hopTo = (x, y) =>
  walk(x, y) && !hotTile(x, y) && !vt(x, y) && Math.hypot(tc(x) - game.hero.x, tf(y) - game.hero.y) < 86;
export function hop(x, y) {
  const X = (x / TS) | 0;
  const Y = (y / TS) | 0;
  if (!hopTo(X, Y)) {
    say(Math.hypot(x - game.hero.x, y - game.hero.y) >= 86 ? 'Too far to jump.' : 'No room to land there.');
    return;
  }
  game.spell = -1;
  doAct(async () => {
    const h = game.hero;
    const a = h.x;
    const b = h.y;
    sfx('whoosh', a);
    look(h, tc(X) - a, tf(Y) - b);
    await anim(0.3, k => {
      h.x = a + (tc(X) - a) * k;
      h.y = b + (tf(Y) - b) * k - Math.sin(k * 3.14) * 16;
    });
    h.tx = X;
    h.ty = Y;
    h.x = tc(X);
    h.y = tf(Y);
    CLS.archer.step(h);
    for (let i = 0; i < 8; i++)
      game.parts.push({
        x: h.x + rnd(-7, 7),
        y: h.y,
        vx: rnd(-14, 14),
        vy: -5,
        a: 0,
        l: 0.4,
        s: '#8a7a6a',
        z: 2,
      });
    say('Fenn lands light.');
    await wait(0.12);
  });
}
CLS.archer = {
  pow: 1.55,
  n: 'Fenn',
  role: 'Archer',
  hp: 8,
  row: 69,
  c: '#f0d8a0',
  tool: 'the bow',
  big: 'Bounces arrows off walls. The trickier the shot, the harder it hits.',
  how: '<p><b>Shoot</b> Pull back like a bow and you see the whole path. 2 damage, plus 1 for every wall it bounces off. Through fire it burns, through water it soaks. Weak up close.</p><p><b>Recall</b> Every arrow flies home and hits everyone on the way back for 1, or 2 if it’s stuck in them. You carry 3.</p><p><b>Pin</b> 1 damage, and it always sends them flying. Off roofs, into fires. If they hit a wall, they’re nailed there for 2 turns.</p><p><b>Watch</b> Pick a line. The first enemy to cross it gets shot and stops dead.</p><p><b>Hop</b> Jump over anyone, or over a gap.</p>',
  init: u => {
    u.shafts = 3;
    u.aimed = 0;
    game.shafts = [];
    game.watching = null;
  },
  turn: u => {
    if (game.watching && game.watching.h == u) {
      game.watching = null;
      u.shafts++;
      u.aimed = 0;
    }
  },
  str: () => 1,
  up: u => 'Fenn is up, with ' + u.shafts + ' arrow' + (u.shafts == 1 ? '' : 's') + '.',
  bar: u => `<span>Arrows${pips(u.shafts, 3, '#f0d8a0')}</span>`,
  st: u => (u.aimed ? 'watching a line' : ''),
  step(u) {
    const l = game.shafts.filter(s => !s.u && Math.hypot(s.x - u.x, s.y - u.y) < 13);
    if (l.length) {
      game.shafts = game.shafts.filter(s => !l.includes(s));
      u.shafts = Math.min(3, u.shafts + l.length);
      pop(u.x, u.y, '+' + l.length, '#fff0b0');
      sfx('step', u.x);
    }
  },
  hud() {
    const k = game.kickO && game.kickO.k;
    const e = !game.hero.shafts;
    const n = recallDmg(game.hero);
    B(0, 'Shoot', 'aim it', e, k == 'shoot');
    B(
      1,
      'Recall',
      game.shafts.length ? (n ? n + ' damage' : 'hits nobody') : 'nothing out',
      !game.shafts.length,
      0,
      n > 1 ? '#f0d8a0' : '',
    );
    B(4, 'Pin', 'sends flying', e, k == 'pin');
    B(5, 'Watch', 'a line', e || game.hero.aimed, k == 'watch');
    B(2, 'Hop', 'over things', 0, game.spell == HOP);
  },
  arm(i) {
    if ((i == 0 || i == 4 || i == 5) && !quiver(game.hero)) return;
    if (i == 0)
      aimAt(
        {
          hint: 'Pull back anywhere, like a bow. Let go to shoot. Walls add damage.',
          says: A => shotSays(game.hero, flight(game.hero, A)),
          draw: (A, t) => drawFlight(flight(game.hero, A), t, '#fff0c8'),
          go: shoot,
        },
        'shoot',
      );
    else if (i == 4)
      aimAt(
        {
          hint: 'Pull back anywhere, like a bow. Let go to send them flying.',
          says: A => {
            const q = flight(game.hero, A, 0, PINR);
            if (!q.v) return 'Hits nobody. Pin has a short range.';
            const n = shotDmg(game.hero, q, 1);
            if (!n) return 'The shield stops it.';
            const z = pinWay(q.v, q.A ?? A);
            return z.hit == 'fall'
              ? 'Drives ' + q.v.n + ' over the edge!'
              : z.hit == 'drop'
                ? 'Drives ' + q.v.n + ' off the balcony!'
                : z.hit == 'smash'
                  ? 'Sends ' + q.v.n + ' ' + flySays(z)
                  : z.hit == 'fire' || z.hit == 'lava' || z.hit == 'hearth'
                    ? 'Nails ' + q.v.n + ' in the fire!'
                    : z.hit
                      ? 'Nails ' + q.v.n + ' in place.'
                      : 'Sends ' + q.v.n + ' flying' + (/fire/.test(flySays(z)) ? ' through the fire!' : '.');
          },
          draw: (A, t) => {
            const q = flight(game.hero, A, 0, PINR);
            drawFlight(q, t, '#fff0c8');
            if (q.v) {
              const z = pinWay(q.v, q.A ?? A);
              for (const [x, y] of z.path) {
                ox.globalAlpha = 0.3;
                ox.fillStyle = z.hit == 'fall' ? '#5ab4ff' : '#ff8a3a';
                ox.fillRect(x * TS + 2, y * TS + 2, TS - 4, TS - 4);
              }
            }
          },
          go: pin,
        },
        'pin',
      );
    else if (i == 5)
      aimAt(
        {
          hint: 'Pull back anywhere to pick a line. It bounces too.',
          says: () => 'The first one to step on this line gets shot for 3, more off a wall, and stops.',
          draw: (A, t) => drawFlight(flight(game.hero, A), t, '#ff9ac6', 3),
          go: watch,
        },
        'watch',
      );
    else if (i == 1) recall();
    else if (i == 2) {
      game.spell = game.spell == HOP ? -1 : HOP;
      if (game.spell == HOP) say('Tap where to land.');
      hud();
    }
  },
  tap(f, x, y) {
    hop(x, y);
  },
  says: () => '',
  range: () => 86,
  tiles(box, pt) {
    if (game.spell == HOP)
      for (let y = 4; y < game.RH / TS; y++)
        for (let x = 0; x < game.RW / TS; x++)
          if (hopTo(x, y)) box(x, y, '#f0d8a0', 0.16 + 0.05 * Math.sin(pt / 160));
  },
  gear(u, x, y) {
    const f = u.flip ? -1 : 1;
    ox.fillStyle = '#c88a4a';
    for (let i = -7; i <= 7; i++) ox.fillRect(x + f * Math.round(3 * (1 - (i / 7) ** 2)), y + i, 1, 1);
    dot(x, y - 7, 1, 15, '#efe6d2');
    if (u.shafts > 0 && u.aimed) dot(f > 0 ? x - 3 : x - 3, y, 7, 1, '#fff0c8');
  },
  over(u, list, t) {
    if (!SHOW.bodies)
      list.push({
        y: u.y - 0.05,
        f: () => {
          for (let i = 0; i < Math.min(3, u.shafts); i++) {
            const x = (u.x + (u.flip ? 3 : -5) + i) | 0;
            dot(x, u.y - 17 - (i & 1), 1, 3, '#efe6d2');
            dot(x, u.y - 18 - (i & 1), 1, 1, '#5cce96');
          }
        },
      });
    for (const s of game.shafts) {
      if (s.u && s.u.hp <= 0) s.u = null;
      if (s.u && s.u.x > 0) {
        s.x = s.u.x;
        s.y = s.u.y;
      }
      list.push({
        y: s.y + 0.5,
        f: () => {
          const c = Math.cos(s.A);
          const q = Math.sin(s.A);
          const y = s.y - (s.u ? 9 : 5);
          for (let i = 0; i < 9; i++)
            dot(s.x - c * i, y - q * i, 1, 1, i > 6 ? '#5cce96' : i < 2 ? '#e8eef4' : '#c89a5a');
        },
      });
    }
    if (game.watching && game.watching.h == u && !game.over)
      list.push({ y: -1, f: () => drawFlight(game.watching.q, t, '#ff78b2', 4) });
  },
};
