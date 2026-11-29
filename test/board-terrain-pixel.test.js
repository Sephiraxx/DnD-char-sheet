const test = require('node:test');
const assert = require('node:assert/strict');
const A = require('../board-art.js');
const B = require('../board-core.js');
const G = require('../board-gen.js');
const P = require('../board-props.js');

// The terrain painter writes actual RGBA bytes; this sink preserves them without a native Canvas dependency.
function raster(g) {
  const width = g.cols * 32,
    height = g.rows * 32;
  return {
    width,
    height,
    data: new Uint8ClampedArray(width * height * 4),
    createImageData(w, h) {
      return { width: w, height: h, data: new Uint8ClampedArray(w * h * 4) };
    },
    putImageData(image, x, y) {
      for (let j = 0; j < image.height; j++)
        this.data.set(image.data.subarray(j * image.width * 4, (j + 1) * image.width * 4), ((y + j) * width + x) * 4);
    },
  };
}

test('pixel terrain: every code produces opaque, deterministic pixels, including deep water', () => {
  const codes = B.TERRAIN.map(t => t.code).join(''),
    g = { cols: codes.length, rows: 3 },
    terrain = codes.repeat(g.rows),
    a = raster(g),
    b = raster(g);
  A.paintPixel(a, g, terrain, 32);
  A.paintPixel(b, g, terrain, 32);
  assert.deepEqual(a.data, b.data);
  for (let i = 3; i < a.data.length; i += 4) assert.equal(a.data[i], 255);
  for (const code of codes) {
    const tile = raster({ cols: 1, rows: 1 });
    A.paintPixel(tile, { cols: 1, rows: 1 }, code, 32);
    const colors = new Set();
    for (let i = 0; i < tile.data.length; i += 4) colors.add(tile.data.subarray(i, i + 3).join(','));
    assert.ok(colors.size >= 2, code);
  }
  const shallow = raster({ cols: 1, rows: 1 }),
    deep = raster({ cols: 1, rows: 1 });
  A.paintPixel(shallow, { cols: 1, rows: 1 }, 'w', 32);
  A.paintPixel(deep, { cols: 1, rows: 1 }, 'W', 32);
  // Depth comes from the shore rather than whole-cell w/W markers.
  assert.deepEqual(shallow.data, deep.data);
});

test('pixel terrain: arbitrary region repaint equals full pixels and leaves the outside untouched', () => {
  const codes = B.TERRAIN.map(t => t.code).join(''),
    g = { cols: 11, rows: 9 },
    terrain = Array.from({ length: g.cols * g.rows }, (_, i) => codes[Math.floor(A.hash(i, 17) * codes.length)]).join(
      '',
    ),
    full = raster(g),
    partial = raster(g);
  A.paintPixel(full, g, terrain, 32);
  partial.data.fill(219);
  const region = { x0: 3, y0: 2, x1: 6, y1: 5 };
  A.paintPixel(partial, g, terrain, 32, region);
  for (let y = 0; y < full.height; y++)
    for (let x = 0; x < full.width; x++) {
      const k = (y * full.width + x) * 4;
      if (x >= 96 && x < 224 && y >= 64 && y < 192)
        assert.deepEqual(partial.data.subarray(k, k + 4), full.data.subarray(k, k + 4), `${x},${y}`);
      else assert.equal(partial.data[k], 219);
    }
});

test('pixel terrain: changed-region edits match a fresh full repaint for all generated maps', () => {
  for (const type of ['dungeon', 'cave', 'tavern', 'woods', 'river', 'village']) {
    const map = G.generate(type, { size: 'small', seed: 12345 }),
      cached = raster(map),
      fresh = raster(map);
    let terrain = map.terrain;
    A.paintPixel(cached, map, terrain, 32);
    for (const [x, y, code] of [
      [0, 0, 't'],
      [7, 6, 'w'],
      [8, 6, '#'],
      [7, 7, 'L'],
      [8, 7, 'p'],
      [7, 6, '.'],
    ]) {
      const i = y * map.cols + x,
        next = terrain.slice(0, i) + code + terrain.slice(i + 1);
      A.paintPixel(cached, map, next, 32, A.changed(map, terrain, next));
      A.paintPixel(fresh, map, next, 32);
      assert.deepEqual(cached.data, fresh.data, `${type}: ${x},${y} -> ${code}`);
      terrain = next;
    }
  }
});

test('pixel terrain: soft outlines curve across grid lines and broad patches cross cell seams', () => {
  const g = { cols: 10, rows: 10 },
    terrain = Array.from({ length: 100 }, (_, i) => (i % 10 < 5 ? 'a' : 'g')).join(''),
    painted = raster(g),
    grass = new Set(['59,88,50', '75,108,59', '88,123,68', '109,141,80']);
  A.paintPixel(painted, g, terrain, 32);
  const colour = (x, y) =>
      painted.data.subarray((y * painted.width + x) * 4, (y * painted.width + x) * 4 + 3).join(','),
    edge = [];
  for (let y = 32; y < 288; y++) {
    let x = 140;
    while (x < 180 && !grass.has(colour(x, y))) x++;
    edge.push(x);
  }
  assert.ok(Math.max(...edge) - Math.min(...edge) >= 6, 'outline must meander in art pixels');
  assert.ok(edge.filter(x => x !== 160).length > edge.length * 0.8, 'no whole-cell edge');
  for (const code of ['a', 'g', 's', 'd', 'h']) {
    A.paintPixel(painted, g, code.repeat(100), 32);
    const colours = new Map();
    let seamChanges = 0;
    for (let y = 10; y < 310; y++) {
      for (let x = 10; x < 310; x++) {
        const c = colour(x, y);
        colours.set(c, (colours.get(c) || 0) + 1);
      }
      if (colour(159, y) !== colour(160, y)) seamChanges++;
    }
    assert.ok([...colours.values()].filter(n => n > 6000).length >= 3, `${code}: large light, mid and dark patches`);
    assert.ok(seamChanges < 70, `${code}: patches continue through the cell seam`);
  }
});

test('pixel terrain: shore depth ignores checkerboard w/W codes and regional crops include remote shores', () => {
  const g = { cols: 16, rows: 14 },
    terrain = Array.from({ length: g.cols * g.rows }, (_, i) => {
      const x = i % g.cols,
        y = Math.floor(i / g.cols);
      return x > 1 && x < 14 && y > 1 && y < 12 ? ((x + y) % 2 ? 'w' : 'W') : 's';
    }).join(''),
    full = raster(g),
    cached = raster(g),
    fresh = raster(g);
  A.paintPixel(full, g, terrain, 32);
  A.paintPixel(fresh, g, terrain.replaceAll('W', 'w'), 32);
  assert.deepEqual(full.data, fresh.data, 'no depth seams between deep/shallow cell markers');
  // A straight channel has several depth steps inside the same grid cell, plus a single pale rim.
  const channel = raster(g),
    channelTerrain = Array.from({ length: g.cols * g.rows }, (_, i) =>
      i % g.cols >= 2 && i % g.cols < 14 ? 'w' : 's',
    ).join('');
  A.paintPixel(channel, g, channelTerrain, 32);
  const colour = (x, y) =>
      channel.data.subarray((y * channel.width + x) * 4, (y * channel.width + x) * 4 + 3).join(','),
    rim = '163,203,209',
    shore = '105,151,172',
    deep = '45,82,111';
  for (let y = 96; y < 160; y++) {
    const line = Array.from({ length: 48 }, (_, x) => colour(56 + x, y)),
      edge = line.indexOf(rim);
    assert.ok(edge >= 0 && line[edge + 1] !== rim, 'one art-pixel rim');
    assert.equal(line[edge + 1], shore, 'lighter shallow shore inside the rim');
    assert.ok(new Set(line.slice(edge, edge + 28)).size >= 4, 'pixel depth steps within one cell');
    assert.equal(colour(130, y), deep, 'deep centre follows shore distance');
  }
  // Tile-by-tile crops meet on all four sides, including interior water bands.
  for (let y = g.rows - 1; y >= 0; y--)
    for (let x = g.cols - 1; x >= 0; x--) A.paintPixel(cached, g, terrain, 32, { x0: x, y0: y, x1: x, y1: y });
  assert.deepEqual(cached.data, full.data);
  let before = terrain;
  for (const [x, y, code] of [
    [7, 6, 's'],
    [8, 6, 'r'],
    [7, 6, 'g'],
    [7, 6, 'w'],
    [0, 0, 'h'],
    [15, 13, 'g'],
  ]) {
    const i = y * g.cols + x,
      next = before.slice(0, i) + code + before.slice(i + 1);
    A.paintPixel(cached, g, next, 32, A.changed(g, before, next));
    A.paintPixel(fresh, g, next, 32);
    assert.deepEqual(cached.data, fresh.data, `island / inferred substrate / map corner: ${x},${y} -> ${code}`);
    before = next;
  }
});

test('pixel props: shared post-pass gives binary alpha, flat colours and a one-pixel silhouette outline', () => {
  const source = { width: 9, height: 7, data: new Uint8ClampedArray(9 * 7 * 4) };
  for (let y = 2; y <= 4; y++)
    for (let x = 3; x <= 5; x++) {
      const k = (y * 9 + x) * 4;
      source.data.set([140 + x, 100 + y, 61, 255], k);
    }
  source.data.set([60, 30, 10, 50], 0); // a soft shadow is discarded
  const a = P.pixelPostPass(structuredClone(source)),
    b = P.pixelPostPass(structuredClone(source));
  assert.deepEqual(a, b);
  const sample = (x, y) => [...a.data.subarray((y * 9 + x) * 4, (y * 9 + x + 1) * 4)];
  assert.deepEqual(sample(2, 1), [37, 40, 42, 255]);
  assert.deepEqual(sample(1, 1), [0, 0, 0, 0]);
  assert.deepEqual(sample(0, 0), [0, 0, 0, 0]);
  assert.deepEqual(sample(3, 2), sample(5, 4));
  for (let i = 3; i < a.data.length; i += 4) assert.ok(a.data[i] === 0 || a.data[i] === 255);
});

test('pixel props: edits invalidate old and new footprints and overlap order', () => {
  const g = { cols: 20, rows: 20 },
    before = [
      [3, 4, 'bed', 0],
      [3, 4, 'rug', 0],
    ];
  assert.equal(P.changed(g, before, structuredClone(before)), null);
  const moved = [[9, 10, 'bed', 1], before[1]],
    region = P.changed(g, before, moved);
  assert.ok(region.x0 <= 2 && region.y0 <= 3 && region.x1 >= 11 && region.y1 >= 11);
  const removed = P.changed(g, before, []);
  assert.ok(removed.x0 <= 2 && removed.y0 <= 3 && removed.x1 >= 5 && removed.y1 >= 6);
  assert.ok(P.changed(g, before, before.slice().reverse()));
});
