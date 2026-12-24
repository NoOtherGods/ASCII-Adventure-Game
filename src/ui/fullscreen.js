// Full screen, sideways, on Android

import { $ } from '../core/util.js';
import { Title } from './menu.js';

// ---- Full screen, turned sideways, in a normal browser tab. Android only: iPhones don't allow it, and the installed app already does it ----
{
  const el = document.documentElement;
  const so = screen.orientation;
  const can =
    matchMedia('(pointer:coarse)').matches &&
    !!el.requestFullscreen &&
    !!(so && so.lock) &&
    !matchMedia('(display-mode:fullscreen),(display-mode:standalone)').matches;
  if (can) {
    const mk = (id, t) => {
      const b = document.createElement('button');
      b.id = id;
      b.type = 'button';
      b.textContent = t;
      b.onclick = wide;
      return b;
    };
    const full = () => !!document.fullscreenElement;
    let T = 0;
    async function wide() {
      try {
        if (!full()) await el.requestFullscreen({ navigationUI: 'hide' });
      } catch {
        return;
      }
      try {
        await so.lock('landscape');
      } catch {}
    }
    const menu = mk('twide', 'Full screen, sideways');
    const back = mk('rewide', 'Back to full screen');
    back.hidden = true;
    $('tset').after(menu);
    document.body.append(back);
    // Switching apps or swiping back drops full screen. Offer it again for a bit instead of making them leave the fight
    document.addEventListener('fullscreenchange', () => {
      menu.hidden = full();
      clearTimeout(T);
      back.hidden = full() || Title.on;
      if (!back.hidden) T = setTimeout(() => (back.hidden = true), 12000);
    });
  }
}
