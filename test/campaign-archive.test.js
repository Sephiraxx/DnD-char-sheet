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
