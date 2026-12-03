// Inicio y creador en Chromium. Ejecutá este archivo para capturar la evidencia de la interfaz.
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const { serve } = require('./browser-regressions');
const wizard = require('../test/fixtures/wizard-3.json');

const ROOT = path.join(__dirname, '..');
const OUT = path.join(ROOT, '.tmp-test', 'creator');
const desktop = { width: 1440, height: 900 };
const tablet = { width: 1024, height: 768 };
const phone = { width: 390, height: 844 };
const invite = {
  campaignId: 'bruma',
  name: 'Las ruinas de Bruma',
  code: 'BRUMA7',
  settings: {
    sources: ['PHB', 'XGE'],
    startLevel: 1,
    rules: 'Anotá el resultado de tus dados físicos.',
    abilities: {
      methods: ['array', 'pointbuy', 'roll', 'manual'],
      array: [17, 15, 13, 11, 9, 7],
      points: 3,
      rollMin: 12,
    },
  },
};
const draftKey = 'dnd-creator-draft-v1';
const pendingKey = 'dnd-pending-table-v1';
const classCard = (page, id) => page.locator(`[data-cr=class][data-id="${id}"]`);
const next = page => page.locator('[data-cr=next]').click();
const progress = page => page.locator('.creator-progress-trigger');
const menu = page => page.locator('#creator-steps');
const method = (page, id) => page.locator(`[data-cr=method][data-v="${id}"]`);
const ability = (page, name) => page.locator(`#creator [name="${name}"]`);

async function session(browser, base, { viewport = desktop, style = 'clean', baseline, errors } = {}) {
  const context = await browser.newContext({ viewport, reducedMotion: 'reduce', serviceWorkers: 'block' });
  context.setDefaultTimeout(10000);
  if (baseline) {
    await context.route('**/*', route => {
      const name = new URL(route.request().url()).pathname.slice(1);
      const contentType = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css' }[path.extname(name)];
      if (!baseline.has(name) || !contentType) return route.fallback();
      const body = baseline.get(name);
      return body ? route.fulfill({ contentType, body }) : route.fulfill({ status: 404 });
    });
  }
  await context.route('**/cloud.js', async route => {
    const response = await route.fetch();
    const body = await response.text();
    await route.fulfill({
      response,
      body:
        body +
        `
        for (const k of Object.keys(Cloud)) if (Cloud[k]?.constructor?.name === 'AsyncFunction') Cloud[k] = async () => null;
        const creatorTestTable = ${JSON.stringify(invite)};
        Cloud.enabled = true;
        Cloud.dmTables = () => JSON.parse(localStorage.getItem('creator-test-dm') || '[]');
        Cloud.myDmTables = async () => [];
        Cloud.backups = async () => [];
        Cloud.joinOnly = async (code, display) => {
          if (code !== creatorTestTable.code) throw Error('Mesa no encontrada.');
          const t = { ...creatorTestTable, settings: Cloud.cleanSettings(creatorTestTable.settings) };
          localStorage.setItem('${pendingKey}', JSON.stringify(t));
          window.creatorTestJoin = { code, display };
          return t;
        };
      `,
    });
  });
  await context.addInitScript(style => localStorage.setItem('dnd-ui-style', style), style);
  const page = await context.newPage();
  if (errors) page.on('pageerror', e => errors.push(e.message));
  await page.goto(base + 'app.html');
  return page;
}

async function returning(page) {
  await page.evaluate(s => {
    const last = CharacterStorage.add(Rules.validate({ ...s, name: 'Lyra Vesper', race: 'Elfo alto', hp: 11 }));
    CharacterStorage.add(Rules.validate({ ...s, name: 'Bram Piedrafría' }));
    localStorage.setItem('dnd-party-active-v1', last);
    localStorage.setItem(
      'creator-test-dm',
      JSON.stringify([
        { id: 'bruma', name: 'Las ruinas de Bruma', code: 'BRUMA7' },
        { id: 'torre', name: 'La torre de cobre', code: 'COBRE2' },
      ]),
    );
  }, wizard);
  await page.reload();
  await page.locator('.home-continue').waitFor();
}

async function openCreator(page, baseline = false) {
  await page.locator(`${baseline ? '#home-characters' : '#home-create'} [data-action=party-create]`).click();
  await classCard(page, 'wizard').waitFor();
}
async function chooseClass(page, id) {
  await classCard(page, id).click();
  const done = page.locator('[data-cr=close-class]');
  if (await done.isVisible()) await done.click();
}
async function customOrigins(page) {
  await next(page);
  await page.locator('[data-cr=background][data-id=""]').click();
  await page.locator('[name=background]').fill('Cronista');
  await next(page);
  await page.locator('[data-cr=family][data-id=""]').click();
  await page.locator('[name=race]').fill('Humana de Bruma');
  await next(page);
}
async function scores(page, values = [8, 14, 14, 16, 12, 10]) {
  await method(page, 'manual').click();
  for (const [i, k] of ['str', 'dex', 'con', 'int', 'wis', 'cha'].entries())
    await ability(page, 'base:' + k).fill(String(values[i]));
}
async function chooseSkills(page) {
  const open = page.locator('#creation-skills fieldset input:not(:checked):not(:disabled)');
  while (await open.count()) await open.first().click();
}
const readDraft = page => page.evaluate(key => JSON.parse(localStorage.getItem(key)), draftKey);

async function regressions(browser, base, check, errors) {
  const page = await session(browser, base, { errors });
  try {
    const homeJoin = page.locator('#table-prejoin-form');
    await homeJoin.locator('[name=code]').fill('bruma7');
    await homeJoin.getByRole('button', { name: 'Unirme' }).click();
    const dialog = page.locator('#modal');
    await dialog.locator('[name=display]').fill('Sofía');
    await dialog.getByRole('button', { name: 'Unirme', exact: true }).click();
    await page.getByText(invite.name, { exact: true }).waitFor();
    check(
      'Inicio: unirse por código pide el nombre y confirma la mesa',
      await page.evaluate(() => window.creatorTestJoin.code === 'BRUMA7' && window.creatorTestJoin.display === 'Sofía'),
    );
    await page.getByRole('button', { name: 'Cancelar', exact: true }).click();
    await returning(page);
    check(
      'Inicio: último personaje con mini pixelada, PG y acceso a las fichas y mesas',
      await page.evaluate(() => {
        const mini = document.querySelector('.home-mini canvas');
        const pixels = mini.getContext('2d').getImageData(0, 0, mini.width, mini.height).data;
        return (
          pixels.some((v, i) => i % 4 === 3 && v > 0) &&
          document.querySelector('.home-continue meter').value === 11 &&
          document.querySelectorAll('#home-characters li').length === 2 &&
          document.querySelector('#home-dm a[href="./dm.html#bruma"]').textContent.trim() === 'Abrir'
        );
      }),
    );

    await openCreator(page);
    await progress(page).click();
    check(
      'Creador: el progreso abre los nueve pasos y bloquea los que no visitaste',
      (await progress(page).innerText()).includes('1 de 9') &&
        (await menu(page).isVisible()) &&
        (await menu(page).locator('button').count()) === 9 &&
        (await menu(page).locator('button:disabled').count()) === 8 &&
        (await progress(page).locator('progress').getAttribute('value')) === '1',
    );
    await page.keyboard.press('Escape');
    check(
      'Creador: Esc cierra la lista y deja el borrador abierto',
      !(await menu(page).isVisible()) && (await page.locator('#creator').isVisible()),
    );

    const invitePanel = page.locator('.creator-table');
    await invitePanel.locator('summary').first().click();
    await invitePanel.locator('[name=tableCode]').fill('BRUMA7');
    await invitePanel.locator('[name=tableDisplay]').fill('Sofía');
    await invitePanel.getByRole('button', { name: 'Unirme', exact: true }).click();
    await invitePanel.getByText('En la mesa Las ruinas de Bruma · Libros habilitados').waitFor();
    await invitePanel.getByRole('button', { name: 'Reglas de la casa' }).click();
    check(
      'Creador: unirse en Clase carga libros y reglas de la mesa',
      (await invitePanel.getByText(/Libros del DM/).isVisible()) &&
        (await invitePanel.getByText(invite.settings.rules, { exact: true }).isVisible()) &&
        (await readDraft(page)).d.campaignSources.join(',') === 'PHB,XGE',
    );
    await page.keyboard.press('Escape');
    await page.locator('[data-cr=filter][data-v=magic]').click();
    check(
      'Creador: el filtro Magia muestra al mago y oculta al guerrero',
      (await classCard(page, 'wizard').isVisible()) && (await classCard(page, 'fighter').count()) === 0,
    );
    await chooseClass(page, 'wizard');
    const classPanel = page.locator('.creator-class-panel');
    check(
      'Creador: la clase elegida y su nivel aparecen en el panel lateral',
      (await classPanel.isVisible()) &&
        !(await classPanel.evaluate(el => el.matches(':modal'))) &&
        (await classPanel.locator('[name=level]').inputValue()) === '1' &&
        (await classCard(page, 'wizard').getAttribute('aria-pressed')) === 'true',
    );

    await customOrigins(page);
    const pool = await ability(page, 'assign:str').locator('option').allTextContents();
    await ability(page, 'assign:str').selectOption('0');
    check(
      'Características: el arreglo del DM se usa una vez por valor',
      pool.slice(1).join(',') === '17,15,13,11,9,7' &&
        !(await ability(page, 'assign:dex').locator('option').allTextContents()).includes('17'),
    );

    await method(page, 'pointbuy').click();
    const plus = page.locator('[data-cr=buy][data-k=str][data-v="1"]');
    for (let i = 0; i < 3; i++) await plus.click();
    check(
      'Características: la compra bloquea aumentos al agotar los puntos del DM',
      (await plus.isDisabled()) && (await readDraft(page)).d.base.str === 11,
    );

    await method(page, 'roll').click();
    await page.locator('[data-cr=roll]').click();
    check(
      'Características: la tirada digital respeta el mínimo del DM',
      (await readDraft(page)).d.rolls.every(r => r.dice.length === 4 && r.total >= 12),
    );
    await ability(page, 'physicalRolls').check();
    await ability(page, 'roll:0').fill('6');
    await ability(page, 'roll:1').focus();
    check(
      'Características: los dados físicos conservan el resultado y aplican el mínimo',
      (await readDraft(page)).d.rolls[0].raw === '6' && (await readDraft(page)).d.rolls[0].total === 12,
    );

    await scores(page);
    await progress(page).click();
    const visited = await menu(page)
      .getByRole('button', { name: /Trasfondo/ })
      .isEnabled();
    const locked = await menu(page)
      .getByRole('button', { name: /Conjuros/ })
      .isDisabled();
    await page.keyboard.press('Escape');
    await page.locator('[data-cr=close]').click();
    const resume = page.getByRole('button', { name: 'Retomar borrador' });
    check(
      'Creador: Salir conserva el paso, los valores manuales y los pasos visitados',
      visited && locked && (await readDraft(page)).d.base.cha === 10 && (await resume.isVisible()),
    );
    await page.reload();
    await resume.click();
    check(
      'Creador: el borrador se retoma en el mismo paso tras recargar',
      (await progress(page).innerText()).includes('4 de 9') && (await ability(page, 'base:cha').inputValue()) === '10',
    );

    await ability(page, 'base:cha').fill('');
    await next(page);
    check(
      'Características: escribir valida las seis puntuaciones',
      (await page.locator('#creator-error').innerText()).includes('Completá las seis'),
    );
    await ability(page, 'base:cha').fill('10');
    await next(page);
    await chooseSkills(page);
    await next(page);
    await page.getByRole('heading', { name: 'Tus conjuros' }).waitFor();
    await page.locator('[data-cr=spell][data-kind=cantrips]').nth(0).click();
    await page.locator('[data-cr=spell][data-kind=cantrips]').nth(1).click();
    await page.locator('[data-cr=spell][data-kind=cantrips]').nth(2).click();
    await page.locator('[data-cr=spell][data-kind=cantrips]').nth(3).click();
    check(
      'Conjuros: el mago tiene paso 6 y conserva el límite de trucos',
      (await progress(page).innerText()).includes('6 de 9') &&
        (await page.locator('#creator-error').innerText()).includes('Ya elegiste 3'),
    );
    await next(page);
    await page.locator('[name=equipmentMode]').selectOption('manual');
    await page.locator('[name=gear]').fill('Cuaderno');
    await next(page);
    await page.locator('#creator [name=name]').fill('Nerea de Bruma');
    const hp = await page.locator('#creator [name=hp]').inputValue();
    await next(page);
    check(
      'Revisar: PG de nivel 1 y conjuros pendientes pasan a la ficha',
      hp === '8' &&
        (await page.getByRole('heading', { name: /Pendientes/ }).isVisible()) &&
        (await page.getByText(/Completá el libro: faltan/).isVisible()),
    );
    await next(page);
    await page.waitForFunction(() => document.title.startsWith('Nerea de Bruma') && location.hash === '#combat');
    check(
      'Creador: la ficha guarda las elecciones y conserva los conjuros pendientes',
      await page.evaluate(
        () => state.hp === 8 && state.known.length === 3 && state.inventory.some(item => item.name === 'Cuaderno'),
      ),
    );
    await page.goto(base + 'app.html#character');
    await page.locator('[data-action=party-identity]').click();
    await next(page);
    await page.locator('#creator [name=q]').fill('elfo');
    await page.locator('[data-cr=family][data-id=Elfo]').click();
    const highElf = page.locator('[data-cr=race][data-id*="-high-"]');
    await highElf.click();
    const selected = await highElf.getAttribute('aria-pressed');
    await next(page);
    await next(page);
    check(
      'Personaje: el editor guarda una variante de raza y conserva las puntuaciones',
      selected === 'true' &&
        (await page.evaluate(
          () =>
            state.raceId.includes('-high-') &&
            state.abilities.con === 14 &&
            !document.querySelector('[data-overlay-inert]'),
        )),
    );
  } finally {
    await page.context().close();
  }

  const mobile = await session(browser, base, { viewport: phone, errors });
  try {
    await mobile.evaluate(
      ({ t, key }) =>
        localStorage.setItem(
          key,
          JSON.stringify({
            ...t,
            settings: Cloud.cleanSettings({
              ...t.settings,
              startLevel: 2,
              abilities: { methods: ['pointbuy'], points: 3 },
            }),
          }),
        ),
      { t: invite, key: pendingKey },
    );
    await openCreator(mobile);
    await classCard(mobile, 'fighter').click();
    const sheet = mobile.locator('.creator-class-panel');
    check(
      'Creador: en el celular la clase abre una hoja inferior con el nivel inicial del DM',
      await sheet.evaluate(
        el =>
          el.matches(':modal') &&
          Math.abs(el.getBoundingClientRect().bottom - innerHeight) < 1 &&
          el.querySelector('[name=level]').value === '2',
      ),
    );
    await mobile.keyboard.press('Escape');
    check(
      'Creador: Esc cierra el detalle móvil y vuelve a la clase elegida',
      !(await sheet.isVisible()) && (await classCard(mobile, 'fighter').evaluate(el => el === document.activeElement)),
    );
    await progress(mobile).click();
    check(
      'Creador: el guerrero no ve Conjuros en los ocho pasos',
      (await menu(mobile).locator('button').count()) === 8 &&
        (await menu(mobile).getByRole('button', { name: 'Conjuros' }).count()) === 0,
    );
    await mobile.keyboard.press('Escape');
    await customOrigins(mobile);
    check(
      'Características: el control muestra solo los métodos habilitados',
      (await mobile.locator('[data-cr=method]').count()) === 1 &&
        (await method(mobile, 'pointbuy').getAttribute('aria-pressed')) === 'true',
    );
    await next(mobile);
    await chooseSkills(mobile);
    await next(mobile);
    check(
      'Creador: el guerrero pasa de Habilidades a Equipo',
      await mobile.getByRole('heading', { name: 'Equipo inicial', exact: true }).isVisible(),
    );
  } finally {
    await mobile.context().close();
  }

  const responsive = await session(browser, base, { errors });
  try {
    await returning(responsive);
    for (const style of ['clean', 'pixel']) {
      for (const viewport of [desktop, tablet, phone]) {
        await responsive.setViewportSize(viewport);
        await responsive.evaluate(style => UIStyle.set(style), style);
        const home = await layout(responsive, '.app-home');
        await openCreator(responsive);
        const creator = await layout(responsive, '#creator');
        check(
          `Inicio y creador: ${style === 'clean' ? 'Limpio' : 'Pixelado'} sin desborde a ${viewport.width} × ${viewport.height}`,
          home.width <= viewport.width &&
            creator.width <= viewport.width &&
            home.style === style &&
            creator.style === style &&
            (viewport !== phone || (home.minTarget >= 40 && creator.minTarget >= 40 && creator.footerVisible)),
          JSON.stringify({ home, creator }),
        );
        await responsive.locator('[data-cr=close]').click();
      }
    }
  } finally {
    await responsive.context().close();
  }
}

async function layout(page, root) {
  return page.locator(root).evaluate(node => {
    const targets = [
      ...node.querySelectorAll('button, a.ui-button, summary, input.ui-control, select.ui-control'),
    ].filter(el => el.getClientRects().length);
    const scrollers = [node, ...node.querySelectorAll('.creator-body, .creator-content, .home-grid')];
    const footer = node.querySelector('.creator-foot');
    return {
      width: Math.max(document.documentElement.scrollWidth, ...scrollers.map(el => el.scrollWidth)),
      style: document.documentElement.dataset.uiStyle,
      minTarget: Math.min(...targets.map(el => Math.min(el.offsetWidth, el.offsetHeight))),
      footerVisible: footer ? footer.getBoundingClientRect().bottom <= innerHeight : true,
    };
  });
}

function baselineFiles() {
  const git = (...args) => execFileSync('git', args, { cwd: ROOT });
  const revision = git('rev-parse', 'main').toString().trim();
  const changed = git('diff', '--name-only', '-z', revision).toString().split('\0');
  const tracked = new Set(git('ls-tree', '-r', '--name-only', '-z', revision).toString().split('\0'));
  const files = new Map(
    changed
      .filter(name => /\.(html|js|css)$/.test(name) && !/^(tools|test)\//.test(name))
      .map(name => [name, tracked.has(name) ? git('show', `${revision}:${name}`) : null]),
  );
  return { revision, files };
}

async function evidence(browser, base) {
  fs.mkdirSync(OUT, { recursive: true });
  const frames = new Map();
  const baseline = baselineFiles();
  const sizes = [
    ['escritorio', desktop],
    ['celular', phone],
  ];
  const styles = [
    ['clean', 'Limpio'],
    ['pixel', 'Pixelado'],
  ];
  const states = [
    ['inicio', 'Inicio con personajes'],
    ['primera-visita', 'Primera visita'],
    ['clase', '1 · Clase'],
    ['raza', '3 · Raza'],
    ['caracteristicas', '4 · Características'],
    ['conjuros', '6 · Conjuros'],
    ['revisar', '9 · Revisar'],
  ];
  async function capture(page, key, creator = false) {
    if (creator)
      await page.locator('.creator-body').evaluate(el => {
        if (!el.querySelector(':modal')) el.querySelector('h1')?.focus({ preventScroll: true });
        el.scrollTop = 0;
      });
    await page.mouse.move(0, 0);
    await page.evaluate(() => document.fonts.ready);
    frames.set(key, await page.screenshot({ path: path.join(OUT, key + '.png'), animations: 'disabled' }));
  }
  for (const [size, viewport] of sizes) {
    const before = await session(browser, base, { viewport, baseline: baseline.files });
    await returning(before);
    await capture(before, `inicio-main-${size}`);
    await openCreator(before, true);
    await chooseClass(before, 'wizard');
    await capture(before, `clase-main-${size}`, true);
    await before.context().close();

    for (const [style] of styles) {
      const page = await session(browser, base, { viewport, style });
      const shot = async (name, creator = true) => {
        const bounds = await layout(page, creator ? '#creator' : '.app-home');
        if (bounds.width > viewport.width || (size === 'celular' && bounds.minTarget < 40))
          throw Error(`${name} · ${style} · ${size}: ${JSON.stringify(bounds)}`);
        await capture(page, `${name}-${style}-${size}`, creator);
      };
      try {
        await page.locator('#home-create').waitFor();
        await shot('primera-visita', false);
        await returning(page);
        await shot('inicio', false);
        await openCreator(page);
        await classCard(page, 'wizard').click();
        if (size === 'celular') {
          await shot('detalle-clase');
          await page.locator('[data-cr=close-class]').click();
        }
        await shot('clase');
        await next(page);
        await page.getByRole('button', { name: /^Acólito/ }).click();
        await next(page);
        await page.locator('#creator [name=q]').fill('elfo');
        await page.locator('[data-cr=family][data-id=Elfo]').click();
        await page.locator('[data-cr=race][data-id*="-high-"]').click();
        await shot('raza');
        await next(page);
        await scores(page);
        await shot('caracteristicas');
        await next(page);
        await chooseSkills(page);
        await next(page);
        await page.locator('[data-cr=spell][data-kind=cantrips]').first().click();
        await shot('conjuros');
        await next(page);
        await next(page);
        await page.locator('#creator [name=name]').fill('Lyra Vesper');
        await next(page);
        await page.getByRole('heading', { name: 'Revisá y creá' }).waitFor();
        await shot('revisar');
      } finally {
        await page.context().close();
      }
    }
  }
  const shot = (key, label) =>
    `<figure><figcaption>${label}</figcaption><img alt="${label}" src="data:image/png;base64,${frames.get(key).toString('base64')}"></figure>`;
  const page = await browser.newPage({ viewport: { width: 1950, height: 900 } });
  const css = `<style>
    body{margin:24px;background:#0a1317;color:#efeadb;font:17px system-ui}
    h1,h2{margin:0 0 13px;font-family:Georgia} p{color:#c2d2d5}
    .row{display:flex;align-items:start;gap:10px;margin-bottom:16px}
    figure{flex:1;min-width:0;margin:0} figcaption{margin:0 0 5px}
    img{display:block;width:100%;border:1px solid #34474e;box-sizing:border-box}
    .celular figure{max-width:390px}
  </style>`;
  async function compose(file, content) {
    await page.setContent(`<!doctype html><html lang="es-AR">${css}${content}</html>`);
    await page.screenshot({ path: path.join(OUT, file), fullPage: true });
  }
  await compose(
    'creator.png',
    `<h1>Cuaderno de aventura · Inicio y creador</h1>${sizes
      .map(
        ([size, viewport]) =>
          `<h2>${viewport.width} × ${viewport.height}</h2>${states
            .map(
              ([key, label]) =>
                `<div class="row ${size}">${styles.map(([style, title]) => shot(`${key}-${style}-${size}`, label + ' · ' + title)).join('')}</div>`,
            )
            .join('')}`,
      )
      .join('')}<h2>Detalle de clase en el celular</h2><div class="row celular">${styles
      .map(([style, title]) => shot(`detalle-clase-${style}-celular`, title))
      .join('')}</div>`,
  );
  await compose(
    'antes-despues.png',
    `<h1>Inicio y Clase · Antes y después</h1><p>main ${baseline.revision.slice(0, 12)}</p>${sizes
      .map(
        ([size, viewport]) =>
          `<h2>${viewport.width} × ${viewport.height}</h2>${[
            ['inicio', 'Inicio'],
            ['clase', 'Clase'],
          ]
            .map(
              ([key, label]) =>
                `<div class="row ${size}">${shot(`${key}-main-${size}`, label + ' · Antes')}${styles
                  .map(([style, title]) => shot(`${key}-${style}-${size}`, label + ' · ' + title))
                  .join('')}</div>`,
            )
            .join('')}`,
      )
      .join('')}`,
  );
  await page.close();
  console.log(path.join(OUT, 'creator.png'));
  console.log(path.join(OUT, 'antes-despues.png'));
}

async function main() {
  const { chromium } = require('playwright');
  const server = await serve();
  const browser = await chromium.launch();
  try {
    await evidence(browser, `http://127.0.0.1:${server.address().port}/`);
  } finally {
    await browser.close();
    server.close();
  }
}

module.exports = { regressions };
if (require.main === module)
  main().catch(error => {
    console.error(error);
    process.exitCode = 1;
  });
