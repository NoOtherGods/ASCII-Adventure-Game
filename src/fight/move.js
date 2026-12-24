// Getting around in a fight

import { sfx } from '../core/sound.js';
import { anim, wait } from './clock.js';
import { doorOut, warp } from './doors.js';
import { pop } from './hurt.js';
import { vt } from './push.js';
import { TW, tc, tf } from './state.js';
import { DIRS, at, gap, hotTile, look, open, walk } from './units.js';
import { crosses, watchShot } from '../heroes/archer.js';
import { CL, rk } from '../heroes/heroes.js';
import { chairBy, chomp } from '../heroes/mimic.js';
import { fixed, held, letGo, linkOf, tied, towTo, towed, tripped } from '../heroes/rook.js';
import { say } from '../world/stuff.js';
import { leave } from '../world/water.js';

export function flood(u, max) {
  const l0 = u.bad && linkOf(u);
  const post = l0 && tied(u);
  const lim = post && fixed(post) ? Math.max(l0.len, gap(post, u.tx, u.ty)) : 99;
  const m = new Map([[u.ty * TW + u.tx, { d: 0, p: -1 }]]);
  const q = [[u.tx, u.ty]];
  for (let n = 0; n < q.length; n++) {
    const [x, y] = q[n];
    const k = y * TW + x;
    const d = m.get(k).d;
    if (d >= max) continue;
    for (const [a, b] of DIRS) {
      const X = x + a;
      const Y = y + b;
      const K = Y * TW + X;
      if (m.has(K) || !walk(X, Y) || hotTile(X, Y) || (lim < 99 && gap(post, X, Y) > lim)) continue;
      if (a && b && !(open(X, y) && open(x, Y))) continue;
      const o = !l0 && doorOut(X, Y);
      if (o && walk(o.tx, o.ty) && !hotTile(o.tx, o.ty)) {
        const J = o.ty * TW + o.tx;
        if (!m.has(J)) {
          m.set(J, { d: d + 1, p: k, v: [X, Y] });
          q.push([o.tx, o.ty]);
        }
        continue;
      }
      m.set(K, { d: d + 1, p: k });
      q.push([X, Y]);
    }
  }
  return m;
}
export const trace = (m, k) => {
  const o = [];
  while (m.get(k).p >= 0) {
    o.unshift([k % TW, (k / TW) | 0, m.get(k).v]);
    k = m.get(k).p;
  }
  return o;
};

export async function walkTo(u, path) {
  for (const [x, y, v] of path) {
    if (v) {
      if (u.cls == 'rook' && held()) letGo();
      const a = u.x;
      const b = u.y;
      look(u, tc(v[0]) - a, tf(v[1]) - b);
      await anim(0.15, k => {
        u.x = a + (tc(v[0]) - a) * k;
        u.y = b + (tf(v[1]) - b) * k;
        u.f = k < 0.5 ? 1 : 0;
      });
      u.tx = v[0];
      u.ty = v[1];
      u.f = 0;
      await warp(u, x, y);
      if (u.cls && CL(u).step) CL(u).step(u);
      if (crosses(u)) {
        await watchShot(u);
        return false;
      }
      {
        const c = chairBy(u);
        if (c) {
          await chomp(c, u);
          return false;
        }
      }
      continue;
    }
    const a = u.x;
    const b = u.y;
    const l = u.bad && linkOf(u);
    const p = l && tied(u);
    let pull = null;
    const mine = u.cls == 'rook' && held();
    if (mine && Math.max(Math.abs(mine.tx - x), Math.abs(mine.ty - y)) > 1) {
      const t = towTo(mine, u, x, y);
      pull = [mine.x, mine.y, t[0], t[1], mine];
    }
    if (p && !walk(x, y)) {
      u.f = 0;
      return false;
    }
    if (
      p &&
      !p.hang &&
      Math.max(Math.abs(p.tx - x), Math.abs(p.ty - y)) > l.len &&
      Math.max(Math.abs(p.tx - x), Math.abs(p.ty - y)) > gap(p, u.tx, u.ty)
    ) {
      const X = p.tx + x - u.tx;
      const Y = p.ty + y - u.ty;
      if (fixed(p) || vt(X, Y) || (!walk(X, Y) && !at(u, X, Y))) {
        u.f = 0;
        sfx('chain', u.x);
        pop(u.x, u.y - 8, 'Held', '#dfe8f0');
        say(p == rk() ? 'Rook won’t let go of ' + u.n + '.' : 'The chain holds ' + u.n + ' back.');
        await wait(0.25);
        return false;
      }
      pull = [p.x, p.y, X, Y, p];
    }
    look(u, tc(x) - a, tf(y) - b);
    await anim(u.weak ? 0.1 : 0.17, k => {
      u.x = a + (tc(x) - a) * k;
      u.y = b + (tf(y) - b) * k;
      if (pull) {
        const p = pull[4];
        p.x = pull[0] + (tc(pull[2]) - pull[0]) * k;
        p.y = pull[1] + (tf(pull[3]) - pull[1]) * k;
      }
      u.f = k < 0.5 ? 1 : 0;
    });
    const ox1 = u.tx;
    const oy1 = u.ty;
    u.tx = x;
    u.ty = y;
    if (pull) {
      pull[4].tx = pull[2];
      pull[4].ty = pull[3];
      if (mine) towed(mine, u);
    }
    if (u.trail) leave(u, ox1, oy1);
    if (u.cls && CL(u).step) CL(u).step(u);
    if (crosses(u)) {
      u.f = 0;
      await watchShot(u);
      return false;
    }
    if (await tripped(u, a, b)) return false;
    {
      const c = chairBy(u);
      if (c) {
        u.f = 0;
        await chomp(c, u);
        return false;
      }
    }
    sfx(u.weak && u.bad ? 'imp' : 'step', u.x);
  }
  u.f = 0;
  return true;
}
