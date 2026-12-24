// A small frame counter, in Options on the dev link only: frames a second, the slowest one lately, and how far the lighting was turned down

import { game } from '../core/game.js';
import { around } from '../core/hooks.js';
import { keep1, read1 } from '../core/keep.js';

export const DEV = /^night\.|^localhost$/.test(location.hostname) || location.protocol == 'file:';
export const Fps = (() => {
  let on = DEV && read1('fps') == 1;
  let last = 0;
  let from = 0;
  let n = 0;
  let worst = 0;
  const box = document.createElement('div');
  box.id = 'fps';
  box.style.cssText =
    'position:fixed;left:50%;top:0;transform:translateX(-50%);z-index:60;pointer-events:none;font:9px/11px monospace;color:#cfe8b0;background:#0d0a10c8;padding:1px 7px;white-space:nowrap';
  box.hidden = true;
  document.body.append(box);
  around('eachFrame', next => () => {
    next();
    if (!on) return;
    const t = performance.now();
    if (last) worst = Math.max(worst, t - last);
    last = t;
    n++;
    if (!from || t - from > 2000) {
      from = t;
      n = 0;
    } else if (t - from > 500) {
      const light = game.rich ? ['low', 'middle', 'full'][game.qual] : 'simple';
      box.textContent = `${Math.round((n * 1000) / (t - from))} fps, slowest ${Math.round(worst)} ms, light ${light}`;
      box.hidden = false;
      from = t;
      n = worst = 0;
    }
  });
  return {
    get on() {
      return on;
    },
    flip() {
      on = !on;
      last = from = 0;
      box.hidden = true;
      keep1('fps', on ? 1 : 0);
    },
  };
})();
