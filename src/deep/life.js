// What moves on a big floor when nobody's fighting: water coming down, bats, dust in the light, a flag

import { W } from '../art/paint.js';
import { game } from '../core/game.js';
import { ox } from '../core/loop.js';
import { calm } from '../core/state.js';
import { N, R } from '../core/util.js';
import { mine } from './mine.js';
import { WATER } from './plan.js';
import { gap0 } from '../world/stuff.js';

export const Life = (() => {
  let falls = null;
  let pools = [];
  let at0 = null;
  const dot = (c, x, y, w = 1, h = 1) => {
    ox.fillStyle = c;
    ox.fillRect(x | 0, y | 0, w, h);
  };
  const near = (x, y, m = 40) =>
    x > game.win[0] - m && x < game.win[2] + m && y > game.win[1] - m && y < game.win[3] + m;
  // Find where the split starts, so the water has somewhere to go
  function settle() {
    at0 = mine;
    falls = null;
    pools = [];
    const X = (mine.crack * 16 + 8) | 0;
    for (let y = 80; y < 560 && !falls; y += 2)
      for (let x = X - 60; x < X + 60; x += 2)
        if (gap0(y * W + x) && gap0(y * W + x + 22) && gap0((y + 20) * W + x + 11)) {
          falls = [x + 11, y];
          break;
        }
    for (let i = 0; i < mine.M.length && pools.length < 700; i += 7) if (mine.M[i] == WATER) pools.push(i);
  }
  function water(t) {
    const [x, y] = falls;
    const top = y - 38;
    const n = 128;
    for (let k = -9; k <= 9; k++) {
      const s = R(k, 3) * 40;
      const w = Math.abs(k) / 10;
      for (let z = 0; z < n; z += 3) {
        const q = N(k * 0.5, (z - t * 95 + s) * 0.07, 5);
        const fade = z > 64 ? 1 - (z - 64) / (n - 64) : Math.min(1, (z + 3 - R(k, 4) * 5) / 12);
        if (q < 0.22 + w * 0.32) continue;
        ox.globalAlpha = fade * (0.34 + 0.4 * q);
        dot(
          q > 0.68 ? '#f2fbff' : q > 0.48 ? '#9cd2ea' : '#4e90b4',
          x + k + Math.sin(z * 0.05 + k) * 0.8,
          top + z,
          1,
          3,
        );
      }
    }
    // spray where it goes over
    for (let i = 0; i < 16; i++) {
      const a = (t * (0.7 + R(i, 6) * 0.6) + R(i, 7)) % 1;
      ox.globalAlpha = 0.5 * (1 - a);
      dot('#dff4ff', x + (R(i, 8) - 0.5) * (18 + a * 30), y + 4 - a * 15 + R(i, 9) * 8, 1 + (i & 1), 1);
    }
    ox.globalAlpha = 1;
  }
  function beam(x, y, t) {
    // Steps, like everything else. It lands in a pool of light, and thins out on the way up
    const thin = ox.createLinearGradient(0, y - 210, 0, y + 20);
    for (const [a, b] of [
      [0, 0],
      [0.25, 0.7],
      [0.7, 1],
      [1, 0.55],
    ])
      thin.addColorStop(a, `rgba(168,204,255,${b})`);
    for (let b = 0; b < 4; b++) {
      ox.globalAlpha = 0.03 + 0.009 * Math.sin(t * 0.5 + b);
      ox.fillStyle = thin;
      const u = 1 - b * 0.22;
      ox.beginPath();
      ox.moveTo(x + 34 - 14 * u, y - 210);
      ox.lineTo(x + 34 + 14 * u, y - 210);
      ox.lineTo(x + 56 * u, y + 14);
      ox.ellipse(x, y + 14, 56 * u, 15 * u, 0, 0, Math.PI);
      ox.fill();
    }
    for (let i = 0; i < 46; i++) {
      const k = (R(i, 21) + t * (0.012 + 0.02 * R(i, 22)) * calm) % 1;
      const w = 14 + 40 * k;
      const X = x + 34 * (1 - k) + (R(i, 23) - 0.5) * 2 * w + Math.sin(t * 0.6 + i) * 4;
      ox.globalAlpha = (0.35 + 0.5 * Math.abs(Math.sin(t * 0.8 + i * 1.7))) * Math.min(1, k * 6, (1 - k) * 6);
      dot(i % 5 ? '#cfe2ff' : '#ffffff', X, y - 205 + k * 212, i % 7 ? 1 : 2, 1);
    }
    ox.globalAlpha = 1;
  }
  function bat(i, x, y, t) {
    const a = t * (0.5 + 0.16 * R(i, 31)) * calm + i * 1.9;
    const X = x + Math.cos(a) * (70 + 60 * R(i, 32)) + Math.sin(a * 2.3) * 22;
    const Y = y - 128 + Math.sin(a * 1.4) * 34 - 22 * R(i, 33);
    const up = Math.sin(t * 15 + i * 2) > 0;
    dot('#15101c', X - 1, Y, 3, 3);
    dot('#15101c', X - 1, Y - 1);
    dot('#15101c', X + 1, Y - 1);
    for (const s of [-1, 1]) {
      dot('#2a2036', X + (s > 0 ? 2 : -4), Y + (up ? -2 : 1), 3, 2);
      dot('#2a2036', X + (s > 0 ? 5 : -6), Y + (up ? -4 : 3), 2, 2);
    }
    dot('#ff8a5a', X, Y + 1);
  }
  function flag(x, y, t) {
    const f = -mine.f;
    for (let i = 0; i < 26; i++) {
      const v = Math.sin(t * 4.2 - i * 0.36) * (i * 0.1) * calm;
      const h = Math.max(2, 13 - i * 0.42) | 0;
      const s = Math.cos(t * 4.2 - i * 0.36);
      dot(s > 0.35 ? '#d8463c' : s > -0.4 ? '#a92f32' : '#741f2a', x + f * i, y + v + i * 0.12, 1, h);
      if (i > 3 && i < 11 && h > 7) dot('#f2e2c4', x + f * i, y + v + 4 + (i % 3 ? 0 : 1), 1, i % 2 ? 3 : 4);
    }
  }
  function rings(t) {
    for (let i = 0; i < 26; i++) {
      const T = t * 0.42 + R(i, 41);
      const a = T % 1;
      const c = pools[(R(i, Math.floor(T), 42) * pools.length) | 0];
      if (c == null) continue;
      const x = (c % (W / 8)) * 8 + 4;
      const y = ((c / (W / 8)) | 0) * 8 + 4;
      if (!near(x, y)) continue;
      ox.globalAlpha = a < 0.1 ? 0.7 : 0.34 * (1 - a);
      if (a < 0.22) {
        if (a < 0.1) dot('#ffffff', x, y - (0.1 - a) * 260, 1, 4);
        continue;
      }
      const r = 1 + a * 9;
      for (let k = 0; k < 20; k++) {
        const q = (k / 20) * 6.283;
        const X = (x + Math.cos(q) * r) | 0;
        const Y = (y + Math.sin(q) * r * 0.5) | 0;
        if (game.nrm[(Y * W + X) * 4 + 3] > 190) dot('#bfe8f2', X, Y);
      }
    }
    ox.globalAlpha = 1;
  }
  return {
    items(list, t) {
      if (!mine || !game.win) return;
      if (at0 != mine) settle();
      const [x, y] = mine.shipAt;
      if (pools.length) list.push({ y: -1, f: () => rings(t) });
      if (falls && near(...falls, 130)) list.push({ y: falls[1], f: () => water(t) });
      if (!near(x, y, 260)) return;
      list.push({ y: y + 20, f: () => beam(x, y + 6, t) });
      list.push({ y: y + 4, f: () => flag(x - 146 * mine.f + 144 * -mine.f * 0.05, y - 143, t) });
      if (!game.fight) for (let i = 0; i < 6; i++) list.push({ y: y + 60, f: () => bat(i, x, y, t) });
    },
  };
})();
