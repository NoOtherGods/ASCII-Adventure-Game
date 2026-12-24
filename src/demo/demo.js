// ---------- Tech demo: the real game engine with nobody fighting for real, and a switch for everything ----------

import { Blaze } from '../art/blaze.js';
import { fallBody } from '../art/bodies.js';
import { PAL, spray, vfx } from '../art/effects.js';
import { Ends } from '../art/ends.js';
import { lookOf } from '../art/looks.js';
import { WB } from '../art/paint.js';
import { Rig } from '../art/rig.js';
import { SHOW } from '../core/flags.js';
import { game } from '../core/game.js';
import { cv } from '../core/gpu.js';
import { sfx } from '../core/sound.js';
import { ct, me } from '../core/state.js';
import { rnd } from '../core/util.js';
import { size } from '../core/view.js';
import { NewEmber } from './ember.js';
import { Watch } from './watch.js';
import { catchLedge, climb } from '../fight/cliffs.js';
import { anim, wait } from '../fight/clock.js';
import { pop } from '../fight/hurt.js';
import { overDrop } from '../fight/launch.js';
import { TS, TW, tc, tf } from '../fight/state.js';
import { DIRS, hotTile, look, open, walk } from '../fight/units.js';
import { setNew } from '../heroes/ember.js';
import { CLS } from '../heroes/heroes.js';
import { free, load } from '../rooms/load.js';
import { boom } from '../run/loot.js';
import { Alive } from '../world/alive.js';
import { bloodTrail, burnMark, crack, gapTo, goreAt, inside, splat, stain } from '../world/marks.js';
import { missOdds, smk, strayArrow } from '../world/smoke.js';
import { burn, chunk, ci, douse, flash, ignite, nearFire, pud, sparks, spill, wet } from '../world/stuff.js';
import { dry } from '../world/water.js';
import { wreck, wreckNear } from '../world/wreck.js';

export const Demo = (() => {
  const S = {
    tab: 'home',
    sub: 'tools',
    mix: 'marks:throw',
    tool: 'light',
    mtool: 'throw',
    how: 'char',
    who: 'heroes',
    light: 'fire',
    all: 0,
    brawl: 0,
    close: 0,
    slow: 0,
  };
  const OLD = { bodies: 0, motion: 0, cloth: 0, round: 0, fill: 0, weight: 0 };
  const NEW = { bodies: 1, motion: 3, cloth: 1, round: 1, fill: 1, weight: 1 };
  const FOLD = { fire: 0, smoke: 0, bend: 0, shim: 0, carry: 0 };
  const FNEW = { fire: 1, smoke: 1, bend: 1, shim: 1, carry: 1 };
  const MOLD = { char: 0, crack: 0, gore: 0, wreck: 0 };
  const MNEW = { char: 1, crack: 1, gore: 1, wreck: 1 };
  const ROOMS = {
    fire: ['Inn', 0],
    dark: ['Inn, lights out', 0],
    storm: ['Stormy roof', 5],
    lava: ['Lava glow', 6],
    ice: ['Frozen pond', 4],
    crypt: ['Crypt', 7],
    books: ['Library', 8],
    chapel: ['Chapel', 2],
    bridge: ['Bridge', 3],
    throat: ['The Throat', 9],
  };
  const FOES = ['bandit', 'archer', 'shield', 'lamp', 'caller', 'captain', 'boss', 'runt', 'bones'];
  const FN = {
    bandit: 'Bandit',
    archer: 'Archer',
    shield: 'Shieldbearer',
    lamp: 'Lamplighter',
    caller: 'Summoner',
    captain: 'Captain',
    boss: 'Ringleader',
    runt: 'Runt',
    bones: 'Bones',
  };
  let sel = null;
  let act = [];
  let el;
  let gen = 0;
  let nextB = 0;
  const all9 = () => (S.who == 'heroes' ? [me, ...game.guests] : game.guests);
  const nameOf = u => (u.cls ? CLS[u.cls].n + ', the ' + CLS[u.cls].role : FN[u.kind]);
  const clear = (x, y) => free(x, y) && !hotTile((x / TS) | 0, (y / TS) | 0);
  function spotFor(x, y, used) {
    let b = null;
    for (let j = 5; j < game.RH / TS - 1; j++)
      for (let i = 1; i < game.RW / TS - 1; i++) {
        const X = tc(i);
        const Y = tf(j);
        if (!clear(X, Y) || !open(i, j) || used.some(q => Math.hypot(q[0] - X, q[1] - Y) < 26)) continue;
        const d = Math.hypot(X - x, (Y - y) * 1.3);
        if (!b || d < b.d) b = { d, p: [X, Y] };
      }
    return b ? b.p : [x, y];
  }
  function stage() {
    gen++;
    game.anims = [];
    const L = ROOMS[S.light];
    game.mine = 'mage';
    load(L[1]);
    game.lamp = 1;
    if (S.light == 'dark') for (const l of game.lights) l.on = false;
    const used = [];
    const cx = game.RW / 2;
    const cy = S.light == 'fire' || S.light == 'dark' ? 172 : game.RH * 0.6;
    const tall = cv.width < cv.height * 1.05;
    const want = i => {
      if (tall) return [cx + ((i % 3) - 1) * 42, cy + (((i / 3) | 0) - 1) * 36];
      const r = i < 4 ? 0 : 1;
      const k = r ? i - 4 : i;
      const n = r ? 5 : 4;
      return [cx + (k - (n - 1) / 2) * 40, cy + (r ? 34 : -8)];
    };
    const mk = (o, i) => {
      const p = spotFor(...want(i), used);
      used.push(p);
      Object.assign(o, {
        x: p[0],
        y: p[1],
        tx: (p[0] / TS) | 0,
        ty: (p[1] / TS) | 0,
        d: 0,
        flip: 0,
        f: 0,
        drop: 0,
        hp: 5,
        down: 0,
        thrown: 0,
        busy: 0,
      });
      return o;
    };
    if (S.who == 'heroes') {
      const l = Object.keys(CLS).filter(c => c != 'mage');
      game.guests = l.map(c => ({ cls: c, bad: 0, shafts: 3, num: 4 }));
      me.cls = 'mage';
      mk(me, tall ? 4 : 6);
      let i = 0;
      for (const u of game.guests) {
        if (i == (tall ? 4 : 6)) i++;
        mk(u, i++);
      }
    } else {
      me.x = me.y = -99;
      game.guests = FOES.map((k, i) => mk({ kind: k, bad: 1 }, i));
      if (S.light == 'dark') for (const l of game.lights) if (l.type == 'fire') l.on = true;
    }
    ct.x = used[0][0] - 20;
    ct.y = used[0][1] + 4;
    game.trail = [];
    sel = S.who == 'heroes' ? me : game.guests[0];
    for (const u of all9()) u.burning = 0;
    fit();
    draw();
    if (S.tab == 'fire') showFire();
  }
  const near = () => {
    if (S.tab == 'rooms' && !S.close)
      return Math.max(cv.width / (game.RW + 4), Math.min(cv.height / (game.RH + 4), cv.width / 250));
    const p = cv.width < cv.height * 1.05;
    return Math.min(cv.width / (p ? 165 : 236), cv.height / (p ? 170 : 140)) * (S.close ? 2 : 1);
  };
  const fit = () => {
    size();
    game.scale = game.baseS = near();
  };
  const cam2 = () => {
    if (NewEmber.on) return;
    if (S.tab == 'watch' && Watch.st.view == 'run') {
      Watch.tick();
      return;
    }
    game.baseS = near();
    holding();
    if (held) return;
    const l = all9();
    if (S.tab == 'rooms' && !S.close)
      game.pan = [
        game.RW / 2,
        Math.max(cv.height / game.scale / 2 - 6, Math.min(game.RH / 2, game.RH - cv.height / game.scale / 2)),
      ];
    else if (!l.length) return;
    else if (S.close && sel && sel.x > 0) game.pan = [sel.x, sel.y - 14];
    else {
      let x = 0;
      let y = 0;
      for (const u of l) {
        x += u.x;
        y += u.y;
      }
      game.pan = [x / l.length, y / l.length - 10];
    }
  };
  // ---- Things they can do ----
  const idle = u => !u.busy && !u.down && !u.fell;
  const targets = () => (S.all ? all9() : [sel]);
  async function go(u, x, y, v = 78) {
    const a = u.x;
    const b = u.y;
    const d = Math.hypot(x - a, y - b);
    if (d < 2) return;
    look(u, x - a, y - b);
    let k0 = 0;
    await anim(d / v, k => {
      const X = a + (x - a) * k;
      const Y = b + (y - b) * k;
      if (!clear(X, Y)) return;
      u.x = X;
      u.y = Y;
    });
    u.tx = (u.x / TS) | 0;
    u.ty = (u.y / TS) | 0;
  }
  async function stroll(u) {
    if (!idle(u)) return;
    u.busy = 1;
    const g = gen;
    for (let n = 0; n < 2 && g == gen; n++) {
      let p = null;
      for (let i = 0; i < 30 && !p; i++) {
        const q = Math.random() * 6.28;
        const r = 30 + Math.random() * 40;
        const x = u.x + Math.cos(q) * r;
        const y = u.y + Math.sin(q) * r * 0.7;
        let ok = 1;
        for (let k = 0.1; k <= 1; k += 0.1) if (!clear(u.x + (x - u.x) * k, u.y + (y - u.y) * k)) ok = 0;
        if (ok) p = [x, y];
      }
      if (p) await go(u, ...p);
    }
    look(u, 0, 1);
    u.busy = 0;
  }
  const smack = (u, A, big) => {
    const R = Rig.get(u);
    R.hit = 0;
    R.hitA = A;
    spray(u.x, u.y - 11, big ? 22 : 14, big ? 100 : 70, PAL.fire, { gv: 120 });
    flash.push({ x: u.x, y: u.y - 8, i: big ? 3 : 1.6, w: 1 });
    sfx('hit', u.x);
    game.shake = Math.max(game.shake, big ? 7 : 3);
  };
  async function toss(u, A, n = 4) {
    if (SHOW.motion == 3 && SHOW.bodies) {
      sfx('whoosh', u.x);
      const f = n * 48;
      Rig.launch(u, [Math.cos(A) * f, Math.sin(A) * f * 1.7, rnd(80, 125)]);
      await wait(0.3);
      while (Rig.get(u).rag && !u.fell) await wait(0.1);
      while (u.fell) await wait(0.1);
      u.tx = (u.x / TS) | 0;
      u.ty = (u.y / TS) | 0;
      await wait(0.5);
      return;
    }
    const c = Math.cos(A);
    const s = Math.sin(A);
    u.thrown = 1;
    sfx('whoosh', u.x);
    const R = Rig.get(u);
    R.act = null;
    let hit = 0;
    for (let i = 0; i < n && !hit; i++) {
      const a = u.x;
      const b = u.y;
      await anim(0.085, k => {
        if (hit) return;
        const X = a + c * TS * k;
        const Y = b + s * TS * k * 0.8;
        if (!clear(X, Y)) {
          hit = 1;
          return;
        }
        u.x = X;
        u.y = Y;
      });
    }
    u.thrown = 0;
    u.tx = (u.x / TS) | 0;
    u.ty = (u.y / TS) | 0;
    if (hit) {
      smack(u, A, 1);
      for (let i = 0; i < 14; i++)
        chunk({
          k: 'bit',
          x: u.x + c * 8,
          y: u.y + s * 6,
          vx: rnd(-30, 30),
          vy: rnd(-20, 20),
          vz: rnd(20, 60),
          c: '#7a7480',
          w: 1,
        });
    }
    await wait(SHOW.motion == 2 ? 1.4 : 0.9);
  }
  async function swing(u, A) {
    const L = lookOf(u);
    look(u, Math.cos(A), Math.sin(A));
    Rig.acts(u, L.act);
    const d = Rig.ACTS[L.act].d;
    await wait(d * 0.36);
    if ((L.act == 'cast' && u.cls != 'magnet') || L.act == 'shoot') {
      const x0 = u.x + Math.cos(A) * 8;
      const y0 = u.y - 12;
      const far = 70;
      const f = vfx(L.act == 'shoot' ? 'lance' : 'comet', x0, y0, 9, {
        p: u.kind == 'caller' ? 'soul' : L.act == 'shoot' ? 'light' : 'fire',
        dir: A,
      });
      sfx(L.act == 'shoot' ? 'whoosh' : 'fire', u.x);
      await anim(0.24, k => {
        f.x = x0 + Math.cos(A) * far * k;
        f.y = y0 + Math.sin(A) * far * k;
        if (L.act == 'cast')
          spray(f.x, f.y, 2, 16, u.kind == 'caller' ? PAL.soul : PAL.fire, { gv: -20, l: 0.6 });
      });
      f.l = 0;
      if (L.act == 'cast') {
        vfx('burst', f.x, f.y, 0.6, { p: u.kind == 'caller' ? 'soul' : 'fire', r: 20 });
        flash.push({ x: f.x, y: f.y + 8, i: 3, g: u.kind == 'caller' ? 1 : 0 });
        sfx('boom', f.x);
      }
    } else sfx('whoosh', u.x);
    await wait(d * 0.5);
  }
  const DO = {
    attack: async u => {
      if (!idle(u)) return;
      u.busy = 1;
      for (const A of [0, 2.36]) await swing(u, A + (u == sel ? 0 : 0));
      look(u, 0, 1);
      u.busy = 0;
    },
    walk: stroll,
    hit: async u => {
      const A = Math.random() * 6.28;
      smack(u, A);
      await wait(0.5);
    },
    throw: async u => {
      if (!idle(u)) return;
      u.busy = 1;
      let A = 0;
      let b = -1;
      for (let i = 0; i < 12; i++) {
        const q = Math.random() * 6.28;
        let n = 0;
        for (let k = 1; k < 6; k++) {
          if (!clear(u.x + Math.cos(q) * TS * k, u.y + Math.sin(q) * TS * k * 0.8)) break;
          n = k;
        }
        if (n > b) {
          b = n;
          A = q;
        }
      }
      smack(u, A, 1);
      await toss(u, A, 4);
      look(u, 0, 1);
      u.busy = 0;
    },
    down: async u => {
      u.down = u.down ? 0 : 1;
      const R = Rig.get(u);
      if (u.down) R.dust = 1;
    },
    turn: async u => {
      if (!idle(u)) return;
      u.busy = 1;
      for (let i = 1; i <= 8; i++) {
        const a = (2 + i) * 0.7854;
        look(u, Math.cos(a), Math.sin(a));
        await wait(0.16);
      }
      u.busy = 0;
    },
  };
  // ---- Fire tools ----
  const TOOLS = {
    light: ['Light fire', 'Tap the floor to set it alight.'],
    ball: ['Fireball', 'Tap where it should land. The person you picked throws it.'],
    oil: ['Oil', 'Tap to pour oil. Then light it.'],
    water: ['Water', 'Tap a fire to put it out. It leaves smoke behind.'],
    wind: ['Wind', 'Tap where the wind should blow, away from the person you picked.'],
    arrow: ['Shoot', 'Tap someone. Fenn shoots at them. Smoke in the way can spoil the shot.'],
    fling: ['Throw through', 'Tap a fire. The person you picked gets thrown straight through it.'],
  };
  const lightAt = (x, y, r = 10) => {
    for (let v = -r; v <= r; v += 6)
      for (let u = -r; u <= r; u += 6)
        if (u * u + v * v <= r * r) {
          ignite(x + u, y + v, 0.7, 0, true);
          const i = ci(x + u, y + v);
          if (i >= 0 && burn[i] > 0) burn[i] = Math.max(burn[i], 7 + Math.random() * 4);
        }
    sfx('fire', x);
    sparks(x, y - 6, 16, 50);
  };
  async function useTool(x, y) {
    const u = sel && sel.x > 0 ? sel : all9()[0];
    if (!u) return;
    const A = Math.atan2(y - u.y, x - u.x);
    const k = S.tool;
    if (k == 'light') lightAt(x, y);
    else if (k == 'oil') {
      spill(x, y, 0, 16, 22);
      sfx('glass', x);
    } else if (k == 'water') {
      spill(x, y, 1, 14, 20);
      douse(x, y, 26);
      sfx('water', x);
      spray(x, y - 6, 24, 70, PAL.water, { gv: 170 });
    } else if (k == 'wind') {
      look(u, x - u.x, y - u.y);
      sfx('gust', x);
      const c = Math.cos(A);
      const s = Math.sin(A);
      Blaze.blow((u.x + x) / 2, (u.y + y) / 2, c * 1000, s * 1000, 0.8);
      for (let i = 0; i < 60; i++)
        game.parts.push({
          x: u.x + rnd(-14, 14),
          y: u.y - 6 + rnd(-14, 14),
          vx: c * rnd(120, 240) + rnd(-20, 20),
          vy: s * rnd(120, 240) + rnd(-20, 20),
          a: 0,
          l: rnd(0.3, 0.6),
          s: i & 1 ? '#dfeaf4' : '#8fa4b8',
          z: 1,
        });
      for (let i = 0; i < smk.length; i++)
        if (smk[i]) {
          const X = tc(i % TW) - u.x;
          const Y = tf((i / TW) | 0) - u.y;
          if (Math.hypot(X, Y) < 120 && X * c + Y * s > 0) smk[i] = 0;
        }
    } else if (k == 'ball') {
      if (!idle(u)) return;
      u.busy = 1;
      look(u, x - u.x, y - u.y);
      Rig.acts(u, 'cast');
      await wait(0.2);
      const a = u.x + Math.cos(A) * 8;
      const b = u.y - 13;
      const f = vfx('comet', a, b, 9, { p: 'fire', dir: A });
      sfx('fire', a);
      await anim(Math.max(0.2, Math.hypot(x - a, y - b) / 210), k => {
        f.x = a + (x - a) * k;
        f.y = b + (y - 8 - b) * k - Math.sin(k * 3.14) * 14;
        spray(f.x, f.y, 2, 16, PAL.fire, { gv: -20, l: 0.6 });
      });
      f.l = 0;
      sfx('boom', x);
      game.shake = 7;
      vfx('burst', x, y - 6, 0.7, { p: 'fire', r: 26 });
      flash.push({ x, y, i: 5, g: 0 });
      spray(x, y - 6, 40, 110, PAL.fire, { gv: 150 });
      lightAt(x, y, 14);
      u.busy = 0;
      for (const v of all9())
        if (Math.hypot(v.x - x, v.y - y) < 30 && !v.fell) {
          const q = Math.atan2(v.y - y, v.x - x);
          smack(v, q, 1);
          v.burning = 2;
          setTimeout(() => (v.burning = 0), 4000);
          if (v != u || 1) toss(v, q, 3).then(() => look(v, 0, 1));
        }
    } else if (k == 'arrow') {
      const v = all9()
        .map(u => [Math.hypot(u.x - x, (u.y - 13 - y) * 0.7), u])
        .sort((a, b) => a[0] - b[0])[0];
      const h = all9().find(q => q.cls == 'archer' || q.kind == 'archer');
      if (!v || v[0] > 26 || v[1] == h || !h || !idle(h)) return;
      await arrowAt(h, v[1]);
    } else if (k == 'fling') {
      if (!idle(u)) return;
      u.busy = 1;
      sel = u;
      look(u, x - u.x, y - u.y);
      smack(u, A, 1);
      const T = Math.hypot(x - u.x, y - u.y) / TS + 3;
      u.watchFire = 1;
      await toss(u, A, Math.min(8, T));
      u.watchFire = 0;
      u.busy = 0;
      look(u, 0, 1);
    }
  }
  async function arrowAt(h, v) {
    h.busy = 1;
    const m = missOdds(h, v);
    pop(h.x, h.y - 4, Math.round(100 - m * 100) + '% to hit', m ? '#d8d4e0' : '#ffe08a');
    look(h, v.x - h.x, v.y - h.y);
    Rig.acts(h, 'shoot');
    await wait(0.3);
    if (Math.random() < m) await strayArrow(h, v);
    else {
      const q = vfx('arrow', h.x, h.y - 9, 9, { dir: Math.atan2(v.y - h.y, v.x - h.x) });
      const a = h.x;
      const b = h.y - 9;
      sfx('whoosh', a);
      await anim(Math.max(0.1, Math.hypot(v.x - a, v.y - 9 - b) / 480), k => {
        q.x = a + (v.x - a) * k;
        q.y = b + (v.y - 9 - b) * k;
      });
      q.l = 0;
      pop(v.x, v.y - 6, 'Hit!', '#ffe08a');
      smack(v, Math.atan2(v.y - b, v.x - a));
    }
    h.busy = 0;
  }
  function showFire() {
    const l = all9();
    const c = l.reduce((a, u) => [a[0] + u.x / l.length, a[1] + u.y / l.length], [0, 0]);
    lightAt(c[0] - 34, c[1] + 14, 9);
    lightAt(c[0] + 34, c[1] + 14, 11);
  }
  // Fires the demo lit should keep going, and anyone flung through one should come out burning
  function tend() {
    if (S.keep)
      for (let i = 0; i < burn.length; i++) if (burn[i] > 0 && burn[i] < 2) burn[i] = 2 + Math.random();
    for (const u of all9())
      if (u.watchFire && SHOW.carry && !u.burning && u.x > 0 && nearFire(u.x, u.y, 8)) {
        u.burning = 2;
        sfx('fire', u.x);
        pop(u.x, u.y - 6, 'Caught fire!', '#ffb060');
        setTimeout(() => {
          lightAt(u.x, u.y, 8);
          for (const v of all9())
            if (v != u && Math.hypot(v.x - u.x, v.y - u.y) < 20) {
              v.burning = 2;
              setTimeout(() => (v.burning = 0), 3500);
            }
        }, 900);
        setTimeout(() => (u.burning = 0), 4000);
      }
  }
  // ---- Leaving marks ----
  const MTOOLS = {
    throw: ['Throw', 'Tap where to throw the person you picked. Aim at a table.'],
    slam: ['Slam floor', 'Tap where the hammer comes down.'],
    bomb: ['Blow up', 'Tap where the barrel goes off.'],
    cut: ['Cut', 'Tap someone to make them bleed. Then make everyone walk through it.'],
    fire: ['Burn', 'Tap to light a fire. See what it leaves behind.'],
    wash: ['Wash', 'Tap to throw water. Blood washes off when it dries. Burns and cracks stay.'],
  };
  const bleedOn = (v, A, n) => {
    const [c, g] = inside(v);
    smack(v, A, n > 4);
    if (SHOW.gore) goreAt(v.x, v.y, A, n, c, g);
  };
  async function markTool(x, y, hit) {
    const u = sel && sel.x > 0 ? sel : all9()[0];
    const k = S.mtool;
    if (!u) return;
    const A = Math.atan2(y - u.y, x - u.x);
    if (k == 'throw') {
      if (!idle(u)) return;
      u.busy = 1;
      look(u, x - u.x, y - u.y);
      bleedOn(u, A, 5);
      await toss(u, A, Math.max(3, Math.min(8, Math.hypot(x - u.x, y - u.y) / TS + 1.5)));
      u.busy = 0;
      if (u.x > 0) look(u, 0, 1);
    } else if (k == 'slam') {
      sfx('big', x);
      sfx('boom', x);
      game.shake = 9;
      flash.push({ x, y, i: 4, w: 1 });
      vfx('ring', x, y, 0.4, { p: 'light', r: 34 });
      crack(x, y, 26, 8);
      wreckNear(x, y, 12);
      for (let i = 0; i < 18; i++)
        game.parts.push({
          x: x + rnd(-10, 10),
          y: y + rnd(-4, 4),
          vx: rnd(-50, 50),
          vy: rnd(-24, -2),
          a: 0,
          l: rnd(0.5, 1.2),
          s: '#8a7a6a',
          z: rnd(2, 4),
        });
      for (const v of all9())
        if (!v.fell && Math.hypot(v.x - x, v.y - y) < 26)
          toss(v, Math.atan2(v.y - y, v.x - x), 2).then(() => look(v, 0, 1));
    } else if (k == 'bomb') {
      game.shake = 10;
      sfx('boom', x);
      flash.push({ x, y, i: 7, z: 20, r: 300 });
      vfx('ring', x, y, 0.6, { p: 'fire', r: 50 });
      vfx('burst', x, y - 8, 0.9, { p: 'fire', r: 34 });
      spray(x, y - 6, 70, 170, PAL.fire, { up: 35 });
      burnMark(x, y, 27);
      crack(x, y, 30, 9);
      wreckNear(x, y, 30);
      lightAt(x, y, 12);
      for (const v of all9())
        if (!v.fell && Math.hypot(v.x - x, v.y - y) < 40) {
          const q = Math.atan2(v.y - y, v.x - x);
          bleedOn(v, q, 6);
          toss(v, q, 5).then(() => look(v, 0, 1));
        }
    } else if (k == 'cut') {
      const v = hit || u;
      bleedOn(v, v == u ? rnd(0, 6.28) : Math.atan2(v.y - u.y, v.x - u.x), 6);
      game.pools.push({
        x: v.x,
        y: v.y + 2,
        r: 1,
        R: 8,
        s: Math.random() * 99,
        c: inside(v)[0],
        g: inside(v)[1],
      });
    } else if (k == 'fire') lightAt(x, y, 13);
    else if (k == 'wash') {
      spill(x, y, 1, 16, 24);
      douse(x, y, 26);
      sfx('water', x);
      spray(x, y - 6, 24, 70, PAL.water, { gv: 170 });
      setTimeout(() => {
        for (let v = -28; v <= 28; v += 4)
          for (let q = -28; q <= 28; q += 4) {
            const i = ci(x + q, y + v);
            if (i >= 0 && wet[i]) dry(i);
          }
        for (let i = 0; i < stain.length; i++) if (stain[i] && !pud[i]) stain[i] = 0;
      }, 3500);
    }
  }
  async function longFight() {
    const g = gen;
    const P = () => {
      for (let i = 0; i < 40; i++) {
        const x = rnd(40, game.RW - 40);
        const y = rnd(110, game.RH - 40);
        if (clear(x, y)) return [x, y];
      }
      return [game.RW / 2, game.RH / 2];
    };
    for (const o of game.decor.filter((q, i) => i % 2 == 0))
      wreck(o, (o.x0 + o.x1) / 2 - 9, (o.y0 + o.y1) / 2, rnd(0, 6.28));
    for (let i = 0; i < 9 && g == gen; i++) {
      const [x, y] = P();
      const v = all9()[i % all9().length];
      if (i % 3 == 0) {
        burnMark(x, y, rnd(13, 26) | 0);
        crack(x, y, 24, 8);
        lightAt(x, y, 7);
      }
      if (i % 3 == 1) crack(x, y, rnd(14, 24), 6);
      const [c, h] = inside(v);
      const A = rnd(0, 6.28);
      if (SHOW.gore) {
        goreAt(x, y, A, 7, c, h);
        game.pools.push({ x, y, r: 1, R: rnd(5, 12), s: Math.random() * 99, c, g: h });
        for (let k = 0; k < 26; k++)
          splat(
            x + Math.cos(A) * k + rnd(-2, 2),
            y + Math.sin(A) * k * 0.7 + rnd(-1, 1),
            0.8,
            0,
            1.4,
            c,
            h,
            0.5,
          );
      }
      game.shake = 5;
      sfx(i & 1 ? 'hit' : 'big', x);
      await wait(0.18);
    }
    for (const u of all9()) stroll(u);
  }
  async function brawl() {
    const l = all9().filter(idle);
    if (l.length < 2) return;
    const a = l[(Math.random() * l.length) | 0];
    const b = l
      .filter(u => u != a)
      .sort((p, q) => Math.hypot(p.x - a.x, p.y - a.y) - Math.hypot(q.x - a.x, q.y - a.y))[
      (Math.random() * Math.min(3, l.length - 1)) | 0
    ];
    const g = gen;
    a.busy = b.busy = 1;
    const ran = ['cast', 'shoot'].includes(lookOf(a).act) && a.cls != 'magnet';
    const D = Math.hypot(b.x - a.x, b.y - a.y);
    const A0 = Math.atan2(b.y - a.y, b.x - a.x);
    const r = ran ? Math.min(D, 64) : 15;
    if (D > r) await go(a, b.x - Math.cos(A0) * r, b.y - Math.sin(A0) * r, 95);
    if (g != gen) return;
    const A = Math.atan2(b.y - a.y, b.x - a.x);
    look(b, -Math.cos(A), -Math.sin(A));
    const sw = swing(a, A);
    await wait(Rig.ACTS[lookOf(a).act].d * 0.36 + (ran ? 0.22 : 0.02));
    smack(b, A, 1);
    const th = toss(b, A, (2 + Math.random() * 3) | 0);
    await sw;
    a.busy = 0;
    await th;
    b.busy = 0;
    await wait(0.2);
    for (const u of [a, b]) if (!u.busy) look(u, (game.RW / 2 - u.x) * 0.3, 20);
  }
  // Pick someone up by the chest and fling them
  let held = null;
  let flung = 0;
  let lastP = [];
  const spot = e => {
    const r = cv.getBoundingClientRect();
    const k = cv.width / r.width / game.scale;
    return [(e.clientX - r.left) * k + game.cam[0], (e.clientY - r.top) * k + game.cam[1]];
  };
  const whoAt = ([x, y]) => {
    const u = all9()
      .map(u => [Math.hypot(u.x - x, (u.y - 13 - y) * 0.7), u])
      .sort((a, b) => a[0] - b[0])[0];
    return u && u[0] < 20 ? u[1] : null;
  };
  function grabbing(n, e) {
    if (n == 'pointerdown') {
      held = whoAt(spot(e));
      flung = 0;
      lastP = [[e.clientX, e.clientY, performance.now()]];
      if (held)
        try {
          cv.setPointerCapture(e.pointerId);
        } catch {}
    } else if (n == 'pointermove' && held) {
      const p = lastP[0];
      if (!flung && Math.hypot(e.clientX - p[0], e.clientY - p[1]) < 9) return;
      if (!flung) {
        flung = 1;
        if (!SHOW.bodies || SHOW.motion != 3) {
          SHOW.bodies = 1;
          SHOW.motion = 3;
        }
        sel = held;
        held.down = 0;
        Rig.launch(held, [0, 0, 20]);
        sfx('grab', held.x);
        draw();
      }
      held.to = spot(e);
      lastP.push([e.clientX, e.clientY, performance.now()]);
      if (lastP.length > 40) lastP.splice(1, 1);
    } else if ((n == 'pointerup' || n == 'pointercancel') && held) {
      const u = held;
      held = null;
      u.to = null;
      if (flung) {
        const g = Rig.get(u).rag;
        if (g) {
          g.grab = null;
          g.t = 0;
          g.v.forEach(v => {
            v[0] *= 1.25;
            v[1] *= 1.25;
            v[2] = Math.min(200, v[2] + 50);
          });
          sfx('whoosh', u.x);
        }
        if (n == 'pointercancel') flung = 0;
      }
    }
  }
  // Gone over the edge? Down they go, and back in through the door a moment later
  async function offEdge(u) {
    u.fell = 1;
    if (held == u) held = null;
    const g = Rig.get(u).rag;
    if (g) g.grab = null;
    const X = (u.x / TS) | 0;
    const Y = (u.y / TS) | 0;
    const e = DIRS.map(([a, b]) => [X + a, Y + b, -a, -b])
      .filter(([x, y]) => walk(x, y))
      .sort(
        (a, b) => Math.hypot(tc(a[0]) - u.x, tf(a[1]) - u.y) - Math.hypot(tc(b[0]) - u.x, tf(b[1]) - u.y),
      )[0];
    if (e && u.tried != X * 99 + Y && !u.weak) {
      u.tried = X * 99 + Y;
      if (g) g.own = 0;
      await catchLedge(u, [e[0], e[1]], e[2], e[3]);
      pop(u.x, u.y - 6, 'Caught it!', '#ffe08a');
      await wait(2.2);
      await climb(u);
      u.tried = 0;
      u.down = u.thrown = 0;
      u.fell = 0;
      return;
    }
    u.tried = 0;
    sfx('fall', u.x);
    pop(u.x, u.y - 6, 'Gone!', '#ffe08a', 1);
    game.shake = 6;
    await anim(0.9, k => {
      u.drop = 1 + k * k * 190;
    });
    u.x = u.y = -99;
    await wait(0.9);
    const p = spotFor(
      game.RW / 2,
      game.RH * 0.6,
      all9()
        .filter(q => q != u)
        .map(q => [q.x, q.y]),
    );
    Rig.reset(u);
    u.drop = 0;
    u.x = p[0];
    u.y = p[1];
    u.down = u.thrown = 0;
    look(u, 0, 1);
    u.fell = 0;
  }
  // Anyone flying into furniture goes through it, and leaves a dent where they come down
  const crashes = () => {
    for (const u of all9()) {
      if (u.fell || u.x < 0 || u.drop) {
        u.fl = 0;
        continue;
      }
      const g = Rig.get(u).rag;
      const s = g && u.lx != null ? Math.hypot(u.x - u.lx, u.y - u.ly) : 0;
      if (g && held != u) {
        u.fl = (u.fl || 0) + s;
        const near1 = o =>
          g.p.some((q, i) => {
            const v = g.v[i];
            for (const k of [0, 0.04, 0.08])
              if (q[2] + v[2] * k < 30 && gapTo(o, q[0] + v[0] * k, (q[1] + v[1] * k) / 2) < 3) return true;
          });
        if (s > 0.5 || g.t < 0.2) {
          if (SHOW.wreck && g.sp > 45)
            for (const o of [...game.decor])
              if (near1(o)) {
                wreck(o, u.x, u.y, Math.atan2(u.y - u.ly, u.x - u.lx));
                g.v.forEach(v => {
                  v[2] = Math.max(v[2], 20);
                });
              }
          if (SHOW.gore && u.busy && u.fl > 30)
            bloodTrail({ kind: u.kind, cls: u.cls, dying: 1 }, u.lx, u.ly, u.x, u.y);
        } else if (u.fl > 26 && s < 0.25) {
          u.fl = -999;
          crack(u.x, u.y, 14, 6);
        }
      } else if (!g) u.fl = 0;
      u.lx = u.x;
      u.ly = u.y;
    }
  };
  const holding = () => {
    tend();
    crashes();
    for (const u of all9())
      if (!u.fell && u.x > 0 && !(held == u) && Rig.get(u).rag && overDrop(u.x, u.y)) offEdge(u);
    if (!held || !held.to) return;
    const g = Rig.get(held).rag;
    if (g) {
      const [x, y] = held.to;
      g.own = 1;
      g.grab = [cl2(x, 12, game.RW - 12), cl2(y + 25, WB + (game.room.out ? -20 : 6), game.RH - 14), 27];
      g.calm = 0;
    }
  };
  const cl2 = (v, a, b) => Math.max(a, Math.min(b, v));
  // ---- Deaths: pick how, then who ----
  const HOW = {
    char: ['Burned', '% burns.'],
    ice: ['Frozen, then hit', 'The ice shatters!'],
    shock: ['Lightning', 'A small shock.'],
    blast: ['Blown up', 'The barrel blows up on %!'],
    dust: ['Life drained', '% goes pale.'],
    arrow: ['Shot', 'An arrow. % walked into the arrow!'],
    crush: ['Flattened', 'Crushed.'],
    plain: ['Plain hit', 'Hit.'],
  };
  function kill(u) {
    if (!u || !u.bad || u.fell || u.x < 0 || u.hp <= 0) return;
    if (S.how == 'ice') Rig.launch(u, [0, 0, 30]);
    smack(u, rnd(-0.6, 0.6), 1);
    u.hp = 1;
    u.frozen = 0;
    Ends.cause(u, 9, HOW[S.how][1]);
    if (S.how == 'blast') {
      boom(u.x, u.y);
      vfx('burst', u.x, u.y - 8, 0.8, { p: 'fire', r: 28 });
      sfx('boom', u.x);
    }
    if (S.how == 'char') sfx('fire', u.x);
    if (S.how == 'shock') sfx('shock', u.x);
    if (S.how == 'dust') sfx('dark', u.x);
    u.hp = 0;
    const x = u.x | 0;
    const y = u.y | 0;
    fallBody(u, x, y);
    game.guests = game.guests.filter(g => g != u);
    u.x = u.y = -99;
    if (!game.guests.length)
      setTimeout(() => {
        if (S.tab == 'deaths' && !game.guests.length) stage();
      }, 3600);
    else if (sel == u) sel = game.guests[0];
  }
  // ---- Pages: a front page, then one page per feature, each split into small tabs so nothing has to scroll ----
  const chip = (k, v, n, on, c = '') =>
    `<button data-k="${k}" data-v="${v}" class="${c}"${on == null ? '' : ` aria-pressed="${!!on}"`}>${n}</button>`;
  const grid = (b, n = 3) => `<div class="g g${n}">${b}</div>`;
  const flip = (o, n, k0) => {
    const same = q =>
      Object.keys(n).every(k => (k == 'motion' ? !SHOW.motion == !q.motion : +SHOW[k] == q[k]));
    return grid(chip(k0, 'old', 'Before', same(o)) + chip(k0, 'new', 'After', same(n)), 2);
  };
  const sw = (l, c = 2) => grid(l.map(([k, n]) => chip('show', k, n, SHOW[k])).join(''), c);
  const tools = (T, k, cur) =>
    Object.entries(T)
      .map(([v, [n]]) => chip(k, v, n, cur == v))
      .join('');
  const again = () => chip('again', 1, 'Start over', null, 'act');
  // Tools worth mixing, from both sets
  const MIX = [
    'marks:throw',
    'marks:bomb',
    'marks:slam',
    'fire:ball',
    'fire:light',
    'fire:oil',
    'fire:wind',
    'fire:arrow',
    'marks:wash',
  ];
  const mixOf = v => {
    const [a, b] = v.split(':');
    return (a == 'marks' ? MTOOLS : TOOLS)[b];
  };
  const toolTab = () => (S.tab == 'all' ? S.mix.split(':')[0] : S.tab);
  const PAGES = {
    mine: {
      n: 'The Old Mine',
      t: 'A whole floor to walk around, with a shipwreck in it. Play it',
    },
    ember: {
      n: 'New Ember',
      t: 'No spells. Take fire, ice and lightning out of the room. Play it',
      light: 'fire',
    },
    watch: {
      n: 'Watch a fight',
      t: 'Bots play every character for real while the room falls apart',
      light: 'fire',
    },
    rooms: {
      n: 'Living rooms',
      t: 'Rooms that move, and react when a fight gets rough',
      light: 'storm',
      tip: () => 'Walk people near the animals, or shake the place.',
      tools: () =>
        grid(
          ['storm', 'lava', 'throat', 'crypt', 'bridge', 'books', 'ice', 'fire']
            .map(k => chip('light', k, ROOMS[k][0], S.light == k))
            .join('') +
            chip('rattle', 1, 'Shake the room', null, 'act') +
            chip('aba', SHOW.alive ? 0 : 1, SHOW.alive ? 'Show me before' : 'Show me after', null, 'act') +
            chip('walkall', 1, 'Everyone walk', null, 'act'),
          4,
        ),
      cmp: () => grid(chip('aba', 0, 'Before', !SHOW.alive) + chip('aba', 1, 'After', !!SHOW.alive), 2),
    },
    deaths: {
      n: 'How they go down',
      t: 'What killed them decides what happens to them',
      light: 'fire',
      foes: 1,
      tip: () => 'Pick how, then tap an enemy.',
      tools: () =>
        grid(
          Object.entries(HOW)
            .map(([v, [n]]) => chip('how', v, n, S.how == v))
            .join('') +
            chip('killall', 1, 'All of them', null, 'act') +
            again(),
          4,
        ),
      cmp: () => grid(chip('show', 'ends', 'Every death different', SHOW.ends), 1),
    },
    boss: { n: 'The boss walks in', t: 'Lights out, and he drops in. Then watch the fight', light: 'throat' },
    marks: {
      n: 'Battle marks',
      t: 'Burned floors, cracks, blood and broken furniture',
      light: 'fire',
      tip: () => MTOOLS[S.mtool][1],
      tools: () =>
        grid(tools(MTOOLS, 'mtool', S.mtool) + chip('long', 1, 'After a long fight', null, 'act') + again()),
      cmp: () =>
        flip(MOLD, MNEW, 'mba') +
        sw([
          ['char', 'Burned floors'],
          ['crack', 'Cracks'],
          ['gore', 'Blood, footprints'],
          ['wreck', 'Furniture breaks'],
        ]),
    },
    fire: {
      n: 'Fire and smoke',
      t: 'Rolling flames, and smoke that makes arrows miss',
      light: 'ice',
      tip: () => TOOLS[S.tool][1],
      tools: () =>
        grid(
          tools(TOOLS, 'tool', S.tool) +
            chip('keep', 1, 'Never burn out', S.keep, 'act') +
            chip('out', 1, 'Put it all out', null, 'act'),
        ),
      cmp: () =>
        flip(FOLD, FNEW, 'fba') +
        sw(
          [
            ['fire', 'Rolling flames'],
            ['smoke', 'Smoke'],
            ['bend', 'People stir it'],
            ['shim', 'Heat shimmer'],
            ['carry', 'Thrown people burn'],
          ],
          3,
        ),
    },
    people: {
      n: 'Characters',
      t: 'New bodies, heavy movement and ragdolls',
      light: 'fire',
      tip: () => 'Drag someone to grab them. Let go to fling them.',
      tools: () =>
        grid(
          [
            ['attack', 'Attack'],
            ['throw', 'Throw'],
            ['hit', 'Hit'],
            ['walk', 'Walk'],
            ['turn', 'Turn'],
            ['down', 'Drop / get up'],
          ]
            .map(([v, n]) => chip('do', v, n, null, 'act'))
            .join('') +
            chip('all', 1, 'Do it to everyone', S.all) +
            again(),
        ),
      who: () =>
        grid(
          chip('who', 'heroes', 'Our nine', S.who == 'heroes') +
            chip('who', 'foes', 'Enemies', S.who == 'foes') +
            chip('next', 1, 'Pick someone else', null, 'act') +
            chip('brawl', 1, 'Let them fight', S.brawl),
          2,
        ) +
        grid(
          [
            [0, 'Stiff'],
            [1, 'Cartoony'],
            [2, 'Heavy'],
            [3, 'Ragdoll'],
          ]
            .map(([v, n]) => chip('motion', v, n, SHOW.motion == v))
            .join(''),
          4,
        ),
      cmp: () =>
        flip(OLD, NEW, 'ba') +
        sw([
          ['bodies', 'New characters'],
          ['cloth', 'Moving cloth'],
          ['round', 'Light wraps around'],
          ['fill', 'Brighter people'],
          ['weight', 'Weight when they move'],
        ]),
    },
    all: {
      n: 'Everything together',
      t: 'Mix it all, and switch whole features on and off',
      light: 'fire',
      tip: () => mixOf(S.mix)[1],
      tools: () => grid(MIX.map(v => chip('mix', v, mixOf(v)[0], S.mix == v)).join('')),
      cmp: () =>
        grid(
          [
            ['people', 'Characters', SHOW.bodies],
            ['rag', 'Ragdolls', SHOW.motion == 3],
            ['fire', 'Fire', SHOW.fire],
            ['smoke', 'Smoke', SHOW.smoke],
            ['marks', 'Battle marks', SHOW.char || SHOW.crack || SHOW.gore || SHOW.wreck],
            ['every', 'Everything', allOn()],
          ]
            .map(([v, n, o]) => chip('big', v, n, o))
            .join(''),
          2,
        ),
    },
  };
  const allOn = () => [NEW, FNEW, MNEW].every(o => Object.keys(o).every(k => +SHOW[k] == o[k]));
  const TABS = [
    ['tools', 'Tools'],
    ['who', 'People'],
    ['room', 'Room'],
    ['look', 'Look'],
    ['cmp', 'Compare'],
  ];
  const SUB = {
    who: () =>
      grid(
        chip('next', 1, 'Pick someone else', null, 'act') +
          chip('walkall', 1, 'Everyone walk', null, 'act') +
          chip('brawl', 1, 'Let them fight', S.brawl),
        2,
      ),
    room: () =>
      grid(
        Object.entries(ROOMS)
          .map(([k, [n]]) => chip('light', k, n, S.light == k))
          .join('') + again(),
      ),
    look: () =>
      grid(
        chip('art', 0, 'Pixels', !game.mode) +
          chip('art', 1, 'Letters', game.mode) +
          chip('rich', 1, 'Full lighting', game.rich) +
          chip('close', 1, 'Close up', S.close) +
          chip('slow', 1, 'Slow motion', S.slow),
        2,
      ),
  };
  const TIPS = {
    who: () => 'Picked: ' + (sel ? nameOf(sel) : 'nobody'),
    room: () => 'Pick a room. It starts clean.',
    look: () => 'Art style, lighting and camera.',
    cmp: () => 'Switch things off to see what they add.',
  };
  function draw() {
    if (!el) return;
    const P = PAGES[S.tab];
    el.classList.toggle('home', !P);
    el.classList.remove('pick');
    if (!P) {
      el.innerHTML =
        '<h1>Firelight demos</h1><p>New things to try before they go in the game.</p><nav>' +
        Object.entries(PAGES)
          .map(([k, p]) => `<button data-k="tab" data-v="${k}"><b>${p.n}</b><span>${p.t}</span></button>`)
          .join('') +
        '</nav>';
      return;
    }
    if (S.tab == 'ember') {
      el.innerHTML = NewEmber.html();
      el.classList.add('pick');
      return;
    }
    if (S.tab == 'watch') {
      el.innerHTML = Watch.html();
      el.classList.toggle('pick', Watch.st.view != 'run');
      return;
    }
    el.innerHTML =
      `<header><button data-k="tab" data-v="home" aria-label="Back to all demos">‹ Back</button><h2>${P.n}</h2></header><div class="tabs">${TABS.map(([k, n]) => chip('sub', k, n, S.sub == k)).join('')}</div><p>${(S.sub == 'tools' ? P.tip : TIPS[S.sub])()}</p>` +
      (P[S.sub] || SUB[S.sub])();
  }
  function open1(v) {
    setNew(0);
    Watch.stop();
    if (v == 'boss') {
      S.tab = 'watch';
      Watch.open();
      stage();
      Watch.boss();
      draw();
      return;
    }
    if (v == 'watch') Watch.open();
    // The mine is its own page, since its map is so much bigger
    if (v == 'mine') {
      location.href = 'mine';
      return;
    }
    S.tab = v;
    S.sub = 'tools';
    S.brawl = 0;
    if (PAGES[v]) {
      S.light = PAGES[v].light;
      S.who = PAGES[v].foes ? 'foes' : 'heroes';
    }
    stage();
  }
  const BIG = {
    people: () => {
      const v = SHOW.bodies ? 0 : 1;
      SHOW.bodies = SHOW.cloth = SHOW.round = SHOW.fill = v;
    },
    rag: () => {
      SHOW.motion = SHOW.motion == 3 ? 2 : 3;
    },
    fire: () => {
      SHOW.fire = SHOW.bend = SHOW.shim = SHOW.carry = SHOW.fire ? 0 : 1;
    },
    smoke: () => {
      SHOW.smoke = SHOW.smoke ? 0 : 1;
    },
    marks: () => {
      const v = SHOW.char || SHOW.crack || SHOW.gore || SHOW.wreck ? 0 : 1;
      SHOW.char = SHOW.crack = SHOW.gore = SHOW.wreck = v;
    },
    every: () => {
      const v = allOn();
      for (const o of v ? [OLD, FOLD, MOLD] : [NEW, FNEW, MNEW]) Object.assign(SHOW, o);
    },
  };
  function tap(k, v) {
    if (k == 'tab') {
      open1(v);
      return;
    }
    if (k == 'ne') {
      NewEmber.go(+v);
      return;
    }
    if (k == 'nw') {
      NewEmber.pick(v);
      draw();
      return;
    }
    if (k == 'rattle') {
      game.shake = 11;
      sfx('boom', game.RW / 2);
      sfx('big', game.RW / 2);
      Alive.rattle(1);
      Alive.glow(1);
      return;
    }
    if (k == 'aba') {
      SHOW.alive = +v;
      stage();
      return;
    }
    if (k == 'killall') {
      game.guests.slice().forEach((u, i) => setTimeout(() => kill(u), i * 160));
      return;
    }
    if (k[0] == 'w' && S.tab == 'watch') {
      Watch.tap(k, v);
      return;
    }
    if (k == 'sub') S.sub = v;
    else if (k == 'mix') {
      S.mix = v;
      const [a, b] = v.split(':');
      if (a == 'marks') S.mtool = b;
      else S.tool = b;
    } else if (k == 'big') BIG[v]();
    else if (k == 'ba') Object.assign(SHOW, v == 'old' ? OLD : NEW);
    else if (k == 'mba') Object.assign(SHOW, v == 'old' ? MOLD : MNEW);
    else if (k == 'fba') Object.assign(SHOW, v == 'old' ? FOLD : FNEW);
    else if (k == 'mtool') S.mtool = v;
    else if (k == 'how') S.how = v;
    else if (k == 'tool') S.tool = v;
    else if (k == 'long') {
      longFight();
      return;
    } else if (k == 'next') {
      const l = all9().filter(u => u.x > 0);
      sel = l[(l.indexOf(sel) + 1) % l.length];
      pop(sel.x, sel.y - 4, nameOf(sel).split(',')[0], '#ffe08a');
    } else if (k == 'walkall') {
      for (const u of all9()) stroll(u);
      return;
    } else if (k == 'out') {
      for (let i = 0; i < burn.length; i++) if (burn[i] > 0) burn[i] = 0.01;
      for (const u of all9()) u.burning = 0;
      return;
    } else if (k == 'again') {
      stage();
      return;
    } else if (k == 'do') {
      for (const u of targets()) DO[v](u);
      return;
    } else if (k == 'motion') SHOW.motion = +v;
    else if (k == 'show') SHOW[v] = SHOW[v] ? 0 : 1;
    else if (k == 'art') game.mode = +v;
    else if (k == 'rich') game.rich = game.rich ? 0 : 1;
    else if (k == 'light' || k == 'who') {
      S[k] = v;
      stage();
      return;
    } else {
      S[k] = S[k] ? 0 : 1;
      if (k == 'close') fit();
      if (k == 'slow') game.rate = S.slow ? 0.25 : 1;
    }
    draw();
  }
  function start(tab) {
    setNew(0);
    S.tab = PAGES[tab] ? tab : 'home';
    if (PAGES[tab]) S.light = PAGES[tab].light;
    SHOW.wreck = SHOW.char = SHOW.crack = SHOW.gore = SHOW.alive = SHOW.ends = SHOW.enter = SHOW.weight = 1;
    document.body.classList.add('demo');
    el = document.createElement('aside');
    el.id = 'dm';
    document.body.append(el);
    const st = document.createElement('style');
    st.textContent =
      `.demo #ex,.demo #fight,.demo #bk,.demo #ttl,.demo #tip,.demo #hud,.demo #tm,.demo #menu,.demo #tags,.demo main>button,.demo #vg,.demo #kit{display:none!important}
.demo main{position:relative!important;inset:auto!important}.demo #dm{flex:none;height:auto;max-height:60%;overflow-y:auto;background:var(--panel);border-top:2px solid var(--line);padding:8px calc(10px + var(--r)) calc(10px + env(safe-area-inset-bottom,0px)) calc(10px + var(--l));touch-action:pan-y;box-sizing:border-box}
.demo #dm:not(.home){height:calc(327px + env(safe-area-inset-bottom,0px))}
#dm header{display:flex;align-items:center;gap:10px}#dm h2{margin:0;font-size:17px;font-weight:600}#dm p{margin:7px 0;color:#ffb27a;font:13px/1.3 ui-monospace,Menlo,Consolas,monospace;min-height:2.6em;display:flex;align-items:center}
#dm button{min-height:44px;padding:3px 5px;font-size:14px;line-height:1.15;color:var(--ink);background:#0e0a0c;border:2px solid var(--line);min-width:0;white-space:normal;margin:0}#dm header button{padding:3px 12px;flex:none}#dm button.act{background:#2a1c1c;border-color:#5a3c34}#dm button[aria-pressed=true]{background:var(--hot);border-color:var(--hot);color:#1a0b06}#dm button:focus-visible{outline:2px solid #ffd27a;outline-offset:1px}#dm button:active{filter:brightness(1.35)}
#dm .g{display:grid;gap:5px;margin-bottom:5px}.g2{grid-template-columns:1fr 1fr}.g3{grid-template-columns:1fr 1fr 1fr}.g4{grid-template-columns:repeat(4,1fr)}#dm .g4 button{font-size:12px;padding:3px 1px}
#dm .tabs{display:grid;grid-template-columns:repeat(5,auto);margin-top:6px;border-bottom:2px solid var(--line)}#dm .tabs button{border:0;background:none;padding:3px 0;font-size:13px;color:var(--dim)}#dm .tabs button[aria-pressed=true]{color:#ffd27a;background:none;box-shadow:inset 0 -3px var(--hot)}
.demo #dm.home{position:fixed;inset:0;max-height:none;border:0;background:rgba(12,8,10,.74);padding:calc(20px + env(safe-area-inset-top,0px)) calc(18px + var(--r)) calc(18px + env(safe-area-inset-bottom,0px)) calc(18px + var(--l));display:flex;flex-direction:column;justify-content:center;align-items:center;z-index:9}
#dm h1{position:static;margin:0;font-size:26px;font-weight:600;color:#ffd9a0;text-shadow:0 0 22px #ff7a2a}#dm.home p{color:var(--ink);min-height:0;text-align:center;margin:6px 0 14px}#dm.home .next{color:var(--dim);margin:14px 0 0}#dm nav{position:static;padding:0;border:0;background:none;display:grid;gap:10px;width:min(100%,900px);grid-template-columns:repeat(auto-fit,minmax(230px,1fr))}#dm nav button{text-align:left;padding:12px 14px;background:rgba(20,13,14,.92)}#dm nav b{display:block;font-size:18px;color:#ffd27a;font-weight:600}#dm nav span{display:block;margin-top:4px;font-size:13px;line-height:1.3;color:var(--ink)}
@media(orientation:portrait){#dm nav{gap:7px}#dm nav button{padding:7px 12px}#dm nav b{font-size:16px}#dm nav span{font-size:12px;margin-top:2px}.demo #dm.home{justify-content:safe center;overflow-y:auto}}
@media(orientation:landscape){.demo{flex-direction:row!important}.demo #dm:not(.home){height:100%;max-height:none;width:min(340px,44%);border-top:0;border-left:2px solid var(--line);padding-left:10px}}
@media(orientation:landscape) and (max-height:350px){#dm p{min-height:0;margin:4px 0}#dm button{min-height:40px}}` +
      Watch.CSS;
    document.head.append(st);
    el.addEventListener('click', e => {
      const b = e.target.closest('button');
      if (b) tap(b.dataset.k, b.dataset.v);
    });
    let dn = null;
    for (const n of ['pointerdown', 'pointermove', 'pointerup', 'pointercancel'])
      cv.addEventListener(
        n,
        e => {
          if (NewEmber.on) return;
          e.stopImmediatePropagation();
          if (S.tab == 'watch') return;
          grabbing(n, e);
          if (n == 'pointerup' && flung) {
            flung = 0;
            dn = null;
            return;
          }
          if (n == 'pointerdown') dn = [e.clientX, e.clientY];
          if (n == 'pointerup' && dn) {
            const r = cv.getBoundingClientRect();
            const k = cv.width / r.width / game.scale;
            const x = (e.clientX - r.left) * k + game.cam[0];
            const y = (e.clientY - r.top) * k + game.cam[1];
            const u = all9()
              .map(u => [Math.hypot(u.x - x, (u.y - 13 - y) * 0.7), u])
              .sort((a, b) => a[0] - b[0])[0];
            if (!PAGES[S.tab]) return;
            if (S.tab == 'deaths') {
              if (u && u[0] < 26) kill(u[1]);
              return;
            }
            if (toolTab() == 'marks') {
              if (u && u[0] < 14 && S.mtool != 'cut' && u[1] != sel && S.mtool != 'bomb') {
                sel = u[1];
                pop(sel.x, sel.y - 4, nameOf(sel).split(',')[0], '#ffe08a');
                draw();
              } else markTool(x, y, u && u[0] < 20 ? u[1] : null);
            } else if (toolTab() == 'fire') {
              if (
                !u ||
                u[0] >= 14 ||
                (['arrow', 'ball', 'light', 'water', 'oil', 'fling', 'wind'].includes(S.tool) &&
                  u[1] == sel) ||
                S.tool == 'arrow'
              )
                useTool(x, y);
              else {
                sel = u[1];
                pop(sel.x, sel.y - 4, nameOf(sel).split(',')[0], '#ffe08a');
                draw();
              }
            } else if (u && u[0] < 22) {
              sel = u[1];
              pop(sel.x, sel.y - 4, nameOf(sel).split(',')[0], '#ffe08a');
              DO.turn(sel);
              draw();
            }
          }
        },
        true,
      );
    addEventListener('resize', () =>
      setTimeout(
        () => (NewEmber.on ? 0 : S.tab == 'watch' && Watch.st.view == 'run' ? Watch.fitCam() : fit()),
        60,
      ),
    );
    stage();
    setInterval(() => {
      if (S.brawl && performance.now() > nextB) {
        nextB = performance.now() + (S.slow ? 2600 : 650);
        brawl();
      }
    }, 100);
  }
  return {
    redraw: draw,
    start,
    tick: cam2,
    S,
    all9,
    tap,
    stage,
    markTool,
    pick: u => {
      sel = u;
    },
  };
})();
