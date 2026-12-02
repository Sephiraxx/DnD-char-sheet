/* Caras compartidas y preparación del tiro, independientes del reloj y del navegador. */
(function (root) {
  'use strict';
  const faces = (die, rolls) => rolls.map(v => ({ die, v }));
  function d20(rolls, kept) {
    const index = rolls.indexOf(kept);
    return faces(20, rolls).map((d, i) => (index !== -1 && i !== index ? { ...d, dropped: true } : d));
  }
  const parts = groups => groups.flatMap(p => faces(p.sides, p.rolls));
  const partTypes = groups => groups.flatMap(p => p.rolls.map(() => p.type || p.label || ''));
  const groups = (formula, multiplier = 1) =>
    [...String(formula || '').matchAll(/(\d+)d(\d+)/g)].map(([, n, die]) => [Number(n) * multiplier, Number(die)]);

  // Los formularios físicos de daño guardan una suma. Solo identifica una cara si hubo un único dado.
  function physical(groups, total) {
    const [[count, die] = []] = groups;
    return groups.length === 1 && count === 1 && Number.isInteger(total) && total >= 1 && total <= die
      ? [{ die, v: total }]
      : [];
  }

  const d20Label =
    /^(?:ataque\b|salvaci[oó]n\b|concentraci[oó]n\b|iniciativa\b|prueba\b|fuerza|destreza|constituci[oó]n|inteligencia|sabidur[ií]a|carisma|acrobacias|atletismo|arcanos|engaño|historia|interpretaci[oó]n|intimidaci[oó]n|investigaci[oó]n|juego de manos|medicina|naturaleza|percepci[oó]n|perspicacia|persuasi[oó]n|religi[oó]n|sigilo|supervivencia|trato con animales)/i;
  function fromEvent(ev, request) {
    const p = ev.payload || {};
    if (Array.isArray(p.dice)) return p.dice;
    if (!Array.isArray(p.rolls)) return [];
    const checked =
      ['attack', 'initiative', 'roll-response', 'creature-save-result'].includes(ev.kind) ||
      request?.kind === 'area-save' ||
      Number.isInteger(p.natural) ||
      d20Label.test(p.label || '');
    if (!checked) return [];
    return d20(p.rolls, p.natural ?? p.total - (p.bonus || 0));
  }

  function plan(ev, request) {
    const p = ev.payload || {};
    const list = fromEvent(ev, request).flatMap((d, i) => {
      if (!d || ![4, 6, 8, 10, 12, 20, 100].includes(d.die) || !Number.isInteger(d.v) || d.v < 1 || d.v > d.die)
        return [];
      const type = p.diceTypes?.[i] || p.damageType;
      const die = type ? { ...d, type } : d;
      if (d.die !== 100) return [die];
      const tens = Math.floor((d.v % 100) / 10),
        units = d.v % 10;
      return [
        { ...die, die: 10, v: tens * 10, percentile: true },
        { ...die, die: 10, v: units, percentileUnits: true },
      ];
    });
    let seed = 2166136261;
    for (const ch of String(ev.id)) seed = Math.imul(seed ^ ch.charCodeAt(0), 16777619);
    const dice = list.slice(0, 12);
    return { dice, extra: list.length - dice.length, seed: seed >>> 0 };
  }

  const api = { faces, d20, parts, partTypes, groups, physical, fromEvent, plan };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.RollDice = api;
})(globalThis);
