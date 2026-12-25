// Zooming: pinch, or the button. The wheel is in desktop.js

import { game } from '../core/game.js';
import { cv } from '../core/gpu.js';
import { around } from '../core/hooks.js';
import { handsOff } from '../core/input.js';
import { $, clamp } from '../core/util.js';
import { farthest, setZoom } from '../core/view.js';
import { Title } from './menu.js';

const zm = $('zm');
const loupe = plus =>
  `<svg viewBox="0 0 26 26" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="square"><circle cx="11" cy="11" r="7.5"/><path d="M17 17l6 6M8 11h6${plus ? 'M11 8v6' : ''}"/></svg>`;
const isOut = () => (game.zoomTo || game.zoomW) < (1 + farthest()) / 2;
let shown1 = '';
function zoomBtn() {
  const far1 = farthest();
  const no = Title.on || !!game.intro || game.over || !!game.aiming || far1 > 0.93;
  if (zm.hidden != no) zm.hidden = no;
  if (no) return;
  const t = isOut() ? 'Zoom in' : 'Zoom out';
  if (t == shown1) return;
  shown1 = t;
  zm.innerHTML = loupe(t == 'Zoom in');
  zm.setAttribute('aria-label', t);
}
around('eachFrame', next => () => {
  next();
  zoomBtn();
});
zm.onclick = () => {
  game.pan = null;
  game.zoomTo = isOut() ? 1 : farthest();
};
// Two fingers anywhere on the picture. The first may already have started a tap, a drag or an aim: that's off
const down = new Map();
let from = null;
const apart = () => {
  const [a, b] = [...down.values()];
  return Math.max(20, Math.hypot(a[0] - b[0], a[1] - b[1]));
};
const main1 = cv.parentElement;
main1.addEventListener(
  'pointerdown',
  e => {
    if (e.pointerType != 'touch' || Title.on || !(e.target == cv || e.target.closest('#tags'))) return;
    if (e.isPrimary) down.clear();
    down.set(e.pointerId, [e.clientX, e.clientY]);
    if (down.size < 2) return;
    e.stopPropagation();
    if (down.size == 2) {
      handsOff();
      from = [apart(), game.zoomW];
    }
  },
  true,
);
addEventListener(
  'pointermove',
  e => {
    if (!down.has(e.pointerId)) return;
    down.set(e.pointerId, [e.clientX, e.clientY]);
    if (!from) return;
    e.stopPropagation();
    if (down.size < 2) return;
    game.zoomTo = 0;
    setZoom(clamp((from[1] * apart()) / from[0], farthest(), 2.2));
  },
  true,
);
for (const n of ['pointerup', 'pointercancel'])
  addEventListener(
    n,
    e => {
      if (!down.delete(e.pointerId) || !from) return;
      e.stopPropagation();
      if (!down.size) from = null;
    },
    true,
  );
