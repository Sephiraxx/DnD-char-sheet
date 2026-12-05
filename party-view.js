/* Resumen de fichas de la mesa. Lo usan la sección Mesa de cada jugador y la pantalla del DM. */
(function (root) {
  'use strict';
  const esc = v =>
    String(v ?? '').replace(
      /[&<>"']/g,
      c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
    );
  const sign = n => (n >= 0 ? '+' : '') + n;
  const creatureModel = s => root.CreatureMiniatures?.sheetChoice(s) || null;

  function spellName(s, id) {
    if (!id) return '';
    const sp = root.Rules.allSpells(s).find(x => x.id === id) || root.Catalog?.spells?.find(x => x.id === id);
    return sp?.name || 'Conjuro';
  }
  function classLine(s) {
    return root.Classes.label(s, true);
  }
  // Only the aura IDs/radii are shared; class levels and subclass choices stay on the sheet.
  const auraIds = ['aura-of-protection', 'aura-of-devotion', 'aura-of-warding', 'aura-of-courage', 'halo-of-spores'];
  function classAuras(s) {
    const auras = [];
    for (const v of root.Classes.views(s)) {
      if (v.classId === 'paladin') {
        const feet = v.level >= 18 ? 30 : 10;
        if (v.level >= 6) auras.push({ id: 'aura-of-protection', feet });
        if (v.level >= 7 && v.classSubclass === 'paladin-oath-of-devotion')
          auras.push({ id: 'aura-of-devotion', feet });
        if (v.level >= 7 && v.classSubclass === 'paladin-oath-of-the-ancients')
          auras.push({ id: 'aura-of-warding', feet });
        if (v.level >= 10) auras.push({ id: 'aura-of-courage', feet });
      }
      if (root.Spores?.is(v)) auras.push({ id: 'halo-of-spores', feet: 10 });
    }
    return auras;
  }
  function tableResources(s, st, slots) {
    const pact = st.pact;
    const slotLabel = !pact && root.Classes.casting(s).caster === 'pact' ? 'Pacto' : 'Espacios';
    return [
      ...slots.map(({ level, max, left }) => ({ name: `${slotLabel} · nivel ${level}`, max, left })),
      ...(pact
        ? [{ name: `Pacto · nivel ${pact.level}`, max: pact.max, left: Math.max(0, pact.max - (s.pactSpent ?? 0)) }]
        : []),
      ...root.Classes.resources(s).map(r => {
        const spent = root.Classes.spent(s, r);
        return { name: r.name, max: r.max, left: spent === null ? null : Math.max(0, r.max - spent) };
      }),
    ];
  }
  // Datos que la mesa necesita ver de un vistazo, calculados con las mismas reglas de la ficha.
  function summarize(data, { includeResources = false } = {}) {
    let s;
    try {
      s = root.Rules.validate(data);
    } catch {
      return { broken: true, name: data?.name || 'Ficha' };
    }
    const st = root.Rules.stats(s);
    const slots = st.slots
      .map((max, i) => ({ level: i + 1, max, left: s.slotsSpent[i] === null ? null : max - s.slotsSpent[i] }))
      .filter(x => x.max);
    const c = s.combatState || {};
    return {
      name: s.name,
      line: classLine(s),
      // Clase principal: da el color y el emblema de la tarjeta.
      cls: (v => v?.cls?.id || v?.classId || '')(root.Classes?.views(s)[0]),
      color: /^#[0-9a-f]{6}$/i.test(s.sheetColor || '') ? s.sheetColor : '',
      race: s.race || '',
      friendlyNpc: s.friendlyNpc === true,
      level: root.Rules.totalLevel(s),
      hp: s.wildShape ? s.wildShape.hp : s.hp,
      maxHP: s.wildShape ? s.wildShape.maxHp : st.maxHP,
      temp: s.temp || 0,
      ac: s.wildShape ? s.wildShape.ac : st.ac,
      initiative: st.initiative,
      speed: root.Rules.speedInfo ? root.Rules.speedInfo(s, s.wildShape ? undefined : st.speed).speed : st.speed,
      exhaustion: s.exhaustion || 0,
      passive: {
        perception: root.Rules.passive(s, 'perception'),
        insight: root.Rules.passive(s, 'insight'),
        investigation: root.Rules.passive(s, 'investigation'),
      },
      saves: Object.keys(root.Rules.attrs).map(a => [a, root.Rules.saveBonus(s, a)]),
      dc: st.dc,
      slots,
      ...(includeResources ? { resources: tableResources(s, st, slots) } : {}),
      conditions: s.conditions || [],
      concentration: spellName(s, s.concentration),
      death: s.death,
      onTurn: Boolean(c.active && c.onTurn),
      heroic: Boolean(s.heroicInspiration),
      miniature:
        root.Miniatures?.clean(s.miniature) ||
        (s.portraitMode === 'mini' && root.Miniatures?.initial ? root.Miniatures.initial(s) : null),
      ...(s.friendlyNpc || s.enemyNpc ? { creatureModel: creatureModel(s) } : {}),
      portrait:
        s.portraitMode !== 'mini' &&
        typeof s.portrait?.data === 'string' &&
        /^data:image\/(jpeg|png|webp);base64,/.test(s.portrait.data)
          ? s.portrait.data
          : '',
      caster: root.Classes.casting(s).type !== 'none',
      effects: [
        ...(s.wildShape ? ['Forma salvaje: ' + s.wildShape.name] : []),
        ...(s.timedEffects || []).map(x => x.name + (x.rounds !== null ? ' (' + x.rounds + ')' : '')),
      ],
      boardTraits: [
        ...(s.raging ? ['barbarian-rage'] : []),
        ...(s.symbiotic && s.temp > 0 ? ['symbiotic-entity'] : []),
        ...((s.timedEffects || []).some(e => e.spell === 'shillelagh') ? ['shillelagh'] : []),
        ...((s.bonusDice || []).some(b => /^Inspiración bárdica de /i.test(b.reason || ''))
          ? ['bardic-inspiration']
          : []),
      ],
      boardAuras: classAuras(s),
      bonusDice: (s.bonusDice || []).map(b => 'd' + b.die + (b.reason ? ' · ' + b.reason : '')),
      inCombat: Boolean(c.active),
      darkvision: Number(root.Campaign?.race?.(s)?.darkvision) || 0,
      gold: s.gold,
    };
  }

  function rowSummary(row) {
    if (row.data) return summarize(row.data);
    const x = row.summary;
    if (!x || x.broken) return { broken: true, name: row.name };
    const n = (v, fallback = 0) => (Number.isFinite(v) ? v : fallback);
    const text = v => (typeof v === 'string' ? v : '');
    const strings = v => (Array.isArray(v) ? v.filter(x => typeof x === 'string').slice(0, 100) : []);
    return {
      name: row.name,
      line: text(x.line),
      race: text(x.race),
      friendlyNpc: x.friendlyNpc === true,
      cls: /^[a-z]+$/.test(text(x.cls)) ? x.cls : '',
      color: /^#[0-9a-f]{6}$/i.test(text(x.color)) ? x.color : '',
      miniature: root.Miniatures?.clean(x.miniature) || null,
      ...(x.creatureModel !== undefined ? { creatureModel: creatureModel(x) } : {}),
      portrait: /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/]+={0,2}$/.test(text(x.portrait)) ? x.portrait : '',
      hp: n(x.hp, null),
      maxHP: n(x.maxHP, 1),
      temp: n(x.temp),
      ac: n(x.ac, 10),
      initiative: n(x.initiative),
      speed: n(x.speed, 30),
      darkvision: n(x.darkvision),
      dc: n(x.dc),
      exhaustion: n(x.exhaustion),
      passive: { perception: n(x.passive?.perception, 10), insight: n(x.passive?.insight, 10) },
      death: { success: n(x.death?.success), failure: n(x.death?.failure) },
      slots: Array.isArray(x.slots)
        ? x.slots
            .filter(k => k && Number.isInteger(k.level) && Number.isInteger(k.max))
            .slice(0, 9)
            .map(k => ({ level: k.level, max: k.max, left: n(k.left, null) }))
        : [],
      conditions: strings(x.conditions),
      effects: strings(x.effects),
      boardAuras: Array.isArray(x.boardAuras)
        ? x.boardAuras
            .filter(a => a && auraIds.includes(a.id))
            .slice(0, 5)
            .map(a => ({ id: a.id, feet: a.id !== 'halo-of-spores' && a.feet === 30 ? 30 : 10 }))
        : [],
      boardTraits: strings(x.boardTraits).filter(trait =>
        ['barbarian-rage', 'symbiotic-entity', 'shillelagh', 'bardic-inspiration'].includes(trait),
      ),
      bonusDice: strings(x.bonusDice),
      concentration: text(x.concentration),
      onTurn: Boolean(x.onTurn),
      heroic: Boolean(x.heroic),
      caster: Boolean(x.caster),
    };
  }

  function boardSummary(row) {
    const x = rowSummary(row);
    if (
      !x.broken &&
      !x.miniature &&
      (row.data?.friendlyNpc === true || row.data?.enemyNpc === true || x.friendlyNpc === true) &&
      root.Miniatures
    ) {
      x.miniature = root.Miniatures.initial(row.data || { race: x.race, classId: x.cls });
    }
    return x;
  }

  // Avatar de la tarjeta: el retrato de la ficha; si no tiene, la cara de su miniatura; si tampoco, la inicial.
  const faces = new Map();
  function miniFace(miniature) {
    const M = root.Miniatures;
    if (!miniature || !M?.drawPixel || !root.MiniatureMesh || typeof document === 'undefined') return '';
    const key = JSON.stringify(M.boardAppearance(miniature));
    if (!faces.has(key)) {
      if (faces.size >= 64) faces.delete(faces.keys().next().value);
      let url = '';
      try {
        const canvas = document.createElement('canvas');
        canvas.width = canvas.height = 96;
        M.drawPixel(canvas.getContext('2d'), miniature, 96, { closeUp: true });
        url = canvas.toDataURL('image/png');
      } catch {
        url = '';
      }
      faces.set(key, url);
    }
    return faces.get(key);
  }
  function avatar(x) {
    if (x.portrait) return `<img src="${x.portrait}" alt="">`;
    const face = miniFace(x.miniature);
    return face ? `<img class="mini-face" src="${face}" alt="">` : esc((x.name || '?').trim().charAt(0).toUpperCase());
  }
  function hpClass(x) {
    if (x.hp === null || x.hp === undefined) return '';
    if (x.hp === 0) return 'down';
    return x.hp <= x.maxHP / 2 ? 'hurt' : '';
  }

  // Tarjeta de un integrante. `actions` es HTML extra (botones del DM).
  function card(x, { actions = '', owner = '', mine = false, online = false, showGold = false, compactId = '' } = {}) {
    if (x.broken)
      return `<article class="card party-card"><h3>${esc(x.name)}</h3><p class="muted">No se pudo leer esta ficha.</p>${actions}</article>`;
    const hpKnown = x.hp !== null && x.hp !== undefined;
    const pct = hpKnown ? Math.max(0, Math.min(100, Math.round((x.hp / x.maxHP) * 100))) : 0;
    const chips = [
      x.friendlyNpc ? '<span class="chip">PNJ aliado</span>' : '',
      x.exhaustion ? `<span class="chip warn">Agotamiento ${x.exhaustion}</span>` : '',
      ...x.conditions.map(c => `<span class="chip warn">${esc(c)}</span>`),
      x.concentration ? `<span class="chip">Concentración: ${esc(x.concentration)}</span>` : '',
      x.heroic ? `<span class="chip selected">${UIIcons.html('favorite')} Inspiración</span>` : '',
      ...(x.effects || []).map(e => `<span class="chip">${esc(e)}</span>`),
      ...(x.bonusDice || []).map(b => `<span class="chip selected">+${esc(b)}</span>`),
      x.hp === 0
        ? `<span class="chip warn">Salvaciones: ${x.death.success}${UIIcons.html('check', { label: 'Éxitos' })} ${x.death.failure}${UIIcons.html('close', { label: 'Fallos' })}</span>`
        : '',
    ].join('');
    const name = `${online ? '<span class="online-dot" title="Con la aplicación abierta"></span>' : ''}${esc(x.name)}${x.onTurn ? ' <span class="chip turn">En turno</span>' : ''}`,
      meta = `${esc(x.line)}${x.race ? ' · ' + esc(x.race) : ''}${owner ? ' · ' + esc(owner) : ''}`,
      hp = `<b>${hpKnown ? x.hp : '—'}</b> / ${x.maxHP} PG${x.temp ? ` · +${x.temp} temp.` : ''}`,
      details = `
      <dl class="party-stats"><div><dt>Iniciativa</dt><dd>${sign(x.initiative)}</dd></div><div><dt>Percepción pasiva</dt><dd>${x.passive.perception}</dd></div><div><dt>Perspicacia pasiva</dt><dd>${x.passive.insight}</dd></div>${x.caster ? `<div><dt>CD de conjuros</dt><dd>${x.dc}</dd></div>` : `<div><dt>Velocidad</dt><dd>${x.speed}</dd></div>`}</dl>
      ${showGold && x.gold ? `<p class="small party-gold">Bolsa: ${esc(goldText(x.gold) === '0 po' ? 'vacía' : goldText(x.gold))}</p>` : ''}
      ${x.slots.length ? `<p class="small party-slots">Espacios: ${x.slots.map(s => `<span title="Nivel ${s.level}">${s.level}º ${s.left ?? '?'}/${s.max}</span>`).join(' · ')}</p>` : ''}
      ${chips ? `<div class="chips">${chips}</div>` : ''}${actions}`;
    if (compactId)
      return `<details class="sheet-party-row sheet-part-disclosure ${mine ? 'mine' : ''}" data-sheet-detail="party-${esc(compactId)}"><summary><span class="sheet-party-identity"><span class="party-avatar" aria-hidden="true">${avatar(x)}</span><span><strong>${name}</strong><small class="sheet-meta">${meta}</small></span></span><small>${hp} · CA ${x.ac}</small></summary>${details}</details>`;
    return `<article class="card party-card ${hpClass(x)} ${x.onTurn ? 'on-turn' : ''} ${mine ? 'mine' : ''}"${/^[a-z]+$/.test(x.cls || '') ? ` data-cls="${x.cls}"` : ''}${x.color ? ` style="--accent:${x.color}"` : ''}>
      <div class="party-card-head"><div class="party-who"><span class="party-avatar" aria-hidden="true">${avatar(x)}</span><div><h3>${name}</h3><p class="small muted">${meta}</p></div></div>
      <div class="party-ac" title="Clase de armadura"><b>${x.ac}</b><span>CA</span></div></div>
      <div class="party-hp"><div class="meter" aria-hidden="true"><span style="width:${pct}%"></span></div><p>${hp}</p></div>${details}
    </article>`;
  }

  function rollText(p) {
    const parts = (p.rolls || []).join(', ');
    return `${esc(p.label || 'Tirada')}: <b>${esc(p.total)}</b>${parts ? ` <span class="muted">(${esc(parts)}${p.bonus ? ' ' + sign(p.bonus) : ''})</span>` : ''}${p.physical ? ' <span class="muted small">· dado físico</span>' : ''}`;
  }

  const STATUS_ES = {
    ileso: 'Ileso',
    herido: 'Herido',
    malherido: 'Malherido',
    'a punto de caer': 'A punto de caer',
    derrotado: 'Derrotado',
  };
  const ICONS = {
    roll: ['dice', ''],
    'roll-request': ['help', 'k-dm'],
    'roll-response': ['return', ''],
    note: ['mail', 'k-dm'],
    damage: ['enc', 'k-damage'],
    heal: ['heal', 'k-heal'],
    temp: ['diamond', 'k-heal'],
    condition: ['warning', 'k-damage'],
    rest: ['moon', 'k-heal'],
    gold: ['coin', 'k-dm'],
    'gold-remove': ['coin', 'k-dm'],
    item: ['props', 'k-dm'],
    level: ['up', 'k-dm'],
    turn: ['play', ''],
    'combat-end': ['stop', ''],
    inspiration: ['favorite', 'k-dm'],
    reroll: ['rotate', 'k-dm'],
    'bonus-die': ['dice', 'k-dm'],
    effect: ['hourglass', 'k-dm'],
    attack: ['enc', ''],
    'creature-damage': ['burst', 'k-damage'],
    'creature-save': ['shield', 'k-dm'],
    'creature-save-result': ['shield', ''],
    'encounter-start': ['enc', 'k-damage'],
    'session-start': ['play', ''],
    'session-end': ['stop', ''],
    xp: ['cast', 'k-dm'],
    'area-save': ['sunburst', 'k-damage'],
  };
  function eventText(ev, party) {
    const [icon, cls] = ICONS[ev.kind] || ['dot', ''];
    return `<span class="feed-icon ${cls}" aria-hidden="true">${UIIcons.html(icon)}</span>` + eventBody(ev, party);
  }
  function eventBody(ev, party) {
    const memberName = id => party?.members.find(m => m.user_id === id)?.display_name || '';
    const p = ev.payload || {},
      who = p.character || memberName(ev.author_id) || 'Alguien',
      target =
        party?.characters.find(c => c.id === ev.target_character)?.name ||
        party?.enemyNpcs?.find(c => c.id === ev.target_character)?.name ||
        p.targetName ||
        '';
    switch (ev.kind) {
      case 'roll':
        return `<b>${esc(who)}</b> · ${rollText(p)}`;
      case 'roll-request':
        return `<b>DM</b> pide ${esc(p.label)}${target ? ' a ' + esc(target) : ' a todos'}${p.dc && p.showDc ? ' · CD ' + esc(p.dc) : ''}`;
      case 'roll-response':
        return `<b>${esc(who)}</b> responde · ${rollText(p)}`;
      case 'note':
        return `<b>${esc(ev.author_id === party?.campaign.dm_id ? 'DM' : who)}</b>${target ? ' → ' + esc(target) : ''}: ${esc(p.text)}`;
      case 'damage':
        return `<b>DM</b>: ${esc(target)} recibe ${esc(p.amount)} de daño${p.source ? ' (' + esc(p.source) + ')' : ''}`;
      case 'heal':
        return `<b>${esc(p.from || 'DM')}</b>: ${esc(target)} recupera ${esc(p.amount)} PG${p.source ? ' (' + esc(p.source) + ')' : ''}`;
      case 'attack':
        return `<b>${esc(p.attacker)}</b> ${p.hit ? 'impacta a' : 'falla contra'} <b>${esc(p.target)}</b>${p.label ? ' · ' + esc(p.label) : ''}`;
      case 'creature-damage':
        return `<b>${esc(p.attacker)}</b> hace ${esc(p.amount)} de daño a <b>${esc(p.target)}</b> → ${esc(STATUS_ES[p.status] || p.status)}`;
      case 'creature-save':
        return `<b>${esc(p.caster)}</b> lanza ${esc(p.spell)}: ${esc((p.targets || []).map(x => x.name).join(', '))} salvan ${esc(p.abilityName || p.ability)} contra CD ${esc(p.dc)}`;
      case 'area-save':
        return `<b>${esc(p.caster)}</b> · ${esc(p.spell)}: ${esc(target)} tira salvación de ${esc(p.abilityName || p.ability)} CD ${esc(p.dc)} (${esc(p.damage)} de daño${p.half ? ', mitad si salva' : ''})`;
      case 'session-start':
        return `<b>DM</b>: empieza la sesión ${esc(p.n)}`;
      case 'session-end':
        return `<b>DM</b>: fin de la sesión ${esc(p.n)}${p.minutes ? ' · ' + esc(p.minutes >= 60 ? Math.floor(p.minutes / 60) + ' h ' + (p.minutes % 60) + ' min' : p.minutes + ' min') : ''}${p.xp ? ' · ' + esc(p.xp) + ' PX por personaje' : ''}${p.levelUp ? ' · subida de nivel' : ''}`;
      case 'xp':
        return `<b>DM</b>: ${esc(target)} recibe ${esc(p.amount)} PX`;
      case 'encounter-start':
        return `<b>DM</b>: ${esc(p.cry || '¡Combate!')}${p.count ? ' · ' + esc(p.count) + (p.count === 1 ? ' enemigo' : ' enemigos') : ''}`;
      case 'creature-save-result':
        return `<b>${esc(p.name)}</b> ${p.success ? 'supera' : 'falla'} la salvación (${esc(p.spell)}) → ${esc(p.damage)} de daño · ${esc(STATUS_ES[p.status] || p.status)}`;
      case 'temp':
        return `<b>DM</b>: ${esc(target)} obtiene ${esc(p.amount)} PG temporales`;
      case 'condition':
        return `<b>DM</b>: ${esc(target)} ${p.on ? 'queda' : 'deja de estar'} ${esc(p.name)}`;
      case 'exhaustion':
        return `<b>DM</b>: ${esc(target)} ${p.level ? 'queda con agotamiento ' + esc(p.level) : 'deja de estar agotado'}`;
      case 'rest':
        return `<b>DM</b>: descanso ${p.type === 'long' ? 'largo' : 'corto'}${target ? ' para ' + esc(target) : ''}`;
      case 'gold':
        return `<b>DM</b>: ${esc(target)} recibe ${esc(goldText(p))}`;
      case 'gold-remove':
        return `<b>DM</b>: ${esc(target)} paga ${esc(goldText(p))}`;
      case 'item':
        return `<b>DM</b>: ${esc(target)} recibe ${esc(p.qty > 1 ? p.qty + ' × ' : '')}${esc(p.name)}`;
      case 'effect':
        if (p.end)
          return `<b>${esc(p.from || 'DM')}</b> pierde la concentración: ${esc(target)} deja de tener ${esc(p.name)}`;
        return `<b>${esc(p.from || 'DM')}</b>: ${esc(target)} queda con ${esc(p.name)}${p.rounds ? ' (' + esc(p.rounds) + ' rondas)' : ''}`;
      case 'bonus-die':
        return `<b>${esc(p.from || 'DM')}</b>: ${esc(target)} recibe un d${esc(p.die)}${p.reason ? ' (' + esc(p.reason) + ')' : ''}`;
      case 'inspiration':
        return `<b>DM</b>: ${esc(target)} ${p.on === false ? 'pierde' : 'recibe'} Inspiración`;
      case 'reroll':
        return `<b>DM</b>: ${esc(target)} puede repetir una tirada`;
      case 'level':
        return `<b>DM</b>: ${esc(target)} puede subir a nivel ${esc(p.level || '')}`;
      case 'turn': {
        const actor = party?.combatants?.find(c => c.id === p.combatantId),
          hidden =
            p.hidden ||
            actor?.hidden ||
            (p.combatantId && Array.isArray(party?.combatants) && !actor && !party.viewerIsDM);
        return `<b>Iniciativa</b> · ronda ${esc(p.round || 1)}: ${hidden ? (party?.viewerIsDM && actor ? 'turno de ' + esc(actor.name) : 'turno oculto') : 'turno de ' + esc(p.name)}`;
      }
      case 'combat-end':
        return '<b>Iniciativa</b> · fin del combate';
      default:
        return esc(ev.kind);
    }
  }
  // Cobrar monedas: paga con lo que hay y da cambio (rompe monedas grandes si hace falta).
  // Devuelve la bolsa nueva o null si no alcanza.
  const VALUE = { cp: 1, sp: 10, ep: 50, gp: 100, pp: 1000 };
  function pay(gold, cost) {
    const g = { cp: 0, sp: 0, ep: 0, gp: 0, pp: 0, ...gold };
    const total = o => Object.entries(VALUE).reduce((a, [k, v]) => a + (o[k] || 0) * v, 0);
    let due = total(cost);
    if (due > total(g)) return null;
    // Primero, las mismas monedas que se piden.
    for (const k of Object.keys(VALUE)) {
      const use = Math.min(g[k], cost[k] || 0);
      g[k] -= use;
      due -= use * VALUE[k];
    }
    // Después, otras monedas de menor a mayor sin pasarse.
    for (const k of ['cp', 'sp', 'ep', 'gp', 'pp']) {
      const use = Math.min(g[k], Math.floor(due / VALUE[k]));
      g[k] -= use;
      due -= use * VALUE[k];
    }
    // Si queda algo, se paga con la moneda más chica que alcance y se recibe cambio.
    if (due > 0) {
      const k = ['cp', 'sp', 'ep', 'gp', 'pp'].find(c => g[c] > 0 && VALUE[c] >= due);
      g[k]--;
      let change = VALUE[k] - due;
      for (const c of ['gp', 'sp', 'cp']) {
        g[c] += Math.floor(change / VALUE[c]);
        change %= VALUE[c];
      }
    }
    return g;
  }
  function goldText(p) {
    return (
      ['pp', 'gp', 'ep', 'sp', 'cp']
        .filter(k => p[k])
        .map(k => p[k] + ' ' + { pp: 'ppt', gp: 'po', ep: 'pe', sp: 'pp', cp: 'pc' }[k])
        .join(', ') || '0 po'
    );
  }

  // Orden de iniciativa publicado por el DM (el último, si el combate sigue).
  function initiative(feed) {
    const last = feed.find(e => e.kind === 'initiative' || e.kind === 'combat-end');
    return last?.kind === 'initiative' && last.payload?.entries?.length ? last.payload : null;
  }
  function initiativeStrip(order, mineId = '') {
    if (!order) return '';
    return `<div class="initiative-strip"><b>Ronda ${esc(order.round || 1)}</b>${order.entries
      .map(
        (e, i) =>
          `<span class="chip ${i === order.turn ? 'current' : ''}">${e.init ?? '—'} · ${esc(e.name)}${e.characterId && e.characterId === mineId ? ' (vos)' : ''}</span>`,
      )
      .join('')}</div>`;
  }
  root.PartyView = {
    miniFace,
    pay,
    initiative,
    initiativeStrip,
    esc,
    summarize,
    classAuras,
    rowSummary,
    boardSummary,
    card,
    rollText,
    eventText,
    goldText,
  };
})(typeof window !== 'undefined' ? window : globalThis);
