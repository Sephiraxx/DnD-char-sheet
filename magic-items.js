/* Objetos mágicos (reglas 2014): catálogo de los más comunes y sus efectos en la ficha.
   Un objeto mágico es una fila del inventario con `magic`: se copian los datos del catálogo al agregarlo,
   así un objeto propio del DM funciona igual. Solo cuenta si está en el inventario (cantidad > 0) y,
   si pide sintonía, sintonizado (máximo 3). Los textos son resúmenes propios de la mecánica. */
(function (root) {
  'use strict';
  const C = 'común',
    U = 'poco común',
    R = 'raro',
    V = 'muy raro',
    L = 'legendario';
  const plus = (id, name, english, key, rarities, extra = {}) =>
    [1, 2, 3].map(n => ({
      id: `${id}-${n}`,
      name: `${name} +${n}`,
      english: `${english} +${n}`,
      rarity: rarities[n - 1],
      [key]: n,
      ...extra,
    }));
  const focus = (id, name, english, who, extra = {}) =>
    plus(id, name, english, 'spellAttack', [U, R, V], {
      attune: who,
      spellsOf: who,
      note: `+N a las tiradas de ataque de conjuro${extra.dc === false ? '' : ' y a la CD de salvación'} de tus conjuros.`,
      ...extra,
    }).map(x => (extra.dc === false ? x : { ...x, spellDC: x.spellAttack }));
  const belt = (id, name, english, str, rarity) => ({ id, name, english, rarity, attune: true, set: { str } });

  const ITEMS = [
    // Defensa
    {
      id: 'ring-of-protection',
      name: 'Anillo de protección',
      english: 'Ring of Protection',
      rarity: R,
      attune: true,
      ac: 1,
      save: 1,
    },
    {
      id: 'cloak-of-protection',
      name: 'Capa de protección',
      english: 'Cloak of Protection',
      rarity: U,
      attune: true,
      ac: 1,
      save: 1,
    },
    {
      id: 'bracers-of-defense',
      name: 'Brazales de defensa',
      english: 'Bracers of Defense',
      rarity: R,
      attune: true,
      acUnarmored: 2,
      note: 'Solo sin armadura ni escudo.',
    },
    {
      id: 'ioun-stone-protection',
      name: 'Piedra Ioun de protección',
      english: 'Ioun Stone (Protection)',
      rarity: R,
      attune: true,
      ac: 1,
    },
    {
      id: 'stone-of-good-luck',
      name: 'Piedra de la buena suerte',
      english: 'Stone of Good Luck (Luckstone)',
      rarity: U,
      attune: true,
      check: 1,
      save: 1,
    },
    {
      id: 'robe-of-the-archmagi',
      name: 'Túnica del archimago',
      english: 'Robe of the Archmagi',
      rarity: L,
      attune: 'hechicero, brujo o mago',
      unarmoredBase: 15,
      spellAttack: 2,
      spellDC: 2,
      note: 'Sin armadura, CA 15 + DES. Ventaja en salvaciones contra conjuros y efectos mágicos.',
    },
    {
      id: 'sentinel-shield',
      name: 'Escudo centinela',
      english: 'Sentinel Shield',
      rarity: U,
      base: 'shield',
      note: 'Ventaja en iniciativa y en Percepción (Sabiduría).',
    },
    ...plus('armor', 'Armadura', 'Armor', 'armor', [R, V, L], { base: 'armor' }),
    ...plus('shield', 'Escudo', 'Shield', 'shield', [U, R, V], { base: 'shield' }),
    {
      id: 'mithral-armor',
      name: 'Armadura de mithral',
      english: 'Mithral Armor',
      rarity: U,
      base: 'armor',
      noArmorPenalty: true,
      note: 'Sin desventaja en Sigilo ni requisito de Fuerza.',
    },
    {
      id: 'adamantine-armor',
      name: 'Armadura de adamantina',
      english: 'Adamantine Armor',
      rarity: U,
      base: 'armor',
      note: 'Los críticos contra vos son golpes normales.',
    },
    {
      id: 'dragon-scale-mail',
      name: 'Cota de escamas de dragón',
      english: 'Dragon Scale Mail',
      rarity: V,
      attune: true,
      base: 'armor',
      armor: 1,
      resist: 'choose',
      note: 'Ventaja en salvaciones contra el aliento de dragones.',
    },
    {
      id: 'armor-of-resistance',
      name: 'Armadura de resistencia',
      english: 'Armor of Resistance',
      rarity: R,
      attune: true,
      base: 'armor',
      resist: 'choose',
    },
    {
      id: 'ring-of-resistance',
      name: 'Anillo de resistencia',
      english: 'Ring of Resistance',
      rarity: R,
      attune: true,
      resist: 'choose',
    },
    {
      id: 'brooch-of-shielding',
      name: 'Broche de escudo',
      english: 'Brooch of Shielding',
      rarity: U,
      attune: true,
      resist: ['force'],
      spellImmune: ['magic-missile'],
      note: 'Inmune a Proyectil mágico.',
    },
    {
      id: 'ring-of-warmth',
      name: 'Anillo de calor',
      english: 'Ring of Warmth',
      rarity: U,
      attune: true,
      resist: ['cold'],
    },
    {
      id: 'periapt-of-proof-against-poison',
      name: 'Amuleto contra veneno',
      english: 'Periapt of Proof against Poison',
      rarity: R,
      immune: ['poison'],
      conditionImmune: ['Envenenado'],
    },
    {
      id: 'periapt-of-wound-closure',
      name: 'Amuleto de cierre de heridas',
      english: 'Periapt of Wound Closure',
      rarity: U,
      attune: true,
      note: 'Te estabilizás solo a 0 PG; al gastar Dados de Golpe curás el doble.',
    },
    {
      id: 'cloak-of-displacement',
      name: 'Capa de desplazamiento',
      english: 'Cloak of Displacement',
      rarity: R,
      attune: true,
      note: 'Los ataques contra vos tienen desventaja hasta que te impacten; se renueva en tu turno.',
    },
    {
      id: 'cloak-of-elvenkind',
      name: 'Capa élfica',
      english: 'Cloak of Elvenkind',
      rarity: U,
      attune: true,
      note: 'Ventaja en Sigilo; desventaja para verte.',
    },
    {
      id: 'boots-of-elvenkind',
      name: 'Botas élficas',
      english: 'Boots of Elvenkind',
      rarity: U,
      note: 'Pasos silenciosos: ventaja en Sigilo para moverte en silencio.',
    },
    {
      id: 'mantle-of-spell-resistance',
      name: 'Manto de resistencia a conjuros',
      english: 'Mantle of Spell Resistance',
      rarity: R,
      attune: true,
      note: 'Ventaja en salvaciones contra conjuros.',
    },
    {
      id: 'ring-of-evasion',
      name: 'Anillo de evasión',
      english: 'Ring of Evasion',
      rarity: R,
      attune: true,
      charges: { max: 3, regain: '1d3' },
      note: 'Reacción: una carga para superar una salvación de DES fallada.',
    },
    // Características
    {
      id: 'amulet-of-health',
      name: 'Amuleto de salud',
      english: 'Amulet of Health',
      rarity: R,
      attune: true,
      set: { con: 19 },
    },
    {
      id: 'gauntlets-of-ogre-power',
      name: 'Guanteletes de fuerza de ogro',
      english: 'Gauntlets of Ogre Power',
      rarity: U,
      attune: true,
      set: { str: 19 },
    },
    {
      id: 'headband-of-intellect',
      name: 'Diadema del intelecto',
      english: 'Headband of Intellect',
      rarity: U,
      attune: true,
      set: { int: 19 },
    },
    belt(
      'belt-of-hill-giant-strength',
      'Cinturón de fuerza de gigante de las colinas',
      'Belt of Hill Giant Strength',
      21,
      R,
    ),
    belt(
      'belt-of-stone-giant-strength',
      'Cinturón de fuerza de gigante de piedra',
      'Belt of Stone Giant Strength',
      23,
      V,
    ),
    belt(
      'belt-of-frost-giant-strength',
      'Cinturón de fuerza de gigante de escarcha',
      'Belt of Frost Giant Strength',
      23,
      V,
    ),
    belt('belt-of-fire-giant-strength', 'Cinturón de fuerza de gigante de fuego', 'Belt of Fire Giant Strength', 25, V),
    belt(
      'belt-of-cloud-giant-strength',
      'Cinturón de fuerza de gigante de las nubes',
      'Belt of Cloud Giant Strength',
      27,
      L,
    ),
    belt(
      'belt-of-storm-giant-strength',
      'Cinturón de fuerza de gigante de las tormentas',
      'Belt of Storm Giant Strength',
      29,
      L,
    ),
    // Armas
    ...plus('weapon', 'Arma', 'Weapon', 'weapon', [U, R, V], { base: 'weapon' }),
    // Munición mágica: el bono se suma al del arma en el disparo que la usa (Attacks.ammoFor).
    ...plus('ammunition', 'Munición', 'Ammunition', 'ammo', [U, R, V], {
      base: 'ammo',
      note: '+N a la tirada de ataque y al daño del disparo, además del bono del arma. La pieza pierde la magia al impactar.',
    }),
    {
      id: 'flame-tongue',
      name: 'Lengua de fuego',
      english: 'Flame Tongue',
      rarity: R,
      attune: true,
      base: 'weapon',
      extraDamage: [{ dice: '2d6', type: 'fire' }],
      note: 'Acción adicional para encender o apagar la hoja; el daño extra solo encendida.',
    },
    {
      id: 'frost-brand',
      name: 'Marca de escarcha',
      english: 'Frost Brand',
      rarity: V,
      attune: true,
      base: 'weapon',
      extraDamage: [{ dice: '1d6', type: 'cold' }],
      resist: ['fire'],
    },
    {
      id: 'sun-blade',
      name: 'Hoja solar',
      english: 'Sun Blade',
      rarity: R,
      attune: true,
      base: 'weapon',
      baseHint: 'espada larga',
      weapon: 2,
      damageType: 'radiant',
      finesse: true,
      extraDamage: [{ dice: '1d8', type: 'radiant', vs: 'no muertos' }],
      note: 'Hoja de luz: daño radiante, sutil. Cuenta como espada larga o corta para la competencia.',
    },
    {
      id: 'dragon-slayer',
      name: 'Matadragones',
      english: 'Dragon Slayer',
      rarity: R,
      base: 'weapon',
      weapon: 1,
      extraDamage: [{ dice: '3d6', type: '', vs: 'dragones' }],
    },
    {
      id: 'giant-slayer',
      name: 'Matagigantes',
      english: 'Giant Slayer',
      rarity: R,
      base: 'weapon',
      weapon: 1,
      extraDamage: [{ dice: '2d6', type: '', vs: 'gigantes' }],
      note: 'Contra un gigante, además, salvación de FUE CD 15 o queda derribado.',
    },
    {
      id: 'vicious-weapon',
      name: 'Arma despiadada',
      english: 'Vicious Weapon',
      rarity: R,
      base: 'weapon',
      extraDamage: [{ flat: 7, type: '', crit: true }],
      note: 'Con un 20 natural, +7 al daño del tipo del arma.',
    },
    {
      id: 'javelin-of-lightning',
      name: 'Jabalina del relámpago',
      english: 'Javelin of Lightning',
      rarity: U,
      base: 'weapon',
      baseHint: 'jabalina',
      charges: { max: 1, regain: '1' },
      extraDamage: [{ dice: '4d6', type: 'lightning', vs: 'lanzada como rayo' }],
      note: 'Una vez por amanecer: rayo de 120 pies, 4d6 relámpago (DES CD 13, mitad); el objetivo recibe además el daño de la jabalina + 4d6 relámpago.',
    },
    {
      id: 'dagger-of-venom',
      name: 'Daga de veneno',
      english: 'Dagger of Venom',
      rarity: R,
      base: 'weapon',
      baseHint: 'daga',
      weapon: 1,
      charges: { max: 1, regain: '1' },
      extraDamage: [{ dice: '2d10', type: 'poison', vs: 'veneno activado y falla CON CD 15' }],
      note: 'Una vez por amanecer, con una acción, la hoja se cubre de veneno: al impactar, salvación de CON CD 15 o 2d10 veneno y envenenado 1 minuto.',
    },
    // Focos de lanzamiento
    ...focus('rod-of-the-pact-keeper', 'Vara del guardián del pacto', 'Rod of the Pact Keeper', 'brujo'),
    ...focus('wand-of-the-war-mage', 'Varita del mago de guerra', 'Wand of the War Mage', 'lanzador de conjuros', {
      dc: false,
    }),
    ...focus('amulet-of-the-devout', 'Amuleto del devoto', 'Amulet of the Devout', 'clérigo o paladín'),
    ...focus('arcane-grimoire', 'Grimorio arcano', 'Arcane Grimoire', 'mago'),
    ...focus('bloodwell-vial', 'Vial de sangre', 'Bloodwell Vial', 'hechicero'),
    ...focus('moon-sickle', 'Hoz lunar', 'Moon Sickle', 'druida o explorador'),
    ...focus('all-purpose-tool', 'Herramienta multiuso', 'All-Purpose Tool', 'artífice'),
    ...focus('rhythm-makers-drum', 'Tambor del ritmo', "Rhythm-Maker's Drum", 'bardo'),
    // Cargas
    {
      id: 'wand-of-magic-missiles',
      name: 'Varita de proyectiles mágicos',
      english: 'Wand of Magic Missiles',
      rarity: U,
      charges: { max: 7, regain: '1d6+1' },
      note: 'Una carga: Proyectil mágico de nivel 1; +1 nivel por carga extra.',
    },
    {
      id: 'wand-of-web',
      name: 'Varita de telaraña',
      english: 'Wand of Web',
      rarity: U,
      attune: 'lanzador de conjuros',
      charges: { max: 7, regain: '1d6+1' },
      note: 'Una carga: Telaraña (CD 15).',
    },
    {
      id: 'wand-of-fireballs',
      name: 'Varita de bolas de fuego',
      english: 'Wand of Fireballs',
      rarity: R,
      attune: 'lanzador de conjuros',
      charges: { max: 7, regain: '1d6+1' },
      note: 'Una carga: Bola de fuego de nivel 3 (CD 15); +1 nivel por carga extra.',
    },
    {
      id: 'wand-of-lightning-bolts',
      name: 'Varita de relámpagos',
      english: 'Wand of Lightning Bolts',
      rarity: R,
      attune: 'lanzador de conjuros',
      charges: { max: 7, regain: '1d6+1' },
      note: 'Una carga: Relámpago de nivel 3 (CD 15); +1 nivel por carga extra.',
    },
    {
      id: 'staff-of-healing',
      name: 'Bastón de curación',
      english: 'Staff of Healing',
      rarity: R,
      attune: 'bardo, clérigo o druida',
      charges: { max: 10, regain: '1d6+4' },
      note: 'Curar heridas (1 carga por nivel), Restablecimiento menor (2), Sanación masiva (5).',
    },
    {
      id: 'staff-of-the-woodlands',
      name: 'Bastón de los bosques',
      english: 'Staff of the Woodlands',
      rarity: R,
      attune: 'druida',
      spellAttack: 2,
      charges: { max: 10, regain: '1d6+4' },
      note: '+2 al ataque de conjuro. Amistad animal, Hablar con animales, Piel robliza y más con cargas.',
    },
    {
      id: 'staff-of-fire',
      name: 'Bastón de fuego',
      english: 'Staff of Fire',
      rarity: V,
      attune: 'druida, hechicero, brujo o mago',
      resist: ['fire'],
      charges: { max: 10, regain: '1d6+4' },
      note: 'Manos ardientes (1), Bola de fuego (3), Muro de fuego (4).',
    },
    {
      id: 'pearl-of-power',
      name: 'Perla de poder',
      english: 'Pearl of Power',
      rarity: U,
      attune: 'lanzador de conjuros',
      charges: { max: 1, regain: '1' },
      note: 'Acción: recuperás un espacio gastado de nivel 3 o menor.',
    },
    {
      id: 'cape-of-the-mountebank',
      name: 'Capa del charlatán',
      english: 'Cape of the Mountebank',
      rarity: R,
      charges: { max: 1, regain: '1' },
      note: 'Una vez por día: Puerta dimensional como acción.',
    },
    {
      id: 'necklace-of-fireballs',
      name: 'Collar de bolas de fuego',
      english: 'Necklace of Fireballs',
      rarity: R,
      charges: { max: 6, regain: '0' },
      note: 'Cada cuenta: Bola de fuego de nivel 3 (CD 15); no se recuperan.',
    },
    {
      id: 'boots-of-speed',
      name: 'Botas de velocidad',
      english: 'Boots of Speed',
      rarity: R,
      attune: true,
      note: 'Acción adicional: velocidad doble y ataques de oportunidad con desventaja, 10 minutos por día.',
    },
    {
      id: 'winged-boots',
      name: 'Botas aladas',
      english: 'Winged Boots',
      rarity: U,
      attune: true,
      note: 'Velocidad de vuelo igual a la de caminar, hasta 4 horas por día.',
    },
    // Utilidad
    {
      id: 'bag-of-holding',
      name: 'Bolsa de contención',
      english: 'Bag of Holding',
      rarity: U,
      note: 'Hasta 500 libras o 64 pies cúbicos; pesa 15 libras.',
    },
    {
      id: 'immovable-rod',
      name: 'Vara inamovible',
      english: 'Immovable Rod',
      rarity: U,
      note: 'Con un botón queda fija en el aire; aguanta 8.000 libras.',
    },
    {
      id: 'goggles-of-night',
      name: 'Gafas de visión nocturna',
      english: 'Goggles of Night',
      rarity: U,
      note: 'Visión en la oscuridad 60 pies (o +60 si ya tenés).',
    },
    {
      id: 'eyes-of-the-eagle',
      name: 'Ojos de águila',
      english: 'Eyes of the Eagle',
      rarity: U,
      attune: true,
      note: 'Ventaja en Percepción por la vista.',
    },
    {
      id: 'gloves-of-thievery',
      name: 'Guantes del ladrón',
      english: 'Gloves of Thievery',
      rarity: U,
      note: '+5 a Juego de manos y a abrir cerraduras.',
    },
    {
      id: 'hat-of-disguise',
      name: 'Sombrero del disfraz',
      english: 'Hat of Disguise',
      rarity: U,
      attune: true,
      note: 'Disfrazarse a voluntad.',
    },
    {
      id: 'helm-of-comprehending-languages',
      name: 'Yelmo de comprensión de idiomas',
      english: 'Helm of Comprehending Languages',
      rarity: U,
      note: 'Comprensión idiomática a voluntad.',
    },
    {
      id: 'driftglobe',
      name: 'Globo flotante',
      english: 'Driftglobe',
      rarity: U,
      note: 'Luz o Luz del día (una vez por amanecer); flota cerca tuyo.',
    },
    {
      id: 'decanter-of-endless-water',
      name: 'Jarra de agua infinita',
      english: 'Decanter of Endless Water',
      rarity: U,
      note: 'Arroyo, fuente o géiser de agua a voluntad.',
    },
    // Pociones
    {
      id: 'potion-of-healing',
      name: 'Poción de curación',
      english: 'Potion of Healing',
      rarity: C,
      heal: '2d4+2',
      consumable: true,
    },
    {
      id: 'potion-of-greater-healing',
      name: 'Poción de curación mayor',
      english: 'Potion of Greater Healing',
      rarity: U,
      heal: '4d4+4',
      consumable: true,
    },
    {
      id: 'potion-of-superior-healing',
      name: 'Poción de curación superior',
      english: 'Potion of Superior Healing',
      rarity: R,
      heal: '8d4+8',
      consumable: true,
    },
    // Pergamino de conjuro (DMG p. 200): el conjuro se elige al agregarlo.
    {
      id: 'spell-scroll',
      name: 'Pergamino de conjuro',
      english: 'Spell Scroll',
      rarity: 'según el nivel',
      consumable: true,
      scroll: true,
      note: 'Si el conjuro está en la lista de tu clase, podés leerlo para lanzarlo sin componentes materiales y sin gastar espacio. Si es de un nivel mayor al que podés lanzar, hacés una prueba con tu característica de lanzamiento (CD 10 + nivel del conjuro). El pergamino se deshace al usarlo.',
    },
    {
      id: 'potion-of-supreme-healing',
      name: 'Poción de curación suprema',
      english: 'Potion of Supreme Healing',
      rarity: V,
      heal: '10d4+20',
      consumable: true,
    },
  ];

  const ABIL = ['str', 'dex', 'con', 'int', 'wis', 'cha'];
  const NUM = [
    'ac',
    'acUnarmored',
    'unarmoredBase',
    'save',
    'check',
    'spellAttack',
    'spellDC',
    'weapon',
    'ammo',
    'armor',
    'shield',
    'hitBonus',
    'dmgBonus',
  ];
  const byId = id => ITEMS.find(x => x.id === id || x.aliasIds?.includes(id));
  // Pergamino de conjuro: rareza, CD y bono de ataque según el nivel del conjuro (DMG p. 200).
  const SCROLL = [
    ['común', 13, 5],
    ['común', 13, 5],
    ['poco común', 13, 5],
    ['poco común', 15, 7],
    ['raro', 15, 7],
    ['raro', 17, 9],
    ['muy raro', 17, 9],
    ['muy raro', 18, 10],
    ['muy raro', 18, 10],
    ['legendario', 19, 11],
  ];
  const scrollSpell = id => root.Catalog?.spells.find(x => x.id === id);
  function scroll(level) {
    const [rarity, dc, attack] = SCROLL[Math.max(0, Math.min(9, level))];
    return { rarity, dc, attack };
  }
  const rows = s => (s.inventory || []).filter(x => x.magic && x.qty > 0);
  // Activo: en el inventario y, si pide sintonía, sintonizado.
  const active = s => rows(s).filter(x => !x.magic.attune || x.magic.attuned);
  const sum = (s, k) => active(s).reduce((a, x) => a + (Number(x.magic[k]) || 0), 0);
  const attunedCount = s => (s.inventory || []).filter(x => x.magic?.attune && x.magic.attuned).length;
  const resistanceTypes = it =>
    (root.Defenses?.TYPES || []).filter(([t]) => !it.resistTypes || it.resistTypes.includes(t));

  // Datos que se copian a la fila del inventario.
  function fromCatalog(id, picks = {}) {
    const it = byId(id);
    if (!it) throw Error('Objeto mágico desconocido.');
    const m = { id: it.id, rarity: it.rarity, attune: it.attune || false, attuned: false };
    if (it.note) m.note = it.note;
    for (const k of NUM) if (it[k]) m[k] = it[k];
    if (it.set) m.set = { ...it.set };
    if (it.resist === 'choose') {
      if (!picks.resist) throw Error('Elegí el tipo de daño de la resistencia.');
      if (it.resistDuration)
        m.note = `Al tomarla, ganás resistencia al daño de ${root.Defenses?.label(picks.resist) || picks.resist} durante ${it.resistDuration}.`;
      else m.resist = [picks.resist];
    } else if (it.resist) m.resist = it.resist.slice();
    if (it.immune) m.immune = it.immune.slice();
    if (it.conditionImmune) m.conditionImmune = it.conditionImmune.slice();
    if (it.charges) m.charges = { ...it.charges, spent: 0 };
    if (it.heal) m.heal = it.heal;
    if (it.consumable) m.consumable = true;
    if (it.extra) m.extra = it.extra;
    Object.assign(m, cleanFx(it));
    if (it.spellImmune) m.spellImmune = it.spellImmune.slice();
    if (it.noArmorPenalty) m.noArmorPenalty = true;
    const sp = it.scroll && scrollSpell(picks.spell);
    if (sp) {
      m.spell = sp.id;
      m.spellLevel = sp.level;
      m.rarity = scroll(sp.level).rarity;
    }
    return m;
  }

  // ---------- Efectos leídos del texto de un objeto oficial ----------
  // Los objetos de los libros traen solo su texto: de ahí salen los bonos que la ficha sabe aplicar
  // (+N de armas y armaduras, CA, salvaciones, conjuros, puntuaciones fijas, resistencias, curación de
  // pociones y cargas). Lo demás se sigue leyendo en el texto del objeto.
  const ABIL_RE = [
    ['str', 'fuerza|strength'],
    ['dex', 'destreza|dexterity'],
    ['con', 'constituci[oó]n|constitution'],
    ['int', 'inteligencia|intelligence'],
    ['wis', 'sabidur[ií]a|wisdom'],
    ['cha', 'carisma|charisma'],
  ];
  const DMG_WORDS = [
    ['acid', '[aá]cido|acid'],
    ['bludgeoning', 'contundente|bludgeoning'],
    ['cold', 'fr[ií]o|cold'],
    ['fire', 'fuego|fire'],
    ['force', 'fuerza|force'],
    ['lightning', 'rel[aá]mpago|rayo|el[eé]ctrico|lightning'],
    ['necrotic', 'necr[oó]tico|necrotic'],
    ['piercing', 'perforante|piercing'],
    ['poison', 'veneno|poison'],
    ['psychic', 'ps[ií]quico|psychic'],
    ['radiant', 'radiante|radiant'],
    ['slashing', 'cortante|slashing'],
    ['thunder', 'trueno|thunder'],
  ];
  // El texto leído a veces sigue con el objeto siguiente («ESPEJO DEL PASADO Objeto maravilloso…»).
  function ownText(text) {
    const t = String(text || '').replace(/\s+/g, ' ');
    const next =
      /\b[A-ZÁÉÍÓÚÑ]{2,}(?:\s+[A-ZÁÉÍÓÚÑ]{2,})+\s+(?:Objeto|Arma|Armadura|Anillo|Varita|Bast[oó]n|Vara|Poci[oó]n|Pergamino|Wondrous|Weapon|Armor|Ring|Wand|Staff|Rod|Potion|Scroll)\b/.exec(
        t.slice(40),
      );
    return next ? t.slice(0, 40 + next.index).trim() : t;
  }
  function derive(it, row = {}) {
    let t = ownText(row.text);
    // Las piedras Ioun traen en un mismo texto todas sus variantes.
    if (/\bioun\b/i.test(it.name || '')) t = '';
    const d = String((row.detail || '') + ' ' + (row.kind || '')).toLowerCase();
    const out = {};
    const plus = /\+\s?(\d)\b/.exec(it.name || '')?.[1];
    const num = re => {
      const m = re.exec(t);
      return m ? Number(m[1]) : 0;
    };
    const hint = (/\(([^)]{2,60})\)/.exec(row.detail || '')?.[1] || '').trim();
    // Munición mágica de los libros («Arma (cualquier munición)», flechas asesinas…): la gasta el arco.
    if (/^\s*(arma|weapon)\b/.test(d) && /munici[oó]n|ammunition|flecha|arrow/i.test(d + ' ' + (it.name || ''))) {
      const n = Number(plus) || num(/\+\s?(\d)[^.]{0,30}?(?:tiradas de ataque|attack(?: and damage)? rolls)/i);
      if (n) out.ammo = n;
      out.base = 'ammo';
      if (/flecha|arrow/i.test(it.name || '')) out.baseHint = 'flecha';
    } else if (/^\s*(arma|weapon)\b/.test(d)) {
      const n = Number(plus) || num(/\+\s?(\d)[^.]{0,30}?(?:tiradas de ataque|attack(?: and damage)? rolls)/i);
      if (n) out.weapon = n;
      out.base = 'weapon';
      if (hint) out.baseHint = hint;
    } else if (/escudo|shield/.test(d) && /^\s*(armadura|armor|escudo|shield)\b/.test(d)) {
      const n = Number(plus) || num(/\+\s?(\d)[^.]{0,40}?\b(?:CA|AC|clase de armadura|armor class)\b/i);
      if (n) out.shield = n;
      out.base = 'shield';
    } else if (/^\s*(armadura|armor)\b/.test(d)) {
      const n = Number(plus) || num(/\+\s?(\d)[^.]{0,40}?\b(?:CA|AC|clase de armadura|armor class)\b/i);
      if (n) out.armor = n;
      out.base = 'armor';
      if (hint) out.baseHint = hint;
    } else {
      const ac = num(
        /\+\s?(\d)\s*(?:de bonificador\s*)?(?:a\s?la|bonus to(?: your)?)\s*(?:CA|AC|clase de armadura|armor class)\b/i,
      );
      if (ac) out.ac = ac;
      // Salvaciones en general (no «de Destreza»).
      const sv =
        /\+\s?(\d)[^.]{0,40}?(?:tiradas de salvaci[oó]n|saving throws)(?! de (?:fuerza|destreza|constituci|inteligencia|sabidur|carisma))/i.exec(
          t,
        );
      if (sv && !/(strength|dexterity|constitution|intelligence|wisdom|charisma) saving throws/i.test(sv[0]))
        out.save = Number(sv[1]);
      const sa = /\+\s?(\d)[^.]{0,60}?(?:tiradas de ataque (?:de|con) conjuros?|spell attack rolls)[^.]*/i.exec(t);
      if (sa) {
        out.spellAttack = Number(sa[1]);
        if (/CD de (?:salvaci[oó]n de )?(?:tus )?conjuros|spell save DC/i.test(sa[0])) out.spellDC = Number(sa[1]);
      }
    }
    for (const [k, words] of ABIL_RE) {
      const m = new RegExp(
        `(?:puntuaci[oó]n de|your)\\s+(?:${words})\\s+(?:score\\s+)?(?:pasa a ser|cambia a|es de|es|is|becomes|changes to)\\s+(\\d{2})`,
        'i',
      ).exec(t);
      if (m && Number(m[1]) >= 10 && Number(m[1]) <= 30) (out.set ||= {})[k] = Number(m[1]);
    }
    const res = new Set();
    for (const m of t.matchAll(
      /(?<!ignora(?:s|n)? la )resistencia (?:al|a los|contra el|contra) daño ((?:de |por )?[a-záéíóúñ]+(?:(?:, | y | o )(?:de |por )?[a-záéíóúñ]+)*)/gi,
    ))
      for (const [k, words] of DMG_WORDS) if (new RegExp(`\\b(${words})\\b`, 'i').test(m[1])) res.add(k);
    for (const m of t.matchAll(/(?<!ignores? )resistance to ((?:[a-z]+(?:, | and | or ))*[a-z]+) damage/gi))
      for (const [k, words] of DMG_WORDS) if (new RegExp(`\\b(${words})\\b`, 'i').test(m[1])) res.add(k);
    // «Elegí un tipo» o una lista larga: se deja para el texto.
    if (res.size && res.size <= 3 && !/a tu elecci[oó]n|of your choice|elige|choose/i.test(t.slice(0, 400)))
      out.resist = [...res];
    const heal = /(?:recuperas?|regain)\s+(\d+)d(\d+)\s*\+\s*(\d+)\s+(?:puntos de golpe|hit points)/i.exec(t);
    if (heal) out.heal = `${heal[1]}d${heal[2]}+${heal[3]}`;
    if (/poci[oó]n|potion|pergamino|scroll|aceite|oil|elixir/.test(d + ' ' + (it.name || '').toLowerCase())) {
      // Lo que da una poción dura un rato: no se suma a la ficha como si fuera un anillo.
      out.consumable = true;
      for (const k of ['ac', 'save', 'spellAttack', 'spellDC', 'set', 'resist']) delete out[k];
    }
    if (!it.charges) {
      const c = /(?:tiene|has|contiene|dispone de)\s+(\d{1,2})\s+(?:cargas|charges)\b/i.exec(t);
      if (c && Number(c[1]) > 0) it.charges = { max: Number(c[1]), regain: '0' };
    }
    if (it.charges && it.charges.regain === '0') {
      const r =
        /(?:recupera|regains)\s+(?:\w+\s){0,3}?(\d+d\d+(?:\s*\+\s*\d+)?|\d+)\s+(?:de (?:sus|las) )?(?:cargas|expended charges|charges)/i.exec(
          t,
        );
      if (r) out.charges = { ...it.charges, regain: r[1].replace(/\s/g, '') };
      else if (/(?:recupera|regains) (?:todas|all)/i.test(t))
        out.charges = { ...it.charges, regain: String(it.charges.max) };
    }
    return out;
  }

  // ---------- Efectos de arma ----------
  // Un solo esquema para el catálogo, el homebrew de la mesa y los ajustes de cada arma en la ficha:
  //   weapon / ammo (y `magic` en los ajustes del arma): +N al ataque y al daño · hitBonus · dmgBonus
  //   extraDamage: [{ dice: '1d6' | flat: N, type: 'fire' | '' (el del arma), vs?: 'no muertos', crit?: true }]
  //   damageType: el arma hace daño de otro tipo (Hoja solar: radiante)
  //   magical · silvered (plateada) · adamantine · finesse (sutil) · ignoreResistance: ['fire', …]
  // `extra` («2d6 fuego», fichas y objetos viejos) se sigue leyendo con parseExtra.
  const TYPE_KEYS = DMG_WORDS.map(([k]) => k);
  const DICE_RE = /^([1-9]\d?)d([1-9]\d{0,2})$/;
  const typeLabel = t => (t ? root.Defenses?.label(t) || t : '');
  function damageType(word) {
    const w = String(word || '').trim();
    if (!w) return '';
    if (TYPE_KEYS.includes(w)) return w;
    const hit = DMG_WORDS.find(([, words]) => new RegExp(`^(?:de )?(?:${words})$`, 'i').test(w));
    return hit ? hit[0] : root.Defenses?.normalize(w) || '';
  }
  // «2d6 fuego», «1d8 radiante (no muertos)», «3d6 (dragones)», «1d6 fuego + 2 frío».
  function parseExtra(text) {
    const out = [];
    for (const piece of String(text || '').split(/\s*[+;,]\s*(?=\d)/)) {
      const m = /^\+?\s*(\d+d\d+|\d+)\s*([^()]*?)\s*(?:\(([^)]*)\))?\s*$/i.exec(piece.trim());
      if (!m) continue;
      const dice = m[1].toLowerCase();
      const row = DICE_RE.test(dice)
        ? { dice }
        : /^\d+$/.test(dice) && +dice >= 1 && +dice <= 99
          ? { flat: +dice }
          : null;
      if (!row) continue;
      row.type = damageType(m[2]);
      if (m[3]?.trim()) row.vs = m[3].trim().slice(0, 60);
      out.push(row);
      if (out.length === 4) break;
    }
    return out;
  }
  // ---------- Tipos de criatura («Solo contra») ----------
  // Id del tipo y su nombre en plural, como se lee en «+1d8 radiante · contra muertos vivientes».
  const CREATURE_TYPES = [
    ['aberration', 'aberraciones'],
    ['beast', 'bestias'],
    ['celestial', 'celestiales'],
    ['construct', 'constructos'],
    ['dragon', 'dragones'],
    ['elemental', 'elementales'],
    ['fey', 'feéricos'],
    ['fiend', 'infernales'],
    ['giant', 'gigantes'],
    ['humanoid', 'humanoides'],
    ['monstrosity', 'monstruosidades'],
    ['ooze', 'cienos'],
    ['plant', 'plantas'],
    ['undead', 'muertos vivientes'],
  ];
  const CREATURE_KEYS = CREATURE_TYPES.map(([k]) => k);
  // Palabras de cada tipo (sin tildes). «No muertos» y los enjambres («enjambre de bestias») también cuentan.
  const CREATURE_WORDS = [
    ['undead', /\b(?:muertos? vivientes?|no muertos?|undead)\b/],
    ['aberration', /\b(?:aberracion(?:es)?|aberrations?)\b/],
    ['beast', /\b(?:bestias?|beasts?)\b/],
    ['celestial', /\b(?:celestial(?:es)?)\b/],
    ['construct', /\b(?:constructos?|constructs?)\b/],
    ['dragon', /\b(?:dragon(?:es)?|dragons?)\b/],
    ['elemental', /\b(?:elemental(?:es)?)\b/],
    ['fey', /\b(?:fee?ricos?|fee?ricas?|fey|hadas?)\b/],
    ['fiend', /\b(?:infernal(?:es)?|fiends?|demonios?|diablos?|demons?|devils?)\b/],
    ['giant', /\b(?:gigantes?|giants?)\b/],
    ['humanoid', /\b(?:humanoides?|humanoids?)\b/],
    ['monstrosity', /\b(?:monstruosidad(?:es)?|monstrosit(?:y|ies))\b/],
    ['ooze', /\b(?:cienos?|oozes?|limos?)\b/],
    ['plant', /\b(?:plantas?|plants?)\b/],
  ];
  const foldText = s =>
    String(s || '')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase();
  // Tipo de un bloque («humanoide (goblinoide)», «muerto viviente», «Swarm of tiny beasts»…) o de un «Solo contra».
  function creatureTypeOf(text) {
    const s = foldText(text);
    if (!s.trim()) return null;
    let best = null;
    for (const [id, re] of CREATURE_WORDS) {
      const m = re.exec(s);
      if (m && (!best || m.index < best.at)) best = { id, at: m.index };
    }
    return best?.id || null;
  }
  const creatureLabel = id => CREATURE_TYPES.find(([k]) => k === id)?.[1] || '';
  // Tipo de criatura de un daño extra: el elegido, o el que nombra su texto si es solo un tipo («no muertos»).
  function vsTypeOf(row) {
    if (row?.vsType && CREATURE_KEYS.includes(row.vsType)) return row.vsType;
    const vs = foldText(row?.vs).trim();
    if (!vs) return null;
    const id = creatureTypeOf(vs);
    return id && CREATURE_WORDS.find(([k]) => k === id)[1].exec(vs)?.[0] === vs.replace(/^solo contra\s+/, '')
      ? id
      : null;
  }
  // Índices de los daños extra que se marcan solos contra un objetivo de ese tipo.
  function autoExtras(rows, targetType) {
    if (!targetType) return [];
    return (rows || []).flatMap((r, i) => ((r?.vs || r?.vsType) && vsTypeOf(r) === targetType ? [i] : []));
  }
  const fxBad = () => {
    throw Error('Revisá los efectos del arma.');
  };
  function cleanExtra(list) {
    if (list === undefined) return [];
    if (!Array.isArray(list) || list.length > 4) fxBad();
    return list.map(r => {
      if (!r || typeof r !== 'object' || Array.isArray(r)) fxBad();
      const out = {};
      if (r.dice !== undefined) {
        if (typeof r.dice !== 'string' || !DICE_RE.test(r.dice) || r.flat !== undefined) fxBad();
        out.dice = r.dice;
      } else if (Number.isInteger(r.flat) && r.flat >= 1 && r.flat <= 99) out.flat = r.flat;
      else fxBad();
      if (r.type !== undefined && r.type !== '' && !TYPE_KEYS.includes(r.type)) fxBad();
      out.type = r.type || '';
      if (r.vs !== undefined) {
        if (typeof r.vs !== 'string' || r.vs.length > 60) fxBad();
        if (r.vs.trim()) out.vs = r.vs.trim();
      }
      if (r.vsType !== undefined && r.vsType !== '') {
        if (!CREATURE_KEYS.includes(r.vsType)) fxBad();
        out.vsType = r.vsType;
        out.vs ||= creatureLabel(r.vsType);
      }
      if (r.crit !== undefined && typeof r.crit !== 'boolean') fxBad();
      if (r.crit) out.crit = true;
      return out;
    });
  }
  // Solo las claves del esquema, validadas. Lanza un error si algo no cierra.
  function cleanFx(src = {}) {
    const out = {};
    for (const k of ['hitBonus', 'dmgBonus']) {
      if (src[k] === undefined || src[k] === 0) continue;
      if (!Number.isInteger(src[k]) || src[k] < -10 || src[k] > 10) fxBad();
      out[k] = src[k];
    }
    const extra = cleanExtra(src.extraDamage);
    if (extra.length) out.extraDamage = extra;
    if (src.damageType !== undefined && src.damageType !== '') {
      if (!TYPE_KEYS.includes(src.damageType)) fxBad();
      out.damageType = src.damageType;
    }
    for (const k of ['magical', 'silvered', 'adamantine', 'finesse']) {
      if (src[k] === undefined) continue;
      if (typeof src[k] !== 'boolean') fxBad();
      if (src[k] || k === 'magical') out[k] = src[k];
    }
    if (src.ignoreResistance !== undefined) {
      const list = src.ignoreResistance;
      if (!Array.isArray(list) || list.length > 13 || list.some(t => !TYPE_KEYS.includes(t))) fxBad();
      if (list.length) out.ignoreResistance = [...new Set(list)];
    }
    return out;
  }
  function validFx(src) {
    try {
      cleanFx(src);
      return true;
    } catch {
      return false;
    }
  }
  // Lo que suma un arma, una munición o los ajustes de un arma, ya resuelto.
  function weaponFx(src = {}) {
    const n = k => (Number.isInteger(src[k]) ? src[k] : 0);
    const both = n('weapon') + n('ammo') + n('magic');
    let fx;
    try {
      fx = cleanFx(src);
    } catch {
      fx = {};
    }
    return {
      hit: both + (fx.hitBonus || 0),
      dmg: both + (fx.dmgBonus || 0),
      extra: Array.isArray(src.extraDamage) ? fx.extraDamage || [] : parseExtra(src.extra),
      damageType: fx.damageType || '',
      magical: typeof fx.magical === 'boolean' ? fx.magical : null,
      silvered: Boolean(fx.silvered),
      adamantine: Boolean(fx.adamantine),
      finesse: Boolean(fx.finesse),
      ignoreResistance: fx.ignoreResistance || [],
    };
  }
  // «2d6 fuego (no muertos)». Sin tipo, el daño es del tipo del arma.
  function extraText(rows) {
    return (rows || [])
      .map(r => {
        const when = [r.vs, r.crit ? 'solo en crítico' : ''].filter(Boolean).join(', ');
        return [r.dice || r.flat, typeLabel(r.type), when ? `(${when})` : ''].filter(Boolean).join(' ');
      })
      .join(' + ');
  }
  // Líneas para «qué hace» (Equipo, botín, buscador).
  function fxLines(m) {
    const sg = n => (n >= 0 ? '+' : '') + n,
      out = [];
    if (m.hitBonus) out.push(`${sg(m.hitBonus)} al ataque`);
    if (m.dmgBonus) out.push(`${sg(m.dmgBonus)} al daño`);
    if (m.damageType) out.push('daño ' + typeLabel(m.damageType));
    for (const r of Array.isArray(m.extraDamage) ? m.extraDamage : []) out.push('+' + extraText([r]));
    if (m.magical === false) out.push('no mágica');
    if (m.silvered) out.push('plateada');
    if (m.adamantine) out.push('adamantina');
    if (m.finesse) out.push('sutil');
    if (m.ignoreResistance?.length) out.push('ignora resistencia a ' + m.ignoreResistance.map(typeLabel).join(', '));
    return out;
  }
  // Ajustes de ataque de un arma mágica u homebrew: copia sus efectos (la ficha los puede cambiar en Ajustes).
  function attackSettings(m = {}) {
    let fx = {};
    try {
      fx = cleanFx(m);
    } catch {}
    return {
      ability: 'auto',
      proficient: 'auto',
      magic: m.weapon || 0,
      extra: fx.extraDamage ? '' : m.extra || '',
      ...fx,
    };
  }

  // ---------- Filas del inventario ----------
  const fold = s =>
    String(s || '')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, ' ')
      .trim();
  const BASE_OK = {
    weapon: x => x.weapon,
    ammo: x => ['arrow', 'crossbow-bolt'].includes(x.id),
    armor: x => x.armor && x.armor.type !== 'shield',
    shield: x => x.armor?.type === 'shield',
  };
  function bases(kind) {
    const all = Object.values(root.EquipmentData?.items || {});
    return all.filter(BASE_OK[kind] || (() => false)).sort((a, b) => a.name.localeCompare(b.name, 'es'));
  }
  // Otros nombres que usan las traducciones de los libros.
  const BASE_ALIAS = {
    'hacha de guerra': 'battleaxe',
    mangual: 'flail',
    flagelo: 'flail',
    'espada grande': 'greatsword',
    'hacha a dos manos': 'greataxe',
    'maza a dos manos': 'maul',
    'camisa de malla': 'chain-shirt',
    'lanza de caballeria': 'lance',
    momingstar: 'morningstar',
  };
  // El arma o armadura que nombra el libro («Arma (espada larga)»), si hay una sola.
  function baseFor(it) {
    if (!it?.base) return '';
    const list = bases(it.base);
    if (it.base === 'shield') return list[0]?.id || '';
    const h = fold(it.baseHint);
    if (!h || /\b(cualquier|any|cualquiera|ligera|light|medium|heavy|pesada)\b/.test(h)) return '';
    const slug = (BASE_ALIAS[h] || h).replace(/ /g, '-');
    const hit =
      list.find(x => fold(x.name) === h || x.id === slug || x.id === slug + '-armor') ||
      (h.length > 3 && list.find(x => fold(x.name).startsWith(h)));
    return hit?.id || '';
  }
  // La fila que agrega a la ficha. La usan la ficha (Añadir objeto mágico), el botín y lo que entrega el DM.
  function inventoryRow(id, { base = '', resist = '', spell = '', qty = 1, uid, notes = '' } = {}) {
    const it = byId(id);
    if (!it) throw Error('Objeto mágico desconocido.');
    const m = fromCatalog(it.id, { resist: resist || (it.resist === 'choose' ? 'fire' : ''), spell });
    if (it.scroll && !m.spell) throw Error('Elegí el conjuro del pergamino.');
    const b = it.base ? root.EquipmentData?.items[base || baseFor(it)] : null;
    const usable = b && BASE_OK[it.base](b) ? b : null;
    const n = it.weapon || it.armor || it.shield || it.ammo;
    const name = it.scroll
      ? `${it.name}: ${scrollSpell(m.spell).name}`
      : !usable
        ? it.name
        : n && /\+\d$/.test(it.name)
          ? `${usable.name} +${n}`
          : `${it.name} (${usable.name})`;
    const row = {
      id: uid || 'magic-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
      name: it.resist === 'choose' && resist ? `${name} (${root.Defenses?.label(resist) || resist})` : name,
      qty: Math.max(1, Math.min(99, Math.trunc(Number(qty)) || 1)),
      category: usable ? usable.category : it.consumable || it.heal ? 'Consumibles' : 'Tesoro',
      notes: String(notes || '').slice(0, 2000),
      location: 'Encima',
      weight: usable ? usable.weight : null,
      magic: m,
    };
    if (usable) row.equipmentId = usable.id;
    if (it.base === 'weapon') row.attack = attackSettings(m);
    return row;
  }

  // ---------- Objetos homebrew de la mesa ----------
  // party.homebrew (kind 'item'): data { text, category, weight, itemType, base, magic }. `magic` usa el mismo
  // esquema que el catálogo (rarity, attune, CA, salvaciones, resistencias, cargas, efectos de arma…).
  const ITEM_TYPES = ['gear', 'weapon', 'ammo', 'armor', 'shield', 'potion'];
  const HB_KEYS = [
    'rarity',
    'attune',
    ...NUM,
    'set',
    'resist',
    'immune',
    'conditionImmune',
    'charges',
    'heal',
    'consumable',
    'note',
    'hitBonus',
    'dmgBonus',
    'extraDamage',
    'damageType',
    'magical',
    'silvered',
    'adamantine',
    'finesse',
    'ignoreResistance',
  ];
  // Lo que guarda el DM: se valida igual que una fila del inventario. Devuelve null si no tiene mecánicas.
  function cleanMagic(src) {
    if (src === undefined || src === null) return null;
    if (typeof src !== 'object' || Array.isArray(src)) throw Error('Revisá los efectos del objeto.');
    const m = {};
    for (const k of HB_KEYS) if (src[k] !== undefined && src[k] !== '' && src[k] !== 0) m[k] = src[k];
    if (m.attune !== undefined && m.attune !== true && (typeof m.attune !== 'string' || m.attune.length > 80))
      throw Error('Revisá la sintonía.');
    if (m.charges) m.charges = { max: m.charges.max, regain: String(m.charges.regain ?? '0'), spent: 0 };
    for (const k of ['resist', 'immune']) if (Array.isArray(m[k]) && !m[k].length) delete m[k];
    if (m.set && !Object.keys(m.set).length) delete m.set;
    Object.assign(m, cleanFx(m));
    try {
      validate({ inventory: [{ magic: { rarity: '', attune: false, attuned: false, ...m } }] });
    } catch {
      throw Error('Revisá los efectos del objeto.');
    }
    return Object.keys(m).length ? m : null;
  }
  const HB_BASE = { weapon: 'weapon', ammo: 'ammo', armor: 'armor', shield: 'shield' };
  // La fila del inventario de un objeto homebrew ({ id, name, data } de la mesa).
  function homebrewRow(entry, { qty = 1, notes = '', uid } = {}) {
    const d = entry?.data || {};
    const type = ITEM_TYPES.includes(d.itemType) ? d.itemType : 'gear';
    const kind = HB_BASE[type];
    const b = kind && root.EquipmentData?.items[d.base];
    const base = b && BASE_OK[kind](b) ? b : null;
    let fx = {};
    try {
      fx = cleanMagic(d.magic) || {};
    } catch {}
    const text = String(d.text || '').trim();
    const extra = String(notes || '').trim();
    const row = {
      id: uid || 'item-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
      homebrewId: String(entry.id || '').slice(0, 100),
      name: String(entry.name || 'Objeto de la mesa').slice(0, 150),
      qty: Math.max(1, Math.min(9999, Math.trunc(Number(qty)) || 1)),
      category: base
        ? base.category
        : String(d.category || (type === 'potion' ? 'Consumibles' : 'Equipo')).slice(0, 100),
      weight: Number.isFinite(d.weight) ? d.weight : (base?.weight ?? null),
      location: 'Con el personaje',
      notes: ([text, extra].filter(Boolean).join('\n\n') || 'Objeto de la mesa').slice(0, 12000),
    };
    if (base) row.equipmentId = base.id;
    // Un arma no mágica (plateada, por ejemplo) lleva sus efectos solo en los ajustes de ataque.
    const weaponOnly = type === 'weapon' && fx.magical === false && !fx.rarity && !fx.attune;
    const keys = Object.keys(fx).filter(k => !['magical', 'rarity'].includes(k));
    if (!weaponOnly && (fx.rarity || keys.length || type === 'potion')) {
      const { rarity = '', attune = false, charges, ...rest } = fx;
      row.magic = { id: 'homebrew', rarity, attune, attuned: false, ...rest };
      if (charges) row.magic.charges = { ...charges, spent: 0 };
      if (type === 'potion') row.magic.consumable = true;
      if (row.qty > 99) row.qty = 99;
    }
    if (type === 'weapon' && base) row.attack = attackSettings(fx);
    return row;
  }

  // ---------- Efectos en la ficha ----------
  function setScores(s) {
    const out = {};
    for (const x of active(s))
      for (const [k, v] of Object.entries(x.magic.set || {})) out[k] = Math.max(out[k] || 0, v);
    return out;
  }
  // Bonos de CA. En modo de equipo, la armadura y el escudo mágicos solo cuentan si están equipados.
  function acBonuses(s, { worn = false, shield = false, armorId = '', shieldId = '' } = {}) {
    const out = [];
    for (const x of active(s)) {
      const m = x.magic;
      if (m.ac) out.push({ label: x.name, value: m.ac });
      if (m.acUnarmored && !worn && !shield) out.push({ label: x.name, value: m.acUnarmored });
      if (m.armor && x.id === armorId) out.push({ label: x.name, value: m.armor });
      if (m.shield && x.id === shieldId) out.push({ label: x.name, value: m.shield });
    }
    return out;
  }
  const unarmoredBase = s => active(s).reduce((a, x) => Math.max(a, x.magic.unarmoredBase || 0), 0);
  const save = s => sum(s, 'save');
  const check = s => sum(s, 'check');
  const spellAttack = s => sum(s, 'spellAttack');
  const spellDC = s => sum(s, 'spellDC');
  // Inmunidad a un conjuro concreto (Broche de escudo: Proyectil mágico).
  const spellImmune = (s, id) => active(s).find(x => x.magic.spellImmune?.includes(id)) || null;
  function defenses(s) {
    const out = { resist: [], immune: [], conditions: [] };
    for (const x of active(s)) {
      for (const t of x.magic.resist || []) out.resist.push([t, x.name]);
      for (const t of x.magic.immune || []) out.immune.push([t, x.name]);
      for (const c of x.magic.conditionImmune || []) out.conditions.push(c);
    }
    return out;
  }

  // Lo que hace el objeto, en una línea.
  function effects(m) {
    const sg = n => (n >= 0 ? '+' : '') + n,
      out = [];
    if (m.weapon) out.push(`${sg(m.weapon)} al ataque y al daño`);
    if (m.ammo) out.push(`${sg(m.ammo)} al ataque y al daño del disparo`);
    if (m.armor) out.push(`${sg(m.armor)} a la CA (equipada)`);
    if (m.shield) out.push(`${sg(m.shield)} a la CA (equipado)`);
    if (m.ac) out.push(`${sg(m.ac)} a la CA`);
    if (m.acUnarmored) out.push(`${sg(m.acUnarmored)} a la CA sin armadura ni escudo`);
    if (m.unarmoredBase) out.push(`CA ${m.unarmoredBase} + DES sin armadura`);
    if (m.save) out.push(`${sg(m.save)} a las salvaciones`);
    if (m.check) out.push(`${sg(m.check)} a las pruebas de característica`);
    if (m.spellAttack && m.spellDC) out.push(`${sg(m.spellAttack)} al ataque y a la CD de conjuros`);
    else if (m.spellAttack) out.push(`${sg(m.spellAttack)} al ataque de conjuros`);
    for (const [k, v] of Object.entries(m.set || {})) out.push(`${(root.Rules?.attrs || {})[k] || k} ${v}`);
    for (const t of m.resist || []) out.push('resistencia a ' + (root.Defenses?.label(t) || t));
    for (const t of m.immune || []) out.push('inmunidad a ' + (root.Defenses?.label(t) || t));
    if (m.extra && !Array.isArray(m.extraDamage)) out.push('+' + m.extra);
    out.push(...fxLines(m));
    if (m.spellImmune?.includes('magic-missile')) out.push('inmune a Proyectil mágico');
    if (m.charges)
      out.push(
        `${m.charges.max} cargas${m.charges.regain !== '0' ? ', recupera ' + m.charges.regain + ' al amanecer' : ''}`,
      );
    if (m.heal) out.push('cura ' + m.heal);
    if (m.spell) {
      const sc = scroll(m.spellLevel);
      out.push(`lanza ${scrollSpell(m.spell)?.name || m.spell} · CD ${sc.dc}, ataque +${sc.attack}`);
    }
    return out;
  }

  // Descanso largo («al amanecer»): cada objeto con cargas recupera las suyas. Devuelve notas para el registro.
  function dawn(s, roll = (n, d) => Array.from({ length: n }, () => 1 + Math.floor(Math.random() * d))) {
    const notes = [];
    for (const x of s.inventory || []) {
      const c = x.magic?.charges;
      if (!c || !c.spent) continue;
      const m = /^(\d+)(?:d(\d+))?(?:\+(\d+))?$/.exec(String(c.regain));
      if (!m) continue;
      const got = m[2] ? roll(Number(m[1]), Number(m[2])).reduce((a, b) => a + b, 0) + Number(m[3] || 0) : Number(m[1]);
      if (!got) continue;
      const before = c.spent;
      c.spent = Math.max(0, c.spent - got);
      notes.push(`${x.name}: +${before - c.spent} carga(s)`);
    }
    return notes;
  }

  function validate(s) {
    const bad = () => {
      throw Error('Hay un objeto mágico con datos inválidos.');
    };
    const int = (v, a, b) => Number.isInteger(v) && v >= a && v <= b;
    const txt = (v, n) => typeof v === 'string' && v.length <= n;
    for (const x of s.inventory || []) {
      const m = x.magic;
      if (m === undefined) continue;
      if (m && typeof m === 'object' && root.ContentIndex) m.id = root.ContentIndex.inventoryId(m.id, x.name);
      if (!m || typeof m !== 'object' || Array.isArray(m)) bad();
      if (m.id !== undefined && !txt(m.id, 100)) bad();
      if (!txt(m.rarity || '', 40)) bad();
      if (!(m.attune === false || m.attune === true || txt(m.attune, 80))) bad();
      if (typeof m.attuned !== 'boolean') bad();
      for (const k of NUM) if (m[k] !== undefined && !int(m[k], -5, 30)) bad();
      if (
        m.set !== undefined &&
        (typeof m.set !== 'object' || Object.entries(m.set).some(([k, v]) => !ABIL.includes(k) || !int(v, 1, 30)))
      )
        bad();
      for (const k of ['resist', 'immune', 'conditionImmune'])
        if (m[k] !== undefined && (!Array.isArray(m[k]) || m[k].length > 13 || m[k].some(v => !txt(v, 40)))) bad();
      if (m.charges !== undefined) {
        const c = m.charges;
        if (!c || !int(c.max, 1, 100) || !int(c.spent, 0, c.max) || !/^\d+(d\d+)?(\+\d+)?$/.test(String(c.regain)))
          bad();
      }
      for (const k of ['heal', 'note', 'extra']) if (m[k] !== undefined && !txt(m[k], k === 'note' ? 700 : 60)) bad();
      if (m.consumable !== undefined && typeof m.consumable !== 'boolean') bad();
      if (m.spell !== undefined && (!txt(m.spell, 100) || !int(m.spellLevel, 0, 9))) bad();
      if (!validFx(m)) bad();
      if (
        m.spellImmune !== undefined &&
        (!Array.isArray(m.spellImmune) || m.spellImmune.length > 5 || m.spellImmune.some(v => !txt(v, 100)))
      )
        bad();
      if (m.noArmorPenalty !== undefined && typeof m.noArmorPenalty !== 'boolean') bad();
    }
    if (attunedCount(s) > 3) throw Error('Solo podés tener 3 objetos sintonizados.');
  }

  root.MagicItems = {
    ITEMS,
    byId,
    fromCatalog,
    derive,
    ownText,
    bases,
    baseFor,
    scroll,
    scrollSpell,
    inventoryRow,
    homebrewRow,
    cleanMagic,
    ITEM_TYPES,
    TYPE_KEYS,
    damageType,
    parseExtra,
    CREATURE_TYPES,
    creatureTypeOf,
    creatureLabel,
    vsTypeOf,
    autoExtras,
    cleanExtra,
    cleanFx,
    validFx,
    weaponFx,
    extraText,
    fxLines,
    attackSettings,
    spellImmune,
    resistanceTypes,
    rows,
    active,
    attunedCount,
    setScores,
    acBonuses,
    unarmoredBase,
    save,
    check,
    spellAttack,
    spellDC,
    defenses,
    effects,
    dawn,
    validate,
  };
})(typeof window !== 'undefined' ? window : globalThis);
