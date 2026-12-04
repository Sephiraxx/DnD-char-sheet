const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const Dice = require('../dice');
const Defenses = require('../defenses');
const Spells = require('../board-spells');
const { load, fixture } = require('./load');

function memoryStorage(initial = {}) {
  const map = new Map(Object.entries(initial));
  return {
    get length() {
      return map.size;
    },
    key(i) {
      return [...map.keys()][i] ?? null;
    },
    getItem(k) {
      return map.has(k) ? map.get(k) : null;
    },
    setItem(k, v) {
      map.set(k, String(v));
    },
    removeItem(k) {
      map.delete(k);
    },
  };
}

test('missPoint apunta ~0.7 casillas más allá del objetivo y respeta los bordes', () => {
  assert.deepEqual(Dice.missPoint({ x: 1, y: 6 }, { x: 5, y: 6 }, 0.7), { x: 5.7, y: 6 });
  assert.deepEqual(Dice.missPoint({ x: 4, y: 8 }, { x: 4, y: 3 }, 0.7), { x: 4, y: 2.3 });
  const diag = Dice.missPoint({ x: 0, y: 0 }, { x: 3, y: 4 }, 0.7);
  assert.equal(diag.x, 3.42);
  assert.equal(diag.y, 4.56);
  // Si el origen y el objetivo coinciden, no devuelve NaN.
  assert.deepEqual(Dice.missPoint({ x: 5, y: 5 }, { x: 5, y: 5 }, 0.7), { x: 5.7, y: 5 });
  // Cerca del borde del mapa queda dentro de la grilla.
  assert.deepEqual(Dice.missPoint({ x: 1, y: 6 }, { x: 11.8, y: 6 }, 0.7, { cols: 12, rows: 12 }), {
    x: 11.95,
    y: 6,
  });
});

test('createSaveWaiter resuelve al responder todos y limpia el temporizador', async () => {
  const cleared = [];
  let scheduledFn = null;
  let scheduledMs = null;
  const updates = [];
  const waiter = Dice.createSaveWaiter(['pc:c2', 'mon:f1', 'pc:c2'], {
    timeoutMs: 25000,
    onUpdate: s => updates.push(s),
    setTimer(fn, ms) {
      scheduledFn = fn;
      scheduledMs = ms;
      return 42;
    },
    clearTimer(id) {
      cleared.push(id);
    },
  });
  assert.equal(scheduledMs, 25000);
  assert.equal(waiter.status().total, 2);
  assert.equal(waiter.mark('unknown'), false);
  assert.equal(waiter.mark('pc:c2'), true);
  assert.equal(waiter.mark('pc:c2'), false);
  assert.equal(waiter.status().answered, 1);
  assert.equal(waiter.mark('mon:f1'), true);
  const outcome = await waiter.promise;
  assert.equal(outcome.reason, 'all');
  assert.equal(outcome.answered, 2);
  assert.equal(outcome.total, 2);
  assert.deepEqual(cleared, [42]);
  assert.equal(updates.length, 2);
  assert.ok(typeof scheduledFn === 'function');
});

test('createSaveWaiter vence a los 25 s y Seguir / cancel terminan antes', async () => {
  let fireTimeout;
  const cleared = [];
  const timed = Dice.createSaveWaiter(['pc:c1', 'mon:f1'], {
    timeoutMs: 25000,
    setTimer(fn) {
      fireTimeout = fn;
      return 7;
    },
    clearTimer(id) {
      cleared.push(id);
    },
  });
  timed.mark('pc:c1');
  fireTimeout();
  const tOut = await timed.promise;
  assert.equal(tOut.reason, 'timeout');
  assert.equal(tOut.answered, 1);
  assert.equal(tOut.total, 2);

  const skipped = Dice.createSaveWaiter(['pc:c1', 'mon:f1'], {
    timeoutMs: 25000,
    setTimer: () => 8,
    clearTimer: id => cleared.push(id),
  });
  skipped.skip();
  const sOut = await skipped.promise;
  assert.equal(sOut.reason, 'skip');
  assert.equal(sOut.answered, 0);
  assert.ok(cleared.includes(8));

  const empty = Dice.createSaveWaiter([]);
  const eOut = await empty.promise;
  assert.equal(eOut.reason, 'all');
  assert.equal(eOut.total, 0);
});

test('readDiceMode y writeDiceMode persisten auto y physical y rechazan valores inválidos', () => {
  const storage = memoryStorage();
  assert.equal(Dice.readDiceMode(storage), null);
  assert.equal(Dice.writeDiceMode('bogus', storage), null);
  assert.equal(Dice.readDiceMode(storage), null);
  assert.equal(Dice.writeDiceMode('auto', storage), 'auto');
  assert.equal(Dice.readDiceMode(storage), 'auto');
  assert.equal(Dice.writeDiceMode('physical', storage), 'physical');
  assert.equal(Dice.readDiceMode(storage), 'physical');
  storage.setItem(Dice.DICE_MODE_KEY, 'invalid');
  assert.equal(Dice.readDiceMode(storage), null);
});

test('keepD20 y combineAdvantage conservan el dado correcto y marcan el descartado', () => {
  assert.equal(Dice.combineAdvantage('', false), '');
  assert.equal(Dice.combineAdvantage('', true), 'adv');
  assert.equal(Dice.combineAdvantage('dis', true), '');
  assert.equal(Dice.combineAdvantage('adv', true), 'adv');

  assert.deepEqual(Dice.keepD20([6, 17], 'adv'), {
    rolls: [6, 17],
    kept: 17,
    dice: [
      { die: 20, v: 6, dropped: true },
      { die: 20, v: 17 },
    ],
  });
  assert.deepEqual(Dice.keepD20([6, 17], 'dis'), {
    rolls: [6, 17],
    kept: 6,
    dice: [
      { die: 20, v: 6 },
      { die: 20, v: 17, dropped: true },
    ],
  });
  assert.deepEqual(Dice.keepD20([11, 11], 'adv'), {
    rolls: [11, 11],
    kept: 11,
    dice: [
      { die: 20, v: 11 },
      { die: 20, v: 11, dropped: true },
    ],
  });
  assert.deepEqual(Dice.keepD20([14, 19], ''), {
    rolls: [14],
    kept: 14,
    dice: [{ die: 20, v: 14 }],
  });
});

test('claimSaveLock impide doble resolución entre pestañas y vence tras TTL', () => {
  let clock = 1000;
  const storage = memoryStorage();
  assert.equal(Dice.claimSaveLock('camp:99', { storage, ownerId: 'dm-tab', now: () => clock }), true);
  assert.equal(Dice.claimSaveLock('camp:99', { storage, ownerId: 'board-tab', now: () => clock }), false);
  // La misma pestaña conserva su bloqueo.
  assert.equal(Dice.claimSaveLock('camp:99', { storage, ownerId: 'dm-tab', now: () => clock }), true);
  // Al vencer el TTL, otra pestaña puede tomarlo y las entradas viejas se podan.
  clock += 70000;
  assert.equal(Dice.claimSaveLock('camp:99', { storage, ownerId: 'board-tab', now: () => clock }), true);
});

test('shouldDelaySpellFX retrasa ataque/daño/salvación y conserva el orden viejo en flujos especiales', () => {
  const pt = { map: 'm', point: { x: 5, y: 5 } };
  assert.equal(Dice.shouldDelaySpellFX({ id: 'fireball' }, { save: 'dex', dice: '8d6' }, pt, Spells), true);
  assert.equal(Dice.shouldDelaySpellFX({ id: 'fire-bolt' }, { attack: true, dice: '2d10' }, pt, Spells), true);
  assert.equal(Dice.shouldDelaySpellFX({ id: 'scorching-ray' }, { attack: true, dice: '2d6' }, pt, Spells), true);
  assert.equal(Dice.shouldDelaySpellFX({ id: 'magic-missile' }, { dice: '3d4+3' }, pt, Spells), true);
  assert.equal(Dice.shouldDelaySpellFX({ id: 'healing-word' }, { dice: '1d4', heal: true }, pt, Spells), true);

  for (const [id, info, extra] of [
    ['spiritual-weapon', { attack: true, dice: '1d8' }],
    ['thunderous-smite', { dice: '2d6', save: 'str' }],
    ['steel-wind-strike', { attack: true, dice: '6d10' }],
    ['grasping-vine', { save: 'dex' }],
    ['dust-devil', { save: 'str', dice: '1d8' }],
    ['spirit-guardians', { save: 'wis', dice: '3d8' }],
    ['moonbeam', { save: 'con', dice: '2d10' }],
    ['cloudkill', { save: 'con', dice: '5d8' }],
    ['bigbys-hand', { attack: true, dice: '4d8' }],
    ['telekinesis', { save: 'str' }],
    ['misty-step', { dice: '' }],
    ['thunder-step', { save: 'con', dice: '3d10' }, { teleport: { x: 4, y: 4 } }],
    ['scatter', { save: 'wis' }],
    ['vortex-warp', { save: 'con' }],
    ['banishment', { save: 'cha' }],
    ['plane-shift', { attack: true, save: 'cha' }],
    ['bless', {}],
  ]) {
    assert.equal(
      Dice.shouldDelaySpellFX({ id }, info, { ...pt, ...extra }, Spells),
      false,
      id + ' debe conservar el orden viejo',
    );
  }
});

test('diceModeField refleja la preferencia guardada en almacenamiento', () => {
  const storage = memoryStorage();
  const autoHtml = Dice.diceModeField({ storage });
  assert.match(autoHtml, /<option value="auto" selected>En la mesa \(automáticos\)<\/option>/);
  Dice.writeDiceMode('physical', storage);
  const physHtml = Dice.diceModeField({ storage });
  assert.match(physHtml, /<option value="physical" selected>Físicos<\/option>/);
});

test('resolveCreatureSave falla automáticamente DES con Paralizado, aplica mitad al salvar y oculta monstruos ocultos', async () => {
  const makeCloud = posts => ({
    async post(campaignId, kind, payload, opts) {
      const ev = { id: posts.length + 1, campaign_id: campaignId, kind, payload, visibility: opts?.visibility };
      posts.push(ev);
      return ev;
    },
    async updateSecret(id, patch) {
      posts.push({ kind: 'secret', id, patch });
    },
    async updateCombatant(id, patch) {
      posts.push({ kind: 'combatant', id, patch });
    },
    async damageCombatant(id, amount) {
      posts.push({ kind: 'damageCombatant', id, amount });
    },
  });

  // 1. Paralizado falla automáticamente DEX aunque saque 20 natural.
  const postsParalyzed = [];
  const paralyzedRes = await Dice.resolveCreatureSave(
    {
      id: 10,
      payload: {
        spell: 'Bola de fuego',
        ability: 'dex',
        dc: 14,
        damage: 20,
        half: true,
        types: 'fuego',
        targets: [{ id: 'foe1', name: 'Trasgo' }],
      },
    },
    { id: 'foe1', hp: 25, max: 25, saves: { dex: 5 }, conditions: ['Paralizado'], hidden: false },
    { own: 20, campaignId: 'c1', defenses: Defenses, cloud: makeCloud(postsParalyzed) },
  );
  assert.equal(paralyzedRes.success, false);
  assert.equal(paralyzedRes.damage, 20);
  assert.equal(paralyzedRes.visibility, 'all');
  assert.equal(postsParalyzed.find(x => x.kind === 'creature-save-result').visibility, 'all');

  // 2. Salvación exitosa con half: true aplica mitad del daño; con half: false aplica 0.
  const postsHalf = [];
  const savedHalf = await Dice.resolveCreatureSave(
    {
      id: 11,
      payload: {
        spell: 'Bola de fuego',
        ability: 'dex',
        dc: 14,
        damage: 21,
        half: true,
        types: 'fuego',
        targets: [{ id: 'foe1', name: 'Trasgo' }],
      },
    },
    { id: 'foe1', hp: 25, max: 25, saves: { dex: 2 }, conditions: [], hidden: false },
    { own: 15, campaignId: 'c1', defenses: Defenses, cloud: makeCloud(postsHalf) },
  );
  assert.equal(savedHalf.success, true);
  assert.equal(savedHalf.damage, 10);

  const postsNoHalf = [];
  const savedNoHalf = await Dice.resolveCreatureSave(
    {
      id: 12,
      payload: {
        spell: 'Descarga',
        ability: 'dex',
        dc: 14,
        damage: 21,
        half: false,
        types: 'fuego',
        targets: [{ id: 'foe1', name: 'Trasgo' }],
      },
    },
    { id: 'foe1', hp: 25, max: 25, saves: { dex: 2 }, conditions: [], hidden: false },
    { own: 15, campaignId: 'c1', defenses: Defenses, cloud: makeCloud(postsNoHalf) },
  );
  assert.equal(savedNoHalf.success, true);
  assert.equal(savedNoHalf.damage, 0);

  // 3. Monstruo oculto o pedido secreto publica creature-save-result con visibilidad 'dm'.
  const postsHidden = [];
  const hiddenRes = await Dice.resolveCreatureSave(
    {
      id: 13,
      payload: {
        spell: 'Bola de fuego',
        ability: 'dex',
        dc: 14,
        damage: 12,
        half: true,
        types: 'fuego',
        targets: [{ id: 'foe2', name: 'Sombra' }],
      },
    },
    { id: 'foe2', hp: 20, max: 20, saves: { dex: 0 }, conditions: [], hidden: true },
    { own: 5, campaignId: 'c1', defenses: Defenses, cloud: makeCloud(postsHidden) },
  );
  assert.equal(hiddenRes.visibility, 'dm');
  assert.equal(postsHidden.find(x => x.kind === 'creature-save-result').visibility, 'dm');

  const postsSecret = [];
  const secretRes = await Dice.resolveCreatureSave(
    {
      id: 14,
      payload: {
        spell: 'Bola de fuego',
        ability: 'dex',
        dc: 14,
        damage: 12,
        half: true,
        secret: true,
        types: 'fuego',
        targets: [{ id: 'foe3', name: 'Cultista' }],
      },
    },
    { id: 'foe3', hp: 20, max: 20, saves: { dex: 0 }, conditions: [], hidden: false },
    { own: 5, campaignId: 'c1', defenses: Defenses, cloud: makeCloud(postsSecret) },
  );
  assert.equal(secretRes.visibility, 'dm');

  // 4. Criatura ausente lanza el error esperado.
  await assert.rejects(
    () =>
      Dice.resolveCreatureSave({ id: 15, payload: { targets: [{ id: 'foe9', name: 'Fantasma' }] } }, null, {
        defenses: Defenses,
        cloud: makeCloud([]),
      }),
    /Esa criatura ya no está en el encuentro/,
  );
});

async function setupTableUI({ enemyNpc = false, viewerIsDM = false } = {}) {
  const g = load();
  vm.runInContext(fs.readFileSync(path.join(__dirname, '../party-view.js'), 'utf8'), g);
  const sheet = fixture('wizard-3.json');
  if (enemyNpc) sheet.enemyNpc = true;
  g.R = g.Rules;
  g.state = g.Rules.validate(sheet);
  g.KEY = 'table-vis-test';
  g.view = 'character';
  g.history = [];
  g.clone = structuredClone;
  g.navigator = {};
  g.toast = () => {};
  g.setTimeout = () => 0;
  g.render = () => {};
  g.document = { getElementById: () => ({ open: false, dataset: {}, setAttribute() {} }), addEventListener() {} };
  const posted = [];
  const pcData = g.Rules.validate({ ...fixture('wizard-3.json'), name: 'Bram', ac: 15 });
  g.Cloud = {
    enabled: true,
    COMMANDS: [],
    pendingTable: () => null,
    link: () => ({ campaignId: 'camp1', characterId: enemyNpc ? 'en1' : 'c1' }),
    status: () => 'synced',
    onStatus() {},
    reconcile: async () => ({ action: 'none' }),
    acceptRemote() {},
    subscribe: async () => () => {},
    party: async () => ({
      campaign: { id: 'camp1', name: 'Mesa', dm_id: 'dm', settings: {} },
      viewerIsDM,
      characters: [{ id: 'c2', owner_id: 'p2', name: 'Bram', data: pcData }],
      enemyNpcs: enemyNpc ? [{ id: 'en1', owner_id: 'dm', name: 'Cultista', data: g.state }] : [],
      members: [],
      combatants: [],
      secrets: [],
    }),
    events: async () => [],
    order: list => list,
    pendingCommands: async () => [],
    flush: async () => true,
    markApplied: async () => {},
    post: async (campaignId, kind, payload, opts = {}) => {
      const ev = {
        id: posted.length + 1,
        campaign_id: campaignId,
        kind,
        payload,
        visibility: opts.visibility || 'all',
      };
      posted.push(ev);
      return ev;
    },
  };
  vm.runInContext(fs.readFileSync(path.join(__dirname, '../table-ui.js'), 'utf8'), g);
  g.TableUI = vm.runInContext('TableUI', g);
  vm.runInContext('TableUI.boot()', g);
  await new Promise(resolve => setImmediate(resolve));
  await new Promise(resolve => setImmediate(resolve));
  return { g, posted };
}

test('TableUI.shareRoll usa visibilidad dm por defecto en enemigo del DM y all cuando se pide explícitamente', async () => {
  const pc = await setupTableUI({ enemyNpc: false, viewerIsDM: false });
  await pc.g.TableUI.shareRoll({ label: '1d20', total: 14 });
  await pc.g.TableUI.shareRoll({ label: '1d20', total: 9 }, 'dm');
  assert.equal(pc.posted[0].visibility, 'all');
  assert.equal(pc.posted[1].visibility, 'dm');

  const enemy = await setupTableUI({ enemyNpc: true, viewerIsDM: true });
  await enemy.g.TableUI.shareRoll({ label: '1d20', total: 12 });
  await enemy.g.TableUI.shareRoll({ label: '1d20', total: 15 }, undefined);
  await enemy.g.TableUI.shareRoll({ label: '1d20', total: 18 }, 'all');
  assert.equal(enemy.posted[0].visibility, 'dm');
  assert.equal(enemy.posted[1].visibility, 'dm');
  assert.equal(enemy.posted[2].visibility, 'all');
});

test('TableUI.resolveTarget de enemigo del DM publica el evento attack (incluso al fallar) y deja el dado privado en dm', async () => {
  const { g, posted } = await setupTableUI({ enemyNpc: true, viewerIsDM: true });
  // Fallo privado contra PJ (CA 15, total 8).
  const miss = await g.TableUI.resolveTarget('c2', 8, 5, 'Ataque con Daga', false, {
    rolls: [5],
    dice: [{ die: 20, v: 5 }],
  });
  assert.equal(miss.hit, false);
  const missAtk = posted.find(e => e.kind === 'attack');
  const missRoll = posted.find(e => e.kind === 'roll');
  assert.equal(missAtk.visibility, 'all');
  assert.equal(missAtk.payload.hit, false);
  assert.equal('rolls' in missAtk.payload, false);
  assert.equal(missRoll.visibility, 'dm');
  assert.equal(missRoll.payload.boardOnly, true);

  // Con publicRoll: true no duplica roll privado y comparte los dados en el evento attack.
  posted.length = 0;
  const pubMiss = await g.TableUI.resolveTarget(
    'c2',
    8,
    5,
    'Ataque con Daga',
    false,
    { rolls: [5], dice: [{ die: 20, v: 5 }] },
    { publicRoll: true },
  );
  assert.equal(pubMiss.hit, false);
  assert.equal(posted.length, 1);
  assert.equal(posted[0].kind, 'attack');
  assert.equal(posted[0].visibility, 'all');
  assert.deepEqual(Array.from(posted[0].payload.rolls), [5]);
});
