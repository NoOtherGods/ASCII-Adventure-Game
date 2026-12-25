// Screen size, scale and where things land on it

import { game } from './game.js';
import { cv } from './gpu.js';
import { $, clamp } from './util.js';

export const scr = (x, y) => {
  const k = (game.scale * cv.clientWidth) / cv.width;
  return game.cam ? [(x - game.cam[0]) * k, (y - game.cam[1]) * k] : [0, 0];
};
export const out = u => !!game.room.out && game.room.out(u.x, u.y);

export let side = 0;
export let UK = 1;
export const size = () => {
  {
    const w = innerWidth;
    const h = innerHeight;
    const b = w >= 1000 && h >= 600 && w > h;
    UK = b ? clamp(Math.min(w / 1300, h / 740), 1.1, 2.4) : 1;
    document.documentElement.classList.toggle('big', b);
    document.documentElement.style.setProperty('--k', UK);
  }
  side = matchMedia('(orientation:landscape) and (max-height:560px)').matches
    ? 174 + (parseFloat(getComputedStyle($('ttl')).left) - 14 || 0)
    : 0;
  const r = cv.parentElement.getBoundingClientRect();
  const d = Math.min(devicePixelRatio || 1, game.cap);
  cv.width = Math.max(1, (r.width * d) | 0);
  cv.height = Math.max(1, (r.height * d) | 0);
  const q = cv.height / d;
  const wide = cv.width >= cv.height;
  game.scale = wide
    ? Math.max(1, (cv.height / Math.min(game.RH, 320)) * (q < 480 ? 1.3 : 1))
    : Math.max(1, Math.round(Math.sqrt(((cv.width / 336) * cv.height) / 304) * 1.04));
  game.baseS = game.scale *= game.zoomW;
  game.cam = null;
};
// How big things are drawn before anybody zooms
export const plain = () => game.baseS / game.zoomW;
// As far out as you can go: the whole room. The mine is too big to light all at once, so there it's a fair look round (user, 25 Dec: it went much too far)
export const farthest = () => {
  const u = plain();
  const all1 = Math.min(cv.width / (game.RW + 12), cv.height / (game.RH + 12)) / u;
  const mine1 = game.RW > 480 ? Math.min(0.76, Math.sqrt((cv.width * cv.height) / 230000) / u) : 0;
  return Math.min(1, Math.max(all1, mine1));
};
export const setZoom = z => {
  game.baseS *= z / game.zoomW;
  game.scale *= z / game.zoomW;
  game.zoomW = z;
};
// Aiming shows you the room, unless you're already further out than that
export const aimZoom = () => {
  if (!game.fight || game.lock) return 0;
  const f = Math.min(
    1,
    Math.max(game.RW > 480 ? farthest() : 0.5, Math.min(cv.width / 560, cv.height / 400) / plain()),
  );
  const want = game.kickO ? f : game.spell >= 0 ? (f + 1) / 2 : 1;
  return want < Math.min(1, game.zoomW) ? want / game.zoomW - 1 : 0;
};
// Keep the view on the room once there's more view than room
export const fitTo = (v, see, all1) => (see >= all1 ? all1 / 2 : clamp(v, see / 2 - 12, all1 - see / 2 + 12));
const ro = new ResizeObserver(size);
ro.observe(cv.parentElement);
size();
