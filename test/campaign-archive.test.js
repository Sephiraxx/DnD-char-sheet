const test = require('node:test');
const assert = require('node:assert/strict');
const { load } = require('./load');

test('campaign archive build preserves both edge ends and offsets', async () => {
  const g = load(['campaign-archive.js']);
  const maps = [
    { id: 'a', name: 'A', sort: 0, grid: {}, fog: {}, terrain: { cells: 'g', edges: { s: { map: 'b', offset: 4 } } } },
    { id: 'b', name: 'B', sort: 1, grid: {}, fog: {}, terrain: { cells: 'a', edges: { n: { map: 'a', offset: -4 } } } },
  ];
  g.Cloud = {
    party: async () => ({
      viewerIsDM: true,
      campaign: { name: 'Castillo', dm_id: 'dm', settings: {} },
      characters: [],
      enemyNpcs: [],
      homebrew: [],
    }),
    board: async () => ({ board: { map_id: 'a' }, maps, tokens: [] }),
    preparedEncounters: async () => [],
  };
  const archive = await g.CampaignArchive.build('table');
  assert.equal(archive.maps[0].terrain.edges.s.map, 'b');
  assert.equal(archive.maps[0].terrain.edges.s.offset, 4);
  assert.equal(archive.maps[1].terrain.edges.n.map, 'a');
  assert.equal(archive.maps[1].terrain.edges.n.offset, -4);
});

test('campaign restore preserves map links, copies the image, and cleans up on failure', async () => {
  const g = load([
    'campaign-mini-models.js',
    'monster-mini-models.js',
    'monster-mini-aliases.js',
    'creature-miniatures.js',
    'campaign-archive.js',
  ]);
  Object.assign(g, { atob, Blob });
  const map = { name: 'Mapa', grid: {}, fog: {}, sort: 0 };
  const archive = {
    format: 'dnd-campaign-archive',
    version: 1,
    name: 'La posada',
    settings: { quests: [{ title: 'Secreta', shared: false }] },
    maps: [
      {
        ...map,
        id: 'upstairs',
        terrain: {
          links: { '0,0': 'cellar' },
          edges: { s: { map: 'cellar', offset: 3 }, e: { map: 'missing', offset: 0 } },
          ground: 'cellar',
        },
        image: 'data:image/png;base64,AA==',
      },
      { ...map, id: 'cellar', terrain: { edges: { n: { map: 'upstairs', offset: -3 } } } },
    ],
    active: 'upstairs',
    tokens: [
      {
        map_id: 'cellar',
        kind: 'npc',
        name: 'Tabernero',
        creature_model: 'wolf',
        label: 'T',
        color: '',
        x: 0,
        y: 1,
        size: 1,
        hidden: true,
        elev: 0,
      },
    ],
    homebrew: [],
    prepared: [{ id: 'enc-1', name: 'En el sótano', launched: true, monsters: [] }],
  };
  const campaign = { id: 'new-table' };
  const image = 'new-table/image.png';
  const cleanup = [];
  let restored, prepared;
  g.Cloud = {
    createCampaign: async () => campaign,
    cleanSettings: settings => settings,
    uploadMapImage: async (id, blob) => {
      assert.equal(id, campaign.id);
      assert.equal(blob.type, 'image/png');
      assert.equal(blob.size, 1);
      return image;
    },
    restoreCampaignArchive: async (id, data) => {
      assert.equal(id, campaign.id);
      restored = data;
    },
    importPreparedEncounters: async (id, rows) => (prepared = rows),
    removeMapImages: async paths => cleanup.push(...paths),
    deleteCampaign: async id => cleanup.push(id),
  };

  await g.CampaignArchive.restore(archive, 'Copia');
  assert.notEqual(restored.maps[0].id, 'upstairs');
  assert.equal(restored.active, restored.maps[0].id);
  assert.equal(restored.maps[0].image_path, image);
  assert.equal(restored.maps[0].terrain.links['0,0'], restored.maps[1].id);
  assert.equal(restored.maps[0].terrain.edges.s.map, restored.maps[1].id);
  assert.equal(restored.maps[0].terrain.edges.s.offset, 3);
  assert.equal(restored.maps[1].terrain.edges.n.map, restored.maps[0].id);
  assert.equal(restored.maps[1].terrain.edges.n.offset, -3);
  assert.equal(restored.maps[0].terrain.edges.e, undefined);
  assert.equal(restored.maps[0].terrain.ground, restored.maps[1].id);
  assert.equal(restored.tokens[0].map_id, restored.maps[1].id);
  assert.equal(restored.tokens[0].creature_model, 'wolf');
  assert.equal(restored.settings.quests[0].shared, false);
  assert.equal(prepared[0].launched, false);

  g.Cloud.restoreCampaignArchive = async () => {
    throw Error('Import interrupted');
  };
  await assert.rejects(g.CampaignArchive.restore(archive, 'Copia'), /Import interrupted/);
  assert.deepEqual(cleanup, [image, campaign.id]);
});

test('campaign backup restores both NPC sides and remaps prepared encounters', async () => {
  const { LOGIC, fixture } = require('./load');
  const g = load([...LOGIC, 'campaign-archive.js']);
  const sheet = g.Rules.validate(fixture('wizard-3.json'));
  const ally = { id: 'old-ally', owner_id: 'dm', data: { ...sheet, friendlyNpc: true } };
  const enemy = { id: 'old-enemy', owner_id: 'dm', data: { ...sheet, enemyNpc: true, dmCommandsApplied: [3] } };
  const saved = [];
  let restored;
  g.Cloud = {
    party: async () => ({
      campaign: { name: 'Posada', dm_id: 'dm', settings: {} },
      viewerIsDM: true,
      characters: [ally, { id: 'ordinary-pc', owner_id: 'player', data: sheet }],
      enemyNpcs: [enemy],
      homebrew: [],
    }),
    board: async () => ({ maps: [], tokens: [] }),
    preparedEncounters: async () => [{ data: prep, revision: 1 }],
    importPreparedEncounters: async (id, drafts) => ([restored] = drafts),
    createCampaign: async () => ({ id: 'restored-table' }),
    cleanSettings: settings => settings,
    restoreCampaignArchive: async () => {},
    createFriendlyNpc: async (table, data) => {
      saved.push(data);
      return { id: 'new-ally' };
    },
    createEnemyNpc: async (table, data) => {
      saved.push(data);
      return 'new-enemy';
    },
  };
  const prep = {
    id: 'enc',
    name: 'Batalla',
    monsters: [
      { uid: 'a', name: 'A', npcId: ally.id },
      { uid: 'b', name: 'B', npcId: enemy.id },
    ],
  };
  const archive = await g.CampaignArchive.build('table');
  assert.deepEqual(
    Array.from(archive.npcs, row => row.id),
    ['old-ally', 'old-enemy'],
  );
  await g.CampaignArchive.restore(archive, 'Copia');
  assert.equal(saved[0].friendlyNpc, true);
  assert.equal(saved[1].enemyNpc, true);
  assert.equal(saved[1].dmCommandsApplied, undefined);
  assert.equal(saved[0].hp, sheet.hp);
  assert.deepEqual(
    Array.from(restored.monsters, m => m.npcId),
    ['new-ally', 'new-enemy'],
  );
});

test('campaign backup round-trips DM shops with stock, null stock, and catalog refs', async () => {
  const { LOGIC } = require('./load');
  const g = load([...LOGIC, 'campaign-archive.js']);
  const shop = {
    id: 'shop-forja',
    name: 'La Forja',
    kind: 'Herrería',
    location: 'Puerto',
    notes: 'Descuento al gremio',
    items: [
      {
        uid: 'i1',
        name: 'Espada larga',
        ref: { kind: 'gear', id: 'longsword' },
        cp: 1500,
        stock: 2,
        notes: 'Acero templado',
      },
      {
        uid: 'i2',
        name: 'Ración',
        cp: 50,
        stock: null,
        notes: '',
      },
    ],
  };
  const savedShops = [];
  g.Cloud = {
    party: async () => ({
      campaign: { name: 'Posada', dm_id: 'dm', settings: {} },
      viewerIsDM: true,
      characters: [],
      enemyNpcs: [],
      homebrew: [],
    }),
    board: async () => ({ maps: [], tokens: [] }),
    preparedEncounters: async () => [],
    shops: async () => [{ data: shop, revision: 3 }],
    createCampaign: async () => ({ id: 'restored-table' }),
    cleanSettings: settings => settings,
    restoreCampaignArchive: async () => {},
    importPreparedEncounters: async () => {},
    saveShop: async (campaignId, id, data, revision) => {
      savedShops.push({ campaignId, id, data: JSON.parse(JSON.stringify(data)), revision });
    },
  };

  const archive = await g.CampaignArchive.build('table');
  const plainArchive = JSON.parse(JSON.stringify(archive));
  assert.equal(plainArchive.shops.length, 1);
  assert.equal(plainArchive.shops[0].items.length, 2);
  assert.equal(plainArchive.shops[0].items[0].stock, 2);
  assert.deepEqual(plainArchive.shops[0].items[0].ref, { kind: 'gear', id: 'longsword' });
  assert.equal(plainArchive.shops[0].items[1].stock, null);

  g.CampaignArchive.validate(plainArchive);

  await g.CampaignArchive.restore(plainArchive, 'Copia');
  assert.equal(savedShops.length, 1);
  assert.equal(savedShops[0].campaignId, 'restored-table');
  assert.equal(savedShops[0].id, 'shop-forja');
  assert.equal(savedShops[0].revision, null);
  assert.equal(savedShops[0].data.items.length, 2);
  assert.equal(savedShops[0].data.items[0].stock, 2);
  assert.deepEqual(savedShops[0].data.items[0].ref, { kind: 'gear', id: 'longsword' });
  assert.equal(savedShops[0].data.items[1].stock, null);
});

test('campaign archive build tolerates missing migration 041 but propagates other shop errors', async () => {
  const { LOGIC } = require('./load');
  const g = load([...LOGIC, 'campaign-archive.js']);
  g.Cloud = {
    party: async () => ({
      campaign: { name: 'Posada', dm_id: 'dm', settings: {} },
      viewerIsDM: true,
      characters: [],
      enemyNpcs: [],
      homebrew: [],
    }),
    board: async () => ({ maps: [], tokens: [] }),
    preparedEncounters: async () => [],
    shops: async () => {
      throw Error('Falta ejecutar la migración 041 en Supabase para guardar las tiendas.');
    },
  };

  const archive = await g.CampaignArchive.build('table');
  assert.deepEqual(Array.from(archive.shops), []);

  g.Cloud.shops = async () => {
    throw Error('Error de red inesperado');
  };
  await assert.rejects(g.CampaignArchive.build('table'), /Error de red inesperado/);
});

test('archive without shops validates and restore never calls saveShop', async () => {
  const { LOGIC } = require('./load');
  const g = load([...LOGIC, 'campaign-archive.js']);
  let saveShopCalls = 0;
  g.Cloud = {
    createCampaign: async () => ({ id: 'new-table' }),
    cleanSettings: settings => settings,
    restoreCampaignArchive: async () => {},
    importPreparedEncounters: async () => {},
    saveShop: async () => {
      saveShopCalls++;
    },
  };
  const archive = {
    format: 'dnd-campaign-archive',
    version: 1,
    name: 'Mesa sin tiendas',
    settings: {},
    maps: [],
    active: null,
    tokens: [],
    homebrew: [],
    prepared: [],
  };
  g.CampaignArchive.validate(archive);
  await g.CampaignArchive.restore(archive, 'Copia');
  assert.equal(saveShopCalls, 0);
});

test('campaign archive validate rejects invalid shops', () => {
  const { LOGIC } = require('./load');
  const g = load([...LOGIC, 'campaign-archive.js']);
  const base = shops => ({
    format: 'dnd-campaign-archive',
    version: 1,
    name: 'Mesa',
    settings: {},
    maps: [],
    active: null,
    tokens: [],
    homebrew: [],
    prepared: [],
    shops,
  });
  const validShop = (over = {}) => ({
    id: 'shop-1',
    name: 'Almacén',
    kind: '',
    location: '',
    notes: '',
    items: [{ uid: 'u1', name: 'Antorcha', cp: 1, stock: 5, notes: '' }],
    ...over,
  });

  assert.doesNotThrow(() => g.CampaignArchive.validate(base([validShop()])));
  assert.throws(() => g.CampaignArchive.validate(base([validShop({ name: '   ' })])), /copia de campaña válida/);
  assert.throws(
    () => g.CampaignArchive.validate(base([validShop({ id: 'dup' }), validShop({ id: 'dup', name: 'Otra' })])),
    /copia de campaña válida/,
  );
  assert.throws(
    () => g.CampaignArchive.validate(base([validShop({ items: [{ name: 'Antorcha', cp: 1, stock: -1 }] })])),
    /copia de campaña válida/,
  );
  assert.throws(
    () => g.CampaignArchive.validate(base([validShop({ items: [{ name: 'Antorcha', cp: 1.5, stock: 1 }] })])),
    /copia de campaña válida/,
  );
  assert.throws(
    () =>
      g.CampaignArchive.validate(
        base([validShop({ items: [{ name: 'Espada larga', ref: 'gear:longsword', cp: 1500, stock: 1 }] })]),
      ),
    /copia de campaña válida/,
  );
});

test('campaign restore cleans up new table if saveShop throws', async () => {
  const { LOGIC } = require('./load');
  const g = load([...LOGIC, 'campaign-archive.js']);
  const deleted = [];
  g.Cloud = {
    createCampaign: async () => ({ id: 'half-made-table' }),
    cleanSettings: settings => settings,
    restoreCampaignArchive: async () => {},
    importPreparedEncounters: async () => {},
    saveShop: async () => {
      throw Error('Fallo al guardar tienda');
    },
    deleteCampaign: async id => deleted.push(id),
  };
  const archive = {
    format: 'dnd-campaign-archive',
    version: 1,
    name: 'Mesa',
    settings: {},
    maps: [],
    active: null,
    tokens: [],
    homebrew: [],
    prepared: [],
    shops: [{ id: 's1', name: 'Tienda', items: [] }],
  };
  await assert.rejects(g.CampaignArchive.restore(archive, 'Copia'), /Fallo al guardar tienda/);
  assert.deepEqual(deleted, ['half-made-table']);
});

test('campaign backup preserves friendly stat-block NPCs and restores via createFriendlyNpc', async () => {
  const { LOGIC, fixture } = require('./load');
  const g = load([...LOGIC, 'friendly-npcs.js', 'campaign-archive.js']);
  const block = g.Homebrew.blockFor(fixture('stat-block-creature.json'));
  const allySheet = g.FriendlyNPC.fromBlock(block, { name: 'Capitán aliado', friendly: true });
  const allyRow = { id: 'old-block-ally', owner_id: 'dm', data: allySheet };
  const friendlyCalls = [];
  let enemyCalls = 0;
  g.Cloud = {
    party: async () => ({
      campaign: { name: 'Puerto', dm_id: 'dm', settings: {} },
      viewerIsDM: true,
      characters: [allyRow],
      enemyNpcs: [],
      homebrew: [],
    }),
    board: async () => ({ maps: [], tokens: [] }),
    preparedEncounters: async () => [],
    importPreparedEncounters: async () => {},
    createCampaign: async () => ({ id: 'restored-table' }),
    cleanSettings: settings => settings,
    restoreCampaignArchive: async () => {},
    createFriendlyNpc: async (table, data) => {
      friendlyCalls.push({ table, data });
      return { id: 'new-block-ally' };
    },
    createEnemyNpc: async () => {
      enemyCalls++;
      return 'unexpected-enemy';
    },
  };

  const archive = JSON.parse(JSON.stringify(await g.CampaignArchive.build('table')));
  assert.equal(archive.npcs.length, 1);
  assert.equal(archive.npcs[0].data.friendlyNpc, true);
  assert.ok(archive.npcs[0].data.block);

  g.CampaignArchive.validate(archive);
  await g.CampaignArchive.restore(archive, 'Copia');

  assert.equal(enemyCalls, 0);
  assert.equal(friendlyCalls.length, 1);
  assert.equal(friendlyCalls[0].data.friendlyNpc, true);
  assert.equal(friendlyCalls[0].data.enemyNpc, undefined);
  assert.deepEqual(friendlyCalls[0].data.block.attacks, allySheet.block.attacks);
});

test('campaign archive build exports saved PNJ tokens with npc id and skips PCs and combatants', async () => {
  const { LOGIC, fixture } = require('./load');
  const g = load([...LOGIC, 'campaign-archive.js']);
  const sheet = g.Rules.validate(fixture('wizard-3.json'));
  const allyPc = { id: 'ally-pc', owner_id: 'dm', data: { ...sheet, friendlyNpc: true } };
  const allyWolf = { id: 'ally-wolf', owner_id: 'dm', data: { ...sheet, friendlyNpc: true } };
  const enemyOne = { id: 'enemy-1', owner_id: 'dm', data: { ...sheet, enemyNpc: true } };
  const enemyTwo = { id: 'enemy-2', owner_id: 'dm', data: { ...sheet, enemyNpc: true } };
  const player = { id: 'ordinary-pc', owner_id: 'player', data: sheet };
  const map = { id: 'm1', name: 'Taberna', sort: 0, grid: {}, fog: {}, terrain: {} };
  const tokens = [
    {
      map_id: 'm1',
      kind: 'pc',
      character_id: 'ally-pc',
      name: 'Guía',
      label: 'G',
      color: '#90caf9',
      x: 2,
      y: 3,
      size: 1,
      hidden: false,
      elev: 10,
      facing: 3,
      facing_manual: true,
      facing_mode: 'travel',
    },
    {
      map_id: 'm1',
      kind: 'npc',
      character_id: 'ally-wolf',
      name: 'Lobo fiel',
      label: 'LF',
      color: '#a5d6a7',
      x: 4,
      y: 5,
      size: 1,
      hidden: false,
      elev: 0,
      creature_model: 'wolf',
      model_form: '',
      facing: 5,
      facing_mode: 'off',
    },
    {
      map_id: 'm1',
      kind: 'monster',
      stage: 'placed',
      character_id: 'enemy-1',
      name: 'Acechador',
      label: 'A',
      color: '#d9534f',
      x: 7,
      y: 6,
      size: 2,
      hidden: true,
      elev: 5,
      creature_model: 'wolf',
      model_form: '',
      facing: 2,
      facing_mode: 'enemy',
    },
    {
      map_id: 'm1',
      kind: 'monster',
      stage: 'placed:fig1:abc',
      character_id: 'enemy-2',
      name: 'Capitán',
      label: 'C',
      color: '#d9534f',
      x: 8,
      y: 6,
      size: 1,
      hidden: true,
      elev: 0,
    },
    {
      map_id: 'm1',
      kind: 'pc',
      character_id: 'ordinary-pc',
      name: 'Jugador',
      label: 'J',
      color: '#e0be80',
      x: 1,
      y: 1,
      size: 1,
      hidden: false,
      elev: 0,
    },
    {
      map_id: 'm1',
      kind: 'monster',
      stage: 'placed',
      character_id: 'enemy-1',
      combatant_id: 'comb-1',
      name: 'En combate',
      label: 'EC',
      color: '#d9534f',
      x: 9,
      y: 9,
      size: 1,
      hidden: false,
      elev: 0,
    },
    {
      map_id: 'm1',
      kind: 'npc',
      name: 'Posadero',
      label: 'P',
      color: '#ffcc80',
      x: 0,
      y: 0,
      size: 1,
      hidden: false,
      elev: 0,
    },
  ];
  g.Cloud = {
    party: async () => ({
      viewerIsDM: true,
      campaign: { name: 'Mesa', dm_id: 'dm', settings: {} },
      characters: [allyPc, allyWolf, player],
      enemyNpcs: [enemyOne, enemyTwo],
      homebrew: [],
    }),
    board: async () => ({ board: { map_id: 'm1' }, maps: [map], tokens }),
    preparedEncounters: async () => [],
  };

  const archive = await g.CampaignArchive.build('table');
  assert.equal(archive.tokens.length, 5);
  assert.deepEqual(
    archive.tokens.map(t => ({ name: t.name, kind: t.kind, npc: t.npc })),
    [
      { name: 'Guía', kind: 'pc', npc: 'ally-pc' },
      { name: 'Lobo fiel', kind: 'npc', npc: 'ally-wolf' },
      { name: 'Acechador', kind: 'monster', npc: 'enemy-1' },
      { name: 'Capitán', kind: 'monster', npc: 'enemy-2' },
      { name: 'Posadero', kind: 'npc', npc: undefined },
    ],
  );
  assert.equal(archive.tokens[0].character_id, undefined);
  assert.equal(archive.tokens[0].facing, 3);
  assert.equal(archive.tokens[0].facing_manual, true);
  assert.equal(archive.tokens[0].facing_mode, 'travel');
  assert.equal(archive.tokens[0].elev, 10);
  assert.equal(archive.tokens[2].creature_model, 'wolf');
  assert.equal(archive.tokens[2].size, 2);
});

test('campaign archive validate accepts valid PNJ tokens and rejects invalid npc or pc tokens', () => {
  const { LOGIC, fixture } = require('./load');
  const g = load([...LOGIC, 'campaign-archive.js']);
  const sheet = g.Rules.validate(fixture('wizard-3.json'));
  const base = tokens => ({
    format: 'dnd-campaign-archive',
    version: 1,
    name: 'Mesa',
    settings: {},
    maps: [
      { id: 'm1', name: 'Piso 1', grid: {}, terrain: {}, fog: {}, sort: 0 },
      { id: 'm2', name: 'Piso 2', grid: {}, terrain: {}, fog: {}, sort: 1 },
    ],
    active: 'm1',
    tokens,
    homebrew: [],
    prepared: [],
    npcs: [
      { id: 'npc-1', data: { ...sheet, friendlyNpc: true } },
      { id: 'enemy-1', data: { ...sheet, enemyNpc: true } },
    ],
  });
  const tok = (over = {}) => ({
    map_id: 'm1',
    kind: 'npc',
    name: 'Aliado',
    label: 'A',
    color: '#90caf9',
    x: 1,
    y: 2,
    size: 1,
    hidden: false,
    elev: 0,
    ...over,
  });

  assert.doesNotThrow(() =>
    g.CampaignArchive.validate(
      base([
        tok({ npc: 'npc-1', kind: 'pc' }),
        tok({ map_id: 'm2', npc: 'npc-1', kind: 'npc', creature_model: 'wolf', model_form: '' }),
        tok({ npc: 'enemy-1', kind: 'monster', stage: 'placed', hidden: true }),
        tok({ map_id: 'm2', npc: 'enemy-1', kind: 'monster', stage: 'placed:fig1:abc', hidden: true }),
      ]),
    ),
  );
  assert.doesNotThrow(() => g.CampaignArchive.validate(base([tok({ kind: 'npc' })])));
  assert.throws(() => g.CampaignArchive.validate(base([tok({ npc: 'missing-npc' })])), /copia de campaña válida/);
  assert.throws(() => g.CampaignArchive.validate(base([tok({ npc: '' })])), /copia de campaña válida/);
  assert.throws(() => g.CampaignArchive.validate(base([tok({ npc: 123 })])), /copia de campaña válida/);
  assert.throws(() => g.CampaignArchive.validate(base([tok({ kind: 'pc' })])), /copia de campaña válida/);
  assert.throws(() => g.CampaignArchive.validate(base([tok({ kind: 'pc', npc: null })])), /copia de campaña válida/);
  assert.throws(
    () => g.CampaignArchive.validate(base([tok({ kind: 'object', npc: 'npc-1' })])),
    /copia de campaña válida/,
  );
  assert.throws(
    () => g.CampaignArchive.validate(base([tok({ kind: 'pc', npc: 'npc-1', creature_model: 'wolf' })])),
    /copia de campaña válida/,
  );
  assert.throws(
    () => g.CampaignArchive.validate(base([tok({ npc: 'npc-1', kind: 'pc' }), tok({ npc: 'npc-1', kind: 'npc' })])),
    /copia de campaña válida/,
  );
});

test('campaign archive restore places PNJ tokens via addTokens after creating sheets and cleans up on failure', async () => {
  const { LOGIC, fixture } = require('./load');
  const g = load([...LOGIC, 'campaign-archive.js']);
  Object.assign(g, { atob, Blob });
  const sheet = g.Rules.validate(fixture('wizard-3.json'));
  const archive = {
    format: 'dnd-campaign-archive',
    version: 1,
    name: 'Fortaleza',
    settings: {},
    maps: [
      {
        id: 'old-m1',
        name: 'Patio',
        grid: {},
        terrain: {},
        fog: {},
        sort: 0,
        image: 'data:image/png;base64,AA==',
      },
      { id: 'old-m2', name: 'Torre', grid: {}, terrain: {}, fog: {}, sort: 1 },
    ],
    active: 'old-m1',
    tokens: [
      {
        map_id: 'old-m1',
        kind: 'npc',
        name: 'Guardia sin ficha',
        label: 'G',
        color: '#ffcc80',
        x: 0,
        y: 0,
        size: 1,
        hidden: false,
        elev: 0,
      },
      {
        map_id: 'old-m1',
        kind: 'pc',
        npc: 'old-ally',
        name: 'Escudero',
        label: 'E',
        color: '#90caf9',
        x: 3,
        y: 4,
        size: 1,
        hidden: false,
        elev: 10,
        facing: 6,
        facing_manual: true,
        facing_mode: 'travel',
      },
      {
        map_id: 'old-m2',
        kind: 'monster',
        npc: 'old-enemy',
        stage: 'placed',
        name: 'Lobo alfa',
        label: 'LA',
        color: '#d9534f',
        x: 8,
        y: 5,
        size: 2,
        hidden: true,
        elev: 15,
        creature_model: 'wolf',
        model_form: '',
        facing: 2,
        facing_manual: false,
        facing_mode: 'enemy',
      },
    ],
    homebrew: [],
    prepared: [],
    npcs: [
      { id: 'old-ally', data: { ...sheet, friendlyNpc: true } },
      { id: 'old-enemy', data: { ...sheet, enemyNpc: true } },
    ],
  };

  const calls = [];
  let restored, placedRows;
  const cleanup = [];
  const image = 'restored-table/map.png';
  g.Cloud = {
    createCampaign: async () => ({ id: 'restored-table' }),
    cleanSettings: settings => settings,
    uploadMapImage: async () => image,
    restoreCampaignArchive: async (id, data) => {
      calls.push('restoreCampaignArchive');
      restored = data;
    },
    createFriendlyNpc: async () => {
      calls.push('createFriendlyNpc');
      return { id: 'new-ally' };
    },
    createEnemyNpc: async () => {
      calls.push('createEnemyNpc');
      return 'new-enemy';
    },
    addTokens: async rows => {
      calls.push('addTokens');
      placedRows = rows;
      return rows;
    },
    importPreparedEncounters: async () => {},
    removeMapImages: async paths => cleanup.push(...paths),
    deleteCampaign: async id => cleanup.push(id),
  };

  await g.CampaignArchive.restore(archive, 'Copia');
  assert.deepEqual(calls, ['restoreCampaignArchive', 'createFriendlyNpc', 'createEnemyNpc', 'addTokens']);
  assert.equal(restored.tokens.length, 1);
  assert.equal(restored.tokens[0].name, 'Guardia sin ficha');
  assert.equal(placedRows.length, 2);

  assert.equal(placedRows[0].campaign_id, 'restored-table');
  assert.equal(placedRows[0].map_id, restored.maps[0].id);
  assert.equal(placedRows[0].character_id, 'new-ally');
  assert.equal(placedRows[0].combatant_id, null);
  assert.equal(placedRows[0].npc, undefined);
  assert.equal(placedRows[0].kind, 'pc');
  assert.equal(placedRows[0].x, 3);
  assert.equal(placedRows[0].y, 4);
  assert.equal(placedRows[0].hidden, false);
  assert.equal(placedRows[0].elev, 10);
  assert.equal(placedRows[0].size, 1);
  assert.equal(placedRows[0].facing, 6);
  assert.equal(placedRows[0].facing_manual, true);
  assert.equal(placedRows[0].facing_mode, 'travel');
  assert.equal(placedRows[0].creature_model, null);
  assert.equal(placedRows[0].model_form, null);

  assert.equal(placedRows[1].campaign_id, 'restored-table');
  assert.equal(placedRows[1].map_id, restored.maps[1].id);
  assert.equal(placedRows[1].character_id, 'new-enemy');
  assert.equal(placedRows[1].npc, undefined);
  assert.equal(placedRows[1].kind, 'monster');
  assert.equal(placedRows[1].stage, 'placed');
  assert.equal(placedRows[1].x, 8);
  assert.equal(placedRows[1].y, 5);
  assert.equal(placedRows[1].hidden, true);
  assert.equal(placedRows[1].elev, 15);
  assert.equal(placedRows[1].size, 2);
  assert.equal(placedRows[1].facing, 2);
  assert.equal(placedRows[1].facing_manual, false);
  assert.equal(placedRows[1].facing_mode, 'enemy');
  assert.equal(placedRows[1].creature_model, 'wolf');
  assert.equal(placedRows[1].model_form, '');

  g.Cloud.addTokens = async () => {
    throw Error('No se pudieron colocar las fichas');
  };
  await assert.rejects(g.CampaignArchive.restore(archive, 'Copia'), /No se pudieron colocar las fichas/);
  assert.deepEqual(cleanup, [image, 'restored-table']);
});

test('campaign archive without PNJ tokens restores as before without calling addTokens', async () => {
  const { LOGIC } = require('./load');
  const g = load([...LOGIC, 'campaign-archive.js']);
  let addTokensCalls = 0;
  let restored;
  g.Cloud = {
    createCampaign: async () => ({ id: 'new-table' }),
    cleanSettings: settings => settings,
    restoreCampaignArchive: async (_id, data) => {
      restored = data;
    },
    addTokens: async () => {
      addTokensCalls++;
    },
    importPreparedEncounters: async () => {},
  };
  const archive = {
    format: 'dnd-campaign-archive',
    version: 1,
    name: 'Mesa clásica',
    settings: {},
    maps: [{ id: 'm1', name: 'Mapa', grid: {}, terrain: {}, fog: {}, sort: 0 }],
    active: 'm1',
    tokens: [
      {
        map_id: 'm1',
        kind: 'npc',
        name: 'Herrero',
        label: 'H',
        color: '#ffcc80',
        x: 2,
        y: 2,
        size: 1,
        hidden: false,
        elev: 0,
      },
    ],
    homebrew: [],
    prepared: [],
  };

  g.CampaignArchive.validate(archive);
  await g.CampaignArchive.restore(archive, 'Copia');
  assert.equal(addTokensCalls, 0);
  assert.equal(restored.tokens.length, 1);
  assert.equal(restored.tokens[0].name, 'Herrero');
});
