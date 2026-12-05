const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { load, fixture, LOGIC } = require('./load');

const ROOT = path.join(__dirname, '..');
const read = file => fs.readFileSync(path.join(ROOT, file), 'utf8');
const SAMPLE_PHOTO =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=';

function makeCanvas(width = 128, height = 128) {
  const canvas = { width, height, draws: [] };
  const ctx = {
    canvas,
    imageSmoothingEnabled: true,
    createImageData: (w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }),
    putImageData: image => (canvas.pixels = image.data),
    getImageData: () => ({ data: canvas.pixels || new Uint8ClampedArray(canvas.width * canvas.height * 4) }),
    save() {
      this.smoothing = this.imageSmoothingEnabled;
    },
    restore() {
      this.imageSmoothingEnabled = this.smoothing;
    },
    translate() {},
    scale() {},
    rotate() {},
    fillRect() {},
    clearRect() {},
    beginPath() {},
    ellipse() {},
    arc() {},
    moveTo() {},
    lineTo() {},
    stroke() {},
    setLineDash() {},
    fillText() {},
    strokeText() {},
    createRadialGradient: () => ({ addColorStop() {} }),
    drawImage(image, ...args) {
      canvas.draws.push({ image, args });
    },
  };
  canvas.getContext = () => ctx;
  canvas.toDataURL = () => 'data:image/png;base64,MINI_RENDERED_' + canvas.draws.length;
  return canvas;
}

function setup({ withCanvas = true } = {}) {
  const g = load([...LOGIC, 'party-view.js', 'portrait.js']);
  if (withCanvas) {
    g.document = {
      createElement: () => makeCanvas(),
    };
  }
  return g;
}

test('Rules.validate acepta portraitMode omitido, photo y mini y rechaza otros valores', () => {
  const g = setup();
  const base = fixture('wizard-3.json');

  const withoutMode = g.Rules.validate(structuredClone(base));
  assert.equal(withoutMode.portraitMode, undefined);

  const photoMode = g.Rules.validate({ ...structuredClone(base), portraitMode: 'photo' });
  assert.equal(photoMode.portraitMode, 'photo');

  const miniMode = g.Rules.validate({ ...structuredClone(base), portraitMode: 'mini' });
  assert.equal(miniMode.portraitMode, 'mini');

  for (const bad of [null, '', 'avatar', 'PHOTO', 123, true, {}]) {
    assert.throws(() => g.Rules.validate({ ...structuredClone(base), portraitMode: bad }), /Modo de retrato inválido/);
  }

  // Exportación, importación y almacenamiento local conservan portraitMode y portrait.
  const withBoth = {
    ...structuredClone(base),
    portrait: { data: SAMPLE_PHOTO, position: 35 },
    portraitMode: 'mini',
  };
  const roundTripped = g.Rules.validate(JSON.parse(JSON.stringify(withBoth)));
  assert.equal(roundTripped.portraitMode, 'mini');
  assert.equal(roundTripped.portrait.data, SAMPLE_PHOTO);

  g.localStorage.clear();
  const id = g.CharacterStorage.add(withBoth);
  const stored = JSON.parse(g.localStorage.getItem('dnd-character-' + id));
  assert.equal(stored.portraitMode, 'mini');
  assert.equal(stored.portrait.data, SAMPLE_PHOTO);
});

test('PartyView.summarize y boardSummary sueltan la foto en modo mini y conservan compatibilidad previa', () => {
  const g = setup();
  const base = g.Rules.validate(fixture('wizard-3.json'));

  // Ficha vieja sin portraitMode y sin foto ni mini: comportamiento idéntico al anterior.
  const plain = g.PartyView.summarize(base);
  assert.equal(plain.portrait, '');
  assert.equal(plain.miniature, null);

  // Ficha vieja sin portraitMode pero con foto: conserva la foto y no muestra mini-face.
  const withPhoto = { ...base, portrait: { data: SAMPLE_PHOTO, position: 50 } };
  const legacyPhoto = g.PartyView.summarize(withPhoto);
  assert.equal(legacyPhoto.portrait, SAMPLE_PHOTO);
  assert.equal(legacyPhoto.miniature, null);
  assert.match(g.PartyView.card(legacyPhoto), new RegExp(SAMPLE_PHOTO.replace(/[+]/g, '\\+')));
  assert.doesNotMatch(g.PartyView.card(legacyPhoto), /class="mini-face"/);

  // En modo 'photo': conserva la foto.
  const explicitPhoto = g.PartyView.summarize({ ...withPhoto, portraitMode: 'photo' });
  assert.equal(explicitPhoto.portrait, SAMPLE_PHOTO);

  // En modo 'mini': quita portrait del resumen público y asegura miniature para avatar y tablero.
  const miniSummary = g.PartyView.summarize({ ...withPhoto, portraitMode: 'mini' });
  assert.equal(miniSummary.portrait, '');
  assert.ok(miniSummary.miniature);
  assert.equal(miniSummary.miniature.gear, 'staff');
  const rowMini = g.PartyView.rowSummary({ name: base.name, summary: miniSummary });
  assert.equal(rowMini.portrait, '');
  assert.ok(rowMini.miniature);
  assert.match(g.PartyView.card(rowMini), /class="mini-face"/);

  const boardMini = g.PartyView.boardSummary({ data: { ...withPhoto, portraitMode: 'mini' } });
  assert.equal(boardMini.portrait, '');
  assert.ok(boardMini.miniature);

  // En el tablero, los PNJ aliados y enemigos con foto y sin mini personalizada reciben su mini inicial.
  const allyWithPhoto = g.PartyView.boardSummary({
    name: 'Tizne',
    data: { ...withPhoto, friendlyNpc: true, portraitMode: 'photo' },
  });
  assert.ok(allyWithPhoto.miniature);
  assert.equal(allyWithPhoto.miniature.gear, 'staff');
  const enemyWithPhoto = g.PartyView.boardSummary({
    name: 'Bandido',
    data: { ...withPhoto, enemyNpc: true },
  });
  assert.ok(enemyWithPhoto.miniature);
  assert.equal(enemyWithPhoto.miniature.gear, 'staff');

  // Con mini personalizada, se respeta esa mini y se oculta la foto.
  const customMini = g.Miniatures.initial({ ...base, classId: 'fighter' });
  customMini.gear = 'sword';
  const customSummary = g.PartyView.summarize({ ...withPhoto, miniature: customMini, portraitMode: 'mini' });
  assert.equal(customSummary.portrait, '');
  assert.equal(customSummary.miniature.gear, 'sword');

  // Al volver a 'photo', la foto reaparece porque nunca se borró.
  const restored = g.PartyView.summarize({ ...withPhoto, portraitMode: 'photo' });
  assert.equal(restored.portrait, SAMPLE_PHOTO);
});

test('Portrait.thumb, savedThumb, card y setMode respetan portraitMode y conservan la foto', () => {
  const g = setup();
  const base = g.Rules.validate(fixture('wizard-3.json'));
  const withPhoto = { ...base, portrait: { data: SAMPLE_PHOTO, position: 42 } };

  // Sin portraitMode y con foto -> muestra foto.
  assert.equal(g.Portrait.mode(withPhoto), 'photo');
  assert.equal(g.Portrait.source(withPhoto), SAMPLE_PHOTO);
  assert.match(g.Portrait.thumb(withPhoto), /src="data:image\/png;base64,/);
  assert.doesNotMatch(g.Portrait.thumb(withPhoto), /mini-face/);

  g.localStorage.clear();
  const id = g.CharacterStorage.add({ ...withPhoto, portraitMode: 'mini' });
  const key = 'dnd-character-' + id;

  // En modo 'mini' -> thumb y savedThumb muestran la mini pixel pero photoSource conserva la foto.
  const miniSheet = { ...withPhoto, portraitMode: 'mini' };
  assert.equal(g.Portrait.mode(miniSheet), 'mini');
  assert.equal(g.Portrait.source(miniSheet), '');
  assert.equal(g.Portrait.photoSource(miniSheet), SAMPLE_PHOTO);
  assert.equal(g.Portrait.position(miniSheet), 42);
  assert.equal(g.Portrait.position(base), 12);
  const miniThumb = g.Portrait.thumb(miniSheet);
  assert.match(miniThumb, /mini-face portrait-mini/);
  assert.match(miniThumb, /MINI_RENDERED_/);
  assert.match(g.Portrait.savedThumb(key, base.name), /mini-face portrait-mini/);

  const photoId = g.CharacterStorage.add({ ...withPhoto, portraitMode: 'photo' });
  const savedPhoto = g.Portrait.savedThumb('dnd-character-' + photoId, base.name);
  assert.match(savedPhoto, new RegExp(SAMPLE_PHOTO.replace(/[+]/g, '\\+')));
  assert.match(savedPhoto, /object-position:50% 42%/);
  assert.doesNotMatch(savedPhoto, /mini-face/);

  // Sin foto y modo 'photo' -> muestra "Agregar foto" y mientras tanto el mini pixel.
  const photoNoFile = { ...base, portraitMode: 'photo' };
  assert.equal(g.Portrait.mode(photoNoFile), 'photo');
  assert.match(g.Portrait.thumb(photoNoFile), /mini-face portrait-mini/);
  const cardNoFile = g.Portrait.card(photoNoFile);
  assert.match(cardNoFile, /data-mode="photo" aria-pressed="true"/);
  assert.match(cardNoFile, /data-mode="mini" aria-pressed="false"/);
  assert.match(cardNoFile, />Agregar foto</);

  // Sin foto y sin portraitMode -> modo por defecto 'mini' y botón "Agregar foto".
  const defaultNoFile = g.Portrait.card(base);
  assert.equal(g.Portrait.mode(base), 'mini');
  assert.match(defaultNoFile, /data-mode="photo" aria-pressed="false"/);
  assert.match(defaultNoFile, /data-mode="mini" aria-pressed="true"/);
  assert.match(defaultNoFile, />Agregar foto</);

  // Sin document (fallback): si no hay foto devuelve la inicial.
  const noDoc = setup({ withCanvas: false });
  assert.match(noDoc.Portrait.thumb({ ...withPhoto, portraitMode: 'mini' }), /portrait-placeholder/);

  // setMode guarda a través de commit sin borrar la foto.
  const commits = [];
  g.state = structuredClone(withPhoto);
  g.commit = (label, fn) => {
    commits.push(label);
    fn(g.state);
    g.Rules.validate(g.state);
  };
  g.Portrait.setMode('mini');
  assert.equal(g.state.portraitMode, 'mini');
  assert.equal(g.state.portrait.data, SAMPLE_PHOTO);
  assert.equal(commits.at(-1), 'Retrato cambiado a mini pixel');

  // Repetir el mismo modo no vuelve a grabar.
  g.Portrait.setMode('mini');
  assert.equal(commits.length, 1);

  g.Portrait.setMode('photo');
  assert.equal(g.state.portraitMode, 'photo');
  assert.equal(g.state.portrait.data, SAMPLE_PHOTO);
  assert.equal(commits.at(-1), 'Retrato cambiado a foto');
});

test('El tablero dibuja siempre la mini pixel y nunca la foto, en ambos modos', () => {
  const g = load([...LOGIC, 'party-view.js', 'board-core.js', 'board-spells.js', 'sigils.js']);
  const loadedImages = [];
  const mainCanvas = makeCanvas(640, 480);
  Object.assign(g, {
    URLSearchParams,
    FormData,
    performance: { now: () => 1000 },
    matchMedia: () => ({ matches: false, addEventListener() {} }),
    addEventListener() {},
    document: {
      body: { classList: { contains: () => false } },
      addEventListener() {},
      querySelector: () => ({}),
      createElement: () => makeCanvas(),
    },
    Image: class FakeImage {
      set src(v) {
        this._src = v;
        loadedImages.push(v);
      }
      get src() {
        return this._src;
      }
    },
    BoardSceneFX: { colors: { magic: '#fff' }, typeKey: () => 'magic' },
    BoardProps: { norm: () => [] },
    esc: String,
    UIDialog: { creatureForms: () => '' },
  });
  g.location = { search: '', hash: '' };
  g.window = g;
  vm.runInContext(read('board-spell-fx.js'), g);
  vm.runInContext(
    read('board.js').replace(
      'window.Board = {',
      `window.Board = {
        test: { info, creatureFor, presentToken, drawToken, setCtx(c) { ctx = c; canvas = c.canvas; } },`,
    ),
    g,
  );
  const board = g.Board;
  const s = board._state();
  board.test.setCtx(mainCanvas.getContext('2d'));

  const base = g.Rules.validate(fixture('wizard-3.json'));
  const expectedKey = g.Miniatures.appearanceKey(g.Miniatures.initial(base));
  const withPhoto = { ...base, portrait: { data: SAMPLE_PHOTO, position: 38 } };
  const photoModeSheet = { ...withPhoto, portraitMode: 'photo' };
  const miniModeSheet = { ...withPhoto, portraitMode: 'mini' };
  const allyPhotoSheet = { ...withPhoto, friendlyNpc: true, portraitMode: 'photo' };
  const enemyPhotoSheet = { ...withPhoto, enemyNpc: true, portraitMode: 'photo' };

  Object.assign(s, {
    id: 'mesa-retrato',
    mapId: 'mapa',
    board: { map_id: 'mapa' },
    isDM: true,
    grid: g.BoardCore.normGrid({ cols: 12, rows: 8 }),
    party: {
      campaign: { id: 'mesa-retrato', dm_id: 'dm' },
      characters: [
        { id: 'pc-photo', name: base.name, updated_at: '1', data: photoModeSheet },
        { id: 'pc-legacy', name: base.name, updated_at: '2', data: withPhoto },
        { id: 'pc-mini', name: base.name, updated_at: '3', data: miniModeSheet },
        {
          id: 'pc-public',
          name: base.name,
          updated_at: '4',
          summary: g.PartyView.summarize(photoModeSheet),
        },
        { id: 'ally-photo', name: 'Aliado', updated_at: '5', data: allyPhotoSheet },
      ],
      enemyNpcs: [{ id: 'enemy-photo', name: 'Enemigo', updated_at: '6', data: enemyPhotoSheet }],
      combatants: [],
      secrets: [],
      encounter: null,
    },
    tokens: [
      { id: 't-photo', map_id: 'mapa', kind: 'pc', character_id: 'pc-photo', name: base.name, x: 1, y: 1, size: 1 },
      { id: 't-legacy', map_id: 'mapa', kind: 'pc', character_id: 'pc-legacy', name: base.name, x: 2, y: 1, size: 1 },
      { id: 't-mini', map_id: 'mapa', kind: 'pc', character_id: 'pc-mini', name: base.name, x: 3, y: 1, size: 1 },
      { id: 't-public', map_id: 'mapa', kind: 'pc', character_id: 'pc-public', name: base.name, x: 4, y: 1, size: 1 },
      { id: 't-ally', map_id: 'mapa', kind: 'npc', character_id: 'ally-photo', name: 'Aliado', x: 5, y: 1, size: 1 },
      {
        id: 't-enemy',
        map_id: 'mapa',
        kind: 'monster',
        character_id: 'enemy-photo',
        name: 'Enemigo',
        x: 6,
        y: 1,
        size: 1,
      },
    ],
  });

  for (const t of s.tokens) {
    const art = board._tokenArt(t.id);
    assert.equal(art.creature, null, t.id);
    assert.equal(art.figure, expectedKey, t.id);
    assert.equal(art.hasSprite, true, t.id);

    const d = board.test.info(t);
    assert.equal(Object.hasOwn(d, 'portrait'), false, t.id);
    const presented = board.test.presentToken(t, 1000);
    assert.equal(Object.hasOwn(presented, 'portrait'), false, t.id);
    assert.ok(presented.sprite, t.id);
    const drawsBefore = mainCanvas.draws.length;
    board.test.drawToken(presented);
    assert.equal(mainCanvas.draws.length, drawsBefore + 1, t.id);
  }
  assert.equal(loadedImages.includes(SAMPLE_PHOTO), false);

  // creatureFor no saltea el modelo de criatura solo porque haya una foto en la ficha o en appearance.
  const wolf = board.test.creatureFor({ kind: 'npc', name: 'Lobo' }, { portrait: SAMPLE_PHOTO, miniature: null });
  assert.equal(wolf?.id, 'wolf');
});

test('Inicio muestra la foto en Último personaje en modo Foto y la mini pixel en modo Mini pixel', () => {
  const g = setup();
  const base = g.Rules.validate(fixture('wizard-3.json'));
  const els = new Map(
    ['active-character-name', 'breadcrumb', 'save-status', 'nav', 'main'].map(id => [
      id,
      { innerHTML: '', textContent: '' },
    ]),
  );
  let drawCalls = 0;
  const origDrawPixel = g.Miniatures.drawPixel;
  g.Miniatures.drawPixel = (...args) => {
    drawCalls++;
    return origDrawPixel(...args);
  };
  g.R = g.Rules;
  g.esc = v =>
    String(v ?? '').replace(
      /[&<>"']/g,
      c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
    );
  g.sign = n => (n >= 0 ? '+' : '') + n;
  g.button = () => '';
  g.modal = () => {};
  g.MulticlassUI = { label: s => g.Classes.label(s) };
  g.Creator = { hasDraft: () => false };
  g.TableUI = { welcomeCard: () => '' };
  g.storageIssue = null;
  g.URLSearchParams = URLSearchParams;
  g.location = { search: '', pathname: '/app.html', hash: '' };
  g.window = { ...g, history: { replaceState() {} } };
  g.document = {
    title: '',
    createElement: () => makeCanvas(),
    getElementById: id => els.get(id) || null,
    querySelector: sel => {
      if (sel === '.home-mini canvas') {
        return els.get('main').innerHTML.includes('<div class="home-mini"><canvas') ? makeCanvas(80, 80) : null;
      }
      return null;
    },
  };
  vm.runInContext(read('party-ui.js'), g);
  const PartyUI = vm.runInContext('PartyUI', g);

  const renderHome = sheet => {
    g.localStorage.clear();
    const id = g.CharacterStorage.add(sheet);
    g.KEY = 'dnd-character-' + id;
    g.state = sheet;
    const beforeDraws = drawCalls;
    PartyUI.home();
    return { html: els.get('main').innerHTML, drewMini: drawCalls > beforeDraws };
  };

  // Ficha con foto y modo 'photo': .home-mini muestra la foto con object-position y Mis personajes sigue sin imágenes.
  const photo = renderHome({
    ...base,
    portrait: { data: SAMPLE_PHOTO, position: 42 },
    portraitMode: 'photo',
  });
  const homeMiniPhoto = photo.html.match(/<div class="home-mini">(.*?)<\/div>/)?.[1] || '';
  assert.match(homeMiniPhoto, new RegExp(`^<img src="${SAMPLE_PHOTO.replace(/[+]/g, '\\+')}"`));
  assert.match(homeMiniPhoto, /object-position:50% 42%/);
  assert.doesNotMatch(homeMiniPhoto, /<canvas/);
  assert.equal(photo.drewMini, false);
  const charactersSection = photo.html.match(/<section[^>]*id="home-characters"[^>]*>([\s\S]*?)<\/section>/)?.[1] || '';
  assert.doesNotMatch(charactersSection, /<img|<canvas/);

  // Ficha vieja con foto sin portraitMode: muestra la foto en .home-mini.
  const legacy = renderHome({ ...base, portrait: { data: SAMPLE_PHOTO, position: 25 } });
  const homeMiniLegacy = legacy.html.match(/<div class="home-mini">(.*?)<\/div>/)?.[1] || '';
  assert.match(homeMiniLegacy, /<img /);
  assert.match(homeMiniLegacy, /object-position:50% 25%/);

  // Modo 'mini' (conservando la foto guardada): .home-mini muestra el canvas y dibuja la mini pixel.
  const mini = renderHome({
    ...base,
    portrait: { data: SAMPLE_PHOTO, position: 42 },
    portraitMode: 'mini',
  });
  const homeMiniCanvas = mini.html.match(/<div class="home-mini">(.*?)<\/div>/)?.[1] || '';
  assert.match(homeMiniCanvas, /^<canvas width="80" height="80"/);
  assert.doesNotMatch(homeMiniCanvas, /<img/);
  assert.equal(mini.drewMini, true);

  // Sin foto: muestra el canvas y dibuja la mini pixel.
  const noPhoto = renderHome({ ...base, portraitMode: 'photo' });
  const homeMiniFallback = noPhoto.html.match(/<div class="home-mini">(.*?)<\/div>/)?.[1] || '';
  assert.match(homeMiniFallback, /^<canvas width="80" height="80"/);
  assert.equal(noPhoto.drewMini, true);
});
