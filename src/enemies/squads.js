// Enemies thinking as a group

import { game } from '../core/game.js';
import { KIND } from './kinds.js';
import { plan } from './plan.js';
import { flood, trace, walkTo } from '../fight/move.js';
import { vt } from '../fight/push.js';
import { TW, tc, tf } from '../fight/state.js';
import { DIRS, foes, gap, pals } from '../fight/units.js';
import { cap1 } from '../fight/words.js';
import { upTop } from '../rooms/tilemap.js';
import { unsafe } from '../world/storm.js';
import { say } from '../world/stuff.js';

// ---- Enemies thinking as a group. Everything here still shows as a warning before it happens ----
// Round 1 stays simple. From round 2 they use it all
export const wise = () => !game.run || game.run.n > 1;
const shooter = u => !!KIND[u.kind]?.shoots;
// Who's going for the same person, and whether this hit would finish them
export function gangUp(E, tg, dmg) {
  if (!wise() || !dmg) return 0;
  const n = foes().reduce(
    (s, u) =>
      s +
      (u != E && u.plan && u.plan.tg == tg && u.plan.dmg && !u.stun && !u.frozen && !u.blind
        ? u.plan.dmg
        : 0),
    0,
  );
  return n + dmg >= tg.hp && n < tg.hp ? 0.9 : n && n < tg.hp ? 0.35 : 0;
}
// Plan in the order they set each other up: whoever throws booze first, whoever lights it last
export function planAll() {
  const l = foes();
  const keep = game.hero;
  const O = { bandit: 0, captain: 0, caller: 3, shield: 2 };
  if (wise()) for (const e of l) e.plan = null;
  for (const e of [...l].sort((a, b) => (O[a.kind] ?? 1) - (O[b.kind] ?? 1))) {
    game.foe = e;
    game.hero = keep;
    plan();
  }
  game.hero = keep;
}
// How bad a spot is to end a turn on: bunched up, beside a barrel, by a drop, in fire
export function badSpot(E, x, y) {
  const X = tc(x);
  const Y = tf(y);
  let s = unsafe(x, y) ? 6 : 0;
  for (const u of foes()) if (u != E && !u.weak && gap(u, x, y) <= 1) s += 0.9;
  if (game.props.some(o => o.k == 'barrel' && Math.hypot(o.x - X, o.y - Y) < 22)) s += 1.4;
  if (DIRS.some(([a, b]) => vt(x + a, y + b))) s += 1.5;
  return s;
}
// Where the shieldbearer stands to cover someone: on the line between them and whoever they're hiding from
export function coverSpot(E, w, tg, m) {
  const d = Math.hypot(tg.x - w.x, tg.y - w.y) || 1;
  const k0 = Math.min(30, d * 0.4);
  const X = w.x + ((tg.x - w.x) / d) * k0;
  const Y = w.y + ((tg.y - w.y) / d) * k0;
  let b = null;
  for (const [k, v] of m) {
    const x = k % TW;
    const y = (k / TW) | 0;
    const s = Math.hypot(tc(x) - X, tf(y) - Y) / 8 + v.d * 0.05 + (unsafe(x, y) ? 6 : 0);
    if (!b || s < b.s) b = { k, s };
  }
  return b;
}
export const wardOf = (E, tg) =>
  foes()
    .filter(
      u =>
        u != E &&
        shooter(u) &&
        !u.hang &&
        Math.hypot(u.x - E.x, u.y - E.y) < 130 &&
        !foes().some(v => v != E && v.plan && v.plan.ward == u),
    )
    .sort((a, b) => Math.hypot(a.x - tg.x, a.y - tg.y) - Math.hypot(b.x - tg.x, b.y - tg.y))[0];
// Walk toward someone, but pick a decent spot to stop on. Returns false when the plain way is fine
export async function sneakUp(goal, n) {
  if (!wise() || game.foe.mad || game.foe.weak) return false;
  const g = { tx: goal[0], ty: goal[1], x: tc(goal[0]), y: tf(goal[1]) };
  const far = flood(g, 99);
  const m = flood(game.foe, n);
  let b = null;
  for (const [k, v] of m) {
    const f = far.get(k);
    if (!f) continue;
    const s = f.d + badSpot(game.foe, k % TW, (k / TW) | 0) + v.d * 0.02;
    if (!b || s < b.s) b = { k, s };
  }
  if (!b || !far.has(game.foe.ty * TW + game.foe.tx)) return false;
  await walkTo(game.foe, trace(m, b.k));
  return true;
}
// An archer who's just shot takes two steps back if someone's right on top of them
export async function fallBack(e, k) {
  if (
    !wise() ||
    game.over ||
    k != 'shoot' ||
    e.kind != 'archer' ||
    e.hp <= 0 ||
    e.mad ||
    e.pin ||
    e.slow ||
    e.hang ||
    e.stun ||
    e.frozen ||
    e.lost
  )
    return;
  const near1 = (x, y) => Math.min(...pals().map(u => gap(u, x, y)));
  const g = near1(e.tx, e.ty);
  if (g > 2) return;
  let b = null;
  for (const [k, v] of flood(e, 2)) {
    const x = k % TW;
    const y = (k / TW) | 0;
    const s = near1(x, y) - badSpot(e, x, y) - v.d * 0.1;
    if (!b || s > b.s) b = { k, s };
  }
  if (b && b.s > g + 0.5) {
    game.foe = e;
    say(cap1(e.n) + ' backs off.');
    await walkTo(e, trace(flood(e, 2), b.k));
  }
}
// Groups that make sense together. n: first round they show up. The cost has to fit the round
const SQUADS = [
  { n: 2, g: ['shield', 'archer'], t: 'The shield is covering the archer. Go around, or knock it aside.' },
  { n: 2, g: ['archer', 'hound'], t: 'The hounds keep you busy while the archer lines up a shot.' },
  { n: 2, g: ['bandit', 'lamp'], t: 'One throws the booze. The other one carries the fire.' },
  { n: 2, g: ['shield', 'hound'], t: 'The shield holds you up while the hound runs around it.' },
  { n: 3, g: ['bandit', 'caller'], t: 'If they soak you in booze, the summoner will light it.' },
  { n: 3, g: ['shield', 'caller'], t: 'The shield is covering the summoner. Go around, or knock it aside.' },
  { n: 4, g: ['shield', 'archer', 'archer'], t: 'Two archers behind one shield. Break the line.' },
  {
    n: 4,
    g: ['shield', 'archer', 'hound'],
    t: 'A shield in front, an archer behind, and a hound to chase you out.',
  },
  { n: 6, g: ['captain', 'caller', 'leech'], t: 'The captain comes for you while the summoner hangs back.' },
  {
    n: 6,
    g: ['captain', 'shield', 'archer'],
    t: 'The captain comes for you. The shield stays with the archer.',
  },
];
export const squadIn = g =>
  SQUADS.filter(q => q.g.every(k => g.includes(k))).sort((a, b) => b.g.length - a.g.length)[0];
// Line them up: shields and fighters nearest you, archers and summoners at the back, up high if there's a high
export const seatFor = (k, x, y, us) => {
  const d = Math.min(...us.filter(Boolean).map(q => Math.max(Math.abs(q[0] - x), Math.abs(q[1] - y))));
  return k == 'archer' || k == 'caller'
    ? -d - (upTop(y) ? 4 : 0)
    : k == 'shield' || k == 'bandit' || k == 'captain'
      ? d
      : 0;
};
