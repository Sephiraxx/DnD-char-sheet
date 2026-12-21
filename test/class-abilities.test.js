const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const spells = require('../board-spells.js');

const root = path.join(__dirname, '..');
const read = f => fs.readFileSync(path.join(root, f), 'utf8');
// Los datos de subclase como los carga la app (scripts de navegador sobre window).
function subclassData() {
  const ctx = { window: {} };
  ctx.self = ctx.window;
  vm.createContext(ctx);
  for (const f of [
    'subclass-fx-data.js',
    'subclass-fx-uses.js',
    'subclass-fx-states.js',
    'subclass-fx-choices.js',
    'subclass-fx-companions.js',
    'subclass-fx-reminders.js',
  ])
    vm.runInContext(read(f), ctx, { filename: f });
  return ctx.window.SubclassFXData;
}
const abilities = Object.values(spells.classAbilities);

test('cada rasgo de clase animado es un arquetipo del tablero con a quién apuntar', () => {
  assert.ok(abilities.length >= 34);
  for (const a of abilities) {
    assert.match(a.id, /^cf-[a-z0-9-]+$/, a.id);
    assert.ok(spells.implemented(a.id), a.id);
    assert.equal(spells.kindFor(a.id), a.kind);
    assert.ok(['self', 'around', 'ally', 'foe'].includes(a.target), a.id);
    assert.ok(a.name && a.english && a.from.length, a.id);
  }
  // Ninguno se ofrece como apariencia prestada para conjuros caseros.
  const borrowed = new Set(spells.homebrewVisuals().map(v => v.id));
  for (const a of abilities) assert.equal(borrowed.has(a.id), false, a.id);
});

test('cada rasgo de la ficha que dispara una animación existe y lleva a esa animación', () => {
  const data = subclassData();
  const party = read('party-ui.js'),
    rules = read('class-rules.js'),
    feats = read('feats.js');
  // Ids de uso como los arma SubclassFX: 'sfx:' + subclase + '-' + id del uso, o la clave del rasgo en slug.
  const slug = t =>
    String(t)
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');
  const useIds = new Set();
  for (const [sub, features] of Object.entries(data))
    for (const [en, spec] of Object.entries(features))
      for (const u of [].concat(spec.use || [])) useIds.add('sfx:' + (u.id ? sub + '-' + u.id : slug(sub + ':' + en)));
  const seen = new Set();
  for (const a of abilities)
    for (const from of a.from) {
      assert.equal(seen.has(from), false, 'repetido: ' + from);
      seen.add(from);
      assert.equal(spells.abilityFor(from), a, from);
      if (from.startsWith('feat:')) assert.match(party, new RegExp(`add\\(\\s*'${from.slice(5)}'`), from);
      else if (from.startsWith('res:feat-')) assert.match(feats, new RegExp(`'${from.slice(9)}': \\{\\s*res:`), from);
      else if (from.startsWith('res:')) assert.ok(rules.includes(`'${from.slice(4)}'`), from);
      else if (from.startsWith('sfx:')) assert.ok(useIds.has(from), from);
      else {
        const [sub, rest] = [from.slice(0, from.indexOf(':')), from.slice(from.indexOf(':') + 1)];
        const [feature] = rest.split('@');
        const spec = data[sub]?.[feature];
        assert.ok(spec, from);
        assert.ok(spec.use || spec.state || spec.choice, 'sin uso ni estado: ' + from);
      }
    }
  assert.equal(spells.abilityFor('cleric-life-domain:Channel Divinity: Preserve Life/extra').id, 'cf-preserve-life');
  assert.equal(spells.abilityFor('feat:no-existe'), null);
});

test('cada rasgo de clase animado tiene su dibujo pixelado en fx/spells', () => {
  const dir = path.join(root, 'fx', 'spells');
  const registered = new Set();
  for (const f of fs.readdirSync(dir))
    for (const m of fs.readFileSync(path.join(dir, f), 'utf8').matchAll(/FX\.register\(\s*'([a-z0-9-]+)'/g))
      registered.add(m[1]);
  for (const a of abilities) assert.ok(registered.has(a.id), 'falta el dibujo de ' + a.id);
});

// Un rasgo de subclase nuevo con uso activo (o un estado que se activa) necesita su animación en classAbilities.
test('todos los rasgos de subclase que se usan desde la ficha tienen animación', () => {
  const data = subclassData();
  const slug = t =>
    String(t)
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');
  const x = {
    l: 10,
    pb: 4,
    m: { str: 3, dex: 3, con: 3, int: 3, wis: 3, cha: 3 },
    v: { level: 10 },
    s: { inventory: [] },
  };
  const missing = [];
  for (const [sub, features] of Object.entries(data))
    for (const [en, spec] of Object.entries(features)) {
      const key = sub + ':' + en;
      const uses = [].concat(spec.use || []).filter(u => !u.free);
      for (const u of uses)
        if (!spells.abilityFor(['sfx:' + (u.id ? sub + '-' + u.id : slug(key)), key])) missing.push(key);
      if (!uses.length && spec.state && !spec.use && !spells.abilityFor(key)) missing.push(key);
      if (spec.choice) {
        const opts = typeof spec.choice.options === 'function' ? spec.choice.options(x) : spec.choice.options;
        for (const [id, o] of Object.entries(opts || {}))
          if ([].concat(o.fx?.use || []).some(u => !u.free) && !spells.abilityFor(key + '@' + id))
            missing.push(key + '@' + id);
      }
    }
  assert.deepEqual(missing, []);
});
