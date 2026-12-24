// Striking and shoving

import { vfx } from '../art/effects.js';
import { LOOK, lookOf } from '../art/looks.js';
import { SHOW } from '../core/flags.js';
import { game } from '../core/game.js';
import { sfx } from '../core/sound.js';
import { calm, me } from '../core/state.js';
import { blocked, clang, unaware } from '../enemies/kinds.js';
import { climb } from './cliffs.js';
import { anim, wait } from './clock.js';
import { DOORC, doorOut } from './doors.js';
import { hurt, pop } from './hurt.js';
import { push, slide, vt } from './push.js';
import { los, unseen } from './sight.js';
import { tc, tf } from './state.js';
import { doAct, reveal } from './turn.js';
import { DIRS, foes, gap, hotTile, look, open, walk } from './units.js';
import { T2, cap1 } from './words.js';
import { CL, mag } from '../heroes/heroes.js';
import { imbHit } from '../heroes/mage.js';
import { backTo, shN, sly } from '../heroes/thief.js';
import { has, pilfer } from '../run/gear.js';
import { proc } from '../run/loot.js';
import { flash, say, shards } from '../world/stuff.js';
import { DOORFLY, cone } from '../world/things.js';

export const SHOVE = 11;

export const PACE = 3;
export const legs1 = (u, n) => Math.max(0, Math.ceil((n - (u.left || 0)) / PACE));
export const reachOf = u => (u.left || 0) + Math.max(0, u.ap) * PACE;
export const beside = () => foes().filter(f => gap(f, game.hero.tx, game.hero.ty) <= 1);
export const thruDoor = f => {
  if (!f || gap(f, game.hero.tx, game.hero.ty) <= 1 || game.doors.length < 2) return null;
  const i = game.doors.findIndex(
    (d, i) => gap(game.hero, d.tx, d.ty) <= 1 && gap(f, game.doors[1 - i].tx, game.doors[1 - i].ty) <= 1,
  );
  return i < 0 ? null : game.doors[1 - i];
};
export const mark = () => {
  const b = foes().filter(f => gap(f, game.hero.tx, game.hero.ty) <= 1 || thruDoor(f));
  return b.includes(game.foe) ? game.foe : b.sort((p, q) => p.hp - q.hp)[0];
};
export function strikeDmg(f = mark()) {
  const D = thruDoor(f);
  if (blocked(f, D ? tc(D.tx) : game.hero.x, D ? tf(D.ty) : game.hero.y)) return 0;
  const dx = D ? 98 : f.tx - game.hero.tx;
  const dy = f.ty - game.hero.ty;
  return (
    ((game.hero.hidden == 1
      ? 6
      : sly(game.hero)
        ? backTo(f)
          ? 5
          : 2
        : mag(game.hero)
          ? 2
          : CL().str
            ? CL().str(f)
            : 3) +
      (f.frozen ? 4 : !sly(game.hero) && (f.blind || f.stun || unaware(f)) ? 2 : 0) +
      (!D && !open(f.tx + dx, f.ty + dy) && !vt(f.tx + dx, f.ty + dy) ? 2 : 0)) *
    (game.hero.dbl ? 2 : 1)
  );
}
// Which way a punch out of a door sends someone: away from it, or along its arrow if they're standing on it
const doorWay = (D, f) =>
  f.tx == D.tx && f.ty == D.ty ? DIRS[D.A] : [Math.sign(f.tx - D.tx), Math.sign(f.ty - D.ty)];
export const doorPath = (D, f) => slide({ ...f, of: f, nod: 1, soft: 1 }, ...doorWay(D, f), DOORFLY);
async function doorFling(D, f) {
  f.soft = f.nod = 1;
  try {
    await push(f, ...doorWay(D, f), DOORFLY);
  } finally {
    f.soft = f.nod = 0;
  }
}
export function strike(f) {
  if (game.hero && game.hero.hang) {
    if (!game.lock && !game.over) doAct(() => climb(game.hero), 2);
    return;
  }
  f = f && f.bad ? f : mark();
  if (game.lock || game.over || !f) return;
  game.foe = f;
  const DD = thruDoor(f);
  const n = strikeDmg(f);
  const ic = f.frozen;
  const hid = game.hero.hidden;
  const wallHit = !open(2 * f.tx - game.hero.tx, 2 * f.ty - game.hero.ty);
  reveal();
  game.hero.next =
    mag(game.hero) || sly(game.hero)
      ? mag(game.hero)
        ? 'slash'
        : 'stab'
      : ['slash', 'chop'].includes((lookOf(game.hero) || {}).act)
        ? LOOK[game.hero.cls].act
        : 'slash';
  doAct(async () => {
    const u = game.hero;
    const D0 = DD && doorOut(DD.tx, DD.ty);
    const dx = D0 ? tc(D0.tx) - u.x : f.x - u.x;
    const dy = D0 ? tf(D0.ty) - u.y : f.y - u.y;
    const a = u.x;
    const b = u.y;
    const w = u == me ? CL(u).tool.replace('the ', 'your ') : CL(u).tool;
    look(u, dx, dy);
    if (SHOW.bodies && SHOW.motion && calm == 1) await wait(0.1);
    await anim(0.16, k => {
      const q = Math.sin(k * 3.14) * 0.4;
      u.x = a + dx * q;
      u.y = b + dy * q;
    });
    u.x = a;
    u.y = b;
    if (ic) {
      sfx('shatter', f.x);
      pop(f.x, f.y - 14, 'Shatter!', '#bfe6f6');
      shards(f.x, f.y, 8, ['#e8f8ff', '#a8d8ee', '#ffffff'], 34);
      f.frozen = 0;
    }
    flash.push({ x: f.x, y: f.y, i: n > 4 ? 2.4 : 0.8, w: ic ? 2 : 1 });
    u.dbl = n ? 0 : u.dbl;
    if (!n) clang(f);
    else
      hurt(
        f,
        n,
        ic
          ? 'The ice shatters!'
          : hid || unaware(f)
            ? cap1(f.n) + ' never saw it coming.'
            : f.blind || f.stun
              ? 'A clean hit while ' + f.n + ' is helpless.'
              : sly(u) && backTo(f)
                ? 'Right in the back. ' + cap1(f.n) + ' was still checking their pockets.'
                : wallHit
                  ? 'Crushed against the wall.'
                  : T2(u, 'You hit ', '% hits ') + f.n + ' with ' + w + '.',
      );
    if (DD) {
      vfx('ring', tc(DD.tx), tf(DD.ty), 0.35, { p: 'light', r: 14 });
      pop(f.x, f.y - 14, 'Through the door!', DOORC[0][1]);
      if (n && !game.over && f.hp > 0 && !f.hang) await doorFling(DD, f);
    }
    if (n && u == me && has('staff') && !game.over && (f.hp > 0 || !me.held)) pilfer(f, ic);
    if (n) imbHit(u, f);
    proc('strike', u, { f });
    await wait(0.25);
  });
}
export const WAY = 'Now tap which way. Blue goes over the edge, orange hurts.';
export function shoveAt(f, dx = f.tx - game.hero.tx, dy = f.ty - game.hero.ty) {
  const N = shN();
  if (game.bigSh) game.hero.loot = null;
  game.bigSh = 0;
  game.spell = -1;
  game.shoveTo = null;
  reveal();
  game.foe = f;
  const by = game.hero;
  doAct(async () => {
    look(game.hero, f.tx - game.hero.tx, f.ty - game.hero.ty);
    say(game.hero == me ? 'You shove ' + f.n + '.' : game.hero.n + ' shoves ' + f.n + '.');
    if (N > 2) f.open = 1;
    await push(f, dx, dy, N);
    proc('shove', by, { f });
  });
}
export const ready = () => {
  if (game.lock || game.over) return;
  if (!mag(game.hero) || game.hero.ready || game.hero.mana < 2) return;
  doAct(async () => {
    game.hero.mana -= 2;
    game.hero.ready = 1;
    say(
      T2(
        game.hero,
        'You wait for the next attack on you. You’ll turn it around.',
        '% waits for the next attack, ready to turn it around.',
      ),
    );
    await wait(0.2);
  });
};
// Returns true if you turned the attack around. Do it twice running and they won't fall for it.
export async function react(k) {
  if (!game.hero.ready || unseen()) return false;
  game.hero.ready = 0;
  game.foe.seenIt = 2;
  flash.push({ x: game.hero.x, y: game.hero.y, i: 2, w: 1 });
  if (k == 'melee') {
    const f = game.foe;
    const dx = f.tx - game.hero.tx;
    const dy = f.ty - game.hero.ty;
    look(game.hero, dx, dy);
    hurt(
      f,
      1,
      T2(game.hero, 'You catch the blow and throw ', '% catches the blow and throws ') + f.n + ' back.',
    );
    if (!game.over && f.hp > 0) await push(f, dx, dy, 2);
  } else {
    const o = DIRS.map(([a, b]) => [game.hero.tx + a * 2, game.hero.ty + b * 2]).filter(
      ([x, y]) =>
        walk(x, y) &&
        !hotTile(x, y) &&
        los(game.hero, { x: tc(x), y: tf(y) }) &&
        (!k.bx || !cone({ x: tc(x), y: tf(y) }, k, k.dir)),
    )[0];
    if (o) {
      say(T2(game.hero, 'You dive clear.', '% dives clear.'));
      const a = game.hero.x;
      const b = game.hero.y;
      await anim(0.18, q => {
        game.hero.x = a + (tc(o[0]) - a) * q;
        game.hero.y = b + (tf(o[1]) - b) * q;
      });
      game.hero.tx = o[0];
      game.hero.ty = o[1];
    }
  }
  return true;
}
