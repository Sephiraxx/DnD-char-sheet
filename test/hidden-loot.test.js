const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { load } = require('./load');

function tableExtras() {
  const g = load(['icons.js', 'party-view.js', 'board-spells.js', 'homebrew.js', 'table-extras.js']);
  g.actions = {};
  g.button =
    g.dmButton =
    g.sheetButton =
      (label, action, kind, attrs, icon) =>
        `<button type="button" data-action="${action}" ${attrs}>${icon ? g.icon(icon) : ''}${label}</button>`;
  g.icon = vm.runInContext('UIIcons.html', g);
  g.dmSection = (title, body) => `<section><h2>${title}</h2>${body}</section>`;
  g.dmMeta = text => `<small>${text}</small>`;
  g.dmHelp = () => '';
  return { g, extras: vm.runInContext('TableExtras', g) };
}

test('Mesa shows only visible loot, including legacy rows and the chest on visible entries', () => {
  const { extras } = tableExtras();
  const hidden = { id: 'hidden', name: 'Llave secreta', hidden: true, data: { chest: 'Altar oculto' } };
  const hiddenTaken = { name: 'Carta secreta', hidden: true, claimed_character: 'c1', claimed_name: 'Ana' };
  assert.doesNotMatch(extras.playerHtml({ loot: [hidden, hiddenTaken] }, 'c1'), /Botín compartido/);
  const visible = { id: 'visible', name: 'Poción', hidden: false, data: { chest: 'Cofre de la cripta' } };
  const old = { id: 'old', name: 'Cuerda' };
  const taken = { ...visible, name: 'Pergamino', claimed_character: 'c1', claimed_name: 'Ana' };
  const html = extras.playerHtml({ loot: [hidden, hiddenTaken, visible, old, taken] }, 'c1');
  assert.doesNotMatch(html, /Llave secreta|Altar oculto|Carta secreta/);
  assert.match(html, />Poción<.*small muted">Cofre de la cripta</);
  assert.match(html, />Cuerda</);
  assert.match(html, /Ana tomó Pergamino.*small muted">\(Cofre de la cripta\)</);
});

test('DM groups loot by chest and toggles only the relevant unclaimed rows', async () => {
  const { g, extras } = tableExtras();
  const loot = [
    { id: 'key', name: 'Llave', hidden: true, data: { chest: ' Cofre de la cripta ' } },
    { id: 'letter', name: 'Carta', hidden: true, data: { chest: 'Cofre de la cripta' } },
    { id: 'map', name: 'Mapa', data: { chest: 'Cofre de la cripta' } },
    { id: 'scroll', name: 'Pergamino', data: { chest: 'Altar & tumba' } },
    { id: 'ring', name: 'Anillo', data: { chest: 'Saco' }, claimed_character: 'c1', claimed_name: 'Ana' },
    { id: 'rope', name: 'Cuerda' },
  ];
  const html = extras.dmHtml({ campaign: { id: 'cripta' }, loot });
  const [before, chest, visibleChest, claimedChest] = html.split('<div class="dm-line dm-loot-chest-head">');
  assert.match(before, /Cuerda.*data-id="rope" data-hidden="true">Ocultar/);
  const toggle = chest.match(
    /<h3><button type="button" data-action="loot-chest-toggle" data-chest="Cofre de la cripta" aria-expanded="false" aria-controls="([^"]+)">.*data-icon="chevron".*Cofre de la cripta<\/button><\/h3>/,
  );
  assert.ok(toggle);
  assert.ok(chest.includes(`<div id="${toggle[1]}" hidden>`));
  assert.match(chest, /data-action="loot-add" data-chest="Cofre de la cripta">\+ Agregar<\/button>/);
  assert.match(chest, /3 objetos · 2 ocultos.*data-chest="Cofre de la cripta" data-hidden="false">Mostrar a la mesa/);
  assert.match(chest, /Llave<\/b> <span class="tag">Oculto<.*data-id="key" data-hidden="false">Mostrar/);
  assert.match(chest, /Mapa.*data-id="map" data-hidden="true">Ocultar/);
  assert.match(visibleChest, /1 objeto · 0 ocultos.*data-chest="Altar &amp; tumba" data-hidden="true">Ocultar/);
  assert.match(claimedChest, /Lo tomó Ana.*aria-label="Quitar Anillo"/);
  assert.doesNotMatch(claimedChest, /data-action="loot-toggle"/);

  const calls = [];
  g.Cloud = { setLootHidden: async (ids, hidden) => calls.push([Array.from(ids), hidden]) };
  extras.install({ refresh: () => calls.push('refresh') });
  await g.actions['loot-toggle']({ dataset: { chest: 'Cofre de la cripta', hidden: 'false' } });
  await g.actions['loot-toggle']({ dataset: { chest: 'Altar & tumba', hidden: 'true' } });
  assert.deepEqual(calls, [[['key', 'letter'], false], 'refresh', [['scroll'], true], 'refresh']);
});

test('DM restores open chests from storage per campaign', () => {
  const { g, extras } = tableExtras();
  const chest = 'Altar & tumba';
  const loot = [{ name: 'Pergamino', data: { chest } }];
  g.localStorage.setItem('dnd-loot-open-v1', JSON.stringify({ cripta: [chest] }));
  const render = id => extras.dmHtml({ campaign: { id }, loot });
  const restored = render('cripta');
  const toggle = restored.match(/aria-expanded="true" aria-controls="([^"]+)"/);
  assert.ok(toggle);
  assert.ok(restored.includes(`<div id="${toggle[1]}">`));
  assert.match(render('otra'), /aria-expanded="false"/);
  assert.equal(render('cripta'), restored);
});

function lootCloud(...errors) {
  const g = load([]);
  const calls = [];
  const result = data => ({ data, error: errors.shift() });
  g.CLOUD_CONFIG = { url: 'https://example.supabase.co', key: 'public' };
  g.supabase = {
    createClient: () => ({
      from: table => ({
        insert: row => {
          calls.push({ table, insert: structuredClone(row) });
          return { select: () => ({ single: async () => result(row) }) };
        },
        update: patch => ({
          is: (claimColumn, claimValue) => ({
            in: async (column, ids) => {
              calls.push({ table, patch: structuredClone(patch), claimColumn, claimValue, column, ids });
              return result(null);
            },
          }),
        }),
      }),
    }),
  };
  vm.runInContext(fs.readFileSync(path.join(__dirname, '../cloud.js'), 'utf8'), g);
  return { cloud: g.Cloud, calls };
}

const item = { name: 'Llave', hidden: true, data: { chest: 'Cofre de la cripta' } };
const insert = { table: 'loot', insert: { campaign_id: 'cripta', ...item } };
const legacyInsert = { table: 'loot', insert: { campaign_id: 'cripta', name: 'Llave', hidden: true } };
const missingColumn = name => ({
  code: 'PGRST204',
  message: `Could not find the '${name}' column of 'loot' in the schema cache`,
});
const migrationError = { message: 'Actualizá la base de datos para ocultar el botín (migración 031).' };

test('addLoot passes hidden and retries only a missing data column, keeping hidden', async () => {
  const normal = lootCloud();
  await normal.cloud.addLoot('cripta', item);
  assert.deepEqual(normal.calls, [insert]);

  const legacy = lootCloud(missingColumn('data'));
  const saved = await legacy.cloud.addLoot('cripta', item);
  assert.equal(saved.legacy, true);
  assert.deepEqual(legacy.calls, [insert, legacyInsert]);

  const denied = lootCloud({ code: '42501', message: 'permission denied for data' });
  await assert.rejects(denied.cloud.addLoot('cripta', item), /permission denied for data/);
  assert.deepEqual(denied.calls, [insert]);
});

test('addLoot reports migration 031 on both attempts without falling back to a visible insert', async () => {
  const missing = lootCloud(missingColumn('hidden'));
  await assert.rejects(missing.cloud.addLoot('cripta', item), migrationError);
  assert.deepEqual(missing.calls, [insert]);

  const legacy = lootCloud(missingColumn('data'), missingColumn('hidden'));
  await assert.rejects(legacy.cloud.addLoot('cripta', item), migrationError);
  assert.deepEqual(legacy.calls, [insert, legacyInsert]);
});

test('setLootHidden updates unclaimed ids in one request and reports a missing hidden column', async () => {
  const ids = ['key', 'letter'];
  const request = { table: 'loot', claimColumn: 'claimed_character', claimValue: null, column: 'id', ids };
  const { cloud, calls } = lootCloud();
  await cloud.setLootHidden(ids, false);
  assert.deepEqual(calls, [{ ...request, patch: { hidden: false } }]);

  const missing = lootCloud({ code: '42703', message: 'column "hidden" of relation "loot" does not exist' });
  await assert.rejects(missing.cloud.setLootHidden(ids, true), migrationError);
  assert.deepEqual(missing.calls, [{ ...request, patch: { hidden: true } }]);
});

test('dmLootHtml uses custom chest id prefix and shares state with DM screen loot', async () => {
  const { g, extras } = tableExtras();
  const loot = [
    { id: 'anillo', name: 'Anillo de protección', hidden: true, data: { chest: 'Cofre del portón' } },
    { id: 'cuerda', name: 'Cuerda' },
  ];
  g.localStorage.setItem('dnd-loot-open-v1', JSON.stringify({ cripta: ['Cofre del portón'] }));
  const boardMarkup = extras.dmLootHtml({ campaign: { id: 'cripta' }, loot }, 'board-loot-chest');
  const dmMarkup = extras.dmHtml({ campaign: { id: 'cripta' }, loot });
  assert.match(boardMarkup, /aria-controls="board-loot-chest-1"/);
  assert.match(boardMarkup, /id="board-loot-chest-1">/);
  assert.doesNotMatch(boardMarkup, /dm-loot-chest-1/);
  assert.match(dmMarkup, /aria-controls="dm-loot-chest-1"/);
  assert.match(boardMarkup, /Anillo de protección/);
  assert.match(boardMarkup, /Cuerda/);

  const calls = [];
  g.Cloud = {
    setLootHidden: async (ids, hidden) => calls.push(['hide', Array.from(ids), hidden]),
    removeLoot: async id => calls.push(['remove', id]),
  };
  extras.install({ refresh: () => calls.push('refresh') });
  await g.actions['loot-toggle']({ dataset: { id: 'anillo', hidden: 'false' } });
  await g.actions['loot-remove']({ dataset: { id: 'cuerda' } });
  assert.deepEqual(calls, [['hide', ['anillo'], false], 'refresh', ['remove', 'cuerda'], 'refresh']);
});
