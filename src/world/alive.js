// Living rooms: things that hang, crawl, drip and blow about

import { PAL } from '../art/effects.js';
import { H, LAN, W, WB, lit, prop, wall } from '../art/paint.js';
import { SHOW } from '../core/flags.js';
import { game } from '../core/game.js';
import { ox } from '../core/loop.js';
import { calm, ct, me } from '../core/state.js';
import { N, R, any, clamp, rnd } from '../core/util.js';
import { TS } from '../fight/state.js';
import { all } from '../fight/units.js';
import { POND } from '../rooms/tilemap.js';
import { stain } from './marks.js';
import { chunk, ci, flash, gap0, ice, pud, wet } from './stuff.js';

// Living rooms: things that hang, crawl, drip and blow about, and react when the fight gets rough
// Only ever for looks: nothing here blocks a step, hides a person or changes a hit.
export const Alive = (() => {
  let hang = [];
  let crit = [];
  let bub = [];
  let flakes = [];
  let vents = [];
  let drips = [];
  let town = [];
  let jolt = 0;
  let was = 0;
  let lava = [];
  let pit = [];
  let rune = 0;
  let lead = 0;
  let clock = 0;
  let ph = [];
  let wind = 1;
  const on = () => !!SHOW.alive;
  // How bright it is somewhere, so that hanging things sit in the room's light
  const light = (x, y) => {
    const a = game.room.amb;
    const o = [a[0] * 2.2 + game.sky * 0.5, a[1] * 2.2 + game.sky * 0.6, a[2] * 2.2 + game.sky * 0.8];
    const ad = (X, Y, r, c, i) => {
      const d = Math.hypot(X - x, (Y - y) * 1.15);
      if (d < r) {
        const q = (1 - d / r) ** 2 * i * 1.5;
        for (let k = 0; k < 3; k++) o[k] += c[k] * q;
      }
    };
    for (const l of game.lights) if (l.k > 0.05) ad(l.px ?? l.x, l.py ?? l.y, l.r, l.c, l.i * l.k);
    if (game.lampK > 0.1) ad(me.x, me.y, 110, LAN, game.lampK * 0.9);
    for (const f of flash) ad(f.x, f.y, 150, [1, 0.9, 0.75], f.i);
    return o;
  };
  const hex = c =>
    parseInt(c.slice(1, 3), 16) * 65536 + parseInt(c.slice(3, 5), 16) * 256 + parseInt(c.slice(5), 16);
  const tone = (c, L, k = 1) => {
    const f = i => Math.min(255, c[i] * k * Math.sqrt(Math.min(2.6, L[i]) / 2.3)) | 0;
    return 'rgb(' + f(0) + ',' + f(1) + ',' + f(2) + ')';
  };
  let G = null;
  const px = (x, y, w, h, c) => {
    const g = G || ox;
    g.fillStyle = c;
    g.fillRect(x | 0, y | 0, w, h);
  };
  // Things made of hundreds of dots are kept as a picture and only repainted a dozen times a second
  const kept = (h, t, x, y, w, H, every, f) => {
    if (!h.pic) {
      h.pic = document.createElement('canvas');
      h.pic.width = w;
      h.pic.height = H;
      h.g = h.pic.getContext('2d');
      h.at = -9;
    }
    if (t > h.at || t < h.at - 2) {
      h.at = t + every * (0.8 + 0.4 * Math.random());
      const g = h.g;
      g.setTransform(1, 0, 0, 1, 0, 0);
      g.clearRect(0, 0, w, H);
      g.translate(-x, -y);
      G = g;
      try {
        f();
      } finally {
        G = null;
      }
    }
    ox.drawImage(h.pic, x, y);
  };
  // ---- Dressing: painted once when the room is built ----
  const stainF = (x, y, c, k, g) => {
    x |= 0;
    y |= 0;
    if (x < 0 || y < WB + 1 || x >= W || y >= H) return;
    const i = y * W + x;
    const j = i * 4;
    if (game.occ[i] > 0 || game.nrm[j + 2] > 1 || gap0(i) || game.nrm[j + 3] > 190 || game.col[j + 3] == 121)
      return;
    for (let e = 0; e < 3; e++) game.col[j + e] = game.col[j + e] * (1 - k) + c[e] * k;
    if (g) game.gly[i] = g.charCodeAt ? game.gly[i] : g;
  };
  const blot = (cx, cy, r, c, k, s = 0) => {
    for (let y = -r; y <= r; y++)
      for (let x = (-r * 1.5) | 0; x <= r * 1.5; x++) {
        const d = Math.hypot(x / 1.5, y) / r + 0.7 * (N((cx + x) * 0.13 + s, (cy + y) * 0.16, 3) - 0.5);
        if (d < 1)
          stainF(cx + x, cy + y, c, k * Math.min(1, (1 - d) * 2.2) * (0.6 + 0.6 * R(cx + x, cy + y)));
      }
  };
  const bone = (x, y, a) => {
    for (let i = -3; i <= 3; i++) {
      stainF(x + Math.cos(a) * i, y + Math.sin(a) * i * 0.7, [188, 178, 154], 0.85);
      stainF(x + Math.cos(a) * i, y + Math.sin(a) * i * 0.7 + 1, [20, 16, 20], 0.5);
    }
    for (const s of [-3, 3])
      for (const q of [-1, 1])
        stainF(
          x + Math.cos(a) * s - Math.sin(a) * q,
          y + (Math.sin(a) * s + Math.cos(a) * q) * 0.7,
          [206, 196, 172],
          0.9,
        );
  };
  const skull = (x, y) =>
    ['.www.', 'wwwww', 'wkwkw', '.www.', '.w.w.'].forEach((r, j) =>
      [...r].forEach(
        (c, i) => c != '.' && stainF(x + i, y + j, c == 'k' ? [24, 18, 24] : [204, 194, 168], 0.95),
      ),
    );
  const web = (x, z, f) =>
    wall(
      x,
      z - 13,
      x + 13,
      z,
      (X, Z) => {
        const u = f ? x + 12 - X : X - x;
        const v = z - 1 - Z;
        const d = Math.hypot(u, v);
        if (d > 12) return;
        const a = Math.atan2(v, u);
        return (Math.abs(((d * 1.01) % 4) - 0.5) < 0.5 && d > 2) || Math.abs(((a * 3.2) % 1) - 0.02) < 0.09
          ? [150, 156, 168]
          : undefined;
      },
      'x',
    );
  const gear = (cx, z, r, n, sp) => hang.push({ k: 'gear', x: cx, y: WB - z, r, n, sp });
  const banner = (x, z, w, h, c, tr, o = {}) =>
    hang.push({ k: 'banner', x, y: WB - z, w, h, c, tr, ph: R(x, z) * 6, ...o });
  const chain = (x, z, n, o = {}) => hang.push({ k: 'chain', x, y: WB - z, n, ph: R(x, n) * 6, ...o });
  const DRESS = {
    0() {
      for (const [x, k] of [
        [60, 0],
        [112, 1],
        [118, 2],
      ])
        hang.push({ k: 'herb', x, y: WB - 40, t: k, ph: x });
      for (const x of [232, 248, 264, 280, 296]) hang.push({ k: 'mug', x, y: WB - 14, ph: x * 0.7 });
      crit.push(rat(40), rat(214));
      vents.push({ x: 168, y: WB - 6, k: 'steam', r: 0.7 });
      for (let i = 0; i < 70; i++) stainF(130 + R(i, 1) * 80, WB + 8 + R(i, 2) * 16, [196, 160, 90], 0.5);
      blot(170, 92, 14, [20, 12, 12], 0.5);
    },
    3() {
      for (const [x, y] of [
        [247, 106],
        [297, 157],
        [416, 176],
        [330, 222],
      ])
        crit.push(raven(x, y));
      hang.push({ k: 'flag', x: 389, y: 64, w: 16, h: 9, c: [150, 44, 44] });
      for (let i = 0; i < 110; i++) {
        const x = 20 + R(i, 3) * 440;
        const y = WB + 14 + R(i, 4) * 230;
        const j = (y | 0) * W + (x | 0);
        if (!game.occ[j] && game.nrm[j * 4 + 2] < 2 && !gap0(j) && game.nrm[j * 4 + 3] < 190 && !isUp0(x, y))
          hang.push({ k: 'grass', x: x | 0, y: y | 0, ph: x * 0.05, n: 2 + ((R(i, 5) * 3) | 0) });
      }
    },
    4() {
      for (let i = 0; i < 54; i++)
        flakes.push({ x: R(i, 1) * game.RW, y: R(i, 2) * game.RH, z: R(i, 3), v: 9 + R(i, 4) * 14 });
      for (let i = 0; i < 4; i++)
        crit.push({ k: 'fish', x: 130 + i * 26, y: 160 + i * 14, a: i * 2, v: 7 + i * 2, ph: i });
      crit.push(raven(62, WB - 40), raven(270, WB - 42));
      for (let x = 20; x < game.RW - 16; x += 5 + ((R(x, 1) * 9) | 0)) {
        const l = (3 + R(x, 2) * 9) | 0;
        wall(x, 40 - l, x + 2, 40, (X, Z) => (Z < 40 - l + 2 ? [230, 244, 255] : [150, 190, 230]), '|');
      }
      for (const [a, b, c, d] of [
        [30, 90, 120, 250],
        [300, 110, 230, 262],
      ])
        for (let k = 0; k < 1; k += 0.05) {
          const s = ((k * 20) | 0) & 1 ? 2 : -2;
          blot(a + (c - a) * k + s, b + (d - b) * k + Math.sin(k * 9) * 8, 2, [96, 112, 150], 0.6);
        }
    },
    5() {
      wind = 2.4;
      for (const [x, y] of [
        [104, 136],
        [232, 136],
        [136, 200],
        [232, 232],
      ])
        if (game.occ[y * W + x] || 1) vents.push({ x, y: y - 20, k: 'smoke', r: 1 });
      hang.push({ k: 'vane', x: 232, y: 104 });
      for (const [x, y] of [
        [100, 107],
        [139, 171],
      ])
        crit.push(raven(x, y));
      hang.push({ k: 'line', x: 75, y: 124, X: 102, Y: 112, n: 4 });
      for (let i = 0; i < 130; i++) {
        const y = (6 + i * 2.3 + R(i, 8) * 5) | 0;
        town.push({
          x: (-20 + R(i, 7) * (game.RW + 40)) | 0,
          y,
          w: (12 + R(i, 9) * 16) | 0,
          h: (8 + R(i, 10) * 10) | 0,
          s: i,
        });
      }
      for (let i = 0; i < 26; i++)
        blot(
          40 + R(i, 1) * 250,
          80 + R(i, 2) * 180,
          (4 + R(i, 3) * 7) | 0,
          R(i, 4) < 0.5 ? [42, 58, 50] : [116, 124, 150],
          0.35,
        );
    },
    6() {
      gear(52, 24, 15, 10, 0.5);
      gear(76, 14, 9, 6, -0.833);
      gear(284, 24, 15, 10, -0.5);
      gear(260, 14, 9, 6, 0.833);
      for (const [x, n] of [
        [104, 9],
        [118, 13],
        [222, 12],
        [238, 8],
      ])
        chain(x, 46, n, { hook: 1 });
      const tool = (x, rows) =>
        prop(
          rows,
          { s: [150, 146, 156], S: [214, 210, 220], b: [116, 74, 44], k: [40, 34, 40] },
          x,
          WB,
          12,
          'T',
        );
      tool(134, ['SSSSS', 'sssss', '..b..', '..b..', '..b..', '..b..', '..b..']);
      tool(204, ['s...s', 's...s', '.s.s.', '..k..', '.s.s.', '.s.s.', '.s.s.']);
      tool(92, ['..S..', '..S..', '..s..', '..s..', '..s..', '.bbb.', '..b..']);
      tool(244, ['.SS..', 'SSSs.', '.Ssb.', '...b.', '...b.', '...b.', '...b.']);
      for (const [x, y, r] of [
        [168, 150, 34],
        [80, 120, 18],
        [260, 130, 22],
        [110, 240, 26],
        [230, 250, 24],
        [56, 200, 16],
        [284, 200, 18],
      ])
        blot(x, y, r, [24, 18, 20], 0.55);
      for (let i = 0; i < 120; i++) {
        const a = R(i, 1) * 6.28;
        const d = 30 + R(i, 2) * 50;
        const x = 168 + Math.cos(a) * d * 1.2;
        const y = 186 + Math.sin(a) * d;
        stainF(x, y, R(i, 3) < 0.4 ? [190, 90, 40] : [60, 52, 56], 0.8);
        stainF(x + 1, y, [30, 24, 28], 0.7);
      }
      // heat has split the stone beside the channels
      for (let i = 0; i < 26; i++) {
        let x = R(i, 5) < 0.5 ? 142 + R(i, 6) * 3 : 191 + R(i, 6) * 3;
        let y = 78 + R(i, 7) * 180;
        let a = x < 168 ? 3.14 : 0;
        for (let k = 0; k < 6 + R(i, 8) * 16; k++) {
          a += (R(i, k, 3) - 0.5) * 1.1;
          x += Math.cos(a);
          y += Math.sin(a) * 0.8;
          const X = x | 0;
          const Y = y | 0;
          const j = (Y * W + X) * 4;
          if (game.occ[j / 4] || game.nrm[j + 2] > 1 || game.col[j + 3] == 121 || Y < WB) break;
          const q = 1 - k / 22;
          game.col[j] = 60 + 180 * q;
          game.col[j + 1] = 20 + 70 * q * q;
          game.col[j + 2] = 14;
          game.col[j + 3] = Math.max(game.col[j + 3], (90 * q) | 0);
        }
      }
      vents.push({ x: 168, y: WB - 20, k: 'smoke', r: 0.8 });
      lavaScan();
    },
    7() {
      for (const [x, z, f] of [
        [16, 46, 0],
        [306, 46, 1],
        [136, 46, 0],
        [188, 46, 1],
      ])
        web(x, z, f);
      for (const [x, n] of [
        [84, 10],
        [196, 14],
        [252, 9],
      ])
        chain(x, 46, n, { cage: n == 14 });
      banner(158, 44, 20, 30, [34, 92, 96], [156, 168, 150], { torn: 1 });
      for (let i = 0; i < 7; i++)
        drips.push({ x: 36 + R(i, 1) * 264, y: 84 + R(i, 2) * 170, t: R(i, 3) * 5, p: 2.5 + R(i, 4) * 4 });
      crit.push(rat(60), rat(280));
      for (let i = 0; i < 4; i++) crit.push({ k: 'wisp', x: 60 + i * 70, y: 100 + i * 36, ph: i * 1.7 });
      for (let i = 0; i < 16; i++)
        blot(
          24 + R(i, 1) * 290,
          74 + R(i, 2) * 200,
          (6 + R(i, 3) * 13) | 0,
          R(i, 4) < 0.6 ? [42, 84, 66] : [30, 46, 56],
          0.5,
          i,
        );
      for (const [x, y, a] of [
        [70, 140, 0.5],
        [78, 144, 2],
        [270, 214, 1],
        [150, 262, 0.2],
        [214, 136, 2.4],
      ])
        bone(x, y, a);
      skull(62, 134);
      skull(276, 206);
      skull(180, 206);
      hang.push({ k: 'eyes', y: 0 });
    },
    8() {
      for (const x of [104, 232]) banner(x - 7, 47, 14, 26, [122, 34, 44], [222, 176, 92], {});
      for (let i = 0; i < 5; i++)
        crit.push({ k: 'page', x: 40 + i * 60, y: 150 + i * 18, ph: i * 2, v: 5 + i });
      for (let i = 0; i < 9; i++)
        blot(30 + R(i, 1) * 270, 160 + R(i, 2) * 100, (3 + R(i, 3) * 4) | 0, [208, 196, 164], 0.7, i);
      for (const [x, y] of [
        [50, 220],
        [286, 214],
        [120, 262],
      ]) {
        for (let v = 0; v < 6; v++)
          for (let u = 0; u < 9; u++)
            stainF(
              x + u,
              y + v,
              u == 4 ? [130, 110, 86] : v == 2 && u != 4 ? [160, 148, 120] : [232, 220, 190],
              0.92,
            );
      }
      crit.push(rat(200, 150));
    },
    9() {
      for (const x of [126, 210]) lit(x, WB + 10, 26, [0.16, 0.86, 0.76], 104, 1.5, 'steady', { deco: 1 });
      const c = [96, 40, 128];
      const t = [232, 186, 100];
      for (const x of [74, 158, 242]) banner(x, 46, 20, 34, c, t, { sig: 1 });
      for (const [x, n] of [
        [60, 12],
        [112, 9],
        [224, 9],
        [276, 12],
      ])
        chain(x, 46, n);
      for (let i = 0; i < 5; i++)
        crit.push({
          k: 'bat',
          x: 60 + i * 50,
          y: WB - 30 - (i % 2) * 6,
          ph: i,
          home: [60 + i * 50, WB - 34 - (i % 2) * 6],
        });
      for (let i = 0; i < 9; i++)
        blot(30 + R(i, 1) * 280, 80 + R(i, 2) * 190, (8 + R(i, 3) * 12) | 0, [52, 44, 66], 0.5, i);
      // spokes from the ring to the walls, and marks between them
      for (let i = 0; i < 16; i++) {
        const a = (i * 6.283) / 16;
        for (let d = 1.06; d < 1.5; d += 0.006) {
          const x = 168 + Math.cos(a) * 96 * d;
          const y = 176 + Math.sin(a) * 68 * d;
          if (i % 2 == 0 || (d > 1.16 && d < 1.22)) stainF(x, y, [170, 132, 78], 0.55 * (1.5 - d) * 2);
        }
      }
      for (const [x, y, a] of [
        [60, 120, 0.6],
        [272, 236, 2],
        [266, 110, 1],
      ])
        bone(x, y, a);
      skull(52, 112);
      pitScan();
    },
  };
  const isUp0 = (x, y) => false;
  const lavaScan = () => {
    lava = [];
    for (let y = WB; y < game.RH - 12; y += 3)
      for (let x = 16; x < game.RW - 16; x += 3) if (game.col[(y * W + x) * 4 + 3] == 121) lava.push([x, y]);
  };
  const pitScan = () => {
    pit = [];
    for (let y = WB; y < game.RH; y += 4)
      for (let x = 16; x < game.RW - 16; x += 4) if (gap0(y * W + x)) pit.push([x, y]);
  };
  // ---- Small lives ----
  const rat = (x, y) => ({
    k: 'rat',
    x,
    y: y || WB + 6,
    hx: x,
    hy: y || WB + 6,
    t: 1 + R(x, 3) * 4,
    to: x,
    v: 0,
    f: 1,
  });
  const raven = (x, y) => ({ k: 'raven', x, y, hx: x, hy: y, t: 0, fly: 0, f: R(x, y) < 0.5 ? 1 : -1 });
  const people = () => [...(game.fight ? all() : [me, ct]), ...game.guests].filter(u => u.x > 0);
  const scary = (x, y, r) => people().some(u => u.hp !== 0 && Math.hypot(u.x - x, u.y - y) < r);
  function step(dt, t) {
    clock = t;
    if (!on()) return;
    const j = game.shake > was + 2.5 && game.shake > 4;
    was = game.shake;
    if (j) rattle(Math.min(1, game.shake / 9));
    jolt *= Math.exp(-dt * 1.1);
    if (calm < 0.5) return;
    for (const c of crit) {
      if (c.k == 'rat') {
        c.t -= dt;
        if (c.hide > 0) {
          c.hide -= dt;
          if (c.hide <= 0) {
            c.x = c.to = c.hx;
            c.t = 2;
          }
          continue;
        }
        if (!c.run && (jolt > 0.5 || scary(c.x, c.y, 26))) {
          c.run = 1;
          c.to = c.x < game.RW / 2 ? 17 : game.RW - 18;
        }
        if (c.t < 0 && !c.run) {
          c.t = rnd(1, 5);
          c.to = clamp(c.hx + rnd(-46, 46), 18, game.RW - 18);
        }
        const d = c.to - c.x;
        const v = c.run ? 95 : 32;
        if (Math.abs(d) > 1) {
          c.f = Math.sign(d);
          c.x += c.f * Math.min(Math.abs(d), v * dt);
          c.mv = 1;
        } else {
          c.mv = 0;
          if (c.run) {
            c.run = 0;
            c.hide = rnd(9, 18);
          }
        }
      } else if (c.k == 'raven') {
        if (c.fly) {
          c.t += dt;
          c.x += c.vx * dt;
          c.y += c.vy * dt;
          c.vy -= 26 * dt;
          if (c.t > 5) {
            c.back = (c.back || 0) + dt;
            if (c.back > 14 && !scary(c.hx, c.hy + 14, 50)) {
              c.fly = 0;
              c.back = 0;
              c.x = c.hx;
              c.y = c.hy;
            }
          }
        } else if (jolt > 0.35 || scary(c.hx, c.hy + 16, 24)) {
          c.fly = 1;
          c.t = 0;
          c.f = Math.random() < 0.5 ? -1 : 1;
          c.vx = c.f * rnd(50, 85);
          c.vy = -rnd(24, 44);
          for (let i = 0; i < 3; i++)
            game.parts.push({
              x: c.x,
              y: c.y,
              vx: rnd(-14, 14),
              vy: rnd(-4, 10),
              a: 0,
              l: 1.4,
              s: '#2a2a3a',
              z: 1,
            });
        } else if (Math.random() < dt * 0.25) c.f *= -1;
      } else if (c.k == 'wisp') {
        c.ph += dt * 0.35;
        c.x += Math.cos(c.ph * 1.3) * 8 * dt;
        c.y += Math.sin(c.ph) * 7 * dt;
        c.x = clamp(c.x, 24, game.RW - 24);
        c.y = clamp(c.y, 80, game.RH - 30);
      } else if (c.k == 'fish') {
        c.a += (N(t * 0.4 + c.ph * 9, c.ph) - 0.5) * dt * 4;
        const X = c.x + Math.cos(c.a) * c.v * dt;
        const Y = c.y + Math.sin(c.a) * c.v * 0.6 * dt;
        if (POND(X + Math.cos(c.a) * 9, Y + Math.sin(c.a) * 6)) {
          c.x = X;
          c.y = Y;
        } else c.a += dt * 3;
      } else if (c.k == 'page') {
        c.x += (c.v + jolt * 50) * dt * Math.sin(t * 0.3 + c.ph);
        c.y += Math.cos(t * 0.23 + c.ph) * 4 * dt;
      } else if (c.k == 'bat') {
        if (!c.fly && (jolt > 0.4 || Math.random() < dt * 0.03)) {
          c.fly = 1;
          c.t = 0;
          c.r = rnd(40, 90);
        }
        if (c.fly) {
          c.t += dt;
          const a = c.t * 2.1 + c.ph;
          const e = Math.min(1, c.t, Math.max(0, 5 - c.t));
          c.x = c.home[0] + Math.sin(a) * c.r * e;
          c.y = c.home[1] + (1 - Math.cos(a * 0.7)) * 16 * e;
          if (c.t > 5) c.fly = 0;
        }
      }
    }
    for (const v of vents)
      if (Math.random() < dt * (v.k == 'steam' ? 7 : 20) * v.r)
        game.parts.push({
          x: v.x + rnd(-2, 2),
          y: v.y,
          vx: v.k == 'smoke' ? 6 * wind + rnd(0, 8) : rnd(-3, 3),
          vy: -rnd(8, 16),
          a: 0,
          l: rnd(1.2, 2.4),
          s: v.k == 'steam' ? '#b8b0a8' : Math.random() < 0.5 ? '#6a6878' : '#8a88a0',
          z: rnd(0.9, 1.8),
        });
    if (lava.length) {
      if (Math.random() < dt * 3.2 && bub.length < 9) {
        const [x, y] = any(lava);
        bub.push({ x: x + rnd(-1, 2), y, a: 0, l: rnd(0.7, 1.5), r: rnd(1.5, 3.6) });
      }
      bub = bub.filter(b => {
        b.a += dt;
        if (b.a < b.l) return true;
        for (let i = 0; i < 5; i++)
          game.parts.push({
            x: b.x,
            y: b.y - 2,
            vx: rnd(-16, 16),
            vy: -rnd(18, 46),
            gv: 90,
            a: 0,
            l: rnd(0.4, 0.9),
          });
        if (b.r > 3) flash.push({ x: b.x, y: b.y, i: 0.5 });
        return false;
      });
    }
    if (pit.length && Math.random() < dt * 22) {
      const [x, y] = any(pit);
      game.parts.push({
        x,
        y,
        vx: rnd(-3, 3),
        vy: -rnd(3, 9),
        a: 0,
        l: rnd(1.6, 3),
        s: Math.random() < 0.5 ? '#4a7a82' : '#7fb4b4',
        z: rnd(0.5, 1),
      });
    }
    for (const d of drips) {
      d.t -= dt;
      if (d.t < 0) {
        d.t = d.p * rnd(0.6, 1.4);
        d.a = 0.0001;
      }
      if (d.a) {
        d.a += dt;
        if (d.a > 0.42) {
          d.a = 0;
          game.parts.push({ x: d.x, y: d.y, vx: 0, vy: 0, a: 0, l: 0.8, r: 1 });
          for (let i = 0; i < 3; i++)
            game.parts.push({
              x: d.x,
              y: d.y,
              vx: rnd(-12, 12),
              vy: -rnd(8, 20),
              gv: 70,
              a: 0,
              l: 0.3,
              pal: PAL.water,
              z: 1,
            });
        }
      }
    }
    for (const f of flakes) {
      f.y += f.v * dt;
      f.x += (Math.sin(t * 0.8 + f.z * 20) * 5 - 3) * dt;
      if (f.y > game.RH) {
        f.y = 0;
        f.x = Math.random() * game.RW;
      }
      if (f.x < 0) f.x = game.RW;
    }
    if (rune > 0) rune = Math.max(0, rune - dt * 0.5);
    // Splashes under anyone wading, and breath in the cold
    for (const u of people()) {
      const l = u.al || (u.al = [u.x, u.y, Math.random() * 3]);
      if (!u.drop && Math.hypot(u.x - l[0], u.y - l[1]) > 5.5) {
        l[0] = u.x;
        l[1] = u.y;
        const i = (u.y | 0) * W + (u.x | 0);
        if (
          i > 0 &&
          ((game.nrm[i * 4 + 3] > 150 && !game.room.ice) || pud[i] || wet[ci(u.x, u.y)] > 0) &&
          !stain?.[i]
        ) {
          game.parts.push({ x: u.x, y: u.y, vx: 0, vy: 0, a: 0, l: 0.8, r: 1 });
          for (let k = 0; k < 3; k++)
            game.parts.push({
              x: u.x + rnd(-4, 4),
              y: u.y,
              vx: rnd(-16, 16),
              vy: -rnd(10, 26),
              gv: 110,
              a: 0,
              l: 0.3,
              pal: PAL.water,
              z: 1,
            });
        } else if (game.room.ice && !POND(u.x, u.y) && !u.weak)
          for (let k = 0; k < 4; k++)
            game.parts.push({
              x: u.x + rnd(-4, 4),
              y: u.y,
              vx: rnd(-9, 9),
              vy: -rnd(3, 11),
              gv: 40,
              a: 0,
              l: 0.4,
              s: '#dce8f8',
              z: 1,
            });
      }
      if ((game.room.ice || game.room.moonlit) && !u.weak && u != ct && u.hp > 0 && (l[2] -= dt) < 0) {
        l[2] = rnd(2.2, 3.6);
        const f = u.flip ? -1 : 1;
        for (let i = 0; i < 4; i++)
          game.parts.push({
            x: u.x + f * 5 + rnd(-1, 1),
            y: u.y - 19,
            vx: f * rnd(4, 9) + wind * 2,
            vy: -rnd(1, 4),
            a: 0,
            l: rnd(0.6, 1.1),
            s: '#c8d8ec',
            z: rnd(1, 3),
          });
      }
    }
  }
  // Something heavy happened: dust comes off the ceiling, chains swing, animals bolt, books fall
  function rattle(k) {
    jolt = Math.max(jolt, k);
    const t = clock;
    if (!game.room.out && !game.room.ice)
      for (let i = 0; i < 5 + k * 7; i++) {
        const x = rnd(18, game.RW - 18);
        const y = rnd(WB, game.RH - 24);
        for (let q = 0; q < 5; q++)
          game.parts.push({
            x: x + rnd(-2, 2),
            y: y - rnd(34, 60),
            vx: rnd(-2, 2),
            vy: rnd(24, 52),
            a: 0,
            l: rnd(0.5, 1.1),
            s: game.ri == 9 ? '#7a6c86' : game.ri == 7 ? '#62767a' : '#8a7a6c',
            z: rnd(1, 2.6),
          });
      }
    if (game.room.ice)
      for (let y = 5; y < game.RH / TS - 1; y++)
        for (const x of [0, 4, 16, 20]) {
          if (Math.random() < 0.35 * k)
            for (let i = 0; i < 7; i++)
              game.parts.push({
                x: x * TS + 8 + rnd(-9, 9),
                y: y * TS - rnd(8, 26),
                vx: 0,
                vy: rnd(12, 34),
                a: 0,
                l: rnd(0.5, 1),
                s: '#e4eefc',
                z: rnd(1, 3),
              });
        }
    if (game.ri == 8)
      for (let i = 0; i < 1 + k * 3; i++)
        chunk({
          k: 'bit',
          x: rnd(24, game.RW - 24),
          y: WB + rnd(3, 9),
          z: rnd(20, 40),
          vx: rnd(-8, 8),
          vy: rnd(8, 26),
          vz: 0,
          c: any(['#a83a44', '#3a6aa8', '#4a8a5a', '#d8b060']),
          w: 2,
        });
    if (pit.length)
      for (let i = 0; i < 4 * k; i++) {
        const [x, y] = any(pit);
        chunk({ k: 'bit', x, y, z: 0, vx: 0, vy: 0, vz: -10, c: '#6a5c78', w: 1 });
      }
  }
  // ---- Drawing ----
  function items(list, t) {
    if (!on()) return;
    const J = 1 + jolt * 3.2;
    // A town asleep, a long way down
    if (town.length)
      list.push({
        y: -1e4,
        f: () =>
          kept(town, t, -30, -24, game.RW + 80, game.RH + 60, 0.35, () => {
            const ox = G;
            for (const q of town) {
              let on1 = 0;
              for (const [a, b] of [
                [0, 0],
                [q.w, 0],
                [0, -q.h],
                [q.w, -q.h - 4],
              ]) {
                const X = q.x + a;
                const Y = q.y + b;
                if (X >= 0 && X < game.RW && Y >= WB && Y < game.RH && !gap0(Y * W + X)) on1 = 1;
              }
              if (on1) continue;
              const d = 0.75 + (0.25 * q.y) / game.RH;
              const c = 'rgb(' + [34 * d, 42 * d, 72 * d].map(v => v | 0) + ')';
              ox.fillStyle = c;
              for (let i = 0; i < q.w; i++) {
                const e = (Math.min(i, q.w - 1 - i) * 0.7) | 0;
                ox.fillRect(q.x + i, q.y - q.h - Math.min(4, e), 1, q.h + Math.min(4, e));
              }
              ox.fillStyle = 'rgb(' + [62 * d, 74 * d, 112 * d].map(v => v | 0) + ')';
              for (let i = 0; i < q.w; i++)
                ox.fillRect(q.x + i, q.y - q.h - Math.min(4, (Math.min(i, q.w - 1 - i) * 0.7) | 0), 1, 1);
              for (let v = 0; v < ((q.h / 5) | 0); v++)
                for (let u = 0; u < ((q.w / 5) | 0); u++) {
                  const k = R(q.s, v * 7 + u, 2);
                  if (k < 0.52) continue;
                  const f = Math.sin(t * (0.3 + k) + k * 50) > -0.93;
                  px(
                    q.x + 2 + u * 5,
                    q.y - q.h + 3 + v * 5,
                    2,
                    2,
                    f ? (k > 0.8 ? '#ffd07a' : '#d8903c') : '#4a3a38',
                  );
                }
            }
          }),
      });
    for (const h of hang)
      list.push({
        y: h.k == 'grass' ? h.y : h.k == 'eyes' ? -3 : h.k == 'vane' || h.k == 'line' ? h.y + 40 : -2,
        f: () => {
          if (!h.L || t > h.lt || t < h.lt - 2) {
            h.L = light(h.x + (h.w || 0) / 2, Math.max(h.y + 10, WB + 4));
            h.lt = t + 0.12;
          }
          const L = h.L;
          if (h.k == 'banner')
            kept(h, t, h.x - 12, h.y - 2, h.w + 24, h.h + 3, jolt > 0.1 ? 0.03 : 0.08, () => {
              for (let j = 0; j < h.h; j++) {
                const e = j / h.h;
                const o = Math.round(
                  Math.sin(t * 1.5 + j * 0.2 + h.ph) * 1.6 * e * J + Math.sin(t * 0.6 + h.ph) * e,
                );
                for (let i = 0; i < h.w; i++) {
                  const m = i < h.w / 2 ? i : h.w - 1 - i;
                  if (
                    j > h.h - 1 - (h.w / 2 - m) * 0.7 ||
                    (h.torn && (R(i >> 1, h.x, 3) * 9 + j > h.h || R(i >> 1, j >> 2, h.x) < 0.05))
                  )
                    continue;
                  const f = 0.78 + 0.3 * Math.sin(i * 0.75 + j * 0.12 + t * 1.5 + h.ph);
                  let c = m < 1 || j < 2 ? h.tr : h.c;
                  let k = f;
                  if (m == 2 && j > 3) k *= 1.35;
                  if (h.sig) {
                    const a = i - h.w / 2 + 0.5;
                    const b = j - 13;
                    const d = Math.hypot(a, b);
                    if (
                      (d < 6.6 && d > 5.1) ||
                      (Math.abs(a) < 1 && Math.abs(b) < 9 && b > -7) ||
                      (Math.abs(b) < 1 && d < 5)
                    )
                      c = h.tr;
                  }
                  px(h.x + i + o, h.y + j, 1, 1, tone(c, L, k));
                }
              }
              px(h.x - 2, h.y - 1, h.w + 4, 2, tone([120, 90, 58], L));
            });
          else if (h.k == 'chain') {
            const a = Math.sin(t * 1.3 + h.ph) * 0.045 * J;
            let x = 0;
            let y = 0;
            for (let i = 0; i < h.n; i++) {
              x = Math.sin(a) * i * 3 * (1 + i * 0.06);
              y = i * 3;
              const X = h.x + Math.round(x);
              if (i & 1) {
                px(X - 1, h.y + y, 3, 1, tone([104, 98, 112], L));
                px(X - 1, h.y + y + 2, 3, 1, tone([70, 64, 78], L));
                px(X - 1, h.y + y + 1, 1, 1, tone([140, 134, 150], L));
                px(X + 1, h.y + y + 1, 1, 1, tone([60, 54, 66], L));
              } else px(X, h.y + y, 1, 3, tone([128, 122, 138], L));
            }
            const X = h.x + Math.round(x);
            const Y = h.y + y + 3;
            if (h.hook) {
              px(X, Y, 1, 3, tone([190, 184, 198], L));
              px(X + 1, Y + 3, 2, 1, tone([190, 184, 198], L));
              px(X + 3, Y + 1, 1, 2, tone([220, 214, 226], L));
            }
            if (h.cage) {
              for (let i = -4; i <= 4; i += 2) px(X + i, Y + 2, 1, 9, tone([110, 104, 116], L));
              px(X - 4, Y + 1, 9, 1, tone([150, 142, 156], L));
              px(X - 4, Y + 11, 9, 1, tone([90, 84, 98], L));
              px(X - 1, Y + 7, 3, 3, tone([190, 180, 156], L));
              px(X - 1, Y + 8, 1, 1, '#101014');
              px(X + 1, Y + 8, 1, 1, '#101014');
            }
          } else if (h.k == 'gear')
            kept(h, t, h.x - h.r - 3, h.y - h.r - 3, h.r * 2 + 7, h.r * 2 + 7, 0.09, () => {
              const a = t * h.sp * (1 + jolt * 2);
              const r = h.r;
              for (let y = -r - 2; y <= r + 2; y++)
                for (let x = -r - 2; x <= r + 2; x++) {
                  const d = Math.hypot(x, y);
                  if (d > r + 2.4) continue;
                  const q = Math.atan2(y, x) - a;
                  const tooth = Math.cos(q * h.n) > 0.05;
                  if ((d > r && !tooth) || h.y + y >= WB) continue;
                  const spoke = Math.abs(Math.sin(q * 2)) * d < 1.7;
                  if (d < r - 3.6 && d > 3.4 && !spoke) {
                    if (d > r - 5.2) px(h.x + x, h.y + y, 1, 1, tone([14, 10, 12], [1, 1, 1]));
                    continue;
                  }
                  const hi = (x + y < 0 ? 1.18 : 0.72) * (d < 2 ? 0.4 : 1) * (0.9 + 0.2 * R(x + 40, y + 40));
                  px(h.x + x, h.y + y, 1, 1, tone([150, 104, 72], L, hi));
                }
            });
          else if (h.k == 'herb') {
            const o = Math.round(Math.sin(t * 1.2 + h.ph) * 0.7 * J);
            const c = [
              [88, 120, 62],
              [178, 72, 56],
              [196, 180, 150],
            ][h.t];
            px(h.x, h.y, 1, 5, tone([140, 110, 70], L));
            for (let j = 0; j < 9; j++) {
              const w =
                h.t == 1
                  ? [2, 3, 4, 4, 5, 5, 4, 3, 2][j]
                  : h.t == 2
                    ? [1, 3, 3, 1, 3, 3, 1, 3, 3][j]
                    : [1, 2, 3, 4, 5, 5, 6, 5, 3][j];
              px(h.x - (w >> 1) + (j > 3 ? o : 0), h.y + 5 + j, w, 1, tone(c, L, 0.75 + 0.35 * R(j, h.x)));
            }
          } else if (h.k == 'mug') {
            const o = Math.round(Math.sin(t * 1.9 + h.ph) * 0.6 * J);
            px(h.x + o, h.y, 1, 2, tone([150, 120, 80], L));
            px(h.x - 2 + o, h.y + 2, 5, 5, tone([168, 116, 66], L));
            px(h.x - 2 + o, h.y + 3, 5, 1, tone([90, 60, 40], L));
            px(h.x + 3 + o, h.y + 3, 1, 3, tone([140, 96, 56], L));
          } else if (h.k == 'flag')
            for (let i = 0; i < h.w; i++) {
              const o = Math.round(Math.sin(t * 6 - i * 0.55) * i * 0.16);
              px(
                h.x + i,
                h.y + o,
                1,
                h.h - (i > h.w - 4 ? i - h.w + 4 : 0),
                tone(h.c, L, 0.8 + 0.35 * Math.cos(t * 6 - i * 0.55)),
              );
            }
          else if (h.k == 'grass') {
            const a = Math.sin(t * 2.3 + h.ph) + 0.6 * Math.sin(t * 5 + h.ph * 3);
            for (let i = 0; i < h.n; i++) {
              const n = 2 + ((h.x + i) % 3);
              const c = tone([78, 112, 74], L, 0.7 + 0.15 * i);
              px(h.x + i * 2, h.y - 1, 1, 2, c);
              px(h.x + i * 2 + (a > 0.3 ? 1 : 0), h.y - n, 1, n - 1, c);
            }
          } else if (h.k == 'vane') {
            const a = Math.sin(t * 0.7) * 0.5 + Math.sin(t * 2.1) * 0.25 + jolt * Math.sin(t * 20);
            const q = Math.cos(a);
            px(h.x, h.y - 9, 1, 12, tone([150, 146, 160], L));
            for (let i = -6; i <= 6; i++)
              px(h.x + Math.round(i * q), h.y - 9, 1, 1, tone([190, 170, 120], L));
            px(h.x + Math.round(6 * q) - 1, h.y - 10, 2, 3, tone([230, 200, 130], L));
            px(h.x + Math.round(-5 * q) - 1, h.y - 13, 3, 4, tone([190, 150, 90], L));
            px(h.x + Math.round(-3 * q), h.y - 14, 1, 2, tone([190, 150, 90], L));
          } else if (h.k == 'line') {
            const n = Math.hypot(h.X - h.x, h.Y - h.y) | 0;
            for (let i = 0; i <= n; i++) {
              const k = i / n;
              const x = h.x + (h.X - h.x) * k;
              const y = h.y + (h.Y - h.y) * k + Math.sin(k * 3.14) * 5 + Math.sin(t * 2 + k * 4) * 0.6;
              px(x, y, 1, 1, tone([130, 122, 130], L));
              if (h.n && i % 6 == 3)
                for (let q = 0; q < 4; q++)
                  px(
                    x + Math.round(Math.sin(t * 7 + i - q) * 0.4 * q) + (q > 1 ? 1 : 0),
                    y + 1 + q,
                    4 - q,
                    1,
                    tone(
                      [
                        [190, 70, 60],
                        [212, 176, 84],
                        [80, 130, 160],
                      ][((i / 6) | 0) % 3],
                      L,
                    ),
                  );
            }
          } else if (h.k == 'eyes') {
            for (let i = 0; i < 6; i++) {
              const x = 28 + i * 56;
              const a = N(t * 0.35 + i * 7, i, 5);
              if (a < 0.6) continue;
              ox.globalAlpha = Math.min(1, (a - 0.6) * 7);
              for (const s of [-2, 2]) px(x + s, WB - 14, 1, 1, '#4affd8');
              ox.globalAlpha = 1;
            }
          }
        },
      });
    for (const c of crit)
      list.push({
        y:
          c.k == 'rat' || c.k == 'page'
            ? c.y
            : c.k == 'fish'
              ? -5
              : c.k == 'wisp'
                ? c.y + 10
                : c.k == 'raven' && !c.fly
                  ? c.y + 30
                  : c.k == 'bat' && !c.fly
                    ? -1
                    : 990,
        f: () => {
          if (!c.L || t > c.lt || t < c.lt - 2) {
            c.L = light(c.x, Math.max(c.y, WB + 4));
            c.lt = t + 0.15;
          }
          const L = c.L;
          const x = c.x | 0;
          const y = c.y | 0;
          if (c.k == 'rat') {
            if (c.hide > 0) return;
            const f = c.f;
            const s = c.mv ? ((t * 16) | 0) & 1 : 0;
            const C = tone([112, 92, 88], L, 1.3);
            px(x - 2, y - 2 - s, 5, 2, C);
            px(x + f * 3, y - 2, 1, 1, C);
            px(x - (f > 0 ? 3 : -4), y - 1, 1, 1, tone([170, 120, 120], L));
            px(x - f * 4, y - 1 + s, 2, 1, tone([170, 120, 120], L));
            if (L[0] > 0.25) px(x + f * 2, y - 2 - s, 1, 1, '#ffd8b0');
          } else if (c.k == 'raven') {
            const C = tone(
              [52, 54, 82],
              L.map(v => v + 0.35),
              1.4,
            );
            const D = tone(
              [92, 98, 140],
              L.map(v => v + 0.35),
              1.4,
            );
            if (c.fly) {
              if (c.t > 5 || x < -20 || y < -20) return;
              const w = ((t * 13) | 0) % 3;
              px(x - 1, y, 4, 2, C);
              px(x + c.f * 3, y - 1, 2, 1, C);
              if (w == 0) {
                px(x - 3, y - 3, 3, 2, D);
                px(x + 2, y - 3, 3, 2, D);
                px(x - 4, y - 4, 2, 1, D);
                px(x + 4, y - 4, 2, 1, D);
              } else if (w == 1) {
                px(x - 5, y, 4, 1, D);
                px(x + 3, y, 4, 1, D);
              } else {
                px(x - 3, y + 2, 3, 2, D);
                px(x + 2, y + 2, 3, 2, D);
              }
            } else {
              const b = ((t * 0.7 + c.hx) | 0) % 5 == 0 ? 1 : 0;
              px(x - 2, y - 4, 5, 3, C);
              px(x - c.f * 3, y - 3, 2, 2, C);
              px(x + c.f * 2 - (c.f < 0 ? 0 : 0), y - 6 + b, 2, 2, D);
              px(x + c.f * 4, y - 5 + b, 1, 1, tone([220, 180, 90], L));
              px(x, y - 1, 1, 1, C);
              px(x - 1, y - 4, 3, 1, D);
            }
          } else if (c.k == 'bat') {
            const C = tone(
              [84, 64, 104],
              L.map(v => v + 0.3),
              1.4,
            );
            if (!c.fly) {
              px(x - 1, y, 3, 4, C);
              px(x - 1, y + 4, 1, 1, C);
              px(x + 1, y + 4, 1, 1, C);
            } else {
              const w = ((t * 15) | 0) & 1;
              px(x, y, 2, 2, C);
              px(x - 4, y + (w ? -1 : 1), 4, 1, C);
              px(x + 2, y + (w ? -1 : 1), 4, 1, C);
              px(x - 5, y + (w ? -2 : 2), 2, 1, C);
              px(x + 5, y + (w ? -2 : 2), 2, 1, C);
            }
          } else if (c.k == 'wisp') {
            const y1 = y - 16 + Math.round(Math.sin(t * 1.4 + c.ph) * 2);
            ox.globalAlpha = 0.1;
            for (let v = -4; v <= 4; v++) {
              const w = Math.sqrt(17 - v * v) | 0;
              px(x - w, y1 + v, w * 2 + 1, 1, '#5cffe0');
            }
            ox.globalAlpha = 0.3;
            px(x - 1, y1 - 2, 3, 5, '#7cffe8');
            px(x - 2, y1 - 1, 5, 3, '#7cffe8');
            ox.globalAlpha = 0.85;
            px(x, y1, 1, 1, '#e8fffa');
            for (let i = 1; i < 9; i++) {
              ox.globalAlpha = 0.3 - i * 0.033;
              px(
                x - Math.round(Math.cos(c.ph * 1.3) * i * 0.8 + Math.sin(t * 3 + i * 0.8) * 0.8),
                y1 + 2 - Math.round(Math.sin(c.ph) * i * 0.6) + i * 0.4,
                1,
                1,
                '#7cffe8',
              );
            }
            ox.globalAlpha = 1;
          } else if (c.k == 'fish') {
            const i = (c.y | 0) * W + (c.x | 0);
            if (ice[ci(c.x, c.y)] == 0 && 0) return;
            ox.globalAlpha = 0.34;
            const q = Math.cos(c.a);
            const s = Math.sin(c.a) * 0.6;
            const w = Math.sin(t * 6 + c.ph);
            for (let k = -5; k <= 4; k++) {
              const r = k < -3 ? 2 : k > 2 ? 1 : 2;
              px(
                x + q * k - s * (k < 0 ? w * -k * 0.3 : 0),
                y + s * k + q * (k < 0 ? w * -k * 0.3 : 0),
                2,
                r,
                '#0a1c38',
              );
            }
            ox.globalAlpha = 1;
          } else if (c.k == 'page') {
            const a = t * 1.1 + c.ph;
            const w = (2 + Math.abs(Math.cos(a)) * 3) | 0;
            const z = 10 + Math.sin(a * 0.7) * 8;
            px(x, y - z, w, 3, tone([232, 222, 196], L, 0.7 + 0.4 * Math.abs(Math.sin(a))));
            ox.globalAlpha = 0.25;
            px(x, y, w, 1, '#000');
            ox.globalAlpha = 1;
          }
        },
      });
    if (bub.length)
      list.push({
        y: -4,
        f: () => {
          for (const b of bub) {
            const r = (b.r * Math.min(1, (b.a / b.l) * 1.5) + 0.5) | 0;
            px(b.x - r, b.y - r * 0.7, r * 2 + 1, r * 1.4 + 1, '#8a1c08');
            px(b.x - r + 1, b.y - r * 0.9, Math.max(1, r * 2 - 1), r + 1, '#f07a20');
            px(b.x - r * 0.4, b.y - r * 0.8, Math.max(1, r - 1), 1, '#ffe08a');
          }
        },
      });
    for (const d of drips)
      if (d.a)
        list.push({
          y: d.y + 20,
          f: () => {
            const k = d.a / 0.42;
            px(d.x, d.y - 52 * (1 - k * k), 1, 3, '#9ad4e4');
          },
        });
    if (flakes.length)
      list.push({
        y: 995,
        f: () => {
          for (const f of flakes) {
            ox.globalAlpha = 0.3 + 0.5 * f.z;
            px(f.x, f.y, f.z > 0.86 ? 2 : 1, 1, '#dfeaff');
          }
          ox.globalAlpha = 1;
        },
      });
    if (game.ri == 9)
      list.push({
        y: -6,
        f: () => {
          const n = 20;
          for (let i = 0; i < n; i++) {
            const a = (i * 6.283) / n;
            const k = Math.max(rune, 0.16 + 0.16 * Math.sin(t * 0.9 - i * 0.63));
            const x = (168 + Math.cos(a) * 96) | 0;
            const y = (176 + Math.sin(a) * 68) | 0;
            if (gap0(y * W + x) || game.occ[y * W + x]) continue;
            ox.globalAlpha = Math.min(1, k);
            const g = GLY[i % GLY.length];
            for (let v = 0; v < 5; v++)
              for (let u = 0; u < 3; u++)
                if ((g[v] >> (2 - u)) & 1) px(x - 1 + u, y - 2 + v, 1, 1, rune > 0.4 ? '#c8fff0' : '#48d8c4');
            ox.globalAlpha = 1;
          }
        },
      });
  }
  const GLY = [
    [2, 7, 2, 2, 5],
    [7, 4, 6, 4, 7],
    [5, 5, 2, 5, 5],
    [2, 5, 5, 5, 2],
    [4, 6, 5, 6, 4],
    [7, 1, 2, 4, 7],
    [2, 2, 7, 5, 5],
  ];
  return {
    dress(i) {
      hang = [];
      crit = [];
      bub = [];
      flakes = [];
      vents = [];
      drips = [];
      town = [];
      lava = [];
      pit = [];
      jolt = rune = 0;
      wind = 1;
      was = 99;
      if (on() && DRESS[i]) DRESS[i]();
    },
    step,
    items,
    rattle,
    light,
    tone,
    glow(k) {
      rune = k;
    },
    get n() {
      return [hang.length, crit.length];
    },
  };
})();
