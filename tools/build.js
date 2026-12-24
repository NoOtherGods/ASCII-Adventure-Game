// Puts the game together: every file in src/, in a safe order, as one page with nothing else to load.
//   node tools/build.js OUT          the game
//   node tools/build.js OUT --demo   the tech demo: same game, with a page for every feature
//   node tools/build.js OUT --deep   the big mine floor, on the demo site for now: same game, with a much bigger map
// The files are written as modules (import/export). Here they're joined into one, so the page stays small and
// quick, and the game can be opened straight from a file.
const fs = require('fs');
const path = require('path');
const SRC = path.join(__dirname, '..', 'src');
const read = f => fs.readFileSync(path.join(SRC, f), 'utf8');

// Imports only exist for people and tools. Everything ends up in one shared scope
const bare = s =>
  s.replace(/^import\b[^;]*;\n/gm, '').replace(/^export (?=(async )?function|const|let|class)/gm, '');

const ABOUT =
  'An interactive tech demo for a pixel art adventure game, with pages for battle marks, simulated fire and smoke, characters, combos and the new Ember.';
function game({ demo = false, deep = false, order = JSON.parse(read('order.json')) } = {}) {
  const files = order.filter(f =>
    demo
      ? f != 'core/main.js' && !f.startsWith('deep/')
      : deep
        ? f != 'core/main.js' && !f.startsWith('demo/')
        : !/^(demo|deep)\//.test(f),
  );
  let js = files.map(f => bare(read(f))).join('\n');
  let page = read('index.html');
  if (demo) {
    js = js.replace(/const TRIAL = 0;?/, 'const TRIAL = 1;');
    if (!js.includes('const TRIAL = 1;')) throw Error('The demo switch in core/flags.js has moved');
    page = page
      .replace('<title>Firelight rooms</title>', '<title>Firelight: demos</title>')
      .replace(/(<meta name="claude:search" content=")[^"]*/, (m, a) => a + ABOUT);
  }
  if (deep) {
    // 480 by 320 is the most a normal room can be
    const was = js;
    js = js.replace('const W = 480;', 'const W = 1440;').replace('const H = 320;', 'const H = 960;');
    if (js.length < was.length + 1) throw Error('The map size in art/paint.js has moved');
    page = page.replace('<title>Firelight rooms</title>', '<title>Firelight: the Old Mine</title>');
  }
  if (js.includes('</script')) throw Error('"</script" can’t appear in the game’s code');
  return page
    .replace('/*STYLE*/', () => read('style.css').trim())
    .replace('/*GAME*/', () => '{\n' + js.trim() + '\n}');
}
module.exports = { game, bare, read, SRC };

if (require.main === module) {
  const out = process.argv[2];
  if (!out) throw Error('Where to? node tools/build.js OUT [--demo]');
  const s = game({ demo: process.argv.includes('--demo'), deep: process.argv.includes('--deep') });
  fs.mkdirSync(path.dirname(path.resolve(out)), { recursive: true });
  fs.writeFileSync(out, s);
  console.log(path.basename(out) + ', ' + Math.round(s.length / 1024) + ' KB');
}
