// What you wear shows on you

import { SP, SR, dd, dl, dn, legs, sd, sl, stamp, ud, up } from './sprites.js';
import { game } from '../core/game.js';
import { $, hex, sh } from '../core/util.js';
import { EFF, RAR, SLOT, curse, slotName, tells } from '../run/loot.js';

const CLOTH = { coat: '#4468d8', moth: '#5a5468', staff: '#8a6ac0', coin: '#d8a83a' };
export const tintOf = i => (i.s == 'salts' ? '#9af0d0' : i.leg ? CLOTH[i.leg] : EFF[i.e].c);
export const dye = s => {
  const it =
    game.run &&
    (game.run.items.find(i => i.s == s) || (game.run.left && game.run.left.items.find(i => i.s == s)));
  return it ? tintOf(it) : null;
};
export function dress() {
  const pick = (b, s, lo, hi) => {
    const c = dye(s);
    return c ? [sh(hex(c), 0.42).slice(0, 3), sh(hex(c), 0.8).slice(0, 3)] : [lo, hi];
  };
  const [c, C] = pick(0, 'coat', SP.c, SP.C);
  const bt = dye('boots');
  const A = { ...SP, c, C, o: bt ? hex(bt) : SP.o };
  const [rc, rC] = pick(0, 'armor', SR.c, SR.C);
  const B = { ...SR, c: rc, C: rC };
  for (const [pl, r0] of [
    [A, 0],
    [B, 12],
  ]) {
    [
      [dn, 0, legs],
      [up, 1, legs],
      [sd, 2, sl],
      [dd, 4, dl],
      [ud, 5, dl],
    ].forEach(([b, r, g]) => {
      if (pl == A && r == 3) return;
      [0, 1, 2].forEach(f =>
        stamp(
          [
            ...b.map((q, i) =>
              pl == B && (i == 8 || i == 9) ? q.replace(/^(\.*)kc/, '$1kg').replace(/ck(\.*)$/, 'gk$1') : q,
            ),
            ...g[f],
          ],
          f,
          r0 + r,
          pl,
        ),
      );
    });
    stamp(['...kkkkkk...', '.kccccrrsskk', 'kccCCcrsshhk', '.kllkkkkkkk.'], 3, r0, pl);
  }
}
export const GLYPH = {
  salts: ['..####..', '..####..', '...##...', '..####..', '.######.', '.######.', '.######.', '..####..'],
  staff: ['.....##.', '....####', '.....##.', '....#...', '...#....', '..#.....', '.#......', '#.......'],
  coat: ['.##..##.', '########', '#.####.#', '#.####.#', '..####..', '..####..', '..####..', '..#..#..'],
  boots: ['........', '.##.##..', '.##.##..', '.##.##..', '.##.##..', '.####.#.', '.#######', '.###.###'],
  ring: ['...##...', '..####..', '...##...', '..#..#..', '.#....#.', '.#....#.', '..#..#..', '...##...'],
  hook: ['..##....', '..##....', '...#....', '...#...#', '...#..##', '...#...#', '...##.##', '....###.'],
  armor: ['##....##', '########', '.######.', '.######.', '.######.', '..####..', '.######.', '.#.##.#.'],
};
const glyph = (s, c) =>
  '<svg viewBox="0 0 8 8" shape-rendering="crispEdges" aria-hidden="true">' +
  GLYPH[s]
    .map((r, y) =>
      [...r]
        .map((q, x) => (q == '#' ? `<rect x="${x}" y="${y}" width="1" height="1" fill="${c}"/>` : ''))
        .join(''),
    )
    .join('') +
  '</svg>';
export function kit() {
  $('kit').hidden = !game.run || !game.fight || !game.run.items.length;
  if (game.run)
    $('kit').innerHTML = Object.keys(SLOT)
      .map(s => game.run.items.find(i => i.s == s))
      .filter(Boolean)
      .map(
        i =>
          `<button data-s="${i.s}" aria-label="${i.n}" style="border-color:${RAR[i.r]}">${glyph(i.s, dye(i.s))}</button>`,
      )
      .join('');
}
export const card = (it, i, old, on) =>
  `<button data-i="${i}"${on == null ? '' : ` aria-pressed="${on}"`} style="border-color:${RAR[it.r]}"><span class="ic">${glyph(it.s, tintOf(it))}</span><b style="color:${RAR[it.r]}">${it.n}</b><i>${it.s == 'salts' ? 'very rare, for your pack' : it.r + ' ' + slotName(it)}</i><small>${tells(it)}</small>${it.c ? `<small class="bad">Catch: ${curse(it)}.</small>` : ''}${old ? `<small class="old">Replaces ${old.n}: ${tells(old)}</small>` : ''}</button>`;
