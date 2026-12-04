// Uso: node tools/check-homebrew-fx.js. Corre también con las regresiones del navegador.
const assert = require('node:assert/strict');

async function checkHomebrewFX(browser, base) {
  const page = await browser.newPage({ serviceWorkers: 'block' });
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('console', message => {
    const url = message.location().url;
    // El laboratorio usa las miniaturas lisas si falta este paquete opcional.
    if (url.endsWith('/favicon.ico') || url.endsWith('/assets/minis-pixel-16/index.json')) return;
    if (message.type() === 'error' || message.text().startsWith('BoardPixelFX')) errors.push(message.text());
  });
  try {
    await page.goto(base + 'tools/pixel-fx-lab.html');
    await page.waitForFunction(() => window.lab && BoardSpells.homebrewVisuals().length);
    const result = await page.evaluate(() => {
      lab.at(0);
      const fx = BoardPixelFX;
      const visuals = BoardSpells.homebrewVisuals();
      const areaKinds = new Set(['line', 'sphere', 'cone', 'cube', 'column', 'wall', 'aura-instant']);
      const shapes = ['circle', 'cone', 'cube', 'line', 'cylinder', 'wall'];
      const grid = { cols: 18, rows: 12, feet: 5 };
      const base = { x: 3.5, y: 6.5, span: 1 };
      const hand = { x: 3.75, y: 5.95 };
      const target = { id: 'target', x: 9.5, y: 6, baseX: 9.5, baseY: 6.5, span: 1 };
      const canvas = document.createElement('canvas');
      canvas.width = grid.cols * fx.PX;
      canvas.height = grid.rows * fx.PX;
      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      const failures = [];
      let casts = 0;
      for (const { id, kind } of visuals) {
        for (const shape of areaKinds.has(kind) ? shapes : [null]) {
          casts++;
          const label = id + (shape ? ' · ' + shape : '');
          const area =
            shape &&
            BoardSpells.makeTemplate(
              grid,
              { kind: shape, feet: 20, width: 5, height: shape === 'cylinder' ? 30 : 0, self: false },
              { x: 3, y: 6, size: 1 },
              { x: 8, y: 6 },
            );
          const event = {
            id,
            spellId: 'hb-sp-labcast',
            name: 'Conjuro de prueba',
            kind,
            area,
            point: area?.origin || target,
            targets: [target.id],
            caster: 'caster',
            level: 3,
            slot: 3,
            element: 'necrótico',
            seed: 39,
            started: 0,
          };
          const pose = { area, base, hand, target: area?.origin || target, targets: [target], linger: area ? 1 : 0 };
          try {
            if (!fx.handles(event)) throw Error('sin animación de píxeles');
            const { travel, impact } = fx.timing(event);
            const release = 300 + travel;
            const samples = [475, release, release + 60, release + impact * 0.25, release + impact * 0.6];
            let painted = false;
            for (const now of samples) {
              ctx.clearRect(0, 0, canvas.width, canvas.height);
              ctx.save();
              ctx.scale(fx.PX, fx.PX);
              fx.drawGround(ctx, event, pose, now, grid);
              fx.drawAir(ctx, event, pose, now, grid);
              ctx.restore();
              // Las muestras a partir de 475 ms excluyen el círculo de lanzamiento común.
              if (now >= 475 && !painted) {
                const pixels = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
                for (let i = 3; i < pixels.length; i += 4) {
                  if (!pixels[i]) continue;
                  painted = true;
                  break;
                }
              }
            }
            if (!painted) throw Error('todos los cuadros de impacto vacíos');
          } catch (error) {
            failures.push(label + ' — ' + error.message);
          }
        }
      }
      return { casts, visuals: visuals.length, failures, failed: [...fx.failed] };
    });
    assert.ok(result.visuals > 0);
    assert.deepEqual([...errors, ...result.failures, ...result.failed], []);
    return result;
  } finally {
    await page.close();
  }
}

module.exports = checkHomebrewFX;

if (require.main === module) {
  const { chromium } = require('playwright');
  const { serve } = require('./browser-regressions');
  (async () => {
    const server = await serve();
    let browser;
    try {
      browser = await chromium.launch();
      const { casts, visuals } = await checkHomebrewFX(browser, 'http://127.0.0.1:' + server.address().port + '/');
      console.log(`ok Animaciones homebrew: ${casts} lanzamientos, ${visuals} animaciones.`);
    } finally {
      await browser?.close();
      server.close();
    }
  })().catch(error => {
    console.error(error);
    process.exitCode = 1;
  });
}
