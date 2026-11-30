// Reproducible editor evidence: node tools/miniature-front-view.js (Playwright + headless Chromium).
// Exercises real pointer strokes and saves .tmp-test/minis/front-view.png, plus the source sheet.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');
const { chromium } = require('playwright');

const root = path.resolve(__dirname, '..');
const output = path.join(root, '.tmp-test/minis');
const types = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.json': 'application/json',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2',
  '.webmanifest': 'application/manifest+json',
};
const server = http.createServer((req, res) => {
  const file = path.resolve(root, '.' + decodeURIComponent(new URL(req.url, 'http://local').pathname));
  if (!file.startsWith(root + path.sep) || !fs.existsSync(file) || !fs.statSync(file).isFile()) {
    res.writeHead(404);
    return res.end();
  }
  res.writeHead(200, { 'content-type': types[path.extname(file)] || 'application/octet-stream' });
  fs.createReadStream(file).pipe(res);
});

async function main() {
  fs.mkdirSync(output, { recursive: true });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const base = `http://127.0.0.1:${server.address().port}/`;
  const browser = await chromium.launch({ headless: true });
  try {
    const context = await browser.newContext({
      viewport: { width: 1280, height: 1100 },
      deviceScaleFactor: 1,
      serviceWorkers: 'block',
    });
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.route('**/config.js', route =>
      route.fulfill({ contentType: 'application/javascript', body: 'window.CLOUD_CONFIG = {};' }),
    );
    await page.goto(base + 'app.html');
    await page.waitForFunction(() => window.CharacterStorage && window.Rules);
    const fixture = JSON.parse(fs.readFileSync(path.join(root, 'test/fixtures/wizard-3.json'), 'utf8'));
    fixture.class = 'fighter';
    fixture.miniature = {
      race: 'human',
      facing: 0,
      outfit: 'tunic',
      gear: 'sword',
      offhand: 'shield',
      hair: 'shorn',
      headwear: 'none',
    };
    await page.evaluate(state => {
      const id = CharacterStorage.add(Rules.validate(state));
      localStorage.setItem('dnd-party-active-v1', id);
    }, fixture);
    await page.goto(base + 'app.html?abrir#character');
    await page.getByRole('button', { name: 'Editar miniatura', exact: true }).first().click();
    const canvas = page.locator('#mini-preview');
    const fighterColors = await page
      .locator('#dialog-form')
      .evaluate(form =>
        Object.fromEntries(['cloth', 'headColor', 'accent'].map(key => [key, form.elements[key].value])),
      );
    const settle = () =>
      page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
    const facing = async value => {
      await page.locator('[name=facing]').fill(String(value));
      await settle();
    };
    const view = async value => {
      await page.locator(`[data-mini-view=${value}]`).click();
      await settle();
      assert.equal(await page.locator(`[data-mini-view=${value}]`).getAttribute('aria-pressed'), 'true');
    };
    const snapshot = async () => {
      await settle();
      return canvas.evaluate(c => c.toDataURL());
    };
    const cells = [];
    const capture = async (title, detail = '', board = false) => {
      await settle();
      const stand = page.locator('.mini-stand');
      await stand.scrollIntoViewIfNeeded();
      const clip = await stand.evaluate(el => {
        const rect = el.getBoundingClientRect();
        const end = el.querySelector('[data-mini-view]').parentElement.getBoundingClientRect();
        return { x: rect.x, y: rect.y, width: rect.width, height: end.bottom - rect.top + 4 };
      });
      const image = await page.screenshot({ clip });
      cells.push({ title, detail, board, image: image.toString('base64') });
    };
    assert.equal(await page.locator('[data-mini-view=front]').getAttribute('aria-pressed'), 'true');
    // Three real editor appearances, three front facings and the original tabletop camera.
    for (const [race, hood, label] of [
      ['human', false, 'Guerrero humano'],
      ['dwarf', false, 'Enano'],
      ['human', true, 'Figura encapuchada'],
    ]) {
      await page.getByLabel('Raza de la miniatura').selectOption(race);
      if (hood) await page.getByRole('button', { name: 'Usar atuendo encapuchado' }).click();
      await view('front');
      for (const angle of [0, 90, 180]) {
        await facing(angle);
        await capture(`${label} · De frente · ${angle}°`);
      }
      await facing(0);
      await view('tabletop');
      await capture(`${label} · Desde arriba · 0°`);
      // Both cameras support face zoom and the existing ±45° buttons.
      for (const camera of ['front', 'tabletop']) {
        await view(camera);
        const body = await snapshot();
        await page.getByRole('button', { name: 'Acercar al rostro' }).click();
        assert.notEqual(await snapshot(), body);
        await page.getByRole('button', { name: 'Acercar al rostro' }).click();
        assert.equal(await snapshot(), body);
        await page.locator('[data-mini-rotate="45"]').click();
        assert.equal(await page.locator('[name=facing]').inputValue(), '45');
        await page.locator('[data-mini-rotate="-45"]').click();
        assert.equal(await snapshot(), body);
      }
    }
    // Return to an unobstructed human back and draw one horizontal stroke through actual UI events.
    await page.getByLabel('Raza de la miniatura').selectOption('human');
    await page.locator('[name=outfit]').selectOption('tunic');
    await page.locator('[name=headwear]').selectOption('none');
    for (const [key, color] of Object.entries(fighterColors)) await page.locator(`[name=${key}]`).fill(color);
    await view('front');
    await facing(180);
    await page.getByRole('button', { name: 'Pintar', exact: true }).click();
    await page.locator('[data-mini-paint-color]').fill('#ff00ff');
    await settle();
    const original = await snapshot();
    await canvas.scrollIntoViewIfNeeded();
    const stripe = await canvas.evaluate(preview => {
      const values = Object.fromEntries(new FormData(document.getElementById('dialog-form')));
      const mini = Miniatures.clean({ ...values, height: Number(values.height), facing: Number(values.facing) });
      const c = document.createElement('canvas');
      c.width = c.height = 360;
      const p = Miniatures.drawPixel(c.getContext('2d'), mini, 360, { view: 'front' });
      const f = p.figure;
      const rows = new Map();
      f.miniSurface.hits.forEach((hit, i) => {
        if (hit?.[0] !== 'torso.tunic.body:0' || hit[1] < 128 || hit[1] >= 256) return;
        const y = Math.floor(i / f.width);
        if (!rows.has(y)) rows.set(y, []);
        rows.get(y).push(i % f.width);
      });
      const entries = [...rows].sort((a, b) => a[0] - b[0]);
      const [y, xs] = entries[Math.floor(entries.length / 2)];
      const rect = preview.getBoundingClientRect();
      const fit = Math.min(rect.width / 360, rect.height / 360);
      const target = x => ({
        x: rect.left + (rect.width - 360 * fit) / 2 + (p.x + (x - p.left + 0.5) * p.scale) * fit,
        y: rect.top + (rect.height - 360 * fit) / 2 + (p.y + (y - p.top + 0.5) * p.scale) * fit,
        px: p.x + (x - p.left + 0.5) * p.scale,
        py: p.y + (y - p.top + 0.5) * p.scale,
      });
      return { start: target(xs[0]), end: target(xs.at(-1)), count: xs.length };
    });
    assert.ok(stripe.count >= 3);
    await page.mouse.move(stripe.start.x, stripe.start.y);
    await page.mouse.down();
    // One move intentionally checks interpolation across multiple art pixels.
    await page.mouse.move(stripe.end.x, stripe.end.y);
    await page.mouse.up();
    const painted = await snapshot();
    assert.notEqual(painted, original);
    const pointCount = () => page.locator('[data-mini-paint-count]').innerText();
    assert.equal(parseInt(await pointCount(), 10), stripe.count);
    assert.equal(await page.locator('[data-mini-used-colors] [data-mini-ink="#ff00ff"]').count(), 1);
    await capture('Espalda pintada · De frente · 180°', await pointCount());
    await page.getByRole('button', { name: 'Deshacer', exact: true }).click();
    assert.equal(await snapshot(), original);
    await view('tabletop');
    await page.getByRole('button', { name: 'Rehacer', exact: true }).click();
    await settle();
    const magenta = selector =>
      page.locator(selector).evaluate(c => {
        const data = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
        let count = 0;
        for (let i = 0; i < data.length; i += 4)
          if (data[i] === 255 && data[i + 1] === 0 && data[i + 2] === 255) count++;
        return count;
      });
    assert.ok(await magenta('#mini-preview'), 'front stroke projects onto the tabletop camera');
    await capture('Misma pintura · Desde arriba · 180°', await pointCount());
    const paintedTabletop = await snapshot();
    await canvas.scrollIntoViewIfNeeded();
    const tabletopTarget = await canvas.evaluate(c => {
      const data = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
      let index = -1;
      for (let i = 0; i < data.length; i += 4)
        if (data[i] === 255 && data[i + 1] === 0 && data[i + 2] === 255) {
          index = i / 4;
          break;
        }
      if (index < 0) throw Error('No se encontró la pintura compartida.');
      const rect = c.getBoundingClientRect();
      const fit = Math.min(rect.width / c.width, rect.height / c.height);
      return {
        x: rect.left + (rect.width - c.width * fit) / 2 + ((index % c.width) + 0.5) * fit,
        y: rect.top + (rect.height - c.height * fit) / 2 + (Math.floor(index / c.width) + 0.5) * fit,
      };
    });
    await page.getByRole('button', { name: 'Goma', exact: true }).click();
    await page.mouse.click(tabletopTarget.x, tabletopTarget.y);
    await settle();
    assert.ok(parseInt(await pointCount(), 10) < stripe.count, 'tabletop eraser removes shared surface points');
    await page.getByRole('button', { name: 'Deshacer', exact: true }).click();
    assert.equal(await snapshot(), paintedTabletop);
    await page.getByRole('button', { name: 'Lápiz', exact: true }).click();
    await page.locator('[data-mini-paint-color]').fill('#00ffff');
    await page.mouse.click(tabletopTarget.x, tabletopTarget.y);
    assert.notEqual(await snapshot(), paintedTabletop, 'tabletop pencil replaces the existing colour');
    await page.getByRole('button', { name: 'Deshacer', exact: true }).click();
    assert.equal(await snapshot(), paintedTabletop);
    await page.locator('[data-mini-paint-color]').fill('#ff00ff');
    await view('front');
    assert.equal(await snapshot(), painted);
    await page.getByRole('button', { name: 'Goma', exact: true }).click();
    await canvas.scrollIntoViewIfNeeded();
    const erase = await canvas.evaluate((c, point) => {
      const rect = c.getBoundingClientRect();
      const fit = Math.min(rect.width / c.width, rect.height / c.height);
      return {
        x: rect.left + (rect.width - c.width * fit) / 2 + point.px * fit,
        y: rect.top + (rect.height - c.height * fit) / 2 + point.py * fit,
      };
    }, stripe.start);
    await page.mouse.click(erase.x, erase.y);
    await settle();
    assert.equal(parseInt(await pointCount(), 10), stripe.count - 1);
    await page.getByRole('button', { name: 'Deshacer', exact: true }).click();
    assert.equal(await snapshot(), painted);
    await view('tabletop');
    await page.getByRole('button', { name: 'Borrar pintura', exact: true }).click();
    await settle();
    assert.equal(parseInt(await pointCount(), 10), 0);
    assert.equal(await magenta('#mini-preview'), 0);
    await page.getByRole('button', { name: 'Deshacer', exact: true }).click();
    await settle();
    await page.getByRole('button', { name: 'Pintar', exact: true }).click();
    await page.getByRole('button', { name: 'Vista de tablero', exact: true }).click();
    await settle();
    assert.ok(await magenta('.mini-board-compare canvas >> nth=0'), 'stroke is visible on the board');
    await capture('Misma pintura · Vista de tablero · 180°', '32 px de arte por casilla · zoom de tablero 100%', true);
    const board = await page
      .locator('.mini-board-compare canvas')
      .first()
      .evaluate(c => c.toDataURL());
    await view('front');
    assert.equal(
      await page
        .locator('.mini-board-compare canvas')
        .first()
        .evaluate(c => c.toDataURL()),
      board,
    );
    await page.getByRole('button', { name: 'Vista de tablero', exact: true }).click();
    assert.equal(await snapshot(), painted);
    await page.getByRole('button', { name: 'Guardar miniatura', exact: true }).click();
    await page.reload();
    await page.getByRole('button', { name: 'Editar miniatura', exact: true }).first().click();
    assert.equal(await snapshot(), painted, 'surface paint survives saving and reloading');
    assert.deepEqual(errors, []);

    const html = `<!doctype html><html lang="es-AR"><meta charset="utf-8"><title>Miniaturas: vista frontal</title>
<style>*{box-sizing:border-box}body{margin:0;padding:24px;background:#102029;color:#edf0e8;font:16px system-ui}h1{margin:0 0 8px}p{margin:0 0 20px;color:#b8c9c9}.grid{display:grid;grid-template-columns:repeat(4,1fr);gap:16px}figure{margin:0;padding:12px;background:#1c323a;border:1px solid #527078;border-radius:12px}figure.board{grid-column:span 2}h2{font-size:17px;margin:0 0 10px}img{display:block;width:100%;image-rendering:pixelated}figure.board img{width:70%;margin:auto}figcaption{margin-top:8px;color:#dbca91;font-size:14px}</style>
<h1>Miniaturas: De frente / Desde arriba</h1><p>Capturas del editor real · 32 píxeles de arte por casilla · Cámara frontal 3° / tablero 55° · Un trazo sobre la espalda, compartido entre vistas.</p>
<div class="grid">${cells.map(c => `<figure class="${c.board ? 'board' : ''}"><h2>${c.title}</h2><img src="data:image/png;base64,${c.image}"><figcaption>${c.detail || 'Misma escultura, paleta, iluminación y contorno.'}</figcaption></figure>`).join('')}</div></html>`;
    fs.writeFileSync(path.join(output, 'front-view.html'), html);
    const sheet = await context.newPage();
    await sheet.setViewportSize({ width: 1600, height: 1100 });
    await sheet.setContent(html);
    await sheet.locator('img').evaluateAll(images => Promise.all(images.map(image => image.decode())));
    await sheet.screenshot({ path: path.join(output, 'front-view.png'), fullPage: true });
    console.log(`OK: ${cells.length} editor captures, shared back stripe, tools, history, zoom, rotation and reload.`);
    console.log(path.join(output, 'front-view.png'));
  } finally {
    await browser.close();
  }
}

main()
  .catch(error => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => server.close());
