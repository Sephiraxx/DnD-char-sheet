const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { load, LOGIC } = require('./load');

test('campaign-archive acepta prop:<id> del catálogo solo en objetos y rechaza desconocidos o en criaturas', () => {
  const g = load([
    'campaign-mini-models.js',
    'monster-mini-models.js',
    'monster-mini-aliases.js',
    'creature-miniatures.js',
    'miniature-ancestries.js',
    'miniature-mesh.js',
    'miniature-wardrobe.js',
    'miniatures.js',
    'board-props.js',
    'campaign-archive.js',
  ]);
  const base = {
    format: 'dnd-campaign-archive',
    version: 1,
    name: 'Mesa',
    settings: {},
    maps: [{ id: 'm1', name: 'Mapa', grid: {}, terrain: {}, fog: {}, sort: 0 }],
    active: 'm1',
    homebrew: [],
    prepared: [],
  };
  const tok = (kind, creature_model) => ({
    map_id: 'm1',
    kind,
    name: 'Edicto',
    label: 'E',
    color: '#9e9e9e',
    x: 1,
    y: 1,
    size: 1,
    hidden: false,
    elev: 0,
    ...(kind === 'monster' ? { stage: 'placed' } : {}),
    creature_model,
  });

  assert.ok(g.CampaignArchive.validate({ ...base, tokens: [tok('object', 'prop:infernal-writ')] }));
  assert.ok(g.CampaignArchive.validate({ ...base, tokens: [tok('object', 'prop:green-flames')] }));
  assert.ok(g.CampaignArchive.validate({ ...base, tokens: [tok('object', null)] }));
  assert.throws(() => g.CampaignArchive.validate({ ...base, tokens: [tok('object', 'prop:inexistente')] }));
  assert.throws(() => g.CampaignArchive.validate({ ...base, tokens: [tok('object', 'prop:')] }));
  assert.throws(() => g.CampaignArchive.validate({ ...base, tokens: [tok('object', 'prop:toString')] }));
  assert.throws(() => g.CampaignArchive.validate({ ...base, tokens: [tok('monster', 'prop:infernal-writ')] }));
  assert.throws(() => g.CampaignArchive.validate({ ...base, tokens: [tok('npc', 'prop:infernal-writ')] }));
});

test('la migración 036 y la última permiten prop:% solo en objetos y conservan todos los modelos y razas', () => {
  const g = load();
  const migrations = path.join(__dirname, '../supabase/migrations');
  const sql036 = fs.readFileSync(path.join(migrations, '036_object_props.sql'), 'utf8');
  assert.ok(sql036.startsWith('-- Aplicar después de 035_fiend_miniatures.sql.'));
  assert.ok(
    sql036.includes('begin;') && sql036.includes("notify pgrst, 'reload schema';") && sql036.includes('commit;'),
  );
  const latestFile = fs
    .readdirSync(migrations)
    .filter(file => file.endsWith('.sql'))
    .sort()
    .reverse()
    .find(file =>
      fs.readFileSync(path.join(migrations, file), 'utf8').includes('add constraint map_tokens_creature_model_allowed'),
    );
  assert.ok(latestFile >= '040_srd_miniatures.sql', latestFile);
  const latest = fs.readFileSync(path.join(migrations, latestFile), 'utf8');

  const list = latest.split('and creature_model in (')[1].split(')')[0];
  assert.deepEqual(
    [...list.matchAll(/'([^']+)'/g)].map(m => m[1]).sort(),
    Object.keys(g.CreatureMiniatures.options).sort(),
  );
  assert.ok(sql036.includes("kind in ('npc','monster') and creature_model ~"));
  assert.ok(sql036.includes("creature_model <> 'race-other'"));
  assert.ok(sql036.includes("or (kind = 'object' and creature_model like 'prop:%')"));
  assert.equal(/kind in \('npc','monster'\)[^\n]*prop:%/.test(sql036), false);
  assert.ok(latest.includes("kind in ('npc','monster') and creature_model ~"));
  assert.ok(latest.includes("creature_model <> 'race-other'"));
  assert.ok(latest.includes("or (kind = 'object' and creature_model like 'prop:%')"));
  assert.equal(/kind in \('npc','monster'\)[^\n]*prop:%/.test(latest), false);
});

test('BoardCore reconoce modelos prop:* y errores de la migración 036', () => {
  const g = load([...LOGIC, 'board-core.js']);
  const BC = g.BoardCore;
  assert.equal(BC.isPropModel('prop:infernal-writ'), true);
  assert.equal(BC.isPropModel('race-orc'), false);
  assert.equal(BC.isPropModel(null), false);
  assert.equal(BC.propModelId('prop:infernal-writ'), 'infernal-writ');
  assert.equal(BC.propModelId('prop:'), null);
  assert.equal(BC.propModelId('wolf'), null);
  assert.match(BC.PROP_MIGRATION_MSG, /036_object_props\.sql/);
  assert.ok(
    BC.isRaceModelCheckError(
      Error('new row for relation "map_tokens" violates check constraint "map_tokens_creature_model_allowed"'),
    ),
  );
});

test('037: el disparador de las fichas conserva la apariencia prop:<id> de los objetos', () => {
  const migrations = path.join(__dirname, '../supabase/migrations');
  const sql = fs.readFileSync(path.join(migrations, '037_object_prop_trigger.sql'), 'utf8');
  const old = fs.readFileSync(path.join(migrations, '027_board_miniatures.sql'), 'utf8');
  assert.match(sql, /create or replace function public\.set_board_hp_fraction\(\)/);
  // Igual que 027 salvo la excepción de los objetos con mueble.
  assert.match(sql, /new\.kind <> 'object' or new\.creature_model is null or new\.creature_model not like 'prop:%'/);
  for (const line of ["if new.kind <> 'monster' then new.show_hp := false; end if;", 'new.hp_fraction := null;'])
    assert.ok(sql.includes(line) && old.includes(line), line);
  assert.match(sql, /new\.model_form := null;/);
});
