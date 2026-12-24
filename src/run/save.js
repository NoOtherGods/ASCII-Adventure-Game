// What a run and your home keep between visits

const bare = l => l.map(({ at, seen, ...i }) => i);

const store = () => {
  const K = LOOT ? 'run' : 'run0';
  if (!game.run) {
    keep1(K);
    return;
  }
  const { hold, ...q } = game.run;
  keep1(K, {
    ...q,
    items: bare(game.run.items),
    pack: bare(game.run.pack),
    left: game.run.left && { ...game.run.left, items: bare(game.run.left.items) },
  });
};
const saved = () => {
  const s = read1(LOOT ? 'run' : 'run0');
  return s && s.n > 0 && Array.isArray(s.items) ? s : null;
};
const best = v => {
  const K = LOOT ? 'best' : 'best0';
  const b = +read1(K) || 0;
  if (v > b) keep1(K, v);
  return Math.max(b, v || 0);
};
// Home: a chest that outlives every run, and piles of your things still lying in the rooms where you fell
const PACK = 20;
const home = (h => ({
  items: h && Array.isArray(h.items) ? h.items : [],
  lost: h && Array.isArray(h.lost) ? h.lost : [],
}))(read1('home'));
const keepHome = () => keep1('home', home);
