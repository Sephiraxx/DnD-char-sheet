// Checks a batch of pixel spell definitions before it goes into the board.
// Uso: node tools/check-pixel-spells.js fx/spells/board-pixel-spells-01.js [más archivos…]
// 1. Static: syntax, forbidden APIs, every key is a real spell id or 'kind:<archetype>', field types.
// 2. Live: casts every definition in tools/pixel-fx-lab.html (headless Chromium), catches errors and
//    writes a contact sheet to .tmp-test/pixel-check/<file>.png (one row per spell, six moments each).
// Exit code 1 if anything fails. Needs Playwright with Chromium.
const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const vm = require('node:vm');
const { execFileSync } = require('node:child_process');

const ROOT = path.join(__dirname, '..');
const files = process.argv.slice(2);
if (!files.length) {
  console.error('Uso: node tools/check-pixel-spells.js <archivo.js>…');
  process.exit(2);
}
const Spells = require('../board-spells.js');
const ARCHETYPES = [
  'projectile',
  'sphere',
  'cone',
  'strike',
  'aura-instant',
  'aura-persistent',
  'beam',
  'column',
  'cube',
  'wall',
  'touch',
  'buff',
  'heal',
  'summon',
  'teleport',
  'on-hit',
  'line',
  'multi',
  'utility',
];
// Every spell id the board knows, read from the archetype table.
const source = fs.readFileSync(path.join(ROOT, 'board-spells.js'), 'utf8');
const known = new Set();
for (const m of source.matchAll(/classify\(\s*'[a-z-]+',\s*'([^']+)'/g))
  for (const id of m[1].split(' ')) known.add(id);
for (const id of Object.keys(Spells.featureAuras)) known.add(id);
for (const id of Object.keys(Spells.classAbilities)) known.add(id);
// Prefer a spell with an area template, so area archetypes (cube, column…) are drawn at their real size.
const sample = kind => {
  const ids = [...known].filter(id => Spells.kindFor(id) === kind);
  return ids.find(id => Spells.areaFor({ id, level: 3 }, 3)) || ids[0];
};

const FORBIDDEN = [
  [/\bMath\.random\b/, 'Math.random (use kit.hash/kit.noise: frames must be deterministic)'],
  [/\b(fetch|XMLHttpRequest|eval|Function\s*\(|import\s*\(|require\s*\()/, 'network/eval/module loading'],
  [/\b(document|window|localStorage|sessionStorage|indexedDB)\b/, 'DOM or storage access'],
  [/\b(setTimeout|setInterval|requestAnimationFrame)\b/, 'timers (everything is driven by the clock passed in)'],
  [/\bctx\.(filter|shadowBlur)\b/, 'blur/filter (no soft glow in the pixel style)'],
  [/createRadialGradient|createLinearGradient/, 'gradients (no soft glow in the pixel style)'],
  [/globalCompositeOperation\s*=\s*['"]lighter/, 'additive blending (no soft glow in the pixel style)'],
];
// Class-ability batches after 70 draw with the ability kit that batch 70 publishes: load it once for the static pass.
const abilityKit = (() => {
  const box = { BoardPixelFX: { register() {}, lasting() {}, kit: new Proxy({}, { get: () => () => 0 }) } };
  box.globalThis = box;
  vm.runInNewContext(fs.readFileSync(path.join(ROOT, 'fx/spells/board-pixel-spells-70.js'), 'utf8'), box);
  return box.BoardPixelFX.abilityKit;
})();
let failed = false;
const fail = (file, msg) => {
  failed = true;
  console.log(`FALLA ${file}: ${msg}`);
};
const batches = [];
for (const file of files) {
  const full = path.resolve(file);
  const text = fs.readFileSync(full, 'utf8');
  try {
    execFileSync(process.execPath, ['--check', full], { stdio: 'pipe' });
  } catch (e) {
    fail(file, 'sintaxis: ' + String(e.stderr).split('\n').slice(0, 4).join(' '));
    continue;
  }
  // The standard wrapper's `typeof window` check is fine; anything else touching the page is not.
  const body = text.replace(/typeof window !== 'undefined' \? window : globalThis/g, '');
  for (const [re, why] of FORBIDDEN) if (re.test(body)) fail(file, 'usa ' + why);
  const keys = [];
  const sandbox = {
    BoardPixelFX: {
      register(key, def) {
        keys.push([key, def, 'register']);
      },
      lasting(key, def) {
        keys.push([key, def, 'lasting']);
      },
      kit: new Proxy({}, { get: () => () => 0 }),
      abilityKit,
    },
  };
  sandbox.window = undefined;
  sandbox.globalThis = sandbox;
  try {
    vm.runInNewContext(text, sandbox, { filename: file, timeout: 1000 });
  } catch (e) {
    fail(file, 'al cargar: ' + e.message);
    continue;
  }
  if (!keys.length) fail(file, 'no registra ningún conjuro (BoardPixelFX.register/lasting)');
  const seen = new Set();
  for (const [key, def, method] of keys) {
    if (seen.has(`${method}:${key}`)) fail(file, `${key} registrado dos veces con ${method}`);
    seen.add(`${method}:${key}`);
    if (typeof key !== 'string') {
      fail(file, 'el id debe ser un string');
      continue;
    }
    const kind = key.startsWith('kind:') ? key.slice(5) : null;
    if (kind ? !ARCHETYPES.includes(kind) : !known.has(key))
      fail(file, `${key} no es un conjuro ni un arquetipo del tablero`);
    if (!def || typeof def !== 'object') {
      fail(file, `${key}: la definición no es un objeto`);
      continue;
    }
    for (const fn of ['air', 'ground', 'linger', 'lingerAir', 'fog', 'beats', 'end', 'flash', 'reach'])
      if (def[fn] != null && typeof def[fn] !== 'function') fail(file, `${key}.${fn} debe ser una función`);
    if (method === 'lasting') {
      for (const field of Object.keys(def))
        if (!['linger', 'lingerAir', 'fog'].includes(field)) fail(file, `${key}: lasting no admite ${field}`);
      if (!def.linger && !def.lingerAir && !def.fog) fail(file, `${key}: necesita linger, lingerAir o fog`);
    } else if (!def.air && !def.ground) fail(file, `${key}: necesita air o ground`);
    for (const n of ['travel', 'decal'])
      if (def[n] != null && typeof def[n] !== 'function' && !(Number.isFinite(def[n]) && def[n] >= 0 && def[n] <= 4000))
        fail(file, `${key}.${n} fuera de rango`);
  }
  batches.push({ file, full, keys: [...new Set(keys.map(([key]) => key))].filter(key => typeof key === 'string') });
}

function serve() {
  const types = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.png': 'image/png' };
  const server = http.createServer((req, res) => {
    const pathname = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    const file = path.join(ROOT, pathname);
    if (!file.startsWith(ROOT) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) {
      res.writeHead(404);
      return res.end();
    }
    res.writeHead(200, { 'content-type': types[path.extname(file)] || 'application/octet-stream' });
    fs.createReadStream(file).pipe(res);
  });
  return new Promise(ok => server.listen(0, '127.0.0.1', () => ok(server)));
}

(async () => {
  if (!batches.length) process.exit(1);
  const { chromium } = require('playwright');
  const server = await serve();
  const browser = await chromium.launch();
  const out = path.join(ROOT, '.tmp-test/pixel-check');
  fs.mkdirSync(out, { recursive: true });
  for (const batch of batches) {
    const page = await browser.newPage({ viewport: { width: 1500, height: 1000 }, deviceScaleFactor: 1 });
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    page.on('console', m => /BoardPixelFX/.test(m.text()) && errors.push(m.text()));
    await page.goto(`http://127.0.0.1:${server.address().port}/tools/pixel-fx-lab.html`);
    // Wrap the kit before loading the batch: destructured helpers in cast and lasting hooks share these checks.
    await page.evaluate(() => {
      const kit = BoardPixelFX.kit;
      window.pixelCheck = { dots: 0, oversized: false };
      const dot = kit.dot;
      kit.dot = (...args) => {
        pixelCheck.dots++;
        return dot(...args);
      };
      const sprite = kit.sprite;
      kit.sprite = (...args) => {
        const [, w, h] = args;
        if (!Number.isFinite(w) || !Number.isFinite(h) || w < 1 || h < 1 || w > 4096 || h > 4096)
          pixelCheck.oversized = true;
        return sprite(...args);
      };
    });
    await page.addScriptTag({ path: batch.full });
    await page.waitForTimeout(1200);
    const rows = [];
    for (const key of batch.keys) {
      const id = key.startsWith('kind:') ? sample(key.slice(5)) : key;
      // A "kind:" fallback is cast as a made-up spell of that kind (with a real one's area), since most real
      // spells now have their own art and would show that instead.
      const cast = key.startsWith('kind:')
        ? { id: 'fallback-' + key.slice(5), kind: key.slice(5), areaFrom: id }
        : { id };
      if (!id) {
        fail(batch.file, `${key}: no hay ningún conjuro de ese arquetipo para probar`);
        continue;
      }
      const total = await page.evaluate(c => {
        lab.at(0);
        const id = c.id;
        const spell = c.kind ? { id, kind: c.kind, area: lab.areaOf({ id: c.areaFrom, level: 3 }) } : { id };
        // Every listed id stays 5 s so separately registered and fallback lasting hooks get exercised too.
        lab.fire({ ...spell, element: 'magic', level: 3, lingerMs: 5000 });
        const event = lab.boards[1].events[0];
        const def = ['ground', 'air', 'fog'].some(layer => BoardPixelFX.lingers(event, layer));
        const t = BoardSpellFX.phase(event, 0, false);
        const timing = BoardPixelFX.timing(event);
        return { total: 300 + timing.travel + timing.impact, handled: BoardPixelFX.handles(event), lasting: !!def, t };
      }, cast);
      if (!total.handled) fail(batch.file, `${key}: el tablero no lo toma (¿id o arquetipo?)`);
      if (total.total > 3200) fail(batch.file, `${key}: dura ${Math.round(total.total)} ms (máximo 3200)`);
      const shots = [];
      // Lasting spells: the last two shots fall in the lingering phase (and Spiritual Weapon's swing).
      const moments = total.lasting
        ? [0.15, 0.4, 0.65, 0.9].map(k => total.total * k).concat([total.total + 900, total.total + 1900])
        : [0.12, 0.3, 0.45, 0.6, 0.75, 0.92].map(k => total.total * k);
      for (const at of moments) {
        const metrics = await page.evaluate(t => {
          pixelCheck.dots = 0;
          lab.at(t);
          return { ...pixelCheck };
        }, Math.round(at));
        if (metrics.dots > 600) fail(batch.file, `${key}: ${metrics.dots} dot calls en un frame (máximo 600)`);
        if (metrics.oversized) fail(batch.file, `${key}: sprite fuera de tamaño (1–4096 px por lado)`);
        const shot = await page.locator('#new').screenshot();
        await page.evaluate(t => lab.at(t), Math.round(at));
        const repeat = await page.locator('#new').screenshot();
        if (!shot.equals(repeat)) fail(batch.file, `${key}: frame no determinista a ${Math.round(at)} ms`);
        shots.push(shot);
      }
      const broken = await page.evaluate(id => BoardPixelFX.failed.has(id), cast.id);
      if (broken) fail(batch.file, `${key}: lanzó una excepción al dibujar (ver consola)`);
      rows.push({ key, id, shots, ms: Math.round(total.total) });
      console.log(`ok    ${key}${key !== id ? ` (probado con ${id})` : ''} · ${Math.round(total.total)} ms`);
    }
    for (const e of errors) fail(batch.file, e);
    // Contact sheet: compose in the page so no image library is needed here. Large batches are split into parts
    // of 20 rows (name-2.png, name-3.png…) so the page never holds too many frames at once.
    for (let part = 0; part * 20 < rows.length; part++) {
      const sheet = await page.evaluate(
        async rows => {
          const scale = 0.32,
            w = 832 * scale,
            h = 512 * scale,
            label = 18;
          const c = document.createElement('canvas');
          c.width = w * 6;
          c.height = rows.length * (h + label);
          const g = c.getContext('2d');
          g.fillStyle = '#111';
          g.fillRect(0, 0, c.width, c.height);
          for (const [r, row] of rows.entries()) {
            g.fillStyle = '#ffd27a';
            g.font = '13px system-ui';
            g.fillText(`${row.key}  ·  ${row.ms} ms`, 6, r * (h + label) + 13);
            for (const [i, b64] of row.shots.entries()) {
              const img = new Image();
              img.src = 'data:image/png;base64,' + b64;
              await img.decode();
              g.drawImage(img, i * w, r * (h + label) + label, w, h);
            }
          }
          return c.toDataURL('image/png').split(',')[1];
        },
        rows.slice(part * 20, part * 20 + 20).map(r => ({ ...r, shots: r.shots.map(s => s.toString('base64')) })),
      );
      const name = path.basename(batch.file, '.js') + (part ? '-' + (part + 1) : '') + '.png';
      fs.writeFileSync(path.join(out, name), Buffer.from(sheet, 'base64'));
      console.log(`hoja de contacto: ${path.relative(ROOT, path.join(out, name))}`);
    }
    await page.close();
  }
  await browser.close();
  server.close();
  console.log(failed ? 'Hay fallas.' : 'Todo bien.');
  process.exit(failed ? 1 : 0);
})();
