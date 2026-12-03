const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');

// Spanish casting times are singular for one unit: «1 hora», «1 minuto» (the catalog once said «1 horas»).
test('catálogo: los tiempos de lanzamiento de una unidad van en singular', () => {
  const text = fs.readFileSync(path.join(__dirname, '..', 'catalog.js'), 'utf8');
  const bad = text.match(/"castingTimeEs":"1 (?:horas|minutos|días|rondas)"/g) || [];
  assert.equal(bad.length, 0, bad.join(', '));
});
