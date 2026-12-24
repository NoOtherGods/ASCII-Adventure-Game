// What the world is doing right now, outside of any fight

let VARY = 1;
const raining = () => !!game.room.out && game.wxKind == 'storm';

let pick = null;
const me = { cls: 'mage', x: 0, y: 0, d: 0, f: 0, flip: 0, w: 0 };
const ct = { x: 0, y: 0, flip: 0, w: 0, mv: 0, f: 2 };
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches ? 0.25 : 1;
