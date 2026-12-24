// The ringleader arrives

import { vfx } from '../art/effects.js';
import { Rig } from '../art/rig.js';
import { SHOW } from '../core/flags.js';
import { game } from '../core/game.js';
import { cv } from '../core/gpu.js';
import { sfx } from '../core/sound.js';
import { calm } from '../core/state.js';
import { any, clamp, ease, rnd } from '../core/util.js';
import { boss, runts } from './boss.js';
import { seenAt } from '../fight/units.js';
import { Alive } from '../world/alive.js';
import { crack } from '../world/marks.js';
import { flash, sparks } from '../world/stuff.js';

// The ringleader arrives: the lights die, the crowd stamps, and he drops out of the dark. A tap skips it
export const Enter = (() => {
  let d = 1;
  let flare = 0;
  let done1 = {};
  let el = null;
  let live = 0;
  let z = 0;
  const B = [0.35, 0.95, 1.45, 1.85];
  const DROP = 2.35;
  const LAND1 = 2.72;
  const OUT = 5;
  const END = 6;
  const go = quick => {
    const b = boss();
    if (!SHOW.enter || !b || calm < 1 || quick) return false;
    done1 = {};
    live = 1;
    z = 0;
    game.intro = { t: 0, v: 1, boss: 1, s: seenAt(), b: [b.x, b.y - 14] };
    b.drop = -260;
    document.body.classList.add('entering');
    for (const l of game.lights) l.sn = Math.random() * 1.3;
    return true;
  };
  const once = (k, f) => {
    if (!done1[k]) {
      done1[k] = 1;
      f();
    }
  };
  function title(b) {
    const t = document.createElement('div');
    t.className = 'bossname';
    t.setAttribute('aria-live', 'polite');
    t.setAttribute('aria-label', 'The Ringleader');
    for (const w of ['THE', 'RINGLEADER']) {
      const r = document.createElement('div');
      [...w].forEach((c, i) => {
        const s = document.createElement('span');
        s.textContent = c;
        r.append(s);
        s.animate(
          [
            { transform: 'translateY(-60px) scale(2.2)', opacity: 0 },
            { transform: 'translateY(6px) scale(1.05)', opacity: 1, offset: 0.7 },
            { transform: 'none', opacity: 1 },
          ],
          {
            duration: 260,
            delay: (w == 'THE' ? 0 : 120) + i * 38,
            fill: 'both',
            easing: 'cubic-bezier(.5,0,.9,.6)',
          },
        );
      });
      t.append(r);
    }
    cv.parentElement.append(t);
    el = t;
  }
  // Where the camera looks, moment by moment
  function cam(q) {
    const t = q.t;
    const b = boss();
    if (!b || t > END) {
      game.intro = null;
      return seenAt();
    }
    const mix2 = (a, c, k) => {
      const e = ease(clamp(k, 0, 1));
      return [a[0] + (c[0] - a[0]) * e, a[1] + (c[1] - a[1]) * e];
    };
    B.forEach((s, i) => {
      if (t > s)
        once('s' + i, () => {
          game.shake = Math.max(game.shake, 3 + i * 1.6);
          sfx('step', b.x);
          sfx('hit', b.x);
          if (i > 1) sfx('big', b.x);
          Alive.rattle(0.25 + i * 0.1);
          for (const r of runts()) r.jmp = 0.32;
          for (const r of runts())
            for (let k = 0; k < 4; k++)
              game.parts.push({
                x: r.x + rnd(-5, 5),
                y: r.y,
                vx: rnd(-14, 14),
                vy: -rnd(4, 12),
                a: 0,
                l: 0.6,
                s: '#9a8a9c',
                z: 1,
              });
        });
    });
    Alive.glow(clamp((t - 0.3) / 1.6, 0, 1) * (t < OUT ? 1 : 0));
    d = t < LAND1 ? 1 : 0;
    if (t > DROP - 0.05)
      once('fall', () => {
        sfx('whoosh', b.x);
        sfx('fall', b.x);
      });
    b.drop = t < DROP ? -260 : t < LAND1 ? -260 * (1 - ((t - DROP) / (LAND1 - DROP)) ** 2) : 0;
    if (t >= LAND1)
      once('land', () => {
        b.drop = 0;
        flare = 1;
        game.shake = 15;
        sfx('boom', b.x);
        sfx('big', b.x);
        sfx('bell', b.x);
        crack(b.x, b.y, 20, 9);
        Alive.rattle(1);
        flash.push({ x: b.x, y: b.y, i: 5, w: 0 });
        vfx('ring', b.x, b.y, 0.6, { p: 'fire', r: 54 });
        vfx('ring', b.x, b.y, 0.45, { p: 'light', r: 30 });
        for (let i = 0; i < 46; i++) {
          const a = (i / 46) * 6.283;
          const v = rnd(40, 90);
          game.parts.push({
            x: b.x + Math.cos(a) * 7,
            y: b.y + Math.sin(a) * 4,
            vx: Math.cos(a) * v,
            vy: Math.sin(a) * v * 0.55,
            a: 0,
            l: rnd(0.5, 1.2),
            s: any(['#a898a8', '#7a6c80', '#c8b8bc']),
            z: rnd(1, 2),
          });
        }
        for (const r of runts()) r.jmp = 0.5;
        for (const l of game.lights) if (l.type == 'fire' && l.on) sparks(l.x, l.y - l.z, 22, 60, l.g);
        b.act = false;
        Rig.acts(b, 'slash');
        game.hold = 0.1;
      });
    if (t > LAND1 + 0.28) once('name', () => title(b));
    if (t > OUT - 0.35)
      once('bye', () => {
        if (el)
          el.animate([{ opacity: 1 }, { opacity: 0, transform: 'translateY(14px)' }], {
            duration: 300,
            fill: 'forwards',
          });
      });
    z =
      t < DROP
        ? 0.12 * ease(clamp(t / 2, 0, 1))
        : t < LAND1
          ? 0.12
          : t < OUT
            ? 0.62
            : 0.62 * (1 - ease(clamp((t - OUT) / (END - OUT), 0, 1)));
    const mid = [b.x, b.y + 2];
    return t < DROP
      ? mix2(q.s, [mid[0], mid[1] - 8], t / 1.5)
      : t < OUT
        ? mid
        : mix2(mid, seenAt(), (t - OUT) / (END - OUT));
  }
  // Runs every frame. If somebody tapped to skip, everything snaps to how it should be
  function tick(dt) {
    for (const r of game.mob)
      if (r.jmp > 0) {
        r.jmp = Math.max(0, r.jmp - dt);
        if (!r.hang) r.drop = r.jmp ? -9 * Math.sin((r.jmp / 0.5) * 3.14) : 0;
      }
    if (!live) return;
    flare = Math.max(0, flare - dt * 0.8);
    if (game.intro && game.intro.boss) return;
    live = 0;
    d = 0;
    z = 0;
    Alive.glow(0);
    const b = game.mob.find(u => u.kind == 'boss');
    if (b && !b.hang) b.drop = 0;
    for (const r of game.mob)
      if (r.jmp) {
        r.jmp = 0;
        r.drop = 0;
      }
    if (el) {
      el.remove();
      el = null;
    }
    document.body.classList.remove('entering');
  }
  return {
    go,
    cam,
    tick,
    get z() {
      return z;
    },
    get dark() {
      return d && game.intro ? clamp((game.intro.t - 0.3) / 1.4, 0, 1) : 0;
    },
    get on() {
      return !!(game.intro && game.intro.boss);
    },
    // Lights go out one after another, then all come back harder than before
    dim: l => (!live ? 1 : d ? (game.intro && game.intro.t > 0.3 + (l.sn || 0) ? 0.06 : 1) : 1 + flare * 1.1),
  };
})();
