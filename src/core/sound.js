// Every noise is made here from tones and hiss, no files

import { game } from './game.js';
import { cv } from './gpu.js';
import { raining } from './state.js';
import { clamp, rnd } from './util.js';
import { who } from '../fight/units.js';
import { Title } from '../ui/menu.js';
import { burn } from '../world/stuff.js';

// Sound: every noise is made here from tones and hiss, no files
export let AC = null;
let bus = null;
let noise = null;
let ambs = null;
const lastS = {};
// Rain to choose between by ear. bed: the steady wash. n: drops a second. near: how loud the close ones are. open/shut: brightness outside and indoors.
export const RAIN = [
  { n: 'storybook', bed: 1, air: 0.05, n1: 0, near: 0, open: 2600, shut: 1900, v: 0.15, notes: 1.5 },
  { n: 'retro', bed: 0.5, air: 0.7, n1: 0, near: 0, hold: 7, open: 5200, shut: 3400, v: 0.17 },
  { n: 'hush', bed: 1, air: 0.1, n1: 0, near: 0, open: 3400, shut: 2400, v: 0.17 },
  { n: 'real', bed: 1, air: 0.25, n1: 900, near: 0.5, open: 8500, shut: 5200, v: 0.42 },
  { n: 'off' },
];
function rainBuf(k) {
  const R0 = AC.sampleRate;
  const n = (R0 * 5) | 0;
  const x = R0 >> 1;
  const b = AC.createBuffer(1, n, R0);
  const d = b.getChannelData(0);
  const w = new Float32Array(n + x);
  let a = 0;
  let c = 0;
  let e = 0;
  // pink noise: the natural balance of low and high that rain, wind and leaves share
  for (let i = 0; i < n + x; i++) {
    const q = Math.random() * 2 - 1;
    a = 0.99765 * a + q * 0.099;
    c = 0.963 * c + q * 0.2965;
    e = 0.57 * e + q * 1.0527;
    w[i] = (a + c + e + q * 0.1848) * 0.05 * k.bed + q * 0.05 * k.air;
  }
  for (let i = 0; i < n; i++) d[i] = i < x ? w[i] * Math.sqrt(i / x) + w[n + i] * Math.sqrt(1 - i / x) : w[i];
  // each drop is a tiny burst of noise with no pitch: mostly faint, a few close by
  for (let j = 0; j < (n / R0) * k.n1; j++) {
    const at = (Math.random() * n) | 0;
    const v = k.near * Math.min(0.5, 0.02 / Math.sqrt(Math.random() + 0.002));
    const T = R0 * (0.0004 + 0.0022 * Math.random() ** 2);
    const m = (T * 5) | 0;
    const br = 0.25 + 0.7 * Math.random();
    let l = 0;
    for (let q = 0; q < m; q++) {
      l += br * (Math.random() * 2 - 1 - l);
      d[(at + q) % n] += v * l * Math.exp(-q / T);
    }
  }
  if (k.hold) {
    let v = 0;
    let m = 1e-6;
    for (let i = 0; i < n; i++) m = Math.max(m, Math.abs(d[i]));
    for (let i = 0; i < n; i++) {
      if (i % k.hold == 0) v = (Math.round((d[i] / m) * 12) / 12) * m;
      d[i] = v;
    }
  }
  let z = 0;
  for (let i = 0; i < n; i++) z += d[i] * d[i];
  z = 0.1 / Math.sqrt(z / n);
  for (let i = 0; i < n; i++) d[i] *= z;
  return b;
}
export function setRain() {
  if (!AC) return;
  for (const q of ambs.rain) q.s.stop();
  const k = RAIN[game.rainK];
  ambs.rain = k.v
    ? [-0.85, 0.85].map(ch => {
        const s = AC.createBufferSource();
        const l = AC.createBiquadFilter();
        const h = AC.createBiquadFilter();
        const g = AC.createGain();
        s.buffer = rainBuf(k);
        s.loop = true;
        l.type = 'lowpass';
        l.Q.value = 0.1;
        l.frequency.value = k.shut;
        h.type = 'highpass';
        h.Q.value = 0.1;
        h.frequency.value = 380;
        g.gain.value = 0;
        s.connect(l);
        l.connect(h);
        h.connect(g);
        let o = g;
        if (AC.createStereoPanner) {
          o = AC.createStereoPanner();
          o.pan.value = ch;
          g.connect(o);
        }
        o.connect(bus);
        s.start();
        return { s, b: l, g: g.gain };
      })
    : [];
}
export function audio() {
  if (!game.snd) return;
  if (!AC) {
    const K = window.AudioContext || window.webkitAudioContext;
    if (!K) return;
    AC = new K();
    const c = AC.createDynamicsCompressor();
    c.threshold.value = -16;
    c.ratio.value = 5;
    bus = AC.createGain();
    bus.gain.value = 0.55;
    bus.connect(c);
    c.connect(AC.destination);
    noise = AC.createBuffer(1, AC.sampleRate * 2, AC.sampleRate);
    const d = noise.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const loop = (type, f, q) => {
      const s = AC.createBufferSource();
      const b = AC.createBiquadFilter();
      const g = AC.createGain();
      s.buffer = noise;
      s.loop = true;
      b.type = type;
      b.frequency.value = f;
      b.Q.value = q;
      g.gain.value = 0;
      s.connect(b);
      b.connect(g);
      g.connect(bus);
      s.start(0, Math.random());
      return { b, g: g.gain };
    };
    ambs = { rain: [], wind: loop('bandpass', 260, 1.4), room: loop('lowpass', 150, 0.5) };
    setRain();
  }
  if (AC.state != 'running') AC.resume().catch(() => {});
}
for (const e of ['pointerdown', 'pointerup', 'keydown']) addEventListener(e, audio, true);
document.addEventListener('visibilitychange', () => {
  if (AC) document.hidden ? AC.suspend() : game.snd && AC.resume();
});
function voice(src, d, v, wait, x, hit = 0.004) {
  const t = AC.currentTime + wait;
  const g = AC.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(v, t + hit);
  g.gain.exponentialRampToValueAtTime(0.0001, t + d);
  src.connect(g);
  let o = g;
  if (AC.createStereoPanner && game.cam && x != null) {
    o = AC.createStereoPanner();
    o.pan.value = clamp((((x - game.cam[0]) * game.scale) / cv.width) * 2 - 1, -1, 1) * 0.6;
    g.connect(o);
  }
  o.connect(bus);
  return t;
}
export const tone = (a, b, d, v, x, wait = 0, type = 'sine', hit) => {
  const o = AC.createOscillator();
  o.type = type;
  const t = voice(o, d, v, wait, x, hit);
  o.frequency.setValueAtTime(a, t);
  o.frequency.exponentialRampToValueAtTime(Math.max(20, b), t + d);
  o.start(t);
  o.stop(t + d + 0.05);
};
export const hiss = (a, b, d, v, x, wait = 0, type = 'bandpass', q = 1, hit) => {
  const s = AC.createBufferSource();
  const f = AC.createBiquadFilter();
  s.buffer = noise;
  s.loop = true;
  f.type = type;
  f.Q.value = q;
  s.connect(f);
  const t = voice(f, d, v, wait, x, hit);
  f.frequency.setValueAtTime(a, t);
  f.frequency.exponentialRampToValueAtTime(Math.max(30, b), t + d);
  s.start(t, Math.random());
  s.stop(t + d + 0.05);
};
const SFX = {
  step: x => hiss(700, 300, 0.06, 0.09, x, 0, 'lowpass'),
  hit: x => {
    tone(170, 55, 0.14, 0.5, x, 0, 'triangle');
    hiss(1800, 500, 0.08, 0.35, x);
  },
  big: x => {
    tone(120, 30, 0.55, 0.9, x);
    tone(240, 50, 0.2, 0.4, x, 0, 'triangle');
    hiss(2600, 200, 0.4, 0.5, x, 0, 'lowpass');
  },
  ouch: x => {
    tone(130, 48, 0.2, 0.6, x, 0, 'triangle');
    hiss(900, 200, 0.16, 0.3, x, 0, 'lowpass');
  },
  fire: x => {
    hiss(300, 1800, 0.35, 0.4, x, 0, 'bandpass', 0.7, 0.12);
    tone(90, 40, 0.5, 0.6, x, 0.22);
    hiss(1500, 150, 0.7, 0.5, x, 0.22, 'lowpass');
  },
  water: x => {
    hiss(500, 2600, 0.45, 0.4, x, 0, 'bandpass', 0.8, 0.08);
    hiss(1400, 400, 0.5, 0.25, x, 0.2);
  },
  light: x => [880, 1320, 1760, 2640].forEach((f, i) => tone(f, f, 0.7, 0.12, x, i * 0.03)),
  dark: x => {
    tone(220, 45, 0.7, 0.35, x, 0, 'sine', 0.2);
    hiss(900, 120, 0.7, 0.25, x, 0, 'lowpass', 1, 0.2);
  },
  frost: x =>
    [2100, 2800, 3500, 4400].forEach((f, i) => tone(f, f * 0.97, 0.4, 0.08, x, i * 0.045, 'triangle')),
  shatter: x => {
    hiss(5200, 2600, 0.3, 0.4, x, 0, 'highpass');
    [3100, 4100, 5300, 2500].forEach((f, i) => tone(f, f * 0.8, 0.22, 0.12, x, i * 0.03, 'triangle'));
  },
  shock: x => {
    for (let i = 0; i < 4; i++) hiss(3800, 1200, 0.07, 0.4, x, i * 0.055, 'bandpass', 2);
    tone(110, 60, 0.35, 0.25, x, 0, 'sawtooth');
  },
  tide: x => {
    hiss(180, 900, 0.9, 0.7, x, 0, 'lowpass', 1, 0.35);
    hiss(800, 3000, 0.6, 0.2, x, 0.3);
  },
  wall: x => {
    for (let i = 0; i < 5; i++) hiss(2600 + i * 300, 1400, 0.09, 0.3, x, i * 0.05, 'bandpass', 3);
    tone(80, 60, 0.4, 0.4, x);
  },
  raise: x => {
    tone(55, 82, 1.1, 0.4, x, 0, 'sawtooth', 0.4);
    [330, 311, 233].forEach((f, i) => tone(f, f * 0.98, 0.8, 0.1, x, 0.2 + i * 0.14));
    for (let i = 0; i < 6; i++) hiss(2400, 1500, 0.03, 0.3, x, 0.3 + i * 0.07, 'bandpass', 4);
  },
  bones: x => {
    for (let i = 0; i < 4; i++) hiss(1900 + i * 250, 1200, 0.04, 0.3, x, i * 0.05, 'bandpass', 4);
  },
  chain: x => {
    for (let i = 0; i < 7; i++) tone(2300 + ((i * 733) % 1500), 1700, 0.05, 0.09, x, i * 0.03, 'square');
  },
  whoosh: x => hiss(300, 1500, 0.25, 0.3, x, 0, 'bandpass', 1, 0.1),
  glass: x => {
    hiss(4200, 2500, 0.18, 0.4, x, 0, 'highpass');
    tone(2700, 2200, 0.15, 0.12, x, 0.01, 'triangle');
  },
  clang: x => {
    [310, 467, 701].forEach(f => tone(f, f * 0.97, 0.5, 0.14, x, 0, 'triangle'));
    hiss(1200, 300, 0.4, 0.3, x, 0.1, 'lowpass');
  },
  boom: x => {
    tone(95, 24, 1, 1, x);
    hiss(2200, 90, 1.1, 0.9, x, 0, 'lowpass');
  },
  bell: x =>
    [196, 392, 523, 784, 1175].forEach((f, i) => tone(f, f * 0.995, 3.2 - i * 0.45, 0.3 / (i + 1), x)),
  thunder: x => {
    hiss(5000, 400, 0.18, 0.8, x, 0, 'highpass');
    hiss(700, 50, 2.2, 1, x, 0.05, 'lowpass');
    tone(60, 25, 1.6, 0.7, x, 0.05);
  },
  gust: () => hiss(250, 900, 1.3, 0.5, null, 0, 'bandpass', 1.2, 0.5),
  fall: x => {
    tone(900, 90, 1, 0.16, x);
    hiss(500, 150, 1, 0.2, x);
  },
  hex: x => {
    tone(500, 190, 0.4, 0.2, x, 0, 'square', 0.05);
    tone(507, 186, 0.4, 0.2, x, 0, 'square', 0.05);
  },
  summon: x => {
    tone(70, 140, 0.7, 0.35, x, 0, 'sawtooth', 0.3);
    tone(620, 900, 0.18, 0.12, x, 0.45, 'square');
    tone(700, 1000, 0.18, 0.12, x, 0.55, 'square');
  },
  imp: x => tone(760, 1150, 0.09, 0.12, x, 0, 'square'),
  grab: x => {
    hiss(900, 300, 0.15, 0.4, x);
    tone(150, 90, 0.15, 0.3, x, 0, 'triangle');
  },
  win: () =>
    [392, 494, 587, 784].forEach((f, i) => {
      tone(f, f, 0.9, 0.2, null, 0.25 + i * 0.13, 'triangle');
      tone(f / 2, f / 2, 0.9, 0.14, null, 0.25 + i * 0.13);
    }),
  lose: () =>
    [294, 277, 220, 147].forEach((f, i) => tone(f, f * 0.98, 1, 0.22, null, 0.25 + i * 0.24, 'triangle')),
  turn: () => {
    tone(520, 520, 0.12, 0.07, null);
    tone(780, 780, 0.16, 0.07, null, 0.07);
  },
};
export function sfx(n, x) {
  if (!AC || !game.snd || AC.state != 'running') return;
  const t = AC.currentTime;
  if (t - (lastS[n] || -1) < 0.05) return;
  lastS[n] = t;
  SFX[n](x);
}
export function ambience(dt, t) {
  if (!AC || AC.state != 'running') return;
  const c = AC.currentTime;
  const u = who();
  const wild = !!game.room.out;
  const o = wild && game.room.out(u.x, u.y);
  ambs.rain.forEach((n, i) => {
    const k = RAIN[game.rainK];
    n.g.setTargetAtTime(
      Title.on
        ? k.v * Title.rain * 0.9
        : raining()
          ? k.v * (o ? 1 : 0.5) * (1 + 0.12 * Math.sin(t * (0.23 + i * 0.11) + i * 2))
          : 0,
      c,
      0.5,
    );
    n.b.frequency.setTargetAtTime(o || Title.on ? k.open : k.shut, c, 0.5);
  });
  if (
    (Title.on ? Title.rain > 0.3 : raining()) &&
    RAIN[game.rainK].notes &&
    Math.random() < dt * RAIN[game.rainK].notes * (o ? 1.5 : 0.7)
  ) {
    const f = [1047, 1175, 1397, 1568, 1760, 2093, 2349][(Math.random() * 7) | 0];
    tone(f, f, 0.5, rnd(0.006, 0.016), rnd(game.cam ? game.cam[0] : 0, game.RW), 0, 'triangle', 0.003);
    tone(f * 2, f * 2, 0.16, 0.004, null, 0, 'sine', 0.002);
  }
  ambs.wind.g.setTargetAtTime(
    Title.on
      ? 0.035 + Title.gust * 0.11 * (1 + 0.5 * Math.sin(t * 0.7))
      : wild
        ? (game.wxKind == 'wind' ? 2 : 1) *
          (0.05 + 0.05 * Math.sin(t * 0.7) * Math.sin(t * 0.31)) *
          (o ? 1.3 : 0.7)
        : 0,
    c,
    0.5,
  );
  ambs.wind.b.frequency.setTargetAtTime(240 + 130 * Math.sin(t * 0.5), c, 0.5);
  ambs.room.g.setTargetAtTime(wild ? 0.03 : 0.09, c, 0.5);
  let n = 0;
  for (const l of game.lights)
    if (l.on && l.type == 'fire') n += 1 / (1 + Math.hypot(l.x - u.x, l.y - u.y) / 60);
  for (let i = 0; i < burn.length; i += 7) if (burn[i] > 0) n += 0.5;
  if (Math.random() < dt * Math.min(wild ? 1.2 : 3.5, n * 1.5))
    hiss(rnd(500, 1500), 350, rnd(0.02, 0.06), rnd(0.015, 0.05) * (wild ? 0.6 : 1), null, 0, 'bandpass', 1.2);
  if (game.ri == 1 && Math.random() < dt * 0.5) tone(rnd(900, 1500), 600, 0.12, 0.06, rnd(0, game.RW));
}
export let beatAt = null;
export const beat = (s, x, y) => {
  if (s >= game.beatT) {
    game.beatT = s;
    beatAt = x == null ? null : [x, y - 9];
  }
};
