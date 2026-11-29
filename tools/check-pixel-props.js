// Uso: node tools/check-pixel-props.js board-pixel-props-NN.js [más archivos…]
// Static contract checks, independent Chromium renders and a terrain/mini contact sheet.
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const ROOT = path.resolve(__dirname, '..');
const Props = require('../board-props.js');
const known = new Set(Props.CATALOG.map(p => p.id));
const FORBIDDEN = [
  [/\bMath\s*(?:\.\s*random|\[\s*['"]random['"]\s*\])/, 'Math.random'],
  [/\b(Date|performance|crypto)\b/, 'reloj o azar externo'],
  [/\b(fetch|XMLHttpRequest|WebSocket|Worker|importScripts|eval|Function|require|import)\b/, 'red o carga de código'],
  [
    /\b(document|window|globalThis|navigator|location|localStorage|sessionStorage|indexedDB|OffscreenCanvas|Image|ImageData)\b/,
    'DOM, canvas o almacenamiento',
  ],
  [/\b(setTimeout|setInterval|requestAnimationFrame|queueMicrotask)\b/, 'temporizadores'],
  [
    /\b(filter|shadowBlur|createRadialGradient|createLinearGradient|globalCompositeOperation)\b|\bblur\s*\(/,
    'filtros, gradientes o mezcla',
  ],
];

function inspect(files) {
  const errors = [],
    batches = [],
    seen = new Set();
  for (const file of files) {
    const ids = [];
    try {
      const full = path.resolve(file),
        text = fs.readFileSync(full, 'utf8');
      const body = text.replace(/typeof window !== 'undefined' \? window : globalThis/g, '');
      for (const [pattern, why] of FORBIDDEN) if (pattern.test(body)) errors.push(`${file}: usa ${why}`);
      const sandbox = {
        BoardPixelProps: {
          register(id, def) {
            if (!known.has(id)) throw new Error('Prop desconocido: ' + id);
            if (seen.has(id)) throw new Error('Prop repetido: ' + id);
            if (!def || typeof def.draw !== 'function' || Object.keys(def).some(k => k !== 'draw'))
              throw new Error(id + ': se requiere { draw(s, kit) }');
            seen.add(id);
            ids.push(id);
          },
        },
      };
      vm.runInNewContext(text, sandbox, {
        filename: file,
        timeout: 1000,
        contextCodeGeneration: { strings: false, wasm: false },
      });
      if (!ids.length) throw new Error('No registra ningún prop');
      batches.push({ file, full, ids });
    } catch (e) {
      errors.push(`${file}: ${e.message}`);
    }
  }
  return { errors, batches };
}

async function check(files) {
  const { errors, batches } = inspect(files);
  const fail = message => {
    errors.push(message);
    console.error('FALLA ' + message);
  };
  for (const error of errors) console.error('FALLA ' + error);
  if (errors.length) return false;
  const { chromium } = require('playwright');
  const browser = await chromium.launch();
  const out = path.join(ROOT, '.tmp-test/pixel-props');
  fs.mkdirSync(out, { recursive: true });
  // Use the actual mini's 32 px/square metadata and feet anchor, never its PNG dimensions as a scale.
  const mini = JSON.parse(fs.readFileSync(path.join(ROOT, 'assets/minis-pixel/index.json'), 'utf8'))[0];
  const miniSource =
    'data:image/png;base64,' + fs.readFileSync(path.join(ROOT, 'assets/minis-pixel', mini.image)).toString('base64');
  try {
    // Load all batches together, as on the board, to catch cross-file collisions/dependencies too.
    const page = await browser.newPage();
    page.on('pageerror', e => fail(e.message));
    page.on('console', m => {
      if (m.type() === 'error') fail(m.text());
    });
    await page.setContent(
      '<!doctype html><html lang="es"><meta charset="utf-8"><title>Prueba de muebles pixelados</title></html>',
    );
    for (const file of ['board-art.js', 'board-props.js', 'board-pixel-props.js'])
      await page.addScriptTag({ path: path.join(ROOT, file) });
    for (const batch of batches) await page.addScriptTag({ path: batch.full });
    for (const batch of batches) {
      const rows = [];
      for (const id of batch.ids)
        for (const rot of [0, 1]) {
          let timer;
          try {
            const metrics = await Promise.race([
              page.evaluate(
                ({ id, rot }) => {
                  const start = performance.now(),
                    a = BoardPixelProps.render(id, rot),
                    elapsed = performance.now() - start;
                  const repeatStart = performance.now(),
                    b = BoardPixelProps.render(id, rot);
                  const slowest = Math.max(elapsed, performance.now() - repeatStart);
                  if (!a || !a.data.some((v, i) => i % 4 === 3 && v)) throw new Error('Sprite vacío');
                  if (a.width !== b.width || a.height !== b.height || a.data.some((v, i) => v !== b.data[i]))
                    throw new Error('Dibujo no determinista');
                  const [w, h] = BoardProps.footprint(id, rot);
                  if (a.width !== w * 32 + 6 || a.height !== h * 32 + 6) throw new Error('Tamaño incorrecto');
                  if (slowest > 100) throw new Error(`Render de ${slowest.toFixed(1)} ms (máximo 100 ms)`);
                  if (a.data.some((v, i) => i % 4 === 3 && v !== 0 && v !== 255)) throw new Error('Alpha no binario');
                  return { elapsed: slowest };
                },
                { id, rot },
              ),
              new Promise((_, reject) => {
                timer = setTimeout(() => reject(new Error('Render excede 5 s')), 5000);
              }),
            ]);
            console.log(`ok    ${id} giro ${rot} · ${metrics.elapsed.toFixed(1)} ms`);
            rows.push({ id, rot });
          } catch (e) {
            fail(`${batch.file}: ${id} giro ${rot}: ${e.message}`);
            // A non-returning hook must not hang the checker or later art checks.
            if (e.message.includes('excede 5 s')) return false;
          } finally {
            clearTimeout(timer);
          }
        }
      if (!rows.length) continue;
      const sheet = await page.evaluate(
        async ({ rows, mini, miniSource }) => {
          const max = Math.max(...rows.map(r => Math.max(...BoardProps.footprint(r.id, r.rot))));
          const side = (max + 1) * 32,
            large = side * 4,
            small = (max + 3) * 32,
            label = 24;
          const c = document.createElement('canvas');
          c.width = large * 4 + small * 2;
          c.height = (large + label * 2) * rows.length;
          const g = c.getContext('2d');
          g.imageSmoothingEnabled = false;
          g.fillStyle = '#18242a';
          g.fillRect(0, 0, c.width, c.height);
          const figure = new Image();
          figure.src = miniSource;
          await figure.decode();
          for (const [i, row] of rows.entries()) {
            const y = i * (large + label * 2),
              [w, h] = BoardProps.footprint(row.id, row.rot);
            g.fillStyle = '#eeead3';
            g.font = '16px system-ui';
            g.fillText(`${row.id} · giro ${row.rot} (${row.rot * 90}°) · ${w}×${h} casillas`, 8, y + 18);
            for (let panel = 0; panel < 6; panel++) {
              const boardScale = panel >= 4,
                code = panel === 2 || panel === 3 || panel === 5 ? 'g' : 'f';
              const patch = document.createElement('canvas');
              patch.width = boardScale ? small : side;
              patch.height = side;
              const ctx = patch.getContext('2d'),
                grid = { cols: patch.width / 32, rows: patch.height / 32 };
              BoardArt.paintPixel(ctx, grid, code.repeat(grid.cols * grid.rows), 32);
              const x = 0.5,
                py = (grid.rows - h) / 2;
              if (panel === 0 || panel === 2) {
                const old = BoardProps.interimSprite(row.id, row.rot);
                ctx.drawImage(old, x * 32 - 3, py * 32 - 3);
              } else BoardProps.drawOne(ctx, 32, [x, py, row.id, row.rot], true);
              if (boardScale) {
                const scale = 32 / mini.pixelsPerSquare;
                ctx.drawImage(
                  figure,
                  (x + w + 0.6) * 32 - mini.anchor.x * scale,
                  (py + h / 2 + 0.4) * 32 - mini.anchor.y * scale,
                  figure.width * scale,
                  figure.height * scale,
                );
              }
              const dx = boardScale ? large * 4 + (panel - 4) * small : panel * large;
              g.fillStyle = '#eeead3';
              g.font = '13px system-ui';
              g.fillText(
                `${boardScale ? 'Tablero + mini' : panel % 2 ? 'Arte nuevo ×4' : 'Interino ×4'} · ${code === 'f' ? 'Losas' : 'Pasto'}`,
                dx + 6,
                y + label + 17,
              );
              g.drawImage(patch, dx, y + label * 2, boardScale ? small : large, boardScale ? side : large);
            }
          }
          return c.toDataURL('image/png').split(',')[1];
        },
        { rows, mini, miniSource },
      );
      const output = path.join(out, path.basename(batch.file, '.js') + '.png');
      fs.writeFileSync(output, Buffer.from(sheet, 'base64'));
      console.log('Hoja de contacto: ' + path.relative(ROOT, output));
    }
  } catch (e) {
    fail(e.message);
  } finally {
    await browser.close();
  }
  console.log(errors.length ? 'Hay fallas.' : 'Todo bien.');
  return errors.length === 0;
}
if (require.main === module) {
  const files = process.argv.slice(2);
  if (!files.length) {
    console.error('Uso: node tools/check-pixel-props.js <archivo.js>…');
    process.exitCode = 2;
  } else
    check(files)
      .then(ok => {
        process.exitCode = ok ? 0 : 1;
      })
      .catch(e => {
        console.error(e);
        process.exitCode = 1;
      });
}
module.exports = { inspect, check };
