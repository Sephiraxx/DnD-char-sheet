/* Ajustes de cableado de monstruos, lote 04 (ver monster-wiring-overrides.js para el formato). */
(function (root) {
  'use strict';
  Object.assign(root.MonsterWiringOverrides, {
    'book-070b4cff1b7b2fae-eye-of-fear-and-flame': {
      saveActionsAdd: [
        {
          name: 'Gemstone Eyes',
          ability: 'dex',
          dc: 16,
          onSave: 'half',
          dmg: [['8d10', 'fuego']],
          area: null,
          recharge: '',
        },
      ],
      note: 'Gemstone Eyes incluye Eye of Fear (Sabiduría CD 16, asustado sin daño; en texto).',
    },
    'book-070b4cff1b7b2fae-homunculus': {
      attacksAdd: [
        {
          name: 'Mordisco',
          kind: 'melee',
          atk: 4,
          reach: 5,
          range: null,
          dmg: [['1', 'perforante']],
          magical: false,
        },
      ],
    },
    'book-070b4cff1b7b2fae-incubus': {
      saveActionsAdd: [
        {
          name: 'Beso drenante',
          ability: 'con',
          dc: 15,
          onSave: 'half',
          dmg: [['5d10+5', 'psíquico']],
          area: null,
          recharge: '',
        },
      ],
    },
    'book-070b4cff1b7b2fae-neo-otyugh': {
      saveActionsAdd: [
        {
          name: 'Golpe de tentáculo',
          ability: 'con',
          dc: 16,
          onSave: 'half',
          dmg: [['3d6+5', 'contundente']],
          area: null,
          recharge: '',
        },
      ],
    },
    'book-070b4cff1b7b2fae-octopus': {
      attacksAdd: [
        {
          name: 'Tentáculos',
          kind: 'melee',
          atk: 4,
          reach: 5,
          range: null,
          dmg: [['1', 'contundente']],
          magical: false,
        },
      ],
    },
    'book-070b4cff1b7b2fae-otyugh': {
      saveActionsAdd: [
        {
          name: 'Golpe de tentáculo',
          ability: 'con',
          dc: 14,
          onSave: 'half',
          dmg: [['2d6+3', 'contundente']],
          area: null,
          recharge: '',
        },
      ],
    },
    'book-070b4cff1b7b2fae-owl': {
      attacksAdd: [
        {
          name: 'Garras',
          kind: 'melee',
          atk: 3,
          reach: 5,
          range: null,
          dmg: [['1', 'cortante']],
          magical: false,
        },
      ],
    },
    'book-070b4cff1b7b2fae-redcap': {
      saveActionsAdd: [
        {
          name: 'Ironbound Pursuit',
          ability: 'dex',
          dc: 14,
          onSave: 'none',
          dmg: [['3d10+4', 'contundente']],
          area: null,
          recharge: '',
        },
      ],
    },
    'book-070b4cff1b7b2fae-slithering-tracker': {
      saveActionsAdd: [
        {
          name: 'Life Leech',
          ability: 'dex',
          dc: 13,
          onSave: 'none',
          dmg: [['3d10', 'necrótico']],
          area: null,
          recharge: '',
        },
      ],
    },
    'book-070b4cff1b7b2fae-sprite': {
      attacksAdd: [
        {
          name: 'Espada larga',
          kind: 'melee',
          atk: 2,
          reach: 5,
          range: null,
          dmg: [['1', 'cortante']],
          magical: false,
        },
        {
          name: 'Arco corto',
          kind: 'ranged',
          atk: 6,
          reach: 0,
          range: [40, 160],
          dmg: [['1', 'perforante']],
          magical: false,
        },
      ],
    },
    'book-070b4cff1b7b2fae-tarrasque': {
      reviewed: true,
      note: 'Tragar usa el ataque de mordisco y la salvación de Constitución CD 20 es de la tarrasca para regurgitar, no del objetivo.',
    },
    'book-070b4cff1b7b2fae-thessalheart-construct': {
      attacksAdd: [
        {
          name: 'Garras',
          kind: 'melee',
          atk: 4,
          reach: 5,
          range: null,
          dmg: [['1', 'cortante']],
          magical: false,
        },
      ],
    },
    'book-070b4cff1b7b2fae-thessalhydra': {
      saveActionsAdd: [
        {
          name: 'Acid Saliva (Recharge 5-6)',
          ability: 'dex',
          dc: 15,
          onSave: 'half',
          dmg: [['4d8', 'ácido']],
          area: { kind: 'circle', feet: 10, width: 0, height: 0, self: false },
          recharge: '5-6',
        },
      ],
    },
    'book-070b4cff1b7b2fae-thessalkraken': {
      saveActionsAdd: [
        {
          name: 'Arrojar',
          ability: 'dex',
          dc: 16,
          onSave: 'none',
          dmg: [['1d6', 'contundente']],
          area: null,
          recharge: '',
        },
        {
          name: 'Acid Saliva (Recharge 5-6)',
          ability: 'dex',
          dc: 18,
          onSave: 'half',
          dmg: [['4d10', 'ácido']],
          area: { kind: 'circle', feet: 10, width: 0, height: 0, self: false },
          recharge: '5-6',
        },
      ],
    },
    'book-070b4cff1b7b2fae-trapper': {
      saveActionsAdd: [
        {
          name: 'Asfixiar',
          ability: 'dex',
          dc: 14,
          onSave: 'none',
          dmg: [
            ['4d6+3', 'contundente'],
            ['1d6', 'ácido'],
          ],
          area: null,
          recharge: '',
        },
      ],
    },
    'book-070b4cff1b7b2fae-tressym': {
      attacksAdd: [
        {
          name: 'Garras',
          kind: 'melee',
          atk: 0,
          reach: 5,
          range: null,
          dmg: [['1', 'cortante']],
          magical: false,
        },
      ],
    },
    'book-78eda0089459b2bc-dragonfang': {
      reviewed: true,
      note: "El tipo de daño de Orb of Dragon's Breath (5d8) y el daño adicional de Espada corta (2d6) dependen de la resistencia elemental elegida.",
    },
    'book-11f68997e5eb49fc-dzaan-simulacro': {
      saveActionsAdd: [
        {
          name: 'Acid Splash (Cantrip)',
          ability: 'dex',
          dc: 13,
          onSave: 'none',
          dmg: [['2d6', 'ácido']],
          area: null,
          recharge: '',
        },
      ],
    },
    'book-11f68997e5eb49fc-esqueleto-de-gigante-de-la-escarcha': {
      saveActionsAdd: [
        {
          name: 'Freezing Stare',
          ability: 'con',
          dc: 13,
          onSave: 'none',
          dmg: [['10d6', 'frío']],
          area: null,
          recharge: '',
        },
      ],
    },
    'book-11f68997e5eb49fc-mano-de-bigby-viviente': {
      saveActionsAdd: [
        {
          name: 'Grasping Hand',
          ability: 'dex',
          dc: 15,
          onSave: 'none',
          dmg: [['2d6+8', 'contundente']],
          area: null,
          recharge: '',
        },
      ],
    },
    'book-11f68997e5eb49fc-magen-hipnos': {
      saveActionsAdd: [
        {
          name: 'Psychic Lash',
          ability: 'wis',
          dc: 12,
          onSave: 'none',
          dmg: [['2d10', 'psíquico']],
          area: null,
          recharge: '',
        },
      ],
    },
    'book-11f68997e5eb49fc-mimeto-escupidor': {
      saveActionsAdd: [
        {
          name: 'Spit Acid (Recharge 5-6)',
          ability: 'dex',
          dc: 14,
          onSave: 'half',
          dmg: [['9d6+1', 'ácido']],
          area: null,
          recharge: '5-6',
        },
      ],
    },
    'book-11f68997e5eb49fc-foca': {
      attacksAdd: [
        {
          name: 'Mordisco',
          kind: 'melee',
          atk: 2,
          reach: 5,
          range: null,
          dmg: [['1', 'perforante']],
          magical: false,
        },
      ],
    },
    'book-11f68997e5eb49fc-saqueador-de-tumbas': {
      attacksAdd: [
        {
          name: 'Sledgehammer',
          kind: 'melee',
          atk: 10,
          reach: 15,
          range: [30, 120],
          dmg: [['6d6+6', 'contundente']],
          magical: false,
        },
      ],
      note: 'Sledgehammer puede hacer daño contundente o de fuerza a elección.',
    },
    'book-00dd4bae0b3b1e5d-vrcne-rhe-ancnrrcn': {
      saveActionsAdd: [
        {
          name: 'Rotten Fate',
          ability: 'con',
          dc: 22,
          onSave: 'half',
          dmg: [['8d8+60', 'necrótico']],
          area: null,
          recharge: '',
        },
      ],
    },
    'book-2534c2a11943fe01-soul-shaker': {
      saveActionsAdd: [
        {
          name: 'Consume Vitality',
          ability: 'con',
          dc: 14,
          onSave: 'none',
          dmg: [['2d6', 'necrótico']],
          area: null,
          recharge: '',
          slot: 'bonus',
        },
      ],
    },
    'book-2534c2a11943fe01-bakunawa': {
      saveActionsAdd: [
        {
          name: 'Lightning Strikes (Costs 3 Actions)',
          ability: 'dex',
          dc: 15,
          onSave: 'none',
          dmg: [['4d10', 'relámpago']],
          area: null,
          recharge: '',
          slot: 'legendary',
        },
      ],
    },
    'book-2534c2a11943fe01-pari': {
      saveActionsAdd: [
        {
          name: 'Disorienting Futures',
          ability: 'wis',
          dc: 19,
          onSave: 'none',
          dmg: [['5d10', 'psíquico']],
          area: null,
          recharge: '',
        },
      ],
    },
    'book-2534c2a11943fe01-whistler': {
      saveActionsAdd: [
        {
          name: 'Otherworldly Melody (Recharge 5-6)',
          ability: 'wis',
          dc: 16,
          onSave: 'none',
          dmg: [['6d10', 'psíquico']],
          area: null,
          recharge: '5-6',
        },
      ],
    },
    'book-0baa04104f38babe-hlam': {
      attacksAdd: [
        {
          name: 'Golpe sin armas',
          kind: 'melee',
          atk: 12,
          reach: 5,
          range: null,
          dmg: [['1d10+7', 'contundente']],
          magical: true,
        },
      ],
      saveActionsAdd: [
        {
          name: 'Quivering Palm (Recharge 6)',
          ability: 'con',
          dc: 18,
          onSave: 'none',
          dmg: [['10d10', 'necrótico']],
          area: null,
          recharge: '6',
        },
      ],
      note: 'Quivering Palm requiere impacto cuerpo a cuerpo (+12) y reduce a 0 PG si falla la salvación.',
    },
    'book-0baa04104f38babe-obse-2vador': {
      attacksAdd: [
        {
          name: 'Mordisco',
          kind: 'melee',
          atk: 5,
          reach: 5,
          range: null,
          dmg: [['1', 'perforante']],
          magical: false,
        },
      ],
      saveActionsAdd: [
        {
          name: 'Eye Rays',
          ability: 'dex',
          dc: 12,
          onSave: 'none',
          dmg: [['3d6', 'frío']],
          area: null,
          recharge: '',
        },
      ],
      note: 'Eye Rays cablea Frost Ray (Destreza CD 12); los otros 3 rayos sin daño están en el texto.',
    },
    'book-8c0aabc073ec4950-sirviente-invisible-vivo': {
      attacksAdd: [
        {
          name: 'Golpe',
          kind: 'melee',
          atk: 2,
          reach: 5,
          range: null,
          dmg: [['1', 'contundente']],
          magical: false,
        },
      ],
    },
    'book-014cf07b953a5056-draco-ocular': {
      saveActionsAdd: [
        {
          name: 'Eye Rays',
          ability: 'con',
          dc: 14,
          onSave: 'half',
          dmg: [['5d6', 'frío']],
          area: null,
          recharge: '',
        },
      ],
      note: 'Eye Rays cablea Freezing Ray (Constitución CD 14); los otros 5 rayos aleatorios están en el texto.',
    },
    'book-014cf07b953a5056-dragon-de-cristal-anciano': {
      saveActionsAdd: [
        {
          name: 'Starlight Strike (Costs 3 Actions)',
          ability: 'dex',
          dc: 19,
          onSave: 'none',
          dmg: [['11d6', 'radiante']],
          area: null,
          recharge: '',
          slot: 'legendary',
        },
      ],
    },
    'book-014cf07b953a5056-dragon-de-cristal-adulto': {
      saveActionsAdd: [
        {
          name: 'Starlight Strike (Costs 3 Actions)',
          ability: 'dex',
          dc: 17,
          onSave: 'none',
          dmg: [['9d6', 'radiante']],
          area: null,
          recharge: '',
          slot: 'legendary',
        },
      ],
    },
    'book-014cf07b953a5056-dragon-de-esmeralda-anciano': {
      saveActionsAdd: [
        {
          name: 'Emerald Embers (Costs 3 Actions)',
          ability: 'dex',
          dc: 20,
          onSave: 'none',
          dmg: [['12d6', 'fuego']],
          area: null,
          recharge: '',
          slot: 'legendary',
        },
      ],
    },
    'book-014cf07b953a5056-dragon-de-esmeralda-adulto': {
      saveActionsAdd: [
        {
          name: 'Emerald Embers (Costs 3 Actions)',
          ability: 'dex',
          dc: 17,
          onSave: 'none',
          dmg: [['9d6', 'fuego']],
          area: null,
          recharge: '',
          slot: 'legendary',
        },
      ],
    },
    'book-014cf07b953a5056-anciano': {
      saveActionsAdd: [
        {
          name: 'Commanding Spores',
          ability: 'wis',
          dc: 19,
          onSave: 'none',
          dmg: [['2d10', 'psíquico']],
          area: null,
          recharge: '',
          slot: 'legendary',
        },
        {
          name: 'Spore Salvo (Costs 2 Actions)',
          ability: 'con',
          dc: 19,
          onSave: 'none',
          dmg: [['8d6', 'veneno']],
          area: null,
          recharge: '',
          slot: 'legendary',
        },
      ],
    },
    'book-014cf07b953a5056-dragon-de-topacio-anciano': {
      saveActionsAdd: [
        {
          name: 'Essential Reduction (Costs 3 Actions)',
          ability: 'con',
          dc: 19,
          onSave: 'none',
          dmg: [['9d8', 'necrótico']],
          area: null,
          recharge: '',
          slot: 'legendary',
        },
      ],
    },
    'book-014cf07b953a5056-dragon-de-zafiro-anciano': {
      saveActionsAdd: [
        {
          name: 'Telekinetic Fling (Costs 3 Actions)',
          ability: 'dex',
          dc: 20,
          onSave: 'none',
          dmg: [['12d6', 'contundente']],
          area: null,
          recharge: '',
          slot: 'legendary',
        },
      ],
    },
    'book-014cf07b953a5056-dragon-de-zafiro-adulto': {
      saveActionsAdd: [
        {
          name: 'Telekinetic Fling (Costs 3 Actions)',
          ability: 'dex',
          dc: 17,
          onSave: 'none',
          dmg: [['9d6', 'contundente']],
          area: null,
          recharge: '',
          slot: 'legendary',
        },
      ],
    },
    'book-014cf07b953a5056-dragon-tortuga-anciano': {
      saveActionsAdd: [
        {
          name: 'Boiling Aura (Costs 3 Actions)',
          ability: 'con',
          dc: 24,
          onSave: 'none',
          dmg: [['9d8', 'fuego']],
          area: { kind: 'circle', feet: 20, width: 0, height: 0, self: true },
          recharge: '',
          slot: 'legendary',
        },
      ],
    },
    'book-014cf07b953a5056-gran-sierpe-metalica': {
      multiattack: 3,
      attacksAdd: [
        {
          name: 'Cola',
          kind: 'melee',
          atk: 18,
          reach: 20,
          range: null,
          dmg: [['2d10+10', 'contundente']],
          magical: false,
        },
        {
          name: 'Garra',
          kind: 'melee',
          atk: 18,
          reach: 10,
          range: null,
          dmg: [['2d8+10', 'cortante']],
          magical: false,
        },
        {
          name: 'Mordisco',
          kind: 'melee',
          atk: 18,
          reach: 15,
          range: null,
          dmg: [
            ['2d10+10', 'perforante'],
            ['2d12', 'fuerza'],
          ],
          magical: false,
        },
      ],
      saveActionsAdd: [
        {
          name: 'Atacar',
          ability: 'dex',
          dc: 26,
          onSave: 'none',
          dmg: [['2d6+10', 'contundente']],
          area: { kind: 'circle', feet: 30, width: 0, height: 0, self: true },
          recharge: '',
          slot: 'legendary',
        },
      ],
      note: 'Bloque con errores de OCR: Atacar incluye Atacar con las alas (cuesta 2 acciones); Aliento elemental (cono 300 pies, Destreza CD 25, 13d12) depende del metal elegido.',
    },
    'book-014cf07b953a5056-companero-draco': {
      reviewed: true,
      note: 'Compañero invocado cuyo mordisco (+3 + BC y 1d6 + BC perforante) escala con el bonificador de competencia del explorador.',
    },
    'book-014cf07b953a5056-dragon-de-topacio-adulto': {
      saveActionsAdd: [
        {
          name: 'Essential Reduction (Costs 3 Actions)',
          ability: 'con',
          dc: 17,
          onSave: 'none',
          dmg: [['8d6', 'necrótico']],
          area: null,
          recharge: '',
          slot: 'legendary',
        },
      ],
    },
    'book-19ae44ca570d040b-broza-movediza': {
      saveActionsAdd: [
        {
          name: 'Engullir',
          ability: 'con',
          dc: 14,
          onSave: 'none',
          dmg: [['2d8+4', 'contundente']],
          area: null,
          recharge: '',
        },
      ],
    },
    'book-19ae44ca570d040b-espectador': {
      saveActionsAdd: [
        {
          name: 'Eye Rays',
          ability: 'con',
          dc: 13,
          onSave: 'half',
          dmg: [['3d10', 'necrótico']],
          area: null,
          recharge: '',
        },
      ],
      note: 'Eye Rays cablea Wounding Ray (Constitución CD 13); los otros 3 rayos sin daño están en el texto.',
    },
    'book-19ae44ca570d040b-duende': {
      attacksAdd: [
        {
          name: 'Espada larga',
          kind: 'melee',
          atk: 2,
          reach: 5,
          range: null,
          dmg: [['1', 'cortante']],
          magical: false,
        },
        {
          name: 'Arco corto',
          kind: 'ranged',
          atk: 6,
          reach: 0,
          range: [40, 160],
          dmg: [['1', 'perforante']],
          magical: false,
        },
      ],
    },
    'book-19ae44ca570d040b-elemental-de-aire': {
      saveActionsAdd: [
        {
          name: 'Torbellino (Recarga 4-6)',
          ability: 'str',
          dc: 13,
          onSave: 'half',
          dmg: [['3d8+2', 'contundente']],
          area: { kind: 'circle', feet: 5, width: 0, height: 0, self: true },
          recharge: '4-6',
        },
      ],
      note: 'Torbellino recarga con 4-6 en el bloque original (el motor solo admite 5-6).',
    },
  });
})(typeof window === 'undefined' ? globalThis : window);
