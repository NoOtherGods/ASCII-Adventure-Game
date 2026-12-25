// Fingers, mouse and keys

import { game } from './game.js';
import { cv } from './gpu.js';
import { me } from './state.js';
import { $, clamp } from './util.js';
import { plain, side } from './view.js';
import { aimKick, aimPull, aimer, calledOff, kicking, onBtn, unpull } from '../fight/aim.js';
import { doAct, reveal, switchTo } from '../fight/turn.js';
import { all, dist, foes } from '../fight/units.js';
import { hurl } from '../heroes/rook.js';
import { load, ui } from '../rooms/load.js';
import { guestAt, meet } from '../run/guests.js';
import { Desk } from '../ui/desktop.js';
import { hud } from '../ui/hud.js';
import { tagged, tapFight, tapped } from '../ui/targets.js';
import { hide, menu, order, say, throwAt } from '../world/stuff.js';
import { menuThing, thing } from '../world/things.js';
import { flamey, nearest, route, toggle } from '../world/walk.js';

// Input
export const keys = {};
export let drag = null;
addEventListener('keydown', e => {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  const k = e.key.toLowerCase();
  if (k == 'escape' && (game.kickO || (game.fight && game.spell >= 0))) {
    calledOff();
    return;
  }
  if (Desk.key(e, k)) return;
  if (game.kickO) game.kickO = null;
  if (e.target.tagName == 'BUTTON' && (k == ' ' || k == 'enter')) return;
  keys[k] = 1;
  if (k.startsWith('arrow') || k == ' ') e.preventDefault();
  if (e.repeat) return;
  if (game.fight) {
    if (k == 'q') $('stk').click();
    else if (k == 'r') $('rdy').click();
    else if (k == 'x') $('shv').click();
    else if (k == 'b') $('btl').click();
    else if (k == 'e') $('end').click();
    else if (k == 'tab' || k == 'c') {
      e.preventDefault();
      switchTo(game.team.find(u => u != game.hero));
    } else if (k == 'escape') {
      game.spell = -1;
      hud();
    }
    return;
  }
  if (k == 'e' || k == ' ') {
    const l = nearest(me.x, me.y, 34);
    if (l) toggle(l);
  } else if (k == 'f') {
    game.lamp ^= 1;
    ui();
  } else if (k == 't') {
    game.mode ^= 1;
    ui();
  } else if ('1234'.includes(k)) load(+k - 1);
  else if (k == 'r') load(game.ri);
  else if (k == 'escape') {
    game.arm = -1;
    hide();
    ui();
  } else if (k == 'b' || k == 'v') {
    const [u, v] = [
      [1, 0],
      [0.7, 0.7],
      [0, 1],
      [-0.7, 0.7],
      [-1, 0],
      [-0.7, -0.7],
      [0, -1],
      [0.7, -0.7],
    ][game.sec];
    throwAt(k == 'b' ? 0 : 1, me.x + u * 74, me.y + v * 74);
  } else if (k == 'k') {
    const l = game.lights.filter(l => l.kick || l.type == 'swing').sort((a, b) => dist(a) - dist(b))[0];
    if (l && dist(l) < 70) order(l.kick ? 'kick' : 'cut', l);
  }
});
addEventListener('keyup', e => delete keys[e.key.toLowerCase()]);
addEventListener('blur', () => {
  for (const k in keys) delete keys[k];
});
export const toMap = e => {
  const r = cv.getBoundingClientRect();
  const k = cv.width / r.width / game.scale;
  return [(e.clientX - r.left) * k + game.cam[0], (e.clientY - r.top) * k + game.cam[1]];
};
cv.addEventListener('pointermove', e => {
  if (game.kickO && game.cam && (game.aiming || e.pointerType == 'mouse')) {
    game.mouse = e.pointerType == 'mouse';
    game.aimPt = e;
    game.aiming ? aimPull(e) : aimKick(...toMap(e));
  }
});
cv.addEventListener('pointercancel', () => {
  if (game.aiming && game.kickO) {
    unpull(aimer());
    game.kickA = null;
    game.pullK = 0;
  }
  game.aiming = false;
  game.aimPt = null;
});
// A second finger came down: whatever the first one was up to doesn't count
export function handsOff() {
  drag = null;
  if (game.aiming && game.kickO) unpull(aimer());
  game.kickA = null;
  game.pullK = 0;
  game.aiming = false;
  game.aimPt = null;
}
cv.addEventListener('pointerdown', e => {
  if (kicking() && game.cam) {
    try {
      cv.setPointerCapture(e.pointerId);
    } catch {}
    drag = null;
    game.aiming = true;
    game.aimPt = e;
    game.mouse = e.pointerType == 'mouse';
    game.pull0 = [e.clientX, e.clientY];
    aimPull(e);
    return;
  }
  hide();
  cv.focus({ preventScroll: true });
  try {
    cv.setPointerCapture(e.pointerId);
  } catch {}
  drag = { x: e.clientX, y: e.clientY, dx: 0, dy: 0, m: false };
});
cv.parentElement.addEventListener('pointermove', e => {
  if (!drag || !game.cam) return;
  drag.dx = e.clientX - drag.x;
  drag.dy = e.clientY - drag.y;
  if (!drag.m && Math.hypot(drag.dx, drag.dy) > 10) {
    drag.m = true;
    drag.x = e.clientX;
    drag.y = e.clientY;
    drag.dx = drag.dy = 0;
    drag.p = [game.cam[0] + cv.width / game.scale / 2, game.cam[1] + cv.height / game.scale / 2];
  }
  if (drag.m) {
    const k = cv.width / cv.clientWidth / game.scale;
    game.pan = [clamp(drag.p[0] - drag.dx * k, 0, game.RW), clamp(drag.p[1] - drag.dy * k, 0, game.RH)];
  }
});
cv.addEventListener('pointerup', e => {
  if (game.aiming) {
    game.aiming = false;
    game.aimPt = null;
    const o = kicking();
    if (!o) return;
    if (onBtn($('cxl'), e)) {
      calledOff();
      return;
    }
    aimPull(e);
    if (game.pullK == 0) {
      if (o.aim && o.aim.tap) {
        const lu = tagged(e.clientX, e.clientY);
        const m = toMap(e);
        // the view's pulled back, so people are smaller. A finger isn't
        const f = lu || tapped(foes(), ...m, (12 * plain()) / Math.min(plain(), game.scale));
        if (f) {
          const a = o.aim.tap(f);
          if (a != null) {
            game.kickO = null;
            game.stay = game.pan ? 1 : 0;
            o.aim.go(a);
            game.stay = 0;
          }
          return;
        }
      }
      if (game.kickA == null) {
        unpull(aimer());
        return;
      }
    }
    const a = game.kickA;
    game.kickO = null;
    game.pullK = 0;
    game.stay = game.pan ? 1 : 0;
    if (o.aim) {
      o.aim.go(a);
      game.stay = 0;
      return;
    }
    if (o.hurl) {
      hurl(a);
      game.stay = 0;
      return;
    }
    game.stay = 0;
    if (game.fight) {
      reveal();
      doAct(() => o.use(game.hero, a));
    } else o.use(me, a);
    return;
  }
  if (drag && drag.tag) return;
  if (drag && !drag.held && !drag.m && game.cam) {
    const r = cv.getBoundingClientRect();
    const k = cv.width / r.width / game.scale;
    const lu = game.fight && tagged(e.clientX, e.clientY);
    const x = lu ? lu.x : (e.clientX - r.left) * k + game.cam[0];
    const y = lu ? lu.y - 8 : (e.clientY - r.top) * k + game.cam[1];
    const l = nearest(x, y, 13, 1);
    const th = game.spell < 0 && game.arm < 0 && !game.lock && !game.over && thing(x, y);
    if (th && !(game.fight && tapped([...foes(), ...game.team], x, y))) {
      menuThing(th);
    } else if (game.fight) {
      tapFight(x, y, l);
    } else if (game.arm >= 0) {
      throwAt(game.arm, x, y);
      game.arm = -1;
      ui();
    } else if (guestAt(x, y)) meet(guestAt(x, y));
    else if (l && (l.kick || l.type == 'swing')) {
      if (!l.kicked && !l.fall) menu(l);
    } else if (l) toggle(l);
    else {
      game.act = null;
      game.pan = null;
      game.path = route(x, y);
    }
  }
  drag = null;
});
cv.parentElement.addEventListener('pointercancel', () => (drag = null));
$('fight').addEventListener(
  'click',
  e => {
    if (!side || !game.fight || game.lock || game.over || game.spell < 0 || !e.detail) return;
    const b = e.target.closest('button');
    if (!b || (b.getAttribute('aria-pressed') == 'true' && b.id != 'lmp')) return;
    const g = b.parentElement;
    if (!g.classList.contains('see')) return;
    const [x, y] = toMap(e);
    const t = tapped(
      all().filter(u => u != game.hero),
      x,
      y,
    );
    if (t) {
      e.stopImmediatePropagation();
      e.preventDefault();
      tapFight(t.x, t.y - 8, null);
    }
  },
  true,
);
let slid = false;
$('tags').addEventListener('pointerdown', e => {
  slid = false;
  drag = { x: e.clientX, y: e.clientY, dx: 0, dy: 0, m: false, tag: 1 };
});
addEventListener('pointerup', () => {
  if (drag && drag.tag) {
    slid = drag.m;
    drag = null;
  }
});
$('tags').addEventListener(
  'click',
  e => {
    if (slid) {
      slid = false;
      e.stopPropagation();
      e.preventDefault();
    }
  },
  true,
);
[0, 1, 2, 3].forEach(i => ($('r' + i).onclick = () => load(i)));
[0, 1].forEach(
  i =>
    ($('s' + i).onclick = () => {
      game.mode = i;
      ui();
    }),
);
$('rst').onclick = () => load(game.ri);
[0, 1].forEach(
  i =>
    ($('t' + i).onclick = () => {
      game.arm = game.arm == i ? -1 : i;
      if (game.arm >= 0) say('Tap where to throw it.');
      ui();
    }),
);
$('lan').onclick = () => {
  game.lamp ^= 1;
  ui();
};
$('all').onclick = () => {
  const on = game.lights.some(l => l.on && flamey(l));
  game.lights.forEach(l => {
    if (flamey(l)) l.on = !on;
  });
  ui();
};
