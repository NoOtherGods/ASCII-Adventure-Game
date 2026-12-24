// Who's there and where they stand

const dist = l => Math.hypot((l.bx ?? l.x) - who().x, (l.by ?? l.y) - who().y);

const who = () => (game.fight && game.hero) || me;
const seenAt = () => {
  const u = who();
  return u.x > 0 ? [u.x, u.y - 9] : game.fc || [me.x, me.y - 9];
};
const all = () => [...game.team, ...game.bones, ...game.mob].filter(u => u.hp > 0);
const foes = () => game.mob.filter(u => u.hp > 0);
const pals = () => game.team.filter(u => u.hp > 0);
const prey = () => [...pals(), ...game.bones.filter(u => u.hp > 0)];

const DIRS = [
  [1, 0],
  [1, 1],
  [0, 1],
  [-1, 1],
  [-1, 0],
  [-1, -1],
  [0, -1],
  [1, -1],
];
const at = (u, x, y) => u && u.tx == x && u.ty == y;
const open = (x, y) => x >= 0 && y >= 0 && x < game.RW / TS && y < game.RH / TS && free(tc(x), tf(y));
const stood = (x, y) =>
  [...game.team, ...game.bones, ...game.mob].find(u => at(u, x, y) && (u.hp > 0 || u.down));
const walk = (x, y) => open(x, y) && !stood(x, y);
const hotTile = (x, y) => {
  if (game.room.lava && game.nrm && game.col[(tf(y) * W + tc(x)) * 4 + 3] == 121) return true;
  for (const [u, v] of [
    [2, 2],
    [10, 2],
    [2, 10],
    [10, 10],
  ]) {
    const i = ci(x * TS + u, y * TS + v);
    if (i >= 0 && burn[i] > 0) return true;
  }
  return game.lights.some(
    l => l.on && l.type == 'fire' && !l.kick && Math.hypot(l.x - tc(x), l.y - tf(y)) < 16,
  );
};

const gap = (a, x, y) => Math.max(Math.abs(a.tx - x), Math.abs(a.ty - y));
const near = (u, x, y, q) => u && u.hp > 0 && Math.hypot(u.x - x, u.y - y) < q;
const close = (l, u) =>
  l.sort((a, b) => Math.hypot(a.x - u.x, a.y - u.y) - Math.hypot(b.x - u.x, b.y - u.y))[0];
const look = (u, x, y) => {
  if (!x && !y) return;
  const a = (Math.round(Math.atan2(y, x) / (Math.PI / 4)) + 8) % 8;
  if (u == me) game.sec = a;
  u.fa = a;
  const was = u.flip;
  [u.d, u.flip] = FACE[a];
  if (u.kind == 'hound' || u.kind == 'leech') u.flip = Math.abs(x) < 0.01 ? was : x < 0 ? 1 : 0;
};

const unitAt = (x, y, not) => all().find(v => v != not && !v.hang && at(v, x, y));
// Knock someone along. Ice keeps them sliding, and what they hit decides how much it hurts.
// A shove goes one of eight ways. A throw (A) goes at any angle, stepping tile to tile along it.
const along = (A, i) => {
  const c = Math.cos(A);
  const s = Math.sin(A);
  const m = Math.max(Math.abs(c), Math.abs(s));
  const q = (v, k) => Math.round((v / m) * k);
  return [q(c, i + 1) - q(c, i), q(s, i + 1) - q(s, i)];
};

const unit = (k, x, y) => ({
  kind: k,
  bad: 1,
  n: KIND[k].n,
  weak: KIND[k].weak || 0,
  tx: x,
  ty: y,
  x: tc(x),
  y: tf(y),
  hp: KIND[k].hp,
  max: KIND[k].hp,
  bottles: KIND[k].bottles || 0,
  drop: 0,
  hang: null,
  grabbed: 0,
  burning: 0,
  wet: 0,
  booze: 0,
  blind: 0,
  wary: 0,
  stun: 0,
  frozen: 0,
  slow: 0,
  seenIt: 0,
  f: 0,
  d: 0,
  flip: 0,
  last: '',
});
