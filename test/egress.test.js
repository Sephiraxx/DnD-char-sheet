const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { load, fixture } = require('./load');

const ROOT = path.join(__dirname, '..');
const read = file => fs.readFileSync(path.join(ROOT, file), 'utf8');

function makeElement(tag = 'div') {
  const el = {
    tagName: tag.toUpperCase(),
    id: '',
    hidden: false,
    open: false,
    value: '',
    textContent: '',
    innerHTML: '',
    dataset: {},
    style: { setProperty() {} },
    scrollLeft: 0,
    offsetHeight: 40,
    clientWidth: 800,
    clientHeight: 600,
    width: 800,
    height: 600,
    children: [],
    classList: {
      add() {},
      remove() {},
      toggle() {},
      contains: () => false,
    },
    setAttribute() {},
    getAttribute: () => null,
    addEventListener() {},
    removeEventListener() {},
    append(...nodes) {
      el.children.push(...nodes);
    },
    after() {},
    replaceChildren() {},
    contains: () => false,
    closest: () => null,
    focus() {},
    scrollIntoView() {},
    querySelector: () => makeElement('div'),
    querySelectorAll: () => [],
    getBoundingClientRect: () => ({ top: 0, left: 0, right: 800, bottom: 600, width: 800, height: 600 }),
    getContext: () => ({
      save() {},
      restore() {},
      clearRect() {},
      fillRect() {},
      strokeRect() {},
      beginPath() {},
      arc() {},
      fill() {},
      stroke() {},
      moveTo() {},
      lineTo() {},
      closePath() {},
      setTransform() {},
      translate() {},
      scale() {},
      rotate() {},
      drawImage() {},
      measureText: () => ({ width: 10 }),
      fillText() {},
    }),
  };
  return el;
}

function makePcRow(id, ownerId, name, sheet) {
  return {
    id,
    owner_id: ownerId,
    name,
    data: structuredClone(sheet),
    updated_at: '2026-12-07T00:00:00.000Z',
  };
}

function makePlayerSummaryRow(pcRow, PartyView) {
  const { gold: _gold, ...summary } = PartyView.summarize(pcRow.data);
  return {
    id: pcRow.id,
    owner_id: pcRow.owner_id,
    name: pcRow.name,
    summary,
    updated_at: pcRow.updated_at,
  };
}

function combatRoundFixture(PartyView, Rules) {
  const basePc = Rules.validate(fixture('wizard-3.json'));
  const pc1Sheet = Rules.validate({ ...structuredClone(basePc), name: 'Lyra', hpBase: 19, hp: 22 });
  const pc2Sheet = Rules.validate({ ...structuredClone(basePc), name: 'Bram', hpBase: 25, hp: 28 });
  const pc3Sheet = Rules.validate({ ...structuredClone(basePc), name: 'Sera', hpBase: 15, hp: 18 });
  const pcRows = [
    makePcRow('pc-1', 'u-p1', 'Lyra', pc1Sheet),
    makePcRow('pc-2', 'u-p2', 'Bram', pc2Sheet),
    makePcRow('pc-3', 'u-p3', 'Sera', pc3Sheet),
  ];
  const combatants = [
    {
      id: 'comb-pc-1',
      campaign_id: 'camp-1',
      kind: 'pc',
      character_id: 'pc-1',
      name: 'Lyra',
      init: 18,
      tiebreak: 2,
      status: 'ileso',
      conditions: [],
      hidden: false,
      created_at: '2026-12-07T00:00:01.000Z',
    },
    {
      id: 'comb-pc-2',
      campaign_id: 'camp-1',
      kind: 'pc',
      character_id: 'pc-2',
      name: 'Bram',
      init: 14,
      tiebreak: 1,
      status: 'ileso',
      conditions: [],
      hidden: false,
      created_at: '2026-12-07T00:00:02.000Z',
    },
    {
      id: 'comb-pc-3',
      campaign_id: 'camp-1',
      kind: 'pc',
      character_id: 'pc-3',
      name: 'Sera',
      init: 10,
      tiebreak: 3,
      status: 'ileso',
      conditions: [],
      hidden: false,
      created_at: '2026-12-07T00:00:03.000Z',
    },
    {
      id: 'comb-m-1',
      campaign_id: 'camp-1',
      kind: 'monster',
      character_id: null,
      name: 'Goblin',
      init: 12,
      tiebreak: 2,
      status: 'ileso',
      conditions: [],
      hidden: false,
      created_at: '2026-12-07T00:00:04.000Z',
    },
  ];
  const secrets = [
    {
      combatant_id: 'comb-m-1',
      campaign_id: 'camp-1',
      hp: 14,
      max_hp: 14,
      ac: 15,
      saves: { dex: 2 },
      monster_id: 'goblin',
    },
  ];
  const campaign = {
    id: 'camp-1',
    name: 'La Cripta',
    code: 'CRIPTA',
    dm_id: 'u-dm',
    settings: { sources: ['PHB'], startLevel: 3, rules: '' },
  };
  const members = [
    { user_id: 'u-dm', role: 'dm', display_name: 'DM', joined_at: '2026-12-07T00:00:00.000Z' },
    { user_id: 'u-p1', role: 'player', display_name: 'Ana', joined_at: '2026-12-07T00:00:00.000Z' },
    { user_id: 'u-p2', role: 'player', display_name: 'Leo', joined_at: '2026-12-07T00:00:00.000Z' },
    { user_id: 'u-p3', role: 'player', display_name: 'Sol', joined_at: '2026-12-07T00:00:00.000Z' },
  ];
  const encounter = {
    campaign_id: 'camp-1',
    active: false,
    round: 0,
    current_id: null,
    updated_at: '2026-12-07T00:00:05.000Z',
  };
  const dmParty = {
    campaign: structuredClone(campaign),
    members: structuredClone(members),
    characters: structuredClone(pcRows),
    enemyNpcs: [],
    loot: [],
    homebrew: [],
    combatants: structuredClone(combatants),
    secrets: structuredClone(secrets),
    encounter: structuredClone(encounter),
    viewerIsDM: true,
  };
  const playerParty = {
    campaign: structuredClone(campaign),
    members: structuredClone(members),
    characters: pcRows.map(r => makePlayerSummaryRow(r, PartyView)),
    enemyNpcs: [],
    loot: [],
    homebrew: [],
    combatants: structuredClone(combatants),
    secrets: [],
    encounter: structuredClone(encounter),
    viewerIsDM: false,
  };
  return { pcRows, dmParty, playerParty };
}

function buildCombatRoundPayloads(pcRows, PartyView) {
  let evId = 10;
  let ts = 10;
  const nextIso = () => `2026-12-07T00:01:${String(++ts).padStart(2, '0')}.000Z`;
  const steps = [];

  // 1. Start combat (encounter UPDATE + encounter-start event)
  steps.push({
    label: 'start-combat-enc',
    table: 'encounters',
    payload: {
      eventType: 'UPDATE',
      new: {
        campaign_id: 'camp-1',
        active: true,
        round: 1,
        current_id: 'comb-pc-1',
        updated_at: nextIso(),
      },
    },
  });
  steps.push({
    label: 'start-combat-event',
    table: 'events',
    payload: {
      eventType: 'INSERT',
      new: {
        id: ++evId,
        campaign_id: 'camp-1',
        author_id: 'u-dm',
        kind: 'encounter-start',
        payload: { cry: '¡A las armas!', count: 1 },
        created_at: nextIso(),
      },
    },
  });

  // 2. 4 turn changes (encounters UPDATE + turn event)
  const turns = [
    { combatantId: 'comb-pc-2', characterId: 'pc-2', name: 'Bram', round: 1 },
    { combatantId: 'comb-m-1', characterId: null, name: 'Goblin', round: 1 },
    { combatantId: 'comb-pc-3', characterId: 'pc-3', name: 'Sera', round: 1 },
    { combatantId: 'comb-pc-1', characterId: 'pc-1', name: 'Lyra', round: 2 },
  ];
  for (const t of turns) {
    const at = nextIso();
    steps.push({
      label: 'turn-enc',
      table: 'encounters',
      payload: {
        eventType: 'UPDATE',
        new: {
          campaign_id: 'camp-1',
          active: true,
          round: t.round,
          current_id: t.combatantId,
          updated_at: at,
        },
      },
    });
    steps.push({
      label: 'turn-event',
      table: 'events',
      payload: {
        eventType: 'INSERT',
        new: {
          id: ++evId,
          campaign_id: 'camp-1',
          author_id: 'u-dm',
          kind: 'turn',
          payload: t,
          created_at: at,
        },
      },
    });
  }

  // 3. 6 HP changes: 3 PC updates + 3 monster HP/status updates
  const pcUpdates = [
    { row: pcRows[0], hp: 17 },
    { row: pcRows[1], hp: 20 },
    { row: pcRows[2], hp: 11 },
  ];
  for (const u of pcUpdates) {
    const updatedRow = {
      ...structuredClone(u.row),
      data: { ...structuredClone(u.row.data), hp: u.hp },
      updated_at: nextIso(),
    };
    const summaryRow = makePlayerSummaryRow(updatedRow, PartyView);
    steps.push({
      label: 'pc-hp',
      table: 'characters',
      dmPayload: { eventType: 'UPDATE', new: updatedRow },
      playerPayload: { eventType: 'UPDATE', new: summaryRow },
    });
  }
  const monsterHits = [
    { hp: 10, status: 'herido' },
    { hp: 5, status: 'malherido' },
    { hp: 2, status: 'a punto de caer' },
  ];
  for (const m of monsterHits) {
    steps.push({
      label: 'monster-secret-hp',
      table: 'combatant_secrets',
      dmOnly: true,
      payload: {
        eventType: 'UPDATE',
        new: {
          combatant_id: 'comb-m-1',
          campaign_id: 'camp-1',
          hp: m.hp,
          max_hp: 14,
          ac: 15,
          saves: { dex: 2 },
          monster_id: 'goblin',
        },
      },
    });
    steps.push({
      label: 'monster-status',
      table: 'combatants',
      payload: {
        eventType: 'UPDATE',
        new: {
          id: 'comb-m-1',
          campaign_id: 'camp-1',
          kind: 'monster',
          character_id: null,
          name: 'Goblin',
          init: 12,
          tiebreak: 2,
          status: m.status,
          conditions: [],
          hidden: false,
          created_at: '2026-12-07T00:00:04.000Z',
        },
      },
    });
  }

  // 4. 2 condition changes: 1 monster combatant UPDATE + 1 PC character UPDATE
  steps.push({
    label: 'monster-condition',
    table: 'combatants',
    payload: {
      eventType: 'UPDATE',
      new: {
        id: 'comb-m-1',
        campaign_id: 'camp-1',
        kind: 'monster',
        character_id: null,
        name: 'Goblin',
        init: 12,
        tiebreak: 2,
        status: 'a punto de caer',
        conditions: ['Derribado'],
        hidden: false,
        created_at: '2026-12-07T00:00:04.000Z',
      },
    },
  });
  const condPcRow = {
    ...structuredClone(pcRows[1]),
    data: { ...structuredClone(pcRows[1].data), hp: 20, conditions: ['Envenenado'] },
    updated_at: nextIso(),
  };
  steps.push({
    label: 'pc-condition',
    table: 'characters',
    dmPayload: { eventType: 'UPDATE', new: condPcRow },
    playerPayload: { eventType: 'UPDATE', new: makePlayerSummaryRow(condPcRow, PartyView) },
  });

  // 5. 1 loot change
  steps.push({
    label: 'loot-insert',
    table: 'loot',
    payload: {
      eventType: 'INSERT',
      new: {
        id: 'loot-1',
        campaign_id: 'camp-1',
        name: 'Poción de curación',
        qty: 1,
        notes: '',
        hidden: false,
        claimed_character: null,
        claimed_name: null,
        created_at: nextIso(),
      },
    },
  });

  // 6. 1 events insert
  steps.push({
    label: 'roll-event',
    table: 'events',
    payload: {
      eventType: 'INSERT',
      new: {
        id: ++evId,
        campaign_id: 'camp-1',
        author_id: 'u-p1',
        kind: 'roll',
        payload: { character: 'Lyra', characterId: 'pc-1', label: 'Ataque', rolls: [17], bonus: 5, total: 22 },
        created_at: nextIso(),
      },
    },
  });

  return steps;
}

function setupDmScreen({ dmParty }) {
  const g = load();
  vm.runInContext(read('party-view.js'), g);
  const slots = new Map([
    ['#main', makeElement('main')],
    ['#breadcrumb', makeElement('span')],
    ['#save-status', makeElement('span')],
    ['#toast', makeElement('div')],
    ['#modal', makeElement('dialog')],
    ['#dm-tab-session', makeElement('button')],
  ]);
  const counts = { party: 0, events: 0 };
  const boardNotifications = [];
  const boardRefreshes = [];
  let onChangeHandler = null;
  const dmSlotEls = new Map();

  g.window = g;
  g.document = {
    hidden: false,
    title: '',
    body: makeElement('body'),
    activeElement: null,
    getElementById: id => slots.get('#' + id) || makeElement('div'),
    querySelector: sel => {
      const m = /^\[data-dm-slot="([^"]+)"\]$/.exec(sel);
      if (m) {
        if (!dmSlotEls.has(m[1])) dmSlotEls.set(m[1], makeElement('div'));
        return dmSlotEls.get(m[1]);
      }
      if (!slots.has(sel)) slots.set(sel, makeElement('div'));
      return slots.get(sel);
    },
    querySelectorAll: () => [],
    addEventListener() {},
  };
  g.addEventListener = () => {};
  g.history = { replaceState() {} };
  g.location = { hash: '#camp-1', search: '', pathname: '/dm.html' };
  g.navigator = { userAgent: 'Node' };
  g.URLSearchParams = URLSearchParams;
  g.performance = performance;
  g.CSS = { escape: s => String(s) };
  g.BroadcastChannel = class {
    addEventListener() {}
    postMessage() {}
  };
  g.UIStyle = { field: () => '' };
  g.RollDice = { diceModeField: () => '', readDiceMode: () => 'auto' };
  g.RollFX = { show() {} };
  g.Sound = { toggleHTML: () => '' };
  g.UIDialog = { notify() {}, show() {}, setError() {} };
  g.AccountUI = { card: () => '' };
  g.FriendlyNPC = { ownedByDM: () => false, isTempCombatSheet: () => false };
  g.DmFriendlyUI = { card: () => '' };
  g.DmInitiative = { labels: { individual: 'Individual' }, onFeed() {} };
  g.Checks = { summary: () => ({ rows: [] }) };
  g.TableExtras = {
    install(cfg) {
      g._tableExtrasCfg = cfg;
    },
    deferLootRefresh: () => false,
    dmHtml: () => '',
  };
  g.Board = {
    onRoll() {},
    refresh(nextParty) {
      boardRefreshes.push(nextParty);
    },
    onParty(table, payload) {
      boardNotifications.push({ table, payload });
    },
    _state: () => ({ tokens: [], mapId: null }),
  };
  g.Cloud = {
    enabled: true,
    COMMANDS: ['damage', 'heal', 'condition'],
    hasSession: () => false,
    cleanSettings: s => ({ sources: ['PHB'], startLevel: 1, rules: '', abilities: {}, log: [], ...s }),
    user: async () => ({ id: 'u-dm' }),
    party: async () => {
      counts.party++;
      return structuredClone(dmParty);
    },
    events: async () => {
      counts.events++;
      return [];
    },
    subscribe: async (id, fn) => {
      onChangeHandler = fn;
      return () => {};
    },
    rememberDmTable() {},
    rememberDmTableSummary() {},
    dmTables: () => [],
    myDmTables: async () => [],
    applyUnloadedEnemyDamage: async () => false,
    order: (list, active) =>
      [...list].sort(
        (a, b) =>
          (active ? (a.round_priority ?? Infinity) - (b.round_priority ?? Infinity) : 0) ||
          (b.init ?? -999) - (a.init ?? -999),
      ),
    onStatus() {},
  };

  const dmSrc =
    read('dm.js') + '\nglobalThis.__dmTest = { actions, tracker, getParty: () => party, getFeed: () => feed };';
  vm.runInContext(dmSrc, g);
  return { g, counts, boardNotifications, boardRefreshes, getHandler: () => onChangeHandler };
}

function setupPlayerSheet({ playerParty }) {
  const g = load();
  vm.runInContext(read('party-view.js'), g);
  g.R = g.Rules;
  g.state = g.Rules.validate(fixture('wizard-3.json'));
  g.KEY = 'egress-player';
  g.clone = structuredClone;
  g.view = 'table';
  g.combatTab = 'reaction';
  g.combatLevel = 'all';
  g.location = { hash: 'table', search: '', pathname: '/app.html' };
  g.navigator = {};
  g.toast = () => {};
  g.render = () => {};
  g.actions = {};
  g.sheetHeading = () => '';
  g.sheetSection = () => '';
  g.sheetButton = () => '';
  g.button = () => '';
  g.commit = (label, fn) => fn(g.state);
  const statusEl = makeElement('a');
  const modalEl = makeElement('dialog');
  g.document = {
    hidden: false,
    getElementById: id => (id === 'modal' ? modalEl : statusEl),
    createElement: tag => makeElement(tag),
    addEventListener() {},
  };
  g.EncounterFX = { show() {} };
  g.Checks = { targets: () => true };
  g.TableExtras = {
    install(cfg) {
      g._tableExtrasCfg = cfg;
    },
    playerHtml: () => '',
    chronicleHtml: () => '',
  };
  g.AccountUI = { card: () => '' };
  const counts = { party: 0, events: 0 };
  const boardRefreshes = [];
  let onChangeHandler = null;
  g.Board = {
    onRoll() {},
    refresh(nextParty) {
      boardRefreshes.push(nextParty);
    },
  };
  g.Cloud = {
    enabled: true,
    COMMANDS: ['damage', 'heal', 'condition'],
    pendingTable: () => null,
    link: () => ({ campaignId: 'camp-1', characterId: 'pc-1', campaignName: 'La Cripta', code: 'CRIPTA' }),
    status: () => 'synced',
    onStatus() {},
    reconcile: async () => ({ action: 'none' }),
    acceptRemote() {},
    cleanSettings: s => ({ sources: ['PHB'], startLevel: 1, rules: '', ...s }),
    subscribe: async (id, fn) => {
      onChangeHandler = fn;
      return () => {};
    },
    party: async () => {
      counts.party++;
      return structuredClone(playerParty);
    },
    events: async () => {
      counts.events++;
      return [];
    },
    order: (list, active) =>
      [...list].sort(
        (a, b) =>
          (active ? (a.round_priority ?? Infinity) - (b.round_priority ?? Infinity) : 0) ||
          (b.init ?? -999) - (a.init ?? -999),
      ),
    pendingCommands: async () => [],
  };
  vm.runInContext(read('table-ui.js'), g);
  g.TableUI = vm.runInContext('TableUI', g);
  return { g, counts, boardRefreshes, getHandler: () => onChangeHandler };
}

function setupBoard({ playerParty, standalone = true, search = '?players=1', hash = '#camp-1' }) {
  const g = load();
  vm.runInContext(read('party-view.js'), g);
  g.window = g;
  g.BoardCore = require('../board-core');
  g.BoardDice = { createLayer: () => ({ update() {} }) };
  g.BoardSceneFX = { typeKey: k => k };
  g.BoardInk = { prepare() {} };
  g.matchMedia = () => ({ matches: false });
  g.performance = performance;
  g.URLSearchParams = URLSearchParams;
  g.ResizeObserver = class {
    observe() {}
  };
  g.requestAnimationFrame = () => 0;
  g.location = { search, hash, pathname: '/board.html' };
  g.navigator = { onLine: true };
  g.UIStyle = { current: () => 'pixel' };
  g.UIDialog = { notify() {}, show() {}, setError() {}, section: s => s, note: s => s, help: () => '' };
  g.addEventListener = () => {};

  const screenClock = makeElement('div');
  const screenRoster = makeElement('ul');
  const screenInit = makeElement('ol');
  const playerScreenEl = {
    ...makeElement('section'),
    querySelector: sel =>
      sel === '.screen-clock'
        ? screenClock
        : sel === '.screen-roster'
          ? screenRoster
          : sel === '.screen-initiative'
            ? screenInit
            : makeElement('div'),
  };
  const stageEl = makeElement('div');
  const canvasEl = makeElement('canvas');
  canvasEl.parentElement = stageEl;
  const els = new Map([
    ['#board', canvasEl],
    ['#stage', stageEl],
    ['#board-top', makeElement('header')],
    ['#board-tools', makeElement('nav')],
    ['#board-panel', makeElement('div')],
    ['#board-hint', makeElement('div')],
    ['#board-dock', makeElement('aside')],
    ['#board-card', makeElement('div')],
    ['#board-drawer-tab', makeElement('button')],
    ['#board-message', makeElement('div')],
    ['#toast', makeElement('div')],
    ['#screen-map-empty', makeElement('div')],
    ['#player-screen-party', playerScreenEl],
    ['.board-shell', makeElement('div')],
    ['.board-bottom', makeElement('div')],
  ]);
  g.document = {
    title: '',
    hidden: false,
    documentElement: { classList: { add() {}, remove() {} } },
    body: {
      classList: {
        contains: cls => standalone && cls === 'board-page',
        add() {},
        toggle() {},
      },
    },
    querySelector: sel => els.get(sel) || makeElement('div'),
    querySelectorAll: () => [],
    createElement: tag => makeElement(tag),
    addEventListener() {},
  };

  const counts = { party: 0, events: 0 };
  let onPartyHandler = null;
  g.Cloud = {
    enabled: true,
    user: async () => ({ id: 'u-p1' }),
    party: async () => {
      counts.party++;
      return structuredClone(playerParty);
    },
    events: async () => {
      counts.events++;
      return [];
    },
    board: async () => ({
      board: { campaign_id: 'camp-1', map_id: 'map-1' },
      maps: [{ id: 'map-1', name: 'Cripta', grid: { cols: 10, rows: 10 } }],
      tokens: [],
    }),
    subscribe: async (id, fn) => {
      onPartyHandler = fn;
      return () => {};
    },
    subscribeBoard: async () => ({ connected: true, send() {}, close() {} }),
    order: (list, active) =>
      [...list].sort(
        (a, b) =>
          (active ? (a.round_priority ?? Infinity) - (b.round_priority ?? Infinity) : 0) ||
          (b.init ?? -999) - (a.init ?? -999),
      ),
  };

  vm.runInContext(read('board.js'), g);
  return {
    g,
    counts,
    screenRoster,
    screenInit,
    getHandler: () => onPartyHandler,
  };
}

const settle = () => new Promise(resolve => setTimeout(resolve, 20));

test('combat round realtime handlers make zero Cloud.party and Cloud.events calls on DM, player sheet, and board player screen', async () => {
  const baseLoad = load();
  vm.runInContext(read('party-view.js'), baseLoad);
  const { pcRows, dmParty, playerParty } = combatRoundFixture(baseLoad.PartyView, baseLoad.Rules);
  const steps = buildCombatRoundPayloads(pcRows, baseLoad.PartyView);

  // 1. DM screen
  const dm = setupDmScreen({ dmParty });
  await settle();
  const dmInitCalls = { ...dm.counts };
  assert.equal(dmInitCalls.party, 1);
  assert.equal(dmInitCalls.events, 1);
  dm.counts.party = 0;
  dm.counts.events = 0;
  const dmOnChange = dm.getHandler();
  assert.equal(typeof dmOnChange, 'function');

  for (const s of steps) {
    dmOnChange(s.table, s.dmPayload || s.payload);
  }
  await settle();
  const dmRoundCalls = { ...dm.counts };

  // 2. Player sheet
  const player = setupPlayerSheet({ playerParty });
  player.g.TableUI.boot();
  await settle();
  const playerInitCalls = { ...player.counts };
  assert.equal(playerInitCalls.party, 1);
  assert.equal(playerInitCalls.events, 1);
  player.counts.party = 0;
  player.counts.events = 0;
  const playerOnChange = player.getHandler();
  assert.equal(typeof playerOnChange, 'function');

  for (const s of steps) {
    if (s.dmOnly) continue;
    playerOnChange(s.table, s.playerPayload || s.payload);
  }
  await settle();
  const playerRoundCalls = { ...player.counts };

  // 3. Standalone Board player screen (?players=1)
  const board = setupBoard({ playerParty, standalone: true, search: '?players=1', hash: '#camp-1' });
  await settle();
  const boardInitCalls = { ...board.counts };
  assert.equal(boardInitCalls.party, 1);
  board.counts.party = 0;
  board.counts.events = 0;
  const boardOnParty = board.getHandler();
  assert.equal(typeof boardOnParty, 'function');

  for (const s of steps) {
    if (s.dmOnly) continue;
    boardOnParty(s.table, s.playerPayload || s.payload);
  }
  await settle();
  const boardRoundCalls = { ...board.counts };

  console.log(
    '[egress-round] after counts (1 start combat, 4 turns, 6 HP, 2 conditions, 1 loot, 1 event):',
    JSON.stringify({ dm: dmRoundCalls, playerSheet: playerRoundCalls, boardPlayerScreen: boardRoundCalls }),
  );

  // Zero downloads during the round on all three surfaces
  assert.deepEqual(dmRoundCalls, { party: 0, events: 0 });
  assert.deepEqual(playerRoundCalls, { party: 0, events: 0 });
  assert.deepEqual(boardRoundCalls, { party: 0, events: 0 });

  // Derived state assertions on DM screen
  const dmSnap = dm.g.__dmTest.getParty();
  const dmTracker = dm.g.__dmTest.tracker();
  assert.equal(dmTracker.round, 2);
  assert.equal(dmTracker.entries[dmTracker.turn]?.id, 'comb-pc-1');
  const dmGoblin = dmTracker.entries.find(e => e.id === 'comb-m-1');
  assert.equal(dmGoblin.hp, 2);
  assert.equal(dmGoblin.status, 'a punto de caer');
  assert.deepEqual(Array.from(dmGoblin.conditions), ['Derribado']);
  assert.equal(dmSnap.characters.find(c => c.id === 'pc-1').data.hp, 17);
  assert.equal(dmSnap.characters.find(c => c.id === 'pc-2').data.hp, 20);
  assert.deepEqual(Array.from(dmSnap.characters.find(c => c.id === 'pc-2').data.conditions), ['Envenenado']);
  assert.equal(dmSnap.characters.find(c => c.id === 'pc-3').data.hp, 11);
  assert.equal(dmSnap.loot.length, 1);
  assert.equal(dmSnap.loot[0].name, 'Poción de curación');
  assert.equal(dm.g.__dmTest.getFeed()[0].kind, 'roll');
  assert.ok(dm.boardNotifications.length > 0, 'DM keeps notifying embedded Board via Board.onParty');
  assert.ok(dm.boardRefreshes.length > 0, 'DM keeps calling Board.refresh');

  // Derived state assertions on Player sheet
  const plState = player.g.TableUI._state();
  const plEnc = player.g.TableUI.encounter();
  assert.equal(plEnc.active, true);
  assert.equal(plEnc.round, 2);
  assert.equal(plEnc.entries.find(e => e.current)?.id, 'comb-pc-1');
  const plGoblin = plEnc.entries.find(e => e.id === 'comb-m-1');
  assert.equal(plGoblin.status, 'a punto de caer');
  assert.deepEqual(Array.from(plGoblin.conditions), ['Derribado']);
  assert.equal(player.g.state.combatState.onTurn, true);
  assert.equal(plState.party.loot.length, 1);
  assert.equal(plState.feed[0].kind, 'roll');
  assert.equal(plState.party.characters.find(c => c.id === 'pc-1').summary.hp, 17);
  assert.deepEqual(Array.from(plState.party.characters.find(c => c.id === 'pc-2').summary.conditions), ['Envenenado']);

  // Derived state assertions on Standalone Board player screen
  const bState = board.g.Board._state();
  assert.equal(bState.party.encounter.round, 2);
  assert.equal(bState.party.encounter.current_id, 'comb-pc-1');
  assert.equal(bState.party.characters.find(c => c.id === 'pc-1').summary.hp, 17);
  assert.match(board.screenRoster.innerHTML, /17 \/ 22 PG/);
  assert.match(board.screenInit.innerHTML, /aria-current="step".*Lyra/);
});

test('embedded Board.onParty makes zero Cloud.party downloads even on resync or bare table pings', async () => {
  const baseLoad = load();
  vm.runInContext(read('party-view.js'), baseLoad);
  const { dmParty } = combatRoundFixture(baseLoad.PartyView, baseLoad.Rules);

  const board = setupBoard({ playerParty: dmParty, standalone: false, search: '', hash: '' });
  const s = board.g.Board._state();
  let ensured = 0;
  board.g.Cloud.addTokens = async () => [];
  board.g.Cloud.removeToken = async () => {};
  Object.assign(s, {
    id: 'camp-1',
    isDM: true,
    mapId: 'map-1',
    board: { campaign_id: 'camp-1', map_id: 'map-1' },
    maps: [{ id: 'map-1', name: 'Cripta', grid: { cols: 10, rows: 10 } }],
    party: structuredClone(dmParty),
    tokens: [],
  });
  // Spy on ensureTokens via Cloud.addTokens when a character is missing a token:
  board.g.Cloud.addTokens = async rows => {
    ensured += rows.length;
    return rows.map((r, i) => ({ id: 'tok-' + i, ...r }));
  };

  board.g.Board.onParty('characters');
  await settle();
  assert.ok(ensured > 0, 'embedded Board.onParty("characters") triggers ensureTokens');

  s.dirty = false;
  board.g.Board.onParty('combatants', {
    eventType: 'UPDATE',
    new: { ...dmParty.combatants[3], conditions: ['Cegado'] },
  });
  board.g.Board.onParty('resync');
  await settle();

  assert.equal(board.counts.party, 0);
  assert.equal(board.counts.events, 0);
  assert.equal(s.dirty, true);
  assert.deepEqual(Array.from(s.party.combatants.find(c => c.id === 'comb-m-1').conditions), ['Cegado']);
});

test('PartyView.applyPartyChange matches full Cloud.party() state across INSERT, UPDATE, and DELETE for DM and Player', async () => {
  const db = {
    campaigns: [
      {
        id: 'camp-1',
        name: 'Mesa',
        code: 'MESA01',
        dm_id: 'u-dm',
        settings: { sources: ['PHB'], startLevel: 1, rules: '' },
      },
    ],
    members: [
      { campaign_id: 'camp-1', user_id: 'u-dm', role: 'dm', display_name: 'DM', joined_at: '2026-12-07T00:00:00Z' },
      {
        campaign_id: 'camp-1',
        user_id: 'u-p1',
        role: 'player',
        display_name: 'Ana',
        joined_at: '2026-12-07T00:00:01Z',
      },
    ],
    characters: [
      {
        id: 'pc-1',
        campaign_id: 'camp-1',
        owner_id: 'u-p1',
        name: 'Lyra',
        data: { name: 'Lyra', hp: 20, maxHP: 20, ac: 14 },
        public_summary: { name: 'Lyra', hp: 20, maxHP: 20, ac: 14 },
        enemy_npc: false,
        updated_at: '2026-12-07T00:00:00Z',
      },
    ],
    loot: [
      {
        id: 'loot-1',
        campaign_id: 'camp-1',
        name: 'Cuerda',
        qty: 1,
        hidden: false,
        created_at: '2026-12-07T00:00:01Z',
      },
    ],
    homebrew: [
      {
        id: 'hb-1',
        campaign_id: 'camp-1',
        kind: 'rule',
        name: 'Crítico brutal',
        data: { text: 'Doble dado' },
      },
    ],
    combatants: [
      {
        id: 'c-pc-1',
        campaign_id: 'camp-1',
        kind: 'pc',
        character_id: 'pc-1',
        name: 'Lyra',
        init: 15,
        tiebreak: 2,
        status: 'ileso',
        conditions: [],
        hidden: false,
        created_at: '2026-12-07T00:00:01Z',
      },
      {
        id: 'c-m-1',
        campaign_id: 'camp-1',
        kind: 'monster',
        character_id: null,
        name: 'Orco',
        init: 10,
        tiebreak: 1,
        status: 'ileso',
        conditions: [],
        hidden: false,
        created_at: '2026-12-07T00:00:02Z',
      },
    ],
    combatant_secrets: [
      {
        combatant_id: 'c-m-1',
        campaign_id: 'camp-1',
        hp: 15,
        max_hp: 15,
        ac: 13,
        saves: { str: 3 },
      },
    ],
    encounters: [
      {
        campaign_id: 'camp-1',
        active: true,
        round: 1,
        current_id: 'c-pc-1',
        updated_at: '2026-12-07T00:00:03Z',
      },
    ],
  };

  let activeUser = 'u-dm';
  const pickCols = (row, cols) => {
    if (cols === '*') return structuredClone(row);
    const wanted = cols.split(',').map(s => s.trim());
    const out = {};
    for (const k of wanted) if (k in row) out[k] = structuredClone(row[k]);
    return out;
  };
  const rlsRows = table => {
    const isDm = activeUser === 'u-dm';
    if (table === 'character_summaries') {
      return db.characters
        .filter(c => !c.enemy_npc)
        .map(c => ({
          id: c.id,
          campaign_id: c.campaign_id,
          owner_id: c.owner_id,
          name: c.name,
          summary: structuredClone(c.public_summary),
          updated_at: c.updated_at,
        }));
    }
    if (table === 'combatant_secrets') return isDm ? db.combatant_secrets : [];
    if (table === 'combatants') return isDm ? db.combatants : db.combatants.filter(c => !c.hidden);
    if (table === 'loot') return isDm ? db.loot : db.loot.filter(l => !l.hidden);
    return db[table] || [];
  };
  const makeQuery = table => {
    const q = { cols: '*', filters: [], orderBy: null };
    const exec = () => {
      let rows = rlsRows(table).filter(r => q.filters.every(([k, v]) => r[k] === v));
      if (q.orderBy) {
        const col = q.orderBy;
        rows = [...rows].sort((a, b) => {
          if (col === 'created_at') {
            const ta = Date.parse(a.created_at || ''),
              tb = Date.parse(b.created_at || '');
            if (Number.isFinite(ta) && Number.isFinite(tb) && ta !== tb) return ta - tb;
          }
          return String(a[col] || '').localeCompare(String(b[col] || ''), col === 'name' ? 'es' : undefined);
        });
      }
      return rows.map(r => pickCols(r, q.cols));
    };
    const api = {
      select: cols => ((q.cols = cols), api),
      eq: (k, v) => (q.filters.push([k, v]), api),
      order: col => ((q.orderBy = col), api),
      maybeSingle: async () => ({ data: exec()[0] || null, error: null }),
      then: (res, rej) => Promise.resolve({ data: exec(), error: null }).then(res, rej),
    };
    return api;
  };

  const g = load(['party-store.js']);
  vm.runInContext(read('party-view.js'), g);
  g.CLOUD_CONFIG = { url: 'https://example.supabase.co', key: 'public' };
  g.supabase = {
    createClient: () => ({
      auth: { getSession: async () => ({ data: { session: { user: { id: activeUser } } } }) },
      rpc: async (name, args) => {
        if (name === 'member_campaigns') return { data: [], error: null };
        if (name === 'campaign_for_member') {
          const c = db.campaigns.find(x => x.id === args.p_campaign);
          return { data: c ? structuredClone(c) : null, error: null };
        }
        return { data: null, error: null };
      },
      from: makeQuery,
    }),
  };
  vm.runInContext(read('cloud.js'), g);

  const plain = x => JSON.parse(JSON.stringify(x));
  activeUser = 'u-dm';
  const dmSnap = await g.Cloud.party('camp-1');
  activeUser = 'u-p1';
  const plSnap = await g.Cloud.party('camp-1');

  const applyBoth = (table, dmPayload, playerPayload = dmPayload) => {
    assert.equal(g.PartyView.applyPartyChange(dmSnap, table, dmPayload), true);
    if (playerPayload) assert.equal(g.PartyView.applyPartyChange(plSnap, table, playerPayload), true);
  };

  // INSERT visible PC + DM enemyNpc + hidden loot + hidden monster + member
  const pc2 = {
    id: 'pc-2',
    campaign_id: 'camp-1',
    owner_id: 'u-p2',
    name: 'Bram',
    data: { name: 'Bram', hp: 25, maxHP: 25 },
    public_summary: { name: 'Bram', hp: 25, maxHP: 25 },
    enemy_npc: false,
    updated_at: '2026-12-07T00:01:00Z',
  };
  const pc2Summary = {
    id: pc2.id,
    campaign_id: pc2.campaign_id,
    owner_id: pc2.owner_id,
    name: pc2.name,
    summary: structuredClone(pc2.public_summary),
    updated_at: pc2.updated_at,
  };
  db.characters.push(pc2);
  applyBoth('characters', { eventType: 'INSERT', new: structuredClone(pc2) }, { eventType: 'INSERT', new: pc2Summary });

  const enemy = {
    id: 'npc-e1',
    campaign_id: 'camp-1',
    owner_id: 'u-dm',
    name: 'Jefe Orco',
    data: { name: 'Jefe Orco', enemyNpc: true, hp: 45 },
    public_summary: { name: 'Jefe Orco', hp: 45 },
    enemy_npc: true,
    updated_at: '2026-12-07T00:01:01Z',
  };
  db.characters.push(enemy);
  // DM receives character insert; player receives nothing (sync_character_summary deletes/skips enemy_npc)
  applyBoth('characters', { eventType: 'INSERT', new: structuredClone(enemy) }, null);

  const secretLoot = {
    id: 'loot-2',
    campaign_id: 'camp-1',
    name: 'Llave secreta',
    qty: 1,
    hidden: true,
    created_at: '2026-12-07T00:01:02Z',
  };
  db.loot.push(secretLoot);
  applyBoth('loot', { eventType: 'INSERT', new: structuredClone(secretLoot) });

  const hiddenMonster = {
    id: 'c-m-2',
    campaign_id: 'camp-1',
    kind: 'monster',
    character_id: null,
    name: 'Sombra',
    init: 18,
    tiebreak: 3,
    status: 'ileso',
    conditions: [],
    hidden: true,
    created_at: '2026-12-07T00:01:03Z',
  };
  const hiddenSecret = {
    combatant_id: 'c-m-2',
    campaign_id: 'camp-1',
    hp: 16,
    max_hp: 16,
    ac: 12,
    saves: {},
  };
  db.combatants.push(hiddenMonster);
  db.combatant_secrets.push(hiddenSecret);
  applyBoth('combatants', { eventType: 'INSERT', new: structuredClone(hiddenMonster) });
  applyBoth('combatant_secrets', { eventType: 'INSERT', new: structuredClone(hiddenSecret) });

  const member2 = {
    campaign_id: 'camp-1',
    user_id: 'u-p2',
    role: 'player',
    display_name: 'Leo',
    joined_at: '2026-12-07T00:01:04Z',
  };
  db.members.push(member2);
  applyBoth('members', { eventType: 'INSERT', new: structuredClone(member2) });

  // UPDATEs across tables (rename character, reveal loot, damage secret + status, encounter turn, homebrew, member)
  pc2.name = 'Bram Escudo';
  pc2.data = { name: 'Bram Escudo', hp: 19, maxHP: 25 };
  pc2.public_summary = { name: 'Bram Escudo', hp: 19, maxHP: 25 };
  pc2Summary.name = 'Bram Escudo';
  pc2Summary.summary = structuredClone(pc2.public_summary);
  applyBoth('characters', { eventType: 'UPDATE', new: structuredClone(pc2) }, { eventType: 'UPDATE', new: pc2Summary });

  secretLoot.hidden = false;
  applyBoth('loot', { eventType: 'UPDATE', new: structuredClone(secretLoot) });

  db.combatant_secrets[0].hp = 4;
  db.combatants[1].status = 'malherido';
  db.combatants[1].conditions = ['Aturdido'];
  applyBoth('combatant_secrets', { eventType: 'UPDATE', new: structuredClone(db.combatant_secrets[0]) });
  applyBoth('combatants', { eventType: 'UPDATE', new: structuredClone(db.combatants[1]) });

  db.encounters[0].round = 2;
  db.encounters[0].current_id = 'c-m-1';
  applyBoth('encounters', { eventType: 'UPDATE', new: structuredClone(db.encounters[0]) });

  db.homebrew[0].name = 'Crítico sangriento';
  applyBoth('homebrew', { eventType: 'UPDATE', new: structuredClone(db.homebrew[0]) });

  db.members[1].display_name = 'Ana Maria';
  applyBoth('members', { eventType: 'UPDATE', new: structuredClone(db.members[1]) });

  activeUser = 'u-dm';
  assert.deepEqual(plain(dmSnap), plain(await g.Cloud.party('camp-1')));
  activeUser = 'u-p1';
  assert.deepEqual(plain(plSnap), plain(await g.Cloud.party('camp-1')));

  // DM character rows keep data; Player never sees data, secrets, enemyNpcs, or hidden combatant
  assert.equal(dmSnap.characters.find(c => c.id === 'pc-2').data.hp, 19);
  assert.equal(
    plSnap.characters.some(c => 'data' in c),
    false,
  );
  assert.equal(plSnap.secrets.length, 0);
  assert.equal(plSnap.enemyNpcs.length, 0);
  assert.equal(
    plSnap.combatants.some(c => c.id === 'c-m-2'),
    false,
  );

  // DELETEs across tables (combatants cascades secrets, loot, homebrew, member composite PK, character, encounter)
  db.combatants = db.combatants.filter(c => c.id !== 'c-m-1');
  db.combatant_secrets = db.combatant_secrets.filter(s => s.combatant_id !== 'c-m-1');
  applyBoth('combatants', { eventType: 'DELETE', old: { id: 'c-m-1' } });

  db.loot = db.loot.filter(l => l.id !== 'loot-1');
  applyBoth('loot', { eventType: 'DELETE', old: { id: 'loot-1' } });

  db.homebrew = db.homebrew.filter(h => h.id !== 'hb-1');
  applyBoth('homebrew', { eventType: 'DELETE', old: { id: 'hb-1' } });

  db.members = db.members.filter(m => m.user_id !== 'u-p2');
  applyBoth('members', { eventType: 'DELETE', old: { campaign_id: 'camp-1', user_id: 'u-p2' } });

  db.characters = db.characters.filter(c => c.id !== 'pc-2');
  applyBoth('characters', { eventType: 'DELETE', old: { id: 'pc-2' } });

  db.encounters = [];
  applyBoth('encounters', { eventType: 'DELETE', old: { campaign_id: 'camp-1' } });

  activeUser = 'u-dm';
  assert.deepEqual(plain(dmSnap), plain(await g.Cloud.party('camp-1')));
  activeUser = 'u-p1';
  assert.deepEqual(plain(plSnap), plain(await g.Cloud.party('camp-1')));
  assert.equal(dmSnap.encounter, null);
  assert.equal(plSnap.encounter, null);
});

test('PartyView.coalesceRefresh coalesces bursts to 1 in-flight + 1 trailing and supports cancel/sequential now()', async () => {
  const g = load([]);
  vm.runInContext(read('party-view.js'), g);

  const plain = x => JSON.parse(JSON.stringify(x));
  const calls = [];
  let release;
  const refresher = g.PartyView.coalesceRefresh(async opts => {
    calls.push(opts);
    if (release) {
      await new Promise(ok => {
        release = ok;
      });
    }
    return calls.length;
  }, 30);

  // Burst of schedule() debounces to 1 call and merges events: true
  refresher.schedule({ events: false });
  refresher.schedule({ events: false });
  const pBurst = refresher.schedule({ events: true });
  await pBurst;
  assert.deepEqual(plain(calls), [{ events: true }]);

  // Calls while in-flight coalesce to 1 in-flight + 1 trailing
  calls.length = 0;
  release = true;
  const p1 = refresher.now({ events: false });
  refresher.schedule({ events: false });
  refresher.schedule({ events: true });
  const p2 = refresher.now({ events: false });
  release();
  release = null;
  await Promise.all([p1, p2]);
  assert.deepEqual(plain(calls), [{ events: false }, { events: true }]);

  // Sequential await now(); now() works cleanly
  calls.length = 0;
  await refresher.now({ events: false });
  await refresher.now({ events: true });
  assert.deepEqual(plain(calls), [{ events: false }, { events: true }]);

  // cancel() clears pending timer without running
  calls.length = 0;
  const pCanceled = refresher.schedule({ events: false });
  refresher.cancel();
  await pCanceled;
  await new Promise(ok => setTimeout(ok, 50));
  assert.deepEqual(plain(calls), []);
});

test('encounter-sync coalesces full refreshes on player sheet and board player screen; DM refresh actions stay immediate', async () => {
  const baseLoad = load();
  vm.runInContext(read('party-view.js'), baseLoad);
  const { dmParty, playerParty } = combatRoundFixture(baseLoad.PartyView, baseLoad.Rules);

  // Player sheet encounter-sync burst coalesces to 1 Cloud.party and 0 Cloud.events calls
  const player = setupPlayerSheet({ playerParty });
  player.g.TableUI.boot();
  await settle();
  player.counts.party = 0;
  player.counts.events = 0;
  const pHandler = player.getHandler();
  pHandler('events', {
    eventType: 'INSERT',
    new: { id: 101, kind: 'encounter-sync', payload: {}, created_at: new Date().toISOString() },
  });
  pHandler('events', {
    eventType: 'INSERT',
    new: { id: 102, kind: 'encounter-sync', payload: {}, created_at: new Date().toISOString() },
  });
  pHandler('events', {
    eventType: 'INSERT',
    new: { id: 103, kind: 'encounter-sync', payload: {}, created_at: new Date().toISOString() },
  });
  await new Promise(ok => setTimeout(ok, 1650));
  assert.equal(player.counts.party, 1);
  assert.equal(player.counts.events, 0);

  // Standalone board player screen encounter-sync burst coalesces to 1 Cloud.party call
  const board = setupBoard({ playerParty, standalone: true, search: '?players=1', hash: '#camp-1' });
  await settle();
  board.counts.party = 0;
  board.counts.events = 0;
  const bHandler = board.getHandler();
  bHandler('events', {
    eventType: 'INSERT',
    new: { id: 201, kind: 'encounter-sync', payload: {}, created_at: new Date().toISOString() },
  });
  bHandler('events', {
    eventType: 'INSERT',
    new: { id: 202, kind: 'encounter-sync', payload: {}, created_at: new Date().toISOString() },
  });
  await new Promise(ok => setTimeout(ok, 1650));
  assert.equal(board.counts.party, 1);
  assert.equal(board.counts.events, 0);

  // DM actions.refresh(fakeElement) and TableExtras ctx.refresh() execute immediately
  const dm = setupDmScreen({ dmParty });
  await settle();
  dm.counts.party = 0;
  dm.counts.events = 0;
  await dm.g.__dmTest.actions.refresh({ dataset: {} });
  assert.deepEqual(dm.counts, { party: 1, events: 1 });
  dm.counts.party = 0;
  dm.counts.events = 0;
  await dm.g._tableExtrasCfg.refresh();
  assert.deepEqual(dm.counts, { party: 1, events: 0 });
});
