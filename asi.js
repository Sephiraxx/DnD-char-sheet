/* Mejoras de característica: registro por clase y cambio atómico, también para fichas anteriores. */
(function (root) {
  'use strict';
  const clone = s => structuredClone(s),
    key = p => p.classId + ':' + p.classLevel,
    featName = id => root.Catalog.feats.find(f => f.id === id)?.name || id;
  function slots(s) {
    const records = s.progression.asiPicks || [],
      feats = [...s.progression.learnedFeats],
      drop = id => {
        const i = feats.indexOf(id);
        if (i >= 0) feats.splice(i, 1);
      };
    (s.progression.bonusFeats || []).forEach(drop);
    for (const p of records) if (p.kind === 'feat') drop(p.feat);
    const origins = new Set(root.Grants?.originFeats(s) || []);
    const legacy = feats.filter(id => !origins.has(id));
    return root.Classes.views(s).flatMap(v =>
      root.Classes.asiLevels(v)
        .filter(l => l <= v.level)
        .map(classLevel => {
          const slot = { classId: v.classId || 'bard', classLevel },
            record = records.find(p => key(p) === key(slot));
          if (record) return { ...record, recorded: true };
          const feat = legacy.shift();
          return { ...slot, kind: feat ? 'feat' : 'scores', ...(feat ? { feat } : {}), recorded: false };
        }),
    );
  }
  function label(p) {
    if (p.kind === 'feat') return featName(p.feat);
    if (!p.a1 || !p.a2) return '+2 a características (sin registro)';
    return p.a1 === p.a2
      ? '+2 ' + root.Rules.attrs[p.a1]
      : '+1 ' + root.Rules.attrs[p.a1] + ', +1 ' + root.Rules.attrs[p.a2];
  }
  // Solo los aumentos de origen que se pueden determinar sin adivinar elecciones anteriores.
  function floors(s) {
    const out = Object.fromEntries(Object.keys(root.Rules.attrs).map(k => [k, 8]));
    for (const [kind, id] of [
      ['races', s.raceId],
      ['backgrounds', s.backgroundId],
    ]) {
      const origin = root.CampaignData[kind].find(x => x.id === id);
      for (const row of origin?.ability || [])
        for (const k of Object.keys(out)) if (Number.isInteger(row[k])) out[k] += row[k];
    }
    return out;
  }
  function undo(s, selected, oldScores = {}) {
    const slot = slots(s).find(p => key(p) === key(selected));
    if (!slot) throw Error('Esa mejora todavía no corresponde a tu nivel de clase.');
    const next = clone(s);
    if (slot.kind === 'feat') root.FeatFX.onRemove(next, slot.feat, false, key(slot));
    else {
      const points = slot.recorded ? slot : oldScores,
        floor = floors(s);
      for (const a of [points.a1, points.a2]) {
        if (!Object.hasOwn(next.abilities, a))
          throw Error('Indicá qué características recibieron los dos puntos originales.');
        if (--next.abilities[a] < floor[a])
          throw Error(
            `${root.Rules.attrs[a]} no puede quedar por debajo de ${floor[a]}: mínimo 8 más los aumentos de raza y trasfondo que se pueden determinar. Revisá dónde pusiste los puntos originales.`,
          );
      }
    }
    return next;
  }
  function warnings(s, slot) {
    if (slot.kind !== 'feat') return [];
    const id = slot.feat,
      pick = s.progression.featChoices?.[id] || {},
      spells = new Set([
        ...(root.FeatData[id]?.spells || []),
        ...(pick.cantrips || []),
        ...(pick.spell ? [pick.spell] : []),
        ...(root.Grants?.spells(s)
          .filter(g => g.sourceKey === 'feat:' + id)
          .map(g => g.id) || []),
      ]);
    const messages = [];
    if (spells.size || root.FeatFX.manualList(id).some(t => /conjuro|truco|ritual/i.test(t)))
      messages.push(
        'Revisá los conjuros que agregaste a mano' +
          (spells.size
            ? ': ' + [...spells].map(id => root.Catalog.spells.find(sp => sp.id === id)?.name || id).join(', ')
            : ' por ' + featName(id)) +
          '. No se quitan del repertorio ni de Extras automáticamente.',
      );
    if (!pick.gains && (pick.skills?.length || root.FeatData[id]?.skills?.fixed?.length))
      messages.push('Esta dote no tiene registro de efectos: revisá las competencias si también venían de otro rasgo.');
    return messages;
  }
  function plan(s, selected, choice, picks = {}, oldScores = {}) {
    const slot = slots(s).find(p => key(p) === key(selected)),
      next = undo(s, selected, oldScores);
    const record = { classId: slot.classId, classLevel: slot.classLevel, kind: choice.kind };
    if (choice.kind === 'scores') {
      for (const a of [choice.a1, choice.a2]) {
        if (!Object.hasOwn(next.abilities, a)) throw Error('Elegí las dos mejoras.');
        if (++next.abilities[a] > 20 || root.Rules.scores(next)[a] > 20)
          throw Error('Ninguna característica puede pasar de 20.');
      }
      Object.assign(record, { a1: choice.a1, a2: choice.a2 });
    } else if (choice.kind === 'feat') {
      const f = root.Catalog.feats.find(f => f.id === choice.feat);
      if (!f || !root.Campaign.enabled(next, f)) throw Error('Elegí una dote de los libros habilitados.');
      if (!f.repeatable && (root.Grants?.feats(next) || next.progression.learnedFeats).includes(f.id))
        throw Error('Ya tenés esa dote.');
      if (!choice.reviewed) throw Error('Revisá los requisitos de la dote con tu DM.');
      root.FeatFX.checkPicks(f.id, next, picks);
      record.feat = f.id;
      next.progression.asiPicks = [...(next.progression.asiPicks || []).filter(p => key(p) !== key(slot)), record];
      next.progression.learnedFeats.push(f.id);
      root.FeatFX.onGain(next, f.id, picks);
      next.features.push({ name: f.name, text: 'Dote: ' + (choice.featNotes || '') });
    } else throw Error('Elegí una mejora o una dote.');
    next.progression.asiPicks = [...(next.progression.asiPicks || []).filter(p => key(p) !== key(slot)), record];
    const history = `Cambio de mejora en nivel ${slot.classLevel} (${root.ClassData.classes[slot.classId].name}): ${label(slot)} → ${label(record)}`;
    next.levelHistory.push({ level: root.Rules.totalLevel(next), note: history });
    next.levelHistory = next.levelHistory.slice(-20);
    const changes = Object.keys(root.Rules.attrs)
      .filter(k => s.abilities[k] !== next.abilities[k])
      .map(k => `${root.Rules.attrs[k]}: ${s.abilities[k]} → ${next.abilities[k]}`);
    for (const [field, title] of [
      ['proficiencies', 'Habilidades'],
      ['expertise', 'Pericias'],
    ]) {
      const name = k => root.Rules.skills.find(x => x[0] === k)?.[1] || k,
        lost = (s[field] || []).filter(k => !(next[field] || []).includes(k)),
        gained = (next[field] || []).filter(k => !(s[field] || []).includes(k));
      if (lost.length || gained.length)
        changes.push(
          `${title}: ${lost.map(k => '−' + name(k)).join(', ') || 'sin pérdidas'} → ${gained.map(k => '+' + name(k)).join(', ') || 'sin ganancias'}`,
        );
    }
    return { next: root.Rules.validate(next), history, changes, warnings: warnings(s, slot) };
  }
  root.ASI = { slots, label, floors, undo, plan };
})(typeof window !== 'undefined' ? window : globalThis);
