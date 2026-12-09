/* Ajustes de cableado de monstruos, lote 06 (ver monster-wiring-overrides.js para el formato). */
(function (root) {
  'use strict';
  Object.assign(root.MonsterWiringOverrides, {
    'book-00ba2764b562f4da-profesor-de-la-expresion-de-prismari': {
      saveActionsAdd: [
        {
          name: 'Lightning Flourish (Recharge 6)',
          ability: 'dex',
          dc: 15,
          onSave: 'half',
          dmg: [['10d6', 'relámpago']],
          area: null,
          recharge: '6',
          slot: 'action',
        },
      ],
    },
    'book-00ba2764b562f4da-mago-emerito-de-quandrix': {
      reviewed: true,
      note: 'Vortex Calculus tiene recarga 4-6; el esquema solo admite recarga 5-6, 6 o 1/day.',
    },
    'book-00ba2764b562f4da-aprendiz-de-flosmarcitus': {
      reviewed: true,
      note: 'Wither Burst solo envenena al fallar la salvación; el 1d6 de veneno es daño continuo al inicio de cada turno del objetivo.',
    },
    'book-00ba2764b562f4da-mago-emerito-de-flosmarcitus': {
      reviewed: true,
      note: 'Wither Burst solo envenena al fallar la salvación; el 1d6 de veneno es daño continuo al inicio de cada turno del objetivo.',
    },
    'book-187aa9c8e2a9ab6a-cairnwight': {
      saveActionsAdd: [
        {
          name: 'Petrifying Touch (Recharge 5-6)',
          ability: 'con',
          dc: 17,
          onSave: 'none',
          dmg: [['4d12', 'fuerza']],
          area: null,
          recharge: '5-6',
          slot: 'action',
        },
      ],
    },
    'book-187aa9c8e2a9ab6a-dust-hulk': {
      saveActionsAdd: [
        {
          name: 'Stinging Dust',
          ability: 'con',
          dc: 14,
          onSave: 'half',
          dmg: [['3d6', 'contundente']],
          area: null,
          recharge: '',
          slot: 'action',
        },
      ],
    },
    'book-187aa9c8e2a9ab6a-fomorian-warlock-of-the-dark': {
      saveActionsAdd: [
        {
          name: 'Corrupting Hex (Requires Blood Rune)',
          ability: 'cha',
          dc: 16,
          onSave: 'none',
          dmg: [['6d8', 'necrótico']],
          area: null,
          recharge: '',
          slot: 'action',
        },
      ],
    },
    'book-187aa9c8e2a9ab6a-hill-giant-avalancher': {
      saveActionsAdd: [
        {
          name: 'Hill Rebuff (Requires Hill Rune)',
          ability: 'con',
          dc: 16,
          onSave: 'none',
          dmg: [['3d6', 'fuerza']],
          area: null,
          recharge: '',
          slot: 'reaction',
        },
      ],
    },
    'book-187aa9c8e2a9ab6a-rime-hulk': {
      saveActionsAdd: [
        {
          name: 'Trail of Frost (Recharge 5-6)',
          ability: 'con',
          dc: 15,
          onSave: 'half',
          dmg: [['4d10', 'frío']],
          area: null,
          recharge: '5-6',
          slot: 'action',
        },
      ],
    },
    'book-187aa9c8e2a9ab6a-scion-of-skoraeus': {
      saveActionsAdd: [
        {
          name: 'Entombing Grasp (Recharge 6)',
          ability: 'dex',
          dc: 24,
          onSave: 'none',
          dmg: [['8d6', 'fuerza']],
          area: null,
          recharge: '6',
          slot: 'action',
        },
      ],
    },
    'book-187aa9c8e2a9ab6a-cradle-of-the-storm-scion': {
      saveActionsAdd: [
        {
          name: 'Lightning Barrage (Recharge 5-6)',
          ability: 'dex',
          dc: 22,
          onSave: 'half',
          dmg: [['11d12', 'relámpago']],
          area: null,
          recharge: '5-6',
          slot: 'action',
        },
      ],
    },
    'book-187aa9c8e2a9ab6a-storm-herald': {
      saveActionsAdd: [
        {
          name: 'Psychic Wave (Recharge 6)',
          ability: 'int',
          dc: 21,
          onSave: 'half',
          dmg: [['3d10+7', 'psíquico']],
          area: null,
          recharge: '6',
          slot: 'action',
        },
      ],
    },
    'book-187aa9c8e2a9ab6a-tempest-spirit': {
      reviewed: true,
      note: 'Hailstorm tiene recarga 4-6; el esquema solo admite recarga 5-6, 6 o 1/day.',
    },
    'book-187aa9c8e2a9ab6a-crad-evil': {
      saveActionsAdd: [
        {
          name: 'Rolling Hills (Recharge 6)',
          ability: 'str',
          dc: 22,
          onSave: 'half',
          dmg: [['9d12', 'contundente']],
          area: { kind: 'cube', feet: 30, width: 0, height: 0, self: false },
          recharge: '6',
          slot: 'action',
        },
      ],
    },
    'book-03a14b51fb12204b-asteroid-spider': {
      reviewed: true,
      note: 'Web Strand es un ataque a distancia que solo agarra (CD 18) y no inflige daño.',
    },
    'book-03a14b51fb12204b-eldritch-lich': {
      saveActionsAdd: [
        {
          name: 'Psychic Whisper',
          ability: 'wis',
          dc: 17,
          onSave: 'none',
          dmg: [['6d6+4', 'psíquico']],
          area: null,
          recharge: '',
          slot: 'action',
        },
      ],
    },
    'book-03a14b51fb12204b-fractine': {
      saveActionsAdd: [
        {
          name: 'Mirrored Damage',
          ability: 'con',
          dc: 16,
          onSave: 'half',
          dmg: [['8d6', 'fuerza']],
          area: null,
          recharge: '',
          slot: 'reaction',
        },
      ],
    },
    'book-03a14b51fb12204b-goon-balloon': {
      saveActionsAdd: [
        {
          name: 'Scintillating Eye',
          ability: 'wis',
          dc: 12,
          onSave: 'half',
          dmg: [['1d12', 'psíquico']],
          area: null,
          recharge: '',
          slot: 'action',
        },
      ],
    },
    'book-03a14b51fb12204b-nightmare-beast': {
      saveActionsAdd: [
        {
          name: 'Disintegration Gaze (Recharge 5-6)',
          ability: 'con',
          dc: 18,
          onSave: 'half',
          dmg: [['10d6+40', 'fuerza']],
          area: null,
          recharge: '5-6',
          slot: 'action',
        },
      ],
    },
    'book-03a14b51fb12204b-yggdrasti': {
      saveActionsAdd: [
        {
          name: 'Lightning Discharge (3/Day)',
          ability: 'dex',
          dc: 13,
          onSave: 'half',
          dmg: [['7d8', 'relámpago']],
          area: null,
          recharge: '',
          slot: 'action',
        },
      ],
    },
    'book-708dd014a92095a2-vecna-the-archlich': {
      saveActionsAdd: [
        {
          name: 'Rotten Fate',
          ability: 'con',
          dc: 22,
          onSave: 'half',
          dmg: [['8d8+60', 'necrótico']],
          area: null,
          recharge: '',
          slot: 'action',
        },
      ],
    },
    'book-10ccfe9a4b86989b-eye-of-fear-and-flame': {
      saveActionsAdd: [
        {
          name: 'Gemstone Eyes',
          ability: 'dex',
          dc: 16,
          onSave: 'half',
          dmg: [['8d10', 'fuego']],
          area: null,
          recharge: '',
          slot: 'action',
        },
      ],
      note: 'Gemstone Eyes modela el rayo Eye of Flame (DES CD 16, 8d10 fuego); Eye of Fear (SAB CD 16, asustado) es solo estado.',
    },
    'book-10ccfe9a4b86989b-killmoulis': {
      attacksAdd: [
        {
          name: 'Golpe',
          kind: 'melee',
          atk: -1,
          reach: 5,
          range: null,
          dmg: [['1', 'contundente']],
          magical: false,
          slot: 'action',
        },
      ],
    },
    'book-10ccfe9a4b86989b-ygorl-lord-of-entropy': {
      saveActionsAdd: [
        {
          name: 'Call the Void (Costs 3 Actions)',
          ability: 'con',
          dc: 22,
          onSave: 'half',
          dmg: [['12d6', 'necrótico']],
          area: { kind: 'circle', feet: 30, width: 0, height: 0, self: true },
          recharge: '',
          slot: 'legendary',
        },
      ],
    },
    'book-15739a452ebd9a5b-astral-elf-star-priest': {
      saveActionsAdd: [
        {
          name: 'Rain of Radiance',
          ability: 'dex',
          dc: 16,
          onSave: 'half',
          dmg: [['5d8', 'radiante']],
          area: null,
          recharge: '',
          slot: 'action',
        },
      ],
    },
    'book-15739a452ebd9a5b-b-rohg': {
      reviewed: true,
      note: 'Hideous Rend solo agarra al fallar la salvación (DES CD 16); el daño de 8d10+5 contundente es continuo al inicio de cada turno del objetivo.',
    },
    'book-15739a452ebd9a5b-feyr': {
      saveActionsAdd: [
        {
          name: 'Nightmare Fuel (1/Day)',
          ability: 'wis',
          dc: 13,
          onSave: 'none',
          dmg: [['5d10', 'psíquico']],
          area: null,
          recharge: '1/day',
          slot: 'action',
        },
      ],
    },
    'book-15739a452ebd9a5b-megapede': {
      saveActionsAdd: [
        {
          name: 'Psychic Bomb',
          ability: 'wis',
          dc: 15,
          onSave: 'half',
          dmg: [['5d8', 'psíquico']],
          area: null,
          recharge: '',
          slot: 'action',
        },
      ],
    },
    'book-15739a452ebd9a5b-psurlons': {
      saveActionsAdd: [
        {
          name: 'Psychic Crush',
          ability: 'wis',
          dc: 13,
          onSave: 'half',
          dmg: [['2d10+3', 'psíquico']],
          area: null,
          recharge: '',
          slot: 'action',
        },
      ],
    },
    'book-15739a452ebd9a5b-psurlon-leader': {
      saveActionsAdd: [
        {
          name: 'Psychic Crush',
          ability: 'wis',
          dc: 16,
          onSave: 'half',
          dmg: [['3d10+5', 'psíquico']],
          area: null,
          recharge: '',
          slot: 'action',
        },
      ],
    },
    'book-15739a452ebd9a5b-ringer': {
      saveActionsAdd: [
        {
          name: 'Psychic Crush',
          ability: 'wis',
          dc: 13,
          onSave: 'half',
          dmg: [['3d8+3', 'psíquico']],
          area: null,
          recharge: '',
          slot: 'action',
        },
      ],
    },
    'book-15739a452ebd9a5b-thri-kreen-mystic': {
      saveActionsAdd: [
        {
          name: 'Drain Vitality (Recharges after a Short or Long Rest)',
          ability: 'con',
          dc: 14,
          onSave: 'half',
          dmg: [['5d12', 'necrótico']],
          area: null,
          recharge: '1/day',
          slot: 'action',
        },
      ],
    },
    'book-15739a452ebd9a5b-zodar': {
      saveActionsAdd: [
        {
          name: 'Forced Teleport',
          ability: 'con',
          dc: 21,
          onSave: 'half',
          dmg: [['4d10', 'fuerza']],
          area: null,
          recharge: '',
          slot: 'action',
        },
      ],
    },
    'book-15739a452ebd9a5b-gaj': {
      saveActionsAdd: [
        {
          name: 'Mind-Probing Antennae',
          ability: 'wis',
          dc: 12,
          onSave: 'half',
          dmg: [['3d10', 'psíquico']],
          area: null,
          recharge: '',
          slot: 'action',
        },
      ],
    },
    'book-5abc59bf448b79b2-afligido-perdido': {
      reviewed: true,
      note: 'Embrace (Recharge 4-6) ya está modelado como ataque; el esquema de ataques no tiene campo recharge ni admite 4-6.',
    },
    'book-5abc59bf448b79b2-afligido-solitario': {
      saveActionsAdd: [
        {
          name: 'Sorrowful Embrace',
          ability: 'wis',
          dc: 15,
          onSave: 'half',
          dmg: [['4d8', 'psíquico']],
          area: null,
          recharge: '',
          slot: 'action',
        },
      ],
    },
    'book-5abc59bf448b79b2-amnizu': {
      saveActionsAdd: [
        {
          name: 'Blinding Rot',
          ability: 'wis',
          dc: 19,
          onSave: 'none',
          dmg: [['4d12', 'necrótico']],
          area: null,
          recharge: '',
          slot: 'action',
        },
        {
          name: 'Forgetfulness (Recharge 6)',
          ability: 'int',
          dc: 18,
          onSave: 'none',
          dmg: [['4d12', 'psíquico']],
          area: null,
          recharge: '6',
          slot: 'action',
        },
      ],
    },
    'book-5abc59bf448b79b2-aullador': {
      reviewed: true,
      note: 'Mind-Breaking Howl tiene recarga 4-6; el esquema solo admite recarga 5-6, 6 o 1/day.',
    },
    'book-5abc59bf448b79b2-beso-mortifero': {
      saveActionsAdd: [
        {
          name: 'Drenar sangre',
          ability: 'con',
          dc: 16,
          onSave: 'none',
          dmg: [['4d10', 'relámpago']],
          area: null,
          recharge: '',
          slot: 'action',
        },
      ],
    },
    'book-5abc59bf448b79b2-bodak': {
      saveActionsAdd: [
        {
          name: 'Withering Gaze',
          ability: 'con',
          dc: 13,
          onSave: 'half',
          dmg: [['4d10', 'necrótico']],
          area: null,
          recharge: '',
          slot: 'action',
        },
      ],
    },
    'book-5abc59bf448b79b2-brujo-del-infernal': {
      saveActions: [
        {
          name: 'Hellfire',
          ability: 'dex',
          dc: 15,
          onSave: 'half',
          dmg: [
            ['3d10', 'fuego'],
            ['2d10', 'necrótico'],
          ],
          area: { kind: 'circle', feet: 10, width: 0, height: 0, self: false },
          recharge: '',
          slot: 'action',
        },
        {
          name: 'Fiendish Rebuke (3/Day)',
          ability: 'con',
          dc: 15,
          onSave: 'half',
          dmg: [['4d10', 'necrótico']],
          area: null,
          recharge: '',
          slot: 'reaction',
        },
      ],
    },
    'book-5abc59bf448b79b2-brujo-del-senor-feerico': {
      saveActionsAdd: [
        {
          name: 'Bewildering Word',
          ability: 'wis',
          dc: 14,
          onSave: 'none',
          dmg: [['2d8', 'psíquico']],
          area: null,
          recharge: '',
          slot: 'action',
        },
      ],
    },
    'book-5abc59bf448b79b2-bruma-vampirica': {
      saveActionsAdd: [
        {
          name: 'Drenar vida',
          ability: 'con',
          dc: 13,
          onSave: 'none',
          dmg: [['2d6+3', 'necrótico']],
          area: null,
          recharge: '',
          slot: 'action',
        },
      ],
    },
    'book-5abc59bf448b79b2-uatoblepas': {
      saveActionsAdd: [
        {
          name: 'Death Ray (Recharge 5-6)',
          ability: 'con',
          dc: 16,
          onSave: 'half',
          dmg: [['8d8', 'necrótico']],
          area: null,
          recharge: '5-6',
          slot: 'action',
        },
      ],
    },
    'book-5abc59bf448b79b2-cerebro-anciano': {
      saveActionsAdd: [
        {
          name: 'Mind Blast (Recharge 5-6)',
          ability: 'int',
          dc: 18,
          onSave: 'none',
          dmg: [['5d10+5', 'psíquico']],
          area: { kind: 'circle', feet: 60, width: 0, height: 0, self: true },
          recharge: '5-6',
          slot: 'action',
        },
      ],
      reviewed: true,
      note: 'Mind Blast cableado; Psychic Link no pide salvación al usarse (el objetivo usa su acción después con CAR CD 18 y recibe 3d6 psíquico si tiene éxito).',
    },
    'book-5abc59bf448b79b2-uholdrith': {
      reviewed: true,
      note: 'Telaraña (Recarga 5-6) es un ataque que solo restringe sin daño; Spectral Dagger ya es un ataque y el esquema de ataques no admite recharge.',
    },
    'book-5abc59bf448b79b2-cobrador': {
      saveActionsAdd: [
        {
          name: 'Force Beam',
          ability: 'dex',
          dc: 16,
          onSave: 'half',
          dmg: [['5d10', 'fuerza']],
          area: null,
          recharge: '',
          slot: 'action',
        },
      ],
    },
    'book-5abc59bf448b79b2-aracnomante-drow': {
      reviewed: true,
      note: 'Telaraña (Recarga 5-6) es un ataque a distancia que solo restringe sin daño y el esquema de ataques no admite recharge.',
    },
    'book-5abc59bf448b79b2-inquisidor-drow': {
      reviewed: true,
      note: 'Spectral Dagger ya está modelado como ataque adicional; el esquema de ataques no admite campo recharge.',
    },
  });
})(typeof window === 'undefined' ? globalThis : window);
