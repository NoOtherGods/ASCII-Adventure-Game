// Reads the code without running it and points at mistakes: npm run check, a few seconds.
const fs = require('fs');
const path = require('path');
const { SRC, load } = require('./names.js');
const { tidy } = require('./imports.js');

// What the browser itself provides, and the only parts of it the game uses. A name that's not here or in src/ is a typo
const BROWSER = new Set(
  `Array Boolean Date Error Float32Array Int32Array JSON Map Math Number Object Promise RegExp Set String Uint32Array
  Uint8Array WeakMap addEventListener clearTimeout console devicePixelRatio document fetch getComputedStyle innerHeight
  innerWidth isNaN localStorage location matchMedia navigator parseFloat parseInt performance requestAnimationFrame setInterval
  ResizeObserver screen setTimeout undefined window arguments`.split(/\s+/),
);
const MOST = 1200; // lines. Past this a file is doing more than one job
const BIG = new Set([
  'ui/menu.js',
  'art/rig.js',
  'art/looks.js',
  'rooms/big.js',
  'world/alive.js',
  'demo/demo.js',
]);

(async () => {
  const bad = [];
  const { files, owner, twice, order } = load();
  const fields = new Set();
  const G = files['core/game.js'].makes.get('game').node;
  (G.declaration || G).declarations[0].init.properties.forEach(p => fields.add(p.key.name));

  const found = [];
  (function walk(d) {
    for (const e of fs.readdirSync(path.join(SRC, d), { withFileTypes: true }))
      if (e.isDirectory()) walk(path.posix.join(d, e.name));
      else if (e.name.endsWith('.js')) found.push(path.posix.join(d, e.name));
  })('');
  found
    .filter(f => !order.includes(f))
    .forEach(f => bad.push(`${f}: not in src/order.json, so it’s not in the game`));
  twice.forEach(([x, a, b]) => bad.push(`${b}: "${x}" is already the name of something in ${a}`));

  const known = new Set(['TRIAL']); // waits for the next feature that's only in the demo
  for (const f of order) {
    const F = files[f];
    for (const [x, line] of F.used) {
      known.add(x);
      if (!owner[x] && !BROWSER.has(x))
        bad.push(`${f}:${line}: nothing is called "${x}"${fields.has(x) ? `. Did you mean game.${x}?` : ''}`);
    }
    for (const [x, line] of F.changed)
      if (owner[x] && owner[x] != f)
        bad.push(
          `${f}:${line}: changes "${x}", which belongs to ${owner[x]}. Shared things live in core/game.js`,
        );
    // game.something that was never declared: nearly always a typo
    (function see(n) {
      if (!n || typeof n != 'object') return;
      if (Array.isArray(n)) return n.forEach(see);
      if (
        n.type == 'MemberExpression' &&
        !n.computed &&
        n.object.type == 'Identifier' &&
        n.object.name == 'game' &&
        !fields.has(n.property.name)
      )
        bad.push(`${f}:${n.loc.start.line}: game.${n.property.name} isn’t in core/game.js`);
      for (const k in n) if (k != 'loc') see(n[k]);
    })(F.ast.body);
    const lines = F.text.split('\n').length;
    if (lines > MOST && !BIG.has(f)) bad.push(`${f}: ${lines} lines. Split it`);
  }
  for (const f of order)
    for (const [x, m] of files[f].makes)
      if (!known.has(x)) bad.push(`${f}:${m.node.loc.start.line}: nothing uses "${x}"`);
  if (twice.length) return (bad.forEach(b => console.log('BAD  ' + b)), process.exit(1));
  const neat = await tidy();
  for (const f of order) if (neat[f] != files[f].text) bad.push(`${f}: untidy. Run npm run imports`);

  bad.forEach(b => console.log('BAD  ' + b));
  if (bad.length) process.exit(1);
  console.log(`ok   ${order.length} files read, nothing wrong`);
})();
