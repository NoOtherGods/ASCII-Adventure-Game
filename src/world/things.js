// Things you can use: barrels, bells, ropes, lanterns, braziers

import { PAL, spray, vfx } from '../art/effects.js';
import { P, W, WB } from '../art/paint.js';
import { game } from '../core/game.js';
import { cv } from '../core/gpu.js';
import { ox } from '../core/loop.js';
import { beat, sfx } from '../core/sound.js';
import { me } from '../core/state.js';
import { $, R, clamp, rnd } from '../core/util.js';
import { out } from '../core/view.js';
import { tgn } from '../enemies/plan.js';
import { aimHint } from '../fight/aim.js';
import { plunge, tumble } from '../fight/cliffs.js';
import { anim, wait } from '../fight/clock.js';
import { doorOut } from '../fight/doors.js';
import { daze, disable, hurt, pop, scorch } from '../fight/hurt.js';
import { push, vt } from '../fight/push.js';
import { los } from '../fight/sight.js';
import { TS, TW, tc, tf } from '../fight/state.js';
import { react } from '../fight/strike.js';
import { doAct, reveal } from '../fight/turn.js';
import { DIRS, all, dist, hotTile, look, near, walk, who } from '../fight/units.js';
import { T2, cap1 } from '../fight/words.js';
import { FOOT, LIP, isUp } from '../rooms/tilemap.js';
import { boom } from '../run/loot.js';
import { hud } from '../ui/hud.js';
import { burnMark, crack } from './marks.js';
import {
  FW,
  GRAV,
  burn,
  chunk,
  flash,
  fuel,
  gap0,
  hide,
  ignite,
  nearFire,
  say,
  shards,
  spill,
  tips,
  wet,
} from './stuff.js';
import { route } from './walk.js';
import { wreckNear } from './wreck.js';

// Out of a painted door you go flying: a long way, limp, and the landing itself doesn't hurt. Fires and ledges still do.
export const DOORFLY = 4;
export const kegAt = (X, Y) =>
  game.props.find(o => o.k == 'barrel' && Math.hypot(o.x - tc(X), o.y - tf(Y)) < 13);
// Somebody got thrown into a barrel: it bursts all over them, or goes up if there's fire about
export async function burstKeg(o, u) {
  if (!game.props.includes(o)) return;
  const x = o.x;
  const y = o.y;
  const hot =
    nearFire(x, y, 18) ||
    u.burning ||
    game.lights.some(l => l.on && l.type == 'fire' && Math.hypot(l.x - x, l.y - y) < 24);
  if (hot && !game.over) {
    await explode(o);
    return;
  }
  game.props = game.props.filter(q => q != o);
  if (o.undo) {
    o.undo();
    game.dirty = true;
    game.gdirty = 0.01;
  }
  game.shake = Math.max(game.shake, 7);
  sfx('boom', x);
  shards(x, y, 10, ['#7a4a2a', '#4a2c1a', '#8a8480'], 30);
  spill(x, y, 0, 16, 19);
  if (u.hp > 0) {
    u.booze = 1;
    pop(u.x, u.y - 12, 'Soaked in oil', '#ffd27a');
  }
  await wait(0.2);
}

// ---- the room as a weapon, for both sides ----
export const cone = (u, l, a) => {
  const x = u.x - l.bx;
  const y = u.y - l.by;
  const d = Math.hypot(x, y);
  if (d > 58 || d < 4) return false;
  let q = Math.atan2(y, x) - a;
  q = Math.atan2(Math.sin(q), Math.cos(q));
  return Math.abs(q) < 0.5;
};
export const snap = a => (Math.round(a / (Math.PI / 4)) * Math.PI) / 4;
export async function kickBy(u, l) {
  const a = snap(Math.atan2(l.by - u.y, l.bx - u.x));
  const on = l.k > 0.2;
  const dx = Math.cos(a);
  const dy = Math.sin(a);
  look(u, dx, dy);
  tips.push({ l, dx, dy, t: 0 });
  l.kicked = true;
  game.shake = 3;
  sfx('clang', l.bx);
  if (u.bad && game.hero.ready && cone(game.hero, l, a)) {
    l.dir = a;
    await wait(0.12);
    await react(l);
  }
  await wait(0.55);
  if (on)
    for (const v of all())
      if (v != u && cone(v, l, a)) {
        hurt(v, 2, T2(v, 'Burning coals hit you.', 'Burning coals hit %.'));
        scorch(v);
      }
  await wait(0.6);
}
export async function cutBy(u, l) {
  look(u, l.x - u.x, l.y - u.y);
  l.fall = 1;
  l.v = 0;
  const on = l.k > 0.2;
  const q = l.big ? 28 : 17;
  if (u.bad && near(game.hero, l.px, l.py, q)) await react('lantern');
  await wait(0.5);
  for (const v of all())
    if (near(v, l.px, l.py, q)) {
      const w = l.big ? 'chandelier' : 'lantern';
      hurt(v, on ? 3 : 1, T2(v, 'The ' + w + ' lands on you.', 'The ' + w + ' lands on %.'));
      if (on) scorch(v);
    }
  await wait(0.5);
}
export async function boozeBy(u, x, y) {
  const f = u.x;
  const g = u.y;
  sfx('whoosh', f);
  look(u, x - f, y - g);
  const d = Math.hypot(x - f, y - g) || 1;
  const Tm = clamp(d / 170, 0.28, 0.8);
  chunk({
    k: 'bottle',
    t: 0,
    x: f,
    y: g + 1,
    z: 12,
    vx: (x - f) / Tm,
    vy: (y - g - 1) / Tm,
    vz: (GRAV * Tm) / 2 - 12 / Tm,
    w: 3,
  });
  await wait(Tm);
  sfx('glass', x);
  await wait(0.35);
  for (const v of all())
    if (near(v, x, y, 19)) {
      v.booze = 1;
      if (hotTile(v.tx, v.ty) || v.burning) {
        hurt(v, 2, T2(v, 'You go up in flames.', '% goes up in flames.'));
        scorch(v);
      } else
        say(T2(v, 'You’re soaked in booze. Stay away from fire.', '% is soaked in booze. Fire does double.'));
    }
  await wait(0.3);
}
export function useRoom(t, l) {
  if (game.lock || game.over || game.hero.ap < 1 || game.hero.hang) return;
  const q = t == 'kick' ? 27 : 66;
  if (dist(l) > q) {
    say(t == 'kick' ? 'Stand next to it to kick it.' : 'Get closer to cut it down.');
    return;
  }
  reveal();
  doAct(() => (t == 'kick' ? kickBy(game.hero, l) : cutBy(game.hero, l)));
}

// Things you can use
export const thing = (x, y) =>
  game.props
    .filter(o => Math.hypot(o.x - x, o.y - o.z - y) < o.tap)
    .sort((a, b) => Math.hypot(a.x - x, a.y - a.z - y) - Math.hypot(b.x - x, b.y - b.z - y))[0];
export const folk = () => (game.fight ? all().filter(u => !u.hang) : [me]);
export function useThing(o) {
  hide();
  const w = who();
  const d = Math.hypot(o.x - w.x, o.y - w.y);
  if (o.k == 'bell' && game.bellRest > 0) {
    say('The bell is still humming. Give it a moment.');
    return;
  }
  if (o.k == 'barrel' && d <= o.reach && !game.lock && !game.over && (!game.fight || game.hero.ap)) {
    game.spell = -1;
    game.arm = -1;
    game.kickO = o;
    game.kickA = null;
    game.pan = null;
    say((game.kickSaid = aimHint()));
    if (game.fight) hud();
    return;
  }
  if (game.fight) {
    if (d > o.reach) {
      say('Get closer first.');
      return;
    }
    reveal();
    doAct(() => o.use(game.hero));
    return;
  }
  if (d <= o.reach) o.use(me);
  else {
    game.path = route(o.x, o.y);
    say('Walk up to it, then tap it again.');
  }
}
export function menuThing(o) {
  const m = $('menu');
  m.replaceChildren();
  const b = document.createElement('button');
  b.textContent = o.verb;
  b.onclick = () => useThing(o);
  m.append(b);
  const q = cv.getBoundingClientRect();
  const k = (game.scale * q.width) / cv.width;
  m.hidden = false;
  m.style.left = clamp((o.x - game.cam[0]) * k, 70, q.width - 70) + 'px';
  m.style.top = Math.max(60, (o.y - o.z * 1.6 - game.cam[1]) * k - 10) + 'px';
}
export async function explode(o) {
  if (!game.props.includes(o)) return;
  game.props = game.props.filter(q => q != o);
  if (o.undo) {
    o.undo();
    game.dirty = true;
    game.gdirty = 0.01;
  }
  await blast(o.x, o.y);
}
async function blast(x, y) {
  boom(x, y);
  burnMark(x, y, 27);
  crack(x, y, 30, 9);
  wreckNear(x, y, 30);
  game.shake = 9;
  game.hold = 0.07;
  beat(0.6, x, y);
  sfx('boom', x);
  flash.push({ x, y, i: 7, z: 20, r: 300 });
  vfx('ring', x, y, 0.6, { p: 'fire', r: 58 });
  vfx('burst', x, y - 10, 0.95, { p: 'fire', r: 36 });
  for (let i = 0; i < 7; i++)
    vfx('burst', x + rnd(-26, 26), y + rnd(-24, 6), 0.6, { p: 'fire', r: rnd(9, 15), wait: 0.06 + i * 0.07 });
  spray(x, y - 6, 80, 170, PAL.fire, { up: 35 });
  shards(x, y, 8, ['#7a4a2a', '#4a2c1a', '#8a8480'], 26);
  for (let i = 0; i < 26; i++)
    game.parts.push({
      x: x + rnd(-14, 14),
      y: y - 6 + rnd(-10, 8),
      vx: rnd(-16, 16),
      vy: rnd(-34, -8),
      a: 0,
      l: rnd(0.8, 2.2),
      s: '#2c262a',
      z: rnd(4, 8),
    });
  for (let v = -24; v <= 24; v += 6)
    for (let u = -24; u <= 24; u += 6) if (u * u + v * v < 580) ignite(x + u, y + v, 0.8, 0, true);
  await wait(0.2);
  for (const u of folk())
    if (!game.over && game.fight && near(u, x, y, 32)) {
      hurt(u, 3, T2(u, 'The barrel blows up on you!', 'The barrel blows up on %!'));
      if (game.over) return;
      if (u.hp <= 0) continue;
      if (!out(u)) scorch(u);
      const a = (Math.round(Math.atan2(u.y - y, u.x - x) / (Math.PI / 4)) + 8) % 8;
      await push(u, ...DIRS[a], 1);
    }
  for (const q of [...game.props]) if (q.k == 'barrel' && Math.hypot(q.x - x, q.y - y) < 36) await explode(q);
  await wait(0.3);
}
// Rolled into you it hurts. Dropped on you it's a disaster.
async function barrelDrop(x) {
  const y = FOOT + 13;
  const a = game.rolling.x;
  const b = game.rolling.y;
  sfx('whoosh', x);
  await anim(0.36, k => {
    game.rolling.x = a + (x - a) * k;
    game.rolling.y = b + (y - b) * k;
    game.rolling.z = 10 * Math.sin(Math.min(1, k * 1.7) * 3.14);
    game.rolling.a += 0.06;
  });
  game.rolling = null;
  game.shake = 10;
  game.hold = 0.07;
  beat(0.7, x, y);
  sfx('boom', x);
  shards(x, y, 10, ['#7a4a2a', '#4a2c1a', '#8a8480'], 34);
  vfx('ring', x, y, 0.5, { p: 'light', r: 34 });
  const got = game.fight ? folk().filter(v => !isUp(v) && near(v, x, y, 19)) : [];
  const hot =
    nearFire(x, y, 20) ||
    game.lights.some(l => l.on && l.type == 'fire' && Math.hypot(l.x - x, l.y - y) < 26);
  for (const v of got) {
    hurt(v, 6, T2(v, 'A barrel drops on you from the balcony!', 'A barrel drops right on %!'));
    if (!game.over && v.hp > 0) {
      v.booze = 1;
      if (v.bad) disable(v, 'stun');
      else daze(v);
    }
  }
  if (!got.length) say('The barrel smashes on the floor below. That oil will burn.');
  if (game.over) return;
  if (hot) await blast(x, y);
  else spill(x, y, 0, 20, 22);
  await wait(0.35);
}
// One bit of a barrel's roll: where it gets to, and what stops it
export function rollStep(x, y, dx, dy, u) {
  const X = x + dx * 8;
  const Y = y + dy * 8;
  const D =
    game.doors.length > 1 &&
    game.doors.find(
      d => Math.hypot(tc(d.tx) - X, tf(d.ty) - Y) < 7 && Math.hypot(tc(d.tx) - x, tf(d.ty) - y) > 7,
    );
  if (D) {
    const o = doorOut(D.tx, D.ty);
    const q = DIRS[o.A];
    const l = Math.hypot(...q);
    return { X: tc(o.tx) + q[0] * 5, Y: tf(o.ty) + q[1] * 5, to: [q[0] / l, q[1] / l] };
  }
  const i = (Y | 0) * W + (X | 0);
  if (game.room.high && y < LIP && Y >= LIP && game.occ[i] > 4)
    return { X: clamp(X, 24, game.RW - 24), Y: FOOT + 13, end: 'drop' };
  if (X < 4 || X > game.RW - 4 || Y < WB || Y > game.RH - 4 || game.occ[i] > 4)
    return { X: x, Y: y, end: 'wall' };
  if (gap0(i)) return { X, Y, end: 'gone' };
  const v = folk().find(v => v != u && Math.hypot(v.x - X, v.y - Y) < 13);
  return { X, Y, v, end: v ? 'hit' : '' };
}
export const ROLL = 22;

export async function roll(u, o, way) {
  const a = way ?? (Math.round(Math.atan2(o.y - u.y, o.x - u.x) / (Math.PI / 4)) * Math.PI) / 4;
  const dx0 = Math.cos(a);
  const dy0 = Math.sin(a);
  let dx = dx0;
  let dy = dy0;
  let wn = 0;
  let [px, py] = DIRS[(Math.round(a / (Math.PI / 4)) + 8) % 8];
  look(u, dx, dy);
  game.props = game.props.filter(q => q != o);
  o.undo();
  game.dirty = true;
  game.gdirty = 0.01;
  game.shake = 2;
  game.rolling = { x: o.x, y: o.y, a: 0, z: 0 };
  let hitU = null;
  let gone = false;
  for (let i = 0; i < ROLL && !hitU && !gone; i++) {
    const { X, Y, v, end, to } = rollStep(game.rolling.x, game.rolling.y, dx, dy, u);
    if (to) {
      if (wn++) break;
      [dx, dy] = to;
      px = Math.sign(Math.round(dx));
      py = Math.sign(Math.round(dy));
      sfx('light', X);
      game.rolling.x = X;
      game.rolling.y = Y;
      flash.push({ x: X, y: Y, i: 2, w: 1 });
      continue;
    }
    if (end == 'drop') {
      await barrelDrop(X);
      return;
    }
    if (end == 'wall') break;
    if (end == 'gone') {
      gone = true;
      break;
    }
    hitU = v;
    const A = game.rolling.x;
    const B = game.rolling.y;
    await anim(0.045, k => {
      game.rolling.x = A + (X - A) * k;
      game.rolling.y = B + (Y - B) * k;
      game.rolling.a += 0.05;
    });
    if (i % 2) spill(X, Y, 0, 1, 7);
  }
  const x = game.rolling.x;
  const y = game.rolling.y;
  if (gone) {
    await anim(0.8, k => {
      game.rolling.x = x + dx * (8 + k * 10);
      game.rolling.y = y + dy * (8 + k * 10);
      game.rolling.z = -k * k * 140;
    });
    game.rolling = null;
    game.sky = Math.max(game.sky, 0.25);
    say('The barrel vanishes into the clouds.');
    return;
  }
  game.rolling = null;
  wreckNear(x + dx * 9, y + dy * 7, 9);
  const hot =
    nearFire(x, y, 18) ||
    game.lights.some(l => l.on && l.type == 'fire' && Math.hypot(l.x - x, l.y - y) < 24);
  if (hot) {
    await blast(x, y);
    return;
  }
  shards(x, y, 6, ['#7a4a2a', '#4a2c1a', '#8a8480'], 22);
  spill(x, y, 0, 16, 19);
  if (hitU && game.fight) {
    hurt(
      hitU,
      2,
      T2(
        hitU,
        'The barrel slams into you. You’re covered in oil.',
        'The barrel slams into %. Oil everywhere.',
      ),
    );
    if (!game.over && hitU.hp > 0) {
      hitU.booze = 1;
      await push(hitU, px, py, 1);
    }
  } else say('The barrel bursts. That oil will burn.');
  await wait(0.3);
}
export async function ring(u, o) {
  sfx('bell', o.x);
  game.bellRest = 3;
  o.t = 1;
  game.shake = 6;
  for (let w = 0; w < 3; w++) {
    waves.push({ x: o.x, y: o.y, r: 6, l: 1 });
    await wait(0.12);
  }
  for (const v of folk())
    if (game.fight && v != u && Math.hypot(v.x - o.x, v.y - o.y) < 92) {
      if (v.bad)
        say(
          disable(v, 'stun') ? 'The bell rattles their skulls. Stunned.' : cap1(v.n) + ' covered their ears.',
        );
      else {
        v.daze = 1;
        say(
          T2(
            v,
            'The bell rattles your skull. You lose an action next turn.',
            'The bell rattles %. They lose an action next turn.',
          ),
        );
      }
      pop(v.x, v.y, 'Dazed', '#ffe9a8');
    }
  if (!game.fight) say('The bell rolls out over the valley.');
  await wait(0.4);
}
let waves = [];
export async function dropBridge(why) {
  if (!game.props.some(o => o.k == 'rope')) return;
  game.props = game.props.filter(o => o.k != 'rope');
  sfx('boom', 256);
  say(why || 'The rope snaps and the bridge falls!');
  game.shake = 6;
  const [x0, y0, x1, y1] = game.room.rope;
  for (let y = y0 - 6; y < y1 + 2; y++)
    for (let x = x0; x < x1; x++) {
      const i = y * W + x;
      if (game.nrm[i * 4 + 3] == 3 || game.nrm[i * 4 + 2] > 8) continue;
      if (R(x >> 2, y >> 1) < 0.1)
        chunk({
          k: 'bit',
          x,
          y,
          vx: rnd(-14, 14),
          vy: rnd(-6, 6),
          vz: rnd(-10, 20),
          c: R(x, y) < 0.5 ? '#8a5c34' : '#5a3a22',
          w: 2,
        });
      P(x, y, [0, 0, 0], 0, 0, 0, ' ', 3);
    }
  for (let i = 0; i < wet.length; i++) {
    const X = (i % FW) * 8 + 4;
    const Y = ((i / FW) | 0) * 8 + 4;
    if (X > x0 && X < x1 && Y > y0 && Y < y1) {
      wet[i] = burn[i] = fuel[i] = 0;
    }
  }
  game.dirty = true;
  game.gdirty = 0.01;
  for (const u of folk())
    if (game.fight && !game.over && u.hp > 0 && vt(u.tx, u.ty)) {
      let e = null;
      for (const [a, b] of DIRS) {
        const X = u.tx + a;
        const Y = u.ty + b;
        if (walk(X, Y)) e = [X, Y];
      }
      if (e) {
        await tumble(u, e, u.tx - e[0], u.ty - e[1]);
      } else await plunge(u, T2(u, 'You fall with the bridge.', '% falls with the bridge.'));
    }
  await wait(0.3);
}
export function propPlan(m, add) {
  for (const o of game.props) {
    if (o.k == 'bell' && game.bellRest > 0) continue;
    for (const [k] of m) {
      const x = tc(k % TW);
      const y = tf((k / TW) | 0);
      const d = Math.hypot(o.x - x, o.y - y);
      if (d > o.reach) continue;
      if (o.k == 'bell' && Math.hypot(game.hero.x - o.x, game.hero.y - o.y) < 92) {
        add('prop', 'Ring the bell to daze ' + tgn(), 1.9, {
          o,
          to: k,
          z: (X, Y) => Math.hypot(X - o.x, Y - o.y) < 92,
        });
        break;
      }
      if (o.k == 'rope' && vtRope(game.hero.tx, game.hero.ty) && !vtRope(k % TW, (k / TW) | 0)) {
        add('prop', 'Cut the rope bridge', 3.6, {
          o,
          to: k,
          z: (X, Y) => vtRope((X / TS) | 0, (Y / TS) | 0),
        });
        break;
      }
      if (o.k == 'barrel') {
        const a = (Math.round(Math.atan2(o.y - y, o.x - x) / (Math.PI / 4)) + 8) % 8;
        const [u, v] = DIRS[a];
        const n = Math.hypot(u, v);
        const f = (X, Y) => {
          const t = ((X - o.x) * u + (Y - o.y) * v) / n;
          return t > 4 && t < 150 && Math.abs((X - o.x) * v - (Y - o.y) * u) / n < 12;
        };
        const dr = game.room.high && o.y < LIP && !isUp(game.hero);
        if (
          dr
            ? v > 0 && game.hero.y < FOOT + 20 && Math.abs(o.x + u * Math.abs(LIP - o.y) - game.hero.x) < 16
            : f(game.hero.x, game.hero.y) && los(o, game.hero)
        ) {
          add('prop', (dr ? 'Drop a barrel on ' : 'Kick a barrel at ') + tgn(), dr ? 3.6 : 2.6, {
            dmg: dr ? 6 : 2,
            o,
            to: k,
            z: f,
          });
          break;
        }
      }
    }
  }
}
export const vtRope = (x, y) =>
  game.room.rope &&
  game.props.some(o => o.k == 'rope') &&
  x * TS >= game.room.rope[0] &&
  x * TS < game.room.rope[2] &&
  y * TS >= game.room.rope[1] &&
  y * TS < game.room.rope[3];
export const edgy = (x, y, dx, dy) => (vt(x - dx, y - dy) || vt(x - 2 * dx, y - 2 * dy) ? 3 : 0);

export function thingItems(list, t) {
  for (const o of game.props)
    if (o.k == 'bell') {
      o.t = Math.max(0, (o.t || 0) - 0.006);
      const a = (Math.sin(t * 9) * o.t * 5) | 0;
      const x = (o.x + a) | 0;
      const y = o.y - 15;
      list.push({
        y: o.y,
        f: () => {
          const L = 0.3 + Math.min(0.7, game.sky);
          for (const [u, v, w, h, c] of [
            [-3, -13, 7, 2, '#6a5024'],
            [-5, -11, 11, 4, '#8c6a2c'],
            [-6, -7, 13, 6, '#7a5a26'],
            [-8, -1, 17, 3, '#a88238'],
            [-9, 2, 19, 2, '#5e4620'],
          ]) {
            ox.fillStyle = c;
            ox.fillRect(x + u, y + v, w, h);
          }
          ox.fillStyle = L > 0.6 ? '#ffffff' : '#e8c878';
          ox.fillRect(x - 4, y - 10, 1, 10);
          ox.fillStyle = '#2a2018';
          ox.fillRect(x - 1 - a, y + 4, 3, 3);
        },
      });
    }
  if (game.rolling)
    list.push({
      y: game.rolling.y,
      f: () => {
        const x = game.rolling.x | 0;
        const y = (game.rolling.y - game.rolling.z) | 0;
        ox.fillStyle = '#6e4326';
        ox.fillRect(x - 7, y - 10, 14, 10);
        ox.fillStyle = '#8e5a34';
        ox.fillRect(x - 7, y - 8 + (((game.rolling.a * 40) | 0) % 6), 14, 2);
        ox.fillStyle = '#8a8790';
        ox.fillRect(x - 5, y - 10, 1, 10);
        ox.fillRect(x + 4, y - 10, 1, 10);
      },
    });
  waves = waves.filter(w => (w.l -= 0.02) > 0);
  for (const w of waves) {
    w.r += 1.9;
    list.push({
      y: 998,
      f: () => {
        ox.globalAlpha = w.l * 0.6;
        ox.strokeStyle = '#ffe9a8';
        ox.lineWidth = 1;
        ox.beginPath();
        ox.ellipse(w.x, w.y - 6, w.r, w.r * 0.62, 0, 0, 7);
        ox.stroke();
        ox.globalAlpha = 1;
      },
    });
  }
}
