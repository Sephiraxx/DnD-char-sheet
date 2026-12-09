const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { load, fixture } = require('./load');
const BC = require('../board-core.js');
const Spells = require('../board-spells.js');

const read = file => fs.readFileSync(path.join(__dirname, '..', file), 'utf8');

function sheet(g, extra = {}) {
  const s = g.Rules.validate({
    ...g.Rules.initial(),
    ...fixture('wizard-3.json'),
    classId: 'ranger',
    classSubclass: '',
    level: 9,
    known: ['hunters-mark', 'hex', 'bless'],
    prepared: ['hunters-mark', 'hex', 'bless'],
    slotsSpent: Array(9).fill(0),
    ...extra,
  });
  s.hp = g.Rules.stats(s).maxHP;
  return s;
}

const weaponItem = (equipmentId, name, extra = {}) => ({
  id: 'w-' + equipmentId,
  equipmentId,
  name,
  qty: 1,
  category: 'Armas',
  weight: 2,
  location: 'Con el personaje',
  notes: '',
  ...extra,
});

function setupBoard({ spellName = 'hunters-mark', deadEnemy = false } = {}) {
  const g = load();
  const events = [];
  const messages = [];
  const sSheet = sheet(g, {
    known: ['hunters-mark', 'hex', 'bless'],
    prepared: ['hunters-mark', 'hex', 'bless'],
    concentration: spellName,
  });
  Object.assign(g, {
    R: g.Rules,
    state: sSheet,
    BoardCore: BC,
    BoardSpells: Spells,
    BoardSceneFX: { colors: { magic: '#fff' }, typeKey: () => 'magic' },
    PartyView: {
      esc: String,
      rowSummary: () => ({}),
      boardSummary(row) {
        return this.rowSummary(row);
      },
    },
    URLSearchParams,
    FormData,
    performance: { now: () => 1000 },
    matchMedia: () => ({ matches: false, addEventListener() {} }),
    addEventListener() {},
    document: {
      body: { classList: { contains: () => false } },
      addEventListener() {},
      createElement: () => ({ content: {}, className: '', append() {} }),
      querySelector: () => ({ hidden: true, classList: { add() {}, remove() {} }, replaceChildren() {} }),
    },
    UIDialog: { notify() {}, show() {} },
    actions: {},
    cast() {},
    esc: String,
    sign: n => (n >= 0 ? '+' + n : String(n)),
    toast() {},
    commit: (label, fn) => fn(g.state),
    roll: (sides, count = 1) => Array(count).fill(3),
    Cloud: { post: async (...args) => events.push(args) },
    TableUI: {
      link: () => ({ campaignId: 'c1', characterId: 'caster' }),
      targets: () => ({
        selfId: 'caster',
        monsters: [
          { id: 'enemy-1', name: 'Trasgo 1', status: deadEnemy ? 'derrotado' : 'ileso' },
          { id: 'enemy-2', name: 'Trasgo 2', status: 'ileso' },
        ],
        allies: [],
      }),
      preferredTarget: list => list[0]?.id || '',
      statusLabel: st => st,
      sendTo: async (...args) => messages.push(args),
      shareRoll() {},
      showEnemyAC: () => false,
    },
  });
  g.window = g;
  vm.runInContext(read('board-spell-fx.js'), g);
  g.location.search = '';
  g.spellById = id => g.Rules.allSpells(g.state).find(sp => sp.id === id);
  vm.runInContext(read('rolls-ui.js'), g);
  g.RollUI = vm.runInContext('RollUI', g);
  vm.runInContext(
    read('board.js').replace(
      'window.Board = {',
      `window.Board = {
      test: { configure(h) { H = h; shown = true; }, addSpellCast, spellCastExpiry, syncMarkTargets, activeMarkSpell, moveMarkOnBoard, quiet() { pick = tools = panel = () => {}; } },`,
    ),
    g,
  );
  const board = g.Board;
  const sb = board._state();
  Object.assign(sb, {
    id: 'c1',
    mapId: 'map',
    board: { map_id: 'map' },
    isDM: true,
    sel: 'tok-caster',
    grid: BC.normGrid({ cols: 20, rows: 15, feet: 5 }),
    terrain: BC.cells({ cols: 20, rows: 15 }, ''),
    party: {
      characters: [],
      combatants: [
        { id: 'enemy-1', kind: 'monster', name: 'Trasgo 1', status: deadEnemy ? 'derrotado' : 'ileso' },
        { id: 'enemy-2', kind: 'monster', name: 'Trasgo 2', status: 'ileso' },
      ],
      encounter: { active: true, round: 1, current_id: 'c-turn' },
    },
    channel: { send: m => messages.push(m) },
    tokens: [
      { id: 'tok-caster', character_id: 'caster', map_id: 'map', kind: 'pc', x: 2, y: 5, size: 1, name: 'Cazador' },
      { id: 'tok-e1', combatant_id: 'enemy-1', map_id: 'map', kind: 'monster', x: 5, y: 5, size: 1, name: 'Trasgo 1' },
      { id: 'tok-e2', combatant_id: 'enemy-2', map_id: 'map', kind: 'monster', x: 7, y: 5, size: 1, name: 'Trasgo 2' },
    ],
  });
  board.test.quiet();
  board.test.configure({
    actorId: () => 'caster',
    cast() {},
    compactCast: true,
    prepareMoveMark: target => g.Effects.moveMark(g.state, target),
  });
  return { g, board, sb, events, messages };
}

test("Hunter's Mark adds +1d6 weapon damage (weapon's type) on melee, ranged, unarmed and natural hits, never spells", () => {
  const g = load();
  const s = sheet(g);
  const hm = g.Catalog.spells.find(sp => sp.id === 'hunters-mark');
  g.Combat.cast(s, hm, 1);
  g.Effects.fromSpell(s, hm, { slot: 1, targetId: 'enemy-1', targetName: 'Trasgo 1', tokenId: 'tok-e1' });

  // Marked target: pre-ticked on melee weapon (slashing), ranged weapon (piercing), unarmed (bludgeoning), natural attack.
  const sword = g.Attacks.profile(s, weaponItem('longsword', 'Espada larga'), { target: 'enemy-1' });
  const swordMark = sword.riders.find(r => r.id === 'hunters-mark');
  assert.ok(swordMark);
  assert.equal(swordMark.checked, true);
  assert.equal(swordMark.dice, '1d6');
  assert.equal(swordMark.type, 'slashing');

  const bow = g.Attacks.profile(s, weaponItem('longbow', 'Arco largo'), { target: 'enemy-1' });
  const bowMark = bow.riders.find(r => r.id === 'hunters-mark');
  assert.equal(bowMark.checked, true);
  assert.equal(bowMark.type, 'piercing');

  const fist = g.Attacks.profile(
    s,
    g.Attacks.options(s).find(x => x.unarmed),
    { target: 'enemy-1' },
  );
  assert.equal(fist.riders.find(r => r.id === 'hunters-mark')?.checked, true);
  assert.equal(fist.riders.find(r => r.id === 'hunters-mark')?.type, 'bludgeoning');

  const natural = g.Attacks.profile(
    s,
    {
      id: 'nat-bite',
      name: 'Mordisco',
      natural: { atk: 5, dmg: [['1d8+3', 'perforante']], slot: 'action', reach: 5 },
      weapon: { id: 'natural', ranged: false, props: [] },
    },
    { target: 'enemy-1' },
  );
  assert.equal(natural.riders.find(r => r.id === 'hunters-mark')?.checked, true);
  const natDmg = g.Attacks.rollDamage(natural, true, () => 4, natural.riders);
  assert.deepEqual([...natDmg.parts.at(-1).rolls], [4, 4]);

  // Unknown target: offered unchecked so the player can tick it.
  const unknown = g.Attacks.profile(s, weaponItem('longsword', 'Espada larga'));
  assert.equal(unknown.riders.find(r => r.id === 'hunters-mark')?.checked, false);

  // Different known target: omitted.
  const other = g.Attacks.profile(s, weaponItem('longsword', 'Espada larga'), { target: 'enemy-2' });
  assert.equal(
    other.riders.some(r => r.id === 'hunters-mark'),
    false,
  );

  // Spell attacks never get Hunter's Mark.
  assert.deepEqual([...g.Effects.attackRiders(s, { kind: 'spell', target: 'enemy-1' })], []);
});

test('Hex adds +1d6 necrotic to both weapon and spell attacks and splits necrotic damage parts', () => {
  const g = load();
  const s = sheet(g, { classId: 'warlock', known: ['hex', 'eldritch-blast'], prepared: [] });
  const hex = g.Catalog.spells.find(sp => sp.id === 'hex');
  g.Combat.cast(s, hex, 5);
  g.Effects.fromSpell(s, hex, { slot: 5, targetId: 'enemy-1', targetName: 'Trasgo 1' });

  const sword = g.Attacks.profile(s, weaponItem('longsword', 'Espada larga'), { target: 'enemy-1' });
  const hexRider = sword.riders.find(r => r.id === 'hex');
  assert.ok(hexRider);
  assert.equal(hexRider.type, 'necrotic');
  assert.equal(hexRider.checked, true);

  const dmg = g.Attacks.rollDamage(sword, false, () => 4, [hexRider]);
  const parts = g.Effects.riderDamageParts(sword, dmg, [hexRider]);
  assert.equal(parts.length, 2);
  assert.equal(parts[0].type, 'slashing');
  assert.equal(parts[1].type, 'necrotic');
  assert.equal(parts[1].amount, 4);
  assert.equal(parts[0].amount + parts[1].amount, dmg.total);

  // Spell attack rider (pre-ticked for marked target, unchecked when unknown).
  const spellHit = g.Effects.attackRiders(s, { kind: 'spell', target: 'enemy-1' });
  assert.equal(spellHit.length, 1);
  assert.equal(spellHit[0].checked, true);
  assert.equal(spellHit[0].type, 'necrotic');
  assert.equal(g.Effects.attackRiders(s, { kind: 'spell' })[0].checked, false);
  assert.equal(g.Effects.attackRiders(s, { kind: 'spell', target: 'enemy-2' }).length, 0);
});

test("Hunter's Mark and Hex scale duration by slot level (1h / 8h / 24h) and do not roll instant damage on cast", () => {
  const g = load();
  const hm = g.Catalog.spells.find(sp => sp.id === 'hunters-mark');
  const hex = g.Catalog.spells.find(sp => sp.id === 'hex');
  assert.equal(g.Effects.spellRounds(hm, 1), 600);
  assert.equal(g.Effects.spellRounds(hm, 2), 600);
  assert.equal(g.Effects.spellRounds(hm, 3), 4800);
  assert.equal(g.Effects.spellRounds(hm, 4), 4800);
  assert.equal(g.Effects.spellRounds(hm, 5), 14400);
  assert.equal(g.Effects.spellRounds(hex, 3), 4800);
  assert.equal(g.Effects.spellRounds(hex, 5), 14400);

  // 1st-level expires after a 1h short rest (600 rounds), while 3rd-level survives.
  const s1 = sheet(g);
  g.Combat.cast(s1, hm, 1);
  g.Effects.fromSpell(s1, hm, { slot: 1 });
  g.Effects.tick(s1, 600);
  assert.equal(s1.concentration, null);
  assert.equal(g.Effects.list(s1).length, 0);

  const s3 = sheet(g);
  g.Combat.cast(s3, hm, 3);
  g.Effects.fromSpell(s3, hm, { slot: 3 });
  g.Effects.tick(s3, 600);
  assert.equal(s3.concentration, 'hunters-mark');
  assert.equal(g.Effects.list(s3)[0].rounds, 4200);

  // RollUI spellInfo & targetLimit checks
  g.R = g.Rules;
  g.state = s3;
  g.TableUI = { link: () => ({ campaignId: 'c1', characterId: 'p1' }) };
  vm.runInContext(read('rolls-ui.js'), g);
  const RollUI = vm.runInContext('RollUI', g);
  assert.equal(RollUI.spellInfo(hm, 1).dice, '');
  assert.equal(RollUI.spellInfo(hex, 1).dice, '');
  assert.equal(RollUI.targetLimit(hm, 5), 1);
  assert.equal(RollUI.targetLimit(hex, 5), 1);
});

test('mark cleans up on new concentration spell, failed concentration save, 0 HP, and board expiry without 12s linger', () => {
  const { g, board, sb, events } = setupBoard({ spellName: 'hunters-mark' });
  const hm = g.spellById('hunters-mark');
  const bless = g.spellById('bless');
  g.Effects.fromSpell(g.state, hm, { slot: 1, targetId: 'enemy-1', targetName: 'Trasgo 1', tokenId: 'tok-e1' });
  const sp = hm;
  board.projectSpell(
    {
      campaign: 'c1',
      map: 'map',
      caster: 'tok-caster',
      casterBase: { x: 2.5, y: 5.5 },
      point: { x: 5.5, y: 5.5 },
      tokens: ['tok-e1'],
      allies: [],
      hits: [],
    },
    [],
    sp,
    1,
  );
  const ev = sb.spellCasts.at(-1);
  assert.equal(ev.targets[0], 'tok-e1');
  assert.equal(board.test.spellCastExpiry(ev, 1500), Infinity);

  // Dropping concentration on the caster's sheet ends the board mark immediately (not waiting 12s!).
  g.Combat.endConcentration(g.state);
  assert.equal(g.Effects.attackRiders(g.state, { kind: 'weapon', target: 'enemy-1' }).length, 0);
  const expiry = board.test.spellCastExpiry(ev, 2000);
  assert.equal(expiry, 2000);
  assert.ok(
    events.some(e => e[1] === 'spell-zone' && e[2].castId === ev.castId && e[2].life.rounds === 0),
    'ended concentration mark persists rounds:0 so reload does not resurrect it',
  );

  // Replacing with another concentration spell also persists rounds:0 for official spells.
  events.length = 0;
  sb.spellCasts = [];
  g.Combat.cast(g.state, hm, 1);
  g.Effects.fromSpell(g.state, hm, { slot: 1, targetId: 'enemy-1', targetName: 'Trasgo 1', tokenId: 'tok-e1' });
  board.projectSpell(
    {
      campaign: 'c1',
      map: 'map',
      caster: 'tok-caster',
      casterBase: { x: 2.5, y: 5.5 },
      point: { x: 5.5, y: 5.5 },
      tokens: ['tok-e1'],
      allies: [],
      hits: [],
    },
    [],
    hm,
    1,
  );
  const firstCastId = sb.spellCasts[0].castId;
  g.Combat.cast(g.state, bless, 1);
  board.projectSpell(
    {
      campaign: 'c1',
      map: 'map',
      caster: 'tok-caster',
      casterBase: { x: 2.5, y: 5.5 },
      point: { x: 2.5, y: 5.5 },
      tokens: ['tok-caster'],
      allies: [],
      hits: [],
    },
    [],
    bless,
    1,
  );
  assert.ok(sb.spellCasts.find(e => e.castId === firstCastId).endedAt != null);
  assert.ok(events.some(e => e[1] === 'spell-zone' && e[2].castId === firstCastId && e[2].life.rounds === 0));

  // Dropping to 0 HP clears concentration and marks.
  g.Combat.cast(g.state, hm, 3);
  g.Effects.fromSpell(g.state, hm, { slot: 3, targetId: 'enemy-1', targetName: 'Trasgo 1' });
  g.Combat.takeDamage(g.state, 999);
  assert.equal(g.state.hp, 0);
  assert.equal(g.state.concentration, null);
  assert.equal(g.Effects.list(g.state).length, 0);
});

test('target death removes the mark from the dead token and lets the caster move it as a bonus action without a slot', () => {
  const { g, board, sb, messages } = setupBoard({ spellName: 'hunters-mark', deadEnemy: false });
  const hm = g.spellById('hunters-mark');
  g.Combat.cast(g.state, hm, 3);
  g.Effects.fromSpell(g.state, hm, { slot: 3, targetId: 'enemy-1', targetName: 'Trasgo 1', tokenId: 'tok-e1' });
  board.projectSpell(
    {
      campaign: 'c1',
      map: 'map',
      caster: 'tok-caster',
      casterBase: { x: 2.5, y: 5.5 },
      point: { x: 5.5, y: 5.5 },
      tokens: ['tok-e1'],
      allies: [],
      hits: [],
    },
    [],
    hm,
    3,
  );
  const ev = sb.spellCasts.at(-1);

  // Enemy 1 dies -> mark disappears from dead token and enters pendingMove state.
  sb.party.combatants[0].status = 'derrotado';
  board.test.syncMarkTargets();
  assert.deepEqual([...ev.targets], []);
  assert.equal(g.Effects.canMoveMark(g.state).pendingMove, true);
  assert.equal(g.Effects.attackRiders(g.state, { kind: 'weapon', target: 'enemy-1' }).length, 0);

  // New turn: move the mark to enemy-2 on the board using only a bonus action, no slot spent, duration preserved.
  g.Combat.start(g.state);
  g.Effects.tick(g.state);
  const slotsBefore = JSON.stringify(g.state.slotsSpent);
  const roundsBefore = g.Effects.list(g.state)[0].rounds;
  board.test.moveMarkOnBoard(sb.tokens[2], ev.castId);
  assert.deepEqual([...ev.targets], ['tok-e2']);
  assert.equal(JSON.stringify(g.state.slotsSpent), slotsBefore);
  assert.equal(g.Effects.list(g.state)[0].rounds, roundsBefore);
  assert.equal(g.state.combatState.spells.length, 0, 'moving mark does not trigger bonus-action spell restriction');
  assert.ok(messages.some(m => m.action === 'mark-move' && m.token === 'tok-e2'));
  assert.equal(
    g.Attacks.profile(g.state, weaponItem('longbow', 'Arco largo'), { target: 'enemy-2' }).riders.find(
      r => r.id === 'hunters-mark',
    )?.checked,
    true,
  );
});
