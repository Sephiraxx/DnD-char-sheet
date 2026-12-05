#!/usr/bin/env node
/* Informe de cobertura del conversor bestiary-blocks.js sobre SRD + monstruos oficiales. */
const { load, LOGIC } = require('../test/load');

const ctx = load([...LOGIC, 'monsters-data.js', 'bestiary-blocks.js', 'friendly-npcs.js']);
const { BestiaryBlocks, Homebrew, FriendlyNPC, Rules, MonsterData, OfficialMonsterData } = ctx;

const srd = MonsterData || [];
const official = OfficialMonsterData?.monsters || [];
const groups = [
  ['SRD', srd],
  ['Oficiales', official],
  ['Total', [...srd, ...official]],
];

const normSpell = s =>
  String(s || '')
    .replace(/\u00ad/g, '')
    .normalize('NFD')
    .replace(/\p{Mark}/gu, '')
    .toLowerCase()
    .replace(/[\u2018\u2019\u02bc`]/g, "'")
    .replace(/\s+/g, ' ')
    .trim();

const spellEntries = (() => {
  const seen = new Set();
  const out = [];
  for (const sp of Rules.allSpells({ customSpells: [] })) {
    for (const raw of [sp.name, sp.english]) {
      const name = normSpell(raw);
      if (!name || seen.has(name)) continue;
      seen.add(name);
      const esc = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      out.push({ name, id: sp.id, re: new RegExp(`(?:^|[^a-z0-9'])${esc}(?:$|[^a-z0-9'])`, 'i') });
    }
  }
  return out.sort((a, b) => b.name.length - a.name.length);
})();

const SC_NAME_RE = /lanzamiento de conjuros|spellcasting/i;
const PARSED_HEAD_RE =
  /^[-•*]?\s*(?:trucos?|cantrips?|a\s+voluntad|at\s+will|\d+\s*(?:each\s*\/\s*day|\/\s*(?:dia|day)(?:\s+(?:each|cada\s+uno|c\/u))?)|(?:nivel|level)\s*\d+|\d+(?:st|nd|rd|th)(?:\s*[-–]\s*\d+(?:st|nd|rd|th))?\s+level)(?:\s*\([^)]*\))?$/i;
const INLINE_LIST_SEG_RE =
  /(?=(?:At\s+will|A\s+voluntad|Trucos?(?:\s*\([^)]*\))?|Cantrips?(?:\s*\([^)]*\))?|(?:Nivel|Level)\s*\d+(?:\s*\([^)]*\))?|\d+(?:st|nd|rd|th)(?:\s*[-–]\s*\d+(?:st|nd|rd|th))?\s+level(?:\s*\([^)]*\))?|\d+\s*(?:each\s*\/\s*day|\/\s*(?:day|d[ií]a)(?:\s+(?:each|cada\s+uno|c\/u))?))\s*:)/i;
const CAST_CLAUSE_RE =
  /(?:can(?:\s+innately)?\s+cast|casts|puede\s+lanzar(?:\s+de\s+forma\s+innata)?|lanza)\s+([^.;:\n]+)/gi;
const GENERIC_CAST_RE =
  /^(?:one of )?the following|^estos conjuros|^de forma innata estos|^los siguientes|^a spell|^un conjuro|^spells\b|^conjuros\b|^these spells|^it\b/i;
const OTHER_LIST_LINE_RE =
  /^\s*(?:At\s+will|A\s+voluntad|\d+\s*(?:each\s*)?\/\s*(?:day|d[ií]a)(?:\s+(?:each|cada\s+uno|c\/u))?)\s*:\s*\S|lanzamiento\s+de\s+conjuros\s+innato/i;

function isParsedListLine(line) {
  const colon = line.indexOf(':');
  if (colon < 0) return false;
  const h = normSpell(line.slice(0, colon));
  return PARSED_HEAD_RE.test(h);
}

function findMissedProseSpells(prose, parsedIds) {
  const clean = normSpell(prose);
  const hits = [];
  const seen = new Set();
  let m;
  CAST_CLAUSE_RE.lastIndex = 0;
  while ((m = CAST_CLAUSE_RE.exec(clean))) {
    const clause = m[1].trim();
    if (GENERIC_CAST_RE.test(clause)) continue;
    for (const sp of spellEntries) {
      if (parsedIds.has(sp.id) || seen.has(sp.id)) continue;
      if (sp.re.test(clause)) {
        seen.add(sp.id);
        hits.push({ spell: sp.name, id: sp.id, clause: clause.slice(0, 90) });
      }
    }
  }
  return hits;
}

const unmatchedSpells = new Map();
const unmatchedAreas = [];
const validationFailures = [];
const unparsedSpellLines = [];
const scProseMissed = [];
const otherTraitSpellLists = [];
const otherTraitProseSpells = [];

let totalSpellsMatched = 0;
let totalSpellsUnmatched = 0;
let totalAreaParsed = 0;
let totalAreaUnparsed = 0;
let qualifyingWithMini = 0;
let totalQualifying = 0;

for (const [label, list] of groups) {
  let qualifying = 0;
  let withSpells = 0;
  let withArea = 0;
  let withBoth = 0;

  for (const m of list) {
    const spRes = BestiaryBlocks.parseSpellcasting(m);
    const areaRes = BestiaryBlocks.parseSaveActions(m);
    const hasSp = Boolean(spRes.spellcasting);
    const hasArea = areaRes.actions.length > 0;
    const q = hasSp || hasArea;
    if (q) {
      qualifying++;
      if (hasSp) withSpells++;
      if (hasArea) withArea++;
      if (hasSp && hasArea) withBoth++;
    }
    if (label === 'Total') {
      totalSpellsMatched += spRes.matched.length;
      totalSpellsUnmatched += spRes.unmatched.length;
      for (const name of spRes.unmatched) unmatchedSpells.set(name, (unmatchedSpells.get(name) || 0) + 1);
      if (spRes.unparsedLines?.length) unparsedSpellLines.push(...spRes.unparsedLines);

      const parsedIds = new Set((spRes.spellcasting?.spells || []).map(s => s.id));
      const allTraitsAndActions = [
        ...(m.traits || []).map(t => (Array.isArray(t) ? t : [t.n, t.d])),
        ...(m.actions || []).map(a => [a.n, a.d]),
      ];
      for (const [tName, tText] of allTraitsAndActions) {
        if (!tText) continue;
        if (SC_NAME_RE.test(tName || '')) {
          const proseLines = String(tText)
            .split('\n')
            .map(l => l.trim())
            .filter(l => l && !l.startsWith('*') && !isParsedListLine(l))
            .map(l => l.split(INLINE_LIST_SEG_RE)[0]);
          for (const hit of findMissedProseSpells(proseLines.join(' '), parsedIds)) {
            scProseMissed.push({ monsterId: m.id, trait: tName, ...hit });
          }
        } else {
          for (const line of String(tText).split('\n')) {
            const trimmed = line.trim();
            if (trimmed && OTHER_LIST_LINE_RE.test(trimmed)) {
              otherTraitSpellLists.push({ monsterId: m.id, trait: tName, line: trimmed.slice(0, 140) });
              break;
            }
          }
          if (!/^familiar$/i.test((tName || '').trim())) {
            for (const hit of findMissedProseSpells(tText, parsedIds)) {
              otherTraitProseSpells.push({ monsterId: m.id, trait: tName, ...hit });
            }
          }
        }
      }

      totalAreaParsed += areaRes.actions.length;
      totalAreaUnparsed += areaRes.unmatched.length;
      unmatchedAreas.push(...areaRes.unmatched);
      if (q) {
        totalQualifying++;
        const mini = BestiaryBlocks.resolveMini(m);
        if (mini) qualifyingWithMini++;
        try {
          const creature = BestiaryBlocks.toCreature(m);
          const block = Homebrew.blockFor(creature);
          const sheet = FriendlyNPC.fromBlock(block, { name: m.name });
          Rules.validate(sheet);
        } catch (err) {
          validationFailures.push({ id: m.id, name: m.name, error: err.message });
        }
      }
    }
  }
  console.log(
    `${label}: ${list.length} monstruos · califican ${qualifying} (${((100 * qualifying) / list.length).toFixed(1)}%) · conjuros ${withSpells} · áreas ${withArea} · ambos ${withBoth}`,
  );
}

const totalSp = totalSpellsMatched + totalSpellsUnmatched;
console.log(
  `\nConjuros: ${totalSpellsMatched} emparejados, ${totalSpellsUnmatched} sin emparejar (${totalSp ? ((100 * totalSpellsMatched) / totalSp).toFixed(2) : '0'}%)`,
);
const topUnmatched = [...unmatchedSpells.entries()].sort((a, b) => b[1] - a[1]).slice(0, 30);
console.log('Top 30 conjuros sin emparejar:', topUnmatched.length ? topUnmatched : '(ninguno)');

console.log(`\nLíneas de conjuros no parseadas (en rasgos Spellcasting): ${unparsedSpellLines.length}`);
for (const u of unparsedSpellLines.slice(0, 20)) console.log(`  - [${u.monsterId}] ${u.trait}: ${u.line}`);
console.log(`Conjuros mencionados en prosa (Spellcasting) fuera de lista: ${scProseMissed.length}`);
for (const u of scProseMissed.slice(0, 20)) {
  console.log(`  - [${u.monsterId}] ${u.trait}: ${u.spell} (${u.id}) <- "${u.clause}"`);
}
console.log(`Listas de conjuros en otros rasgos (no Spellcasting): ${otherTraitSpellLists.length}`);
for (const u of otherTraitSpellLists.slice(0, 20)) console.log(`  - [${u.monsterId}] ${u.trait}: ${u.line}`);
console.log(`Conjuros en prosa de otros rasgos (sin lista): ${otherTraitProseSpells.length}`);
for (const u of otherTraitProseSpells.slice(0, 20)) {
  console.log(`  - [${u.monsterId}] ${u.trait}: ${u.spell} (${u.id}) <- "${u.clause}"`);
}

const totalAreas = totalAreaParsed + totalAreaUnparsed;
console.log(
  `\nAcciones de área con salvación: ${totalAreaParsed} convertidas, ${totalAreaUnparsed} sin convertir (${totalAreas ? ((100 * totalAreaParsed) / totalAreas).toFixed(2) : '0'}%)`,
);
console.log('Ejemplos sin convertir (hasta 20):');
for (const u of unmatchedAreas.slice(0, 20)) console.log(`  - [${u.monsterId}] ${u.name}: ${u.text}`);

console.log(
  `\nMiniatura resuelta en calificantes: ${qualifyingWithMini} / ${totalQualifying} (${totalQualifying ? ((100 * qualifyingWithMini) / totalQualifying).toFixed(1) : '0'}%)`,
);
console.log(
  `Errores de validación (toCreature -> blockFor -> fromBlock -> Rules.validate): ${validationFailures.length}`,
);
for (const f of validationFailures.slice(0, 20)) console.log(`  ! [${f.id}] ${f.name}: ${f.error}`);
process.exitCode = validationFailures.length ? 1 : 0;
