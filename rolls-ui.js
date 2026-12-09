/* Tiradas de la ficha: d20 con ventaja por condiciones, Inspiración del DM, dados físicos y conjuros. */
const RollUI = (() => {
  'use strict';
  const htmlEsc = value =>
    String(value ?? '').replace(
      /[&<>"']/g,
      c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
    );
  const inputField = (label, name, value = '', type = 'text', extra = '') =>
    '<label class="field">' +
    label +
    '<input name="' +
    name +
    '" type="' +
    type +
    '" value="' +
    htmlEsc(value) +
    '" ' +
    extra +
    '></label>';
  const ABILITY_ES = {
    Fuerza: 'str',
    Destreza: 'dex',
    Constitución: 'con',
    Inteligencia: 'int',
    Sabiduría: 'wis',
    Carisma: 'cha',
  };

  // Efecto de las condiciones (reglas 2014) sobre una tirada. kind: 'attack' | 'check' | 'save'.
  function conditionMods(s, kind, ability = '') {
    const has = c => s.conditions.includes(c),
      adv = [],
      dis = [];
    let autoFail = '';
    // Agotamiento: 1 → desventaja en pruebas; 3 → también en ataques y salvaciones.
    const ex = s.exhaustion || 0;
    if (ex >= 1 && kind === 'check') dis.push('Agotamiento ' + ex);
    if (ex >= 3 && (kind === 'attack' || kind === 'save')) dis.push('Agotamiento ' + ex);
    // Regla variante de carga: muy cargado → desventaja en pruebas, ataques y salvaciones de FUE, DES y CON.
    if (!s.creature && ['str', 'dex', 'con'].includes(ability) && Rules.carrying(s).level === 'heavy')
      dis.push('Muy cargado');
    if (kind === 'attack') {
      for (const c of ['Envenenado', 'Asustado', 'Derribado', 'Cegado', 'Restringido']) if (has(c)) dis.push(c);
      if (has('Invisible')) adv.push('Invisible');
    }
    if (kind === 'check') for (const c of ['Envenenado', 'Asustado']) if (has(c)) dis.push(c);
    if (kind === 'save') {
      if (ability === 'dex' && has('Restringido')) dis.push('Restringido');
      const out = ['Paralizado', 'Aturdido', 'Inconsciente', 'Petrificado'].find(has);
      if (out && ['str', 'dex'].includes(ability)) autoFail = out;
    }
    adv.push(...(globalThis.Effects?.saveAdvantages?.(s, kind, ability) || []));
    return combine(adv, dis, autoFail);
  }
  function combine(adv, dis, autoFail = '', extra = []) {
    const mode = adv.length && !dis.length ? 'adv' : dis.length && !adv.length ? 'dis' : '';
    const notes = [
      ...adv.map(c => c + ': ventaja'),
      ...dis.map(c => c + ': desventaja'),
      adv.length && dis.length ? 'Ventaja y desventaja se anulan' : '',
      autoFail ? autoFail + ': falla automáticamente las salvaciones de FUE y DES' : '',
      ...extra,
    ].filter(Boolean);
    return { mode, notes, autoFail, adv, dis };
  }
  // Lo que se ve en el tablero: flanqueo (ventaja cuerpo a cuerpo, regla de la Guía del DM) y un enemigo
  // al lado al atacar a distancia (desventaja). reach: alcance cuerpo a cuerpo; ranged: ataque a distancia.
  function boardMods(mods, { ranged = false, reach = 5 } = {}) {
    const b = typeof TableUI !== 'undefined' && TableUI.boardContext?.();
    if (!b?.target) return mods;
    const adv = [...(mods.adv || [])],
      dis = [...(mods.dis || [])],
      extra = [];
    if (!ranged && b.flank) adv.push('Flanqueo con ' + b.flankWith);
    if (ranged && b.foeAdjacent) dis.push('Enemigo a 5 pies (ataque a distancia)');
    if (!ranged && b.distance > reach)
      extra.push(`${b.name} está a ${b.distance} pies: fuera de tu alcance de ${reach}`);
    if (adv.length === (mods.adv || []).length && dis.length === (mods.dis || []).length && !extra.length) return mods;
    return combine(adv, dis, mods.autoFail, extra);
  }

  // ---------- Dados de bonificación que da el DM (d4, d6…) ----------
  const KIND_LABEL = {
    any: 'cualquier tirada',
    check: 'pruebas de característica',
    attack: 'ataques',
    save: 'salvaciones',
  };
  function bonusScope(b) {
    if (b.kind === 'check' && b.skills?.length)
      return b.skills.map(id => R.skills.find(x => x[0] === id)?.[1] || id).join(', ');
    return KIND_LABEL[b.kind] || KIND_LABEL.any;
  }
  // Dados que sirven para esta tirada. kind: 'check' | 'save' | 'attack' | 'death'; skill: id de habilidad si aplica.
  function bonusOptions(kind, skill = '', subject = state) {
    if (kind === 'death') return [];
    return (subject.bonusDice || []).filter(
      b =>
        b.kind === 'any' ||
        (b.kind === kind && (kind !== 'check' || !b.skills?.length || (skill && b.skills.includes(skill)))),
    );
  }
  function bonusFields(kind, skill, subject = state) {
    const list = bonusOptions(kind, skill, subject);
    const bondActive =
      ['attack', 'check', 'save', 'death'].includes(kind) && globalThis.Effects?.emboldeningBondActive?.(subject);
    const bondFree = bondActive && globalThis.Effects?.emboldeningBondAvailable?.(subject);
    const bondHtml = bondActive
      ? `<div class="bonus-die"><label class="ui-chip dialog-chip-check"><input type="checkbox" name="bondDie" value="1" ${bondFree ? '' : 'disabled'}>Sumar 1d4 · Vínculo alentador${bondFree ? ' · una vez por turno' : ' · ya usado este turno'}</label>${bondFree ? '<label class="physical-die"><span class="visually-hidden">Mi d4 de Vínculo</span><input type="number" name="bondOwn" min="1" max="4" inputmode="numeric" placeholder="d4" title="Si lo tiraste en la mesa"></label>' : ''}</div>`
      : '';
    return list.length || bondHtml
      ? `<fieldset class="bonus-dice"><legend>${list.length ? 'Dados del DM' : 'Vínculo alentador'}</legend>${bondHtml}${list
          .map(
            b =>
              `<div class="bonus-die"><label class="ui-chip dialog-chip-check"><input type="checkbox" name="bonusDie" value="${htmlEsc(b.id)}">Sumar d${b.die}${b.reason ? ' · ' + htmlEsc(b.reason) : ''}</label><label class="physical-die"><span class="visually-hidden">Mi d${b.die}</span><input type="number" name="bonusOwn-${htmlEsc(b.id)}" min="1" max="${b.die}" inputmode="numeric" placeholder="d${b.die}" title="Si lo tiraste en la mesa"></label></div>`,
          )
          .join('')}
          ${UIDialog.note('Se gasta al usarlo. Si tiraste el dado en la mesa, anotalo al lado.')}</fieldset>`
      : '';
  }
  // Suma los dados del DM marcados. Devuelve { total, text, ids }.
  function readBonus(fd, subject = state, random = sides => roll(sides)[0]) {
    const ids = fd.getAll('bonusDie'),
      parts = [];
    if (fd.has('bondDie') && globalThis.Effects?.emboldeningBondAvailable?.(subject)) {
      const own = fd.get('bondOwn');
      let v;
      if (own !== null && own !== '') {
        v = Number(own);
        if (!Number.isInteger(v) || v < 1 || v > 4) throw Error('Tu d4 de Vínculo alentador va de 1 a 4.');
      } else v = random(4);
      parts.push({ die: 4, value: v, bond: true });
      ids.push('__emboldening-bond__');
    }
    for (const id of ids) {
      if (id === '__emboldening-bond__') continue;
      const b = (subject.bonusDice || []).find(x => x.id === id);
      if (!b) continue;
      const own = fd.get('bonusOwn-' + id);
      let v;
      if (own !== null && own !== '') {
        v = Number(own);
        if (!Number.isInteger(v) || v < 1 || v > b.die) throw Error(`Tu d${b.die} va de 1 a ${b.die}.`);
      } else v = random(b.die);
      parts.push({ die: b.die, value: v });
    }
    return {
      total: parts.reduce((a, p) => a + p.value, 0),
      text: parts.map(p => (p.bond ? ` + d4 (${p.value}) [Vínculo]` : ` + d${p.die} (${p.value})`)).join(''),
      ids,
    };
  }
  const spendBonus = (s, ids) => {
    if (!ids?.length) return;
    if (ids.includes('__emboldening-bond__')) globalThis.Effects?.markEmboldeningBondUsed?.(s);
    const dieIds = ids.filter(id => id !== '__emboldening-bond__');
    if (dieIds.length) s.bonusDice = (s.bonusDice || []).filter(b => !dieIds.includes(b.id));
  };

  // Bloque reutilizable: ventaja, Inspiración del DM, dados del DM y dado físico.
  function d20Fields(mods, extra = '', ctx = {}) {
    const actor = ctx.actor || state;
    return (
      UIDialog.section(`<h3>Modo de tirada</h3>
      ${UIDialog.segment(
        'adv',
        'Modo de tirada',
        [
          ['', 'Normal'],
          ['adv', 'Ventaja'],
          ['dis', 'Desventaja'],
        ],
        mods.mode,
      )}
      ${mods.notes.length ? `<div class="dialog-spread">${UIDialog.note(htmlEsc(mods.notes.join(' · ')))}${UIDialog.help('Ventaja y desventaja', 'Con ventaja conservás el mayor de dos d20. Con desventaja conservás el menor. Si aplican ambas, tirás un solo d20.')}</div>` : ''}
      ${actor.heroicInspiration ? '<label class="check"><input type="checkbox" name="heroic">Usar mi Inspiración del DM (ventaja; se gasta)</label>' : ''}`) +
      UIDialog.section(`${ctx.kind ? bonusFields(ctx.kind, ctx.skill, ctx.subject || state) : ''}${extra}
        ${
          ctx.physical === false
            ? ''
            : `<details class="physical-dice"><summary>Uso mis propios dados</summary>${UIDialog.note('Anotá el d20 que quedó (con ventaja o desventaja, el que conservás). La ficha suma tus bonos.')}
        ${inputField('Mi d20', 'myD20', '', 'number', 'min="1" max="20" inputmode="numeric"')}</details>`
        }`)
    );
  }
  // Resuelve el d20 según el formulario. Devuelve { rolls, kept, physical, heroic }.
  function readD20(fd, creature = false, environment = null) {
    const die = value => {
      if (!creature)
        return environment ? environment.d20(value) : value === undefined ? characterD20() : characterD20(value);
      if (value !== undefined) return value;
      let n;
      do n = crypto.getRandomValues(new Uint32Array(1))[0];
      while (n >= 4294967280);
      return (n % 20) + 1;
    };
    const own = fd.get('myD20');
    const heroic = fd.has('heroic');
    if (own !== null && own !== '') {
      const n = Number(own);
      if (!Number.isInteger(n) || n < 1 || n > 20) throw Error('Tu d20 va de 1 a 20.');
      const kept = die(n);
      return { rolls: [kept], dice: RollDice.faces(20, [n]), kept, physical: true, heroic };
    }
    const mode = RollDice.combineAdvantage(fd.get('adv') || '', heroic);
    const a = die(),
      b = mode ? die() : null,
      raw = b === null ? [a] : [a, b],
      keptInfo = RollDice.keepD20(raw, mode);
    return {
      rolls: keptInfo.rolls,
      dice: keptInfo.dice,
      kept: keptInfo.kept,
      physical: false,
      heroic,
    };
  }
  const diceText = r =>
    (r.rolls.length > 1 ? `d20 ${r.rolls.join(' / ')} → ${r.kept}` : `d20 ${r.kept}`) +
    (r.physical ? ' (dado físico)' : '') +
    (r.heroic ? ' (Inspiración)' : '');

  // Una resolución para la ficha, el tablero y los pedidos del DM.
  function checkOptions(s, { type, id, ...extra }) {
    const skill = type === 'skill' ? Rules.skills.find(x => x[0] === id) : null;
    const ability = skill ? skill[2] : type === 'initiative' ? '' : id;
    const label = skill
      ? skill[1]
      : type === 'save'
        ? 'Salvación de ' + Rules.attrs[id]
        : type === 'initiative'
          ? 'Iniciativa'
          : 'Prueba de ' + Rules.attrs[id];
    const parts =
      type === 'skill' || type === 'ability'
        ? Rules.checkParts(s, ability, skill ? id : undefined)
        : type === 'initiative' && !s.wildShape
          ? Rules.initiativeParts(s)
          : null;
    const bonus = skill
      ? Rules.skillBonus(s, id)
      : type === 'save'
        ? Rules.saveBonus(s, id)
        : type === 'initiative'
          ? Rules.stats(s).initiative
          : parts.reduce((n, x) => n + x.value, 0);
    return {
      title: label,
      label,
      bonus,
      kind: type === 'save' ? 'save' : 'check',
      ability,
      skill: skill ? id : '',
      parts,
      min: skill && s.level >= 3 && s.subclass === 'eloquence' && ['persuasion', 'deception'].includes(id) ? 10 : 0,
      ...extra,
    };
  }
  function check(s, options) {
    if (options.type === 'initiative') {
      if (state.level >= 20 && state.inspirationSpent === R.stats(state).inspirationMax)
        commit('Inspiración superior: recuperada una Inspiración al tirar iniciativa', s => s.inspirationSpent--);
      // Rasgos de subclase que actúan al tirar iniciativa (Implacable, Maestro de la emboscada…).
      if (typeof SubclassFX !== 'undefined') {
        let notes = [];
        const probe = clone(state);
        if (SubclassFX.onInitiative(probe).length)
          commit('Iniciativa: rasgos de subclase', s => {
            notes = SubclassFX.onInitiative(s);
          });
        if (notes.length) setTimeout(() => toast(notes.join(' ')), 1200);
      }
      s = state;
    }
    return d20(checkOptions(s, options));
  }
  function checkPicker(options, action = 'board-check-roll', data = '') {
    const groups = [
      ['Habilidades', options.filter(x => x.type === 'skill')],
      ['Pruebas de característica', options.filter(x => x.type === 'ability')],
      ['Salvaciones', options.filter(x => x.type === 'save')],
      ['Iniciativa', options.filter(x => x.type === 'initiative')],
    ];
    modal(
      'Tirar prueba',
      groups
        .filter(([, rows]) => rows.length)
        .map(
          ([title, rows]) =>
            '<h3 class="small eyebrow">' +
            title +
            '</h3><div class="check-picker">' +
            rows
              .map(x =>
                button(
                  esc(x.label) + ' <b>' + sign(x.bonus) + '</b>',
                  action,
                  'secondary',
                  'data-type="' + x.type + '" data-id="' + x.id + '" ' + data,
                ),
              )
              .join('') +
            '</div>',
        )
        .join(''),
      null,
    );
  }
  function checkChoices(s) {
    return [
      ...Rules.skills.map(([id]) => ({ type: 'skill', id })),
      ...['ability', 'save'].flatMap(type => Object.keys(Rules.attrs).map(id => ({ type, id }))),
      { type: 'initiative', id: '' },
    ].map(x => ({ ...x, ...checkOptions(s, x) }));
  }

  // Diálogo de d20: pruebas, salvaciones, iniciativa, pedidos del DM.
  function d20({
    title,
    label,
    bonus,
    kind = 'check',
    ability = '',
    skill = '',
    share = true,
    min = 0,
    advantage = '',
    parts = null,
    onDone,
    actor = null,
    editableBonus = false,
    fields = '',
    environment = null,
    context = '',
  }) {
    const subject = environment?.state || actor || state;
    const creature = !!actor,
      mods = conditionMods(subject, kind, ability);
    const render = environment?.modal || modal,
      write = (...args) => (environment?.commit || commit)(...args);
    const fmt = n => (n >= 0 ? '+' : '') + n;
    // Desglose del bono (característica, competencia, Polivalente…) si coincide con el total.
    let shown =
      parts && parts.reduce((t, x) => t + x.value, 0) === bonus && parts.length > 1
        ? Rules.partsText(parts)
        : fmt(bonus);
    // Ventaja propia de la tirada (por ejemplo, Lanzador de guerra en concentración).
    if (advantage) {
      mods.mode = mods.mode === 'dis' ? '' : 'adv';
      mods.notes.push('Ventaja por ' + advantage);
    }
    const form = render(
      title,
      UIDialog.section(
        `<div class="dialog-spread"><div><h3>${htmlEsc(label)}</h3>${shown !== fmt(bonus) ? UIDialog.note(htmlEsc(shown)) : ''}${context}</div><strong class="dialog-score" data-d20-bonus>${fmt(bonus)}</strong></div>`,
      ) +
        d20Fields(
          mods,
          fields +
            (editableBonus
              ? inputField('Modificador', 'checkMod', bonus, 'number', 'min="-100" max="100" required')
              : ''),
          { kind: creature ? '' : kind, skill, actor: subject, subject },
        ) +
        UIDialog.section(`${min ? `<div class="dialog-spread">${UIDialog.note('Lengua de plata: un d20 menor que ' + min + ' cuenta como ' + min)}${UIDialog.help('Lengua de plata', 'El mínimo se aplica al d20 que conservás, antes de sumar tus bonos.')}</div>` : ''}
        ${mods.autoFail ? UIDialog.note('Podés registrar la falla sin tirar.') : ''}
        ${UIDialog.note('Resultado')}<p class="dialog-result" data-d20-result aria-live="polite"></p>`),
      fd => {
        const r = readD20(fd, creature, environment),
          extra = creature ? { total: 0, text: '', ids: [] } : readBonus(fd, subject, environment?.die);
        r.natural = r.kept;
        if (editableBonus) {
          bonus = Number(fd.get('checkMod'));
          if (!Number.isInteger(bonus) || Math.abs(bonus) > 100) throw Error('Revisá el modificador.');
          shown = fmt(bonus);
        }
        if (min && r.kept < min) r.kept = min;
        const total = r.kept + bonus + extra.total;
        if (!creature)
          write(`${label}: ${diceText(r)} ${shown}${extra.text} = ${total}`, s => {
            if (r.heroic) s.heroicInspiration = false;
            spendBonus(s, extra.ids);
          });
        if (share)
          TableUI.shareRoll({
            label: label + extra.text,
            rolls: r.rolls,
            dice: r.dice,
            natural: r.natural,
            bonus: bonus + extra.total,
            total,
            physical: r.physical,
            inspiration: r.heroic,
          });
        setTimeout(() =>
          (environment?.show || (r => RollFX.show(r)))({
            label,
            total,
            face: r.kept,
            detail: `${diceText(r)} ${shown}${extra.text}`,
            crit: r.kept === 20,
            fumble: r.kept === 1,
          }),
        );
        return onDone?.({ ...r, total, bonus: bonus + extra.total, public: fd.has('public') });
      },
      'Tirar',
    );
    if (!form?.elements) return;
    const update = () => {
      const fd = new FormData(form);
      const score = editableBonus ? Number(fd.get('checkMod')) : bonus;
      let mode = fd.get('adv');
      if (fd.has('heroic')) mode = mode === 'dis' ? '' : 'adv';
      const own = fd.get('myD20');
      const dice = [
        ...(fd.has('bondDie') ? [fd.get('bondOwn') || 'd4'] : []),
        ...fd.getAll('bonusDie').map(id => {
          const die = subject.bonusDice?.find(d => d.id === id)?.die;
          return fd.get('bonusOwn-' + id) || 'd' + die;
        }),
      ];
      form.querySelector('[data-d20-bonus]').textContent = fmt(score);
      form.querySelector('[data-d20-result]').textContent =
        `${own ? (min && Number(own) < min ? own + ' → ' + min : own) : mode === 'adv' ? 'Mayor de 2d20' : mode === 'dis' ? 'Menor de 2d20' : '1d20'} ${fmt(score)}${dice.length ? ' + ' + dice.join(' + ') : ''}`;
    };
    form.addEventListener('input', update);
    form.addEventListener('change', update);
    update();
  }

  function concentration() {
    const c = Combat.data(state),
      dc = c.checks[0];
    if (!state.concentration || !dc) throw Error('No hay una salvación de concentración pendiente.');
    d20({
      title: 'Salvación de concentración · CD ' + dc,
      label: 'Concentración (CD ' + dc + ')',
      context: UIDialog.note(
        htmlEsc(R.allSpells(state).find(sp => sp.id === state.concentration)?.name || 'Conjuro') +
          ' · Salvación de Constitución',
      ),
      bonus: R.saveBonus(state, 'con'),
      kind: 'save',
      ability: 'con',
      advantage: globalThis.FeatFX?.concentrationAdvantage(state) ? 'Lanzador de guerra' : '',
      onDone: r =>
        setTimeout(() => {
          if (r.total >= dc) {
            commit('Salvación de concentración superada', s => Combat.data(s).checks.shift());
            toast('Mantenés la concentración (' + r.total + ').');
          } else {
            commit('Concentración perdida', s => {
              Combat.endConcentration(s);
            });
            toast('Perdiste la concentración (' + r.total + ').');
          }
        }),
    });
  }

  function deathSave() {
    if (state.hp !== 0 || Combat.dead(state) || Combat.stable(state))
      throw Error('No corresponde una salvación de muerte.');
    d20({
      title: 'Salvación de muerte',
      label: 'Salvación de muerte',
      bonus: 0,
      kind: 'death',
      onDone: r =>
        setTimeout(() => {
          let msg;
          commit('Salvación de muerte: ' + r.kept, s => {
            msg = Combat.deathSave(s, r.kept, r.total);
          });
          toast(msg);
        }),
    });
  }

  // ---------- Conjuros: ataque, salvación y daño o curación ----------
  // sp.srd: pistas sacadas del texto SRD en inglés al generar el catálogo (dados, mejora por espacio, dardos…).
  const halfOnSave = sp =>
    sp.onSave === 'half' || (sp.onSave !== 'none' && (/mitad|half/i.test(sp.text || '') || !!sp.srd?.half));
  // Con números del catálogo (campo «dice»): dados exactos para tu nivel y el espacio elegido.
  function saveNameFor(sp) {
    if (Array.isArray(sp.saveAbility)) return sp.saveAbility[0] || '';
    const m = /salvación de (Fuerza|Destreza|Constitución|Inteligencia|Sabiduría|Carisma)\b/i.exec(sp.text || '');
    return m ? Object.keys(ABILITY_ES).find(name => name.toLowerCase() === m[1].toLowerCase()) || '' : '';
  }
  function catalogInfo(sp, slot) {
    const r = R.spellDice(sp, { level: R.spellLevel(state), slot });
    if (!r || (!r.rows.length && !r.heal)) return null;
    const D = sp.dice,
      notes = [];
    const rows = r.heal ? [] : D.sum && !D.blade ? r.rows : r.rows.slice(0, 1);
    let dice = '',
      addMod = false,
      types = '';
    if (r.heal) {
      // Curar da 70 PG fijos: sin dados que tirar.
      dice = r.heal.dice.replace(/ /g, '');
      addMod = r.heal.mod;
      if (!r.heal.n) notes.push(`Recupera ${r.heal.dice} PG, sin tirada.`);
    } else if (D.blade) {
      // Las hojas: el daño extra se suma al ataque con arma (Ataques); aquí, el daño secundario.
      dice = r.rows[0].dice.replace(/ /g, '');
      addMod = sp.id === 'green-flame-blade';
      types = r.rows[0].type;
      notes.push(R.spellNumbers(sp, { level: R.spellLevel(state), slot })[0]);
    } else {
      dice = rows.map(x => x.dice.replace(/ /g, '')).join('+');
      if (sp.homebrew || sp.blockAction) {
        const flat = rows.reduce((sum, row) => sum + row.flat, 0);
        dice = rows.map(row => row.n + 'd' + row.sides).join('+') + (flat ? (flat > 0 ? '+' : '') + flat : '');
      }
      addMod = rows.some(x => x.mod);
      types = [...new Set(rows.map(x => x.type).filter(Boolean))].join(' y ');
      if (r.rows.length > 1 && !D.sum) notes.push(R.spellNumbers(sp, { level: R.spellLevel(state), slot })[0]);
    }
    if (r.count) {
      const each = dice,
        shown = r.rows[0].dice;
      if (D.multi.unit === 'dardo') {
        // Todos al mismo objetivo: se suman; si los repartís, ajustá.
        const p = /^(\d+)d(\d+)(?:\+(\d+))?$/.exec(each);
        if (p) dice = `${p[1] * r.count}d${p[2]}${p[3] ? '+' + p[3] * r.count : ''}`;
        notes.push(`${r.count} dardos de ${shown} (asignables en el tablero).`);
      } else notes.push(`${r.count} ${D.multi.unit}s: cada uno es un ataque aparte de ${shown}.`);
    }
    if (sp.level === 0 && D.tiers && !D.blade) notes.push(`Truco escalado por nivel ${R.spellLevel(state)}.`);
    if (r.steps) notes.push(`Espacio de nivel ${slot}: dados ya sumados.`);
    return {
      attack: (sp.attackKind || []).length > 0,
      save: ABILITY_ES[saveNameFor(sp)] || '',
      saveName: saveNameFor(sp),
      dice,
      heal: !!r.heal,
      fixed: r.heal?.n === 0,
      addMod,
      types: types || (sp.damageTypes || []).join(', '),
      diceTypes: rows.flatMap(row => RollDice.groups(row.dice).map(() => row.type)),
      ...((sp.homebrew || sp.blockAction) && rows.length > 1 ? { damageRows: rows } : {}),
      notes,
    };
  }
  function spellInfo(sp, slot) {
    const away = globalThis.BoardSpells?.awayRule(sp.id, slot);
    if (away)
      return {
        dice: '',
        notes: [],
        attack: false,
        save: away.save || '',
        saveName: away.save === 'cha' ? 'Carisma' : away.save === 'wis' ? 'Sabiduría' : '',
        types: '',
        heal: false,
      };
    if (['dimension', 'dimension-door'].includes(sp.id))
      return { dice: '', notes: [], attack: false, save: '', types: '', heal: false };
    if (sp.id === 'hunters-mark' || sp.id === 'hex')
      return {
        dice: '',
        notes: [
          sp.id === 'hunters-mark'
            ? 'Marca del cazador: tus ataques con arma contra el objetivo suman 1d6 del tipo del arma.'
            : 'Maleficio: tus impactos de ataque contra el objetivo suman 1d6 de daño necrótico.',
        ],
        attack: false,
        save: '',
        saveName: '',
        types: '',
        heal: false,
      };
    if (sp.id === 'sanctuary')
      return {
        dice: '',
        notes: [
          'Quien ataque o dirija un conjuro dañino contra el protegido salva Sabiduría contra tu CD o cambia de objetivo.',
        ],
        attack: false,
        save: '',
        saveName: '',
        types: '',
        heal: false,
      };
    const noDamageSave = {
      bane: ['cha', 'Carisma'],
      hold: ['wis', 'Sabiduría'],
      entangle: ['str', 'Fuerza'],
      'grasping-vine': ['dex', 'Destreza'],
      'vortex-warp': ['con', 'Constitución'],
      scatter: ['wis', 'Sabiduría'],
    }[sp.id];
    if (noDamageSave) {
      const [save, saveName] = noDamageSave;
      return { dice: '', notes: [], attack: false, save, saveName, types: '', heal: false };
    }
    if (sp.id === 'heat-metal') {
      const info = catalogInfo(sp, slot || sp.level);
      return {
        ...info,
        save: '',
        saveName: '',
        notes: [
          ...info.notes,
          'El daño no admite salvación. Quien sostenga o vista el objeto y reciba daño salva Constitución contra tu CD para soltarlo, si puede; si no lo suelta, tiene desventaja en ataques y pruebas hasta el inicio de tu próximo turno.',
        ],
      };
    }
    if (sp.dice) {
      const info = catalogInfo(sp, slot);
      if (info) return info;
    }
    const all = [sp.brief, sp.text].filter(Boolean).join('\n'),
      hint = sp.srd || {};
    // «1d4 + 1»: el bono fijo acompaña a los dados (no confundir con «+ 4d8» ni «+ tu modificador»).
    const DICE = /(\d+)d(\d+)(?:\s*\+\s*(\d+)(?![\dd]))?/;
    const m = DICE.exec(sp.brief || '') || DICE.exec(sp.text || '') || DICE.exec(hint.dice || '');
    const impact = R.spellImpact(sp);
    const heal = impact.healing && !impact.types.length;
    let count = m ? Number(m[1]) : 0,
      notes = [];
    const sides = m ? Number(m[2]) : 0;
    let flat = m ? Number(m[3] || 0) : 0;
    const total = R.spellLevel(state);
    if (sp.level === 0 && m) {
      const tier = 1 + (total >= 5) + (total >= 11) + (total >= 17);
      if (/rayo|beam/i.test(all) || hint.beam)
        notes.push(`Nivel ${total}: ${tier} rayo(s), cada uno con su propio ataque.`);
      else if (tier > 1) {
        count *= tier;
        notes.push(`Truco escalado por nivel de personaje ${total}.`);
      }
    }
    // Proyectil mágico: tres dardos y uno más por cada nivel de espacio superior.
    if (m && hint.darts) {
      const darts = 3 + Math.max(0, slot - sp.level);
      count *= darts;
      flat *= darts;
      notes.push(`${darts} dardos de 1d${sides}${m[3] ? ' + ' + m[3] : ''} (asignables en el tablero).`);
    }
    const up = hint.up;
    if (up && slot > sp.level && up[1] === sides) {
      count += up[0] * (slot - sp.level);
      notes.push(`Espacio de nivel ${slot}: +${up[0] * (slot - sp.level)}d${sides}.`);
    }
    return {
      attack: (sp.attackKind || []).length > 0,
      save: ABILITY_ES[saveNameFor(sp)] || '',
      saveName: saveNameFor(sp),
      // Solo cuentan como daño los dados de conjuros con tipo de daño (o curación): el 1d4 de Bendecir es un bono.
      dice:
        m && (heal || (sp.id !== 'reality-break' && impact.types.length))
          ? count + 'd' + sides + (flat ? '+' + flat : '')
          : '',
      heal,
      addMod: /modificador de lanzamiento|spellcasting ability modifier/i.test(all) || !!hint.mod,
      types: impact.types.join(', '),
      notes,
    };
  }
  const SELF_ROLLABLE_BUFFS = new Set([
    'aid',
    'heroism',
    'sanctuary',
    'warding-bond',
    'beacon-of-hope',
    'aura-of-purity',
    'greater-restoration',
  ]);
  const isBuff = sp => {
    if (
      [
        'hunters-mark',
        'hex',
        'sanctuary',
        'warding-bond',
        'aid',
        'heroism',
        'beacon-of-hope',
        'aura-of-purity',
        'rarys-telepathic-bond',
      ].includes(sp.id)
    )
      return true;
    if (sp.homebrew && !sp.dice && !sp.attackKind?.length && !sp.saveAbility?.length) return true;
    const rounds = Effects.roundsFrom(sp.duration);
    return (
      (rounds === null || rounds > 1) &&
      /criatura|aliad|creature|ally|willing|dispuest/i.test(sp.text || sp.brief || '')
    );
  };
  const rollable = sp => {
    if (sp.id === 'thunderous-smite') return false; // Su daño se tira con el arma que impacta.
    if (SELF_ROLLABLE_BUFFS.has(sp.id)) return true;
    if (sp.id === 'hunters-mark' || sp.id === 'hex') return Boolean(TableUI.link());
    const i = spellInfo(sp, sp.level);
    return Boolean(i.attack || i.save || i.dice || (TableUI.link() && isBuff(sp)));
  };
  // Objetivos del conjuro: criaturas del encuentro, aliados y vos.
  // Cuántas criaturas puede afectar el conjuro: las de un área (radio, cono…) todas; «una criatura» o
  // «el objetivo», una; «hasta tres criaturas», tres. Con espacio mayor, una más por nivel si el texto lo dice.
  const NUM = { una: 1, un: 1, dos: 2, tres: 3, cuatro: 4, cinco: 5, seis: 6, siete: 7, ocho: 8, diez: 10, doce: 12 };
  // Conjuros que suman un objetivo por cada nivel de espacio superior (el resumen no siempre lo dice).
  const UPCAST_TARGETS = new Set([
    'bane',
    'bless',
    'command',
    'charm-person',
    'charm-monster',
    'hold',
    'hold-monster',
    'heroism',
    'invisibility',
    'fly',
    'banishment',
  ]);
  function targetLimit(sp, slot = sp.level) {
    if (sp.blockAction) return sp.area ? Infinity : 1;
    const data = sp.homebrew?.data;
    if (sp.homebrew && (!data || data.target || data.rangeFeet != null || sp.area)) {
      if (sp.target === 'single' || sp.target === 'self') return 1;
      if (sp.target === 'multi') return (sp.targets ?? 2) + Math.max(0, slot - sp.level) * (sp.targetsPerSlot ?? 0);
    }
    if (['scatter', 'steel-wind-strike'].includes(sp.id)) return 5;
    if (sp.id === 'rarys-telepathic-bond') return 8;
    if (
      ['vortex-warp', 'hunters-mark', 'hex', 'sanctuary', 'warding-bond', 'otilukes-resilient-sphere'].includes(sp.id)
    )
      return 1;
    if (R.spellImpact(sp).area) return Infinity;
    const t = [sp.range, sp.brief, sp.text]
      .filter(Boolean)
      .join(' ')
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '');
    if (
      /\b(radio|cono|cubo|esfera|cilindro|linea|emanacion|cada criatura|todas las criaturas|criaturas en el area)\b/.test(
        t,
      )
    )
      return Infinity;
    const m =
      /hasta (\d+|dos|tres|cuatro|cinco|seis|siete|ocho|diez|doce) (criaturas|objetivos|aliados|humanoides)/.exec(t);
    let n;
    if (m) n = Number(m[1]) || NUM[m[1]];
    else if (
      /\b(una criatura|un objetivo|el objetivo|la criatura|un humanoide|una bestia|un enemigo|otra criatura)\b/.test(t)
    )
      n = 1;
    else return Infinity;
    if (
      slot > sp.level &&
      (UPCAST_TARGETS.has(sp.id) || /(adicional|mas objetivos|una criatura mas|un objetivo mas)/.test(t))
    )
      n += slot - sp.level;
    return n;
  }
  function checkTargets(fd) {
    const { sp, slot } = spellSession,
      max = targetLimit(sp, slot),
      n = chosen(fd).length;
    if (n > max)
      throw Error(
        `${sp.name} afecta a ${max === 1 ? 'un solo objetivo' : 'hasta ' + max + ' objetivos'}: elegiste ${n}.`,
      );
  }
  function targetFields(info, sp) {
    if (sp.homebrew && sp.target === 'self' && !info.attack)
      return '<input type="hidden" name="who" value="self"><p>Objetivo: vos.</p>';
    const t = TableUI.targets(),
      hits = spellSession?.placement?.hits,
      matches = value =>
        hits?.some(h =>
          value === 'self'
            ? Boolean(t.selfId && h.character === t.selfId)
            : value.startsWith('mon:')
              ? h.combatant === value.slice(4)
              : h.character === value.slice(3),
        ),
      firstRay = spellSession?.placement?.rays?.[0],
      first = firstRay
        ? firstRay.combatant || firstRay.character || ''
        : hits
          ? t.monsters.find(m => matches((m.player ? 'pc:' : 'mon:') + m.id))?.id || ''
          : TableUI.preferredTarget(t.monsters),
      who = (value, label, checked = false) =>
        `<label class="check"><input type="checkbox" name="who" value="${esc(value)}" ${(hits ? matches(value) : checked) ? 'checked' : ''}>${esc(label)}</label>`;
    const missiles = spellSession?.placement?.missiles;
    if (sp.id === 'magic-missile' && missiles?.length)
      return (
        '<p class="small">Dardos: ' + missiles.map((dart, i) => esc(i + 1 + '. ' + dart.name)).join(' · ') + '</p>'
      );
    if ((info.attack || sp.id === 'hunters-mark' || sp.id === 'hex') && t.monsters.length)
      return select(
        'Objetivo',
        'target',
        [
          ...t.monsters.map(m => [m.id, m.name + ' · ' + TableUI.statusLabel(m.status)]),
          ['', 'Otro objetivo (lo resuelve la mesa)'],
        ],
        first,
      );
    if (sp.id === 'greater-restoration')
      return (
        `<fieldset class="target-list" data-max="1"><legend>Objetivo (uno solo)</legend>${who('self', 'Vos (' + state.name + ')', true)}${t.allies.map(a => who('pc:' + a.characterId, a.name)).join('')}</fieldset>` +
        select(
          'Efecto a terminar',
          'restoration',
          [
            ['exhaustion', 'Reducir agotamiento en 1 nivel'],
            ['Hechizado', 'Quitar estado: Hechizado'],
            ['Petrificado', 'Quitar estado: Petrificado'],
            ['other', 'Maldición / reducción de característica o PG máximos (en mesa)'],
          ],
          'exhaustion',
        )
      );
    if (sp.id === 'warding-bond')
      return t.allies.length
        ? `<fieldset class="target-list" data-max="1"><legend>Aliado vinculado (uno solo)</legend>${t.allies.map(a => who('pc:' + a.characterId, a.name)).join('')}</fieldset>`
        : '<p class="small">Tocá a otra criatura dispuesta en la mesa (+1 CA y salvaciones, resistencia a todo daño; vos recibís el mismo daño).</p>';
    // Conjuros de salvación de un objetivo (o pocos): una sola lista con el límite.
    const max = targetLimit(sp, spellSession?.slot ?? sp.level);
    const creatures = t.monsters.filter(x => !x.player);
    const sheets = [...t.monsters.filter(x => x.player).map(x => ({ characterId: x.id, name: x.name })), ...t.allies];
    if (info.save && Number.isFinite(max) && (creatures.length || sheets.length))
      return `<fieldset class="target-list" data-max="${max}"><legend>${max === 1 ? 'Objetivo (uno solo)' : 'Objetivos (hasta ' + max + ')'}</legend>${creatures.map(m => who('mon:' + m.id, m.name + ' · ' + TableUI.statusLabel(m.status), m.id === TableUI.boardContext()?.combatantId)).join('')}${sheets.map(a => who('pc:' + a.characterId, a.name)).join('')}</fieldset><p class="small muted">El DM tira la salvación de las criaturas. Cada personaje tira la suya en su ficha.</p>`;
    // Conjuros de salvación de área: criaturas, y aliados o vos si quedan dentro.
    if (info.save && (creatures.length || sheets.length || (t.selfId && hits)))
      return `${creatures.length ? `<fieldset class="target-list"><legend>Criaturas (el DM tira sus salvaciones)</legend>${creatures.map(m => who('mon:' + m.id, m.name + ' · ' + TableUI.statusLabel(m.status), m.id === TableUI.boardContext()?.combatantId)).join('')}</fieldset>` : ''}<fieldset class="target-list"><legend>También en el área (cada uno tira su salvación)</legend>${who('self', 'Vos (' + state.name + ')')}${sheets.map(a => who('pc:' + a.characterId, a.name)).join('')}</fieldset>`;
    // Daño automático (Proyectil mágico…): se elige la criatura que lo recibe.
    if (sp.homebrew && ['multi', 'area'].includes(sp.target) && info.dice && !info.attack && !info.save && !info.heal)
      return `<fieldset class="target-list"${Number.isFinite(max) ? ` data-max="${max}"` : ''}><legend>Objetivos del daño</legend>${creatures.map(m => who('mon:' + m.id, m.name)).join('')}${sheets.map(a => who('pc:' + a.characterId, a.name)).join('')}${sp.target === 'area' ? who('self', 'Vos (' + state.name + ')') : ''}</fieldset>`;
    if (info.dice && !info.heal && !info.attack && !info.save && t.monsters.length)
      return select(
        'Objetivo del daño',
        'target',
        [
          ...t.monsters.map(m => [m.id, m.name + ' · ' + TableUI.statusLabel(m.status)]),
          ['', 'Otro objetivo (lo resuelve la mesa)'],
        ],
        first,
      );
    if (info.heal || (!info.attack && !info.save && isBuff(sp) && (TableUI.link() || SELF_ROLLABLE_BUFFS.has(sp.id))))
      return `<fieldset class="target-list"><legend>${info.heal ? 'A quién curás' : 'A quién afecta'}</legend>${who('self', 'Vos (' + state.name + ')', true)}${t.allies.map(a => who('pc:' + a.characterId, a.name)).join('')}</fieldset>`;
    return '';
  }
  const chosen = fd => fd.getAll('who');

  let spellSession = null;
  // Con multiclase, cada conjuro usa la CD y el ataque de la clase que lo lanza.
  const caster = sp =>
    sp.castAbility
      ? { ...Classes.spellCaster(state, sp.id), castingAbility: sp.castAbility }
      : Classes.spellCaster(state, sp.id);
  const spellStats = sp => {
    const stats = R.stats(caster(sp));
    return sp.blockAction ? { ...stats, dc: sp.blockAction.dc } : stats;
  };
  // Un pergamino lanza con su propia CD y su propio bono de ataque.
  const withOverride = (st, o) => (o ? { ...st, dc: o.dc, attack: o.attack } : st);
  // Ataques por lanzamiento: Descarga sobrenatural suma rayos por nivel; Rayo abrasador, 3 y uno más por nivel extra.
  function beams(sp, slot) {
    if (sp.srd?.beam || sp.id === 'eldritch-blast') {
      const L = R.spellLevel(state);
      return 1 + (L >= 5) + (L >= 11) + (L >= 17);
    }
    if (sp.id === 'scorching-ray') return 3 + Math.max(0, slot - 2);
    return 1;
  }
  // En combate, cada tirada del conjuro vale una vez por turno (el DM puede habilitar otra).
  const spellKeys = (session = spellSession) => {
    const { sp, info, slot } = session,
      n = sp.homebrew && info.attack && sp.target === 'multi' ? targetLimit(sp, slot) : beams(sp, slot);
    return { atk: ['spell:' + sp.id + ':atk', n], dmg: ['spell:' + sp.id + ':dmg', info.attack ? n : 1] };
  };
  function lockSpell() {
    if (!spellSession) return;
    const k = spellKeys();
    for (const [action, [key, max]] of [
      ['spell-roll-attack', k.atk],
      ['spell-roll-damage', k.dmg],
    ]) {
      const btn = document.querySelector(`#dialog-form [data-action=${action}]`);
      if (!btn) continue;
      const left = Combat.rollsLeft(state, key, max);
      btn.disabled = left === 0;
      if (left === 0 && !btn.parentElement.querySelector('.roll-locked'))
        btn.insertAdjacentHTML(
          'afterend',
          `<span class="small roll-locked">${UIIcons.html('lock')} Ya tirada este turno · el DM puede habilitar otra</span>`,
        );
    }
  }
  // Metamagia en la tirada: Potenciado (daño) y Rastreador (ataque fallado) se pagan al usarlos.
  const MM = () => (typeof Metamagic !== 'undefined' ? Metamagic : null);
  const canMM = (key, cost) => MM()?.knows(state, key) && MM().points(state) >= cost;
  function mmTypes(info, mm) {
    if (!mm?.types || !info.types) return info.types;
    let t = info.types;
    for (const from of mm.from || []) t = t.replace(new RegExp(from, 'gi'), mm.types);
    return t;
  }
  function spellAutoFx(sp, slot, info, targetIds = []) {
    const fx =
      typeof SubclassFX !== 'undefined' && (info.dice || info.attack || info.save)
        ? SubclassFX.spellBonus(state, sp, {
            slot,
            heal: info.heal,
            classId: caster(sp).classId,
            types: String(info.types || '').split(/,\s*|\s+y\s+/),
          })
        : [];
    if (info.attack && typeof Effects !== 'undefined') {
      const hex = Effects.attackRiders?.(state, { kind: 'spell', target: targetIds[0] || null })?.[0];
      if (hex)
        fx.push({
          id: 'hex',
          label: hex.label,
          value: 0,
          dice: hex.dice,
          type: hex.type,
          max: false,
          optional: true,
          checked: hex.checked,
          once: false,
          available: true,
          note: '',
        });
    }
    if (info.heal && typeof Effects !== 'undefined') {
      const targetSelf = !targetIds.length || targetIds.includes('self');
      const targetAllies = targetIds.filter(x => x.startsWith('pc:')).map(x => x.slice(3));
      const beacon =
        (targetSelf && Effects.maxHealing?.(state)) ||
        (state.concentration === 'beacon-of-hope' &&
          (targetAllies.length
            ? state.sharedConcentration?.spell === 'beacon-of-hope' &&
              targetAllies.some(id => state.sharedConcentration.targets.includes(id))
            : !targetSelf || Effects.maxHealing?.(state)));
      if (beacon && !fx.some(b => b.max))
        fx.push({
          id: 'beacon-of-hope',
          label: 'Faro de esperanza (máximo)',
          value: 0,
          dice: '',
          max: true,
          optional: true,
          checked: true,
          once: false,
          available: true,
          note: '',
        });
    }
    return fx;
  }
  function spell(sp, slot = sp.level, opts = {}) {
    const info = { ...spellInfo(sp, slot) },
      st = withOverride(spellStats(sp), opts.override),
      ability = Classes.casting(caster(sp)).ability,
      mod = st.mods[ability];
    const mm = opts.mm || {};
    info.types = opts.types || mmTypes(info, mm);
    // Bonos de subclase a esta tirada (Discípulo de la vida, Evocación potenciada, Alma radiante…).
    const fx = spellAutoFx(sp, slot, info);
    spellSession = {
      sp,
      info,
      placement: opts.placement,
      boardCast: opts.boardCast,
      spiritualStrike: opts.spiritualStrike,
      castKinds: opts.castKinds,
      crit: false,
      hitTarget: null,
      slot,
      mm,
      override: opts.override || null,
      fx,
    };
    const mmNotes = [
      mm.heightened ? 'Conjuro intensificado: un objetivo tiene desventaja en su primera salvación.' : '',
      mm.careful ? `Conjuro cuidadoso: hasta ${mm.careful} criatura(s) que elijas la superan automáticamente.` : '',
      mm.twinned ? 'Conjuro duplicado: elegí un segundo objetivo dentro del alcance.' : '',
      mm.types ? 'Conjuro transmutado: el daño es de ' + mm.types + '.' : '',
    ].filter(Boolean);
    const empower =
      !info.heal && info.dice && canMM('empowered', 1)
        ? `<label class="check"><input type="checkbox" name="mmEmpowered">Conjuro potenciado · 1 punto: repetí hasta ${Math.max(1, R.stats(state).mods.cha)} dado(s) bajos</label>`
        : '';
    // Conjuros de toque: ataque cuerpo a cuerpo (cuenta el flanqueo); el resto, a distancia.
    const targets = targetFields(info, sp);
    const mods = boardMods(conditionMods(state, 'attack'), { ranged: !/toque|touch/i.test(sp.range || '') });
    const form = modal(
      sp.name + (slot > sp.level ? ' · nivel ' + slot : ''),
      `${mmNotes.length ? `<p class="banner">${esc(mmNotes.join(' '))}</p>` : ''}${targets ? UIDialog.section(targets) : ''}${!info.dice && !info.attack && !info.save ? `<p class="small">${esc(sp.brief || '')}</p><div class="actions">${button('Aplicar efecto', 'spell-apply-effect', '')}</div>` : ''}${info.attack ? `<h3>Ataque de conjuro ${sign(st.attack)}</h3>${d20Fields(mods, '', { kind: 'attack' })}<div class="actions">${button('Tirar ataque', 'spell-roll-attack', '')}</div>` : ''}
      ${info.save ? `<p class="banner">Cada objetivo tira una salvación de <b>${esc(info.saveName)}</b> contra tu CD <b>${st.dc}</b>.${info.dice && halfOnSave(sp) ? ' Si la supera, suele recibir la mitad.' : ''}</p>` : ''}
      ${
        info.dice || info.attack
          ? UIDialog.section(
              `<h3>${info.heal ? 'Curación' : 'Daño'}${info.types ? ' · ' + esc(info.types) : ''}</h3><div class="form-grid">${field(info.fixed ? 'Curación fija (PG)' : 'Dados', 'spellDice', info.dice, 'text', 'maxlength="20" placeholder="2d8"')}<label class="check"><input type="checkbox" name="spellMod" ${info.addMod ? 'checked' : ''}>Sumar modificador de lanzamiento (${sign(mod)})</label></div>${empower}${fxFields(fx)}${info.notes.length ? `<p class="small">${esc(info.notes.join(' '))}</p>` : ''}${typeof TableUI !== 'undefined' && TableUI.isDmEnemy?.() ? '<label class="check"><input type="checkbox" name="publicRoll">Mostrar a la mesa</label>' : ''}<details class="physical-dice"><summary>Uso mis propios dados</summary>${field('Suma de mis dados', 'myDamage', '', 'number', 'min="0" max="999" inputmode="numeric"')}</details><div class="actions">${button(info.heal ? 'Tirar curación' : 'Tirar daño', 'spell-roll-damage', info.attack ? 'secondary' : '')}</div>${info.heal ? '' : UIDialog.note('Al aplicar el daño, se tienen en cuenta las resistencias, inmunidades y vulnerabilidades de cada objetivo.')}`,
            )
          : info.save
            ? `<div class="actions">${button('Pedir salvaciones', 'spell-request-save', '')}</div>`
            : ''
      }
      <div class="attack-log dialog-result" id="attack-log" aria-live="polite"><p class="small muted">Revisá los dados: salen del texto del conjuro y podés corregirlos.</p></div>`,
      null,
    );

    UIDialog.primary(
      form,
      info.attack
        ? '[data-action=spell-roll-attack]'
        : info.dice
          ? '[data-action=spell-roll-damage]'
          : info.save
            ? '[data-action=spell-request-save]'
            : '[data-action=spell-apply-effect]',
    );
    lockSpell();
  }
  function fxFields(fx) {
    return fx
      .map(b => {
        const what = b.max
          ? 'dados al máximo'
          : [b.dice && '+' + b.dice, b.value && sign(b.value)].filter(Boolean).join(' ');
        if (b.note && !b.value && !b.dice && !b.max) return `<p class="small">${esc(b.note)}</p>`;
        if (!b.optional && !b.once) return `<p class="small">Se suma solo: ${esc(b.label)} (${esc(what)}).</p>`;
        return `<label class="check"><input type="checkbox" name="fxSpell" value="${esc(b.id)}" ${b.available && b.checked ? 'checked' : ''} ${b.available ? '' : 'disabled'}>${esc(b.label)} (${esc(what)})${b.once ? (b.available ? ' · una vez por turno' : ' · ya usado este turno') : ''}</label>`;
      })
      .join('');
  }
  function logLine(html, cls = '') {
    const el = document.getElementById('attack-log');
    if (!el) return;
    if (el.querySelector('.muted')) el.innerHTML = '';
    el.insertAdjacentHTML('afterbegin', `<p class="${cls}">${html}</p>`);
  }
  function spellAttack() {
    const session = spellSession;
    const retry = session.seek;
    const { sp, spiritualStrike } = session,
      st = withOverride(spellStats(sp), spellSession.override),
      fd = new FormData(document.getElementById('dialog-form')),
      r = readD20(fd),
      extra = readBonus(fd),
      total = r.kept + st.attack + extra.total;
    // Conjuro rastreador: la repetición no gasta otra tirada del turno.
    if (spellSession.seek) spellSession.seek = false;
    else commit('Tirada de ataque: ' + sp.name, s => Combat.takeRoll(s, ...spellKeys().atk));
    lockSpell();
    spellSession.crit = r.kept === 20;
    const own = document.querySelector('#dialog-form [name=myD20]');
    if (own) own.value = '';
    const crit = r.kept === 20,
      miss = r.kept === 1;
    let line = `<b>Ataque:</b> ${diceText(r)} ${sign(st.attack)}${extra.text} = <b>${total}</b>${crit ? ' · <b>¡Crítico!</b> (el daño duplica dados)' : miss ? ' · Pifia: falla' : ''}`;
    const target = retry ? session.lastAttackTarget || '' : fd.get('target') || '';
    if (!retry && sp.homebrew) projectTargets(fd);
    session.lastAttackTarget = target;
    const rays = session.placement?.rays;
    if (rays && !retry) {
      session.rayIndex = (session.rayIndex || 0) + 1;
      const ray = rays[session.rayIndex];
      const field = document.querySelector('#dialog-form select[name=target]');
      if (field && ray) field.value = ray.combatant || ray.character || '';
    }
    spellSession.hitTarget = null;
    const publicRoll = fd.has('publicRoll');
    const verdict = target
      ? TableUI.resolveTarget(
          target,
          total,
          r.kept,
          'Ataque con ' + sp.name,
          crit,
          {
            rolls: r.rolls,
            dice: r.dice,
          },
          { publicRoll },
        ).catch(err => {
          toast(err.message);
          return null;
        })
      : Promise.resolve(null);
    const landedAttack = RollFX.show({
      label: 'Ataque · ' + sp.name,
      total,
      face: r.kept,
      detail: diceText(r) + ' ' + sign(st.attack) + extra.text,
      crit,
      fumble: miss,
    });
    Promise.all([landedAttack, verdict]).then(([, out]) => {
      const selected = spiritualStrike?.hits[0];
      if (
        spiritualStrike &&
        !miss &&
        out?.hit !== false &&
        (!target || target === selected?.combatant || target === selected?.character)
      )
        globalThis.Board?.spiritualImpact(spiritualStrike.castId, spiritualStrike.token);
      if (session !== spellSession) return;
      if (out) {
        line += out.hit ? ` → <b>impacta a ${esc(out.name)}</b>` : ` → <b>falla contra ${esc(out.name)}</b>`;
        spellSession.hitTarget = out.hit ? target : null;
      }
      // Resolve movement from spell attacks on the DM's board.
      if (out?.hit && globalThis.BoardSpells?.forcedMove(sp.id)?.on === 'hit' && session.boardCast) {
        const player = TableUI.targets().monsters.find(e => e.id === target && e.player);
        globalThis.BoardPlayer?.spellHit(
          TableUI.link()?.campaignId,
          session.boardCast,
          player ? { character: target } : { combatant: target },
          sp.id,
        ).catch(() => toast('No se pudo mover la figura en el tablero.'));
      }
      // Si falló (o no sabemos), Conjuro rastreador ofrece repetir el d20.
      if (!crit && !(out && out.hit) && canMM('seeking', 2) && !spellSession.sought)
        line += ` ${button('Conjuro rastreador · 2 puntos: repetir el d20', 'spell-seek', 'secondary')}`;
      logLine(line, crit ? 'crit' : miss || (out && !out.hit) ? 'fumble' : '');
    });
    commit(`${sp.name}: ataque ${diceText(r)} ${sign(st.attack)}${extra.text} = ${total}`, s => {
      if (r.heroic) s.heroicInspiration = false;
      spendBonus(s, extra.ids);
    });
    document.querySelectorAll('#dialog-form [name=bonusDie]:checked').forEach(x => x.closest('.bonus-die').remove());
    if (!target)
      TableUI.shareRoll(
        {
          label: 'Ataque con ' + sp.name + (crit ? ' (crítico)' : ''),
          rolls: r.rolls,
          dice: r.dice,
          bonus: st.attack,
          total,
          physical: r.physical,
        },
        fd.has('publicRoll') ? 'all' : undefined,
      );
  }
  function spellDiceTypes(info, expression, crit, dice) {
    const groups = RollDice.groups(expression, crit ? 2 : 1);
    const original = RollDice.groups(info.dice);
    const diceTypes = info.diceTypes;
    return {
      damageType: info.types,
      diceTypes:
        groups.length === diceTypes?.length &&
        groups.every(([, die], i) => die === original[i]?.[1]) &&
        groups.reduce((n, [count]) => n + count, 0) <= dice.length
          ? groups.flatMap(([count], i) => Array(count).fill(diceTypes[i]))
          : [],
    };
  }
  const damageFormula = /^\d+d\d+(?:\+\d+d\d+)*(?:[+-]\d+)?$/;
  const flatDamage = expression => Number(/[+-]\d+$/.exec(expression)?.[0] || 0);
  function spellDamageParts(info, total, dice, crit) {
    const rows = info.damageRows;
    if (!rows || !dice.length) return undefined;
    let offset = 0;
    const parts = rows.map(({ n, sides, flat, type }, i) => {
      const faces = dice.slice(offset, (offset += n * (crit ? 2 : 1)));
      return {
        amount:
          faces.length && faces.every(d => d.die === sides)
            ? Math.max(
                0,
                faces.reduce((sum, d) => sum + d.v, flat),
              )
            : 0,
        type: info.types.split(/\s+y\s+|,\s*/).includes(type) ? type : info.types.split(/\s+y\s+|,\s*/)[i] || type,
      };
    });
    // Los bonos generales y el mínimo de 0 PG no cambian el total de la tirada.
    let difference = total - parts.reduce((sum, part) => sum + part.amount, 0);
    for (const part of parts) {
      const adjustment = Math.max(-part.amount, difference);
      part.amount += adjustment;
      difference -= adjustment;
    }
    return parts;
  }
  function spellDamage() {
    const { sp, info } = spellSession,
      fd = new FormData(document.getElementById('dialog-form'));
    checkTargets(fd);
    const st = withOverride(spellStats(sp), spellSession.override),
      mod = fd.has('spellMod') ? st.mods[Classes.casting(caster(sp)).ability] : 0;
    const missiles = spellSession.placement?.missiles;
    const splitMissiles = sp.id === 'magic-missile' && missiles?.some(dart => dart.id !== missiles[0].id);
    if (
      splitMissiles &&
      (fd.get('myDamage') ||
        String(fd.get('spellDice') || '').replace(/\s+/g, '') !== missiles.length + 'd4+' + missiles.length)
    )
      throw Error('Usá la tirada por dardo de la ficha para repartir el daño entre varios objetivos.');
    const own = fd.get('myDamage'),
      expr = String(fd.get('spellDice') || '').replace(/\s+/g, ''),
      // «3d6», «3d4+3» o varios grupos: «2d8+4d6» (Tormenta de hielo, Golpe flamígero…).
      m = damageFormula.test(expr) ? expr : null,
      groups = m ? [...m.matchAll(/(\d+)d(\d+)/g)].map(g => [Number(g[1]), Number(g[2])]) : [];
    // El bono fijo de los dados («3d4+3») también se suma a los dados físicos.
    const flat = flatDamage(m || '');
    let rolls = [],
      sum;
    const empowered = [];
    let each = [];
    let physicalDice = [];
    if (own !== null && own !== '') {
      sum = Number(own);
      if (!Number.isInteger(sum) || sum < 0 || sum > 999) throw Error('Revisá la suma de tus dados.');
      physicalDice = RollDice.physical(RollDice.groups(expr, spellSession.crit ? 2 : 1), sum);
      document.querySelector('#dialog-form [name=myDamage]').value = '';
    } else if (info.fixed && /^\d{1,3}$/.test(expr)) {
      sum = Number(expr);
    } else {
      if (!m) throw Error('Escribí los dados como «2d8», «3d4+3» o «2d8+4d6».');
      const k = spellSession.crit ? 2 : 1;
      if (groups.reduce((a, [n]) => a + n * k, 0) > 60) throw Error('Demasiados dados.');
      rolls = groups.flatMap(([n, sides]) => roll(sides, n * k).map(v => ({ v, sides })));
      // Conjuro potenciado: se repiten los dados más bajos (los que salieron por debajo del promedio).
      if (fd.has('mmEmpowered')) {
        commit('Conjuro potenciado: ' + sp.name, s => Metamagic.pay(s, 1, 'Conjuro potenciado'));
        document.querySelector('#dialog-form [name=mmEmpowered]')?.closest('label').remove();
        const n = Math.max(1, R.stats(state).mods.cha);
        const low = rolls
          .map((x, i) => ({ ...x, i }))
          .filter(x => x.v < (x.sides + 1) / 2)
          .sort((a, b) => a.v / a.sides - b.v / b.sides)
          .slice(0, n);
        for (const x of low) {
          const again = roll(x.sides, 1)[0];
          empowered.push(`${x.v}→${again}`);
          rolls[x.i] = { v: again, sides: x.sides };
        }
      }
      each = rolls.map(x => ({ die: x.sides, v: x.v }));
      rolls = rolls.map(x => x.v);
      sum = rolls.reduce((a, b) => a + b, 0);
    }
    // Bonos de subclase: los fijos siempre; los opcionales, si están marcados.
    const picked = fd.getAll('fxSpell'),
      fx = (spellSession.fx || []).filter(
        b => b.available && (b.value || b.dice || b.max) && ((!b.optional && !b.once) || picked.includes(b.id)),
      ),
      fxText = [];
    if (fx.some(b => b.max) && rolls.length) {
      each = each.map(x => ({ ...x, v: x.die }));
      rolls = each.map(x => x.v);
      sum = rolls.reduce((a, b) => a + b, 0);
      fxText.push(fx.find(b => b.max).label);
    }
    let hexSum = 0;
    for (const b of fx) {
      if (b.max) continue;
      let add = b.value || 0;
      if (b.dice) {
        const [n, sides] = b.dice.split('d').map(Number),
          got = roll(sides, n * (spellSession.crit ? 2 : 1));
        const partSum = got.reduce((a, v) => a + v, 0);
        add += partSum;
        if (b.id === 'hex') hexSum += partSum;
        each.push(...got.map(v => ({ die: sides, v })));
        fxText.push(`${b.label}: ${got.join('+')}${b.value ? ' ' + sign(b.value) : ''}`);
      } else fxText.push(`${b.label} ${sign(b.value)}`);
      sum += add;
    }
    spellSession.hexAmount = hexSum;
    commit('Tirada de ' + (info.heal ? 'curación' : 'daño') + ': ' + sp.name, s => {
      Combat.takeRoll(s, ...spellKeys().dmg);
      for (const b of fx) if (b.once) SubclassFX.markOnce(s, b.id);
    });
    // Lo de «una vez por turno» queda gastado (en combate) y su casilla se apaga.
    for (const b of fx)
      if (b.once && SubclassFX.onceUsed(state, b.id)) {
        b.available = false;
        const box = document.querySelector(`#dialog-form [name=fxSpell][value="${CSS.escape(b.id)}"]`);
        if (box) ((box.checked = false), (box.disabled = true));
      }
    lockSpell();
    const dice =
      (rolls.length ? rolls.join('+') : info.fixed ? 'PG fijos ' + sum : 'dados físicos ' + sum) +
      (flat ? ' + ' + flat : '') +
      (empowered.length ? ' (potenciado: ' + empowered.join(', ') + ')' : '');
    sum += flat;
    const total = Math.max(0, sum + mod),
      what = info.heal ? 'Curación' : 'Daño';
    const fxLine = fxText.length ? ' · ' + esc(fxText.join(' · ')) : '';
    let line = `<b>${what}${spellSession.crit ? ' crítico' : ''}:</b> ${dice}${mod ? ' ' + sign(mod) : ''}${fxLine} = <b>${total}</b>${info.types ? ' ' + esc(info.types) : ''}`;
    if (sp.id === 'lightning-lure' && !spellSession.boardCast)
      line += ' · El daño solo se aplica si queda a 5 pies o menos de vos.';
    const landedDamage = RollFX.show({
      label: what + ' · ' + sp.name,
      total,
      faceIcon: info.heal ? 'heal' : 'cast',
      detail: dice + (mod ? ' ' + sign(mod) : ''),
      crit: spellSession.crit,
      die: groups[0]?.[1] || 20,
      dice: each,
    });
    projectTargets(fd);
    const applied = applySpellResult(fd, total, each).catch(err => {
      toast(err.message);
      return '';
    });
    Promise.all([landedDamage, applied]).then(([, note]) => logLine(line + (note || ''), 'damage'));
    commit(`${sp.name}: ${what.toLowerCase()} ${total}${rolls.length ? '' : ' (dados físicos)'}`, () => {});
    const sharedDice = [...physicalDice, ...each];
    TableUI.shareRoll(
      {
        label: what + ' de ' + sp.name + (spellSession.crit ? ' (crítico)' : ''),
        rolls,
        dice: sharedDice,
        ...spellDiceTypes(info, m, spellSession.crit, sharedDice),
        bonus: mod + flat,
        total,
        physical: !rolls.length,
      },
      fd.has('publicRoll') ? 'all' : undefined,
    );
    spellSession.crit = false;
  }

  // Fuera del mapa, una ficha identifica los objetivos por ID: cada tablero los ubica sin revelar fichas ocultas.
  function projectTargets(fd) {
    const kinds = spellSession.castKinds,
      link = TableUI.link();
    if (!kinds || !link) return;
    const table = TableUI.targets();
    const ids = chosen(fd).map(w =>
      w === 'self'
        ? { character: table.selfId }
        : w.startsWith('pc:')
          ? { character: w.slice(3) }
          : { combatant: w.slice(4) },
    );
    const id = fd.get('target');
    if (id) ids.push(table.monsters.find(m => m.id === id)?.player ? { character: id } : { combatant: id });
    if (!ids.length) return;
    spellSession.castKinds = null;
    const { sp, slot } = spellSession;
    const spell = {
      id: BoardSpells.visualId(sp),
      ...(sp.homebrew || sp.blockAction ? { spellId: sp.id, areaSpec: sp.area } : {}),
      name: sp.name,
      school: sp.school,
      level: slot,
      caster: link.characterId,
      concentration: sp.concentration,
      rounds: Effects.spellRounds(sp, slot),
      castId: globalThis.crypto?.randomUUID?.() || Date.now().toString(36) + Math.random().toString(36).slice(2),
    };
    Cloud.broadcastSpellTargets(link.campaignId, kinds, ids, spell).catch(() =>
      toast('No se pudo mostrar el efecto en el tablero.'),
    );
  }
  // Aplica el resultado del conjuro: curación a aliados, daño a la criatura impactada o salvaciones al DM.
  async function applySpellResult(fd, total, dice = [], session = spellSession) {
    const { sp, info } = session,
      st = withOverride(spellStats(sp), session.override),
      who = chosen(fd),
      t = TableUI.targets();
    const parts =
      spellDamageParts(info, total, dice, session.crit) ||
      (session.hexAmount > 0 && Defenses.normalize(info.types) !== 'necrotic'
        ? [
            { amount: Math.max(0, total - session.hexAmount), type: Defenses.normalize(info.types), magical: true },
            { amount: session.hexAmount, type: 'necrotic', magical: true },
          ]
        : undefined);
    session.hexAmount = 0;
    if (sp.id === 'magic-missile' && session.placement?.missiles?.length) {
      const missiles = session.placement.missiles;
      const assignments = new Map();
      let allotted = 0;
      missiles.forEach((dart, i) => {
        const existing = assignments.get(dart.id) || { ...dart, amount: 0 };
        const amount = (dice[i]?.v || 0) + 1;
        existing.amount += amount;
        allotted += amount;
        assignments.set(dart.id, existing);
      });
      if (assignments.size === 1) assignments.values().next().value.amount = total;
      else assignments.values().next().value.amount += total - allotted;
      const notes = [];
      for (const dart of assignments.values()) {
        if (dart.combatant)
          await TableUI.damageTarget(dart.combatant, dart.amount, 'Daño con ' + sp.name, {
            type: 'force',
            magical: true,
          });
        else if (dart.character)
          await TableUI.sendTo(dart.character, 'damage', {
            amount: dart.amount,
            source: sp.name,
            type: 'fuerza',
            magical: true,
            magicMissile: true,
          });
        notes.push(
          esc(dart.name) + ': ' + dart.amount + (dart.combatant || dart.character ? '' : ' (resuelve la mesa)'),
        );
      }
      return ' · ' + notes.join(' · ');
    }
    if (info.heal && who.length) {
      const names = [];
      for (const w of who) {
        if (w === 'self') {
          commit('Curación propia: ' + sp.name + ' +' + total, s => {
            Companions.heal(s, total);
          });
          names.push('vos');
        } else {
          const id = w.slice(3);
          await TableUI.sendTo(id, 'heal', { amount: total, source: sp.name });
          names.push(t.allies.find(a => a.characterId === id)?.name || 'aliado');
        }
      }
      return ` → curaste a ${esc(names.join(', '))}`;
    }
    const autoTarget = !info.attack && !info.save && !info.heal ? fd.get('target') : '';
    if (session.hitTarget || autoTarget) {
      const out = await TableUI.damageTarget(session.hitTarget || autoTarget, total, 'Daño con ' + sp.name, {
        crit: Boolean(session.crit),
        type: Defenses.normalize(info.types),
        ...(parts ? { parts } : {}),
        magical: true,
        ...(session.attack ? { attack: session.attack } : {}),
      });
      session.hitTarget = null;
      return ` → ${esc(out.name)}: <b>${esc(TableUI.damageLabel(out))}</b>`;
    }
    if (sp.homebrew && !info.attack && !info.save && !info.heal && who.length) {
      const damage = { type: Defenses.normalize(info.types), ...(parts ? { parts } : {}), magical: true };
      const notes = [];
      for (const target of who) {
        if (target === 'self') {
          const amount = Defenses.apply(state, Defenses.partsOf({ ...damage, amount: total })).total;
          if (amount) commit('Daño con ' + sp.name, s => Combat.takeDamage(s, amount));
          notes.push('Vos: ' + amount + ' de daño');
        } else {
          const id = target.slice(3);
          if (target.startsWith('pc:'))
            await TableUI.sendTo(id, 'damage', { ...damage, amount: total, source: sp.name });
          else await TableUI.damageTarget(id, total, 'Daño con ' + sp.name, damage);
        }
      }
      return notes.length ? ' → ' + esc(notes.join(' · ')) : '';
    }
    const foes = who
      .filter(w => w.startsWith('mon:'))
      .map(w => t.monsters.find(m => m.id === w.slice(4)))
      .filter(Boolean);
    const allies = who
      .filter(w => w.startsWith('pc:'))
      .map(w => {
        const id = w.slice(3);
        const pc = t.monsters.find(a => a.player && a.id === id);
        return pc ? { characterId: pc.id, name: pc.name } : t.allies.find(a => a.characterId === id);
      })
      .filter(Boolean);
    if (info.save && (foes.length || allies.length || who.includes('self'))) {
      const l = TableUI.link();
      const request = {
        caster: state.name,
        spell:
          sp.name +
          (session.mm?.heightened ? ' (intensificado: un objetivo con desventaja)' : '') +
          (session.mm?.careful ? ` (cuidadoso: ${session.mm.careful} la superan)` : ''),
        ability: info.save,
        abilityName: info.saveName,
        dc: st.dc,
        half: halfOnSave(sp),
        magical: !sp.blockAction,
        damage: total,
        ...(parts ? { parts } : {}),
        types: info.types,
        spellId: sp.id,
        board: session.boardCast || null,
      };
      const requestFor = (character, combatant) => {
        if (sp.id !== 'gravity-fissure' || !session.boardCast) return request;
        const outside =
          session.placement?.hits?.find(t => (character ? t.character === character : t.combatant === combatant))
            ?.outsideLine === true;
        return { ...request, half: !outside, board: { ...request.board, fissureOutside: outside } };
      };
      const notes = [];
      if (foes.length) {
        const groups =
          sp.id === 'gravity-fissure' && session.boardCast
            ? [
                foes.filter(f => !requestFor(null, f.id).board.fissureOutside),
                foes.filter(f => requestFor(null, f.id).board.fissureOutside),
              ]
            : [foes];
        for (const group of groups) {
          if (!group.length) continue;
          const ev = await Cloud.post(l.campaignId, 'creature-save', {
            ...requestFor(null, group[0].id),
            characterId: l.characterId,
            targets: group.map(f => ({ id: f.id, name: f.name })),
          });
          session.onRequestPosted?.(ev);
        }
        notes.push('el DM tira las salvaciones de ' + foes.map(f => f.name).join(', '));
      }
      // Aliados alcanzados: cada ficha recibe el pedido y aplica su propio daño.
      if (allies.length) {
        try {
          for (const a of allies) {
            const ev = await TableUI.sendTo(a.characterId, 'area-save', requestFor(a.characterId));
            session.onRequestPosted?.(ev);
          }
          notes.push(allies.map(a => a.name).join(', ') + ' tiran su salvación');
        } catch (err) {
          notes.push('no se pudo avisar a los aliados (' + err.message + ')');
        }
      }
      // Vos dentro del área: tu propia salvación al cerrar el registro.
      if (who.includes('self')) {
        const ownRequest = requestFor(t.selfId);
        if (session.selfSave) await session.selfSave(ownRequest);
        else setTimeout(() => TableUI.areaSave({ id: 0, payload: ownRequest }, true), 900);
        notes.push('vos también salvás');
      }
      return ' → ' + esc(notes.join(' · '));
    }
    return '';
  }
  // Conjuros sin dados (Bendición…): efecto con duración para cada objetivo elegido.
  async function applyEffect(session = spellSession, form) {
    const { sp, slot } = session,
      fd = form || new FormData(document.getElementById('dialog-form')),
      t = TableUI.targets(),
      rounds = Effects.spellRounds(sp, slot);
    if (sp.id === 'hunters-mark' || sp.id === 'hex') {
      const id = fd.get('target') || '';
      const foe = t.monsters.find(m => m.id === id);
      commit('Objetivo marcado: ' + (foe?.name || sp.name), s =>
        Effects.setMarkTarget(s, { targetId: id || null, targetName: foe?.name || '' }),
      );
      if (!form) projectTargets(fd);
      if (form) return [foe?.name || 'objetivo'];
      logLine(
        `<b>${esc(sp.name)}</b>${foe ? ' sobre ' + esc(foe.name) : ''}${rounds ? ' · ' + esc(Effects.remaining({ rounds })) : ''}.`,
        'damage',
      );
      return;
    }
    if (sp.id === 'greater-restoration') {
      const who = chosen(fd);
      const choice = fd.get('restoration') || 'other';
      if (!who.length) throw Error('Elegí un objetivo.');
      const names = [];
      for (const w of who) {
        if (w === 'self') {
          let note = '';
          commit('Restablecimiento mayor', s => {
            note = Effects.applyGreaterRestoration(s, choice);
          });
          names.push('vos' + (note ? ' (' + note + ')' : ''));
        } else {
          const id = w.slice(3);
          const label =
            choice === 'exhaustion'
              ? 'Agotamiento reducido en 1'
              : choice === 'other'
                ? 'Restablecimiento mayor (en mesa)'
                : 'Quitar ' + choice;
          if (choice !== 'other') {
            await TableUI.sendTo(id, 'effect', {
              name: sp.name,
              spell: 'greater-restoration',
              data: { restore: choice },
            });
          }
          names.push((t.allies.find(a => a.characterId === id)?.name || 'aliado') + ' · ' + label);
        }
      }
      if (form) return names;
      logLine(`<b>${esc(sp.name)}</b> aplicado a ${esc(names.join(', '))}.`, 'damage');
      return;
    }
    const who = chosen(fd);
    if (!form) checkTargets(fd);
    if (!who.length) throw Error('Elegí al menos un objetivo.');
    if (!form) projectTargets(fd);
    const names = [],
      l = TableUI.link(),
      // Con concentración, el efecto de los aliados queda ligado a la tuya.
      link = l && (sp.concentration || sp.id === 'warding-bond') ? l.characterId + ':' + sp.id : null,
      allies = who.filter(w => w !== 'self').map(w => w.slice(3));
    if (link && allies.length && sp.concentration && state.concentration === sp.id)
      commit('Concentración compartida: ' + sp.name, s => {
        s.sharedConcentration = { spell: sp.id, name: sp.name + ' (de ' + state.name + ')', targets: allies };
      });
    const ability = Classes.casting(caster(sp)).ability,
      st = spellStats(sp),
      castMod = Math.max(0, st.mods[ability] || 0);
    const effectData = {
      ...(sp.id === 'aid' ? { slot: slot || sp.level, hpBonus: 5 * Math.max(1, (slot || sp.level) - 1) } : {}),
      ...(sp.id === 'heroism' ? { tempMod: castMod } : {}),
      ...(sp.id === 'sanctuary' ? { dc: st.dc } : {}),
      ...(sp.id === 'warding-bond' ? { role: 'target', casterId: l?.characterId || null, casterName: state.name } : {}),
    };
    for (const w of who) {
      if (w === 'self') {
        if (sp.id === 'warding-bond') continue;
        commit('Efecto: ' + sp.name, s =>
          Effects.applySpellEffect(s, sp, {
            ...effectData,
            rounds: rounds || null,
            concentration: sp.concentration ? sp.id : null,
          }),
        );
        names.push('vos');
      } else {
        const id = w.slice(3);
        const allyName = t.allies.find(a => a.characterId === id)?.name || 'aliado';
        if (sp.id === 'warding-bond') {
          commit('Vínculo protector: ' + allyName, s =>
            Effects.applySpellEffect(s, sp, {
              role: 'caster',
              targetId: id,
              targetName: allyName,
              rounds: rounds || 600,
            }),
          );
        }
        await TableUI.sendTo(id, 'effect', {
          name: sp.name + ' (de ' + state.name + ')',
          spell: sp.id,
          slot: slot || sp.level,
          data: effectData,
          rounds: rounds || null,
          from: state.name,
          ...(link ? { link } : {}),
        });
        names.push(allyName);
      }
    }
    if (form) return names;
    logLine(
      `<b>${esc(sp.name)}</b> aplicado a ${esc(names.join(', '))}${rounds ? ' · ' + esc(Effects.remaining({ rounds })) : ''}.`,
      'damage',
    );
  }
  function validateBoardRoll(sp, slot, form) {
    const info = spellInfo(sp, slot),
      own = form.get('myD20'),
      damage = form.get('myDamage');
    const keys = spellKeys({ sp, slot, info });
    const zone = BoardSpells.zoneRule(sp.id);
    if (
      (info.attack && !Combat.rollsLeft(state, ...keys.atk)) ||
      (info.dice && (!zone || zone.initial) && !Combat.rollsLeft(state, ...keys.dmg))
    )
      throw Error('Ya hiciste esa tirada este turno. El DM puede habilitar otra.');
    if (own && (!/^\d{1,2}$/.test(own) || Number(own) < 1 || Number(own) > 20)) throw Error('Tu d20 va de 1 a 20.');
    if (sp.id === 'magic-missile' && damage) {
      const count = 2 + Math.max(1, slot);
      if (damage.split(/\s*[, +]\s*/).length !== count || !/^[1-4](?:\s*[, +]\s*[1-4])*$/.test(damage))
        throw Error('Anotá un d4 (1–4) por dardo, separado por comas.');
    } else if (damage && (!/^\d{1,3}$/.test(damage) || Number(damage) > 999)) {
      throw Error('Revisá la suma de tus dados.');
    }
    const expression = String(form.get('spellDice') || '').replace(/\s+/g, '');
    if (expression && !validBoardFormula(expression, info.fixed)) throw Error('Escribí los dados como 2d8 o 3d4+3.');
    if (
      expression &&
      [...expression.matchAll(/(\d+)d(\d+)/g)].reduce((n, m) => n + Number(m[1]), 0) > (info.attack ? 30 : 60)
    )
      throw Error('Revisá la cantidad de dados.');
  }
  const validBoardFormula = (formula, fixed) =>
    (fixed && /^\d{1,3}$/.test(formula)) ||
    (damageFormula.test(formula) &&
      [...formula.matchAll(/\d+d(\d+)/g)].every(m => Number(m[1]) >= 2 && Number(m[1]) <= 1000));
  async function resolveBoardCast(sp, slot, options) {
    const { placement, boardCast, form } = options;
    const info = { ...spellInfo(sp, slot) };
    const away = BoardSpells.awayRule(sp.id, slot, placement?.awayMode);
    if (away?.attack) Object.assign(info, { attack: true, save: '' });
    if (options.types) info.types = options.types;
    const st = spellStats(sp);
    const mod = info.addMod ? st.mods[Classes.casting(caster(sp)).ability] || 0 : 0;
    const result = { name: sp.name, slot, castId: boardCast?.castId, rows: [], saves: {} };
    if (sp.id === 'thunderous-smite') {
      if (!options.trigger) {
        result.rows.push(
          'Castigo activo · tu próximo impacto con un arma cuerpo a cuerpo suma 2d6 de trueno y pide la salvación.',
        );
        return result;
      }
      Object.assign(info, { dice: '', attack: false, save: 'str', saveName: 'Fuerza' });
    }
    if (boardCast && BoardSpells.movingEffect(sp.id) && sp.id !== 'cloudkill') {
      result.rows.push(
        sp.id === 'telekinesis'
          ? 'Elegí una criatura y después un destino desde Telequinesis.'
          : 'Efecto activo · usá su botón del tablero. El DM recibe las salvaciones de la zona.',
      );
      return result;
    }
    const zoneRule = boardCast?.zone && BoardSpells.zoneRule(sp.id);
    if (zoneRule && !zoneRule.initial) {
      result.rows.push('Zona activa · el DM recibe los avisos para resolver sus efectos.');
      return result;
    }
    if (sp.id === 'grasping-vine' && !placement?.hits?.length) {
      result.rows.push('Enredadera invocada · podés azotar desde el tablero mientras dure el conjuro.');
      return result;
    }
    const selected = TableUI.targets();
    const isPcTarget = id =>
      Boolean(
        id && (selected.allies.some(a => a.characterId === id) || selected.monsters.some(m => m.player && m.id === id)),
      );
    const isMonTarget = id => Boolean(id && selected.monsters.some(m => !m.player && m.id === id));
    const saveKeyFor = target => {
      if (target.character && target.character === selected.selfId) return 'self';
      if (isPcTarget(target.character)) return 'pc:' + target.character;
      if (isMonTarget(target.combatant)) return 'mon:' + target.combatant;
      return null;
    };
    const formKeyFor = target => {
      if (info.save) return saveKeyFor(target);
      if (target.character && target.character === selected.selfId) return 'self';
      if (isMonTarget(target.combatant) && !isPcTarget(target.character)) return 'mon:' + target.combatant;
      if (target.character) return 'pc:' + target.character;
      if (target.combatant) return 'mon:' + target.combatant;
      return null;
    };
    const formTargets = new FormData();
    for (const target of placement?.hits || []) {
      if (sp.id === 'scatter' && target.willing && boardCast) {
        await globalThis.Board?.resolveSpellSave(
          TableUI.link()?.campaignId,
          { spellId: sp.id, board: boardCast },
          target.combatant ? { combatant: target.combatant } : { character: target.character },
          { saved: false },
        );
        result.rows.push((target.name || 'Aliado') + ' · traslado voluntario');
        continue;
      }
      const key = formKeyFor(target);
      if (key) formTargets.append('who', key);
      if (info.save && key && key !== 'self')
        result.saves[target.token || target.id] = { name: target.name || target.token, pending: true };
    }
    const session = {
      sp,
      slot,
      info,
      placement,
      boardCast,
      async selfSave(request) {
        const save = TableUI.resolveAreaSave(request, { silent: true });
        await save.done;
        result.rows.push(
          'Vos: salvación ' +
            ({ str: 'FUE', dex: 'DES', con: 'CON', int: 'INT', wis: 'SAB', cha: 'CAR' }[request.ability] ||
              request.ability) +
            ' ' +
            save.face +
            ' ' +
            sign(save.bonus) +
            ' = ' +
            save.total +
            ' · ' +
            (save.success ? 'supera' : 'falla') +
            ' · ' +
            save.damage +
            ' de daño',
        );
        return save.done;
      },
    };
    if (sp.id === 'lightning-lure' && !boardCast)
      result.rows.push('El daño solo se aplica si queda a 5 pies o menos de vos.');
    const keys = spellKeys(session);
    const mode = options.mode || '';
    const expression = (String(form.get('spellDice') || '').trim() || info.dice).replace(/\s+/g, '');
    const fx = spellAutoFx(sp, slot, info, formTargets.getAll('who'));
    const fixedFxMod = fx
      .filter(b => !b.optional && !b.once && b.available && b.value)
      .reduce((n, b) => n + b.value, 0);
    const useMaxHeal = info.heal && fx.some(b => b.max && b.available && b.checked !== false);
    const damage = crit => {
      const physical = String(form.get('myDamage') || '').trim();
      if (placement?.missiles && physical) {
        const dice = physical.split(/\s*[, +]\s*/).map(Number);
        if (dice.length !== placement.missiles.length || dice.some(v => !Number.isInteger(v) || v < 1 || v > 4))
          throw Error('Anotá un d4 (1–4) por dardo, separado por comas.');
        return { dice: dice.map(v => ({ die: 4, v })), total: dice.reduce((n, v) => n + v + 1, 0) };
      }
      return boardDamageDice(expression, mod + fixedFxMod, { crit, physical, fixed: info.fixed, maxHeal: useMaxHeal });
    };
    const consume = type => commit('Tirada: ' + sp.name, s => Combat.takeRoll(s, ...keys[type]));
    const playFX = options.playFX || null;
    const rollVisibility = options.publicRoll ? 'all' : undefined;
    const waitForDice = ev =>
      ev && ev.id != null && globalThis.Board?.waitForRoll ? globalThis.Board.waitForRoll(ev.id) : Promise.resolve();
    const saveAbil = { str: 'FUE', dex: 'DES', con: 'CON', int: 'INT', wis: 'SAB', cha: 'CAR' };
    const formatSelfSave = (request, save) =>
      'Vos: salvación ' +
      (saveAbil[request.ability] || request.ability) +
      ' ' +
      save.face +
      ' ' +
      sign(save.bonus) +
      ' = ' +
      save.total +
      ' · ' +
      (save.success ? 'supera' : 'falla') +
      ' · ' +
      save.damage +
      ' de daño';
    if (sp.id === 'spiritual-weapon') {
      result.rows.push('Arma invocada · elegí un objetivo para atacar desde el tablero.');
    } else if (info.attack) {
      const attacks =
        placement?.rays || placement?.hits?.slice(0, sp.homebrew && sp.target === 'multi' ? keys.atk[1] : 1) || [];
      let anyHit = false;
      const hitTokenIds = [];
      const hitRayIds = [];
      const pendingHits = [];
      for (const [i, target] of attacks.entries()) {
        consume('atk');
        const fd = new FormData();
        fd.set('adv', mode);
        const physical = form.get('myD20');
        if (physical) fd.set('myD20', physical);
        const r = readD20(fd);
        const total = r.kept + st.attack;
        const crit = r.kept === 20;
        const id = target.combatant || target.character;
        result.face = r.kept;
        result.total = total;
        result.formula = 'Ataque · d20 ' + r.kept;
        let verdict = null;
        let atkEv = null;
        if (id)
          verdict = await TableUI.resolveTarget(
            id,
            total,
            r.kept,
            'Ataque con ' + sp.name,
            crit,
            { rolls: r.rolls, dice: r.dice },
            { publicRoll: Boolean(options.publicRoll) },
          );
        else
          atkEv = await TableUI.shareRoll(
            {
              label: 'Ataque con ' + sp.name,
              total,
              rolls: r.rolls,
              dice: r.dice,
              boardOnly: true,
            },
            rollVisibility,
          );
        if (playFX) await waitForDice(verdict?.rollEvent || atkEv);
        const hit = r.kept !== 1 && verdict?.hit !== false;
        const tokId = target.token || target.id;
        if (hit) {
          anyHit = true;
          if (tokId) {
            hitTokenIds.push(tokId);
            hitRayIds.push(tokId);
          }
          if (verdict?.hit && (BoardSpells.forcedMove(sp.id)?.on === 'hit' || (away?.attack && hit)) && boardCast) {
            const runMove = () =>
              globalThis.BoardPlayer?.spellHit(
                TableUI.link()?.campaignId,
                boardCast,
                target.combatant ? { combatant: target.combatant } : { character: target.character },
                sp.id,
              ).catch(() => toast('No se pudo mover la figura en el tablero.'));
            if (playFX) pendingHits.push(runMove);
            else {
              const movement = runMove();
              if (away?.attack || sp.id === 'eldritch-blast') await movement;
            }
          }
        }
        const row =
          (target.name || 'Objetivo ' + (i + 1)) +
          ': ' +
          r.kept +
          ' ' +
          sign(st.attack) +
          ' = ' +
          total +
          (verdict
            ? (hit ? ' · impacta' : ' · falla') +
              (TableUI.showEnemyAC() && Number.isFinite(verdict.ac) ? ' vs. CA ' + verdict.ac : '')
            : hit
              ? ' · CA por confirmar'
              : ' · falla');
        if (!hit || !info.dice) {
          result.rows.push(row);
          continue;
        }
        consume('dmg');
        const rolled = damage(crit);
        const hex = Effects.attackRiders?.(state, { kind: 'spell', target: id })?.[0];
        let hexAdd = 0;
        if (hex?.checked) {
          const hexDice = roll(6, crit ? 2 : 1).map(v => ({ die: 6, v }));
          hexAdd = hexDice.reduce((n, d) => n + d.v, 0);
          rolled.dice = [...rolled.dice, ...hexDice];
          rolled.total += hexAdd;
        }
        const sharedDice = rolled.physicalDice ?? rolled.dice;
        const dmgEv = await TableUI.shareRoll(
          {
            label: 'Daño de ' + sp.name,
            total: rolled.total,
            rolls: rolled.dice.map(d => d.v),
            dice: sharedDice,
            ...spellDiceTypes(info, expression, crit, sharedDice),
            boardOnly: true,
          },
          rollVisibility,
        );
        if (playFX) await waitForDice(dmgEv);
        if (verdict?.hit) {
          session.crit = crit;
          session.hitTarget = id;
          session.attack = { total, natural: r.kept };
          session.hexAmount = hexAdd;
          await applySpellResult(formTargets, rolled.total, rolled.dice, session);
        }
        result.rows.push(
          row + ' · ' + rolled.total + ' ' + info.types + (hexAdd ? ` (+${hexAdd} necrótico de Maleficio)` : ''),
        );
      }
      if (playFX) {
        if (!anyHit) {
          const missPt = globalThis.Board?.missPoint
            ? Board.missPoint(placement)
            : RollDice.missPoint(placement.casterBase, placement.point, 0.7);
          playFX({ missPoint: missPt, hitTokens: [], hitRays: [] });
        } else if (placement?.rays) {
          playFX({ hitTokens: [...new Set(hitTokenIds)], hitRays: hitRayIds });
        } else {
          playFX();
        }
        for (const runMove of pendingHits) await runMove();
      }
    } else if (info.save && playFX) {
      if (info.dice) consume('dmg');
      const rolled = info.dice ? damage(false) : { total: 0, dice: [] };
      const sharedDice = rolled.physicalDice ?? rolled.dice;
      const expectedKeys = [];
      const keyToToken = new Map();
      for (const target of placement?.hits || []) {
        if (sp.id === 'scatter' && target.willing) continue;
        const key = saveKeyFor(target);
        if (!key) continue;
        const tok = target.token || target.id;
        expectedKeys.push(key);
        if (key !== 'self' && tok) keyToToken.set(key, tok);
      }
      const requestIds = new Set();
      let lastSaveEv = null;
      const waiter = RollDice.createSaveWaiter(expectedKeys, {
        timeoutMs: 25000,
        onUpdate: waitStatus => options.onProgress?.(result, { ...waitStatus, skip: () => waiter.skip() }),
      });
      const unwatch = TableUI.watchSaves?.(requestIds, ev => {
        if (ev.kind === 'creature-save-result') {
          const key = 'mon:' + ev.payload.targetId;
          const tok = keyToToken.get(key);
          if (tok && result.saves[tok])
            Object.assign(result.saves[tok], {
              pending: false,
              saved: ev.payload.success,
              roll: ev.payload.roll,
              total: ev.payload.total,
              damage: ev.payload.damage,
            });
          lastSaveEv = ev;
          waiter.mark(key);
        } else if (ev.kind === 'roll-response') {
          const key = 'pc:' + ev.payload.characterId;
          const tok = keyToToken.get(key);
          if (tok && result.saves[tok])
            Object.assign(result.saves[tok], {
              pending: false,
              saved: ev.payload.saved,
              roll: ev.payload.natural ?? ev.payload.rolls?.[0],
              total: ev.payload.total,
              damage: ev.payload.damage,
            });
          lastSaveEv = ev;
          waiter.mark(key);
        }
      });
      session.onRequestPosted = ev => {
        if (ev && typeof ev === 'object' && ev.id != null) {
          requestIds.add(ev.id);
          TableUI.rememberRequest?.(ev);
          unwatch?.replay?.(ev.id);
        }
      };
      session.selfSave = async request => {
        let modeChoice = RollDice.readDiceMode();
        if (!modeChoice && !document.getElementById('modal')?.open) modeChoice = await RollDice.askDiceMode(modal);
        if (modeChoice === 'physical') {
          TableUI.areaSave({ id: 0, payload: request }, true, {
            onResolved(save, ev) {
              result.rows.push(formatSelfSave(request, save));
              if (ev) lastSaveEv = ev;
              waiter.mark('self');
            },
          });
          return;
        }
        let heroic = false;
        if (state.heroicInspiration && !document.getElementById('modal')?.open && TableUI.askSaveInspiration)
          heroic = await TableUI.askSaveInspiration(request);
        const save = TableUI.resolveAreaSave(request, { silent: false, heroic });
        await save.done;
        if (TableUI.link()) {
          const ev = await TableUI.shareRoll(
            {
              label: 'Salvación contra ' + request.spell,
              rolls: save.rolls,
              dice: save.dice,
              natural: save.face,
              bonus: save.bonus,
              total: save.total,
              physical: false,
              boardOnly: true,
            },
            'all',
          );
          if (ev) lastSaveEv = ev;
        }
        result.rows.push(formatSelfSave(request, save));
        waiter.mark('self');
      };
      if (expectedKeys.length) options.onProgress?.(result, { ...waiter.status(), skip: () => waiter.skip() });
      await applySpellResult(formTargets, rolled.total, rolled.dice, session);
      try {
        const outcome = await waiter.promise;
        if (outcome.reason === 'all' && lastSaveEv) await waitForDice(lastSaveEv);
      } finally {
        unwatch?.();
      }
      result.total = info.dice ? rolled.total : null;
      result.dice = rolled.dice;
      result.die = rolled.dice[0]?.die;
      result.formula = info.dice ? (info.heal ? 'Curación' : info.types) : 'Salvaciones';
      options.onProgress?.(result, null);
      if (!info.dice && Object.keys(result.saves).length) result.rows.push('Salvaciones pedidas a la mesa');
      if (info.dice) {
        const dmgEv = await TableUI.shareRoll(
          {
            label: sp.name,
            total: rolled.total,
            rolls: rolled.dice.map(d => d.v),
            dice: sharedDice,
            ...spellDiceTypes(info, expression, false, sharedDice),
            bonus: mod,
          },
          rollVisibility,
        );
        await waitForDice(dmgEv);
      }
      playFX();
    } else if (info.dice || info.save) {
      if (info.dice) consume('dmg');
      const rolled = info.dice ? damage(false) : { total: 0, dice: [] };
      const sharedDice = rolled.physicalDice ?? rolled.dice;
      result.total = info.dice ? rolled.total : null;
      result.dice = rolled.dice;
      result.die = rolled.dice[0]?.die;
      result.formula = info.dice ? (info.heal ? 'Curación' : info.types) : 'Salvaciones';
      if (placement?.missiles)
        placement.missiles.forEach((dart, i) =>
          result.rows.push('Dardo ' + (i + 1) + ' · ' + dart.name + ' · ' + (rolled.dice[i].v + 1)),
        );
      if (info.heal) {
        for (const target of placement.hits)
          result.rows.push((target.name || 'Objetivo') + ' · +' + rolled.total + ' PG');
      }
      if (playFX) {
        if (info.dice) {
          const dmgEv = await TableUI.shareRoll(
            {
              label: sp.name,
              total: rolled.total,
              rolls: rolled.dice.map(d => d.v),
              dice: sharedDice,
              ...spellDiceTypes(info, expression, false, sharedDice),
              bonus: mod,
            },
            rollVisibility,
          );
          await waitForDice(dmgEv);
        }
        await applySpellResult(formTargets, rolled.total, rolled.dice, session);
        playFX();
      } else {
        await applySpellResult(formTargets, rolled.total, rolled.dice, session);
        if (!info.dice && Object.keys(result.saves).length) result.rows.push('Salvaciones pedidas a la mesa');
        if (info.dice)
          TableUI.shareRoll(
            {
              label: sp.name,
              total: rolled.total,
              rolls: rolled.dice.map(d => d.v),
              dice: sharedDice,
              ...spellDiceTypes(info, expression, false, sharedDice),
              bonus: mod,
            },
            rollVisibility,
          );
      }
    } else if (away && !away.save) {
      result.rows.push(
        away.blink
          ? 'Intermitencia activa · d20 al final de cada turno; volvés al inicio del siguiente.'
          : away.permanent
            ? 'Fuera del tablero · el DM puede traer las fichas de vuelta.'
            : 'Fuera del tablero mientras dure el conjuro.',
      );
    } else if (sp.id === 'hunters-mark' || sp.id === 'hex') {
      const hit = placement?.hits?.[0];
      if (hit) {
        commit('Objetivo marcado: ' + (hit.name || sp.name), s =>
          Effects.setMarkTarget(s, {
            targetId: hit.combatant || hit.character || hit.token || null,
            targetName: hit.name || '',
            tokenId: hit.token || null,
          }),
        );
      }
      result.rows.push(
        (hit?.name ? hit.name + ' · ' : '') +
          (sp.id === 'hunters-mark' ? '+1d6 en tus ataques con arma' : '+1d6 necrótico en tus impactos'),
      );
    } else if (isBuff(sp) && formTargets.getAll('who').length) {
      const names = await applyEffect(session, formTargets);
      for (const name of names)
        result.rows.push(name + (sp.id === 'bless' ? ' · +1d4 a ataques y salvaciones' : ' · efecto aplicado'));
    } else if (sp.id === 'counter' && options.reaction) {
      const known = options.enemyLevel != null && options.enemyLevel !== '';
      const enemy = Number(options.enemyLevel);
      if (!known || !Number.isInteger(enemy) || enemy < 0 || enemy > 9)
        result.rows.push('El DM confirma el nivel y resuelve la interrupción.');
      else if (enemy <= slot) result.rows.push('Interrupción automática · nivel ' + enemy);
      else {
        const ability = Classes.casting(caster(sp)).ability,
          bonus = st.mods[ability] || 0;
        const rollForm = new FormData();
        rollForm.set('adv', conditionMods(state, 'check', ability).mode);
        const r = readD20(rollForm),
          dc = 10 + enemy;
        result.face = r.kept;
        result.total = r.kept + bonus;
        TableUI.shareRoll({
          label: sp.name,
          total: result.total,
          rolls: r.rolls,
          dice: r.dice,
          boardOnly: true,
        });
        result.formula = 'Prueba · CD ' + dc;
        result.rows.push(
          'd20 ' +
            r.kept +
            ' ' +
            sign(bonus) +
            ' = ' +
            result.total +
            (result.total >= dc ? ' · interrumpe' : ' · falla'),
        );
      }
    } else
      result.rows.push(
        sp.id === 'misty-step'
          ? 'Destino confirmado'
          : sp.id === 'shield'
            ? '+5 CA hasta tu próximo turno'
            : 'Efecto aplicado',
      );
    return result;
  }
  function zoneRoll(sp, slot, types, override) {
    const rule = BoardSpells.zoneRule(sp.id);
    if (!rule) return null;
    const info = spellInfo(sp, slot);
    if (BoardSpells.movingEffect(sp.id) && sp.id !== 'cloudkill')
      return {
        caster: state.name,
        formula: { whirlwind: '10d6', tsunami: '6d10' }[sp.id] || '',
        types: 'contundente',
        ability: sp.id === 'whirlwind' ? 'dex' : 'str',
        dc: spellStats(sp).dc,
        half: ['whirlwind', 'tsunami'].includes(sp.id),
        castingMod: spellStats(sp).mods[Classes.casting(caster(sp)).ability] || 0,
      };
    if (sp.id === 'gust-of-wind')
      return { caster: state.name, formula: '', types: '', ability: 'str', dc: spellStats(sp).dc, half: false };
    if (sp.id === 'maelstrom')
      return {
        caster: state.name,
        formula: String(override || '6d6').replace(/\s+/g, ''),
        types: types || 'contundente',
        ability: 'str',
        dc: spellStats(sp).dc,
        half: false,
      };
    return {
      caster: state.name,
      formula: rule.travel ? '2d4' : String(override || info.dice || '').replace(/\s+/g, ''),
      types: types || info.types,
      ability: info.save || '',
      dc: spellStats(sp).dc,
      half: halfOnSave(sp),
    };
  }
  function boardDamageDice(expression, mod, { crit = false, physical = '', fixed = false, maxHeal = false } = {}) {
    if (physical !== '') {
      const n = Number(physical);
      if (!Number.isInteger(n) || n < 0 || n > 999) throw Error('Revisá la suma de tus dados.');
      return {
        total: Math.max(0, n + mod + flatDamage(expression)),
        dice: [],
        physicalDice: RollDice.physical(RollDice.groups(expression, crit ? 2 : 1), n),
      };
    }
    if (fixed && /^\d{1,3}$/.test(expression)) return { total: Number(expression) + mod, dice: [] };
    if (!damageFormula.test(expression)) throw Error('Escribí los dados como 2d8 o 3d4+3.');
    const groups = [...expression.matchAll(/(\d+)d(\d+)/g)].map(m => [Number(m[1]) * (crit ? 2 : 1), Number(m[2])]);
    if (groups.reduce((n, g) => n + g[0], 0) > 60 || groups.some(g => g[1] < 2 || g[1] > 1000))
      throw Error('Revisá la cantidad y el tamaño de los dados.');
    const dice = groups.flatMap(([n, die]) => (maxHeal ? Array(n).fill(die) : roll(die, n)).map(v => ({ die, v })));
    return {
      dice,
      total: Math.max(
        0,
        dice.reduce((n, d) => n + d.v, mod + flatDamage(expression)),
      ),
    };
  }
  function install() {
    // Al marcar uno más del límite, se desmarca el que estaba primero (con límite 1 funciona como elegir uno).
    globalThis.document?.addEventListener('change', e => {
      const box = e.target.closest?.('fieldset[data-max]');
      if (!box || e.target.name !== 'who' || !e.target.checked) return;
      const max = Number(box.dataset.max),
        on = [...box.querySelectorAll('input[name=who]:checked')].filter(x => x !== e.target);
      while (on.length >= max) on.shift().checked = false;
    });
    Object.assign(actions, {
      roll: e => {
        if (e.dataset.label === 'Iniciativa')
          return check(state, { type: 'initiative', id: '', bonus: Number(e.dataset.bonus) });
        d20({
          title: e.dataset.label,
          label: e.dataset.label,
          bonus: Number(e.dataset.bonus),
          kind: e.dataset.kind || 'check',
          ability: e.dataset.ability || '',
          parts: null,
        });
      },
      // Prueba de característica sin habilidad (Fuerza para empujar una puerta, Inteligencia para recordar…).
      'ability-check': e => check(state, { type: 'ability', id: e.dataset.ability }),
      'stonecunning-roll': () => {
        const bonus = Campaign.stonecunning(state);
        if (bonus === null) throw Error('Tu linaje seleccionado no concede Afinidad con la piedra.');
        d20({
          title: 'Afinidad con la piedra',
          label: 'Historia: origen de trabajos en piedra',
          bonus,
          kind: 'check',
          skill: 'history',
        });
      },
      'skill-roll': e => check(state, { type: 'skill', id: e.dataset.id }),
      'roll-save': e => check(state, { type: 'save', id: e.dataset.ability }),
      'concentration-roll': concentration,
      'death-roll': deathSave,
      'bonus-discard': e =>
        commit('Dado del DM descartado', s => {
          s.bonusDice = (s.bonusDice || []).filter(b => b.id !== e.dataset.id);
        }),
      'heroic-toggle': () =>
        commit(state.heroicInspiration ? 'Inspiración del DM usada' : 'Inspiración del DM anotada', s => {
          s.heroicInspiration = !s.heroicInspiration;
        }),
      'spell-roll': e => spell(spellById(e.dataset.id)),
      'spell-roll-attack': spellAttack,
      'spell-seek': () => {
        if (!spellSession || spellSession.sought) return;
        commit('Conjuro rastreador: ' + spellSession.sp.name, s => Metamagic.pay(s, 2, 'Conjuro rastreador'));
        spellSession.sought = true;
        spellSession.seek = true;
        document.querySelectorAll('#attack-log [data-action=spell-seek]').forEach(b => b.remove());
        spellAttack();
      },
      'spell-roll-damage': spellDamage,
      'spell-request-save': e => {
        const fd = new FormData(e.closest('form'));
        checkTargets(fd);
        if (!chosen(fd).length) throw Error('Elegí al menos un objetivo.');
        e.disabled = true;
        projectTargets(fd);
        applySpellResult(fd, 0)
          .then(note => logLine('Salvaciones pedidas' + note, 'damage'))
          .catch(err => {
            e.disabled = false;
            toast(err.message);
          });
      },
      'spell-apply-effect': () => applyEffect().catch(err => toast(err.message)),
    });
  }
  return {
    conditionMods,
    boardMods,
    d20,
    check,
    checkOptions,
    checkPicker,
    checkChoices,
    d20Fields,
    readD20,
    readBonus,
    spendBonus,
    bonusScope,
    diceText,
    spell,
    spellInfo,
    targetLimit,
    halfOnSave,
    spellStats,
    resolveBoardCast,
    zoneRoll,
    boardDamageDice,
    validateBoardRoll,
    rollable,
    install,
  };
})();
