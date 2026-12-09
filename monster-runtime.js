/* Monstruos sin ficha: cada criatura del combate es una fila de combatants cuyo secreto (combatant_secrets)
   dice qué bloque usa (monster_id: id del catálogo o id de criatura homebrew «hb-cr-…») y guarda su estado
   en `state` (migración 038): espacios y usos gastados, recargas, acciones legendarias y concentración.
   Con el bloque y el estado se arma una «ficha virtual» en memoria que entienden BoardCore.dmBlockDockModel
   y Combat (combat-engine.js), sin crear filas de characters. Módulo puro compatible con Node y navegador. */
(function (root) {
  'use strict';
  const VERSION = 1;
  const ABILITIES = ['str', 'dex', 'con', 'int', 'wis', 'cha'];
  const SECTION = { action: 'actions', bonus: 'bonus', reaction: 'reactions', legendary: 'legendary' };
  const USE_KEY = /^block-(?:spell|save)-\d{1,3}$/;
  const WORDS = { una: 1, one: 1, dos: 2, two: 2, tres: 3, three: 3, cuatro: 4, four: 4, cinco: 5, five: 5 };
  const clampInt = (n, min, max, fallback = min) => {
    const v = Math.round(Number(n));
    return Number.isFinite(v) ? Math.max(min, Math.min(max, v)) : fallback;
  };
  const record = v => Boolean(v) && typeof v === 'object' && !Array.isArray(v);
  const mod = score => Math.floor(((Number(score) || 10) - 10) / 2);
  const isHomebrewRef = id => /^hb-cr-[a-z0-9]{6,20}$/.test(String(id || ''));
  const spellResourceId = index => 'block-spell-' + index;
  const actionId = index => 'block-save-' + index;

  // ---------- Estado por criatura ----------
  const fresh = (ref = '') => ({
    v: VERSION,
    ref: String(ref || ''),
    slots: Array(9).fill(0),
    uses: {},
    legendary: 0,
    concentration: '',
  });
  // Un estado de otra criatura (el DM cambió el bloque) o de otra versión vuelve a empezar.
  function normalize(state, ref) {
    const s = record(state) ? state : {};
    const key = ref == null ? String(s.ref || '') : String(ref);
    if (s.ref && key && s.ref !== key) return fresh(key);
    return {
      v: VERSION,
      ref: key,
      slots: Array.from({ length: 9 }, (_, i) => clampInt(s.slots?.[i], 0, 99, 0)),
      uses: Object.fromEntries(
        Object.entries(record(s.uses) ? s.uses : {})
          .filter(([k]) => USE_KEY.test(k))
          .map(([k, n]) => [k, clampInt(n, 0, 99, 0)]),
      ),
      legendary: clampInt(s.legendary, 0, 10, 0),
      concentration: typeof s.concentration === 'string' ? s.concentration.slice(0, 100) : '',
    };
  }

  // ---------- Recursos del bloque ----------
  function resources(block) {
    const spells = block?.spellcasting?.spells || [];
    return [
      ...spells.flatMap((sp, index) =>
        String(sp.use || '').endsWith('/day')
          ? [{ id: spellResourceId(index), spellId: sp.id, max: clampInt(sp.use[0], 1, 9, 1), reset: 'long' }]
          : [],
      ),
      ...(block?.saveActions || []).flatMap((a, index) =>
        a.recharge
          ? [
              {
                id: actionId(index),
                name: a.name,
                max: 1,
                recharge: a.recharge,
                reset: a.recharge === '1/day' ? 'long' : 'short',
              },
            ]
          : [],
      ),
    ];
  }

  // Ficha en memoria con la forma que leen dmBlockDockModel, Combat.blockActions y Combat.blockPayment.
  function virtualSheet(block, state, entry = {}) {
    const s = normalize(state, state?.ref);
    return {
      name: entry.name || block?.name || 'Criatura',
      virtual: true,
      monsterId: entry.monsterId || s.ref || '',
      block,
      customSpells: [],
      slotsSpent: [...s.slots],
      extraResources: resources(block).map(r => ({
        id: r.id,
        name: String(r.name || r.spellId || r.id).slice(0, 100),
        max: r.max,
        spent: Math.min(r.max, s.uses[r.id] || 0),
        reset: r.reset,
      })),
      concentration: s.concentration || null,
      hp: entry.hp ?? block?.hp ?? null,
      ac: entry.ac ?? block?.ac ?? null,
      conditions: entry.conditions || [],
    };
  }

  // ---------- Gastar usos ----------
  function slotOptions(block, state, level) {
    const s = normalize(state, state?.ref);
    const max = block?.spellcasting?.slots || [];
    const out = [];
    for (let l = Math.max(1, level); l <= 9; l++) {
      const left = Math.max(0, (max[l - 1] || 0) - s.slots[l - 1]);
      if (left > 0) out.push({ level: l, left, max: max[l - 1] });
    }
    return out;
  }
  // spend(state, block, { spellId, level, slot }) o spend(state, block, { actionId }): devuelve el estado nuevo.
  function spend(state, block, use) {
    const s = normalize(state, state?.ref);
    if (use?.actionId) {
      const index = (block?.saveActions || []).findIndex((_, i) => actionId(i) === use.actionId);
      const a = block?.saveActions?.[index];
      if (!a) throw Error('Esa acción ya no está en el bloque.');
      if (!a.recharge) return s;
      if ((s.uses[use.actionId] || 0) >= 1)
        throw Error(a.recharge === '1/day' ? `${a.name} ya se usó hoy.` : `${a.name} todavía no se recargó.`);
      s.uses[use.actionId] = 1;
      return s;
    }
    const spells = block?.spellcasting?.spells || [];
    const index = spells.findIndex(sp => sp.id === use?.spellId);
    if (index < 0) throw Error('Ese conjuro no está en el bloque de la criatura.');
    const entry = spells[index];
    const level = clampInt(use.level, 0, 9, 0);
    if (entry.use === 'will' || (entry.use === 'slot' && level === 0)) return s;
    if (entry.use.endsWith('/day')) {
      const id = spellResourceId(index);
      const max = clampInt(entry.use[0], 1, 9, 1);
      if ((s.uses[id] || 0) >= max) throw Error('No le quedan usos diarios de ese conjuro.');
      s.uses[id] = (s.uses[id] || 0) + 1;
      return s;
    }
    const slot = clampInt(use.slot ?? level, 1, 9, 1);
    if (slot < level) throw Error('El espacio tiene que ser del nivel del conjuro o mayor.');
    if (!slotOptions(block, s, slot).some(o => o.level === slot)) throw Error(`No quedan espacios de nivel ${slot}.`);
    s.slots[slot - 1] += 1;
    return s;
  }
  // Recarga 5–6 o 6: con la tirada del d6 vuelve a estar disponible.
  function recharge(state, block, id, roll) {
    const s = normalize(state, state?.ref);
    const index = (block?.saveActions || []).findIndex((_, i) => actionId(i) === id);
    const a = block?.saveActions?.[index];
    if (!a || !['4-6', '5-6', '6'].includes(a.recharge)) throw Error('Esa acción no se recarga con dados.');
    const face = clampInt(roll, 1, 6, 1);
    const success = face >= Number(a.recharge[0]);
    if (success) delete s.uses[id];
    return { state: s, success, roll: face, name: a.name };
  }
  // Al empezar su turno: tira las recargas descargadas y recupera las acciones legendarias.
  function startTurn(state, block, rollD6 = () => 1 + Math.floor(Math.random() * 6)) {
    let s = normalize(state, state?.ref);
    const rolls = [];
    (block?.saveActions || []).forEach((a, i) => {
      const id = actionId(i);
      if (!['4-6', '5-6', '6'].includes(a.recharge) || !(s.uses[id] >= 1)) return;
      const r = recharge(s, block, id, rollD6());
      s = r.state;
      rolls.push({ id, name: r.name, roll: r.roll, success: r.success });
    });
    s.legendary = 0;
    return { state: s, rolls };
  }

  // ---------- Acciones legendarias ----------
  const legendaryCost = name => {
    const m = /\((?:cuesta|costs?)\s+(\d+|dos|two|tres|three)\s+(?:acci|action)/i.exec(String(name || ''));
    return m ? WORDS[m[1].toLowerCase()] || clampInt(m[1], 1, 5, 1) : 1;
  };
  function legendaryInfo(block, monster = null) {
    const prose = (block?.legendary || []).map(([name]) => ({ name, cost: legendaryCost(name) }));
    const structured = [...(block?.attacks || []), ...(block?.saveActions || [])]
      .filter(a => a.slot === 'legendary')
      .map(a => ({ name: a.name, cost: legendaryCost(a.name) }));
    const actions = [...prose, ...structured].filter((a, i, all) => all.findIndex(x => x.name === a.name) === i);
    if (!actions.length) return { max: 0, actions: [] };
    const texts = [
      monster?.legendaryNote,
      ...(monster?.traits || []).map(t => (Array.isArray(t) ? t.join(' ') : `${t?.n || ''} ${t?.d || ''}`)),
      ...(block?.traits || []).map(t => t.join(' ')),
    ].join(' ');
    const m =
      /(?:puede\s+(?:realizar|hacer|usar|tomar)|can\s+take)\s+(\d+|una|one|dos|two|tres|three|cuatro|four|cinco|five)\s+(?:acciones\s+legendarias|legendary\s+actions?)/i.exec(
        texts,
      );
    const max = m ? WORDS[m[1].toLowerCase()] || clampInt(m[1], 1, 10, 3) : 3;
    return { max, actions };
  }
  function useLegendary(state, max, cost = 1) {
    const s = normalize(state, state?.ref);
    const n = clampInt(cost, 1, 5, 1);
    if (s.legendary + n > max) throw Error('No le quedan acciones legendarias hasta su próximo turno.');
    s.legendary += n;
    return s;
  }

  // ---------- Concentración ----------
  function concentrate(state, spellId) {
    const s = normalize(state, state?.ref);
    const previous = s.concentration;
    s.concentration = String(spellId || '').slice(0, 100);
    return { state: s, previous: previous && previous !== s.concentration ? previous : '' };
  }

  // ---------- Bloque: catálogo, homebrew y «Basado en» ----------
  // Ajustes a mano por monstruo (monster-wiring-overrides.js): reemplazan lo que el conversor no pudo leer.
  function applyWiring(creature, override) {
    if (!record(override) || !creature) return creature;
    const out = { ...creature };
    for (const key of ['attacks', 'saveActions']) {
      if (Array.isArray(override[key])) out[key] = override[key].map(x => ({ ...x }));
      if (Array.isArray(override[key + 'Add'])) out[key] = [...(out[key] || []), ...override[key + 'Add']];
    }
    if (override.spellcasting === null) out.spellcasting = null;
    else if (record(override.spellcasting))
      out.spellcasting = {
        ability: 'cha',
        dc: 10,
        attack: 2,
        casterLevel: 0,
        slots: Array(9).fill(0),
        spells: [],
        ...(out.spellcasting || {}),
        ...override.spellcasting,
      };
    if (Number.isInteger(override.multiattack)) out.multiattack = override.multiattack;
    if (Number.isInteger(override.legendaryActions)) out.legendaryActions = override.legendaryActions;
    return out;
  }
  // Datos de criatura (forma de Homebrew.clean('creature')) para una entrada del bestiario o una homebrew.
  function creatureFor(monster, deps = {}) {
    const H = deps.Homebrew || root.Homebrew;
    const B = deps.BestiaryBlocks || root.BestiaryBlocks;
    const overrides = deps.overrides || root.MonsterWiringOverrides || {};
    const byId = deps.byId || (id => root.MonsterUI?.byId?.(id));
    if (!monster) return null;
    const data = monster.homebrew?.data;
    if (data && H?.hasCreatureBlock?.(data)) {
      const base = data.base?.id && byId(data.base.id);
      if (base && !base.homebrew && B && H.resolveCreature) {
        const baseCreature = applyWiring(B.toCreature(base), overrides[base.id]);
        return H.resolveCreature(data, baseCreature);
      }
      return data;
    }
    if (data) return null; // criatura homebrew sin bloque (solo texto)
    if (!B) return null;
    return applyWiring(B.toCreature(monster), overrides[monster.id]);
  }
  const cache = new Map();
  function blockFor(monster, deps = {}) {
    if (!monster) return null;
    const hit = cache.get(monster.id);
    if (hit && hit.source === monster && hit.data === monster.homebrew?.data) return hit.block;
    let block = null;
    try {
      const creature = creatureFor(monster, deps);
      const H = deps.Homebrew || root.Homebrew;
      block = creature ? H.blockFor(creature) : null;
      if (block && Number.isInteger(creature.legendaryActions)) block.legendaryActions = creature.legendaryActions;
    } catch {
      block = null; // un bloque que no valida no rompe la pantalla: quedan las acciones en texto
    }
    cache.set(monster.id, { source: monster, data: monster.homebrew?.data, block });
    return block;
  }

  // Secreto de combatant_secrets para una criatura nueva: PG, CA, salvaciones, defensas y estado.
  function profile(monster, block, { hp, ac } = {}) {
    const maxHp = clampInt(hp ?? block?.hp ?? monster?.hp, 1, 99999, 1);
    const ab = block?.ab || monster?.ab || [];
    const saves = Object.fromEntries(ABILITIES.map((k, i) => [k, mod(ab[i])]));
    Object.assign(saves, record(block?.saves) ? block.saves : {});
    let traits = { resist: [], immune: [], vulnerable: [], weapon: [] };
    if (block?.defenses) {
      const d = block.defenses;
      const physical = new Set(['bludgeoning', 'piercing', 'slashing']);
      traits = {
        resist: d.resist.filter(t => !(d.magicBypass && physical.has(t))),
        immune: [...d.immune],
        vulnerable: [...d.vulnerable],
        weapon: d.magicBypass
          ? d.resist
              .filter(t => physical.has(t))
              .map(type => ({ type, kind: 'resist', nonmagical: true, silver: false, adamantine: false }))
          : [],
      };
    } else if (root.Defenses?.monsterTraits && monster) traits = root.Defenses.monsterTraits(monster);
    return {
      hp: maxHp,
      max_hp: maxHp,
      ac: clampInt(ac ?? block?.ac ?? monster?.ac, 0, 40, 10),
      saves,
      monster_id: monster?.id || null,
      damage_traits: traits,
      state: fresh(monster?.id || ''),
    };
  }

  // ---------- Modelo del panel del DM ----------
  function dockModel(block, state, { entry = {}, monster = null, spellById, moveText } = {}) {
    const BC = root.BoardCore;
    const sheet = virtualSheet(block, state, entry);
    const base = BC?.dmBlockDockModel?.(sheet, { spellById, moveText }) || null;
    if (!base) return null;
    const s = normalize(state, state?.ref);
    const legendary = legendaryInfo(block, monster);
    if (Number.isInteger(block?.legendaryActions)) legendary.max = block.legendaryActions;
    const saveActions = base.saveActions.map((a, i) => {
      const raw = block.saveActions[i];
      return {
        ...a,
        rechargeable: ['4-6', '5-6', '6'].includes(raw?.recharge) && a.left === 0,
        area: Boolean(raw?.area),
      };
    });
    return {
      ...base,
      saveActions,
      attacks: base.attacks.map((a, i) => ({ ...a, section: SECTION[block.attacks[i]?.slot] || 'actions' })),
      legendary: { ...legendary, used: s.legendary, left: Math.max(0, legendary.max - s.legendary) },
      concentration: s.concentration,
      sheet,
    };
  }

  root.MonsterRuntime = {
    VERSION,
    isHomebrewRef,
    fresh,
    normalize,
    resources,
    virtualSheet,
    slotOptions,
    spend,
    recharge,
    startTurn,
    legendaryCost,
    legendaryInfo,
    useLegendary,
    concentrate,
    applyWiring,
    creatureFor,
    blockFor,
    profile,
    dockModel,
    clearCache: () => cache.clear(),
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = root.MonsterRuntime;
})(typeof window === 'undefined' ? globalThis : window);
