// The Old Forge

import { LAN, brick, lit } from '../art/paint.js';
import { N, shuf } from '../core/util.js';
import { brazier, keg, spots } from './kit.js';
import { rooms } from './list.js';
import { flags, small } from './tilemap.js';

rooms.push(
  small(
    'The Old Forge',
    [
      '#...................#',
      '#........LLL........#',
      '#........LLL........#',
      '#..o.....LLL.....o..#',
      '#...................#',
      '#...................#',
      '#........LLL........#',
      '#........LLL........#',
      '#..o.....LLL.....o..#',
      '#........LLL........#',
      '#...................#',
      '#...................#',
      '#.......LLLLL.......#',
      '#####################',
    ],
    {
      st: [92, 78, 80],
      back: (x, z) => {
        const u = (x - 168) / 26;
        const v = z / 30;
        if (u * u + v * v < 1) return [214, (60 + 60 * (1 - v) * N(x * 0.2, z * 0.2)) | 0, 18, 110];
        return u * u * 0.8 + v * v * 0.8 < 1 ? [60, 48, 50] : brick([92, 78, 80], x, z, 18, 9);
      },
      floor: (x, y) => flags([92, 82, 86], x, y, 20),
    },
    {
      amb: [0.1, 0.07, 0.09],
      fog: [0.07, 0.04, 0.03],
      fuel: () => 0.1,
      lava: 1,
      deco() {
        lit(168, 72, 16, [1, 0.42, 0.12], 170, 1.3, 'steady');
        for (const [x, y] of [
          [168, 100],
          [168, 184],
          [168, 266],
        ])
          lit(x, y, 3, [1, 0.36, 0.08], 120, 0.95, 'steady');
        for (const [x, y] of spots(
          [
            [104, 150],
            [232, 150],
          ],
          [
            [80, 232],
            [256, 232],
            [80, 96],
            [256, 96],
          ],
          2,
          3,
        ))
          brazier(x, y);
        for (const [x, y] of spots(
          [
            [120, 216],
            [216, 104],
            [56, 176],
          ],
          [
            [280, 184],
            [120, 100],
            [216, 216],
          ],
          2,
          4,
        ))
          keg(x, y);
        const [x, y] = shuf([
          [100, 190],
          [236, 190],
        ])[0];
        lit(x, y, 40, LAN, 170, 1.6, 'swing', { amp: 5 });
      },
    },
  ),
);
