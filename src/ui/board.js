// What the floor and the enemies show during a fight

import { tallOf } from '../art/bodies.js';
import { GLYPH, dye, tintOf } from '../art/dress.js';
import { PAL, dot, line, nz } from '../art/effects.js';
import { cut, flame } from '../art/flames.js';
import { lookOf } from '../art/looks.js';
import { SHOW } from '../core/flags.js';
import { game } from '../core/game.js';
import { moment } from '../core/hooks.js';
import { ox } from '../core/loop.js';
import { me } from '../core/state.js';
import { rnd } from '../core/util.js';
import { bossItems } from '../enemies/boss.js';
import { Enter } from '../enemies/entrance.js';
import { KIND } from '../enemies/kinds.js';
import { doorRay, drawDoor } from '../fight/doors.js';
import { flight1, flyColor, flyTiles } from '../fight/launch.js';
import { slide } from '../fight/push.js';
import { HR, inPath } from '../fight/sight.js';
import { TS, TW, tc, tf } from '../fight/state.js';
import { SHOVE, doorPath, legs1, mark, strikeDmg, thruDoor } from '../fight/strike.js';
import { farOf } from '../fight/turn.js';
import { DIRS, all, at, foes, gap, open } from '../fight/units.js';
import { CL, CLS, mag, wiz } from '../heroes/heroes.js';
import { SPELL } from '../heroes/mage.js';
import { classItems } from '../heroes/mimic.js';
import { HOOK, LINK, YANK, anchors, held, mowed } from '../heroes/rook.js';
import { STEAL, shN, sly, thiefR } from '../heroes/thief.js';
import { isUp } from '../rooms/tilemap.js';
import { HELD } from '../run/gear.js';
import { lineBends } from './labels.js';
import { inSmoke } from '../world/smoke.js';
import { bolts } from '../world/stuff.js';

export function tiles() {
  if (!game.fight || game.over || Enter.on || game.eyesOnly == 1) return;
  const pt = performance.now();
  const box = (x, y, c, a) => {
    ox.globalAlpha = a;
    ox.fillStyle = c;
    ox.fillRect(x * TS + 1, y * TS + 1, TS - 2, TS - 2);
    ox.globalAlpha = 1;
  };
  for (const e of foes())
    if (e.plan && e.plan.spots && !e.stun && !e.frozen && !e.blind)
      for (const [x, y] of e.plan.spots) {
        box(x, y, '#38ff9a', 0.16 + 0.1 * Math.sin(pt / 170));
        ox.strokeStyle = '#8affc4';
        ox.lineWidth = 1;
        ox.globalAlpha = 0.8;
        ox.beginPath();
        ox.ellipse(tc(x), tc(y), 6, 4.5, 0, 0, 7);
        ox.moveTo(tc(x) - 4, tc(y) - 3);
        ox.lineTo(tc(x) + 4, tc(y) + 3);
        ox.moveTo(tc(x) + 4, tc(y) - 3);
        ox.lineTo(tc(x) - 4, tc(y) + 3);
        ox.stroke();
        ox.globalAlpha = 1;
      }
  for (const z of game.fuses) {
    const X = (z.x / TS) | 0;
    const Y = (z.y / TS) | 0;
    // Slow and faint while there's a turn to go, quick and bright when it's next
    const q = z.n > 1 ? 0.12 + 0.05 * Math.sin(pt / 260) : 0.24 + 0.14 * Math.sin(pt / 90);
    for (let b = -1; b <= 1; b++)
      for (let a = -1; a <= 1; a++) if (open(X + a, Y + b)) box(X + a, Y + b, '#ff9a2a', q);
    ox.strokeStyle = '#ffd27a';
    ox.lineWidth = 1;
    ox.globalAlpha = 0.8;
    ox.strokeRect((X - 1) * TS + 0.5, (Y - 1) * TS + 0.5, TS * 3 - 1, TS * 3 - 1);
    ox.globalAlpha = 1;
  }
  if (game.lock) return;
  if (game.duo) {
    ox.globalAlpha = 0.75;
    ox.strokeStyle = '#ffe9a8';
    ox.lineWidth = 1;
    ox.beginPath();
    ox.ellipse(game.hero.x, game.hero.y, 9, 5, 0, 0, 7);
    ox.stroke();
    ox.globalAlpha = 1;
  }
  const aimed = !!(game.kickO && game.kickO.aim);
  if (
    game.reachMe &&
    (game.spell < 0 || ((game.spell == STEAL || (CL().walks && CL().walks())) && !game.hero.hang)) &&
    !aimed
  )
    for (const [k, v] of game.reachMe) {
      const n = legs1(game.hero, v.d);
      if (!n && v.d) {
        ox.globalAlpha = 0.95;
        ox.fillStyle = '#8fd0ff';
        ox.fillRect(tc(k % TW) - 2, tc((k / TW) | 0) - 2, 4, 4);
        ox.globalAlpha = 1;
        continue;
      }
      ox.globalAlpha = n < 2 ? 0.6 : 0.3;
      ox.fillStyle = '#d8f0e8';
      ox.fillRect(tc(k % TW) - 1, tc((k / TW) | 0) - 1, 2, 2);
      ox.globalAlpha = 1;
    }
  {
    const z = new Set(game.zone.map(([x, y]) => y * TW + x));
    const dim = aimed ? 0.35 : 1;
    for (const [x, y, w] of game.zone) {
      box(x, y, '#ff2a1c', (game.duo ? 0.012 + 0.022 * Math.min(w, 3) : 0.06) * dim);
      ox.fillStyle = '#ff5a3c';
      ox.globalAlpha = 0.6 * dim;
      const X = x * TS;
      const Y = y * TS;
      if (!z.has((y - 1) * TW + x)) ox.fillRect(X, Y, TS, 1);
      if (!z.has((y + 1) * TW + x)) ox.fillRect(X, Y + TS - 1, TS, 1);
      if (!z.has(y * TW + x - 1)) ox.fillRect(X, Y, 1, TS);
      if (!z.has(y * TW + x + 1)) ox.fillRect(X + TS - 1, Y, 1, TS);
      ox.globalAlpha = 1;
    }
  }
  if (game.wx && game.wx.tiles)
    for (const k of game.wx.tiles) box(k % TW, (k / TW) | 0, '#4a86ff', 0.24 + 0.12 * Math.sin(pt / 160));
  for (const e of foes()) {
    const p = e.plan;
    if (game.eyesOnly != 2 && !(e == game.peek && e.plan && lineBends(e))) continue;
    if (!p || !p.tg || e.stun || e.frozen || e.blind || e.hang || p.tg.hp <= 0) continue;
    let a = p.tg;
    let d = Math.hypot(a.x - e.x, a.y - e.y);
    ox.fillStyle = '#ff6a50';
    const R = p.k == 'shoot' && doorRay(e, inPath(e, a));
    if (R) {
      a = { x: tc(R.d.tx), y: tf(R.d.ty) };
      d = R.t + 8;
      ox.globalAlpha = 0.85;
      R.p.forEach(([x, y], i) => {
        if ((i + ((pt / 90) | 0)) % 2) ox.fillRect(x | 0, (y - 6) | 0, 2, 1);
      });
    }
    ox.globalAlpha = 1;
    for (let q = 10 + ((pt / 60) % 6); q < d - 8; q += 6)
      ((ox.fillStyle =
        (p.k == 'shoot' && inSmoke(e.x + ((a.x - e.x) * q) / d, e.y + ((a.y - e.y) * q) / d)) || '#ff6a50'),
        dot((e.x + ((a.x - e.x) * q) / d) | 0, (e.y - 6 + ((a.y - e.y) * q) / d) | 0, 3, 2, ox.fillStyle));
    ox.globalAlpha = 1;
  }
  if (game.spell < 0 && !aimed && !game.hero.hang) {
    const m = mark();
    if (m && !thruDoor(m)) {
      const q = flight1(m, strikeDmg(m));
      flyTiles(box, q, flyColor(q), pt);
    } else if (m && strikeDmg(m) && strikeDmg(m) < m.hp) {
      const q = doorPath(thruDoor(m), m);
      flyTiles(box, q, flyColor(q), pt);
    }
  }
  for (const e of foes())
    if (
      e.fling &&
      e.sure &&
      (e == game.peek || game.eyesOnly == 2) &&
      !e.stun &&
      !e.frozen &&
      !e.blind &&
      !e.hang
    )
      flyTiles(box, e.fling, '#ff5a4a', pt);
  if (CL().tiles) CL().tiles(box, pt);
  if (game.spell == YANK && game.yanks)
    for (const k of game.yanks.keys()) {
      const n = held() ? mowed(tc(k % TW), tf((k / TW) | 0)).length : 0;
      box(k % TW, (k / TW) | 0, n ? '#ff8a3a' : '#ffd27a', (n ? 0.38 : 0.2) + 0.1 * Math.sin(pt / 160));
    }
  if (game.spell == SHOVE && game.shoveTo)
    for (const [a, b] of DIRS) {
      const f = game.shoveTo;
      if (at(game.hero, f.tx + a, f.ty + b)) continue;
      const q = slide(f, a, b, shN());
      const c = q.hit == 'fall' || q.hit == 'drop' ? '#5ab4ff' : q.dmg ? '#ff8a3a' : '#ffd27a';
      const P = q.hit == 'drop' ? [...q.path, q.land] : q.path.length ? q.path : [[f.tx + a, f.ty + b]];
      const p = 0.05 * Math.sin(pt / 160);
      P.forEach(([x, y]) => box(x, y, c, (q.hit ? 0.34 : 0.2) + p));
      const [x, y] = P[P.length - 1];
      const X = tc(x);
      const Y = tf(y);
      ox.fillStyle = c;
      for (let i = 0; i < 5; i++) {
        const w = 5 - i;
        ox.fillRect(
          (X + a * i - (b ? w / 2 : 0)) | 0,
          (Y + b * i - (a ? w / 2 : 0)) | 0,
          b ? w : 1,
          a ? w : 1,
        );
      }
    }
  if (game.spell == LINK && game.linkA)
    for (const w of anchors(game.linkA)) {
      box(w.tx, w.ty, '#ffd27a', 0.34 + 0.16 * Math.sin(pt / 160));
      ox.strokeStyle = '#ffe9a8';
      ox.lineWidth = 1;
      ox.strokeRect(w.tx * TS + 1.5, w.ty * TS + 1.5, TS - 3, TS - 3);
    }
  if (game.spell >= 0 && game.spell != SHOVE && game.spell != YANK && !(game.spell == LINK && game.linkA)) {
    ox.globalAlpha = 0.7;
    ox.fillStyle =
      game.spell == 9
        ? '#e8a040'
        : game.spell >= 30
          ? CL().c
          : game.spell >= STEAL
            ? '#ff78b2'
            : game.spell == HOOK || game.spell == LINK
              ? '#d0dce8'
              : SPELL[game.spell].c;
    if (game.spell == 8)
      for (const b of game.corpses) {
        ox.strokeStyle = '#8affb8';
        ox.lineWidth = 1;
        ox.beginPath();
        ox.ellipse(b.x, b.y - 2, 10 + Math.sin(pt / 160), 6, 0, 0, 7);
        ox.stroke();
      }
    const q =
      game.spell >= 30
        ? CL().range
          ? CL().range()
          : 0
        : game.spell >= STEAL
          ? thiefR()
          : game.spell == HOOK || game.spell == LINK
            ? HR
            : farOf(game.spell) || (game.spell == 1 ? 100 : 125);
    for (let a = 0; a < 6.28; a += 0.035)
      ox.fillRect((game.hero.x + Math.cos(a) * q) | 0, (game.hero.y + Math.sin(a) * q) | 0, 1, 1);
    ox.globalAlpha = 1;
  }
}

export function foeItems(list, t) {
  classItems(list, t);
  bossItems(list, t);
  game.doors.forEach((d, i) => list.push({ y: -1, f: () => drawDoor(d, i, t) }));
  for (const z of game.fuses) {
    if (z.u && z.u.x > 0) {
      z.x = z.u.x;
      z.y = z.u.y;
    }
    list.push({
      y: 998,
      f: () => {
        const x = (z.x + 4) | 0;
        const y = (z.y - (z.u ? 11 : 3)) | 0;
        dot(x - 2, y - 1, 6, 6, '#0c0a10');
        dot(x - 1, y - 2, 4, 8, '#0c0a10');
        dot(x - 1, y - 1, 4, 6, '#34303e');
        dot(x - 1, y, 1, 2, '#a8a4b8');
        dot(x + 2, y - 4, 1, 2, '#c8b090');
        dot(
          x + 2 + (((t * 14) | 0) % 2),
          y - 6 - (((t * 9) | 0) % 2),
          2,
          2,
          ((t * 12) | 0) % 2 ? '#fff6c8' : '#ff9a3a',
        );
      },
    });
  }
  for (const u of game.team)
    if (u.hp > 0 && !u.drop && (u.ward || u.imb))
      list.push({
        y: u.y + 0.4,
        f: () => {
          const c = u.imb && (u.imb.k == 'fire' ? ['#ff9a3a', '#ffe08a'] : ['#8fb4ff', '#ffffff']);
          const x = (u.x + (u.flip ? -7 : 6)) | 0;
          const y = (u.y - 10) | 0;
          if (c)
            for (let i = 0; i < 5; i++)
              dot(
                x + (((t * 11 + i * 3) | 0) % 3) - 1,
                y + i * 2 - 4 - (((t * 8 + i) | 0) % 2),
                1,
                2,
                c[i & 1],
              );
          if (u.ward) {
            ox.globalAlpha = 0.75;
            const k = u.ward == 'ice' ? '#cfeeff' : u.ward == 'reel' ? '#ffd27a' : '#90a0b8';
            for (let a = 0; a < 6.28; a += 0.52)
              dot(u.x + Math.cos(a + t * 0.6) * 11, u.y - 8 + Math.sin(a + t * 0.6) * 12, 2, 2, k);
            ox.globalAlpha = 1;
          }
        },
      });
  if (game.room.high && game.hero && !isUp(game.hero))
    for (const u of all())
      if (u != game.hero && u.hp > 0 && isUp(u))
        list.push({
          y: 999,
          f: () => {
            const x = Math.round(u.x);
            const y = Math.round(u.y - 29 + Math.sin(t * 4));
            ox.fillStyle = '#000';
            for (let i = 0; i < 4; i++) ox.fillRect(x - i - 1, y + i - 1, i * 2 + 3, 3);
            ox.fillStyle = u.bad ? '#ff6a50' : '#7ab8ff';
            for (let i = 0; i < 4; i++) ox.fillRect(x - i, y + i, i * 2 + 1, 1);
          },
        });
  for (const e of game.mob) {
    list.push({ y: e.y, f: () => cut(e, e.f, row(e)) });
    if (e.drop) continue;
    const back = e.d == 1 || e.d == 5 ? -0.1 : 0.1;
    const nb = SHOW.bodies && lookOf(e);
    if (!nb && e.kind == 'captain')
      list.push({
        y: e.y + back,
        f: () => {
          const x = (e.x + (e.flip ? -8 : 6)) | 0;
          const y = (e.y - 9) | 0;
          dot(x, y + 3, 1, 3, '#3a2418');
          dot(x - 1, y + 2, 4, 1, '#e0b048');
          dot(x, y - 8, 2, 10, '#9aa2ac');
          dot(x, y - 8, 1, 9, '#f0f4f8');
          dot(e.x - 1, e.y - 22, 3, 3, '#d02a30');
          dot(e.x + (e.flip ? 1 : -3), e.y - 23, 3, 2, '#ff5a4a');
        },
      });
    if (!nb && e.kind == 'shield') {
      const a = (e.fa || 0) * 0.785;
      const c = Math.cos(a);
      const q = Math.sin(a);
      const w = Math.abs(c) > 0.9 ? 4 : Math.abs(c) > 0.3 ? 6 : 9;
      const h = e.open ? 6 : 12;
      list.push({
        y: e.y + (q >= -0.1 ? 0.2 : -0.2),
        f: () => {
          const x = (e.x + c * 7 - w / 2) | 0;
          const y = (e.y - 14 + (e.open ? 9 : 0) + q * 2) | 0;
          dot(x - 1, y + 1, w + 2, h - 2, '#1c1a28');
          dot(x, y, w, h, '#1c1a28');
          dot(x, y + 1, w, h - 2, '#48546a');
          dot(x, y + 1, Math.max(1, w - 3), h - 4, '#647288');
          dot(x + (w >> 1) - 1, y + (h >> 1) - 1, 2, 2, '#d8a840');
          dot(x, y + 1, w, 1, '#90a0b8');
        },
      });
    }
    if (!nb && e.kind == 'lost')
      list.push({
        y: e.y + 0.1,
        f: () => {
          const x = (e.x + (e.flip ? -7 : 6)) | 0;
          const y = (e.y - 8) | 0;
          ox.fillStyle = dye('hook') || '#aeb8c4';
          for (let i = 0; i < 4; i++) ox.fillRect(x + (i & 1), y + i, 1, 1);
          ox.fillStyle = '#e8eef4';
          ox.fillRect(x, y + 4, 1, 2);
          ox.fillRect(x + 1, y + 6, 2, 1);
          ox.fillRect(x + 3, y + 4, 1, 2);
        },
      });
    if (e.wears)
      list.push({
        y: 997,
        f: () => {
          const i = e.wears[0];
          const x = (e.x - 4) | 0;
          const y = (e.y - 33 + Math.sin(t * 3) * 1.5) | 0;
          const c = tintOf(i);
          GLYPH[i.s].forEach((q, v) =>
            [...q].forEach((z, u) => {
              if (z == '#') {
                dot(x + u - 1, y + v, 3, 1, '#120d0f');
                dot(x + u, y + v - 1, 1, 3, '#120d0f');
              }
            }),
          );
          GLYPH[i.s].forEach((q, v) => [...q].forEach((z, u) => z == '#' && dot(x + u, y + v, 1, 1, c)));
        },
      });
    if (!nb && e.kind == 'archer')
      list.push({
        y: e.y + back,
        f: () => {
          const f = e.flip ? -1 : 1;
          const x = (e.x + f * 6) | 0;
          const y = (e.y - 9) | 0;
          ox.fillStyle = '#8a5a30';
          for (let i = -6; i <= 6; i++) ox.fillRect(x + f * Math.round(3 * (1 - (i / 6) ** 2)), y + i, 1, 1);
          dot(x, y - 6, 1, 13, '#d8d0c0');
          if (e.plan && e.plan.k == 'shoot' && !e.stun) dot(f > 0 ? x - 2 : x - 3, y, 6, 1, '#f4e8c8');
        },
      });
    if (!nb && e.kind == 'lamp')
      list.push({
        y: e.y + back,
        f: () => {
          const x = (e.x + (e.flip ? -7 : 6)) | 0;
          const y = e.y | 0;
          const b = Math.sin(t * 3 + e.tx) > 0 ? 1 : 0;
          dot(x, y - 20, 1, 20, '#4a3020');
          dot(x - 3, y - 20, 7, 1, '#4a3020');
          const X = x + (e.flip ? -4 : 3);
          dot(X - 1, y - 18 + b, 4, 5, '#2a1c14');
          dot(X, y - 17 + b, 2, 3, '#ffc04a');
          dot(X, y - 16 + b, 1, 1, '#fff6c8');
        },
      });
    if (!nb && e.kind == 'bandit')
      list.push({
        y: e.y + back,
        f: () => {
          const x = (e.x + (e.flip ? -7 : 6)) | 0;
          const y = (e.y - 9) | 0;
          ox.fillStyle = '#4a2c20';
          ox.fillRect(x, y + 2, 1, 3);
          ox.fillStyle = '#8d949c';
          ox.fillRect(x, y - 4, 2, 6);
          ox.fillStyle = '#d8dee4';
          ox.fillRect(x, y - 4, 1, 5);
        },
      });
    if (!nb && e.kind == 'caller')
      list.push({
        y: e.y + back,
        f: () => {
          const x = (e.x + (e.flip ? -7 : 6)) | 0;
          const y = e.y | 0;
          const b = Math.sin(t * 4) > 0 ? 1 : 0;
          ox.fillStyle = '#3a2a20';
          ox.fillRect(x, y - 18, 1, 18);
          ox.fillStyle = '#2f9a68';
          ox.fillRect(x - 1, y - 22 - b, 3, 3);
          ox.fillStyle = '#c8ffe0';
          ox.fillRect(x, y - 21 - b, 1, 1);
        },
      });
    if (e.frozen)
      list.push({
        y: e.y + 0.3,
        f: () => {
          const x = e.x | 0;
          const y = e.y | 0;
          ox.globalAlpha = 0.42;
          ox.fillStyle = '#9ed4ee';
          ox.fillRect(x - 8, y - 19, 16, 20);
          ox.fillRect(x - 6, y - 21, 12, 2);
          ox.globalAlpha = 0.9;
          ox.fillStyle = '#f2fcff';
          ox.fillRect(x - 7, y - 18, 1, 12);
          ox.fillRect(x - 5, y - 19, 5, 1);
          ox.fillRect(x + 4, y - 8, 1, 6);
          ox.globalAlpha = 1;
        },
      });
  }
  for (const w of [wiz()])
    if (w && w.hp > 0 && !w.drop && !SHOW.bodies) {
      const me = w;
      const x = (me.x + (me.flip || me.d == 0 ? 6 : -7)) | 0;
      const y = me.y | 0;
      list.push({
        y: me.y + (me.d == 1 || me.d == 5 ? 0.1 : -0.1),
        f: () => {
          ox.fillStyle = '#5a3a22';
          ox.fillRect(x, y - 17, 1, 17);
          ox.fillStyle = '#8a5c34';
          ox.fillRect(x, y - 15, 1, 5);
          ox.fillStyle = HELD[me.held] || dye('staff') || '#7fb8d8';
          if (me.held) {
            ox.fillRect(x - 2, y - 21, 4, 4);
            ox.fillStyle = '#ffffff';
          }
          ox.fillRect(x - 1, y - 20 + (me.held ? 0 : 1), 2, 2);
        },
      });
    }
  if (game.mate && game.mate.x > 0)
    list.push({ y: game.mate.y, f: () => cut(game.mate, game.mate.f, row(game.mate)) });
  for (const u of game.fight ? game.team : game.guests)
    if (u.hp > 0 && u.x > 0 && !u.drop && !mag(u) && !(SHOW.bodies && lookOf(u)))
      list.push({
        y: u.y + (CL(u).back && (u.d == 0 || u.d == 4) ? -0.1 : 0.1),
        f: () => {
          const x = (u.x + (u.flip ? -7 : 6)) | 0;
          const y = (u.y - 8) | 0;
          if (CL(u).gear) {
            CL(u).gear(u, x, y, t);
            return;
          }
          if (sly(u)) {
            dot(x, y + 2, 1, 2, '#4a3020');
            dot(x, y - 3, 1, 5, '#eef4fa');
            dot(x - 1, y + 1, 3, 1, '#c8a040');
            return;
          }
          ox.fillStyle = dye('hook') || '#aeb8c4';
          for (let i = 0; i < 4; i++) ox.fillRect(x + (i & 1), y + i, 1, 1);
          ox.fillStyle = '#e8eef4';
          ox.fillRect(x, y + 4, 1, 2);
          ox.fillRect(x + 1, y + 6, 2, 1);
          ox.fillRect(x + 3, y + 4, 1, 2);
        },
      });
  for (const u of game.team) if (u.hp > 0 && CL(u).over) CL(u).over(u, list, t);
  for (const u of game.bones) if (u.x > 0) list.push({ y: u.y, f: () => cut(u, u.f, row(u)) });
  for (const l of [
    ...(game.chainFx ? [game.chainFx] : []),
    ...game.links.filter(l => l.a.x > 0 && l.b.x > 0),
  ])
    list.push({
      y: 998,
      f: () => {
        const a = l.a;
        const b = l.b;
        const x0 = a.x;
        const y0 = a.y - 8;
        const x1 = b.x;
        const y1 = b.y - 8 + (b.drop || 0);
        const d = Math.hypot(x1 - x0, y1 - y0);
        for (let q = 0; q < d; q += 2) {
          const k = q / d;
          const tt = l.len && gap(a, b.tx, b.ty) >= l.len;
          const s = Math.sin(k * 3.14) * (tt ? 0 : l.len ? Math.min(9, d * 0.14) : Math.min(5, d * 0.05));
          ox.fillStyle = (q >> 1) & 1 ? (tt ? '#ffffff' : '#dfe8f0') : '#6c7682';
          ox.fillRect((x0 + (x1 - x0) * k) | 0, (y0 + (y1 - y0) * k + s) | 0, 2, 1);
        }
        ox.fillStyle = '#ffffff';
        ox.fillRect((x1 - 1) | 0, (y1 - 1) | 0, 3, 3);
      },
    });
  for (const b of bolts)
    list.push({
      y: 999,
      f: () => {
        const p = PAL.bolt;
        const at = b.p.map(([x, y], i) =>
          i && i < b.p.length - 1 ? [x + rnd(-1.5, 1.5), y + rnd(-1.5, 1.5)] : [x, y],
        );
        const f =
          b.f ||
          (b.f =
            b.p.length > 5
              ? [1, 2, 3].map(() => {
                  const i = (1 + Math.random() * (b.p.length - 2)) | 0;
                  const q = [];
                  let [x, y] = b.p[i];
                  const a =
                    Math.atan2(b.p[i + 1][1] - y, b.p[i + 1][0] - x) +
                    (Math.random() < 0.5 ? -1 : 1) * rnd(0.5, 1.1);
                  for (let k = 0; k < 4; k++) {
                    q.push([x, y]);
                    const e = a + rnd(-0.7, 0.7);
                    x += Math.cos(e) * rnd(4, 8);
                    y += Math.sin(e) * rnd(4, 8);
                  }
                  return q;
                })
              : []);
        const run = (q, w, c) => {
          for (let i = 1; i < q.length; i++) line(...q[i - 1], ...q[i], w, c);
        };
        for (const q of f) run(q, 2, p[1]);
        const big = b.p.length > 5;
        run(at, big ? 4 : 2, p[1]);
        if (big) run(at, 3, p[2]);
        for (const q of f) run(q, 1, p[3]);
        run(at, 1, p[4]);
      },
    });
  // what's happening to someone shows on them
  for (const u of all()) {
    if (u.hp <= 0 || u.drop || u.x < 0) continue;
    const T = (performance.now() / 90) | 0;
    const h = tallOf(u);
    if (u.stun)
      list.push({
        y: u.y + 0.35,
        f: () => {
          for (let i = 0; i < 2; i++) {
            let x = u.x + (nz(T * 7, i * 19) - 0.5) * 15;
            let y = u.y - nz(T * 5 + 9, i * 31) * h;
            for (let k = 0; k < 3; k++) {
              const X = x + (nz(T * 11 + k * 9, i * 7) - 0.5) * 13;
              const Y = y + (nz(T * 3 + k * 13, i * 5 + 20) - 0.5) * 11;
              line(x, y, X, Y, 1, PAL.bolt[k ? 3 : 4]);
              x = X;
              y = Y;
            }
          }
        },
      });
    if (u.wet)
      list.push({
        y: u.y + 0.35,
        f: () => {
          for (let i = 0; i < 4; i++) {
            const k = (T * 0.11 + i * 0.27) % 1;
            const x = u.x - 6 + i * 4;
            dot(x, u.y - h + 3 + k * (h - 2), 1, 2, PAL.water[k > 0.7 ? 3 : 4]);
          }
        },
      });
    if (u.blind)
      list.push({
        y: u.y + 0.35,
        f: () => {
          for (let i = 0; i < 4; i++) {
            const a = T * 0.35 + i * 1.57;
            dot(u.x + Math.cos(a) * 8, u.y - h - 2 + Math.sin(a) * 3, 2, 2, PAL.light[i % 2 ? 2 : 4]);
          }
        },
      });
  }
  for (const u of all())
    if (u.burning)
      list.push({
        y: u.y + 0.2,
        f: () =>
          flame(
            { type: 'fire', x: u.x, y: u.y + 2, z: 0, k: u.weak ? 0.6 : 0.8, sz: 4, fh: 17, s: 3 + u.tx },
            t,
          ),
      });
}
export const row = u =>
  u.chair
    ? 106
    : u.cls
      ? CLS[u.cls].row + u.d
      : u.pet
        ? KIND[u.pet].row
        : u.cls == 'thief'
          ? 57 + u.d
          : KIND[u.kind] && KIND[u.kind].one
            ? KIND[u.kind].row
            : u.kind == 'bones'
              ? 25 + u.d
              : KIND[u.kind]
                ? KIND[u.kind].row + u.d
                : u == me
                  ? u.d
                  : 12 + u.d;
export const foeLights = moment('foeLights', function (add, t) {
  for (const e of foes()) {
    if (e.kind == 'lamp')
      add(e.x + (e.flip ? -10 : 9), e.y + 1, 16, 125, [1, 0.6, 0.26], 1.5 + 0.15 * Math.sin(t * 5), 3);
    if (e.frozen) add(e.x, e.y + 1, 12, 96, [0.3, 0.7, 1], 0.8 + 0.12 * Math.sin(t * 3), 3);
    if (e.kind == 'caller')
      add(e.x + (e.flip ? -7 : 6), e.y, 21, 86, [0.25, 1, 0.6], 0.9 + 0.2 * Math.sin(t * 4), 3);
  }
});
