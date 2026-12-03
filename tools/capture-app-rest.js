// Capturas de las pantallas reales, con los mismos datos de prueba en main y en el árbol de trabajo.
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const { chromium } = require('playwright');
const { serve } = require('./browser-regressions');
const { makePage, openAccount, recoveryHash } = require('./browser-app-rest');

const root = path.join(__dirname, '..');
const out = path.join(root, '.tmp-test', 'app-rest');
const styles = [
  ['clean', 'Limpio'],
  ['pixel', 'Pixelado'],
];
const viewports = [
  { width: 1440, height: 900 },
  { width: 390, height: 844 },
];
const screens = [
  ['catalogo', 'Catálogo'],
  ['biblioteca', 'Biblioteca'],
  ['mesas', 'Mis mesas'],
  ['recuperar', 'Recuperar cuenta'],
  ['cuenta', 'Tu cuenta'],
];

const origin = server => 'http://127.0.0.1:' + server.address().port + '/';

async function show(page, base, screen, profile, before) {
  const data = profile === 'data';
  switch (screen) {
    case 'catalogo':
      await page.goto(base + 'compendium.html' + (data ? '' : '?q=sin-coincidencias-z9q'));
      await page
        .locator(data ? '[data-detail]' : '#compendium-empty')
        .first()
        .waitFor();
      break;
    case 'biblioteca':
      if (before) {
        await page.goto(base + 'dm.html#salmuera');
        await page.getByRole('tab', { name: 'Campaña' }).click();
        await page.locator('.library-card .library-book').first().waitFor();
        await page.locator('.library-card').evaluate(el => el.scrollIntoView({ block: 'center' }));
      } else {
        await page.goto(base + 'dm.html?vista=biblioteca');
        await page
          .locator(data ? '[data-action="lib-browse"]' : '.rest-library .rest-empty')
          .first()
          .waitFor();
      }
      break;
    case 'mesas':
      await page.goto(base + 'dm.html#nueva');
      await page.locator('#create-form').waitFor();
      await page.evaluate(() => {
        document.activeElement.blur();
        scrollTo(0, 0);
      });
      break;
    case 'recuperar':
      await page.goto(base + 'recover.html' + (data ? recoveryHash : ''));
      await page.locator(data ? '#recovery-form' : '#recovery-status[data-state="error"]').waitFor();
      break;
    case 'cuenta':
      await openAccount(page, base, data);
      await page
        .locator('#account-restore .account-body')
        .getByText(before ? /Entraste como/ : /Acceso anónimo|Acceso guardado con email/)
        .first()
        .waitFor();
      await page.locator('#account-restore').evaluate(el => el.scrollIntoView({ block: 'start' }));
      break;
  }
  await page.evaluate(() => document.fonts.ready);
}

async function take(page, name) {
  const file = path.join(out, 'frames', name + '.png');
  await page.screenshot({ path: file, animations: 'disabled', caret: 'hide' });
  return '.tmp-test/app-rest/frames/' + path.basename(file);
}

const img = url => `<img alt="" src="/${url}">`;
async function sheet(browser, base, title, filename, sections) {
  const page = await browser.newPage({ viewport: { width: 2400, height: 900 } });
  try {
    await page.goto(base);
    await page.setContent(`<!doctype html><html lang="es-AR"><meta charset="utf-8"><style>
      body{margin:28px;background:#0b1519;color:#f0eadc;font:18px system-ui}
      h1,h2{font-family:Georgia;margin:0}h1{font-size:38px}h2{font-size:26px;margin:24px 0 10px}
      .row{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:14px;align-items:start}
      figure{margin:0}figcaption{margin-bottom:5px;font-weight:650}
      img{display:block;max-width:100%;width:100%;border:1px solid #32464d;box-sizing:border-box}
      .phones figure>img{width:min(100%,270px)}
      .pair{display:grid;gap:8px}.phones .pair{grid-template-columns:repeat(2,minmax(0,1fr))}
      small{display:block;margin-bottom:4px;color:#c8d2d0}
    </style><h1>${title}</h1>
    ${sections
      .map(
        section => `<section><h2>${section.title}</h2><div class="row ${section.phone ? 'phones' : ''}">
      ${section.frames
        .map(
          frame =>
            `<figure><figcaption>${frame.label}</figcaption>${
              frame.before
                ? `<div class="pair"><div><small>Antes · main</small>${img(frame.before)}</div><div><small>Después</small>${img(frame.after)}</div></div>`
                : img(frame.after)
            }</figure>`,
        )
        .join('')}
    </div></section>`,
      )
      .join('')}`);
    await page.evaluate(() => Promise.all([...document.images].map(image => image.decode())));
    await page.screenshot({ path: path.join(out, filename), fullPage: true });
  } finally {
    await page.close();
  }
}

async function capture() {
  fs.mkdirSync(path.join(out, 'frames'), { recursive: true });
  const baseline = fs.mkdtempSync(path.join(out, 'main-'));
  const archive = path.join(baseline, 'source.tar');
  const main = execFileSync('git', ['rev-parse', '--short', 'main'], { cwd: root, encoding: 'utf8' }).trim();
  let workServer;
  let baseServer;
  let browser;
  try {
    execFileSync('git', ['archive', '--format=tar', '--output=' + archive, main], { cwd: root });
    execFileSync('tar', ['-xf', 'source.tar'], { cwd: baseline });
    fs.unlinkSync(archive);
    workServer = await serve(root);
    baseServer = await serve(baseline);
    browser = await chromium.launch();
    const current = origin(workServer);
    const previous = origin(baseServer);
    const errors = [];
    const contact = [];
    const comparison = [];
    const detail = [];
    for (const [style, name] of styles) {
      for (const viewport of viewports) {
        const phone = viewport.width === 390;
        const size = `${viewport.width} × ${viewport.height}`;
        const group = `${name} · ${size}`;
        const compare = { title: group, phone, frames: [] };
        for (const profile of ['data', 'empty']) {
          const row = { title: group + (profile === 'data' ? ' · Con datos' : ' · Vacío / error'), phone, frames: [] };
          for (const [key, label] of screens) {
            const { page, context } = await makePage(browser, { style, viewport, profile, root, errors });
            const frame = `${style}-${viewport.width}-${profile}-${key}`;
            try {
              await show(page, current, key, profile, false);
              const after = await take(page, frame);
              row.frames.push({ label, after });
              if (key === 'catalogo' && profile === 'data') {
                await page.locator('#compendium-toggle-coverage').click();
                await page.locator('#compendium-table').selectOption('salmuera');
                const coverage = await take(page, frame + '-libros');
                await page.locator('#compendium-toggle-coverage').click();
                await page.getByRole('button', { name: 'Monstruos', exact: true }).click();
                await page.locator('#compendium-q').fill('goblin');
                await page
                  .locator('[data-detail]')
                  .filter({ hasText: /goblin/i })
                  .first()
                  .click();
                const monster = await take(page, frame + '-monstruo');
                detail.push({
                  title: group,
                  phone,
                  frames: [
                    { label: 'Cobertura de los libros', after: coverage },
                    { label: 'Ficha de monstruo', after: monster },
                  ],
                });
              }
              if (profile === 'data') {
                const old = await makePage(browser, { style, viewport, profile, root: baseline, errors });
                try {
                  await show(old.page, previous, key, profile, true);
                  const before = await take(old.page, frame + '-main');
                  compare.frames.push({ label, before, after });
                } finally {
                  await old.context.close();
                }
              }
            } finally {
              await context.close();
            }
          }
          contact.push(row);
        }
        comparison.push(compare);
      }
    }
    if (errors.length) throw Error(errors.join('\n'));
    await sheet(browser, current, 'Cuaderno de aventura · Pantallas de consulta y cuenta', 'app-rest.png', contact);
    await sheet(browser, current, 'Antes y después · main (' + main + ')', 'app-rest-before-after.png', comparison);
    await sheet(browser, current, 'Catálogo · Cobertura y bloque de monstruo', 'app-rest-details.png', detail);
    console.log('40 capturas actuales, 20 de main y 8 de detalles · ' + out);
  } finally {
    await browser?.close();
    workServer?.close();
    baseServer?.close();
    const resolved = fs.realpathSync(baseline);
    if (path.dirname(resolved) === fs.realpathSync(out) && path.basename(resolved).startsWith('main-'))
      fs.rmSync(resolved, { recursive: true });
  }
}

capture().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
