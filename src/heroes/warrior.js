// Bram: every hit the shield stops makes the next swing bigger

import { PAL, dot, spray, vfx } from '../art/effects.js';
import { SP, skin } from '../art/sprites.js';
import { game } from '../core/game.js';
import { ox } from '../core/loop.js';
import { beat, sfx } from '../core/sound.js';
import { me } from '../core/state.js';
import { rnd } from '../core/util.js';
import { blocked, clang } from '../enemies/kinds.js';
import { plan } from '../enemies/plan.js';
import { aimAt } from '../fight/aim.js';
import { anim, wait } from '../fight/clock.js';
import { doorOut, warp } from '../fight/doors.js';
import { disable, hurt, pop } from '../fight/hurt.js';
import { LAUNCH, flight1 } from '../fight/launch.js';
import { push, rail, slide, vt } from '../fight/push.js';
import { TS, tc, tf } from '../fight/state.js';
import { doAct, endTurn, reveal } from '../fight/turn.js';
import { DIRS, along, at, foes, gap, hotTile, look, pals, unitAt, walk } from '../fight/units.js';
import { cap1 } from '../fight/words.js';
import { CLS } from './heroes.js';
import { imbHit } from './mage.js';
import { theirs } from '../run/strangers.js';
import { B, hud } from '../ui/hud.js';
import { tapped } from '../ui/targets.js';
import { flash, say, shards } from '../world/stuff.js';

skin(
  63,
  {
    ...SP,
    h: [176, 96, 44],
    H: [226, 146, 72],
    s: [240, 196, 158],
    r: [196, 60, 40],
    R: [250, 120, 70],
    c: [92, 98, 116],
    C: [150, 160, 182],
    b: [96, 62, 36],
    g: [250, 206, 110],
    l: [64, 58, 74],
    o: [72, 48, 34],
  },
  (q, i) => (i == 8 || i == 9 ? q.replace(/^(\.*)kc/, '$1kC').replace(/ck(\.*)$/, 'Ck$1') : q),
);
const RAGE = 12;
const CHARGE = 5;
// Shield up: every bit of damage to Bram goes into Payback, from any side. Cover shares that with one friend, while they stay side by side
export const guardOf = (u, x, y) =>
  game.team.find(
    w =>
      w.cls == 'warrior' &&
      w.brace != null &&
      w.hp > 0 &&
      !w.hang &&
      (w == u || (w.cov == u && gap(w, u.tx, u.ty) <= 1)),
  );
export function shieldHit(w, u, n) {
  if (n) n++;
  w.rage = Math.min(RAGE, (w.rage || 0) + n);
  const a = w.brace;
  const x = w.x + Math.cos(a) * 9;
  const y = w.y - 9 + Math.sin(a) * 6;
  sfx('clang', w.x);
  pop(w.x, w.y, n ? 'Blocked, +' + n : 'Blocked', '#ffd27a', 1);
  spray(x, y, 18, 90, PAL.light, { a, w: 1.2, gv: 120 });
  flash.push({ x: w.x, y: w.y, i: 2, w: 1 });
  game.shake = Math.max(game.shake, 3);
  say(
    u == w
      ? 'Bram takes it on the shield. ' + (n ? 'Payback goes up by ' + n + '.' : '')
      : 'Bram’s shield stops the hit on ' +
          (u == me ? 'you' : u.n) +
          '.' +
          (n ? ' Payback goes up by ' + n + '.' : ''),
  );
  hud();
}
export const arcHit = (w, A, f) => {
  if (f.hang) return gap(f, w.tx, w.ty) <= 1;
  const d = Math.hypot(f.x - w.x, f.y - w.y);
  let q = Math.atan2(f.y - w.y, f.x - w.x) - A;
  q = Math.atan2(Math.sin(q), Math.cos(q));
  return d < 38 && Math.abs(q) < 1.05;
};
export const wedge = (x, y, A, r, w, c, a) => {
  ox.fillStyle = c;
  for (let v = -r; v <= r; v += 2)
    for (let u = -r; u <= r; u += 2) {
      const d = Math.hypot(u, v);
      if (d > r || d < 7) continue;
      let q = Math.atan2(v, u) - A;
      q = Math.atan2(Math.sin(q), Math.cos(q));
      if (Math.abs(q) > w) continue;
      const e = d > r - 3 || Math.abs(q) > w - 0.09;
      if (!e && (u + v) & 3) continue;
      ox.globalAlpha = e ? a * 1.6 : a;
      ox.fillRect((x + u) | 0, (y + v * 0.92) | 0, e ? 2 : 1, e ? 2 : 1);
    }
  ox.globalAlpha = 1;
};
const shieldArt = (w, t) => {
  wedge(w.x, w.y - 2, 0, 19, 3.2, '#ffd27a', 0.3 + 0.06 * Math.sin(t * 4));
  const u = w.cov;
  if (u && u.hp > 0 && gap(w, u.tx, u.ty) <= 1) wedge(u.x, u.y - 2, 0, 16, 3.2, '#7ab8ff', 0.25);
};
const snap8 = A => (Math.round(A / (Math.PI / 4)) * Math.PI) / 4;
// Which way is most of the trouble coming from?
const worst = (x, y) => {
  let b = null;
  for (let i = 0; i < 8; i++) {
    const A = (i * Math.PI) / 4;
    const n = foes().reduce((n, f) => {
      if (f.hang || f.stun || f.frozen || f.blind) return n;
      let q = Math.atan2(f.y - y, f.x - x) - A;
      q = Math.atan2(Math.sin(q), Math.cos(q));
      return (
        n + (Math.abs(q) < 1.35 ? ((f.plan && f.plan.dmg) || 1) / (1 + Math.hypot(f.x - x, f.y - y) / 80) : 0)
      );
    }, 0);
    if (!b || n > b[0]) b = [n, A];
  }
  return b[1];
};
export function brace() {
  if (game.hero.brace != null) {
    say('The shield is already up.');
    return;
  }
  doAct(async () => {
    const w = game.hero;
    w.brace = snap8(worst(w.x, w.y));
    w.ap = w.left = 0;
    look(w, Math.cos(w.brace), Math.sin(w.brace));
    sfx('clang', w.x);
    game.shake = 2;
    vfx('ring', w.x, w.y, 0.35, { p: 'light', r: 22 });
    say('Bram digs in behind the shield. Every hit now goes into Payback.');
    await wait(0.3);
  }).then(doneNow);
}
// Shield and Cover end his turn. If nobody else has anything left to do, that's everyone's turn
const doneNow = () => {
  if (!game.over && !game.lock && !theirs && !pals().some(u => u.ap > 0)) endTurn();
};
export function payback(A) {
  doAct(async () => {
    const w = game.hero;
    const n = 2 + (w.rage || 0);
    const big = n > 7;
    const heavy = w.rage > 0;
    const c = Math.cos(A);
    const s = Math.sin(A);
    const a = w.x;
    const b = w.y;
    const hit = foes()
      .filter(f => arcHit(w, A, f))
      .sort((p, q) => gap(q, w.tx, w.ty) - gap(p, w.tx, w.ty));
    reveal();
    look(w, c, s);
    w.brace = null;
    if (big) {
      say('Here it comes.');
      await anim(0.35, k => {
        w.x = a - c * 5 * k;
        w.y = b - s * 4 * k;
        if (Math.random() < 0.7)
          game.parts.push({
            x: w.x + rnd(-12, 12),
            y: w.y - rnd(0, 20),
            vx: 0,
            vy: -24,
            a: 0,
            l: 0.4,
            s: '#ffd27a',
            z: 1,
          });
      });
    }
    sfx('whoosh', w.x);
    swings.push({ x: a, y: b, A, t: 0, n });
    await anim(0.13, k => {
      w.x = a + c * 8 * k;
      w.y = b + s * 6 * k;
    });
    w.rage = 0;
    game.shake = Math.min(14, 3 + n);
    sfx(big ? 'boom' : 'big', w.x);
    if (big) {
      beat(0.7, w.x, w.y);
      flash.push({ x: a + c * 20, y: b + s * 16, i: 5, w: 1 });
    }
    spray(a + c * 20, b - 6 + s * 16, 20 + n * 4, 70 + n * 9, PAL.light, { a: A, w: 1.1 });
    for (const f of hit) {
      if (game.over || f.hp <= 0) continue;
      if (blocked(f, w.x, w.y)) {
        if (!heavy) {
          clang(f);
          continue;
        }
        f.open = 1;
        sfx('clang', f.x);
        pop(f.x, f.y - 14, 'Guard broken!', '#ffd27a', 1);
      }
      if (f.frozen) {
        f.frozen = 0;
        sfx('shatter', f.x);
        shards(f.x, f.y, 8, ['#e8f8ff', '#a8d8ee', '#ffffff'], 34);
        hurt(f, n + 4, 'The ice shatters!');
      } else hurt(f, n, big ? 'All of it, straight back.' : 'Bram swings wide.');
      imbHit(w, f);
      if (!game.over && f.hp > 0 && !f.hang)
        await push(f, ...DIRS[(Math.round(A / (Math.PI / 4)) + 8) % 8], big ? 2 : 1);
    }
    if (!hit.length) say('Nothing there but air.');
    await anim(0.12, k => {
      w.x = a + c * 8 * (1 - k);
      w.y = b + s * 6 * (1 - k);
    });
    w.x = a;
    w.y = b;
    await wait(0.15);
  });
}
// How far a charge runs, and who's at the end of it
export function chargeLine(w, A0) {
  let A = A0;
  let dx = 0;
  let dy = 0;
  let via = 0;
  const p = [];
  let x = w.tx;
  let y = w.ty;
  for (let i = 0; i < CHARGE; i++) {
    if (A != null) [dx, dy] = along(A, i);
    const X = x + dx;
    const Y = y + dy;
    const v = unitAt(X, Y, w);
    if (v) return { p, v, dx, dy, via, A };
    if (!walk(X, Y) || vt(X, Y) || hotTile(X, Y) || rail(x, y, X, Y)) return { p, dx, dy, via, A, wall: 1 };
    p.push([X, Y]);
    x = X;
    y = Y;
    const o = !via && doorOut(X, Y);
    if (o && !unitAt(o.tx, o.ty, w)) {
      via = p.length;
      A = null;
      [dx, dy] = DIRS[o.A];
      x = o.tx;
      y = o.ty;
      p.push([x, y]);
    }
  }
  return { p, dx, dy, via, A };
}
const ramInto = q => slide(q.v, q.dx, q.dy, 2, 0, q.A ?? undefined);
// Which way to run to hit this one: straight at them, or a hair to either side
function chargeAt(w, f) {
  if (f.hang) return null;
  const A = Math.atan2(f.y - w.y, f.x - w.x);
  for (const d of [0, 0.05, -0.05, 0.1, -0.1, 0.16, -0.16, 0.22, -0.22]) {
    const q = chargeLine(w, A + d);
    if (q.v == f && !q.via) return A + d;
  }
  return null;
}
export function charge(A) {
  if (game.hero.ran) {
    say('Bram needs a turn to get going again.');
    return;
  }
  const w = game.hero;
  const q = chargeLine(w, A);
  if (!q.p.length && !q.v) {
    say('No room to run that way.');
    return;
  }
  if (q.v && !q.v.bad && !q.p.length) {
    say((q.v == me ? 'You’re' : q.v.n + ' is') + ' right there.');
    return;
  }
  doAct(async () => {
    reveal();
    w.brace = null;
    w.ran = 1;
    if (q.via) {
      const [X, Y] = q.p[q.via - 1];
      const a = w.x;
      const b = w.y;
      look(w, tc(X) - a, tf(Y) - b);
      sfx('whoosh', a);
      await anim(0.05 + 0.05 * q.via, k => {
        w.x = a + (tc(X) - a) * k;
        w.y = b + (tf(Y) - b) * k;
        w.f = ((k * 6) | 0) % 2 ? 1 : 2;
      });
      w.tx = X;
      w.ty = Y;
      await warp(w, ...q.p[q.via]);
    }
    if (q.A != null) {
      q.dx = Math.cos(q.A);
      q.dy = Math.sin(q.A);
    }
    look(w, q.dx, q.dy);
    sfx('whoosh', w.x);
    const a = w.x;
    const b = w.y;
    const e = q.p[q.p.length - 1] || [w.tx, w.ty];
    await anim(0.06 + 0.055 * (q.p.length - q.via), k => {
      w.x = a + (tc(e[0]) - a) * k * k;
      w.y = b + (tf(e[1]) - b) * k * k;
      w.f = ((k * 6) | 0) % 2 ? 1 : 2;
      game.parts.push({
        x: w.x + rnd(-4, 4),
        y: w.y,
        vx: -q.dx * 20,
        vy: -q.dy * 20 - 6,
        a: 0,
        l: 0.4,
        s: '#8a7a6a',
        z: 2,
      });
    });
    w.f = 0;
    w.tx = e[0];
    w.ty = e[1];
    w.x = tc(e[0]);
    w.y = tf(e[1]);
    const f = q.v;
    if (!f || !f.bad) {
      say(f ? 'Bram pulls up beside ' + (f == me ? 'you' : f.n) + '.' : 'Bram thunders across the room.');
      await wait(0.15);
      return;
    }
    game.shake = 7;
    sfx('big', w.x);
    f.open = 1;
    hurt(f, 1, 'Shield first, straight into ' + f.n + '.');
    imbHit(w, f);
    if (game.over || f.hp <= 0) return;
    const z = await push(f, q.dx, q.dy, 2, 0, q.A ?? undefined);
    if (z && z.hit && !game.over && f.hp > 0 && !f.hang && z.hit != 'drop' && disable(f, 'stun')) {
      pop(f.x, f.y - 10, 'Stunned', '#ffe08a');
      say(cap1(f.n) + ' hits it hard and stays down.');
    }
    if (z && z.hit == 'body' && !game.over && z.v.bad && z.v.hp > 0 && disable(z.v, 'stun'))
      pop(z.v.x, z.v.y - 10, 'Stunned', '#ffe08a');
    await wait(0.2);
  });
}
// Everybody hears it and turns on Bram. Fighters run at him, twice as fast as usual; archers and summoners aim at him from where they are
export function taunt() {
  const w = game.hero;
  const l = foes().filter(f => !f.hang && f.kind != 'boss');
  if (!l.length) {
    say('Nobody left to shout at.');
    return;
  }
  doAct(async () => {
    reveal();
    w.guard = 1;
    sfx('bell', w.x);
    sfx('clang', w.x);
    vfx('ring', w.x, w.y - 6, 0.8, { p: 'light', r: 170 });
    game.shake = 6;
    const keep = game.hero;
    let n = 0;
    let hit = 0;
    for (const f of l) {
      f.dozing = 0;
      if (f.plan && f.plan.k == 'robbed') continue;
      game.foe = f;
      const p0 = f.plan;
      f.mad = 1;
      game.tauntBy = w;
      plan();
      game.tauntBy = null;
      game.hero = keep;
      if (f.plan && f.plan.tg == w) {
        n++;
        if (f.plan.k != 'advance') hit++;
        pop(f.x, f.y - 10, 'At Bram!', '#ff8a78');
      } else {
        f.mad = 0;
        if (!f.plan) f.plan = p0;
      }
    }
    game.hero = keep;
    say(
      !n
        ? 'They hear it, but can’t get to Bram.'
        : (n == 1
            ? 'They’re'
            : n == 2
              ? 'Both of them are'
              : (n == l.length ? 'All ' : '') + n + ' of them are') +
            ' after Bram now' +
            (hit < n ? (hit ? ', and ' + hit + ' can hit this turn.' : ', but nobody can hit yet.') : '.'),
    );
    await wait(0.35);
  });
}
export let swings = [];
export function cover(u) {
  const w = game.hero;
  if (!u || u.hp <= 0 || u.hang || Math.hypot(u.x - w.x, u.y - w.y) > 112) {
    say('Too far to get there.');
    return;
  }
  const A = worst(u.x, u.y);
  const o = DIRS.map(([a, b]) => [u.tx + a, u.ty + b])
    .filter(([x, y]) => (walk(x, y) || at(w, x, y)) && !hotTile(x, y) && !vt(x, y))
    .map(([x, y]) => {
      let q = Math.atan2(tf(y) - u.y, tc(x) - u.x) - A;
      return [x, y, Math.abs(Math.atan2(Math.sin(q), Math.cos(q)))];
    })
    .sort((a, b) => a[2] - b[2])[0];
  if (!o) {
    say('No room next to them.');
    return;
  }
  game.spell = -1;
  doAct(async () => {
    reveal();
    const a = w.x;
    const b = w.y;
    sfx('whoosh', a);
    await anim(0.26, k => {
      w.x = a + (tc(o[0]) - a) * k;
      w.y = b + (tf(o[1]) - b) * k - Math.sin(k * 3.14) * 9;
    });
    w.tx = o[0];
    w.ty = o[1];
    w.x = tc(o[0]);
    w.y = tf(o[1]);
    w.cov = u;
    w.ap = w.left = 0;
    w.brace = snap8(Math.atan2(w.y - u.y, w.x - u.x));
    look(w, Math.cos(w.brace), Math.sin(w.brace));
    sfx('clang', w.x);
    game.shake = 3;
    vfx('ring', w.x, w.y, 0.35, { p: 'light', r: 22 });
    say('Bram lands in front of ' + (u == me ? 'you' : u.n) + ', shield up.');
    await wait(0.25);
  }).then(doneNow);
}
const COVER = 30;
const swingAt = (w, f) => {
  const A = Math.atan2(f.y - w.y, f.x - w.x);
  return arcHit(w, A, f) ? A : null;
};
CLS.warrior = {
  pow: 1.32,
  n: 'Bram',
  role: 'Warrior',
  hp: 12,
  row: 63,
  c: '#ffd27a',
  tool: 'the sword',
  big: 'Every hit the shield stops makes the next swing bigger.',
  how: '<p><b>Shield</b> Ends Bram’s turn. Until his next one, anything that would hurt him goes into Payback instead, from any side.</p><p><b>Payback</b> Tap who to swing at, or pull back and let go. One wide swing: 2 damage, plus everything the shield soaked up, and 1 more for each hit. Once it’s soaked up a hit, it breaks enemy shields too. It keeps until you use it.</p><p><b>Taunt</b> The whole room turns on Bram. Fighters run at him, twice as fast as usual. Archers and summoners aim at him instead. Follow it with Shield, then Payback.</p><p><b>Charge</b> Tap someone in range, or pull back and let go to run any way you like. Slams into whoever’s there. If they hit something, they’re stunned. Once a turn.</p><p><b>Cover</b> Jump to a friend with the shield up. Ends Bram’s turn. While you’re side by side, hits meant for either of you land on the shield.</p>',
  init: u => {
    u.rage = 0;
    u.brace = null;
    u.ran = 0;
  },
  turn: u => {
    for (const f of game.mob) f.mad = 0;
    u.brace = null;
    u.ran = 0;
    u.cov = null;
  },
  str: () => 2,
  friends: 1,
  up: u =>
    'Bram is up. ' +
    (u.rage ? 'Payback is worth ' + (2 + u.rage) + '.' : 'Let them hit the shield, then hit back.'),
  st: u =>
    [u.brace != null && 'shield up', u.rage && 'payback worth ' + (2 + u.rage)].filter(Boolean).join(', '),
  hud(no) {
    const n = 2 + (game.hero.rage || 0);
    const k = game.kickO && game.kickO.k;
    const al = pals().length > 1;
    B(0, 'Shield', 'ends turn', 0, 0, game.hero.brace != null ? '#ffd27a' : '');
    B(1, 'Payback', n + ' damage', 0, k == 'pay', game.hero.rage > 2 ? '#ffd27a' : '');
    B(4, 'Charge', game.hero.ran ? 'next turn' : '1 + slam', game.hero.ran, k == 'charge');
    B(5, 'Taunt', game.hero.guard ? 'done' : 'come here', game.hero.guard);
    if (al) B(2, 'Cover', 'ends turn', 0, game.spell == COVER);
  },
  arm(i) {
    if (i == 0) brace();
    else if (i == 1)
      aimAt(
        {
          hint: 'Tap who to swing at. Or pull back anywhere and let go.',
          mark: u =>
            u.bad && swingAt(game.hero, u) != null
              ? !game.hero.rage && blocked(u, game.hero.x, game.hero.y)
                ? 'swing, blocked'
                : 'swing, ' + (2 + (game.hero.rage || 0))
              : '',
          tap: f => {
            const A = swingAt(game.hero, f);
            if (A == null) say('Too far for a swing. Get closer.');
            return A;
          },
          says: A => {
            const l = foes().filter(f => arcHit(game.hero, A, f));
            const n = 2 + (game.hero.rage || 0);
            const off = l.filter(f => {
              const q = flight1(f, n);
              return q && q.hit == 'fall';
            }).length;
            const bl = !game.hero.rage && l.length && l.every(f => blocked(f, game.hero.x, game.hero.y));
            return bl
              ? 'Their shield stops it. Take a hit on yours first, and Payback breaks right through.'
              : l.length
                ? n +
                  ' damage to ' +
                  l.map(f => f.n).join(' and ') +
                  '.' +
                  (off ? ' Off the edge!' : n >= LAUNCH ? ' Sends them flying.' : '')
                : 'That hits nobody.';
          },
          draw: (A, t) => {
            wedge(
              game.hero.x,
              game.hero.y - 2,
              A,
              38,
              1.05,
              foes().some(f => arcHit(game.hero, A, f)) ? '#ff8a3a' : '#c8b898',
              0.4 + 0.1 * Math.sin(t * 6),
            );
          },
          go: payback,
        },
        'pay',
      );
    else if (i == 4)
      aimAt(
        {
          hint: 'Tap who to charge. Or pull back anywhere and let go.',
          mark: u => {
            const A = u.bad ? chargeAt(game.hero, u) : null;
            if (A == null) return '';
            const z = ramInto(chargeLine(game.hero, A));
            return z.hit == 'fall' ? 'charge, over the edge' : z.hit ? 'charge, stun' : 'charge, 1';
          },
          tap: f => {
            const A = chargeAt(game.hero, f);
            if (A == null)
              say(
                gap(f, game.hero.tx, game.hero.ty) > CHARGE
                  ? 'Too far to charge. Get closer.'
                  : 'There’s no clear run at them from here.',
              );
            return A;
          },
          says: A => {
            const q = chargeLine(game.hero, A);
            if (!q.v) return q.p.length ? 'Runs ' + q.p.length + ' spots.' : 'No room that way.';
            if (!q.v.bad) return 'Stops beside ' + (q.v == me ? 'you' : q.v.n) + '.';
            const z = ramInto(q);
            return (
              (q.via ? 'Through the door. ' : '') +
              '1 damage, and slams ' +
              q.v.n +
              (z.hit == 'fall'
                ? ' over the edge!'
                : z.hit == 'drop'
                  ? ' off the balcony!'
                  : z.hit == 'fire' || z.hit == 'lava' || z.hit == 'hearth'
                    ? ' into the fire!'
                    : z.hit
                      ? ' into something. Stunned!'
                      : ' back 2.')
            );
          },
          draw: (A, t) => {
            const q = chargeLine(game.hero, A);
            const c = q.v && q.v.bad ? '#ff8a3a' : '#ffd27a';
            for (const [x, y] of [...q.p, ...(q.v ? [[q.v.tx, q.v.ty]] : [])]) {
              ox.globalAlpha = 0.3 + 0.1 * Math.sin(t * 6);
              ox.fillStyle = c;
              ox.fillRect(x * TS + 1, y * TS + 1, TS - 2, TS - 2);
            }
            if (q.v && q.v.bad)
              for (const [x, y] of ramInto(q).path) {
                ox.globalAlpha = 0.25;
                ox.fillStyle = '#5ab4ff';
                ox.fillRect(x * TS + 3, y * TS + 3, TS - 6, TS - 6);
              }
          },
          go: charge,
        },
        'charge',
      );
    else if (i == 5) taunt();
    else if (i == 2) {
      const o = pals().filter(u => u != game.hero);
      if (o.length == 1) cover(o[0]);
      else {
        game.spell = game.spell == COVER ? -1 : COVER;
        if (game.spell == COVER) say('Tap who to protect.');
        hud();
      }
    }
  },
  tap(f, x, y) {
    const u = tapped(
      pals().filter(u => u != game.hero),
      x,
      y,
    );
    u ? cover(u) : say('Tap a friend.');
  },
  says: u => (u.bad ? '' : 'cover'),
  range: () => 112,
  back: 1,
  gear(u, x, y) {
    dot(x, y + 2, 1, 3, '#4a3020');
    dot(x - 1, y + 1, 3, 1, '#d8a840');
    dot(x, y - 8, 1, 9, '#f0f4f8');
    dot(x + 1, y - 7, 1, 8, '#9aa2ac');
  },
  over(u, list, t) {
    swings = swings.filter(q => (q.t += 0.016) < 0.3);
    for (const q of swings)
      list.push({
        y: 998,
        f: () => {
          const k = q.t / 0.3;
          const R1 = 22 + q.n;
          for (let i = 0; i < 26; i++) {
            const e = i / 26;
            if (e > k * 1.8 || e < k * 1.4 - 0.5) continue;
            const a = q.A - 1.15 + 2.3 * e;
            const z = q.n > 8 ? 4 : 3;
            for (const [r, c] of [
              [R1, '#fffbe8'],
              [R1 - 4, '#ffd27a'],
              [R1 - 9, '#dc9c20'],
            ])
              dot(q.x + Math.cos(a) * r - z / 2, q.y - 7 + Math.sin(a) * r * 0.8 - z / 2, z, z, c);
          }
        },
      });
    const A = u.brace != null ? u.brace : (u.fa || 0) * 0.785;
    const on = u.brace != null;
    const c = Math.cos(A);
    const s = Math.sin(A);
    const w = Math.abs(c) > 0.9 ? 4 : Math.abs(c) > 0.3 ? 7 : 10;
    const h = on ? 13 : 9;
    list.push({
      y: u.y + (s >= -0.1 ? 0.3 : -0.3),
      f: () => {
        const X = (u.x + c * (on ? 9 : 5) - (on ? 0 : u.flip ? -5 : 5) - w / 2) | 0;
        const Y = (u.y - (on ? 15 : 11) + s * 3) | 0;
        dot(X - 1, Y + 1, w + 2, h - 2, '#1c1a28');
        dot(X, Y, w, h, '#1c1a28');
        dot(X, Y + 1, w, h - 2, '#8a2c20');
        dot(X, Y + 1, Math.max(1, w - 3), h - 4, '#c8503a');
        dot(X + (w >> 1) - 1, Y + (h >> 1) - 1, 2, 2, '#ffe08a');
        dot(X, Y + 1, w, 1, '#f0a080');
      },
    });
    if (on) list.push({ y: -1, f: () => shieldArt(u, t) });
    if (u.rage)
      list.push({
        y: 998,
        f: () => {
          for (let i = 0; i < Math.min(6, Math.ceil(u.rage / 2)); i++) {
            const a = t * 2.4 + i * 1.05;
            dot(u.x + Math.cos(a) * 12, u.y - 9 + Math.sin(a) * 5, 2, 2, i & 1 ? '#ffd27a' : '#fff6c8');
          }
        },
      });
  },
};
