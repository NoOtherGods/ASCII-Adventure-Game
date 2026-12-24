// Setting up a fight: who stands where

import { dress, kit } from '../art/dress.js';
import { W } from '../art/paint.js';
import { game } from '../core/game.js';
import { moment } from '../core/hooks.js';
import { VARY, ct, me } from '../core/state.js';
import { $, rnd } from '../core/util.js';
import { bossSetup } from '../enemies/boss.js';
import { Enter } from '../enemies/entrance.js';
import { KIND } from '../enemies/kinds.js';
import { planAll, seatFor, squadIn } from '../enemies/squads.js';
import { clearAir } from './launch.js';
import { flood } from './move.js';
import { vt } from './push.js';
import { TW, tc, tf } from './state.js';
import { PACE } from './strike.js';
import { refresh } from './turn.js';
import { DIRS, close, hotTile, look, open, unit } from './units.js';
import { hurtBad } from './words.js';
import { CL, CLS, wiz } from '../heroes/heroes.js';
import { paceOf } from '../heroes/thief.js';
import { rooms } from '../rooms/big.js';
import { keg } from '../rooms/kit.js';
import { free, load } from '../rooms/load.js';
import { LOOT, markTurn } from '../run/gear.js';
import { cursed, lightsOut } from '../run/loot.js';
import { lostBefore } from '../run/run.js';
import { place } from '../ui/labels.js';
import { Title } from '../ui/menu.js';
import { sweepIn } from '../ui/sweep.js';
import { bank } from '../world/storm.js';
import { gap0, say } from '../world/stuff.js';
import { flamey } from '../world/walk.js';

export const endFight = moment('endFight', function () {
  clearAir();
  game.doors = [];
  $('kit').hidden = true;
  game.links = [];
  game.fuses = [];
  game.linkA = null;
  game.todo = [];
  game.lit0 = [];
  me.held = '';
  me.dark = 0;
  me.hidden = false;
  me.drop = 0;
  me.hang = null;
  me.hp = 7;
  me.down = 0;
  game.pan = null;
  game.fight = false;
  game.kickO = null;
  game.foe = game.hero = game.lead = game.mate = game.chainFx = null;
  game.team = [];
  game.mob = [];
  game.bones = [];
  game.corpses = [];
  game.dying = [];
  game.walls = [];
  game.beatT = 0;
  game.intro = null;
  game.anims = [];
  game.lock = game.over = false;
  game.zone = [];
  game.spell = -1;
  game.tick = 0;
  $('hud').hidden = $('fight').hidden = true;
  $('ex').hidden = false;
  place();
});

// Zones are tile boxes [x0,y0,x1,y1]. diff: how many points of enemies fit this opening.
const ZONES = [
  { n: [5, 6, 12, 8], s: [6, 14, 14, 17], w: [1, 7, 5, 16], e: [15, 9, 19, 15], mid: [7, 9, 12, 12] },
  ,
  ,
  {
    hall: [1, 6, 6, 16],
    door: [8, 6, 12, 13],
    span: [13, 9, 16, 11],
    east: [17, 6, 27, 12],
    far: [19, 13, 27, 16],
    rope: [14, 14, 17, 15],
  },
];
const OPEN = [
  [
    { t: 'A plain old brawl.', us: ['s'], them: ['n'] },
    { t: 'They came in through the front.', us: ['n'], them: ['s', 'e'] },
    { t: 'They’re on both sides of you.', us: ['mid'], them: ['w', 'e'], diff: -1 },
    { t: 'They haven’t noticed you yet.', us: ['w'], them: ['e'], doze: 1, diff: 2 },
    { t: 'They haven’t noticed you yet.', us: ['e'], them: ['w'], doze: 1, diff: 2 },
    { t: 'You and Rook got split up.', us: ['w'], mate: ['e'], them: ['mid', 'n'], duo: 1 },
    { t: 'Backs against the bar.', us: ['e'], them: ['w', 's'] },
  ],
  ,
  ,
  [
    { t: 'They hold the bridge.', us: ['hall'], them: ['span', 'east'] },
    { t: 'They came in behind you.', us: ['east'], them: ['door', 'hall'] },
    { t: 'They’re on both sides of you.', us: ['span'], them: ['hall', 'east'], diff: -1 },
    { t: 'You’re halfway over the rope bridge.', us: ['rope'], them: ['door', 'far'], diff: -1, edge: 1 },
    { t: 'They haven’t noticed you yet.', us: ['hall'], them: ['east'], doze: 1, diff: 2 },
    { t: 'They haven’t noticed you yet.', us: ['far'], them: ['door', 'span'], doze: 1, diff: 2 },
    { t: 'You and Rook got split up.', us: ['hall'], mate: ['far'], them: ['door', 'east'], duo: 1 },
    { t: 'They’re waiting out in the ruins.', us: ['door'], them: ['far', 'east'] },
  ],
];
for (const i of rooms.keys())
  if (rooms[i].small) {
    ZONES[i] = {
      w: [2, 6, 6, 15],
      e: [14, 6, 18, 15],
      n: [5, 5, 15, 8],
      s: [5, 13, 15, 16],
      mid: [8, 8, 12, 12],
    };
    const a = [
      { t: 'They’re right across the room.', us: ['w'], them: ['e'] },
      { t: 'They came in behind you.', us: ['e'], them: ['w'] },
      { t: 'They’re waiting at the far end.', us: ['s'], them: ['n'] },
      { t: 'You walked in on them.', us: ['n'], them: ['s'] },
      { t: 'They’re on both sides of you.', us: ['mid'], them: ['w', 'e'], diff: -1 },
      { t: 'They haven’t noticed you yet.', us: ['w'], them: ['e'], doze: 1, diff: 2 },
      { t: 'They haven’t noticed you yet.', us: ['s'], them: ['n'], doze: 1, diff: 2 },
      { t: 'You and Rook got split up.', us: ['w'], mate: ['e'], them: ['mid', 'n'], duo: 1 },
    ];
    OPEN[i] = a;
    if (rooms[i].high) {
      ZONES[i] = {
        up: [3, 4, 17, 6],
        w: [2, 10, 6, 16],
        e: [14, 10, 18, 16],
        s: [4, 14, 16, 16],
        mid: [7, 11, 13, 13],
      };
      OPEN[i] = [
        { t: 'They’re up on the balcony.', us: ['s'], them: ['up', 'mid'] },
        { t: 'You’ve got the high ground.', us: ['up'], them: ['s'] },
        { t: 'They’re above you and below you.', us: ['w'], them: ['up', 'e'] },
        { t: 'They haven’t noticed you yet.', us: ['up'], them: ['s'], doze: 1, diff: 2 },
        { t: 'You and Rook got split up.', us: ['up'], mate: ['s'], them: ['mid', 'e'], duo: 1 },
      ];
    }
  }
const COST = { bandit: 4, captain: 6, caller: 4, shield: 3, archer: 3, lamp: 2, hound: 2, leech: 2 };
const GROUPS = [
  'bandit caller',
  'captain hound',
  'shield archer hound',
  'bandit archer',
  'shield caller',
  'hound hound hound',
  'leech leech bandit',
  'lamp archer archer',
  'bandit bandit',
  'captain archer',
  'shield bandit leech',
  'hound hound caller',
  'lamp bandit hound',
  'captain caller',
  'shield shield leech',
  'bandit archer caller',
  'hound hound archer leech',
  'captain lamp leech',
  'shield lamp bandit',
  'leech hound caller',
].map(g => g.split(' '));
const SOLO = ['bandit', 'shield', 'archer', 'caller', 'hound hound', 'lamp', 'leech hound', 'captain'].map(
  g => g.split(' '),
);
export const lately = {};
const fresh1 = (k, l, n) => {
  const h = (lately[k] = lately[k] || []);
  const o = l.filter(v => !h.includes(v));
  const v = (o.length ? o : l)[(Math.random() * (o.length || l.length)) | 0];
  h.unshift(v);
  h.length = Math.max(0, Math.min(h.length, n, l.length - 1));
  return v;
};
const met = new Set();
export const addKegs = () => {
  for (let i = 0, n = 0; i < 300 && n < game.moreKegs; i++) {
    const x = tc(rnd(2, (game.RW >> 4) - 2) | 0);
    const y = tf(rnd(7, (game.RH >> 4) - 2) | 0) - 2;
    if (
      ![
        [0, 0],
        [-14, 0],
        [14, 0],
        [0, -14],
        [0, 12],
        [-12, -12],
        [12, 12],
      ].every(([a, b]) => free(x + a, y + b) && !gap0(((y + b) | 0) * W + ((x + a) | 0))) ||
      game.props.some(o => Math.hypot(o.x - x, o.y - y) < 40)
    )
      continue;
    keg(x, y);
    n++;
  }
};
function deal() {
  const RG = game.run ? game.run.grp : game.stageG;
  const Z = ZONES[game.ri];
  const o =
    RG && RG[0] == 'boss'
      ? { t: '', us: ['w'], them: ['e'], boss: 1 }
      : fresh1(
          'o' + game.ri,
          OPEN[game.ri].filter(o => (game.duo || !o.duo) && !(game.run && game.run.n < 3 && o.diff < 0)),
          3,
        );
  const cost = g => g.reduce((n, k) => n + COST[k], 0);
  const d = o.diff || 0;
  const G = game.duo
    ? GROUPS.filter(g => {
        const c = cost(g);
        return d < 0 ? c <= 8 : d > 0 ? c >= 8 : c >= 7 && c <= 9;
      })
    : SOLO.filter(g => d > 0 || (cost(g) < 6 && !(d < 0 && g.length > 1)));
  const g = RG || fresh1('g' + game.duo, G, game.duo ? 5 : 3);
  const all = [];
  let reach = null;
  const seat = (zs, min, foe1, who = '') => {
    for (let pass = 0; pass < 4; pass++) {
      const c = [];
      for (const z of zs) {
        const [a, b, x1, y1] = pass < 2 ? Z[z] : [1, 5, (game.RW >> 4) - 2, 17];
        for (let y = b; y <= y1; y++)
          for (let x = a; x <= x1; x++) {
            if (
              !open(x, y) ||
              hotTile(x, y) ||
              (reach && !reach.has(y * TW + x)) ||
              all.some(q => q.x == x && q.y == y)
            )
              continue;
            if (
              all.some(
                q =>
                  q.foe != foe1 && Math.max(Math.abs(q.x - x), Math.abs(q.y - y)) < min - (pass > 2 ? 2 : 0),
              )
            )
              continue;
            if (!pass && !o.edge && DIRS.some(([u, v]) => vt(x + u, y + v))) continue;
            c.push([x, y]);
          }
      }
      if (who) c.sort((a, b) => seatFor(who, ...a, us) - seatFor(who, ...b, us));
      while (c.length) {
        const [x, y] = c.splice((Math.random() * (who ? Math.ceil(c.length * 0.3) : c.length)) | 0, 1)[0];
        if (!reach) {
          const m = flood({ tx: x, ty: y }, 99);
          if (m.size < (game.room.small ? 60 : 90)) continue;
          reach = m;
        }
        all.push({ x, y, foe: foe1 });
        return [x, y];
      }
    }
    return null;
  };
  const us = [seat(o.us, 3, 0)];
  if (game.duo) {
    const z = o.mate || o.us;
    const [x, y] = us[0];
    if (!o.mate) Z.by = [x - 2, y - 2, x + 2, y + 2];
    us.push(seat(o.mate ? z : ['by'], 3, 0));
  }
  const plain = game.run && game.run.n < 2;
  const them = (plain ? g : [...g].sort((a, b) => (a == 'shield' ? 0 : 1) - (b == 'shield' ? 0 : 1)))
    .map((k, i) => {
      const q = seat([o.them[i % o.them.length]], k == 'archer' || k == 'caller' ? 5 : 4, 1, plain ? '' : k);
      return q && [k, ...q];
    })
    .filter(Boolean);
  return { o, us, them };
}
// A round is dealt once. Leave and come back, and it's the same room, the same people, the same start.
export const startFight = moment('startFight', function (two = game.duo, again = false) {
  if (Title.on) Title.close();
  if (!game.run || !game.run.seed) {
    dealFight(two, again);
    return;
  }
  const real = Math.random;
  let q = game.run.seed;
  for (const k in lately) delete lately[k];
  Object.assign(lately, JSON.parse(game.run.lately || '{}'));
  Math.random = () => {
    q = (q + 0x6d2b79f5) | 0;
    let t = Math.imul(q ^ (q >>> 15), 1 | q);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  try {
    dealFight(two, again);
  } finally {
    Math.random = real;
  }
});
const dealFight = moment('dealFight', function (two, again) {
  $('gear').hidden = true;
  if (!game.room.fight) return;
  if (game.run) game.ri = game.run.ri;
  else if (again && VARY && !game.room.high) {
    const l = [0, 3];
    game.ri = Math.random() < 0.6 ? l.find(i => i != game.ri) : game.ri;
  }
  load(game.ri, null, VARY);
  game.duo = !!two;
  let D = null;
  if (VARY) {
    for (let i = 0; i < 8 && !(D && D.them.length && D.us.every(Boolean)); i++) {
      if (i) load(game.ri, null, 1);
      D = deal();
    }
    if (game.run && game.run.meet)
      for (
        let i = 0;
        i < 30 &&
        D &&
        Math.max(Math.abs(D.us[0]?.[0] - D.us[1]?.[0]), Math.abs(D.us[0]?.[1] - D.us[1]?.[1])) < 6;
        i++
      )
        D = deal();
    if (!D.them.length || !D.us.every(Boolean)) D = null;
  }
  let mood = '';
  if (D) {
    if (game.room.out) {
      game.wxKind = game.room.wx || fresh1('w', ['storm', 'calm', 'fog', 'wind'], 1);
      if (game.wxKind == 'fog') {
        bank();
        bank();
      }
      mood = {
        storm: '',
        calm: ' The rain has stopped.',
        fog: ' Fog is rolling in. Nobody can see through it.',
        wind: ' Hold on, it’s windy out there.',
      }[game.wxKind];
    } else if (!game.run && Math.random() < 0.3) {
      for (const l of game.lights) if (flamey(l) && l.sz != 12 && Math.random() < 0.65) l.on = false;
      mood = ' Half the lamps are out.';
    }
  }
  const S =
    D ||
    (game.duo ? game.room.crew : { us: [game.room.fight[0]], them: [['bandit', ...game.room.fight[1]]] });
  const ally = (o, n, hp, [x, y]) =>
    Object.assign(o, {
      n,
      tx: x,
      ty: y,
      x: tc(x),
      y: tf(y),
      drop: 0,
      hang: null,
      grabbed: 0,
      hp,
      max: hp,
      mana: 6,
      ap: game.duo ? 2 : 3,
      bottles: 2,
      burning: 0,
      wet: 0,
      booze: 0,
      hidden: false,
      ready: 0,
      guard: 0,
      daze: 0,
      down: 0,
      inc: 0,
      trail: '',
      left: PACE,
      walked: 0,
      dbl: 0,
      more: 0,
      cheap: 0,
      f: 0,
      d: 0,
      flip: 0,
    });
  game.lamp = 1;
  game.team = [
    ally(me, 'you', CLS[(me.cls = game.run ? game.run.cls : game.mine)].hp + (game.duo ? 0 : 4), S.us[0]),
  ];
  if (game.duo) {
    const c = game.run ? game.run.mate : game.who2;
    game.team.push((game.mate = ally({ cls: c }, CLS[c].n, CLS[c].hp, S.us[1])));
  }
  for (const u of game.team) {
    if (CL(u).init) CL(u).init(u);
    u.left = paceOf(u);
    u.ward = 0;
    u.imb = null;
  }
  game.fuses = [];
  game.doors = [];
  game.org = null;
  game.waiting = 0;
  game.said1 = {};
  game.mob = S.them.map(([k, x, y]) => unit(k, x, y));
  bossSetup();
  if (game.duo)
    for (const u of game.mob)
      if (u.kind == 'bandit') {
        u.hp = u.max = 12;
        u.bottles = 2;
      }
  if (game.run && game.run.meet && game.mate) game.mate.late = 1;
  game.hero = game.lead = me;
  game.foe = game.mob[0];
  for (const u of game.team) {
    const f = close([...game.mob], u);
    look(u, f.x - u.x, f.y - u.y);
  }
  ct.x = me.x - 20;
  ct.y = me.y + 10;
  if (!free(ct.x, ct.y)) {
    ct.x = me.x;
    ct.y = me.y;
  }
  if (D && D.o.doze)
    for (const u of game.mob)
      if (u.kind != 'lost') {
        u.dozing = 1;
        look(u, u.x - me.x, u.y - me.y);
      }
  game.fight = true;
  game.round = 1;
  game.todo = [];
  game.links = [];
  game.linkA = null;
  game.myTurn = true;
  game.dragging = false;
  if (game.run) {
    dress();
    $('ttl').textContent = 'Round ' + game.run.n + ' · ' + game.room.name;
    const n = game.run.n;
    for (const u of game.team) {
      u.max = Math.max(3, u.max - 2 * cursed(u, 'hp').length - (hurtBad(u) ? 2 : 0));
      u.hp = u.late ? Math.ceil(u.max * 0.6) : u.max;
    }
    if (wiz()) wiz().mana = 10;
    for (const u of game.mob) {
      const k =
        (LOOT && (n == 5 || n == 10) && u.kind == 'captain'
          ? 1.25
          : n < 2 && !u.weak
            ? 0.75
            : n < 3 && !u.weak && !game.duo
              ? 0.85
              : 1) * (n > 10 ? 1 + 0.1 * (n - 10) : 1);
      u.hp = u.max = Math.round(u.hp * k);
      u.vet = n > 10 ? Math.floor((n - 8) / 3) : 0;
    }
    if (game.run.hold) {
      const u = game.mob.find(u => !u.weak) || game.mob[0];
      u.wears = game.run.hold.items;
      u.hp = u.max = u.max + 3;
      u.vet = (u.vet || 0) + 1;
      u.n = 'the looter';
      u.tag = 'Looter';
    }
    lightsOut();
  }
  kit();
  me.spent = 0;
  me.held = '';
  me.dark = 0;
  markTurn();
  planAll();
  game.foe = game.mob[0];
  $('hud').hidden = $('fight').hidden = false;
  $('ex').hidden = true;
  const nu = D && game.mob.find(u => KIND[u.kind].tip && !met.has(u.kind));
  if (nu) met.add(nu.kind);
  say(
    game.run && game.run.grp.includes('lost')
      ? 'Rook is standing there, waiting. He isn’t on your side anymore.'
      : (game.run && game.run.meet ? game.run.meet + ' ' : '') +
          (game.run ? lostBefore() : '') +
          (D
            ? D.o.t.replace('You and Rook', me.cls && game.mate ? 'You and ' + game.mate.n : 'You and Rook') +
              (nu
                ? ' ' + KIND[nu.kind].tip
                : game.run && game.run.n > 1 && !game.run.meet && game.run.grp && squadIn(game.run.grp)
                  ? ' ' + squadIn(game.run.grp).t
                  : mood)
            : game.duo
              ? 'You play both. Tap ' + game.mate.n + ' to switch. Drag to look around.'
              : 'Red: they can hit you there. Gold: you can use it.'),
  );
  refresh();
  if (!Enter.go(again)) sweepIn(again);
});
