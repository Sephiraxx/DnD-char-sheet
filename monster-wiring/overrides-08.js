/* Ajustes de cableado de monstruos, lote 08 (ver monster-wiring-overrides.js para el formato). */
(function (root) {
  'use strict';
  Object.assign(root.MonsterWiringOverrides, {
    'book-644d5e63cd8fd7de-portavoz-del-cadalso': {
      saveActionsAdd: [
        {
          name: 'Suffering Echoes',
          ability: 'wis',
          dc: 15,
          onSave: 'none',
          dmg: [['3d12', 'psíquico']],
          area: null,
          recharge: '',
          slot: 'action',
        },
      ],
    },
    'book-644d5e63cd8fd7de-amasijo-de-zombis': {
      saveActionsAdd: [
        {
          name: 'Flesh Entomb (Recharge 5-6)',
          ability: 'str',
          dc: 16,
          onSave: 'none',
          dmg: [['3d10', 'contundente']],
          area: null,
          recharge: '5-6',
          slot: 'action',
        },
      ],
    },
    'book-0aff6c2b51aab6bf-lohezet': {
      saveActionsAdd: [
        {
          name: 'Noxious Rebuke (3/Day)',
          ability: 'con',
          dc: 17,
          onSave: 'half',
          dmg: [['2d10+5', 'veneno']],
          area: null,
          recharge: '',
          slot: 'reaction',
        },
      ],
      reviewed: true,
      note: 'Miasma tiene recarga 4-6 (el esquema solo admite 5-6, 6 o 1/day); Noxious Rebuke es 3/día.',
    },
    'book-0aff6c2b51aab6bf-wersten-kern': {
      saveActionsAdd: [
        {
          name: 'Terrifying Litany (Recharge 5-6)',
          ability: 'wis',
          dc: 16,
          onSave: 'half',
          dmg: [['4d10', 'psíquico']],
          area: { kind: 'circle', feet: 30, width: 0, height: 0, self: true },
          fx: 'synaptic-static',
          recharge: '5-6',
          slot: 'action',
        },
      ],
    },
    'book-67feb3483ef571d8-pollenella-the-honeybee': {
      attacksAdd: [
        {
          name: 'Aguijón',
          kind: 'melee',
          atk: 5,
          reach: 5,
          range: null,
          dmg: [['3', 'perforante']],
          magical: false,
          slot: 'action',
        },
      ],
    },
    'book-67feb3483ef571d8-campestri': {
      attacksAdd: [
        {
          name: 'Head Butt',
          kind: 'melee',
          atk: 0,
          reach: 5,
          range: null,
          dmg: [['1', 'contundente']],
          magical: false,
          slot: 'action',
        },
      ],
    },
    'book-67feb3483ef571d8-living-doll': {
      saveActionsAdd: [
        {
          name: 'Cackle (Recharge 4-6)',
          ability: 'wis',
          dc: 11,
          onSave: 'none',
          dmg: [['2d4', 'psíquico']],
          area: null,
          recharge: '4-6',
          slot: 'bonus',
        },
      ],
      reviewed: true,
      note: 'Cackle tiene recarga 4-6 (el esquema solo admite 5-6, 6 o 1/day).',
    },
    'book-d4275553fd38d09b-derro-apprentice': {
      attacksAdd: [
        {
          name: 'Chaos Blast',
          kind: 'melee',
          atk: 3,
          reach: 5,
          range: [60, 60],
          dmg: [['3d6', 'ácido']],
          magical: true,
          slot: 'action',
        },
      ],
      reviewed: true,
      note: 'Chaos Blast elige tipo al azar (1d4: ácido/frío/fuego/relámpago; ácido por defecto) y Force Burst tiene recarga 4-6.',
    },
    'book-d4275553fd38d09b-froghemoth-elder': {
      saveActionsAdd: [
        {
          name: 'Alien Gaze',
          ability: 'int',
          dc: 18,
          onSave: 'half',
          dmg: [['2d6', 'psíquico']],
          area: null,
          recharge: '',
          slot: 'reaction',
        },
      ],
    },
    'book-d4275553fd38d09b-horrid-plant': {
      saveActionsAdd: [
        {
          name: 'Sap Squirt (Purple Blossom Only)',
          ability: 'dex',
          dc: 14,
          onSave: 'none',
          dmg: [['8d6', 'ácido']],
          area: null,
          recharge: '',
          slot: 'bonus',
        },
        {
          name: 'Spiked Leaves (Snapper Saw Only)',
          ability: 'dex',
          dc: 14,
          onSave: 'half',
          dmg: [['6d6', 'cortante']],
          area: { kind: 'circle', feet: 10, width: 0, height: 0, self: true },
          fx: 'earth-tremor',
          recharge: '',
          slot: 'bonus',
        },
        {
          name: 'Vampiric Tendril (Dew Drinker Only)',
          ability: 'con',
          dc: 13,
          onSave: 'half',
          dmg: [['3d6', 'necrótico']],
          area: null,
          recharge: '',
          slot: 'bonus',
        },
      ],
    },
    'book-d4275553fd38d09b-maschin-i-bozorg': {
      saveActionsAdd: [
        {
          name: 'Crushing Stride',
          ability: 'dex',
          dc: 15,
          onSave: 'none',
          dmg: [['3d6', 'contundente']],
          area: null,
          recharge: '',
          slot: 'bonus',
        },
      ],
    },
    'book-d4275553fd38d09b-memory-web': {
      saveActionsAdd: [
        {
          name: 'Drain Memories',
          ability: 'int',
          dc: 12,
          onSave: 'half',
          dmg: [['2d4', 'psíquico']],
          area: null,
          recharge: '',
          slot: 'bonus',
        },
      ],
    },
    'book-d4275553fd38d09b-vegepygmy-moldmaker': {
      saveActionsAdd: [
        {
          name: 'Toxic Mold (2/Day)',
          ability: 'con',
          dc: 13,
          onSave: 'half',
          dmg: [['3d8', 'veneno']],
          area: null,
          recharge: '',
          slot: 'action',
        },
      ],
    },
    'book-4d8e49dae407209a-encephalon-gemmule': {
      reviewed: true,
      note: 'Leech solo adhiere la criatura al fallar la salvación; el daño perforante (3d4) es continuo al inicio de cada turno.',
    },
    'book-4d8e49dae407209a-flesh-meld': {
      reviewed: true,
      note: 'Consume Creature solo traga al objetivo al fallar la salvación; el daño necrótico (3d6) es continuo al inicio del turno.',
    },
    'book-4d8e49dae407209a-mind-flayer-prophet': {
      saveActionsAdd: [
        {
          name: 'Mind Whip (Recharge 5-6)',
          ability: 'int',
          dc: 16,
          onSave: 'none',
          dmg: [['4d8+5', 'psíquico']],
          area: null,
          recharge: '5-6',
          slot: 'action',
        },
      ],
    },
    'book-4d8e49dae407209a-oculorb': {
      saveActionsAdd: [
        {
          name: 'Obsessive Rebuke',
          ability: 'wis',
          dc: 16,
          onSave: 'half',
          dmg: [['3d6', 'psíquico']],
          area: null,
          recharge: '',
          slot: 'reaction',
        },
      ],
    },
    'book-0538e5f70b8f2a88-baernaloth': {
      saveActionsAdd: [
        {
          name: 'Inescapable Pain',
          ability: 'con',
          dc: 19,
          onSave: 'half',
          dmg: [['4d6', 'necrótico']],
          area: null,
          recharge: '',
          slot: 'reaction',
        },
      ],
    },
    'book-0538e5f70b8f2a88-cranium-rat-squeaker': {
      attacksAdd: [
        {
          name: 'Mordisco',
          kind: 'melee',
          atk: 4,
          reach: 5,
          range: null,
          dmg: [['1', 'perforante']],
          magical: false,
          slot: 'action',
        },
      ],
    },
    'book-0538e5f70b8f2a88-dabus': {
      saveActionsAdd: [
        {
          name: 'Grasping Ground (Recharge 6)',
          ability: 'dex',
          dc: 13,
          onSave: 'none',
          dmg: [['2d8', 'contundente']],
          area: { kind: 'cube', feet: 20, width: 0, height: 0, self: false },
          fx: 'erupting-earth',
          recharge: '6',
          slot: 'action',
        },
      ],
    },
    'book-0538e5f70b8f2a88-darkweaver': {
      attacksAdd: [
        {
          name: 'Shadow Web',
          kind: 'ranged',
          atk: 7,
          reach: 0,
          range: [120, 120],
          dmg: [['3d10', 'necrótico']],
          magical: false,
          slot: 'action',
        },
      ],
    },
    'book-0538e5f70b8f2a88-githzerai-traveler': {
      reviewed: true,
      note: 'Matter Manipulation (recarga 4-6) alterna entre teletransporte, terreno difícil o 1d6 reactivo sin salvación ni ataque.',
    },
    'book-0538e5f70b8f2a88-shemeshka': {
      saveActionsAdd: [
        {
          name: 'Arcane Flux',
          ability: 'dex',
          dc: 18,
          onSave: 'half',
          dmg: [['7d12', 'fuerza']],
          area: null,
          recharge: '',
          slot: 'action',
        },
      ],
    },
    'book-0538e5f70b8f2a88-vargouille-reflection': {
      saveActionsAdd: [
        {
          name: 'Horrific Reflection (Recharge 5-6)',
          ability: 'wis',
          dc: 12,
          onSave: 'none',
          dmg: [['3d6', 'psíquico']],
          area: null,
          recharge: '5-6',
          slot: 'action',
        },
      ],
    },
    'book-0538e5f70b8f2a88-fraternity-of-order-law-bender': {
      saveActionsAdd: [
        {
          name: 'Power of Authority',
          ability: 'int',
          dc: 16,
          onSave: 'none',
          dmg: [['3d6', 'psíquico']],
          area: null,
          recharge: '',
          slot: 'action',
        },
      ],
    },
    'book-0538e5f70b8f2a88-mind-s-eye-matter-smith': {
      reviewed: true,
      note: 'Planar Smithing alterna entre Chains (salvación DES CD 13 solo para restringir, sin daño) y Magic Shield (+5 CA y 2d6 de fuerza reactivos sin salvación).',
    },
    'book-11f68997e5eb49fc-fox': {
      attacksAdd: [
        {
          name: 'Mordisco',
          kind: 'melee',
          atk: 5,
          reach: 5,
          range: null,
          dmg: [['1', 'perforante']],
          magical: false,
          slot: 'action',
        },
      ],
    },
    'book-00dd4bae0b3b1e5d-blade-scout': {
      saveActionsAdd: [
        {
          name: 'Snare Trap (1/Day)',
          ability: 'dex',
          dc: 16,
          onSave: 'none',
          dmg: [['6d6', 'perforante']],
          area: { kind: 'circle', feet: 10, width: 0, height: 0, self: false },
          fx: 'earthquake',
          recharge: '1/day',
          slot: 'action',
        },
      ],
    },
    'book-00dd4bae0b3b1e5d-borthak': {
      saveActionsAdd: [
        {
          name: 'Noxious Regurgitation (Recharge 5-6)',
          ability: 'con',
          dc: 21,
          onSave: 'half',
          dmg: [['7d6', 'ácido']],
          area: null,
          recharge: '5-6',
          slot: 'action',
        },
      ],
    },
    'book-00dd4bae0b3b1e5d-deathwolf': {
      reviewed: true,
      note: 'Phantom Deathwolf (recarga 5-6) solo aplica el estado asustado al fallar; el daño psíquico (6d6) es continuo al inicio de cada turno mientras dure el miedo.',
    },
    'book-00dd4bae0b3b1e5d-degloth': {
      saveActionsAdd: [
        {
          name: 'Aplastar',
          ability: 'str',
          dc: 18,
          onSave: 'half',
          dmg: [['2d8+6', 'contundente']],
          area: null,
          recharge: '',
          slot: 'bonus',
        },
      ],
    },
    'book-00dd4bae0b3b1e5d-granite-juggernaut': {
      saveActionsAdd: [
        {
          name: 'Devastating Roll',
          ability: 'dex',
          dc: 18,
          onSave: 'half',
          dmg: [['10d10', 'contundente']],
          area: null,
          recharge: '',
          slot: 'bonus',
        },
      ],
    },
    'book-00dd4bae0b3b1e5d-mirror-shade': {
      saveActionsAdd: [
        {
          name: 'Reflect Fear',
          ability: 'wis',
          dc: 16,
          onSave: 'half',
          dmg: [['8d6', 'psíquico']],
          area: null,
          recharge: '',
          slot: 'action',
        },
      ],
    },
    'book-00dd4bae0b3b1e5d-kakkuu-spyder-fiend': {
      reviewed: true,
      note: 'Web Snare (+6 a distancia, 30/60 pies) no inflige daño: solo agarra y restringe (escapar CD 13).',
    },
    'book-00dd4bae0b3b1e5d-tasha-the-witch': {
      saveActionsAdd: [
        {
          name: 'Psychic Whip',
          ability: 'int',
          dc: 20,
          onSave: 'half',
          dmg: [['6d6', 'psíquico']],
          area: null,
          recharge: '',
          slot: 'action',
        },
      ],
    },
    'book-014cf07b953a5056-dracohydra': {
      multiattack: 5,
      attacksAdd: [
        {
          name: 'Mordisco',
          kind: 'melee',
          atk: 9,
          reach: 10,
          range: null,
          dmg: [['1d10+5', 'ácido']],
          magical: false,
          slot: 'action',
        },
      ],
      saveActionsAdd: [
        {
          name: 'Prismatic Breath (Recharge 4-6)',
          ability: 'dex',
          dc: 17,
          onSave: 'half',
          dmg: [['6d10', 'ácido']],
          area: { kind: 'cone', feet: 60, width: 0, height: 0, self: true },
          fx: 'prismatic-spray',
          recharge: '4-6',
          slot: 'action',
        },
      ],
      reviewed: true,
      note: 'Mordisco y Aliento prismático permiten elegir tipo de daño (ácido/frío/fuego/relámpago/veneno; ácido por defecto) y el aliento tiene recarga 4-6.',
    },
    'book-7c68f9475cbd778d-jarad-vod-savo': {
      saveActionsAdd: [
        {
          name: 'Perturbar la vida (cuesta 3 acciones)',
          ability: 'con',
          dc: 20,
          onSave: 'half',
          dmg: [['10d6', 'necrótico']],
          area: { kind: 'circle', feet: 30, width: 0, height: 0, self: true },
          fx: 'arms-of-hadar',
          recharge: '',
          slot: 'legendary',
        },
      ],
    },
    'book-7c68f9475cbd778d-niv-mizzet': {
      saveActionsAdd: [
        {
          name: 'Ataque con alas (cuesta 2 acciones)',
          ability: 'dex',
          dc: 25,
          onSave: 'none',
          dmg: [['2d4+9', 'contundente']],
          area: { kind: 'circle', feet: 15, width: 0, height: 0, self: true },
          fx: 'earth-tremor',
          recharge: '',
          slot: 'legendary',
        },
      ],
    },
    'book-7c68f9475cbd778d-scorchbringer-guard': {
      reviewed: true,
      note: 'Scorchbringer tiene recarga 4-6 (el esquema solo admite 5-6, 6 o 1/day).',
    },
    'book-187aa9c8e2a9ab6a-echo-of-demogorgon': {
      saveActionsAdd: [
        {
          name: 'Discordant Screams',
          ability: 'wis',
          dc: 13,
          onSave: 'none',
          dmg: [['2d12', 'psíquico']],
          area: null,
          recharge: '',
          slot: 'bonus',
        },
      ],
    },
    'book-187aa9c8e2a9ab6a-fomorian-deep-crawler': {
      saveActionsAdd: [
        {
          name: 'Crawling Hex (Recharge 4-6)',
          ability: 'wis',
          dc: 15,
          onSave: 'none',
          dmg: [['7d8', 'psíquico']],
          area: null,
          recharge: '4-6',
          slot: 'action',
        },
      ],
      reviewed: true,
      note: 'Crawling Hex tiene recarga 4-6 (el esquema solo admite 5-6, 6 o 1/day).',
    },
    'book-187aa9c8e2a9ab6a-maw-of-yeenoghu': {
      saveActionsAdd: [
        {
          name: 'Gorging Charge (Recharge 5-6)',
          ability: 'str',
          dc: 18,
          onSave: 'none',
          dmg: [['3d12+6', 'perforante']],
          area: null,
          recharge: '5-6',
          slot: 'action',
        },
      ],
    },
    'book-15739a452ebd9a5b-cosmic-horror': {
      saveActionsAdd: [
        {
          name: 'Crushing Tentacle',
          ability: 'con',
          dc: 22,
          onSave: 'half',
          dmg: [['3d6+8', 'fuerza']],
          area: null,
          recharge: '',
          slot: 'legendary',
        },
      ],
    },
    'book-15739a452ebd9a5b-neh-thalggu': {
      saveActionsAdd: [
        {
          name: 'Mind Blast (Recharge 5-6)',
          ability: 'wis',
          dc: 14,
          onSave: 'half',
          dmg: [['2d8', 'psíquico']],
          area: null,
          recharge: '5-6',
          slot: 'action',
        },
      ],
    },
    'book-15739a452ebd9a5b-reigar': {
      attacksAdd: [
        {
          name: 'Chromatic Bolt',
          kind: 'ranged',
          atk: 10,
          reach: 0,
          range: [90, 90],
          dmg: [['5d8', 'frío']],
          magical: true,
          slot: 'action',
        },
      ],
      reviewed: true,
      note: 'Chromatic Bolt permite elegir tipo de daño (frío, fuego, relámpago o radiante; frío por defecto).',
    },
    'book-5abc59bf448b79b2-bard': {
      reviewed: true,
      note: 'Cacophony tiene recarga 4-6 (el esquema solo admite 5-6, 6 o 1/day).',
    },
    'book-5abc59bf448b79b2-spawn-of-kyuss': {
      reviewed: true,
      note: 'Burrowing Worm solo adhiere un gusano si falla la salvación (1 perforante al final del siguiente turno y luego 2d6 necrótico continuo por gusano).',
    },
    'book-5abc59bf448b79b2-war-priest': {
      saveActionsAdd: [
        {
          name: 'Holy Fire',
          ability: 'wis',
          dc: 15,
          onSave: 'half',
          dmg: [['2d8+3', 'radiante']],
          area: null,
          recharge: '',
          slot: 'action',
        },
      ],
    },
    'book-5abc59bf448b79b2-yagnoloth': {
      reviewed: true,
      note: 'Life Leech inflige 7d8+4 necrótico automáticamente a una criatura incapacitada; la salvación de CON CD 16 solo evita la reducción del máximo de PG.',
    },
  });
})(typeof window === 'undefined' ? globalThis : window);
