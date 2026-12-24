// Everybody who lives down here and isn't trying to kill you. Only for looks: they get out of your way

import { W } from '../art/paint.js';
import { game } from '../core/game.js';
import { ox } from '../core/loop.js';
import { calm, me } from '../core/state.js';
import { N, R } from '../core/util.js';
import { mossAt, mossOf } from './green.js';
import { mine } from './mine.js';
import { FLOOR, WATER } from './plan.js';

// A picture this see-through gets lit by the room, instead of glowing (see gpu.js)
const LIT = 0.953;
const INK = {
  k: [30, 24, 34],
  w: [240, 234, 220],
  W: [196, 188, 186],
  r: [196, 52, 50],
  R: [240, 96, 76],
  b: [52, 82, 140],
  B: [96, 140, 204],
  o: [240, 142, 52],
  O: [255, 190, 96],
  g: [70, 150, 80],
  G: [136, 206, 104],
  n: [112, 74, 48],
  N: [164, 114, 70],
  y: [246, 208, 104],
  p: [236, 156, 164],
  c: [74, 108, 124],
  s: [120, 122, 140],
  S: [184, 188, 204],
  v: [122, 84, 160],
};
const made = new Map();
// Draw a little picture, feet at x, y
function stamp1(rows, x, y, flip = 0, a = LIT, ink = '') {
  const key = rows.join() + flip + ink;
  let c = made.get(key);
  if (!c) {
    c = document.createElement('canvas');
    const w = Math.max(...rows.map(r => r.length));
    c.width = w;
    c.height = rows.length;
    const q = c.getContext('2d');
    rows.forEach((r, j) => {
      for (let i = 0; i < r.length; i++) {
        const v = INK[r[i]];
        if (!v) continue;
        q.fillStyle = ink || `rgb(${v})`;
        q.fillRect(flip ? w - 1 - i : i, j, 1, 1);
      }
    });
    made.set(key, c);
  }
  ox.globalAlpha = a;
  ox.drawImage(c, Math.round(x - c.width / 2), Math.round(y - c.height));
  ox.globalAlpha = 1;
}
const daub = (c, x, y, w = 1, h = 1, a = LIT) => {
  ox.globalAlpha = a;
  ox.fillStyle = c;
  ox.fillRect(Math.round(x), Math.round(y), w, h);
  ox.globalAlpha = 1;
};
const rope = (c, x, y, X, Y, sag, a = LIT) => {
  const n = Math.max(2, Math.abs(X - x) | 0, Math.abs(Y - y) | 0);
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    daub(c, x + (X - x) * t, y + (Y - y) * t + Math.sin(t * Math.PI) * sag, 1, 1, a);
  }
};
const HAT = ['...rrrr...', '..rRRrrr..'];
const BONES1 = ['..wwwwww..', '..wkwwkW..', '..wwwwwW..', '...wkkW...'];
const SHIRT = ['..bBBBBb..', '.wwwwwwWw.', '.wbBBBBbw.', '.wwwwwwWw.', '..bBBBBb..'];
const LEGS = ['..nnNNnn..', '..nn..nn..', '...w..w...', '...w..w...', '..kk..kk..'];
const SAILOR = [...HAT, ...BONES1, ...SHIRT, ...LEGS];
const SAILOR2 = [
  '..kkkkkk..',
  '.kkssSSkk.',
  ...BONES1,
  '..rRRRRr..',
  '.wrRRRRrw.',
  '.wrRyyRrw.',
  '.wrRRRRrw.',
  '..rRRRRr..',
  ...LEGS,
];
const SEATED = [...HAT, ...BONES1, ...SHIRT, '..nnnnNNww', '..nnnnn.kk'];
const PENG = [
  [
    '...kkk...',
    '..kkkkk..',
    '..kwkwk..',
    '..kkook..',
    '.kkwwwkk.',
    'kkwwwwwkk',
    'k.wwwww.k',
    '..wwwww..',
    '..kwwwk..',
    '...o.oo..',
  ],
  [
    '...kkk...',
    '..kkkkk..',
    '..kwkwk..',
    '..kkook..',
    '.kkwwwkk.',
    'kkwwwwwk.',
    'k.wwwwwk.',
    '..wwwww..',
    '..kwwwk..',
    '..oo.o...',
  ],
];
const SLIDE = ['.....kkkk..', '.kkkkkkkkk.', 'okkkkkkkwko', '.wwwwwwwww.'];
const CRAB = [
  ['r.......r', 'rR.k.k.Rr', '.rRRRRRr.', 'r.rRRRr.r', '.r.r.r.r.'],
  ['.r.....r.', 'rR.k.k.Rr', '.rRRRRRr.', '.rrRRRrr.', 'r.r...r.r'],
];
const KOI = [
  ['..oOOo...', 'oOwwOOo.o', '.oOOwwOoo', '..oOOo..o'],
  ['..oOOo..o', 'oOwwOOooo', '.oOOwwO.o', '..oOOo...'],
];
const KOI2 = KOI.map(q => q.map(r => r.replace(/O/g, 'w').replace(/o/g, 'r')));
const FROG = [
  ['..G..G..', '.GkGGkG.', 'GGGGGGGG', 'gGGGGGGg', 'g.g..g.g'],
  ['..G..G..', '.GkGGkG.', 'gGGGGGGg', '.gg..gg.', 'gg....gg'],
];
const MOUSE = [
  ['.......p.', '..ssss.sp', '.sssssskk', 'p.s..s...'],
  ['.......p.', '..ssss.sp', '.sssssskk', 'p..ss....'],
];
const BOOK = [
  ['r.......r', 'wr.....rw', '.wwr.rww.', '...wrw...'],
  ['.........', 'rrr...rrr', 'wwwwrwwww', '....r....'],
  ['...wrw...', '.wwr.rww.', 'wr.....rw', 'r.......r'],
];
const DOVE = [
  ['....ww.', '...wwkO', 'WWwwww.', '.WWww..', '...o...'],
  ['.W......', '.WW.ww..', '..WwwwkO', '...www..'],
  ['....ww..', '..wwwwkO', '.WWww...', 'WW......'],
];
const OWL = [
  [
    '.n.....n.',
    '.nNNNNNn.',
    'nNyyNyyNn',
    'nNykNykNn',
    'nNNNoNNNn',
    'nNwNwNwNn',
    '.nNwNwNn.',
    '.nNNNNNn.',
    '..o...o..',
  ],
  [
    '.n.....n.',
    '.nNNNNNn.',
    'nNNNNNNNn',
    'nNnnNnnNn',
    'nNNNoNNNn',
    'nNwNwNwNn',
    '.nNwNwNn.',
    '.nNNNNNn.',
    '..o...o..',
  ],
];
const CATNAP = [
  '.o..o........',
  '.oooo.oooo...',
  '.okkooOOOOoo.',
  '.oppoOOoooOoo',
  '..ooooooooooo',
  '.wwoooooooo..',
];
const HOOD = [
  '...SSSS...',
  '..SwwwwS..',
  '..SwkwkS..',
  '..SwwwwS..',
  '.SSSwwSSS.',
  'SSwSSSSwSS',
  'S.SSSSSS.S',
  '..SSSSSS..',
  '..SSSSSS..',
  '...SSSSS..',
  '...SSSS...',
  '....SSS...',
  '.....S....',
];
export const Critters = (() => {
  let L = [];
  let tufts = [];
  let made4 = null;
  let last = 0;
  const cellIs = (x, y, v) => mine.M[(y >> 3) * (W / 8) + (x >> 3)] == v;
  const dry = (x, y) => cellIs(x, y, FLOOR) && game.occ[(y | 0) * W + (x | 0)] < 2;
  const wet = (x, y) => cellIs(x, y, WATER) && game.occ[(y | 0) * W + (x | 0)] < 2;
  const near = (x, y, m = 30) =>
    x > game.win[0] - m && x < game.win[2] + m && y > game.win[1] - m && y < game.win[3] + m;
  // Something that potters about on the ground, and bolts if you come close
  const roamer = (x, y, rows, ok, v, o = {}) => ({
    x,
    y,
    a: R(x, y) * 6,
    s: R(y, x) * 9,
    step(dt, t) {
      const d = Math.hypot(me.x - this.x, me.y - this.y);
      const run = d < (o.shy || 34);
      if (run) this.a = Math.atan2(this.y - me.y, this.x - me.x);
      else if (Math.random() < dt * 0.7) this.a += (Math.random() - 0.5) * 3;
      const go = run ? v * 3.2 : Math.sin(t * 0.7 + this.s) > (o.lazy ?? 0) ? v : 0;
      const X = this.x + Math.cos(this.a) * go * dt;
      const Y = this.y + Math.sin(this.a) * go * dt * 0.7;
      if (ok(X, Y) && ok(X + Math.cos(this.a) * 7, Y + Math.sin(this.a) * 5)) {
        this.x = X;
        this.y = Y;
      } else this.a += 1.7;
      this.go = go;
    },
    draw(t) {
      const f = this.go ? ((t * (this.go > v ? 14 : 6) + this.s) | 0) % 2 : 0;
      stamp1(rows[f], this.x, this.y + 1, o.both ? 0 : Math.cos(this.a) < 0 ? 1 : 0, o.a || LIT);
    },
  });
  const penguin = (x, y) => ({
    ...roamer(x, y, PENG, (a, b) => dry(a, b) || wet(a, b), 9),
    slip: 0,
    draw(t) {
      if (this.slip > 0 || (this.go && wet(this.x, this.y))) {
        stamp1(SLIDE, this.x, this.y, Math.cos(this.a) < 0 ? 1 : 0);
        for (let i = 1; i < 4; i++)
          daub('#dff6ff', this.x - Math.cos(this.a) * (5 + i * 3), this.y - 1 + (i % 2), 2, 1, 0.5 / i);
        return;
      }
      const w = this.go ? Math.sin(t * 9 + this.s) : 0;
      stamp1(PENG[w > 0 ? 1 : 0], this.x + w, this.y + 1, Math.cos(this.a) < 0 ? 1 : 0);
    },
  });
  const fixed = (x, y, draw) => ({ x, y, draw });
  // Things, not creatures: they stay put when a fight starts. Everyone else ducks
  const thing = (x, y, draw) => ({ x, y, draw, thing: 1 });
  let hush = 0;
  const note = (x, y, t, s) => {
    const a = (t * 0.45 + s) % 1;
    const X = x + Math.sin(a * 7 + s * 9) * 5 + a * 8;
    const Y = y - a * 24;
    const c = ['#ffd66e', '#8fe0ff', '#ff9ab0'][((s * 7) % 3) | 0];
    daub(c, X, Y, 2, 2, 1 - a);
    daub(c, X + 1, Y - 5, 1, 5, 1 - a);
    daub(c, X + 2, Y - 5, 2, 1, 1 - a);
  };
  // The hands got up. They've been keeping the ship tidy ever since
  function ship([cx, cy], f) {
    const X = a => cx + a * f;
    const ME = f < 0 ? 1 : 0;
    // swabbing the deck, back and forth
    L.push(
      fixed(X(96), cy - 40, t => {
        const w = Math.sin(t * 0.35);
        const x = X(100 + w * 26);
        const y = cy - 38;
        const s = Math.sin(t * 5) * 4;
        stamp1(SAILOR, x, y + (Math.sin(t * 5) > 0 ? 0 : 1), Math.cos(t * 0.35) * f < 0 ? 1 : 0);
        rope('#c89a5a', x + 3, y - 8, x + 9 + s, y + 2, 0);
        for (let i = -2; i < 3; i++)
          daub(i % 2 ? '#e8e2d0' : '#b8b2a4', x + 9 + s + i, y + 2, 1, 2 + (i & 1));
      }),
      // squeezebox by the mast
      fixed(X(-60), cy - 42, t => {
        const x = X(-52);
        const y = cy - 38;
        const q = (Math.sin(t * 3.2) + 1) * 3;
        const b = Math.sin(t * 6.4) > 0 ? 1 : 0;
        stamp1(SAILOR2, x, y - b, ME);
        for (let i = 0; i < 6 + q; i++)
          daub(i % 2 ? '#7a2630' : '#d8584a', x - (6 + q) / 2 + i, y - 9 - b, 1, 5);
        daub('#f0d080', x - (6 + q) / 2 - 1, y - 10 - b, 2, 7);
        daub('#f0d080', x + (6 + q) / 2, y - 10 - b, 2, 7);
        for (const s of [0, 0.36, 0.7]) note(x + 6, y - 18, t, s);
      }),
      // one dancing to it
      fixed(X(-86), cy - 42, t => {
        const j = Math.abs(Math.sin(t * 3.2));
        stamp1(SAILOR, X(-84) + Math.sin(t * 3.2) * 4, cy - 34 - j * 5, Math.sin(t * 1.6) > 0 ? 1 : 0);
      }),
      // fishing off the side. There's a bite now and then
      fixed(X(60), cy + 24, t => {
        const x = X(66);
        const y = cy - 12;
        stamp1(SEATED, x, y, ME);
        const pull = Math.max(0, Math.sin(t * 0.7) - 0.82) * 40;
        const rx = x + 20 * f;
        const ry = y - 17 + pull * 0.4;
        rope('#c89a5a', x + 4 * f, y - 7, rx, ry, -2);
        rope('#e8f4ff', rx, ry, rx + 2 * f, y + 46 - pull * 3, 0, 0.6);
        stamp1(pull > 1 ? KOI[((t * 12) % 2) | 0] : ['.s.', 's..', '.s.'], rx + 2 * f, y + 50 - pull * 3);
      }),
      // up top, on watch, looking the wrong way
      fixed(X(100), cy - 100, t => {
        const x = X(108);
        const y = cy - 118;
        const look1 = Math.sin(t * 0.3) > 0 ? 1 : -1;
        for (let i = -8; i < 9; i++) daub(i % 3 ? '#8a5a38' : '#c08a56', x + i, y - 5, 1, 7);
        stamp1(SAILOR.slice(0, 11), x, y - 4, look1 < 0 ? 1 : 0);
        daub('#e0b050', x + (look1 > 0 ? 4 : -11), y - 12, 7, 2);
        daub('#8a5a38', x - 8, y - 5, 17, 1);
      }),
    );
    // washing on the line between the masts
    L.push(
      thing(cx, cy + 1, t => {
        const a = [X(72), cy - 62];
        const b = [X(134), cy - 52];
        rope('#d8c8a0', ...a, ...b, 7);
        [
          ['#e8dcc0', 9, 10],
          ['#c84a46', 7, 8],
          ['#5a82c0', 10, 11],
          ['#e8dcc0', 6, 13],
          ['#d8a04a', 8, 8],
        ].forEach(([c, w, h], i) => {
          const u = 0.12 + i * 0.18;
          const x = a[0] + (b[0] - a[0]) * u;
          const y = a[1] + (b[1] - a[1]) * u + Math.sin(u * Math.PI) * 7;
          for (let k = 0; k < h; k++) {
            const s = Math.sin(t * 2.2 + i + k * 0.35) * k * 0.16 * calm;
            daub(c, x - w / 2 + s, y + k, w, 1);
            daub('#00000055', x - w / 2 + s + 1 + ((k + i) % 3), y + k, 1, 1, 0.25);
          }
          daub('#fff', x - w / 2 + 1, y - 1, 1, 2);
          daub('#fff', x + w / 2 - 2, y - 1, 1, 2);
        });
      }),
    );
    for (let i = 0; i < 5; i++) {
      const a = [-128, -140, 20, 150, 120][i];
      L.push(bird(X(a), cy - [78, 78, 60, 52, 50][i], i));
    }
  }
  const bird = (x, y, i) => ({
    x,
    y: y + 90,
    fly: 0,
    step(dt, t) {
      if (this.fly <= 0 && (Math.hypot(me.x - x, me.y - y - 60) < 60 || Math.random() < dt * 0.025))
        this.fly = 5;
      if (this.fly > 0) this.fly -= dt;
      this.t = t;
    },
    draw(t) {
      if (this.fly <= 0) {
        const n = Math.sin(t * 2 + i * 2) > 0.86 ? 1 : 0;
        stamp1(DOVE[0], x, y + n, i % 2);
        return;
      }
      const a = (5 - this.fly) / 5;
      const g = a * 6.283;
      stamp1(
        DOVE[1 + (((t * 12 + i) | 0) % 2)],
        x + Math.sin(g) * 80,
        y - Math.sin(a * Math.PI) * 56,
        Math.cos(g) < 0 ? 1 : 0,
      );
    },
  });
  function library(p) {
    const cx = p.x * 16 + 8;
    const by = Math.round((p.y - p.q) * 16) + 8;
    // books that never quite settled
    for (let i = 0; i < 6; i++)
      L.push(
        fixed(cx + (i - 3) * 40, by + 60, t => {
          const a = t * (0.3 + 0.1 * R(i, 1)) * calm + i * 2;
          const x = cx + Math.cos(a) * (70 + 60 * R(i, 2)) + Math.sin(a * 2.7) * 16;
          const y = by + 34 + Math.sin(a * 1.7) * 22 + 30 * R(i, 3);
          const f = [0, 1, 2, 1][((t * 7 + i * 1.3) | 0) % 4];
          const c = [null, 'g', 'b', 'v', 'o', 'c'][i];
          stamp1(c ? BOOK[f].map(r => r.replace(/r/g, c)) : BOOK[f], x, y);
          daub('#000', x - 3, y + 44, 7, 2, 0.22);
        }),
      );
    // whoever's library it was, still putting things back
    L.push(
      fixed(cx, by + 6, t => {
        const a = t * 0.16 * calm;
        const x = cx + Math.sin(a) * 128;
        const y = by + 18 + Math.sin(t * 1.3) * 3;
        const l = Math.cos(a) < 0 ? 1 : 0;
        stamp1(HOOD, x, y, l, 0.42);
        daub('#fff3c0', x + (l ? -7 : 6), y - 9, 1, 2, 1);
        daub('#ffb04a', x + (l ? -7 : 6), y - 11 + (Math.sin(t * 17) > 0 ? 0 : 1), 1, 2, 1);
        daub('#f0e8d8', x + (l ? -7 : 6), y - 7, 1, 3, 0.8);
      }),
      // asleep by the fire
      fixed(cx - 44, by + 32, t => {
        stamp1(CATNAP, cx - 46, by + 32);
        const b = Math.sin(t * 1.6) > 0 ? 1 : 0;
        daub('#f0a050', cx - 45, by + 27 - b, 7, 1);
        const q = Math.sin(t * 2.1);
        daub('#e0843a', cx - 40 + (q > 0 ? 1 : 0), by + 32, 5, 1);
        const z = (t * 0.4) % 1;
        daub('#fff', cx - 50 - z * 6, by + 20 - z * 16, 3, 1, 1 - z);
        daub('#fff', cx - 49 - z * 6, by + 21 - z * 16, 1, 1, 1 - z);
        daub('#fff', cx - 50 - z * 6, by + 22 - z * 16, 3, 1, 1 - z);
      }),
      // the kettle
      thing(cx + 16, by + 2, t => {
        stamp1(['..kkk..', '.k...k.', '..sSs..', '.sSSSss', 'sSSSSs.', 'ssssss.'], cx + 14, by - 2);
        for (let i = 0; i < 5; i++) {
          const a = (t * 0.5 + i / 5) % 1;
          daub(
            '#e8f0f4',
            cx + 19 + Math.sin(a * 6 + i) * 3 + a * 4,
            by - 6 - a * 24,
            1 + ((a * 3) | 0),
            1 + ((a * 2) | 0),
            0.4 * (1 - a),
          );
        }
      }),
      fixed(cx + 106, by - 1, t => stamp1(OWL[(t * 0.9) % 4 < 0.16 ? 1 : 0], cx + 100, by - 50 + 8)),
    );
    for (let i = 0; i < 3; i++)
      L.push(roamer(cx - 110 + i * 100, by + 110, MOUSE, dry, 16, { shy: 50, lazy: 0.3 }));
  }
  function church(p) {
    const cx = p.x * 16 + 8;
    const cy = p.y * 16;
    for (let i = 0; i < 12; i++) {
      const s = i % 2 ? 1 : -1;
      const x = cx + s * (76 + 80 * R(i, 5));
      const y = cy - 30 + 100 * R(i, 6);
      if (wet(x, y)) L.push(roamer(x, y, i % 3 ? KOI : KOI2, wet, 12, { lazy: -0.6, a: 0.9 }));
    }
    for (let i = 0; i < 26; i++) {
      const x = (cx + (R(i, 7) - 0.5) * 330) | 0;
      const y = (cy - 50 + R(i, 8) * 130) | 0;
      if (!wet(x, y) || !wet(x + 6, y) || !wet(x - 6, y)) continue;
      const fl = R(i, 9);
      L.push(
        thing(x, y, t => {
          const b = Math.sin(t * 0.8 + i) > 0 ? 0 : 1;
          stamp1(
            i % 2 ? ['..GGGg..', '.GGgGGg.', 'gGGg....', '.gGGGGg.'] : ['.GGGg.', 'GGg...', '.gGGg.'],
            x,
            y + b,
          );
          if (fl > 0.55) stamp1(['.p.p.', 'pwywp', '.ppp.'], x, y + b - 2);
        }),
      );
      if (fl < 0.2)
        L.push({
          ...roamer(x, y, FROG, (a, b) => Math.hypot(a - x, b - y) < 3, 0),
          draw(t) {
            const j = Math.max(0, Math.sin(t * 0.9 + i) - 0.9) * 90;
            stamp1(FROG[j > 1 ? 1 : 0], x, y - 1 - j);
          },
        });
    }
    // A few of them still come on Sundays
    for (const [a, b, n] of [
      [-92, 48, 3],
      [74, 102, 2],
      [-92, 102, 2],
    ])
      for (let i = 0; i < n; i++)
        L.push(
          fixed(cx + a + i * 11, (p.y - p.q) * 16 + b, t => {
            const x = cx + a + i * 11;
            const y = (p.y - p.q) * 16 + b + 6 + Math.sin(t * 1.1 + i + a) * 1.5;
            stamp1(HOOD.slice(0, 9), x, y, 0, 0.34);
            const open1 = Math.sin(t * 3 + i * 2 + a) > 0;
            daub('#20304a', x - 0.5, y - 5, 2, open1 ? 2 : 1, 0.5);
            if (i == 1) note(x + 4, y - 10, t * 0.6, 0.3 + a * 0.01);
          }),
        );
    for (let i = 0; i < 3; i++) L.push(bird(cx + [-68, 64, 122][i], (p.y - p.q) * 16 - 4, i));
  }
  function wild(P, f) {
    for (let i = 0; i < 5; i++) {
      const c = [P.cave.x * 16 + (70 + (i - 2) * 26) * f, P.cave.y * 16 + 10 + i * 12];
      if (dry(...c) || wet(...c)) L.push(penguin(...c));
    }
    let n = 0;
    for (let i = 0; i < 400 && n < 22; i++) {
      const x = R(i, 11, mine.seed) * W;
      const y = 80 + R(i, 12, mine.seed) * 840;
      if (!dry(x, y) || !dry(x + 8, y) || !dry(x - 8, y)) continue;
      const k = mine.near(x, y).k;
      if (k == 'ship') L.push(roamer(x, y, CRAB, dry, 13, { shy: 44, both: 1 }));
      else if (k == 'camp' || k == 'start') L.push(roamer(x, y, MOUSE, dry, 20, { shy: 54, lazy: 0.3 }));
      else if (k == 'cave' || k == 'nook') L.push(roamer(x, y, FROG, dry, 10, { lazy: 0.6 }));
      else continue;
      n++;
    }
    // Fireflies over anything green, butterflies by the door
    for (let i = 0; i < 90; i++) {
      const x = R(i, 13, mine.seed) * W;
      const y = 80 + R(i, 14, mine.seed) * 840;
      if (!dry(x, y)) continue;
      const k = mine.near(x, y).k;
      if (k == 'books') continue;
      const day = k == 'door';
      const c = day ? ['#ffd070', '#ff9ac0', '#a0e0ff'][i % 3] : k == 'cave' ? '#8ff6ff' : '#e8ff8a';
      L.push(
        fixed(x, y, t => {
          const X = x + Math.sin(t * 0.7 + i) * 16 + Math.sin(t * 1.9 + i * 3) * 5;
          const Y = y - 14 + Math.sin(t * 0.9 + i * 2) * 8;
          if (day) {
            const w = Math.sin(t * 14 + i) > 0 ? 2 : 1;
            daub(c, X - w, Y, w, 2);
            daub(c, X + 1, Y, w, 2);
            daub('#302430', X, Y, 1, 2);
            return;
          }
          const b = Math.max(0, Math.sin(t * 1.7 + i * 2.3));
          if (b > 0.05) {
            daub(c, X - 1, Y, 3, 1, b * 0.3);
            daub(c, X, Y - 1, 1, 3, b * 0.3);
            daub(c, X, Y, 1, 1, b);
          }
        }),
      );
    }
    // Spiders on threads
    for (let i = 0; i < 40; i++) {
      const x = (R(i, 15, mine.seed) * W) | 0;
      const y = (130 + R(i, 16, mine.seed) * 700) | 0;
      if (!dry(x, y) || mine.M[((y >> 3) - 1) * (W / 8) + (x >> 3)] || i > 24) continue;
      L.push(
        fixed(x, y, t => {
          const z = 26 + Math.sin(t * 0.5 + i) * 13;
          daub('#d8e0f0', x, y - 58, 1, 58 - z, 0.3);
          stamp1(['k.k.k', '.kkk.', 'k.k.k'], x, y - z + 2);
        }),
      );
    }
  }
  function grow() {
    tufts = [];
    for (let i = 0; i < 9000 && tufts.length < 1500; i++) {
      const x = (R(i, 21, mine.seed) * W) | 0;
      const y = (70 + R(i, 22, mine.seed) * 860) | 0;
      const wetAt1 = wet(x, y);
      if (!dry(x, y) && !wetAt1) continue;
      const p = mine.near(x, y);
      const gl = game.nrm[(y * W + x) * 4 + 3];
      let kind = 0;
      if (wetAt1) {
        // reeds along the water's edge
        if (dry(x, y - 9) || dry(x - 9, y) || dry(x + 9, y)) kind = 2;
        else continue;
        if (R(i, 23) > 0.5) continue;
      } else {
        if (game.glf[y * W + x] != 1) continue;
        if (gl || mossAt(p.k, x, y, mine.seed) < 0.02) continue;
        kind = 1;
      }
      const M = mossOf(p.k);
      tufts.push({
        x,
        y,
        kind,
        n: kind == 2 ? 3 : 3 + ((R(i, 24) * 3) | 0),
        h: kind == 2 ? 9 + R(i, 25) * 8 : 4 + R(i, 25) * 5,
        c: [`rgb(${M[1]})`, `rgb(${M[2]})`],
        top: R(i, 26) > 0.86 ? `rgb(${M[4]})` : kind == 2 ? '#8a5a34' : null,
        b: 0,
        s: R(i, 27) * 6,
      });
    }
    tufts.sort((a, b) => a.y - b.y);
  }
  const blade = (q, t, dt) => {
    // it leans in the draught, and gets pushed over by whoever walks through
    let push = 0;
    for (const u of [me, ...game.guests]) {
      const d = u.x - q.x;
      if (Math.abs(d) < 13 && Math.abs(u.y - q.y) < 9) push = (d > 0 ? -1 : 1) * (13 - Math.abs(d)) * 0.6;
    }
    q.b += (push - q.b) * Math.min(1, dt * (push ? 14 : 4));
    const w = (N(t * 0.7 + q.x * 0.01, q.y * 0.02, 61) - 0.45) * 5 * calm + Math.sin(t * 2 + q.s) * 0.5 + q.b;
    for (let i = 0; i < q.n; i++) {
      const h = q.h * (0.6 + 0.4 * Math.abs(Math.sin(i * 2.1 + q.s)));
      const x = q.x + (i - (q.n - 1) / 2) * 2;
      ox.fillStyle = q.c[i % 2];
      for (let z = 0; z < h; z += 2) {
        const k = z / h;
        ox.fillRect(Math.round(x + (w + (i - 1) * 0.8) * k * k), Math.round(q.y - z - 2), 1, 2);
      }
      if (q.top && i == 1) {
        ox.fillStyle = q.top;
        const X = Math.round(x + w);
        if (q.kind == 2) ox.fillRect(X, Math.round(q.y - h - 3), 1, 4);
        else ox.fillRect(X - 1, Math.round(q.y - h - 1), 2, 2);
      }
    }
  };
  function settle() {
    made4 = mine;
    L = [];
    ship(mine.shipAt, mine.f);
    library(mine.P.books);
    church(mine.P.flood);
    wild(mine.P, mine.f);
    grow();
  }
  return {
    get n() {
      return [L.length, tufts.length];
    },
    items(list, t) {
      if (!mine || !game.win) return;
      if (made4 != mine) settle();
      const dt = Math.min(0.05, Math.max(0, t - last));
      last = t;
      const seen = tufts.filter(q => near(q.x, q.y, 12));
      // Grass in one go, back to front, in front of whoever's behind it
      if (seen.length)
        list.push({
          y: 0,
          f: () => {
            ox.globalAlpha = LIT;
            for (const q of seen) blade(q, t, dt);
            ox.globalAlpha = 1;
          },
        });
      hush = Math.max(0, Math.min(1, hush + (game.fight ? dt * 1.6 : -dt * 0.5)));
      for (const [i, c] of L.entries()) {
        if (!near(c.x, c.y, 150) || (!c.thing && hush > R(i, 31))) continue;
        if (c.step) c.step(dt, t);
        list.push({ y: c.y, f: () => c.draw(t) });
      }
    },
  };
})();
