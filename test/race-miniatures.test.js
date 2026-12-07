const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { load, LOGIC } = require('./load');

test('raceKey y raceFigure resuelven toda raza del catálogo y coinciden con initial()', () => {
  const g = load();
  const M = g.Miniatures;
  for (const r of g.CampaignData.races) {
    const key = M.raceKey({ raceId: r.id, race: r.name });
    const byIdOnly = M.raceKey({ raceId: r.id });
    assert.ok(key, r.id);
    assert.equal(key, byIdOnly, r.id);
    assert.notEqual(key, 'other', r.id);
    assert.ok(Object.hasOwn(M.parts.race, key), r.id);
    assert.deepEqual(M.raceFigure(key), M.initial({ raceId: r.id }), r.id);
  }
  assert.equal(M.raceKey({ race: 'Raza casera' }), null);
  assert.equal(M.raceKey({ raceId: 'other' }), null);
  assert.equal(M.raceKey({}), null);
  assert.equal(M.raceFigure('other'), null);
  assert.equal(M.raceFigure('unknown'), null);
  assert.equal(M.raceFigure(null), null);
});

test('blockTokenAppearance devuelve race-* solo para fichas de encuentro, con Miniatures, y null sin él', () => {
  const g = load([...LOGIC, 'board-core.js']);
  const BC = g.BoardCore;
  const race = { raceModel: true };
  // Sin raceModel la figura viaja en el stage (fig1:…), no en creature_model.
  assert.deepEqual(
    { ...BC.blockTokenAppearance({ size: 'Mediano', race: 'orc-VGM', mini: { race: true } }) },
    { size: 1, creature_model: null, model_form: null },
  );
  assert.deepEqual(
    { ...BC.blockTokenAppearance({ size: 'Mediano', race: 'orc-VGM', mini: { race: true } }, race) },
    {
      size: 1,
      creature_model: 'race-orc',
      model_form: null,
    },
  );
  assert.deepEqual(
    { ...BC.blockTokenAppearance({ size: 'Grande', race: 'half-orc-PHB', mini: { race: true } }, race) },
    {
      size: 2,
      creature_model: 'race-halfOrc',
      model_form: null,
    },
  );
  assert.deepEqual(
    { ...BC.blockTokenAppearance({ size: 'Mediano', race: 'thri-kreen-AAG', mini: { race: true } }, race) },
    {
      size: 1,
      creature_model: 'race-thri-kreen',
      model_form: null,
    },
  );
  assert.deepEqual(
    { ...BC.blockTokenAppearance({ size: 'Grande', mini: { model: 'dragon-red', form: 'adult' } }) },
    {
      size: 2,
      creature_model: 'dragon-red',
      model_form: 'adult',
    },
  );
  assert.deepEqual(
    { ...BC.blockTokenAppearance({ size: 'Mediano' }) },
    {
      size: 1,
      creature_model: null,
      model_form: null,
    },
  );
  assert.deepEqual(
    { ...BC.blockTokenAppearance({ size: 'Mediano', race: '', mini: { race: true } }, race) },
    {
      size: 1,
      creature_model: null,
      model_form: null,
    },
  );

  const standalone = require('../board-core');
  assert.deepEqual(standalone.blockTokenAppearance({ size: 'Mediano', race: 'orc-VGM', mini: { race: true } }, race), {
    size: 1,
    creature_model: null,
    model_form: null,
  });
  assert.deepEqual(standalone.blockTokenAppearance({ size: 'Grande', mini: { model: 'dragon-red', form: 'adult' } }), {
    size: 2,
    creature_model: 'dragon-red',
    model_form: 'adult',
  });
});

test('la migración 034 admite todas las claves de raza excepto other junto al catálogo', () => {
  const g = load();
  const migrations = path.join(__dirname, '../supabase/migrations');
  const sql034 = fs.readFileSync(path.join(migrations, '034_race_miniatures.sql'), 'utf8');
  assert.ok(sql034.startsWith('-- Aplicar después de 033_player_attacks.sql.'));
  assert.ok(
    sql034.includes('begin;') && sql034.includes("notify pgrst, 'reload schema';") && sql034.includes('commit;'),
  );
  const sql = fs
    .readdirSync(migrations)
    .filter(file => file.endsWith('.sql'))
    .sort()
    .reverse()
    .map(file => fs.readFileSync(path.join(migrations, file), 'utf8'))
    .find(text => text.includes('add constraint map_tokens_creature_model_allowed'));
  assert.ok(sql, 'última migración con map_tokens_creature_model_allowed');
  const list = sql.split('and creature_model in (')[1].split(')')[0];
  assert.deepEqual(
    [...list.matchAll(/'([^']+)'/g)].map(m => m[1]).sort(),
    Object.keys(g.CreatureMiniatures.options).sort(),
  );
  for (const text of [sql034, sql]) {
    const match = /creature_model ~ '([^']+)'/.exec(text);
    assert.ok(match, 'regex para race-*');
    const regex = new RegExp(match[1]);
    assert.ok(text.includes("creature_model <> 'race-other'"));
    assert.ok(text.includes("kind in ('npc','monster') and creature_model ~"));
    for (const key of Object.keys(g.Miniatures.parts.race)) {
      if (key === 'other') continue;
      assert.ok(regex.test('race-' + key), key);
    }
    for (const invalid of ['race-', 'race-123', 'race-orc!', 'orc']) assert.equal(regex.test(invalid), false, invalid);
  }
});

test('campaign-archive valida tokens race-* válidos en npc y monster y rechaza race-other u object', () => {
  const g = load([
    'campaign-mini-models.js',
    'monster-mini-models.js',
    'monster-mini-aliases.js',
    'creature-miniatures.js',
    'miniature-ancestries.js',
    'miniature-mesh.js',
    'miniature-wardrobe.js',
    'miniatures.js',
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
    name: 'Orco',
    label: 'O',
    color: '#888888',
    x: 1,
    y: 1,
    size: 1,
    hidden: false,
    elev: 0,
    ...(kind === 'monster' ? { stage: 'placed' } : {}),
    creature_model,
  });
  assert.ok(g.CampaignArchive.validate({ ...base, tokens: [tok('monster', 'race-orc')] }));
  assert.ok(g.CampaignArchive.validate({ ...base, tokens: [tok('npc', 'race-thri-kreen')] }));
  assert.throws(() => g.CampaignArchive.validate({ ...base, tokens: [tok('monster', 'race-other')] }));
  assert.throws(() => g.CampaignArchive.validate({ ...base, tokens: [tok('object', 'race-orc')] }));
});

test('sin 034 el aviso de la migración sale una sola vez y reconoce el error de la restricción', () => {
  const BC = require('../board-core');
  const shown = [];
  assert.equal(
    BC.warnRaceMigration(msg => shown.push(msg)),
    true,
  );
  assert.equal(
    BC.warnRaceMigration(msg => shown.push(msg)),
    false,
  );
  assert.deepEqual(shown, [BC.RACE_MIGRATION_MSG]);
  assert.ok(
    BC.isRaceModelCheckError(
      Error('new row for relation "map_tokens" violates check constraint "map_tokens_creature_model_allowed"'),
    ),
  );
  assert.equal(BC.isRaceModelCheckError(Error('No hay casillas libres en este mapa.')), false);
  assert.ok(BC.isRaceModel('race-orc') && !BC.isRaceModel('orc') && !BC.isRaceModel(null));
});
