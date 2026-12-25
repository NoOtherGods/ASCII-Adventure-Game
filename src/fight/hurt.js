// Damage, and what follows

import { fallBody, hitBody } from '../art/bodies.js';
import { PAL, spray, vfx } from '../art/effects.js';
import { Ends } from '../art/ends.js';
import { lookOf } from '../art/looks.js';
import { prop } from '../art/paint.js';
import { HP, SA, SC, SF, SK, SL, SR, SS } from '../art/sprites.js';
import { SHOW } from '../core/flags.js';
import { game } from '../core/game.js';
import { cv } from '../core/gpu.js';
import { beat, sfx } from '../core/sound.js';
import { me } from '../core/state.js';
import { $, rnd } from '../core/util.js';
import { scr } from '../core/view.js';
import { bossDown, shieldRunt } from '../enemies/boss.js';
import { plunge } from './cliffs.js';
import { launch, launchBy } from './launch.js';
import { vt } from './push.js';
import { foes, pals } from './units.js';
import { T2, cap1 } from './words.js';
import { onNumber } from '../heroes/executioner.js';
import { CLS, wiz } from '../heroes/heroes.js';
import { patch } from '../heroes/mage.js';
import { unchair } from '../heroes/mimic.js';
import { guardOf, shieldHit } from '../heroes/warrior.js';
import { Test } from '../modes/test.js';
import { ui } from '../rooms/load.js';
import { coinReady, flipCoin } from '../run/gear.js';
import { boom, cursed, proc } from '../run/loot.js';
import { runEnd } from '../run/run.js';
import { hud } from '../ui/hud.js';
import { crack, gore } from '../world/marks.js';
import { flash, puddles, say, shards, sparks, spill } from '../world/stuff.js';
import { wreckNear } from '../world/wreck.js';

export function pop(x, y, t, c, big) {
  const e = document.createElement('span');
  e.className = big ? 'pop big' : 'pop';
  e.textContent = t;
  e.style.color = c;
  const [a, b] = scr(x, y - (SHOW.bodies ? 28 : 20));
  e.style.left = a + 'px';
  e.style.top = b + 'px';
  cv.parentElement.append(e);
  setTimeout(() => e.remove(), 850);
}

export const check = () => {
  bossDown();
  if (me.hp <= 0 && coinReady() && foes().length) return;
  if (!game.over && (!foes().length || !pals().length)) {
    game.over = true;
    game.spell = -1;
    Test.over();
    sfx(foes().length ? 'lose' : 'win');
    if (game.run)
      setTimeout(() => {
        if (game.run && game.over && game.fight && !foes().length == !!pals().length) runEnd();
      }, 1500);
  }
};
export function hurt(u, n, why) {
  if (game.over || u.hp <= 0) return;
  hitBody(u, n);
  if (n > 3 && !u.hang) wreckNear(u.x, u.y - 3, 13);
  if (u.kind == 'boss' && game.myTurn && n > 0) {
    const g = shieldRunt(u);
    if (g) {
      pop(g.x, g.y - 8, 'Takes the hit!', '#ffd0a0', 1);
      vfx('ring', g.x, g.y, 0.3, { p: 'light', r: 14 });
      if (!game.said1.g) {
        game.said1.g = 1;
        say('A runt jumps in the way! Clear the ones beside the ringleader first.');
      }
      hurt(g, n);
      return;
    }
  }
  if (game.org && u.bad && n > 0) n += 2;
  if (!u.bad && n > 0 && !u.hang) {
    const e = game.mob.find(e => e.act);
    const w = u.cls == 'warrior' && u.brace != null ? u : !game.myTurn && e && guardOf(u, e.x, e.y);
    if (w) {
      shieldHit(w, u, n);
      return;
    }
  }
  if (u.ward && n > 0 && !u.hang) {
    if (u.ward == 'reel') {
      u.ward = 0;
      pop(u.x, u.y, 'Missed!', '#dff4ff', 1);
      sfx('whoosh', u.x);
      say(
        T2(u, 'You’re already gone. It hits nothing but air.', '% is already gone. It hits nothing but air.'),
      );
      hud();
      return;
    }
    const ice = u.ward == 'ice';
    u.ward = 0;
    pop(u.x, u.y, 'Blocked', '#dff4ff', 1);
    sfx(ice ? 'shatter' : 'clang', u.x);
    if (ice) shards(u.x, u.y, 8, ['#e8f8ff', '#a8d8ee', '#ffffff'], 34);
    sparks(u.x, u.y - 9, 14, 50);
    say(
      (ice ? 'The ice breaks, and ' : 'The stolen shield takes it, and ') +
        (u == me ? 'you’re' : u.n + ' is') +
        ' fine.',
    );
    hud();
    return;
  }
  const hp0 = u.hp;
  if (game.run && !u.bad && n > 0)
    for (const q of cursed(u, 'weak'))
      if (q.ce == 'fire' && /burn|fire|coal|flame|blows|Ignit|hex/i.test(why || '')) n *= 2;
      else if (q.ce == 'arrows' && /arrow/i.test(why || '')) n++;
  if (u.guard && n > 1) n--;
  if (u.hang && n > 0) {
    pop(u.x, u.y, '-' + n, '#ffe08a');
    plunge(u, T2(u, 'You lose your grip and fall.', '% loses their grip and falls.'));
    game.links = game.links.filter(l => l.a != u && l.b != u);
    return;
  }
  if (u.chair && n > 0) {
    unchair(u);
    u.hidden = false;
    if (u == me) game.lamp = me.dark ? 0 : 1;
  }
  let fl0 = launchBy(u, n);
  Ends.cause(u, n, why);
  gore(u, n, n >= u.hp);
  if (n >= 6) crack(u.x, u.y, 12, 5);
  u.hp = Math.max(0, u.hp - n);
  const dead = u.hp <= 0;
  const heavy = n > 4 || (dead && !u.weak);
  pop(u.x, u.y, '-' + n, u.bad ? '#ffe08a' : '#ff8a78', heavy);
  game.shake = Math.max(game.shake, heavy ? 6 + n : 3 + n);
  game.hold = heavy ? 0.09 : 0.05;
  sparks(u.x, u.y - 9, heavy ? 34 : 8, heavy ? 90 : 34);
  sfx(heavy ? 'big' : u.bad ? 'hit' : 'ouch', u.x);
  if (heavy) {
    beat(dead ? 1 : 0.6, u.x, u.y);
    flash.push({ x: u.x, y: u.y, i: 3.5, w: u.bad ? 1 : 0 });
  }
  if (!u.bad && u.kind != 'bones')
    $('vg').animate([{ opacity: Math.min(0.9, 0.25 + n * 0.13) }, { opacity: 0 }], 420);
  if (why) say(why);
  const onN = onNumber(u);
  if (onN && !fl0) fl0 = launchBy(u, 6);
  if (u.hp <= 0) finish(u);
  if (fl0 && !(dead && u.hp > 0)) launch(u, fl0, u.hp <= 0 || u.x < 0);
  if (u.hp <= 0);
  else if (!u.bad) {
    proc('hit', u, { f: game.mob.find(e => e.act) });
    if (hp0 > 3 && u.hp <= 3) proc('low', u);
  }
  hud();
}
export function scorch(u, n = 1) {
  if (u.hp <= 0) return;
  if (u.wet) {
    pop(u.x, u.y, 'Wet', '#9adcff');
    return;
  }
  u.burning = Math.max(u.burning, n);
}
export const crumble = u => {
  u.hp = 0;
  sfx('bones', u.x);
  if (u.kind == 'imp' && !vt(u.tx, u.ty)) {
    const x = u.x | 0;
    const y = u.y | 0;
    const undo = patch(x - 6, y - 6, 13, 8);
    prop(
      ['..kwwk.k..', '.kwkwkkwk.', 'kwwkwwwkwk', '.kkkkkkkk.'],
      { k: [30, 18, 38], w: [196, 186, 170] },
      x,
      y,
      0,
      '%',
    );
    game.dirty = true;
    game.gdirty = game.gdirty || 0.02;
    game.corpses.push({ x, y, kind: 'imp', undo });
  }
  game.mob = game.mob.filter(v => v != u);
  game.bones = game.bones.filter(v => v != u);
  for (let i = 0; i < 16; i++)
    game.parts.push({
      x: u.x + rnd(-5, 5),
      y: u.y - 6 + rnd(-6, 6),
      vx: rnd(-10, 10),
      vy: rnd(-22, -4),
      a: 0,
      l: rnd(0.4, 1),
      s: i % 3 ? '#2a1c3a' : '#7affb0',
      z: rnd(1, 3),
    });
  shards(u.x, u.y, 4, ['#4a3466', '#2a1c3a'], 7);
  u.x = u.y = -99;
  u.tx = u.ty = -9;
};
export function finish(u, fell) {
  for (const z of game.fuses)
    if (z.u == u) {
      z.x = u.x;
      z.y = u.y;
      z.u = null;
    }
  if (fell) game.fuses = game.fuses.filter(z => z.u || z.x != u.x || z.y != u.y);
  CLS[u.cls]?.lets?.(u);
  if (u == me && coinReady()) {
    flipCoin();
    return;
  }
  const x = u.x | 0;
  const y = u.y | 0;
  u.hang = null;
  if (u.kind == 'bones') {
    crumble(u);
    if (!fell) say(cap1(u.n) + ' falls apart.');
    check();
    return;
  }
  if (u.bad) {
    game.links = game.links.filter(l => l.a != u && l.b != u);
    proc(
      'kill',
      game.myTurn && game.hero && !game.hero.bad && game.hero.kind != 'bones' ? game.hero : me,
      fell ? {} : { x, y },
    );
    if (u.stole && wiz() && wiz().hp > 0) {
      {
        const w = wiz();
        if (w) {
          w.mana = Math.min(10, w.mana + u.stole);
          pop(w.x, w.y, '+' + u.stole + ' mana', '#9fc0ff');
        }
      }
      spray(x, y - 6, 20, 60, PAL.water, { gv: -20 });
    }
    if (u.kind == 'lamp' && !fell) {
      sfx('glass', x);
      shards(x, y, 8, ['#ffd98a', '#fff2c4', '#3a2620'], 16);
      spill(x, y, 0, 10, 14);
      puddles[puddles.length - 1].lit = 1;
      flash.push({ x, y, i: 3, g: 0 });
      boom(x, y);
    }
    if ((u.kind == 'imp' || u.kind == 'leech') && !fell) crumble(u);
    else {
      if (!fell) {
        if (SHOW.bodies && lookOf(u)) fallBody(u, x, y);
        else game.corpses.push({ x, y, kind: u.kind, undo: patch(x - 8, y - 6, 17, 8) });
        if (SHOW.bodies && lookOf(u));
        else if (u.kind == 'hound')
          prop(['..kkkkkk.kk.', '.kddDDddkdDk', 'kddddddddkww', '.kkkkkkkkkk.'], HP, x, y, 0, '%');
        else
          prop(
            ['...kkkkkk.....', '.kccccccrrsskk', 'kccccccccrsshk', '.kkllkkkkkkkk.'],
            { caller: SC, shield: SS, archer: SA, lamp: SL, captain: SK, lost: SR }[u.kind] || SF,
            x,
            y,
            0,
            '%',
          );
        game.dirty = true;
        game.gdirty = 0.01;
      }
      game.mob = game.mob.filter(v => v != u);
      u.x = u.y = -99;
      u.tx = u.ty = -9;
    }
    u.drop = 0;
    if (!fell && u.kind != 'imp')
      say(
        u.kind == 'lost'
          ? 'Rook looks at you for a second. Then he’s gone.'
          : cap1(u.n) + ' is down.' + (u.kind == 'lamp' ? ' Their lantern bursts.' : ''),
      );
    if (
      u.kind == 'caller' &&
      game.mob.some(v => v.kind == 'imp') &&
      !game.mob.some(v => v.kind == 'caller')
    ) {
      for (const v of game.mob.filter(v => v.kind == 'imp')) crumble(v);
      say('With the summoner gone, the imps fall apart.');
    }
  } else {
    u.burning = 0;
    u.hidden = false;
    if (fell) u.tx = u.ty = -9;
    else {
      u.down = 1;
      u.f = 3;
      u.d = 0;
      u.flip = 0;
      say(
        T2(
          u,
          game.duo ? 'You’re down. ' + game.mate.n + ' can still help you up.' : 'You died.',
          '% is down. Get next to them to help them up.',
        ),
      );
    }
  }
  check();
  ui();
}

// Blinded, stunned or frozen all cost an enemy its turn. After one, it's braced for a couple of rounds.
export function disable(u, k) {
  if (u.hp <= 0) return false;
  if (u.wary > 0) {
    pop(u.x, u.y - 8, 'Braced', '#d8c8b0');
    return false;
  }
  u[k] = 1;
  u.wary = 3;
  return true;
}
export const daze = u => (u.bad ? disable(u, 'stun') : (CLS[u.cls]?.lets?.(u), (u.daze = 1), true));
