// Flames, lanterns and everything drawn over the room

import { Blaze } from './blaze.js';
import { artItems } from './effects.js';
import { H, W, WB } from './paint.js';
import { Rig } from './rig.js';
import { BH, BW, BX, BY } from './sprites.js';
import { SHOW } from '../core/flags.js';
import { game } from '../core/game.js';
import { T, gl } from '../core/gpu.js';
import { oc, ox } from '../core/loop.js';
import { calm, ct, me } from '../core/state.js';
import { N } from '../core/util.js';
import { Enter } from '../enemies/entrance.js';
import { drawKick } from '../fight/aim.js';
import { foeItems, row, tiles } from '../ui/board.js';
import { Alive } from '../world/alive.js';
import { storm } from '../world/storm.js';
import { fxItems } from '../world/stuff.js';
import { thingItems } from '../world/things.js';
import { emberItems } from '../world/wreck.js';

const PF = ['#ffffff', '#ffe27a', '#ff9a2e', '#e2481c', '#8c1f1c'];
const PG = ['#ffffff', '#b8ffec', '#4fe9cf', '#1c9fa6', '#145a78'];
export function flame(l, t) {
  const k = l.k;
  if (k < 0.05) return;
  if (SHOW.fire && Blaze.on && l.type == 'fire') return;
  const pal = l.g ? PG : PF;
  const x0 = l.x | 0;
  const y0 = (l.y - l.z) | 0;
  if (l.type == 'fire') {
    const s = l.sz * Math.sqrt(k);
    const h = l.fh * k;
    const b = y0 + (l.z > 12 ? 9 : 5);
    for (let y = 0; y < h; y++) {
      const v = y / h;
      const wv = Math.sin(t * 5 + l.s + y * 0.35) * v * 2.6;
      for (let x = (-s - 3) | 0; x <= s + 3; x++) {
        const w = s * (1.05 - v * 0.75);
        const f = 1 - Math.abs(x + wv) / w - v * 0.8 + (N(x * 0.33 + l.s, y * 0.24 - t * 7, 2) - 0.42) * 1.35;
        if (f > 0.04) {
          ox.fillStyle = pal[f > 0.86 ? 0 : f > 0.6 ? 1 : f > 0.36 ? 2 : f > 0.16 ? 3 : 4];
          ox.fillRect(x0 + x, b - y, 1, 1);
        }
      }
    }
  } else if (l.type == 'candle') {
    const a = Math.sin(t * 7 + l.s) * 0.6 + Math.sin(t * 13 + l.s * 2) * 0.4;
    ox.fillStyle = pal[2];
    ox.fillRect(x0 - 1, y0 - 1, 2, 3);
    ox.fillStyle = pal[1];
    ox.fillRect(x0 - 1 + (a > 0.5 ? 1 : 0), y0 - 2, 1, 3);
    ox.fillStyle = pal[0];
    ox.fillRect(x0 - 1, y0, 1, 1);
    if (a > -0.3) {
      ox.fillStyle = pal[2];
      ox.fillRect(x0 - 1 + (a > 0.2 ? 1 : 0), y0 - 3, 1, 1);
    }
  }
}
function lantern(x, y, k, chain) {
  x |= 0;
  y |= 0;
  ox.fillStyle = '#17100f';
  if (chain) for (let i = 6; i < 34; i += 2) ox.fillRect(x, y - i, 1, 1);
  ox.fillStyle = '#2e1d18';
  ox.fillRect(x - 1, y - 5, 3, 1);
  ox.fillRect(x - 3, y - 4, 7, 1);
  ox.fillRect(x - 3, y + 4, 7, 1);
  ox.fillRect(x - 3, y - 3, 1, 7);
  ox.fillRect(x + 3, y - 3, 1, 7);
  ox.fillStyle = k > 0.3 ? '#ff9d3a' : '#2a2224';
  ox.fillRect(x - 2, y - 3, 5, 7);
  if (k > 0.3) {
    ox.fillStyle = '#fff0b0';
    ox.fillRect(x - 1, y - 1, 3, 4);
    ox.fillStyle = '#ffffff';
    ox.fillRect(x, y, 1, 2);
  }
}
function chandelier(x, y, k, chain) {
  x |= 0;
  y |= 0;
  ox.fillStyle = '#17100f';
  if (chain) for (let i = 6; i < 46; i += 2) ox.fillRect(x, y - i, 1, 1);
  ox.fillStyle = k > 0.3 ? '#a86a34' : '#4a3020';
  for (let i = -5; i < 6; i++) ox.fillRect(x + i * 2, y - 6 + Math.abs(i), 2, 1);
  ox.fillRect(x - 14, y, 29, 2);
  ox.fillRect(x - 10, y + 3, 21, 2);
  for (const [u, v] of [
    [-14, 0],
    [-7, 3],
    [0, 4],
    [7, 3],
    [14, 0],
  ]) {
    ox.fillStyle = '#e6d8bc';
    ox.fillRect(x + u - 1, y + v - 4, 2, 4);
    if (k > 0.3) {
      ox.fillStyle = '#ff9a2e';
      ox.fillRect(x + u - 1, y + v - 7, 2, 3);
      ox.fillStyle = '#fff2b4';
      ox.fillRect(x + u - 1, y + v - 6, 1, 2);
    }
  }
}
export const cut = e => {
  if (e.drop || e.cell == null || e.cell < 0) return;
  ox.globalCompositeOperation = 'destination-out';
  ox.drawImage(Rig.sil, e.cell * BW, 0, BW, BH, Math.floor(e.x) - BX, Math.floor(e.y) - BY, BW, BH);
  ox.globalCompositeOperation = 'source-over';
};
export const hand = () => (me.d == 2 || me.d > 3 ? [me.flip ? -6 : 6, -7] : me.d == 1 ? [7, -7] : [-7, -7]);
export function overlay(t, dt) {
  if (game.win) ox.setTransform(1, 0, 0, 1, -game.win[4], -game.win[5]);
  ox.clearRect(0, 0, W, H);
  tiles(t);
  storm(t, dt);
  const list = game.lights.map(l => ({
    y: l.y,
    f: () => {
      if (l.type == 'swing') {
        if (l.fall) {
          ox.fillStyle = 'rgba(0,0,0,.5)';
          ox.beginPath();
          ox.ellipse(l.px, l.py, 7, 3.5, 0, 0, 7);
          ox.fill();
        }
        (l.big ? chandelier : lantern)(l.px, l.py - l.z, l.k, !l.fall);
      } else if (l.type == 'lantern') lantern(l.x, l.y - l.z, l.k, 0);
      else if (!l.kicked) flame(l, t);
    },
  }));
  emberItems(list, t);
  Enter.tick(dt);
  Alive.step(dt, t);
  Alive.items(list, t);
  fxItems(list, t);
  artItems(list, dt);
  thingItems(list, t);
  if (game.kickO) list.push({ y: 1e4, f: () => drawKick(t) });
  if (game.fight) foeItems(list, t);
  list.push(
    {
      y: me.y,
      f: () => {
        cut(me, me.f, row(me));
      },
    },
    { y: ct.y, f: () => cut(ct, ct.f, 3) },
  );
  if (game.lampK > 0.02 || 1) {
    const h = hand();
    list.push({
      y: me.y + (me.d == 1 || me.d == 5 ? -0.1 : 0.1),
      f: () => {
        const x = (me.x + h[0]) | 0;
        const y = (me.y + h[1]) | 0;
        ox.fillStyle = '#2e1d18';
        ox.fillRect(x - 1, y - 3, 3, 1);
        ox.fillRect(x - 1, y + 2, 3, 1);
        ox.fillStyle = game.lampK > 0.3 ? '#ffb44a' : '#3a3034';
        ox.fillRect(x - 1, y - 2, 3, 4);
        if (game.lampK > 0.3) {
          ox.fillStyle = '#fff6c8';
          ox.fillRect(x, y - 1, 1, 2);
        }
      },
    });
  }
  list.sort((a, b) => a.y - b.y).forEach(o => o.f());
  for (const l of game.lights)
    if (l.type == 'fire' && l.k > 0.5 && Math.random() < dt * (l.g ? 5 : l.sz > 8 ? 16 : 9) * calm)
      game.parts.push({
        x: l.x + (Math.random() - 0.5) * l.sz * 1.3,
        y: l.y - l.z - 4,
        vx: (Math.random() - 0.5) * 7,
        vy: -16 - Math.random() * 22,
        a: 0,
        l: 1 + Math.random() * 1.7,
        g: l.g,
      });
  if (Math.random() < dt * 9 * calm)
    game.parts.push({
      x: Math.random() * game.RW,
      y: WB + Math.random() * (game.RH - WB),
      vx: 2,
      vy: -1.5,
      a: 0,
      l: 5,
      d: 1,
    });
  game.parts = game.parts.filter(p => {
    p.a += dt;
    if (p.a > p.l) return false;
    p.x += (p.vx + Math.sin(t * 3 + p.l * 40) * 5 * (p.r ? 0 : 1)) * dt;
    if (p.gv) p.vy += p.gv * dt;
    p.y += p.vy * dt;
    const k = 1 - p.a / p.l;
    if (p.pal) {
      const n = p.pal.length;
      const c = p.pal[Math.max(1, Math.min(n - 1, (k * n) | 0))];
      const z = k < 0.35 ? 1 : p.z;
      ox.fillStyle = p.pal[Math.max(0, ((k * n) | 0) - 2)];
      ox.fillRect((p.x - p.vx * 0.035) | 0, (p.y - p.vy * 0.035) | 0, 1, 1);
      ox.fillStyle = c;
      ox.fillRect(p.x | 0, p.y | 0, z, z);
      return true;
    }
    if (p.r) {
      ox.strokeStyle = 'rgba(150,220,230,' + 0.35 * k + ')';
      ox.lineWidth = 1;
      ox.beginPath();
      ox.ellipse(p.x, p.y, 3 + p.a * 11, 1.5 + p.a * 5, 0, 0, 7);
      ox.stroke();
      return true;
    }
    if (p.s) {
      const z = (p.z * (1 + p.a * 1.3)) | 0 || 1;
      ox.globalAlpha = 0.34 * k;
      ox.fillStyle = p.s;
      ox.fillRect((p.x - z / 2) | 0, (p.y - z / 2) | 0, z, z);
      ox.globalAlpha = 1;
      return true;
    }
    ox.globalAlpha = p.d ? 0.22 * Math.sin(k * 3.14) : Math.min(1, k * 1.5);
    ox.fillStyle = p.d
      ? '#a8a4a0'
      : p.g
        ? k > 0.5
          ? '#a8ffe6'
          : '#2cb8b0'
        : k > 0.6
          ? '#ffe08a'
          : k > 0.3
            ? '#ff8a2a'
            : '#c23a1a';
    ox.fillRect(p.x | 0, p.y | 0, 1, 1);
    ox.globalAlpha = 1;
    return true;
  });
  gl.bindTexture(gl.TEXTURE_2D, T.uOv);
  if (game.win) gl.texSubImage2D(gl.TEXTURE_2D, 0, game.win[4], game.win[5], gl.RGBA, gl.UNSIGNED_BYTE, oc);
  else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, oc);
}
