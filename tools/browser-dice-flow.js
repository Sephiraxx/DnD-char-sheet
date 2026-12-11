// node tools/browser-dice-flow.js: prueba flujo dados-antes-del-conjuro, modo de dados y visibilidad del DM.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.join(__dirname, '..');
const fixture = require('../test/fixtures/wizard-3.json');

const wizardData = {
  ...fixture,
  name: 'Lyra',
  level: 5,
  known: ['fire-bolt', 'fireball'],
  prepared: ['fire-bolt', 'fireball'],
  slotsSpent: [0, 0, 0, 0, 0, 0, 0, 0, 0],
};

const allyData = {
  ...fixture,
  name: 'Bram',
  hp: 25,
  hpBase: 25,
  ac: 12,
};

const enemyData = {
  ...fixture,
  name: 'Cultista',
  enemyNpc: true,
  level: 3,
  known: ['fire-bolt'],
  prepared: ['fire-bolt'],
};

function makeBroker() {
  let seq = 0;
  const timeline = [];
  const feed = [];
  const listeners = new Map();
  const secrets = [{ combatant_id: 'foe1', monster_id: 'goblin', hp: 20, max_hp: 20, ac: 12, saves: { dex: 1 } }];
  const party = {
    campaign: { id: 'dice-flow', name: 'La cripta', dm_id: 'dm', settings: {} },
    characters: [
      { id: 'c1', owner_id: 'p1', name: 'Lyra', data: wizardData },
      { id: 'c2', owner_id: 'p2', name: 'Bram', data: allyData },
    ],
    enemyNpcs: [{ id: 'en1', owner_id: 'dm', name: 'Cultista', data: enemyData }],
    members: [],
    secrets,
    combatants: [
      { id: 'pc1', kind: 'pc', character_id: 'c1', name: 'Lyra', init: 18, conditions: [] },
      { id: 'pc2', kind: 'pc', character_id: 'c2', name: 'Bram', init: 15, conditions: [] },
      { id: 'foe1', kind: 'monster', name: 'Trasgo', init: 10, status: 'ileso', conditions: [] },
    ],
    encounter: { active: false, round: 1, current_id: 'pc1' },
    loot: [],
    homebrew: [],
  };
  const board = {
    board: { campaign_id: 'dice-flow', map_id: 'map' },
    maps: [
      {
        id: 'map',
        name: 'Sala',
        sort: 0,
        grid: { cols: 12, rows: 12 },
        terrain: { cells: 'f'.repeat(144), props: [], walls: [] },
        fog: { on: false },
      },
    ],
    tokens: [
      {
        id: 'hero',
        map_id: 'map',
        kind: 'pc',
        character_id: 'c1',
        combatant_id: 'pc1',
        name: 'Lyra',
        x: 1,
        y: 6,
        size: 1,
      },
      {
        id: 'ally',
        map_id: 'map',
        kind: 'pc',
        character_id: 'c2',
        combatant_id: 'pc2',
        name: 'Bram',
        x: 5,
        y: 6,
        size: 1,
      },
      {
        id: 'foe',
        map_id: 'map',
        kind: 'monster',
        combatant_id: 'foe1',
        name: 'Trasgo',
        x: 6,
        y: 6,
        size: 1,
      },
      {
        id: 'cultist',
        map_id: 'map',
        kind: 'monster',
        character_id: 'en1',
        name: 'Cultista',
        x: 9,
        y: 6,
        size: 1,
      },
    ],
  };

  function partyFor(who) {
    return {
      ...party,
      viewerIsDM: who === 'dm',
      secrets: who === 'dm' ? secrets : [],
      enemyNpcs: who === 'dm' ? party.enemyNpcs : [],
    };
  }

  function emitEvent(ev) {
    for (const [id, page] of listeners.entries()) {
      if (ev.visibility !== 'all' && id !== 'dm' && id !== ev.author_id) continue;
      page.evaluate(e => window.flowOnChange?.('events', { eventType: 'INSERT', new: e }), ev).catch(() => {});
    }
  }

  function post(who, campaignId, kind, payload, opts = {}) {
    const ev = {
      id: ++seq,
      campaign_id: campaignId,
      author_id: who,
      kind,
      payload,
      target_character: opts.target || null,
      visibility: opts.visibility || 'all',
      created_at: new Date().toISOString(),
      applied_at: null,
    };
    timeline.push({ type: 'event', who, ev });
    if (!payload?.boardOnly) feed.unshift(ev);
    emitEvent(ev);
    return ev;
  }

  function resolveAttack(who, id, total, natural, label, attacker) {
    const sec = secrets.find(s => s.combatant_id === id);
    const ac = sec ? sec.ac : 12;
    const hit = natural !== 1 && (natural === 20 || total >= ac);
    post(who, 'dice-flow', 'attack', { total, natural, label, attacker, hit, targetId: id }, { visibility: 'all' });
    return { hit, name: 'Trasgo', ac };
  }

  function damageCombatant(id, amount) {
    const sec = secrets.find(s => s.combatant_id === id);
    if (sec) sec.hp = Math.max(0, sec.hp - amount);
    return { name: 'Trasgo', status: sec && sec.hp <= 0 ? 'derrotado' : 'herido' };
  }

  return { timeline, feed, partyFor, board, post, resolveAttack, damageCombatant, listeners };
}

async function openClient(
  browser,
  base,
  broker,
  who,
  { style = 'clean', diceMode = 'auto', url, data, characterId, errors },
) {
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    serviceWorkers: 'block',
    reducedMotion: 'reduce',
  });
  context.setDefaultTimeout(12000);
  await context.addInitScript(
    ([hudStyle, mode]) => {
      localStorage.setItem('dnd-ui-style', hudStyle);
      if (mode) localStorage.setItem('dnd-dice-mode', mode);
      else localStorage.removeItem('dnd-dice-mode');
    },
    [style, diceMode],
  );
  await context.exposeFunction('flowParty', () => broker.partyFor(who));
  await context.exposeFunction('flowBoard', () => broker.board);
  await context.exposeFunction('flowEvents', () =>
    broker.feed.filter(e => e.visibility === 'all' || who === 'dm' || e.author_id === who),
  );
  await context.exposeFunction('flowPost', (c, k, p, o) => broker.post(who, c, k, p, o));
  await context.exposeFunction('flowResolveAttack', (id, total, nat, label, attacker) =>
    broker.resolveAttack(who, id, total, nat, label, attacker),
  );
  await context.exposeFunction('flowDamageCombatant', (id, amount) => broker.damageCombatant(id, amount));
  await context.exposeFunction('flowBoardMsg', m => broker.timeline.push({ type: 'board', who, msg: m }));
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
          enabled: true, user: async () => ({ id: '${who === 'dm' ? 'dm' : who}' }), hasSession: () => false,
          party: flowParty, board: flowBoard, events: flowEvents,
          post: flowPost,
          resolveAttack: flowResolveAttack,
          damageCombatant: flowDamageCombatant,
          updateSecret: async () => {},
          updateCombatant: async () => {},
          subscribe: async (_, handler) => { window.flowOnChange = handler; return () => {}; },
          subscribeBoard: async () => ({ send: flowBoardMsg, close() {} }),
          broadcastSpellTargets: async () => {},
          preparedEncounters: async () => [], spellZones: async () => [],
          addTokens: async () => [], hiddenTurnsReady: async () => true,
          reconcile: async key => ({ action: 'none', link: Cloud.link(key) }),
          changed() {}, pendingCommands: async () => [], markApplied: async () => {}, flush: async () => true,
        });`,
    }),
  );
  const page = await context.newPage();
  page.on('pageerror', err => errors.push(`Flujo de dados (${who}): ${err.message}`));
  let target = url;
  if (data) {
    await page.goto(base + 'app.html');
    const id = await page.evaluate(
      ({ sheet, cid }) => {
        const id = CharacterStorage.add(Rules.validate(sheet));
        localStorage.setItem('dnd-party-active-v1', id);
        Cloud.setLink('dnd-character-' + id, {
          campaignId: 'dice-flow',
          campaignName: 'La cripta',
          characterId: cid,
        });
        return id;
      },
      { sheet: data, cid: characterId },
    );
    // A PNJ sheet only opens the way the DM screen opens it: with ?aliado=<local id>, never as the default sheet.
    if (data.enemyNpc === true || data.friendlyNpc === true) {
      const [path, hash = ''] = url.split('#');
      target = path + (path.includes('?') ? '&' : '?') + 'aliado=' + encodeURIComponent(id) + (hash ? '#' + hash : '');
    }
  }
  await page.goto(base + target);
  await page.waitForFunction(() => typeof window.flowOnChange === 'function');
  return { context, page };
}

async function canvasPoint(page, gx, gy) {
  return page.evaluate(
    ([x, y]) => {
      const rect = document.querySelector('#board').getBoundingClientRect();
      const { x: vx, y: vy, s } = Board._state().view;
      return { x: rect.left + vx + x * Miniatures.boardCell * s, y: rect.top + vy + y * Miniatures.boardCell * s };
    },
    [gx, gy],
  );
}

async function run(browser, base, check, errors) {
  // 1. Flujo completo: Bola de fuego (a), Descarga de fuego acierto/fallo (b), Seguir (c) y visibilidad DM (d).
  const broker = makeBroker();
  const dmClient = await openClient(browser, base, broker, 'dm', {
    url: 'dm.html#dice-flow',
    diceMode: 'auto',
    errors,
  });
  const allyClient = await openClient(browser, base, broker, 'c2', {
    url: 'app.html?dice-flow#combat',
    data: allyData,
    characterId: 'c2',
    diceMode: 'auto',
    errors,
  });
  const wizClient = await openClient(browser, base, broker, 'c1', {
    url: 'app.html?dice-flow#combat',
    data: wizardData,
    characterId: 'c1',
    diceMode: 'auto',
    errors,
  });
  broker.listeners.set('dm', dmClient.page);
  broker.listeners.set('c2', allyClient.page);
  broker.listeners.set('c1', wizClient.page);

  try {
    const wiz = wizClient.page;
    await wiz.getByRole('button', { name: 'Tablero', exact: true }).click();
    await wiz.waitForFunction(() => window.Board?._state().mapId === 'map' && window.Board?._state().channel);

    // (a) Bola de fuego: pedidos -> salvaciones automáticas -> dado de daño -> spell-fx
    await wiz.locator('[data-tool="cast"]').click();
    await wiz.locator('#board-casting .bc-pick[data-bc="choose"][data-value="fireball"]').click();
    await wiz.locator('#board-casting .bc-aim').waitFor();
    await wiz.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))));
    const dragStart = await canvasPoint(wiz, 4.5, 6);
    const dragEnd = await canvasPoint(wiz, 6, 6);
    await wiz.mouse.move(dragStart.x, dragStart.y);
    await wiz.mouse.down();
    await wiz.mouse.move(dragEnd.x, dragEnd.y, { steps: 4 });
    await wiz.mouse.up();
    await wiz.locator('#board-casting [data-bc="confirm"]').click();
    await wiz.locator('#board-casting .bc-result').waitFor();

    const fireballIdx = {
      areaSave: broker.timeline.findIndex(x => x.type === 'event' && x.ev.kind === 'area-save'),
      creatureSave: broker.timeline.findIndex(x => x.type === 'event' && x.ev.kind === 'creature-save'),
      allyResp: broker.timeline.findIndex(x => x.type === 'event' && x.ev.kind === 'roll-response' && x.who === 'c2'),
      dmResp: broker.timeline.findIndex(
        x => x.type === 'event' && x.ev.kind === 'creature-save-result' && x.who === 'dm',
      ),
      dmgRoll: broker.timeline.findIndex(
        x => x.type === 'event' && x.ev.kind === 'roll' && x.who === 'c1' && x.ev.payload.label === 'Bola de fuego',
      ),
      fx: broker.timeline.findIndex(x => x.type === 'board' && x.msg.t === 'spell-fx' && x.msg.cast?.id === 'fireball'),
    };
    const fbResultText = await wiz.locator('#board-casting .bc-result').innerText();
    const allSavesPublic =
      broker.timeline[fireballIdx.allyResp]?.ev.visibility === 'all' &&
      broker.timeline[fireballIdx.dmResp]?.ev.visibility === 'all';
    check(
      'Flujo de dados: Bola de fuego envía pedidos, espera salvaciones automáticas, tira daño y luego proyecta spell-fx',
      fireballIdx.areaSave >= 0 &&
        fireballIdx.creatureSave >= 0 &&
        fireballIdx.allyResp > fireballIdx.areaSave &&
        fireballIdx.dmResp > fireballIdx.creatureSave &&
        fireballIdx.dmgRoll > Math.max(fireballIdx.allyResp, fireballIdx.dmResp) &&
        fireballIdx.fx > fireballIdx.dmgRoll &&
        allSavesPublic &&
        fbResultText.includes('Bram') &&
        fbResultText.includes('Trasgo') &&
        !fbResultText.includes('pendiente'),
      JSON.stringify({ fireballIdx, fbResultText }),
    );
    await wiz.locator('#board-casting .bc-result [data-bc="close"]').first().click();

    // (b1) Descarga de fuego: impacto -> ataque antes de daño antes de spell-fx
    broker.timeline.length = 0;
    await wiz.locator('[data-tool="cast"]').click();
    await wiz.waitForFunction(
      () => document.querySelector('#board-casting .bc-pick[data-value="fire-bolt"]')?.disabled === false,
    );
    await wiz.locator('#board-casting .bc-pick[data-bc="choose"][data-value="fire-bolt"]').click();
    await wiz.locator('#board-casting .bc-aim').waitFor();
    const foePt = await canvasPoint(wiz, 6.5, 6.5);
    await wiz.mouse.click(foePt.x, foePt.y);
    await wiz.getByRole('button', { name: 'Uso mis propios dados' }).click();
    await wiz.locator('#board-casting [name="physicalD20"]').fill('18');
    // La jugadora acercó la cámara a mano sobre Lyra: el lanzamiento no debe volver a encuadrar (antes saltaba
    // al alcance del conjuro). En un mapa chico el tablero puede reajustarse al cambiar el alto del panel, por eso se
    // mira el zoom elegido y que Lyra siga a la vista.
    const caster = () =>
      wiz.evaluate(() => {
        const S = Board._state(),
          t = S.tokens.find(k => k.character_id === 'c1'),
          c = Miniatures.boardCell,
          cv = document.querySelector('#board');
        const px = (t.x + 0.5) * c * S.view.s + S.view.x,
          py = (t.y + 0.5) * c * S.view.s + S.view.y;
        return { s: S.view.s, visible: px >= 0 && px <= cv.clientWidth && py >= 0 && py <= cv.clientHeight };
      });
    await wiz.evaluate(() => {
      const S = Board._state(),
        t = S.tokens.find(k => k.character_id === 'c1'),
        c = Miniatures.boardCell,
        cv = document.querySelector('#board'),
        s = 1.6;
      Object.assign(S.view, {
        s,
        x: cv.clientWidth / 2 - (t.x + 0.5) * c * s,
        y: cv.clientHeight / 3 - (t.y + 0.5) * c * s,
      });
      S.touched = true;
      S.dirty = true;
    });
    const viewBefore = await caster();
    await wiz.locator('#board-casting [data-bc="confirm"]').click();
    await wiz.locator('#board-casting .bc-result').waitFor();
    await wiz.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))));
    const viewAfter = await caster();
    check(
      'Lanzar: con tu ficha a la vista, la cámara no vuelve a encuadrar después del lanzamiento',
      viewBefore.visible && viewAfter.visible && Math.abs(viewAfter.s - viewBefore.s) < 0.01,
      JSON.stringify({ viewBefore, viewAfter }),
    );
    const hitIdx = {
      atk: broker.timeline.findIndex(x => x.type === 'event' && x.ev.kind === 'attack'),
      dmg: broker.timeline.findIndex(
        x => x.type === 'event' && x.ev.kind === 'roll' && x.ev.payload.label.startsWith('Daño de '),
      ),
      fx: broker.timeline.findIndex(
        x => x.type === 'board' && x.msg.t === 'spell-fx' && x.msg.cast?.id === 'fire-bolt',
      ),
    };
    const hitFx = broker.timeline[hitIdx.fx]?.msg.cast;
    check(
      'Flujo de dados: Descarga de fuego impacta en orden ataque -> daño -> spell-fx',
      hitIdx.atk >= 0 && hitIdx.dmg > hitIdx.atk && hitIdx.fx > hitIdx.dmg && hitFx?.targets?.includes('foe'),
      JSON.stringify({ hitIdx, hitFx }),
    );
    await wiz.locator('#board-casting .bc-result [data-bc="close"]').first().click();

    // (b2) Descarga de fuego: fallo -> sin daño, spell-fx pasa de largo sin objetivos
    broker.timeline.length = 0;
    await wiz.locator('[data-tool="cast"]').click();
    await wiz.locator('#board-casting .bc-pick[data-bc="choose"][data-value="fire-bolt"]').click();
    await wiz.locator('#board-casting .bc-aim').waitFor();
    const foePt2 = await canvasPoint(wiz, 6.5, 6.5);
    await wiz.mouse.click(foePt2.x, foePt2.y);
    await wiz.getByRole('button', { name: 'Uso mis propios dados' }).click();
    await wiz.locator('#board-casting [name="physicalD20"]').fill('2');
    await wiz.locator('#board-casting [data-bc="confirm"]').click();
    await wiz.locator('#board-casting .bc-result').waitFor();
    const hasMissDmg = broker.timeline.some(
      x => x.type === 'event' && x.ev.kind === 'roll' && x.ev.payload.label.startsWith('Daño de '),
    );
    const missFx = broker.timeline.find(x => x.type === 'board' && x.msg.t === 'spell-fx')?.msg.cast;
    check(
      'Flujo de dados: Descarga de fuego fallada no tira daño y apunta más allá del objetivo sin blancos',
      !hasMissDmg &&
        missFx?.targets?.length === 0 &&
        Math.abs(missFx.point.x - 7.5) < 0.05 &&
        Math.abs(missFx.point.y - 6.5) < 0.05,
      JSON.stringify({ hasMissDmg, missFx }),
    );
    await wiz.locator('#board-casting .bc-result [data-bc="close"]').first().click();

    // (c) Seguir termina la espera anticipadamente
    broker.listeners.delete('dm');
    broker.listeners.delete('c2');
    broker.timeline.length = 0;
    await wiz.locator('[data-tool="cast"]').click();
    await wiz.locator('#board-casting .bc-pick[data-bc="choose"][data-value="fireball"]').click();
    await wiz.locator('#board-casting .bc-aim').waitFor();
    await wiz.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))));
    const s2 = await canvasPoint(wiz, 4.5, 6);
    const e2 = await canvasPoint(wiz, 6, 6);
    await wiz.mouse.move(s2.x, s2.y);
    await wiz.mouse.down();
    await wiz.mouse.move(e2.x, e2.y, { steps: 4 });
    await wiz.mouse.up();
    await wiz.locator('#board-casting [data-bc="confirm"]').click();
    await wiz.locator('#board-casting .bc-waiting').waitFor();
    const waitingText = await wiz.locator('#board-casting .bc-wait-bar').innerText();
    await wiz.locator('#board-casting [data-bc="skip-wait"]').click();
    await wiz.locator('#board-casting .bc-result').waitFor();
    const skipDmg = broker.timeline.findIndex(
      x => x.type === 'event' && x.ev.kind === 'roll' && x.ev.payload.label === 'Bola de fuego',
    );
    const skipFx = broker.timeline.findIndex(x => x.type === 'board' && x.msg.t === 'spell-fx');
    check(
      'Flujo de dados: «Seguir» cierra la espera de salvaciones y continúa con daño y animación',
      waitingText.includes('Esperando salvaciones (0/2)') && skipDmg >= 0 && skipFx > skipDmg,
      JSON.stringify({ waitingText, skipDmg, skipFx }),
    );
    await wiz.locator('#board-casting .bc-result [data-bc="close"]').first().click();

    // (c2) La lista abierta sigue a la ficha: gastar la acción la apaga y un turno nuevo la vuelve a encender,
    // sin cerrar ni reabrir la lista.
    await wiz.evaluate(() => commit('Inicio de turno', s => Combat.start(s)));
    await wiz.locator('[data-tool="cast"]').click();
    const boltPick = wiz.locator('#board-casting .bc-pick[data-bc="choose"][data-value="fire-bolt"]');
    await boltPick.waitFor();
    await wiz.locator('#board-casting input[type="search"]').fill('desc');
    const openBefore = await boltPick.isEnabled();
    await wiz.evaluate(() => commit('Acción: prueba', s => Combat.use(s, 'action', 'Prueba')));
    await wiz.waitForFunction(
      () => document.querySelector('#board-casting .bc-pick[data-value="fire-bolt"]')?.disabled === true,
    );
    const usedReason = await wiz.locator('#board-casting .bc-spell.unavailable').first().innerText();
    await wiz.evaluate(() => commit('Inicio de turno', s => Combat.start(s)));
    await wiz.waitForFunction(
      () => document.querySelector('#board-casting .bc-pick[data-value="fire-bolt"]')?.disabled === false,
    );
    const keptSearch = await wiz.locator('#board-casting input[type="search"]').inputValue();
    check(
      'Lanzar: la lista abierta se apaga al gastar la acción y se vuelve a encender en el turno nuevo, sin reabrirla',
      openBefore && usedReason.includes('Acción usada') && keptSearch === 'desc',
      JSON.stringify({ openBefore, usedReason, keptSearch }),
    );
    await wiz.locator('#board-casting [data-bc="close"]').first().click();
    await wiz.evaluate(() => commit('Fin del combate', s => Combat.finish(s)));

    // (d) Visibilidad del DM: ataque de monstruo en dm.html + enemigo controlado en tablero
    const dm = dmClient.page;
    await dm.evaluate(() => MonsterUI.load());
    await dm.waitForFunction(() => Boolean(window.MonsterData));
    broker.timeline.length = 0;
    await dm.getByRole('button', { name: 'Trasgo', exact: true }).click();
    await dm.locator('#modal[open] [data-action="monster-attack"]').first().click();
    await dm.locator('#modal[open] [data-action="monster-roll-attack"]').click();
    await dm.locator('#attack-log p').first().waitFor();
    await dm.locator('#modal[open] [data-action="monster-roll-damage"]').click();
    const dmPrivateRolls = broker.timeline.filter(x => x.type === 'event' && x.ev.kind === 'roll');
    await dm.locator('#modal[open] [name="publicRoll"]').check();
    await dm.locator('#modal[open] [data-action="monster-roll-attack"]').click();
    await dm.locator('#modal[open] [data-action="monster-roll-damage"]').click();
    const dmPublicRolls = broker.timeline.filter(x => x.type === 'event' && x.ev.kind === 'roll').slice(2);
    check(
      'Visibilidad del DM: los ataques de monstruo son privados por defecto y públicos con «Mostrar a la mesa»',
      dmPrivateRolls.length === 2 &&
        dmPrivateRolls.every(r => r.ev.visibility === 'dm') &&
        dmPublicRolls.length === 2 &&
        dmPublicRolls.every(r => r.ev.visibility === 'all'),
      JSON.stringify({ dmPrivateRolls, dmPublicRolls }),
    );
    await dm.keyboard.press('Escape');

    const enemyClient = await openClient(browser, base, broker, 'dm', {
      url: 'app.html?dice-flow#combat',
      data: enemyData,
      characterId: 'en1',
      diceMode: 'auto',
      errors,
    });
    try {
      const en = enemyClient.page;
      await en.getByRole('button', { name: 'Tablero', exact: true }).click();
      await en.waitForFunction(() => window.Board?._state().mapId === 'map' && window.Board?._state().channel);
      broker.timeline.length = 0;
      await en.locator('[data-tool="cast"]').click();
      await en.locator('#board-casting .bc-pick[data-bc="choose"][data-value="fire-bolt"]').click();
      await en.locator('#board-casting .bc-aim').waitFor();
      const allyPt = await canvasPoint(en, 5.5, 6.5);
      await en.mouse.click(allyPt.x, allyPt.y);
      await en.getByRole('button', { name: 'Uso mis propios dados' }).click();
      await en.locator('#board-casting [name="physicalD20"]').fill('18');
      await en.locator('#board-casting [data-bc="confirm"]').click();
      await en.locator('#board-casting .bc-result').waitFor();
      const enPrivate = broker.timeline.filter(x => x.type === 'event' && x.ev.kind === 'roll');
      await en.locator('#board-casting .bc-result [data-bc="close"]').first().click();

      broker.timeline.length = 0;
      await en.locator('[data-tool="cast"]').click();
      await en.locator('#board-casting .bc-pick[data-bc="choose"][data-value="fire-bolt"]').click();
      await en.locator('#board-casting .bc-aim').waitFor();
      const allyPt2 = await canvasPoint(en, 5.5, 6.5);
      await en.mouse.click(allyPt2.x, allyPt2.y);
      await en.getByRole('button', { name: 'Uso mis propios dados' }).click();
      await en.locator('#board-casting [name="physicalD20"]').fill('18');
      await en.locator('#board-casting [name="publicRoll"]').check();
      await en.locator('#board-casting [data-bc="confirm"]').click();
      await en.locator('#board-casting .bc-result').waitFor();
      const enPublic = broker.timeline.filter(
        x =>
          x.type === 'event' && (x.ev.kind === 'roll' || (x.ev.kind === 'attack' && Array.isArray(x.ev.payload.rolls))),
      );
      check(
        'Visibilidad del DM: PNJ enemigo oculta tiradas por defecto y las muestra con «Mostrar a la mesa»',
        enPrivate.length === 2 &&
          enPrivate.every(r => r.ev.visibility === 'dm') &&
          enPublic.length === 2 &&
          enPublic.every(r => r.ev.visibility === 'all'),
        JSON.stringify({ enPrivate, enPublic }),
      );
    } finally {
      await enemyClient.context.close();
    }
  } finally {
    await wizClient.context.close();
    await allyClient.context.close();
    await dmClient.context.close();
  }

  // (e) Diálogo de modo de dados (una sola vez, persiste, Físicos vs Automáticos + Inspiración) en Limpio y Pixelado (390 px)
  for (const style of ['clean', 'pixel']) {
    const modeBroker = makeBroker();
    const fresh = await openClient(browser, base, modeBroker, 'c2', {
      url: 'app.html?dice-flow#combat',
      data: { ...allyData, heroicInspiration: true },
      characterId: 'c2',
      diceMode: null,
      style,
      errors,
    });
    modeBroker.listeners.set('c2', fresh.page);
    try {
      const p = fresh.page;
      await p.getByRole('button', { name: 'Tablero', exact: true }).click();
      await p.locator('#modal[open]').getByRole('heading', { name: '¿Cómo tirás los dados?' }).waitFor();
      const fits = await p.evaluate(() => {
        const box = document.querySelector('#modal').getBoundingClientRect();
        return box.left >= 0 && box.right <= 390;
      });
      await p.locator('#modal[open] [data-dice-mode-pick="physical"]').click();
      await p.locator('#modal').waitFor({ state: 'hidden' });
      const storedPhysical = await p.evaluate(() => localStorage.getItem('dnd-dice-mode'));

      // Al cerrar y reabrir el tablero, no vuelve a preguntar.
      await p.getByRole('button', { name: 'Cerrar el tablero' }).click();
      await p.getByRole('button', { name: 'Tablero', exact: true }).click();
      await p.waitForFunction(() => window.Board?._state().mapId === 'map');
      const askedAgain = await p.locator('#modal[open]').isVisible();

      // Con Físicos, un area-save abre el diálogo de d20 actual.
      await p.evaluate(() =>
        window.flowOnChange('events', {
          eventType: 'INSERT',
          new: {
            id: 901,
            campaign_id: 'dice-flow',
            author_id: 'c1',
            kind: 'area-save',
            target_character: 'c2',
            visibility: 'all',
            created_at: new Date().toISOString(),
            payload: {
              spell: 'Bola de fuego',
              caster: 'Lyra',
              ability: 'dex',
              abilityName: 'Destreza',
              dc: 14,
              damage: 20,
              half: true,
            },
          },
        }),
      );
      // Físicos: se abre el diálogo de siempre, con el d20 propio dentro de «dados físicos» (plegado).
      await p.locator('#modal[open] [name="myD20"]').waitFor({ state: 'attached' });
      const physicalDialogOpened = (await p.locator('#modal[open] [name="myD20"]').count()) === 1;
      await p.keyboard.press('Escape');
      await p.locator('#modal').waitFor({ state: 'hidden' });

      // Cambiar a Automáticos desde Ajustes del tablero y probar Inspiración. El pedido abrió el panel de
      // Acciones, que en el teléfono tapa los botones: se cierra primero.
      const dockClose = p.locator('#board-dock [data-action="bd-dock-min"]');
      if (await dockClose.isVisible()) await dockClose.click();
      await p.getByRole('button', { name: 'Ajustes del tablero', exact: true }).click();
      await p.locator('#modal[open] [data-dice-mode-select]').selectOption('auto');
      await p.keyboard.press('Escape');
      await p.locator('#modal').waitFor({ state: 'hidden' });
      const storedAuto = await p.evaluate(() => localStorage.getItem('dnd-dice-mode'));

      modeBroker.timeline.length = 0;
      await p.evaluate(() =>
        window.flowOnChange('events', {
          eventType: 'INSERT',
          new: {
            id: 902,
            campaign_id: 'dice-flow',
            author_id: 'c1',
            kind: 'area-save',
            target_character: 'c2',
            visibility: 'all',
            created_at: new Date().toISOString(),
            payload: {
              spell: 'Relámpago',
              caster: 'Lyra',
              ability: 'dex',
              abilityName: 'Destreza',
              dc: 14,
              damage: 20,
              half: true,
            },
          },
        }),
      );
      await p.locator('#modal[open] [data-save-insp="use"]').waitFor();
      await p.locator('#modal[open] [data-save-insp="use"]').click();
      await p.locator('#modal').waitFor({ state: 'hidden' });
      await p.waitForFunction(() => !state.heroicInspiration);
      const autoResp = modeBroker.timeline.find(x => x.type === 'event' && x.ev.kind === 'roll-response')?.ev;
      check(
        `Modo de dados (${style}, 390px): pregunta una vez, persiste Físicos/Automáticos y usa Inspiración con 2d20`,
        fits &&
          storedPhysical === 'physical' &&
          !askedAgain &&
          physicalDialogOpened &&
          storedAuto === 'auto' &&
          autoResp?.visibility === 'all' &&
          autoResp?.payload?.rolls?.length === 2,
        JSON.stringify({ fits, storedPhysical, askedAgain, physicalDialogOpened, storedAuto, autoResp }),
      );
    } finally {
      await fresh.context.close();
    }
  }

  // (f) Herramienta Dados del tablero: jugador 3d6+2 -> DM, DM oculto no llega al jugador, moneda, y ajuste en celular
  const freeBroker = makeBroker();
  const freeDm = await openClient(browser, base, freeBroker, 'dm', {
    url: 'dm.html#dice-flow',
    diceMode: 'auto',
    errors,
  });
  const freePlayer = await openClient(browser, base, freeBroker, 'c1', {
    url: 'app.html?dice-flow#combat',
    data: wizardData,
    characterId: 'c1',
    diceMode: 'auto',
    errors,
  });
  freeBroker.listeners.set('dm', freeDm.page);
  freeBroker.listeners.set('c1', freePlayer.page);
  try {
    const dm = freeDm.page;
    const p = freePlayer.page;
    await p.getByRole('button', { name: 'Tablero', exact: true }).click();
    await p.waitForFunction(() => window.Board?._state().mapId === 'map' && window.Board?._state().channel);
    await dm.evaluate(() => actions['board-open']());
    await dm.waitForFunction(() => window.Board?._state().mapId === 'map' && window.Board?._state().channel);

    await p.evaluate(() => {
      window.__seenRollIds = [];
      const orig = Board.onRoll;
      Board.onRoll = (ev, req) => {
        if (ev?.id != null) window.__seenRollIds.push(ev.id);
        return orig(ev, req);
      };
    });

    // 1. Jugador abre Dados y tira 3d6+2 -> llega al DM con total correcto y boardMap.
    await p.locator('#board-tools [data-tool="dice"]').click();
    await p.locator('#board-panel[data-tool="dice"]').waitFor();
    await p.locator('#board-panel [data-action="bd-dice-die"][data-v="6"]').click();
    await p.locator('#board-panel [data-action="bd-dice-count"]').fill('3');
    await p.locator('#board-panel [data-action="bd-dice-mod"]').fill('2');
    await p.locator('#board-panel [data-action="bd-dice-reason"]').fill('Daño libre');
    await p.locator('#board-panel [data-action="bd-dice-roll"]').click();

    await p.locator('#roll-fx .roll-card').waitFor();
    await dm.waitForFunction(() => feed.some(e => e.kind === 'roll' && e.payload?.label === 'Daño libre'));
    const playerRollEv = freeBroker.timeline.find(x => x.type === 'event' && x.ev.payload?.label === 'Daño libre')?.ev;
    const dmSeenRoll = await dm.evaluate(() => feed.find(e => e.kind === 'roll' && e.payload?.label === 'Daño libre'));
    const playerCardText = await p.locator('#roll-fx .roll-detail').innerText();
    const expectedTotal = dmSeenRoll?.payload?.rolls?.reduce((a, b) => a + b, 0) + 2;
    check(
      'Dados del tablero: el jugador tira 3d6+2 y llega al DM con total correcto y boardMap',
      Boolean(playerRollEv) &&
        Boolean(dmSeenRoll) &&
        dmSeenRoll.payload.character === 'Lyra' &&
        dmSeenRoll.payload.boardMap === 'map' &&
        dmSeenRoll.payload.rolls.length === 3 &&
        dmSeenRoll.payload.bonus === 2 &&
        dmSeenRoll.payload.total === expectedTotal &&
        dmSeenRoll.payload.dice.length === 3 &&
        playerCardText.includes(`3d6 + 2 = ${expectedTotal}`),
      JSON.stringify({ dmSeenRoll, playerCardText }),
    );

    // 2. El DM tira un d20 oculto -> el jugador no lo recibe.
    await dm.locator('#board-tools [data-tool="dice"]').click();
    await dm.locator('#board-panel[data-tool="dice"]').waitFor();
    await dm.locator('#board-panel [data-action="bd-dice-die"][data-v="20"]').click();
    await dm.locator('#board-panel [data-action="bd-dice-reason"]').fill('Trampa oculta');
    await dm.locator('#board-panel [data-action="bd-dice-secret"]').check();
    await dm.locator('#board-panel [data-action="bd-dice-roll"]').click();

    await dm.waitForFunction(() => feed.some(e => e.kind === 'roll' && e.payload?.label === 'Trampa oculta'));
    await p.waitForTimeout(250);
    const hiddenEv = await dm.evaluate(() => feed.find(e => e.kind === 'roll' && e.payload?.label === 'Trampa oculta'));
    const playerGotHidden = await p.evaluate(id => window.__seenRollIds.includes(id), hiddenEv.id);
    check(
      'Dados del tablero: la tirada oculta del DM queda solo para el DM y no llega al jugador',
      hiddenEv.visibility === 'dm' &&
        hiddenEv.payload.character === 'DM' &&
        hiddenEv.payload.boardMap === 'map' &&
        !playerGotHidden,
      JSON.stringify({ hiddenEv, playerGotHidden }),
    );

    // 3. Moneda muestra Cara o Cruz sin cantidad ni modificador.
    await p.locator('#board-panel [data-action="bd-dice-die"][data-v="2"]').click();
    const coinNoInputs =
      (await p.locator('#board-panel [data-action="bd-dice-count"]').count()) === 0 &&
      (await p.locator('#board-panel [data-action="bd-dice-mod"]').count()) === 0;
    await p.locator('#board-panel [data-action="bd-dice-roll"]').click();
    await p.waitForFunction(() => {
      const t = document.querySelector('#roll-fx .roll-total')?.textContent;
      return t === 'Cara' || t === 'Cruz';
    });
    const coinEv = freeBroker.timeline
      .slice()
      .reverse()
      .find(x => x.type === 'event' && x.ev.kind === 'roll' && x.ev.payload?.coin)?.ev;
    const coinTotalText = await p.locator('#roll-fx .roll-total').innerText();
    check(
      'Dados del tablero: la moneda muestra Cara o Cruz sin cantidad ni modificador',
      coinNoInputs &&
        Boolean(coinEv) &&
        (coinEv.payload.total === 'Cara' || coinEv.payload.total === 'Cruz') &&
        coinEv.payload.bonus === 0 &&
        (coinTotalText === 'Cara' || coinTotalText === 'Cruz'),
      JSON.stringify({ coinNoInputs, coinEv, coinTotalText }),
    );

    // 4. El panel entra en un celular (390 px) con objetivos de al menos 40 px en Limpio y Pixelado.
    await p.locator('#board-panel [data-action="bd-dice-die"][data-v="20"]').click();
    for (const style of ['clean', 'pixel']) {
      await p.evaluate(s => UIStyle.set(s), style);
      await p.waitForFunction(s => document.documentElement.dataset.uiStyle === s, style);
      const layout = await p.evaluate(() => {
        const panel = document.querySelector('#board-panel');
        const body = panel?.querySelector('.board-panel-body');
        const rect = panel?.getBoundingClientRect();
        const controls = [...panel.querySelectorAll('button, .ui-control, .board-check, summary')].filter(el =>
          el.checkVisibility({ visibilityProperty: true }),
        );
        const minOk = controls.every(el => {
          const r = el.getBoundingClientRect();
          const needWidth = el.matches('button, .ui-chip');
          return r.height >= 40 && (!needWidth || r.width >= 40);
        });
        return {
          fits: Boolean(rect && rect.left >= 0 && rect.right <= 390 && rect.top >= 0 && rect.bottom <= 844),
          noPageOverflow: document.documentElement.scrollWidth <= 390,
          noBodyOverflow: Boolean(body && body.scrollWidth <= body.clientWidth + 1),
          minOk,
          count: controls.length,
        };
      });
      check(
        `Dados del tablero (${style}, 390px): el panel entra en el celular con objetivos de al menos 40 px`,
        layout.fits && layout.noPageOverflow && layout.noBodyOverflow && layout.minOk && layout.count > 0,
        JSON.stringify(layout),
      );
    }
  } finally {
    await freePlayer.context.close();
    await freeDm.context.close();
  }
}

module.exports = run;

if (require.main === module) {
  (async () => {
    const server = await require('./browser-regressions').serve();
    const browser = await require('playwright').chromium.launch();
    try {
      const errors = [];
      await run(
        browser,
        `http://127.0.0.1:${server.address().port}/`,
        (name, ok, detail) => {
          assert.ok(ok, name + (detail ? ' — ' + detail : ''));
          console.log('ok  ', name);
        },
        errors,
      );
      assert.deepEqual(errors, []);
    } finally {
      await browser.close();
      server.close();
    }
  })().catch(err => {
    console.error(err);
    process.exitCode = 1;
  });
}
