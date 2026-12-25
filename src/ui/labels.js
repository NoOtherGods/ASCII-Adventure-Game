// Labels over heads, that never cover anyone

import { tallOf } from '../art/bodies.js';
import { game } from '../core/game.js';
import { cv } from '../core/gpu.js';
import { moment } from '../core/hooks.js';
import { drag } from '../core/input.js';
import { me } from '../core/state.js';
import { $, clamp } from '../core/util.js';
import { UK, scr, side } from '../core/view.js';
import { dm } from '../enemies/kinds.js';
import { doorRay } from '../fight/doors.js';
import { inPath, unseen } from '../fight/sight.js';
import { SHOVE } from '../fight/strike.js';
import { all, foes, gap, pals } from '../fight/units.js';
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
const SMALL = { nip: 'Hit ', shove: 'Shove ', advance: 'Coming for ' };
// What this enemy means to do, in words. Only shown when you ask, by tapping them or holding a finger on them
function planOf(u) {
  const keep = game.hero;
  const kf = game.foe;
  const p = u.plan;
  if (p && p.tg) {
    game.hero = p.tg;
    game.foe = u;
  }
  let t = '';
  if (u.hang) t = 'Hanging on';
  else if (u.frozen) t = 'Frozen';
  else if (u.stun) t = 'Stunned';
  else if (u.blind) t = 'Blinded';
  else if (p && p.tg && p.k != 'summon' && unseen()) t = 'Lost you';
  else if (p && p.k == 'shoot' && p.tg && !u.sure) t = 'No clear shot';
  else if (p && p.k == 'shoot' && p.tg && doorRay(u, inPath(u, p.tg))) t = 'Shoots into a door';
  else if (p && p.k == 'advance' && u.sure && u.mad)
    t = 'Runs up and shoots ' + (p.tg == me ? 'you' : p.tg.n) + ', ' + dm(u);
  else if (p && p.n)
    t =
      p.n +
      (p.k == 'shoot' && missOdds(u, p.tg)
        ? ', ' + Math.round(100 - missOdds(u, p.tg) * 100) + '% through smoke'
        : '');
  else if (p && p.tg && SMALL[p.k])
    t = SMALL[p.k] + (p.tg == me ? 'you' : p.tg.n) + (p.dmg ? ', ' + p.dmg : '');
  else t = p && p.k == 'huddle' ? 'Running back' : 'Waiting';
  game.hero = keep;
  game.foe = kf;
  return t;
}
// The few moves worth a warning mark: the ringleader's, anything thrown or dropped on you, and going over an edge
const DIRE = ['prop', 'kick', 'cut'];
const dire = u => {
  const p = u.plan;
  if (!p || u.hang || u.stun || u.frozen || u.blind) return false;
  if (u.kind == 'boss') return p.k == 'order' || p.k == 'slash';
  return !!(
    u.sure &&
    (DIRE.includes(p.k) ||
      (p.k == 'shove' && /off the (edge|balcony)/.test(p.n)) ||
      (u.fling && u.fling.hit == 'fall'))
  );
};
// One line from the enemy you asked about to whoever they're going for, over the lighting so it reads anywhere
const ray = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
ray.id = 'ray';
ray.innerHTML = '<path class="u"/><path class="l"/><path class="h"/>';
ray.style.display = 'none';
ints[0].before(ray);
function peekLine() {
  const u = game.peek;
  const t = u && u.plan && u.plan.tg;
  const no =
    !t ||
    game.kickO ||
    game.spell >= 0 ||
    t.hp <= 0 ||
    u.stun ||
    u.frozen ||
    u.blind ||
    u.hang ||
    lineBends(u);
  ray.style.display = no ? 'none' : '';
  if (no) return;
  const [a, b] = scr(u.x, u.y - 8);
  const [c, d] = scr(t.x, t.y - 8);
  const L = Math.hypot(c - a, d - b) || 1;
  const x = (c - a) / L;
  const y = (d - b) / L;
  const E = Math.max(12, L - 13 * UK);
  const S = Math.min(11, E / 3);
  const p = `M${a + x * S} ${b + y * S}L${a + x * (E - 8)} ${b + y * (E - 8)}`;
  ray.children[0].setAttribute('d', p);
  ray.children[1].setAttribute('d', p);
  const X = a + x * E;
  const Y = b + y * E;
  ray.children[2].setAttribute(
    'd',
    `M${X} ${Y}L${X - x * 11 - y * 7} ${Y - y * 11 + x * 7}L${X - x * 11 + y * 7} ${Y - y * 11 - x * 7}z`,
  );
}
// Through a painted door the way there isn't straight. board.js draws that one on the floor
export const lineBends = u => !!(u.plan.k == 'shoot' && u.plan.tg && doorRay(u, inPath(u, u.plan.tg)));
export const place = moment('place', function () {
  if (!game.cam || !game.fight) {
    for (const e of ints) e.hidden = true;
    ray.style.display = 'none';
    if (!game.cam) return;
  }
  if (game.lock || game.over || (game.peek && !(game.peek.hp > 0 && game.peek.x > 0))) game.peek = null;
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
    ].sort((a, b) => (b == game.peek) - (a == game.peek) || b.y - a.y);
    for (const u of l) {
      if (n > 11) break;
      let t;
      if (u == game.peek && !game.kickO && (game.spell < 0 || drag?.held)) t = planOf(u);
      else if (!game.lock && game.kickO && game.kickO.aim && game.kickO.aim.mark && !game.aiming) {
        // Whoever you can reach lights up. Just their health, no words in the way
        if (!game.kickO.aim.mark(u)) continue;
        t = '';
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
        t = u == game.peek || game.eyesOnly == 2 ? planOf(u) : '';
      }
      const hs = u.bad && !(u.kind == 'boss' || u.kind == 'runt' || u.kind == 'imp');
      const calm = !t;
      const warn = calm && !game.lock && !game.kickO && game.spell < 0 && dire(u);
      if (!t && !hs && !warn) continue;
      if (calm) t = ' ';
      {
        const [a, b] = scr(u.x, u.y - 8);
        const V = cv.clientWidth;
        const Z = cv.clientHeight;
        t = a < 0 ? '← ' + t : a > V ? t + ' →' : b < 0 ? '↑ ' + t : b > Z ? '↓ ' + t : t;
      }
      const e = ints[n++];
      e.u = u;
      t = t.trim();
      const hk = t + '|' + calm + warn + (hs ? u.hp + '/' + u.max : '');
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
        e.classList.toggle('warn', warn);
        if (warn) {
          const w = document.createElement('b');
          w.textContent = '!';
          e.append(w);
        }
      }
      e.hidden = false;
      e.classList.toggle('act', !!(game.lock && u.act));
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
      let [x, y] = scr(u.x, u.y - (calm ? (u.weak ? 10 : 19) : u.weak ? 14 : 24));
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
      // The one you asked about stays close, whatever's under it
      const near1 = [
        [0, 0],
        [0, -26 * UK],
        [40, 0],
        [-40, 0],
        [0, 46 * UK],
        [40, -26 * UK],
        [-40, -26 * UK],
      ];
      const c = clear(
        x,
        y,
        w,
        22 * UK,
        u == game.peek
          ? near1
          : [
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
            ],
      );
      [x, y] = c;
      seen.push([x, y, w]);
      bodies.push([x, y, x + w, y + 23 * UK]);
      e.style.transform = `translate(${x | 0}px,${y | 0}px)`;
    }
  }
  for (; n < 12; n++) ints[n].hidden = true;
  peekLine();
});
