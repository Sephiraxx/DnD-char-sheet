// Uso: node tools/capture-dm-screen.js
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const { chromium } = require('playwright');
const { serve } = require('./browser-regressions');
const { screenContext, dmUrl, EMPTY, tabs } = require('./browser-dm-screen');

const root = path.join(__dirname, '..');
const out = path.join(root, '.tmp-test/dm-screen');
const desktop = { width: 1440, height: 900 };
const phone = { width: 390, height: 844 };
const shots = new Map();
const git = (...args) => execFileSync('git', args, { cwd: root, encoding: 'utf8' }).trimEnd();

async function shot(page, name, fullPage = false) {
  await page.evaluate(async () => {
    window.scrollTo(0, 0);
    await document.fonts.ready;
  });
  const buffer = await page.screenshot({ path: path.join(out, name + '.png'), fullPage, animations: 'disabled' });
  shots.set(name, buffer.toString('base64'));
}

async function montage(browser, file, groups) {
  const page = await browser.newPage({ viewport: { width: 1580, height: 900 } });
  try {
    await page.setContent(`<!doctype html><html lang="es-AR"><meta charset="utf-8"><style>
      body { margin:0; padding:24px; background:#0a1317; color:#efeadb; font:16px system-ui; }
      h1 { margin:0 0 22px; font-size:28px; } h2 { margin:20px 0 12px; font-size:20px; }
      section { display:grid; gap:12px; align-items:start; grid-template-columns:repeat(var(--columns),minmax(0,1fr)); }
      figure { margin:0; } figcaption { margin-block-end:6px; color:#dfbf80; } img { display:block; max-width:100%; border:1px solid #40555b; }
      .phone img { max-width:min(100%, 284px); }
      </style><h1>Pantalla del DM · ${file === 'antes-despues' ? 'En sesión antes y después' : 'Limpio y Pixelado'}</h1>${groups
        .map(
          group =>
            `<h2>${group.title}</h2><section class="${group.phone ? 'phone' : ''}" style="--columns:${group.frames.length}">${group.frames
              .map(
                ([name, title]) =>
                  `<figure><figcaption>${title}</figcaption><img src="data:image/png;base64,${shots.get(name)}"></figure>`,
              )
              .join('')}</section>`,
        )
        .join('')}`);
    await page.evaluate(() => Promise.all([...document.images].map(img => img.decode())));
    await page.screenshot({ path: path.join(out, file + '.png'), fullPage: true });
  } finally {
    await page.close();
  }
}

async function main() {
  fs.mkdirSync(out, { recursive: true });
  const server = await serve();
  const base = 'http://127.0.0.1:' + server.address().port + '/';
  const browser = await chromium.launch();
  const errors = [];
  try {
    const groups = [];
    for (const [size, viewport] of [
      ['escritorio', desktop],
      ['telefono', phone],
    ]) {
      for (const [style, label] of [
        ['clean', 'Limpio'],
        ['pixel', 'Pixelado'],
      ]) {
        const { context, page } = await screenContext(browser, { viewport, style, evidence: true, errors });
        try {
          await page.goto(base + dmUrl());
          const frames = [];
          for (const [i, name] of ['sesion', 'preparar', 'campana'].entries()) {
            await page.getByRole('tab', { name: new RegExp('^' + tabs[i]) }).click();
            if (i === 1) {
              await page.locator('#dm-encgen-quick select[name=group]:enabled').waitFor();
              await page.locator('.prepared-head').filter({ hasText: 'Emboscada en el puente' }).waitFor();
            }
            if (i === 2) await page.getByText('Manual del jugador.pdf').waitFor();
            const file = `${size}-${style}-${name}`;
            await shot(page, file, size === 'telefono');
            frames.push([file, tabs[i]]);
          }
          groups.push({
            title: `${label} · ${viewport.width} × ${viewport.height}`,
            frames,
            phone: size === 'telefono',
          });
          await page.getByRole('tab', { name: /^En sesión/ }).click();
          await page.getByRole('button', { name: 'Más', exact: true }).click();
          await page.locator('#dm-table-menu:popover-open').waitFor();
          await shot(page, `${size}-${style}-mas`);
        } finally {
          await context.close();
        }
        const empty = await screenContext(browser, { viewport, style, errors });
        try {
          const page = empty.page;
          await page.goto(base + dmUrl(EMPTY));
          await page.getByRole('heading', { name: 'Esperando a la party' }).waitFor();
          await shot(page, `${size}-${style}-vacia`, size === 'telefono');
          await page.getByRole('tab', { name: 'Preparar' }).click();
          await page.getByText('Sin encuentros preparados.').waitFor();
          await page.locator('#dm-encgen-quick select[name=group]:enabled').waitFor();
          await shot(page, `${size}-${style}-vacia-preparar`, size === 'telefono');
          await page.getByRole('tab', { name: 'Campaña' }).click();
          await page.getByText('Sin PDFs importados.').waitFor();
          await shot(page, `${size}-${style}-vacia-campana`, size === 'telefono');
        } finally {
          await empty.context.close();
        }
      }
    }
    groups.push(
      {
        title: 'Más abierto',
        frames: [
          ['escritorio-clean-mas', 'Limpio · 1440 × 900'],
          ['telefono-pixel-mas', 'Pixelado · 390 × 844'],
        ],
      },
      {
        title: 'Mesa vacía · 390 × 844',
        phone: true,
        frames: ['vacia', 'vacia-preparar', 'vacia-campana'].map((name, i) => ['telefono-clean-' + name, tabs[i]]),
      },
    );
    const main = git('rev-parse', '--short', 'main');
    for (const style of ['clean', 'pixel']) {
      const prior = new Map(
        git('diff', '--name-only', '--diff-filter=M', main, '--')
          .split(/\r?\n/)
          .filter(file => /\.(?:html|js|css)$/.test(file))
          .map(file => [file, git('show', main + ':' + file)]),
      );
      const { context, page } = await screenContext(browser, {
        viewport: desktop,
        style,
        evidence: true,
        errors,
        source: name => prior.get(name),
      });
      try {
        await page.goto(base + dmUrl());
        await page.locator('.dm-head h1').waitFor();
        await page.locator('.party-card').first().waitFor();
        await shot(page, 'antes-' + style);
      } finally {
        await context.close();
      }
    }
    const comparison = ['clean', 'pixel'].map(style => ({
      title: style === 'clean' ? 'Limpio · 1440 × 900' : 'Pixelado · 1440 × 900',
      frames: [
        ['antes-' + style, 'Antes · main ' + main],
        ['escritorio-' + style + '-sesion', 'Después · En sesión'],
      ],
    }));
    await montage(browser, 'dm', [...groups, ...comparison]);
    await montage(browser, 'antes-despues', comparison);
    if (errors.length) throw Error(errors.join('\n'));
    console.log(`${shots.size} capturas y dos montajes en ${out}`);
  } finally {
    await browser.close();
    server.close();
  }
}

main().catch(err => {
  console.error(err);
  process.exitCode = 1;
});
