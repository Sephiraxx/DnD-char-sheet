// node tools/browser-hud.js: prueba el HUD y guarda una lámina con las capturas.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { generate } = require('../board-gen');

const ROOT = path.join(__dirname, '..');
const OUT = path.join(ROOT, '.tmp-test/hud');
const PREFS = 'dnd-board-spell-effects';
const fixture = require('../test/fixtures/wizard-3.json');
const mapId = 'map';
const mapName = 'Patio de la fortaleza';
const generated = generate('castle', { seed: 42, cols: 32, rows: 20 });
const party = {
  campaign: { id: 'hud', name: 'La fortaleza del río', dm_id: 'dm', settings: {} },
  characters: [{ id: 'c1', owner_id: 'player', name: fixture.name, data: fixture }],
  members: [],
  secrets: [{ combatant_id: 'foe', monster_id: 'goblin', hp: 7, max_hp: 7, ac: 15, damage_traits: {} }],
  combatants: [
    { id: 'pc', kind: 'pc', character_id: 'c1', name: fixture.name, initiative: 17, conditions: [] },
    { id: 'foe', kind: 'monster', name: 'Trasgo', initiative: 10, conditions: [] },
  ],
  encounter: { active: true, round: 2, current_id: 'pc' },
  loot: [],
  homebrew: [],
};
const board = {
  board: { campaign_id: 'hud', map_id: mapId },
  maps: [
    {
      id: mapId,
      name: mapName,
      sort: 0,
      grid: { cols: generated.cols, rows: generated.rows },
      terrain: { cells: generated.terrain, props: generated.props, walls: [] },
      fog: { on: false },
    },
  ],
  tokens: [
    { id: 'hero', map_id: mapId, kind: 'pc', character_id: 'c1', combatant_id: 'pc', name: fixture.name, x: 14, y: 9 },
    { id: 'foe', map_id: mapId, kind: 'monster', combatant_id: 'foe', name: 'Trasgo', x: 17, y: 10 },
  ],
};

async function openBoard(browser, base, who, viewport, errors, style) {
  const data = structuredClone(board);
  const context = await browser.newContext({
    viewport,
    hasTouch: viewport.width < 721,
    serviceWorkers: 'block',
    reducedMotion: 'reduce',
  });
  context.setDefaultTimeout(12000);
  if (style)
    await context.addInitScript(
      ([key, hudStyle]) => {
        if (!localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify({ hudStyle }));
      },
      [PREFS, style],
    );
  await context.exposeFunction('hudBoard', () => data);
  await context.exposeFunction('hudParty', () => ({ ...party, secrets: who === 'dm' ? party.secrets : [] }));
  await context.exposeFunction('hudSaveMap', (patch, id) =>
    Object.assign(
      data.maps.find(map => map.id === id),
      patch,
    ),
  );
  await context.exposeFunction('hudPose', changes =>
    changes.map(({ id, patch }) =>
      Object.assign(
        data.tokens.find(token => token.id === id),
        patch,
      ),
    ),
  );
  await context.route('**/config.js', route =>
    route.fulfill({ contentType: 'application/javascript', body: 'window.CLOUD_CONFIG = {};' }),
  );
  const cloud = fs.readFileSync(path.join(ROOT, 'cloud.js'), 'utf8');
  await context.route('**/cloud.js', route =>
    route.fulfill({
      contentType: 'application/javascript',
      body:
        cloud +
        `
        Object.assign(Cloud, {
          enabled: true, user: async () => ({ id: '${who}' }), hasSession: () => false,
          board: hudBoard, party: hudParty, saveMap: (_, patch, id) => hudSaveMap(patch, id),
          poseTokens: (_, __, changes) => hudPose(changes),
          events: async () => [], subscribe: async () => { window.hudSubscribed = true; return () => {}; },
          subscribeBoard: async () => ({ send() {}, close() {} }),
          preparedEncounters: async () => [], spellZones: async () => [],
          addTokens: async () => [], hiddenTurnsReady: async () => true,
          reconcile: async key => ({ action: 'none', link: Cloud.link(key) }),
          changed() {}, pendingCommands: async () => [], flush: async () => true,
        });`,
    }),
  );
  const newPage = async () => {
    const page = await context.newPage();
    page.on('pageerror', error => errors.push(`HUD (${who}): ${error.message}`));
    return page;
  };
  const page = await newPage();
  async function load(reload = false) {
    if (reload) await page.reload();
    else await page.goto(base + (who === 'dm' ? 'dm.html#hud' : 'app.html?hud#combat'));
    await page.waitForFunction(() => window.hudSubscribed);
    await page.evaluate(() => actions['board-open']());
    await page.getByText(mapName, { exact: true }).first().waitFor();
    await page.waitForFunction(id => window.Board?._state().mapId === id, mapId);
  }
  if (who === 'player') {
    await page.goto(base + 'app.html');
    await page.evaluate(data => {
      const id = CharacterStorage.add(Rules.validate(data));
      localStorage.setItem('dnd-party-active-v1', id);
      Cloud.setLink(CharacterStorage.activeKey(), {
        campaignId: 'hud',
        campaignName: 'La fortaleza del río',
        characterId: 'c1',
      });
    }, fixture);
  }
  await load();
  return { context, page, newPage, load, data };
}

const edit = page => page.getByRole('button', { name: 'Editar mapa', exact: true });
const edge = page => page.locator('#board-drawer-tab');
const drawer = page => page.locator('#board-dock');
const tool = (page, id) => page.locator(`#board-tools [data-tool="${id}"]`);
const root = page => page.locator('.board-shell');

async function setStyle(page, style, inspect = () => {}) {
  await page.getByRole('button', { name: 'Ajustes del tablero', exact: true }).click();
  await page.getByLabel('Estilo de la interfaz').selectOption(style);
  await inspect();
  await page.locator('#modal [data-close]').first().click();
}

async function canvasPoint(page, x, y) {
  return page.evaluate(
    ([x, y]) => {
      const canvas = document.querySelector('#board');
      const { x: left, y: top } = canvas.getBoundingClientRect();
      const { x: offsetX, y: offsetY, s } = Board._state().view;
      return { x: left + offsetX + x * Miniatures.boardCell * s, y: top + offsetY + y * Miniatures.boardCell * s };
    },
    [x, y],
  );
}

async function layout(page) {
  return page.evaluate(() => {
    const rect = sel => document.querySelector(sel).getBoundingClientRect();
    const canvas = rect('#board');
    const shell = rect('.board-shell');
    const stage = rect('#stage');
    const top = rect('#board-top');
    const play = rect('.board-play-dock');
    const phone = innerWidth < 721;
    const targets = [
      ...document.querySelectorAll(
        '#board-top :is(button, a), #board-tools button, #board-drawer-tab, #board-dock button',
      ),
    ].filter(el => el.checkVisibility({ visibilityProperty: true }));
    return (
      canvas.width === shell.width &&
      canvas.height === shell.height &&
      canvas.top === 0 &&
      canvas.left === 0 &&
      canvas.top === stage.top &&
      canvas.left === stage.left &&
      document.documentElement.scrollWidth === innerWidth &&
      document.body.scrollWidth === innerWidth &&
      top.left >= 0 &&
      top.right <= innerWidth &&
      (phone ? top.height > 65 : top.height < 60) &&
      play.left >= 0 &&
      play.right <= innerWidth &&
      canvas.top < top.top &&
      canvas.bottom > play.bottom &&
      (!phone ||
        targets.every(el => {
          const r = el.getBoundingClientRect();
          return r.width >= 40 && r.height >= 40;
        }))
    );
  });
}

async function topControlsClear(page) {
  const panel = await drawer(page).boundingBox();
  const controls = await page.locator('#board-top :is(button, a):visible').all();
  if (!panel || !controls.length) return false;
  for (const control of controls) {
    const box = await control.boundingBox();
    if (
      !box ||
      (box.x < panel.x + panel.width &&
        box.x + box.width > panel.x &&
        box.y < panel.y + panel.height &&
        box.y + box.height > panel.y)
    )
      return false;
    await control.click({ trial: true });
  }
  return true;
}

async function tapEditTools(page) {
  const row = page.locator('#board-edit-row');
  const tools = ['fog', 'paint', 'walls', 'light', 'props', 'tokens', 'enc'];
  const settings = row.getByRole('button', { name: 'Ajustes del tablero' });
  const buttons = [...tools.map(id => tool(page, id)), settings];
  const bounds = await row.boundingBox();
  const { width, height } = page.viewportSize();
  const boxes = await Promise.all(buttons.map(button => button.boundingBox()));
  if (
    !bounds ||
    !boxes.every(
      box =>
        box &&
        box.x >= Math.max(0, bounds.x) &&
        box.x + box.width <= Math.min(width, bounds.x + bounds.width) &&
        box.y >= Math.max(0, bounds.y) &&
        box.y + box.height <= Math.min(height, bounds.y + bounds.height),
    )
  )
    return false;

  for (const id of tools) {
    const button = tool(page, id);
    await button.scrollIntoViewIfNeeded();
    await button.tap();
    await row.locator(`[data-tool="${id}"][aria-pressed="true"]`).waitFor();
  }
  await settings.scrollIntoViewIfNeeded();
  await settings.tap();
  await page.getByLabel('Estilo de la interfaz').waitFor();
  await page.locator('#modal [data-close]').first().tap();
  await tool(page, 'move').tap();
  return true;
}

async function noEmoji(page) {
  return page.evaluate(() =>
    [
      ...document.querySelectorAll(
        '#board-top, #board-tools, #board-drawer-tab, #board-dock, #board-panel, #board-hint',
      ),
    ].every(el => !/\p{Extended_Pictographic}|\uFE0F/u.test(el.textContent)),
  );
}

async function takeEvidence(browser, shots) {
  const page = await browser.newPage({ viewport: { width: 2280, height: 900 } });
  await page.setContent(`<!doctype html><html lang="es-AR"><meta charset="utf-8"><title>HUD del tablero</title>
    <style>
      *{box-sizing:border-box}body{margin:0;padding:24px;background:#0a1418;color:#efeadb;font:20px system-ui}
      h1{margin:0 0 18px;font-size:30px}h2{font-size:22px;margin:20px 0 8px}
      section{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:12px}
      figure{margin:0;text-align:center}figcaption{padding:6px 0;color:#c2d2d5}
      img{width:100%;border:1px solid #39555e;display:block;margin:auto}
      .phone img{width:260px}
    </style><h1>Cuaderno de aventura · HUD del tablero</h1>`);
  for (const group of shots) {
    await page.evaluate(({ title, phone, frames }) => {
      const heading = document.createElement('h2');
      heading.textContent = title;
      const section = document.createElement('section');
      if (phone) section.className = 'phone';
      for (const { label, data } of frames) {
        const figure = document.createElement('figure');
        const caption = document.createElement('figcaption');
        const img = new Image();
        caption.textContent = label;
        img.src = 'data:image/png;base64,' + data;
        figure.append(caption, img);
        section.append(figure);
      }
      document.body.append(heading, section);
    }, group);
  }
  await page.evaluate(() => Promise.all([...document.images].map(img => img.decode())));
  await page.screenshot({ path: path.join(OUT, 'hud.png'), fullPage: true });
  await page.close();
}

async function hud(browser, base, check, errors, evidence = false) {
  const groups = [];
  for (const [width, height] of [
    [1440, 900],
    [1024, 768],
    [390, 844],
  ]) {
    const phone = width === 390;
    const viewport = { width, height };
    const { context, page: dm, newPage, load, data } = await openBoard(browser, base, 'dm', viewport, errors);
    try {
      check(`HUD: mapa de borde a borde, sin desborde de página a ${width} × ${height}`, await layout(dm));
      if (width === 1440) {
        const sound = dm.locator('#board-top [data-sound-toggle]');
        const soundWasOn = await sound.getAttribute('aria-pressed');
        await sound.click();
        check(
          'HUD: al alternar el sonido cambia su estado y el icono sigue siendo SVG',
          (await sound.getAttribute('aria-pressed')) !== soundWasOn && (await noEmoji(dm)),
        );
        await sound.click();
        check(
          'HUD: Pixelado por defecto y fila de edición cerrada',
          (await root(dm).getAttribute('data-hud-style')) === 'pixel' && !(await tool(dm, 'paint').isVisible()),
        );
        await edit(dm).click();
        const before = await dm.locator('.board-play-dock').boundingBox();
        check(
          'HUD: abrir Edición del mapa conserva Mover',
          (await tool(dm, 'move').getAttribute('aria-pressed')) === 'true',
        );
        await setStyle(dm, 'clean', async () => {
          const icon = tool(dm, 'move').locator('.board-icon-line');
          check(
            'HUD: Limpio se aplica en el momento con sus SVG y mantiene las medidas',
            (await icon.isVisible()) &&
              (await root(dm).getAttribute('data-hud-style')) === 'clean' &&
              JSON.stringify(before) === JSON.stringify(await dm.locator('.board-play-dock').boundingBox()),
          );
        });
        await load(true);
        check(
          'HUD: la preferencia Limpio se restaura al recargar',
          (await root(dm).getAttribute('data-hud-style')) === 'clean',
        );
        await edit(dm).click();
        await setStyle(dm, 'pixel', async () => {
          const selected = tool(dm, 'move');
          check(
            'HUD: Pixelado se aplica en vivo con SVG pixelado y texto oscuro sobre oro',
            (await selected.locator('.board-icon-pixel').isVisible()) &&
              (await selected.evaluate(el => {
                const css = getComputedStyle(el);
                return css.color === 'rgb(18, 28, 29)' && css.backgroundColor === 'rgb(224, 190, 128)';
              })),
          );
        });
        await load(true);
        check(
          'HUD: la preferencia Pixelado se restaura al recargar',
          (await root(dm).getAttribute('data-hud-style')) === 'pixel' &&
            (await dm.evaluate(key => JSON.parse(localStorage.getItem(key)).hudStyle === 'pixel', PREFS)),
        );
        await edit(dm).click();
        await tool(dm, 'paint').click();
        await dm.locator('[data-action=bd-paint-code][data-v=s]').click();
        const cell = await canvasPoint(dm, 3.5, 5.5);
        await dm.mouse.click(cell.x, cell.y);
        await dm.waitForFunction(() => Board._state().terrain[5 * 32 + 3] === 's');
        await tool(dm, 'walls').click();
        for (const [x, y] of [
          [6, 5],
          [9, 5],
          [9, 5],
        ]) {
          const p = await canvasPoint(dm, x, y);
          await dm.mouse.click(p.x, p.y);
        }
        await dm.waitForFunction(
          () => Board._state().walls.length === 1 && !Object.keys(Board._state().pending).length,
        );
        check(
          'HUD: desde Editar mapa el DM pinta una casilla y traza una pared que se guardan',
          (await edit(dm).getAttribute('aria-expanded')) === 'true' &&
            data.maps[0].terrain.cells[5 * 32 + 3] === 's' &&
            JSON.stringify(data.maps[0].terrain.walls) === '[[6,5,9,5,0]]',
        );
        await edit(dm).click();
        check(
          'HUD: al cerrar la fila el DM conserva la herramienta y las opciones',
          !(await tool(dm, 'walls').isVisible()) && (await dm.locator('#board-panel').isVisible()),
        );
        await edit(dm).click();
        await dm.getByRole('button', { name: 'Ver como jugador', exact: true }).click();
        check(
          'HUD: Ver como jugador oculta la fila y sus opciones de edición',
          (await edit(dm).count()) === 0 &&
            (await tool(dm, 'walls').count()) === 0 &&
            !(await dm.locator('#board-panel').isVisible()),
        );
        await dm.getByRole('button', { name: 'Vista DM', exact: true }).click();
      }
      await edge(dm).click();
      check(
        `HUD: Mesa abre el cajón sin redimensionar el mapa a ${width}px`,
        (await drawer(dm).isVisible()) && (await layout(dm)) && (await noEmoji(dm)),
      );
      const close = phone ? drawer(dm).getByRole('button', { name: 'Cerrar panel' }) : edge(dm);
      await close.click();
      check(`HUD: el cajón se puede cerrar a ${width}px`, !(await drawer(dm).isVisible()));

      for (const style of ['clean', 'pixel']) {
        const group = {
          title: `${style === 'pixel' ? 'Pixelado' : 'Limpio'} · ${width} × ${height}`,
          phone,
          frames: [],
        };
        const capture = async (page, file, label) => {
          if (!evidence) return;
          await page.evaluate(() => document.fonts.ready);
          const buffer = await page.screenshot({ path: path.join(OUT, `${style}-${width}-${file}.png`) });
          group.frames.push({ label, data: buffer.toString('base64') });
        };
        const zoom = async page => {
          if (!evidence) return;
          if (phone) {
            for (let step = 0; step < 8; step++) await page.keyboard.press('=');
          } else {
            await page.mouse.move(width / 2, height / 2);
            await page.mouse.wheel(0, -60);
          }
          await page.evaluate(
            () => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))),
          );
        };
        if ((await root(dm).getAttribute('data-hud-style')) !== style) {
          await edit(dm).click();
          await setStyle(dm, style);
          await edit(dm).click();
        }
        await dm.locator('[data-action=bd-fit]').click();
        const deselect = dm.locator('#board-card [data-action=bd-deselect]');
        if (evidence && (await deselect.isVisible())) await deselect.click();
        await zoom(dm);
        await capture(dm, 'dm', 'DM');
        await edit(dm).click();
        await dm.locator('#board-edit-row').evaluate(el => {
          el.scrollLeft = 0;
        });
        check(
          `HUD: los controles de edición de ${style} son accesibles a ${width}px`,
          (await layout(dm)) && (await noEmoji(dm)),
        );
        await capture(dm, 'dm-edit', 'DM · Editar mapa');
        if (phone)
          check(
            `HUD: todas las herramientas de edición de ${style} están a la vista y responden al toque a ${width}px`,
            await tapEditTools(dm),
          );
        await edit(dm).click();
        await edge(dm).click();
        if (!phone)
          check(
            `HUD: todos los controles superiores de ${style} quedan accesibles con Mesa abierta a ${width} × ${height}`,
            await topControlsClear(dm),
          );
        await capture(dm, 'dm-drawer', 'DM · Mesa');
        await drawer(dm).getByRole('button', { name: 'Cerrar panel' }).click();

        const player = await openBoard(browser, base, 'player', viewport, errors, style);
        try {
          check(
            `HUD: el jugador no tiene edición y el mapa ocupa todo el tablero a ${width}px`,
            (await edit(player.page).count()) === 0 &&
              (await tool(player.page, 'paint').count()) === 0 &&
              (await tool(player.page, 'cast').isVisible()) &&
              (await layout(player.page)) &&
              (await noEmoji(player.page)),
          );
          await capture(player.page, 'player', 'Jugador');
          await edge(player.page).click();
          if (!phone)
            check(
              `HUD: todos los controles superiores de ${style} quedan accesibles con Acciones abiertas a ${width} × ${height}`,
              await topControlsClear(player.page),
            );
          check(
            `HUD: Acciones conserva Tirar prueba a ${width}px`,
            await drawer(player.page).getByRole('button', { name: 'Tirar prueba' }).isVisible(),
          );
        } finally {
          await player.context.close();
        }

        const tv = await newPage();
        await tv.goto(base + 'board.html?tv=1#hud');
        await tv.getByRole('button', { name: 'Pantalla completa' }).waitFor();
        check(
          `HUD: TV conserva mapa, turno y pantalla completa a ${width}px`,
          (await tv.locator('#board-turn').isVisible()) &&
            (await tv.locator('#board-tools button').count()) === 0 &&
            !(await edge(tv).isVisible()) &&
            (await noEmoji(tv)),
        );
        await zoom(tv);
        await capture(tv, 'tv', 'Tele');
        await tv.close();
        groups.push(group);
      }
    } finally {
      await context.close();
    }
  }
  if (evidence) await takeEvidence(browser, groups);
}

module.exports = hud;

if (require.main === module) {
  (async () => {
    fs.mkdirSync(OUT, { recursive: true });
    const server = await require('./browser-regressions').serve();
    const browser = await require('playwright').chromium.launch();
    try {
      const errors = [];
      await hud(
        browser,
        `http://127.0.0.1:${server.address().port}/`,
        (name, ok) => {
          assert.ok(ok, name);
          console.log('ok  ', name);
        },
        errors,
        true,
      );
      assert.deepEqual(errors, []);
      console.log('.tmp-test/hud/hud.png');
    } finally {
      await browser.close();
      server.close();
    }
  })().catch(error => {
    console.error(error);
    process.exitCode = 1;
  });
}
