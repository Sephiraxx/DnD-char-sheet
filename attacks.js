/* Ataques con armas (reglas 2014): bonos, daño, estilos de combate y tiradas desde la ficha. */
(function (root) {
  'use strict';
  const SIMPLE_ONLY = ['artificer', 'cleric', 'warlock'];
  const MARTIAL = ['barbarian', 'fighter', 'paladin', 'ranger'];
  const SPECIFIC = {
    bard: ['crossbow-hand', 'longsword', 'rapier', 'shortsword'],
    rogue: ['crossbow-hand', 'longsword', 'rapier', 'shortsword'],
    monk: ['shortsword'],
    druid: ['club', 'dagger', 'dart', 'javelin', 'mace', 'quarterstaff', 'scimitar', 'sickle', 'sling', 'spear'],
    sorcerer: ['dagger', 'dart', 'sling', 'quarterstaff', 'crossbow-light'],
    wizard: ['dagger', 'dart', 'sling', 'quarterstaff', 'crossbow-light'],
  };
  const RACE = {
    'Elf Weapon Training': ['longsword', 'shortsword', 'shortbow', 'longbow'],
    'Dwarven Combat Training': ['battleaxe', 'handaxe', 'light-hammer', 'warhammer'],
    'Drow Weapon Training': ['rapier', 'shortsword', 'crossbow-hand'],
  };
  const VERSATILE = {
    quarterstaff: '1d8',
    spear: '1d8',
    trident: '1d8',
    battleaxe: '1d10',
    longsword: '1d10',
    warhammer: '1d10',
  };
  const ABILITIES = ['str', 'dex', 'con', 'int', 'wis', 'cha'];
  const R = () => root.Rules,
    C = () => root.Classes;

  const classId = s => s.classId || 'bard';
  // Clase principal y secundarias (multiclase) como vistas de una sola clase.
  const parts = s => (C()?.views ? C().views(s) : [s]);
  const subId = s => s.classSubclass || '';
  function styles(s) {
    return [...Object.values(s.classChoices || {}).flat(), ...(root.Grants?.optionIds(s) || [])];
  }
  function hasStyle(s, id) {
    return styles(s).includes(id + '-PHB');
  }
  function martialArtsDie(s) {
    const monk = parts(s).find(v => classId(v) === 'monk');
    if (!monk) return 0;
    return monk.level >= 17 ? 10 : monk.level >= 11 ? 8 : monk.level >= 5 ? 6 : 4;
  }

  // Datos del arma: catálogo de equipo o, para objetos propios, las notas «1d8 cortante · propiedades».
  function weaponOf(item) {
    if (item.natural) return item.weapon;
    const base = item.equipmentId && root.EquipmentData?.items[item.equipmentId];
    const notes = base?.weapon ? base.notes : item.category === 'Armas' ? item.notes : '';
    const m = /^(\d+d\d+|\d+)\s+([a-záéíóúñ]+)/i.exec(notes || '');
    if (!m) return null;
    const parts = notes.split('\n')[0].split(' · ');
    const props = (parts[1] || '').split(', ').map(x => x.trim());
    const range = /(?:Alcance|Arrojadiza) (\d+\/\d+) pies/.exec(notes)?.[1] || '';
    return {
      id: base?.id || '',
      dice: m[1],
      type: m[2].toLowerCase(),
      martial: base ? base.weapon === 'martial' : props.includes('Marcial'),
      ranged: base ? base.range === 'ranged' : props.includes('Munición'),
      finesse: props.includes('Sutileza'),
      light: props.includes('Ligera'),
      heavy: props.includes('Pesada'),
      twoHanded: props.includes('A dos manos'),
      thrown: props.includes('Arrojadiza'),
      reach: props.includes('Alcance'),
      monk: props.includes('Arma de monje') || base?.id === 'shortsword',
      versatile: VERSATILE[base?.id] || (props.includes('Versátil') ? null : ''),
      range,
      props: props.filter(Boolean),
    };
  }

  // Competencias por multiclase (PHB p. 164): solo algunas clases dan armas al sumarse después.
  function proficient(s, w) {
    const granted = root.Grants?.proficiencies(s, 'weapon') || [],
      norm = x =>
        String(x)
          .toLowerCase()
          .replace(/[^a-z0-9]/g, '');
    if (granted.some(x => norm(x.split('|')[0]) === norm(w.id) || x === (w.martial ? 'martial' : 'simple')))
      return true;
    return parts(s).some((v, i) => (i === 0 ? classProficient(s, w) : multiclassProficient(v, w)));
  }
  function multiclassProficient(v, w) {
    const c = classId(v);
    if (MARTIAL.includes(c)) return true;
    if (c === 'monk') return !w.martial || w.id === 'shortsword';
    if (c === 'warlock' && !w.martial) return true;
    return w.martial && /hexblade|war-domain|tempest|twilight/.test(subId(v));
  }
  function classProficient(s, w) {
    const c = classId(s),
      sub = subId(s);
    if (MARTIAL.includes(c)) return true;
    if (!w.martial && (SIMPLE_ONLY.includes(c) || ['bard', 'rogue', 'monk'].includes(c))) return true;
    if (w.martial && /war-domain|tempest|twilight|hexblade|college-of-valor|battle-smith|armorer/.test(sub))
      return true;
    if (c === 'bard' && /college-of-swords/.test(sub) && w.id === 'scimitar') return true;
    if ((SPECIFIC[c] || []).includes(w.id)) return true;
    const traits = root.Campaign?.race(s)?.traits || [];
    return Object.entries(RACE).some(([t, ids]) => traits.includes(t) && ids.includes(w.id));
  }

  // Efectos del arma (esquema de MagicItems): bonos al ataque y al daño, daño extra tipado, mágica, plateada…
  const M = () => root.MagicItems;
  function settings(item) {
    const a = item.attack || {};
    let fx = {};
    try {
      fx = M()?.cleanFx(a) || {};
    } catch {}
    return {
      ability: ABILITIES.includes(a.ability) ? a.ability : 'auto',
      proficient: a.proficient === true || a.proficient === false ? a.proficient : 'auto',
      magic: Number.isInteger(a.magic) ? a.magic : 0,
      extra: typeof a.extra === 'string' ? a.extra : '',
      ...fx,
    };
  }
  const NO_FX = { hit: 0, dmg: 0, extra: [], damageType: '', magical: null, silvered: false, adamantine: false };
  const weaponFx = cfg =>
    M()?.weaponFx(cfg) || { ...NO_FX, hit: cfg.magic || 0, dmg: cfg.magic || 0, ignoreResistance: [] };

  // Bonos de una opción de ataque. `mode`: 'action' | 'bonus' (mano torpe) | 'reaction'.
  function profile(s, item, { twoHands = false, mode = 'action', target = null } = {}) {
    if (item.natural) {
      const a = item.natural;
      const [[formula, type], ...extraRows] = a.dmg;
      const [dice, mod = '0'] = formula.split(/(?=[+-])/);
      return {
        name: item.name,
        itemId: item.id,
        ability: a.kind === 'ranged' ? 'dex' : 'str',
        proficient: true,
        toHit: a.atk,
        dice,
        dmgMod: Number(mod),
        type,
        extra: extraRows.map(row => row.join(' ')).join(' + '),
        extraRows,
        reach: a.reach,
        range: a.range,
        magical: a.magical,
        crit: 20,
        weapon: item.weapon,
        notes: [],
        riders: root.Effects?.attackRiders?.(s, { kind: 'weapon', weaponType: type, target }) || [],
      };
    }
    const w = item.unarmed ? item.weapon : weaponOf(item);
    if (!w) return null;
    const st = R().stats(s),
      cfg = item.unarmed ? { ability: 'auto', proficient: true, magic: 0, extra: '' } : settings(item);
    if (item.magic?.attune && !item.magic.attuned) {
      // Sin sintonía no da sus bonos ni su daño extra (plateada o adamantina siguen valiendo).
      cfg.magic = 0;
      cfg.extra = '';
      for (const k of ['hitBonus', 'dmgBonus', 'damageType', 'ignoreResistance']) delete cfg[k];
      cfg.extraDamage = [];
    }
    // Bendición de la forja: el arma no mágica bendecida es +1 hasta el siguiente descanso largo.
    const blessed = Boolean(s.forgeBlessing && s.forgeBlessing === item.id && !item.magic && !cfg.magic);
    if (blessed) cfg.magic = 1;
    const fx = weaponFx(cfg);
    const magicWeapon = blessed || (fx.magical ?? Boolean((item.magic && item.magic.magical !== false) || cfg.magic));
    const mods = st.mods,
      ma = martialArtsDie(s);
    let ability = cfg.ability;
    if (ability === 'auto') {
      if (w.ranged) ability = 'dex';
      else if (w.finesse || fx.finesse || (ma && (w.monk || item.unarmed)) || (item.homebrew?.finesse && item.unarmed))
        ability = mods.dex > mods.str ? 'dex' : 'str';
      else ability = 'str';
      // Listo para la batalla (Herrero de batalla): con armas mágicas, INT si es mejor.
      const smart = root.SubclassFX?.magicAbility(s);
      if (smart && !item.unarmed && magicWeapon && mods[smart] > mods[ability]) ability = smart;
      // Guerrero maleficio: el arma elegida usa CAR si es mejor.
      const hex = !item.unarmed && root.SubclassFX?.weaponAbility(s, item.id);
      if (hex && mods[hex] > mods[ability]) ability = hex;
      // Brazos del yo astral: los golpes sin armas pueden usar SAB.
      const astral = item.unarmed && root.SubclassFX?.unarmedAbility(s);
      if (astral && mods[astral] > mods[ability]) ability = astral;
    }
    // Garrote (Shillelagh): con garrote o bastón, característica de lanzamiento, d8 y arma mágica.
    const shillelagh =
      !item.unarmed &&
      ['club', 'quarterstaff'].includes(item.equipmentId) &&
      item.qty > 0 &&
      root.Effects?.active(s, 'shillelagh', item.id);
    if (shillelagh && cfg.ability === 'auto') {
      const cast = shillelagh.ability;
      if (mods[cast] > mods[ability]) ability = cast;
    }
    const prof = cfg.proficient === 'auto' ? item.unarmed || proficient(s, w) : cfg.proficient;
    let dice = shillelagh ? '1d8' : twoHands && w.versatile ? w.versatile : w.dice;
    if (ma && (w.monk || item.unarmed) && !item.homebrew) {
      const cur = /^1d(\d+)$/.exec(dice);
      if (!cur || Number(cur[1]) < ma) dice = '1d' + ma;
    }
    const notes = [];
    if (shillelagh) notes.push(`Garrote: ${R().attrs[ability]} al ataque y al daño, d8, arma mágica`);
    else if (
      !item.unarmed &&
      ['club', 'quarterstaff'].includes(item.equipmentId) &&
      root.Classes?.usable(s).includes('shillelagh')
    )
      notes.push(
        'Garrote no está activo: lanzalo desde Conjuros (acción adicional) para usar tu característica de lanzamiento y d8',
      );
    if (item.homebrew) notes.push(`${item.homebrew.from}: golpe sin armas ${item.homebrew.dice}`);
    let toHit = mods[ability] + (prof ? st.prof : 0) + fx.hit;
    if (w.ranged && hasStyle(s, 'archery')) {
      toHit += 2;
      notes.push('Arquería +2');
    }
    for (const h of root.SubclassFX?.hitMods(s) || []) {
      toHit += h.value;
      notes.push(`${h.label} ${h.value < 0 ? '−' : '+'}${Math.abs(h.value)} al ataque`);
    }
    let dmgMod = mods[ability] + fx.dmg;
    if (mode === 'bonus' && !hasStyle(s, 'two-weapon-fighting')) {
      dmgMod = Math.min(0, mods[ability]) + fx.dmg;
      notes.push('Mano torpe: sin modificador positivo al daño');
    }
    if (!w.ranged && !w.twoHanded && !twoHands && !item.unarmed && hasStyle(s, 'dueling')) {
      dmgMod += 2;
      notes.push('Duelo +2 al daño (sin otra arma en la otra mano)');
    }
    const melee = !w.ranged;
    for (const m of root.SubclassFX?.damageMods(s, { melee }) || []) {
      dmgMod += m.value;
      notes.push(`${m.label} ${m.value < 0 ? '−' : '+'}${Math.abs(m.value)} al daño`);
    }
    const critOn = item.unarmed ? 20 : root.SubclassFX?.crit(s) || 20;
    if (critOn < 20) notes.push(`Crítico con ${critOn}–20`);
    const gwf = !w.ranged && (w.twoHanded || (twoHands && w.versatile)) && hasStyle(s, 'great-weapon-fighting');
    if (gwf) notes.push('Gran arma: repetís 1 y 2 de los dados de daño');
    if (!prof) notes.push('Sin competencia: no suma bono de competencia');
    if (w.heavy && ['S'].includes(root.Campaign?.race(s)?.size?.[0]))
      notes.push('Arma pesada y criatura pequeña: desventaja');
    const typeName = t => root.Defenses?.label(t) || t;
    if (fx.damageType) notes.push('Daño ' + typeName(fx.damageType));
    if (fx.silvered) notes.push('Plateada');
    if (fx.adamantine) notes.push('Adamantina');
    if (fx.ignoreResistance.length)
      notes.push('Ignora la resistencia a ' + fx.ignoreResistance.map(typeName).join(', '));
    return {
      name: item.name,
      itemId: item.id,
      ability,
      proficient: prof,
      toHit,
      dice,
      dmgMod,
      type: fx.damageType ? typeName(fx.damageType) : w.type,
      extra: M() ? M().extraText(fx.extra) : cfg.extra,
      // Daño extra del arma, con su tipo: lo condicional (vs) se marca al tirar; `crit`, solo en crítico.
      extraDamage: fx.extra,
      // Dados que suma un rasgo activo a los ataques cuerpo a cuerpo (Entidad simbiótica del Círculo de las Esporas).
      bonus: !w.ranged ? root.Spores?.meleeBonus(s) || null : null,
      // Daño extra opcional de la subclase (Golpe divino, Furia divina…): la persona lo marca al tirar daño.
      riders: [
        ...(root.SubclassFX?.riders(s, { melee }) || []),
        ...(root.Effects?.attackRiders?.(s, { kind: 'weapon', weaponType: w.type, target }) || []),
        ...(!item.unarmed && melee && s.concentration === 'thunderous-smite'
          ? [{ id: 'thunderous-smite', label: 'Castigo atronador', dice: '2d6', type: 'thunder', available: true }]
          : []),
      ],
      crit: critOn,
      gwf,
      weapon: w,
      magical: Boolean(shillelagh || magicWeapon),
      silvered: fx.silvered,
      adamantine: fx.adamantine,
      ignoreResistance: fx.ignoreResistance,
      notes,
    };
  }
  // La munición del disparo suma sus efectos: bono, daño extra, plateada, mágica…
  function withAmmo(p, row) {
    if (!row?.magic || !M()) return p;
    const fx = M().weaponFx(row.magic);
    const extraDamage = [...(p.extraDamage || []), ...fx.extra];
    return {
      ...p,
      toHit: p.toHit + fx.hit,
      dmgMod: p.dmgMod + fx.dmg,
      ammoBonus: fx.hit,
      ammoName: row.name,
      extraDamage,
      extra: M().extraText(extraDamage),
      magical: p.magical || (fx.magical ?? row.magic.magical !== false),
      silvered: p.silvered || fx.silvered,
      adamantine: p.adamantine || fx.adamantine,
      ignoreResistance: [...new Set([...(p.ignoreResistance || []), ...fx.ignoreResistance])],
    };
  }
  // Daño extra que se tira en este golpe: lo condicional solo si se marcó (`on`), y lo de crítico, con crítico.
  const extraRows = (p, crit) =>
    (p.extraDamage ?? M()?.parseExtra(p.extra || '') ?? []).filter(x => (!x.vs || x.on) && (!x.crit || crit));
  // Marca el daño condicional elegido en el diálogo (índices de p.extraDamage).
  const pickExtras = (p, picked = []) => ({
    ...p,
    extraDamage: (p.extraDamage || []).map((x, i) => ({ ...x, on: picked.map(String).includes(String(i)) })),
  });

  // Ataque adicional de clase o de subclase (Valor, Espadas, Herrero de batalla, Armero, Canto del filo…).
  function attacksPerAction(s) {
    if (s.block) return s.block.multiattack;
    return Math.max(...parts(s).map(classAttacks), root.SubclassFX?.attacks(s) || 1);
  }
  function classAttacks(s) {
    const c = classId(s);
    if (c === 'fighter') return s.level >= 20 ? 4 : s.level >= 11 ? 3 : s.level >= 5 ? 2 : 1;
    if (['barbarian', 'monk', 'paladin', 'ranger'].includes(c) && s.level >= 5) return 2;
    if (c === 'warlock' && styles(s).some(x => /thirsting-blade/.test(x)) && s.level >= 5) return 2;
    return 1;
  }

  // Daño sin armas de clases o subclases homebrew (por nivel de cada clase): gana el de mayor promedio.
  const average = d => {
    const m = /^(\d+)d(\d+)$/.exec(d || '');
    return m ? (Number(m[1]) * (Number(m[2]) + 1)) / 2 : 1;
  };
  function homebrewUnarmed(s) {
    const H = root.Homebrew,
      K = C();
    if (!H || !K?.views) return null;
    let best = null;
    for (const v of K.views(s))
      for (const data of [K.info(v)?.homebrew?.data, K.sub(v)?.homebrew?.data]) {
        const got = H.at(data, v.level);
        if (got?.unarmed && (!best || average(got.unarmed) > average(best.dice)))
          best = {
            dice: got.unarmed,
            finesse: got.unarmedFinesse,
            from: (K.sub(v)?.homebrew?.data === data ? K.sub(v) : K.info(v)).name,
          };
      }
    return best;
  }
  function unarmed(s) {
    const ma = martialArtsDie(s),
      hb = homebrewUnarmed(s),
      useHb = hb && average(hb.dice) >= (ma ? average('1d' + ma) : 1);
    return {
      id: 'unarmed',
      name: 'Golpe sin armas',
      unarmed: true,
      homebrew: useHb ? hb : null,
      weapon: {
        id: 'unarmed',
        dice: useHb ? hb.dice : ma ? '1d' + ma : '1',
        type: 'contundente',
        monk: Boolean(ma) || Boolean(useHb && hb.finesse),
        props: [],
      },
    };
  }
  function options(s) {
    const items = s.inventory.filter(x => x.qty > 0 && weaponOf(x));
    if (s.block)
      return [
        ...s.block.attacks.map((a, i) => ({
          id: 'block-attack-' + i,
          name: a.name,
          natural: a,
          weapon: {
            id: 'natural',
            ranged: a.kind === 'ranged',
            reachFeet: a.reach,
            range: a.range?.join('/'),
            props: [],
          },
        })),
        ...items,
      ];
    return [...items, unarmed(s)];
  }

  // Tiradas
  function d(sides, rnd) {
    return rnd(sides);
  }
  function rollAttack(p, adv, rnd) {
    const a = d(20, rnd),
      b = adv ? d(20, rnd) : null;
    const kept = adv === 'adv' ? Math.max(a, b) : adv === 'dis' ? Math.min(a, b) : a;
    return {
      rolls: b === null ? [a] : [a, b],
      kept,
      total: kept + p.toHit,
      crit: kept >= (p.crit || 20),
      fumble: kept === 1,
    };
  }
  function parseDice(expr) {
    const m = /^(\d+)d(\d+)$/.exec(expr);
    return m ? { n: Number(m[1]), sides: Number(m[2]) } : { n: 0, sides: 0, flat: Number(expr) || 0 };
  }
  // riders: los daños extra marcados ({ dice, flat, label }); en un crítico sus dados también se duplican.
  function rollDamage(p, crit, rnd, riders = [], physical = []) {
    const parts = [];
    const roll = (expr, label, gwf, own) => {
      const [base, flat = '0'] = expr.split(/(?=[+-])/);
      const x = parseDice(base);
      if (!x.sides) return { label, rolls: [], sum: x.flat };
      if (own != null) return { label, rolls: [], sum: own + Number(flat) };
      const n = crit ? x.n * 2 : x.n,
        rolls = [];
      for (let i = 0; i < n; i++) {
        let r = d(x.sides, rnd);
        if (gwf && r <= 2) r = d(x.sides, rnd);
        rolls.push(r);
      }
      return { label, rolls, sides: x.sides, sum: rolls.reduce((a, b) => a + b, Number(flat)) };
    };
    parts.push(roll(p.dice, p.type, p.gwf, physical[0]));
    if (p.extraRows) {
      parts[0].sum = Math.max(0, parts[0].sum + p.dmgMod);
      for (const [i, [expr, type]] of p.extraRows.entries()) {
        const part = roll(expr, type, false, physical[i + 1]);
        parts.push({ ...part, sum: Math.max(0, part.sum) });
      }
      for (const r of riders) {
        const got = roll(r.dice, r.label, false);
        got.sum += r.flat || 0;
        parts.push(got);
      }
      return { parts, total: parts.reduce((n, part) => n + part.sum, 0) };
    }
    parts[0].type = p.type;
    for (const x of extraRows(p, crit)) {
      const label = x.type ? root.Defenses?.label(x.type) || x.type : p.type;
      const got = x.dice ? roll(x.dice, label, false) : { label, rolls: [], sum: x.flat };
      parts.push({ ...got, type: x.type || p.type });
    }
    if (p.bonus) parts.push({ ...roll(p.bonus.dice, p.bonus.label, false), type: 'necrotic' });
    for (const r of riders) {
      const got = roll(r.dice, r.label, false);
      got.sum += r.flat || 0;
      parts.push(got);
    }
    const total = Math.max(
      p.weapon.id === 'unarmed' && !/d/.test(p.dice) ? 0 : 1,
      parts.reduce((a, b) => a + b.sum, 0) + p.dmgMod,
    );
    return { parts, total };
  }

  // Dados propios: la suma de la mesa. `split`: lo que se anotó de cada daño extra con dados (null si no).
  function physicalDamage(p, mine, crit, riders = [], split = []) {
    const parts = [{ label: p.type, type: p.type, rolls: [], sum: mine }];
    let flat = riders.reduce((a, r) => a + (r.flat || 0), 0);
    const all = p.extraDamage ?? M()?.parseExtra(p.extra || '') ?? [];
    for (const [x, i] of all.map((x, i) => [x, i]).filter(([x]) => extraRows({ extraDamage: [x] }, crit).length)) {
      const type = x.type || p.type,
        label = x.type ? root.Defenses?.label(x.type) || x.type : p.type;
      if (x.flat) {
        flat += x.flat;
        parts.push({ label, type, rolls: [], sum: x.flat });
        continue;
      }
      const got = split[i];
      if (got === null || got === undefined) continue;
      parts[0].sum -= got;
      parts.push({ label, type, rolls: [], sum: got });
    }
    if (parts[0].sum < 0) throw Error('Lo que anotaste del daño extra supera la suma de tus dados.');
    return { parts, total: Math.max(0, mine + p.dmgMod + flat), physical: true };
  }
  // Partes tipadas para aplicar el daño (criaturas, fichas enemigas, otros jugadores): cada una lleva su tipo,
  // si es mágica, plateada o adamantina y las resistencias que ignora. Suman exactamente el total.
  function damageParts(p, dmg, riders = []) {
    const norm = t => root.Defenses?.normalize(t) || t || '';
    const flags = {
      magical: Boolean(p.magical),
      ...(p.silvered ? { silvered: true } : {}),
      ...(p.adamantine ? { adamantine: true } : {}),
      ...(p.ignoreResistance?.length ? { ignoreResistance: p.ignoreResistance.slice() } : {}),
    };
    const list = dmg.parts.map(part => ({
      amount: Math.max(0, Number(part.sum) || 0),
      type: norm(part.type || riders.find(r => r.label === part.label)?.type || p.type),
    }));
    // El modificador (y el mínimo de 1) va al daño del arma; si la deja en negativo, se descuenta de lo demás.
    let diff = dmg.total - list.reduce((a, x) => a + x.amount, 0);
    for (const x of list) {
      const next = Math.max(0, x.amount + diff);
      diff -= next - x.amount;
      x.amount = next;
      if (!diff) break;
    }
    const out = [];
    for (const x of list) {
      const same = out.find(y => y.type === x.type);
      if (same) same.amount += x.amount;
      else out.push({ ...x, ...flags });
    }
    return out.filter((x, i) => x.amount > 0 || i === 0);
  }
  // Separa `amount` del daño del arma con otro tipo (dados propios: «de ese total, tanto es de trueno»).
  function moveDamage(parts, amount, type) {
    const out = parts.map(x => ({ ...x })),
      t = root.Defenses?.normalize(type) || type;
    const take = Math.min(amount, out[0].amount);
    out[0].amount -= take;
    const same = out.find(x => x.type === t);
    if (same) same.amount += take;
    else out.push({ ...out[0], amount: take, type: t });
    return out;
  }

  // ---------- Munición ----------
  // Qué gasta cada arma con la propiedad Munición, y cómo se reconoce en el inventario (por catálogo o nombre).
  // Crossbows go first: their catalog ids ("crossbow-…") also contain "bow".
  const AMMO = [
    { label: 'virotes', weapon: /ballesta|crossbow/i, item: /^crossbow-bolt$|virote|bolt/i },
    { label: 'flechas', weapon: /arco|bow/i, item: /^arrow$|flecha|arrow/i },
    { label: 'balas', weapon: /honda|sling|pistola|mosquete|rifle|pistol|musket/i, item: /bala|bullet/i },
    { label: 'agujas', weapon: /cerbatana|blowgun/i, item: /aguja|needle/i },
  ];
  const isAmmo = (row, type) =>
    row.category !== 'Armas' &&
    (type ? [type] : AMMO).some(a => a.item.test(row.equipmentId || '') || a.item.test(row.name));
  // { label, rows (con cantidad), total, next (la fila de la que sale el próximo disparo) } o null.
  function ammoFor(s, item) {
    const w = item && !item.unarmed && weaponOf(item);
    if (!w || !w.props.includes('Munición')) return null;
    const a = AMMO.find(x => x.weapon.test((item.equipmentId || '') + ' ' + item.name));
    if (!a) return null;
    const rows = (s.inventory || []).filter(x => x.id !== item.id && isAmmo(x, a) && x.qty > 0);
    // Primero la munición común; la mágica se usa cuando no queda otra (o la elige la persona en Equipo).
    const next = rows.find(x => !x.magic) || rows[0] || null;
    return { label: a.label, rows, total: rows.reduce((t, x) => t + x.qty, 0), next };
  }
  // Bono de la munición mágica (Munición +1…) al ataque y al daño de ese disparo.
  const ammoBonus = row => row?.magic?.ammo || 0;
  // Gasta una pieza y la anota para recuperar la mitad después del combate. Devuelve el nombre o ''.
  // rowId: la munición elegida en el ataque (si no queda, la siguiente).
  function spendAmmo(s, item, rowId = '') {
    const a = ammoFor(s, item);
    if (!a?.next) return '';
    const row = s.inventory.find(x => x.id === (a.rows.some(r => r.id === rowId) ? rowId : a.next.id));
    row.qty--;
    s.ammoUsed = { ...(s.ammoUsed || {}), [row.id]: ((s.ammoUsed || {})[row.id] || 0) + 1 };
    return row.name;
  }
  // Después del combate: un minuto de búsqueda recupera la mitad de lo gastado (hacia abajo).
  function ammoRecovery(s) {
    return Object.entries(s.ammoUsed || {})
      .map(([id, used]) => ({ row: (s.inventory || []).find(x => x.id === id), used }))
      .filter(x => x.row && x.used)
      .map(x => ({ id: x.row.id, name: x.row.name, used: x.used, back: Math.floor(x.used / 2) }));
  }
  function recoverAmmo(s, keep = true) {
    if (keep)
      for (const r of ammoRecovery(s)) {
        const row = s.inventory.find(x => x.id === r.id);
        row.qty = Math.min(999999, row.qty + r.back);
      }
    delete s.ammoUsed;
  }

  root.Attacks = {
    isAmmo,
    ammoFor,
    ammoBonus,
    withAmmo,
    extraRows,
    pickExtras,
    physicalDamage,
    damageParts,
    moveDamage,
    spendAmmo,
    ammoRecovery,
    recoverAmmo,
    weaponOf,
    proficient,
    profile,
    attacksPerAction,
    options,
    settings,
    rollAttack,
    rollDamage,
    ABILITIES,
  };
  if (typeof module !== 'undefined') module.exports = root.Attacks;
})(typeof window !== 'undefined' ? window : globalThis);
