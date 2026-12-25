// Bots that can play everyone

import { game } from '../core/game.js';
import { $ } from '../core/util.js';
import { blocked, isBlade } from '../enemies/kinds.js';
import { doorOut } from '../fight/doors.js';
import { fallen, helpUp } from '../fight/help.js';
import { slide } from '../fight/push.js';
import { inPath, los } from '../fight/sight.js';
import { TW, tc, tf } from '../fight/state.js';
import { beside, shoveAt, strike, strikeDmg, thruDoor } from '../fight/strike.js';
import { doAct, reveal } from '../fight/turn.js';
import { DIRS, all, foes, gap, near, pals, unitAt } from '../fight/units.js';
import {
  PINR,
  flight,
  hop,
  hopTo,
  pin,
  pinWay,
  recall,
  recallDmg,
  shoot,
  shotDmg,
  solidAt,
  watch,
} from '../heroes/archer.js';
import { AXR, axe, cleave, nick } from '../heroes/executioner.js';
import {
  FLARE,
  GUST,
  bless,
  cast,
  flare,
  flareHits,
  gifts,
  gust,
  gustWay,
  inGust,
  price,
  washed,
} from '../heroes/mage.js';
import { MGR, dirTo, flipMag, markMag, marked, repel, slamFor, snapAll, snapPlan } from '../heroes/magnet.js';
import { TGR, beChair, edible, rollLine, rollTo, swallow, tongue } from '../heroes/mimic.js';
import { PR, doorFits, paintDoor, slam, slamHits, smear, worthOf } from '../heroes/painter.js';
import {
  anchors,
  chainWall,
  guard,
  haul,
  held,
  hook,
  hookable,
  hurl,
  letGo,
  linkable,
  mowed,
  stuckHook,
  sweep,
  yank,
  yankable,
} from '../heroes/rook.js';
import { armThief, plant, robbable, steal, swap, swappable, useLoot } from '../heroes/thief.js';
import { arcHit, brace, charge, chargeLine, cover, payback, taunt } from '../heroes/warrior.js';
import { armSpell, tapFight } from '../ui/targets.js';
import { useRoom } from '../world/things.js';

// Bots that can play every class: strangers you meet fight on their own with this, and so do the demo's watched fights
export const Bot = (() => {
  const AI = {};
  const isB = isBlade;
  const pr = n => price(n).c <= game.hero.mana;
  AI.mage = (h, F, add) => {
    const o = pals().find(u => u != h);
    const D = f => Math.hypot(f.x - h.x, f.y - h.y);
    if (o && o.hp < 4 && pr(4) && !o.ward && los(h, o) && D(o) < 125 && !$('c4').hidden)
      add('ice armor', 2.5, () => bless(4, o));
    for (const f of F) {
      const d = D(f);
      if (d < 138 && d > 24 && pr(0))
        add(
          'fire',
          4.2 +
            (f.hp <= 5 ? 0.6 : 0) +
            F.filter(q => q != f && near(q, f.x, f.y, 25)).length * 2 +
            (f.kind == 'caller' ? 1.5 : 0) +
            (f.weak ? -1 : 0),
          () => cast(0, f.x, f.y),
        );
      if (f.wet && d < 112 && pr(5)) add('shock', 4 + (f.kind == 'caller' ? 2 : 0), () => cast(5, f.x, f.y));
      if (!f.wet && d < 80 && pr(1)) add('water', 2, () => cast(1, f.x, f.y));
    }
  };
  AI.rook = (h, F, add) => {
    for (const f of F)
      if (held() != f && hookable(f) && !stuckHook(f)) {
        const hv = held();
        const q = haul(f, h);
        add(
          'hook',
          (f.hang
            ? 8
            : q.hit == 'fall'
              ? 6
              : q.hit == 'fire' || q.hit == 'lava'
                ? 3.5
                : q.hit == 'body'
                  ? 2
                  : q.path.length
                    ? 1.6 + (f.kind == 'caller' ? 2 : 0)
                    : 0.8) + (hv ? -0.8 : 0.6),
          () => {
            letGo();
            hook(f);
          },
        );
      }
    const o = pals().find(u => u != h);
    if (o && o.hang && hookable(o))
      add('hook', 9, () => {
        letGo();
        hook(o);
      });
    const g = held();
    if (o && !o.hang && !g && hookable(o) && (o.inc || 0) > 1 && o.ward != 'reel' && haul(o, h).path.length)
      add('reel', 1.5 + o.inc * 0.7, () => hook(o));
    if (g) {
      let bb = null;
      for (const k of yankable().keys()) {
        const n = mowed(tc(k % TW), tf((k / TW) | 0)).length;
        if (n && (!bb || n > bb.n)) bb = { n, k };
      }
      if (bb) add('ball', 2.2 + bb.n * 2, () => yank(tc(bb.k % TW), tf((bb.k / TW) | 0)));
      for (let n = 0; n < 16; n++) {
        const A = (n * Math.PI) / 8;
        const q = slide({ ...g, of: g, tx: h.tx, ty: h.ty }, 0, 0, 4, 0, A);
        add(
          'throw',
          1.7 +
            (q.hit == 'fall' ? 5 : q.hit == 'drop' ? 3.5 : q.dmg || 0) +
            Math.min(2, (beside().length - 1) * 1.6),
          () => hurl(A),
        );
      }
      if (isB(g) && !game.links.some(l => l.b.post)) {
        const w = anchors(g)[0];
        if (w) add('wallchain', F.length > 1 ? 2.9 : 1, () => chainWall(g, w));
      }
    }
    const L = F.filter(linkable);
    if (L.length > 1 && !game.links.length)
      add('link', 1.8, () => {
        armSpell(4);
        tapFight(L[0].x, L[0].y - 6, null);
        if (!game.lock) {
          const m = foes().filter(linkable)[0];
          if (m) tapFight(m.x, m.y - 6, null);
        }
      });
    if (!g && !beside().length && F.length) {
      const Y = [...yankable().keys()]
        .map(k => [k, Math.min(...F.map(f => gap(f, k % TW, (k / TW) | 0)))])
        .filter(q => q[1] <= 1);
      if (Y.length) {
        const k = Y[(Math.random() * Y.length) | 0][0];
        add('yank', 1.5, () => yank(tc(k % TW), tf((k / TW) | 0)));
      }
    }
    const n = beside().length;
    if (n > 1 && !g) add('sweep', n * 1.5, () => sweep());
    if (!h.guard && h.ap == 1) add('guard', 1, () => guard());
  };
  AI.rook.melee = 1;
  AI.thief = (h, F, add) => {
    const t = h.loot;
    if (!t) {
      for (const f of beside())
        if (robbable(f))
          add('steal', 3.5 + (f.plan.dmg || 0) / 2 + (f.plan.k == 'summon' ? 3 : 0), () => steal(f));
    } else if (t.k == 'shield' || t.k == 'imps') add('use ' + t.k, 3.6, () => armThief(0));
    else if (t.k == 'shove') {
      for (const f of beside())
        if (!f.hang)
          for (const [a, c] of DIRS) {
            if (f.tx + a == h.tx && f.ty + c == h.ty) continue;
            const q = slide(f, a, c, 4);
            add('use shove', 2 + (q.hit == 'fall' ? 5 : q.dmg || 0), () => {
              armThief(0);
              shoveAt(f, a, c);
            });
          }
    } else
      for (const f of F) {
        const d = Math.hypot(f.x - h.x, f.y - h.y);
        if (
          t.k == 'slash'
            ? gap(f, h.tx, h.ty) <= 1
            : d <= t.r && los(h, f) && (t.k != 'arrow' || inPath(h, f).bad)
        )
          add('use ' + t.k, 3 + (t.dmg || 1) / 2 + (f.hp <= (t.dmg || 0) ? 1.5 : 0), () =>
            useLoot(f, f.x, f.y),
          );
      }
    for (const f of beside())
      if (h.pops && !f.hang && !game.fuses.some(z => z.u == f))
        add('plant', 2.6 + F.filter(v => Math.hypot(v.x - f.x, v.y - f.y) < 30).length * 0.8, () => plant(f));
    const v = F.filter(swappable)[0];
    if (v && (F.some(e => e.plan && e.plan.k == 'shoot' && e.plan.tg == h) || !beside().length))
      add('swap', beside().length ? 3 : 0.6, () => swap(v));
  };
  AI.thief.melee = 1;
  AI.warrior = (h, F, add) => {
    const th = game.team.filter(u => u.hp > 0);
    const A8 = [...Array(8)].map((_, i) => (i * Math.PI) / 4);
    const incA = F.reduce((n, f) => {
      const p = f.plan;
      return (
        n +
        (p &&
        p.dmg &&
        p.tg == h &&
        !f.stun &&
        !f.blind &&
        !f.frozen &&
        (Math.hypot(f.x - h.x, f.y - h.y) < 100 || p.k == 'shoot')
          ? p.dmg + 1
          : 0)
      );
    }, 0);
    if (h.brace == null && incA) add('shield', 0.4 + incA * 0.75 - (h.ap > 1 ? 1 : 0), () => brace());
    for (const A of A8) {
      const l = F.filter(f => arcHit(h, A, f));
      const n = 2 + (h.rage || 0);
      if (l.length)
        add(
          'payback',
          l.reduce((s, f) => s + Math.min(n, f.hp), 0) * 0.75 + (h.rage < 4 && l.length < 2 ? -0.5 : 0),
          () => payback(A),
        );
      const q = chargeLine(h, A);
      if (!h.ran && q.v && q.v.bad && !q.v.hang) {
        const z = slide(q.v, q.dx, q.dy, 2);
        add('charge', 1.4 + (z.hit == 'fall' ? 5 : z.hit ? 2.5 : 0) + q.p.length * 0.2, () => charge(A));
      }
    }
    if (!h.guard && h.ap > 1 && F.filter(f => f.plan && (f.plan.tg != h || !f.plan.dmg)).length)
      add('taunt', 1.9 + F.length * 0.2, () => taunt());
    const o = pals().find(u => u != h);
    if (o && h.brace == null && o.inc > 1 && Math.hypot(o.x - h.x, o.y - h.y) < 112 && !o.hang)
      add('cover', o.inc * 0.8, () => cover(o));
  };
  AI.warrior.melee = 1;
  AI.archer = (h, F, add) => {
    if (h.shafts > 0)
      for (let i = 0; i < 72; i++) {
        const A = (i * Math.PI) / 36;
        const q = flight(h, A);
        if (q.v) {
          const n = shotDmg(h, q);
          if (n)
            add(
              'shoot' + q.n,
              1.2 + Math.min(n, q.v.hp) * 0.7 + (q.v.hp <= n ? 1.5 : 0) + (q.el == 'fire' ? 1 : 0),
              () => shoot(A),
            );
        }
        if (i % 3 == 0) {
          const z = flight(h, A, 0, PINR);
          if (z.v && shotDmg(h, z, 1)) {
            const s = pinWay(z.v, z.A ?? A);
            add('pin', s.hit == 'fall' ? 6 : (s.hit ? 2.2 : 1.6) + (isB(z.v) ? 0.6 : 0), () => pin(A));
          }
        }
      }
    const n = recallDmg(h);
    if (game.shafts.length) add('recall', n * 0.7 + (h.shafts ? 0 : 1.5), () => recall());
    if (h.shafts && !h.aimed && h.ap == 1 && F.length) {
      const f = F.slice().sort((a, b) => gap(a, h.tx, h.ty) - gap(b, h.tx, h.ty))[0];
      add('watch', 1.3, () => watch(Math.atan2(f.y - h.y, f.x - h.x) + 0.1));
    }
    if (beside().length) {
      for (let i = 0; i < 8; i++) {
        const x = h.tx + ((Math.random() * 9) | 0) - 4;
        const y = h.ty + ((Math.random() * 9) | 0) - 4;
        if (hopTo(x, y) && !F.some(f => gap(f, x, y) < 3)) {
          add('hop', 1.8, () => hop(tc(x), tf(y)));
          break;
        }
      }
    }
  };
  AI.painter = (h, F, add) => {
    const wy = (x, y) => {
      let b = [-9, 0];
      for (let A = 0; A < 8; A++) {
        const s = worthOf(x, y, A);
        if (s > b[0]) b = [s, A];
      }
      return b;
    };
    if (!h.slam && game.doors.length) {
      const m = slamHits();
      let v = 0;
      for (const [f, n] of m) v += Math.min(n, f.hp) * 0.8 + (f.hp <= n ? 1 : 0);
      if (v) add('slam', v, () => slam());
    }
    const far = game.doors.length ? game.doors[game.doors.length - 1] : null;
    if (!far) {
      let b = null;
      for (let i = 0; i < 30; i++) {
        const x = h.tx + ((Math.random() * 13) | 0) - 6;
        const y = h.ty + ((Math.random() * 11) | 0) - 5;
        if (!doorFits(x, y) || unitAt(x, y)) continue;
        const [s, A] = wy(x, y);
        if (!b || s > b[0]) b = [s, A, x, y];
      }
      if (b && F.some(f => Math.hypot(f.x - h.x, f.y - h.y) < PR))
        add('paint1', 3, () => paintDoor(tc(b[2]), tf(b[3]), b[1]));
    } else {
      for (const f of F)
        if (!f.hang && doorFits(f.tx, f.ty) && !unitAt(far.tx, far.ty)) {
          const [s, A] = wy(far.tx, far.ty);
          const dead = f.hp <= 2 ? 1.5 : 0;
          const near = gap(f, far.tx, far.ty) <= 1 ? 0 : 0;
          add('drop', 2 + Math.min(6, s * 0.7) + dead, () => {
            far.A = A;
            paintDoor(f.x, f.y);
          });
        }
      if (game.doors.length > 1)
        for (const f of beside())
          if (!f.hang)
            for (const [a, c] of DIRS) {
              const D = doorOut(f.tx + a, f.ty + c);
              if (!D || unitAt(D.tx, D.ty)) continue;
              const [s, A] = wy(D.tx, D.ty);
              add('shovein', 3 + Math.min(6, s * 0.8), () => {
                D.A = A;
                shoveAt(f, a, c);
              });
            }
      for (const d of game.doors) {
        const n = F.filter(f => !f.hang && gap(f, d.tx, d.ty) <= 1 && !(f.wary > 0)).length;
        if (n) add('smear', n * 1.6 - 0.8, () => smear(tc(d.tx), tf(d.ty)));
      }
    }
    for (const f of F) if (thruDoor(f)) add('strikethru', strikeDmg(f) / 1.2, () => strike(f));
  };

  {
    const m0 = AI.mage;
    AI.mage = (h, F, add) => {
      if (game.newE) return;
      m0(h, F, add);
      const o = pals().find(u => u != h);
      const G = gifts();
      const D = f => Math.hypot(f.x - h.x, f.y - h.y);
      if (G.includes(GUST) && h.mana > 2)
        for (let i = 0; i < 8; i++) {
          const A = (i * Math.PI) / 4;
          const w = gustWay(A);
          let v = 0;
          for (const u of all())
            if (inGust(A, u)) {
              const q = slide(u, ...w, 3);
              const g = q.hit == 'fall' ? 6 : q.hit == 'drop' ? 3 : (q.dmg || 0) * 0.8 + 0.3;
              v += u.bad ? g : -g * 1.5;
            }
          if (v > 1) add('gust', v, () => gust(A));
        }
      if (G.includes(FLARE) && h.mana > 2) {
        const l = flareHits();
        const v = l.reduce((n, u) => n + (u.bad ? Math.min(3, u.hp) * 0.9 + 0.5 : -3.5), 0);
        if (v > 1) add('flare', v, () => flare());
      }
      if (G.includes(2) && pr(2))
        for (const f of F)
          if (D(f) < 95 && los(h, f) && !(f.wary > 0)) {
            const n = foes().filter(u => near(u, f.x, f.y, 17)).length;
            add('light', 1.2 + n * 0.9, () => cast(2, f.x, f.y));
          }
      if (G.includes(4) && pr(4))
        for (const f of F)
          if (f.wet && !f.frozen && !(f.wary > 0) && D(f) < 98) add('frost', 3.4, () => cast(4, f.x, f.y));
      if (G.includes(8) && pr(8) && game.corpses.length && !game.bones.length) {
        const b = game.corpses.find(b => Math.hypot(b.x - h.x, b.y - h.y) < 90);
        if (b) add('raise', 3.6, () => cast(8, b.x, b.y));
      }
      if (G.includes(6) && pr(6) && all().some(washed)) {
        for (let i = 0; i < 8; i++) {
          const w = DIRS[i];
          let v = 0;
          for (const u of all())
            if (washed(u)) {
              const q = slide(u, ...w, 3);
              v += (u.bad ? 1 : -1.5) * (q.hit == 'fall' ? 6 : (q.dmg || 0) * 0.8);
            }
          if (v > 1.5) add('riptide', v, () => cast(6, h.x + w[0] * 40, h.y + w[1] * 40));
        }
      }
      if (G.includes(3) && pr(3) && h.inc > 2 && h.ap == 1 && !h.hidden)
        add('shadow', 2.2, () => cast(3, h.x, h.y));
    };
  }
  AI.magnet = (h, F, add) => {
    const p = snapPlan();
    let v = 0;
    for (const [a, b] of p.pairs) {
      const n = slamFor(a, b);
      v += (Math.min(n, a.hp) + Math.min(n, b.hp)) * 0.8 + (a.hp <= n ? 1 : 0) + (b.hp <= n ? 1 : 0);
    }
    for (const [u, o] of p.apart) {
      const q = slide(u, 0, 0, 3, 1, dirTo(o, u));
      v += q.hit == 'fall' ? 5 : (q.dmg || 0) * 0.7;
    }
    for (const u of p.lone) {
      if (u.mag < 0) v += 1.6;
      else {
        const q = slide(u, 0, 0, 4, 1, dirTo(h, u));
        v += q.hit == 'fall' ? 6 : (q.dmg || 0) * 0.8 + 0.4;
      }
    }
    if (v > 1) add('snap', v, () => snapAll());
    for (const f of F)
      if (!f.mag && !f.hang && Math.hypot(f.x - h.x, f.y - h.y) < MGR && los(h, f)) {
        const plus = marked().filter(u => u.mag > 0).length;
        const minus = marked().filter(u => u.mag < 0).length;
        const far = marked().length ? Math.min(6, Math.max(...marked().map(u => gap(u, f.tx, f.ty)))) : 0;
        add('mark', 2.2 + far * 0.3, () => markMag(f, plus > minus ? -1 : 1));
      }
    const b = beside().filter(f => !f.hang);
    if (b.length) {
      let v = 0;
      for (const f of b) {
        const q = slide(f, Math.sign(f.tx - h.tx), Math.sign(f.ty - h.ty), 3);
        v += 1 + (q.hit == 'fall' ? 6 : (q.dmg || 0) * 0.8);
      }
      add('repel', v, () => repel());
    }
    if (!h.flp) {
      const s = marked();
      if (s.length > 1 && !p.pairs.length) {
        h.flp = 1;
        flipMag(s[0]);
      }
    }
  };
  AI.executioner = (h, F, add) => {
    if (!h.locked) {
      let b = null;
      const D = f =>
        gap(f, h.tx, h.ty) <= 1
          ? [1, 2, 3]
          : Math.hypot(f.x - h.x, f.y - h.y) < AXR
            ? [2]
            : gap(f, h.tx, h.ty) < 5
              ? [1, 2, 3]
              : [];
      for (let n = 1; n <= h.max2; n++) {
        let v = n * 0.1;
        for (const f of F)
          for (const d of D(f)) {
            if (f.hp - d == n) v += 2 + n * 0.4;
            if (f.hp - 2 * d == n) v += 0.6;
          }
        if (!b || v > b[0]) b = [v, n];
      }
      h.num = b[1];
    }
    const ex = (f, n) => (f.hp - n == h.num ? 4 + h.num * 0.5 : f.hp <= n ? 1.5 : 0);
    for (const f of beside()) {
      if (!blocked(f, h.x, h.y)) {
        add('nick', 0.7 + ex(f, 1), () => nick(f));
        if (strikeDmg(f)) add('strike!', ex(f, strikeDmg(f)) + strikeDmg(f) / 1.2, () => strike(f));
      }
    }
    const l = beside();
    if (l.length)
      add(
        'cleave',
        l.reduce((v, f) => v + 1.5 + ex(f, 2), 0),
        () => cleave(),
      );
    for (const f of F)
      if (Math.hypot(f.x - h.x, f.y - h.y) < AXR && los(h, f) && !inPath(h, f).cls && !blocked(f, h.x, h.y))
        add('hatchet', 1.6 + ex(f, 2), () => axe(f));
  };
  AI.executioner.melee = 1;
  AI.mimic = (h, F, add) => {
    const b = beside();
    for (const f of b) if (edible(f)) add('swallow', 3.5 + f.hp * 0.4, () => swallow(f));
    if (!h.chair && !b.length && F.some(f => gap(f, h.tx, h.ty) < 7) && !h.hang)
      add('chair', h.ap == 1 ? 3.4 : 1.2, () => beChair());
    for (const f of F)
      if (gap(f, h.tx, h.ty) > 1 && !f.hang && Math.hypot(f.x - h.x, f.y - h.y) < TGR && los(h, f))
        add('tongue', h.chair ? 6 : 1.4, () => tongue(f));
    for (let i = 0; i < 8; i++) {
      const q = rollLine(h, (i * Math.PI) / 4);
      let v = q.over1.length * 2.4;
      if (q.v && q.v.bad) {
        const z = slide(q.v, q.dx, q.dy, 2);
        v += 1.8 + (z.hit == 'fall' ? 5 : z.dmg || 0) * 0.8;
      }
      if (v && !h.chair) add('roll', v, () => rollTo((i * Math.PI) / 4));
    }
  };
  AI.mimic.melee = 1;

  // Things in the room: roll a barrel into someone, kick a brazier over
  const roomMoves = (h, F, add) => {
    for (const o of game.props)
      if (o.k == 'barrel' && Math.hypot(o.x - h.x, o.y - h.y) <= o.reach)
        for (let i = 0; i < 8; i++) {
          const A = (i * Math.PI) / 4;
          const c = Math.cos(A);
          const s = Math.sin(A);
          let hit = null;
          let d = 0;
          for (d = 10; d < 130 && !hit; d += 6) {
            const x = o.x + c * d;
            const y = o.y + s * d;
            if (solidAt(x, y)) break;
            hit = all().find(u => u != h && Math.hypot(u.x - x, u.y - y) < 12);
          }
          if (
            hit &&
            hit.bad &&
            d > 40 &&
            !pals().some(u => u != h && Math.hypot(u.x - hit.x, u.y - hit.y) < 40)
          )
            add(
              'barrel',
              5.5 + F.filter(f => f != hit && Math.hypot(f.x - hit.x, f.y - hit.y) < 36).length * 2,
              () => {
                reveal();
                doAct(() => o.use(h, A));
              },
            );
        }
    for (const l of game.lights)
      if (l.kick && l.on && !l.kicked && Math.hypot((l.bx ?? l.x) - h.x, (l.by ?? l.y) - h.y) < 22) {
        const A = Math.atan2(l.by - h.y, l.bx - h.x);
        const n = F.filter(f => {
          const d = Math.hypot(f.x - l.bx, f.y - l.by);
          const q = Math.cos(Math.atan2(f.y - l.by, f.x - l.bx) - A);
          return d < 46 && q > 0.6;
        }).length;
        if (n) add('brazier', 1.6 + n * 1.3, () => useRoom('kick', l));
      }
  };
  // Everything this person could do now, best first: [worth, do it, name]
  return {
    moves(h) {
      const o = [];
      const F = foes();
      const add = (k, v, f) => o.push([v + Math.random() * 0.4, f, k]);
      if (h.hang) {
        if (h.ap > 1) add('climb', 9, () => strike());
      } else {
        if (fallen() && h.ap > 1) add('help', 7, () => helpUp());
        roomMoves(h, F, add);
        for (const f of beside()) {
          const n = strikeDmg(f);
          add(
            'strike',
            n / 1.2 + (f.hang ? 9 : 0) + (f.kind == 'caller' ? 2 : 0) + (f.hp <= n ? 1.5 : 0),
            () => strike(f),
          );
          if (!f.hang)
            for (const [a, c] of DIRS) {
              if (f.tx + a == h.tx && f.ty + c == h.ty) continue;
              const q = slide(f, a, c, 2);
              add('shove', q.hit == 'fall' ? 6 : (q.dmg || 0) / 1.2 + (q.hit == 'smash' ? 3.2 : 0), () =>
                shoveAt(f, a, c),
              );
            }
        }
        AI[h.cls] && AI[h.cls](h, F, add);
        const z = new Map(game.zone.map(([x, y, w]) => [y * TW + x, w]));
        const melee = AI[h.cls] && AI[h.cls].melee;
        let best = null;
        if (F.length)
          for (const [k, v] of game.reachMe) {
            const x = k % TW;
            const y = (k / TW) | 0;
            const c = Math.max(0, Math.ceil((v.d - (h.left || 0)) / 3));
            if (!v.d || c > h.ap) continue;
            const g0 = Math.min(...F.map(f => gap(f, x, y)));
            const sc =
              2 * ((z.get(h.ty * TW + h.tx) || 0) - (z.get(k) || 0)) * (h.up ? 0.2 : 1) -
              c * 0.8 -
              v.d * 0.12 +
              (melee
                ? (Math.min(...F.map(f => gap(f, h.tx, h.ty))) - g0) * 0.35 + (g0 <= 1 ? 1 : 0)
                : g0 > 2
                  ? 0.5
                  : 0);
            if (!best || sc > best[0]) best = [sc, k];
          }
        if (best) add('walk', best[0] * 1.2, () => tapFight(tc(best[1] % TW), tf((best[1] / TW) | 0), null));
      }
      return o.sort((a, b) => b[0] - a[0]);
    },
  };
})();
