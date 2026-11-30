/* Pedidos de pruebas: destinatarios compatibles con eventos anteriores y resumen para el DM. */
const Checks = (() => {
  'use strict';
  function targets(request, id) {
    return (
      (!request.target_character || request.target_character === id) &&
      (!request.payload?.targets || request.payload.targets.includes(id))
    );
  }
  function summary(request, feed, characters) {
    const p = request.payload,
      replies = new Map();
    // El feed llega del más nuevo al más viejo: una respuesta por personaje.
    for (const e of feed)
      if (e.kind === 'roll-response' && e.payload.requestId === request.id && !replies.has(e.payload.characterId))
        replies.set(e.payload.characterId, e.payload);
    const rows = characters
      .filter(c => targets(request, c.id))
      .map(c => {
        const response = replies.get(c.id),
          success = response && p.dc != null ? response.total >= p.dc : null;
        const natural = response?.natural ?? (response?.rolls?.length === 1 ? response.rolls[0] : null);
        return {
          id: c.id,
          name: c.name,
          response,
          success,
          text: response
            ? `${response.total}${success === null ? '' : success ? ' ✓' : ' ✗'}${natural === 20 || natural === 1 ? ' · nat ' + natural : ''}${response.physical ? ' · físico' : ''}`
            : 'esperando…',
        };
      });
    const successes = rows.filter(r => r.success === true).length;
    const group =
      p.dc != null && rows.length >= 2
        ? successes >= Math.ceil(rows.length / 2)
          ? 'superada'
          : rows.some(r => !r.response)
            ? 'esperando…'
            : 'fallida'
        : null;
    return { rows, group };
  }
  const normalize = s =>
    String(s)
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .trim();
  function creatureOptions(monster, entry, rules) {
    const abilities = Object.keys(rules.attrs);
    const mod = id => (monster ? Math.floor(((monster.ab?.[abilities.indexOf(id)] ?? 10) - 10) / 2) : 0);
    const listed = (line, names) => {
      for (const part of String(line || '').split(/[,;]/)) {
        const match = /^\s*(.*?)\s*([+−-]\s*\d+)\s*$/.exec(part);
        if (match && names.some(n => normalize(n) === normalize(match[1])))
          return Number(match[2].replace(/\s/g, '').replace('−', '-'));
      }
      return null;
    };
    const shorts = {
      str: ['FUE', 'STR'],
      dex: ['DES', 'DEX'],
      con: ['CON'],
      int: ['INT'],
      wis: ['SAB', 'WIS'],
      cha: ['CAR', 'CHA'],
    };
    return [
      ...(monster
        ? rules.skills.map(([id, label, ability]) => ({
            type: 'skill',
            id,
            label,
            ability,
            skill: id,
            kind: 'check',
            bonus: listed(monster.skills, [label, id]) ?? mod(ability),
          }))
        : []),
      ...abilities.map(id => ({
        type: 'ability',
        id,
        ability: id,
        kind: 'check',
        label: 'Prueba de ' + rules.attrs[id],
        bonus: mod(id),
      })),
      ...abilities.map(id => ({
        type: 'save',
        id,
        ability: id,
        kind: 'save',
        label: 'Salvación de ' + rules.attrs[id],
        bonus:
          (monster ? listed(monster.saves, [rules.attrs[id], ...shorts[id]]) : null) ?? entry.saves?.[id] ?? mod(id),
      })),
    ];
  }
  return { targets, summary, creatureOptions };
})();
if (typeof module !== 'undefined') module.exports = Checks;
