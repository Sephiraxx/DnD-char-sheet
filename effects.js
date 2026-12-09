/* Efectos con duración (Bendición 1 minuto, Hechizado 10 rondas…): cuentan rondas y terminan solos. */
(function (root) {
  'use strict';
  const UNITS = {
    asalto: 1,
    asaltos: 1,
    ronda: 1,
    rondas: 1,
    minuto: 10,
    minutos: 10,
    hora: 600,
    horas: 600,
    día: 14400,
    días: 14400,
  };

  const MARK_SPELLS = new Set(['hunters-mark', 'hex']);
  const DEFERRED_TARGET_SPELLS = new Set(['aid', 'sanctuary', 'warding-bond']);
  const SELF_CONC_DEFERRED = new Set(['heroism', 'beacon-of-hope']);

  // «Concentración, hasta 1 minuto» → 10 rondas. null = sin duración fija; 0 = instantáneo.
  function roundsFrom(duration) {
    const text = String(duration || '').toLowerCase();
    if (/instant/.test(text)) return 0;
    const m = /(\d+)\s*(asaltos?|rondas?|minutos?|horas?|días?)/.exec(text);
    return m ? Number(m[1]) * UNITS[m[2]] : null;
  }
  function spellRounds(sp, slot = sp?.level) {
    if (sp && MARK_SPELLS.has(sp.id)) {
      const lv = Number(slot) || sp.level || 1;
      return lv >= 5 ? 14400 : lv >= 3 ? 4800 : 600;
    }
    return roundsFrom(sp?.duration);
  }
  function list(s) {
    return Array.isArray(s.timedEffects) ? s.timedEffects : [];
  }
  // `link` identifica un efecto lanzado por otro (personaje:conjuro): relanzarlo lo reemplaza.
  function add(
    s,
    {
      name,
      rounds = null,
      concentration = null,
      from = 'self',
      link = null,
      casting = null,
      spell = null,
      weaponId = null,
      ability = null,
      mark = null,
      data = null,
    },
  ) {
    const id = 'fx-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
    s.timedEffects = [
      ...list(s).filter(
        x =>
          !(concentration && x.concentration === concentration) &&
          !(link && x.link === link) &&
          !(spell === 'shillelagh' && x.spell === spell) &&
          !(spell === 'warding-bond' && x.spell === spell && (x.data?.role || 'target') === (data?.role || 'target')) &&
          !(spell === 'sanctuary' && x.spell === spell && x.from === from) &&
          !(spell === 'emboldening-bond' && x.spell === spell && link && x.link === link),
      ),
      {
        id,
        name: String(name).slice(0, 100),
        rounds,
        concentration,
        from,
        ...(link ? { link: String(link).slice(0, 120) } : {}),
        ...(spell ? { spell: String(spell).slice(0, 60) } : {}),
        ...(weaponId ? { weaponId, ability } : {}),
        ...(casting ? { casting: structuredClone(casting) } : {}),
        ...(mark ? { mark: structuredClone(mark) } : {}),
        ...(data ? { data: structuredClone(data) } : {}),
      },
    ].slice(-30);
  }
  // Al lanzar un conjuro con duración se anota su efecto, ligado a la concentración si corresponde.
  const shillelaghTargets = s =>
    (s.inventory || []).filter(x => x.qty > 0 && ['club', 'quarterstaff'].includes(x.equipmentId));
  function fromSpell(s, sp, opts = {}) {
    const rounds = spellRounds(sp, opts.slot);
    if (sp.id === 'shield') {
      add(s, { name: sp.name, rounds: 1, spell: sp.id });
      return;
    }
    if (rounds === 0 || rounds === 1) return;
    if (!sp.concentration && rounds === null) return;
    if (DEFERRED_TARGET_SPELLS.has(sp.id) && !opts.applySelf) return;
    const weapon = sp.id === 'shillelagh' ? shillelaghTargets(s).find(x => x.id === opts.weaponId) : null;
    if (sp.id === 'shillelagh' && !weapon) throw Error('Elegí el garrote o bastón que estás empuñando.');
    const isMark = MARK_SPELLS.has(sp.id);
    const keepSpell =
      Boolean(sp.homebrew || weapon || isMark || sp.id === 'aura-of-purity') ||
      (Boolean(opts.applySelf) && !SELF_CONC_DEFERRED.has(sp.id));
    add(s, {
      name: weapon
        ? sp.name + ' · ' + weapon.name
        : isMark && opts.targetName
          ? sp.name + ' · ' + String(opts.targetName).slice(0, 60)
          : sp.name,
      ...(keepSpell ? { spell: sp.id } : {}),
      ...(weapon
        ? {
            spell: sp.id,
            weaponId: weapon.id,
            ability: sp.castAbility || root.Classes.casting(root.Classes.spellCaster(s, sp.id)).ability,
          }
        : {}),
      rounds,
      concentration: sp.concentration ? sp.id : null,
      ...(isMark
        ? {
            mark: {
              targetId: opts.targetId ? String(opts.targetId).slice(0, 120) : null,
              targetName: String(opts.targetName || '').slice(0, 100),
              tokenId: opts.tokenId ? String(opts.tokenId).slice(0, 120) : null,
              pendingMove: false,
            },
          }
        : {}),
      ...(sp.id === 'heat-metal'
        ? {
            casting: {
              spellId: sp.id,
              slot: opts.slot || sp.level,
              ability: sp.castAbility || root.Classes.casting(root.Classes.spellCaster(s, sp.id)).ability,
              turn: root.Combat.data(s).active ? root.Combat.data(s).turn : null,
              object: String(opts.object || '').slice(0, 150),
            },
          }
        : {}),
    });
  }
  function cleanupEnded(s, removed) {
    if (!removed?.length) return;
    for (const eff of removed) {
      if (eff.spell === 'heroism' && !hasSpell(s, 'heroism')) {
        const cap = Number(eff.data?.grantedTemp ?? eff.data?.tempMod ?? 0);
        if (cap > 0 && (s.temp || 0) > 0 && s.temp <= cap) s.temp = 0;
      }
      if (eff.spell === 'aid' && s.hp !== null && s.hp !== undefined && root.Rules?.stats) {
        s.hp = Math.min(s.hp, root.Rules.stats(s).maxHP);
      }
    }
  }
  function remove(s, predicate) {
    const kept = [],
      removed = [];
    for (const x of list(s)) {
      if (predicate(x)) removed.push(x);
      else kept.push(x);
    }
    if (removed.length) {
      s.timedEffects = kept;
      cleanupEnded(s, removed);
    }
    return removed;
  }
  function repeatInfo(s) {
    if (s.concentration !== 'heat-metal') return null;
    const effect = list(s).find(x => x.from === 'self' && x.concentration === 'heat-metal' && x.rounds !== 0),
      sp = root.Rules.allSpells(s).find(sp => sp.id === 'heat-metal');
    if (!effect || !sp) return null;
    return {
      effect,
      sp,
      slot: effect.casting?.slot || null,
      ability: effect.casting?.ability || root.Classes.casting(root.Classes.spellCaster(s, sp.id)).ability,
      object: effect.casting?.object || '',
    };
  }
  function repeatBlock(s) {
    const info = repeatInfo(s);
    if (!info) return 'Calentar metal ya no está activo.';
    const blocked = root.Combat.blocked(s, 'bonus');
    if (blocked) return blocked;
    const c = root.Combat.data(s);
    if (c.active && info.effect.casting?.turn === c.turn) return 'Podés repetir el daño desde tu siguiente turno.';
    return '';
  }
  function repeat(s, legacySlot) {
    const reason = repeatBlock(s);
    if (reason) throw Error(reason);
    const info = repeatInfo(s),
      slot = info.slot || legacySlot;
    if (!Number.isInteger(slot) || slot < 2 || slot > 9) throw Error('Confirmá el nivel original de Calentar metal.');
    if (!info.slot)
      info.effect.casting = { spellId: info.sp.id, slot, ability: info.ability, turn: null, object: info.object };
    root.Combat.use(s, 'bonus', 'Calentar metal · repetir daño');
    return { sp: { ...info.sp, castAbility: info.ability }, slot, object: info.object };
  }
  // Al empezar tu turno pasa una ronda. Devuelve los nombres de los efectos que terminaron.
  function tick(s, rounds = 1) {
    const ended = [],
      removed = [];
    s.timedEffects = list(s).filter(x => {
      if (x.rounds === null) return true;
      x.rounds -= rounds;
      if (x.rounds > 0) return true;
      ended.push(x.name);
      removed.push(x);
      if (x.concentration && x.concentration === s.concentration) {
        s.concentration = null;
        if (root.Combat) root.Combat.data(s).checks = [];
      }
      return false;
    });
    cleanupEnded(s, removed);
    return ended;
  }
  // Los efectos de concentración terminan cuando termina (o cambia) la concentración.
  function sync(s) {
    if (s.ritualCasting && s.ritualCasting !== s.concentration) delete s.ritualCasting;
    if (!list(s).length) return;
    const kept = [],
      removed = [];
    for (const x of list(s)) {
      if (
        (!x.concentration || x.concentration === s.concentration) &&
        (x.spell !== 'shillelagh' || shillelaghTargets(s).some(w => w.id === x.weaponId))
      )
        kept.push(x);
      else removed.push(x);
    }
    if (removed.length) {
      s.timedEffects = kept;
      cleanupEnded(s, removed);
    }
  }
  function remaining(x) {
    if (x.rounds === null) return 'sin duración fija';
    if (x.rounds >= 600) return '≈ ' + Math.round(x.rounds / 600) + ' h';
    if (x.rounds >= 10) return x.rounds + ' rondas (≈ ' + Math.ceil(x.rounds / 10) + ' min)';
    return x.rounds + (x.rounds === 1 ? ' ronda' : ' rondas');
  }
  const validMark = m =>
    m === undefined ||
    (m &&
      typeof m === 'object' &&
      !Array.isArray(m) &&
      Object.keys(m).every(k => ['targetId', 'targetName', 'tokenId', 'pendingMove'].includes(k)) &&
      (m.targetId === undefined ||
        m.targetId === null ||
        (typeof m.targetId === 'string' && m.targetId.length <= 120)) &&
      (m.tokenId === undefined || m.tokenId === null || (typeof m.tokenId === 'string' && m.tokenId.length <= 120)) &&
      (m.targetName === undefined || (typeof m.targetName === 'string' && m.targetName.length <= 100)) &&
      (m.pendingMove === undefined || typeof m.pendingMove === 'boolean'));
  const validData = d =>
    d === undefined ||
    (d &&
      typeof d === 'object' &&
      !Array.isArray(d) &&
      Object.keys(d).length <= 8 &&
      Object.entries(d).every(
        ([k, v]) =>
          k.length <= 40 &&
          (v === null ||
            typeof v === 'boolean' ||
            (typeof v === 'string' && v.length <= 120) ||
            (typeof v === 'number' && Number.isFinite(v) && v >= -1000 && v <= 100000)),
      ));
  function valid(s) {
    const xs = s.timedEffects;
    return (
      xs === undefined ||
      (Array.isArray(xs) &&
        xs.length <= 30 &&
        xs.every(
          x =>
            x &&
            typeof x.id === 'string' &&
            x.id.length <= 60 &&
            typeof x.name === 'string' &&
            x.name.length <= 100 &&
            (x.rounds === null || (Number.isInteger(x.rounds) && x.rounds >= 0 && x.rounds <= 100000)) &&
            (x.concentration === null || typeof x.concentration === 'string') &&
            (x.link === undefined || (typeof x.link === 'string' && x.link.length <= 120)) &&
            (x.spell === undefined || (typeof x.spell === 'string' && x.spell.length <= 60)) &&
            (x.weaponId === undefined ||
              (typeof x.weaponId === 'string' &&
                x.weaponId.length <= 100 &&
                ['str', 'dex', 'con', 'int', 'wis', 'cha'].includes(x.ability))) &&
            ['self', 'dm'].includes(x.from) &&
            validMark(x.mark) &&
            validData(x.data) &&
            (x.casting === undefined ||
              (x.casting &&
                x.casting.spellId === 'heat-metal' &&
                Number.isInteger(x.casting.slot) &&
                x.casting.slot >= 2 &&
                x.casting.slot <= 9 &&
                ['str', 'dex', 'con', 'int', 'wis', 'cha'].includes(x.casting.ability) &&
                (x.casting.turn === null || (Number.isInteger(x.casting.turn) && x.casting.turn >= 0)) &&
                typeof x.casting.object === 'string' &&
                x.casting.object.length <= 150)),
        ))
    );
  }
  // ¿Hay un efecto propio activo de ese conjuro?
  const active = (s, spellId, weaponId) =>
    list(s).find(x => x.from === 'self' && x.spell === spellId && x.rounds !== 0 && x.weaponId === weaponId);

  // ---------- Marca del cazador y Maleficio ----------
  function activeMark(s) {
    if (!s || !MARK_SPELLS.has(s.concentration)) return null;
    const found = list(s).find(x => x.from === 'self' && x.concentration === s.concentration && x.rounds !== 0);
    if (found) return found;
    return {
      spell: s.concentration,
      concentration: s.concentration,
      name: s.concentration === 'hex' ? 'Maleficio' : 'Marca del cazador',
      rounds: 600,
      from: 'self',
      mark: { targetId: null, targetName: '', tokenId: null, pendingMove: false },
    };
  }
  function attackRiders(s, { kind = 'weapon', weaponType = '', target = null } = {}) {
    if (!s || !MARK_SPELLS.has(s.concentration)) return [];
    if (s.concentration === 'hunters-mark' && kind !== 'weapon') return [];
    const entry = activeMark(s);
    if (!entry || entry.mark?.pendingMove) return [];
    const markedId = entry.mark?.targetId || null,
      markedToken = entry.mark?.tokenId || null;
    const markKnown = Boolean(markedId || markedToken),
      targetKnown = Boolean(target);
    const matches = targetKnown && markKnown && (target === markedId || target === markedToken);
    if (targetKnown && markKnown && !matches) return [];
    const checked = matches;
    if (s.concentration === 'hunters-mark') {
      const type = root.Defenses?.normalize?.(weaponType) || weaponType || '';
      return [
        {
          id: 'hunters-mark',
          label: 'Marca del cazador',
          dice: '1d6',
          type,
          available: true,
          checked,
          spellMark: true,
        },
      ];
    }
    return [
      {
        id: 'hex',
        label: 'Maleficio',
        dice: '1d6',
        type: 'necrotic',
        magical: true,
        available: true,
        checked,
        spellMark: true,
      },
    ];
  }
  function riderDamageParts(p, dmg, riders = []) {
    if (!dmg || dmg.physical || p.extraRows || !Array.isArray(riders) || !riders.length) return undefined;
    const norm = t => root.Defenses?.normalize?.(t) || String(t || '').toLowerCase();
    const baseType = norm(p.type);
    if (!riders.some(r => norm(r.type) && norm(r.type) !== baseType)) return undefined;
    const extraMatch = /^\+?\s*(\d+d\d+)\s*(.*)$/.exec((p.extra || '').trim());
    const extraLabel = extraMatch ? extraMatch[2] || 'extra' : null;
    const riderMap = new Map(riders.map(r => [r.label, r]));
    const out = [];
    for (let i = 0; i < dmg.parts.length; i++) {
      const part = dmg.parts[i];
      if (i === 0) {
        out.push({
          amount: Math.max(0, part.sum + (p.dmgMod || 0)),
          type: baseType || p.type,
          magical: Boolean(p.magical),
        });
        continue;
      }
      const r = riderMap.get(part.label);
      if (r) {
        out.push({
          amount: Math.max(0, part.sum),
          type: norm(r.type) || baseType || p.type,
          magical: Boolean(r.magical || p.magical),
        });
      } else if (p.bonus && part.label === p.bonus.label) {
        out.push({ amount: Math.max(0, part.sum), type: norm(part.label) || 'necrotic', magical: Boolean(p.magical) });
      } else if (extraLabel && part.label === extraLabel) {
        out.push({
          amount: Math.max(0, part.sum),
          type: norm(extraLabel) || baseType || p.type,
          magical: Boolean(p.magical),
        });
      } else {
        out.push({
          amount: Math.max(0, part.sum),
          type: norm(part.label) || baseType || p.type,
          magical: Boolean(p.magical),
        });
      }
    }
    let diff = dmg.total - out.reduce((n, x) => n + x.amount, 0);
    for (const x of out) {
      const adj = Math.max(-x.amount, diff);
      x.amount += adj;
      diff -= adj;
    }
    return out;
  }
  function setMarkTarget(s, { targetId = null, targetName = '', tokenId = null } = {}) {
    if (!s || !MARK_SPELLS.has(s.concentration)) return null;
    const baseLabel = s.concentration === 'hex' ? 'Maleficio' : 'Marca del cazador';
    const tid = targetId ? String(targetId).slice(0, 120) : null,
      tok = tokenId ? String(tokenId).slice(0, 120) : null,
      tname = String(targetName || '').slice(0, 100);
    const mark = { targetId: tid, targetName: tname, tokenId: tok, pendingMove: false };
    const name = (tname ? baseLabel + ' · ' + tname : baseLabel).slice(0, 100);
    const existing = list(s).find(x => x.from === 'self' && x.concentration === s.concentration && x.rounds !== 0);
    if (existing) {
      existing.spell = s.concentration;
      existing.name = name;
      existing.mark = mark;
      return existing;
    }
    add(s, { name, rounds: 600, concentration: s.concentration, spell: s.concentration, mark });
    return list(s).at(-1);
  }
  function onMarkTargetDown(s, targetId = null, tokenId = null) {
    if (!s || !MARK_SPELLS.has(s.concentration)) return false;
    const baseLabel = s.concentration === 'hex' ? 'Maleficio' : 'Marca del cazador';
    const existing = list(s).find(x => x.from === 'self' && x.concentration === s.concentration && x.rounds !== 0);
    if (!existing) {
      if (targetId || tokenId) return false;
      add(s, {
        name: baseLabel + ' · lista para mover',
        rounds: 600,
        concentration: s.concentration,
        spell: s.concentration,
        mark: { targetId: null, targetName: '', tokenId: null, pendingMove: true },
      });
      return true;
    }
    if (existing.mark?.pendingMove) return false;
    const hasMarkedRef = Boolean(existing.mark?.targetId || existing.mark?.tokenId);
    const hasGivenRef = Boolean(targetId || tokenId);
    const matches =
      !hasMarkedRef ||
      !hasGivenRef ||
      (targetId && existing.mark.targetId === targetId) ||
      (tokenId && existing.mark.tokenId === tokenId) ||
      (targetId && existing.mark.tokenId === targetId);
    if (!matches) return false;
    existing.spell = s.concentration;
    existing.mark = { targetId: null, targetName: '', tokenId: null, pendingMove: true };
    existing.name = (baseLabel + ' · lista para mover').slice(0, 100);
    return true;
  }
  function canMoveMark(s) {
    if (!s || !MARK_SPELLS.has(s.concentration)) return null;
    const effect = activeMark(s);
    if (!effect) return null;
    return {
      spellId: s.concentration,
      name: s.concentration === 'hex' ? 'Maleficio' : 'Marca del cazador',
      effect,
      pendingMove: Boolean(effect.mark?.pendingMove),
    };
  }
  function moveMarkBlock(s) {
    const info = canMoveMark(s);
    if (!info) return 'La marca ya no está activa.';
    return root.Combat?.blocked?.(s, 'bonus') || '';
  }
  function moveMark(s, target = {}) {
    const reason = moveMarkBlock(s);
    if (reason) throw Error(reason);
    const info = canMoveMark(s);
    root.Combat?.use?.(s, 'bonus', info.name + ' · mover');
    const effect = setMarkTarget(s, target);
    return { spellId: info.spellId, effect };
  }

  // ---------- Efectos de conjuros y Dominio de la Paz ----------
  const hasSpell = (s, spellId) =>
    list(s).find(
      x => x.spell === spellId && x.rounds !== 0 && (spellId !== 'warding-bond' || x.data?.role !== 'caster'),
    );
  const wardingBondCaster = s =>
    list(s).find(x => x.spell === 'warding-bond' && x.data?.role === 'caster' && x.rounds !== 0);
  const maxHpBonus = s =>
    list(s).reduce(
      (max, x) => (x.spell === 'aid' && x.rounds !== 0 ? Math.max(max, Number(x.data?.hpBonus) || 0) : max),
      0,
    );
  const acBonus = s => (active(s, 'shield') ? 5 : 0) + (hasSpell(s, 'warding-bond') ? 1 : 0);
  const saveBonus = s => (hasSpell(s, 'warding-bond') ? 1 : 0);
  function defenses(s) {
    const resist = [],
      conditions = [],
      advSaves = [];
    let resistAll = false,
      resistAllWhy = '';
    if (hasSpell(s, 'warding-bond')) {
      resistAll = true;
      resistAllWhy = 'Vínculo protector';
      for (const [type] of root.Defenses?.TYPES || []) resist.push([type, resistAllWhy]);
    }
    if (hasSpell(s, 'heroism')) conditions.push('Asustado');
    if (hasSpell(s, 'aura-of-purity') || s?.concentration === 'aura-of-purity') {
      resist.push(['poison', 'Aura de pureza']);
      conditions.push('disease');
      advSaves.push(['cegado, hechizado, ensordecido, asustado, paralizado, envenenado y aturdido', 'Aura de pureza']);
    }
    return { resist, resistAll, resistAllWhy, conditions, advSaves };
  }
  function saveAdvantages(s, kind, ability) {
    if (hasSpell(s, 'beacon-of-hope') && ((kind === 'save' && ability === 'wis') || kind === 'death'))
      return ['Faro de esperanza'];
    return [];
  }
  const maxHealing = s => Boolean(hasSpell(s, 'beacon-of-hope'));
  function wardingBondDamage(s, amount) {
    const n = Math.max(0, Math.floor(Number(amount) || 0)),
      wb = hasSpell(s, 'warding-bond');
    if (!n || !wb?.data?.casterId) return null;
    return { casterId: wb.data.casterId, casterName: wb.data.casterName || '', amount: n };
  }
  function applySpellEffect(s, sp, opts = {}) {
    const id = sp?.id || opts.spell,
      name = opts.name || sp?.name || 'Efecto',
      from = opts.from || 'self',
      link = opts.link || null;
    if (id === 'aid') {
      const slot = Math.max(2, Number(opts.slot) || 2),
        hpBonus = Number(opts.hpBonus) || 5 * (slot - 1),
        prev = maxHpBonus(s);
      if (prev > hpBonus) return;
      s.timedEffects = list(s).filter(x => x.spell !== 'aid');
      add(s, { name, rounds: opts.rounds ?? 4800, from, link, spell: 'aid', data: { hpBonus } });
      if (s.hp !== null && s.hp !== undefined) {
        const delta = Math.max(0, hpBonus - prev),
          max = root.Rules?.stats ? root.Rules.stats(s).maxHP : s.hp + delta;
        s.hp = Math.min(max, s.hp + delta);
      }
      return;
    }
    if (id === 'heroism') {
      const tempMod = Math.max(0, Number(opts.tempMod) || 0);
      add(s, {
        name,
        rounds: opts.rounds ?? 10,
        concentration: opts.concentration !== undefined ? opts.concentration : from === 'dm' ? null : 'heroism',
        from,
        link,
        spell: 'heroism',
        data: { tempMod, grantedTemp: tempMod },
      });
      if (Array.isArray(s.conditions)) s.conditions = s.conditions.filter(c => c !== 'Asustado');
      return;
    }
    if (id === 'warding-bond') {
      if (opts.role === 'caster') {
        add(s, {
          name: opts.name || name + (opts.targetName ? ' · ' + opts.targetName : ''),
          rounds: opts.rounds ?? 600,
          from: 'self',
          spell: 'warding-bond',
          data: {
            role: 'caster',
            targetId: opts.targetId ? String(opts.targetId).slice(0, 120) : null,
            targetName: String(opts.targetName || '').slice(0, 80),
          },
        });
      } else {
        add(s, {
          name,
          rounds: opts.rounds ?? 600,
          from,
          link,
          spell: 'warding-bond',
          data: {
            role: 'target',
            casterId: opts.casterId ? String(opts.casterId).slice(0, 120) : null,
            casterName: String(opts.casterName || '').slice(0, 80),
          },
        });
      }
      return;
    }
    if (id === 'beacon-of-hope') {
      add(s, {
        name,
        rounds: opts.rounds ?? 10,
        concentration: opts.concentration !== undefined ? opts.concentration : from === 'dm' ? null : 'beacon-of-hope',
        from,
        link,
        spell: 'beacon-of-hope',
      });
      return;
    }
    if (id === 'sanctuary') {
      add(s, {
        name,
        rounds: opts.rounds ?? 10,
        from,
        link,
        spell: 'sanctuary',
        ...(opts.dc ? { data: { dc: Number(opts.dc) } } : {}),
      });
      return;
    }
    if (id === 'aura-of-purity') {
      add(s, {
        name,
        rounds: opts.rounds ?? 100,
        concentration: opts.concentration !== undefined ? opts.concentration : from === 'dm' ? null : 'aura-of-purity',
        from,
        link,
        spell: 'aura-of-purity',
      });
      return;
    }
    if (id === 'emboldening-bond') {
      add(s, {
        name,
        rounds: opts.rounds ?? 100,
        from,
        link,
        spell: 'emboldening-bond',
        data: { range: Number(opts.range) || 30 },
      });
      return;
    }
    add(s, {
      name,
      rounds: opts.rounds ?? null,
      concentration: opts.concentration ?? null,
      from,
      link,
      ...(id ? { spell: id } : {}),
    });
  }
  function turnStart(s) {
    const hero = hasSpell(s, 'heroism'),
      mod = Math.max(0, Number(hero?.data?.tempMod) || 0);
    if (!hero || !mod || s.hp === null || s.hp === undefined) return [];
    hero.data.grantedTemp = mod;
    if (mod > (s.temp || 0)) {
      s.temp = mod;
      return ['Heroísmo: +' + mod + ' PG temporales'];
    }
    return [];
  }
  const endSanctuary = s => remove(s, x => x.spell === 'sanctuary').length > 0;
  function applyGreaterRestoration(s, choice) {
    if (choice === 'exhaustion' && (s.exhaustion || 0) > 0) {
      s.exhaustion = Math.max(0, s.exhaustion - 1);
      return 'Agotamiento reducido a ' + s.exhaustion;
    }
    if (['Hechizado', 'Petrificado'].includes(choice) && (s.conditions || []).includes(choice)) {
      s.conditions = s.conditions.filter(c => c !== choice);
      return 'Estado terminado: ' + choice;
    }
    return '';
  }
  const bondTurnSlot = s => {
    const c = root.Combat?.data?.(s);
    return c?.active ? c.turn * 2 + (c.onTurn ? 0 : 1) : null;
  };
  const emboldeningBondActive = s =>
    Boolean(root.SubclassFX?.isOn?.(s, 'cleric-peace-domain:Emboldening Bond') || hasSpell(s, 'emboldening-bond'));
  function emboldeningBondAvailable(s) {
    if (!emboldeningBondActive(s)) return false;
    const slot = bondTurnSlot(s);
    return slot === null || (s.combatState?.fxOnce || {})['emboldening-bond'] !== slot;
  }
  function markEmboldeningBondUsed(s) {
    const slot = bondTurnSlot(s);
    if (slot === null || !root.Combat) return;
    root.Combat.data(s).fxOnce = { ...(root.Combat.data(s).fxOnce || {}), 'emboldening-bond': slot };
  }

  root.Effects = {
    roundsFrom,
    spellRounds,
    list,
    add,
    remove,
    fromSpell,
    repeatInfo,
    repeatBlock,
    repeat,
    tick,
    sync,
    remaining,
    valid,
    active,
    shillelaghTargets,
    activeMark,
    attackRiders,
    riderDamageParts,
    setMarkTarget,
    onMarkTargetDown,
    canMoveMark,
    moveMarkBlock,
    moveMark,
    hasSpell,
    wardingBondCaster,
    maxHpBonus,
    acBonus,
    saveBonus,
    defenses,
    saveAdvantages,
    maxHealing,
    wardingBondDamage,
    applySpellEffect,
    turnStart,
    endSanctuary,
    applyGreaterRestoration,
    emboldeningBondActive,
    emboldeningBondAvailable,
    markEmboldeningBondUsed,
  };
  if (typeof module !== 'undefined') module.exports = root.Effects;
})(typeof window !== 'undefined' ? window : globalThis);
