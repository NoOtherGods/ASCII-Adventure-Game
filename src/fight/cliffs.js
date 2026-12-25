// Fighters grab the edge once. Any hit while hanging, and they're gone

import { Ends } from '../art/ends.js';
import { Rig } from '../art/rig.js';
import { SHOW } from '../core/flags.js';
import { game } from '../core/game.js';
import { beat, sfx } from '../core/sound.js';
import { rnd } from '../core/util.js';
import { anim } from './clock.js';
import { check, finish, hurt, pop } from './hurt.js';
import { vt } from './push.js';
import { tc, tf } from './state.js';
import { DIRS, at, look, open, walk } from './units.js';
import { T2 } from './words.js';
import { unchair } from '../heroes/mimic.js';
import { hud } from '../ui/hud.js';
import { chunk, say } from '../world/stuff.js';

// Cliffs: tough fighters grab the edge once. Any hit while hanging, and they're gone.
// One hand snaps to the lip, the body swings down under it, and there they hang
export async function catchLedge(u, edge, dx, dy) {
  if (u.chair) unchair(u);
  u.hidden = false; // no hiding while you dangle
  dx = Math.sign(Math.round(dx));
  dy = Math.sign(Math.round(dy));
  const X = tc(edge[0]);
  const Y = tf(edge[1]);
  const x = X + dx * 11;
  const y = Y + (dy > 0 ? 8 : dy < 0 ? -14 : 0);
  const a = u.x;
  const b = u.y;
  const D = SHOW.bodies ? Rig.reach(u, dy < 0) : 8;
  u.cling = dy < 0;
  u.hang = edge;
  u.lip = [X + dx * 8, Y + (dy > 0 ? 4 : dy < 0 ? -10 : -2)];
  u.burning = 0;
  look(u, -dx, -dy);
  game.shake = 5;
  sfx('grab', u.x);
  await anim(0.2, k => {
    const e = 1 - (1 - k) * (1 - k);
    u.x = a + (x - a) * e;
    u.y = b + (y - b) * e;
    u.drop = e * D;
  });
}
// Hauls themselves back onto solid ground: the edge they went over, or the nearest spot to it that's free
async function backUp(u, edge) {
  const free1 = ([x, y]) => (walk(x, y) || (at(u, x, y) && open(x, y))) && !vt(x, y);
  let to = null;
  const [ex, ey] = edge || [u.tx, u.ty];
  for (let r = 0; r < 6 && !to; r++)
    for (let b = -r; b <= r && !to; b++)
      for (let a = -r; a <= r && !to; a++)
        if (Math.max(Math.abs(a), Math.abs(b)) == r && free1([ex + a, ey + b])) to = [ex + a, ey + b];
  if (!to) return;
  const x = u.x;
  const y = u.y;
  await anim(0.22, k => {
    u.x = x + (tc(to[0]) - x) * k;
    u.y = y + (tf(to[1]) - y) * k;
  });
  [u.tx, u.ty] = to;
  u.x = tc(to[0]);
  u.y = tf(to[1]);
}
export async function tumble(u, edge, dx, dy) {
  if (u.kind == 'boss') {
    sfx('grab', u.x);
    game.shake = 6;
    await backUp(u, edge);
    hurt(u, 6, 'The ringleader catches the edge and heaves back up. That hurt.');
    return;
  }
  if (u.weak || u.grabbed || u.hp <= 3 || (u.sent && u.bad)) {
    await plunge(
      u,
      T2(u, 'You go over the edge.', u.sent ? '% goes flying off the edge!' : 'Over the edge goes %!'),
    );
    return;
  }
  u.grabbed = 1;
  await catchLedge(u, edge, dx, dy);
  for (let i = 0; i < 10; i++)
    chunk({
      k: 'bit',
      x: u.x + rnd(-6, 6),
      y: u.y,
      vx: rnd(-9, 9),
      vy: rnd(-4, 9),
      vz: rnd(5, 30),
      c: '#7a7480',
      w: 1,
    });
  say(
    T2(
      u,
      'You catch the ledge! Climb up before they get to you.',
      u.bad
        ? '% catches the ledge! Any hit will knock them off.'
        : '% catches the ledge! Climb, or get pulled up.',
    ),
  );
}
export function plunge(u, why) {
  u.hp = 0;
  u.hang = null;
  check();
  say(why);
  sfx('fall', u.x);
  if (!u.weak) {
    beat(0.45, u.x, u.y);
    if (game.room.out) game.sky = Math.max(game.sky, 0.8);
    if (u.bad) pop(u.x, u.y, 'Gone!', '#ffe08a', 1);
  }
  const d0 = u.drop || 0;
  game.shake = 6;
  hud();
  return anim(1, k => {
    u.drop = d0 + k * 45 + k * k * 140;
    if (Math.random() < 0.4)
      game.parts.push({
        x: u.x + rnd(-5, 5),
        y: u.y + u.drop,
        vx: 0,
        vy: -9,
        a: 0,
        l: 0.5,
        s: '#566070',
        z: 2,
      });
  }).then(() => {
    const x = u.x;
    const y = u.y;
    finish(u, true);
    hud();
    if (Ends.on())
      setTimeout(() => {
        if (!game.fight) return;
        sfx('step', x);
        for (let i = 0; i < 9; i++)
          game.parts.push({
            x: x + rnd(-4, 4),
            y: y + rnd(60, 66),
            vx: rnd(-16, 16),
            vy: rnd(-5, 3),
            a: 0,
            l: rnd(0.6, 1.2),
            s: '#7a8494',
            z: 1,
          });
      }, 420);
  });
}
export async function climb(u) {
  const o = [u.hang, ...DIRS.map(([a, b]) => [u.hang[0] + a, u.hang[1] + b])].find(([x, y]) => walk(x, y));
  if (!o) return;
  const a = u.x;
  const b = u.y;
  const d = u.drop;
  await anim(d > 12 ? 0.6 : 0.35, k => {
    const e = k * k * (3 - 2 * k);
    const g = Math.max(0, (e - 0.45) / 0.55);
    u.x = a + (tc(o[0]) - a) * g;
    u.y = b + (tf(o[1]) - b) * g;
    u.drop = d * Math.max(0, 1 - e * 1.25);
  });
  u.drop = 0;
  u.tx = o[0];
  u.ty = o[1];
  u.hang = null;
}
