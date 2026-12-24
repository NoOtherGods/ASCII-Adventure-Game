// Picking a move, then who or where

import { game } from '../core/game.js';
import { cv } from '../core/gpu.js';
import { me } from '../core/state.js';
import { $, clamp } from '../core/util.js';
import { scr, side } from '../core/view.js';
import { KIND } from '../enemies/kinds.js';
import { doorOut } from '../fight/doors.js';
import { goHelp } from '../fight/help.js';
import { trace, walkTo } from '../fight/move.js';
import { HR } from '../fight/sight.js';
import { TS, TW } from '../fight/state.js';
import { PACE, SHOVE, WAY, beside, legs1, shoveAt, strike, thruDoor } from '../fight/strike.js';
import { doAct, farOf, mateSays, refresh, reveal, switchTo } from '../fight/turn.js';
import { DIRS, at, close, foes, gap, hotTile, pals } from '../fight/units.js';
import { cap1 } from '../fight/words.js';
import { AXE } from '../heroes/executioner.js';
import { CL, mag } from '../heroes/heroes.js';
import { DRIFT, FR, RANGE, SPELL, bless, cast, driftSlot, knows, price } from '../heroes/mage.js';
import { FLIP } from '../heroes/magnet.js';
import {
  HOOK,
  LINK,
  PICK2,
  YANK,
  aimThrow,
  anchors,
  chainWall,
  guard,
  held,
  hook,
  letGo,
  linkable,
  pickLink,
  sweep,
  yank,
  yankable,
} from '../heroes/rook.js';
import { SR0, STEAL, SWAP, armThief, sly, tapThief } from '../heroes/thief.js';
import { onTheirOwn } from '../run/strangers.js';
import { hud, ints } from './hud.js';
import { topY } from './labels.js';
import { menu, say } from '../world/stuff.js';
import { boozeBy } from '../world/things.js';

const showTargets = () => {
  const bow = game.kickO && game.kickO.aim && game.hero.cls == 'archer';
  if (
    !game.fight ||
    game.lock ||
    game.over ||
    !game.cam ||
    game.pan ||
    (!bow &&
      (game.spell < 0 ||
        game.kickO ||
        [3, 7, 8, SHOVE, YANK].includes(game.spell) ||
        (game.spell >= 30 &&
          !(
            (game.hero.cls == 'magnet' && game.spell != FLIP) ||
            game.spell == AXE ||
            (game.hero.cls == 'mimic' && CL().range())
          ))))
  )
    return;
  const V = cv.clientWidth;
  const Z = cv.clientHeight;
  const b = $('tip').textContent ? $('tip').offsetTop : Z - 60;
  const l = foes()
    .filter(f => !f.gone)
    .sort(
      (p, q) =>
        Math.hypot(p.x - game.hero.x, p.y - game.hero.y) - Math.hypot(q.x - game.hero.x, q.y - game.hero.y),
    );
  if (!l.length) return;
  const far = bow
    ? 0
    : game.spell >= 30
      ? CL().range
        ? CL().range()
        : 0
      : mag(game.hero) && RANGE[game.spell]
        ? farOf(game.spell)
        : game.spell == 9
          ? 125
          : game.spell == HOOK
            ? HR
            : game.spell == SWAP
              ? SR0
              : 0;
  if (far && l[0].bad && Math.hypot(l[0].x - game.hero.x, l[0].y - game.hero.y) > far) {
    say(
      'No enemy is close enough. The dotted ring is how far it goes.' +
        (mag(game.hero) && FR[game.spell] && pals().length > 1 && !onTheirOwn()
          ? ' You can still help ' + mateSays() + '.'
          : ''),
    );
    return;
  }
  const L = side ? 100 : 30;
  const R = V - (side ? 190 : 30);
  const T = topY() + 34;
  const B = b - 18;
  const at = l.map(f => scr(f.x, f.y - 8));
  if (at.some(([x, y]) => x > L - 10 && x < R + 10 && y > T - 20 && y < B + 6)) return;
  const [x, y] = at[0];
  const k = V / (cv.width / game.scale);
  const [hx, hy] = scr(game.hero.x, game.hero.y - 8);
  let dx = x < L ? x - L : x > R ? x - R : 0;
  let dy = y < T ? y - T : y > B ? y - B : 0;
  if (bow) {
    dx = clamp(dx, Math.min(0, hx - R), Math.max(0, hx - L));
    dy = clamp(dy, Math.min(0, hy - B), Math.max(0, hy - T));
  }
  game.pan = game.lookT = [
    clamp(game.cam[0] + cv.width / game.scale / 2 + dx / k, 0, game.RW),
    clamp(game.cam[1] + cv.height / game.scale / 2 + dy / k, 0, game.RH),
  ];
};
export const armSpell = i => {
  armSpell1(i);
  showTargets();
};
const armSpell1 = i => {
  if (game.lock || game.over || !game.hero.ap) return;
  if (game.hero.hang) {
    say('Climb up first.');
    return;
  }
  if (sly(game.hero)) {
    armThief(i);
    return;
  }
  if (CL().arm) {
    CL().arm(i);
    return;
  }
  if (game.hero.cls == 'rook') {
    game.linkA = null;
    const arm1 = (k, t) => {
      game.spell = game.spell == k ? -1 : k;
      if (game.spell == k) say(t);
      hud();
    };
    if (i == 0) {
      if (held()) aimThrow();
      else arm1(HOOK, 'Pick who to drag to Rook. Friends too.');
    } else if (i == 1) {
      if (held()) {
        const f = held();
        letGo();
        game.spell = -1;
        say('Rook lets go of ' + f.n + '.');
        refresh();
      }
    } else if (i == 4) {
      game.linkA = held();
      if (!game.linkA && !foes().some(linkable)) say('Nobody in reach to chain.');
      else arm1(LINK, game.linkA ? PICK2 : 'Pick who to chain.');
    } else if (i == 5) {
      game.yanks = yankable();
      arm1(
        YANK,
        held()
          ? 'Pick a spot. ' + cap1(held().n) + ' comes too, and smashes into everyone on the way.'
          : 'Pick a glowing spot. Rook can fly over gaps.',
      );
    } else if (i == 2) sweep();
    else if (i == 3) guard();
    return;
  }
  {
    const g = driftSlot(i);
    if (g) {
      DRIFT[g].arm();
      return;
    }
    if (!knows(i)) {
      say('Not in this room.');
      return;
    }
  }
  if (price(i).c > game.hero.mana) {
    say('Not enough mana. Get closer to a source.');
    return;
  }
  if (i == 3) {
    const o = pals().find(u => u != game.hero);
    if (o && game.spell != 3) {
      game.spell = 3;
      say('Tap ' + mateSays() + ' to hide them, or press Shadow again to hide yourself.');
      hud();
    } else cast(3, game.hero.x, game.hero.y);
    return;
  }
  game.spell = game.spell == i ? -1 : i;
  if (game.spell >= 0)
    say(
      SPELL[i].t + (FR[i] && i != 1 && pals().length > 1 ? ' Or tap ' + mateSays() + ' to help them.' : ''),
    );
  hud();
};

const bodyGap = (u, x, y) => Math.hypot(u.x - x, Math.max(0, y - u.y - 2, u.y - (u.weak ? 9 : 18) - y));
export const tapped = (l, x, y) =>
  l
    .filter(u => u.x > 0 && bodyGap(u, x, y) < 12)
    .sort((a, b) => bodyGap(a, x, y) - bodyGap(b, x, y) || Math.abs(a.y - 9 - y) - Math.abs(b.y - 9 - y))[0];
export const tagged = (X, Y) => {
  for (const e of ints)
    if (!e.hidden && e.u && e.u.x > 0 && e.u.hp > 0) {
      const q = e.getBoundingClientRect();
      if (X > q.left - 3 && X < q.right + 3 && Y > q.top - 3 && Y < q.bottom + 3) return e.u;
    }
};
export function tapFight(x, y, l) {
  if (game.lock || game.over) return;
  const f = tapped(foes(), x, y);
  const p = tapped(
    game.team.filter(u => u != game.hero),
    x,
    y,
  );
  if (game.spell == YANK) {
    yank(x, y);
    return;
  }
  if (game.spell == LINK) {
    if (f && linkable(f)) pickLink(f);
    else if (!game.linkA) say(f ? 'Out of reach, or already chained.' : 'Tap an enemy to chain.');
    else {
      const w = close(anchors(game.linkA), { x, y: y + 6 });
      if (w && Math.hypot(w.x - x, w.y - y - 6) < 26) chainWall(game.linkA, w);
      else say(PICK2);
    }
    return;
  }
  if (game.spell == HOOK) {
    const u =
      f ||
      tapped(
        game.team.filter(u => u != game.hero && u.hp > 0),
        x,
        y,
      );
    if (u) hook(u);
    else say('Tap an enemy, or your friend.');
    return;
  }
  if (game.spell >= 30) {
    CL().tap(f, x, y);
    return;
  }
  if (game.spell >= STEAL) {
    tapThief(f, x, y);
    return;
  }
  if (game.spell == SHOVE) {
    const t = game.shoveTo;
    if (!t || !beside().includes(t)) {
      if (f && !f.hang && gap(f, game.hero.tx, game.hero.ty) <= 1) {
        game.shoveTo = f;
        say(WAY);
        hud();
      } else say('Tap someone right next to you.');
      return;
    }
    const X = x - t.x;
    const Y = y - t.y;
    if (Math.hypot(X, Y) < 9) {
      shoveAt(t);
      return;
    }
    const [a, b] = DIRS[(Math.round(Math.atan2(Y, X) / (Math.PI / 4)) + 8) % 8];
    if (at(game.hero, t.tx + a, t.ty + b)) {
      say('You’re standing there. Pick another way.');
      return;
    }
    shoveAt(t, a, b);
    return;
  }
  if (game.hero.hang && !p) {
    strike();
    return;
  }
  if (game.spell >= 0) {
    if (game.spell == 9) {
      if (Math.hypot(x - game.hero.x, y - game.hero.y) > 125) {
        say('Too far away.');
        return;
      }
      game.spell = -1;
      game.hero.bottles--;
      reveal();
      doAct(() => boozeBy(game.hero, x, y));
    } else if (game.spell == 3) {
      if (p && p.hp > 0) bless(3, p);
      else if (tapped([game.hero], x, y)) cast(3, game.hero.x, game.hero.y);
      else say('Tap your friend, or press Shadow again for yourself.');
    } else if (
      p &&
      p.hp > 0 &&
      FR[game.spell] &&
      game.spell != 1 &&
      (!f || bodyGap(p, x, y) <= bodyGap(f, x, y))
    )
      bless(game.spell, p);
    else
      cast(
        game.spell,
        f && game.spell != 8 && game.spell != 7 ? f.x : x,
        f && game.spell != 8 && game.spell != 7 ? f.y : y,
      );
    return;
  }
  if (f) {
    game.foe = f;
    if (gap(f, game.hero.tx, game.hero.ty) <= 1 || thruDoor(f)) strike(f);
    else {
      say(
        KIND[f.kind].tip ||
          'Get next to ' + f.n + ' to hit or shove, or pick a ' + (mag(game.hero) ? 'spell.' : 'move.'),
      );
      hud();
    }
    return;
  }
  if (p) {
    if (p.down) goHelp(p);
    else switchTo(p);
    return;
  }
  if (l && (l.kick || l.type == 'swing') && !l.kicked && !l.fall) {
    menu(l);
    return;
  }
  const X = (x / TS) | 0;
  const Y = (y / TS) | 0;
  const D = doorOut(X, Y);
  let k = Y * TW + X;
  if (D && game.reachMe && !game.reachMe.has(k) && game.reachMe.has(D.ty * TW + D.tx)) k = D.ty * TW + D.tx;
  if (!game.reachMe || !game.reachMe.has(k)) {
    say(hotTile(X, Y) ? 'That spot is on fire.' : 'You can’t get there this turn.');
    return;
  }
  return stepTo(k);
}
export function stepTo(k) {
  const pth = trace(game.reachMe, k);
  if (!pth.length) return;
  const c = legs1(game.hero, pth.length);
  if (c > game.hero.ap) return;
  return doAct(async () => {
    game.hero.left = (game.hero.left || 0) + c * PACE - pth.length;
    game.hero.walked = 1;
    if (game.hero.chair) reveal();
    await walkTo(game.hero, pth);
    if (game.hero.left && !game.over && game.hero.hp > 0 && !game.walkTip) {
      game.walkTip = 1;
      say('You can still move ' + game.hero.left + ' more for free this turn. Bright dots are free.');
    }
    if (game.hero.hidden && !sly(game.hero) && foes().some(f => gap(f, game.hero.tx, game.hero.ty) <= 1)) {
      reveal();
      say('They spot ' + (game.hero == me ? 'you' : game.hero.n) + ' up close.');
    }
  }, c);
}
