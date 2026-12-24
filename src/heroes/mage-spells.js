// What each of Ember's spells does

import { PAL, spray, twinkle, vfx } from '../art/effects.js';
import { W, WB } from '../art/paint.js';
import { game } from '../core/game.js';
import { sfx } from '../core/sound.js';
import { me } from '../core/state.js';
import { rnd } from '../core/util.js';
import { blocked, clang } from '../enemies/kinds.js';
import { anim, wait } from '../fight/clock.js';
import { og } from '../fight/doors.js';
import { disable, hurt, scorch } from '../fight/hurt.js';
import { push } from '../fight/push.js';
import { los } from '../fight/sight.js';
import { TS, tc, tf } from '../fight/state.js';
import { reveal } from '../fight/turn.js';
import { DIRS, all, close, foes, hotTile, look, near, walk } from '../fight/units.js';
import { T2, cap1 } from '../fight/words.js';
import { BALL, corpseAt, draw2, meltNear, price, raiseIce, rise, wallAt, washed } from './mage.js';
import { fixed, tied } from './rook.js';
import { FOOT, isUp } from '../rooms/tilemap.js';
import { has, soakUp } from '../run/gear.js';
import { boom } from '../run/loot.js';
import { FW, chunk, ci, douse, flash, ice, ignite, say, spill, steam, wet } from '../world/stuff.js';
import { dropBridge, explode, vtRope } from '../world/things.js';
import { flamey } from '../world/walk.js';
import { bolt, dry, freeze, joined, standsIn } from '../world/water.js';

export const CAST = [
  async (x, y, src) => {
    if (src || price(0).c < 6) await draw2(src);
    const a = { x: og().x, y: og().y - 9 };
    const d = Math.hypot(x - a.x, y - a.y);
    const mul = game.hero.hidden == 1 ? 3 : 1;
    reveal();
    let o = null;
    const c0 = vfx('comet', a.x, a.y, 9, { p: 'fire', dir: Math.atan2(y - a.y, x - a.x) });
    await anim(Math.max(0.15, d / 260), k => {
      const X = a.x + (x - a.x) * k;
      const Y = a.y + (y - a.y) * k;
      c0.x = X;
      c0.y = Y;
      spray(X, Y, 2, 20, PAL.fire, { gv: -30, l: 0.7 });
      if (!o) flash.push((o = { x: X, y: Y, i: 2.4 }));
      o.x = X;
      o.y = Y + 9;
      o.i = 2;
    });
    c0.l = 0;
    vfx('ring', x, y + 2, 0.45, { p: 'fire', r: 34 });
    vfx('burst', x, y - 6, 0.7, { p: 'fire', r: 25 });
    for (let i = 0; i < 4; i++)
      vfx('burst', x + rnd(-15, 15), y + rnd(-12, 4), 0.5, {
        p: 'fire',
        r: rnd(7, 11),
        wait: 0.08 + i * 0.06,
      });
    spray(x, y - 4, 46, 115, PAL.fire, { up: 25 });
    flash.push({ x, y, i: 4 });
    game.shake = 6;
    boom(x, y);
    let wetHit = 0;
    for (let v = -12; v <= 12; v += 6)
      for (let u = -12; u <= 12; u += 6)
        if (u * u + v * v < 190) {
          const i = ci(x + u, y + v);
          if (i >= 0 && (wet[i] || ice[i])) wetHit++;
          ignite(x + u, y + v, 0.75, 0, true);
        }
    const got = all().filter(u => near(u, x, y, u.bad ? 25 : 17));
    const direct = got
      .filter(u => u.bad && Math.hypot(u.x - x, u.y - y) < 8)
      .sort((a, b) => Math.hypot(a.x - x, a.y - y) - Math.hypot(b.x - x, b.y - y))[0];
    if (wetHit || got.some(u => u.bad && (u.wet || u.frozen))) {
      game.fogs.push({ x, y, r: 30, n: 2 });
      for (let v = -24; v <= 24; v += 8)
        for (let u = -24; u <= 24; u += 8) {
          const i = ci(x + u, y + v);
          if (i >= 0 && (wet[i] || ice[i])) dry(i);
        }
      steam(x, y, 40);
      meltNear();
      for (const u of got) u.frozen = 0;
      say('Steam fills the air. Nobody can see through it.');
    }
    meltNear();
    for (const u of got) {
      if (u.bad && (Math.hypot(u.x - x, u.y - y) < 7 ? blocked(u, og().x, og().y) : blocked(u, x, y))) {
        clang(u);
        scorch(u);
        continue;
      }
      hurt(
        u,
        u.bad ? (u == direct ? BALL : 3) * mul : 2,
        wetHit
          ? ''
          : T2(
              u,
              'You burned yourself.',
              u == direct ? 'The fireball slams right into %.' : 'The fireball hits %.',
            ),
      );
      scorch(u);
    }
    await wait(0.3);
    for (const o of [...game.props])
      if (o.k == 'barrel' && Math.hypot(o.x - x, o.y - y) < 24) await explode(o);
    if (!game.over && vtRope((x / TS) | 0, (y / TS) | 0)) await dropBridge('The ropes burn through!');
    await wait(0.15);
  },
  async (x, y) => {
    reveal();
    if (Math.hypot(x - og().x, y - og().y) < 10) {
      vfx('splash', og().x, og().y, 0.6, { p: 'water', r: 15 });
      spray(og().x, og().y - 10, 24, 50, PAL.water, { up: 20, gv: 170 });
      game.hero.burning = 0;
      game.hero.booze = 0;
      game.hero.wet = 2;
      douse(og().x, og().y, 14, 0);
      say(
        T2(
          game.hero,
          'You soak yourself. Fire can’t catch on you.',
          '% is soaked. Fire can’t catch on them.',
        ),
      );
      await wait(0.4);
      return;
    }
    const a = Math.atan2(y - og().y, x - og().x);
    const dx = Math.cos(a);
    const dy = Math.sin(a);
    let L = 0;
    while (L < 100) {
      const X = og().x + dx * (L + 4);
      const Y = og().y + dy * (L + 4);
      if (
        X < 8 ||
        Y < WB ||
        X >= game.RW - 8 ||
        Y >= game.RH - 8 ||
        (game.occ[(Y | 0) * W + (X | 0)] > 15 && !(isUp(game.hero) && Y < FOOT))
      )
        break;
      L += 4;
    }
    vfx('jet', og().x + dx * 7, og().y - 5 + dy * 7, 0.62, { p: 'water', dir: a, len: Math.max(8, L - 6) });
    vfx('splash', og().x + dx * L, og().y + dy * L, 0.55, { p: 'water', r: 13, wait: 0.24 });
    await anim(0.4, k => {
      for (let i = 0; i < 4; i++) {
        const q = rnd(0.2, 1) * L * Math.min(1, k * 1.8);
        chunk({
          k: 'drop',
          t: 1,
          x: og().x + dx * q + rnd(-3, 3),
          y: og().y + dy * q + rnd(-2, 2),
          z: rnd(5, 10),
          vx: dx * 110,
          vy: dy * 110,
          vz: rnd(5, 30),
          c: Math.random() < 0.4 ? '#e4f6ff' : '#6fb8e2',
          w: 1,
        });
      }
    });
    for (let q = 14; q <= L; q += 12) douse(og().x + dx * q, og().y + dy * q, 11, 0);
    for (let q = 44; q < L - 6; q += 17) spill(og().x + dx * q, og().y + dy * q, 1, 3, 8);
    if (L > 20) spill(og().x + dx * (L - 8), og().y + dy * (L - 8), 1, 8, 14);
    const along = u => (u.x - og().x) * dx + (u.y - og().y) * dy;
    const hit = all()
      .filter(
        u =>
          u != game.hero &&
          along(u) > 0 &&
          along(u) < L + 10 &&
          Math.abs((u.x - og().x) * dy - (u.y - og().y) * dx) < 10,
      )
      .sort((p, q) => along(q) - along(p));
    const D = DIRS[(Math.round(a / (Math.PI / 4)) + 8) % 8];
    for (const u of hit) {
      if (game.over || u.hp <= 0) continue;
      u.wet = 2;
      u.burning = 0;
      u.booze = 0;
      if (!u.bad) {
        say(cap1(u.n) + ' is soaked. Fire can’t catch on them.');
        continue;
      }
      vfx('splash', u.x, u.y, 0.5, { p: 'water', r: 12 });
      spray(u.x, u.y - 8, 16, 70, PAL.water, { a, w: 0.9, up: 20, gv: 170 });
      say('Soaked. Now shock or freeze ' + u.n + '.');
      await push(u, D[0], D[1], 2);
    }
    await wait(0.3);
  },
  async (x, y) => {
    for (let i = 0; i < 3; i++) flash.push({ x, y, i: 5, w: 1 });
    vfx('star', x, y - 8, 0.6, { p: 'light', r: 48, n: 16, spin: 0.7 });
    vfx('ring', x, y, 0.55, { p: 'light', r: 46 });
    spray(x, y - 8, 34, 120, PAL.light, { gv: 20 });
    twinkle(x, y - 8, 14, 34, 'light');
    game.shake = 2;
    reveal();
    let n = 0;
    let b = 0;
    for (const u of foes())
      if (near(u, x, y, 42) && los({ x, y }, u)) {
        if (disable(u, 'blind')) n++;
        else b++;
      }
    if (n)
      say(
        n > 1
          ? n + ' of them are blinded. Hit them now, or step out of a shadow.'
          : 'Blinded. Hit them now, or use Shadow to step behind them.',
      );
    else if (b) say('They covered their eyes this time.');
    await wait(0.45);
  },
  async () => {
    const from = [game.hero.tx, game.hero.ty];
    const bl = close(
      foes().filter(f => f.blind),
      game.hero,
    );
    if (bl) {
      const o = DIRS.map(([a, b]) => [bl.tx + a, bl.ty + b])
        .filter(([x, y]) => walk(x, y) && !hotTile(x, y))
        .sort(
          (a, b) =>
            Math.hypot(b[0] - game.hero.tx, b[1] - game.hero.ty) -
            Math.hypot(a[0] - game.hero.tx, a[1] - game.hero.ty),
        )[0];
      if (o) {
        const puff = () => {
          for (let i = 0; i < 26; i++)
            game.parts.push({
              x: og().x + rnd(-8, 8),
              y: og().y - 8 + rnd(-10, 10),
              vx: rnd(-12, 12),
              vy: rnd(-14, 4),
              a: 0,
              l: rnd(0.4, 1),
              s: '#120c1c',
              z: 3,
            });
          vfx('burst', og().x, og().y - 9, 0.55, { p: 'dark', r: 15 });
          vfx('swirl', og().x, og().y - 6, 0.5, { r: 24 });
          spray(og().x, og().y - 9, 14, 45, PAL.dark, { gv: -40 });
        };
        puff();
        await wait(0.2);
        game.hero.tx = o[0];
        game.hero.ty = o[1];
        og().x = tc(o[0]);
        og().y = tf(o[1]);
        puff();
        game.foe = bl;
        look(game.hero, bl.x - og().x, bl.y - og().y);
        game.hero.hidden = 1;
        game.hero.seen = from;
        game.lamp = 0;
        say(
          T2(
            game.hero,
            'You step out of their shadow. Your next attack does triple.',
            '% steps out of their shadow. The next attack does triple.',
          ),
        );
        await wait(0.4);
        return;
      }
    }
    vfx('swirl', og().x, og().y - 4, 0.75, { r: 38 });
    vfx('burst', og().x, og().y - 9, 0.6, { p: 'dark', r: 17, wait: 0.3 });
    vfx('ring', og().x, og().y, 0.5, { p: 'dark', r: 30, wait: 0.3 });
    for (const l of game.lights)
      if (l.on && flamey(l) && Math.hypot(l.x - og().x, l.y - og().y) < 72) {
        l.on = false;
        for (let i = 0; i < 5; i++)
          game.parts.push({
            x: l.x,
            y: l.y - l.z,
            vx: rnd(-4, 4),
            vy: rnd(-14, -5),
            a: 0,
            l: rnd(0.8, 1.6),
            s: '#1c1626',
            z: 2,
          });
      }
    for (let i = 0; i < 46; i++)
      game.parts.push({
        x: og().x + rnd(-14, 14),
        y: og().y - 8 + rnd(-12, 12),
        vx: rnd(-9, 9),
        vy: rnd(-12, 2),
        a: 0,
        l: rnd(0.6, 1.6),
        s: '#120c1c',
        z: rnd(2, 4),
      });
    game.hero.hidden = 1;
    game.hero.seen = [game.hero.tx, game.hero.ty];
    game.lamp = 0;
    say(
      T2(
        game.hero,
        'You vanish. Your next attack does triple damage.',
        '% vanishes. The next attack does triple damage.',
      ),
    );
    await wait(0.5);
  },
  async (x, y) => {
    reveal();
    const pool = joined(x, y);
    const hit = foes().filter(u => near(u, x, y, 17) || standsIn(u, pool));
    const mine = standsIn(game.hero, pool);
    const c0 = vfx('lance', og().x, og().y - 9, 9, { dir: Math.atan2(y - 4 - og().y + 9, x - og().x) });
    await anim(0.22, k => {
      c0.x = og().x + (x - og().x) * k;
      c0.y = og().y - 9 + (y - og().y + 5) * k;
      spray(c0.x, c0.y, 2, 16, PAL.ice, { gv: 20, l: 0.7 });
    });
    c0.l = 0;
    vfx('flake', x, y + 1, 0.8, { r: 26 });
    vfx('crystals', x, y + 4, 0.85, { r: 17, n: 9 });
    vfx('burst', x, y - 5, 0.4, { p: 'ice', r: 15 });
    spray(x, y - 6, 30, 95, PAL.ice, { up: 20, gv: 140 });
    twinkle(x, y - 4, 12, 24, 'ice');
    {
      let i = 0;
      for (const q of pool)
        if (i++ % 9 == 4)
          vfx('crystals', (q % FW) * 8 + 4, ((q / FW) | 0) * 8 + 6, 0.7, {
            r: 6,
            n: 3,
            h: 0.55,
            wait: 0.05 + i * 0.004,
          });
    }
    flash.push({ x, y, i: 2.4, w: 2 });
    for (const i of pool) freeze(i);
    for (let i = 0; i < 30; i++)
      game.parts.push({
        x: x + rnd(-18, 18),
        y: y + rnd(-14, 10),
        vx: rnd(-8, 8),
        vy: rnd(-16, -2),
        a: 0,
        l: rnd(0.5, 1.3),
        s: '#e8f8ff',
        z: 1,
      });
    for (const u of hit) {
      if (game.over) break;
      u.burning = 0;
      if (u.wet || standsIn(u, pool)) {
        u.wet = 0;
        hurt(u, 1);
        if (!game.over && u.hp > 0)
          say(
            disable(u, 'frozen')
              ? 'Frozen solid. Shatter ' + u.n + ' with a strike.'
              : cap1(u.n) + ' was braced and tears free of the ice.',
          );
      } else {
        hurt(u, 1, cap1(u.n) + ' is chilled and slowed. Soak them first to freeze them.');
        u.slow = 1;
      }
    }
    if (!hit.length)
      say(
        pool.size ? 'The puddle freezes. Anyone shoved onto it slides.' : 'Frost needs water to work with.',
      );
    if (mine) say(T2(game.hero, 'The ice is under you too.', 'The ice is under % too.'));
    await wait(0.4);
  },
  async (x, y) => {
    const mul = game.hero.hidden == 1 ? 3 : 1;
    reveal();
    const t = close(
      all().filter(u => u != game.hero && near(u, x, y, 17)),
      { x, y },
    );
    const pool = joined(x, y);
    if (t) for (const i of joined(t.x, t.y)) pool.add(i);
    vfx('star', x, y - (t ? 9 : 0), 0.4, { p: 'bolt', r: 24, n: 10 });
    vfx('ring', x, y, 0.4, { p: 'bolt', r: 24 });
    spray(x, y - 6, 34, 125, PAL.bolt, { up: 15, gv: 120 });
    for (let i = 0; i < 3; i++) {
      bolt(og().x, og().y - 10, x, y - (t ? 9 : 0));
      flash.push({ x, y, i: 3.4, w: 2 });
      game.shake = 3;
      await wait(0.09);
    }
    const cells = [...pool];
    if (cells.length) {
      for (let i = 0; i < cells.length; i += 2) {
        const a = cells[i];
        const b = cells[(Math.random() * cells.length) | 0];
        if (Math.hypot((a % FW) - (b % FW), ((a / FW) | 0) - ((b / FW) | 0)) < 5)
          bolt((a % FW) * 8 + 4, ((a / FW) | 0) * 8 + 4, (b % FW) * 8 + 4, ((b / FW) | 0) * 8 + 4, 0.45);
        if (i % 8 == 0) flash.push({ x: (a % FW) * 8 + 4, y: ((a / FW) | 0) * 8 + 4, i: 1.4, w: 2 });
      }
    }
    const hit = all().filter(u => u == t || standsIn(u, pool));
    for (const u of hit) {
      if (game.over) break;
      if (u == me && has('coat')) {
        soakUp(2);
        continue;
      }
      if (!u.bad) {
        hurt(u, 3, T2(u, 'You were standing in the same water.', '% was standing in the same water.'));
        continue;
      }
      const w = u.wet || standsIn(u, pool);
      hurt(
        u,
        Math.max(u == t ? 2 * mul : 0, w ? 4 : 0),
        w ? 'The water carries it. Stunned!' : 'A small shock. It hits far harder if they’re wet.',
      );
      if (w && !game.over) disable(u, 'stun');
      const kin = tied(u);
      if (kin && !fixed(kin) && !game.over && !hit.includes(kin) && kin.hp > 0) {
        bolt(u.x, u.y - 9, kin.x, kin.y - 9, 0.4);
        hurt(kin, w ? 3 : 1, 'It runs down the chain.');
        if (w && !game.over) disable(kin, 'stun');
      }
    }
    if (!hit.length && !pool.size) say('The bolt hits nothing.');
    await wait(0.45);
  },
  async (x, y) => {
    reveal();
    const a = Math.atan2(y - og().y, x - og().x);
    const [dx, dy] = DIRS[(Math.round(a / (Math.PI / 4)) + 8) % 8];
    const hit = all()
      .filter(washed)
      .sort((p, q) => (q.tx - p.tx) * dx + (q.ty - p.ty) * dy);
    game.shake = 5;
    for (const u of hit) {
      vfx('wave', u.x - dx * 12, u.y - dy * 10 + 2, 0.7, { dx, dy });
      vfx('splash', u.x, u.y, 0.6, { p: 'tide', r: 14, wait: 0.12 });
    }
    await anim(0.45, k => {
      for (let i = 0; i < 5; i++) {
        const u = hit[(Math.random() * hit.length) | 0];
        const q = rnd(-26, 14);
        chunk({
          k: 'drop',
          t: 1,
          x: u.x + dx * q + rnd(-12, 12),
          y: u.y + dy * q + rnd(-7, 7),
          z: rnd(1, 9),
          vx: dx * rnd(90, 170),
          vy: dy * rnd(90, 170),
          vz: rnd(10, 55),
          c: Math.random() < 0.4 ? '#e4fffb' : '#4fd0c0',
          w: Math.random() < 0.3 ? 2 : 1,
        });
      }
    });
    say(
      hit.length > 1
        ? 'The water rises and takes ' + hit.length + ' of them.'
        : 'The water rises and takes ' + (hit[0] == me ? 'you' : hit[0].n) + '.',
    );
    for (const u of hit) {
      if (game.over || u.hp <= 0) continue;
      u.wet = 2;
      u.burning = 0;
      u.booze = 0;
      await push(u, dx, dy, 2);
    }
    await wait(0.3);
  },
  async (x, y) => {
    reveal();
    for (const [X, Y] of wallAt(x, y)) {
      raiseIce(X, Y);
      vfx('crystals', tc(X), tf(Y) + 3, 0.5, { r: 9, n: 6 });
      vfx('ring', tc(X), tf(Y), 0.35, { p: 'ice', r: 16 });
      spray(tc(X), tf(Y) - 6, 14, 70, PAL.ice, { up: 35, gv: 170 });
      twinkle(tc(X), tf(Y) - 8, 4, 9, 'ice');
      sfx('wall', tc(X));
      game.shake = 2;
      await wait(0.09);
    }
    say('A wall of ice blocks the way and the view.');
    await wait(0.25);
  },
  async (x, y) => {
    reveal();
    await rise(corpseAt(x, y));
  },
];
