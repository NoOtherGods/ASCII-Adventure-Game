// Who gets drawn, and what the fight tells them

import { PAL, spray } from './effects.js';
import { Ends } from './ends.js';
import { FLAT, LOOK, lookOf } from './looks.js';
import { P, W } from './paint.js';
import { Rig } from './rig.js';
import { BH, BW, BX, BY, spr } from './sprites.js';
import { SHOW } from '../core/flags.js';
import { game } from '../core/game.js';
import { T, gl } from '../core/gpu.js';
import { sfx } from '../core/sound.js';
import { ct } from '../core/state.js';
import { rnd } from '../core/util.js';
import { patch } from '../heroes/mage.js';
import { row } from '../ui/board.js';

// Bodies in the game: who gets drawn, and what the fight tells them
export const tallOf = u =>
  u.weak && u.kind != 'runt'
    ? 10
    : SHOW.bodies && lookOf(u)
      ? u.kind == 'runt'
        ? 21
        : lookOf(u).leg + lookOf(u).tor + lookOf(u).neck + 7
      : 19;
const boxA = new Float32Array(64);
export function bodyPass(es, dt, t) {
  const old = [];
  es.forEach((u, i) => {
    const S = SHOW.bodies && lookOf(u);
    u.cell = i;
    let b;
    if (u.x < -20) {
      boxA.set([0, 0, -9, -9], i * 4);
      return;
    }
    if (S) {
      b = Rig.pose(u, S, dt, i, t, S.draw);
      if (u.end && u.dying) b = Ends.paint(u, i, b, dt);
    } else b = Rig.flat(u, spr, u.f || 0, u == ct ? 3 : row(u), u == ct ? 0 : dt, i, t, FLAT);
    boxA.set(b, i * 4);
    const R = Rig.get(u);
    const g = R.rag;
    if (g) {
      for (const k of ['hit', 'wall'])
        if (g[k] > 90) {
          const f = g[k];
          g[k] = 0;
          if (!u.drop) {
            R.dust = 1;
            R.soft = f < 170;
            if (k == 'wall') {
              sfx('hit', u.x);
              game.shake = Math.max(game.shake, Math.min(8, f / 45));
              spray(u.x, u.y - 8, 10, 60, PAL.light, { gv: 160 });
            }
          }
        }
      g.hit = 0;
    }
    if (R.dust) {
      R.dust = 0;
      if (!u.drop && u.y > 0) {
        const n = SHOW.motion > 1 ? 16 : 11;
        for (let k = 0; k < n; k++)
          game.parts.push({
            x: u.x + rnd(-7, 7),
            y: u.y + rnd(-2, 2),
            vx: rnd(-26, 26),
            vy: rnd(-15, -2),
            a: 0,
            l: rnd(0.3, 0.75),
            s: '#a89a8c',
            z: rnd(2, 4),
          });
        if (!u.weak) {
          game.shake = Math.max(game.shake, R.soft ? 2 : 6);
          R.soft = 0;
          sfx('step', u.x);
        }
      }
    }
    if (SHOW.weight && S && dt > 0 && !u.drop && u.y > 0) {
      const n = Math.floor(R.ph / 3.1416);
      const big =
        u.kind == 'captain' || u.kind == 'boss'
          ? 2
          : u.cls == 'warrior' || u.cls == 'executioner' || u.kind == 'shield'
            ? 1
            : 0;
      if (R.v > 18 && n != R.ft && big) {
        for (let k = 0; k < big * 3; k++)
          game.parts.push({
            x: u.x + rnd(-4, 4),
            y: u.y,
            vx: rnd(-12, 12),
            vy: -rnd(2, 7),
            a: 0,
            l: rnd(0.3, 0.6),
            s: '#a89a8c',
            z: 1,
          });
        if (big > 1) {
          game.shake = Math.max(game.shake, 2.2);
          sfx('step', u.x);
        }
      }
      R.ft = n;
      if (R.scuff) {
        R.scuff = 0;
        for (let k = 0; k < 5; k++)
          game.parts.push({
            x: u.x + rnd(-3, 3),
            y: u.y,
            vx: rnd(-14, 14),
            vy: -rnd(3, 9),
            a: 0,
            l: rnd(0.3, 0.6),
            s: '#a89a8c',
            z: 1,
          });
      }
    }
    if (R.land < 0.5 && SHOW.motion == 1 && !u.weak && dt > 0 && Math.random() < 0.25)
      game.parts.push({
        x: u.x + rnd(-5, 5),
        y: u.y,
        vx: rnd(-8, 8),
        vy: rnd(-9, -2),
        a: 0,
        l: 0.4,
        s: '#a89a8c',
        z: 2,
      });
  });
  for (const g of game.dying) {
    if (!g.thrown && !g.drop) g.t += dt;
    if (
      g.t >
        Math.max(
          Ends.last(g),
          SHOW.motion ? (SHOW.motion == 3 ? 1.5 : SHOW.motion == 2 ? 0.9 : 0.62) : 0.02,
        ) &&
      !g.done
    ) {
      g.done = 1;
      if (!Ends.done(g)) bakeBody(g);
    }
  }
  game.dying = game.dying.filter(g => !g.done);
  Rig.show();
  gl.bindTexture(gl.TEXTURE_2D, T.uSpr);
  gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, BW * 16, BH * 2, gl.RGBA, gl.UNSIGNED_BYTE, Rig.sheet);
  return boxA;
}
// When someone acts they swing, cast or shoot; when someone's hit they rock back from whoever did it
export const moveBody = u => {
  const S = lookOf(u);
  if (S) Rig.acts(u, u.next || S.act);
  u.next = 0;
};
export const hitBody = (u, n) => {
  if (!SHOW.bodies && !SHOW.motion) return;
  const a = game.myTurn ? game.hero : game.mob.find(e => e.act);
  const R = Rig.get(u);
  R.hit = 0;
  R.hitA = a && a != u ? Math.atan2(u.y - a.y, u.x - a.x) : R.A + 3.14;
  if (a && a != u && a.bad && lookOf(a)) {
    Rig.acts(a, lookOf(a).act);
    const q = Rig.get(a);
    if (q.act) q.act.t = Math.max(q.act.t, Rig.ACTS[q.act.k].d * 0.2);
  }
};
const CASTC = [
  '#ff8a3a',
  '#5cc0ff',
  '#fff2b0',
  '#a070ff',
  '#c8f2ff',
  '#a8b4ff',
  '#4fd0c0',
  '#cfeeff',
  '#8affb8',
];
export const castColor = (u, i) => {
  Rig.get(u).col = CASTC[i] || '#ff8a3a';
};
// The dead fall over first, and then become part of the floor
export function fallBody(u, x, y) {
  const g = {
    x: u.x,
    y: u.y,
    d: u.d,
    flip: u.flip,
    kind: u.kind,
    cls: u.cls,
    hp: 0,
    dying: 1,
    of: u,
    t: 0,
    weak: u.weak,
    f: 0,
  };
  Rig.pass(u, g);
  const c = {
    x,
    y,
    kind: u.kind,
    undo() {
      game.dying = game.dying.filter(q => q != g);
    },
  };
  g.c = c;
  Ends.born(u, g);
  game.dying.push(g);
  game.corpses.push(c);
}
function bakeBody(g) {
  const X = Math.floor(g.x);
  const Y = Math.floor(g.y);
  const b = boxA.subarray(g.cell * 4, g.cell * 4 + 4);
  g.c.undo = patch(X - BX + b[0], Y - BY + b[1], b[2] - b[0] + 1, b[3] - b[1] + 1);
  const S = BW * 16;
  for (let y = b[1]; y <= b[3]; y++)
    for (let x = b[0]; x <= b[2]; x++) {
      const j = (y * S + g.cell * BW + x) * 4;
      const j2 = j + S * BH * 4;
      if (!Rig.sheet[j + 3]) continue;
      // Behind something tall? Then it stays behind it
      const n = ((Y - BY + y) * W + X - BX + x) * 4;
      const flat = Rig.sheet[j2 + 2];
      const tall = game.nrm[n + 2];
      if (flat && tall >= 6 && Y - BY + y + tall > g.y + (flat - 128) / 2 + 7) continue;
      P(
        X - BX + x,
        Y - BY + y,
        [Rig.sheet[j], Rig.sheet[j + 1], Rig.sheet[j + 2]],
        Math.max(1, Math.min(5, BY - y + 2)),
        Rig.sheet[j2] / 127.5 - 1,
        0.6,
        '%',
      );
    }
  game.dirty = true;
  game.gdirty = game.gdirty || 0.02;
}
// A portrait: the same body, standing still
export function bodyFace(c) {
  const u = { x: -500, y: 50, d: 0, flip: 0, cls: c, hp: 5 };
  const m = SHOW.motion;
  const S = LOOK[c];
  for (let i = 0; i < 30; i++) Rig.pose(u, S, 1 / 60, 15, 2 + i / 60, S.draw);
  const k = document.createElement('canvas');
  const w = 24;
  const h = 24;
  const top = Rig.boxTop() - 1;
  k.width = w;
  k.height = h;
  const x = k.getContext('2d');
  const d = x.createImageData(w, h);
  for (let y = 0; y < h; y++)
    for (let i = 0; i < w; i++) {
      const j = ((top + y) * BW * 16 + 15 * BW + BX - w / 2 + i) * 4;
      const q = (y * w + i) * 4;
      for (let e = 0; e < 3; e++) d.data[q + e] = Rig.sheet[j + e];
      d.data[q + 3] = Rig.sheet[j + 3] ? 255 : 0;
    }
  x.putImageData(d, 0, 0);
  return k.toDataURL();
}
