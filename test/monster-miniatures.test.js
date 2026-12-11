const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const { load } = require('./load');
const pack = require('../assets/minis-pixel/index.json');

const g = load([
  'miniature-mesh.js',
  'campaign-mini-models.js',
  'monster-mini-models.js',
  'monster-mini-aliases.js',
  'campaign-miniatures.js',
  'monster-miniatures-fiends.js',
  'monster-miniatures-dragons.js',
  'monster-miniatures-undead.js',
  'monster-miniatures-aberrations.js',
  'monster-miniatures-monstrosities.js',
  'monster-miniatures-celestials.js',
  'monster-miniatures-elementals.js',
  'monster-miniatures-humanoids.js',
  'monster-miniatures-families-1.js',
  'monster-miniatures-families-2.js',
  'monster-miniatures-families-3.js',
  'monster-miniatures-families-5.js',
  'monster-miniatures-families-4.js',
  'monster-miniatures-srd-1.js',
  'monster-miniatures-srd-2.js',
  'monster-miniatures-srd-3.js',
  'monster-miniatures-srd-4.js',
  'monster-miniatures-srd-5.js',
  'monster-miniatures-srd-6.js',
  'monster-miniatures-srd-11.js',
  'monster-miniatures-srd-10.js',
  'monster-miniatures-srd-7.js',
  'monster-miniatures-srd-9.js',
  'monster-miniatures-srd-8.js',
  'monster-miniatures-pirates-1.js',
  'monster-miniatures-pirates-2.js',
  'monster-miniatures-pirates-3.js',
  'monster-miniatures-srd-12.js',
  'monster-miniatures-mm-1.js',
  'monster-miniatures-mm-2.js',
  'monster-miniatures-mm-3.js',
  'monster-miniatures-mm-4.js',
  'monster-miniatures-mm-5.js',
  'monster-miniatures-mm-6.js',
  'monster-miniatures-mm-7.js',
  'creature-miniatures.js',
  'monsters-data.js',
  'official-monsters-data.js',
]);
const { CreatureMiniatures, MonsterMiniModels, MonsterSculptures } = g;
const angles = Array.from({ length: 8 }, (_, i) => i * 45);

test('cada criatura del bestiario 2014 tiene un modelo y el tamaño de su ficha en ambos idiomas', () => {
  const sizes = {
    Diminuto: 'tiny',
    Pequeño: 'small',
    Mediano: 'medium',
    Grande: 'large',
    Enorme: 'huge',
    Gargantuesco: 'gargantuan',
    'Pequeño / Mediano': 'medium',
  };
  const sharedNames = { 'Ki-rin': 'Enorme', Morkoth: 'Grande', 'Brain in a Jar': 'Pequeño' };
  for (const monster of [...g.MonsterData, ...g.OfficialMonsterData.monsters]) {
    for (const name of new Set([monster.name, monster.english])) {
      const message = monster.id + ' / ' + name;
      const id = CreatureMiniatures.identify(name);
      assert.ok(Object.hasOwn(CreatureMiniatures.options, id), message);
      const preferredSize = sharedNames[name];
      const base = CreatureMiniatures.selection(name);
      assert.equal(base.size, sizes[preferredSize ?? monster.size], message);
      const qualified = preferredSize ? name + ' (' + monster.size + ')' : name;
      const selection = CreatureMiniatures.selection(qualified + ' #3');
      assert.equal(selection?.id, id, message);
      assert.equal(selection.size, sizes[monster.size], message);
    }
  }
});

test('los alias generados usan modelos existentes y solo declaran tamaños distintos al del modelo', () => {
  for (const [name, { id, size }] of Object.entries(g.MonsterMiniAliases)) {
    assert.ok(Object.hasOwn(CreatureMiniatures.options, id), name);
    assert.equal(CreatureMiniatures.normalize(name), name);
    if (size) {
      assert.ok(Object.hasOwn(CreatureMiniatures.footprints, size), name);
      assert.notEqual(size, CreatureMiniatures.metadata(id).size, name);
    }
  }
});

test('el generador reproduce el archivo de alias', () => {
  const generated = execFileSync(process.execPath, [
    path.join(__dirname, '../tools/build-mini-aliases.js'),
    '--stdout',
  ]);
  assert.deepEqual(generated, fs.readFileSync(path.join(__dirname, '../monster-mini-aliases.js')));
});

test('la selección conserva el tamaño y la edad al reutilizar una escultura en el tablero', () => {
  const { resolve, metadata, selection, footprints } = CreatureMiniatures;
  const frost = selection('Frost Giant Everlasting One #3', null, null, 1);
  assert.equal(frost.id, 'giant-frost');
  assert.equal(footprints[frost.size], 3);
  const spider = selection('Giant Wolf Spider 2', 'spider', '', 2);
  assert.deepEqual({ ...resolve('Giant Wolf Spider 2') }, { id: 'spider', size: 'medium' });
  assert.equal(metadata('spider', resolve('Giant Wolf Spider 2')).size, 'medium');
  assert.equal(footprints[spider.size], 1);
  assert.equal(selection('Giant Wolf Spider 2', 'spider', 'normal').size, 'tiny');
  assert.equal(selection('Giant Wolf Spider 2', 'goblin').size, 'small');
  const shadow = selection('Young Red Shadow Dragon 2', null, null, 3);
  assert.deepEqual([shadow.id, shadow.age, shadow.size], ['dragon-red', 'young', 'large']);
});

function render(id, size, rotation, layer, form) {
  const canvas = {};
  const ctx = {
    canvas,
    miniBoard: true,
    miniPixel: 32,
    miniRotation: rotation,
    miniLayer: layer,
    createImageData: (w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }),
    putImageData: image => (canvas.pixels = image.data),
  };
  CreatureMiniatures.draw(ctx, id, g.MiniatureMesh.pixelsPerSquare * CreatureMiniatures.footprints[size], form);
  return canvas;
}

for (const [color, spanish] of [
  ['amethyst', 'de amatista'],
  ['sapphire', 'de zafiro'],
  ['emerald', 'de esmeralda'],
  ['topaz', 'de topacio'],
  ['crystal', 'de cristal'],
  ['moonstone', 'de piedra lunar'],
  ['deep', 'de las profundidades'],
  ['lunar', 'lunar'],
  ['solar', 'solar'],
]) {
  const id = 'dragon-' + color;
  const name = 'Dragón ' + spanish;
  for (const [age, size, englishName, spanishName] of [
    ['wyrmling', 'medium', color + ' Dragon Wyrmling', 'Cría de ' + name.toLowerCase()],
    ['young', 'large', 'Young ' + color + ' Dragon', name + ' joven'],
    ['adult', 'huge', 'Adult ' + color + ' Dragon', name + ' adulto'],
    ['ancient', 'gargantuan', 'Ancient ' + color + ' Dragon', name + ' anciano'],
  ]) {
    test(`${id}-${age} resuelve los nombres en ambos idiomas y tiene ocho giros`, () => {
      assert.ok(CreatureMiniatures.groups.Dragones.includes(id));
      assert.equal(CreatureMiniatures.options[id], name);
      for (const alias of [englishName, spanishName]) {
        assert.equal(CreatureMiniatures.identify(alias), id);
        assert.deepEqual({ ...CreatureMiniatures.resolve(alias + ' #2') }, { id, age });
        assert.deepEqual({ ...CreatureMiniatures.selection(alias) }, { id, name, size, faction: 'enemy', age });
      }
      const form = pack.find(row => row.id === id + '-' + age);
      assert.ok(form);
      assert.equal(form.age, age);
      assert.equal(form.size, size);
      assert.equal(form.pixelsPerSquare, 32);
      assert.equal(Object.keys(form.rotations).length, angles.length);
      for (const angle of angles) {
        const frame = form.rotations[String(angle).padStart(3, '0')];
        assert.ok(fs.existsSync(path.join(__dirname, '../assets/minis-pixel', frame.image)), frame.image);
        const { anchor, pixels, width } = render(id, size, angle, undefined, { age });
        assert.deepEqual({ ...anchor }, frame.anchor, frame.image);
        const aboveBase = (anchor.y - 16 * CreatureMiniatures.footprints[size]) * width * 4;
        assert.ok(
          pixels.some((alpha, i) => i < aboveBase && i % 4 === 3 && alpha === 255),
          frame.image,
        );
      }
    });
  }
}

for (const model of MonsterMiniModels) {
  const { id, label, group, size, aliases } = model;
  test(`${id} se registra por nombre, tamaño y grupo`, () => {
    assert.equal(typeof MonsterSculptures[id], 'function');
    assert.ok(Object.hasOwn(CreatureMiniatures.footprints, size));
    assert.ok(CreatureMiniatures.groups[group].includes(id));
    const metadata = CreatureMiniatures.metadata(id);
    assert.deepEqual({ ...metadata }, { id, name: label, size, faction: 'enemy' });
    for (const name of [label, ...aliases]) assert.equal(CreatureMiniatures.identify(name + ' #2'), id, name);
  });

  test(`${id} tiene figura y anclaje en los ocho giros`, () => {
    const record = pack.find(row => row.id === id);
    assert.ok(record);
    assert.equal(record.name, label);
    assert.equal(record.size, size);
    assert.equal(record.faction, 'enemy');
    assert.equal(record.pixelsPerSquare, 32);
    assert.equal(Object.keys(record.rotations).length, angles.length);
    for (const angle of angles) {
      const key = String(angle).padStart(3, '0');
      const frame = record.rotations[key];
      assert.ok(frame, key);
      assert.ok(fs.existsSync(path.join(__dirname, '../assets/minis-pixel', frame.image)), frame.image);
      const { anchor, width, height } = render(id, size, angle);
      assert.ok(anchor.x > 0 && anchor.x < width && anchor.y > 0 && anchor.y < height, key);
      assert.deepEqual({ ...anchor }, frame.anchor, key);
      const { pixels } = render(id, size, angle, 'figure');
      assert.ok(
        pixels.some((alpha, i) => i % 4 === 3 && alpha === 255),
        key,
      );
    }
  });
}

test('los cuatro infernales tienen nombres propios en castellano y aliases de encuentro', () => {
  for (const [id, label, ...aliases] of [
    ['merregon', 'Merregón', 'Merregon'],
    ['cambion', 'Cambion', 'Cambión'],
    ['spined-devil', 'Diablo de espinas', 'Spined Devil'],
    ['imp', 'Diablillo', 'Imp'],
  ]) {
    assert.equal(CreatureMiniatures.options[id], label);
    for (const name of [label, ...aliases]) assert.equal(CreatureMiniatures.identify(name), id, name);
  }
});

test('las tres formas del vampiro resuelven la mini existente en ambos idiomas', () => {
  for (const name of [
    'Vampire, Vampire Form',
    'Vampire, Bat Form',
    'Vampire, Mist Form',
    'Vampiro (forma de vampiro)',
    'Vampiro (forma de murciélago)',
    'Vampiro (forma de niebla)',
  ]) {
    assert.equal(CreatureMiniatures.identify(name + ' #2'), 'vampire', name);
  }
});

for (const [variant, size, label, english] of [
  ['form1', 'medium', 'Auril (primera forma)', 'Auril (First Form)'],
  ['form2', 'large', 'Auril (segunda forma)', 'Auril (Second Form)'],
  ['form3', 'small', 'Auril (tercera forma)', 'Auril (Third Form)'],
]) {
  test(`Auril ${variant} selecciona su escultura y huella en ambos idiomas`, () => {
    for (const name of [label, english]) {
      assert.deepEqual({ ...CreatureMiniatures.resolve(name + ' #2') }, { id: 'auril', variant });
      assert.deepEqual(
        { ...CreatureMiniatures.selection(name) },
        { id: 'auril', name: label, size, faction: 'enemy', variant },
      );
    }
    const record = pack.find(row => row.id === 'auril-' + variant);
    assert.equal(record.variant, variant);
    assert.equal(record.size, size);
    assert.equal(record.pixelsPerSquare, 32);
    assert.equal(Object.keys(record.rotations).length, angles.length);
    for (const angle of angles) {
      const frame = record.rotations[String(angle).padStart(3, '0')];
      assert.ok(fs.existsSync(path.join(__dirname, '../assets/minis-pixel', frame.image)), frame.image);
      const { anchor } = render('auril', size, angle, undefined, { variant });
      assert.deepEqual({ ...anchor }, frame.anchor, frame.image);
      const { pixels } = render('auril', size, angle, 'figure', { variant });
      assert.ok(
        pixels.some((alpha, i) => i % 4 === 3 && alpha === 255),
        frame.image,
      );
    }
  });
}

test('«Diablo espinoso» resuelve a barbed-devil sin pisar spined-devil ni bearded-devil', () => {
  for (const [name, expectedId, expectedSize] of [
    ['Diablo espinoso', 'barbed-devil', 'medium'],
    ['Barbed Devil', 'barbed-devil', 'medium'],
    ['Spined Devil', 'spined-devil', 'small'],
    ['Diablo de espinas', 'spined-devil', 'small'],
    ['Diablo barbado', 'bearded-devil', 'medium'],
    ['Bearded Devil', 'bearded-devil', 'medium'],
  ]) {
    const resolved = CreatureMiniatures.resolve(name);
    const selected = CreatureMiniatures.selection(name);
    assert.equal(resolved.id, expectedId, name);
    assert.equal(selected.id, expectedId, name);
    assert.equal(selected.size, expectedSize, name);
  }
  const barbed = g.MonsterData.find(m => m.id === 'barbed-devil');
  const bearded = g.MonsterData.find(m => m.id === 'bearded-devil');
  assert.ok(barbed && bearded);
  for (const label of [barbed.name, barbed.english]) {
    const sel = CreatureMiniatures.selection(label);
    assert.equal(sel.id, 'barbed-devil', label);
    assert.equal(sel.size, 'medium', label);
  }
  for (const label of [bearded.name, bearded.english]) {
    const sel = CreatureMiniatures.selection(label);
    assert.equal(sel.id, 'bearded-devil', label);
    assert.equal(sel.size, 'medium', label);
  }
});

test('orthon y baliza atrapalmas resuelven en ambos idiomas, por id de bestiario y con su tamaño', () => {
  for (const [name, expectedId, expectedSize] of [
    ['Orthon', 'orthon', 'large'],
    ['orthon', 'orthon', 'large'],
    ['urthon', 'orthon', 'large'],
    ['ortón', 'orthon', 'large'],
    ['Baliza atrapalmas', 'soul-beacon', 'medium'],
    ['soul-snare beacon', 'soul-beacon', 'medium'],
    ['soul beacon', 'soul-beacon', 'medium'],
  ]) {
    const resolved = CreatureMiniatures.resolve(name);
    const selected = CreatureMiniatures.selection(name);
    assert.equal(resolved.id, expectedId, name);
    assert.equal(selected.id, expectedId, name);
    assert.equal(selected.size, expectedSize, name);
  }
  const orthon = g.OfficialMonsterData.monsters.find(m => m.id === 'book-5abc59bf448b79b2-urthon');
  assert.ok(orthon);
  for (const label of [orthon.name, orthon.english]) {
    const sel = CreatureMiniatures.selection(label);
    assert.equal(sel.id, 'orthon', label);
    assert.equal(sel.size, 'large', label);
  }
});

test('súcubo, íncubo, pesadilla y perro infernal resuelven en ambos idiomas y sus fichas del bestiario usan los nuevos modelos', () => {
  for (const name of [
    'succubus',
    'súcubo',
    'succubus/incubus',
    'succubus / incubus',
    'súcubo/íncubo',
    'Súcubo/Íncubo',
    'Súcubo / íncubo',
  ]) {
    assert.deepEqual({ ...CreatureMiniatures.resolve(name) }, { id: 'succubus' }, name);
    assert.deepEqual(
      { ...CreatureMiniatures.selection(name) },
      { id: 'succubus', name: 'Súcubo', size: 'medium', faction: 'enemy' },
      name,
    );
  }
  for (const name of ['incubus', 'íncubo', 'Incubus #2', 'Íncubo #2']) {
    assert.deepEqual({ ...CreatureMiniatures.resolve(name) }, { id: 'succubus', variant: 'incubus' }, name);
    assert.deepEqual(
      { ...CreatureMiniatures.selection(name) },
      { id: 'succubus', name: 'Íncubo', size: 'medium', faction: 'enemy', variant: 'incubus' },
      name,
    );
  }
  assert.deepEqual(
    [...CreatureMiniatures.forms('succubus')].map(f => ({ ...f })),
    [{ variant: 'incubus', label: 'Íncubo', size: 'medium' }],
  );

  const incubusRecord = pack.find(row => row.id === 'succubus-incubus');
  assert.ok(incubusRecord);
  assert.equal(incubusRecord.variant, 'incubus');
  assert.equal(incubusRecord.size, 'medium');
  assert.equal(incubusRecord.pixelsPerSquare, 32);
  assert.equal(Object.keys(incubusRecord.rotations).length, angles.length);
  for (const angle of angles) {
    const frame = incubusRecord.rotations[String(angle).padStart(3, '0')];
    assert.ok(fs.existsSync(path.join(__dirname, '../assets/minis-pixel', frame.image)), frame.image);
    const { anchor, pixels } = render('succubus', 'medium', angle, undefined, { variant: 'incubus' });
    assert.deepEqual({ ...anchor }, frame.anchor, frame.image);
    const figIncubus = render('succubus', 'medium', angle, 'figure', { variant: 'incubus' });
    const figSuccubus = render('succubus', 'medium', angle, 'figure');
    assert.ok(
      figIncubus.pixels.some((alpha, i) => i % 4 === 3 && alpha === 255),
      frame.image,
    );
    assert.notDeepEqual(figIncubus.pixels, figSuccubus.pixels, `incubus distinto de succubus en ${angle}°`);
    assert.ok(
      pixels.some((alpha, i) => i % 4 === 3 && alpha === 255),
      frame.image,
    );
  }

  for (const [name, expectedId, expectedSize] of [
    ['Nightmare', 'nightmare', 'large'],
    ['Pesadilla', 'nightmare', 'large'],
    ['Nightmare Beast', 'nightmare-beast', 'gargantuan'],
    ['Hell Hound', 'hell-hound', 'medium'],
    ['Perro infernal', 'hell-hound', 'medium'],
  ]) {
    const resolved = CreatureMiniatures.resolve(name);
    const selected = CreatureMiniatures.selection(name);
    assert.equal(resolved.id, expectedId, name);
    assert.equal(selected.id, expectedId, name);
    assert.equal(selected.size, expectedSize, name);
  }

  for (const [monsterId, expectedModel, expectedSize] of [
    ['succubus-incubus', 'succubus', 'medium'],
    ['nightmare', 'nightmare', 'large'],
    ['hell-hound', 'hell-hound', 'medium'],
  ]) {
    const monster = g.MonsterData.find(m => m.id === monsterId);
    assert.ok(monster, monsterId);
    for (const label of [monster.name, monster.english]) {
      const sel = CreatureMiniatures.selection(label);
      assert.equal(sel.id, expectedModel, `${monsterId} (${label})`);
      assert.equal(sel.size, expectedSize, `${monsterId} (${label})`);
    }
  }
});

test('la última migración de miniaturas incluye todos los modelos del catálogo y la variante incubus', () => {
  const migrations = path.join(__dirname, '../supabase/migrations');
  const latest = fs
    .readdirSync(migrations)
    .filter(file => file.endsWith('.sql'))
    .sort()
    .reverse()
    .find(file => fs.readFileSync(path.join(migrations, file), 'utf8').includes('map_tokens_creature_model_allowed'));
  // Each batch of new minis adds a migration that widens the list; it always applies after the one before it.
  assert.ok(latest >= '040_srd_miniatures.sql', latest);
  const ordered = fs
    .readdirSync(migrations)
    .filter(file => file.endsWith('.sql'))
    .sort();
  const previous = ordered[ordered.indexOf(latest) - 1];
  const sql = fs.readFileSync(path.join(migrations, latest), 'utf8');
  assert.ok(sql.startsWith(`-- Aplicar después de ${previous}.`), latest);
  assert.ok(sql.includes('begin;') && sql.includes("notify pgrst, 'reload schema';") && sql.includes('commit;'));
  const modelList = sql.split('and creature_model in (')[1].split(')')[0];
  assert.deepEqual(
    [...modelList.matchAll(/'([^']+)'/g)].map(m => m[1]).sort(),
    Object.keys(CreatureMiniatures.options).sort(),
  );
  const sql035 = fs.readFileSync(path.join(migrations, '035_fiend_miniatures.sql'), 'utf8');
  const formList = sql035.split('and model_form in (')[1].split(')')[0];
  assert.ok([...formList.matchAll(/'([^']*)'/g)].some(m => m[1] === 'incubus'));
});
