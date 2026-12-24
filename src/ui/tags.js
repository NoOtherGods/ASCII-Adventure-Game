// Outlines and buttons on things you can use

import { game } from '../core/game.js';
import { U, cv, gl } from '../core/gpu.js';
import { $, clamp } from '../core/util.js';
import { UK, scr, side } from '../core/view.js';
import { bodyOf, goHelp } from '../fight/help.js';
import { dist, who } from '../fight/units.js';
import { bodies, clear, topY } from './labels.js';
import { hide, order } from '../world/stuff.js';
import { useThing } from '../world/things.js';

// Everything you can use gets an outline. In reach, it glows and shows a button.
const tagEls = [0, 1, 2, 3].map(() => {
  const b = document.createElement('button');
  b.className = 'tag';
  b.hidden = true;
  $('tags').append(b);
  return b;
});
const mh = new Float32Array(64);
const mk2 = new Float32Array(32);
function usable() {
  const a = [];
  for (const o of game.props)
    a.push(
      o.k == 'bell'
        ? {
            x: o.x,
            y: o.y - 16,
            rx: 11,
            ry: 15,
            ty: 1,
            o,
            t: game.bellRest ? '' : 'Ring',
            top: o.y - 34,
            reach: o.reach,
            off: game.bellRest > 0,
          }
        : o.k == 'rope'
          ? { x: o.x, y: o.y, rx: 2.5, ry: 17, ty: 0, o, t: 'Cut bridge', top: o.y - 16, reach: o.reach }
          : { x: o.x, y: o.y, rx: 8, ry: 6, ty: 0, o, t: 'Kick barrel', top: o.y - 20, reach: o.reach },
    );
  for (const l of game.lights) {
    if (l.kicked || l.fall) continue;
    if (l.kick)
      a.push({
        x: l.bx,
        y: l.by,
        rx: 6,
        ry: 4,
        ty: 0,
        l,
        t: 'Kick over',
        top: l.by - 26,
        reach: game.fight ? 27 : 36,
      });
    else if (l.type == 'swing')
      a.push({
        x: l.px,
        y: l.py - l.z,
        rx: l.big ? 17 : 6,
        ry: l.big ? 9 : 7,
        ty: 1,
        l,
        t: l.big ? 'Drop chandelier' : 'Cut down',
        top: l.py - l.z - 9,
        reach: game.fight ? 66 : 44,
      });
  }
  for (const q of a) q.d = q.o ? Math.hypot(q.o.x - who().x, q.o.y - who().y) : dist(q.l);
  return a.sort((p, q) => p.d - q.d).slice(0, 16);
}
const hm = document.createElement('button');
hm.className = 'tag help';
hm.textContent = 'Help up';
hm.hidden = true;
hm.onclick = () => goHelp();
$('tags').append(hm);
function bodyMark() {
  const u = game.fight && !game.over && !game.lock && !game.intro && bodyOf();
  hm.hidden = !u;
  if (!u) return;
  const [x, y] = scr(u.x, u.y - 16);
  const w = cv.clientWidth;
  const h = cv.clientHeight;
  hm.style.transform = `translate(${clamp(x, 50, w - 50) | 0}px,${clamp(y, 110, h - 12) | 0}px) translate(-50%,-100%)`;
}
export function marks(t) {
  bodyMark();
  const a = usable();
  const quiet = game.fight && (game.lock || game.over || game.intro || !game.hero.ap || game.hero.hang);
  const aim = game.spell >= 0 || game.arm >= 0 || !!game.kickO;
  let n = 0;
  let m = 0;
  const pulse = 0.5 + 0.5 * Math.sin(t * 4.2);
  const seen = [];
  for (const q of a) {
    const near1 = q.d <= q.reach && !q.off;
    mh.set([q.x, q.y, q.rx, q.ry], n * 4);
    mk2.set(
      [
        q.ty,
        q.off
          ? 0.12
          : near1 && !quiet
            ? 0.72 + 0.28 * pulse
            : game.fight
              ? 0.42
              : Math.max(0.3, 0.6 - q.d / 400),
      ],
      n * 2,
    );
    n++;
    // Just walking about, the outline's enough
    if (
      near1 &&
      !quiet &&
      !aim &&
      (game.fight || !game.roam) &&
      $('menu').hidden &&
      m < (game.fight ? 4 : 2) &&
      q.t
    ) {
      const oy = q.o ? q.o.y : (q.l.by ?? q.l.py);
      const low = oy > who().y + 2;
      const lim = cv.clientHeight;
      const hud = game.fight ? topY() + 34 * UK : 70 * UK;
      let [X, Y] = scr(q.x, low ? oy + 4 : q.top);
      if (X < 0 || Y < 0 || X > cv.clientWidth || Y > lim) continue;
      let dir = low ? 1 : -1;
      if (low) Y += 36 * UK;
      if (Y < hud) {
        Y = hud;
        dir = 1;
      }
      {
        const q = lim - (side ? 52 : 6);
        if (Y > q) Y = q;
      }
      for (const [u, v] of seen)
        if (Math.abs(u - X) < 116 * UK && Math.abs(v - Y) < 34 * UK) Y = v + 36 * UK * dir;
      const b = tagEls[m++];
      b.hidden = false;
      if (b.textContent != q.t) b.textContent = q.t;
      {
        const w = b.offsetWidth;
        const h = b.offsetHeight;
        const c = clear(X - w / 2, Y - h, w, h, [
          [0, 0],
          [0, -24],
          [0, 24],
          [w / 2 + 12, 0],
          [-w / 2 - 12, 0],
          [w / 2 + 12, 24],
          [-w / 2 - 12, 24],
          [0, -48],
          [0, 64],
        ]);
        X = c[0] + w / 2;
        Y = c[1] + h;
        const R = [c[0], c[1], c[0] + w, c[1] + h];
        bodies.push(R, R, R);
      }
      seen.push([X, Y]);
      b.style.transform = `translate(${clamp(X, 56 + (game.fight && Y > lim - 160 ? side : 0), cv.clientWidth - 56 - (game.fight && Y > lim - 160 ? side : 0)) | 0}px,${Y | 0}px) translate(-50%,-100%)`;
      b.q = q;
    }
  }
  for (; m < 4; m++) tagEls[m].hidden = true;
  gl.uniform4fv(U('uTh'), mh);
  gl.uniform2fv(U('uTk'), mk2);
  gl.uniform1i(U('uTn'), n);
}
for (const b of tagEls)
  b.onclick = () => {
    const q = b.q;
    if (!q) return;
    hide();
    game.pan = null;
    if (q.o) useThing(q.o);
    else order(q.l.kick ? 'kick' : 'cut', q.l);
    cv.focus({ preventScroll: true });
  };
