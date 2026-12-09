#!/usr/bin/env node
/* Cobertura del motor de monstruos sin ficha (monster-runtime.js) sobre todo el bestiario: SRD + oficiales.
   Para cada monstruo mide qué puede usar el panel del DM (ataques con bonificador y daño, acciones con
   salvación con CD y área, conjuros con id de la app, recargas y acciones legendarias) y qué no se pudo leer.
   Aplica monster-wiring-overrides.js antes de medir: un monstruo arreglado ahí deja de figurar como pendiente.

   Uso: node tools/check-monster-wiring.js [--out ruta.json] [--only id1,id2] [--quiet]
   Escribe tools/monster-wiring-report.json (generado, no se versiona) e imprime el resumen. */
const fs = require('fs');
const path = require('path');
const { load, LOGIC } = require('../test/load');

const args = process.argv.slice(2);
const flag = name => {
  const i = args.indexOf(name);
  return i >= 0 ? args[i + 1] : null;
};
const out = path.resolve(flag('--out') || path.join(__dirname, 'monster-wiring-report.json'));
const only = flag('--only') ? new Set(flag('--only').split(',')) : null;

const ctx = load([
  ...LOGIC,
  'monsters-data.js',
  'bestiary-blocks.js',
  'monster-wiring-overrides.js',
  'monster-wiring/overrides-01.js',
  'monster-wiring/overrides-02.js',
  'monster-wiring/overrides-03.js',
  'monster-wiring/overrides-04.js',
  'monster-wiring/overrides-05.js',
  'monster-wiring/overrides-06.js',
  'monster-wiring/overrides-07.js',
  'monster-wiring/overrides-08.js',
  'monster-runtime.js',
]);
const { BestiaryBlocks: B, MonsterRuntime: R, Homebrew: H, MonsterWiringOverrides: overrides } = ctx;

const srd = (ctx.MonsterData || []).map(m => ({ ...m, origin: 'SRD' }));
const official = (ctx.OfficialMonsterData?.monsters || []).map(m => ({ ...m, origin: 'Oficial' }));
B.normalizeBestiary(srd);
B.normalizeBestiary(official);
const all = [...srd, ...official].filter(m => !only || only.has(m.id));
const byId = new Map(all.map(m => [m.id, m]));

const SECTIONS = ['actions', 'bonus', 'reactions', 'legendary'];
const MULTI = /^(?:ataque m[uú]ltiple|multiattack)\b/i;
const RECHARGE = /recarg|recharg|\b1\s*\/\s*(?:d[ií]a|day)\b/i;
const SPELLCASTING = /lanzamiento de conjuros|spellcasting/i;
const clip = (s, n = 140) =>
  String(s || '')
    .replace(/\s+/g, ' ')
    .slice(0, n);

function check(monster) {
  const override = overrides[monster.id] || null;
  const raw = SECTIONS.flatMap(sec => (monster[sec] || []).map(a => ({ ...a, sec })));
  let creature = null;
  let blockError = '';
  let block = null;
  try {
    creature = R.creatureFor(monster, { byId: id => byId.get(id) });
    block = H.blockFor(creature);
  } catch (err) {
    blockError = err.message;
  }
  const attackNames = new Set((creature?.attacks || []).map(a => a.name));
  const saveNames = new Set((creature?.saveActions || []).map(a => a.name));
  const name = a => clip(a.n, 120);

  // Ataques: acciones con bonificador al ataque.
  const rawAttacks = raw.filter(a => a.atk !== undefined);
  const attackFails = rawAttacks
    .filter(a => !attackNames.has(name(a)))
    .map(a => ({
      name: a.n,
      section: a.sec,
      why: a.dmg?.length ? 'distancia o daño sin leer' : 'sin daño',
      text: clip(a.d),
    }));

  // Salvaciones: acciones con CD (fuera de los ataques que además piden salvación).
  const rawSaves = raw.filter(a => a.atk === undefined && Array.isArray(B.resolveActionSave(a).dc));
  // Las salvaciones sin daño (miedo, hechizar…) se piden con «Pedir salvación» desde el texto: no son pendientes.
  const saveDamage = a => {
    const { saveDmg } = B.resolveActionSave(a);
    return (saveDmg !== undefined ? saveDmg : a.dmg) || [];
  };
  const effectSaves = rawSaves.filter(a => !saveNames.has(name(a)) && !saveDamage(a).length);
  const saveFails = rawSaves
    .filter(a => !saveNames.has(name(a)) && saveDamage(a).length)
    .map(a => ({
      name: a.n,
      section: a.sec,
      why: !B.parseArea(a.d) ? 'área sin leer' : 'daño sin leer',
      text: clip(a.d),
    }));

  // Conjuros.
  const hasSpellTrait = [...(monster.traits || []), ...(monster.actions || [])].some(t =>
    SPELLCASTING.test(Array.isArray(t) ? t[0] : t?.n || ''),
  );
  const parsed = hasSpellTrait
    ? B.parseSpellcasting(monster)
    : { spellcasting: null, unmatched: [], unparsedLines: [] };
  const spells = creature?.spellcasting?.spells || [];

  // Recargas: acciones con recarga en el nombre que no quedaron como acción con salvación recargable.
  const rechargeRaw = raw.filter(a => RECHARGE.test(`${a.n || ''} ${a.english || ''}`));
  const recharged = new Set((creature?.saveActions || []).filter(a => a.recharge).map(a => a.name));
  const rechargeFails = rechargeRaw
    .filter(a => !recharged.has(name(a)) && (a.atk !== undefined || saveDamage(a).length || a.dmg?.length))
    .map(a => ({ name: a.n, section: a.sec, text: clip(a.d) }));

  const legendary = block ? R.legendaryInfo(block, monster) : { max: 0, actions: [] };
  const issues = {
    ...(blockError ? { blockError } : {}),
    ...(attackFails.length ? { attacks: attackFails } : {}),
    ...(saveFails.length ? { saves: saveFails } : {}),
    ...(hasSpellTrait && !spells.length ? { spellcasting: 'sin conjuros leídos' } : {}),
    ...(parsed.unmatched.length ? { unmatchedSpells: [...new Set(parsed.unmatched)] } : {}),
    ...(parsed.unparsedLines.length ? { unparsedSpellLines: parsed.unparsedLines.map(l => l.line) } : {}),
    ...(rechargeFails.length ? { recharge: rechargeFails } : {}),
  };
  const reviewed = override?.reviewed === true;
  const pending = Object.keys(issues).length > 0 && !reviewed;
  return {
    id: monster.id,
    name: monster.name,
    english: monster.english || '',
    origin: monster.origin,
    source: monster.source || monster.book || 'SRD 5.1',
    cr: monster.cr,
    status: blockError ? 'fail' : pending ? 'partial' : 'ok',
    override: Boolean(override),
    reviewed,
    usable: {
      attacks: `${creature?.attacks?.length || 0}/${rawAttacks.length}`,
      multiattack: creature?.multiattack || 1,
      saveActions: `${creature?.saveActions?.length || 0}/${rawSaves.length - effectSaves.length}`,
      effectSaves: effectSaves.length,
      spells: spells.length,
      slots: (creature?.spellcasting?.slots || []).join(',') || '',
      recharge: [...recharged].length,
      legendary: legendary.actions.length ? `${legendary.actions.length} acciones · ${legendary.max}/ronda` : '',
    },
    ...(pending || blockError ? { issues } : {}),
  };
}

const rows = all.map(check);
const count = (list, fn) => list.filter(fn).length;
const summary = {
  generated: new Date().toISOString(),
  monsters: rows.length,
  ok: count(rows, r => r.status === 'ok'),
  partial: count(rows, r => r.status === 'partial'),
  fail: count(rows, r => r.status === 'fail'),
  withOverrides: count(rows, r => r.override),
  issues: {
    blockError: count(rows, r => r.issues?.blockError),
    attacks: count(rows, r => r.issues?.attacks),
    saves: count(rows, r => r.issues?.saves),
    spellcasting: count(rows, r => r.issues?.spellcasting),
    unmatchedSpells: count(rows, r => r.issues?.unmatchedSpells),
    unparsedSpellLines: count(rows, r => r.issues?.unparsedSpellLines),
    recharge: count(rows, r => r.issues?.recharge),
  },
  usable: {
    attacks: rows.reduce((n, r) => n + Number(r.usable.attacks.split('/')[0]), 0),
    saveActions: rows.reduce((n, r) => n + Number(r.usable.saveActions.split('/')[0]), 0),
    spellcasters: count(rows, r => r.usable.spells > 0),
    legendary: count(rows, r => r.usable.legendary),
  },
};
fs.writeFileSync(out, JSON.stringify({ summary, monsters: rows }, null, 1) + '\n');
if (!args.includes('--quiet')) {
  console.log(
    `Monstruos: ${summary.monsters} · completos ${summary.ok} · con pendientes ${summary.partial} · sin bloque ${summary.fail}`,
  );
  console.log(
    `Pendientes: ataques ${summary.issues.attacks} · salvaciones ${summary.issues.saves} · conjuros sin leer ${summary.issues.spellcasting} · conjuros sin id ${summary.issues.unmatchedSpells} · líneas de conjuros ${summary.issues.unparsedSpellLines} · recargas ${summary.issues.recharge} · bloque inválido ${summary.issues.blockError}`,
  );
  console.log(
    `Usable: ${summary.usable.attacks} ataques · ${summary.usable.saveActions} acciones con salvación · ${summary.usable.spellcasters} lanzadores · ${summary.usable.legendary} con legendarias`,
  );
  console.log('Informe: ' + path.relative(process.cwd(), out));
}
module.exports = { check };
