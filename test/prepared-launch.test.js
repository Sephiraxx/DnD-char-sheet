const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { load } = require('./load');

function encounterHarness({
  staged = [],
  stagedError = null,
  boardState = {
    board: { map_id: 'active-map' },
    maps: [
      { id: 'active-map', name: 'Activo' },
      { id: 'crypt', name: 'Cripta' },
    ],
  },
  confirmResult = true,
  raceModelCheck = false,
} = {}) {
  const g = load([]);
  const events = [];
  const toasts = [];
  const confirms = [];
  const drafts = new Map();
  let serial = 0;

  vm.runInContext(fs.readFileSync(path.join(__dirname, '../board-core.js'), 'utf8'), g);
  const BoardCore = vm.runInContext('BoardCore', g);
  Object.assign(g, {
    actions: { 'init-party': async () => events.push(['init-party']) },
    current: 'camp-1',
    party: {
      campaign: { id: 'camp-1', name: 'Mesa', dm_id: 'dm' },
      characters: [],
      enemyNpcs: [],
      combatants: [],
      encounter: null,
    },
    esc: value => String(value),
    button: label => label,
    dmSection: (_title, body) => body,
    dmButton: label => label,
    dmHelp: () => '',
    dmMeta: label => label,
    field: () => '',
    select: () => '',
    toast: msg => {
      toasts.push(msg);
      events.push(['toast', msg]);
    },
    draw() {},
    sign: n => String(n),
    confirm: msg => {
      confirms.push(msg);
      events.push(['confirm', msg]);
      return confirmResult;
    },
    d20: () => 10,
    document: { addEventListener() {}, getElementById: () => ({ close() {} }) },
    addEventListener() {},
    send: async (kind, payload) => events.push(['send', kind, payload]),
    EncounterFX: { show: payload => events.push(['fx', payload]) },
    DmInitiative: { setup: mode => events.push(['init-setup', mode]) },
    encounterChange: async fn => {
      events.push(['encounterChange:start']);
      await fn();
      events.push(['encounterChange:end']);
    },
    BoardCore,
    OfficialContent: { ready: async () => {} },
    Homebrew: {
      entry: () => null,
      hasCreatureBlock: data => Boolean(data && data.name && data.block !== false),
    },
    BestiaryBlocks: {
      qualifies: m => m.id === 'mage',
      toCreature: m => ({
        name: m.name,
        size: 'Mediano',
        mini: m.mini || { model: 'mage' },
        ...(m.race ? { race: m.race } : {}),
      }),
    },
    MonsterUI: {
      load: async () => {},
      byId: id =>
        ({
          cultist: { id: 'cultist', name: 'Sectario', ab: [11, 12, 10, 10, 11, 10], hp: 9, ac: 12 },
          imp: { id: 'imp', name: 'Diablillo', ab: [6, 17, 13, 11, 12, 14], hp: 10, ac: 13 },
          mage: { id: 'mage', name: 'Mago', ab: [9, 14, 11, 17, 12, 11], hp: 40, ac: 12 },
        })[id] || null,
      claimNames: async (base, count) =>
        Array.from({ length: count }, (_, i) => (count === 1 ? base : `${base} ${i + 1}`)),
      profile: (block, hp) => ({ hp, max_hp: hp, ac: block.ac, saves: {}, monster_id: block.id }),
      encounterTheme: () => ({ theme: 'fiend', variant: '' }),
    },
    DmFriendlyUI: {
      rowFor: id => ({ id, name: 'Sacerdote aliado' }),
      addToTracker: async (id, _hidden, row) => {
        const label = row?.name || g.DmFriendlyUI.rowFor(id)?.name || id;
        events.push(['addToTracker', label]);
        return row ? id : 'comb-' + id;
      },
    },
    MonsterRuntime: {
      blockFor: m => (m?.homebrew ? { ...m.homebrew.data, ab: [10, 10, 10, 10, 10, 10] } : null),
      profile: (m, _block, { hp }) => ({ hp, max_hp: hp, ac: 12, saves: {}, monster_id: m.id || null, state: {} }),
      fresh: id => ({ ref: id }),
    },
    HomebrewEnemyUI: {
      sheetFor: (data, _campaign, opts) => ({
        name: opts.name,
        hp: opts.hp,
        block: {
          size: data.size || 'Mediano',
          mini: data.mini || { model: 'mage' },
          ...(data.race ? { race: data.race } : {}),
        },
        ...(opts.combatSheet ? { combatSheet: opts.combatSheet } : {}),
      }),
      createSheet: async (_campaign, sheet) => {
        const id = 'sheet-' + ++serial;
        events.push(['createSheet', sheet.name, id]);
        return { id, name: sheet.name, data: { block: sheet.block } };
      },
    },
    Cloud: {
      preparedEncounters: async () => Array.from(drafts.values()),
      savePreparedEncounter: async (_campaign, id, data, revision) => {
        const row = { data, revision: (revision || 0) + 1 };
        drafts.set(id, row);
        return row;
      },
      stagedTokens: async (_campaign, encId) => {
        events.push(['stagedTokens', encId]);
        if (stagedError) throw stagedError;
        return staged;
      },
      linkStaged: async (campaignId, links) => {
        events.push(['linkStaged', campaignId, structuredClone(links)]);
        if (raceModelCheck && links.some(l => BoardCore.isRaceModel(l.appearance?.creature_model))) {
          throw Error(
            'new row for relation "map_tokens" violates check constraint "map_tokens_creature_model_allowed"',
          );
        }
      },
      addCombatant: async (_campaign, row, secret) => {
        const id = 'plain-' + ++serial;
        events.push(['addCombatant', row.name, id, secret]);
        return { id, ...row };
      },
      board: async () => {
        events.push(['board']);
        return boardState;
      },
      setBoardMap: async (_campaign, mapId) => {
        events.push(['setBoardMap', mapId]);
      },
    },
  });

  vm.runInContext(fs.readFileSync(path.join(__dirname, '../encounters.js'), 'utf8'), g);
  g.Encounters = vm.runInContext('Encounters', g);
  return { g, events, toasts, confirms, drafts };
}

test('launchPrepared links each staged member right after its own combatant is created', async () => {
  const enc = {
    id: 'enc-1',
    name: 'Altar oscuro',
    style: 'battle',
    cry: '',
    theme: '',
    launched: false,
    monsters: [
      { uid: 'u-npc', npcId: 'npc-1', name: 'Sacerdote aliado', hp: 20, ac: 13 },
      { uid: 'u-cult', monsterId: 'cultist', name: 'Sectario', hp: 9, ac: 12, initMod: 1 },
      { uid: 'u-imp', monsterId: 'imp', name: 'Diablillo', hp: 10, ac: 13, initMod: 3 },
      { uid: 'u-mage', monsterId: 'mage', name: 'Mago', hp: 40, ac: 12, initMod: 2 },
    ],
  };
  const staged = enc.monsters.map(m => ({ id: 'tok-' + m.uid, map_id: 'crypt', stage: 'enc:enc-1:' + m.uid }));
  const { g, events, confirms } = encounterHarness({ staged });
  g.drafts = null;
  await g.Cloud.savePreparedEncounter('camp-1', enc.id, enc, null);
  await g.Encounters.sync();

  await g.actions['prep-launch']({ dataset: { id: enc.id } });

  const order = events
    .filter(([op]) =>
      ['stagedTokens', 'addToTracker', 'createSheet', 'addCombatant', 'linkStaged', 'confirm', 'setBoardMap'].includes(
        op,
      ),
    )
    .map(e => (e[0] === 'linkStaged' ? ['linkStaged', e[2].map(l => l.stage)] : [e[0], e[1]]));

  assert.deepEqual(order, [
    ['stagedTokens', 'enc-1'],
    ['addToTracker', 'Sacerdote aliado'],
    ['linkStaged', ['enc:enc-1:u-npc']],
    ['addCombatant', 'Sectario'],
    ['linkStaged', ['enc:enc-1:u-cult']],
    ['addCombatant', 'Diablillo'],
    ['linkStaged', ['enc:enc-1:u-imp']],
    ['addCombatant', 'Mago'],
    ['linkStaged', ['enc:enc-1:u-mage']],
    ['confirm', '«Altar oscuro» está colocado en «Cripta». ¿Mostrar ese mapa en la mesa?'],
    ['setBoardMap', 'crypt'],
  ]);
  assert.equal(confirms.length, 1);
  assert.equal(g.Encounters.get(enc.id).launched, true);
  // Sin fichas: el Mago (con conjuros) entra como combatiente con su bloque en el secreto y su estado.
  const mage = events.find(([op, name]) => op === 'addCombatant' && name === 'Mago')[3];
  assert.equal(mage.monster_id, 'mage');
  assert.deepEqual(mage.state, { ref: 'mage' });
});

test('retrying a failed launch does not recreate or relink already-linked members', async () => {
  const enc = {
    id: 'enc-retry',
    name: 'Reintento',
    style: 'battle',
    cry: '',
    theme: '',
    launched: false,
    monsters: [
      { uid: 'u-cult', monsterId: 'cultist', name: 'Sectario', hp: 9, ac: 12, initMod: 1 },
      { uid: 'u-mage', monsterId: 'mage', name: 'Mago', hp: 40, ac: 12, initMod: 2 },
      { uid: 'u-imp', monsterId: 'imp', name: 'Diablillo', hp: 10, ac: 13, initMod: 3 },
    ],
  };
  const staged = enc.monsters.map(m => ({ id: 'tok-' + m.uid, map_id: 'active-map', stage: 'enc:enc-retry:' + m.uid }));

  // Caso 1: falla al crear el combatiente del Mago; Sectario ya estaba enlazado y no se repite.
  {
    const { g, events } = encounterHarness({ staged });
    const origAdd = g.Cloud.addCombatant;
    let failOnce = true;
    g.Cloud.addCombatant = async (campaign, row, secret) => {
      if (failOnce && row.name === 'Mago') {
        failOnce = false;
        throw Error('Corte al sumar criatura');
      }
      return origAdd(campaign, row, secret);
    };
    await g.Cloud.savePreparedEncounter('camp-1', enc.id, enc, null);
    await g.Encounters.sync();

    await assert.rejects(() => g.actions['prep-launch']({ dataset: { id: enc.id } }), /Corte al sumar criatura/);
    await g.actions['prep-launch']({ dataset: { id: enc.id } });

    const createdCombatants = events.filter(([op]) => op === 'addCombatant').map(([, name]) => name);
    const linkedStages = events.filter(([op]) => op === 'linkStaged').flatMap(([, , links]) => links.map(l => l.stage));
    assert.deepEqual(createdCombatants, ['Sectario', 'Mago', 'Diablillo']);
    assert.equal(
      events.some(([op]) => op === 'createSheet' || op === 'addToTracker'),
      false,
    );
    assert.deepEqual(linkedStages, ['enc:enc-retry:u-cult', 'enc:enc-retry:u-mage', 'enc:enc-retry:u-imp']);
  }

  // Caso 2: falla linkStaged en el Mago después de crear su combatiente; al reintentar no recrea su ficha ni combatiente.
  {
    const { g, events } = encounterHarness({ staged });
    const origLink = g.Cloud.linkStaged;
    let failLinkOnce = true;
    g.Cloud.linkStaged = async (campaignId, links) => {
      if (failLinkOnce && links[0].stage === 'enc:enc-retry:u-mage') {
        failLinkOnce = false;
        events.push(['linkStaged:fail', campaignId, structuredClone(links)]);
        throw Error('Corte al enlazar ficha');
      }
      return origLink(campaignId, links);
    };
    await g.Cloud.savePreparedEncounter('camp-1', enc.id, enc, null);
    await g.Encounters.sync();

    await assert.rejects(() => g.actions['prep-launch']({ dataset: { id: enc.id } }), /Corte al enlazar ficha/);
    await g.actions['prep-launch']({ dataset: { id: enc.id } });

    const createdCombatants = events.filter(([op]) => op === 'addCombatant').map(([, name]) => name);
    const linkedStages = events
      .filter(([op]) => op === 'linkStaged' || op === 'linkStaged:fail')
      .flatMap(([, , links]) => links.map(l => l.stage));
    assert.deepEqual(createdCombatants, ['Sectario', 'Mago', 'Diablillo']);
    assert.equal(
      events.some(([op]) => op === 'createSheet' || op === 'addToTracker'),
      false,
    );
    assert.deepEqual(linkedStages, [
      'enc:enc-retry:u-cult',
      'enc:enc-retry:u-mage',
      'enc:enc-retry:u-mage',
      'enc:enc-retry:u-imp',
    ]);
  }
});

test('per-link race-model fallback and missing-board fallback preserve existing behavior', async () => {
  // Sin tabla de tablero: stagedTokens falla y el encuentro se lanza igual sin llamar a linkStaged.
  {
    const enc = {
      id: 'enc-noboard',
      name: 'Sin tablero',
      style: 'battle',
      cry: '',
      theme: '',
      launched: false,
      monsters: [{ uid: 'u-cult', monsterId: 'cultist', name: 'Sectario', hp: 9, ac: 12, initMod: 1 }],
    };
    const { g, events } = encounterHarness({ stagedError: Error('relation map_tokens does not exist') });
    await g.Cloud.savePreparedEncounter('camp-1', enc.id, enc, null);
    await g.Encounters.sync();
    await g.actions['prep-launch']({ dataset: { id: enc.id } });
    assert.equal(
      events.some(([op]) => op === 'linkStaged'),
      false,
    );
    assert.equal(g.Encounters.get(enc.id).launched, true);
  }

  // Error de constraint race-*: reintenta ese enlace sin creature_model, avisa la migración 034 y no pisa el toast.
  {
    const enc = {
      id: 'enc-race',
      name: 'Raza sin 034',
      style: 'battle',
      cry: '',
      theme: '',
      launched: false,
      monsters: [{ uid: 'u-orc', homebrewId: 'hb-orc', name: 'Orco', hp: 30, ac: 14, initMod: 1 }],
    };
    const staged = [{ id: 'tok-orc', map_id: 'active-map', stage: 'enc:enc-race:u-orc' }];
    const { g, events, toasts } = encounterHarness({ staged, raceModelCheck: true });
    g.Miniatures = { raceKey: () => 'orc' };
    g.Homebrew.entry = id =>
      id === 'hb-orc' ? { data: { name: 'Orco', size: 'Grande', race: 'orc-VGM', mini: { race: true } } } : null;
    await g.Cloud.savePreparedEncounter('camp-1', enc.id, enc, null);
    await g.Encounters.sync();

    await g.actions['prep-launch']({ dataset: { id: enc.id } });

    const linkCalls = events.filter(([op]) => op === 'linkStaged').map(([, , links]) => links[0]);
    assert.equal(linkCalls.length, 2);
    assert.equal(linkCalls[0].appearance.creature_model, 'race-orc');
    assert.equal(linkCalls[1].appearance.creature_model, null);
    assert.equal(toasts.length, 1);
    assert.match(toasts[0], /034_race_miniatures\.sql/);
  }
});

function cloudTokenClient(db, { rejectSameMapUnique = false } = {}) {
  return {
    createClient: () => ({
      auth: { getSession: async () => ({ data: { session: { user: { id: 'dm' } } } }) },
      from(table) {
        assert.equal(table, 'map_tokens');
        const state = { op: 'select', patch: null, filters: [], selected: false };
        const matches = r => state.filters.every(([kind, k, v]) => (kind === 'eq' ? r[k] === v : r[k] !== v));
        const run = async () => {
          const rows = db.map_tokens.filter(matches);
          if (state.op === 'update') {
            if (rejectSameMapUnique) {
              for (const row of rows) {
                const nextCombatant = state.patch.combatant_id ?? row.combatant_id;
                if (
                  nextCombatant &&
                  db.map_tokens.some(
                    other => other.id !== row.id && other.map_id === row.map_id && other.combatant_id === nextCombatant,
                  )
                ) {
                  return {
                    data: null,
                    error: {
                      code: '23505',
                      message: 'duplicate key value violates unique constraint "map_tokens_combatant"',
                    },
                  };
                }
              }
            }
            for (const row of rows) Object.assign(row, state.patch);
            return { data: state.selected ? rows.map(r => ({ ...r })) : null, error: null };
          }
          if (state.op === 'delete') {
            db.map_tokens = db.map_tokens.filter(r => !matches(r));
            return { data: null, error: null };
          }
          return { data: rows.map(r => ({ ...r })), error: null };
        };
        const api = {
          select: () => ((state.selected = true), api),
          update: patch => ((state.op = 'update'), (state.patch = patch), api),
          delete: () => ((state.op = 'delete'), api),
          eq: (k, v) => (state.filters.push(['eq', k, v]), api),
          neq: (k, v) => (state.filters.push(['neq', k, v]), api),
          then: (resolve, reject) => run().then(resolve, reject),
        };
        return api;
      },
    }),
  };
}

test('Cloud.linkStaged plain-monster path removes duplicate auto-created tokens in the same campaign', async () => {
  for (const rejectSameMapUnique of [false, true]) {
    const db = {
      map_tokens: [
        {
          id: 'tok-staged',
          campaign_id: 'c1',
          map_id: 'm1',
          stage: 'enc:e1:u1',
          combatant_id: null,
          name: 'Sectario',
          label: 'SE',
          hidden: true,
        },
        {
          id: 'tok-dup-same-map',
          campaign_id: 'c1',
          map_id: 'm1',
          stage: null,
          combatant_id: 'comb-1',
          name: 'Sectario',
          label: 'SE',
          hidden: false,
        },
        {
          id: 'tok-dup-other-map',
          campaign_id: 'c1',
          map_id: 'm2',
          stage: null,
          combatant_id: 'comb-1',
          name: 'Sectario',
          label: 'SE',
          hidden: false,
        },
        {
          id: 'tok-other-combatant',
          campaign_id: 'c1',
          map_id: 'm1',
          stage: null,
          combatant_id: 'comb-2',
          name: 'Diablillo',
          label: 'DI',
          hidden: false,
        },
        {
          id: 'tok-other-campaign',
          campaign_id: 'c2',
          map_id: 'm9',
          stage: null,
          combatant_id: 'comb-1',
          name: 'Otro',
          label: 'OT',
          hidden: false,
        },
      ],
    };
    const g = load(['party-store.js']);
    g.CLOUD_CONFIG = { url: 'https://example.supabase.co', key: 'public' };
    g.supabase = cloudTokenClient(db, { rejectSameMapUnique });
    vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'cloud.js'), 'utf8'), g);

    await g.Cloud.linkStaged('c1', [
      { stage: 'enc:e1:u1', combatantId: 'comb-1', name: 'Sectario', label: 'SE', hidden: false },
    ]);

    assert.deepEqual(
      db.map_tokens.map(t => t.id),
      ['tok-staged', 'tok-other-combatant', 'tok-other-campaign'],
    );
    const staged = db.map_tokens.find(t => t.id === 'tok-staged');
    assert.equal(staged.combatant_id, 'comb-1');
    assert.equal(staged.hidden, false);
  }
});

test('Encounters.launch is exported and supports both immediate initiative and setup mode', async () => {
  const enc = {
    id: 'enc-export',
    name: 'Patrulla',
    style: 'battle',
    cry: '',
    theme: '',
    launched: false,
    monsters: [{ uid: 'u1', monsterId: 'cultist', name: 'Sectario', hp: 9, ac: 12, initMod: 1 }],
  };
  const { g, events } = encounterHarness({
    staged: [{ id: 'tok-1', map_id: 'active-map', stage: 'enc:enc-export:u1' }],
  });
  await g.Cloud.savePreparedEncounter('camp-1', enc.id, enc, null);
  await g.Encounters.sync();

  assert.equal(typeof g.Encounters.launch, 'function');
  await g.Encounters.launch(enc.id, true);
  assert.equal(
    events.some(([op, kind, payload]) => op === 'send' && kind === 'roll-request' && payload.type === 'initiative'),
    true,
  );
  assert.equal(
    events.some(([op]) => op === 'init-setup'),
    false,
  );

  await g.Encounters.launch(enc.id, false);
  assert.equal(
    events.some(([op]) => op === 'init-setup'),
    true,
  );
});
