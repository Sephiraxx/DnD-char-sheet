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
    'campaign-miniatures.js',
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
