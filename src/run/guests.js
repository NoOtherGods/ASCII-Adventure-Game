// Everyone at the inn

import { game } from '../core/game.js';
import { sfx } from '../core/sound.js';
import { me } from '../core/state.js';
import { TS, tc, tf } from '../fight/state.js';
import { hotTile, look, open } from '../fight/units.js';
import { CL, CLS } from '../heroes/heroes.js';
import { known } from './known.js';
import { panel } from './run.js';
import { tapped } from '../ui/targets.js';

// Everyone at the inn. Tap somebody to say hello
export const HELLO = {
  mage: [
    '“I never pack anything. The room always has something.”',
    '“If it’s wet, don’t touch it. If it’s burning, stand behind me.”',
  ],
  rook: ['“I’m not pulling. They’re leaning.”', '“You point, I drag.”'],
  thief: ['“Were you using this?”', '“I didn’t take it. It was coming with me anyway.”'],
  warrior: [
    '“Hit me. No, harder. I’m saving up.”',
    '“Stand behind the big round thing. That’s the whole plan.”',
  ],
  archer: ['“Straight shots are for people with no imagination.”', '“See that nail by the window? Watch.”'],
  painter: ['“Mind the floor. No, the other floor.”', '“I came in through the ceiling. Long story.”'],
  magnet: ['“Do you have keys on you? You did.”', '“Everybody’s got somebody they stick to.”'],
  executioner: ['“Four.”', '“You’re a nine. Don’t worry about it.”'],
  mimic: ['“Sit down. Not there.”', '“People tell chairs all sorts of things.”'],
};
export function seatGuests() {
  me.cls = game.mine;
  const o = [];
  const l = known().filter(c => c != game.mine);
  const c = [];
  for (let y = 6; y < 18; y++)
    for (let x = 1; x < game.RW / TS - 1; x++)
      if (open(x, y) && !hotTile(x, y) && Math.hypot(tc(x) - me.x, tf(y) - me.y) > 30) c.push([x, y]);
  for (const k of l) {
    for (let g = 3; g > 0; g--) {
      const f = c.filter(([x, y]) => o.every(q => Math.max(Math.abs(q.tx - x), Math.abs(q.ty - y)) >= g));
      if (!f.length) continue;
      const [x, y] = f[(Math.random() * f.length) | 0];
      const u = {
        cls: k,
        bad: 0,
        hp: 1,
        tx: x,
        ty: y,
        x: tc(x),
        y: tf(y),
        f: 0,
        d: 0,
        flip: Math.random() < 0.5 ? 1 : 0,
        drop: 0,
        fa: (Math.random() * 8) | 0,
        shafts: 3,
        num: 4,
      };
      if (CL(u).init) {
        const s = game.shafts;
        const w = game.watching;
        CL(u).init(u);
        game.shafts = s;
        game.watching = w;
      }
      look(u, me.x - u.x, me.y - u.y);
      o.push(u);
      break;
    }
  }
  return o;
}
export const guestAt = (x, y) => !game.fight && tapped(game.guests, x, y);
export function meet(u) {
  if (game.roam) return game.roam(u);
  const c = CLS[u.cls];
  const l = HELLO[u.cls] || ['“Evening.”'];
  u.said = ((u.said ?? -1) + 1) % l.length;
  look(u, me.x - u.x, me.y - u.y);
  sfx('step', u.x);
  if (u.cls == 'mimic' && u.said == 1) u.chair = 1;
  else u.chair = 0;
  panel(
    `<h2>${c.n}, the ${c.role}</h2><p class="note" style="font-size:18px">${l[u.said]}</p><p>${c.big}</p><div class="row"><button data-i="hi:${u.cls}">Go out as ${c.n}</button><button data-i="x">See you later</button></div>`,
  );
}
