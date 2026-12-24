// How they went: what killed someone decides what's left of them

import { vfx } from './effects.js';
import { H, W, WB } from './paint.js';
import { Rig } from './rig.js';
import { BH, BW, BX, BY } from './sprites.js';
import { SHOW } from '../core/flags.js';
import { game } from '../core/game.js';
import { sfx } from '../core/sound.js';
import { N, R, any, rnd } from '../core/util.js';
import { crack } from '../world/marks.js';
import { chunk, flash, flat, gap0, sparks } from '../world/stuff.js';

// How they went: what killed someone decides what's left of them. Looks only; the body still counts as a body
export const Ends = (() => {
  const on = () => !!SHOW.ends;
  const SW = () => BW * 16;
  function cause(u, n, why) {
    if (!on() || !u.bad || n < u.hp || u.kind == 'boss') {
      u.end = null;
      return;
    }
    const w = why || '';
    const lavaAt = game.room.lava && game.col[((u.y | 0) * W + (u.x | 0)) * 4 + 3] == 121;
    u.end = {
      n,
      k:
        /ice shatters/i.test(w) || u.frozen
          ? 'ice'
          : lavaAt
            ? 'melt'
            : /barrel blows|bomb|goes off|firebomb|booze goes up|oil goes up/i.test(w)
              ? 'blast'
              : /burn|fire|flame|coal|hex/i.test(w) || (u.burning > 0 && !w)
                ? 'char'
                : /shock|lightning|water carries|runs down the chain/i.test(w)
                  ? 'shock'
                  : /goes pale|drain|soul|shadow/i.test(w)
                    ? 'dust'
                    : /barrel drops|lands on|land right on|lantern|chandelier|slams on|slam together|Flat\.|Crushed/i.test(
                          w,
                        )
                      ? 'crush'
                      : (/arrow|Off the wall|Off two walls|straight into/i.test(w) &&
                            game.hero &&
                            game.hero.cls == 'archer') ||
                          /gets the arrow|walked into the arrow|arrow straight back/i.test(w)
                        ? 'arrow'
                        : '',
      a: game.myTurn && game.hero ? Math.atan2(u.y - game.hero.y, u.x - game.hero.x) : 0,
    };
  }
  const born = (u, g) => {
    if (on() && u.end) {
      g.end = u.end.k;
      g.ea = u.end.a;
      g.et = 0;
      if (g.end == 'crush') {
        crack(g.x, g.y, 13, 6);
        vfx('ring', g.x, g.y, 0.35, { p: 'light', r: 20 });
        game.shake = Math.max(game.shake, 8);
      }
    } else if (on()) g.et = 0;
  };
  const puffs = (x, y, n, c, o = {}) => {
    for (let i = 0; i < n; i++)
      game.parts.push({
        x: x + rnd(-6, 6),
        y: y + rnd(-5, 3),
        vx: rnd(-8, 8),
        vy: -rnd(6, 20),
        a: 0,
        l: rnd(0.7, 1.6),
        s: any(c),
        z: rnd(0.8, 1.5),
        ...o,
      });
  };
  // Every frame while they're going down, after their body is drawn into its cell. Returns the box of used pixels.
  function paint(g, i, b, dt) {
    if (!g.end || b[2] < 0) return b;
    const s = Rig.sheet;
    const S = SW();
    const L = S * BH * 4;
    g.et += dt;
    const t = g.et;
    const R0 = Rig.get(g).rag;
    const each = f => {
      for (let y = b[1]; y <= b[3]; y++)
        for (let x = b[0]; x <= b[2]; x++) {
          const j = (y * S + i * BW + x) * 4;
          if (s[j + 3]) f(j, x, y);
        }
    };
    const set = (j, c, k, a) => {
      for (let e = 0; e < 3; e++) s[j + e] = s[j + e] + (c[e] - s[j + e]) * k;
      if (a) s[j + 3] = a;
    };
    if (g.end == 'char' || g.end == 'blast') {
      const p = Math.min(1, t / (g.end == 'blast' ? 0.35 : 1));
      if (g.end == 'blast' && R0 && !g.up) {
        g.up = 1;
        const c = Math.cos(g.ea);
        const q = Math.sin(g.ea);
        for (const v of R0.v) {
          v[0] += c * 40 + rnd(-50, 50);
          v[1] += q * 60 + rnd(-50, 50);
          v[2] += rnd(200, 290);
        }
      }
      each((j, x, y) => {
        const n = N(x * 0.33 + g.x, y * 0.33 + g.y, 6);
        const d = p * 1.25 - n;
        if (d > 0) {
          const q = s[j] * 0.3 + s[j + 1] * 0.5 + s[j + 2] * 0.2;
          set(
            j,
            d < 0.13 && p < 1 ? [255, 150, 40] : [20 + q * 0.12, 15 + q * 0.1, 17 + q * 0.11],
            d < 0.13 ? 1 : 0.93,
            d < 0.13 && p < 1 ? 255 : 204,
          );
          if (d > 0.13 && R(x, y, (t * 5) | 0) > 0.985) set(j, [255, 110, 30], 1, 255);
        }
      });
      if (Math.random() < dt * 26) {
        const Y = g.y - rnd(0, 8);
        game.parts.push({
          x: g.x + rnd(-8, 8),
          y: Y,
          vx: rnd(-4, 4),
          vy: -rnd(10, 24),
          a: 0,
          l: rnd(0.8, 1.7),
          s: any(['#2a2428', '#4a4248', '#6a6064']),
          z: rnd(0.8, 1.5),
        });
        if (Math.random() < 0.6)
          game.parts.push({
            x: g.x + rnd(-8, 8),
            y: Y,
            vx: rnd(-6, 6),
            vy: -rnd(14, 34),
            a: 0,
            l: rnd(0.4, 0.9),
          });
      }
    } else if (g.end == 'shock') {
      if (t < 0.75) {
        if (R0)
          for (const v of R0.v) {
            v[0] += rnd(-70, 70);
            v[1] += rnd(-70, 70);
            v[2] += rnd(-10, 44);
          }
        const f = ((t * 22) | 0) % 3;
        if (f < 2)
          each((j, x, y) => {
            const rim =
              !s[(y * S + i * BW + x + 1) * 4 + 3] ||
              !s[(y * S + i * BW + x - 1) * 4 + 3] ||
              !s[((y + 1) * S + i * BW + x) * 4 + 3] ||
              !s[((y - 1) * S + i * BW + x) * 4 + 3];
            set(
              j,
              f ? (rim ? [120, 170, 255] : [238, 246, 255]) : rim ? [190, 220, 255] : [26, 34, 78],
              1,
              f || rim ? 255 : 204,
            );
          });
        if (f == 0 && Math.random() < 0.5) {
          flash.push({ x: g.x, y: g.y, i: 1.6, w: 1 });
          sparks(g.x + rnd(-6, 6), g.y - rnd(2, 14), 3, 50);
        }
      } else {
        each((j, x, y) => set(j, [44, 38, 52], 0.5));
        if (Math.random() < dt * 16) puffs(g.x, g.y, 1, ['#5a5868', '#8a88a0']);
      }
    } else if (g.end == 'ice') {
      each((j, x, y) => {
        const q = (s[j] + s[j + 1] + s[j + 2]) / 3;
        const h = R(x >> 1, y >> 1, 7);
        set(
          j,
          h > 0.9 ? [250, 255, 255] : [90 + q * 0.6, 150 + q * 0.45, 200 + q * 0.25],
          0.86,
          h > 0.94 ? 255 : 204,
        );
      });
      if (!g.thrown && t > 0.1) {
        shatter(g, i, b, s, S);
        g.gone = 1;
        g.t = 9;
      } else if (g.thrown && Math.random() < 0.5)
        game.parts.push({
          x: g.x + rnd(-5, 5),
          y: g.y - rnd(2, 14),
          vx: 0,
          vy: -4,
          a: 0,
          l: 0.6,
          s: '#cfeeff',
          z: 1,
        });
    } else if (g.end == 'dust') {
      const p = Math.max(0, t - 0.25) / 1.1;
      each((j, x, y) => {
        const n = R(x, y, 3) * 0.55 + 0.45 * N(x * 0.3, y * 0.3, g.x);
        if (n < p) {
          if (Math.random() < 0.1)
            game.parts.push({
              x: g.x - BX + x,
              y: g.y - BY + y,
              vx: rnd(2, 14),
              vy: -rnd(6, 22),
              a: 0,
              l: rnd(0.7, 1.5),
              s: any(['#7a4ad0', '#b090ff', '#3a2060']),
              z: 1,
            });
          s[j + 3] = 0;
        } else
          set(
            j,
            n < p + 0.12 ? [190, 150, 255] : [52, 30, 84],
            n < p + 0.12 ? 1 : 0.75,
            n < p + 0.12 ? 255 : 204,
          );
      });
      if (p > 1.02) {
        g.gone = 1;
        g.t = 9;
        soot(g.x, g.y, 11, [26, 14, 44], 0.6);
      }
    } else if (g.end == 'melt') {
      const d = Math.min(24, t * 15);
      for (let x = b[0]; x <= b[2]; x++)
        for (let y = b[3]; y >= 0; y--) {
          const j = (y * S + i * BW + x) * 4;
          const y0 = y - (d | 0);
          const k = (y0 * S + i * BW + x) * 4;
          const cut1 = y > BY + 1;
          for (let e = 0; e < 4; e++) {
            s[j + e] = cut1 || y0 < 0 ? 0 : s[k + e];
            s[j + L + e] = cut1 || y0 < 0 ? 0 : s[k + L + e];
          }
          if (s[j + 3]) {
            const h = BY + 1 - y;
            set(
              j,
              h < 3 ? [255, 190, 60] : [200, 60, 16],
              h < 3 ? 1 : Math.max(0.25, 1 - h * 0.08),
              h < 3 ? 255 : 204,
            );
          }
        }
      if (Math.random() < dt * 40) {
        game.parts.push({
          x: g.x + rnd(-8, 8),
          y: g.y,
          vx: rnd(-8, 8),
          vy: -rnd(20, 50),
          gv: 60,
          a: 0,
          l: rnd(0.4, 1),
        });
        puffs(g.x, g.y - 6, 1, ['#3a2c2c', '#5a4a48']);
      }
      if (d >= 22) {
        g.gone = 1;
        g.t = 9;
        flash.push({ x: g.x, y: g.y, i: 1.6 });
      } else g.t = Math.min(g.t, 0.5);
    } else if (g.end == 'crush') {
      const k = 1 - 0.62 * Math.min(1, t / 0.09);
      const top = [];
      for (let x = b[0]; x <= b[2]; x++) {
        const c = [];
        for (let y = b[1]; y <= b[3]; y++) {
          const j = (y * S + i * BW + x) * 4;
          c.push(s[j + 3] ? [...s.subarray(j, j + 4), ...s.subarray(j + L, j + L + 4)] : null);
          s[j + 3] = 0;
        }
        top.push([x, c]);
      }
      for (const [x, c] of top)
        for (let y = BY + 3; y >= b[1]; y--) {
          const v = (BY + 3 - (BY + 3 - y) / k - b[1]) | 0;
          const q = c[v];
          if (q) {
            const j = (y * S + i * BW + x) * 4;
            s.set(q.slice(0, 4), j);
            s.set(q.slice(4), j + L);
          }
        }
    } else if (g.end == 'arrow' && R0) {
      const p = R0.p[1];
      const x = BX + Math.round(p[0] - g.x);
      const y = BY + Math.round(p[1] / 2 - g.y - p[2]);
      const c = Math.cos(g.ea);
      const q = Math.sin(g.ea) * 0.7;
      for (let k = -1; k < 11; k++) {
        const X = Math.round(x - c * k);
        const Y = Math.round(y - q * k - k * 0.35);
        if (X < 1 || Y < 1 || X >= BW - 1 || Y >= BH - 1) continue;
        const j = (Y * S + i * BW + X) * 4;
        s.set(k > 8 ? [240, 236, 226, 204] : k > 7 ? [190, 60, 54, 204] : [176, 128, 78, 204], j);
        s.set([128, 128, 0, 255], j + L);
        if (k > 7) {
          const m = ((Y - 1) * S + i * BW + X) * 4;
          s.set([226, 222, 210, 204], m);
          s.set([128, 128, 0, 255], m + L);
        }
        b[0] = Math.min(b[0], X);
        b[2] = Math.max(b[2], X);
        b[1] = Math.min(b[1], Y - 1);
        b[3] = Math.max(b[3], Y);
      }
    }
    return b;
  }
  // Blow a frozen body into its own pixels
  function shatter(g, i, b, s, S) {
    sfx('shatter', g.x);
    sfx('big', g.x);
    game.shake = Math.max(game.shake, 8);
    flash.push({ x: g.x, y: g.y, i: 2.6, w: 1 });
    vfx('ring', g.x, g.y, 0.35, { p: 'ice', r: 24 });
    let n = 0;
    const c = Math.cos(g.ea) * 26;
    const q = Math.sin(g.ea) * 20;
    for (let y = b[1]; y <= b[3]; y += 2)
      for (let x = b[0]; x <= b[2]; x += 2) {
        const j = (y * S + i * BW + x) * 4;
        if (!s[j + 3] || ++n > 110) continue;
        const h = BY - y;
        const a = Math.atan2(h - 9, x - BX);
        chunk({
          k: 'bit',
          x: g.x - BX + x,
          y: g.y + rnd(-1, 2),
          z: Math.max(1, h),
          vx: c + Math.cos(a) * rnd(20, 64),
          vy: q + rnd(-26, 26),
          vz: rnd(10, 60) + h * 2,
          c: '#' + [0, 1, 2].map(e => s[j + e].toString(16).padStart(2, '0')).join(''),
          w: Math.random() < 0.5 ? 2 : 1,
        });
      }
    soot(g.x, g.y, 13, [186, 220, 240], 0.5);
  }
  // A mark on the floor, whichever way they went
  function soot(x, y, r, c, k) {
    for (let v = (-r * 0.6) | 0; v <= r * 0.6; v++)
      for (let u = -r; u <= r; u++) {
        const d = Math.hypot(u / r, v / (r * 0.6)) + 0.6 * (N((x + u) * 0.2, (y + v) * 0.24, 4) - 0.5);
        if (d > 1) continue;
        const X = (x + u) | 0;
        const Y = (y + v) | 0;
        const i = Y * W + X;
        if (X < 0 || Y < WB || X >= W || Y >= H || !flat(i) || gap0(i)) continue;
        for (let e = 0; e < 3; e++)
          game.col[i * 4 + e] = game.col[i * 4 + e] * (1 - k * (1 - d * 0.7)) + c[e] * k * (1 - d * 0.7);
      }
    game.dirty = true;
  }
  function done(g) {
    if (g.gone) return true;
    if (g.c && g.x > 0) {
      g.c.x = g.x | 0;
      g.c.y = g.y | 0;
    }
    if (g.end == 'char' || g.end == 'blast') {
      soot(g.x, g.y, 13, [14, 10, 12], 0.7);
      for (let i = 0; i < 14; i++)
        game.embers.push({ x: (g.x + rnd(-9, 9)) | 0, y: (g.y + rnd(-7, 2)) | 0, a: 0, l: rnd(3, 9) });
    }
    return false;
  }
  // How long before they become part of the floor
  const last = g =>
    g.end == 'char'
      ? 2
      : g.end == 'shock'
        ? 2
        : g.end == 'blast'
          ? 2.1
          : g.end == 'dust' || g.end == 'melt'
            ? 9
            : 0;
  return { cause, born, paint, done, last, on };
})();
