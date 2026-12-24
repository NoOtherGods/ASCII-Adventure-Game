// The Burning Archive

import { CAN, lit, pal, prop, wood } from '../art/paint.js';
import { R, sh, shuf } from '../core/util.js';
import { brazier, keg, spots } from './kit.js';
import { rooms } from './list.js';
import { books, highFace, planks, small } from './tilemap.js';

rooms.push(
  small(
    'The Burning Archive',
    [
      '#...................#',
      '#...................#',
      '#...................#',
      '#ssFFFFFFFFFFFFFlFF.#',
      '#ssFFFFFFFFFFFFFlFF.#',
      '#...................#',
      '#...................#',
      '#...RR.........RR...#',
      '#...................#',
      '#...................#',
      '#..RRR.........RRR..#',
      '#...................#',
      '#...................#',
      '#####################',
    ].map(r => r.replace('FF.#', 'FFF#')),
    {
      st: [108, 78, 58],
      back: (x, z) => (z > 44 ? [96, 62, 40] : books(x, z)),
      brk: { R: 'books' },
      block: books,
      lid: (x, y) => wood([110, 70, 44], x, y),
      floor: (x, y) => {
        if (y < 112) return planks(y > 106 ? [214, 160, 96] : [158, 108, 68], x, y);
        if (x > 136 && x < 200 && y > 166) {
          const e = x < 140 || x > 196;
          return {
            c: sh(
              e ? [206, 160, 82] : ((x >> 3) + (y >> 3)) % 5 ? [52, 44, 104] : [130, 96, 150],
              0.75 + 0.25 * R(x, y),
            ),
            g: e ? '|' : ':',
          };
        }
        const q = planks([98, 66, 48], x, y);
        if (y > 143 && y < 158) q.c = sh(q.c, 0.42 + (0.58 * (y - 143)) / 15);
        return q;
      },
    },
    {
      high: 1,
      amb: [0.12, 0.092, 0.105],
      fog: [0.06, 0.045, 0.04],
      fuel: (x, y) => (x > 136 && x < 200 && y > 166 ? 0.95 : 0.5),
      deco() {
        highFace();
        lit(168, 109, 26, [1, 0.7, 0.4], 210, 1.15, 'steady');
        for (const [x, y] of spots(
          [
            [104, 196],
            [232, 196],
          ],
          [
            [56, 244],
            [280, 244],
            [168, 180],
          ],
          2,
          3,
        ))
          brazier(x, y);
        const [x, y] = shuf([
          [168, 190],
          [120, 206],
          [216, 206],
        ])[0];
        lit(x, y, 42, [1, 0.68, 0.34], 220, 2, 'swing', { amp: 4, big: 1 });
        for (const [x, y] of [
          [72, 66],
          [168, 66],
          [250, 66],
        ]) {
          prop(Array(6).fill('ww'), pal, x, y, 0, 'i');
          lit(x, y + 2, 9, CAN, 120, 1.25, 'candle', { sz: 2.6 });
        }
        for (const [x, y] of [
          [40, 262],
          [296, 262],
        ]) {
          prop(Array(6).fill('ww'), pal, x, y, 0, 'i');
          lit(x, y + 2, 9, CAN, 92, 1, 'candle', { sz: 2.4 });
        }
        for (const [x, y] of spots(
          [
            [120, 91],
            [216, 91],
          ],
          [
            [168, 91],
            [88, 91],
          ],
          2,
          2,
        ))
          keg(x, y);
        for (const [x, y] of spots([[136, 252]], [[200, 252]], 0, 1)) keg(x, y);
      },
    },
  ),
);
