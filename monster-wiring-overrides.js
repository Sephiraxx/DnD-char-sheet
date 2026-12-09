/* Ajustes a mano para monstruos del bestiario que el conversor (bestiary-blocks.js) no lee bien.
   Clave: id del monstruo (el mismo de MonsterData / OfficialMonsterData). Lo usa MonsterRuntime.creatureFor
   después de BestiaryBlocks.toCreature, y tools/check-monster-wiring.js lo aplica al medir la cobertura.
   Campos (todos opcionales; con la forma de Homebrew.clean('creature')):
     attacks / attacksAdd: [{ name, kind: 'melee'|'ranged', atk, reach, range: [n, n]|null, dmg: [['2d6+4','cortante']], magical, slot }]
     saveActions / saveActionsAdd: [{ name, ability, dc, onSave: 'half'|'none', dmg, area: { kind, feet, width, height, self }, fx, recharge: ''|'4-6'|'5-6'|'6'|'1/day', slot }]
     spellcasting: { ability, dc, attack, casterLevel, slots: [9 números], spells: [{ id, use: 'slot'|'will'|'1/day'|'2/day'|'3/day' }] } o null
     multiattack: número de ataques por acción · legendaryActions: acciones legendarias por ronda
     reviewed: true cuando se revisó y no hace falta nada más (el informe lo cuenta como resuelto)
     note: texto libre para quien revise
   Las claves «…Add» suman a lo leído; las otras lo reemplazan. */
(function (root) {
  'use strict';
  root.MonsterWiringOverrides = {};
  if (typeof module !== 'undefined' && module.exports) module.exports = root.MonsterWiringOverrides;
})(typeof window === 'undefined' ? globalThis : window);
