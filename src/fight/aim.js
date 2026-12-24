// One way to aim everything: pull back and let go, or point with a mouse

import { dot } from '../art/effects.js';
import { Rig } from '../art/rig.js';
import { game } from '../core/game.js';
import { cv } from '../core/gpu.js';
import { toMap } from '../core/input.js';
import { ox } from '../core/loop.js';
import { $ } from '../core/util.js';
import { look, near, who } from './units.js';
import { held, hurlPath, hurlSays } from '../heroes/rook.js';
import { isUp } from '../rooms/tilemap.js';
import { hud } from '../ui/hud.js';
import { say } from '../world/stuff.js';
import { ROLL, folk, rollStep } from '../world/things.js';

const pulls = () => !!game.kickO && game.aiming && !(game.mouse && game.pullK == 0);
export const aimer = () => (game.kickO && game.kickO.by) || who();
export const aimHint = () => {
  const o = game.kickO;
  return o.aim
    ? o.aim.hint
    : o.hurl
      ? 'Pull back anywhere and let go to throw ' + o.hurl.n + '.'
      : 'Pull back anywhere and let go to kick it.';
};
export function aimPull(e) {
  if (!game.pull0) return;
  const X = game.pull0[0] - e.clientX;
  const Y = game.pull0[1] - e.clientY;
  const d = Math.hypot(X, Y);
  if (d < 14) {
    game.pullK = 0;
    game.kickA = null;
    if (game.mouse) aimKick(...toMap(e));
    else aimSay();
    return;
  }
  game.pullK = Math.min(1, d / 80);
  game.kickA = Math.atan2(Y, X);
  aimSay();
}
export const unpull = u => {
  if (u) Rig.get(u).act = null;
};
// Put away whatever is being aimed or picked, for free
export function calledOff(was) {
  const o = game.kickO;
  was = was || o || game.spell >= 0;
  if (o) unpull(aimer());
  game.pullK = 0;
  game.kickO = null;
  game.kickA = null;
  game.aiming = false;
  game.aimPt = null;
  game.spell = -1;
  game.linkA = null;
  if (was) say(o && o.hurl ? 'Rook keeps hold.' : 'Never mind, then.');
  if (game.fight) hud();
}
export const onBtn = (b, e) => {
  if (b.hidden) return false;
  const q = b.getBoundingClientRect();
  return (
    e.clientX > q.left - 8 && e.clientX < q.right + 8 && e.clientY > q.top - 8 && e.clientY < q.bottom + 8
  );
};
// Drag an aim to the edge of the screen and the view slides along the line, so the aim itself never shifts
export function aimSlide(dt) {
  if (
    !game.aiming ||
    !game.aimPt ||
    !game.kickO ||
    !game.cam ||
    game.kickA == null ||
    onBtn($('cxl'), game.aimPt) ||
    (pulls() && game.pullK < 1)
  )
    return;
  const q = cv.getBoundingClientRect();
  const m = 46;
  const e = Math.max(
    q.left + m - game.aimPt.clientX,
    game.aimPt.clientX - q.right + m,
    q.top + m - game.aimPt.clientY,
    game.aimPt.clientY - q.bottom + m,
  );
  if (e <= 0) return;
  const v = Math.min(1, e / m) * 190 * dt;
  const P = game.pan || [game.cam[0] + cv.width / game.scale / 2, game.cam[1] + cv.height / game.scale / 2];
  const x = P[0] + Math.cos(game.kickA) * v;
  const y = P[1] + Math.sin(game.kickA) * v;
  if (x < 0 || x > game.RW || y < 0 || y > game.RH) return;
  game.pan = [x, y];
}
export const kicking = () => {
  if (game.kickO && game.kickO.aim) {
    if (game.lock || game.over || !game.hero.ap || game.hero != game.kickO.by) game.kickO = null;
    return game.kickO;
  }
  if (game.kickO && game.kickO.hurl) {
    if (game.lock || game.over || game.hero.cls != 'rook' || !game.hero.ap || held() != game.kickO.hurl)
      game.kickO = null;
    return game.kickO;
  }
  if (
    game.kickO &&
    (!game.props.includes(game.kickO) ||
      game.lock ||
      game.over ||
      (game.fight && !game.hero.ap) ||
      Math.hypot(game.kickO.x - who().x, game.kickO.y - who().y) > game.kickO.reach)
  )
    game.kickO = null;
  return game.kickO;
};
// a: {path(A),says(A),go(A),draw(A,t),hint}
export function aimAt(a, k) {
  if (game.lock || game.over || !game.hero.ap) return;
  if (game.wasK == k || (game.kickO && game.kickO.k == k)) {
    game.wasK = '';
    calledOff(1);
    return;
  }
  game.spell = -1;
  game.arm = -1;
  game.kickO = { aim: a, k, by: game.hero, x: game.hero.x, y: game.hero.y };
  game.kickA = null;
  say((game.kickSaid = a.hint));
  hud();
}
export function aimKick(x, y) {
  const o = game.kickO;
  const up = o.aim ? 6 - (o.aim.up || 0) : o.hurl ? 0 : 4;
  game.kickA = Math.hypot(x - o.x, y - o.y + up) < 11 ? null : Math.atan2(y - o.y + up, x - o.x);
  aimSay();
}
function aimSay() {
  const o = game.kickO;
  const A = game.kickA;
  let t = aimHint();
  if (A != null) {
    if (o.aim) t = o.aim.says(A);
    else if (o.hurl) {
      const p = hurlPath(o, A);
      if (p) t = hurlSays(o.hurl, p[p.length - 1].q);
    } else {
      const q = kickPath(o, A);
      const n = v => (v == who() ? 'you' : v.n);
      const e = q[q.length - 1];
      const on = e.end == 'drop' ? folk().filter(v => !isUp(v) && near(v, e.X, e.Y, 19)) : e.v ? [e.v] : [];
      t =
        on.length && game.fight
          ? (e.end == 'drop' ? 'Drops on ' : 'Rolls into ') +
            on.map(n).join(' and ') +
            '. ' +
            (e.end == 'drop' ? 6 : 2) +
            ' damage.'
          : e.end == 'drop'
            ? 'Smashes on the floor below.'
            : e.end == 'gone'
              ? 'Rolls off the edge.'
              : 'Rolls that way.';
    }
  }
  if (t != game.kickSaid) say((game.kickSaid = t));
}
function kickPath(o, a) {
  let dx = Math.cos(a);
  let dy = Math.sin(a);
  let wn = 0;
  const p = [];
  let x = o.x;
  let y = o.y;
  for (let i = 0; i < ROLL; i++) {
    const q = rollStep(x, y, dx, dy, who());
    p.push(q);
    if (q.end) break;
    if (q.to) {
      if (wn++) break;
      [dx, dy] = q.to;
    }
    x = q.X;
    y = q.Y;
  }
  return p;
}
export function drawKick(t) {
  const o = kicking();
  if (!o) return;
  const b = 0.75 + 0.25 * Math.sin(t * 6);
  ox.lineWidth = 1;
  if (game.kickA == null) {
    ox.strokeStyle = '#ffd27a';
    ox.globalAlpha = b;
    ox.beginPath();
    ox.ellipse(o.x, o.y - 2, 17, 12, 0, 0, 7);
    ox.stroke();
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4;
      ox.fillStyle = '#ffd27a';
      ox.fillRect((o.x + Math.cos(a) * 22 - 1) | 0, (o.y - 2 + Math.sin(a) * 16 - 1) | 0, 2, 2);
    }
    ox.globalAlpha = 1;
    return;
  }
  if (pulls()) {
    const h = aimer();
    const c = Math.cos(game.kickA);
    const s = Math.sin(game.kickA);
    const L = 8 + 18 * game.pullK;
    look(h, c, s);
    const R = Rig.get(h);
    if (h.cls == 'archer' && o.aim) R.act = { k: 'shoot', t: Rig.ACTS.shoot.d * (0.12 + 0.32 * game.pullK) };
    ox.globalAlpha = 0.9;
    for (let i = 6; i < L; i += 3) dot((h.x - c * i) | 0, (h.y - 9 - s * i) | 0, 1, 1, '#ffe9a8');
    dot(((h.x - c * L) | 0) - 1, ((h.y - 9 - s * L) | 0) - 1, 3, 3, game.pullK < 1 ? '#ffd27a' : '#fff6d8');
  }
  if (o.aim && o.aim.draw) {
    o.aim.draw(game.kickA, t);
    ox.globalAlpha = 1;
    ox.lineWidth = 1;
    return;
  }
  const p = o.aim ? o.aim.path(game.kickA) : o.hurl ? hurlPath(o, game.kickA) : kickPath(o, game.kickA);
  const e = p[p.length - 1];
  const hot = e.end == 'hit' || (e.end == 'drop' && folk().some(v => !isUp(v) && near(v, e.X, e.Y, 19)));
  const pal = [
    ...(e.v ? [e.v] : e.end == 'drop' ? folk().filter(v => !isUp(v) && near(v, e.X, e.Y, 19)) : []),
  ].some(v => !v.bad);
  const c = pal ? '#ff4a3a' : hot ? '#ff8a3a' : e.end == 'drop' || e.end == 'gone' ? '#5ab4ff' : '#ffd27a';
  let x = o.x;
  let y = o.y;
  for (const q of p) {
    for (let k = 0; k < 1; k += 0.5) {
      const X = (x + (q.X - x) * k) | 0;
      const Y = (y + (q.Y - y) * k) | 0;
      ox.globalAlpha = 0.8;
      ox.fillStyle = '#000';
      ox.fillRect(X - 2, Y - 2, 4, 4);
      ox.globalAlpha = 1;
      ox.fillStyle = c;
      ox.fillRect(X - 1, Y - 1, 2, 2);
    }
    x = q.X;
    y = q.Y;
  }
  ox.strokeStyle = c;
  ox.globalAlpha = b;
  ox.lineWidth = 2;
  ox.beginPath();
  ox.ellipse(e.X, e.Y, e.end == 'drop' ? 19 : 11, e.end == 'drop' ? 12 : 7, 0, 0, 7);
  ox.stroke();
  ox.globalAlpha = 1;
  ox.lineWidth = 1;
}
document.addEventListener(
  'click',
  e => {
    const b = game.kickO && e.target.closest && e.target.closest('button');
    if (!b || b.id == 'cxl' || b.id == 'bk') return;
    game.wasK = game.kickO.k || (game.kickO.hurl ? 'hurl' : '');
    game.kickO = null;
    setTimeout(() => {
      game.wasK = '';
      if (game.fight && !game.kickO) hud();
    });
  },
  true,
);
