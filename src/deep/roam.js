// Walking a big floor: who's out there, when a fight breaks out, and what you find

import { P, W, lit } from '../art/paint.js';
import { game } from '../core/game.js';
import { audio, sfx } from '../core/sound.js';
import { me } from '../core/state.js';
import { $, any, clamp, ease, sh, shuf } from '../core/util.js';
import { FINDS } from './finds.js';
import { mine } from './mine.js';
import { CX, CY, PIT, PLANK, ROCK, WATER } from './plan.js';
import { endFight, startFight } from '../fight/deal.js';
import { TS, tc, tf } from '../fight/state.js';
import { hotTile, look, open, unit } from '../fight/units.js';
import { CLS } from '../heroes/heroes.js';
import { rooms } from '../rooms/list.js';
import { free, glyphs, load, upload } from '../rooms/load.js';
import { panel, shut } from '../run/run.js';
import { sweepIn } from '../ui/sweep.js';
import { say, sparks } from '../world/stuff.js';

export const Roam = (() => {
  const ROOMY = 0.06; // how close the view sits when you're walking about
  const TOUGH = 1.35; // you start every fight healed, so they get more health than on a run
  let who = ['archer', 'warrior'];
  let mate = null;
  let hurt = [0, 0]; // how many times each of you has gone down
  let bands = [];
  let items = [];
  let seen = null; // what you've walked past, for the map
  let trail = [];
  let cur = null; // the band you're fighting
  let overT = 0;
  let got = 0;
  let last = 0;
  let show = null; // the look at the ship
  let shown = 0;
  let near = null;
  let btn = null;
  const el = {};

  const free1 = (x, y) => open(x, y) && !hotTile(x, y);
  // The nearest square to a spot that somebody could stand on
  const seat = (X, Y, used, far = 12) => {
    const x = (X / TS) | 0;
    const y = (Y / TS) | 0;
    let b = null;
    let d = 1e9;
    for (let v = -far; v <= far; v++)
      for (let u = -far; u <= far; u++) {
        const q = u * u + v * v;
        if (q < d && !used.some(o => o[0] == x + u && o[1] == y + v) && free1(x + u, y + v)) {
          d = q;
          b = [x + u, y + v];
        }
      }
    return b;
  };
  // Can you see from one spot to another?
  const clear = (a, b) => {
    const n = Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / 4);
    for (let i = 1; i < n; i++) {
      const x = (a.x + ((b.x - a.x) * i) / n) | 0;
      const y = (a.y + ((b.y - a.y) * i) / n) | 0;
      if (game.occ[y * W + x] > 15) return false;
    }
    return true;
  };

  function begin() {
    shut();
    audio();
    got = 0;
    hurt = [0, 0];
    enterFloor();
  }
  function enterFloor() {
    game.run = null;
    game.roam = 0;
    load(rooms.findIndex(r => r.name == 'The Old Mine'));
    const L = mine.P;
    const s = seat(L.start.x * TS + 8, L.start.y * TS + 24, []);
    [me.x, me.y] = [tc(s[0]), tf(s[1])];
    me.cls = game.mine = who[0];
    game.who2 = who[1];
    trail = [];
    mate = who[1] && {
      cls: who[1],
      bad: 0,
      hp: 1,
      x: me.x - 14,
      y: me.y + 4,
      f: 0,
      d: 0,
      flip: 0,
      drop: 0,
      fa: 0,
      shafts: 3,
      num: 4,
    };
    if (mate && CLS[mate.cls].init) CLS[mate.cls].init(mate);
    seen = new Uint8Array(CX * CY);
    near = null;
    cur = null;
    shown = 0;
    show = null;
    people(L);
    lost(L);
    game.roam = tapped1;
    el.nav.hidden = false;
    $('ttl').textContent = 'The Old Mine';
    say('Tap to walk. Everything that goes missing ends up somewhere. This is one of the somewheres.');
  }
  function people(L) {
    const [sx, sy] = mine.shipAt;
    const f = mine.f;
    const used = [];
    bands = [];
    const band = (k, x, y, l, o = {}) => {
      const u = l.map((kind, i) => {
        const a = (i / l.length) * 6.28 + 0.6;
        const s = seat(x + Math.cos(a) * 30, y + Math.sin(a) * 22, used);
        used.push(s);
        const e = unit(kind, ...s);
        look(e, x - e.x, y - e.y);
        return e;
      });
      bands.push({ k, u, ...o });
    };
    const at = p => [p.x * TS + 8, p.y * TS + 8];
    band(
      'camp',
      ...mine.fires[0],
      any([
        ['bandit', 'archer', 'hound'],
        ['shield', 'hound', 'hound'],
        ['shield', 'archer', 'leech'],
      ]),
      {
        t: 'The night shift looks up from the fire.',
      },
    );
    band(
      'flood',
      ...at(L.flood),
      any([
        ['leech', 'leech', 'archer', 'shield'],
        ['shield', 'leech', 'lamp', 'leech'],
        ['archer', 'archer', 'leech', 'leech'],
      ]),
      {
        t: 'Something in the water stands up.',
      },
    );
    band(
      'books',
      ...at(L.books),
      any([
        ['caller', 'bandit', 'archer'],
        ['caller', 'shield', 'hound'],
        ['lamp', 'archer', 'bandit', 'shield'],
      ]),
      {
        t: 'Somebody was reading. They’re not happy.',
      },
    );
    band(
      'cave',
      ...at(L.cave),
      any([
        ['hound', 'hound', 'hound', 'hound', 'leech'],
        ['hound', 'hound', 'hound', 'caller'],
      ]),
      {
        t: 'Growling, from behind the crystals.',
        doze: Math.random() < 0.6,
      },
    );
    band(
      'crew',
      sx,
      sy + 26,
      any([
        ['captain', 'archer', 'shield', 'bandit', 'hound'],
        ['captain', 'caller', 'shield', 'hound', 'hound'],
        ['captain', 'archer', 'archer', 'shield', 'leech'],
      ]),
      {
        t: 'The captain of the Sure Thing would like a word.',
      },
    );
    // Three who walk up and down the far side of the cave
    band('watch', L.ship.x * TS + 150 * -f, L.ship.y * TS + 150, ['lamp', 'bandit', 'archer'], {
      t: 'The patrol’s found you.',
      walk: 1,
    });
  }
  function lost(L) {
    items = [];
    const t = shuf(FINDS.slice());
    for (const [p, a, b] of [
      [L.cave, 60 * -mine.f, -20],
      [L.nook, 0, 0],
      [L.books, -30, -20],
      [L.flood, 120, 20],
      [L.ship, -300 * mine.f, 60],
    ]) {
      const s = mine.spot(p, a, b, 8);
      if (!s) continue;
      const [x, y] = s;
      const l = lit(x, y + 2, 8, [1, 0.8, 0.35], 60, 1.1, 'steady', { near: 1 });
      parcel(x, y);
      items.push({ x, y, t: t.pop(), l });
    }
    upload();
    glyphs();
  }
  function parcel(x, y) {
    for (let v = 0; v < 8; v++)
      for (let u = -5; u <= 5; u++) {
        const top = v > 5;
        const tie = u == 0 || v == 3;
        P(
          x + u,
          y - v,
          sh(tie ? [214, 74, 62] : [206, 160, 100], top ? 1.15 : 0.85 - Math.abs(u) * 0.03),
          v,
          u / 6,
          top ? 0.2 : 0.8,
          tie ? '+' : '#',
        );
      }
    for (let v = 0; v < 4; v++)
      for (let u = 0; u < 5; u++) P(x + 5 + u, y - 6 + v, [240, 230, 204], 5, 0.2, 0.8, '=');
  }

  // ---- fights start where you're standing ----
  function fight(b, sneak) {
    cur = b;
    overT = 0;
    show = game.look = null;
    game.path = game.pan = null;
    el.nav.hidden = true;
    game.roam = 0;
    const used = [];
    const sit = (x, y) => {
      const s = seat(x, y, used) || [(x / TS) | 0, (y / TS) | 0];
      used.push(s);
      return s;
    };
    const pals1 = [me, ...(mate ? [mate] : [])];
    const all1 = [...pals1, ...b.u];
    const box = [
      Math.min(...all1.map(u => u.x)) / TS - 9,
      Math.min(...all1.map(u => u.y)) / TS - 8,
      Math.max(...all1.map(u => u.x)) / TS + 9,
      Math.max(...all1.map(u => u.y)) / TS + 8,
    ].map(Math.floor);
    const us = pals1.map(u => sit(u.x, u.y));
    const them = b.u.map(u => [u.kind, ...sit(u.x, u.y)]);
    const tired = pals1.map((u, i) => hurt[i]);
    game.here = { o: { t: b.t, doze: sneak ? 1 : 0 }, us, them };
    game.run = null;
    try {
      startFight(mate ? 1 : 0);
    } finally {
      game.here = null;
    }
    game.arena = box;
    for (const u of game.mob) if (!u.weak) u.hp = u.max = Math.round(u.hp * TOUGH);
    game.team.forEach((u, i) => {
      if (tired[i]) u.hp = u.max = Math.max(3, u.max - 2);
    });
    $('ttl').textContent = mine.near(me.x, me.y).n;
    // Look at them, then come back. No tour of the whole mine
    if (game.intro) {
      game.intro = null;
      sweepIn(true);
      if (game.intro) game.intro.t = 1.9;
    }
    if (sneak) say('They haven’t noticed you. ' + b.t);
  }
  function settled() {
    const T = game.team;
    const won = T.some(u => u.hp > 0);
    const down = T.map(u => u.hp <= 0);
    const spots = T.map(u => [u.x, u.y]);
    T.forEach((u, i) => down[i] && hurt[i]++);
    endFight();
    game.arena = game.win = null;
    upload();
    glyphs();
    $('ex').hidden = true;
    if (!won) return end(mate ? 'You’re both down.' : 'You’re down.', 'Nobody’s left to carry anybody out.');
    if (down[0] && hurt[0] > 1)
      return end('You’re down for good.', CLS[who[1]].n + ' drags you home. You don’t get your boots back.');
    [me.x, me.y] = stand(...(down[0] && spots[1] ? spots[1] : spots[0]));
    me.drop = 0;
    let t = any(['That’s them dealt with.', 'Quiet again.', 'You can hear the water dripping again.']);
    if (mate) {
      if (down[1] && hurt[1] > 1) {
        t = CLS[mate.cls].n + ' can’t go on, and limps off home. You’re alone now.';
        mate = null;
      } else {
        [mate.x, mate.y] = stand(...(down[1] ? [me.x - 12, me.y + 3] : spots[1]));
        if (down[1])
          t = CLS[mate.cls].n + ' gets back up, but not all the way. One more fall and they’re out.';
        else if (down[0]) t = CLS[mate.cls].n + ' gets you back on your feet. One more fall and it’s over.';
      }
    }
    trail = [];
    bands = bands.filter(b => b != cur);
    cur = null;
    game.roam = tapped1;
    el.nav.hidden = false;
    $('ttl').textContent = 'The Old Mine';
    say(t);
  }
  const stand = (x, y) => {
    if (free(x, y)) return [x, y];
    const s = seat(x, y, []);
    return s ? [tc(s[0]), tf(s[1])] : [x, y];
  };
  function end(h, p) {
    cur = null;
    mate = null;
    panel(
      `<h2>${h}</h2><p>${p}</p><p>The mine shuffles itself. Next time it won’t be laid out like this.</p><div class="row"><button data-i="mgo">Start over</button><button data-i="mwho">Change who’s going</button></div>`,
    );
  }

  // ---- walking about ----
  function tapped1(u) {
    if (u == mate) {
      say(
        any([
          '“After you.”',
          '“I’m right behind you. That’s a promise, not a threat.”',
          '“Is it meant to be this dark?”',
        ]),
      );
      return;
    }
    const b = bands.find(b => b.u.includes(u));
    if (!b) return;
    const d = Math.hypot(u.x - me.x, u.y - me.y);
    if (d < 170 && clear(me, u)) fight(b, true);
    else say('Too far off. Get closer without them seeing. It helps to put your lantern out.');
  }
  function heel(dt) {
    const q = trail[trail.length - 1];
    if (!q || Math.hypot(q[0] - me.x, q[1] - me.y) > 3) trail.push([me.x, me.y]);
    if (!mate) return;
    const d = Math.hypot(me.x - mate.x, me.y - mate.y);
    mate.go = trail.length > 1 && (d > 26 || (mate.go && d > 18));
    if (!mate.go) {
      mate.f = 0;
      return;
    }
    let left = (d > 60 ? 150 : 98) * dt;
    while (left > 0 && trail.length > 1) {
      const [a, b] = trail[0];
      const l = Math.hypot(a - mate.x, b - mate.y);
      if (l <= left) {
        [mate.x, mate.y] = [a, b];
        trail.shift();
        left -= l;
        continue;
      }
      look(mate, a - mate.x, b - mate.y);
      mate.x += ((a - mate.x) / l) * left;
      mate.y += ((b - mate.y) / l) * left;
      left = 0;
    }
    mate.w = (mate.w || 0) + dt * 9;
    mate.f = [0, 1, 0, 2][(mate.w | 0) % 4];
  }
  function patrol(b, dt) {
    b.T = (b.T || 0) + dt;
    b.u.forEach((u, i) => {
      if (!u.home) u.home = [u.x, u.y];
      const g = [u.home[0] + Math.sin(b.T * 0.16) * 95, u.home[1] + Math.cos(b.T * 0.23 + i) * 10];
      const [x, y] = [g[0] - u.x, g[1] - u.y];
      const l = Math.hypot(x, y);
      if (l < 2) return (u.f = 0);
      const v = Math.min(l, 30 * dt);
      const [X, Y] = [u.x + (x / l) * v, u.y + (y / l) * v];
      if (!free(X, Y)) return (u.f = 0);
      [u.x, u.y] = [X, Y];
      look(u, x, y);
      u.w = (u.w || 0) + dt * 6;
      u.f = [0, 1, 0, 2][(u.w | 0) % 4];
    });
  }
  const sees = b => {
    const r = b.doze ? (game.lamp ? 46 : 26) : game.lamp ? 104 : 56;
    return b.u.some(u => Math.hypot(u.x - me.x, (u.y - me.y) * 1.2) < r && clear(u, me));
  };
  function mark() {
    const X = (me.x / 8) | 0;
    const Y = (me.y / 8) | 0;
    for (let v = -13; v <= 13; v++)
      for (let u = -18; u <= 18; u++)
        if (X + u >= 0 && Y + v >= 0 && X + u < CX && Y + v < CY && Math.hypot(u / 1.4, v) < 13)
          seen[(Y + v) * CX + X + u] = 1;
  }
  // The first time you walk in on the ship, everything stops and the view pulls back
  function reveal(dt) {
    if (!shown) {
      const S = mine.P.ship;
      if (Math.hypot((me.x / 16 - S.x) / S.r, (me.y / 16 - S.y) / S.q) < 0.93) {
        shown = 1;
        show = { t: 0, a: [me.x, me.y - 9] };
        game.path = null;
        $('tip').textContent = '';
        sfx('turn');
        el.name.textContent = S.n;
        el.sub.textContent = 'Lost with all hands. Then the hands got up.';
        el.big.classList.add('on');
      }
    }
    if (!show) return false;
    show.t += dt;
    const t = show.t;
    const [sx, sy] = mine.shipAt;
    const k = t < 1.5 ? ease(clamp(t / 1.5, 0, 1)) : 1 - ease(clamp((t - 3.7) / 1.1, 0, 1));
    const here = [me.x, me.y - 9];
    game.look = { z: ROOMY - 0.3 * k, at: [0, 1].map(i => here[i] + ([sx, sy - 34][i] - here[i]) * k) };
    if (t > 3.6) el.big.classList.remove('on');
    if (t > 4.8) show = null;
    game.path = null;
    return true;
  }
  function reach() {
    for (const o of items)
      if (Math.hypot(o.x - me.x, o.y - me.y) < 26) return { t: 'Pick it up', f: () => pick(o) };
    const [x, y] = mine.door;
    if (Math.hypot(x - me.x, y - me.y) < 30) return { t: 'Open the door', f: leave };
    return null;
  }
  function pick(o) {
    items = items.filter(q => q != o);
    o.l.on = false;
    got++;
    for (let v = 0; v < 9; v++)
      for (let u = -6; u <= 10; u++) {
        const i = ((o.y - v) | 0) * W + ((o.x + u) | 0);
        const [c, n, g, q] = game.under;
        for (let j = 0; j < 4; j++) {
          game.col[i * 4 + j] = c[i * 4 + j];
          game.nrm[i * 4 + j] = n[i * 4 + j];
        }
        game.gly[i] = g[i];
        game.glf[i] = q[i];
      }
    game.dirty = true;
    game.gdirty = 0.02;
    sfx('win');
    sparks(o.x, o.y - 6, 16, 50);
    panel(
      `<h2>${o.t[0]}</h2><p>The tag says: “${o.t[1]}”</p><p class="note">Lost things found: ${got}</p><div class="row"><button data-i="mok">Keep it</button></div>`,
    );
  }
  function leave() {
    sfx('turn');
    panel(
      `<h2>The door opens onto somewhere else</h2><p>It smells of salt, or snow, or somebody’s kitchen. This is as far as the demo goes.</p><p>Lost things found: ${got} of 5. ${bands.length ? 'You left ' + bands.length + (bands.length == 1 ? ' group' : ' groups') + ' of them alone.' : 'You left nobody standing.'}</p><div class="row"><button data-i="mgo">Another mine</button><button data-i="mwho">Change who’s going</button></div>`,
    );
  }
  function map() {
    panel(
      `<h2>What you’ve seen</h2><canvas id="mmap"></canvas><div class="row"><button data-i="mok">Close</button></div>`,
    );
    const c = $('mmap');
    const k = 4;
    c.width = CX * k;
    c.height = (CY - 6) * k;
    const x = c.getContext('2d');
    const at = (X, Y) => (X < 0 || Y < 0 || X >= CX || Y >= CY ? ROCK : mine.M[Y * CX + X]);
    for (let Y = 6; Y < CY; Y++)
      for (let X = 0; X < CX; X++) {
        if (!seen[Y * CX + X]) continue;
        const t = at(X, Y);
        const wall =
          t == ROCK &&
          [
            [1, 0],
            [-1, 0],
            [0, 1],
            [0, -1],
          ].some(([a, b]) => at(X + a, Y + b) != ROCK);
        if (t == ROCK && !wall) continue;
        x.fillStyle = wall
          ? '#c79a5e'
          : t == PIT
            ? '#120c14'
            : t == WATER
              ? '#2f6f80'
              : t == PLANK
                ? '#9a6a40'
                : '#4a3a3c';
        x.fillRect(X * k, (Y - 6) * k, k, k);
      }
    const dot = (X, Y, c1, r) => {
      if (!seen[((Y / 8) | 0) * CX + ((X / 8) | 0)]) return;
      x.fillStyle = '#120c14';
      x.fillRect((X / 8) * k - r - 2, (Y / 8 - 6) * k - r - 2, r * 2 + 4, r * 2 + 4);
      x.fillStyle = c1;
      x.fillRect((X / 8) * k - r, (Y / 8 - 6) * k - r, r * 2, r * 2);
    };
    // the ship
    const [sx, sy] = mine.shipAt;
    x.fillStyle = '#7a4e32';
    for (const [a, b] of [
      [-172, -36],
      [38, 168],
    ]) {
      const [p, q] = mine.f > 0 ? [a, b] : [-b, -a];
      if (seen[((sy / 8) | 0) * CX + (((sx + (p + q) / 2) / 8) | 0)])
        x.fillRect(((sx + p) / 8) * k, ((sy - 28) / 8 - 6) * k, ((q - p) / 8) * k, (56 / 8) * k);
    }
    for (const [a, b] of mine.fires) dot(a, b, '#ff9a3a', 4);
    dot(...mine.door, '#8fe6ff', 6);
    dot(me.x, me.y, '#ffffff', 6);
  }
  function tick() {
    const now = performance.now() / 1000;
    const dt = Math.min(0.05, now - last || 0.016);
    last = now;
    if (!mine || !$('loot').hidden) {
      if (el.go) el.go.hidden = true;
      return;
    }
    if (game.fight) {
      game.guests = [];
      if (game.over && (overT += dt) > 1.7) settled();
      return;
    }
    if (!game.roam) return;
    mark();
    if (game.pan)
      game.pan = [clamp(game.pan[0], me.x - 210, me.x + 210), clamp(game.pan[1], me.y - 150, me.y + 150)];
    for (const b of bands) if (b.walk) patrol(b, dt);
    heel(dt);
    game.guests = [
      ...(mate ? [mate] : []),
      ...bands
        .flatMap(b => b.u)
        .filter(u => Math.abs(u.x - me.x) < 480 && Math.abs(u.y - me.y) < 330)
        .sort((a, b) => Math.hypot(a.x - me.x, a.y - me.y) - Math.hypot(b.x - me.x, b.y - me.y))
        .slice(0, 12),
    ];
    const busy = reveal(dt);
    if (!busy) {
      game.look = { z: ROOMY };
      const b = bands.find(sees);
      if (b) {
        fight(b, false);
        return;
      }
    }
    near = busy ? null : reach();
    el.go.hidden = !near;
    if (near && btn != near.t) el.go.textContent = btn = near.t;
    el.lamp.setAttribute('aria-pressed', !!game.lamp);
  }
  function pickWho() {
    const chip = (c, i) =>
      `<button data-i="mw${i}:${c}" class="${who[i] == c ? 'on' : ''}" aria-pressed="${who[i] == c}">${CLS[c].n}</button>`;
    const row = i =>
      `<div class="cards mini mwho">${Object.keys(CLS)
        .map(c => chip(c, i))
        .join('')}</div>`;
    panel(
      `<h2>The Old Mine</h2><p>One big floor. Tap to walk, look around, and pick your fights: they start wherever you’re standing. Find the door.</p><p class="note">Put your lantern out to sneak. Tap somebody who hasn’t seen you to jump them.</p><h2>You are</h2>${row(0)}<h2>Coming with you</h2>${row(1)}<div class="row stick"><button data-i="mgo" class="hot1">Go down</button></div>`,
    );
  }
  function start() {
    const s = document.createElement('style');
    s.textContent = `#ex,#quit{display:none!important}
#mnav{position:absolute;right:14px;top:12px;display:flex;gap:8px;z-index:3}
#mnav[hidden],#mgo1[hidden]{display:none}
#mgo1{position:absolute;left:50%;bottom:max(18px,env(safe-area-inset-bottom));transform:translateX(-50%);z-index:3;min-width:160px;font-size:20px;min-height:52px}
#mbig{position:absolute;inset:14% 0 auto;text-align:center;opacity:0;transition:opacity .7s;pointer-events:none;color:#ffe9c4;text-shadow:0 2px 0 #000,0 0 18px #000;z-index:2}
#mbig.on{opacity:1}#mbig b{display:block;font-size:clamp(30px,7vmin,60px);line-height:1.1}#mbig span{font-size:clamp(16px,3vmin,24px)}
#mnav button{flex:none;width:auto;white-space:nowrap}
#mmap{position:static;width:100%;height:min(62vh,66vw);flex:none;min-height:0;object-fit:contain;image-rendering:pixelated;background:#0b080d}
.mwho button.on{outline:3px solid #ffc46a;background:#5a2c18}
body:has(#mgo1:not([hidden])) #tip{visibility:hidden}
body:has(#loot:not([hidden])) :is(#mnav,#mgo1,#mbig){visibility:hidden}`;
    document.head.append(s);
    const main = $('cv').parentElement;
    const mk1 = (tag, id, t) => {
      const e = document.createElement(tag);
      e.id = id;
      e.textContent = t;
      return e;
    };
    el.nav = mk1('div', 'mnav', '');
    el.lamp = mk1('button', 'mlamp', 'Lantern');
    const m = mk1('button', 'mmb', 'Map');
    el.nav.append(el.lamp, m);
    el.go = mk1('button', 'mgo1', '');
    el.big = mk1('div', 'mbig', '');
    el.name = document.createElement('b');
    el.sub = document.createElement('span');
    el.big.append(el.name, el.sub);
    main.append(el.nav, el.go, el.big);
    el.nav.hidden = el.go.hidden = true;
    el.lamp.onclick = () => {
      game.lamp ^= 1;
      say(
        game.lamp
          ? 'Lantern on. They’ll see you coming.'
          : 'Lantern out. They won’t see you until you’re close.',
      );
    };
    m.onclick = map;
    el.go.onclick = () => near && near.f();
    $('loot').addEventListener(
      'click',
      e => {
        const b = e.target.closest('button');
        const i = (b && b.dataset.i) || '';
        if (!/^m(go|who|ok|w[01]:)/.test(i)) return;
        e.stopImmediatePropagation();
        if (i == 'mgo') begin();
        else if (i == 'mok') shut();
        else if (i == 'mwho') pickWho();
        else {
          const n = +i[2];
          const c = i.slice(4);
          if (who[1 - n] == c) who[1 - n] = who[n];
          who[n] = c;
          pickWho();
        }
      },
      true,
    );
    pickWho();
  }
  return {
    start,
    tick,
    begin,
    get bands() {
      return bands;
    },
    get items() {
      return items;
    },
    get now() {
      return cur && cur.k;
    },
    get plan() {
      return mine;
    },
  };
})();
