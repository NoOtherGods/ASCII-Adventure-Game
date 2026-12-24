// Pim: two painted doors

import { dot, vfx } from '../art/effects.js';
import { SP, skin } from '../art/sprites.js';
import { game } from '../core/game.js';
import { beat, sfx } from '../core/sound.js';
import { me } from '../core/state.js';
import { $, rnd } from '../core/util.js';
import { anim, wait } from '../fight/clock.js';
import { DOORC, doorOut, seep, warp } from '../fight/doors.js';
import { disable, hurt, pop } from '../fight/hurt.js';
import { push, slide, vt } from '../fight/push.js';
import { los } from '../fight/sight.js';
import { TS, tc, tf } from '../fight/state.js';
import { doAct, refresh, reveal } from '../fight/turn.js';
import { DIRS, at, foes, gap, hotTile, look, open, unitAt } from '../fight/units.js';
import { cap1 } from '../fight/words.js';
import { CLS } from './heroes.js';
import { B, hud } from '../ui/hud.js';
import { flash, say } from '../world/stuff.js';
import { DOORFLY } from '../world/things.js';

// Pim, the Doorpainter: two painted doors, and everything goes through them
skin(75, {
  ...SP,
  h: [214, 120, 60],
  H: [250, 176, 96],
  s: [238, 190, 156],
  r: [70, 60, 110],
  R: [118, 104, 176],
  c: [226, 220, 204],
  C: [255, 250, 236],
  b: [70, 50, 40],
  g: [255, 110, 190],
  l: [52, 50, 84],
  o: [40, 34, 52],
});
const PAINT = 33;
const SPIN = 34;
const SMEAR = 35;
export const PR = 118;
export const doorFits = (x, y) =>
  open(x, y) &&
  !hotTile(x, y) &&
  !vt(x, y) &&
  !DIRS.some(([a, b]) => vt(x + a, y + b)) &&
  !game.doors.some(d => d.tx == x && d.ty == y) &&
  !at(game.hero, x, y) &&
  Math.hypot(tc(x) - game.hero.x, tf(y) - game.hero.y) < PR &&
  los(game.hero, { x: tc(x), y: tf(y) });
// What would happen to somebody thrown out of a door that points this way
const outOf = (x, y, A) => slide({ tx: x, ty: y, nod: 1, soft: 1, of: {} }, ...DIRS[A], DOORFLY);
export const worthOf = (x, y, A) => {
  const q = outOf(x, y, A);
  return (
    (q.hit == 'fall'
      ? 9
      : q.hit == 'lava' || q.hit == 'hearth'
        ? 5
        : q.hit == 'drop'
          ? 4.5
          : q.hit == 'fire'
            ? 3
            : q.hit == 'body'
              ? q.v.bad
                ? 2.5
                : -4
              : q.hit
                ? 2
                : 0) + (q.path.length ? 0.5 : -3)
  );
};
const bestWay = (x, y) => {
  const d = game.doors[game.doors.length - 1];
  const a = Math.atan2(tf(y) - game.hero.y, tc(x) - game.hero.x);
  let b = null;
  for (let A = 0; A < 8; A++) {
    const s = worthOf(x, y, A) + Math.cos((A * Math.PI) / 4 - a) * 0.6;
    if (!b || s > b[0]) b = [s, A];
  }
  return b[1];
};
// Whoever is standing where a door opens falls straight through
async function dropIn(u, d) {
  const o = doorOut(d.tx, d.ty);
  if (!o || u.hang) return;
  const w = unitAt(o.tx, o.ty, u);
  if (w) {
    say((w == me ? 'You’re' : cap1(w.n) + ' is') + ' in the way of the other door, so nobody falls through.');
    return;
  }
  if (u.kind == 'shield') u.open = 1;
  await warp(u, o.tx, o.ty);
  if (u.bad) {
    pop(u.x, u.y - 10, 'Through!', DOORC[0][1], 1);
    hurt(u, 2, 'The floor opens under ' + u.n + '. Out the other side!');
  } else
    say(
      (u == me ? 'You drop' : cap1(u.n) + ' drops') +
        ' through and comes out over there.'.replace('comes', u == me ? 'come' : 'comes'),
    );
  if (game.over || u.hp <= 0 || !u.bad) return;
  u.nod = u.soft = 1;
  try {
    await push(u, ...DIRS[o.A], DOORFLY);
  } finally {
    u.nod = u.soft = 0;
  }
}
export function paintDoor(x, y, A) {
  const X = (x / TS) | 0;
  const Y = (y / TS) | 0;
  if (!doorFits(X, Y)) {
    say(
      game.doors.some(d => d.tx == X && d.ty == Y)
        ? 'There’s a door there already. Turn spins it.'
        : DIRS.some(([a, b]) => vt(X + a, Y + b))
          ? 'Too close to the edge. The paint won’t hold there.'
          : Math.hypot(x - game.hero.x, y - game.hero.y) >= PR
            ? 'Too far away.'
            : 'No room for a door there.',
    );
    return;
  }
  {
    const t = unitAt(X, Y);
    const q = game.doors[game.doors.length - 1];
    const w = t && q && unitAt(q.tx, q.ty);
    if (w && w != t) {
      say(
        (w == me ? 'You’re' : cap1(w.n) + ' is') +
          ' standing on the door they’d come out of. Move first, then paint.',
      );
      return;
    }
  }
  game.spell = -1;
  doAct(async () => {
    const h = game.hero;
    reveal();
    look(h, x - h.x, y - h.y);
    sfx('whoosh', h.x);
    const i = game.doors.length > 1 ? 0 : game.doors.length;
    const px = tc(X);
    const py = tf(Y);
    const c = DOORC[game.doors.length > 1 ? 1 : i];
    await anim(0.2, k => {
      for (let n = 0; n < 3; n++)
        game.parts.push({
          x: h.x + (px - h.x) * k + rnd(-3, 3),
          y: h.y - 9 + (py - h.y + 9) * k - Math.sin(k * 3.14) * 12 + rnd(-3, 3),
          vx: 0,
          vy: 20,
          a: 0,
          l: 0.35,
          s: c[n & 1],
          z: 2,
        });
    });
    if (game.doors.length > 1) {
      game.doors.shift();
      game.doors.reverse();
      game.doors.reverse();
    }
    const d = { tx: X, ty: Y, A: A ?? bestWay(X, Y), t: 0 };
    game.doors.push(d);
    sfx('hit', px);
    for (let n = 0; n < 18; n++) {
      const q = rnd(0, 6.28);
      game.parts.push({
        x: px,
        y: py - 3,
        vx: Math.cos(q) * 50,
        vy: Math.sin(q) * 26 - 20,
        a: 0,
        l: 0.5,
        s: c[n & 1],
        z: 2,
      });
    }
    flash.push({ x: px, y: py, i: 2, w: 1 });
    say(
      game.doors.length < 2
        ? 'One door. It needs a second one to lead to.'
        : 'Two doors. Whatever goes in one comes out of the other. Turning them is free.',
    );
    await wait(0.15);
    const u = unitAt(X, Y);
    if (u && game.doors.length > 1) await dropIn(u, d);
    seep();
    await wait(0.15);
  });
}
function spin(x, y) {
  const d = game.doors
    .filter(d => Math.hypot(tc(d.tx) - x, tf(d.ty) - y) < 20)
    .sort((a, b) => Math.hypot(tc(a.tx) - x, tf(a.ty) - y) - Math.hypot(tc(b.tx) - x, tf(b.ty) - y))[0];
  if (!d) {
    say('Tap a door to turn it.');
    return;
  }
  d.A = (d.A + 1) % 8;
  sfx('step', tc(d.tx));
  flash.push({ x: tc(d.tx), y: tf(d.ty), i: 0.8, w: 1 });
  const q = outOf(d.tx, d.ty, d.A);
  say(
    q.hit == 'fall'
      ? 'Anyone thrown out of here goes over the edge.'
      : q.hit == 'drop'
        ? 'Anyone thrown out of here goes off the balcony.'
        : q.hit == 'lava' || q.hit == 'hearth' || q.hit == 'fire'
          ? 'Anyone thrown out of here lands in the fire.'
          : q.hit
            ? 'Anyone thrown out of here hits something hard.'
            : 'Anyone thrown out of here lands on clear floor.',
  );
  refresh();
  hud();
}
export const slamHits = () => {
  const m = new Map();
  for (const d of game.doors)
    for (const f of foes()) {
      const g = gap(f, d.tx, d.ty);
      if (f.hang || g > 1) continue;
      m.set(f, (m.get(f) || 0) + (g ? 2 : 5));
    }
  return m;
};
export function slam() {
  const m = slamHits();
  if (!game.doors.length) {
    say('Paint a door first.');
    return;
  }
  if (game.hero.slam) {
    say('Once a turn.');
    return;
  }
  doAct(async () => {
    const h = game.hero;
    h.slam = 1;
    reveal();
    sfx('whoosh', h.x);
    await wait(0.15);
    game.shake = 8;
    for (const d of game.doors) {
      const x = tc(d.tx);
      const y = tf(d.ty);
      const c = DOORC[game.doors.indexOf(d)];
      sfx('big', x);
      sfx('boom', x);
      vfx('ring', x, y, 0.4, { p: 'light', r: 26 });
      flash.push({ x, y, i: 4, w: 1 });
      d.t = 0.2;
      for (let n = 0; n < 26; n++) {
        const q = (n / 26) * 6.28;
        game.parts.push({
          x: x + Math.cos(q) * 8,
          y: y + Math.sin(q) * 5,
          vx: Math.cos(q) * 70,
          vy: Math.sin(q) * 40 - 14,
          a: 0,
          l: 0.4,
          s: c[n & 1],
          z: 2,
        });
      }
    }
    if (m.size) beat(0.4, game.doors[0].tx * TS, game.doors[0].ty * TS);
    for (const [f, n] of m)
      if (!game.over && f.hp > 0)
        hurt(f, n, n > 4 ? 'The door slams on ' + f.n + '.' : 'The slam knocks ' + f.n + ' about.');
    if (!m.size) say('Bang. Nobody was near it.');
    await wait(0.3);
  });
}
export function smear(x, y) {
  const d = game.doors.find(d => Math.hypot(tc(d.tx) - x, tf(d.ty) - y) < 18);
  if (!d) {
    say('Tap the door to smear.');
    return;
  }
  game.spell = -1;
  doAct(async () => {
    const X = tc(d.tx);
    const Y = tf(d.ty);
    const c = DOORC[game.doors.indexOf(d)];
    reveal();
    game.doors = game.doors.filter(q => q != d);
    sfx('glass', X);
    game.shake = 3;
    for (let n = 0; n < 60; n++) {
      const q = rnd(0, 6.28);
      const v = rnd(20, 110);
      game.parts.push({
        x: X,
        y: Y - 4,
        vx: Math.cos(q) * v,
        vy: Math.sin(q) * v * 0.6 - 20,
        a: 0,
        l: rnd(0.4, 0.9),
        s: c[n % 3],
        z: 2,
        gv: 90,
      });
    }
    let n = 0;
    let last = '';
    for (const f of foes())
      if (!f.hang && gap(f, d.tx, d.ty) <= 1 && disable(f, 'blind')) {
        n++;
        last = f.n;
        pop(f.x, f.y - 8, 'Paint in the eyes', '#ffc4ea');
      }
    say(
      n
        ? 'Paint everywhere. ' +
            (n > 1 ? n + ' of them can’t see a thing.' : cap1(last) + ' can’t see a thing.')
        : 'The door’s gone.',
    );
    await wait(0.3);
  });
}
CLS.painter = {
  pow: 1.06,
  n: 'Pim',
  role: 'Doorpainter',
  hp: 8,
  row: 75,
  c: '#ff8ccc',
  tool: 'the brush',
  big: 'Paints two doors. Anything that goes in one comes out of the other.',
  how: '<p><b>Paint</b> Put a door on the floor. With two of them, everything goes through: people, arrows, spells, barrels, water and fire. It comes out the way the arrow points.</p><p>Paint one <b>under an enemy</b> and they fall through: 2 damage, then they go flying out of the other side. Landing doesn’t hurt them, but a fire or a ledge will.</p><p><b>Turn</b> Free, as often as you like.</p><p><b>Slam</b> Both doors slam: 5 damage on a door, 2 next to one.</p><p><b>Smear</b> Wipe a door and blind everyone next to it.</p><p><b>Punch</b> Hit someone through a door and it sends them flying, for the usual damage. Arrows and spells out of a door do 2 more.</p>',
  init: u => {
    u.slam = 0;
  },
  turn: u => {
    u.slam = 0;
  },
  str: () => 2,
  up: u => 'Pim is up. ' + (game.doors.length < 2 ? 'Paint something.' : 'Doors are open.'),
  hud() {
    const n = [...slamHits().values()].reduce((a, b) => a + b, 0);
    B(0, 'Paint', game.doors.length > 1 ? 'moves the older one' : 'a door', 0, game.spell == PAINT);
    B(1, 'Turn', 'free', !game.doors.length, game.spell == SPIN);
    if (game.doors.length && !game.lock && !game.over) $('c1').disabled = false;
    B(
      4,
      'Slam',
      game.hero.slam ? 'done' : n ? n + ' damage' : 'none by a door',
      !game.doors.length || game.hero.slam,
      0,
      n ? '#ff8ccc' : '',
    );
    B(5, 'Smear', 'blinds', !game.doors.length, game.spell == SMEAR);
  },
  arm(i) {
    if (i == 4) {
      slam();
      return;
    }
    const k = [PAINT, SPIN, 0, 0, 0, SMEAR][i];
    game.spell = game.spell == k ? -1 : k;
    if (game.spell == k)
      say(
        k == PAINT
          ? 'Tap where the door goes. Under an enemy works too.'
          : k == SPIN
            ? 'Tap a door to turn it. Tap Turn again when it’s right.'
            : 'Tap the door to wipe.',
      );
    hud();
  },
  tap(f, x, y) {
    if (game.spell == PAINT) {
      if (f && !f.hang) {
        x = f.x;
        y = f.y;
      }
      paintDoor(x, y);
    } else if (game.spell == SPIN) spin(x, y);
    else smear(x, y);
  },
  says: () => '',
  range: () => (game.spell == PAINT ? PR : 0),
  tiles(box, pt) {
    if (game.spell == PAINT) {
      for (let y = 4; y < game.RH / TS; y++)
        for (let x = 0; x < game.RW / TS; x++)
          if (doorFits(x, y)) box(x, y, '#ff8ccc', (unitAt(x, y) ? 0.42 : 0.1) + 0.04 * Math.sin(pt / 160));
    }
    if (game.spell == PAINT || game.spell == SPIN)
      for (const d of game.doors) {
        const q = outOf(d.tx, d.ty, d.A);
        const c = q.hit == 'fall' || q.hit == 'drop' ? '#5ab4ff' : q.hit ? '#ff8a3a' : '#ffd27a';
        for (const [x, y] of q.path) box(x, y, c, 0.35);
      }
  },
  gear(u, x, y) {
    const f = u.flip ? -1 : 1;
    for (let i = 0; i < 9; i++) dot(x - (i >> 2) * f, y + 3 - i, 1, 1, '#a8703c');
    dot(x - 2 * f - 1, y - 8, 3, 2, '#e8e0d0');
    dot(x - 2 * f - 1, y - 10, 3, 2, game.doors.length % 2 ? DOORC[1][0] : DOORC[0][0]);
  },
};
