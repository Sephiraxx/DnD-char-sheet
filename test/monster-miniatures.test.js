const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { load } = require('./load');
const pack = require('../assets/minis-pixel/index.json');

const g = load([
  'miniature-mesh.js',
  'campaign-mini-models.js',
  'monster-mini-models.js',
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
  'creature-miniatures.js',
]);
const { CreatureMiniatures, MonsterMiniModels, MonsterSculptures } = g;
const angles = Array.from({ length: 8 }, (_, i) => i * 45);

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
    ['spined-devil', 'Diablo espinoso', 'Spined Devil'],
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
