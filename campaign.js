/* Fuentes de campaña y ayuda de lectura. Versiones de libros 2014. */
const Campaign = (() => {
  'use strict';
  const D = CampaignData;
  const selected = s => [
    ...new Set(
      (s?.campaignSources || D.defaults).flatMap(id => [
        id,
        typeof ContentIndex === 'undefined' ? id : ContentIndex.canonicalSource(id),
      ]),
    ),
  ];
  const availableSources = () =>
    Object.entries(D.sources).filter(
      ([id]) => typeof OfficialContent === 'undefined' || OfficialContent.selectableSource(id),
    );
  const enabled = (s, x) =>
    Boolean(x.homebrew) ||
    (!x.sourceKey && !x.sources && !Catalog.sources.some(([id]) => id === x.source)) ||
    x.sourceKey === 'DM' ||
    (typeof ContentIndex === 'undefined' ? x.sources || [x.sourceKey || x.source] : ContentIndex.sources(x)).some(k =>
      selected(s).includes(k),
    );
  const race = s => D.races.find(x => x.id === s.raceId),
    background = s => D.backgrounds.find(x => x.id === s.backgroundId);
  function expanded(s) {
    return [...new Set([...(race(s)?.expanded || []), ...(background(s)?.expanded || [])])];
  }
  function options(kind, s, id = '') {
    const rows = D[kind].filter(x => enabled(s, x) || x.id === id);
    return (
      typeof ContentIndex === 'undefined'
        ? rows
        : ContentIndex.list(kind === 'races' ? 'race' : 'background', rows, [id])
    )
      .sort((a, b) => a.name.localeCompare(b.name, 'es'))
      .map(x => [x.id, x.name + ' · ' + x.sources.join(' / ') + (enabled(s, x) ? '' : ' · selección previa')]);
  }
  function sourceFields(s) {
    return `<fieldset class="campaign-sources"><legend>Libros habilitados para esta ficha</legend><p class="small">El DM elige qué libros permite; desmarcar una fuente conserva las elecciones anteriores. Tal'Dorei se habilita por separado.</p><div class="source-grid">${availableSources()
      .map(
        ([id, n]) =>
          `<label class="check"><input type="checkbox" name="campaignSource" value="${id}" ${selected(s).includes(id) ? 'checked' : ''}>${esc(n)}</label>`,
      )
      .join('')}</div></fieldset>`;
  }
  function identityFields(s) {
    return `${select('Raza y variante habilitada', 'raceId', [['', 'Personalizada / por elegir'], ...options('races', s, s.raceId)], s.raceId || '')}${field('Nombre de raza (editable si elegís personalizada)', 'race', s.race || '', 'text', `required maxlength="150" ${s.raceId ? 'readonly' : ''}`)}<div id="race-preview" class="origin-preview">${originInfo(race(s), 'race')}</div>${select('Trasfondo habilitado', 'backgroundId', [['', 'Personalizado / por elegir'], ...options('backgrounds', s, s.backgroundId)], s.backgroundId || '')}${field('Nombre del trasfondo (editable si elegís personalizado)', 'background', s.background || '', 'text', `maxlength="200" ${s.backgroundId ? 'readonly' : ''}`)}<div id="background-preview" class="origin-preview">${originInfo(background(s), 'background')}</div>`;
  }
  const words = {
    str: 'Fuerza',
    dex: 'Destreza',
    con: 'Constitución',
    int: 'Inteligencia',
    wis: 'Sabiduría',
    cha: 'Carisma',
    common: 'Común',
    elvish: 'Élfico',
    dwarvish: 'Enano',
    gnomish: 'Gnómico',
    goblin: 'Goblin',
    halfling: 'Mediano',
    orc: 'Orco',
    draconic: 'Dracónico',
    infernal: 'Infernal',
    celestial: 'Celestial',
    abyssal: 'Abisal',
    primordial: 'Primordial',
    sylvan: 'Silvano',
    undercommon: 'Infracomún',
    quori: 'Quori',
    giant: 'Gigante',
    aquan: 'Acuano',
    auran: 'Aurano',
    terran: 'Terrano',
    ignan: 'Ígneo',
    'deep speech': 'Habla profunda',
    other: 'otro idioma',
    acid: 'ácido',
    lightning: 'relámpago',
    thunder: 'trueno',
    radiant: 'radiante',
    force: 'fuerza',
    poisoned: 'envenenado',
    "smith's tools": 'herramientas de herrero',
    "brewer's supplies": 'útiles de cervecero',
    "mason's tools": 'herramientas de albañil',
    "tinker's tools": 'herramientas de hojalatero',
    "carpenter's tools": 'herramientas de carpintero',
    "cartographer's tools": 'herramientas de cartógrafo',
    "calligrapher's supplies": 'útiles de calígrafo',
    "alchemist's supplies": 'útiles de alquimista',
    "cook's utensils": 'utensilios de cocinero',
    "navigator's tools": 'herramientas de navegante',
    "thieves' tools": 'herramientas de ladrón',
    "poisoner's kit": 'útiles de envenenador',
    'disguise kit': 'útiles de disfraz',
    'forgery kit': 'útiles de falsificación',
    'herbalism kit': 'útiles de herborista',
    'musical instrument': 'instrumento musical',
    "cobbler's tools": 'herramientas de zapatero',
    "glassblower's tools": 'herramientas de soplador de vidrio',
    "jeweler's tools": 'herramientas de joyero',
    "leatherworker's tools": 'herramientas de peletero',
    "painter's supplies": 'materiales de pintor',
    "potter's tools": 'herramientas de alfarero',
    "weaver's tools": 'herramientas de tejedor',
    "woodcarver's tools": 'herramientas de tallador de madera',
    bagpipes: 'gaita',
    drum: 'tambor',
    dulcimer: 'dulcémele',
    flute: 'flauta',
    lute: 'laúd',
    lyre: 'lira',
    horn: 'cuerno',
    'pan flute': 'flauta de pan',
    shawm: 'chirimía',
    viol: 'viola',
    'dice set': 'juego de dados',
    'dragonchess set': 'ajedrez dragón',
    'playing card set': 'juego de cartas',
    'three-dragon ante set': 'apuesta de los tres dragones',
    'gaming set': 'juego',
    'vehicles (land)': 'vehículos terrestres',
    'vehicles (water)': 'vehículos acuáticos',
    'vehicles (air)': 'vehículos aéreos',
    'vehicles (space)': 'vehículos espaciales',
    V: 'variable',
    any: 'a elección',
    anyStandard: 'idioma estándar a elección',
    anyExotic: 'idioma exótico a elección',
    anyArtisansTool: 'herramienta de artesano a elección',
    anyMusicalInstrument: 'instrumento a elección',
    anyGamingSet: 'juego a elección',
    poison: 'veneno',
    fire: 'fuego',
    cold: 'frío',
    necrotic: 'necrótico',
    psychic: 'psíquico',
    disease: 'enfermedad',
    charmed: 'hechizado',
    M: 'Mediano',
    S: 'Pequeño',
  };
  function term(k) {
    if (k === 'strixhaven initiate|scc') return 'Iniciado de Strixhaven (elegí tu facultad)';
    const skill = Rules.skills.find(
      x => x[0] === ({ 'animal handling': 'animal', 'sleight of hand': 'sleight' }[k] || k),
    );
    if (skill?.[1] || words[k]) return skill?.[1] || words[k];
    // Dotes con fuente («magic initiate|phb»): nombre del catálogo.
    if (k.includes('|')) {
      const base = k.split('|')[0];
      return (
        Catalog.feats.find(f => (f.english || f.name).toLowerCase() === base)?.name ||
        base.replace(/\b\w/g, c => c.toUpperCase())
      );
    }
    return k;
  }
  function facts(value) {
    if (value === null || value === undefined) return '';
    if (Array.isArray(value)) return value.map(facts).filter(Boolean).join('; ');
    if (typeof value !== 'object') return term(String(value));
    return Object.entries(value)
      .map(([k, v]) => {
        // Linajes flexibles: +2 y +1, o +1 a tres (la segunda alternativa ya queda dicha en la primera).
        if (k === 'choose' && v.weighted)
          return String(v.weighted.weights) === '2,1'
            ? '+2 a una característica y +1 a otra, o +1 a tres distintas'
            : '';
        if (k === 'choose')
          return (
            'Elegí ' +
            (v.count || 1) +
            ' entre ' +
            (Array.isArray(v) ? v : v.from || []).map(term).join(', ') +
            (v.amount ? ' (+' + v.amount + ')' : '')
          );
        if (k === 'weighted') return 'Distribuí los aumentos indicados por tu linaje';
        if (k === 'from') return v.map(term).join(', ');
        if (v === true) return term(k);
        return term(k) + ': ' + facts(v);
      })
      .join(', ');
  }
  const raceTips = {
    Warforged:
      'Protección integrada: +1 a la CA. Resistencia al veneno, ventaja contra envenenado e inmunidad a enfermedades. No necesita comer, beber ni respirar; no duerme y la magia no lo duerme. Su reposo inmóvil conserva los sentidos. Elegí una habilidad y una herramienta. El cálculo por equipo suma su +1 de CA automáticamente. Si usás CA manual, registralo una sola vez.',
    Owlin:
      'Puede volar si no lleva armadura media ni pesada. Elegí tamaño Pequeño o Mediano según esta versión. Tiene Sigilo y visión en la oscuridad.',
    Changeling:
      'Puede cambiar su apariencia corporal según su rasgo. No cambia su equipo ni copia automáticamente capacidades de otra criatura.',
    Kalashtar:
      'Posee capacidades mentales, comunicación telepática y defensas psíquicas. Revisá alcance y restricciones de sus rasgos.',
    Shifter:
      'La transformación temporal depende de la variante elegida. Registrá sus usos y PG temporales por separado.',
    'Custom Lineage':
      'Elegís tamaño, un aumento de +2, una dote y el rasgo variable indicado. No concede automáticamente todos los rasgos de otra raza.',
    'Simic Hybrid':
      'Elegí las adaptaciones de los niveles 1 y 5. Algunas opciones afectan movimiento o defensa; anotá cuáles elegiste.',
  };
  function lineageMagic(x) {
    const clean = v =>
      String(v)
        .toLowerCase()
        .replace(/[^a-z0-9]/g, '');
    const name = v => {
      // «light#c» es un truco; «searing smite#2», lanzado como de nivel 2.
      const [full, level] = String(v).split('#'),
        text = full.split('|')[0],
        found = Rules.spells.find(sp => clean(sp.english || sp.name) === clean(text))?.name || text;
      return found + (/^\d$/.test(level || '') ? ' (como de nivel ' + level + ')' : '');
    };
    const render = v => {
      if (Array.isArray(v)) return v.map(render).filter(Boolean).join(', ');
      if (typeof v === 'string') return esc(name(v));
      if (!v || typeof v !== 'object') return '';
      if (v.choose) {
        const q = typeof v.choose === 'string' ? v.choose : '';
        const cls = (q.match(/class=([^|]+)/i) || [])[1];
        return (
          'Elegí ' +
          (v.count || 1) +
          (q.includes('level=0') ? ' truco(s)' : ' conjuro(s)') +
          (cls ? ' de ' + esc(ClassData.classes[cls.toLowerCase()]?.name || cls) : ' según el rasgo')
        );
      }
      return Object.entries(v)
        .map(
          ([k, val]) =>
            (['daily', 'rest', 'will', 'ritual'].includes(k)
              ? {
                  daily: 'Usos limitados según el rasgo: ',
                  rest: 'Por descanso, según el rasgo: ',
                  will: 'A voluntad: ',
                  ritual: 'Como ritual: ',
                }[k]
              : k === '_'
                ? ''
                : /^\d+$/.test(k)
                  ? k + ' uso(s): '
                  : '') + render(val),
        )
        .join('; ');
    };
    return (x.additionalSpells || [])
      .map(g => {
        const rows = ['known', 'innate'].flatMap(mode =>
          Object.entries(g[mode] || {}).map(([lv, val]) => '<li>Desde nivel ' + esc(lv) + ': ' + render(val) + '</li>'),
        );
        return rows.length
          ? '<p>Característica: ' + esc(facts(g.ability) || 'según el rasgo') + '.</p><ul>' + rows.join('') + '</ul>'
          : '';
      })
      .join('');
  }
  function originInfo(x, kind) {
    if (!x) return '<p class="small">Elegí una entrada para ver su fuente y lo que tenés que completar.</p>';
    const line = (label, val) => (val ? `<p><b>${label}:</b> ${esc(val)}</p>` : '');
    let out = `<p class="eyebrow">${esc(x.english)} · ${esc(x.sources.join(' / '))}${x.page ? ' · pág. ' + x.page : ''}</p>`;
    if (kind === 'race') {
      const speed =
        typeof x.speed === 'number'
          ? x.speed + ' pies'
          : Object.entries(x.speed || {})
              .map(
                ([k, v]) =>
                  (({ walk: 'Caminar', fly: 'Volar', swim: 'Nadar', climb: 'Trepar' })[k] || k) +
                  ': ' +
                  (v === true
                    ? 'según tu velocidad base'
                    : typeof v === 'number'
                      ? v + ' pies'
                      : 'ver condiciones del rasgo'),
              )
              .join(' · ');
      out +=
        line('Tamaño', facts(x.size)) +
        line('Velocidad de referencia', speed) +
        line('Aumentos de referencia', facts(x.ability)) +
        line('Visión en la oscuridad', x.darkvision ? x.darkvision + ' pies' : '') +
        line('Resistencia al daño', facts(x.resist)) +
        line('Inmunidad al daño', facts(x.immune)) +
        line('Inmunidades de referencia', facts(x.conditionImmune));
      const tip = raceTips[x.english.split(' (')[0]];
      if (tip) out += `<p>${esc(tip)}</p>`;
    }
    out +=
      line('Habilidades', facts(x.skillProficiencies)) +
      line('Herramientas', facts(x.toolProficiencies)) +
      line('Idiomas', facts(x.languageProficiencies));
    if (x.feats?.length)
      out +=
        '<p><b>Dote o elección adicional:</b> ' +
        esc(facts(x.feats)) +
        '. Registrala y aplicá sus decisiones con el DM.</p>';
    if (x.expanded?.length)
      out += `<details><summary>Conjuros que amplían tu lista</summary><p>${x.expanded.map(id => esc(Rules.spells.find(s => s.id === id)?.name || id)).join(', ')}.</p><p class="small">Aparecen como opciones de tu clase cuando tengas acceso a ese nivel. No se aprenden ni preparan automáticamente y no conceden espacios extra.</p></details>`;
    if (kind === 'race' && x.additionalSpells?.some(g => g.innate || g.known))
      out +=
        '<details><summary>Magia de linaje y nivel necesario</summary>' +
        lineageMagic(x) +
        '</details><p><b>Magia de linaje:</b> este linaje concede magia propia. Elegí los conjuros y registralos como extras según su rasgo; revisá nivel, característica de lanzamiento y usos por descanso. La lista ampliada es un beneficio distinto.</p>';
    out +=
      '<p class="small">Al crear una ficha, las habilidades fijas se agregan automáticamente y las que requieren elección se completan aparte. En fichas existentes, revisá las competencias desde Personaje. El creador agrega el equipo físico del paquete elegido. Los aumentos, competencias con herramientas, idiomas, otros rasgos y dotes se registran por separado. Las puntuaciones que ingresás ya deben ser las finales.</p>';
    if (typeof OfficialContent !== 'undefined') out += OfficialContent.entryHtml(kind, x.id);
    return out;
  }
  function identity() {
    modal(
      'Raza, trasfondo e identidad',
      field('Nombre', 'name', state.name, 'text', 'required maxlength="100"') +
        identityFields(state) +
        field('Idiomas', 'languages', state.languages || '', 'text', 'maxlength="500"'),
      fd =>
        commit('Identidad actualizada', s => {
          s.name = String(fd.get('name')).trim();
          s.raceId = String(fd.get('raceId') || '');
          s.backgroundId = String(fd.get('backgroundId') || '');
          s.race = race(s)?.name || String(fd.get('race')).trim();
          s.background = background(s)?.name || String(fd.get('background')).trim();
          s.languages = String(fd.get('languages')).trim();
        }),
    );
  }
  // ---------- Libros de cada ficha ----------
  // Con qué libros se creó (s.createdWith) y cada cambio posterior (s.booksHistory), para verlo en el Diario.
  const title = id =>
    availableSources().find(([k]) => k === id)?.[1] || Catalog.sources.find(([k]) => k === id)?.[1] || id;
  function recordBooks(s, before, by) {
    const now = selected(s).filter(id => availableSources().some(([k]) => k === id)),
      prev = before.filter(id => availableSources().some(([k]) => k === id));
    const added = now.filter(id => !prev.includes(id)),
      removed = prev.filter(id => !now.includes(id));
    if (!added.length && !removed.length) return '';
    s.booksHistory = [{ date: new Date().toISOString(), added, removed, by }, ...(s.booksHistory || [])].slice(0, 30);
    return [added.length && '+ ' + added.map(title).join(', '), removed.length && '− ' + removed.map(title).join(', ')]
      .filter(Boolean)
      .join(' · ');
  }
  function sourceDialog() {
    modal(
      'Libros habilitados',
      sourceFields(state) +
        `<p class="small">Otras fuentes del catálogo siguen disponibles como Extra del DM. Podés configurar también las opciones de bardo desde su guía de subida.</p>`,
      fd => {
        const list = fd.getAll('campaignSource');
        if (!list.includes('PHB')) throw Error('Mantené habilitado el Manual del Jugador 2014.');
        const before = selected(state).slice();
        // El registro dice qué cambió: «Libros habilitados: + Xanathar · − Tasha».
        const preview = clone(state);
        preview.campaignSources = list;
        const change = recordBooks(preview, before, 'ficha');
        commit(change ? 'Libros habilitados: ' + change : 'Libros de campaña actualizados', s => {
          s.campaignSources = list;
          s.progression.sources = list;
          recordBooks(s, before, 'ficha');
        });
      },
    );
  }
  // Competencias de armas y armaduras calculadas (clase, subclase, raza y multiclase).
  function proficiencyText(s) {
    const armor = [
      ['light', 'ligera'],
      ['medium', 'media'],
      ['heavy', 'pesada'],
    ]
      .filter(([t]) => Equipment.proficient(s, t))
      .map(([, n]) => n);
    const armorText =
      (armor.length ? 'Armadura ' + armor.join(', ') : 'Sin armadura') +
      (Equipment.proficient(s, 'shield') ? ' y escudos' : '');
    const weapons = Object.values(EquipmentData.items)
      .filter(x => x.weapon)
      .map(x => [x, Attacks.weaponOf({ equipmentId: x.id, notes: '' })])
      .filter(([, w]) => w);
    const group = martial => {
      const all = weapons.filter(([, w]) => w.martial === martial),
        ok = all.filter(([, w]) => Attacks.proficient(s, w));
      if (ok.length && ok.length === all.length) return [martial ? 'armas marciales' : 'armas simples'];
      return ok.map(([x]) => x.name.toLowerCase());
    };
    const list = [...group(false), ...group(true)];
    return { armor: armorText, weapons: list.length ? list.join(', ') : 'ninguna' };
  }
  function stonecunning(s) {
    if (!race(s)?.traits?.includes('Stonecunning')) return null;
    return Rules.mod(Rules.scores(s).int) + 2 * Rules.stats(s).prof + (globalThis.MagicItems?.check(s) || 0);
  }
  // PG de rasgos: con s.hpAuto ya están en el máximo; si no, la ficha pregunta una vez si ya los incluías.
  function hpTrait(s, n) {
    if (s.hpAuto)
      return { note: `Ya está sumado a tus PG máximos (+${n} a tu nivel actual) y sube solo con cada nivel.` };
    return {
      note: '¿Tus PG máximos ya incluyen este bono? Elegí una opción y desde ahí la ficha lo suma sola, también al subir de nivel.',
      actions: [
        ['Ya estaba incluido', 'trait-hp-included'],
        [`Sumar +${Classes.traitHp(s).value} ahora`, 'trait-hp-add'],
      ],
    };
  }
  function blessing(s) {
    const row = (s.inventory || []).find(x => x.id === s.forgeBlessing);
    const kind =
      row && EquipmentData.items[row.equipmentId]?.armor
        ? 'armadura: +1 a la CA mientras la llevás'
        : 'arma: +1 al ataque y al daño';
    return row
      ? {
          note: `Bendecida: ${row.name} (${kind}). Dura hasta tu siguiente descanso largo.`,
          actions: [['Cambiar', 'forge-bless']],
        }
      : {
          note: 'Sin bendecir desde tu último descanso largo.',
          actions: [['Bendecir arma o armadura', 'forge-bless']],
        };
  }
  function characterTraits(s) {
    const rows = [],
      add = (key, name, text, origin, book, extra = {}) => rows.push({ key, name, text, origin, book, ...extra }),
      entry = (kind, id) => globalThis.OfficialContent?.entryTexts.get(kind + ':' + id),
      section = (text, name, headings = []) => {
        const blocks = String(text || '').split(/\n\s*\n/),
          i = blocks.findIndex(block => block.split('\n')[0].trim() === name);
        if (i < 0) return '';
        const lines = blocks[i].split('\n'),
          body = [lines.slice(1).join('\n')];
        for (let j = i + 1; j < blocks.length; j++) {
          if (headings.includes(blocks[j].split('\n')[0].trim())) break;
          body.push(blocks[j]);
        }
        return body.filter(Boolean).join('\n\n');
      };
    for (const view of Classes.views(s)) {
      const cls = Classes.info(view),
        sub = Classes.sub(view);
      for (const f of Classes.features(view)) {
        const en = f.english || f.name,
          isSub = sub?.features.some(x => x.level === f.level && (x.english || x.name) === en),
          owner = isSub ? sub.id : cls.id,
          scope = isSub ? 'sub' : 'class',
          key = scope + ':' + owner + ':' + en,
          book = f.book || globalThis.OfficialContent?.ruleTexts.get(key),
          origin = (isSub ? sub.name : cls.name) + ' · nivel ' + f.level + ' · ' + f.source;
        if (cls.id === 'cleric' && en === 'Divine Domain feature' && sub) continue;
        if (owner === 'cleric-forge-domain' && en === 'Forge Domain') {
          add(
            key + ':proficiency',
            'Competencias de la Forja',
            'Competencia con armaduras pesadas y herramientas de herrero.',
            origin,
            book,
          );
          add(
            key + ':blessing',
            'Bendición de la forja',
            'Al terminar un descanso largo, tocás una armadura o un arma sencilla o marcial no mágica. Hasta terminar tu siguiente descanso largo o hasta que mueras, se vuelve mágica: +1 a la CA si es armadura, o +1 a las tiradas de ataque y daño si es arma. Una vez usada, requiere otro descanso largo.',
            origin,
            book,
            blessing(s),
          );
          continue;
        }
        let text = f.es || (book?.text || f.text || '').split(/\n\s*\n/)[0];
        let language = f.es ? 'es' : book?.rulesLanguage || (f.text ? 'en' : '');
        if (cls.id === 'cleric' && en === 'Spellcasting') {
          text =
            'Lanzás conjuros de clérigo con Sabiduría. Elegís tus conjuros preparados y podés cambiarlos al terminar un descanso largo. Podés lanzar como ritual un conjuro de clérigo que tengas preparado y lleve la etiqueta Ritual, sumando 10 minutos al tiempo de lanzamiento y sin gastar un espacio.';
          language = 'es';
        }
        if (cls.id === 'cleric' && en === 'Channel Divinity') {
          const resource = Classes.resources(view).find(r => r.id === 'channel');
          text = `Tenés ${resource?.max || 1} uso(s); recuperás todos al terminar un descanso corto o largo. Expulsar muertos vivientes y las opciones de tu dominio comparten este contador.`;
          language = 'es';
          add(
            key + ':turn-undead',
            'Expulsar muertos vivientes',
            'Acción: presentás tu símbolo sagrado. Cada muerto viviente que pueda verte u oírte a 30 pies hace una salvación de Sabiduría contra tu CD de conjuros. Si falla, queda expulsado durante 1 minuto o hasta recibir daño: debe alejarse de vos y no puede usar reacciones. Consultá las restricciones completas en las reglas del libro.',
            origin,
            book,
            { actions: [['Expulsar (gasta Canalizar divinidad)', 'trait-channel', 'data-what="turn"']] },
          );
        }
        let extra = {};
        if (owner === 'sorcerer-wild-magic' && en === 'Wild Magic')
          extra = { actions: [['Tirar oleada (d100)', 'wild-surge', 'data-table="sorcerer"']] };
        if (owner === 'barbarian-path-of-wild-magic' && en === 'Path of Wild Magic')
          extra = { actions: [['Tirar magia salvaje (d8)', 'wild-surge', 'data-table="barbarian"']] };
        if (owner === 'cleric-forge-domain' && en === "Channel Divinity: Artisan's Blessing") {
          extra = { actions: [['Usar (gasta Canalizar divinidad)', 'trait-channel', 'data-what="artisan"']] };
          text =
            'Gastás un uso de Canalizar divinidad en un ritual de 1 hora para crear un objeto no mágico que incluya metal y valga como máximo 100 po: un arma sencilla o marcial, una armadura, diez municiones, herramientas u otro objeto metálico. Consumís metal o monedas de igual valor; también se forman las partes no metálicas. Aparece al terminar, en una superficie desocupada a 5 pies. Podés copiar un objeto no mágico que contenga metal, como una llave, si tenés el original durante el ritual.';
          language = 'es';
        }
        if (cls.id === 'cleric' && en === 'Divine Domain') {
          const spells = Classes.granted(view).prepared.map(
            id => Rules.allSpells(s).find(sp => sp.id === id)?.name || id,
          );
          text = sub
            ? 'Tu dominio es ' +
              sub.name +
              '.' +
              (spells.length
                ? ' Siempre preparados: ' + spells.join(', ') + '. No cuentan para el límite de preparaciones diarias.'
                : '')
            : 'Elegí tu dominio en Competencias para ver sus rasgos y conjuros.';
          language = 'es';
        }
        if (owner === 'sorcerer-draconic-bloodline' && en === 'Draconic Resilience') {
          const lvl = view.level;
          text = `Tus PG máximos aumentan en 1 por cada nivel de hechicero (+${lvl}). Sin armadura, tu CA es 13 + tu modificador de Destreza (la ficha la elige si te conviene).`;
          language = 'es';
          extra = hpTrait(s, lvl);
        }
        // Qué hace sola la ficha con este rasgo (subclass-fx-data.js) y qué queda para la mesa.
        const fx = isSub ? globalThis.SubclassFX?.trait(s, sub, en) : null;
        if (fx)
          extra = {
            ...extra,
            note: [extra.note, fx.note].filter(Boolean).join(' '),
            ...(fx.actions ? { actions: [...(extra.actions || []), ...fx.actions] } : {}),
          };
        add(key, f.name, text || 'Consultá las reglas completas de este rasgo.', origin, book, { language, ...extra });
      }
    }
    const r = race(s);
    if (r) {
      const book = entry('race', r.id),
        origin = r.name + ' · ' + r.sources.join(' / '),
        dwarf = {
          'Dwarven Resilience': [
            'Resistencia enana',
            'Tenés resistencia al daño de veneno y ventaja en las salvaciones contra veneno. La resistencia ya se aplica al registrar daño tipado como veneno.',
          ],
          Stonecunning: [
            'Afinidad con la piedra',
            'En pruebas de Inteligencia (Historia) sobre el origen de trabajos en piedra, se te considera competente y sumás el doble de tu bonificador por competencia. Tu bono para esta prueba es ' +
              (stonecunning(s) >= 0 ? '+' : '') +
              stonecunning(s) +
              '. Este beneficio no se aplica a todas las pruebas de Historia.',
          ],
          'Dwarven Toughness': [
            'Dureza enana',
            'Tu máximo de PG aumenta en 1 por cada nivel de personaje: +' +
              Rules.totalLevel(s) +
              ' PG a tu nivel actual.',
          ],
          Darkvision: [
            'Visión en la oscuridad',
            'Ves en luz tenue como si fuera luz brillante y en oscuridad como si fuera luz tenue, hasta ' +
              (r.darkvision || 60) +
              ' pies; en oscuridad distinguís grises, no colores.',
          ],
          'Dwarven Combat Training': [
            'Entrenamiento de combate enano',
            'Competencia con hacha de batalla, hacha de mano, martillo ligero y martillo de guerra.',
          ],
          'Tool Proficiency': [
            'Competencia con herramientas',
            'Elegí competencia con herramientas de herrero, útiles de cervecero o herramientas de albañil.',
          ],
        };
      for (const name of r.traits || []) {
        const summary = r.id.startsWith('dwarf-') ? dwarf[name] : null;
        add(
          'race:' + r.id + ':' + name,
          summary?.[0] || name,
          summary?.[1] ||
            section(book?.text, name, [
              ...r.traits,
              'Age',
              'Alignment',
              'Size',
              'Speed',
              'Languages',
              'Ability Score Increase',
            ]) ||
            'Consultá las reglas completas de tu linaje.',
          origin,
          book,
          {
            language: summary ? 'es' : book?.rulesLanguage,
            ...(name === 'Stonecunning'
              ? { action: 'stonecunning-roll', actionLabel: 'Tirar Historia de trabajos en piedra' }
              : {}),
            ...(name === 'Dwarven Toughness' ? hpTrait(s, Rules.totalLevel(s)) : {}),
          },
        );
      }
    }
    const bg = background(s);
    if (bg) {
      const book = entry('background', bg.id),
        blocks = String(book?.text || '').split(/\n\s*\n/),
        features = blocks.filter(block => /^(?:Feature|Rasgo|Característica):\s*/i.test(block));
      for (const block of features) {
        const lines = block.split('\n'),
          heading = lines.shift().replace(/^(?:Feature|Rasgo|Característica):\s*/i, ''),
          mercenary = bg.id === 'mercenary-veteran-SCAG';
        add(
          'background:' + bg.id + ':' + heading,
          mercenary ? 'Vida de mercenaria' : heading,
          mercenary
            ? 'Reconocés compañías mercenarias por sus emblemas y conocés algo de ellas, incluido quién las contrató recientemente. Encontrás tabernas y salones donde se reúnen los mercenarios en zonas cuyo idioma hablás. Entre aventuras podés encontrar trabajo mercenario suficiente para mantener un estilo de vida cómodo.'
            : lines.join('\n') || blocks[blocks.indexOf(block) + 1] || '',
          bg.name + ' · ' + bg.sources.join(' / '),
          book,
          { language: mercenary ? 'es' : book?.rulesLanguage },
        );
      }
      if (!features.length && book)
        add('background:' + bg.id, bg.name, book.text.split(/\n\s*\n/)[0], bg.sources.join(' / '), book, {
          language: book.rulesLanguage,
        });
    }
    return rows.map(spanish).map(row => applied(s, row));
  }
  // Rasgos que la ficha ya suma sola: la nota dice cuánto y dónde.
  function applied(s, row) {
    const R = globalThis.Rules,
      half = {
        'class:bard:Jack of All Trades': ['Polivalente', 'int'],
        'sub:fighter-champion:Remarkable Athlete': ['Atleta excepcional', 'str'],
      }[row.key];
    if (!half || !R?.halfProf) return row;
    const h = R.halfProf(s, half[1]),
      p = R.prof(R.totalLevel ? R.totalLevel(s) : s.level);
    if (!h || h.label !== half[0])
      return { ...row, note: 'No se suma: Atleta excepcional y Polivalente no se acumulan y el otro da más.' };
    const where =
      half[0] === 'Polivalente'
        ? 'habilidades sin competencia, pruebas de característica e iniciativa'
        : 'habilidades de Fuerza, Destreza y Constitución sin competencia, esas pruebas e iniciativa';
    return {
      ...row,
      note: `Ya incluido en la ficha: +${h.value} (la mitad de tu bonificador por competencia +${p}, redondeando hacia ${half[0] === 'Polivalente' ? 'abajo' : 'arriba'}) en ${where}. Las habilidades marcadas con ½ lo llevan.`,
    };
  }
  // Texto incluido en inglés → nombre y resumen en español (traits-es-data.js); el libro sigue en el desplegable.
  const looksEnglish = t =>
    (String(t).match(/\b(the|you|your|and|of|to|with|a|an|when|can)\b/gi) || []).length >
    (String(t).match(/\b(el|la|los|las|de|que|y|con|un|una|tu|tus|podés)\b/gi) || []).length;
  function spanish(row) {
    if (row.language === 'es' || !looksEnglish(row.text)) return row;
    const es = globalThis.TraitsEs?.get(row.key);
    if (!es) return row;
    const english = row.key.split(':').slice(2).join(':');
    return {
      ...row,
      name: row.name === english || looksEnglish(row.name) ? es.name : row.name,
      text: es.text,
      language: 'es',
    };
  }
  function traitRow(row) {
    return `<article class="sheet-trait-row" data-trait="${esc(row.key)}"><div><h3>${esc(row.name)}</h3><p class="sheet-meta">${esc(row.origin)}${row.language === 'en' ? ' · texto en inglés' : ''}</p>${row.note ? `<p class="small trait-note">${esc(row.note)}</p>` : ''}<div class="sheet-cluster">${row.action ? sheetButton(row.actionLabel, row.action, 'secondary') : ''}${row.actions?.map(([label, action, attrs]) => sheetButton(label, action, 'secondary', attrs)).join('') || ''}</div></div>${sheetRule(row.name, `<p class="library-text">${esc(row.text)}</p>${row.book ? OfficialContent.html(row.book) : ''}`)}</article>`;
  }
  function traitsCard(s) {
    const rows = characterTraits(s);
    const groups = [
      [s.race || 'Linaje', row => row.key.startsWith('race:')],
      [MulticlassUI.label(s, true), row => /^(class|sub):/.test(row.key)],
      ['Trasfondo', row => row.key.startsWith('background:')],
    ];
    return `<div class="sheet-part-stack" id="character-traits">${groups
      .map(([title, includes]) => {
        const selected = rows.filter(includes);
        return selected.length ? sheetSection(esc(title), selected.map(traitRow).join('')) : '';
      })
      .join('')}</div>`;
  }
  function sheetOrigins(s, group) {
    if (group === 'background') {
      const bgTraits = characterTraits(s).filter(row => row.key.startsWith('background:'));
      return sheetSection(
        s.background ? 'Trasfondo · ' + esc(s.background) : 'Trasfondo',
        bgTraits.map(traitRow).join('') +
          `<details class="sheet-part-disclosure" data-sheet-detail="origin-background"><summary>Detalles del trasfondo</summary>${originInfo(background(s), 'background')}</details>`,
        sheetButton('Editar', 'party-identity'),
      );
    }
    const p = proficiencyText(s),
      languages = [
        ...new Set([
          ...(s.languages || '')
            .split(/[,;]/)
            .map(x => x.trim())
            .filter(Boolean),
          ...(globalThis.Grants?.proficiencies(s, 'language') || []).map(x => facts(x)),
        ]),
      ],
      tools = (globalThis.Grants?.proficiencies(s, 'tool') || []).map(x => facts(x));
    const rows = [
      ['Armaduras', p.armor],
      ['Armas', p.weapons],
      ['Herramientas', tools.join(', ') || 'Sin herramientas registradas'],
      ['Idiomas', languages.join(', ') || 'Elegilos con «Idiomas y herramientas»'],
    ];
    return sheetSection(
      'Competencias e idiomas',
      `<dl class="sheet-part-facts">${rows.map(([label, value]) => `<div><dt>${label}</dt><dd>${esc(value)}</dd></div>`).join('')}</dl><details class="sheet-part-disclosure" data-sheet-detail="origin-race"><summary>Detalles del linaje</summary><h3>${esc(s.race || 'Linaje por registrar')}</h3>${originInfo(race(s), 'race')}</details>`,
      sheetButton('Idiomas y herramientas', 'persona-profs'),
    );
  }
  function glossary() {
    const d = Rules.stats(state),
      a = Classes.casting(state).ability,
      m = d.mods[a];
    modal(
      'Dados y términos, sin abreviaturas',
      `<dl class="rules-glossary"><dt>1d4 + CAR</dt><dd>Tirá un dado de cuatro caras y sumá el <b>modificador de Carisma</b>, no la puntuación de Carisma. Con CAR ${state.abilities.cha}, tu modificador es ${sign(d.mods.cha)}: la fórmula sería 1d4 ${sign(d.mods.cha)}.</dd><dt>Modificador</dt><dd>Se calcula como (puntuación − 10) dividido por 2, redondeando hacia abajo. Una puntuación de 17 da +3.</dd><dt>2d6</dt><dd>Tirá dos dados de seis caras y sumá sus resultados. No significa tirar un dado y multiplicarlo por dos.</dd><dt>Tu característica de lanzamiento</dt><dd>En esta ficha es ${Rules.attrs[a]}: ${state.abilities[a]} de puntuación y ${sign(m)} de modificador. Un conjuro de raza, dote u objeto puede usar otra; comprobá el rasgo.</dd><dt>Ataque de conjuro</dt><dd>Tirá 1d20 ${sign(d.attack)} y comparalo con la CA del objetivo. El daño se tira aparte. Solo sumás el modificador al daño si el efecto lo dice.</dd><dt>Salvación contra tu CD ${d.dc}</dt><dd>La tira el objetivo: 1d20 + su bono de la característica indicada. Si iguala o supera ${d.dc}, la supera. No usás vos el d20 por él.</dd><dt>FUE / DES / CON / INT / SAB / CAR</dt><dd>Fuerza, Destreza, Constitución, Inteligencia, Sabiduría y Carisma.</dd><dt>Ventaja y desventaja</dt><dd>Tirá dos d20: con ventaja conservá el mayor; con desventaja, el menor. No duplica los dados de daño.</dd><dt>PG, CA y po</dt><dd>Puntos de Golpe, Clase de Armadura y piezas de oro.</dd><dt>Concentración</dt><dd>Solo mantenés un efecto de concentración a la vez. Recibir daño exige Constitución contra CD 10 o la mitad del daño, lo que sea mayor. Quedar incapacitado la termina.</dd><dt>V, S y M</dt><dd>V: palabras audibles. S: gestos con una mano. M: componente material. Un foco válido o bolsa puede sustituir materiales solo si no tienen costo indicado ni se consumen.</dd><dt>Truco y espacio de conjuro</dt><dd>Un truco es de nivel 0 y no gasta espacio. Los demás normalmente gastan un espacio de su nivel o mayor; no todos mejoran al usar uno mayor.</dd></dl>`,
    );
  }
  function spellHelp(sp) {
    const caster = Classes.spellCaster(state, sp.id),
      d = Rules.stats(caster),
      a = Classes.casting(caster).ability;
    let body = `<p>${esc(sp.text)}</p><div class="spell-facts">${sp.saveAbility?.length ? `<p><b>Quién tira:</b> el objetivo hace una salvación de ${esc(sp.saveAbility.join(' o '))} contra tu CD ${d.dc}. Algunos efectos tienen más de una salvación: seguí el resumen y la fuente.</p>` : ''}${sp.attackKind?.length ? `<p><b>Tu ataque de conjuro:</b> 1d20 ${sign(d.attack)} contra la CA del objetivo; el daño se tira aparte.</p>` : ''}${['healingword', 'cure', 'mass-healing-word', 'mass-cure-wounds', 'spiritual-weapon', 'prayer-of-healing'].includes(sp.id) ? `<p><b>En tu ficha:</b> donde dice «modificador de lanzamiento», sumás ${sign(d.mods[a])} por ${Rules.attrs[a]}. No sumes la puntuación ${state.abilities[a]}.</p>` : ''}<p><b>Lanzamiento:</b> ${esc(sp.castingTimeEs || sp.time)} · <b>Alcance:</b> ${esc(sp.range)}.</p><p><b>Componentes:</b> ${esc(sp.components)}${sp.materialEs ? '. ' + esc(sp.materialEs) : ''}</p><p><b>Duración:</b> ${esc(sp.duration)}${sp.concentration ? ' · requiere concentración' : ''}.</p>${sp.higherLevels ? '<p>Este conjuro tiene una mejora con espacios mayores. Revisá qué aumenta: daño, objetivos o duración; no siempre son más dados.</p>' : ''}</div><p class="small">Resumen de mesa, no texto íntegro. Fuente: ${esc(sp.source)}${sp.sourcePage ? ', pág. ' + sp.sourcePage : ''}. Revisá allí excepciones, formas invocadas y tablas.</p>${button('¿Qué significan los dados y siglas?', 'rules-help')}`;
    if (typeof OfficialContent !== 'undefined') body += OfficialContent.spellHtml(sp.id);
    return body;
  }
  function validate(s) {
    if (
      s.campaignSources !== undefined &&
      (!Array.isArray(s.campaignSources) ||
        s.campaignSources.length > 60 ||
        s.campaignSources.some(k => !Catalog.sources.some(([id]) => id === k)))
    )
      throw Error('Fuentes de campaña inválidas.');
    const books = list =>
      Array.isArray(list) && list.length <= 60 && list.every(k => typeof k === 'string' && k.length <= 50);
    const c = s.createdWith;
    if (
      c !== undefined &&
      (!c ||
        typeof c !== 'object' ||
        !books(c.sources) ||
        typeof c.date !== 'string' ||
        c.date.length > 40 ||
        !Number.isInteger(c.level) ||
        c.level < 1 ||
        c.level > 20 ||
        (c.table !== undefined && (typeof c.table !== 'string' || c.table.length > 100)))
    )
      throw Error('Registro de creación inválido.');
    if (
      s.booksHistory !== undefined &&
      (!Array.isArray(s.booksHistory) ||
        s.booksHistory.length > 30 ||
        s.booksHistory.some(
          h =>
            !h ||
            typeof h.date !== 'string' ||
            h.date.length > 40 ||
            !books(h.added) ||
            !books(h.removed) ||
            !['ficha', 'mesa'].includes(h.by),
        ))
    )
      throw Error('Historial de libros inválido.');
    for (const [key, list] of [
      ['raceId', D.races],
      ['backgroundId', D.backgrounds],
    ])
      if (s[key] !== undefined && (typeof s[key] !== 'string' || (s[key] && !list.some(x => x.id === s[key]))))
        throw Error('Selección de raza o trasfondo inválida.');
  }
  // Qué habilita cada libro para esta ficha: subclases de su clase, razas, trasfondos, dotes y conjuros.
  function allowedByBook(s) {
    const canon = id => (typeof ContentIndex === 'undefined' ? id : ContentIndex.canonicalSource(id));
    const srcOf = x => [x.sourceKey, ...(x.sources || []), x.source].filter(Boolean).map(canon);
    const classId = typeof Classes !== 'undefined' ? Classes.id(s) : s.classId;
    const kinds = [
      ['Subclases de tu clase', ClassData.subclasses.filter(x => x.classId === classId && !x.homebrew)],
      ['Razas', D.races],
      ['Trasfondos', D.backgrounds],
      ['Dotes', Catalog.feats.filter(x => !x.homebrew)],
      // Solo los de su lista de clase: es lo que puede aprender sin pedirlo como Extra del DM.
      [
        'Conjuros de tu clase',
        Catalog.spells.filter(
          x => !x.homebrew && (typeof Classes === 'undefined' || !s.classId || Classes.member(x, s)),
        ),
      ],
    ];
    return selected(s)
      .filter(id => availableSources().some(([k]) => k === id))
      .map(id => ({
        id,
        title: title(id),
        kinds: kinds
          .map(([label, rows]) => {
            const names = [
              ...new Set(rows.filter(x => srcOf(x)[0] === id || (!srcOf(x).length && id === 'PHB')).map(x => x.name)),
            ].sort((a, b) => a.localeCompare(b, 'es'));
            return { label, names };
          })
          .filter(k => k.names.length),
      }));
  }
  function booksCard(s) {
    const date = d => new Date(d).toLocaleDateString('es-AR', { day: 'numeric', month: 'long', year: 'numeric' });
    const names = ids => ids.map(id => esc(title(id))).join(', ');
    const chips = ids =>
      `<div class="chips books-chips">${ids.map(id => `<span class="tag">${esc(title(id))}</span>`).join('')}</div>`;
    const now = selected(s).filter(id => availableSources().some(([k]) => k === id));
    const c = s.createdWith;
    const since = c
      ? [
          now.filter(id => !c.sources.includes(id)).length &&
            'agregados desde entonces: ' + names(now.filter(id => !c.sources.includes(id))),
          c.sources.filter(id => !now.includes(id)).length &&
            'quitados: ' + names(c.sources.filter(id => !now.includes(id))),
        ].filter(Boolean)
      : [];
    const table = typeof Cloud !== 'undefined' && Cloud.link?.(KEYOF(s))?.campaignName;
    const hb = s.homebrew || {};
    const used = [
      ...(hb.class || []).map(x => 'clase ' + x.name),
      ...(hb.subclass || []).map(x => 'subclase ' + x.name),
      ...(hb.spell || []).map(x => 'conjuro ' + x.name),
      ...(hb.feat || []).map(x => 'dote ' + x.name),
    ];
    const books = allowedByBook(s);
    const total = label => books.reduce((n, b) => n + (b.kinds.find(k => k.label === label)?.names.length || 0), 0);
    const history = (s.booksHistory || []).slice(0, 8);
    return `<section class="card books-card"><div class="card-header"><h2>Libros y reglas de la ficha</h2>${typeof button === 'function' ? button('Cambiar libros', 'campaign-sources') : ''}</div>
      ${
        c
          ? `<p><b>Creada</b> el ${esc(date(c.date))}${c.level > 1 ? ` en nivel ${c.level}` : ''}${c.table ? ` para la mesa «${esc(c.table)}»` : ''}, con ${c.sources.length} libro(s)${since.length ? ':' : ' (los mismos que tiene ahora).'}</p>${since.length ? chips(c.sources) : ''}`
          : '<p class="small muted">Esta ficha se creó antes de que se guardara con qué libros: desde ahora queda registrado cada cambio.</p>'
      }
      <p><b>Habilitados ahora</b> (${now.length})${since.length ? ` <span class="small">· ${since.join(' · ')}</span>` : ''}</p>${chips(now)}
      ${table ? `<p class="small">Está en la mesa «${esc(table)}»: al unirse tomó los libros que eligió el DM.</p>` : ''}
      <p><b>Reglas opcionales:</b> rasgos opcionales de clase de Tasha ${s.optionalClassFeatures ? '<b>activados</b>' : 'desactivados'} <span class="small muted">(se cambian en Clase → Subclase y Pericias)</span>.</p>
      ${used.length ? `<p><b>Homebrew que usa:</b> ${esc(used.join(', '))}.</p>` : ''}
      <h3 class="section-space">Qué permite cada libro</h3><p class="small">En total: ${total('Subclases de tu clase')} subclases de su clase, ${total('Razas')} razas, ${total('Trasfondos')} trasfondos, ${total('Dotes')} dotes y ${total('Conjuros de tu clase')} conjuros de su lista. Lo que no está habilitado se puede sumar igual como Extra del DM.</p>
      <div class="books-list">${books
        .map(
          b =>
            `<details><summary><b>${esc(b.title)}</b><span class="small muted"> · ${b.kinds.map(k => k.names.length + ' ' + k.label.toLowerCase().replace(' de tu clase', '')).join(' · ') || 'reglas generales'}</span></summary>${b.kinds.map(k => (k.names.length > 15 ? `<details class="books-kind"><summary class="small"><b>${esc(k.label)}</b> (${k.names.length})</summary><p class="small">${esc(k.names.join(', '))}.</p></details>` : `<p class="small"><b>${esc(k.label)}:</b> ${esc(k.names.join(', '))}.</p>`)).join('')}</details>`,
        )
        .join('')}</div>
      ${
        history.length
          ? `<h3 class="section-space">Cambios de libros</h3>${history
              .map(
                h =>
                  `<div class="log-item"><time>${esc(new Date(h.date).toLocaleString('es-AR'))}</time><p>${h.by === 'mesa' ? 'La mesa aplicó sus libros: ' : ''}${[h.added.length && '+ ' + names(h.added), h.removed.length && '− ' + names(h.removed)].filter(Boolean).join(' · ')}</p></div>`,
              )
              .join('')}`
          : ''
      }</section>`;
  }
  const KEYOF = () => (typeof KEY !== 'undefined' ? KEY : '');
  function install() {
    Object.assign(actions, {
      'campaign-sources': sourceDialog,
      'party-identity': () => (typeof Creator !== 'undefined' ? Creator.editOrigins() : identity()),
      'rules-help': glossary,
      'spell-help': e => {
        const sp = spellById(e.dataset.id);
        if (sp) modal(sp.name, spellHelp(sp));
      },
    });
    document.addEventListener('change', e => {
      if (!['raceId', 'backgroundId'].includes(e.target.name)) return;
      const isRace = e.target.name === 'raceId',
        row = D[isRace ? 'races' : 'backgrounds'].find(x => x.id === e.target.value),
        input = document.querySelector(`[name="${isRace ? 'race' : 'background'}"]`),
        preview = document.getElementById(isRace ? 'race-preview' : 'background-preview');
      if (input) {
        input.readOnly = !!row;
        if (row) input.value = row.name;
      }
      if (preview) preview.innerHTML = originInfo(row, isRace ? 'race' : 'background');
    });
  }
  // Magia de linaje: conjuros fijos de la raza ya disponibles a tu nivel y lo que hay que elegir.
  // spells: [{ id, name, level, uses }] · choices: [{ level, text }]
  function raceSpells(s) {
    const r = race(s),
      lvl = Rules.totalLevel(s),
      out = { spells: [], choices: [] };
    const find = name => {
      const n = name.split('|')[0].split('#')[0].trim().toLowerCase();
      return Rules.allSpells(s).find(x => (x.english || x.name).toLowerCase() === n);
    };
    const walk = (val, lv, uses) => {
      if (typeof val === 'string') {
        const sp = find(val);
        if (sp && !out.spells.some(x => x.id === sp.id)) out.spells.push({ id: sp.id, name: sp.name, level: lv, uses });
      } else if (Array.isArray(val)) val.forEach(v => walk(v, lv, uses));
      else if (val && typeof val === 'object') {
        if (val.choose) out.choices.push({ level: lv, text: String(val.choose) });
        else
          for (const [k, v] of Object.entries(val))
            walk(
              v,
              lv,
              k === 'daily' || k === 'rest' || k === 'resource'
                ? uses
                : /^\d+e?$/.test(k)
                  ? `${parseInt(k)} por descanso largo`
                  : uses,
            );
      }
    };
    for (const g of r?.additionalSpells || [])
      for (const mode of ['known', 'innate'])
        for (const [lv, val] of Object.entries(g[mode] || {}))
          if (Number(lv) <= lvl) walk(val, Number(lv), mode === 'innate' ? 'según el rasgo' : '');
    return out;
  }
  // Una elección de «choose» de 5etools en palabras («level=0|class=Wizard» → truco de mago).
  function choiceText(text) {
    const lv = /level=(\d)/.exec(text)?.[1],
      cls = /class=(\w+)/.exec(text)?.[1];
    const clsEs = cls ? ClassData.classes[cls.toLowerCase()]?.name || cls : '';
    return `${lv === '0' ? 'un truco' : lv ? 'un conjuro de nivel ' + lv : 'un conjuro'}${clsEs ? ' de ' + clsEs.toLowerCase() : ''}`;
  }
  return {
    facts,
    selected,
    booksCard,
    allowedByBook,
    recordBooks,
    availableSources,
    enabled,
    race,
    raceSpells,
    choiceText,
    background,
    expanded,
    options,
    identityFields,
    sourceFields,
    originInfo,
    characterTraits,
    traitsCard,
    stonecunning,
    sheetOrigins,
    proficiencyText,
    spellHelp,
    validate,
    install,
  };
})();
if (typeof globalThis !== 'undefined') globalThis.Campaign = Campaign;
