// How things are said

import { game } from '../core/game.js';
import { me } from '../core/state.js';
import { CLS, mag } from '../heroes/heroes.js';

// Class text is written about a named person. When that person is you, it's turned round: "Rook lets go" becomes "You let go".
const IRR = {
  is: 'are',
  'isn’t': 'aren’t',
  has: 'have',
  'hasn’t': 'haven’t',
  was: 'were',
  'wasn’t': 'weren’t',
  goes: 'go',
  'doesn’t': 'don’t',
  does: 'do',
  flies: 'fly',
  always: 'always',
};
export function selfy(t) {
  const n = game.fight && me.cls && !mag(me) && CLS[me.cls].n;
  if (!n || !t || !t.includes(n)) return t;
  return t
    .replace(RegExp(n + '’s', 'g'), 'your')
    .replace(RegExp(n + '( [a-z’]+)?', 'g'), (m, v) => {
      if (!v) return 'you';
      v = v.slice(1);
      return (
        'you ' +
        (IRR[v] || (/(ss|sh|ch|x|zz)es$/.test(v) ? v.slice(0, -2) : /[^s’]s$/.test(v) ? v.slice(0, -1) : v))
      );
    })
    .replace(/(^|[.!?] )([a-z])/g, (m, a, b) => a + b.toUpperCase());
}

// "You" or a name. % is the name.
export const cap1 = s => s[0].toUpperCase() + s.slice(1);
export const T2 = (u, you, they) => (u == me && !game.eyesOnly ? you : cap1(they.replace(/%/g, u.n)));

export const hurtBad = u =>
  !!(game.run && game.run.falls && (u == me ? game.run.falls.m : u == game.mate && game.run.falls.r));
export const pips = (n, m, c) => {
  let h = '';
  if (m > 20) {
    const q = Math.ceil(m / 20);
    n = Math.ceil(n / q);
    m = Math.ceil(m / q);
  }
  for (let i = 0; i < m; i++) h += `<i${i < n ? ` style="background:${c}"` : ''}></i>`;
  return h;
};
