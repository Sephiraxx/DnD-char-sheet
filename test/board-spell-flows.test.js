const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { load, fixture } = require('./load');
const BC = require('../board-core.js');
const Spells = require('../board-spells.js');
const read = file => fs.readFileSync(path.join(__dirname, '..', file), 'utf8');
const plain = value => JSON.parse(JSON.stringify(value));

const lastingTerrain = `grease spike-growth entangle web cloud-of-daggers moonbeam spirit-guardians
  fog-cloud darkness stinking-cloud cloudkill hunger-of-hadar silence wall-of-fire wall-of-force
  wall-of-ice wall-of-light wall-of-sand wall-of-stone wall-of-thorns wall-of-water wind-wall
  blade-barrier prismatic-wall`.split(/\s+/);
const lastingBuffs = `bless shield-of-faith haste heroism aura-of-vitality aura-of-purity aura-of-life
  holy-aura crusaders-mantle`.split(/\s+/);

function setup({ moveMonsters = false } = {}) {
  const g = load();
  const events = [],
    messages = [];
  Object.assign(g, {
    R: g.Rules,
    state: g.Rules.validate(fixture('wizard-3.json')),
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
    document: { body: { classList: { contains: () => false } }, addEventListener() {}, querySelector: () => ({}) },
    actions: {},
    cast() {},
    esc: String,
    sign: n => String(n),
    toast() {},
    commit: (label, fn) => fn(g.state),
    roll: (sides, count = 1) => Array(count).fill(sides),
    Cloud: {
      post: async (...args) => {
        events.push(args);
      },
    },
    TableUI: {
      link: () => ({ campaignId: 'campaign', characterId: 'caster' }),
      targets: () => ({
        selfId: 'caster',
        monsters: [{ id: 'enemy', name: 'Enemigo' }],
        allies: [{ characterId: 'ally', name: 'Aliado' }],
      }),
      sendTo: async (...args) => {
        messages.push(args);
      },
      shareRoll() {},
      showEnemyAC: () => false,
    },
  });
  g.window = g;
  vm.runInContext(read('board-spell-fx.js'), g);
  g.location.search = '';
  g.spellById = id => g.Rules.allSpells(g.state).find(sp => sp.id === id);
  vm.runInContext(
    read('rolls-ui.js').replace(
      '    conditionMods,',
      `
    test: { spellDamage, setupDamage(sp) { spellSession = { sp, info: spellInfo(sp, 0), slot: 0 }; } },
    conditionMods,`,
    ),
    g,
  );
  g.RollUI = vm.runInContext('RollUI', g);
  // Expose private geometry/turn entry points only inside this test VM, leaving production API unchanged.
  vm.runInContext(
    // Simulate a movement grant independent of character ownership.
    read('board.js')
      .replace(
        'const canMove = t =>',
        moveMonsters ? 'const canMove = t => t.kind === "monster" ||' : 'const canMove = t =>',
      )
      .replace(
        'window.Board = {',
        `window.Board = {
    test: { configure(h) { H = h; shown = true; }, compactPlan, compactTarget, spellBoardMeta,
      checkZoneTurn, rememberSpellZone, zoneArea, spellResolution, addSpellCast, restoreSpellZones,
      executeEffect, resolveMovingSave, checkMovingTurn, checkMovingEffects, activeMovingEffect,
      effectTap, beginEffect, validateEffectMove, validateEffectTarget, moveCarriedEffect,
      effectQueue: () => effectWrites,
      prepareCompactCast, moveMistyStep, teleportDestination, finishSteelTeleport, onMessage, traversalRound, activeTraversal,
      awayPlan, awayEnded, checkAwayEffects, checkAwayTurn, setTokenAway, requestAway, canMove, canSetAway, endAwaySpell, visibleTokens,
      awayEffects, viewerTokens, lightSources, turnChanged, moveEthereal,
      spellCastExpiry, trimSpellCasts, updateSpellClouds, tokenInSpellCloud, seen, canSeeGround,
      updateClassAuras, evaluateSpellCasts, spellPoses: () => lastSpellPoses,
      quiet() { pick = tools = panel = () => {}; toast = msg => globalThis.toast(msg); }, frames: teleportFrames },`,
      ),
    g,
  );
  const board = g.Board,
    s = board._state();
  Object.assign(s, {
    id: 'campaign',
    mapId: 'map',
    board: { map_id: 'map' },
    isDM: true,
    sel: 'caster-token',
    grid: BC.normGrid({ cols: 30, rows: 20, feet: 5 }),
    party: { characters: [], combatants: [], encounter: { active: false } },
    channel: {
      send: m => {
        messages.push(m);
      },
    },
    tokens: [
      { id: 'caster-token', character_id: 'caster', map_id: 'map', kind: 'pc', x: 2, y: 5, size: 1 },
      {
        id: 'enemy-token',
        combatant_id: 'enemy',
        map_id: 'map',
        kind: 'monster',
        x: 5,
        y: 5,
        size: 1,
        name: 'Enemigo',
      },
    ],
  });
  s.terrain = BC.cells(s.grid, '');
  const hooks = { actorId: () => 'caster', cast() {}, compactCast: true, spiritualTurn: () => 1 };
  board.test.configure(hooks);
  const selection = id => ({
    sp: g.spellById(id),
    slot: { level: g.spellById(id).level },
    selected: [],
    aim: null,
    object: false,
    excluded: new Set(),
    included: new Set(),
  });
  const tap = (sel, x, y) =>
    board.test.compactTarget(sel, { w: { x: x * g.Miniatures.boardCell, y: y * g.Miniatures.boardCell } }, 1, false);
  return { g, board, s, hooks, selection, tap, events, messages };
}

function movingFixture(id, { point = { x: 8, y: 6 }, size = 1 } = {}) {
  const ctx = setup();
  const { g, board, s } = ctx;
  const movement = movementHarness(ctx);
  g.state.concentration = id;
  s.party.combatants = [{ id: 'enemy', conditions: ['Envenenado'] }];
  const conditionWrites = [];
  g.Cloud.updateCombatant = async (id, patch) => conditionWrites.push({ id, ...plain(patch) });
  s.tokens[1].size = size;
  const sp = g.spellById(id);
  assert.ok(sp, id + ' exists in catalog');
  const shape = Spells.areaFor(sp) || { kind: 'circle', feet: 5, self: false };
  const area = Spells.makeTemplate(s.grid, shape, null, point);
  const cast = {
    id,
    name: sp.name,
    castId: id + '-cast',
    map: 'map',
    caster: s.tokens[0].id,
    point: area.origin,
    area,
    concentration: true,
    level: sp.level,
    rounds: 10,
    summonedTurn: 1,
    moveState: { held: {}, used: false, age: 0, direction: { x: 1, y: 0 } },
    zone: {
      ...g.RollUI.zoneRoll(sp, sp.level),
      rounds: 10,
      expiry: Date.now() + 60000,
      created: Date.now(),
      round: 1,
      turn: 'cast-turn',
      excluded: [],
      included: [],
    },
  };
  board.test.addSpellCast(cast);
  const execute = fields => board.test.executeEffect({ map: 'map', castId: cast.castId, ...fields });
  const request = () => ctx.events.filter(e => ['creature-save', 'area-save'].includes(e[1])).at(-1)?.[2];
  return { ...ctx, ...movement, cast, execute, request, conditionWrites };
}

test('Bigby is Large on cast, contests with +8 and advantage, pushes with the caster modifier and follows', async () => {
  const ctx = movingFixture('bigbys-hand', { point: { x: 8, y: 6 } });
  const { board, s, g, cast, execute, request, poses } = ctx;
  s.tokens[1].x = 9;
  const sel = ctx.selection(cast.id);
  sel.aim = { x: 29.5, y: 5.5 };
  assert.equal(board.test.compactPlan(sel, 1).ready, false); // full 2x2 footprint at map edge
  sel.aim = { x: 8.5, y: 6.5 };
  assert.equal(board.test.compactPlan(sel, 1).ready, true);
  const counts = [];
  g.roll = (die, count) => {
    counts.push(count);
    return count === 2 ? [3, 17] : [10];
  };
  cast.zone.castingMod = 3;
  await execute({ operation: 'push', target: 'enemy-token' });
  const req = request();
  assert.equal(req.ability, 'str');
  assert.equal(req.dc, 25);
  assert.match(req.spell, /Atletismo.*sustituto/);
  assert.deepEqual(counts, [2]);
  await board.resolveSpellSave('campaign', req, { combatant: 'enemy' }, { saved: false });
  assert.equal(s.tokens[1].x, 13); // 5 + 5*3 feet
  assert.equal(s.spellCasts[0].point.x, 12);
  assert.equal(poses.length, 1);
  await board.resolveSpellSave('campaign', req, { combatant: 'enemy' }, { saved: false });
  assert.equal(poses.length, 1); // duplicate contest answer
  s.tokens[1].size = 2;
  await execute({ operation: 'push', target: 'enemy-token' });
  assert.deepEqual(counts, [2, 1]);
  await board.resolveSpellSave('campaign', request(), { combatant: 'enemy' }, { saved: true });
  assert.equal(poses.length, 1);
});

test('Bigby grapples with a contest, drags adjacent creatures, respects walls, and releases when concentration ends', async () => {
  const { board, s, cast, execute, request, conditionWrites } = movingFixture('bigbys-hand');
  s.tokens[1].x = 9;
  await execute({ operation: 'grapple', target: 'enemy-token' });
  await board.resolveSpellSave('campaign', request(), { combatant: 'enemy' }, { saved: false });
  assert.deepEqual(conditionWrites[0].conditions, ['Envenenado', 'Agarrado']);
  await execute({ operation: 'move', point: { x: 11, y: 6 } });
  assert.equal(s.tokens[1].x, 12);
  assert.equal(Spells.distance({ x: 10, y: 5, size: 2 }, s.tokens[1], null, 5), 5);
  s.walls = [[13, 0, 13, 20, BC.WALL.window]];
  await assert.rejects(execute({ operation: 'move', point: { x: 15, y: 6 } }), /paso|paredes/);
  assert.equal(s.tokens[1].x, 12);
  s.spellCasts[0].endedAt = 1000;
  await board.test.checkMovingEffects();
  assert.deepEqual(conditionWrites.at(-1).conditions, ['Envenenado']);
  assert.equal(s.tokens[1].x, 12);
  assert.equal(board.test.activeMovingEffect(cast.id), undefined);
});

test('Telekinesis contests a Huge or smaller target, rechecks the path and range on answer, and expires at next caster turn end', async () => {
  const ctx = movingFixture('telekinesis');
  const { board, s, g, cast, execute, request, poses, conditionWrites } = ctx;
  Object.assign(s.party.encounter, { active: true, round: 1, current_id: 'caster-entry' });
  g.roll = () => [12];
  cast.zone.castingMod = 3;
  await execute({ operation: 'telekinesis', target: 'enemy-token', point: { x: 10, y: 5 } });
  assert.equal(request().dc, 15);
  await board.resolveSpellSave('campaign', request(), { combatant: 'enemy' }, { saved: false });
  assert.equal(s.tokens[1].x, 10);
  assert.deepEqual(conditionWrites.at(-1).conditions, ['Envenenado', 'Restringido']);
  await board.test.checkMovingTurn(s.tokens[0], 'end', 'same-turn');
  assert.equal(conditionWrites.length, 1);
  s.party.encounter.round = 2;
  await board.test.checkMovingTurn(s.tokens[0], 'start', 'next-turn');
  assert.equal(conditionWrites.length, 1);
  await board.test.checkMovingTurn(s.tokens[0], 'end', 'next-turn');
  assert.deepEqual(conditionWrites.at(-1).conditions, ['Envenenado']);
  await assert.rejects(execute({ operation: 'telekinesis', target: 'enemy-token', point: { x: 17, y: 5 } }), /30 pies/);
  s.tokens[1].size = 4;
  await assert.rejects(execute({ operation: 'telekinesis', target: 'enemy-token', point: { x: 11, y: 5 } }), /Enorme/);
  s.tokens[1].size = 1;
  await execute({ operation: 'telekinesis', target: 'enemy-token', point: { x: 11, y: 5 } });
  s.tokens.push({ id: 'block', map_id: 'map', kind: 'object', x: 11, y: 5, size: 1 });
  await assert.rejects(
    board.resolveSpellSave('campaign', request(), { combatant: 'enemy' }, { saved: false }),
    /libre/,
  );
  assert.equal(poses.length, 1);
});

test('Watery Sphere saves initially, ejects successes and Huge creatures, carries failures and releases blocked passengers', async () => {
  const ctx = movingFixture('watery-sphere', { point: { x: 6, y: 6 } });
  const { board, s, cast, execute, events, conditionWrites } = ctx;
  await execute({ operation: 'initial' });
  const trigger = events.find(e => e[1] === 'spell-zone-trigger')[2];
  assert.equal(trigger.ability, 'str');
  assert.equal(trigger.formula, '');
  await board.resolveSpellSave('campaign', trigger, { combatant: 'enemy' }, { saved: false });
  assert.ok(conditionWrites.at(-1).conditions.includes('Restringido'));
  await execute({ operation: 'move', point: { x: 9, y: 6 } });
  assert.equal(s.tokens[1].x, 8);
  s.tokens.push({ id: 'block', map_id: 'map', kind: 'monster', x: 10, y: 5, size: 1 });
  await execute({ operation: 'move', point: { x: 12, y: 6 } });
  assert.equal(s.tokens[1].x, 8);
  assert.deepEqual(conditionWrites.at(-1).conditions, ['Envenenado']);
  const saved = movingFixture('watery-sphere', { point: { x: 6, y: 6 } });
  await saved.board.resolveSpellSave(
    'campaign',
    { spellId: cast.id, board: { castId: cast.castId, map: 'map' } },
    { combatant: 'enemy' },
    { saved: true },
  );
  assert.equal(Spells.zoneContains(saved.s.grid, saved.cast.area, saved.s.tokens[1]), false);
  assert.equal(Math.max(Math.abs(saved.s.tokens[1].x - 5), Math.abs(saved.s.tokens[1].y - 5)), 1);
  const huge = movingFixture('watery-sphere', { point: { x: 6, y: 6 }, size: 3 });
  await huge.execute({ operation: 'initial' });
  await huge.board.test.effectQueue();
  assert.equal(
    huge.events.some(e => e[1] === 'spell-zone-trigger'),
    false,
  );
  assert.equal(Spells.zoneContains(huge.s.grid, huge.cast.area, huge.s.tokens[1]), false);
});

test('Whirlwind uses a second Strength save only on failed Dexterity saves for Large or smaller creatures, and carries restrained targets', async () => {
  const ctx = movingFixture('whirlwind', { point: { x: 6, y: 6 } });
  const { board, s, cast, execute, request, events } = ctx;
  await execute({ operation: 'initial' });
  const trigger = events.find(e => e[1] === 'spell-zone-trigger')[2];
  assert.equal(trigger.formula, '10d6');
  assert.equal(trigger.ability, 'dex');
  assert.equal(trigger.half, true);
  await board.resolveSpellSave('campaign', trigger, { combatant: 'enemy' }, { saved: true });
  assert.equal(request(), undefined);
  await board.resolveSpellSave('campaign', trigger, { combatant: 'enemy' }, { saved: false });
  assert.equal(request().board.whirlwindGrip, true);
  assert.equal(request().ability, 'str');
  assert.equal(request().damage, 0);
  await board.resolveSpellSave('campaign', request(), { combatant: 'enemy' }, { saved: false });
  await execute({ operation: 'move', point: { x: 10, y: 6 } });
  assert.equal(s.tokens[1].x, 9);
  assert.ok(s.spellCasts[0].moveState.held['enemy-token']);
  s.spellCasts[0].endedAt = 1000;
  await board.test.checkMovingEffects();
  assert.equal(s.party.combatants[0].conditions.includes('Restringido'), false);
});

test('moving zones synchronize and restore held creatures and geometry; players delegate all foreign token writes', async () => {
  const ctx = movingFixture('watery-sphere', { point: { x: 6, y: 6 } });
  const { board, s, cast, events, messages } = ctx;
  const req = { spellId: cast.id, board: { castId: cast.castId, map: 'map' } };
  await board.resolveSpellSave('campaign', req, { combatant: 'enemy' }, { saved: false });
  await ctx.execute({ operation: 'move', point: { x: 9, y: 6 } });
  const snapshot = events.filter(e => e[1] === 'spell-zone').at(-1)[2];
  assert.equal(snapshot.zone.expiry, cast.zone.expiry);
  const restored = setup();
  movementHarness(restored);
  restored.g.state.concentration = cast.id;
  restored.s.tokens[1].x = 8;
  restored.board.test.restoreSpellZones([{ payload: plain(snapshot) }, { payload: plain(cast) }]);
  assert.equal(restored.s.spellCasts.length, 1);
  assert.equal(restored.s.spellCasts[0].point.x, 9);
  assert.ok(restored.s.spellCasts[0].moveState.held['enemy-token']);
  const remote = movingFixture('watery-sphere', { point: { x: 6, y: 6 } });
  remote.board.test.spellResolution(messages.filter(m => m.action === 'effect-state').at(-1));
  assert.equal(remote.s.spellCasts[0].point.x, 9);
  s.isDM = false;
  const before = ctx.poses.length;
  await board.resolveSpellSave('campaign', req, { combatant: 'enemy' }, { saved: true });
  assert.equal(messages.at(-1).action, 'effect-save');
  assert.equal(ctx.poses.length, before);
});

test('Tsunami moves once per caster turn along its original direction, carries all creatures, saves once per round and shrinks', async () => {
  const ctx = movingFixture('tsunami', { point: { x: 5, y: 6 } });
  const { board, s, cast, execute, events } = ctx;
  s.grid = BC.normGrid({ cols: 100, rows: 30, feet: 5 });
  s.terrain = BC.cells(s.grid, '');
  Object.assign(s.party.encounter, { active: true, round: 1, current_id: 'caster-entry' });
  await execute({ operation: 'initial' });
  const initial = events.find(e => e[1] === 'spell-zone-trigger')[2];
  assert.equal(initial.formula, '6d10');
  assert.equal(initial.half, true);
  s.party.encounter.round = 2;
  await board.test.checkMovingTurn(s.tokens[0], 'start', 'turn-2');
  assert.equal(s.spellCasts[0].point.x, 15);
  assert.equal(s.tokens[1].x, 15);
  const first = events.filter(e => e[1] === 'spell-zone-trigger' && e[2].phase === 'enter');
  assert.equal(first.filter(e => e[2].targets[0].id === 'enemy').length, 1);
  assert.equal(first[0][2].formula, '5d10');
  assert.equal(first[0][2].half, false);
  await board.test.checkMovingTurn(s.tokens[0], 'start', 'turn-2');
  assert.equal(s.tokens[1].x, 15);
  await board.test.checkMovingTurn(s.tokens[0], 'end', 'turn-2');
  assert.equal(s.spellCasts[0].area.height, 250);
  s.party.encounter.round = 3;
  await board.test.checkMovingTurn(s.tokens[0], 'start', 'turn-3');
  assert.equal(s.tokens[1].x, 25);
  assert.ok(events.some(e => e[1] === 'spell-zone-trigger' && e[2].formula === '4d10'));
  for (let round = 3; round <= 7; round++) {
    s.party.encounter.round = round;
    await board.test.checkMovingTurn(s.tokens[0], 'end', 'turn-' + round);
  }
  assert.equal(s.spellCasts[0].area.height, 0);
  assert.equal(s.spellCasts[0].moveState.ended, true);
});

test('movement buttons reuse first-use economy for hand and telekinesis, and action economy for carried zones', async () => {
  for (const id of ['bigbys-hand', 'telekinesis', 'watery-sphere', 'whirlwind']) {
    const ctx = movingFixture(id, { point: { x: 8, y: 6 } });
    const { g, board, s, messages } = ctx;
    s.tokens[1].x = 10;
    const combat = g.Combat.data(g.state);
    Object.assign(combat, { active: true, onTurn: true, turn: 1, action: 'Lanzar conjuro', bonus: 'Lanzar conjuro' });
    vm.runInContext(
      read('board-player.js').replace('window.BoardPlayer = {', 'window.BoardPlayer = { testHooks: hooks,'),
      g,
    );
    board.test.configure(g.BoardPlayer.testHooks);
    g.document.getElementById = id =>
      id && {
        classList: { add() {}, remove() {} },
        toggleAttribute() {},
        contains: () => false,
        getAttribute: () => null,
        querySelector: () => null,
        showModal() {},
      };
    const tap = () => {
      board.test.beginEffect(id, id === 'telekinesis' ? 'enemy-token' : undefined);
      return board.test.effectTap({ x: id === 'telekinesis' ? 11 : id === 'bigbys-hand' ? 7 : 8, y: 5 });
    };
    if (['bigbys-hand', 'telekinesis'].includes(id)) {
      await tap();
      assert.equal(combat.action, 'Lanzar conjuro');
      assert.equal(combat.bonus, 'Lanzar conjuro');
    }
    await assert.rejects(tap(), /Ya usaste/);
    Object.assign(combat, { turn: 2, action: null, bonus: null });
    await tap();
    assert.equal(combat[id === 'bigbys-hand' ? 'bonus' : 'action'], Spells.movingEffect(id).label);
    await assert.rejects(tap(), /Ya usaste/);
    if (id === 'bigbys-hand') {
      s.isDM = false;
      Object.assign(combat, { turn: 3, bonus: null });
      const before = ctx.poses.length;
      await tap();
      assert.equal(messages.at(-1).action, 'effect-request');
      assert.equal(ctx.poses.length, before);
    }
  }
});

test('moving-spell casts create restorable zones and initial saves without duplicate sheet requests', async () => {
  for (const id of ['bigbys-hand', 'telekinesis', 'watery-sphere', 'whirlwind', 'tsunami']) {
    const ctx = setup(),
      { board, g, s, events } = ctx;
    movementHarness(ctx);
    g.state.concentration = id;
    const sel = ctx.selection(id);
    sel.aim = { x: 8, y: 6 };
    if (id === 'telekinesis') sel.selected = ['enemy-token'];
    const plan = board.test.compactPlan(sel, 1);
    assert.ok(plan.ready, id);
    const meta = board.projectSpell(plan.placement, [], sel.sp, sel.sp.level);
    await board.test.effectQueue();
    assert.equal(meta.zone, true);
    const saved = events.find(e => e[1] === 'spell-zone')[2];
    assert.ok(saved.moveState);
    assert.equal(saved.summonedTurn, 1);
    const before = events.filter(e => e[1] === 'creature-save').length;
    await g.RollUI.resolveBoardCast(sel.sp, sel.sp.level, {
      placement: plan.placement,
      boardCast: meta,
      form: new FormData(),
    });
    assert.equal(events.filter(e => e[1] === 'creature-save').length, before);
    assert.equal(s.spellCasts.length, 1);
  }
});

test('carried movement checks whole Large footprints, objects and map boundaries, while blocked tsunami passengers stop safely', async () => {
  const sphere = movingFixture('watery-sphere', { point: { x: 6, y: 6 }, size: 2 });
  const req = { spellId: sphere.cast.id, board: { map: 'map', castId: sphere.cast.castId } };
  await sphere.board.resolveSpellSave('campaign', req, { combatant: 'enemy' }, { saved: false });
  sphere.s.tokens.push({ id: 'object', map_id: 'map', kind: 'object', x: 9, y: 6, size: 1 });
  await sphere.execute({ operation: 'move', point: { x: 10, y: 6 } });
  assert.equal(sphere.s.tokens[1].x, 5);
  assert.equal(sphere.s.party.combatants[0].conditions.includes('Restringido'), false);
  await assert.rejects(sphere.execute({ operation: 'move', point: { x: 31, y: 6 } }), /alcance/);
  const wave = movingFixture('tsunami', { point: { x: 5, y: 6 } });
  wave.s.tokens.push({ id: 'object', map_id: 'map', kind: 'object', x: 9, y: 5, size: 1 });
  Object.assign(wave.s.party.encounter, { active: true, round: 2 });
  await wave.board.test.checkMovingTurn(wave.s.tokens[0], 'start', 'turn-2');
  assert.equal(wave.s.tokens[1].x, 8);
  assert.equal(wave.s.spellCasts[0].point.x, 15);
});

test('Pulse Wave carries one push/pull choice to every failed save and leaves successes still', async () => {
  for (const pulseMove of ['push', 'pull']) {
    const ctx = setup(),
      { board, s, g, selection } = ctx;
    const { poses } = movementHarness(ctx);
    s.tokens.push({ ...s.tokens[1], id: 'second-token', combatant_id: 'second', x: 6, y: 6 });
    const sel = selection('pulse-wave');
    Object.assign(sel, { pulseMove, aim: { x: 15.5, y: 5.5 } });
    const p = board.test.compactPlan(sel, 1).placement;
    assert.ok(p.tokens.includes('enemy-token') && p.tokens.includes('second-token'));
    const meta = board.projectSpell(p, ['fuerza'], sel.sp, 3);
    assert.equal(meta.pulseMove, pulseMove);
    assert.equal(ctx.messages.find(m => m.t === 'spell-fx').cast.pulseMove, pulseMove);
    for (const combatant of ['enemy', 'second']) {
      const request = { spellId: sel.sp.id, board: meta };
      const before = poses.length;
      await board.resolveSpellSave('other-view', request, { combatant }, { saved: true });
      assert.equal(poses.length, before);
      await board.resolveSpellSave('other-view', request, { combatant }, { saved: false });
      const token = s.tokens.find(t => t.combatant_id === combatant);
      assert.equal(poses.length, before + 1);
      assert.equal(Math.sign(poses.at(-1)[0].patch.x - token.x), pulseMove === 'push' ? 1 : -1);
    }
    assert.equal(g.state.classId, 'wizard');
  }
});

test('Repelling Blast detects primary and multiclass invocations and pushes every hit beam in order', async () => {
  for (const kind of ['none', 'primary', 'multiclass']) {
    const ctx = setup(),
      { board, s, g, selection, messages } = ctx;
    const { poses } = movementHarness(ctx);
    if (kind === 'primary')
      Object.assign(g.state, {
        classId: 'warlock',
        level: 11,
        classChoices: { 'Eldritch Invocations': ['repelling-blast-PHB'] },
      });
    else
      Object.assign(g.state, {
        level: 9,
        multiclass: [
          {
            classId: 'warlock',
            level: 2,
            choices: { 'Eldritch Invocations': kind === 'multiclass' ? ['repelling-blast-PHB'] : [] },
          },
        ],
      });
    const sel = selection('eldritch-blast');
    sel.selected = ['enemy-token', 'enemy-token', 'enemy-token'];
    const p = board.test.compactPlan(sel, 3).placement;
    assert.equal(p.repellingBlast, kind !== 'none');
    const meta = board.projectSpell(p, ['fuerza'], sel.sp, 0);
    assert.equal(meta.repellingBlast, kind !== 'none');
    g.BoardPlayer = { spellHit: (...args) => board.spellHit(...args) };
    let hitIndex = 0;
    g.characterD20 = () => 15;
    g.TableUI.resolveTarget = async () => ({ hit: ++hitIndex !== 2 });
    g.TableUI.damageTarget = async () => ({ name: 'Enemigo' });
    g.TableUI.damageLabel = () => 'daño';
    const form = new FormData();
    form.set('myD20', '15');
    await g.RollUI.resolveBoardCast(sel.sp, 0, { placement: p, boardCast: meta, form });
    assert.equal(hitIndex, 3);
    assert.equal(poses.length, kind === 'none' ? 0 : 2);
    assert.equal(s.tokens[1].x, kind === 'none' ? 5 : 9);
    if (kind !== 'none')
      assert.deepEqual(
        poses.map(change => change[0].patch.x),
        [7, 9],
      );
    // A player's hits are delegated; concurrently received hits still use successive positions.
    if (kind === 'multiclass') {
      s.isDM = false;
      await board.spellHit('campaign', meta, { combatant: 'enemy' }, sel.sp.id);
      await board.spellHit('campaign', meta, { combatant: 'enemy' }, sel.sp.id);
      const remote = messages.filter(m => m.action === 'pull');
      assert.equal(remote.length, 2);
      assert.equal(poses.length, 2);
      s.isDM = true;
      remote.forEach(m => board.test.onMessage(m));
      await board.spellHit('campaign', meta, { combatant: 'enemy' }, sel.sp.id);
      assert.deepEqual(
        poses.map(change => change[0].patch.x),
        [7, 9, 11, 13, 15],
      );
    }
  }
});

test('Gust of Wind and Maelstrom save only at turn start, persist their geometry, and move only failed saves', async () => {
  for (const id of ['gust-of-wind', 'maelstrom']) {
    const ctx = setup(),
      { board, g, s, selection, events } = ctx;
    const { poses } = movementHarness(ctx);
    const sel = selection(id);
    sel.aim = { x: 7, y: 5 };
    const p = board.test.compactPlan(sel, 1).placement;
    const zone = g.RollUI.zoneRoll(sel.sp, sel.sp.level);
    assert.equal(zone.ability, 'str');
    assert.equal(zone.formula, id === 'maelstrom' ? '6d6' : '');
    assert.equal(zone.half, false);
    assert.equal(zone.types, id === 'maelstrom' ? 'contundente' : '');
    const meta = board.projectSpell(p, ['contundente'], sel.sp, sel.sp.level, zone);
    const persisted = plain(events.find(e => e[1] === 'spell-zone')[2]);
    g.state.concentration = id;
    events.length = 0;
    await g.RollUI.resolveBoardCast(sel.sp, sel.sp.level, { placement: p, boardCast: meta, form: new FormData() });
    assert.equal(events.length, 0, 'no cast-time saves or damage');
    board.test.checkZoneTurn(s.tokens[1], 'end', 'turn');
    assert.equal(events.length, 0);
    board.test.checkZoneTurn(s.tokens[1], 'start', 'turn');
    board.test.checkZoneTurn(s.tokens[1], 'start', 'turn');
    assert.equal(events.length, 1);
    const request = events[0][2];
    assert.equal(request.ability, 'str');
    assert.equal(request.half, false);
    assert.deepEqual(plain(request.board.point), plain(p.area.origin));
    if (id === 'gust-of-wind') {
      assert.equal(request.board.dir, p.area.dir);
      assert.equal(request.board.length, 60);
    }
    await board.resolveSpellSave('other-view', { ...request, spellId: id }, { combatant: 'enemy' }, { saved: true });
    assert.equal(poses.length, 0);
    await board.resolveSpellSave('other-view', { ...request, spellId: id }, { combatant: 'enemy' }, { saved: false });
    assert.equal(poses.length, 1);
    assert.equal(poses[0][0].patch.x, id === 'maelstrom' ? 6 : 8);
    if (id === 'gust-of-wind') {
      s.tokens[0].y++;
      board.test.checkZoneTurn(s.tokens[1], 'start', 'moved-turn');
      const cast = ctx.messages.find(m => m.t === 'spell-fx').cast;
      assert.equal(board.test.zoneArea(cast).origin.y, p.area.origin.y + 1);
    }
    const restored = setup();
    restored.g.state.concentration = id;
    restored.board.test.restoreSpellZones([{ payload: persisted }]);
    restored.board.test.checkZoneTurn(restored.s.tokens[1], 'start', 'restored-turn');
    assert.equal(restored.events[0][1], 'spell-zone-trigger');
    assert.deepEqual(plain(restored.events[0][2].board.point), plain(p.area.origin));
    restored.g.state.concentration = null;
    restored.board.test.checkZoneTurn(restored.s.tokens[1], 'start', 'ended-turn');
    assert.equal(restored.events.length, 1, 'concentration ending removes the zone');
  }
});

test('Maelstrom and outer Gravity Fissure deal no damage on success; inner Fissure halves it', async () => {
  for (const [spellId, damage, half] of [
    ['maelstrom', 36, false],
    ['gravity-fissure', 64, false],
    ['gravity-fissure', 64, true],
  ]) {
    const { g } = setup();
    const boardResults = [];
    Object.assign(g, {
      link: () => ({ campaignId: 'campaign', characterId: 'caster' }),
      applyCommand: ({ payload }) => {
        g.state.hp -= payload.amount;
      },
      BoardPlayer: { resolveSpellSave: async (...args) => boardResults.push(args) },
    });
    const table = read('table-ui.js');
    vm.runInContext(table.slice(table.indexOf('function resolveAreaSave('), table.indexOf('function areaSave(')), g);
    const request = {
      spellId,
      spell: spellId,
      ability: spellId === 'maelstrom' ? 'str' : 'con',
      dc: 15,
      damage,
      half,
      types: spellId === 'maelstrom' ? 'contundente' : 'fuerza',
      board: { map: 'map', castId: 'cast' },
    };
    const start = g.state.hp;
    const saved = g.resolveAreaSave(request, { roll: { kept: 20, total: 20 }, silent: true });
    await saved.done;
    assert.equal(g.state.hp, start - (half ? damage / 2 : 0));
    const before = g.state.hp;
    const failed = g.resolveAreaSave(request, { roll: { kept: 2, total: 2 }, silent: true });
    await failed.done;
    assert.equal(g.state.hp, before - damage);
    assert.deepEqual(
      boardResults.map(args => args[3].saved),
      [true, false],
    );
  }
});

test('Gravity Fissure targets the line and creatures within 10 feet, separating damage and movement for each group', async () => {
  const ctx = setup(),
    { board, g, s, selection, events, messages } = ctx;
  const { poses } = movementHarness(ctx);
  s.tokens.push(
    { ...s.tokens[1], id: 'outer-token', combatant_id: 'outer', x: 7, y: 7 },
    { ...s.tokens[1], id: 'far-token', combatant_id: 'far', x: 7, y: 9 },
    { id: 'ally-token', character_id: 'ally', map_id: 'map', kind: 'pc', x: 9, y: 7, size: 1 },
  );
  const sel = selection('gravity-fissure');
  sel.aim = { x: 20, y: 5 };
  const p = board.test.compactPlan(sel, 1).placement;
  assert.ok(p.tokens.includes('enemy-token') && p.tokens.includes('outer-token') && p.tokens.includes('ally-token'));
  assert.ok(!p.tokens.includes('far-token'));
  assert.equal(p.hits.find(t => t.token === 'enemy-token').outsideLine, false);
  assert.equal(p.hits.find(t => t.token === 'outer-token').outsideLine, true);
  const own = [];
  g.TableUI.resolveAreaSave = req => {
    own.push(req);
    return { success: true, face: 20, bonus: 0, total: 20, damage: 0, done: Promise.resolve() };
  };
  g.TableUI.targets = () => ({
    selfId: 'caster',
    monsters: [
      { id: 'enemy', name: 'Dentro' },
      { id: 'outer', name: 'Fuera' },
      { id: 'far', name: 'Lejos' },
    ],
    allies: [{ characterId: 'ally', name: 'Aliado' }],
  });
  const meta = board.projectSpell(p, ['fuerza'], sel.sp, 6);
  const result = await g.RollUI.resolveBoardCast(sel.sp, 6, { placement: p, boardCast: meta, form: new FormData() });
  const saves = events.filter(e => e[1] === 'creature-save').map(e => e[2]);
  assert.equal(saves.length, 2);
  const inside = saves.find(r => !r.board.fissureOutside),
    outside = saves.find(r => r.board.fissureOutside);
  assert.equal(inside.ability, 'con');
  assert.equal(outside.ability, 'con');
  assert.equal(inside.damage, 64);
  assert.equal(outside.damage, 64);
  assert.equal(inside.half, true);
  assert.equal(outside.half, false);
  assert.equal(messages.find(m => Array.isArray(m) && m[0] === 'ally')[2].half, false);
  assert.equal(own[0].half, false, 'the nearby caster is also a creature outside the line');
  assert.ok(result.saves['outer-token'].pending);
  await board.resolveSpellSave('other-view', inside, { combatant: 'enemy' }, { saved: false });
  await board.resolveSpellSave('other-view', outside, { combatant: 'outer' }, { saved: true });
  assert.equal(poses.length, 0);
  await board.resolveSpellSave('other-view', outside, { combatant: 'outer' }, { saved: false });
  assert.equal(poses.length, 1);
  const moved = { ...s.tokens.find(t => t.combatant_id === 'outer'), ...poses[0][0].patch };
  assert.equal(Spells.lineDistance(s.grid, p.area, moved), 5);
});

function awaySetup(options) {
  const ctx = setup(options),
    { g, board, s } = ctx;
  board.test.quiet();
  g.BoardSpellFX = { phase: () => ({}) };
  s.tokens.push({
    id: 'ally-token',
    character_id: 'ally',
    map_id: 'map',
    kind: 'pc',
    name: 'Aliado',
    x: 3,
    y: 5,
    size: 1,
  });
  const changes = [],
    claims = new Set();
  g.Miniatures.loadTerrainArt = async () => {};
  g.Cloud.updateToken = async (id, patch) => {
    changes.push({ id, patch: plain(patch) });
    return [{ ...s.tokens.find(t => t.id === id), ...plain(patch) }];
  };
  g.Cloud.broadcastBoardSpell = async (id, m) => ctx.messages.push(m);
  const post = g.Cloud.post;
  g.Cloud.post = async (...args) => {
    if (args[1] === 'spell-away-turn') {
      if (claims.has(args[2].key)) throw Object.assign(Error('duplicate key'), { code: '23505' });
      claims.add(args[2].key);
    }
    return post(...args);
  };
  vm.runInContext(read('board-player.js'), g);
  const life = (id, extra = {}) => ({
    id,
    name: id,
    caster: 'caster-token',
    castId: 'away-' + id,
    created: Date.now(),
    expiry: Date.now() + 60000,
    rounds: 10,
    round: 1,
    ...extra,
  });
  return { ...ctx, changes, life };
}

test('removed group spells pick nearby allies, retain identity and departure, and never return automatically', async () => {
  for (const id of ['teleport', 'plane-shift', 'word-of-recall', 'transport-via-plants']) {
    const { board, s, selection, tap, changes, life } = awaySetup();
    const sel = selection(id);
    assert.equal(board.test.compactPlan(sel, 1).ready, true);
    assert.equal(tap(sel, 5.5, 5.5), false, 'hostiles are not willing allies');
    assert.equal(tap(sel, 3.5, 5.5), true);
    const plan = board.test.compactPlan(sel, 1);
    assert.deepEqual(plain(plan.placement.tokens), ['caster-token', 'ally-token']);
    assert.deepEqual(plain(plan.placement.cell), { x: 2, y: 5 });
    assert.equal(plan.placement.actorId, 'caster');
    s.tokens[2].x = id === 'teleport' ? 5 : 4;
    assert.equal(board.test.compactPlan(sel, 1).ready, false);
    s.tokens[2].x = 3;
    const originalId = s.tokens[0].id;
    await board.test.setTokenAway(s.tokens[0], life(id, { expiry: 1, rounds: 0 }));
    assert.equal(s.tokens[0].id, originalId);
    assert.deepEqual(plain(s.tokens[0].away.departure), { x: 2, y: 5 });
    assert.equal(s.tokens[0].hidden, undefined);
    assert.equal(
      board.test.visibleTokens().some(t => t.id === originalId),
      false,
    );
    assert.equal(
      board.test.visibleTokens(true).some(t => t.id === originalId),
      true,
      'DM has a faint ghost',
    );
    await board.test.checkAwayEffects();
    assert.equal(changes.length, 1);
    await board.test.setTokenAway(s.tokens[0], life(id), true);
    assert.equal(s.tokens[0].away, null);
    assert.equal(s.tokens.length, 3);
  }
});

test('Banishment upcasts and Temporal Shunt clusters targets; their normal saves hide only on failure', async () => {
  for (const [id, level, ability] of [
    ['banishment', 5, 'cha'],
    ['temporal-shunt', 6, 'wis'],
  ]) {
    const { g, board, s, selection, tap, events, life, changes } = awaySetup();
    const sel = selection(id);
    sel.slot.level = level;
    assert.equal(tap(sel, 5.5, 5.5), true);
    assert.equal(tap(sel, 3.5, 5.5), true);
    let plan = board.test.compactPlan(sel, 2);
    assert.equal(plan.ready, true);
    if (id === 'temporal-shunt') {
      s.tokens[1].x = 15;
      assert.equal(board.test.compactPlan(sel, 2).ready, false);
      s.tokens[1].x = 5;
    }
    g.state.concentration = id;
    const meta = { map: 'map', castId: 'cast', awayLife: life(id, { concentration: id === 'banishment' }) };
    await g.RollUI.resolveBoardCast(sel.sp, level, {
      placement: plan.placement,
      boardCast: meta,
      form: new FormData(),
    });
    const request = events.find(e => e[1] === 'creature-save')[2];
    assert.equal(request.ability, ability);
    await board.resolveSpellSave('campaign', request, { combatant: 'enemy' }, { saved: true });
    assert.equal(changes.length, 0);
    await board.resolveSpellSave('campaign', request, { combatant: 'enemy' }, { saved: false });
    assert.equal(s.tokens.find(t => t.id === 'enemy-token').away.id, id);
  }
});

test('Plane Shift unwilling mode makes an attack, then a Charisma save, then removes on failure', async () => {
  const { g, board, s, selection, tap, events, changes, life } = awaySetup();
  s.tokens[1].x = 3;
  const sel = selection('plane-shift');
  sel.awayMode = 'unwilling';
  assert.equal(tap(sel, 3.5, 5.5), true);
  const plan = board.test.compactPlan(sel, 1);
  assert.deepEqual(plain(plan.placement.tokens), ['enemy-token']);
  const meta = { map: 'map', castId: 'plane', awayMode: 'unwilling', awayLife: life('plane-shift') };
  g.TableUI.resolveTarget = async () => ({ hit: false });
  g.characterD20 = () => 15;
  const form = new FormData();
  form.set('myD20', '15');
  await g.RollUI.resolveBoardCast(sel.sp, 7, { placement: plan.placement, boardCast: meta, form });
  assert.equal(events.length, 0);
  g.TableUI.resolveTarget = async () => ({ hit: true });
  await g.RollUI.resolveBoardCast(sel.sp, 7, { placement: plan.placement, boardCast: meta, form });
  const request = events.find(e => e[1] === 'creature-save')[2];
  assert.equal(request.ability, 'cha');
  assert.equal(request.board.planeHit, true);
  assert.equal(changes.length, 0, 'hit alone does not transport');
  await board.resolveSpellSave('campaign', request, { combatant: 'enemy' }, { saved: true });
  assert.equal(changes.length, 0);
  await board.resolveSpellSave('campaign', request, { combatant: 'enemy' }, { saved: false });
  assert.equal(changes[0].patch.away.permanent, true);
});

test('Maze has no save, returns when concentration ends, and manual return ends its board lifetime', async () => {
  const { g, board, s, selection, tap, events, life } = awaySetup();
  const sel = selection('maze');
  tap(sel, 5.5, 5.5);
  const plan = board.test.compactPlan(sel, 1);
  await g.RollUI.resolveBoardCast(sel.sp, 8, { placement: plan.placement, form: new FormData() });
  assert.equal(events.length, 0);
  g.state.concentration = 'maze';
  const spell = life('maze', { concentration: true });
  board.test.awayEffects.set(spell.castId, spell);
  await board.test.setTokenAway(s.tokens[1], spell);
  s.tokens[2].x = 5;
  g.state.concentration = null;
  await board.test.checkAwayEffects();
  const target = s.tokens.find(t => t.id === 'enemy-token');
  assert.equal(target.away, null);
  assert.notDeepEqual({ x: target.x, y: target.y }, { x: 5, y: 5 });
  assert.equal(BC.overlaps(target, s.tokens[2]), false);
  g.state.concentration = 'maze';
  await board.test.setTokenAway(target, spell);
  await board.test.endAwaySpell(s.tokens.find(t => t.id === target.id).away);
  assert.equal(s.tokens.find(t => t.id === target.id).away, null);
  assert.equal(g.state.concentration, null);
});

test('Blink rolls visibly once per turn, hides on 11+, returns at turn start and expires without concentration', async () => {
  const { g, board, s, life, events } = awaySetup();
  const spell = life('blink');
  board.test.awayEffects.set(spell.castId, spell);
  vm.runInContext('Math.random = () => 0.5', g);
  await board.test.checkAwayTurn(s.tokens[0], 'end', '1:caster');
  await board.test.checkAwayTurn(s.tokens[0], 'end', '1:caster');
  assert.equal(events.filter(e => e[1] === 'roll').length, 1);
  assert.equal(events.find(e => e[1] === 'roll')[2].total, 11);
  assert.equal(s.tokens[0].away.id, 'blink');
  await board.test.checkAwayTurn(s.tokens[0], 'start', '2:other');
  assert.equal(s.tokens[0].away, null);
  vm.runInContext('Math.random = () => 0.45', g);
  await board.test.checkAwayTurn(s.tokens[0], 'end', '2:caster');
  assert.equal(s.tokens[0].away, null, '10 does not vanish');
  await board.test.setTokenAway(s.tokens[0], spell);
  s.tokens[0].away.expiry = 1;
  await board.test.checkAwayEffects();
  assert.equal(s.tokens[0].away, null);
});

test('Temporal Shunt returns only at the caster next turn, including restored token state', async () => {
  const { board, s, life } = awaySetup();
  s.party.encounter = { active: true, round: 1, current_id: 'enemy' };
  const spell = life('temporal-shunt', { turn: '1:enemy:' });
  await board.test.setTokenAway(s.tokens[1], spell);
  board.test.awayEffects.clear();
  await board.test.checkAwayTurn(s.tokens[2], 'start', '1:ally:');
  assert.ok(s.tokens[1].away);
  await board.test.checkAwayTurn(s.tokens[0], 'start', '1:caster:');
  assert.equal(s.tokens[1].away, null);
});

test('Blink also returns when its caster is the only combatant, and a full board never deletes a returning token', async () => {
  const { g, board, s, life, events } = awaySetup();
  const spell = life('blink', { turn: '1:caster:' });
  board.test.awayEffects.set(spell.castId, spell);
  s.party.encounter = { active: true, round: 2, current_id: 'caster' };
  vm.runInContext('Math.random = () => 0.5', g);
  await board.test.checkAwayTurn(s.tokens[0], 'end', '1:caster:');
  assert.equal(s.tokens[0].away.leftTurn, '1:caster:');
  await board.test.checkAwayTurn(s.tokens[0], 'start', '2:caster:');
  assert.equal(s.tokens[0].away, null);
  await board.test.setTokenAway(s.tokens[0], spell);
  s.terrain = 'r'.repeat(s.grid.cols * s.grid.rows);
  await board.test.endAwaySpell(s.tokens[0].away);
  assert.ok(s.tokens[0].away);
  const restored = awaySetup();
  restored.s.tokens = plain(s.tokens);
  restored.board.test.restoreSpellZones(
    events
      .filter(e => e[1] === 'spell-zone')
      .reverse()
      .map(e => ({ payload: plain(e[2]) })),
  );
  await restored.board.test.checkAwayEffects();
  assert.equal(restored.s.tokens[0].away, null, 'the persisted end retries once space is free');
});

test('Etherealness upcasts include the caster, keeps player tokens invisible, and returns at the current square', async () => {
  const { board, s, selection, tap, life, messages } = awaySetup();
  const sel = selection('etherealness');
  assert.equal(tap(sel, 3.5, 5.5), true);
  assert.deepEqual(plain(sel.selected), [], 'level 7 only takes the caster');
  sel.slot.level = 8;
  tap(sel, 3.5, 5.5);
  assert.equal(board.test.compactPlan(sel, 2).placement.tokens.length, 2);
  const spell = life('etherealness');
  await board.test.setTokenAway(s.tokens[0], spell);
  s.isDM = false;
  s.me = { id: 'owner' };
  s.party.characters = [{ id: 'caster', owner_id: 'owner' }];
  board.test.frames.clear();
  assert.equal(
    board.test.visibleTokens(true).some(t => t.id === 'caster-token'),
    false,
  );
  s.terrain = [...s.terrain];
  s.terrain[10 * s.grid.cols + 10] = 'r';
  await board.test.moveEthereal(s.tokens[0], { x: 10.5, y: 10.5 });
  assert.equal(s.tokens[0].x, 10, 'the owner can move through solid terrain');
  s.terrain[10 * s.grid.cols + 10] = '.';
  await board.test.setTokenAway(s.tokens[0], spell, true);
  assert.equal(s.tokens[0].away, null);
  assert.deepEqual({ x: s.tokens[0].x, y: s.tokens[0].y }, { x: 10, y: 10 });
  assert.ok(messages.some(m => m.action === 'away' && m.returning));
});

test('away requests delegate foreign tokens; board messages synchronize absence and return without deletion', async () => {
  const { board, s, g, life, messages, changes } = awaySetup();
  s.isDM = false;
  s.me = { id: 'owner' };
  s.party.characters = [{ id: 'caster', owner_id: 'owner' }];
  const meta = { map: 'map', castId: 'banish', awayLife: life('banishment') };
  await board.resolveSpellSave(
    'campaign',
    { spellId: 'banishment', board: meta },
    { combatant: 'enemy' },
    { saved: false },
  );
  assert.equal(changes.length, 0);
  const request = messages.find(m => m.action === 'away-request');
  s.isDM = true;
  board.test.onMessage(request);
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(changes.length, 1);
  const update = messages.find(m => m.action === 'away');
  s.tokens[1].away = null;
  s.isDM = false;
  board.test.onMessage(update);
  assert.equal(s.tokens[1].away.id, 'banishment');
  assert.equal(changes.length, 1, 'receivers do not write token changes');
  board.test.spellResolution({ ...update, returning: true, patch: { away: null, x: 7, y: 5 } });
  assert.equal(s.tokens[1].away, null);
  assert.equal(s.tokens[1].x, 7);
  assert.equal(s.tokens.length, 3);
  assert.equal(typeof g.Cloud.removeToken, 'undefined');
});

test('monster movement grants delegate away departures and returns to the DM without writing or hiding locally', async () => {
  for (const entry of ['requestAway', 'setTokenAway']) {
    for (const returning of [false, true]) {
      for (const character of [null, 'ally']) {
        const { board, s, life, messages, changes } = awaySetup({ moveMonsters: true });
        s.isDM = false;
        s.me = { id: 'owner' };
        s.party.characters = [
          { id: 'caster', owner_id: 'owner' },
          { id: 'ally', owner_id: 'other' },
        ];
        const token = s.tokens[1],
          spell = life('banishment');
        token.character_id = character;
        token.away = returning ? { ...spell, departure: { x: token.x, y: token.y } } : null;
        const before = plain(token);
        assert.equal(board.test.canMove(token), true);
        await board.test[entry](token, spell, returning);
        assert.equal(changes.length, 0);
        assert.deepEqual(plain(s.tokens[1]), before);
        assert.equal(board.test.frames.size, 0);
        assert.deepEqual(plain(messages), [
          {
            t: 'spell-resolution',
            action: 'away-request',
            map: 'map',
            token: token.id,
            life: spell,
            returning,
          },
        ]);
        // Other players with the same movement grant must not process or relay the request.
        board.test.onMessage(messages[0]);
        await new Promise(resolve => setImmediate(resolve));
        assert.equal(changes.length, 0);
        assert.equal(messages.length, 1);
        s.isDM = true;
        board.test.onMessage(messages[0]);
        await new Promise(resolve => setImmediate(resolve));
        assert.equal(changes.length, 1);
        assert.equal(s.tokens[1].away != null, !returning);
        assert.equal(messages.filter(m => m.action === 'away').length, 1);
      }
    }
  }
});

test('DMs and character owners write away directly and broadcast confirmed departures and returns', async () => {
  for (const view of ['dm', 'dm-preview', 'owner']) {
    for (const entry of ['requestAway', 'setTokenAway']) {
      const { board, s, life, messages, changes } = awaySetup();
      s.isDM = view !== 'owner';
      s.asPlayer = view === 'dm-preview';
      s.me = { id: 'owner' };
      s.party.characters = [{ id: 'caster', owner_id: 'owner' }];
      const index = view === 'owner' ? 0 : 1,
        spell = life('banishment');
      // Ownership applies to the character ID regardless of token kind.
      s.tokens[index].kind = 'monster';
      await board.test[entry](s.tokens[index], spell);
      assert.equal(s.tokens[index].away.id, spell.id);
      await board.test[entry](s.tokens[index], spell, true);
      assert.equal(s.tokens[index].away, null);
      assert.equal(changes.length, 2);
      assert.deepEqual(
        messages.map(m => [m.action, m.returning]),
        [
          ['away', false],
          ['away', true],
        ],
      );
    }
  }
});

test('unchanged away rows delegate to the DM without broadcasting an unpersisted departure or return', async () => {
  for (const entry of ['requestAway', 'setTokenAway']) {
    for (const returning of [false, true]) {
      const { g, board, s, life, messages } = awaySetup();
      s.isDM = false;
      s.me = { id: 'owner' };
      s.party.characters = [{ id: 'caster', owner_id: 'owner' }];
      const token = s.tokens[0],
        spell = life('banishment');
      token.away = returning ? { ...spell, departure: { x: token.x, y: token.y } } : null;
      const before = plain(token);
      const writes = [];
      g.Cloud.updateToken = async (id, patch) => {
        writes.push({ id, patch: plain(patch) });
        return [{ ...before, ...plain(patch), away: before.away, updated_at: 'from-database' }];
      };
      await board.test[entry](token, spell, returning);
      assert.equal(writes.length, 1);
      assert.equal(writes[0].patch.away != null, !returning);
      assert.deepEqual(plain(s.tokens[0].away), before.away);
      assert.equal(s.tokens[0].updated_at, 'from-database', 'local state retains the authoritative returned row');
      assert.equal(board.test.frames.size, 0, 'no departure or return animation for an unchanged away value');
      assert.deepEqual(plain(messages), [
        {
          t: 'spell-resolution',
          action: 'away-request',
          map: 'map',
          token: token.id,
          life: spell,
          returning,
        },
      ]);
      // A failed write must release the busy flag so that a later confirmed update can succeed.
      s.isDM = true;
      g.Cloud.updateToken = async (id, patch) => [{ ...s.tokens.find(t => t.id === id), ...plain(patch) }];
      await board.test.setTokenAway(s.tokens[0], spell, returning);
      assert.equal(s.tokens[0].away != null, !returning);
      assert.equal(messages.filter(m => m.action === 'away').length, 1);
    }
  }
});

test('away casts survive app placement revalidation and restore duration without replaying departures', async () => {
  for (const id of [
    'teleport',
    'plane-shift',
    'word-of-recall',
    'transport-via-plants',
    'banishment',
    'maze',
    'temporal-shunt',
    'blink',
    'etherealness',
  ]) {
    const { g, board, s, selection, tap, events, changes } = awaySetup();
    const sel = selection(id);
    if (['banishment', 'maze', 'temporal-shunt'].includes(id)) tap(sel, 5.5, 5.5);
    else if (Spells.awayRule(id).group && id !== 'etherealness') tap(sel, 3.5, 5.5);
    const p = board.test.compactPlan(sel, 8).placement;
    const revalidated = board.spellPlacement(sel.sp, p.cell, sel.slot.level, p.aim, p.tokenId);
    assert.equal(revalidated.error, undefined, id);
    assert.equal(revalidated.actorId, p.actorId);
    const prepared = board.prepareCompactCast(revalidated, sel.sp, sel.slot.level, sel);
    if (sel.sp.concentration) g.state.concentration = id;
    const meta = board.projectSpell(prepared, ['magic'], sel.sp, sel.slot.level);
    await new Promise(resolve => setImmediate(resolve));
    assert.equal(meta.awayLife.id, id);
    const rule = Spells.awayRule(id);
    assert.equal(changes.length, rule.save || rule.blink ? 0 : prepared.tokens.length, id);
    if (rule.permanent) continue;
    const persisted = events.filter(e => e[1] === 'spell-zone');
    assert.equal(persisted.length, 1, id);
    const other = awaySetup();
    other.g.state.concentration = id;
    other.board.test.restoreSpellZones(persisted.map(e => ({ payload: plain(e[2]) })));
    assert.equal(other.board.test.awayEffects.get(meta.castId).id, id);
    assert.equal(other.changes.length, 0, 'reload does not replay a spell');
    if (rule.blink) {
      await board.test.endAwaySpell(meta.awayLife);
      const latest = events
        .filter(e => e[1] === 'spell-zone')
        .reverse()
        .map(e => ({ payload: plain(e[2]) }));
      other.board.test.awayEffects.clear();
      other.board.test.restoreSpellZones(latest);
      assert.equal(other.board.test.awayEffects.size, 0, 'dismissal is durable');
    }
    assert.equal(s.tokens.length, 3);
  }
});

test('away duration uses combat rounds and concentration replacement and does not need an art event', async () => {
  const { board, s, life, g } = awaySetup();
  g.state.concentration = 'banishment';
  s.party.encounter = { active: true, round: 1, current_id: 'enemy' };
  const spell = life('banishment', { concentration: true, rounds: 10, round: 1, turn: '1:enemy:' });
  board.test.addSpellCast({ ...spell, point: { x: 5.5, y: 5.5 }, awayLife: spell });
  await board.test.setTokenAway(s.tokens[1], spell);
  s.party.encounter.round = 10;
  await board.test.checkAwayEffects();
  assert.ok(s.tokens[1].away);
  s.party.encounter.round = 11;
  await board.test.checkAwayEffects();
  assert.equal(s.tokens[1].away, null);
  spell.round = 11;
  await board.test.setTokenAway(s.tokens[1], spell);
  board.test.addSpellCast({
    id: 'hold',
    castId: 'new-concentration',
    caster: spell.caster,
    point: { x: 5.5, y: 5.5 },
    rounds: 10,
    concentration: true,
  });
  s.spellCasts = [];
  await board.test.checkAwayEffects();
  assert.equal(s.tokens[1].away, null, 'concentration replacement outlives the art');
});

test('Lightning Lure picks another creature within 15 ft and posts its normal Strength save', async () => {
  const { g, board, s, selection, tap, events } = setup();
  const sel = selection('lightning-lure');
  assert.equal(tap(sel, 2.5, 5.5), false);
  assert.equal(tap(sel, 5.5, 5.5), true);
  const plan = board.test.compactPlan(sel, 1);
  assert.equal(plan.ready, true);
  assert.deepEqual(plain(plan.placement.tokens), ['enemy-token']);
  s.tokens[1].x = 6;
  assert.equal(board.test.compactPlan(sel, 1).ready, false);
  s.tokens[1].x = 5;
  const boardCast = board.test.spellBoardMeta(
    { castId: 'lure', point: plan.placement.point },
    plan.placement.casterBase,
  );
  const form = new FormData();
  form.set('myDamage', '8');
  await g.RollUI.resolveBoardCast(sel.sp, 0, { placement: plan.placement, boardCast, form });
  const request = events.find(e => e[1] === 'creature-save')[2];
  assert.equal(request.ability, 'str');
  assert.equal(request.damage, 8);
  assert.deepEqual(plain(request.targets), [{ id: 'enemy', name: 'Enemigo' }]);
  assert.equal(request.board.origin.x, 2.5);
});

test('Grasping Vine places first, optionally selects within 30 ft of the vine, and lashes again', async () => {
  const { g, board, s, selection, tap, events } = setup();
  const sel = selection('grasping-vine');
  assert.equal(board.test.compactPlan(sel, 1).ready, false);
  assert.equal(tap(sel, 5.5, 5.5), false); // occupied
  assert.equal(tap(sel, 7.5, 5.5), true);
  let p = board.test.compactPlan(sel, 1);
  assert.equal(p.ready, true);
  assert.deepEqual(plain(p.placement.hits), []); // optional
  const empty = await g.RollUI.resolveBoardCast(sel.sp, 4, { placement: p.placement, form: new FormData() });
  assert.match(empty.rows[0], /Enredadera invocada/);
  assert.equal(events.length, 0);
  s.tokens[1].x = 13; // 30 ft from vine, outside caster's 30 ft
  assert.equal(tap(sel, 13.5, 5.5), true);
  p = board.test.compactPlan(sel, 1);
  assert.equal(p.ready, true);
  assert.equal(p.placement.hits[0].combatant, 'enemy');
  assert.deepEqual(plain(p.placement.point), { x: 7.5, y: 5.5 });
  assert.equal(tap(sel, 13.5, 5.5), true); // deselect
  assert.deepEqual(plain(board.test.compactPlan(sel, 1).placement.hits), []);
  s.tokens[1].x = 14;
  assert.equal(tap(sel, 14.5, 5.5), false);
  s.tokens[1].x = 13;
  g.state.concentration = 'grasping-vine';
  s.spellCasts.push({
    id: 'grasping-vine',
    castId: 'vine',
    caster: 'caster-token',
    point: p.placement.point,
    slot: 4,
    until: 10000,
    summonedTurn: 1,
  });
  const uses = [];
  let strike = board.lashGraspingVine('enemy-token', 'vine', hit => uses.push(hit.first));
  assert.equal(strike.first, true);
  s.tokens[0].x = 1; // caster moves; vine does not
  strike = board.lashGraspingVine('enemy-token', 'vine', hit => uses.push(hit.first));
  assert.deepEqual(uses, [true, false]);
  assert.deepEqual(plain(strike.boardCast.point), { x: 7.5, y: 5.5 });
  assert.equal(strike.boardCast.origin.x, 1.5);
  await g.RollUI.resolveBoardCast(sel.sp, 4, {
    placement: { hits: strike.hits },
    boardCast: strike.boardCast,
    form: new FormData(),
  });
  const request = events.find(e => e[1] === 'creature-save')[2];
  assert.equal(request.ability, 'dex');
  assert.equal(request.damage, 0);
  assert.equal(request.board.point.x, 7.5);
  g.state.concentration = null;
  assert.throws(() => board.lashGraspingVine('enemy-token', 'vine'), /activa/);
});

test('Thunderous Smite arms without saving against the caster, consumes once, and uses current caster origin', async () => {
  const { g, board, s, events } = setup();
  const sp = g.spellById('thunderous-smite');
  await g.RollUI.resolveBoardCast(sp, 1, { placement: { hits: [{ character: 'caster' }] }, form: new FormData() });
  assert.equal(events.length, 0);
  g.state.concentration = 'thunderous-smite';
  s.spellCasts.push({ id: sp.id, castId: 'smite', caster: 'caster-token', point: { x: 2.5, y: 5.5 }, until: 10000 });
  vm.runInContext(read('board-player.js'), g);
  await g.BoardPlayer.weaponHit('enemy', { melee: false });
  assert.equal(events.length, 0);
  assert.equal(g.state.concentration, sp.id);
  await g.BoardPlayer.weaponHit('enemy', { melee: true }); // thrown beyond melee reach
  assert.equal(events.length, 0);
  assert.equal(g.state.concentration, sp.id);
  s.tokens[0].x = 4;
  await g.BoardPlayer.weaponHit('enemy', { melee: true });
  const request = events.find(e => e[1] === 'creature-save')[2];
  assert.equal(request.ability, 'str');
  assert.equal(request.dc, g.RollUI.spellStats(sp).dc);
  assert.equal(request.damage, 0); // extra weapon damage is separate
  assert.deepEqual(plain(request.board.origin), { x: 4.5, y: 5.5 });
  assert.equal(g.state.concentration, null);
  await g.BoardPlayer.weaponHit('enemy', { melee: true });
  assert.equal(events.length, 1);
  assert.equal(board.smiteStrike('enemy'), null);
});

test('the weapon attack UI reports confirmed hits and melee reach, leaving misses alone', async () => {
  const { g } = setup();
  const calls = [];
  g.BoardPlayer = { weaponHit: async (...args) => calls.push(args) };
  let hit = true;
  g.TableUI.resolveTarget = async () => ({ hit, name: 'Enemigo' });
  g.RollFX = { show: async () => {} };
  g.characterD20 = () => 15;
  g.FormData = class extends FormData {
    constructor() {
      super();
      this.set('target', 'enemy');
    }
  };
  g.document.querySelector = () => null;
  g.document.querySelectorAll = () => [];
  g.document.getElementById = () => null;
  vm.runInContext(
    read('attack-ui.js').replace(
      'return { choices, install };',
      `return { choices, install, attack,
    reset() { session = { itemId: state.inventory[0].id, mode: 'action', attacks: 0, log: [] }; } };`,
    ),
    g,
  );
  const ui = vm.runInContext('AttackUI', g);
  ui.reset();
  ui.attack();
  await new Promise(resolve => setImmediate(resolve));
  assert.deepEqual(plain(calls), [['enemy', { melee: true, reach: 5 }]]);
  hit = false;
  ui.attack();
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(calls.length, 1);
});

test('Vine board lashes include the cast lash and spend only one bonus action on later turns', () => {
  const { g, board, s } = setup();
  g.state.concentration = 'grasping-vine';
  const combat = g.Combat.data(g.state);
  Object.assign(combat, { active: true, onTurn: true, turn: 3, bonus: 'Enredadera' });
  vm.runInContext(
    read('board-player.js').replace('window.BoardPlayer = {', 'window.BoardPlayer = { testHooks: hooks,'),
    g,
  );
  board.test.configure(g.BoardPlayer.testHooks);
  s.spellCasts.push({
    id: 'grasping-vine',
    castId: 'vine',
    caster: 'caster-token',
    point: { x: 7.5, y: 5.5 },
    slot: 4,
    until: 10000,
    summonedTurn: 3,
  });
  const prepare = g.BoardPlayer.testHooks.prepareVineLash;
  assert.equal(board.lashGraspingVine('enemy-token', 'vine', prepare).first, true);
  assert.throws(() => board.lashGraspingVine('enemy-token', 'vine', prepare), /Ya usaste/);
  Object.assign(combat, { turn: 4, bonus: null });
  assert.equal(board.lashGraspingVine('enemy-token', 'vine', prepare).first, false);
  assert.equal(combat.bonus, 'Enredadera');
  assert.throws(() => board.lashGraspingVine('enemy-token', 'vine', prepare), /Ya usaste/);
});

test('Dust Devil requires a free square, waits for turn end, and posts its save from the zone centre once', async () => {
  const { g, board, s, selection, tap, events } = setup();
  const sel = selection('dust-devil');
  assert.equal(board.test.compactPlan(sel, 1).ready, false);
  assert.equal(tap(sel, 5.5, 5.5), false);
  assert.equal(tap(sel, 6.5, 5.5), true);
  const p = board.test.compactPlan(sel, 1).placement;
  assert.deepEqual(plain(p.tokens), []);
  assert.deepEqual(plain(p.area.origin), { x: 6.5, y: 5.5 });
  const zone = g.RollUI.zoneRoll(sel.sp, 2);
  assert.equal(zone.formula, '1d8');
  assert.equal(zone.ability, 'str');
  assert.equal(zone.half, true);
  assert.equal(zone.types, 'contundente');
  const cast = {
    id: sel.sp.id,
    name: sel.sp.name,
    castId: 'dust',
    caster: p.caster,
    point: p.point,
    area: p.area,
    concentration: true,
    zone: { ...zone, rounds: 10, expiry: Date.now() + 60000, excluded: [], included: [] },
  };
  board.test.rememberSpellZone(cast);
  g.state.concentration = 'dust-devil';
  const result = await g.RollUI.resolveBoardCast(sel.sp, 2, {
    placement: p,
    boardCast: { zone: true },
    form: new FormData(),
  });
  assert.match(result.rows[0], /Zona activa/);
  assert.equal(events.length, 0);
  board.test.checkZoneTurn(s.tokens[1], 'start', 'turn');
  assert.equal(events.length, 0);
  board.test.checkZoneTurn(s.tokens[1], 'end', 'turn');
  board.test.checkZoneTurn(s.tokens[1], 'end', 'turn');
  assert.equal(events.length, 1);
  const request = events[0][2];
  assert.equal(events[0][1], 'spell-zone-trigger');
  assert.deepEqual(plain(request.board.point), { x: 6.5, y: 5.5 });
  assert.equal(request.ability, 'str');
  assert.equal(request.half, true);
  assert.equal(request.formula, '1d8');
});

test('failed movement saves reach forcedDestination; successes leave the token where it is', async () => {
  for (const [id, point, expectedX] of [
    ['lightning-lure', { x: 5.5, y: 5.5 }, 3],
    ['grasping-vine', { x: 10.5, y: 5.5 }, 9],
    ['thunderous-smite', { x: 2.5, y: 5.5 }, 7],
    ['dust-devil', { x: 6.5, y: 5.5 }, 3],
  ]) {
    const { g, board, s } = setup();
    const poses = [];
    g.Cloud.board = async () => ({ board: s.board, maps: [{ id: 'map', grid: s.grid }], tokens: s.tokens });
    g.Cloud.poseTokens = async (...args) => {
      poses.push(args);
    };
    const request = { spellId: id, board: { map: 'map', castId: id, origin: { x: 2.5, y: 5.5 }, point } };
    await board.resolveSpellSave('other-view', request, { combatant: 'enemy' }, { saved: true });
    assert.equal(poses.length, 0, id);
    await board.resolveSpellSave('other-view', request, { combatant: 'enemy' }, { saved: false });
    assert.equal(poses.length, 1, id);
    assert.equal(poses[0][2][0].patch.x, expectedX, id);
  }
});

test('resolved Smite saves add prone to characters and combatants only on failure, preserving existing conditions', async () => {
  const { g } = setup();
  const request = { spellId: 'thunderous-smite', spell: 'Castigo atronador', ability: 'str', dc: 15, damage: 0 };
  Object.assign(g, {
    link: () => null,
    applyCommand() {},
    tracker: () => ({ entries: [{ id: 'enemy', hp: 20, max: 20, saves: { str: 0 }, conditions: ['Envenenado'] }] }),
    send: async () => {},
  });
  const table = read('table-ui.js');
  vm.runInContext(table.slice(table.indexOf('function resolveAreaSave('), table.indexOf('function areaSave(')), g);
  g.state.conditions = ['Envenenado'];
  let out = g.resolveAreaSave(request, { roll: { kept: 20, total: 20 }, silent: true });
  assert.equal(out.success, true);
  assert.deepEqual(plain(g.state.conditions), ['Envenenado']);
  out = g.resolveAreaSave(request, { roll: { kept: 2, total: 2 }, silent: true });
  assert.equal(out.success, false);
  assert.deepEqual(plain(g.state.conditions), ['Envenenado', 'Derribado']);
  const patches = [];
  g.Cloud.updateCombatant = async (id, patch) => patches.push({ id, patch });
  const dm = read('dm.js');
  vm.runInContext(dm.slice(dm.indexOf('async function resolveSave('), dm.indexOf('const STATUS_LABEL')), g);
  const req = { id: 'request', payload: { ...request, targets: [{ id: 'enemy', name: 'Enemigo' }] } };
  await g.resolveSave(req, 'enemy', 20);
  assert.equal(patches.length, 0);
  await g.resolveSave(req, 'enemy', 2);
  assert.deepEqual(plain(patches), [{ id: 'enemy', patch: { conditions: ['Envenenado', 'Derribado'] } }]);
});

test('Dust Devil save resolution halves damage on success and reports failure to the board', async () => {
  const { g } = setup();
  const boardResults = [];
  Object.assign(g, {
    link: () => ({ campaignId: 'campaign', characterId: 'caster' }),
    applyCommand: ({ payload }) => {
      g.state.hp -= payload.amount;
    },
    BoardPlayer: {
      resolveSpellSave: async (...args) => {
        boardResults.push(args);
      },
    },
  });
  const table = read('table-ui.js');
  vm.runInContext(table.slice(table.indexOf('function resolveAreaSave('), table.indexOf('function areaSave(')), g);
  const p = {
    spellId: 'dust-devil',
    spell: 'Diablo de polvo',
    ability: 'str',
    dc: 15,
    damage: 8,
    types: 'contundente',
    half: true,
    board: { point: { x: 6.5, y: 5.5 } },
  };
  const start = g.state.hp;
  let out = g.resolveAreaSave(p, { roll: { kept: 20, total: 20 }, silent: true });
  await out.done;
  assert.equal(g.state.hp, start - 4);
  assert.equal(boardResults[0][3].saved, true);
  g.state.hp = start;
  out = g.resolveAreaSave(p, { roll: { kept: 2, total: 2 }, silent: true });
  await out.done;
  assert.equal(g.state.hp, start - 8);
  assert.equal(boardResults[1][3].saved, false);
});

test('Thunderous Smite survives the hit profile refresh and pending hit race, rolls once, and also works without a board', async () => {
  for (const [onBoard, manual, crit, checked, physical, delayed] of [
    [true, false, false, true],
    [true, false, true, true],
    [false, false, false, true],
    [false, true, true, true],
    [false, true, false, false],
    [true, false, false, true, true],
    [true, false, true, true, true],
    [false, true, false, true, 'retry'],
    [true, false, false, true, false, true],
  ]) {
    const { g, s, events } = setup();
    const applied = [],
      shared = [];
    g.state.concentration = 'thunderous-smite';
    s.tokens[0].x = 4;
    s.spellCasts.push({
      id: 'thunderous-smite',
      castId: 'smite',
      caster: 'caster-token',
      point: { x: 4.5, y: 5.5 },
      until: 10000,
    });
    if (!onBoard) {
      g.TableUI.link = () => null;
      g.Board = undefined;
    }
    vm.runInContext(read('board-player.js'), g);
    let finishHit;
    let hitCalls = 0;
    const weaponHit = g.BoardPlayer.weaponHit;
    const hitPending = delayed
      ? new Promise(resolve => {
          finishHit = resolve;
        })
      : Promise.resolve();
    g.BoardPlayer.weaponHit = async (...args) => {
      hitCalls++;
      const result = await weaponHit(...args);
      await hitPending;
      return result;
    };
    g.TableUI.resolveTarget = async () => ({ hit: true, name: 'Enemigo' });
    g.TableUI.damageTarget = async (...args) => {
      applied.push(args);
      return null;
    };
    g.TableUI.shareRoll = result => shared.push(result);
    g.RollFX = { show: async () => {}, dieOf: () => 6 };
    g.CSS = { escape: String };
    g.characterD20 = () => (crit ? 20 : 15);
    g.FormData = class extends FormData {
      constructor() {
        super();
        if (!manual) this.set('target', 'enemy');
      }
    };
    const own = { value: physical ? String(crit ? 36 : 18) : '' };
    const ownSmite = { value: physical === 'retry' ? '' : String(crit ? 24 : 12) };
    g.document.querySelector = selector =>
      selector.includes('[name=myDamage]') ? own : selector.includes('[name=mySmiteDamage]') ? ownSmite : null;
    g.document.querySelectorAll = selector =>
      selector.includes('[name=rider]:checked') && checked ? [{ value: 'thunderous-smite' }] : [];
    g.document.getElementById = () => null;
    vm.runInContext(
      read('attack-ui.js').replace(
        'return { choices, install };',
        `return { choices, install, attack, damage, riderFields,
        reset() { session = { itemId: state.inventory[0].id, mode: 'action', attacks: 0, log: [] }; } };`,
      ),
      g,
    );
    const ui = vm.runInContext('AttackUI', g);
    const fields = ui.riderFields(g.Attacks.profile(g.state, g.state.inventory[0]));
    assert.match(fields, /value="thunderous-smite" checked/);
    ui.reset();
    ui.attack();
    await new Promise(resolve => setImmediate(resolve));
    assert.equal(g.state.concentration, manual ? 'thunderous-smite' : null);
    if (physical === 'retry') {
      await assert.rejects(ui.damage(), /cuánto del total/);
      assert.equal(g.state.concentration, null);
      assert.equal(own.value, '18');
      ownSmite.value = '12';
    }
    const damagePending = ui.damage();
    if (delayed) {
      await new Promise(resolve => setImmediate(resolve));
      assert.equal(hitCalls, 1);
      assert.equal(applied.length, 0, 'damage waits for the pending Smite result');
      finishHit();
    }
    await damagePending;
    assert.equal(hitCalls, 1);
    const expected = (crit ? 12 : 6) - 1 + (checked ? (crit ? 24 : 12) : 0);
    assert.equal(manual ? shared.at(-1).total : applied[0][1], expected);
    if (!manual && checked) {
      assert.equal(applied[0][3].parts[1].type, 'thunder');
      assert.equal(applied[0][3].parts[1].amount, crit ? 24 : 12);
      assert.equal(applied[0][3].parts[0].amount, (crit ? 12 : 6) - 1);
    }
    assert.equal(g.state.concentration, null);
    assert.equal(events.length, onBoard ? 1 : 0);
    if (onBoard) assert.equal(events[0][2].damage, 0);
    await assert.rejects(ui.damage(), /Tirá primero/);
  }
});

test('off-board Lightning Lure notes the distance requirement even without targets; Smite does not roll on cast', async () => {
  const { g } = setup();
  const logs = [];
  g.RollFX = { show: async () => {} };
  g.TableUI.link = () => null;
  g.FormData = class extends FormData {
    constructor() {
      super();
      this.set('spellDice', '1d8');
    }
  };
  g.document.querySelector = () => null;
  g.document.getElementById = id =>
    id === 'attack-log' ? { querySelector: () => null, insertAdjacentHTML: (_, html) => logs.push(html) } : null;
  g.RollUI.test.setupDamage(g.spellById('lightning-lure'));
  g.RollUI.test.spellDamage();
  await new Promise(resolve => setImmediate(resolve));
  assert.match(logs.join(' '), /solo se aplica.*5 pies/);
  assert.equal(g.RollUI.rollable(g.spellById('thunderous-smite')), false);
});

test('Lightning Lure computes damage eligibility after pulling, including blocked pulls and large casters', async () => {
  for (const [saved, blocked, near, large, expected] of [
    [true, false, false, false, false],
    [false, false, false, false, true],
    [false, true, false, false, false],
    [false, true, true, false, true],
    [false, false, false, true, true],
  ]) {
    const { g, board, s } = setup();
    if (near) s.tokens[1].x = 3;
    if (large) {
      s.tokens[0].size = 2;
      s.tokens[0].kind = 'monster';
      delete s.tokens[0].character_id;
      s.tokens[1].x = 6;
    }
    const caster = s.tokens[0];
    const poses = [];
    const walls = blocked ? [[s.tokens[1].x, 0, s.tokens[1].x, 20]] : [];
    g.Cloud.board = async () => ({
      board: s.board,
      maps: [{ id: 'map', grid: s.grid, terrain: { walls } }],
      tokens: s.tokens,
    });
    g.Cloud.poseTokens = async (...args) => poses.push(args);
    const request = {
      spellId: 'lightning-lure',
      board: { map: 'map', castId: 'lure', origin: { x: caster.x + caster.size / 2, y: caster.y + caster.size / 2 } },
    };
    const result = await board.resolveSpellSave('other-view', request, { combatant: 'enemy' }, { saved });
    assert.equal(result.damageAllowed, expected, JSON.stringify({ saved, blocked, near, large }));
    assert.equal(poses.length, saved || blocked || near ? 0 : 1);
  }
});

test('Lightning Lure combatant saves await movement and retain lightning defenses and off-board damage', async () => {
  for (const [saved, allowed, traits, expected] of [
    [false, true, { resist: ['lightning'] }, 4],
    [false, true, { immune: ['lightning'] }, 0],
    [false, false, {}, 0],
    [true, false, {}, 0],
    [false, undefined, {}, 8],
    [true, undefined, {}, 0],
    [false, 'throws', {}, 8],
    [true, 'throws', {}, 0],
  ]) {
    const { g } = setup();
    const order = [],
      errors = [];
    Object.assign(g, {
      toast: message => errors.push(message),
      current: 'campaign',
      tracker: () => ({ entries: [{ id: 'enemy', hp: 20, max: 20, saves: {}, damageTraits: traits }] }),
      send: async (_, result) => {
        order.push('result');
        assert.equal(result.damage, expected);
      },
      Board: {
        resolveSpellSave: async () => {
          order.push('pull');
          await Promise.resolve();
          if (allowed === 'throws') throw Error('Board unavailable');
          return allowed === undefined ? undefined : { damageAllowed: allowed };
        },
      },
    });
    g.Cloud.updateSecret = async (_, patch) => {
      order.push('hp');
      assert.equal(patch.hp, 20 - expected);
    };
    const dm = read('dm.js');
    vm.runInContext(dm.slice(dm.indexOf('async function resolveSave('), dm.indexOf('const STATUS_LABEL')), g);
    const p = {
      spellId: 'lightning-lure',
      spell: 'Látigo relampagueante',
      ability: 'str',
      dc: 15,
      damage: 8,
      types: 'relámpago',
      board: { map: 'map' },
      targets: [{ id: 'enemy' }],
    };
    const result = await g.resolveSave({ id: 'save', payload: p }, 'enemy', saved ? 20 : 2);
    assert.equal(result.damage, expected);
    assert.equal(result.success, saved);
    assert.deepEqual(errors, allowed === 'throws' ? ['Board unavailable'] : []);
    assert.deepEqual(order, expected ? ['pull', 'hp', 'result'] : ['pull', 'result']);
    if (!saved && !allowed) {
      g.send = async () => {};
      g.Cloud.updateSecret = async () => {};
      const off = await g.resolveSave({ id: 'off', payload: { ...p, board: null } }, 'enemy', 2);
      assert.equal(off.damage, 8);
    }
  }
});

test('Lightning Lure player saves defer HP until final position, apply defenses, and keep off-board behavior', async () => {
  for (const [saved, allowed, immune, expected] of [
    [false, true, false, 4],
    [false, true, true, 0],
    [false, false, false, 0],
    [true, false, false, 0],
    [false, undefined, false, 4],
    [true, undefined, false, 0],
    [false, 'throws', false, 4],
    [true, 'throws', false, 0],
  ]) {
    const { g } = setup();
    const order = [],
      errors = [];
    g.state.defenses = immune ? { immune: ['lightning'] } : { resist: ['lightning'] };
    Object.assign(g, {
      toast: message => errors.push(message),
      link: () => ({ campaignId: 'campaign', characterId: 'caster' }),
      applyCommand: ({ payload }) => {
        order.push('hp');
        g.state.hp -= g.Defenses.apply(g.state, payload.parts).total;
      },
      BoardPlayer: {
        resolveSpellSave: async () => {
          order.push('pull');
          await Promise.resolve();
          if (allowed === 'throws') throw Error('Board unavailable');
          return allowed === undefined ? undefined : { damageAllowed: allowed };
        },
      },
    });
    const table = read('table-ui.js');
    vm.runInContext(table.slice(table.indexOf('function resolveAreaSave('), table.indexOf('function areaSave(')), g);
    const p = {
      spellId: 'lightning-lure',
      spell: 'Látigo relampagueante',
      ability: 'str',
      dc: 15,
      damage: 8,
      types: 'relámpago',
      board: { map: 'map' },
    };
    const start = g.state.hp;
    const result = g.resolveAreaSave(p, { roll: { kept: saved ? 20 : 2, total: saved ? 20 : 2 }, silent: true });
    assert.equal(g.state.hp, start);
    await result.done;
    assert.equal(result.damage, expected);
    assert.equal(result.success, saved);
    assert.deepEqual(errors, allowed === 'throws' ? ['Board unavailable'] : []);
    assert.equal(g.state.hp, start - expected);
    assert.deepEqual(order, !saved && allowed !== false ? ['pull', 'hp'] : ['pull']);
    if (!saved && !allowed) {
      const off = g.resolveAreaSave({ ...p, board: null }, { roll: { kept: 2, total: 2 }, silent: true });
      assert.equal(off.damage, 4);
    }
  }
  const { g } = setup();
  const result = await g.RollUI.resolveBoardCast(g.spellById('lightning-lure'), 0, {
    placement: { hits: [{ combatant: 'enemy' }] },
    form: new FormData(),
  });
  assert.match(result.rows.join(' '), /solo se aplica.*5 pies/);
});

test('Dust Devil movement validates destination, reuses the vine first-use rule, syncs and restores the entire zone', async () => {
  const { g, board, s, events, messages } = setup();
  g.state.concentration = 'dust-devil';
  const combat = g.Combat.data(g.state);
  Object.assign(combat, { active: true, onTurn: true, turn: 3, bonus: 'Diablo de polvo' });
  vm.runInContext(
    read('board-player.js').replace('window.BoardPlayer = {', 'window.BoardPlayer = { testHooks: hooks,'),
    g,
  );
  board.test.configure(g.BoardPlayer.testHooks);
  const area = Spells.makeTemplate(s.grid, Spells.areaFor({ id: 'dust-devil', level: 2 }), null, { x: 6.5, y: 5.5 });
  const cast = {
    id: 'dust-devil',
    name: 'Diablo de polvo',
    castId: 'dust',
    map: 'map',
    caster: 'caster-token',
    point: area.origin,
    area,
    concentration: true,
    level: 2,
    rounds: 10,
    zone: {
      ...g.RollUI.zoneRoll(g.spellById('dust-devil'), 2),
      rounds: 10,
      created: Date.now(),
      expiry: Date.now() + 60000,
      excluded: [],
      included: [],
    },
  };
  board.test.addSpellCast(cast);
  s.spellCasts[0].summonedTurn = 3;
  const prepare = g.BoardPlayer.testHooks.prepareDustMove;
  for (const cell of [
    { x: 5, y: 5 },
    { x: 30, y: 5 },
    { x: -1, y: 5 },
    { x: 13, y: 5 },
  ])
    await assert.rejects(board.moveDustDevil(cell, 'dust', prepare), /casilla libre/);
  s.walls = [[8, 0, 8, 20]];
  await assert.rejects(board.moveDustDevil({ x: 9, y: 5 }, 'dust', prepare), /paredes/);
  s.walls = [[8, 0, 8, 20, BC.WALL.window]];
  await assert.rejects(board.moveDustDevil({ x: 9, y: 5 }, 'dust', prepare), /paredes/);
  s.walls = [];
  const floor = s.terrain;
  s.terrain = BC.paint(s.grid, floor, [[8, 5]], '#');
  await assert.rejects(board.moveDustDevil({ x: 9, y: 5 }, 'dust', prepare), /paredes/);
  s.terrain = floor;
  const moved = await board.moveDustDevil({ x: 12, y: 5 }, 'dust', prepare);
  assert.equal(combat.bonus, 'Diablo de polvo'); // same first-use exception as the vine
  assert.deepEqual(plain(moved.point), { x: 12.5, y: 5.5 });
  assert.deepEqual(plain(s.spellCasts[0].point), plain(moved.point));
  assert.deepEqual(plain(s.spellCasts[0].area), plain(moved.area));
  const snapshot = events.find(e => e[1] === 'spell-zone')[2];
  assert.equal(snapshot.zone.expiry, cast.zone.expiry);
  assert.equal(snapshot.castId, cast.castId);
  assert.deepEqual(plain(snapshot.area.origin), plain(moved.point));
  assert.equal(messages.at(-1).action, 'dust-move');
  await assert.rejects(board.moveDustDevil({ x: 11, y: 5 }, 'dust', prepare), /Ya usaste/);
  Object.assign(combat, { turn: 4, bonus: null });
  await board.moveDustDevil({ x: 11, y: 5 }, 'dust', prepare);
  assert.equal(combat.bonus, 'Remolino');
  await assert.rejects(board.moveDustDevil({ x: 10, y: 5 }, 'dust', prepare), /Ya usaste/);
  // The moved zone no longer reaches the old target, and does reach a target at its new location.
  board.test.checkZoneTurn(s.tokens[1], 'end', 'old');
  assert.equal(events.filter(e => e[1] === 'spell-zone-trigger').length, 0);
  s.tokens[1].x = 12;
  board.test.checkZoneTurn(s.tokens[1], 'end', 'new');
  const trigger = events.find(e => e[1] === 'spell-zone-trigger')[2];
  assert.deepEqual(plain(trigger.board.point), { x: 11.5, y: 5.5 });
  const remote = setup();
  remote.g.state.concentration = 'dust-devil';
  remote.board.test.addSpellCast(plain(cast));
  for (const message of messages.filter(m => m.action === 'dust-move'))
    remote.board.test.spellResolution(plain(message));
  assert.deepEqual(plain(remote.s.spellCasts[0].area.origin), plain(trigger.board.point));
  const restored = setup();
  restored.g.state.concentration = 'dust-devil';
  const saved = events
    .filter(e => e[1] === 'spell-zone')
    .map(e => ({ payload: plain(e[2]) }))
    .reverse();
  restored.board.test.restoreSpellZones([...saved, { payload: plain(cast) }]);
  assert.equal(restored.s.spellCasts.length, 1);
  assert.deepEqual(plain(restored.s.spellCasts[0].area.origin), plain(trigger.board.point));
  restored.s.tokens[1].x = 10;
  restored.board.test.checkZoneTurn(restored.s.tokens[1], 'end', 'reload');
  assert.deepEqual(plain(restored.events[0][2].board.point), plain(trigger.board.point));
  restored.g.Cloud.board = async () => ({
    board: restored.s.board,
    maps: [{ id: 'map', grid: restored.s.grid }],
    tokens: restored.s.tokens,
  });
  const pushed = [];
  restored.g.Cloud.poseTokens = async (...args) => pushed.push(args);
  await restored.board.resolveSpellSave('other-view', restored.events[0][2], { combatant: 'enemy' }, { saved: false });
  assert.equal(pushed[0][2][0].patch.x, 8); // away from the new centre (the old one would push right)
  g.state.concentration = null;
  await assert.rejects(board.moveDustDevil({ x: 10, y: 5 }, 'dust', prepare), /activo/);
});

function movementHarness(ctx) {
  const { g, board, s } = ctx;
  const poses = [],
    errors = [];
  board.test.quiet();
  g.toast = message => errors.push(message);
  g.Cloud.board = async () => ({
    board: s.board,
    maps: [{ id: 'map', grid: s.grid, terrain: { cells: s.terrain, walls: s.walls } }],
    tokens: s.tokens,
  });
  g.Cloud.poseTokens = async (_, map, changes) => {
    poses.push(plain(changes));
    return changes.map(({ id, patch }) => ({ ...s.tokens.find(t => t.id === id), ...patch }));
  };
  g.Cloud.broadcastBoardSpell = async (_, message) => ctx.messages.push(message);
  return { poses, errors };
}

function teleportView(s, view) {
  s.isDM = view !== 'player';
  s.asPlayer = view === 'preview';
  s.me = { id: 'owner' };
  s.party.characters = ['caster', 'ally'].map(id => ({ id, owner_id: 'owner' }));
}

test('teleport planning and move-time occupancy use player visibility, including the DM player preview', async () => {
  for (const view of ['player', 'preview', 'dm']) {
    for (const id of ['misty-step', 'far-step', 'dimension', 'thunder-step', 'tree-stride', 'freedom-of-the-winds']) {
      const ctx = setup(),
        { g, board, s } = ctx;
      const { poses, errors } = movementHarness(ctx);
      teleportView(s, view);
      s.terrain = BC.paint(
        s.grid,
        s.terrain,
        [
          [3, 5],
          [8, 5],
        ],
        't',
      );
      const blocker = { id: 'hidden', kind: 'monster', map_id: 'map', size: 1, x: 7, y: 5 };
      s.tokens.push(blocker);
      const sp = { ...g.spellById(id), teleportUse: true };
      assert.ok(board.spellPlacement(sp, { x: 7, y: 5 }).error, view + ': visible ' + id);
      blocker.hidden = true;
      assert.equal(Boolean(board.spellPlacement(sp, { x: 7, y: 5 }).error), view === 'dm', view + ': hidden ' + id);
      await board.test.moveMistyStep(
        {
          map: 'map',
          campaign: 'campaign',
          caster: 'caster-token',
          casterBase: { x: 2.5, y: 5.5 },
          teleport: { x: 7, y: 5 },
          spellId: id,
        },
        'visibility-' + id,
      );
      assert.equal(poses.length, view === 'dm' ? 0 : 1, view + ': move ' + id);
      assert.equal(errors.length, view === 'dm' ? 1 : 0);
    }
  }
});

test('passenger landings ignore hidden creatures on player boards and retain visible occupancy checks', async () => {
  for (const view of ['player', 'preview', 'dm']) {
    for (const id of ['dimension', 'thunder-step']) {
      const ctx = setup(),
        { board, s, selection } = ctx;
      const { poses, errors } = movementHarness(ctx);
      teleportView(s, 'player');
      s.tokens.push({ id: 'passenger', character_id: 'ally', kind: 'pc', map_id: 'map', size: 1, x: 3, y: 5 });
      const blockers = [];
      for (let x = 6; x <= 8; x++) {
        for (let y = 4; y <= 6; y++) {
          if (x !== 7 || y !== 5)
            blockers.push({ id: `hidden-${x}-${y}`, kind: 'monster', map_id: 'map', size: 1, x, y });
        }
      }
      s.tokens.push(...blockers);
      const sel = { ...selection(id), aim: { x: 7.5, y: 5.5 }, passenger: 'passenger' };
      assert.equal(board.test.compactPlan(sel, 1).ready, false, 'visible creatures block every passenger landing');
      for (const t of blockers) t.hidden = true;
      const plan = board.test.compactPlan(sel, 1);
      assert.equal(plan.ready, true);
      teleportView(s, view);
      assert.equal(board.test.compactPlan(sel, 1).ready, view !== 'dm');
      await board.test.moveMistyStep({ ...plan.placement, spellId: id }, 'passenger-visibility');
      assert.equal(poses.length, view === 'dm' ? 0 : 1);
      assert.equal(errors.length, view === 'dm' ? 1 : 0);
    }
  }
});

test('Steel Wind Strike, Vortex Warp and Scatter destinations use the viewing board visibility', () => {
  for (const view of ['player', 'preview', 'dm']) {
    for (const id of ['steel-wind-strike', 'vortex-warp', 'scatter']) {
      const { g, board, s } = setup();
      teleportView(s, view);
      const blocker = { id: 'hidden', kind: 'monster', map_id: 'map', size: 1, x: 6, y: 5 };
      s.tokens.push(blocker);
      const sp = { ...g.spellById(id), teleportTargets: ['enemy-token'] };
      const target = s.tokens[id === 'steel-wind-strike' ? 0 : 1];
      const destination = () => board.test.teleportDestination(sp, sp.level, target, { x: 6.5, y: 5.5 });
      assert.equal(destination(), null, 'visible creature blocks ' + id);
      blocker.hidden = true;
      assert.equal(Boolean(destination()), view !== 'dm', view + ': hidden ' + id);
    }
  }
});

test('delayed Vortex Warp and Scatter saves use player visibility when rechecking fetched occupants', async () => {
  for (const view of ['player', 'preview', 'dm']) {
    for (const spellId of ['vortex-warp', 'scatter']) {
      const ctx = setup(),
        { board, s } = ctx;
      const { poses } = movementHarness(ctx);
      teleportView(s, view);
      const blocker = { id: 'hidden', kind: 'monster', map_id: 'map', size: 1, x: 7, y: 5 };
      s.tokens.push(blocker);
      const request = {
        spellId,
        board: {
          map: 'map',
          castId: 'save-visibility',
          origin: { x: 2.5, y: 5.5, span: 1 },
          destinations: { 'caster-token': { x: 7, y: 5 } },
        },
      };
      await board.resolveSpellSave('campaign', request, { character: 'caster' }, { saved: false });
      assert.equal(poses.length, 0, 'visible creature blocks delayed save');
      blocker.hidden = true;
      await board.resolveSpellSave('campaign', request, { character: 'caster' }, { saved: false });
      assert.equal(poses.length, view === 'dm' ? 0 : 1, view + ': hidden ' + spellId);
    }
  }
});

test('Dimension Door and Thunder Step pick a destination, optionally carry a willing adjacent creature, and keep the boom at departure', async () => {
  for (const id of ['dimension', 'thunder-step']) {
    const ctx = setup(),
      { g, board, s, selection, tap } = ctx;
    movementHarness(ctx);
    s.tokens.push({ id: 'passenger', character_id: 'ally', kind: 'pc', map_id: 'map', size: 1, x: 3, y: 5 });
    s.tokens[1].x = 4;
    s.tokens.push({ id: 'landing-foe', combatant_id: 'landing', kind: 'monster', map_id: 'map', size: 1, x: 11, y: 5 });
    const sel = selection(id);
    assert.equal(board.test.compactPlan(sel, 1).ready, false);
    assert.equal(tap(sel, 10.5, 5.5), true);
    assert.equal(tap(sel, 3.5, 5.5), true);
    const plan = board.test.compactPlan(sel, 1);
    assert.equal(plan.ready, true);
    assert.equal(plan.placement.passenger.token, 'passenger');
    assert.deepEqual(plain(plan.placement.hits.map(t => t.token)), id === 'thunder-step' ? ['enemy-token'] : []);
    if (id === 'thunder-step') assert.deepEqual(plain(plan.placement.area.origin), { x: 2.5, y: 5.5 });
    assert.equal(g.RollUI.spellInfo(sel.sp, sel.sp.level).dice, id === 'dimension' ? '' : '3d10');
    s.tokens.find(t => t.id === 'passenger').size = 2;
    assert.equal(board.test.compactPlan(sel, 1).ready, false);
    s.tokens.find(t => t.id === 'passenger').size = 1;
    const before = plain(s.tokens[0]);
    await board.test.moveMistyStep({ ...plan.placement, spellId: id }, 'travel-' + id);
    assert.equal(s.tokens[0].x, 10);
    assert.equal(
      Spells.distance(
        s.tokens[0],
        s.tokens.find(t => t.id === 'passenger'),
        null,
        s.grid.feet,
      ),
      5,
    );
    assert.equal(board.test.frames.has('caster-token'), true);
    assert.equal(board.test.frames.has('passenger'), true);
    assert.equal(ctx.messages.filter(m => m.t === 'moved').length, 2);
    assert.ok(ctx.messages.filter(m => m.t === 'moved').every(m => m.teleport && m.free));
    assert.notEqual(s.tokens[0].x, before.x);
  }
});

test('caster destinations enforce sight, range, map bounds, whole footprints and occupied squares', () => {
  const { g, board, s } = setup();
  for (const id of ['misty-step', 'far-step', 'dimension', 'thunder-step']) {
    const sp = g.spellById(id);
    assert.ok(board.spellPlacement(sp, { x: 5, y: 5 }).error);
    assert.equal(board.spellPlacement(sp, { x: 30, y: 5 }), null);
    s.walls = [[8, 0, 8, 20]];
    const result = board.spellPlacement(sp, { x: 10, y: 5 });
    assert.equal(Boolean(result.error), id !== 'dimension');
    s.walls = [];
  }
  s.tokens.push({ id: 'object', kind: 'object', map_id: 'map', size: 1, x: 10, y: 5 });
  assert.ok(board.spellPlacement(g.spellById('dimension'), { x: 10, y: 5 }).error);
  assert.ok(board.spellPlacement(g.spellById('thunder-step'), { x: 10, y: 5 }).error);
  s.tokens[0].size = 2;
  assert.ok(board.spellPlacement(g.spellById('dimension'), { x: 29, y: 19 }).error);
  s.grid = BC.normGrid({ cols: 120, rows: 20, feet: 5 });
  s.terrain = BC.cells(s.grid, '');
  assert.ok(board.spellPlacement(g.spellById('dimension'), { x: 110, y: 5 }).error);
  assert.ok(board.spellPlacement(g.spellById('thunder-step'), { x: 25, y: 5 }).error);
});

test('teleport races cancel both travelers atomically and every client clears its teleport frames', async () => {
  const ctx = setup(),
    { g, board, s, selection, tap, messages } = ctx;
  const { poses, errors } = movementHarness(ctx);
  s.tokens.push({ id: 'passenger', character_id: 'ally', kind: 'pc', map_id: 'map', size: 1, x: 3, y: 5 });
  const sel = selection('dimension');
  tap(sel, 10.5, 5.5);
  tap(sel, 3.5, 5.5);
  const p = board.test.compactPlan(sel, 1).placement;
  const moving = board.test.moveMistyStep({ ...p, spellId: 'dimension' }, 'race');
  const remote = setup();
  for (const m of messages.filter(m => m.action === 'teleport')) remote.board.test.spellResolution(plain(m));
  s.tokens.push({ id: 'blocker', map_id: 'map', kind: 'monster', size: 1, ...p.passenger.to });
  await moving;
  assert.equal(poses.length, 0);
  assert.equal(s.tokens[0].x, 2);
  assert.match(errors[0], /ocuparon/);
  const cancel = messages.find(m => m.action === 'teleport-cancel');
  assert.ok(cancel);
  remote.board.test.spellResolution(cancel);
  assert.equal(remote.board.test.frames.size, 0);
  assert.equal(board.test.frames.size, 0);
});

test('Vortex Warp picks another target then a visible destination, scales both ranges, and moves only after a failed save', async () => {
  const ctx = setup(),
    { g, board, s, selection, tap, messages } = ctx;
  const { poses } = movementHarness(ctx);
  const sel = selection('vortex-warp');
  assert.equal(tap(sel, 2.5, 5.5), false);
  assert.equal(tap(sel, 5.5, 5.5), true);
  assert.equal(sel.pickingDestinations, true);
  assert.equal(tap(sel, 5.5, 5.5), true); // staying in its own free footprint is legal
  sel.destinations = {};
  assert.equal(tap(sel, 23.5, 5.5), false);
  sel.slot.level = 3;
  assert.equal(tap(sel, 23.5, 5.5), true);
  const p = board.test.compactPlan(sel, 1);
  assert.equal(p.ready, true);
  const meta = {
    ...board.test.spellBoardMeta({ castId: 'vortex', caster: p.placement.caster }, p.placement.casterBase),
    destinations: p.placement.destinations,
    teleportSlot: 3,
  };
  const request = { spellId: sel.sp.id, board: meta };
  await board.resolveSpellSave('campaign', request, { combatant: 'enemy' }, { saved: true });
  assert.equal(poses.length, 0);
  await board.resolveSpellSave('campaign', request, { combatant: 'enemy' }, { saved: false });
  assert.equal(poses.length, 1);
  assert.equal(s.tokens[1].x, 23);
  assert.ok(messages.find(m => m.action === 'teleport' && m.spellId === 'vortex-warp'));
  const remote = setup();
  remote.board.test.spellResolution(plain(messages.find(m => m.action === 'teleport')));
  assert.ok(remote.board.test.frames.has('enemy-token'));
});

test('target teleport destinations reject walls, unsupported terrain, overlaps and oversized footprints', () => {
  const { board, s, selection, tap } = setup();
  const sel = selection('vortex-warp');
  tap(sel, 5.5, 5.5);
  s.walls = [[8, 0, 8, 20]];
  assert.equal(tap(sel, 10.5, 5.5), false);
  s.walls = [];
  s.terrain = BC.paint(s.grid, s.terrain, [[10, 5]], 'p');
  assert.equal(tap(sel, 10.5, 5.5), false);
  s.tokens[1].size = 3;
  assert.equal(tap(sel, 29.5, 19.5), false);
  assert.equal(tap(sel, 2.5, 5.5), false);
  assert.equal(board.test.compactPlan(sel, 1).ready, false);
});

test('Scatter assigns separate destinations to up to five creatures; allies move willingly and enemies receive Wisdom saves with destinations', async () => {
  const ctx = setup(),
    { g, board, s, selection, tap, events } = ctx;
  const { poses } = movementHarness(ctx);
  s.tokens.push({ id: 'ally-token', character_id: 'ally', kind: 'pc', map_id: 'map', x: 3, y: 5, size: 1 });
  const sel = selection('scatter');
  assert.equal(tap(sel, 5.5, 5.5), true);
  assert.equal(tap(sel, 3.5, 5.5), true);
  sel.pickingDestinations = true;
  assert.equal(tap(sel, 10.5, 5.5), true);
  assert.equal(tap(sel, 10.5, 5.5), false);
  assert.equal(tap(sel, 12.5, 5.5), true);
  const p = board.test.compactPlan(sel, 5);
  assert.equal(p.ready, true);
  assert.deepEqual(plain(p.placement.hits.map(t => t.willing)), [false, true]);
  const meta = {
    ...board.test.spellBoardMeta({ castId: 'scatter', caster: p.placement.caster }, p.placement.casterBase),
    destinations: p.placement.destinations,
    teleportSlot: 6,
  };
  const result = await g.RollUI.resolveBoardCast(sel.sp, 6, {
    placement: p.placement,
    boardCast: meta,
    form: new FormData(),
  });
  assert.equal(poses.length, 1);
  assert.equal(s.tokens.find(t => t.id === 'ally-token').x, 12);
  const request = events.find(e => e[1] === 'creature-save')[2];
  assert.equal(request.ability, 'wis');
  assert.equal(request.damage, 0);
  assert.deepEqual(plain(request.targets.map(t => t.id)), ['enemy']);
  assert.equal(request.board.destinations['enemy-token'].x, 10);
  assert.deepEqual(Object.keys(result.saves), ['enemy-token']);
  await board.resolveSpellSave('campaign', request, { combatant: 'enemy' }, { saved: false });
  assert.equal(s.tokens[1].x, 10);
});

test('players delegate unowned passengers and teleport saves to the DM; only the DM applies their poses', async () => {
  const ctx = setup(),
    { board, s, selection, tap, messages } = ctx;
  const { poses } = movementHarness(ctx);
  s.isDM = false;
  s.me = { id: 'owner' };
  s.party.characters = [{ id: 'caster', owner_id: 'owner' }];
  s.tokens.push({ id: 'passenger', character_id: 'ally', kind: 'pc', map_id: 'map', size: 1, x: 3, y: 5 });
  const sel = selection('dimension');
  tap(sel, 10.5, 5.5);
  tap(sel, 3.5, 5.5);
  const p = board.test.compactPlan(sel, 1).placement;
  await board.test.moveMistyStep({ ...p, spellId: 'dimension' }, 'passengers');
  assert.equal(poses.length, 0);
  const delegated = messages.find(m => m.action === 'teleport-request');
  assert.ok(delegated);
  await board.resolveSpellSave(
    'campaign',
    {
      spellId: 'vortex-warp',
      board: { castId: 'v', map: 'map', origin: { x: 2.5, y: 5.5 }, destinations: { 'enemy-token': { x: 12, y: 5 } } },
    },
    { combatant: 'enemy' },
    { saved: false },
  );
  assert.ok(messages.find(m => m.action === 'teleport-save'));
  assert.equal(poses.length, 0);
  const dm = setup();
  const dmMoves = movementHarness(dm);
  dm.s.tokens.push(plain(s.tokens.at(-1)));
  dm.board.test.onMessage(plain(delegated));
  await new Promise(resolve => setTimeout(resolve, 560));
  assert.equal(dmMoves.poses.length, 1);
  assert.equal(dmMoves.poses[0].length, 2);
});

test('Steel Wind Strike keeps five attacks, then offers a visible adjacent destination or a skip', async () => {
  const ctx = setup(),
    { g, board, s, selection } = ctx;
  movementHarness(ctx);
  const targets = s.tokens.slice(1);
  for (let i = 0; i < 4; i++) {
    const t = { ...s.tokens[1], id: 't' + i, combatant_id: 'enemy' + i, x: 5, y: 6 + i };
    s.tokens.push(t);
    targets.push(t);
  }
  const sel = selection('steel-wind-strike');
  sel.selected = targets.map(t => t.id);
  const plan = board.test.compactPlan(sel, 5);
  assert.equal(plan.ready, true);
  assert.equal(plan.placement.rays.length, 5);
  const attacks = [];
  g.TableUI.resolveTarget = async id => {
    attacks.push(id);
    return { hit: false };
  };
  g.characterD20 = () => 15;
  await g.RollUI.resolveBoardCast(sel.sp, 5, { placement: plan.placement, form: new FormData() });
  assert.equal(attacks.length, 5);
  assert.equal(s.tokens[0].x, 2);
  sel.teleportAfter = true;
  assert.equal(board.test.compactPlan(sel, 5).ready, false);
  sel.aim = { x: 6.5, y: 5.5 };
  assert.equal(board.test.compactPlan(sel, 5).ready, true, 'missed targets still allow a teleport');
  s.walls = [[6, 0, 6, 20]];
  assert.equal(board.test.compactPlan(sel, 5).ready, false);
  s.walls = [];
  await board.test.finishSteelTeleport(sel, board.test.compactPlan(sel, 5).placement);
  assert.equal(s.tokens[0].x, 6);
});

test('Tree Stride requires different trees, repeats once per round while concentrated, and restores its use; Winds uses a reaction and ends', async () => {
  const ctx = setup(),
    { g, board, s, events } = ctx;
  movementHarness(ctx);
  g.state.concentration = 'tree-stride';
  s.terrain = BC.paint(
    s.grid,
    s.terrain,
    [
      [3, 5],
      [11, 5],
      [16, 5],
    ],
    't',
  );
  board.test.addSpellCast({
    id: 'tree-stride',
    castId: 'tree',
    caster: 'caster-token',
    point: { x: 2.5, y: 5.5 },
    concentration: true,
    rounds: 10,
    level: 5,
  });
  s.party.encounter = { active: true, round: 1 };
  await assert.rejects(board.useTraversal('tree-stride', { x: 8.5, y: 5.5 }), /árbol/);
  await board.useTraversal('tree-stride', { x: 10.5, y: 5.5 });
  assert.equal(s.tokens[0].x, 10);
  await assert.rejects(board.useTraversal('tree-stride', { x: 15.5, y: 5.5 }), /esta ronda/);
  const restored = setup();
  movementHarness(restored);
  restored.g.state.concentration = 'tree-stride';
  restored.s.party.encounter = s.party.encounter;
  restored.board.test.restoreSpellZones(
    events
      .filter(e => e[1] === 'spell-zone')
      .map(e => ({ payload: plain(e[2]) }))
      .reverse(),
  );
  assert.equal(restored.board.test.activeTraversal('tree-stride').strideRound, 'round:1');
  s.party.encounter.round = 2;
  await board.useTraversal('tree-stride', { x: 15.5, y: 5.5 });
  assert.equal(s.tokens[0].x, 15);
  g.state.concentration = null;
  await assert.rejects(board.useTraversal('tree-stride', { x: 10.5, y: 5.5 }), /activo/);
  const winds = g.spellById('freedom-of-the-winds');
  assert.equal(winds.level, 5);
  assert.match(winds.text, /reacción.*60 pies/);
  const p = board.spellPlacement(winds, { x: 15, y: 5 });
  assert.equal(p.teleport, undefined, 'casting the buff does not teleport');
  g.state.concentration = winds.id;
  board.test.addSpellCast({
    id: winds.id,
    castId: 'winds',
    caster: 'caster-token',
    point: { x: 15.5, y: 5.5 },
    concentration: true,
    rounds: 100,
    level: 5,
  });
  vm.runInContext(
    read('board-player.js').replace('window.BoardPlayer = {', 'window.BoardPlayer = { testHooks: hooks,'),
    g,
  );
  board.test.configure(g.BoardPlayer.testHooks);
  g.state.reactionUsed = true;
  await assert.rejects(board.useTraversal(winds.id, { x: 14.5, y: 5.5 }), /reacción/);
  g.state.reactionUsed = false;
  await board.useTraversal(winds.id, { x: 14.5, y: 5.5 });
  assert.equal(g.state.reactionUsed, true);
  assert.equal(g.state.concentration, null);
  assert.equal(s.tokens[0].x, 14);
  await assert.rejects(board.useTraversal(winds.id, { x: 13.5, y: 5.5 }), /activo/);
});

test('casting controls stage Scatter destinations and let Steel Wind Strike teleport or skip after resources are spent', async () => {
  for (const skip of [false, true]) {
    const ctx = setup(),
      { g, board, selection } = ctx;
    movementHarness(ctx);
    let spent = false,
      casts = 0,
      teleports = 0;
    g.Combat.spellBlock = () => (spent ? 'Ya usaste tu acción' : '');
    g.Combat.availableSlots = sp => [{ level: sp.level, value: sp.level, left: 1 }];
    g.Combat.specialCast = () => null;
    g.requestAnimationFrame = () => {};
    g.RollFX = { faceHTML: () => '' };
    const listeners = [],
      classes = { toggle() {} };
    const host = {
      dataset: {},
      classList: classes,
      closest: () => ({ classList: classes }),
      querySelector: () => null,
      addEventListener: (name, fn) => {
        if (name === 'click') listeners.push(fn);
      },
    };
    vm.runInContext(read('board-casting.js'), g);
    const ui = g.BoardCasting.mount(host, {
      spells: () => [
        g.spellById('steel-wind-strike'),
        g.spellById('scatter'),
        g.spellById('plane-shift'),
        g.spellById('pulse-wave'),
      ],
      plan: board.test.compactPlan,
      target: board.test.compactTarget,
      dirty() {},
      focus() {},
      status() {},
      online: () => true,
      scope: () => 'scope',
      cast: async () => {
        casts++;
        spent = true;
        return { name: 'Golpe', rows: ['Ataques resueltos'], saves: {} };
      },
      teleport: async (s, p) => {
        teleports++;
        await board.test.finishSteelTeleport(s, p);
      },
    });
    const click = (action, value) => listeners[0]({ target: { closest: () => ({ dataset: { bc: action, value } }) } });
    ui.begin('pulse-wave');
    assert.match(host.innerHTML, /data-value="push" aria-pressed="true"/);
    assert.match(host.innerHTML, /Empujar/);
    assert.match(host.innerHTML, /Atraer/);
    assert.equal(board.test.compactPlan(ui.aim(), 1).placement.pulseMove, 'push');
    click('pulse-move', 'pull');
    assert.equal(board.test.compactPlan(ui.aim(), 1).placement.pulseMove, 'pull');
    assert.match(host.innerHTML, /data-value="pull" aria-pressed="true"/);
    ui.begin('plane-shift');
    assert.match(host.innerHTML, /Viaje voluntario/);
    assert.match(host.innerHTML, /Desterrar criatura/);
    ui.aim().selected = ['ally-token'];
    click('away-mode', 'unwilling');
    assert.equal(ui.aim().awayMode, 'unwilling');
    assert.deepEqual(plain(ui.aim().selected), []);
    assert.match(host.innerHTML, /Ventaja/);
    ui.begin('scatter');
    Object.assign(ui.aim(), { selected: ['enemy-token'] });
    ui.render();
    assert.match(host.innerHTML, /Elegir destinos/);
    click('destinations');
    assert.equal(ui.aim().pickingDestinations, true);
    ui.begin('steel-wind-strike');
    Object.assign(ui.aim(), { selected: ['enemy-token'] });
    await ui.confirm();
    assert.equal(casts, 1);
    assert.ok(ui.aim()?.teleportAfter);
    assert.match(host.innerHTML, /Omitir/);
    assert.doesNotMatch(host.innerHTML, /data-bc="advanced"/);
    if (skip) click('teleport-skip');
    else {
      const cell = g.Miniatures.boardCell;
      ui.mapTap({ w: { x: 6.5 * cell, y: 5.5 * cell } });
      await ui.confirm();
    }
    assert.equal(casts, 1);
    assert.equal(teleports, skip ? 0 : 1);
    assert.equal(ui.aim(), null);
    assert.match(host.innerHTML, /Ataques resueltos/);
  }
});

test('projectSpell carries departure and destination metadata through the existing cast channel', async () => {
  for (const id of ['misty-step', 'far-step', 'dimension', 'thunder-step', 'vortex-warp', 'scatter']) {
    const ctx = setup(),
      { board, g, selection, tap, messages } = ctx;
    const { poses } = movementHarness(ctx);
    const sel = selection(id);
    if (Spells.targetTeleport(id)) {
      tap(sel, 5.5, 5.5);
      sel.pickingDestinations = true;
      tap(sel, 9.5, 5.5);
    } else tap(sel, 7.5, 5.5);
    const p = board.test.compactPlan(sel, 5).placement;
    const meta = board.projectSpell(p, ['magic'], sel.sp, sel.slot.level);
    assert.ok(meta.castId);
    if (Spells.targetTeleport(id)) {
      assert.equal(meta.destinations['enemy-token'].x, 9);
      assert.equal(meta.teleportSlot, sel.slot.level);
      assert.equal(poses.length, 0);
    } else {
      const cast = messages.find(m => m.t === 'spell-fx').cast;
      assert.deepEqual(plain(cast.departure), { x: 2.5, y: 5.5 });
      assert.equal(cast.teleport, true);
      assert.equal(board.test.frames.get('caster-token').teleport.to.x, 7.5);
      await new Promise(resolve => setTimeout(resolve, 560));
      assert.equal(poses.length, 1);
    }
  }
});

test('the initial Tree Stride counts against the round on remote boards and cannot end inside a tree', async () => {
  const ctx = setup(),
    { g, board, s, selection, tap, messages } = ctx;
  movementHarness(ctx);
  s.party.encounter = { active: true, round: 4 };
  g.state.concentration = 'tree-stride';
  s.terrain = BC.paint(
    s.grid,
    s.terrain,
    [
      [3, 5],
      [11, 5],
    ],
    't',
  );
  const sel = selection('tree-stride');
  assert.equal(tap(sel, 11.5, 5.5), false);
  assert.equal(tap(sel, 10.5, 5.5), true);
  const p = board.test.compactPlan(sel, 1).placement;
  board.projectSpell(p, ['magic'], sel.sp, 5);
  const remote = setup();
  movementHarness(remote);
  remote.g.state.concentration = 'tree-stride';
  remote.s.party.encounter = plain(s.party.encounter);
  remote.s.terrain = s.terrain;
  const cast = messages.find(m => m.t === 'spell-fx').cast;
  assert.equal(cast.strideRound, 'round:4');
  remote.board.test.addSpellCast(plain(cast));
  await assert.rejects(remote.board.useTraversal('tree-stride', { x: 10.5, y: 5.5 }), /esta ronda/);
  await new Promise(resolve => setTimeout(resolve, 560));
  assert.equal(s.tokens[0].x, 10);
});

test('a delayed teleport save rechecks occupied space, terrain and walls before starting the move', async () => {
  const ctx = setup(),
    { board, s } = ctx;
  const { poses } = movementHarness(ctx);
  const request = {
    spellId: 'vortex-warp',
    board: {
      map: 'map',
      castId: 'delayed',
      teleportSlot: 2,
      origin: { x: 2.5, y: 5.5, span: 1 },
      destinations: { 'enemy-token': { x: 10, y: 5 } },
    },
  };
  const subject = { combatant: 'enemy' };
  s.tokens.push({ id: 'new-occupant', kind: 'monster', map_id: 'map', size: 1, x: 10, y: 5 });
  await board.resolveSpellSave('campaign', request, subject, { saved: false });
  s.tokens.pop();
  s.walls = [[8, 0, 8, 20]];
  await board.resolveSpellSave('campaign', request, subject, { saved: false });
  s.walls = [];
  s.terrain = BC.paint(s.grid, s.terrain, [[10, 5]], '#');
  await board.resolveSpellSave('campaign', request, subject, { saved: false });
  assert.equal(poses.length, 0);
  assert.equal(s.tokens[1].x, 5);
  assert.equal(board.test.frames.size, 0);
});

// Exercise the real cast -> persist -> lifetime path, rather than duplicating the duration table.
test('lasting TODO spells and every timed buff/aura/wall use combat rounds and a bounded real-time fallback', () => {
  const { g, s, board, events, hooks } = setup();
  board.test.quiet();
  board.test.configure({ ...hooks, compactCast: false }); // no sheet: the board must still expire every event
  vm.runInContext('globalThis.testClock = 1000000; Date.now = () => testClock;', g);
  const catalog = g.Rules.allSpells(g.state);
  const ids = new Set([
    ...lastingTerrain,
    ...lastingBuffs,
    ...catalog
      .filter(
        sp =>
          ['buff', 'aura-persistent', 'wall'].includes(Spells.kindFor(sp.id)) && g.Effects.roundsFrom(sp.duration) > 0,
      )
      .map(sp => sp.id),
  ]);
  assert.ok(ids.size > 150, 'includes similar duration buffs, not only the named examples');
  for (const id of ids) {
    const sp = catalog.find(sp => sp.id === id);
    assert.ok(sp, id);
    const rounds = g.Effects.roundsFrom(sp.duration);
    assert.ok(rounds > 0, id + ' has a finite duration');
    for (const combat of [false, true]) {
      s.spellCasts = [];
      events.length = 0;
      g.testClock = 1000000;
      s.party.encounter = { active: combat, round: 1, current_id: 'caster-turn' };
      const shape = Spells.areaFor(sp, sp.level, g.Rules.spellImpact(sp, sp.level).area);
      if (lastingTerrain.includes(id) || Spells.kindFor(id) === 'aura-persistent')
        assert.ok(shape, id + ' has lasting geometry');
      const area = shape && Spells.makeTemplate(s.grid, shape, s.tokens[0], { x: 10, y: 10 });
      board.projectSpell(
        {
          campaign: 'campaign',
          map: 'map',
          caster: 'caster-token',
          casterBase: { x: 2.5, y: 5.5 },
          point: area?.origin || { x: 10, y: 10 },
          area,
          tokens: ['enemy-token'],
          allies: [],
          hits: [],
        },
        [],
        sp,
        sp.level,
      );
      const event = s.spellCasts.at(-1);
      assert.ok(event?.until > 1000, id + ' gets a lasting event');
      assert.ok(
        events.some(e => e[1] === 'spell-zone'),
        id + ' persists its lifetime',
      );
      const persisted = plain(events.find(e => e[1] === 'spell-zone')[2]);
      assert.equal((persisted.zone || persisted.life).rounds, rounds, id);
      if (combat) {
        g.testClock += (rounds + 1) * 6000; // slow human turns must not consume combat duration
        s.party.encounter.round = rounds;
        assert.equal(board.test.spellCastExpiry(event, 1000 + (rounds + 1) * 6000), Infinity, id);
        s.party.encounter.round = rounds + 1;
      } else {
        g.testClock += rounds * 6000 - 1;
        assert.ok(board.test.spellCastExpiry(event, 1000 + rounds * 6000 - 1) > 1000 + rounds * 6000 - 1, id);
        g.testClock++;
      }
      const now = 1000 + (rounds + 1) * 6000;
      assert.equal(board.test.spellCastExpiry(event, now), now, id + ' ends even without a sheet');
    }
  }
});

test('lasting events observe concentration and sheet removal, survive reload, and never outlive their round limit', () => {
  const { g, board, s, events } = setup();
  board.test.quiet();
  for (const id of [...lastingTerrain, ...lastingBuffs]) {
    s.spellCasts = [];
    events.length = 0;
    s.party.encounter = { active: true, round: 1, current_id: 'caster-turn' };
    const sp = g.spellById(id),
      rounds = g.Effects.roundsFrom(sp.duration);
    g.state.concentration = sp.concentration ? id : null;
    g.state.timedEffects = [{ name: sp.name, rounds }];
    const shape = Spells.areaFor(sp, sp.level, g.Rules.spellImpact(sp, sp.level).area);
    const area = shape && Spells.makeTemplate(s.grid, shape, s.tokens[0], { x: 12, y: 10 });
    board.projectSpell(
      {
        campaign: 'campaign',
        map: 'map',
        caster: 'caster-token',
        casterBase: { x: 2.5, y: 5.5 },
        point: area?.origin || { x: 12, y: 10 },
        area,
        tokens: [],
        hits: [],
        allies: [],
      },
      [],
      sp,
      sp.level,
    );
    const event = s.spellCasts[0];
    assert.equal(board.test.spellCastExpiry(event, 2000), Infinity, id);
    assert.equal(event.observedDuration, true, id);
    // A stale sheet/concentration flag must not make an expired zone or buff immortal.
    s.party.encounter.round = rounds + 1;
    assert.equal(board.test.spellCastExpiry(event, 2500), 2500, id);
    s.party.encounter.round = 1;
    delete event.endedAt;
    g.state.concentration = null;
    g.state.timedEffects = [];
    assert.equal(board.test.spellCastExpiry(event, 3000), 3000, id + ' sheet removal ends it');
  }
  // Non-damaging terrain, a buff and an aura all restore with their original round, not a fresh duration.
  const remote = setup();
  remote.s.party.encounter = { active: true, round: 2, current_id: 'next-turn' };
  for (const id of ['grease', 'bless', 'aura-of-vitality', 'darkness']) {
    const sp = g.spellById(id),
      rounds = g.Effects.roundsFrom(sp.duration);
    const shape = Spells.areaFor(sp, sp.level, g.Rules.spellImpact(sp, sp.level).area);
    const area = shape && Spells.makeTemplate(s.grid, shape, s.tokens[0], { x: 12, y: 10 });
    const payload = {
      id,
      name: sp.name,
      castId: 'restored-' + id,
      caster: 'caster-token',
      point: area?.origin || { x: 12, y: 10 },
      area,
      concentration: sp.concentration,
      life: { rounds, round: 1, turn: 'original', created: Date.now(), expiry: Date.now() + rounds * 6000 },
    };
    remote.g.state.concentration = id;
    remote.board.test.restoreSpellZones([{ payload }]);
    const event = remote.s.spellCasts.at(-1);
    assert.equal(event.life.round, 1);
    assert.equal(remote.board.test.spellCastExpiry(event, 2000), Infinity);
    remote.s.party.encounter.round = rounds + 1;
    assert.equal(remote.board.test.spellCastExpiry(event, 3000), 3000);
    remote.s.party.encounter.round = 2;
  }
});

test('all opaque spell spheres hide figures, block sight and targeting in both directions, regardless of light', () => {
  for (const [id, radius] of [
    ['fog-cloud', 40],
    ['darkness', 15],
    ['hunger-of-hadar', 20],
    ['stinking-cloud', 20],
    ['cloudkill', 20],
  ]) {
    const { board, g, s } = setup();
    board.test.quiet();
    g.state.concentration = id;
    const sp = g.spellById(id),
      slot = id === 'fog-cloud' ? 2 : sp.level;
    const shape = Spells.areaFor(sp, slot);
    assert.equal(shape.kind, 'circle');
    assert.equal(shape.feet, radius);
    s.tokens[0].y = 10;
    s.tokens[1].x = 12;
    s.tokens[1].y = 10;
    const area = Spells.makeTemplate(s.grid, shape, s.tokens[0], { x: 12.5, y: 10.5 });
    board.test.addSpellCast({
      castId: 'opaque',
      id,
      name: sp.name,
      point: area.origin,
      area,
      caster: 'caster-token',
      rounds: 100,
      concentration: true,
      level: slot,
    });
    s.isDM = false;
    s.me = { id: 'owner' };
    s.party.characters = [{ id: 'caster', owner_id: 'owner' }];
    g.PartyView.rowSummary = () => ({ darkvision: 120 });
    board.test.updateSpellClouds(2000);
    assert.equal(board.test.tokenInSpellCloud(s.tokens[1]), true, id);
    assert.equal(
      board.test.visibleTokens().some(t => t.id === 'enemy-token'),
      false,
      id + ' hides figure',
    );
    for (const dark of [false, true]) {
      s.grid.vision = { los: true, dark };
      s.fixedLights = [[12, 10, 120]];
      assert.equal(board.test.canSeeGround({ x: 12.5, y: 10.5 }), false, id + ' blocks targeting inside');
      assert.equal(board.test.canSeeGround({ x: 24.5, y: 10.5 }), false, id + ' blocks sight through');
      s.tokens[0].x = 12;
      assert.equal(board.test.canSeeGround({ x: 2.5, y: 10.5 }), false, id + ' blocks sight out');
      s.tokens[0].x = 2;
    }
    g.state.concentration = null;
    board.test.updateSpellClouds(15000);
    assert.equal(board.test.tokenInSpellCloud(s.tokens[1]), false, id + ' stops obscuring when concentration ends');
  }
});

test('Cloudkill moves away from the current caster once per turn, persists/restores movement and keeps CON damage', async () => {
  const ctx = movingFixture('cloudkill', { point: { x: 10, y: 5.5 } });
  const { board, s, g, events, messages, cast } = ctx;
  const roll = g.RollUI.zoneRoll(g.spellById('cloudkill'), 5);
  assert.equal(roll.ability, 'con');
  assert.equal(roll.formula, '5d8');
  assert.equal(roll.half, true);
  board.test.updateSpellClouds(2000);
  s.tokens[1].x = 7;
  assert.equal(board.test.tokenInSpellCloud(s.tokens[1]), true);
  await board.test.checkMovingTurn(s.tokens[1], 'start', 'enemy');
  await board.test.checkMovingTurn(s.tokens[0], 'end', 'cast-turn');
  await board.test.checkMovingTurn(s.tokens[0], 'start', 'cast-turn');
  assert.equal(s.spellCasts[0].point.x, 10);
  await board.test.checkMovingTurn(s.tokens[0], 'start', 'next-turn');
  await board.test.checkMovingTurn(s.tokens[0], 'start', 'next-turn');
  assert.equal(s.spellCasts[0].point.x, 12);
  assert.equal(s.spellCasts[0].area.origin.x, 12);
  board.test.updateSpellClouds(2000);
  assert.equal(board.test.tokenInSpellCloud(s.tokens[1]), false, 'sight area moved too');
  const snapshots = events.filter(e => e[1] === 'spell-zone');
  assert.equal(snapshots.length, 1);
  assert.equal(snapshots[0][2].zone.expiry, cast.zone.expiry);
  const remote = setup();
  remote.g.state.concentration = 'cloudkill';
  remote.board.test.addSpellCast(plain(cast));
  remote.board.test.spellResolution(plain(messages.find(m => m.action === 'effect-state')));
  assert.equal(remote.s.spellCasts[0].point.x, 12);
  const restored = setup();
  restored.g.state.concentration = 'cloudkill';
  restored.board.test.quiet();
  restored.board.test.restoreSpellZones([{ payload: plain(snapshots[0][2]) }]);
  await restored.board.test.checkMovingTurn(restored.s.tokens[0], 'start', 'next-turn');
  assert.equal(restored.s.spellCasts[0].point.x, 12, 'reload does not repeat the same turn');
  restored.s.tokens[0].x = 20;
  await restored.board.test.checkMovingTurn(restored.s.tokens[0], 'start', 'third-turn');
  assert.equal(restored.s.spellCasts[0].point.x, 10, 'direction follows current caster');
  restored.g.state.concentration = null;
  await restored.board.test.checkMovingTurn(restored.s.tokens[0], 'start', 'fourth-turn');
  assert.equal(restored.s.spellCasts[0].point.x, 10, 'ended cloud stops moving');
});

test('cast trimming retains active lasting effects through instant spam and bounds active and recent histories', () => {
  const { board, s, g } = setup();
  const area = { kind: 'cube', feet: 10, x: 6, y: 5, origin: { x: 7, y: 5 } };
  for (let i = 0; i < 90; i++)
    board.test.addSpellCast({
      id: 'grease',
      name: 'Grasa',
      castId: 'lasting-' + i,
      caster: 'caster-token',
      point: area.origin,
      area,
      rounds: 10,
    });
  assert.equal(s.spellCasts.length, 80);
  assert.equal(s.spellCasts[0].castId, 'lasting-10', 'oldest active effects are bounded at 80');
  for (let i = 0; i < 150; i++)
    board.test.addSpellCast({ id: 'fire-bolt', castId: 'instant-' + i, point: { x: 5, y: 5 } });
  assert.equal(s.spellCasts.length, 120);
  assert.equal(s.spellCasts.filter(e => e.id === 'grease').length, 80);
  s.spellCasts.find(e => e.castId === 'lasting-10').endedAt = 500;
  board.test.addSpellCast({ id: 'grease', castId: 'new-active', point: area.origin, area, rounds: 10 });
  assert.equal(s.spellCasts.filter(e => e.id === 'grease').length, 80);
  assert.equal(
    s.spellCasts.some(e => e.castId === 'lasting-10'),
    false,
    'finished events go first',
  );
});

test('class auras use class/subclass levels, follow tokens, stop at zero HP, and work from shared summaries', () => {
  const { g, board, s, hooks } = setup();
  g.state = g.Rules.initial();
  vm.runInContext(read('party-view.js'), g);
  board.test.quiet();
  for (const [level, subclass, ids] of [
    [5, 'paladin-oath-of-devotion', []],
    [6, 'paladin-oath-of-devotion', ['aura-of-protection']],
    [7, 'paladin-oath-of-devotion', ['aura-of-protection', 'aura-of-devotion']],
    [7, 'paladin-oath-of-the-ancients', ['aura-of-protection', 'aura-of-warding']],
    [10, 'paladin-oath-of-vengeance', ['aura-of-protection', 'aura-of-courage']],
    [18, 'paladin-oath-of-devotion', ['aura-of-protection', 'aura-of-devotion', 'aura-of-courage']],
  ]) {
    Object.assign(g.state, { classId: 'paladin', classSubclass: subclass, level });
    const data = g.PartyView.summarize(g.state);
    assert.deepEqual(plain(data.boardAuras.map(a => a.id)), ids);
    assert.ok(data.boardAuras.every(a => a.feet === (level >= 18 ? 30 : 10)));
  }
  Object.assign(g.state, {
    classId: 'wizard',
    level: 2,
    classSubclass: '',
    multiclass: [{ classId: 'paladin', level: 18, subclass: 'paladin-oath-of-the-ancients', spells: [], prepared: [] }],
  });
  assert.deepEqual(plain(g.PartyView.summarize(g.state).boardAuras), [
    { id: 'aura-of-protection', feet: 30 },
    { id: 'aura-of-warding', feet: 30 },
    { id: 'aura-of-courage', feet: 30 },
  ]);
  Object.assign(g.state, { classId: 'druid', classSubclass: 'druid-circle-of-spores', level: 2, multiclass: [] });
  assert.deepEqual(plain(g.PartyView.summarize(g.state).boardAuras), [{ id: 'halo-of-spores', feet: 10 }]);
  g.state.hp = 1;
  board.test.updateClassAuras(2000);
  let event = s.spellCasts.find(e => e.id === 'halo-of-spores');
  assert.ok(event?.featureAura);
  assert.equal(event.kind, 'aura-persistent', 'the following aura is separate from the Halo of Spores strike');
  assert.equal(event.area.feet, 10);
  assert.equal(board.test.spellCastExpiry(event, 100000000), Infinity);
  s.tokens[0].x = 7;
  board.test.updateClassAuras(3000);
  assert.equal(event.point.x, 7.5);
  assert.equal(event.area.x, 7.5);
  assert.equal(s.spellCasts.filter(e => e.featureAura).length, 1, 'no duplicate aura');
  g.state.hp = 0;
  board.test.updateClassAuras(4000);
  assert.equal(board.test.spellCastExpiry(event, 4000), 4000);
  g.state.hp = 1;
  board.test.updateClassAuras(5000);
  assert.equal(board.test.spellCastExpiry(event, 5000), Infinity, 'healing restores aura');
  g.state.conditions = ['Inconsciente'];
  board.test.updateClassAuras(5100);
  assert.equal(board.test.spellCastExpiry(event, 5100), 5100, 'unconscious characters do not radiate');
  g.state.conditions = [];
  g.state.hp = null;
  board.test.updateClassAuras(5200);
  assert.equal(board.test.spellCastExpiry(event, 5200), Infinity, 'unconfirmed HP follows the board alive-state rule');
  g.state.hp = 1;
  s.tokens[0].away = { id: 'maze' };
  board.test.updateClassAuras(6000);
  assert.equal(board.test.spellCastExpiry(event, 6000), 6000);
  s.tokens[0].away = null;
  const shared = plain(g.PartyView.summarize(g.state));
  board.test.configure({ ...hooks, compactCast: false });
  s.party.characters = [{ id: 'caster', updated_at: 'shared', name: 'Druida', summary: shared }];
  board.test.updateClassAuras(7000);
  assert.equal(board.test.spellCastExpiry(event, 7000), Infinity, 'public summary carries class aura');
  const sanitized = g.PartyView.rowSummary({
    name: 'fake',
    summary: {
      boardAuras: [
        { id: 'halo-of-spores', feet: 1000 },
        { id: 'fireball', feet: 30 },
      ],
    },
  });
  assert.deepEqual(plain(sanitized.boardAuras), [{ id: 'halo-of-spores', feet: 10 }]);
  s.tokens = [];
  board.test.updateClassAuras(8000);
  assert.equal(board.test.spellCastExpiry(event, 8000), 8000, 'removing token ends aura');
});

test('lasting events hand art a following aura and fade linger from one to zero before removal', () => {
  const { g, board, s } = setup();
  vm.runInContext(read('party-view.js'), g);
  g.state = g.Rules.initial();
  Object.assign(g.state, { classId: 'paladin', classSubclass: 'paladin-oath-of-devotion', level: 6, hp: 1 });
  board.test.updateClassAuras(1000);
  const event = s.spellCasts[0];
  assert.equal(event.kind, 'aura-persistent');
  assert.equal(event.castSound, true);
  assert.equal(event.sounded, true);
  s.tokens[0].x = 8;
  board.test.updateClassAuras(2000);
  const c = g.Miniatures.boardCell;
  const piece = {
    t: s.tokens[0],
    foot: { x: 8.5 * c, y: 6 * c },
    bounds: { x: 8 * c, y: 5 * c, w: c, h: c },
    alpha: 1,
  };
  board.test.evaluateSpellCasts(4000, [piece]);
  const pose = board.test.spellPoses()[0];
  assert.equal(pose.area.x, 8.5);
  assert.equal(pose.area.y, 6);
  assert.equal(pose.event.id, 'aura-of-protection');
  assert.equal(pose.linger, 1);
  g.state.hp = 0;
  board.test.updateClassAuras(4000);
  board.test.evaluateSpellCasts(4250, [piece]);
  assert.equal(board.test.spellPoses()[0].linger, 0.5);
  board.test.evaluateSpellCasts(4501, [piece]);
  assert.equal(s.spellCasts.length, 0);
  assert.equal(board.test.spellPoses().length, 0);
});

test('dismissing visual-only terrain persists an end marker so reload cannot revive it', () => {
  const { g, board, s, events } = setup();
  const sp = g.spellById('grease');
  const area = Spells.makeTemplate(s.grid, Spells.areaFor(sp), s.tokens[0], { x: 10, y: 10 });
  board.projectSpell(
    {
      campaign: 'campaign',
      map: 'map',
      caster: 'caster-token',
      point: area.origin,
      area,
      hits: [],
      tokens: [],
      allies: [],
    },
    [],
    sp,
    1,
  );
  const event = s.spellCasts[0];
  g.state.timedEffects = [{ name: sp.name, rounds: 10 }];
  assert.ok(board.test.spellCastExpiry(event, 2000) > 2000);
  g.state.timedEffects = [];
  assert.equal(board.test.spellCastExpiry(event, 3000), 3000);
  const history = events
    .filter(e => e[1] === 'spell-zone')
    .map(e => ({ payload: plain(e[2]) }))
    .reverse();
  assert.equal(history[0].payload.life.rounds, 0);
  const restored = setup();
  restored.board.test.restoreSpellZones(history);
  assert.equal(restored.s.spellCasts.length, 0);
});

test('DM-controlled enemy NPC with fog and hidden token casts command and broadcasts spell-fx to DM and player boards', () => {
  const ctx = setup();
  const { g, board, s, messages } = ctx;
  const cambionData = { ...plain(g.state), enemyNpc: true, name: 'Cambion' };
  const enemyId = 'cambion-1';
  Object.assign(s, {
    isDM: false,
    me: { id: 'dm' },
    fogOn: true,
    fog: BC.fogBits(s.grid, ''),
    party: {
      campaign: { id: 'campaign', dm_id: 'dm' },
      characters: [{ id: 'pc-1', owner_id: 'p1', name: 'Lyra', data: plain(g.state) }],
      enemyNpcs: [{ id: enemyId, owner_id: 'dm', name: 'Cambion', data: cambionData }],
      combatants: [
        {
          id: enemyId,
          character_id: enemyId,
          kind: 'monster',
          name: 'Cambion',
          hidden: true,
          status: 'ileso',
          conditions: [],
        },
      ],
      encounter: { active: true, round: 1, current_id: enemyId },
    },
    tokens: [
      {
        id: 'tok-cambion',
        character_id: enemyId,
        combatant_id: enemyId,
        map_id: 'map',
        kind: 'monster',
        hidden: true,
        x: 4,
        y: 5,
        size: 1,
        name: 'Cambion',
      },
      { id: 'tok-pc', character_id: 'pc-1', map_id: 'map', kind: 'pc', x: 7, y: 5, size: 1, name: 'Lyra' },
    ],
  });
  board.test.configure({
    actorId: () => enemyId,
    cast() {},
    compactCast: true,
    spells: () => [g.spellById('command')],
  });

  const visible = board.test.visibleTokens();
  assert.ok(visible.some(t => t.id === 'tok-cambion'));
  assert.ok(visible.some(t => t.id === 'tok-pc'));
  assert.equal(board.test.canMove(s.tokens[0]), true);
  assert.equal(board.test.canSetAway(s.tokens[0]), true);

  const sel = ctx.selection('command');
  sel.selected = ['tok-pc'];
  const plan = board.test.compactPlan(sel, 1);
  assert.equal(plan.ready, true);
  assert.equal(plan.placement.caster, 'tok-cambion');
  assert.deepEqual(plan.placement.tokens, ['tok-pc']);

  board.projectSpell(plan.placement, ['magic'], g.spellById('command'), 1);
  const fxMsg = messages.find(m => m.t === 'spell-fx');
  assert.ok(fxMsg, 'expected spell-fx broadcast');
  assert.equal(fxMsg.cast.id, 'command');
  assert.equal(fxMsg.cast.caster, 'tok-cambion');

  const dmCtx = setup();
  dmCtx.g.CustomEvent = function (type, init) {
    return { type, ...init };
  };
  dmCtx.g.document.dispatchEvent = () => {};
  Object.assign(dmCtx.s, {
    isDM: true,
    me: { id: 'dm' },
    tokens: plain(s.tokens),
    party: plain(s.party),
  });
  dmCtx.board.test.onMessage(plain(fxMsg));
  assert.equal(dmCtx.s.spellCasts.length, 1);
  assert.equal(dmCtx.s.spellCasts[0].id, 'command');

  const pcCtx = setup();
  pcCtx.g.CustomEvent = function (type, init) {
    return { type, ...init };
  };
  pcCtx.g.document.dispatchEvent = () => {};
  Object.assign(pcCtx.s, {
    isDM: false,
    me: { id: 'p1' },
    tokens: plain(s.tokens),
    party: { ...plain(s.party), enemyNpcs: [] },
  });
  pcCtx.board.test.onMessage(plain(fxMsg));
  assert.equal(pcCtx.s.spellCasts.length, 1);
  assert.equal(pcCtx.s.spellCasts[0].id, 'command');

  const cell = g.Miniatures.boardCell;
  const pieceFor = t => ({
    t,
    foot: { x: (t.x + 0.5) * cell, y: (t.y + 0.8) * cell },
    bounds: { x: t.x * cell, y: t.y * cell, w: cell, h: cell },
    alpha: 1,
    facing: 0,
  });
  dmCtx.board.test.evaluateSpellCasts(1200, dmCtx.s.tokens.map(pieceFor));
  pcCtx.board.test.evaluateSpellCasts(1200, [pieceFor(pcCtx.s.tokens[1])]);
  assert.equal(dmCtx.board.test.spellPoses()[0].event.id, 'command');
  assert.equal(pcCtx.board.test.spellPoses()[0].event.id, 'command');
});
