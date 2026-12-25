// Big screens: bigger everything, keys, hover hints, zoom

import { game } from '../core/game.js';
import { cv } from '../core/gpu.js';
import { around } from '../core/hooks.js';
import { drag, toMap } from '../core/input.js';
import { $, clamp } from '../core/util.js';
import { farthest, fitTo, setZoom } from '../core/view.js';
import { KIND, dm } from '../enemies/kinds.js';
import { foes } from '../fight/units.js';
import { cap1 } from '../fight/words.js';
import { CLS, mag } from '../heroes/heroes.js';
import { SPELL } from '../heroes/mage.js';
import { bodies, topY } from './labels.js';
import { Title } from './menu.js';
import { tapped } from './targets.js';

// ---- Big screens: bigger everything, keys for every button, hints when you hover, and the wheel to zoom ----
// size() decides when a screen counts as big: it puts .big on the page and the text size in --k (UK in code)
export const Desk = (() => {
  const css = document.createElement('style');
  css.textContent = `
.big body{font-size:calc(17px*var(--k))}.big button{font-size:calc(16px*var(--k));min-height:calc(44px*var(--k))}
.big h1{font-size:calc(24px*var(--k));left:calc(18px*var(--k));top:calc(10px*var(--k))}
.big #hud{left:calc(18px*var(--k));right:calc(18px*var(--k));top:calc(42px*var(--k));gap:calc(3px*var(--k)) calc(14px*var(--k))}.big #hud .chip{font-size:calc(16px*var(--k));min-height:0;padding:calc(4px*var(--k)) calc(8px*var(--k))}.big #hud i{width:calc(7px*var(--k));height:calc(13px*var(--k))}.big #hud strong{font-size:calc(15px*var(--k))}
.big #tip{font-size:calc(17px*var(--k));bottom:calc(12px*var(--k))}.big .int{font-size:calc(15px*var(--k))}.big .int i{font-size:calc(14px*var(--k))}.big #tags .tag{font-size:calc(14px*var(--k));min-height:calc(30px*var(--k))}.big .pop{font-size:calc(21px*var(--k))}.big .pop.big{font-size:calc(34px*var(--k))}
.big #cxl{font-size:calc(16px*var(--k));right:calc(18px*var(--k));top:auto;bottom:calc(14px*var(--k))}
.big #fight{flex-wrap:nowrap;justify-content:center;align-items:stretch;gap:calc(26px*var(--k));padding:calc(12px*var(--k)) calc(18px*var(--k))}.big #fight[hidden]{display:none}
.big #fight div{display:flex;width:auto;max-width:none;gap:calc(8px*var(--k));flex:0 1 auto}
.big #fight button{position:relative;flex:0 1 calc(132px*var(--k));width:calc(132px*var(--k));min-height:calc(66px*var(--k));font-size:calc(18px*var(--k));padding:calc(6px*var(--k)) calc(8px*var(--k))}
.big #fight small{font-size:calc(13.5px*var(--k));margin-top:calc(3px*var(--k))}.big #fight #quit{flex-basis:calc(92px*var(--k));width:calc(92px*var(--k))}
.big #fight #end{color:#1a0b06;background:#ffb06a}.big #fight #end:disabled{color:#75675d;background:#0e0a0c}
.big #gear{width:min(calc(620px*var(--k)),90%)}.big #gear small{font-size:calc(13px*var(--k))}.big .title #tm,.big #tm{width:calc(270px*var(--k))}.big #tm button{font-size:calc(19px*var(--k));min-height:calc(46px*var(--k))}.big #tm #tnote{font-size:calc(13px*var(--k))!important;max-width:none!important}.big #tm button small{font-size:calc(13px*var(--k))}
.big #loot{width:min(calc(900px*var(--k)),94%);padding:calc(18px*var(--k)) calc(22px*var(--k));gap:calc(12px*var(--k))}.big #loot h2{font-size:calc(22px*var(--k))}.big #loot b{font-size:calc(18px*var(--k))}.big #loot i{font-size:calc(15px*var(--k))}.big #loot small{font-size:calc(13.5px*var(--k))}.big #loot .cards{grid-template-columns:repeat(auto-fit,minmax(calc(210px*var(--k)),1fr))}.big #loot .cards.mini{grid-template-columns:repeat(auto-fit,minmax(calc(130px*var(--k)),1fr))}.big #loot .cards.mini button{font-size:calc(15px*var(--k))}.big #loot .row button{max-width:calc(260px*var(--k))}
@media(hover:hover) and (pointer:fine){.big button:not(:disabled):hover{filter:brightness(1.3)}.big #fight button:not(:disabled):hover{border-color:#ffd27a}
.big #fight button[data-k]::after,.big #cxl::after{content:attr(data-k);position:absolute;right:calc(3px*var(--k));top:calc(-9px*var(--k));padding:0 calc(5px*var(--k));font:bold calc(11.5px*var(--k))/1.45 ui-monospace,Menlo,Consolas,monospace;color:#1a0b06;background:#e8d8b8;border:1px solid #000;opacity:.95}.big #cxl::after{top:calc(-15px*var(--k))}.big #fight button[data-k]:disabled::after{opacity:.4}}
#hint{position:absolute;z-index:3;left:0;top:0;width:calc(300px*var(--k,1));padding:calc(9px*var(--k,1)) calc(12px*var(--k,1));font:calc(14px*var(--k,1))/1.4 ui-monospace,Menlo,Consolas,monospace;color:var(--ink);background:#140f11f5;border:2px solid var(--line);pointer-events:none}#hint b{display:block;margin-bottom:2px;color:#ffd27a}#hint em{display:block;font-style:normal;color:#ffb27a}`;
  document.head.append(css);
  const box = document.createElement('div');
  box.id = 'hint';
  box.hidden = true;
  cv.parentElement.append(box);
  const big = () => document.documentElement.classList.contains('big');
  // ---- keys: moves are 1 to 9 in the order you see them, whoever is up ----
  const moves = () => [...$('fight').children[0].children].filter(b => !b.hidden && b.offsetWidth);
  const KEY = { stk: 'Q', shv: 'X', rdy: 'R', btl: 'B', lmp: 'L', hlp: 'H', end: 'Space' };
  function badge() {
    moves().forEach((b, i) => {
      b.dataset.k = i + 1;
    });
    for (const k in KEY) $(k).dataset.k = KEY[k];
    $('cxl').dataset.k = $('cxl').className == 'sw' ? 'Tab' : 'Esc';
  }
  {
    around('hud', next => () => {
      next();
      if (game.fight && big()) badge();
    });
  }
  const press1 = b => {
    if (b && !b.hidden && !b.disabled) b.click();
  };
  function key(e, k) {
    if (e.repeat) return false;
    const pane = !$('loot').hidden;
    if (pane) {
      const l = [...$('loot').querySelectorAll('button:not(:disabled)')].filter(b => b.offsetWidth);
      const i = '123456789'.indexOf(k);
      if (k == ' ' || k == 'enter') {
        if (
          document.activeElement &&
          $('loot').contains(document.activeElement) &&
          document.activeElement.tagName == 'BUTTON'
        )
          return true;
        e.preventDefault();
        if (l.length == 1 || ($('loot').querySelector('.row') && l.filter(b => b.closest('.row')).length))
          press1(l.find(b => b.closest('.row')) || l[0]);
        return true;
      }
      if (i >= 0) {
        press1(l[i]);
        return true;
      }
      return true;
    }
    if (Title.on || !game.fight) return false;
    if (k == 'tab') return false;
    const i = '123456789'.indexOf(k);
    if (i >= 0) {
      press1(moves()[i]);
      return true;
    }
    if (k == ' ') {
      e.preventDefault();
      press1($('end'));
      return true;
    }
    if (k == 'l' || k == 'h') {
      press1($(k == 'l' ? 'lmp' : 'hlp'));
      return true;
    }
    return false;
  }
  // After a click the button would keep the keyboard, and Space would press it again
  document.addEventListener('click', e => {
    const b = e.detail && e.target.closest && e.target.closest('button');
    if (b) b.blur();
  });
  // ---- hints ----
  const SAY = {
    stk: 'Hit whoever is beside you. You get one free swing at them, no mana needed.',
    shv: 'Push someone next to you. Walls, fire and ledges do the rest.',
    rdy: 'Wait for them. The first one to come at you gets hit first.',
    btl: 'Throw a bottle of booze. It soaks whoever it hits, and booze burns.',
    lmp: 'Put your lantern out, or light it. Archers can’t aim at what they can’t see.',
    hlp: 'Get a friend back on their feet.',
    end: 'Everyone gets their actions back after the enemies move.',
    quit: 'Leave this fight.',
    cxl: '',
  };
  function lineFor(b) {
    if (SAY[b.id] != null) return SAY[b.id];
    const n = ((b.firstChild && b.firstChild.textContent) || '').trim();
    const i = +b.id.slice(1);
    if (mag(game.hero)) return SPELL[i] ? SPELL[i].t : '';
    const d = document.createElement('div');
    d.innerHTML = CLS[game.hero.cls].how || '';
    for (const p of d.querySelectorAll('p')) {
      const t = p.querySelector('b');
      if (t && n.toLowerCase().startsWith(t.textContent.trim().toLowerCase()))
        return cap1(p.textContent.slice(p.textContent.indexOf(t.textContent) + t.textContent.length).trim());
    }
    return '';
  }
  const foeLine = u => {
    const K = KIND[u.kind];
    const b = [
      u.stun && 'stunned',
      u.frozen && 'frozen',
      u.blind && 'blinded',
      u.wet && 'wet',
      u.booze && 'soaked in booze',
      u.burning && 'burning',
      u.slow && 'slowed',
      u.pin && 'pinned',
    ]
      .filter(Boolean)
      .join(', ');
    return `<b>${u.tag || K.tag}</b>${u.hp} of ${u.max} health. Hits for ${dm(u)}. Walks ${K.step}.${K.tip ? '<br>' + K.tip : ''}${b ? `<em>${cap1(b)}</em>` : ''}`;
  };
  let at = null;
  let over1 = null;
  let hov = null;
  function show(html, x, y, up) {
    if (box.dataset.h != html) {
      box.dataset.h = html;
      box.innerHTML = html;
    }
    box.hidden = false;
    const m = cv.parentElement;
    const w = box.offsetWidth;
    const h = box.offsetHeight;
    box.style.transform = `translate(${clamp(x, 8, m.clientWidth - w - 8) | 0}px,${clamp(up ? y - h : y, 8, m.clientHeight - h - 8) | 0}px)`;
  }
  const drop = () => {
    box.hidden = true;
    over1 = null;
  };
  document.addEventListener('pointerover', e => {
    if (e.pointerType != 'mouse' || !big()) return;
    const b = e.target.closest && e.target.closest('#fight button');
    if (b && game.fight) {
      at = null;
      const t = lineFor(b);
      if (!t) return drop();
      over1 = b;
      const q = b.getBoundingClientRect();
      const m = cv.getBoundingClientRect();
      const n = (b.firstChild.textContent || '').trim();
      show(`<b>${n}</b>${t}`, q.left - m.left + q.width / 2 - box.offsetWidth / 2, m.height - 10, 1);
      const w = box.offsetWidth;
      show(`<b>${n}</b>${t}`, q.left - m.left + q.width / 2 - w / 2, m.height - 10, 1);
    } else if (over1) drop();
  });
  cv.addEventListener('pointermove', e => {
    at = e.pointerType == 'mouse' && big() ? [e.clientX, e.clientY] : null;
  });
  cv.addEventListener('pointerleave', () => {
    at = null;
    if (!over1) drop();
  });
  document.addEventListener('pointerdown', () => {
    if (over1) drop();
  });
  // Enemy details sit in the top right corner, out of the fight, and the labels keep clear of them
  {
    around('place', next => () => {
      if (over1 && (!over1.offsetWidth || game.lock)) drop();
      if (!over1) {
        let u = null;
        if (
          at &&
          game.fight &&
          !game.over &&
          !game.intro &&
          !game.lock &&
          !drag?.m &&
          !game.aiming &&
          game.cam
        )
          u = tapped(foes(), ...toMap({ clientX: at[0], clientY: at[1] }));
        // Pointing at them is the same as holding a finger on them
        if (hov && hov != u && game.peek == hov) game.peek = null;
        hov = u;
        if (u && game.spell < 0 && !game.kickO) game.peek = u;
        if (u) show(foeLine(u), 1e5, topY() + 4);
        else box.hidden = true;
      }
      if (!box.hidden) {
        const a = box.getBoundingClientRect();
        const m = cv.getBoundingClientRect();
        const b = [a.left - m.left - 4, a.top - m.top - 4, a.right - m.left + 4, a.bottom - m.top + 4];
        bodies.push(b, b, b);
      }
      next();
    });
  }
  // ---- the wheel zooms, around the pointer. Trackpads scroll in small steps, so go by how far ----
  cv.addEventListener(
    'wheel',
    e => {
      if (Title.on || !game.cam || game.intro) return;
      e.preventDefault();
      const z = clamp(game.zoomW * Math.exp(-clamp(e.deltaY, -120, 120) * 0.0018), farthest(), 2.2);
      if (z == game.zoomW) return;
      const [a, b] = toMap(e);
      const k = game.zoomW / z;
      const c = [game.cam[0] + cv.width / game.scale / 2, game.cam[1] + cv.height / game.scale / 2];
      game.zoomTo = 0;
      setZoom(z);
      game.pan =
        z <= 1 ? null : [clamp(a + (c[0] - a) * k, 0, game.RW), clamp(b + (c[1] - b) * k, 0, game.RH)];
    },
    { passive: false },
  );
  // ---- show the whole room when it fits, and never waste the screen on what's outside it ----
  const view = (p, vw, vh) => (big() ? [fitTo(p[0], vw, game.RW), fitTo(p[1], vh, game.RH)] : p);
  return { key, badge, view };
})();
