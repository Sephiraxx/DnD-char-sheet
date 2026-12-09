/* Mesa de combate: opciones de la ficha actual y registro explícito de recursos. */
let combatTab = 'all',
  combatLevel = 'all',
  combatAllSpells = false;
const combatLabels = { action: 'Acción', bonus: 'Acción adicional', reaction: 'Reacción' };
const combatOptions = [
  {
    id: 'rapier',
    kind: 'action',
    name: 'Atacar con estoque',
    text: 'Un ataque cuerpo a cuerpo a 5 pies. Tirás d20 + DES + competencia; si impacta, 1d8 + DES perforante.',
    weapon: 'estoque',
  },
  {
    id: 'dagger',
    kind: 'action',
    name: 'Atacar con daga',
    text: 'Un ataque a 5 pies o arrojado a 20/60 pies. d20 + DES + competencia; daño 1d4 + DES perforante. A más de 20 pies, desventaja.',
    weapon: 'daga',
  },
  {
    id: 'dodge',
    kind: 'action',
    name: 'Esquivar',
    text: 'Hasta tu próximo turno: los ataques de criaturas que puedas ver tienen desventaja y tenés ventaja en salvaciones de DES. Se pierde si quedás incapacitado o tu velocidad baja a 0.',
  },
  {
    id: 'disengage',
    kind: 'action',
    name: 'Destrabarse',
    text: 'Tu movimiento no provoca ataques de oportunidad durante el resto de este turno.',
  },
  {
    id: 'dash',
    kind: 'action',
    name: 'Correr',
    text: 'Ganás movimiento adicional igual a tu velocidad actual durante este turno. Con velocidad 30 pies, añade 30 pies; aplicá terreno y condiciones en mesa.',
  },
  {
    id: 'help',
    kind: 'action',
    name: 'Ayudar',
    text: 'Das ventaja en la próxima prueba de un aliado para la tarea ayudada antes de tu siguiente turno. Para ayudar a atacar, el enemigo debe estar a 5 pies de vos; beneficia el primer ataque de tu aliado contra él antes de tu próximo turno.',
  },
  {
    id: 'hide',
    kind: 'action',
    name: 'Esconderse',
    text: 'Prueba de Sigilo. El DM determina si podés ocultarte según cobertura, visibilidad y circunstancias. Solo puede usarse como acción adicional si un rasgo te lo permite.',
  },
  {
    id: 'ready',
    kind: 'action',
    name: 'Preparar una acción',
    text: 'Elegí un desencadenante perceptible y una acción o movimiento. Antes del inicio de tu próximo turno podés usar tu reacción justo después del desencadenante. Para preparar un conjuro, usá el procedimiento con el DM: se lanza ahora, gasta su espacio y exige concentración.',
  },
  {
    id: 'object',
    kind: 'action',
    name: 'Usar un objeto',
    text: 'Usá esta acción si el objeto lo requiere o si necesitás una segunda interacción. Sacar un arma o abrir una puerta suele entrar en tu interacción gratuita. En 2014 beber una poción normalmente cuesta una acción.',
  },
  {
    id: 'inspired',
    kind: 'bonus',
    name: 'Dar Inspiración bárdica',
    text: 'Otra criatura que te oiga a 60 pies recibe tu dado. Lo suma a una prueba, ataque o salvación después de tirar el d20 y antes de conocer el resultado. Dura 10 minutos; solo un dado de Inspiración por criatura. No te lo podés dar a vos mismo.',
  },
  {
    id: 'unsettling',
    kind: 'bonus',
    name: 'Palabras perturbadoras',
    text: 'Gastás un uso de Inspiración y tirás su dado. Una criatura que veas a 60 pies resta ese resultado de su próxima salvación antes del inicio de tu siguiente turno. Es un rasgo: podés combinarlo con Sugestión u otro conjuro de una acción.',
    eloquence: true,
  },
  {
    id: 'opportunity',
    kind: 'reaction',
    name: 'Ataque de oportunidad',
    text: 'Cuando un enemigo que veas sale de tu alcance usando su movimiento, acción o reacción: un ataque cuerpo a cuerpo justo antes de salir. No se provoca por teletransporte ni por movimiento que no use esos recursos. Destrabarse lo evita.',
  },
  {
    id: 'release',
    kind: 'reaction',
    name: 'Resolver acción preparada',
    text: 'Cuando ocurra el desencadenante que elegiste, usás tu reacción para realizar la respuesta preparada. El registro no lanza automáticamente un conjuro preparado.',
  },
];
function combatOptionAllowed(o) {
  if (['inspired', 'unsettling'].includes(o.id) && Classes.id(state) !== 'bard') return false;
  if (o.weapon && state.classId) return false;
  if (o.eloquence && (state.level < 3 || state.subclass !== 'eloquence')) return false;
  if (o.weapon && !state.inventory.some(x => x.qty > 0 && x.name.toLowerCase().includes(o.weapon))) return false;
  if (o.id === 'release' && !Combat.data(state).effects.some(x => x.kind === 'ready')) return false;
  return true;
}
function combatReason(o) {
  let r = Combat.blocked(state, o.kind);
  if (r) return r;
  if (['inspired', 'unsettling'].includes(o.id)) {
    const d = R.stats(state);
    if (state.inspirationSpent === null) return 'Confirmá cuántos usos de Inspiración te quedan.';
    if (state.inspirationSpent >= d.inspirationMax) return 'No te quedan usos de Inspiración.';
  }
  return '';
}
function sheetButton(label, action, style = 'quiet', attrs = '') {
  return `<button type="button" class="ui-button ui-${style}" data-action="${action}" ${attrs}>${label}</button>`;
}
function sheetRule(name, content) {
  return `<span data-rule-source>${sheetButton('?', 'combat-rule', 'quiet ui-icon-button', `data-name="${esc(name)}" aria-label="Regla de ${esc(name)}" aria-haspopup="dialog"`)}<template>${content}</template></span>`;
}
function combatRow({ name, meta, impact = '', effect = '', reason = '', rule = '', action, spell = '' }) {
  const [label, key, attrs] = action;
  const favorite = spell && favoriteIds().includes(spell);
  const title = esc(name);
  return `<li class="ui-action-row">
    <div class="ui-action-name">${title}<small>${esc(meta)}</small></div>
    <div class="sheet-action-numbers"><span>${esc(impact)}</span><span>${effect}</span></div>
    <div class="ui-action-tools">
      ${spell ? sheetButton(UIIcons.html(favorite ? 'favorite' : 'unfavorite'), 'spell-fav', 'quiet ui-icon-button', `data-id="${esc(spell)}" aria-pressed="${favorite}" aria-label="Favorito: ${title}"`) : ''}
      ${sheetButton('?', spell ? 'combat-spell-info' : 'combat-rule', 'quiet ui-icon-button', `data-name="${title}"${spell ? ` data-id="${esc(spell)}"` : ''} aria-label="Regla de ${title}" aria-haspopup="dialog"`)}
      ${sheetButton(label, key, 'secondary', `${attrs || ''} ${reason ? 'disabled' : ''}`)}
    </div>
    ${reason ? `<small class="sheet-action-reason">${esc(reason)}</small>` : ''}
    ${rule ? `<template>${rule}</template>` : ''}
  </li>`;
}
function combatChoice(o) {
  const d = R.stats(state);
  const usesInspiration = ['inspired', 'unsettling'].includes(o.id);
  return combatRow({
    name: o.name,
    meta: usesInspiration
      ? '1 uso de Inspiración · d' + d.inspirationDie
      : o.kind === 'action' && !o.weapon
        ? 'Acción común'
        : combatLabels[o.kind],
    impact: o.weapon ? sign(d.mods.dex + d.prof) : '',
    reason: combatReason(o),
    rule: `<p>${o.text}</p>`,
    action: ['Elegir', 'combat-option', `data-id="${o.id}"`],
  });
}
function combatSpell(sp) {
  const stats = RollUI.spellStats(sp);
  const save = Object.entries(R.attrs).find(([, name]) => name === sp.saveAbility?.[0])?.[0];
  const payment = Combat.blockPayment(state, sp);
  return combatRow({
    name: sp.name,
    meta:
      (sp.blockAction ? 'Salvación' : sp.level ? 'Nv. ' + sp.level : 'Truco') +
      (payment ? ' · ' + payment.label : '') +
      (sp.concentration ? ' · Concentración' : '') +
      (state.extras.includes(sp.id) ? ' · Extra DM' : ''),
    impact: sp.attackKind?.length
      ? sign(stats.attack)
      : save
        ? save.toUpperCase() + ' CD ' + stats.dc
        : sp.id === 'magic-missile'
          ? 'Automático'
          : '',
    effect: esc(R.spellHeadline(state, sp).replace(/^A tu nivel \d+: /, '')),
    reason: Combat.spellBlock(state, sp),
    action: [sp.blockAction ? 'Usar' : sp.level ? 'Lanzar' : 'Usar truco', 'cast', `data-id="${esc(sp.id)}"`],
    spell: sp.id,
  });
}
function ongoingSpellActions() {
  const rows = [];
  const info = Effects.repeatInfo(state);
  if (info) {
    rows.push(
      combatRow({
        name: 'Calentar metal · repetir daño',
        meta: 'Conjuro en curso',
        effect: info.slot ? info.slot + 'd8 de daño de fuego' : 'Confirmá el nivel original',
        reason: Effects.repeatBlock(state),
        rule: `<p>${info.object ? 'Objeto: ' + esc(info.object) + '. ' : ''}Mismo objeto, sin gastar otro espacio ni reiniciar la concentración. El daño es automático. La salvación de CON permite soltar el objeto.</p>`,
        action: ['Repetir daño', 'effect-repeat-heat'],
      }),
    );
  }
  const mark = Effects.canMoveMark?.(state);
  if (mark) {
    rows.push(
      combatRow({
        name: mark.name + ' · mover',
        meta: mark.pendingMove ? 'Objetivo caído' : 'Conjuro en curso',
        effect: 'Elegir una nueva criatura como acción adicional (sin gastar espacio)',
        reason: Effects.moveMarkBlock(state),
        rule: '<p>Cuando la criatura marcada cae a 0 PG, podés usar tu acción adicional en un turno posterior para marcar una nueva criatura sin gastar otro espacio de conjuro.</p>',
        action: ['Mover la marca', 'effect-move-mark'],
      }),
    );
  }
  return rows;
}
// Vista compacta: todo lo del turno en una pantalla (preferencia de este dispositivo).
const COMPACT_KEY = 'dnd-combat-compact';
// Sin preferencia guardada, la vista acompaña el ancho de la ficha.
const combatViewport = typeof matchMedia === 'function' ? matchMedia('(max-width: 840px)') : null;
function combatCompactOn() {
  const phone = combatViewport?.matches ?? false;
  try {
    const saved = localStorage.getItem(COMPACT_KEY);
    return saved === null ? phone : saved === '1';
  } catch {
    return phone;
  }
}
// Elecciones pendientes, dichas una por una (no un «revisá conjuros y rasgos» para todos).
function pendingBanner() {
  if (!state.classId) return '';
  const tasks = Classes.tasks(state);
  if (!tasks.length) return '';
  const label = tasks.length === 1 ? 'Falta una elección' : 'Faltan ' + tasks.length + ' elecciones';
  return `<div class="sheet-pending"><p class="sheet-meta">${UIIcons.html('warning')} ${label}<span class="visually-hidden">: ${tasks.map(esc).join(' · ')}</span></p>${sheetButton('Completar ficha', 'class-open')}</div>`;
}
// Solo se muestran las secciones de conjuros a quien tiene conjuros, espacios o pacto.
function combatHasMagic(d, all) {
  return all.length > 0 || d.slots.some(Boolean) || !!d.pact;
}
function favoriteIds() {
  return state.favorites || [];
}
// Velocidad del turno: base (o forma salvaje) menos la armadura pesada, con carga y agotamiento.
function combatSpeedInfo() {
  const base = state.wildShape
    ? Companions.vitals(state).speed
    : Math.max(0, R.stats(state).speed - (state.equipmentDefense ? Equipment.defense(state).speedPenalty : 0));
  return R.speedInfo(state, base);
}
function combatSpeed() {
  return combatSpeedInfo().speed;
}
// Agotamiento: nivel 0–6 con − / + y lo que aplica cada nivel.
function ammoBanner() {
  if (Combat.data(state).active) return '';
  const r = Attacks.ammoRecovery(state);
  if (!r.length) return '';
  const back = r.reduce((t, x) => t + x.back, 0);
  return `<div class="banner"><p><b>Munición gastada:</b> ${esc(r.map(x => `${x.used} de ${x.name}`).join(', '))}. Con un minuto de búsqueda recuperás la mitad: <b>${back}</b>.</p><div class="actions">${button('Recuperar ' + back, 'ammo-recover', '', 'data-keep="1"')}${button('No recuperar', 'ammo-recover', 'secondary', 'data-keep="0"')}</div></div>`;
}
function deathControls(manual = false) {
  if (state.hp !== 0) return '';
  if (Combat.dead(state))
    return `<section class="banner"><b>Personaje muerto.</b> ${button('Resucitar', 'death-revive')}</section>`;
  if (Combat.stable(state)) return '<section class="banner"><b>Estable a 0 PG.</b></section>';
  return `<section class="banner"><p><b>A 0 PG.</b> Salvaciones de muerte: ${state.death.success}/3 éxitos · ${state.death.failure}/3 fallos.</p><div class="actions">${button('Tirar salvación de muerte', 'death-roll', '')}${manual ? button('Éxito', 'death', 'secondary', 'data-kind="success"') + button('Fallo', 'death', 'secondary', 'data-kind="failure"') : ''}${button('Estabilizar', 'death-stabilize')}${button('Reiniciar', 'death-reset')}</div></section>`;
}
function ritualControls() {
  return state.ritualCasting
    ? `<section class="banner"><p>Ritual en curso: <b>${esc(spellName(state.ritualCasting))}</b>. Completalo cuando termine el tiempo de lanzamiento.</p><div class="actions">${button('Completar ritual', 'ritual-complete', '')}${button('Interrumpir', 'concentration-end')}</div></section>`
    : '';
}
const CONDITIONS = [
  'Derribado',
  'Asustado',
  'Hechizado',
  'Envenenado',
  'Incapacitado',
  'Inconsciente',
  'Agarrado',
  'Restringido',
  'Cegado',
  'Ensordecido',
  'Paralizado',
  'Aturdido',
  'Invisible',
  'Petrificado',
];
function combatPoolRow(name, max, used, pip, edit, attrs, note = '', help = '') {
  const count = used == null ? '—' : max === 999 ? '∞' : Math.max(0, max - used) + ' / ' + max;
  const label = esc(name);
  const pips =
    max <= 6 && used != null
      ? `<div class="ui-pips" role="group" aria-label="${label}">${Array.from({ length: max }, (_, i) => {
          const ready = i >= used;
          const action = typeof pip === 'function' ? pip(ready) : pip;
          return `<button type="button" class="ui-pip" data-action="${action}" ${attrs} data-pip="${i}" ${typeof pip === 'function' ? 'data-pip-controlled' : ''} aria-pressed="${ready}" aria-label="${label}: ${ready ? 'gastar un uso' : 'recuperar un uso'} (${i + 1})"></button>`;
        }).join('')}</div>`
      : '';
  const adjust = sheetButton(count, edit, 'quiet ui-count', `${attrs} aria-label="Ajustar ${label} (${count})"`);
  return `<div class="sheet-resource"><div><strong>${label}</strong>${note ? `<small class="sheet-meta">${esc(note)}</small>` : ''}${help}</div><div class="sheet-resource-controls">${adjust}${pips}</div></div>`;
}
function combatResources(d) {
  const isWarlock = Classes.id(state) === 'warlock';
  const pool = (name, type, index = '', note = '', help = '') =>
    combatPoolRow(
      name,
      poolMax(state, type, index),
      poolValue(state, type, index),
      'pip',
      'pool-edit',
      `data-type="${type}" data-index="${esc(index)}"`,
      note,
      help,
    );
  const help = (name, topic) =>
    sheetButton('?', 'combat-help', 'quiet ui-icon-button', `data-topic="${topic}" aria-label="Sobre ${name}"`);
  return [
    ...d.slots.flatMap((max, i) =>
      max ? [pool(isWarlock ? 'Pacto mágico · nivel ' + (i + 1) : 'Espacios de nivel ' + (i + 1), 'slot', i)] : [],
    ),
    d.pact ? pool('Pacto mágico · nivel ' + d.pact.level, 'pact', '', 'Descanso corto o largo') : '',
    Classes.id(state) === 'bard'
      ? pool(
          'Inspiración bárdica · d' + d.inspirationDie,
          'inspiration',
          '',
          state.level >= 5 ? 'Descanso corto o largo' : 'Descanso largo',
          help('Inspiración bárdica', 'inspiration'),
        )
      : '',
    ...Classes.resources(state).map(r => {
      const control = r.id === 'rage' && state.raging ? sheetButton('Terminar furia', 'class-rage-end') : '';
      return combatPoolRow(
        r.name,
        r.max,
        Classes.spent(state, r),
        'combat-class-pip',
        'class-resource-edit',
        `data-id="${esc(r.id)}"`,
        'Descanso ' + (r.reset === 'short' ? 'corto o largo' : 'largo'),
        control,
      );
    }),
    !state.block &&
      pool(
        'Dados de Golpe',
        'hd',
        '',
        d.hitDiceSet.map(x => x.count + 'd' + x.die).join(' + '),
        help('Dados de Golpe', 'hd'),
      ),
    MagicUI.pills(combatPoolRow),
    state.level >= 6 && state.subclass === 'eloquence' ? pool('Discurso universal', 'universal') : '',
    state.level >= 14 && state.subclass === 'eloquence' ? pool('Inspiración contagiosa', 'infectious') : '',
    ...state.extraResources.map(x => pool(x.name, 'extra', x.id)),
  ]
    .filter(Boolean)
    .join('');
}
function statBlockHeader() {
  const b = state.block,
    st = R.stats(state),
    defenses = Defenses.of(state);
  const rows = (values, labels) => values.map(([key, value]) => `${labels[key]} ${sign(value)}`).join(', ');
  const field = (label, value) => (value ? `<div><dt>${label}</dt><dd>${esc(value)}</dd></div>` : '');
  const skills = Object.fromEntries(R.skills.map(([id, name]) => [id, name]));
  return `<header class="ui-section sheet-section stat-block">
    <h2 class="ui-heading">Bloque de estadísticas</h2>
    <p class="sheet-meta">${esc(b.size)} · ${esc(b.type)} · ${esc(b.align)} · VD ${esc({ 0.125: '1/8', 0.25: '1/4', 0.5: '1/2' }[b.cr] ?? b.cr)}</p>
    <dl class="ui-medals sheet-medals stat-block-vitals" style="--ui-columns:3">
      <div class="ui-medal"><dt>CA</dt><dd class="ui-medal-face"><b>${st.ac}</b></dd>${b.acNote ? `<dd><small>${esc(b.acNote)}</small></dd>` : ''}</div>
      <div class="ui-medal"><dt>PG</dt><dd class="ui-medal-face"><b>${state.hp ?? st.maxHP}</b></dd><dd><small>de ${st.maxHP}${b.hd ? ' · ' + esc(b.hd) : ''}</small></dd></div>
      <div class="ui-medal"><dt>Velocidad</dt><dd class="ui-medal-face"><b>${st.speed}</b></dd><dd><small>pies</small></dd></div>
    </dl>
    <dl class="sheet-part-facts">
      ${field('Movimiento', Homebrew.moveText(b.speed))}
    </dl>
    <dl class="ui-medals sheet-medals" aria-label="Características" style="--ui-columns:6">
      ${Object.entries(R.attrs)
        .map(
          ([id, name]) =>
            `<div class="ui-medal"><dt><abbr title="${esc(name)}">${esc(name.slice(0, 3).toUpperCase())}</abbr></dt><dd class="ui-medal-face">${R.scores(state)[id]}</dd><dd>${sign(st.mods[id])}</dd></div>`,
        )
        .join('')}
    </dl>
    <dl class="sheet-part-facts">
      ${field(
        'Salvaciones',
        rows(
          Object.keys(R.attrs).map(id => [id, R.saveBonus(state, id)]),
          R.attrs,
        ),
      )}
      ${field('Habilidades', rows(Object.entries(b.skills), skills))}
      ${field('Sentidos', [b.senses, 'Percepción pasiva ' + R.passive(state, 'perception')].filter(Boolean).join(' · '))}
      ${field('Idiomas', b.lang)}
      ${field('Resistencias', [...defenses.resist.keys()].map(Defenses.label).join(', ') + (defenses.magicBypass ? ' (el daño físico mágico ignora estas resistencias)' : ''))}
      ${field('Inmunidades', [...defenses.immune.keys()].map(Defenses.label).join(', '))}
      ${field('Vulnerabilidades', [...defenses.vulnerable.keys()].map(Defenses.label).join(', '))}
      ${field('Inmunidades a estados', defenses.conditions.map(Defenses.conditionLabel).join(', '))}
    </dl>
  </header>`;
}
function blockTraits() {
  return (
    Object.entries({
      traits: 'Rasgos',
      bonus: 'Acciones adicionales',
      reactions: 'Reacciones',
      legendary: 'Acciones legendarias',
    })
      .filter(([key]) => state.block[key].length)
      .map(([key, title]) =>
        sheetSection(
          title,
          state.block[key]
            .map(([name, text]) => `<div class="feature"><h3>${esc(name)}</h3><p>${esc(text)}</p></div>`)
            .join(''),
        ),
      )
      .join('') || sheetSection('Rasgos', '<p class="sheet-meta">Sin rasgos registrados.</p>')
  );
}
function combatVitals(d, v, magic) {
  const speed = combatSpeedInfo();
  const armor = state.equipmentDefense && !state.wildShape ? Equipment.defense(state).armor : null;
  const medal = (label, value, caption, attrs = '') =>
    `<div class="ui-medal"><dt>${label}</dt><dd class="ui-medal-face" ${attrs}>${value}</dd><dd><small>${esc(caption)}</small></dd></div>`;
  return `<div class="sheet-vitals">
    <button type="button" class="ui-hp sheet-hp" data-action="combat-hp" aria-haspopup="dialog" ${v.hp !== null && v.hp <= v.maxHP / 4 ? 'data-low="true"' : ''}>
      <span class="sheet-hp-top"><span class="sheet-hp-number">${v.hp ?? '—'}<small> / ${v.maxHP} ${state.wildShape ? 'PG bestia' : 'PG'}</small></span><span class="sheet-temp">${state.temp ? '+' + state.temp + ' temp.' : ''}</span></span>
      <meter class="ui-hp-bar" min="0" max="${v.maxHP}" value="${v.hp ?? 0}" aria-hidden="true"></meter><span class="sheet-meta">Daño / Curación</span>
    </button>
    <dl class="ui-medals sheet-medals" aria-label="Vitales de combate" style="--ui-columns:${magic ? 5 : 4}">
      ${medal('<abbr title="Clase de armadura">CA</abbr>', `<b>${v.ac}</b>`, state.block ? state.block.acNote : state.wildShape ? 'bestia' : armor?.name || (state.equipmentDefense ? 'sin armadura' : 'armadura'))}
      ${medal('Inic.', sheetButton(`<b>${sign(d.initiative)}</b>`, 'roll', 'quiet', `data-bonus="${d.initiative}" data-label="Iniciativa" aria-label="Tirar iniciativa"`), 'iniciativa')}
      ${magic ? medal('<abbr title="Clase de dificultad">CD</abbr>', `<b>${d.dc}</b>`, 'conjuros') : ''}
      ${medal('Vel.', `<b>${speed.speed}${speed.notes.length ? '*' : ''}</b>`, 'pies', `title="${esc(speed.notes.join(' · '))}"`)}
      ${medal('Pasiva', `<b>${R.passive(state, 'perception')}</b>`, 'percepción')}
    </dl>
  </div>${speed.notes.length ? `<p class="sheet-meta">Velocidad: ${esc(speed.notes.join(' · '))}.</p>` : ''}`;
}
const CONDITION_RULES = {
  Derribado:
    'Solo podés arrastrarte hasta que te levantes. Atacás con desventaja. Los ataques contra vos tienen ventaja a 5 pies o menos y desventaja desde más lejos.',
  Asustado:
    'Mientras veas la fuente del miedo, tenés desventaja en ataques y pruebas de característica. No podés acercarte voluntariamente.',
  Hechizado:
    'No podés atacar ni dañar a quien te hechizó. Esa criatura tiene ventaja en pruebas de interacción social con vos.',
  Envenenado: 'Tenés desventaja en ataques y pruebas de característica.',
  Incapacitado: 'No podés usar acciones ni reacciones. Perdés la concentración.',
  Inconsciente:
    'Quedás incapacitado, no te movés ni hablás y no percibís el entorno. Soltás lo que sostenés y caés derribado. Fallás salvaciones de FUE y DES. Los ataques contra vos tienen ventaja y los impactos desde 5 pies o menos son críticos.',
  Agarrado: 'Tu velocidad es 0. Termina si quien te agarra queda incapacitado o si salís de su alcance.',
  Restringido: 'Tu velocidad es 0. Atacás y salvás DES con desventaja. Los ataques contra vos tienen ventaja.',
  Cegado:
    'No podés ver y fallás pruebas que requieren la vista. Atacás con desventaja y los ataques contra vos tienen ventaja.',
  Ensordecido: 'No podés oír y fallás las pruebas que requieren el oído.',
  Paralizado:
    'Quedás incapacitado, no te movés ni hablás y fallás salvaciones de FUE y DES. Los ataques contra vos tienen ventaja y los impactos desde 5 pies o menos son críticos.',
  Aturdido:
    'Quedás incapacitado, no te movés y apenas podés hablar. Fallás salvaciones de FUE y DES. Los ataques contra vos tienen ventaja.',
  Invisible:
    'No te pueden ver sin magia o un sentido especial. Podés ocultarte como si estuvieras en oscuridad densa. Atacás con ventaja y los ataques contra vos tienen desventaja.',
  Petrificado:
    'Te convertís en materia sólida, quedás incapacitado y fallás salvaciones de FUE y DES. Los ataques contra vos tienen ventaja. Resistís todo daño y sos inmune al veneno y a las enfermedades.',
};
function combatConditions() {
  const level = R.exhaustion(state);
  return (
    UIDialog.section(
      `<h3>Condiciones</h3><div class="dialog-conditions">${CONDITIONS.map(
        name =>
          `<div class="dialog-spread"><button type="button" class="ui-chip" data-action="condition" data-condition="${name}" aria-pressed="${state.conditions.includes(name)}">${name}</button>${UIDialog.help(name, CONDITION_RULES[name])}</div>`,
      ).join('')}</div>`,
    ) +
    UIDialog.section(`<div class="dialog-spread"><h3>Agotamiento</h3>${UIDialog.help('Agotamiento', 'Los efectos de cada nivel se acumulan. Un descanso largo con comida y bebida baja un nivel.')}</div>
      <div class="ui-pips" role="group" aria-label="Nivel de agotamiento">${Array.from(
        { length: 7 },
        (_, n) =>
          `<button type="button" class="ui-pip dialog-pip" data-action="exhaustion" data-level="${n}" aria-label="Agotamiento ${n}" ${n === level || (n > 0 && n < level) ? 'data-filled' : ''} aria-current="${n === level}">${n}</button>`,
      ).join('')}</div>
      <p class="dialog-result" aria-live="polite">Nivel ${level} · ${esc(R.exhaustionEffects(state).join(' · ') || 'Sin agotamiento')}</p>`)
  );
}
function concentrationActions(c) {
  if (!state.concentration) return '<p>Ningún conjuro activo.</p>';
  return `<div class="dialog-spread"><h3>${esc(spellName(state.concentration))}</h3>${UIDialog.help('Concentración', 'Cuando recibís daño, tirá una salvación de Constitución por cada fuente. La CD es 10 o la mitad del daño, lo que sea mayor. Si quedás incapacitado, perdés la concentración.')}</div>
    ${
      c.checks.length
        ? `<div class="concentration-alert"><b>Salvación pendiente: CON ${sign(R.saveBonus(state, 'con'))} contra CD ${c.checks[0]}</b>${UIDialog.note('Una salvación por cada fuente de daño. Pendientes: ' + c.checks.length + '. No gasta reacción.')}
      <div class="dialog-cluster">${sheetButton('Tirar salvación', 'concentration-roll', 'primary')}${sheetButton('La superé', 'combat-concentration-pass')}${sheetButton('Fallé', 'combat-concentration-fail', 'danger')}</div></div>`
        : ''
    }
    <div>${sheetButton('Terminar concentración', 'concentration-end', 'secondary')}</div>`;
}
function combatContext(c) {
  const n = R.exhaustion(state);
  const focus = state.concentration ? spellName(state.concentration) : 'Sin concentración';
  const check = state.concentration && c.checks.length;
  return `<div class="ui-filters sheet-context">
    <button type="button" class="ui-chip sheet-focus-chip" data-action="combat-focus" aria-haspopup="dialog">${UIIcons.html(check ? 'warning' : 'cast')}${check ? 'Salvación de concentración · CD ' + c.checks[0] : `${state.concentration ? '<span class="sheet-wide-label">Concentración · </span>' : ''}${esc(focus)}`}</button>
    ${sheetButton('<span class="sheet-wide-label">Condiciones</span><span class="sheet-phone-label">Estados</span>', 'combat-conditions', 'quiet', 'aria-haspopup="dialog" aria-label="Condiciones"')}
    ${state.conditions.map(x => sheetButton(esc(x) + ' ×', 'condition', 'secondary', `data-condition="${esc(x)}" aria-label="Quitar ${esc(x)}"`)).join('')}
    ${n ? `<button type="button" class="ui-chip" data-action="combat-conditions" aria-haspopup="dialog">${UIIcons.html('warning')} Agotamiento ${n}</button>` : ''}
    ${state.block ? '' : sheetButton(UIIcons.html(state.heroicInspiration ? 'favorite' : 'unfavorite') + '<span>Inspiración<span class="sheet-wide-label"> del DM</span></span>', 'heroic-toggle', 'quiet sheet-inspiration', `aria-pressed="${Boolean(state.heroicInspiration)}" aria-label="Inspiración del DM" title="Ventaja en una tirada. Se gasta al usarla."`)}
  </div>`;
}
const combatShortLabels = { action: 'Acción', bonus: 'Adicional', reaction: 'Reacción' };
function combatTurnBar(c) {
  const on = c.active && c.onTurn;
  return `<div class="sheet-turn" aria-label="Seguimiento del turno"><div class="ui-segment" role="group" aria-label="Disponibilidad de acciones">
    ${Object.entries(combatShortLabels)
      .map(([kind, label]) => {
        const used = kind === 'reaction' ? state.reactionUsed : c[kind];
        const title =
          typeof used === 'string' ? used : c.active && !on && kind !== 'reaction' && !used ? 'Esperando tu turno' : '';
        return sheetButton(
          `${label}<small>${used ? 'Usada' : 'Libre'}</small>`,
          'combat-tab',
          'quiet',
          `data-tab="${kind}" aria-pressed="${combatTab === kind}" ${title ? `title="${esc(title)}"` : ''}`,
        );
      })
      .join('')}
    </div>${sheetButton(
      `<span class="sheet-wide-label">${on ? 'Terminar turno' : 'Iniciar turno'}</span><span class="sheet-phone-label">${on ? 'Terminar' : 'Iniciar'}</span>`,
      on ? 'combat-end' : 'turn',
      'primary',
      `data-turn-trigger aria-label="${on ? 'Terminar turno' : 'Iniciar turno'}"`,
    )}</div>`;
}
function combatActions(all, compact) {
  const options = combatOptions.filter(combatOptionAllowed);
  const common = options.filter(o => o.kind === 'action' && !o.weapon);
  const head =
    '<li class="ui-action-head" aria-hidden="true"><span>Nombre</span><div class="sheet-action-numbers"><span>Impacto / CD</span><span>Daño o efecto</span></div><span></span></li>';
  const ordered = all.slice().sort((a, b) => a.level - b.level || a.name.localeCompare(b.name, 'es'));
  const showFavorites = compact && favoriteIds().length && !combatAllSpells;
  const spells = ordered.filter(sp => !showFavorites || favoriteIds().includes(sp.id));
  const inTab = sp => combatTab === 'all' || Combat.kind(sp) === combatTab;
  const levels = [
    ...new Set([...R.stats(state).slots.flatMap((max, i) => (max ? [i + 1] : [])), ...ordered.map(sp => sp.level)]),
  ].sort((a, b) => a - b);
  const labels = state.block ? { ...combatShortLabels, legendary: 'Legendaria' } : combatShortLabels;
  const rows = Object.entries(labels).map(([kind, label]) => {
    const choices = [
      ...AttackUI.choices(kind, combatRow),
      ...(state.block ? [] : PartyUI.combatAbilities(kind, combatRow)),
      ...options.filter(o => o.kind === kind && (kind !== 'action' || o.weapon)).map(combatChoice),
      ...spells
        .filter(sp => Combat.kind(sp) === kind && (combatLevel === 'all' || sp.level === Number(combatLevel)))
        .map(combatSpell),
      ...(kind === 'bonus' ? ongoingSpellActions() : []),
    ];
    return { kind, label, choices, count: choices.length + (kind === 'action' ? common.length : 0) };
  });
  const filters = [{ kind: 'all', label: 'Todos' }, ...rows];
  const active = rows.filter(x => combatTab === 'all' || x.kind === combatTab);
  const extraSpells =
    combatTab === 'all'
      ? spells.filter(
          sp => Combat.kind(sp) === 'special' && (combatLevel === 'all' || sp.level === Number(combatLevel)),
        )
      : [];
  const countInTab = ordered.filter(inTab).length;
  return `<div class="sheet-filter-bar"><div class="ui-filters sheet-filters" role="group" aria-label="Filtrar acciones">${filters.map(({ kind, label, count }) => `<button type="button" class="ui-chip" data-action="combat-tab" data-tab="${kind}" aria-pressed="${combatTab === kind}">${label}${count == null ? '' : ` <span class="ui-count">(${count})</span>`}</button>`).join('')}</div>
    ${countInTab ? `<details class="sheet-spell-filters" data-combat-detail="spell-filters"${combatLevel !== 'all' ? ' open' : ''}><summary class="ui-button ui-quiet">${UIIcons.html('chevron')} Conjuros</summary><div class="ui-filters" role="group" aria-label="Nivel de conjuro">${[['all', 'Todos los niveles'], ...levels.map(level => [level, level ? 'Nv. ' + level : 'Trucos'])].map(([level, label]) => `<button type="button" class="ui-chip" data-action="combat-level" data-level="${level}" aria-pressed="${String(level) === combatLevel}">${label}</button>`).join('')}${compact && favoriteIds().length ? sheetButton(combatAllSpells ? 'Solo favoritos' : 'Todos los conjuros', 'combat-all-spells') : ''}</div></details>` : ''}</div>
    <ul class="ui-action-list sheet-actions" aria-label="Acciones de combate">${head}${active.map(x => x.choices.join('')).join('')}${extraSpells.map(combatSpell).join('')}</ul>
    ${active.every(x => !x.choices.length) && !extraSpells.length ? '<p class="sheet-meta">No hay opciones para este filtro.</p>' : ''}
    ${active.some(x => x.kind === 'action') ? `<details class="sheet-common" data-combat-detail="common"><summary class="ui-button ui-quiet">${UIIcons.html('chevron')} Acciones comunes</summary><ul class="ui-action-list sheet-actions" aria-label="Acciones comunes">${common.map(combatChoice).join('')}</ul></details>` : ''}`;
}
function combatOngoing(c) {
  const effects = Effects.list(state);
  const count = effects.length + c.effects.length + (state.bonusDice || []).length;
  return `<details class="sheet-extra" id="combat-ongoing" data-combat-detail="ongoing" ${count ? 'open' : ''}>
    <summary>En curso${count ? ' · ' + count : ''}</summary>
    ${(state.bonusDice || []).length ? `<h4>Dados del DM</h4>${state.bonusDice.map(b => `<div class="effect-note"><b>d${b.die}${b.reason ? ' · ' + esc(b.reason) : ''}</b><p>Para ${esc(RollUI.bonusScope(b))}. Se ofrece al tirar.</p>${sheetButton('Descartar', 'bonus-discard', 'secondary', `data-id="${esc(b.id)}"`)}</div>`).join('')}` : ''}
    <div class="sheet-section-head"><h4>Efectos con duración</h4>${sheetButton('Agregar', 'effect-new')}</div>
    ${effects.length ? effects.map(x => `<div class="effect-note"><b>${esc(x.name)}</b><p>${esc(Effects.remaining(x))}${x.concentration ? ' · concentración' : ''}${x.from === 'dm' ? ' · del DM' : ''}</p>${sheetButton(x.spell === 'shillelagh' ? 'Soltar arma' : 'Terminar', 'effect-end', 'secondary', `data-id="${esc(x.id)}"`)}</div>`).join('') : '<p class="sheet-meta">Los conjuros con duración se anotan al lanzarlos y descuentan una ronda al empezar tu turno.</p>'}
    ${c.effects.length ? `<h4>Efectos que recordar</h4>${c.effects.map(x => `<div class="effect-note"><b>${esc(x.target)}</b><p>${x.kind === 'inspired' ? 'Inspiración: d' + x.value + ' · 10 minutos' : x.kind === 'unsettling' ? 'Resta ' + x.value + ' a la próxima salvación · hasta tu próximo turno' : x.kind === 'advantage' ? 'Silvery Barbs: ventaja en la próxima prueba, ataque o salvación · 1 minuto' : 'Acción preparada · hasta tu próximo turno'}</p>${sheetButton('Usado / terminado', 'combat-effect-remove', 'secondary', `data-id="${esc(x.id)}"`)}</div>`).join('')}` : ''}
  </details>`;
}
function combatCompact({ drawer = false } = {}) {
  return combatLayout(true, drawer);
}
function combatView() {
  return combatCompactOn() ? combatCompact() : combatLayout(false);
}
function combatLayout(compact, drawer = false) {
  const d = R.stats(state),
    v = Companions.vitals(state, d),
    c = Combat.data(state);
  const spells = [...new Set(Classes.usable(state))].map(spellById).filter(Boolean);
  const magic = combatHasMagic(d, spells);
  const recharge = Combat.pendingRecharge(state);
  const companions = CompanionsUI.combat();
  const needsConfirmation =
    !state.hpConfirmed ||
    state.hp === null ||
    (Classes.id(state) === 'bard' && state.inspirationSpent === null) ||
    d.slots.some((max, i) => max && state.slotsSpent[i] === null) ||
    Classes.resources(state).some(r => Classes.spent(state, r) === null);
  return `<div class="sheet-combat${compact ? ' sheet-combat-compact' : ''}${drawer ? ' sheet-combat-drawer' : ''}">
    <div class="sheet-view-head"><h1 class="ui-heading">${drawer ? 'Combate de ' + esc(state.name) : 'Combate'}</h1><small class="sheet-phase sheet-meta" role="status" data-active="${c.active}">${c.active ? (c.onTurn ? 'Tu turno' : 'Turno ajeno') + ' · ' + c.turn : 'Fuera de combate'}</small></div>
    <div class="sheet-columns">
      <div class="sheet-primary">
        ${state.block && !drawer ? statBlockHeader() : ''}
        ${combatVitals(d, v, magic)}${combatContext(c)}
        ${deathControls(true)}${ritualControls()}${ammoBanner()}
        ${needsConfirmation ? `<div class="sheet-pending"><p class="sheet-meta">Recursos sin confirmar.</p>${sheetButton('Ajustar recursos', 'resources')}</div>` : ''}
        ${state.wildShape ? `<div class="sheet-combat-cards stack">${companions}</div>` : ''}
        <section class="ui-section sheet-section" aria-label="Acciones">
          <h2 class="ui-heading">Acciones</h2>${combatTurnBar(c)}
          ${recharge.map(sp => `<p>${esc(sp.name)} · ${sheetButton('Tirar recarga', 'block-recharge', 'secondary', `data-id="${esc(sp.id)}"`)}</p>`).join('')}
          ${combatActions([...spells, ...Combat.blockActions(state)], compact)}
          <div class="sheet-cluster sheet-action-links">${sheetButton('Otra opción del DM', 'combat-custom')}${magic && !state.block ? sheetButton('Gestionar conjuros', 'spell-manage') : ''}</div>
        </section>
        <div class="sheet-combat-cards stack">${SubclassUI.statesCard()}${state.wildShape ? '' : companions}${Cannon.card()}</div>
      </div>
      <aside class="sheet-side" aria-label="Recursos y atajos">
        <section class="ui-section sheet-section sheet-section-first" aria-label="Recursos">
          <div class="sheet-section-head"><h2 class="ui-heading">Recursos</h2>${sheetButton('Ajustar', 'resources')}</div>
          <div class="sheet-resource-list">${combatResources(d)}</div>
          <div class="sheet-cluster sheet-quick">${state.block ? '' : sheetButton(UIIcons.html('rest') + ' Descanso corto', 'short-rest')}${sheetButton(UIIcons.html('moon') + ' Descanso largo', 'long-rest')}</div>
        </section>
        <section class="ui-section sheet-section" aria-label="Tiradas">
          <h2 class="ui-heading">Tiradas</h2><div class="sheet-quick">${drawer ? '' : sheetButton(UIIcons.html('table') + ' Pruebas y salvaciones', 'board-check', 'quiet', 'aria-label="Tiradas · Pruebas y salvaciones"')}${sheetButton(UIIcons.html('dice') + ' Tirar dados', 'dice')}</div>
        </section>
        ${pendingBanner()}
        ${combatOngoing(c)}
        <details class="sheet-extra" data-combat-detail="options"><summary>Opciones de combate</summary>
          ${magic ? '<p>Los trucos no gastan espacios. El filtro indica el nivel del conjuro. Al lanzarlo elegís qué nivel de espacio gastar.</p><p>Si lanzás un conjuro de acción adicional, los otros conjuros de ese turno solo pueden ser trucos de una acción. En el turno de otra criatura podés volver a lanzar una reacción si te queda disponible.</p>' : ''}
          <p>Los pips ajustan recursos manualmente. «Elegir» y «Lanzar» registran el uso de la acción y su recurso.</p>
          <div class="sheet-cluster">${sheetButton('Dados y siglas', 'rules-help')}${state.block ? '' : sheetButton('Descansar', 'rest')}${drawer ? '' : sheetButton(compact ? 'Vista completa' : 'Vista compacta', 'combat-compact')}${c.onTurn && c.active ? sheetButton('Reiniciar turno', 'turn') : ''}${c.active ? sheetButton('Salir de combate', 'combat-finish') : ''}</div>
        </details>
        ${typeof Metamagic !== 'undefined' ? Metamagic.panel(state) : ''}
        ${combatResourceActions()}
      </aside>
    </div>
  </div>`;
}
function combatResourceActions() {
  const resources = Classes.resources(state).filter(r => r.action === 'manual' || r.action === 'free');
  if (!resources.length) return '';
  return `<details class="sheet-extra" data-combat-detail="resource-actions"><summary>Usos de recursos</summary><div class="sheet-cluster">${resources.map(r => (r.id === 'cannon' ? sheetButton('Crear cañón', 'cannon-create') : sheetButton(esc(r.name), 'class-resource', 'secondary', `data-id="${esc(r.id)}"`))).join('')}</div></details>`;
}
function combatHelp(topic) {
  const d = R.stats(state);
  modal(
    topic === 'hd' ? 'Dados de Golpe: curarte al descansar' : 'Inspiración bárdica: ayudar o debilitar',
    topic === 'hd'
      ? `<p>Tu reserva máxima es <b>${state.level}d${Classes.info(state).die}</b>. En un descanso corto podés gastar dados de a uno: cada dado recupera <b>1d${Classes.info(state).die} ${sign(d.mods.con)} PG</b>, mínimo 0 por dado, sin superar tus PG máximos.</p><p>${d.songDie ? 'Tu Canción de descanso añade <b>1d' + d.songDie + '</b>' : 'Si recibís Canción de descanso de un bardo, añade su dado'} una sola vez si gastás al menos un Dado de Golpe y se cumplen sus condiciones. El descanso corto dura al menos una hora.</p><p>Un descanso largo recupera hasta <b>${Math.max(1, Math.floor(state.level / 2))}</b> Dados de Golpe gastados. No son los dados de daño ni se gastan para lanzar conjuros.</p>${button('Registrar descanso corto', 'short-rest', '')}`
      : `<p>Tenés hasta <b>${d.inspirationMax} usos</b> y tu dado es <b>d${d.inspirationDie}</b>. Se recuperan con descanso ${state.level >= 5 ? 'corto o largo' : 'largo'}.</p><p><b>Dar Inspiración:</b> acción adicional; otro aliado a 60 pies que te escuche recibe un dado para una prueba, ataque o salvación en los próximos 10 minutos. Lo tira cuando lo use, no cuando se lo das. Solo puede tener uno a la vez.</p>${state.level >= 3 && state.subclass === 'eloquence' ? '<p><b>Palabras perturbadoras:</b> otra acción adicional posible. Gastás la misma reserva, tirás el dado ahora y un enemigo visible a 60 pies resta el resultado de su próxima salvación antes de tu siguiente turno.</p>' : ''}<p>Esta reserva es distinta de la Inspiración que puede otorgar el DM por interpretar al personaje.</p>`,
  );
}
function combatOption(id) {
  const o = combatOptions.find(x => x.id === id);
  if (!o || !combatOptionAllowed(o)) throw Error('Esa opción no está disponible.');
  const reason = combatReason(o);
  if (reason) throw Error(reason);
  const d = R.stats(state);
  let html = `<p>${o.text}</p>`;
  const allies = TableUI.targets().allies;
  if (['inspired', 'unsettling'].includes(id))
    html +=
      (id === 'inspired' && allies.length
        ? select(
            'Aliado que recibe el dado',
            'objetivo',
            allies.map(a => [a.name, a.name]),
            allies[0].name,
          ) + '<p class="small">El dado le llega a su ficha y lo ve al tirar.</p>'
        : field(
            id === 'inspired' ? 'Aliado que recibe el dado' : 'Enemigo visible',
            'objetivo',
            '',
            'text',
            'required maxlength="100"',
          )) +
      (id === 'unsettling'
        ? field(
            'Resultado de tu d' + d.inspirationDie,
            'dado',
            '',
            'number',
            `min="1" max="${d.inspirationDie}" required`,
          ) + button('Tirar d' + d.inspirationDie, 'combat-inspiration-roll')
        : '<label class="check"><input type="checkbox" required>Es otra criatura a 60 pies que me oye y no tiene ya otro dado de Inspiración bárdica.</label>');
  if (o.weapon)
    html += `<p class="roll-reference">Estoque: ataque ${sign(d.mods.dex + d.prof)} · daño 1d8 ${sign(d.mods.dex)}.<br>Daga: ataque ${sign(d.mods.dex + d.prof)} · daño 1d4 ${sign(d.mods.dex)}.</p><p class="small">Resolvé el d20 y el impacto en mesa. Registrar consume ${id === 'opportunity' ? 'la reacción' : 'la acción'}, aunque falle el ataque.</p>`;
  if (id === 'opportunity' && state.classId)
    html +=
      '<p>Usá el bono, el dado de daño y las propiedades de tu ataque cuerpo a cuerpo. Es un solo ataque; Ataque adicional no se aplica a esta reacción.</p>';
  if (id === 'opportunity')
    html +=
      '<label class="check"><input type="checkbox" required>El enemigo provoca el ataque, puedo verlo y tengo un ataque cuerpo a cuerpo disponible.</label>';
  if (id === 'ready')
    html += field('Desencadenante y respuesta (sin conjuro)', 'objetivo', '', 'text', 'required maxlength="100"');
  if (id === 'release')
    html +=
      '<label class="check"><input type="checkbox" required>Ocurrió el desencadenante antes del inicio de mi próximo turno.</label>';
  modal(
    o.name,
    html,
    fd => {
      commit(o.name + (fd.get('objetivo') ? ' · ' + fd.get('objetivo') : ''), s => {
        if (['inspired', 'unsettling'].includes(id))
          Combat.inspiration(
            s,
            id,
            fd.get('objetivo'),
            id === 'unsettling' ? number(fd, 'dado', 1, d.inspirationDie) : 0,
          );
        else {
          Combat.use(s, o.kind, o.name);
          if (id === 'ready')
            Combat.data(s).effects.push({
              id: uid(),
              kind: 'ready',
              target: String(fd.get('objetivo')).trim(),
              value: 0,
            });
          if (id === 'release') Combat.data(s).effects = Combat.data(s).effects.filter(x => x.kind !== 'ready');
        }
      });
      // En la mesa, el aliado recibe el dado de Inspiración bárdica en su ficha.
      const ally = id === 'inspired' && allies.find(a => a.name === fd.get('objetivo'));
      if (ally)
        TableUI.sendTo(ally.characterId, 'bonus-die', {
          die: d.inspirationDie,
          kind: 'any',
          skills: [],
          reason: 'Inspiración bárdica de ' + state.name,
        })
          .then(() =>
            globalThis.BoardPlayer?.projectAbility('bardic-inspiration', 'Inspiración bárdica', {
              character: ally.characterId,
            }),
          )
          .catch(err => toast(err.message));
      toast('Registrado: ' + o.name + (ally ? '. ' + ally.name + ' recibió el d' + d.inspirationDie + '.' : ''));
    },
    'Registrar uso',
  );
}
function combatPopover(source, title, content, kind = '') {
  const popover = $('#sheet-combat-popover');
  if (popover.matches(':popover-open')) popover.hidePopover();
  popover.dataset.content = kind;
  $('#sheet-combat-popover-title').textContent = title;
  $('#sheet-combat-popover-body').innerHTML = content;
  popover.removeAttribute('style');
  popover.showPopover({ source });
  keepPopoverOnScreen(popover, source);
}
// Anchor positioning doesn't always flip (a "?" low on the screen opened downward, off screen): if any edge is out,
// place it inside the viewport, above the button when there's no room below. Phones use a bottom sheet (CSS).
function keepPopoverOnScreen(el, source) {
  if (matchMedia('(max-width: 600px)').matches) return;
  const gap = 8,
    r = el.getBoundingClientRect();
  if (r.top >= gap && r.left >= gap && r.bottom <= innerHeight - gap && r.right <= innerWidth - gap) return;
  const anchor = source?.getBoundingClientRect();
  let top = r.top;
  if (r.bottom > innerHeight - gap) top = anchor ? anchor.top - r.height - 6 : innerHeight - r.height - gap;
  top = Math.max(gap, Math.min(top, innerHeight - r.height - gap));
  const left = Math.max(gap, Math.min(r.left, innerWidth - r.width - gap));
  Object.assign(el.style, { positionArea: 'none', inset: 'auto', margin: '0', top: top + 'px', left: left + 'px' });
}
function refreshCombatDialog() {
  const body = $('#modal[open] .ui-dialog-body');
  const kind = body?.querySelector('[data-combat-dialog]')?.dataset.combatDialog;
  if (!kind) return;
  const content = body.querySelector('[data-combat-dialog]');
  const active = document.activeElement;
  const focused = [...content.querySelectorAll('button')].indexOf(active);
  content.innerHTML =
    kind === 'conditions' ? combatConditions() : UIDialog.section(concentrationActions(Combat.data(state)));
  if (kind === 'concentration') {
    body.closest('form').querySelector('.ui-dialog-actions [data-action=concentration-roll]')?.remove();
    UIDialog.primary(body.closest('form'), '[data-action=concentration-roll]');
  }
  if (focused >= 0) (content.querySelectorAll('button')[focused] || $('#dialog-title')).focus({ preventScroll: true });
}
function combatHp() {
  const v = Companions.vitals(state);
  const form = modal(
    'Puntos de golpe',
    UIDialog.section(
      `<div class="dialog-spread"><h3>${esc(state.name)}</h3><div><strong class="dialog-score">${v.hp ?? '—'} / ${v.maxHP}</strong> PG${state.wildShape ? ' bestia' : ''} · ${state.temp} temporales</div></div>` +
        UIDialog.segment(
          'hpMode',
          'Ajuste de PG',
          [
            ['damage', 'Daño'],
            ['heal', 'Curación'],
            ['temp', 'Temporales'],
          ],
          'damage',
        ),
    ) +
      UIDialog.section(`<div class="dialog-narrow"><label class="ui-field">Cantidad<input class="ui-control" id="hp-amount" type="number" min="1" max="9999" value="1"></label></div>
      <div data-hp-damage><label class="ui-field">Tipo de daño<select class="ui-control" id="hp-type"><option value="">Sin tipo</option>${Defenses.TYPES.map(([k, l]) => `<option value="${k}">${l}</option>`).join('')}</select></label>
      <label class="check"><input class="ui-check" id="hp-critical" type="checkbox">Daño de un golpe crítico</label>
      <div class="dialog-spread">${UIDialog.note('Los PG temporales se descuentan primero. Si concentrás, se recuerda la salvación.')}${UIDialog.help('Resistencias', 'Al elegir el tipo se aplican tus resistencias, inmunidades y vulnerabilidades.')}</div></div>
      <div data-hp-temp hidden>${field('Nuevo valor', 'temporales', state.temp, 'number', 'min="0" max="9999" required disabled')}
      ${UIDialog.note('No se suman con otros PG temporales: elegí qué valor conservar.')}</div>`) +
      UIDialog.section(`${UIDialog.note('Resultado')}<p class="dialog-result" data-hp-result aria-live="polite"></p>
      ${sheetButton('Ajustar recursos', 'resources')}`),
    fd => {
      const mode = fd.get('hpMode');
      if (mode === 'temp') commit('PG temporales ajustados', s => (s.temp = number(fd, 'temporales', 0, 9999)));
      else actions[mode]();
    },
    'Aplicar PG',
  );
  const update = () => {
    const mode = form.elements.hpMode.value;
    const damage = mode === 'damage';
    const temp = mode === 'temp';
    form.noValidate = !temp;
    form.querySelector('[data-hp-damage]').hidden = !damage;
    form.querySelector('[data-hp-temp]').hidden = !temp;
    const amount = form.querySelector('#hp-amount');
    amount.closest('label').hidden = amount.disabled = temp;
    form.elements.temporales.disabled = !temp;
    const preview = clone(state);
    let detail = '';
    if (temp) preview.temp = Number(form.elements.temporales.value);
    else if (state.hp !== null && amount.value && amount.validity.valid) {
      const points = Number(amount.value);
      if (damage) {
        const adjusted = Defenses.apply(preview, [{ amount: points, type: form.querySelector('#hp-type').value }]);
        if (adjusted.total) Combat.takeDamage(preview, adjusted.total, form.querySelector('#hp-critical').checked);
        detail = adjusted.notes.join(' · ');
      } else Companions.heal(preview, points);
    }
    const next = Companions.vitals(preview);
    form.querySelector('[data-hp-result]').textContent =
      `${v.hp ?? '—'} → ${next.hp ?? '—'} PG · ${state.temp} → ${preview.temp} temporales${detail ? ' · ' + detail : ''}`;
  };
  form.addEventListener('input', update);
  form.addEventListener('change', update);
  update();
}
function installCombatActions() {
  combatViewport?.addEventListener('change', () => {
    const layout = document.querySelector('#main .sheet-combat');
    if (layout && layout.classList.contains('sheet-combat-compact') !== combatCompactOn()) render();
  });
  Object.assign(actions, {
    'block-recharge': e => {
      const sp = Combat.pendingRecharge(state).find(sp => sp.id === e.dataset.id);
      if (!sp) throw Error('Esa recarga se tira al iniciar el turno.');
      const face = roll(6)[0];
      const success = face >= Number(sp.blockAction.recharge[0]);
      const result = `${sp.name} · recarga ${face}: ${success ? 'disponible' : 'sigue gastada'}`;
      commit(result, s => Combat.recharge(s, sp.id, face));
      toast(result);
    },
    'effect-repeat-heat': () => {
      const reason = Effects.repeatBlock(state);
      if (reason) throw Error(reason);
      const info = Effects.repeatInfo(state);
      modal(
        'Calentar metal · repetir daño',
        `<p>Gastás tu acción adicional para repetir el daño sobre el mismo objeto${info.object ? ': <b>' + esc(info.object) + '</b>' : ''}. Conservás la acción normal, los espacios y la duración restante.</p>${info.slot ? '<p><b>' + info.slot + 'd8 de daño de fuego</b> · nivel original ' + info.slot + '.</p>' : select('Nivel del lanzamiento original', 'originalSlot', [['', 'Elegí…'], ...Array.from({ length: 8 }, (_, i) => [i + 2, 'Nivel ' + (i + 2) + ' · ' + (i + 2) + 'd8'])], '')}<label class="check"><input type="checkbox" name="contact" required>Es un turno posterior al lanzamiento y el objetivo sigue en contacto con el mismo objeto calentado.</label><p class="small">El daño es automático. La salvación de Constitución solo determina si suelta el objeto, si puede; si no lo suelta, sufre desventaja en ataques y pruebas hasta el inicio de tu próximo turno.</p>`,
        fd => {
          if (!fd.has('contact')) throw Error('Confirmá que se cumple el efecto del conjuro.');
          let activation;
          commit('Calentar metal: repetir daño con acción adicional', s => {
            activation = Effects.repeat(s, info.slot || Number(fd.get('originalSlot')));
          });
          setTimeout(() => RollUI.spell(activation.sp, activation.slot), 0);
        },
        'Usar acción adicional',
      );
    },
    'combat-tab': e => {
      combatTab = e.dataset.tab;
      combatLevel = 'all';
      render();
    },
    'combat-compact': () => {
      try {
        localStorage.setItem(COMPACT_KEY, combatCompactOn() ? '0' : '1');
      } catch {
        throw Error('Este navegador no permite guardar la preferencia.');
      }
      render();
      window.scrollTo(0, 0);
    },
    'combat-all-spells': () => {
      combatAllSpells = !combatAllSpells;
      render();
    },
    'spell-fav': e => {
      const id = e.dataset.id,
        on = favoriteIds().includes(id);
      commit(on ? 'Quitado de favoritos' : 'Marcado como favorito', s => {
        s.favorites = on ? (s.favorites || []).filter(x => x !== id) : [...(s.favorites || []), id].slice(-60);
      });
    },
    'combat-level': e => {
      combatLevel = e.dataset.level;
      render();
    },
    'combat-option': e => combatOption(e.dataset.id),
    'combat-focus': () => {
      const form = modal(
        'Concentración',
        `<div data-combat-dialog="concentration">${UIDialog.section(concentrationActions(Combat.data(state)))}</div>`,
      );
      UIDialog.primary(form, '[data-action=concentration-roll]');
    },
    'combat-conditions': () => modal('Estados', `<div data-combat-dialog="conditions">${combatConditions()}</div>`),
    'combat-rule': e =>
      combatPopover(
        e,
        e.dataset.name,
        e.closest('[data-rule-source], .ui-action-row').querySelector('template').innerHTML,
      ),
    'combat-class-pip': e => {
      const r = Classes.resources(state).find(x => x.id === e.dataset.id);
      if (!r) throw Error('Recurso no disponible.');
      const used = Classes.spent(state, r);
      if (used == null) return actions['class-resource-edit'](e);
      const restore = Number(e.dataset.pip) < used;
      commit((restore ? 'Uso recuperado: ' : 'Uso gastado: ') + r.name, s => {
        if (restore) s.classSpent[r.id] = used - 1;
        else Classes.spend(s, r.id, 1);
      });
    },
    'combat-hp': combatHp,
    'combat-help': e => combatHelp(e.dataset.topic),
    'combat-spell-info': e => {
      const sp = spellById(e.dataset.id);
      const attrs = `data-id="${esc(sp.id)}"`;
      combatPopover(
        e,
        sp.name,
        PartyUI.spellGrantBadge(state, sp.id) +
          spellDetailHTML(sp) +
          `<div class="sheet-cluster">${sheetButton(sp.level ? 'Lanzar' : 'Usar truco', 'cast', 'primary', attrs)}${RollUI.rollable(sp) ? sheetButton('Solo tirar', 'spell-roll', 'secondary', attrs) : ''}</div>`,
      );
    },
    turn: () => {
      const start = () => {
        let ended = [],
          fx = [];
        commit('Inicio de mi turno: acción, adicional y reacción disponibles', s => {
          fx = Combat.start(s) || [];
          ended = Effects.tick(s);
        });
        combatTab = 'action';
        combatLevel = 'all';
        render();
        toast(
          'Nuevo turno: acción, adicional y reacción disponibles.' +
            (ended.length ? ' Terminó: ' + ended.join(', ') + '.' : '') +
            (fx.length ? ' ' + fx.join('. ') + '.' : ''),
        );
      };
      if (Combat.data(state).active && Combat.data(state).onTurn)
        confirmAction(
          '¿Empezó tu siguiente turno?',
          'Se recuperan acción, adicional y reacción. No recupera espacios ni Inspiración.',
          start,
          'Sí, es mi siguiente turno',
        );
      else start();
    },
    'combat-end': () => {
      let fx = [];
      commit('Fin de mi turno', s => {
        fx = Combat.end(s) || [];
      });
      if (fx.length) toast(fx.join('. ') + '.');
      combatTab = 'reaction';
      combatLevel = 'all';
      render();
    },
    'combat-finish': () =>
      confirmAction(
        'Salir de combate',
        'Termina el seguimiento de turnos. Los recursos gastados y la concentración se conservan.',
        () => commit('Fin del seguimiento de combate', s => Combat.finish(s)),
      ),
    'combat-inspiration-roll': () => {
      $('#dialog-form').elements.namedItem('dado').value = roll(R.stats(state).inspirationDie)[0];
    },
    'combat-effect-remove': e =>
      commit('Efecto usado o terminado', s => {
        Combat.data(s).effects = Combat.data(s).effects.filter(x => x.id !== e.dataset.id);
      }),
    'effect-move-mark': () => {
      const reason = Effects.moveMarkBlock(state);
      if (reason) throw Error(reason);
      const info = Effects.canMoveMark(state);
      const foes = TableUI.targets().monsters;
      modal(
        info.name + ' · mover',
        `<p>Usás tu acción adicional para mover la marca a una nueva criatura (sin gastar espacio de conjuro).</p>${
          foes.length
            ? select(
                'Nuevo objetivo',
                'target',
                [
                  ...foes.map(f => [f.id, f.name + ' · ' + TableUI.statusLabel(f.status)]),
                  ['', 'Otro objetivo (lo resuelve la mesa)'],
                ],
                TableUI.preferredTarget(foes),
              )
            : field('Nuevo objetivo (opcional)', 'targetName', '', 'text', 'maxlength="100" placeholder="Ej. Goblin"')
        }`,
        fd => {
          const targetId = fd.get('target') || null;
          const foe = targetId && foes.find(f => f.id === targetId);
          const targetName = foe ? foe.name : String(fd.get('targetName') || '').trim();
          commit(info.name + ': mover objetivo' + (targetName ? ' → ' + targetName : ''), s => {
            Effects.moveMark(s, { targetId, targetName });
          });
          globalThis.Board?.moveMark?.({ targetId, targetName });
        },
        'Mover la marca',
      );
    },
    'effect-end': e =>
      commit('Efecto terminado', s => {
        const effect = Effects.list(s).find(x => x.id === e.dataset.id);
        Effects.remove(s, x => x.id === e.dataset.id);
        if (effect?.concentration && effect.concentration === s.concentration) {
          Combat.endConcentration(s);
        }
      }),
    'effect-new': () =>
      modal(
        'Efecto con duración',
        `${field('Nombre', 'name', '', 'text', 'required maxlength="100" placeholder="Bendición, Furia, Hechizado…"')}<div class="form-grid">${field('Duración', 'amount', 10, 'number', 'min="1" max="999" required')}${select(
          'Unidad',
          'unit',
          [
            ['1', 'Rondas'],
            ['10', 'Minutos'],
            ['600', 'Horas'],
            ['0', 'Sin duración fija'],
          ],
          '1',
        )}</div>${state.concentration ? `<label class="check"><input type="checkbox" name="conc">Termina si pierdo la concentración en ${esc(spellName(state.concentration))}</label>` : ''}`,
        fd =>
          commit('Efecto agregado: ' + fd.get('name'), s => {
            const unit = Number(fd.get('unit'));
            Effects.add(s, {
              name: String(fd.get('name')).trim(),
              rounds: unit ? number(fd, 'amount', 1, 999) * unit : null,
              concentration: fd.has('conc') ? s.concentration : null,
            });
          }),
      ),
    'combat-concentration-pass': () =>
      commit('Salvación de concentración superada', s => Combat.data(s).checks.shift()),
    'combat-concentration-fail': () =>
      commit('Concentración perdida', s => {
        Combat.endConcentration(s);
      }),
    'combat-custom': () =>
      modal(
        'Otra opción del DM',
        `<p class="small">Para rasgos, objetos o decisiones de tu mesa que no figuran arriba. Los recursos especiales se ajustan aparte.</p>${field('Qué hacés', 'nombre', '', 'text', 'required maxlength="150"')}${select('Qué consume', 'tipo', Object.entries(combatLabels), combatTab === 'all' ? 'action' : combatTab)}`,
        fd =>
          commit('Acción de mesa: ' + fd.get('nombre'), s =>
            Combat.use(s, fd.get('tipo'), String(fd.get('nombre')).trim()),
          ),
      ),
  });
}
