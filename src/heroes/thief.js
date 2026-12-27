// Wren: whatever they were about to do, it's yours now

import { PAL, spray, vfx } from '../art/effects.js';
import { game } from '../core/game.js';
import { beat, sfx } from '../core/sound.js';
import { me } from '../core/state.js';
import { $, rnd } from '../core/util.js';
import { blocked, clang, dm, unaware } from '../enemies/kinds.js';
import { anim, wait } from '../fight/clock.js';
import { startFight } from '../fight/deal.js';
import { hurt, pop, scorch } from '../fight/hurt.js';
import { push } from '../fight/push.js';
import { inPath, los } from '../fight/sight.js';
import { tc, tf } from '../fight/state.js';
import { PACE, SHOVE, WAY, beside } from '../fight/strike.js';
import { doAct, refresh, reveal } from '../fight/turn.js';
import { DIRS, all, foes, gap, hotTile, look, near, walk } from '../fight/units.js';
import { T2, cap1 } from '../fight/words.js';
import { CLS, wiz } from './heroes.js';
import { imbHit } from './mage.js';
import { snapChain, tied } from './rook.js';
import { FOOT, LIP } from '../rooms/tilemap.js';
import { boom } from '../run/loot.js';
import { shut } from '../run/run.js';
import { theirs } from '../run/strangers.js';
import { hud } from '../ui/hud.js';
import { tapFight, tapped } from '../ui/targets.js';
import { flash, ignite, say, sparks } from '../world/stuff.js';
import { boozeBy, explode } from '../world/things.js';
import { flamey } from '../world/walk.js';

CLS.thief = {
  pow: 0.9,
  n: 'Wren',
  role: 'Thief',
  hp: 8,
  row: 57,
  c: '#ff78b2',
  tool: 'the knife',
  big: 'Takes the move an enemy was about to do.',
  init: u => {
    u.loot = null;
    u.pops = 3;
  },
  how: '<p><b>Steal</b> Press it any time to see what everyone’s holding. Stand beside someone to take it. They lose their turn, and the button becomes the move you took, hitting twice as hard.</p><p><b>Swap</b> Trade places with anyone, friend or enemy. An arrow meant for one of you hits the other.</p><p><b>Plant</b> Slip a bomb in their pocket. It goes off at the end of your next turn: big damage to them, and everyone beside them gets hurt and thrown back.</p><p><b>Backstab</b> A strike hits hard on someone you just robbed, or who can’t fight back. Otherwise it’s weak.</p>',
  arm: i => armThief(i),
};

// Wren, the Thief: whatever they were about to do, it's yours now
export const STEAL = 15;
export const SWAP = 16;
const PLANT = 17;
const USE = 18;
export const SR0 = 100;
export const sly = u => !!u && u.cls == 'thief';
export const paceOf = u => (sly(u) ? 5 : PACE);
export const shN = () => (game.bigSh && sly(game.hero) ? 4 : 2);
export const THIEFHOW =
  '<h2>Wren, the Thief</h2><p>Every enemy shows what they’re about to do. Wren takes it.</p><div class="how">' +
  CLS.thief.how +
  '</div><p class="note">You can’t rob the same person again for two turns.</p><div class="row"><button data-i="thief">Start the fight</button><button data-i="leave">Not now</button></div>';
export const thiefFight = () => {
  shut();
  game.run = null;
  game.who2 = 'thief';
  startFight(1);
};
$('loot').addEventListener(
  'click',
  e => {
    const b = e.target.closest('[data-i=thief]');
    if (b) {
      e.stopImmediatePropagation();
      thiefFight();
    }
  },
  true,
);
export const backTo = f => !!((f.plan && f.plan.k == 'robbed') || f.blind || f.stun || unaware(f));
export const robbable = f => !f.guarded && !f.hang && gap(f, game.hero.tx, game.hero.ty) <= 1;
// What you'd get from them right now
// Plain hits do double what the enemy would have done with them
function takeOf(f) {
  const k = f.plan && f.plan.k;
  const d = 2 * dm(f);
  switch (f.kind) {
    case 'shield':
      return { k: 'shield', n: 'Shield', d: 'block a hit' };
    case 'archer':
      return { k: 'arrow', n: 'Arrow', d: d + ' damage', dmg: d, r: 200 };
    case 'leech':
      return { k: 'drink', n: 'Drink', d: wiz() ? '2, +3 mana' : '2, heal 2', dmg: 2, r: SR0 };
    case 'hound':
    case 'imp':
    case 'runt':
      return { k: 'bite', n: 'Pounce', d: d + ' damage', dmg: d, r: SR0 };
    case 'lamp':
      return { k: 'flame', n: 'Flame', d: 'set alight', dmg: 1, r: 115 };
    case 'caller':
      return k == 'summon'
        ? { k: 'imps', n: 'Imps', d: 'they’re yours' }
        : { k: 'hex', n: 'Hex', d: '4 damage', dmg: 4, r: 150 };
  }
  return k == 'booze'
    ? { k: 'booze', n: 'Booze', d: 'throw it', r: 125 }
    : k == 'shove'
      ? { k: 'shove', n: 'Big Shove', d: '4 spots' }
      : { k: 'slash', n: 'Slash', d: d + ' damage', dmg: d, r: 26 };
}
export const thiefR = () =>
  game.spell == SWAP ? SR0 : game.spell == USE && game.hero.loot ? game.hero.loot.r : 26;
const within = (u, q) => Math.hypot(u.x - game.hero.x, u.y - game.hero.y) <= q && los(game.hero, u);
export const swappable = u =>
  u != game.hero && u.hp > 0 && !u.hang && Math.hypot(u.x - game.hero.x, u.y - game.hero.y) <= SR0;
// While Steal is up, everyone shows what you could take, near or far, so you can plan the walk
export function thiefSays(u) {
  if (game.spell == STEAL) {
    if (!u.bad || u.hang) return '';
    if (u.guarded) return 'watching pockets';
    const t = takeOf(u);
    const w = t.n + (t.dmg ? ', ' + t.dmg : '');
    return gap(u, game.hero.tx, game.hero.ty) > 1
      ? w
      : (u.plan && ['kick', 'cut', 'prop', 'flee', 'relight'].includes(u.plan.k)
          ? 'stop them, take '
          : 'take ') + w;
  }
  if (game.spell == SWAP) return swappable(u) ? 'swap' : '';
  if (game.spell == PLANT)
    return gap(u, game.hero.tx, game.hero.ty) > 1 || u.hang
      ? ''
      : game.fuses.some(z => z.u == u)
        ? 'has one'
        : 'plant';
  const t = game.hero.loot;
  return t && u.bad && (t.k == 'slash' ? gap(u, game.hero.tx, game.hero.ty) <= 1 : within(u, t.r)) ? t.n : '';
}
export function armThief(i) {
  const arm1 = (k, t) => {
    game.spell = game.spell == k ? -1 : k;
    if (game.spell == k) say(t);
    hud();
  };
  const h = game.hero;
  if (i == 4) arm1(SWAP, 'Tap who to trade places with. Friends too.');
  else if (i == 5) {
    if (!h.pops) say('No bombs left.');
    else arm1(PLANT, 'Tap whose pocket it goes in.');
  } else if (i == 0) {
    const t = h.loot;
    if (!t) {
      const n = beside().filter(robbable).length;
      arm1(
        STEAL,
        n
          ? 'Tap who to rob. The dim ones are too far away.'
          : 'This is what you could take from each of them. Walk up to one to steal it.',
      );
      return;
    }
    if (t.k == 'shield')
      doAct(async () => {
        h.loot = null;
        h.ward = 'shield';
        sfx('clang', h.x);
        sparks(h.x, h.y - 9, 12, 40);
        say('Shield up. The next hit on Wren does nothing.');
        await wait(0.3);
      });
    else if (t.k == 'imps')
      doAct(async () => {
        const c = [];
        for (let y = h.ty - 2; y <= h.ty + 2; y++)
          for (let x = h.tx - 2; x <= h.tx + 2; x++)
            if (walk(x, y) && !hotTile(x, y) && los(h, { x: tc(x), y: tf(y) }))
              c.push([x, y, Math.min(...foes().map(f => gap(f, x, y)))]);
        if (!c.length) {
          h.ap++;
          say('No room for them here. Move somewhere open.');
          return;
        }
        h.loot = null;
        c.sort((a, b) => a[2] - b[2]);
        sfx('summon', h.x);
        for (const [x, y] of c.slice(0, 2)) {
          vfx('pillar', tc(x), tf(y) + 2, 0.8, { r: 8, h: 30 });
          vfx('ring', tc(x), tf(y), 0.6, { p: 'soul', r: 18 });
          game.bones.push({
            kind: 'bones',
            pet: 'imp',
            n: 'your imp',
            weak: 1,
            tx: x,
            ty: y,
            x: tc(x),
            y: tf(y),
            hp: 3,
            max: 3,
            dmg: 2,
            left: 3,
            ap: 0,
            mana: 0,
            drop: 0,
            hang: null,
            grabbed: 0,
            burning: 0,
            wet: 0,
            booze: 0,
            inc: 0,
            f: 0,
            d: 0,
            flip: 0,
          });
        }
        say('The imps look at Wren. Then they look at everyone else.');
        await wait(0.5);
      });
    else if (t.k == 'shove') {
      const b = beside().filter(f => !f.hang);
      if (!b.length) {
        say('Get beside someone first.');
        return;
      }
      game.bigSh = 1;
      game.spell = SHOVE;
      game.shoveTo = b.length == 1 ? b[0] : null;
      say(game.shoveTo ? WAY : 'Tap who to shove.');
      hud();
    } else
      arm1(
        USE,
        {
          arrow: 'Tap who to shoot.',
          slash: 'Tap someone beside Wren.',
          bite: 'Tap who to leap at.',
          drink: 'Tap who to drink from.',
          flame: 'Tap where to throw the flame.',
          hex: 'Tap where to throw the hex.',
          booze: 'Tap where to throw it.',
        }[t.k],
      );
  }
}
export function thiefHud(no) {
  const h = game.hero;
  const t = h.loot;
  const b0 = (i, n, d, off, on) => {
    const b = $('c' + i);
    b.hidden = false;
    b.innerHTML = n + `<small>${d}</small>`;
    b.disabled = no || off;
    b.style.borderColor = i == 0 && t ? '#ff78b2' : '';
    b.setAttribute('aria-pressed', !!on);
  };
  for (const i of [1, 2, 3]) $('c' + i).hidden = true;
  const near1 = beside().filter(f => !f.hang);
  b0(
    0,
    t ? t.n : 'Steal',
    t ? t.d : near1.length ? (near1.some(robbable) ? 'a move' : 'too wary') : 'see moves',
    (!t && !foes().some(f => !f.hang)) || (t && (t.k == 'slash' || t.k == 'shove') && !near1.length),
    game.spell == STEAL || game.spell == USE || (game.spell == SHOVE && game.bigSh),
  );
  b0(4, 'Swap', 'places', !all().some(swappable), game.spell == SWAP);
  b0(5, 'Plant', 'bomb, ' + h.pops, !h.pops || !near1.length, game.spell == PLANT);
}
export function tapThief(f, x, y) {
  if (game.spell == STEAL) {
    if (f) steal(f);
    else {
      game.spell = -1;
      say('');
      hud();
      tapFight(x, y, null);
    }
    return;
  }
  if (game.spell == PLANT) {
    f ? plant(f) : say('Tap an enemy beside Wren.');
    return;
  }
  if (game.spell == SWAP) {
    const u = tapped(
      all().filter(u => u != game.hero),
      x,
      y,
    );
    u ? swap(u) : say('Tap someone to trade places with.');
    return;
  }
  useLoot(f, x, y);
}
const dash = async (u, f, q = 6) => {
  const a = u.x;
  const b = u.y;
  const d = Math.hypot(f.x - a, f.y - b) || 1;
  look(u, f.x - a, f.y - b);
  await anim(0.16, k => {
    const z = Math.sin(k * 3.14) * q;
    u.x = a + ((f.x - a) / d) * z;
    u.y = b + ((f.y - b) / d) * z;
  });
  u.x = a;
  u.y = b;
};
export function steal(f) {
  if (game.lock || game.over || game.hero.loot) return;
  if (gap(f, game.hero.tx, game.hero.ty) > 1) {
    say('Too far. Wren has to be right beside them.');
    return;
  }
  if (f.hang) {
    say('They’re hanging on. Nothing to take.');
    return;
  }
  if (f.guarded) {
    say(cap1(f.n) + ' is watching their pockets. Try someone else.');
    return;
  }
  const t = takeOf(f);
  game.spell = -1;
  game.foe = f;
  doAct(async () => {
    const h = game.hero;
    await dash(h, f);
    h.loot = t;
    if (t.k == 'booze') f.bottles = Math.max(0, f.bottles - 1);
    if (t.k == 'shield') f.open = 1;
    f.dozing = 0;
    f.plan = { k: 'robbed', n: 'Robbed!' };
    f.guarded = 3;
    f.sure = 0;
    sfx('whoosh', f.x);
    sfx('light', h.x);
    for (let i = 0; i < 16; i++)
      game.parts.push({
        x: f.x + rnd(-6, 6),
        y: f.y - rnd(4, 18),
        vx: (h.x - f.x) * 2.4 + rnd(-6, 6),
        vy: (h.y - f.y) * 2.4 - 8,
        a: 0,
        l: 0.42,
        s: i % 3 ? '#ff78b2' : '#fff0c8',
        z: 2,
      });
    pop(h.x, h.y - 6, 'Stole ' + t.n, '#ff9ac6', 1);
    say(
      'Wren takes ' +
        ({
          arrow: 'the shot',
          shield: 'the shield',
          imps: 'the imps',
          booze: 'the bottle',
          flame: 'the flame',
        }[t.k] || 'the ' + t.n.toLowerCase()) +
        '. ' +
        cap1(f.n) +
        ' can’t do anything this turn.',
    );
    await wait(0.35);
  });
}
export function plant(f) {
  if (game.lock || game.over || !game.hero.pops) return;
  if (gap(f, game.hero.tx, game.hero.ty) > 1 || f.hang) {
    say('Wren has to be right beside them.');
    return;
  }
  if (game.fuses.some(z => z.u == f)) {
    say('They already have one.');
    return;
  }
  game.spell = -1;
  game.foe = f;
  doAct(async () => {
    await dash(game.hero, f, 4);
    game.hero.pops--;
    game.fuses.push({ u: f, x: f.x, y: f.y, n: theirs ? 1 : 2 });
    sfx('whoosh', f.x);
    pop(f.x, f.y - 8, 'Fsss', '#ffb060');
    say(
      theirs
        ? 'Wren plants a bomb on ' + f.n + '! It goes off when you end your turn. Get away from them!'
        : 'The bomb’s in. It goes off at the end of your next turn. Stay away from ' + f.n + '!',
    );
    await wait(0.3);
  });
}
// Bombs go off the moment you end your turn, before anybody else moves. So whoever planted it, there's always one whole
// turn of yours to see where it ended up and get clear, and the square you see is the square that blows
export async function bombsGo() {
  game.lock = true;
  game.myTurn = false;
  for (const z of [...game.fuses]) if (!game.over && --z.n <= 0) await popOff(z);
  game.myTurn = true;
  game.lock = false;
  if (game.over) hud();
  else refresh();
}
async function popOff(z) {
  const { x, y } = z.u && z.u.x > 0 ? z.u : z;
  game.fuses = game.fuses.filter(q => q != z);
  sfx('boom', x);
  boom(x, y);
  game.shake = 9;
  flash.push({ x, y, i: 7, z: 20, r: 260 });
  vfx('burst', x, y - 9, 0.85, { p: 'fire', r: 30 });
  vfx('ring', x, y, 0.5, { p: 'fire', r: 40 });
  for (let i = 0; i < 5; i++)
    vfx('star', x + rnd(-12, 12), y - 8 + rnd(-10, 8), 0.45, {
      p: i & 1 ? 'fire' : 'light',
      r: rnd(10, 20),
      n: 8,
      wait: i * 0.05,
    });
  spray(x, y - 8, 70, 160, PAL.fire, { up: 35 });
  game.hold = 0.06;
  beat(0.6, x, y);
  for (let i = 0; i < 18; i++)
    game.parts.push({
      x: x + rnd(-12, 12),
      y: y - 6 + rnd(-10, 8),
      vx: rnd(-16, 16),
      vy: rnd(-34, -8),
      a: 0,
      l: rnd(0.8, 1.8),
      s: '#2c262a',
      z: rnd(3, 6),
    });
  await wait(0.15);
  const who1 = z.u;
  for (const u of all().filter(u => !u.hang && near(u, x, y, 27))) {
    if (game.over) break;
    hurt(
      u,
      u == who1 ? 5 : 3,
      u == who1
        ? 'The bomb goes off in ' + u.n + '’s pocket!'
        : T2(u, 'The blast catches you.', 'The blast catches %.'),
    );
    if (game.over || u.hp <= 0) continue;
    if (u.booze) {
      u.booze = 0;
      scorch(u);
    }
    if (u != who1 && Math.hypot(u.x - x, u.y - y) > 4)
      await push(u, ...DIRS[(Math.round(Math.atan2(u.y - y, u.x - x) / (Math.PI / 4)) + 8) % 8], 1);
  }
  for (const o of [...game.props])
    if (!game.over && o.k == 'barrel' && Math.hypot(o.x - x, o.y - y) < 27) await explode(o);
  await wait(0.3);
}
// Arrows are aimed at the spot. Whoever's standing there takes it.
export function swap(u) {
  if (game.lock || game.over) return;
  if (!swappable(u)) {
    say(u.hang ? 'They’re hanging on.' : 'Too far away.');
    return;
  }
  game.spell = -1;
  doAct(async () => {
    const h = game.hero;
    const puff = v => {
      for (let i = 0; i < 18; i++)
        game.parts.push({
          x: v.x + rnd(-8, 8),
          y: v.y - 8 + rnd(-10, 10),
          vx: rnd(-14, 14),
          vy: rnd(-20, 4),
          a: 0,
          l: rnd(0.3, 0.8),
          s: i % 3 ? '#2a2438' : '#ff78b2',
          z: rnd(1, 3),
        });
    };
    if (tied(u)) snapChain(u);
    sfx('whoosh', h.x);
    puff(h);
    puff(u);
    const a = [h.tx, h.ty, h.x, h.y];
    const b = [u.tx, u.ty, u.x, u.y];
    await anim(0.2, k => {
      const z = Math.sin(k * 3.14) * 7;
      h.x = a[2] + (b[2] - a[2]) * k + ((b[3] - a[3]) / 40) * z;
      h.y = a[3] + (b[3] - a[3]) * k - z;
      u.x = b[2] + (a[2] - b[2]) * k - ((b[3] - a[3]) / 40) * z;
      u.y = b[3] + (a[3] - b[3]) * k + z * 0.4;
    });
    [h.tx, h.ty, h.x, h.y] = b;
    [u.tx, u.ty, u.x, u.y] = a;
    puff(h);
    puff(u);
    let n = '';
    for (const e of foes()) {
      const p = e.plan;
      if (!p || p.k != 'shoot' || (p.tg != h && p.tg != u)) continue;
      const o = p.tg == h ? u : h;
      if (o == e) {
        e.plan = { k: 'advance', n: 'Closing in', tg: h };
        continue;
      }
      p.tg = o;
      p.spot = 1;
      p.n = 'Shoot ' + (o == me ? 'you' : o.n) + ', ' + dm(e);
      n = ' The arrow is ' + (o == me ? 'yours' : o.n + '’s') + ' now.';
    }
    if (u.bad) {
      u.dozing = 0;
      if (u.kind == 'shield') look(u, h.x - u.x, h.y - u.y);
    }
    say((u == me ? 'You and Wren trade places.' : 'Wren and ' + u.n + ' trade places.') + n);
    await wait(0.25);
  });
}
export async function useLoot(f, x, y) {
  const h = game.hero;
  const t = h.loot;
  if (!t || game.lock || game.over) return;
  const spot = t.k == 'flame' || t.k == 'hex' || t.k == 'booze';
  if (!f && !spot) {
    say('Tap an enemy.');
    return;
  }
  if (f) {
    x = f.x;
    y = f.y;
  }
  if (game.room.high && !f && y >= LIP && y < FOOT) y = FOOT + 8;
  if (t.k == 'slash' ? gap(f, h.tx, h.ty) > 1 : Math.hypot(x - h.x, y - h.y) > t.r) {
    say('Too far away.');
    return;
  }
  if (!los(h, { x, y })) {
    say('Something is in the way.');
    return;
  }
  let u = f;
  if (t.k == 'arrow') {
    u = inPath(h, f);
    if (!u.bad) {
      say(cap1(u == me ? 'you' : u.n) + (u == me ? '’re' : ' is') + ' in the way.');
      return;
    }
  }
  let to = null;
  if (t.k == 'bite' && gap(f, h.tx, h.ty) > 1) {
    to = DIRS.map(([a, b]) => [f.tx + a, f.ty + b])
      .filter(([a, b]) => walk(a, b) && !hotTile(a, b))
      .sort((a, b) => Math.hypot(a[0] - h.tx, a[1] - h.ty) - Math.hypot(b[0] - h.tx, b[1] - h.ty))[0];
    if (!to) {
      say('No room to land beside them.');
      return;
    }
  }
  game.spell = -1;
  game.foe = f || game.foe;
  const D = Math.round(
    (t.dmg || 0) * (h.hidden == 1 ? (['arrow', 'slash', 'bite', 'hex'].includes(t.k) ? 1.5 : 3) : 1),
  );
  reveal();
  doAct(async () => {
    h.loot = null;
    look(h, x - h.x, y - h.y);
    const cut1 = (v, n, w) => {
      if (blocked(v, h.x, h.y)) clang(v);
      else {
        hurt(v, n, w);
        imbHit(h, v);
      }
    };
    const fly = async (k0, pal) => {
      const a = h.x;
      const b = h.y - 10;
      await anim(Math.max(0.15, Math.hypot(x - a, y - b) / 260), k =>
        spray(a + (x - a) * k, b + (y - 8 - b) * k, 3, 20, pal, { gv: -20, l: 0.6 }),
      );
    };
    if (t.k == 'arrow') {
      const a = h.x;
      const b = h.y - 10;
      const X = u.x;
      const Y = u.y - 9;
      sfx('whoosh', a);
      const q = vfx('arrow', a, b, 9, { dir: Math.atan2(Y - b, X - a) });
      await anim(Math.max(0.1, Math.hypot(X - a, Y - b) / 480), k => {
        q.x = a + (X - a) * k;
        q.y = b + (Y - b) * k;
      });
      q.l = 0;
      cut1(u, D, 'Shot with a stolen arrow.');
    } else if (t.k == 'slash') {
      sfx('whoosh', h.x);
      await dash(h, f, 8);
      cut1(f, D, 'That was supposed to be for you.');
    } else if (t.k == 'bite') {
      if (to) {
        const a = h.x;
        const b = h.y;
        sfx('whoosh', a);
        await anim(0.24, k => {
          h.x = a + (tc(to[0]) - a) * k;
          h.y = b + (tf(to[1]) - b) * k - Math.sin(k * 3.14) * 10;
        });
        h.tx = to[0];
        h.ty = to[1];
        h.x = tc(to[0]);
        h.y = tf(to[1]);
      }
      await dash(h, f);
      cut1(f, D, 'Wren lands on ' + f.n + '.');
    } else if (t.k == 'drink') {
      sfx('dark', f.x);
      for (let i = 0; i < 22; i++)
        game.parts.push({
          x: f.x + rnd(-6, 6),
          y: f.y - rnd(2, 16),
          vx: ((wiz() || h).x - f.x) * 2,
          vy: ((wiz() || h).y - f.y) * 2 - 8,
          a: 0,
          l: 0.45,
          pal: PAL.water,
          z: 2,
          gv: 0,
        });
      hurt(f, D, cap1(f.n) + ' goes pale. ' + (wiz() ? 'That’s 3 mana.' : 'Wren feels better.'));
      {
        const w = wiz();
        if (w && w.hp > 0) {
          w.mana = Math.min(10, w.mana + 3);
          pop(w.x, w.y, '+3 mana', '#9fc0ff');
        } else {
          h.hp = Math.min(h.max, h.hp + 2);
          pop(h.x, h.y, '+2 health', '#ff9a8a');
        }
      }
    } else if (t.k == 'booze') await boozeBy(h, x, y);
    else {
      const fire = t.k == 'flame';
      sfx(fire ? 'fire' : 'hex', h.x);
      await fly(0, fire ? PAL.fire : PAL.soul);
      vfx('burst', x, y - 6, 0.5, { p: fire ? 'fire' : 'soul', r: 15 });
      flash.push({ x, y, i: 3, g: fire ? 0 : 1 });
      let n = 0;
      if (fire) {
        ignite(x, y, 0.7, 0, true);
        for (const l of game.lights)
          if (!l.on && flamey(l) && !l.kicked && !l.fall && Math.hypot(l.x - x, l.y - y) < 20) l.on = true;
      }
      for (const v of all())
        if (v != h && near(v, x, y, 13)) {
          n = 1;
          const wet = v.booze;
          v.booze = 0;
          hurt(
            v,
            wet ? Math.max(4, D + 2) : D,
            wet ? 'The booze goes up!' : T2(v, 'It catches you.', 'It catches %.'),
          );
          if ((fire || wet) && v.hp > 0) scorch(v, 2);
        }
      for (const o of [...game.props])
        if (fire && !game.over && o.k == 'barrel' && Math.hypot(o.x - x, o.y - y) < 18) await explode(o);
      if (!n) say('It lands on the floor.');
    }
    await wait(0.3);
  });
}
