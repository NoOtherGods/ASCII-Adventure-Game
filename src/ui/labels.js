// Labels over heads, that never cover anyone

import { tallOf } from '../art/bodies.js';
import { game } from '../core/game.js';
import { cv } from '../core/gpu.js';
import { moment } from '../core/hooks.js';
import { me } from '../core/state.js';
import { $, clamp } from '../core/util.js';
import { UK, scr, side } from '../core/view.js';
import { KIND } from '../enemies/kinds.js';
import { doorRay } from '../fight/doors.js';
import { inPath, unseen } from '../fight/sight.js';
import { SHOVE } from '../fight/strike.js';
import { all, foes, gap, pals } from '../fight/units.js';
import { cap1 } from '../fight/words.js';
import { CL, mag } from '../heroes/heroes.js';
import { FR, washed } from '../heroes/mage.js';
import { HOOK, LINK, YANK, hookSays, hookable, linkable } from '../heroes/rook.js';
import { STEAL, SWAP, thiefSays } from '../heroes/thief.js';
import { ints } from './hud.js';
import { missOdds } from '../world/smoke.js';

export let bodies = [];
export const seeBodies = () => {
  bodies = (game.fight ? all() : [me])
    .filter(u => u.x > 0)
    .map(u => {
      const [a, b] = scr(u.x - 7, u.y - tallOf(u));
      const [c, d] = scr(u.x + 7, u.y + 1);
      return [a, b, c, d];
    });
};
const covers = (x, y, w, h) =>
  bodies.reduce(
    (n, [a, b, c, d]) =>
      n + Math.max(0, Math.min(x + w, c) - Math.max(x, a)) * Math.max(0, Math.min(y + h, d) - Math.max(y, b)),
    0,
  );
// Of a few nearby spots, the one that hides the least of anyone, nearest first
export const topY = () =>
  game.fight && !$('hud').hidden ? $('hud').offsetTop + $('hud').offsetHeight + 4 : side ? 60 : 4;
export const clear = (x, y, w, h, l) => {
  let b = null;
  for (const [u, v] of l) {
    const Y = clamp(y + v, topY(), cv.clientHeight - h - (side ? 52 : 4));
    const p = game.fight && side && Y + h > cv.clientHeight - 165 ? side : 0;
    const X = clamp(x + u, 4 + (p && p + 78), cv.clientWidth - w - 4 - p);
    const q = covers(X, Y, w, h) + (Math.abs(u) + Math.abs(v)) * 0.02;
    if (!b || q < b[2] - 0.01) b = [X, Y, q];
  }
  return b;
};
export function fadeCorners() {
  for (const g of [...$('fight').children, $('kit')]) {
    const a = g.getBoundingClientRect();
    const m = cv.getBoundingClientRect();
    g.classList.toggle(
      'see',
      !!(side && game.fight && covers(a.left - m.left, a.top - m.top, a.width, a.height) > 20),
    );
  }
}
export const place = moment('place', function () {
  if (!game.cam || !game.fight) {
    for (const e of ints) e.hidden = true;
    if (!game.cam) return;
  }
  let n = 0;
  let tipT = 1e4;
  const seen = [];
  if (game.fight && !game.over && $('tip').textContent) {
    const q = $('tip');
    tipT = q.offsetTop;
    const X = q.offsetLeft;
    const b = [X, tipT, X + q.offsetWidth, tipT + q.offsetHeight];
    bodies.push(b, b, b);
  }
  for (const id of ['cxl', 'zm']) {
    if (!game.fight || $(id).hidden) continue;
    const q = $(id).getBoundingClientRect();
    const m = cv.getBoundingClientRect();
    if (q.width) {
      const b = [q.left - m.left - 4, q.top - m.top - 4, q.right - m.left + 4, q.bottom - m.top + 4];
      bodies.push(b, b, b);
      seen.push([b[0], b[1], b[2] - b[0]], [b[0], (b[1] + b[3]) / 2, b[2] - b[0]]);
    }
  }
  if (game.fight && !game.over && !game.intro && (!game.kickO || game.kickO.aim)) {
    const l = [
      ...foes(),
      ...(game.spell == SWAP || (game.spell >= 30 && CL().friends)
        ? [...pals(), ...game.bones].filter(u => u != game.hero)
        : mag(game.hero) && FR[game.spell]
          ? pals().filter(u => u != game.hero)
          : game.spell == HOOK
            ? pals().filter(u => u != game.hero)
            : game.spell == 6
              ? [...pals(), ...game.bones].filter(u => u != game.hero)
              : []),
    ].sort((a, b) => b.y - a.y);
    for (const u of l) {
      if (n > 11) break;
      let t;
      if (!game.lock && game.kickO && game.kickO.aim && game.kickO.aim.mark && !game.aiming) {
        t = game.kickO.aim.mark(u);
        if (!t) continue;
      } else if (!game.lock && game.spell >= STEAL) {
        t = game.spell >= 30 ? (CL().says ? CL().says(u) : '') : thiefSays(u);
        if (!t) continue;
      } else if (!game.lock && !u.bad && mag(game.hero) && FR[game.spell]) {
        if (Math.hypot(u.x - game.hero.x, u.y - game.hero.y) > 125) continue;
        t = FR[game.spell];
      } else if (!game.lock && game.spell == 6) {
        if (!washed(u)) continue;
        t = u.bad ? 'swept' : 'swept too!';
      } else if (!game.lock && game.spell == LINK) {
        if (u == game.linkA) t = 'chain to what?';
        else if (!linkable(u)) continue;
        else t = game.linkA ? 'chain to' : 'chain';
      } else if (!game.lock && game.spell == YANK) continue;
      else if (!game.lock && game.spell == HOOK) {
        if (!hookable(u)) continue;
        t = hookSays(u);
      } else if (!game.lock && game.spell == SHOVE) {
        if (u.hang || gap(u, game.hero.tx, game.hero.ty) > 1 || (game.shoveTo && u != game.shoveTo)) continue;
        t = game.shoveTo ? 'tap which way' : 'shove';
      } else if (game.lock && !u.act) continue;
      else if (game.kickO) t = '';
      else {
        const keep = game.hero;
        const kf = game.foe;
        if (u.plan && u.plan.tg) {
          game.hero = u.plan.tg;
          game.foe = u;
        }
        t = u.act
          ? u.kind == 'imp' || u.kind == 'runt'
            ? ''
            : cap1(KIND[u.kind].tag) + '’s turn'
          : u.hang
            ? 'Hanging on'
            : u.frozen
              ? 'Frozen'
              : u.stun
                ? 'Stunned'
                : u.blind
                  ? 'Blinded'
                  : u.plan && u.plan.tg && u.plan.k != 'summon' && unseen()
                    ? 'Lost you'
                    : u.plan && u.plan.k == 'shoot' && u.plan.tg && !u.sure && !game.lock
                      ? 'No clear shot'
                      : u.plan && u.plan.k == 'shoot' && u.plan.tg && doorRay(u, inPath(u, u.plan.tg))
                        ? 'Shoots into a door'
                        : u.plan
                          ? u.kind == 'imp' || u.kind == 'runt' || (u.weak && u.plan.k == 'advance')
                            ? ''
                            : u.plan.n +
                              (u.plan.k == 'shoot' && missOdds(u, u.plan.tg)
                                ? ', ' + Math.round(100 - missOdds(u, u.plan.tg) * 100) + '% through smoke'
                                : '')
                          : '';
        game.hero = keep;
        game.foe = kf;
      }
      const hs = u.bad && !(u.kind == 'boss' || u.kind == 'runt' || u.kind == 'imp');
      const calm = (hs && (t == 'Unaware' || t == 'Closing in')) || !t;
      if (calm) t = ' ';
      if (!t && !(hs && !game.lock)) continue;
      {
        const [a, b] = scr(u.x, u.y - 8);
        const V = cv.clientWidth;
        const Z = cv.clientHeight;
        t = a < 0 ? '← ' + t : a > V ? t + ' →' : b < 0 ? '↑ ' + t : b > Z ? '↓ ' + t : t;
      }
      const e = ints[n++];
      e.u = u;
      t = t.trim();
      const hk = t + '|' + calm + (hs ? u.hp + '/' + u.max : '');
      if (e.hk != hk) {
        e.hk = hk;
        e.textContent = t;
        e.classList.toggle('calm', calm);
        e.classList.toggle('bare', hs && !/[a-z]/i.test(t));
        if (hs) {
          const h = document.createElement('i');
          h.textContent = '♥' + u.hp;
          t ? e.prepend(h, ' ') : e.prepend(h);
          const g = document.createElement('u');
          g.style.setProperty('--h', (100 * u.hp) / u.max + '%');
          e.append(g);
        }
      }
      e.hidden = false;
      const far = !game.lock && game.spell == STEAL && (u.guarded || gap(u, game.hero.tx, game.hero.ty) > 1);
      e.classList.toggle(
        'aim',
        !far &&
          !game.lock &&
          (game.spell >= HOOK ||
            game.spell == 6 ||
            !u.bad ||
            (game.kickO && game.kickO.aim && game.kickO.aim.mark)),
      );
      e.classList.toggle('far', far);
      let [x, y] = scr(u.x, u.y - (u.weak ? 14 : 24));
      const w = e.offsetWidth;
      y = Math.min(y - 24 * UK, cv.clientHeight - 84, tipT - 28 * UK);
      {
        const q = y > cv.clientHeight - 190 ? side : 0;
        x = clamp(x - w / 2, 4 + q, cv.clientWidth - w - 4 - q);
      }
      for (let g = 0; g < 6; g++) {
        const c = seen.find(([a, b, q]) => x < a + q && a < x + w + 3 && Math.abs(b - y) < 25 * UK);
        if (!c) break;
        y = c[1] - 26 * UK;
      }
      const top = topY();
      if (y < top) y = Math.max(top, scr(0, u.y)[1] + 6);
      const c = clear(x, y, w, 22 * UK, [
        [0, 0],
        [0, -26 * UK],
        [w / 2 + 14, 0],
        [-w / 2 - 14, 0],
        [0, 48 * UK],
        [w / 2 + 14, -26 * UK],
        [-w / 2 - 14, -26 * UK],
        [0, -52 * UK],
        [0, 74 * UK],
        [w / 2 + 14, 48 * UK],
        [-w / 2 - 14, 48 * UK],
        [w + 20, 0],
        [-w - 20, 0],
      ]);
      [x, y] = c;
      seen.push([x, y, w]);
      bodies.push([x, y, x + w, y + 23 * UK]);
      e.style.transform = `translate(${x | 0}px,${y | 0}px)`;
    }
  }
  for (; n < 12; n++) ints[n].hidden = true;
});
