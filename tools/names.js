// Reads every file in src/ and works out which names each one makes, uses and changes. Used by imports.js and check.js.
const fs = require('fs');
const path = require('path');
const acorn = require('acorn');
const SRC = path.join(__dirname, '..', 'src');
const order = JSON.parse(fs.readFileSync(path.join(SRC, 'order.json'), 'utf8'));

// Every name a pattern declares: a, {a, b: c}, [a, b], ...rest
function named(p, out = []) {
  if (!p) return out;
  if (p.type == 'Identifier') out.push(p.name);
  else if (p.type == 'ObjectPattern') p.properties.forEach(q => named(q.value || q.argument, out));
  else if (p.type == 'ArrayPattern') p.elements.forEach(q => named(q, out));
  else if (p.type == 'AssignmentPattern') named(p.left, out);
  else if (p.type == 'RestElement') named(p.argument, out);
  return out;
}
function declared(body, set) {
  for (const n of body)
    if (n.type == 'VariableDeclaration') n.declarations.forEach(d => named(d.id).forEach(x => set.add(x)));
    else if (n.type == 'FunctionDeclaration' || n.type == 'ClassDeclaration') set.add(n.id.name);
  return set;
}
const isFn = n => /Function/.test(n.type);

// Calls see(name node, parent, which part of the parent) for each use of a name the file's inner scopes don't declare
function uses(ast, see) {
  // Patterns that declare something: only their defaults and computed keys are uses
  function pattern(p, sc) {
    if (!p) return;
    if (p.type == 'AssignmentPattern') {
      pattern(p.left, sc);
      go(p.right, sc, p, 'right');
    } else if (p.type == 'ObjectPattern')
      p.properties.forEach(q => {
        if (q.computed) go(q.key, sc, q);
        pattern(q.value || q.argument, sc);
      });
    else if (p.type == 'ArrayPattern') p.elements.forEach(q => pattern(q, sc));
    else if (p.type == 'RestElement') pattern(p.argument, sc);
  }
  function go(n, sc, up, part) {
    if (!n || typeof n != 'object') return;
    if (Array.isArray(n)) return n.forEach(x => go(x, sc, up, part));
    if (n.type == 'Identifier') {
      if (!sc.some(s => s.has(n.name))) see(n, up, part);
      return;
    }
    if (n.type == 'ImportDeclaration' || n.type == 'BreakStatement' || n.type == 'ContinueStatement') return;
    if (n.type == 'LabeledStatement') return go(n.body, sc, n);
    if (n.type == 'MemberExpression') {
      go(n.object, sc, n, 'object');
      if (n.computed) go(n.property, sc, n, 'property');
      return;
    }
    if (n.type == 'Property' || n.type == 'MethodDefinition' || n.type == 'PropertyDefinition') {
      if (n.computed) go(n.key, sc, n, 'key');
      return go(n.value, sc, n, 'value');
    }
    if (isFn(n)) {
      const s = new Set(n.type == 'ArrowFunctionExpression' ? [] : ['arguments']);
      if (n.type == 'FunctionExpression' && n.id) s.add(n.id.name);
      n.params.forEach(p => named(p).forEach(x => s.add(x)));
      n.params.forEach(p => pattern(p, [...sc, s]));
      return go(n.body, [...sc, s], n, 'body');
    }
    if (n.type == 'VariableDeclaration')
      return n.declarations.forEach(d => {
        pattern(d.id, sc);
        go(d.init, sc, d, 'init');
      });
    if (n.type == 'BlockStatement') return go(n.body, [...sc, declared(n.body, new Set())], n);
    if (n.type == 'SwitchStatement') {
      const s = [
        ...sc,
        declared(
          n.cases.flatMap(c => c.consequent),
          new Set(),
        ),
      ];
      go(n.discriminant, sc, n);
      return go(n.cases, s, n);
    }
    if (/^For/.test(n.type)) {
      const h = n.init || n.left;
      const s = [...sc, h && h.type == 'VariableDeclaration' ? declared([h], new Set()) : new Set()];
      return ['init', 'left', 'right', 'test', 'update', 'body'].forEach(k => go(n[k], s, n, k));
    }
    if (n.type == 'CatchClause') return go(n.body, [...sc, new Set(named(n.param))], n);
    for (const k in n) if (!['type', 'start', 'end', 'loc'].includes(k)) go(n[k], sc, n, k);
  }
  ast.body.forEach(n => go(n.type == 'ExportNamedDeclaration' ? n.declaration : n, [], ast, 'body'));
}
const changes = (up, part) =>
  (up.type == 'AssignmentExpression' && part == 'left') ||
  up.type == 'UpdateExpression' ||
  up.type == 'ArrayPattern' ||
  (/^For(Of|In)/.test(up.type) && part == 'left');

function load() {
  const files = {};
  const owner = {};
  const twice = [];
  for (const f of order) {
    const text = fs.readFileSync(path.join(SRC, f), 'utf8');
    const ast = acorn.parse(text, { ecmaVersion: 'latest', sourceType: 'module', locations: true });
    const F = (files[f] = { text, ast, makes: new Map(), used: new Map(), changed: new Map() });
    for (const n of ast.body) {
      const d = n.declaration || n;
      if (d.type != 'VariableDeclaration' && d.type != 'FunctionDeclaration') continue;
      for (const x of declared([d], new Set())) {
        if (owner[x]) twice.push([x, owner[x], f]);
        owner[x] = f;
        F.makes.set(x, { node: n, kind: d.kind || 'function' });
      }
    }
    uses(ast, (n, up, part) => {
      if (!F.used.has(n.name)) F.used.set(n.name, n.loc.start.line);
      if (changes(up, part) && !F.changed.has(n.name)) F.changed.set(n.name, n.loc.start.line);
    });
  }
  return { files, owner, twice, order };
}
module.exports = { SRC, order, load, uses };
