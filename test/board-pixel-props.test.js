const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { spawnSync } = require('node:child_process');
const { inspect } = require('../tools/check-pixel-props.js');
const ROOT = path.resolve(__dirname, '..');
fs.mkdirSync(path.join(ROOT, '.tmp-test'), { recursive: true });
// The live checks need Playwright's Chromium: the CI `browser` job installs it, the plain `check` job doesn't.
const hasPlaywright = (() => {
  try {
    require.resolve('playwright');
    return true;
  } catch {
    return false;
  }
})();
function setup(examples = false) {
  const g = vm.createContext({});
  vm.runInContext(
    `
    class OffscreenCanvas {
      constructor(w, h) { this.width = w; this.height = h; }
      getContext() {
        const c = this;
        return new Proxy({
          createImageData: (w,h) => ({width:w,height:h,data:new Uint8ClampedArray(w*h*4)}),
          getImageData: (x,y,w,h) => ({width:w,height:h,data:new Uint8ClampedArray(w*h*4)}),
          createLinearGradient: () => ({addColorStop(){}}),
          createRadialGradient: () => ({addColorStop(){}}),
          putImageData(img) { c.image = img; },
        }, { get: (o,k) => o[k] || (()=>{}) });
      }
    }
    globalThis.OffscreenCanvas = OffscreenCanvas;
  `,
    g,
  );
  for (const f of ['board-props.js', 'board-pixel-props.js', ...(examples ? ['board-pixel-props-00.js'] : [])])
    vm.runInContext(fs.readFileSync(path.join(ROOT, f), 'utf8'), g);
  return { g, P: g.BoardProps, A: g.BoardPixelProps };
}
const rgba = (img, x, y) => [...img.data.slice((y * img.width + x) * 4, (y * img.width + x) * 4 + 4)];

test('pixel prop registry validates ids/contracts/duplicates and caches each quarter turn', () => {
  const { A, P } = setup();
  let calls = 0,
    scene;
  const draw = (s, k) => {
    calls++;
    scene = s;
    k.rect(10, 12, 4, 3, k.palettes.woodLight[2]);
  };
  assert.throws(() => A.register('unknown', { draw }), /desconocido/);
  assert.throws(() => A.register('toString', { draw }), /desconocido/);
  assert.throws(() => A.register('table2', {}), /draw/);
  A.register('table2', { draw });
  assert.throws(() => A.register('table2', { draw }), /repetido/);
  assert.equal(A.has('table2'), true);
  assert.equal(A.sprite('barrel'), null);
  const a = A.sprite('table2', 0),
    b = A.sprite('table2', 1);
  assert.equal(A.sprite('table2', 4), a);
  assert.equal(A.sprite('table2', 5), b);
  assert.equal(calls, 2);
  assert.deepEqual([a.width, a.height, b.width, b.height], [70, 38, 38, 70]);
  assert.deepEqual(
    [scene.w, scene.h, scene.W, scene.H, scene.margin, scene.id, scene.light],
    [2, 1, 70, 38, 3, 'table2', P.get('table2').light],
  );
  assert.equal(Object.isFrozen(scene), true);
  assert.equal(typeof scene.seed, 'number');
});

test('rotation precedes a one-pixel outline, while raised shadows keep their world direction', () => {
  const { A } = setup();
  A.register('rug', {
    draw(s, k) {
      k.px(8, 10, '#abcdef');
    },
  });
  A.register('table2', {
    draw(s, k) {
      k.px(8, 10, '#abcdef');
    },
  });
  for (const rot of [0, 1, 2, 3]) {
    const flat = A.render('rug', rot),
      raised = A.render('table2', rot);
    for (const [img, W, H, shadow] of [
      [flat, 102, 70, false],
      [raised, 70, 38, true],
    ]) {
      const [x, y] =
        rot === 0 ? [8, 10] : rot === 1 ? [H - 1 - 10, 8] : rot === 2 ? [W - 1 - 8, H - 1 - 10] : [10, W - 1 - 8];
      assert.deepEqual(rgba(img, x, y), [171, 205, 239, 255]);
      for (let dy = -1; dy <= 1; dy++)
        for (let dx = -1; dx <= 1; dx++) if (dx || dy) assert.deepEqual(rgba(img, x + dx, y + dy), [37, 40, 42, 255]);
      assert.deepEqual(rgba(img, x + 2, y + 2), shadow ? [52, 53, 46, 255] : [0, 0, 0, 0]);
      assert.equal([...img.data].filter((v, i) => i % 4 === 3 && v).length, shadow ? 10 : 9);
    }
  }
});

test('examples and the complete kit produce deterministic, bounded, binary-alpha pixels', () => {
  const { A, P } = setup(true);
  for (const id of ['barrel', 'table2'])
    for (const rot of [0, 1, 2, 3]) {
      const a = A.render(id, rot),
        b = A.render(id, rot);
      assert.deepEqual(a, b);
      const [w, h] = P.footprint(id, rot);
      assert.deepEqual([a.width, a.height], [w * 32 + 6, h * 32 + 6]);
      assert.ok(a.data.some((v, i) => i % 4 === 3 && v));
      assert.ok(a.data.every((v, i) => i % 4 !== 3 || v === 0 || v === 255));
    }
  A.register('rug', {
    draw(s, k) {
      assert.equal(Object.isFrozen(k), true);
      for (const ramp of Object.values(k.palettes)) assert.equal(ramp.length, 5);
      k.planks(6, 6, 12, 10);
      k.planks(20, 6, 12, 10, k.palettes.woodDark, true);
      k.stoneBlock(34, 6, 12, 10);
      k.metalBand(48, 6, 12, 5);
      k.cloth(62, 6, 12, 10);
      k.glow(12, 35, 3);
      k.poly(
        [
          [25, 25],
          [32, 25],
          [29, 32],
        ],
        k.palettes.bone[3],
      );
      k.ellipse(45, 32, 5, 3, k.palettes.water[3], 1);
      assert.equal(k.shade(k.palettes.fire[2], 1), k.palettes.fire[3]);
      assert.equal(k.hash(1, 2, s.seed), k.hash(1, 2, s.seed));
      assert.equal(k.noise(1.5, 2.5, s.seed), k.noise(1.5, 2.5, s.seed));
    },
  });
  assert.deepEqual(A.render('rug'), A.render('rug'));
});

test('pixel routing shares registered sprites across paint/preview/thumb and preserves interim/vector fallback', () => {
  const { A, P, g } = setup();
  const images = [],
    ctx = {
      save() {},
      restore() {},
      drawImage(img) {
        images.push(img);
      },
      translate() {},
      rotate() {},
    };
  const interim = P.interimSprite('barrel');
  P.drawOne(ctx, 32, [0, 0, 'barrel', 0], true);
  assert.equal(images.pop(), interim);
  A.register('barrel', {
    draw(s, k) {
      k.rect(8, 8, 8, 8, k.palettes.woodLight[2]);
    },
  });
  const sprite = A.sprite('barrel');
  P.drawOne(ctx, 32, [0, 0, 'barrel', 0], true);
  assert.equal(images.pop(), sprite, 'late registration replaces a cached interim sprite');
  P.paint(ctx, [[0, 0, 'barrel', 0]], 32, true);
  assert.equal(images.pop(), sprite);
  P.thumb({ getContext: () => ctx, style: {} }, 'barrel', 44, true);
  assert.equal(images.pop(), sprite);
  let vectors = 0;
  P.get('barrel').draw = () => vectors++;
  P.drawOne(ctx, 32, [0, 0, 'barrel', 0], false);
  P.thumb({ getContext: () => ctx, style: {} }, 'barrel', 44, false);
  assert.equal(vectors, 2);
  g.BoardPixelProps = undefined;
  P.drawOne(ctx, 32, [0, 0, 'barrel', 0], true);
  assert.equal(images.pop(), interim);
});

test('checker rejects forbidden APIs, missing/duplicate ids, syntax and bad definitions', () => {
  const dir = fs.mkdtempSync(path.join(ROOT, '.tmp-test/pixel-props-static-'));
  try {
    const a = path.join(dir, 'a.js'),
      b = path.join(dir, 'b.js');
    fs.writeFileSync(a, `BoardPixelProps.register('barrel', {draw(){}});`);
    fs.writeFileSync(b, `BoardPixelProps.register('barrel', {draw(){}});`);
    assert.match(inspect([a, b]).errors.join(' '), /repetido/);
    for (const code of [
      'Math.random()',
      'Date.now()',
      "document.createElement('canvas')",
      "fetch('x')",
      'setTimeout(()=>{},1)',
      "ctx.filter='blur(2px)'",
    ]) {
      fs.writeFileSync(a, `BoardPixelProps.register('barrel', {draw(){ ${code}; }});`);
      assert.match(inspect([a]).errors.join(' '), /usa/);
    }
    for (const [source, pattern] of [
      ["BoardPixelProps.register('bad', {draw(){}})", /desconocido/],
      ["BoardPixelProps.register('barrel', {})", /draw/],
      ['(', /Unexpected/],
      ['const a=1;', /ningún/],
    ]) {
      fs.writeFileSync(a, source);
      assert.match(inspect([a]).errors.join(' '), pattern);
    }
    const cli = spawnSync(process.execPath, ['tools/check-pixel-props.js', a], {
      cwd: ROOT,
      encoding: 'utf8',
      timeout: 15000,
    });
    assert.equal(cli.status, 1);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test(
  'checker exits 1 on live overflow, empty art, nondeterminism and slow rendering',
  { timeout: 30000, skip: !hasPlaywright && 'Playwright no está instalado' },
  () => {
    const dir = fs.mkdtempSync(path.join(ROOT, '.tmp-test/pixel-props-live-'));
    try {
      const file = path.join(dir, 'bad.js');
      fs.writeFileSync(
        file,
        `
      BoardPixelProps.register('barrel', {draw(s,k){k.px(-1,0,'#ffffff');}});
      let n=0;
      BoardPixelProps.register('table2', {draw(s,k){k.px(8 + (n++ % 2),8,'#ffffff');}});
      BoardPixelProps.register('chair', {draw(){}});
      BoardPixelProps.register('bench', {draw(s,k){let v=0; for(let i=0;i<10000000;i++) v+=Math.sin(i); k.px(10,10,v > -1e9 ? '#ffffff' : '#000000');}});
    `,
      );
      const cli = spawnSync(process.execPath, ['tools/check-pixel-props.js', file], {
        cwd: ROOT,
        encoding: 'utf8',
        timeout: 25000,
      });
      assert.equal(cli.status, 1, cli.stderr);
      assert.match(cli.stderr, /fuera del sprite/);
      assert.match(cli.stderr, /no determinista/);
      assert.match(cli.stderr, /vacío/);
      assert.match(cli.stderr, /máximo 100 ms/);
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  },
);

test('every board entry point and the offline cache load the registry after the catalog', () => {
  for (const file of ['board.html', 'dm.html', 'board-player.js']) {
    const src = fs.readFileSync(path.join(ROOT, file), 'utf8');
    assert.ok(src.indexOf('board-props.js') < src.indexOf('board-pixel-props.js'));
    assert.ok(src.indexOf('board-pixel-props.js') < src.indexOf('board-pixel-props-00.js'));
    assert.ok(src.indexOf('board-pixel-props-00.js') < src.indexOf('board.js'));
  }
  assert.match(fs.readFileSync(path.join(ROOT, 'app.html'), 'utf8'), /board-player\.js/);
  const sw = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8');
  for (const file of ['board-pixel-props.js', 'board-pixel-props-00.js']) assert.ok(sw.includes(`'./${file}'`));
});

test('batch 06 passes static inspection, renders deterministically without drop shadow, and is wired everywhere', () => {
  const batchPath = path.join(ROOT, 'board-pixel-props-06.js');
  const staticCheck = inspect([batchPath]);
  assert.deepEqual(staticCheck.errors, []);
  assert.deepEqual(staticCheck.batches[0].ids, ['snare-rune', 'snare-rune-spent', 'tripwire', 'infernal-writ']);

  const { A, P, g } = setup();
  vm.runInContext(fs.readFileSync(batchPath, 'utf8'), g);
  for (const id of ['snare-rune', 'snare-rune-spent', 'tripwire', 'infernal-writ']) {
    assert.equal(A.has(id), true, id);
    assert.equal(P.get(id).flat, true, id);
    for (const rot of [0, 1, 2, 3]) {
      const a = A.render(id, rot),
        b = A.render(id, rot);
      assert.deepEqual(a, b, `${id} rot ${rot}`);
      assert.deepEqual([a.width, a.height], [38, 38], `${id} rot ${rot}`);
      assert.ok(
        a.data.some((v, i) => i % 4 === 3 && v),
        `${id} rot ${rot} non-empty`,
      );
      assert.ok(
        a.data.every((v, i) => i % 4 !== 3 || v === 0 || v === 255),
        `${id} rot ${rot} binary alpha`,
      );
      for (let i = 0; i < a.data.length; i += 4) {
        if (a.data[i + 3] === 255) {
          assert.ok(
            !(a.data[i] === 52 && a.data[i + 1] === 53 && a.data[i + 2] === 46),
            `${id} rot ${rot} must not have raised drop shadow`,
          );
        }
      }
    }
  }

  for (const file of ['board.html', 'dm.html', 'board-player.js']) {
    const src = fs.readFileSync(path.join(ROOT, file), 'utf8');
    assert.ok(src.indexOf('board-pixel-props.js') < src.indexOf('board-pixel-props-06.js'), file);
    assert.ok(src.indexOf('board-pixel-props-06.js') < src.indexOf('board.js'), file);
  }
  const sw = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8');
  assert.ok(sw.includes(`'./board-pixel-props-06.js'`));
});

test('batch 07 passes static inspection, renders green-flames deterministically with shadow and ramp, and is wired everywhere', () => {
  const batchPath = path.join(ROOT, 'board-pixel-props-07.js');
  const staticCheck = inspect([batchPath]);
  assert.deepEqual(staticCheck.errors, []);
  assert.deepEqual(staticCheck.batches[0].ids, ['green-flames']);

  const { A, P, g } = setup();
  vm.runInContext(fs.readFileSync(batchPath, 'utf8'), g);
  assert.equal(A.has('green-flames'), true);
  assert.equal(P.get('green-flames').flat, false);
  const expectedColors = [
    [31, 92, 46],
    [46, 204, 113],
    [141, 255, 176],
    [233, 255, 224],
  ];
  for (const rot of [0, 1, 2, 3]) {
    const a = A.render('green-flames', rot),
      b = A.render('green-flames', rot);
    assert.deepEqual(a, b, `green-flames rot ${rot}`);
    assert.deepEqual([a.width, a.height], [38, 38], `green-flames rot ${rot}`);
    assert.ok(
      a.data.some((v, i) => i % 4 === 3 && v),
      `green-flames rot ${rot} non-empty`,
    );
    assert.ok(
      a.data.every((v, i) => i % 4 !== 3 || v === 0 || v === 255),
      `green-flames rot ${rot} binary alpha`,
    );
    let hasShadow = false;
    const seen = expectedColors.map(() => false);
    for (let i = 0; i < a.data.length; i += 4) {
      if (a.data[i + 3] !== 255) continue;
      if (a.data[i] === 52 && a.data[i + 1] === 53 && a.data[i + 2] === 46) hasShadow = true;
      expectedColors.forEach(([r, gr, bl], idx) => {
        if (a.data[i] === r && a.data[i + 1] === gr && a.data[i + 2] === bl) seen[idx] = true;
      });
    }
    assert.ok(hasShadow, `green-flames rot ${rot} must have raised drop shadow`);
    assert.ok(seen.every(Boolean), `green-flames rot ${rot} must include all green fire ramp tones`);
  }

  for (const file of ['board.html', 'dm.html', 'board-player.js']) {
    const src = fs.readFileSync(path.join(ROOT, file), 'utf8');
    assert.ok(src.indexOf('board-pixel-props.js') < src.indexOf('board-pixel-props-07.js'), file);
    assert.ok(src.indexOf('board-pixel-props-07.js') < src.indexOf('board.js'), file);
  }
  const sw = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8');
  assert.ok(sw.includes(`'./board-pixel-props-07.js'`));
});

test('batch 08 passes static inspection, renders pirate ship props deterministically, and is wired everywhere', () => {
  const batchPath = path.join(ROOT, 'board-pixel-props-08.js');
  const staticCheck = inspect([batchPath]);
  assert.deepEqual(staticCheck.errors, []);
  assert.deepEqual(staticCheck.batches[0].ids, ['sealed-chest', 'river-chain', 'boarding-plank']);

  const { A, P, g } = setup();
  vm.runInContext(fs.readFileSync(batchPath, 'utf8'), g);
  assert.equal(P.get('sealed-chest').flat, false);
  assert.equal(P.get('river-chain').flat, true);
  assert.equal(P.get('boarding-plank').flat, true);

  const sealColors = [
    [46, 134, 193],
    [102, 194, 240],
    [207, 244, 255],
  ];
  for (const id of ['sealed-chest', 'river-chain', 'boarding-plank']) {
    assert.equal(A.has(id), true, id);
    const isFlat = P.get(id).flat;
    for (const rot of [0, 1, 2, 3]) {
      const a = A.render(id, rot),
        b = A.render(id, rot);
      assert.deepEqual(a, b, `${id} rot ${rot}`);
      assert.deepEqual([a.width, a.height], [38, 38], `${id} rot ${rot}`);
      assert.ok(
        a.data.some((v, i) => i % 4 === 3 && v),
        `${id} rot ${rot} non-empty`,
      );
      assert.ok(
        a.data.every((v, i) => i % 4 !== 3 || v === 0 || v === 255),
        `${id} rot ${rot} binary alpha`,
      );
      let hasShadow = false;
      const seenSeal = sealColors.map(() => false);
      for (let i = 0; i < a.data.length; i += 4) {
        if (a.data[i + 3] !== 255) continue;
        if (a.data[i] === 52 && a.data[i + 1] === 53 && a.data[i + 2] === 46) hasShadow = true;
        if (id === 'sealed-chest') {
          sealColors.forEach(([r, gr, bl], idx) => {
            if (a.data[i] === r && a.data[i + 1] === gr && a.data[i + 2] === bl) seenSeal[idx] = true;
          });
        }
      }
      assert.equal(hasShadow, !isFlat, `${id} rot ${rot} shadow expectation`);
      if (id === 'sealed-chest') assert.ok(seenSeal.every(Boolean), `sealed-chest rot ${rot} blue seal tones`);
    }
  }

  for (const file of ['board.html', 'dm.html', 'board-player.js']) {
    const src = fs.readFileSync(path.join(ROOT, file), 'utf8');
    assert.ok(src.indexOf('board-pixel-props-07.js') < src.indexOf('board-pixel-props-08.js'), file);
    assert.ok(src.indexOf('board-pixel-props-08.js') < src.indexOf('board.js'), file);
  }
  const sw = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8');
  assert.ok(sw.indexOf(`'./board-pixel-props-07.js'`) < sw.indexOf(`'./board-pixel-props-08.js'`));
});
