// Writes the import lines at the top of every file in src/, and the word export where another file needs a name.
// Run it after moving or adding code: npm run imports. Nobody writes these by hand.
const fs = require('fs');
const path = require('path');
const prettier = require('prettier');
const { SRC, load } = require('./names.js');

async function tidy() {
  const { files, owner, twice, order } = load();
  // Two things with one name: the lines would point at the wrong one, so stop
  if (twice.length)
    throw Error(twice.map(([x, a, b]) => `${b}: "${x}" is already the name of something in ${a}`).join('\n'));
  const wanted = {};
  for (const f of order)
    for (const x of files[f].used.keys())
      if (owner[x] && owner[x] != f) (wanted[owner[x]] ??= new Set()).add(x);
  const opts = JSON.parse(fs.readFileSync(path.join(__dirname, '..', '.prettierrc.json'), 'utf8'));
  const out = {};
  for (const f of order) {
    const F = files[f];
    let s = F.text;
    // From the bottom up, so earlier positions stay right
    for (const n of [...F.ast.body].reverse()) {
      if (n.type == 'ImportDeclaration') {
        s = s.slice(0, n.start) + s.slice(n.end).replace(/^\n/, '');
        continue;
      }
      const names = [...F.makes].filter(([, m]) => m.node == n).map(([x]) => x);
      if (!names.length) continue;
      const share = names.some(x => wanted[f] && wanted[f].has(x));
      if (share && n.type != 'ExportNamedDeclaration') s = s.slice(0, n.start) + 'export ' + s.slice(n.start);
      if (!share && n.type == 'ExportNamedDeclaration')
        s = s.slice(0, n.start) + s.slice(n.declaration.start);
    }
    const from = {};
    for (const x of F.used.keys()) if (owner[x] && owner[x] != f) (from[owner[x]] ??= []).push(x);
    const lines = Object.keys(from)
      .sort()
      .map(o => {
        const r = path.posix.relative(path.posix.dirname(f), o);
        return `import { ${from[o].sort().join(', ')} } from '${r[0] == '.' ? r : './' + r}';\n`;
      });
    // After the first comment, which says what the file is for
    const head = (s.match(/^(\/\/[^\n]*\n)+/) || [''])[0];
    s = head + '\n' + lines.join('') + '\n' + s.slice(head.length).trimStart();
    out[f] = await prettier.format(s, { ...opts, parser: 'babel' });
  }
  return out;
}
module.exports = { tidy };

if (require.main === module)
  tidy().then(out => {
    let n = 0;
    for (const f in out) {
      const p = path.join(SRC, f);
      if (fs.readFileSync(p, 'utf8') == out[f]) continue;
      fs.writeFileSync(p, out[f]);
      n++;
    }
    console.log(n ? n + ' files tidied' : 'Already tidy');
  });
