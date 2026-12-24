// Pieces every room is built from

import { FIRE, GHO, H, W, WB, WH, box, cyl, lit, pal, prop, removable, solid, wood } from '../art/paint.js';
import { game } from '../core/game.js';
import { R, sh, shuf } from '../core/util.js';
import { roll } from '../world/things.js';

export const spots = (def, more, lo, hi, q = 13) => {
  if (!game.mix) return def;
  const n = (lo + Math.random() * (hi - lo + 1)) | 0;
  const o = [];
  for (const c of shuf([...def, ...more])) {
    if (o.length >= n) break;
    if (game.taken.some(t => Math.hypot(t[0] - c[0], t[1] - c[1]) < t[2] + q)) continue;
    game.taken.push([c[0], c[1], q]);
    o.push(c);
  }
  return o;
};
export const keg = (x, y) => {
  const o = {
    k: 'barrel',
    x,
    y,
    z: 8,
    tap: 12,
    reach: 27,
    verb: 'Kick the barrel',
    use(u, a) {
      return roll(u, this, a);
    },
  };
  o.undo = removable(x - 8, y - 24, 17, 32, () => {
    cyl(
      x,
      y,
      6,
      14,
      (a, z) => (z % 7 == 3 || z > 12 ? [128, 120, 124] : wood([128, 58, 40], a * 3, z, x)),
      (a, b) => sh([80, 40, 34], 0.8 + 0.3 * R(a, b)),
      { gf: (a, z) => (z % 7 == 3 ? '=' : '('), gt: '@' },
    );
  });
  game.props.push(o);
};
export const brazier = (x, y, g) => {
  const undo = removable(x - 8, y - 20, 17, 26, () => {
    cyl(
      x,
      y,
      3,
      12,
      (a, z) => sh([84, 80, 92], 0.8 + 0.2 * R(a, z)),
      () => [90, 86, 96],
      { gf: 'I', gt: 'I' },
    );
    prop(['sSSSSSSs', '.ssssss.', '..ssss..'], pal, x, y + 1, 11, 'U');
  });
  lit(x, y + 2, 20, g ? GHO : FIRE, 150, g ? 0.95 : 1.25, 'fire', {
    sz: 5,
    fh: 16,
    g,
    kick: undo,
    bx: x,
    by: y,
  });
};
export function base() {
  game.col = new Uint8Array(W * H * 4);
  game.nrm = new Uint8Array(W * H * 4);
  game.occ = new Uint8Array(W * H);
  game.gly = new Uint8Array(W * H);
  game.glf = new Uint8Array(W * H);
  game.lights = [];
  game.decor = [];
}
export function shell(face, top, o) {
  solid(0, WB - 12, game.RW, WB, WH, face, top, o);
}
export function sides(top, face, o) {
  for (const x of [0, game.RW - 14]) box(x, WB, 14, game.RH - WB, WH, face, top, o);
}
export const south = (top, face, o) => box(0, game.RH - 12, game.RW, 12, 12, face, top, o);
