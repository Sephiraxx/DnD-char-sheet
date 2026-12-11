const test = require('node:test');
const assert = require('node:assert/strict');
const { load } = require('./load');

function setup() {
  const g = load([
    'miniature-mesh.js',
    'miniature-ancestries.js',
    'miniature-wardrobe.js',
    'miniatures.js',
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
    'party-view.js',
  ]);
  const canvases = [];
  g.document = {
    createElement() {
      const canvas = { width: 300, height: 150, draws: [] };
      const ctx = {
        canvas,
        imageSmoothingEnabled: true,
        createImageData: (w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }),
        putImageData: image => (canvas.pixels = image.data),
        getImageData: () => ({ data: canvas.pixels }),
        save() {
          this.smoothing = this.imageSmoothingEnabled;
        },
        restore() {
          this.imageSmoothingEnabled = this.smoothing;
        },
        translate() {},
        scale() {},
        fillRect() {},
        createRadialGradient: () => ({ addColorStop() {} }),
        drawImage(image, ...args) {
          const [sx, sy, sw, sh, x, y, w = image.width, h = image.height] =
            args.length === 8 ? args : [0, 0, image.width, image.height, ...args];
          canvas.draws.push({ image, sx, sy, sw, sh, x, y, w, h, smoothing: this.imageSmoothingEnabled });
          // Enough canvas sampling to compare the board's enlarged sculpt pixel for pixel.
          if (image.pixels && x === 0 && y === 0) {
            canvas.pixels = new Uint8ClampedArray(canvas.width * canvas.height * 4);
            for (let row = 0; row < h; row++)
              for (let col = 0; col < w; col++) {
                const source = ((sy + Math.floor((row * sh) / h)) * image.width + sx + Math.floor((col * sw) / w)) * 4;
                canvas.pixels.set(image.pixels.subarray(source, source + 4), (row * canvas.width + col) * 4);
              }
          }
        },
      };
      canvas.getContext = () => ctx;
      canvas.toDataURL = () =>
        JSON.stringify(canvas.draws.map(({ image, ...draw }) => ({ ...draw, pixels: [...image.pixels] })));
      canvases.push(canvas);
      return canvas;
    },
  };
  return { g, M: g.Miniatures, canvases };
}

test('live creature sprites cache Small and Medium separately on a one-square base', () => {
  const { g, M } = setup();
  const small = g.CreatureMiniatures.selection('Brain in a Jar (Pequeño)');
  const medium = g.CreatureMiniatures.selection('Brain in a Jar (Mediano)');
  const smallSprite = M.creatureSprite(small.id, 1, small);
  const mediumSprite = M.creatureSprite(medium.id, 1, medium);
  assert.notEqual(smallSprite, mediumSprite);
  assert.equal(M.creatureSprite(small.id, 1, small), smallSprite);
});

test('pixelFigure renders only the requested facing, caches appearance/density/rotation and leaves board state alone', () => {
  const { M, canvases } = setup();
  const mini = { race: 'elf', gear: 'staff', facing: 22 };
  const figure = M.pixelFigure(mini, { rotation: 45 });
  assert.equal(canvases.length, 1);
  assert.equal(M.pixelDensity, 0);
  assert.equal(M.pixelFigure({ ...mini }, { rotation: 405 }), figure);
  assert.equal(canvases.length, 1);
  assert.notEqual(M.pixelFigure(mini, { rotation: 90 }), figure);
  assert.notEqual(M.pixelFigure(mini, { rotation: 45, density: 16 }), figure);
  assert.notEqual(M.pixelFigure({ ...mini, cloth: '#123456' }, { rotation: 45 }), figure);
  assert.notEqual(M.pixelFigure({ ...mini, facing: 23 }, { rotation: 45 }), figure);
  assert.equal(canvases.length, 5);
  assert.ok(figure.anchor.x > 0 && figure.anchor.y > 0);
  assert.ok(figure.head.y > 0 && figure.head.y < figure.anchor.y);
  M.setPixelStyle(32);
  const pack = M.boardPack(mini);
  M.pixelFigure({ race: 'dwarf' });
  assert.equal(M.boardPack(mini), pack);
  assert.equal(M.pixelDensity, 32);
  M.setPixelStyle(0);
  assert.equal(M.pixelFigure(mini, { rotation: 45 }), figure);
  assert.equal(M.pixelDensity, 0);
  assert.equal(M.pixelFigure(null), null);
});

test('all eight facings match the existing live rasterizer and the board sculpt at both pixel densities', () => {
  const { g, M } = setup();
  for (const raw of [
    { race: 'warforged', gear: 'sword', offhand: 'shield', pose: 'ready', facing: 22 },
    { race: 'halfling', height: 95, heightMode: 'custom', headwear: 'hood', gear: 'bow' },
    { race: 'centaur', gear: 'spear', cloth: '#243138' },
  ]) {
    const mini = M.boardAppearance(raw);
    for (const density of [16, 32]) {
      M.setPixelStyle(density);
      const pack = M.boardPack(mini);
      for (let rotation = 0; rotation < 360; rotation += 45) {
        const expected = g.document.createElement('canvas');
        const ctx = expected.getContext('2d');
        Object.assign(ctx, { miniBoard: true, miniPixel: density, miniRotation: rotation });
        M.draw(ctx, mini, M.boardCell);
        const actual = M.pixelFigure(mini, { density, rotation });
        assert.equal(actual.width, expected.width);
        assert.equal(actual.height, expected.height);
        assert.deepEqual(actual.anchor, expected.anchor);
        assert.deepEqual(actual.pixels, expected.pixels);
        const sculpt = pack.rotations[String(rotation).padStart(3, '0')].sculpt;
        const factor = M.boardCell / density;
        assert.equal(sculpt.width, actual.width * factor);
        assert.equal(sculpt.height, actual.height * factor);
        assert.equal(sculpt.anchor.x, actual.anchor.x * factor);
        assert.equal(sculpt.anchor.y, actual.anchor.y * factor);
        for (let y = 0; y < sculpt.height; y++)
          for (let x = 0; x < sculpt.width; x++) {
            const source = (Math.floor(y / factor) * actual.width + Math.floor(x / factor)) * 4;
            const target = (y * sculpt.width + x) * 4;
            assert.deepEqual(sculpt.pixels.subarray(target, target + 4), actual.pixels.subarray(source, source + 4));
          }
      }
    }
  }
});

test('preview and face zoom enlarge the same cached pixels with nearest-neighbour sampling', () => {
  const { g, M, canvases } = setup();
  const mini = { race: 'goliath', gear: 'hammer', facing: 135 };
  const figure = M.pixelFigure(mini);
  const output = g.document.createElement('canvas');
  const ctx = output.getContext('2d');
  output.width = output.height = 360;
  M.drawPixel(ctx, mini, 360);
  M.drawPixel(ctx, mini, 360, { closeUp: true });
  assert.equal(canvases.length, 2);
  const [body, face] = output.draws;
  assert.equal(body.image, figure);
  assert.equal(face.image, figure);
  assert.equal(body.smoothing, false);
  assert.equal(face.smoothing, false);
  assert.ok(body.w <= 360 && body.h <= 360);
  assert.ok(face.w > body.w);
  const scale = face.w / face.sw;
  assert.equal(Number.isInteger(scale), true);
  assert.ok(Math.abs(face.x + (figure.head.x - face.sx) * scale - 180) <= 0.5);
  assert.ok(Math.abs(face.y + (figure.head.y - face.sy) * scale - 180) <= 0.5);
  assert.equal(ctx.imageSmoothingEnabled, true);
});

test('front figures are deterministic, separate view/rotation caches and retain density and projected anchors', () => {
  const { M } = setup();
  const fresh = setup().M;
  for (const mini of [
    { race: 'human', gear: 'sword', offhand: 'shield', outfit: 'armor', facing: 0 },
    { race: 'dwarf', gear: 'hammer', facing: 0 },
    { race: 'human', headwear: 'cowl', outfit: 'vestments', facing: 0 },
  ]) {
    for (const rotation of [0, 90, 180]) {
      const front = M.pixelFigure(mini, { view: 'front', rotation });
      const board = M.pixelFigure(mini, { rotation });
      const again = fresh.pixelFigure(mini, { view: 'front', rotation });
      assert.equal(M.pixelFigure(mini, { view: 'front', rotation: rotation + 360 }), front);
      assert.equal(M.pixelFigure(mini, { view: 'tabletop', rotation }), board);
      assert.equal(M.pixelFigure(mini, { view: 'invalid', rotation }), board);
      assert.notEqual(front, board);
      assert.notEqual(front, M.pixelFigure(mini, { view: 'front', rotation: rotation + 45 }));
      assert.notEqual(front, M.pixelFigure(mini, { view: 'front', rotation, density: 16 }));
      assert.notEqual(front, M.pixelFigure({ ...mini, cloth: '#123456' }, { view: 'front', rotation }));
      assert.deepEqual(front.pixels, again.pixels);
      assert.deepEqual({ ...front.anchor }, { ...again.anchor });
      assert.deepEqual({ ...front.head }, { ...again.head });
      assert.equal(JSON.stringify(front.miniSurface.hits), JSON.stringify(again.miniSurface.hits));
      assert.ok(front.anchor.x > 0 && front.anchor.x < front.width);
      assert.ok(front.head.y > 0 && front.head.y < front.anchor.y);
      assert.ok(
        front.anchor.y - front.head.y > board.anchor.y - board.head.y,
        'eye-level camera exposes the full body height above the base',
      );
      assert.equal(front.miniSurface.hits.length, front.width * front.height);
      assert.ok(
        front.miniSurface.hits.some(
          (hit, i) =>
            hit &&
            Math.abs((i % front.width) - front.head.x) < 5 &&
            Math.abs(Math.floor(i / front.width) - front.head.y) < 5,
        ),
        'the head focus falls on the visible head or its hood',
      );
    }
  }
});

test('front preview and face zoom use the front surface and keep the projected head centred', () => {
  const { g, M } = setup();
  const output = g.document.createElement('canvas');
  output.width = output.height = 360;
  for (const facing of [0, 90, 180]) {
    const mini = { race: 'dwarf', facing };
    const figure = M.pixelFigure(mini, { view: 'front' });
    for (const closeUp of [false, true]) {
      const projection = M.drawPixel(output.getContext('2d'), mini, 360, { view: 'front', closeUp });
      const draw = output.draws.at(-1);
      assert.equal(projection.figure, figure);
      assert.equal(draw.image, figure);
      assert.equal(draw.smoothing, false);
      assert.equal(Number.isInteger(projection.scale), true);
      const focus = closeUp ? figure.head : figure.anchor;
      assert.ok(Math.abs(projection.x + (focus.x - projection.left) * projection.scale - 180) <= 0.5);
      if (closeUp) assert.ok(Math.abs(projection.y + (focus.y - projection.top) * projection.scale - 180) <= 0.5);
      else {
        assert.ok(draw.x >= 0 && draw.x + draw.w <= 360);
        assert.ok(draw.y >= 0 && draw.y + draw.h <= 360);
      }
    }
  }
});

test('front torso dabs at front/side/back are shared with tabletop and the board pack, then erase cleanly', () => {
  const { M } = setup();
  M.setPixelStyle(32);
  for (const facing of [0, 90, 180]) {
    const mini = { race: 'human', facing, hair: 'bald', gear: 'none', offhand: 'none' };
    const front = M.pixelFigure(mini, { view: 'front' });
    const torso = front.miniSurface.hits.flatMap((hit, i) =>
      hit?.[0] === 'torso.tunic.body:0' && hit[1] < 128 ? [i] : [],
    );
    const i = torso[Math.floor(torso.length / 2)];
    assert.ok(i >= 0);
    const x = i % front.width,
      y = Math.floor(i / front.width);
    const paint = M.paintPixel(mini, front, x, y, '#ff00ff');
    assert.equal(M.decodePaint(paint).length, 1);
    assert.deepEqual([...M.decodePaint(paint)[0].slice(0, 4)], [...front.miniSurface.hits[i]]);
    const painted = { ...mini, paint };
    const paintedFront = M.pixelFigure(painted, { view: 'front' });
    assert.deepEqual([...paintedFront.pixels.slice(i * 4, i * 4 + 3)], [255, 0, 255]);
    const board = M.pixelFigure(painted);
    assert.ok(board.miniSurface.painted.size > 0, 'the same surface point is visible at 55°');
    assert.notDeepEqual(board.pixels, M.pixelFigure(mini).pixels);
    assert.notDeepEqual(M.boardPack(painted).sculpt.pixels, M.boardPack(mini).sculpt.pixels);
    const erased = M.paintPixel(painted, paintedFront, x, y, null);
    assert.equal(erased, '');
    assert.equal(M.pixelFigure({ ...mini, paint: erased }, { view: 'front' }), front);
    // Existing tabletop paint also projects onto the new view without conversion.
    const j = board.miniSurface.painted.keys().next().value;
    const oldPaint = M.paintPixel(mini, M.pixelFigure(mini), j % board.width, Math.floor(j / board.width), '#00ffff');
    assert.ok(M.pixelFigure({ ...mini, paint: oldPaint }, { view: 'front' }).miniSurface.painted.size > 0);
  }
});

test('preview fits opaque pixels and keeps the base centred at the bottom in every facing', () => {
  const { g, M } = setup();
  const output = g.document.createElement('canvas');
  output.width = output.height = 360;
  for (const race of ['human', 'minotaur', 'halfling', 'centaur'])
    for (let facing = 0; facing < 360; facing += 45) {
      M.drawPixel(output.getContext('2d'), { race, gear: 'hammer', offhand: 'shield', facing }, 360);
      const { image, sx, sy, sw, sh, x, y, w, h, smoothing } = output.draws.at(-1);
      const scale = w / sw;
      assert.equal(smoothing, false);
      assert.ok(Number.isInteger(scale));
      assert.equal(h / sh, scale);
      assert.equal(x + (image.anchor.x - sx) * scale, 180);
      assert.equal(y + h, Math.round(360 * 0.94));
      assert.ok(h > 0 && h <= 360 * 0.8);
      assert.ok(x >= 0 && x + w <= 360);
      assert.ok(
        sh * (scale + 1) > 360 * 0.8 ||
          Math.max(image.anchor.x - sx, sx + sw - image.anchor.x) * 2 * (scale + 1) > 360 * 0.96,
      );
      const alpha = (col, row) => image.pixels[(row * image.width + col) * 4 + 3];
      assert.ok(Array.from({ length: sw }, (_, i) => alpha(sx + i, sy)).some(Boolean));
      assert.ok(Array.from({ length: sw }, (_, i) => alpha(sx + i, sy + sh - 1)).some(Boolean));
      assert.ok(Array.from({ length: sh }, (_, i) => alpha(sx, sy + i)).some(Boolean));
      assert.ok(Array.from({ length: sh }, (_, i) => alpha(sx + sw - 1, sy + i)).some(Boolean));
    }
});

test('party portraits use cached pixel heads and distinguish saved facings', () => {
  const { g, M, canvases } = setup();
  const mini = { race: 'elf', gear: 'staff', facing: 0 };
  const face = g.PartyView.miniFace(mini);
  const count = canvases.length;
  assert.ok(face);
  assert.equal(g.PartyView.miniFace({ ...mini }), face);
  assert.equal(canvases.length, count);
  assert.notEqual(g.PartyView.miniFace({ ...mini, facing: 90 }), face);
  M.setPixelStyle(16);
  assert.equal(g.PartyView.miniFace(mini), face);
  assert.match(
    g.PartyView.card(g.PartyView.rowSummary({ name: 'Lyra', summary: { miniature: mini } })),
    /class="mini-face"/,
  );
});

test('standalone character, campaign and creature sprites use pixel art without the board switch', () => {
  const { g, M } = setup();
  assert.equal(M.sprite({ race: 'dwarf' }), M.pixelFigure({ race: 'dwarf' }));
  for (const key of ['bandit', 'goblin', 'dragon-red']) {
    const figure = M.creatureSprite(key);
    assert.equal(figure, M.pixelCreatureFigure(key));
    const expected = g.document.createElement('canvas');
    const ctx = expected.getContext('2d');
    const record = g.CreatureMiniatures.metadata(key);
    const footprint = g.CreatureMiniatures.footprints[record.size];
    Object.assign(ctx, { miniBoard: true, miniPixel: 32, miniRotation: 0 });
    g.CreatureMiniatures.draw(ctx, key, M.boardCell * footprint, { ...record, footprint });
    assert.deepEqual(figure.pixels, expected.pixels);
    assert.deepEqual(figure.anchor, expected.anchor);
    assert.equal(M.pixelDensity, 0);
  }
});

test('campaign and creature pixel canvases match the existing pack PNGs in all eight facings', () => {
  const fs = require('node:fs');
  const path = require('node:path');
  const { inflateSync } = require('node:zlib');
  const { M } = setup();
  const directory = path.join(__dirname, '../assets/minis-pixel');
  const index = JSON.parse(fs.readFileSync(path.join(directory, 'index.json'), 'utf8'));
  for (const id of ['bandit', 'goblin']) {
    const entry = index.find(row => row.id === id);
    for (const [rotation, frame] of Object.entries(entry.rotations)) {
      const png = fs.readFileSync(path.join(directory, frame.image));
      const width = png.readUInt32BE(16),
        height = png.readUInt32BE(20),
        chunks = [];
      for (let offset = 8; offset < png.length;) {
        const length = png.readUInt32BE(offset);
        if (png.toString('ascii', offset + 4, offset + 8) === 'IDAT')
          chunks.push(png.subarray(offset + 8, offset + 8 + length));
        offset += 12 + length;
      }
      const rows = inflateSync(Buffer.concat(chunks));
      const figure = M.pixelCreatureFigure(id, { rotation: Number(rotation) });
      assert.equal(figure.width, width);
      assert.equal(figure.height, height);
      assert.deepEqual({ ...figure.anchor }, frame.anchor);
      for (let row = 0; row < height; row++) {
        const start = row * (width * 4 + 1);
        assert.equal(rows[start], 0, 'render-pixel-minis writes unfiltered RGBA scanlines');
        assert.deepEqual(
          Buffer.from(figure.pixels.subarray(row * width * 4, (row + 1) * width * 4)),
          rows.subarray(start + 1, start + 1 + width * 4),
        );
      }
    }
  }
});

test('paint encoding validates records, canonicalizes duplicates and caps storage', () => {
  const { M } = setup();
  const point = ['torso.tunic.body:0', 68, 12345, 54321, '#aAbBcC'];
  const encoded = M.encodePaint([point]);
  assert.equal(encoded.length, '1|torso.tunic.body:0|'.length + 14);
  assert.deepEqual(JSON.parse(JSON.stringify(M.decodePaint(encoded))), [[...point.slice(0, 4), '#aabbcc']]);
  assert.equal(M.encodePaint(M.decodePaint(encoded)), encoded);
  assert.equal(M.decodePaint(M.encodePaint([point, [...point.slice(0, 4), '#123456']])).length, 1);
  for (const invalid of [
    null,
    [],
    {},
    10,
    '',
    encoded + '|extra',
    '2|x|AAAAAAAAAAAAAA',
    '1|<script>|AAAAAAAAAAAAAA',
    '1|x|!!!!!',
    'x'.repeat(80001),
  ])
    assert.equal(M.decodePaint(invalid).length, 0);
  for (const p of [
    [...point.slice(0, 4), '#bad'],
    ['x', -1, 0, 0, '#ffffff'],
    ['x', 0, NaN, 0, '#ffffff'],
    ['x', 0, 0, 65536, '#ffffff'],
    ['x', 4096, 0, 0, '#ffffff'],
  ])
    assert.equal(M.encodePaint([p]), '');
  const many = Array.from({ length: 2100 }, (_, i) => [point[0], 68, i, i, '#123456']);
  const capped = M.decodePaint(M.encodePaint(many));
  assert.equal(capped.length, 2000);
  assert.equal(capped[0][2], 100);
  assert.equal(M.decodePaint('1|x|' + 'A'.repeat(14 * 2001)).length, 0);
});

test('hair coverage and unchanged covered/forged figures retain their pixel snapshots in all facings', () => {
  const { createHash } = require('node:crypto');
  const { M } = setup();
  const cases = [
    [{ race: 'human', facing: 0 }, '10b039cc42a74218476a292dbb7d04b2204db7e7c6ef651e4dd8ecc4cc57726a'],
    [
      { race: 'warforged', gear: 'sword', offhand: 'shield', pose: 'ready', facing: 22 },
      'a769c6a22a5eef35b5b71093ea46aca8b2a9a7fbed4aef9819fb9de0da79b6d8',
    ],
    [
      {
        race: 'minotaur',
        height: 218,
        heightMode: 'custom',
        build: 'powerful',
        headwear: 'cowl',
        outfit: 'vestments',
        gear: 'hammer',
        offhand: 'shield',
      },
      'fa0d1054a2f94854a7637e3ce0943d655fb1bd169c6163f328b05231e72b2bdc',
    ],
  ];
  for (const [mini, expected] of cases) {
    const hash = createHash('sha256');
    for (const density of [16, 32])
      for (let rotation = 0; rotation < 360; rotation += 45) {
        const figure = M.pixelFigure(mini, { density, rotation });
        hash.update(JSON.stringify([figure.width, figure.height, figure.anchor, figure.head]));
        hash.update(figure.pixels);
      }
    assert.equal(hash.digest('hex'), expected, mini.race);
  }
});

test('paint is picked from the winning surface, replaces one art pixel and erases to the original', () => {
  const { M } = setup();
  const mini = { race: 'human', facing: 0, hair: 'bald' };
  const base = M.pixelFigure(mini);
  const i = base.miniSurface.hits.findIndex(h => h?.[0] === 'torso.tunic.body:0' && h[1] < 4094);
  assert.ok(i >= 0);
  const x = i % base.width,
    y = Math.floor(i / base.width);
  const paint = M.paintPixel(mini, base, x, y, '#ff00ff');
  const painted = M.pixelFigure({ ...mini, paint });
  assert.notEqual(painted, base);
  assert.equal(M.clean({ ...mini, paint }).paint, paint);
  assert.equal(M.boardAppearance({ ...mini, paint }).paint, paint);
  const changed = [];
  for (let p = 0; p < base.pixels.length; p += 4)
    if (String(base.pixels.subarray(p, p + 4)) !== String(painted.pixels.subarray(p, p + 4))) changed.push(p / 4);
  assert.deepEqual(changed, [i]);
  const repainted = M.paintPixel({ paint }, painted, x, y, '#123456');
  assert.equal(M.decodePaint(repainted).length, 1);
  const erased = M.paintPixel({ paint }, painted, x, y, null);
  assert.equal(erased, '');
  assert.equal(M.pixelFigure({ ...mini, paint: erased }), base);
  assert.equal(M.paintPixel(mini, base, 0, 0, '#ff00ff'), '');
  assert.equal(M.paintPixel({ paint }, painted, -1, y, '#ff00ff'), paint);
});

test('surface paint survives height/build changes and removed pieces are pruned by both cleaners', () => {
  const { M } = setup();
  const mini = { race: 'human', facing: 0, hair: 'bald', gear: 'staff' };
  const base = M.pixelFigure(mini);
  const pick = part => {
    const candidates = base.miniSurface.hits
      .map((h, i) => ({ h, i }))
      .filter(({ h }) => h?.[0].startsWith(part) && h[1] < 4094);
    const i = candidates[Math.floor(candidates.length / 2)]?.i ?? -1;
    assert.ok(i >= 0, part);
    return [...base.miniSurface.hits[i], '#ff00ff'];
  };
  const torso = pick('torso.'),
    staff = pick('item.1.staff');
  const paint = M.encodePaint([torso, staff, ['missing:0', 0, 0, 0, '#ffffff']]);
  const changed = M.clean({ ...mini, paint, height: 190, heightMode: 'custom', build: 'heavy' });
  assert.equal(M.decodePaint(changed.paint).length, 2);
  assert.ok(
    Array.from({ length: 8 }, (_, i) => M.pixelFigure(changed, { rotation: i * 45 }).miniSurface.painted.size).some(
      Boolean,
    ),
  );
  for (const cleaner of [M.clean, M.boardAppearance]) {
    const removed = cleaner({ ...changed, gear: 'none' });
    assert.equal(M.decodePaint(removed.paint).length, 1);
    assert.equal(M.decodePaint(removed.paint)[0][0], torso[0]);
    assert.equal(cleaner({ ...removed, outfit: 'armor' }).paint, undefined);
    assert.equal(cleaner({ ...mini, paint: '1|bad|AAAAAAAAAAAAAA' }).paint, undefined);
  }
});

test('surface marks follow all eight facings, including side/back painting, and are occluded', () => {
  const { M } = setup();
  const mini = { race: 'human', facing: 0, hair: 'bald' };
  // Pick low on the front torso, away from the upward-facing shoulders.
  const front = M.pixelFigure(mini);
  const hits = front.miniSurface.hits
    .map((h, i) => ({ h, i }))
    .filter(({ h }) => h?.[0] === 'torso.tunic.body:0' && h[1] < 128 && h[1] % 64 >= 1 && h[1] % 64 <= 4);
  assert.ok(hits.length >= 3);
  const paint = M.encodePaint(hits.slice(0, 3).map(({ h }) => [...h, '#ff00ff']));
  assert.equal(M.pixelFigure({ ...mini, paint }).miniSurface.painted.size, 3);
  assert.equal(M.pixelFigure({ ...mini, paint }, { rotation: 180 }).miniSurface.painted.size, 0);
  let visible = 0,
    hidden = 0;
  for (let rotation = 0; rotation < 360; rotation += 45) {
    const figure = M.pixelFigure({ ...mini, paint }, { rotation });
    if (figure.miniSurface.painted.size) visible++;
    else hidden++;
  }
  assert.ok(visible >= 2 && hidden >= 2);
  for (const rotation of [90, 180, 270]) {
    const figure = M.pixelFigure(mini, { rotation });
    const i = figure.miniSurface.hits.findIndex(h => h?.[0] === 'torso.tunic.body:0' && h[1] < 128);
    assert.ok(i >= 0);
    const layer = M.paintPixel(mini, figure, i % figure.width, Math.floor(i / figure.width), '#ff00ff');
    assert.ok(M.pixelFigure({ ...mini, paint: layer }, { rotation }).miniSurface.painted.size > 0);
    assert.equal(
      M.pixelFigure({ ...mini, paint: layer }, { rotation: (rotation + 180) % 360 }).miniSurface.painted.size,
      0,
    );
  }
});

test('intervening opaque and translucent surfaces hide marks using the rasterizer draw order', () => {
  const { g } = setup();
  const render = (paint = [], cover = null, facing = 0) => {
    const canvas = g.document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    Object.assign(ctx, { miniBoard: true, miniPixel: 32 });
    const mesh = g.MiniatureMesh.create(facing, ctx);
    const triangle = z => [
      [-0.5, 0.5, z],
      [0.5, 0.5, z],
      [0, 1.5, z],
    ];
    mesh.part('subject');
    mesh.membrane(...triangle(0), '#cccccc');
    if (cover) {
      mesh.part('cover');
      mesh.membrane(...triangle(0.1), cover);
    }
    mesh.paint(ctx, 64, 1, undefined, paint);
    return canvas;
  };
  const plain = render();
  const candidates = plain.miniSurface.hits
    .map((h, i) => ({ h, i }))
    .filter(({ h }) => h && h[2] > 16000 && h[3] > 16000 && h[2] + h[3] < 49000);
  assert.ok(candidates.length);
  const paint = candidates.map(({ h }) => [...h, '#ff00ff']);
  assert.ok(render(paint).miniSurface.painted.size > 0);
  assert.equal(render(paint, '#333333').miniSurface.painted.size, 0);
  assert.equal(render(paint, { color: '#333333', alpha: 0.7, layered: true }).miniSurface.painted.size, 0);
  const checker = render(paint, { color: '#333333', alpha: 0.3, layered: true });
  assert.ok(checker.miniSurface.painted.size > 0 && checker.miniSurface.painted.size < paint.length);
  assert.equal(render(paint, null, 180).miniSurface.painted.size, 0);
});

test('paint shares and keys every character renderer; smooth mode and pack creatures ignore it', () => {
  const { g, M } = setup();
  const mini = { race: 'human', facing: 0 };
  const figure = M.pixelFigure(mini);
  const i = figure.miniSurface.hits.findIndex(h => h?.[0].startsWith('head.'));
  const paint = M.paintPixel(mini, figure, i % figure.width, Math.floor(i / figure.width), '#ff00ff');
  const painted = { ...mini, paint };
  assert.notEqual(M.appearanceKey(painted), M.appearanceKey(mini));
  assert.notEqual(g.PartyView.miniFace(painted), g.PartyView.miniFace(mini));
  assert.equal(g.PartyView.rowSummary({ name: 'Lyra', summary: { miniature: painted } }).miniature.paint, paint);
  M.setPixelStyle(32);
  assert.notEqual(M.boardPack(painted), M.boardPack(mini));
  assert.equal(M.sprite(painted), M.pixelFigure(painted));
  M.setPixelStyle(0);
  assert.deepEqual(M.boardPack(painted).sculpt.pixels, M.boardPack(mini).sculpt.pixels);
  assert.equal(M.pixelCreatureFigure('goblin', { paint }), M.pixelCreatureFigure('goblin'));
});

test('every hairstyle covers the upper skull in all eight facings at 32 px, with light and dark hair', () => {
  const { g, M } = setup();
  for (const race of ['human', 'elf', 'dwarf', 'gnome', 'githzerai', 'verdan', 'orc']) {
    const [rise] = g.MiniatureAncestries.skull(race);
    const frontTop = Math.min(0.185, Math.max(0.135, (race === 'orc' ? 0.17 : 0.15) / rise));
    const styles = ['human', 'elf', 'dwarf'].includes(race) ? Object.keys(M.parts.hair) : ['shorn'];
    for (let rotation = 0; rotation < 360; rotation += 45) {
      const raw = { race, facing: 0, headwear: 'none', beard: 'none', gear: 'none' };
      const bald = M.pixelFigure({ ...raw, hair: 'bald' }, { rotation });
      const skull = bald.miniSurface.hits.flatMap((hit, i) => {
        if (hit?.[0] !== 'head.' + race + ':0') return [];
        if (hit[1] === 4095 || (hit[1] >= 192 && hit[1] < 256)) return [i];
        if (hit[1] < 128 || hit[1] >= 192) return [];
        const sides = race === 'elf' ? 10 : 14,
          front = Math.sin((((hit[1] % 64) + hit[3] / 65535) / sides) * Math.PI * 2),
          y = 0.02 + 0.15 * (hit[2] / 65535),
          hairline = front > 0 ? 0.005 + (frontTop - 0.005) * front ** 0.35 : 0.005 + 0.075 * front;
        return y > hairline + 0.025 ? [i] : [];
      });
      assert.ok(skull.length > 0, race + '/' + rotation + ': visible crown');
      for (const hair of styles.filter(hair => hair !== 'bald' && hair !== 'topknot'))
        for (const hairColor of ['#211b29', '#e8c070']) {
          const figure = M.pixelFigure({ ...raw, hair, hairColor }, { rotation });
          for (const i of skull) {
            const x = (i % bald.width) + figure.anchor.x - bald.anchor.x;
            const y = Math.floor(i / bald.width) + figure.anchor.y - bald.anchor.y;
            const hit = figure.miniSurface.hits[y * figure.width + x];
            assert.ok(hit && hit[0] !== 'head.' + race + ':0', race + '/' + hair + '/' + rotation + ': covered crown');
          }
          assert.ok(
            figure.miniSurface.hits.some(hit => hit?.[0].startsWith('scalp.')),
            race + '/' + hair + ': cap visible',
          );
        }
    }
  }
});

test('topknot, orc crest and minotaur keep bare scalps, and hairline stays above brows and eyes on every head shape', () => {
  const { M } = setup();
  for (const [race, hair] of [
    ['githyanki', 'topknot'],
    ['kender', 'topknot'],
    ['human', 'topknot'],
    ['orc', 'crest'],
    ['minotaur', 'mane'],
    ['minotaur', 'braid'],
  ]) {
    const figure = M.pixelFigure({ race, hair, facing: 0, headwear: 'none', beard: 'none', gear: 'none' });
    assert.ok(
      !figure.miniSurface.hits.some(hit => hit?.[0].startsWith('scalp.')),
      race + '/' + hair + ': no full scalp cap',
    );
    assert.ok(
      figure.miniSurface.hits.some(hit => hit?.[0] === 'head.' + race + ':0'),
      race + '/' + hair + ': bare scalp visible',
    );
  }
  for (const [race, hair] of [
    ['human', 'swept'],
    ['elf', 'long'],
    ['dwarf', 'crest'],
    ['gnome', 'wild'],
    ['firbolg', 'wild'],
    ['orc', 'shorn'],
    ['halfOrc', 'bob'],
    ['goblin', 'shorn'],
    ['verdan', 'shorn'],
    ['reborn', 'shorn'],
    ['githyanki', 'shorn'],
    ['kender', 'shorn'],
  ]) {
    const raw = { race, facing: 0, headwear: 'none', beard: 'none', gear: 'none', offhand: 'none' };
    for (const rotation of [0, 45, 90, 270, 315]) {
      const bald = M.pixelFigure({ ...raw, hair: 'bald' }, { rotation });
      const figure = M.pixelFigure({ ...raw, hair }, { rotation });
      bald.miniSurface.hits.forEach((hit, i) => {
        if (!hit) return;
        const part = hit[0];
        const isEye =
          (part.startsWith('eye.') && part.endsWith(':0')) ||
          (race === 'gnome' && part.startsWith('face.gnome:') && Number(part.split(':')[1]) >= 1);
        const isBrow = part.startsWith('eye.') && part.endsWith(':1');
        if (!isEye && !isBrow) return;
        if (rotation === 90 && (part.startsWith('eye.1.') || part === 'face.gnome:3' || part === 'face.gnome:4'))
          return;
        if (rotation === 270 && (part.startsWith('eye.-1.') || part === 'face.gnome:1' || part === 'face.gnome:2'))
          return;
        const x = (i % bald.width) + figure.anchor.x - bald.anchor.x;
        const y = Math.floor(i / bald.width) + figure.anchor.y - bald.anchor.y;
        const next = figure.miniSurface.hits[y * figure.width + x];
        assert.ok(!next?.[0].startsWith('scalp.'), race + '/' + hair + '/' + rotation + ': scalp covered ' + part);
      });
    }
  }
});

test('new scalp surfaces preserve legacy hair paint IDs, headwear suppression and pack anchors', () => {
  const { M } = setup();
  for (const hair of Object.keys(M.parts.hair).filter(hair => hair !== 'bald')) {
    const raw = { race: 'human', hair, facing: 0 };
    const paint = M.encodePaint([['hair.human.' + hair + ':0', 0, 32768, 32768, '#ff00ff']]);
    assert.equal(M.clean({ ...raw, paint }).paint, paint, hair + ': legacy hair paint survives');
    for (const headwear of ['hood', 'cowl', 'hat']) {
      const figure = M.pixelFigure({ ...raw, headwear });
      assert.ok(!figure.miniSurface.hits.some(hit => hit?.[0].startsWith('scalp.')), hair + '/' + headwear);
    }
  }
  const figure = M.pixelFigure({ race: 'human', hair: 'shorn', facing: 0 });
  const i = figure.miniSurface.hits.findIndex(hit => hit?.[0].startsWith('scalp.'));
  const paint = M.paintPixel(
    { race: 'human', hair: 'shorn', facing: 0 },
    figure,
    i % figure.width,
    Math.floor(i / figure.width),
    '#ff00ff',
  );
  assert.ok(M.pixelFigure({ race: 'human', hair: 'shorn', facing: 0, paint }).miniSurface.painted.size > 0);
  const index = require('../assets/minis-pixel/index.json');
  for (const [id, angle, x, y] of [
    ['enano', '180', 31, 35],
    ['bandit', '135', 20, 39],
    ['berserker', '180', 35, 41],
    ['orc', '180', 37, 43],
  ])
    assert.deepEqual(index.find(row => row.id === id).rotations[angle].anchor, { x, y });
});
