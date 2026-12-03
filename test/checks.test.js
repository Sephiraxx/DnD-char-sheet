const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const { load, fixture } = require('./load');
const Checks = require('../checks');
const root = path.join(__dirname, '..');
const g = load();
g.R = g.Rules;
g.state = g.Rules.validate(fixture('wizard-3.json'));
vm.runInContext(fs.readFileSync(path.join(root, 'rolls-ui.js'), 'utf8'), g);
const ui = vm.runInContext('RollUI', g);
const plain = x => JSON.parse(JSON.stringify(x));

test('helper compartido: habilidad, característica y salvación conservan bono, partes y contexto de la ficha', () => {
  const s = g.state;
  const skill = ui.checkOptions(s, { type: 'skill', id: 'stealth' });
  assert.equal(skill.bonus, g.R.skillBonus(s, 'stealth'));
  assert.deepEqual(plain(skill.parts), plain(g.R.checkParts(s, 'dex', 'stealth')));
  assert.equal(skill.ability, 'dex');
  assert.equal(skill.skill, 'stealth');
  assert.equal(skill.min, 0);
  const ability = ui.checkOptions(s, { type: 'ability', id: 'str' });
  assert.deepEqual(plain(ability.parts), plain(g.R.checkParts(s, 'str')));
  assert.equal(
    ability.bonus,
    ability.parts.reduce((n, x) => n + x.value, 0),
  );
  assert.equal(ability.kind, 'check');
  const save = ui.checkOptions(s, { type: 'save', id: 'wis' });
  assert.equal(save.bonus, g.R.saveBonus(s, 'wis'));
  assert.equal(save.ability, 'wis');
  assert.equal(save.kind, 'save');
  assert.equal(save.parts, null);
  assert.equal(ui.checkChoices(s).length, 31);
});

test('helper compartido: Lengua de plata aplica mínimo 10 solo a Persuasión y Engaño desde nivel 3', () => {
  const s = { ...g.state, level: 3, subclass: 'eloquence' };
  for (const id of ['persuasion', 'deception']) {
    const option = ui.checkOptions(s, { type: 'skill', id });
    assert.equal(option.min, 10);
    assert.equal(option.bonus, g.R.skillBonus(s, id));
    assert.deepEqual(plain(option.parts), plain(g.R.checkParts(s, 'cha', id)));
  }
  assert.equal(ui.checkOptions(s, { type: 'skill', id: 'performance' }).min, 0);
  assert.equal(ui.checkOptions({ ...s, level: 2 }, { type: 'skill', id: 'persuasion' }).min, 0);
});

test('destinatarios: individual, lista, todos y payload anterior sin targets', () => {
  assert.equal(Checks.targets({ target_character: 'a', payload: {} }, 'a'), true);
  assert.equal(Checks.targets({ target_character: 'a', payload: {} }, 'b'), false);
  assert.equal(Checks.targets({ target_character: null, payload: { targets: ['a', 'b'] } }, 'b'), true);
  assert.equal(Checks.targets({ target_character: null, payload: { targets: ['a', 'b'] } }, 'c'), false);
  assert.equal(Checks.targets({ target_character: null, payload: {} }, 'c'), true);
  assert.equal(Checks.targets({ payload: { type: 'skill' } }, 'a'), true);
});

test('resultados: total, éxito por CD (sin éxito automático), naturales, dado físico, pendientes y prueba grupal', () => {
  const request = { id: 1, payload: { dc: 15, targets: ['a', 'b'] } };
  const characters = ['a', 'b', 'c'].map(id => ({ id, name: id }));
  const response = (characterId, total, natural, physical = false) => ({
    kind: 'roll-response',
    payload: { requestId: 1, characterId, total, natural, physical },
  });
  let summary = Checks.summary(request, [response('a', 21, 20, true)], characters);
  assert.equal(summary.rows.length, 2);
  assert.equal(summary.rows[0].text, '21 · nat 20 · físico');
  assert.equal(summary.rows[1].text, 'esperando…');
  assert.equal(summary.group, 'superada');
  summary = Checks.summary(request, [response('a', 14, 20), response('b', 2, 1)], characters);
  assert.equal(summary.rows[0].text, '14 · nat 20');
  assert.equal(summary.rows[1].text, '2 · nat 1');
  assert.equal(summary.group, 'fallida');
  assert.equal(Checks.summary(request, [], characters).group, 'esperando…');
  assert.equal(Checks.summary({ id: 1, payload: {} }, [], characters).group, null);
});

test('criaturas: Habilidades y Salvaciones del bloque, salvaciones de la entrada y fallback al modificador', () => {
  const monster = { ab: [16, 14, 12, 10, 14, 8], skills: 'Percepción +4, Sigilo +6', saves: 'DES +5, SAB +4' };
  const options = Checks.creatureOptions(monster, { saves: { con: 7 } }, g.R);
  const bonus = (type, id) => options.find(x => x.type === type && x.id === id).bonus;
  assert.equal(bonus('skill', 'perception'), 4);
  assert.equal(bonus('skill', 'stealth'), 6);
  assert.equal(bonus('skill', 'athletics'), 3);
  assert.equal(bonus('save', 'dex'), 5);
  assert.equal(bonus('save', 'con'), 7);
  assert.equal(bonus('save', 'cha'), -1);
  const empty = Checks.creatureOptions(null, { saves: { con: 9 } }, g.R);
  assert.equal(empty.length, 12);
  assert.ok(empty.every(x => x.type !== 'skill'));
  // Sin bloque: +0, salvo las salvaciones que el DM ajustó en la criatura.
  assert.ok(empty.every(x => x.bonus === (x.type === 'save' && x.id === 'con' ? 9 : 0)));
});

test('Mesa y tablero filtran los mismos pedidos; los avisos respetan targets, respuestas y vencimiento', () => {
  const ctx = load(),
    notices = [];
  ctx.PartyView = { esc: String };
  ctx.Checks = Checks;
  ctx.KEY = 'test';
  ctx.view = 'journal';
  ctx.Cloud = { link: () => ({ characterId: 'a' }), status: () => 'synced', COMMANDS: [] };
  const status = { setAttribute() {}, dataset: {} };
  ctx.document = { getElementById: () => status };
  ctx.toast = message => notices.push(message);
  ctx.render = () => {};
  ctx.button = label => `<button>${label}</button>`;
  const source = fs
    .readFileSync(path.join(root, 'table-ui.js'), 'utf8')
    .replace('    openRequests,', '    seed: events => feed = events,\n    change: onChange,\n    openRequests,');
  vm.runInContext(source, ctx);
  const table = vm.runInContext('TableUI', ctx);
  const request = (id, target_character = null, extra = {}) => ({
    id,
    kind: 'roll-request',
    target_character,
    created_at: new Date().toISOString(),
    payload: { label: 'Percepción', dc: 15, showDc: true, ...extra },
  });
  const events = [
    request(1, 'a'),
    request(2, 'b'),
    request(3, null, { targets: ['a', 'b'] }),
    request(4, null, { targets: ['b'] }),
    request(5),
    {
      ...request(6),
      kind: 'area-save',
      target_character: 'a',
      payload: { spell: 'Aliento', caster: 'Dragón', ability: 'dex', dc: 15, damage: 10 },
    },
    { ...request(7), created_at: new Date(Date.now() - 4 * 3600000).toISOString() },
    { kind: 'roll-response', payload: { requestId: 1, characterId: 'a' } },
  ];
  table.seed(events);
  assert.deepEqual(plain(table.openRequests().map(r => r.id)), [3, 5, 6]);
  assert.match(table.requestBanner(), /Responder/);
  assert.match(table.requestBanner(true), /Tirar/);
  assert.match(table.requestBanner(true), /Aliento/);
  assert.throws(() => table.answer(4), /ya no está disponible/);
  table.change('events', { eventType: 'INSERT', new: request(8, null, { targets: ['b'] }) });
  assert.equal(notices.length, 0);
  table.change('events', { eventType: 'INSERT', new: request(9, null, { targets: ['a'] }) });
  assert.deepEqual(notices, ['El DM pide: Percepción']);
});

test('answer usa el helper y entrega habilidad/característica, mínimo y dados limitados a habilidades a RollUI.d20', async () => {
  const ctx = load();
  ctx.R = ctx.Rules;
  ctx.state = {
    ...ctx.Rules.validate(fixture('wizard-3.json')),
    level: 3,
    subclass: 'eloquence',
    bonusDice: [{ id: 'b', kind: 'check', skills: ['persuasion'], die: 6 }],
  };
  ctx.KEY = 'test';
  ctx.view = 'journal';
  ctx.PartyView = { esc: String };
  ctx.Checks = Checks;
  ctx.Cloud = { link: () => ({ characterId: 'a', campaignId: 'table' }) };
  ctx.actions = {};
  ctx.document = { addEventListener() {} };
  ctx.sign = n => '+' + n;
  ctx.esc = String;
  ctx.field = () => '';
  ctx.setTimeout = () => {};
  let html = '',
    submit;
  ctx.modal = (_, body, fn) => {
    html = body;
    submit = fn;
  };
  vm.runInContext(fs.readFileSync(path.join(root, 'rolls-ui.js'), 'utf8'), ctx);
  // Sembrar el feed privado sin exponer una API de producción para tests.
  const source = fs
    .readFileSync(path.join(root, 'table-ui.js'), 'utf8')
    .replace('    openRequests,', '    seed: events => feed = events,\n    openRequests,');
  vm.runInContext(source, ctx);
  const table = vm.runInContext('TableUI', ctx);
  table.seed([
    {
      id: 10,
      kind: 'roll-request',
      created_at: new Date().toISOString(),
      payload: { type: 'skill', id: 'persuasion', label: 'Persuasión' },
    },
  ]);
  table.answer(10);
  assert.match(html, /Lengua de plata/);
  assert.match(html, /bonusOwn-b/);
  assert.equal(typeof submit, 'function');
  const original = vm.runInContext('RollUI.check', ctx);
  let context;
  vm.runInContext('RollUI.check = (s, p) => globalThis.capture(RollUI.checkOptions(s, p))', ctx);
  ctx.capture = p => (context = p);
  table.answer(10);
  assert.equal(context.skill, 'persuasion');
  assert.equal(context.ability, 'cha');
  assert.equal(context.min, 10);
  vm.runInContext('RollUI.check = globalThis.original', Object.assign(ctx, { original }));
});
