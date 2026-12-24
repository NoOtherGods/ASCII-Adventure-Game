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
const ro = new ResizeObserver(size);
ro.observe(cv.parentElement);
size();
