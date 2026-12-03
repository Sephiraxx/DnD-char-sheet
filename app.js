/* Aplicación estática. La mesa compartida (cloud.js) es opcional; sin ella todo queda en el dispositivo. */
'use strict';
function libraryLink(name) {
  return `<a href="./compendium.html?q=${encodeURIComponent(name)}" target="_blank" rel="noopener">Consultar en el catálogo</a>`;
}
const R = window.Rules,
  KEY = CharacterStorage.activeKey(),
  BACKUP = KEY + '-previous';
const $ = s => document.querySelector(s),
  esc = v =>
    String(v ?? '').replace(
      /[&<>"']/g,
      c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
    );
const sign = n => (n >= 0 ? '+' : '') + n,
  uid = () => (crypto.randomUUID ? crypto.randomUUID() : 'id' + Date.now() + Math.random().toString(36).slice(2)),
  clone = o => JSON.parse(JSON.stringify(o));
let state = null,
  view = 'combat',
  history = [],
  query = '',
  filter = 'all',
  storageIssue = '',
  rawBroken = null,
  toastTimer;
try {
  const raw = KEY ? localStorage.getItem(KEY) : null;
  if (raw) {
    try {
      state = R.validate(JSON.parse(raw));
    } catch (e) {
      rawBroken = raw;
      storageIssue =
        'No se pudo leer la ficha guardada. Podés descargar el contenido desde Mi ficha antes de reemplazarlo.';
    }
  }
} catch (e) {
  storageIssue = 'El navegador no permite guardar aquí. Exportá una copia antes de cerrar.';
}
const navGroups = [
  [
    'En la mesa',
    [
      ['combat', 'enc', 'Combate'],
      ['spells', 'cast', 'Conjuros'],
      ['gear', 'props', 'Equipo'],
      ['table', 'flag', 'Mesa'],
    ],
  ],
  [
    'Tu personaje',
    [
      ['character', 'tokens', 'Personaje'],
      ['traits', 'traits', 'Rasgos'],
      ['class', 'class', 'Clase'],
      ['journal', 'journal', 'Diario'],
    ],
  ],
];
const navs = navGroups.flatMap(([, links]) => links);
if (new URLSearchParams(location.search).has('aliado')) document.body.classList.add('dm-ally-sheet');
// Este navegador ya usa la app: la portada (index.html) lo manda directo al inicio.
try {
  localStorage.setItem('dnd-entered-v1', '1');
} catch {}
function hideToast() {
  clearTimeout(toastTimer);
  const el = $('#toast');
  el.classList.remove('visible');
  el.hidden = true;
}
function toast(msg) {
  const el = $('#toast');
  clearTimeout(toastTimer);
  UIDialog.notify(el, msg, hideToast);
  el.hidden = false;
  el.classList.add('visible');
  toastTimer = setTimeout(hideToast, 4200);
}
function persist(before) {
  if (!state || !KEY) throw Error('Creá o importá un personaje primero.');
  try {
    if (rawBroken) throw Error('Resguardá o reemplazá la ficha dañada desde Mi ficha.');
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch (e) {
    storageIssue = rawBroken ? e.message : 'No se pudo guardar. Tu ficha sigue abierta: exportá una copia.';
    $('#save-status').textContent = 'Sin guardar';
    toast(storageIssue);
    return false;
  }
  if (before) {
    try {
      localStorage.setItem(BACKUP, JSON.stringify(before));
    } catch {}
  }
  $('#save-status').textContent = 'Guardado en este dispositivo';
  storageIssue = '';
  Cloud.changed(KEY, state);
  Cloud.backup(KEY, state);
  return true;
}
function commit(label, fn, requireSaved = false) {
  if (!state || !KEY) throw Error('Creá o importá un personaje primero.');
  const before = clone(state),
    next = clone(state);
  try {
    fn(next);
    Effects.sync(next);
    next.log.unshift({ date: new Date().toISOString(), text: label });
    next.log = next.log.slice(0, 100);
    R.validate(next);
  } catch (e) {
    throw Error(e.message || 'No se pudo aplicar el cambio.');
  }
  if (requireSaved) {
    try {
      localStorage.setItem(KEY, JSON.stringify(next));
    } catch (e) {
      throw Error(
        typeof requireSaved === 'string'
          ? requireSaved
          : 'No hay espacio para guardar la foto. Quitá fotos de otras fichas o exportá y eliminá una ficha que no uses.',
      );
    }
    try {
      localStorage.setItem(BACKUP, JSON.stringify(before));
    } catch {}
    storageIssue = '';
    $('#save-status').textContent = 'Guardado en este dispositivo';
    Cloud.changed(KEY, next);
    Cloud.backup(KEY, next);
  }
  history.push(before);
  history = history.slice(-20);
  state = next;
  const saved = requireSaved || persist(before);
  if (saved) TableUI.watch(before, next);
  render();
  return saved;
}
function download(name, data, type = 'application/json') {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([data], { type }));
  a.download = name;
  a.hidden = true;
  // Algunos navegadores (Safari en iPhone, Firefox viejos) solo descargan si el enlace está en la página
  // y si el archivo sigue disponible unos segundos.
  document.body.append(a);
  a.click();
  setTimeout(() => {
    URL.revokeObjectURL(a.href);
    a.remove();
  }, 30000);
}
function roll(sides, count = 1) {
  const a = [];
  for (let i = 0; i < count; i++) {
    let x;
    const limit = Math.floor(4294967296 / sides) * sides;
    do {
      x = crypto.getRandomValues(new Uint32Array(1))[0];
    } while (x >= limit);
    a.push((x % sides) + 1);
  }
  return a;
}
function characterD20(value = roll(20)[0]) {
  return Equipment.adjustD20(state, value, sides => roll(sides)[0]);
}
function number(fd, key, min, max, def) {
  const raw = fd.get(key);
  if ((raw === null || raw === '') && def !== undefined) return def;
  const n = Number(raw);
  if (raw === '' || !Number.isFinite(n) || !Number.isInteger(n) || n < min || n > max)
    throw Error('Revisá «' + key + '»: usá un entero entre ' + min + ' y ' + max + '.');
  return n;
}
function field(label, name, value = '', type = 'text', extra = '') {
  return `<label class="field">${label}<input name="${name}" type="${type}" value="${esc(value)}" ${extra}></label>`;
}
function select(label, name, options, value) {
  return `<label class="field">${label}<select name="${name}">${options.map(([v, t]) => `<option value="${esc(v)}" ${String(v) === String(value) ? 'selected' : ''}>${esc(t)}</option>`).join('')}</select></label>`;
}
function area(label, name, value) {
  return `<label class="field">${label}<textarea name="${name}">${esc(value)}</textarea></label>`;
}
function modal(title, html, submit, saveLabel = 'Guardar', options) {
  hideToast();
  closeCombatPopover();
  return UIDialog.show(title, html, submit, saveLabel, options);
}
function closeCombatPopover() {
  $('#sheet-combat-popover:popover-open')?.hidePopover();
}
function confirmAction(title, text, fn, label = 'Confirmar', options) {
  modal(title, UIDialog.section(`<p>${esc(text)}</p>`), () => fn(), label, options);
}
function header(title, subtitle, buttons = '') {
  return `<div class="heading"><div><p class="eyebrow">${view === 'combat' ? 'EN LA MESA' : 'CUADERNO DE PERSONAJE'}</p><h1>${title}</h1><p>${subtitle}</p></div><div class="actions">${buttons}</div></div>`;
}
function button(label, action, classes = 'secondary', data = '') {
  return `<button type="button" class="button ${classes}" data-action="${action}" ${data}>${label}</button>`;
}
function poolValue(s, type, index) {
  if (type === 'slot') return s.slotsSpent[index];
  if (type === 'inspiration') return s.inspirationSpent;
  if (type === 'hd') return s.hdSpent;
  if (type === 'pact') return s.pactSpent ?? 0;
  if (type === 'universal') return s.universalSpent;
  if (type === 'infectious') return s.infectiousSpent;
  return s.extraResources.find(x => x.id === index)?.spent;
}
function poolMax(s, type, index) {
  const d = R.stats(s);
  return type === 'slot'
    ? d.slots[index] || 0
    : type === 'inspiration' || type === 'infectious'
      ? d.inspirationMax
      : type === 'hd'
        ? R.totalLevel(s)
        : type === 'pact'
          ? R.stats(s).pact?.max || 0
          : type === 'universal'
            ? 1
            : s.extraResources.find(x => x.id === index)?.max || 0;
}
function setPool(s, type, index, value) {
  if (type === 'slot') s.slotsSpent[index] = value;
  else if (type === 'inspiration') s.inspirationSpent = value;
  else if (type === 'hd') {
    s.hdSpent = value;
    delete s.hdSpentByDie;
  } else if (type === 'pact') s.pactSpent = value;
  else if (type === 'universal') s.universalSpent = value;
  else if (type === 'infectious') s.infectiousSpent = value;
  else s.extraResources.find(x => x.id === index).spent = value;
}
function pool(title, type, index = '', help = '') {
  const max = poolMax(state, type, index),
    used = poolValue(state, type, index);
  return `<div class="pool-row"><div class="pool-head"><span>${title}</span><button class="text-btn" data-action="pool-edit" data-type="${type}" data-index="${esc(index)}"><strong>${used === null ? '—' : max - used} / ${max}</strong></button></div><div class="pips">${Array.from({ length: max }, (_, i) => `<button class="pip ${used === null ? 'unknown' : i < used ? 'spent' : ''}" data-action="pip" data-type="${type}" data-index="${esc(index)}" data-pip="${i}" aria-label="${esc(title)}: ${used === null ? 'ajustar cantidad' : i < used ? 'recuperar un uso' : 'gastar un uso'}">${used === null ? '?' : i < used ? '−' : UIIcons.html('cast')}</button>`).join('')}</div>${help ? `<div class="pool-help">${help}</div>` : ''}</div>`;
}
function spellById(id) {
  const spell = R.allSpells(state).find(s => s.id === id);
  if (id !== 'counter' || !spell) return spell;
  return {
    ...spell,
    brief: 'Interrumpís un conjuro dentro de 60 pies.',
    text: 'Si el conjuro enemigo es de nivel 3 o inferior, falla automáticamente. Si es de nivel 4 o superior, hacé una prueba de característica de lanzamiento con CD 10 + el nivel del conjuro enemigo. Al usar un espacio superior, interrumpís automáticamente conjuros de nivel igual o inferior al espacio gastado.',
  };
}
function spellName(id) {
  return spellById(id)?.name || 'Conjuro';
}
function combat() {
  return combatView();
}
// Dados resueltos para esta ficha (nivel, modificador y mejoras por espacio), desde el catálogo.
function spellHeadlineHtml(headline) {
  return `<span class="spell-numbers-inline">${esc(headline)}</span>`;
}
function spellNumbersHtml(sp, slot) {
  const lines = R.spellNumbersFor(state, sp, slot);
  return lines.length ? `<p class="spell-numbers">${lines.map(esc).join('<br>')}</p>` : '';
}
function spellDetailHTML(sp, slot) {
  return spellNumbersHtml(sp, slot) + Campaign.spellHelp(sp);
}
function spellCard(s) {
  const race = typeof Campaign !== 'undefined' && Campaign.raceSpells(state).spells.some(x => x.id === s.id),
    extra = state.extras.includes(s.id) && !race,
    headline = R.spellHeadline(state, s);
  return `<details class="spell" id="spell-${esc(s.id)}"><summary ${TableUI.link() ? `data-action="cast" data-id="${esc(s.id)}"` : ''}><div class="spell-title"><div><h2>${esc(s.name)}</h2>${spellHeadlineHtml(headline)}<div class="spell-meta">${s.level ? 'Nivel ' + s.level : 'Truco'} · ${esc(s.time)} · ${esc(s.range)}</div></div>${race ? '<span class="tag">Raza</span>' : extra ? '<span class="tag">Extra DM</span>' : s.concentration ? '<span class="tag">Conc.</span>' : ''}</div>${s.brief && headline !== s.brief ? `<p class="spell-brief">${esc(s.brief)}</p>` : ''}</summary><div class="spell-body"><p>${esc(s.text)}</p><p class="small">${libraryLink(s.name)}</p>${typeof OfficialContent !== 'undefined' ? OfficialContent.spellHtml(s.id) : ''}${spellNumbersHtml(s)}${button('Explicación y requisitos', 'spell-help', 'secondary', `data-id="${esc(s.id)}"`)}<p class="small">Componentes: ${esc(s.components)}<br>Duración: ${esc(s.duration)}${s.concentration ? ' · Concentración' : ''}<br>Fuente: ${esc(s.source)}</p><div class="spell-footer">${button(s.level ? 'Lanzar' : 'Usar truco', 'cast', '', `data-id="${esc(s.id)}"`)}${Classes.ritualAllowed(state, s) ? button('Ritual · sin espacio', 'ritual', 'secondary', `data-id="${esc(s.id)}"`) : ''}${button('Editar', 'spell-edit', 'secondary', `data-id="${esc(s.id)}"`)}</div></div></details>`;
}
// Carga: lo que llevás encima frente a tu capacidad, con la regla variante si la mesa la usa.
function loadMeter() {
  const c = R.carrying(state),
    pct = Math.min(100, Math.round((c.weight / c.capacity) * 100)),
    label = {
      ok: 'Dentro de tu capacidad',
      light: 'Cargado: −10 pies de velocidad',
      heavy: 'Muy cargado: −20 pies y desventaja en pruebas, ataques y salvaciones de FUE, DES y CON',
      over: 'Sobre tu capacidad: velocidad 5 pies (solo empujar o arrastrar)',
      stuck: 'Más del doble de tu capacidad: no podés moverte',
    }[c.level];
  return `<div class="load-meter section-space ${c.level}"><div class="load-head"><b>Carga: ${c.weight} / ${c.capacity} lb</b><span>${esc(label)}</span></div><div class="meter" aria-hidden="true"><span style="width:${pct}%"></span></div><p class="small">FUE ${c.str} × 15${c.factor !== 1 ? ' × ' + c.factor : ''}. Incluye ${c.coins} lb de monedas (50 por libra). No cuenta lo que tenga como ubicación la mula, el carro, el campamento o un cofre.${c.unknown ? ` ${c.unknown} objeto(s) sin peso informado.` : ''}</p><label class="check"><input type="checkbox" data-action="encumbrance-variant" ${c.variant ? 'checked' : ''}>Regla variante de carga (Manual del Jugador): −10 pies a partir de FUE × 5 y −20 a partir de FUE × 10</label></div>`;
}
function gear() {
  const total = state.gold.cp + state.gold.sp * 10 + state.gold.ep * 50 + state.gold.gp * 100 + state.gold.pp * 1000;
  return (
    header(
      'Cada cosa en su lugar.',
      'Equipo, provisiones y cuentas del viaje.',
      button('Añadir del catálogo', 'equipment-catalog', '') + button('Añadir objeto libre', 'item-new', 'secondary'),
    ) +
    (typeof ammoBanner === 'function' ? ammoBanner() : '') +
    EquipmentUI.panel(state) +
    MagicUI.panel() +
    `<div class="columns gear-columns"><section class="card"><div class="card-header"><h2>Inventario</h2><small>${state.inventory.length} entradas</small></div><div class="inventory-list">${state.inventory.map(x => `<div class="list-row"><div><button class="text-btn item-name" data-action="item-edit" data-id="${esc(x.id)}">${esc(x.name)}</button><p>${esc(x.category)} · ${esc(x.location)}</p></div><div class="qty"><button class="icon-btn" aria-label="Restar ${esc(x.name)}" data-action="qty" data-id="${esc(x.id)}" data-delta="-1" ${x.qty === 0 ? 'disabled' : ''}>−</button><span>${x.qty}</span><button class="icon-btn" aria-label="Sumar ${esc(x.name)}" data-action="qty" data-id="${esc(x.id)}" data-delta="1">+</button></div></div>`).join('')}</div>${loadMeter()}</section><div class="stack"><section class="card"><div class="card-header"><h2>La bolsa</h2><button class="text-btn" data-action="gold-edit">Editar saldo</button></div><div class="coin-grid">${[
      ['cp', 'pc'],
      ['sp', 'pp'],
      ['ep', 'pe'],
      ['gp', 'po'],
      ['pp', 'ppt'],
    ]
      .map(([k, l]) => `<div class="coin"><strong>${state.gold[k]}</strong><span class="small">${l}</span></div>`)
      .join(
        '',
      )}</div><p class="small section-space">Equivalente: ${(total / 100).toLocaleString('es-AR', { maximumFractionDigits: 2 })} po. ${state.goldConfirmed ? '' : 'Confirmá gastos y recompensas.'}</p><div class="actions">${button('Ingreso / gasto', 'gold-transaction', '')}</div></section><section class="card ${state.classId ? 'legacy-only' : ''}"><div class="card-header"><h2>${esc(state.mule.name)}</h2><span class="tag">CA 10</span></div><div class="hp-number" style="font-size:2.8rem">${state.mule.hp ?? '—'}<small> / ${state.mule.max} PG</small></div><p class="small section-space">40 pies · Iniciativa +0 · Mediana<br>Pezuñas +2 · 1d4 + 2 contundente<br>Paso firme: ventaja FUE/DES contra derribo.</p><p class="small">Carga: 420 lb. Con carro: 2.100 lb incluido el carro. El DM maneja su conducta; no es un ataque adicional automático. Un personaje puede ir en el carro; la mula no es de un tamaño mayor que él.</p>${button('Editar mula', 'mule')}</section><section class="card ${state.classId ? 'legacy-only' : ''}"><h2>Comerciante gremial</h2><p class="small">Cuota: 5 po al mes. Herramientas de navegante: competencia confirmada, juego físico por confirmar. No se añadieron raciones, cuerda ni otros objetos que no tuvieras.</p></section></div></div>`
  );
}
// ---------- Notas que se guardan solas ----------
// Mientras escribís, el texto queda como borrador en este dispositivo (sobrevive a cambiar de sección
// y a recargar). Al dejar de escribir un momento, al cambiar de sección o al salir de la app se guarda
// en la ficha. Varios guardados seguidos de las mismas notas ocupan una sola línea del historial.
const AUTOSAVE = { notes: 'Notas de sesión', classNotes: 'Notas de clase' };
let autosaveTimer = null;
const draftKey = f => 'dnd-draft-v1:' + KEY + ':' + f;
function draftOf(f) {
  try {
    return KEY ? localStorage.getItem(draftKey(f)) : null;
  } catch {
    return null;
  }
}
function noteValue(f) {
  const d = draftOf(f);
  return d !== null ? d : state?.[f] || '';
}
function noteStatus(f) {
  const d = draftOf(f);
  return d !== null ? 'Sin guardar…' : 'Se guarda solo mientras escribís.';
}
function setNoteStatus(f, text) {
  const el = document.querySelector(`[data-autosave-status="${f}"]`);
  if (el) el.textContent = text;
}
function flushNotes() {
  clearTimeout(autosaveTimer);
  if (!state || !KEY) return;
  for (const f of Object.keys(AUTOSAVE)) {
    const d = draftOf(f);
    if (d === null) continue;
    if (storageIssue || d !== (state[f] || '')) {
      const label = AUTOSAVE[f] + ' guardadas';
      try {
        const saved = commit(label, s => {
          s[f] = d;
          const last = s.log[0];
          if (last?.text === label && Date.now() - new Date(last.date) < 30 * 60000) s.log.shift();
        });
        if (!saved) {
          setNoteStatus(f, 'No se pudo guardar. Se conservó el borrador.');
          continue;
        }
      } catch (e) {
        setNoteStatus(f, 'No se pudo guardar: ' + e.message);
        continue;
      }
    }
    try {
      localStorage.removeItem(draftKey(f));
    } catch {}
    setNoteStatus(f, 'Guardado.');
  }
}
function journal() {
  return (
    header(
      'El viaje continúa.',
      'Notas, compañeros e historial de cambios.',
      button('Exportar copia', 'backup') + button('A Foundry o Roll20', 'interop-export', 'secondary'),
    ) +
    `<div class="columns"><div class="stack">${Campaign.booksCard(state)}<section class="card"><h2>Notas de la sesión</h2><label class="field"><span class="visually-hidden">Notas</span><textarea id="journal-notes" data-autosave="notes" style="min-height:230px">${esc(noteValue('notes'))}</textarea></label><p class="small muted autosave-status" data-autosave-status="notes" aria-live="polite">${noteStatus('notes')}</p></section>${CompanionsUI.card()}<section class="card"><h2>Progresión registrada</h2>${state.levelHistory.length ? state.levelHistory.map(x => `<div class="feature"><h3>Nivel ${x.level}</h3><p>${esc(x.note)}</p></div>`).join('') : '<p class="muted">Las próximas subidas de nivel quedarán registradas acá.</p>'}</section></div><section class="card"><div class="card-header"><h2>Últimos cambios</h2><button class="text-btn" data-action="undo">Deshacer</button></div><div class="log">${
      state.log.length
        ? state.log
            .slice(0, 40)
            .map(
              x =>
                `<div class="log-item"><time>${esc(new Date(x.date).toLocaleString('es-AR'))}</time><p>${esc(x.text)}</p></div>`,
            )
            .join('')
        : '<p class="muted">Los gastos, descansos y cambios de la ficha se registrarán acá.</p>'
    }</div></section></div>`
  );
}
// Los textos de los libros llegan después de mostrar la ficha: se vuelve a dibujar si nadie está escribiendo.
// Homebrew de la cuenta (y de las mesas que lo comparten): llega después de abrir y se vuelve a dibujar.
addEventListener('homebrew-change', () => {
  const typing = document.activeElement?.closest?.('#main input, #main textarea, #main select');
  if (state && !typing && !$('#modal').open) render();
});
setTimeout(() => {
  if (globalThis.Homebrew && typeof Cloud !== 'undefined' && Cloud.enabled && Cloud.hasSession())
    Homebrew.load().catch(() => {});
}, 0);
addEventListener('reference-texts', () => {
  const typing = document.activeElement?.closest?.('#main input, #main textarea, #main select');
  if (state && !typing && !$('#modal').open) render();
});
// Pie de página: dónde está guardada la ficha abierta (mismas palabras que Personajes y Mi ficha).
function copyFooter() {
  const el = $('#copy-footer');
  if (!el) return;
  if (state && view !== 'home' && typeof AccountUI !== 'undefined') el.innerHTML = AccountUI.copyTag(KEY);
  else el.textContent = 'Tus fichas se guardan en este dispositivo.';
}
addEventListener('cloud-backup', () => {
  copyFooter();
  const tag = document.querySelector('.settings-copy .copy-state');
  if (tag && typeof AccountUI !== 'undefined') tag.outerHTML = AccountUI.copyTag(KEY);
});
function setClassTheme() {
  let id = '';
  // El inicio usa los colores de la app, no los de la clase del último personaje.
  const sheet = view === 'home' ? null : state;
  try {
    const v = sheet && Classes.views(sheet)[0];
    id = v?.cls?.id || v?.classId || '';
  } catch {
    id = '';
  }
  if (id) document.documentElement.dataset.cls = id;
  else delete document.documentElement.dataset.cls;
  // Color elegido por el jugador: pisa al de la clase (el emblema no cambia).
  const color = sheet && /^#[0-9a-f]{6}$/i.test(sheet.sheetColor || '') ? sheet.sheetColor : '';
  if (color) document.documentElement.style.setProperty('--accent', color);
  else document.documentElement.style.removeProperty('--accent');
}
function renderSheetFrame() {
  $('#breadcrumb').textContent = [MulticlassUI.label(state, true), state.race].filter(Boolean).join(' · ');
  $('#sheet-board').hidden = !TableUI.link();
  $('#sheet-undo').disabled = !history.length;
  const nav = $('#nav');
  if (!nav.children.length) {
    nav.innerHTML = navGroups
      .map(
        ([title, links], i) =>
          `<div role="group" aria-labelledby="sheet-nav-title-${i}"><small class="sheet-meta sheet-nav-title" id="sheet-nav-title-${i}">${title}</small><div class="ui-tabs">${links
            .map(
              ([id, icon, label]) => `<a class="ui-tab" href="#${id}">${UIIcons.html(icon)}<span>${label}</span></a>`,
            )
            .join('')}</div></div>`,
      )
      .join('');
  }
  nav.querySelectorAll('a').forEach(link => {
    if (link.hash === '#' + view) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  });
}
function render() {
  const y = scrollY;
  const atHome = !state || view === 'home';
  document.body.classList.toggle('no-character', atHome);
  document.body.classList.toggle('sheet-in-combat', !atHome && view === 'combat');
  // Color y emblema de la pantalla según la clase principal (theme.css).
  setClassTheme();
  copyFooter();
  if (atHome) {
    $('#sheet-board').hidden = true;
    $('#sheet-undo').disabled = true;
    PartyUI.home();
    return;
  }
  // Los conjuros fijos de tu raza entran solos a la ficha (antes había que tocar «Agregar»).
  if (typeof SheetStatus !== 'undefined' && !render.raceBusy && SheetStatus.missingRaceSpells(state).length) {
    render.raceBusy = true;
    try {
      commit('Conjuros de tu raza agregados', s => SheetStatus.addRaceSpells(s));
      return;
    } catch {
      /* si no valida, se sigue mostrando el aviso en «Tu ficha al día» */
    } finally {
      render.raceBusy = false;
    }
  }
  PartyUI.decorate();
  if ($('#save-status').textContent === 'Sin personaje abierto')
    $('#save-status').textContent = 'Guardado en este dispositivo';
  renderSheetFrame();
  // Si estabas escribiendo notas, el campo conserva el foco, el cursor y el desplazamiento.
  const typing = document.activeElement?.dataset?.autosave
    ? {
        f: document.activeElement.dataset.autosave,
        a: document.activeElement.selectionStart,
        b: document.activeElement.selectionEnd,
        top: document.activeElement.scrollTop,
      }
    : null;
  const main = $('#main');
  const combatDetails = new Map(
    [...main.querySelectorAll('[data-combat-detail]')].map(el => [el.dataset.combatDetail, el.open]),
  );
  const combatFocus = document.activeElement?.closest('#main .sheet-combat button');
  $('#main').innerHTML =
    (storageIssue ? `<div class="banner"><p>${esc(storageIssue)}</p>${button('Mi ficha', 'settings')}</div>` : '') +
    (view === 'combat'
      ? `<div id="table-requests">${TableUI.initiativeBanner() + TableUI.requestBanner()}</div>`
      : '') +
    (
      {
        combat,
        spells: spellPage,
        gear,
        character,
        traits: () =>
          header(
            'Tus rasgos.',
            Classes.label(state, true),
            button('Dotes', 'feat-add') + (ASI.slots(state).length ? button('Cambiar mejora o dote', 'asi-swap') : ''),
          ) +
          PartyUI.strixhavenCard(state) +
          GrantUI.card(state) +
          Campaign.traitsCard(state) +
          (typeof Cannon !== 'undefined' ? Cannon.card() : '') +
          `<section class="card section-space"><h2>Recursos de tus rasgos</h2>${PartyUI.resourceCards() || '<p>No tenés recursos de clase con usos limitados a este nivel.</p>'}</section>`,
        journal,
        class: () => PartyUI.classPage() + MulticlassUI.section(),
        table: TableUI.page,
      }[view] || combat
    )();
  for (const el of main.querySelectorAll('[data-combat-detail]')) {
    if (combatDetails.has(el.dataset.combatDetail)) el.open = combatDetails.get(el.dataset.combatDetail);
  }
  if (combatFocus) {
    const parent = combatFocus.closest('.ui-segment, .sheet-filters');
    const scope = parent ? main.querySelector(parent.matches('.ui-segment') ? '.ui-segment' : '.sheet-filters') : main;
    [...(scope?.querySelectorAll('button') || [])]
      .find(el =>
        combatFocus.hasAttribute('data-turn-trigger')
          ? el.hasAttribute('data-turn-trigger')
          : Object.keys(combatFocus.dataset).length &&
            Object.entries(combatFocus.dataset).every(([k, value]) => el.dataset[k] === value),
      )
      ?.focus({ preventScroll: true });
  }
  scrollTo(0, y);
  if (typing) {
    const el = document.querySelector(`[data-autosave="${typing.f}"]`);
    if (el) {
      el.focus({ preventScroll: true });
      el.setSelectionRange(typing.a, typing.b);
      el.scrollTop = typing.top;
    }
  }
  globalThis.Board?.refresh();
  refreshCombatDialog();
}
// Sin sección en la dirección (app.html a secas), el inicio; con una (#combat, #journal…), esa parte de la ficha.
// La ficha de un PNJ que abre el DM (?aliado=) nunca muestra el inicio.
function homeOrView() {
  const want = location.hash.slice(1);
  if (!want && !new URLSearchParams(location.search).has('aliado')) return 'home';
  return navs.some(x => x[0] === want) ? want : 'combat';
}
function go() {
  hideToast();
  closeCombatPopover();
  flushNotes();
  view = homeOrView();
  if (state && ['spells', 'gear', 'character', 'traits', 'class'].includes(view))
    globalThis.OfficialContent?.ready().catch(() => {});
  query = '';
  filter = 'all';
  render();
  scrollTo(0, 0);
}
$('#sheet-style').innerHTML = UIStyle.field();
$('#sheet-menu').addEventListener('click', e => {
  if (e.target.closest('[data-action], a')) e.currentTarget.hidePopover();
});
$('.skip').addEventListener('click', e => {
  e.preventDefault();
  $('#main').focus();
});
function editResources() {
  let d = R.stats(state);
  modal(
    'Recursos actuales',
    `<p class="small">Ingresá lo que te queda ahora. El máximo de PG sugerido (${d.maxHP}) usa los aumentos fijos hasta nivel ${state.level} salvo ajustes previos.</p><div class="form-grid">${field('PG máximos', 'máximo', d.maxHP, 'number', 'min="1" max="2000" required')}${field('PG actuales', 'PG', state.hp ?? '', 'number', 'min="0" max="2000" required')}${field('PG temporales', 'temporales', state.temp, 'number', 'min="0" max="9999" required')}${field('Inspiraciones disponibles', 'inspiración', state.inspirationSpent === null ? '' : d.inspirationMax - state.inspirationSpent, 'number', `min="0" max="${d.inspirationMax}" required`)}${field('Dados de Golpe disponibles', 'dados', state.hdSpent === null ? '' : R.totalLevel(state) - state.hdSpent, 'number', `min="0" max="${R.totalLevel(state)}" required`)}${d.slots.map((max, i) => (max ? field('Espacios disponibles de nivel ' + (i + 1), 'slot' + i, state.slotsSpent[i] === null ? '' : max - state.slotsSpent[i], 'number', `min="0" max="${max}" required`) : '')).join('')}</div>`,
    fd => {
      const max = number(fd, 'máximo', 1, 2000),
        hp = number(fd, 'PG', 0, max);
      commit('Ajuste de recursos actuales', s => {
        s.hpBase += max - R.stats(s).maxHP;
        s.hp = hp;
        s.hpConfirmed = true;
        s.temp = number(fd, 'temporales', 0, 9999);
        s.inspirationSpent = d.inspirationMax - number(fd, 'inspiración', 0, d.inspirationMax);
        s.hdSpent = R.totalLevel(s) - number(fd, 'dados', 0, R.totalLevel(s));
        delete s.hdSpentByDie;
        d.slots.forEach((n, i) => (s.slotsSpent[i] = n ? n - number(fd, 'slot' + i, 0, n) : 0));
      });
    },
  );
}
function editPool(type, index) {
  let max = poolMax(state, type, index),
    used = poolValue(state, type, index);
  modal(
    'Ajustar usos',
    field('Usos disponibles', 'usos', used === null ? '' : max - used, 'number', `min="0" max="${max}" required`),
    fd => commit('Ajuste de usos disponibles', s => setPool(s, type, index, max - number(fd, 'usos', 0, max))),
  );
}
function cast(id, ritual = false, placement = null, boardCastOptions = null) {
  const sp = spellById(id);
  if (ritual && !sp?.ritual) throw Error('No es ritual.');
  const MM = typeof Metamagic !== 'undefined' ? Metamagic : null;
  const reason = Combat.spellBlock(state, sp, ritual);
  // Con la acción ya usada, un conjuro de 1 acción todavía entra con Conjuro acelerado.
  const onlyQuick =
    reason &&
    !ritual &&
    MM?.knows(state, 'quickened') &&
    sp.time === 'Acción' &&
    !Combat.spellBlock(state, { ...sp, time: 'Adicional' }, ritual);
  if (reason && !onlyQuick) throw Error(reason);
  const special = Combat.specialCast(state, sp),
    grant = Grants.castingGrant(state, sp),
    featFree = special?.startsWith('feat-') || (special?.startsWith('grant') && !grant?.slotRequired),
    grantLabel = grant
      ? grant.origin +
        (grant.costResource
          ? ' · ' + grant.cost + ' ' + grant.costResource
          : grant.unlimited
            ? ' · sin espacio'
            : ' · uso del rasgo')
      : 'Iniciado de Strixhaven · sin espacio (1 por descanso largo)';
  const d = R.stats(state),
    caster = Classes.spellCaster(state, sp.id),
    casterStats = R.stats(caster),
    c = Combat.data(state),
    eligible = (grant?.slotRequired ? Combat.invocationSlots(state, sp) : Combat.availableSlots(state, sp)).map(x => [
      x.value,
      `${x.value === 'pact' ? 'Pacto · ' : ''}Nivel ${x.level} · ${x.left} disponibles`,
    ]);
  const table = sp.level
    ? R.slotTable(
        state,
        sp,
        [...new Set(eligible.map(x => (x[0] === 'pact' ? d.pact.level : Number(x[0]))))].sort((a, b) => a - b),
      )
    : '';
  let html = `<p>${esc(sp.text || sp.brief)}</p>${spellNumbersHtml(sp)}${table ? `<p class="small">${esc(table)}</p>` : ''}<p class="small">Dados: 1d4 = un dado de 4 caras; 2d6 = dos dados de 6 caras. «Modificador de lanzamiento» de este conjuro: ${sign(casterStats.mods[Classes.casting(caster).ability])}. ${esc(sp.materialEs || '')}</p><p class="small">${sp.level ? 'Conjuro de nivel ' + sp.level : 'Truco · no gasta espacio'} · ${esc(sp.time)} · ${esc(sp.range)}<br>${esc(sp.components)} · ${esc(sp.duration)}${ritual ? ' · Ritual: añade 10 minutos al lanzamiento.' : ''}</p>`;
  const impact = R.spellImpact(sp);
  if (!ritual && TableUI.link()) {
    html += placement
      ? `<p class="small">Punto elegido en el tablero · ${placement.hits.length} ficha(s) en la zona.</p>`
      : '';
    html += button(
      placement ? 'Cambiar punto en el tablero' : 'Apuntar en el tablero',
      'spell-map-aim',
      'secondary',
      `data-id="${esc(sp.id)}"`,
    );
  }
  if (!ritual && impact.choices.length)
    html += select('Tipo de daño de este lanzamiento', 'castType', [
      ...(impact.determined ? [['', 'Según el resultado']] : []),
      ...impact.choices.map(t => [t, t]),
    ]);
  if (sp.level && !ritual && (!special || featFree || grant?.slotRequired))
    html += select(
      'Cómo lanzarlo',
      'espacio',
      [...(featFree ? [[0, grantLabel]] : []), ...eligible],
      featFree ? 0 : eligible[0]?.[0],
    );
  if (special)
    html +=
      '<p class="tag">' +
      (special === 'free'
        ? 'Lanzamiento sin espacio autorizado por DM; controlá sus límites de uso.'
        : grant
          ? esc(
              grantLabel +
                '. ' +
                (grant.slotRequired
                  ? 'Gasta un uso del rasgo y un espacio de brujo.'
                  : grant.freeResource
                    ? 'El uso se recupera con un descanso ' + (grant.reset === 'short' ? 'corto o largo.' : 'largo.')
                    : '') +
                ' ' +
                (grant.note || ''),
            )
          : featFree
            ? 'Podés usar el lanzamiento gratuito de Iniciado de Strixhaven o elegir un espacio. El gratuito vuelve con un descanso largo.'
            : 'Gasta un uso de Arcanum; no gasta espacio de pacto.') +
      '</p>';
  if (sp.concentration || ritual)
    html += `<div class="banner"><p>${state.concentration ? 'Al iniciar, termina tu concentración en ' + esc(spellName(state.concentration)) + '.' : 'Requiere concentración.'}</p></div>`;
  if (Combat.kind(sp) === 'reaction' && !ritual)
    html +=
      '<label class="check"><input type="checkbox" name="válido" required>Se cumple el desencadenante de esta reacción y sus requisitos de alcance y objetivo.</label>';
  if (sp.id === 'silvery')
    html +=
      field('Quién recibe la ventaja (opcional)', 'ventaja', '', 'text', 'maxlength="100"') +
      '<p class="small">Otra criatura que veas a 60 pies, incluido vos. El enemigo repite el d20 exitoso y usa el menor: podría seguir teniendo éxito.</p>';
  if (sp.id === 'heat-metal' && !ritual)
    html +=
      field(
        'Objeto metálico calentado (opcional)',
        'heatObject',
        '',
        'text',
        'maxlength="150" placeholder="La coraza del guardia"',
      ) +
      '<p class="small">El daño inicial es automático. En tus turnos siguientes podés repetirlo con una acción adicional, sin otro espacio, mientras mantengas concentración y siga siendo el mismo objeto.</p>';
  if (sp.id === 'shillelagh') {
    const weapons = Effects.shillelaghTargets(state);
    if (!weapons.length) throw Error('Agregá un garrote o bastón a tu equipo primero.');
    html += select(
      'Arma empuñada',
      'shillelaghWeapon',
      weapons.map(w => [w.id, w.name]),
      weapons[0].id,
    );
    html += '<p class="small">Cuando sueltes el arma, usá «Soltar arma» en En curso.</p>';
  }
  if (!ritual && MM) html += MM.castFields(state, sp);
  if (onlyQuick)
    html += `<div class="banner"><p>${esc(reason)} Solo podés lanzarlo con <b>Conjuro acelerado</b>.</p></div>`;
  if (!c.active)
    html +=
      '<p class="small">Fuera del seguimiento: se registran espacios, reacción y concentración. Activá «Mi turno» en Combate para controlar acción y adicional.</p>';
  const missileOptions =
    sp.id === 'magic-missile' && !ritual && placement ? globalThis.Board?.missileOptions(placement, sp) || [] : [];
  if (missileOptions.length) {
    const options = missileOptions.map(({ id, name }) => [id, name]);
    const max = Math.max(
      1,
      grant?.castLevel || 1,
      ...eligible.map(([value]) => (value === 'pact' ? d.pact.level : Number(value))),
    );
    html +=
      '<fieldset id="spell-missile-targets" class="target-list"><legend>Asigná cada dardo</legend>' +
      Array.from(
        { length: BoardSpells.missileCount(max) },
        (_, i) => '<div data-dart>' + select('Dardo ' + (i + 1), 'dart', options, placement.tokenId) + '</div>',
      ).join('') +
      '<p class="small muted">Podés elegir la misma criatura para varios dardos.</p></fieldset>';
  }
  const wardOptions = placement && !ritual ? globalThis.Board?.wardTargets(placement, sp, sp.level) || [] : [];
  const rayCount =
    !ritual && sp.id === 'eldritch-blast' ? globalThis.BoardSpells?.beamCount(R.totalLevel(state)) || 1 : 0;
  const rayOptions = rayCount > 1 && placement ? globalThis.Board?.missileOptions(placement, sp) || [] : [];
  if (rayOptions.length) {
    const options = rayOptions.map(t => [t.id, t.name]);
    html +=
      '<fieldset class="target-list"><legend>Elegí los objetivos de los rayos</legend>' +
      Array.from({ length: rayCount }, (_, i) => select('Rayo ' + (i + 1), 'ray', options, placement.tokenId)).join(
        '',
      ) +
      '</fieldset>';
  }
  if (sp.id === 'wall-of-fire' && placement?.tokens.length)
    html += `<p class="banner">El muro atraviesa las casillas de ${placement.tokens.length} criatura(s). Pueden recibir daño.</p>`;
  if (sp.id === 'wall-of-fire' && !ritual && placement)
    html += select(
      'Lado caliente (mirando desde el inicio hacia el extremo)',
      'wallSide',
      [
        ['right', 'Derecha'],
        ['left', 'Izquierda'],
      ],
      'right',
    );
  if (sp.id === 'spiritual-weapon' && !ritual && placement)
    html += select(
      'Forma del arma espiritual',
      'spiritForm',
      [
        ['hammer', 'Martillo'],
        ['mace', 'Maza'],
        ['axe', 'Hacha'],
      ],
      'hammer',
    );
  if (wardOptions.length)
    html +=
      '<fieldset class="target-list"><legend>Elegí las criaturas</legend>' +
      wardOptions
        .map(
          t =>
            `<label class="check"><input type="checkbox" name="ward" value="${esc(t.id)}" ${t.id === placement.tokenId ? 'checked' : ''}>${esc(t.name)}</label>`,
        )
        .join('') +
      '<p class="small muted">Hasta tres criaturas con un espacio de nivel 1. Una más por cada nivel superior.</p></fieldset>';
  const register = fd => {
    const slot =
      sp.level && !ritual && (!special || featFree || grant?.slotRequired)
        ? fd.get('espacio') === 'pact'
          ? 'pact'
          : number(fd, 'espacio', featFree ? 0 : sp.level, 9)
        : 0;
    const castLevel = slot === 'pact' ? d.pact.level : slot || grant?.castLevel || sp.level;
    // Metamagia: el conjuro de esta vez (acelerado, distante, extendido…) y su coste en puntos.
    const pick = MM && !ritual ? MM.fromForm(fd) : { picks: [] };
    const mm = MM && !ritual ? MM.plan(state, sp, pick.picks, { slot: castLevel, damageType: pick.damageType }) : null;
    if (onlyQuick && !mm?.keys.includes('quickened')) throw Error(reason);
    if (mm?.cost > MM.points(state))
      throw Error(`La metamagia elegida cuesta ${mm.cost} punto(s) y te quedan ${MM.points(state)}.`);
    const now = { ...(mm?.sp || sp), castAbility: Classes.casting(Classes.spellCaster(state, sp.id, slot)).ability };
    const selectedType = impact.choices.includes(fd.get('castType')) ? fd.get('castType') : '';
    const types = R.castDamageTypes(impact, selectedType, mm?.roll);
    const kinds = [...types, ...(impact.healing ? ['heal'] : [])];
    if (!kinds.length) kinds.push('magic');
    let point = null;
    if (!ritual && placement) {
      point = globalThis.Board?.spellPlacement(now, placement.cell, castLevel, placement.aim, placement.tokenId);
      if (
        !point ||
        point.map !== placement.map ||
        point.campaign !== placement.campaign ||
        point.actorId !== placement.actorId
      )
        throw Error('El mapa o la ficha cambió. Volvé a elegir el punto.');
    } else if (!ritual && globalThis.Board?.isOpen()) point = Board.selectedPlacement(now, castLevel);
    if (point?.error) throw Error(point.error);
    if (boardCastOptions && placement && point)
      point = Board.prepareCompactCast(point, now, castLevel, boardCastOptions);
    if (!boardCastOptions && point && sp.id === 'magic-missile')
      point = Board.assignMissiles(point, now, castLevel, fd.getAll('dart'));
    if (!boardCastOptions && point && wardOptions.length)
      point = Board.assignWard(point, now, castLevel, fd.getAll('ward'));
    if (point && sp.id === 'spiritual-weapon') point.weaponForm = BoardSpells.weaponForm(fd.get('spiritForm'));
    if (!boardCastOptions && point && sp.id === 'wall-of-fire') point.wallSide = fd.get('wallSide') === 'left' ? -1 : 1;
    if (point && rayOptions.length) point = Board.assignRays(point, now, rayCount, fd.getAll('ray'));
    else if (point && rayCount) point.beams = rayCount;
    commit(
      (ritual ? 'Ritual: ' : 'Lanzado: ') +
        sp.name +
        (slot ? ' · ' + (slot === 'pact' ? 'pacto nivel ' + castLevel : 'espacio ' + slot) : '') +
        (mm?.label || '') +
        (mm?.cost ? ` (${mm.cost} pt)` : ''),
      s => {
        Combat.cast(s, now, slot, ritual);
        if (mm?.cost) MM.pay(s, mm.cost);
        if (!ritual)
          Effects.fromSpell(s, now, {
            slot: castLevel,
            object: fd.get('heatObject') || '',
            weaponId: fd.get('shillelaghWeapon'),
          });
        const target = String(fd.get('ventaja') || '').trim();
        if (sp.id === 'silvery' && target) {
          const effects = Combat.data(s).effects;
          const old = effects.find(x => x.kind === 'advantage' && x.target.toLowerCase() === target.toLowerCase());
          if (old) old.target = target;
          else effects.push({ id: uid(), kind: 'advantage', target, value: 0 });
        }
      },
    );
    // Si el conjuro tiene ataque, salvación o dados, se abre su tirada.
    const zone =
      point?.area && RollUI.zoneRoll(now, castLevel, selectedType ? types.join(' y ') : '', fd.get('spellDice'));
    const boardCast = point && Board.projectSpell(point, kinds, now, castLevel, zone);
    if (!point && !ritual && ['shield', 'shillelagh'].includes(sp.id))
      globalThis.BoardPlayer?.projectAbility(sp.id, sp.name);
    if (boardCastOptions)
      return RollUI.resolveBoardCast(now, castLevel, {
        ...boardCastOptions,
        placement: point,
        boardCast,
        types: selectedType ? types.join(' y ') : '',
      });
    if (
      !ritual &&
      RollUI.rollable(sp) &&
      !(point && ['spiritual-weapon', 'thunderous-smite'].includes(sp.id)) &&
      !(boardCast?.zone && (BoardSpells.movingEffect(sp.id) || !BoardSpells.zoneRule(sp.id).initial))
    )
      setTimeout(() =>
        RollUI.spell(now, castLevel, {
          mm: mm?.roll,
          types: selectedType ? types.join(' y ') : '',
          placement: point,
          boardCast,
          castKinds: point ? null : kinds,
        }),
      );
    else
      toast(
        ritual
          ? 'Ritual iniciado. Controlá su tiempo en mesa.'
          : 'Lanzamiento registrado' +
              (mm?.notes.length ? ' con ' + mm.notes.join(', ') : '') +
              '. Resolvé el efecto y las tiradas en mesa.',
      );
  };
  if (boardCastOptions) return register(boardCastOptions.form);
  modal(ritual ? 'Lanzamiento ritual' : sp.name, html, register, ritual ? 'Iniciar ritual' : 'Registrar lanzamiento');
  if (missileOptions.length) {
    const form = document.getElementById('dialog-form');
    const updateDarts = () => {
      const chosen = form.elements.espacio?.value;
      const level = chosen === 'pact' ? d.pact.level : Number(chosen) || grant?.castLevel || sp.level;
      const count = BoardSpells.missileCount(level);
      form.querySelectorAll('[data-dart]').forEach((row, i) => {
        row.hidden = i >= count;
        row.firstElementChild.querySelector('select').disabled = row.hidden;
      });
    };
    updateDarts();
    form.elements.espacio?.addEventListener('change', updateDarts);
  }
}
function customSpell(id) {
  let source = id ? spellById(id) : null;
  let isCustom = source && state.customSpells.some(x => x.id === id);
  modal(
    source ? 'Editar referencia del conjuro' : 'Crear conjuro',
    `${source && !isCustom ? '<p class="small">Se creará una versión personal de esta referencia, conservando si lo tenías conocido o como extra.</p>' : ''}<div class="form-grid">${field('Nombre', 'nombre', source?.name || '', 'text', 'required maxlength="150"')}${field('Nivel (0 = truco)', 'nivel', source?.level ?? 1, 'number', 'min="0" max="9" required')}${select(
      'Tiempo',
      'tiempo',
      ['Acción', 'Adicional', 'Reacción', 'Especial'].map(x => [x, x]),
      source?.time || 'Acción',
    )}${field('Alcance', 'alcance', source?.range || '', 'text', 'required maxlength="100"')}${field('Componentes', 'componentes', source?.components || '', 'text', 'required maxlength="500"')}${field('Duración', 'duración', source?.duration || '', 'text', 'required maxlength="100"')}</div>${field('Fuente', 'fuente', source?.source || 'DM', 'text', 'maxlength="100" required')}${field('Resumen', 'resumen', source?.brief || '', 'text', 'maxlength="1000" required')}${area('Descripción completa', 'descripción', source?.text || '')}<label class="check"><input name="concentración" type="checkbox" ${source?.concentration ? 'checked' : ''}>Concentración</label><label class="check"><input name="ritual" type="checkbox" ${source?.ritual ? 'checked' : ''}>Ritual</label><label class="check"><input name="bardo" type="checkbox" ${source?.bard !== false ? 'checked' : ''}>Pertenece a mi lista de clase o fue autorizado como selección normal por el DM.</label>`,
    fd => {
      const newId = isCustom ? id : uid();
      let sp = {
        id: newId,
        name: String(fd.get('nombre')).trim(),
        level: number(fd, 'nivel', 0, 9),
        time: fd.get('tiempo'),
        range: fd.get('alcance'),
        components: fd.get('componentes'),
        duration: fd.get('duración'),
        source: fd.get('fuente'),
        brief: fd.get('resumen'),
        text: fd.get('descripción'),
        concentration: fd.has('concentración'),
        ritual: fd.has('ritual'),
        bard: fd.has('bardo'),
        classes: source
          ? source.classes || ClassData.spellClasses[source.id] || [Classes.id(state)]
          : fd.has('bardo')
            ? [Classes.id(state)]
            : [],
      };
      commit('Referencia de conjuro: ' + sp.name, s => {
        if (isCustom) s.customSpells[s.customSpells.findIndex(x => x.id === id)] = sp;
        else s.customSpells.push(sp);
        if (source && s.known.includes(id) && (sp.level !== source.level || sp.bard !== source.bard))
          throw Error('Para cambiar el nivel o la lista, quitá primero el conjuro del repertorio.');
        if (source && !isCustom) {
          s.known = s.known.map(x => (x === id ? newId : x));
          s.secretKnown = s.secretKnown.map(x => (x === id ? newId : x));
          s.extras = s.extras.map(x => (x === id ? newId : x));
          if (s.prepared) s.prepared = s.prepared.map(x => (x === id ? newId : x));
          if (s.spellModes?.[id]) {
            s.spellModes[newId] = s.spellModes[id];
            delete s.spellModes[id];
          }
          for (const k in s.arcanum || {}) if (s.arcanum[k] === id) s.arcanum[k] = newId;
          if (s.concentration === id) s.concentration = newId;
        }
      });
      toast(source ? 'Referencia guardada.' : 'Conjuro creado. Podés elegirlo en Gestionar conjuros.');
    },
  );
}
function rest() {
  modal(
    'Un respiro en el camino',
    `<p>Elegí el descanso que completaste.</p><div class="actions">${button('Descanso corto', 'short-rest', '')}${button('Descanso largo', 'long-rest', 'secondary')}</div><p class="small section-space">Corto: al menos una hora. Largo: al menos ocho horas y como máximo sus beneficios una vez por 24 horas. La ficha no avanza el tiempo por vos.</p>`,
  );
}
function longRest() {
  if (state.hp === 0) throw Error('Para obtener los beneficios del descanso largo debés iniciarlo con al menos 1 PG.');
  const recover = Math.max(1, Math.floor(R.totalLevel(state) / 2));
  const max = R.stats(state).maxHP;
  const exhausted = R.exhaustion(state);
  const form = modal(
    'Descanso largo completado',
    UIDialog.section(`<div class="dialog-spread"><h3>${esc(state.name)}</h3>${UIDialog.help('Descanso largo', 'Completá al menos 8 horas de descanso. Solo podés beneficiarte una vez cada 24 horas y necesitás al menos 1 PG al empezar.')}</div>
      <dl class="dialog-summary"><div><dt>Puntos de golpe</dt><dd>${state.hp ?? '—'} → ${max} PG</dd></div>
      <div><dt>Dados de Golpe</dt><dd>Hasta ${recover} gastados</dd></div>
      <div><dt>Espacios y recursos</dt><dd>Se recuperan los gastados</dd></div></dl>
      ${state.hdSpent === null ? field('Dados de Golpe disponibles antes del descanso', 'dados', '', 'number', `min="0" max="${R.totalLevel(state)}" required`) : ''}`) +
      UIDialog.section(`<label class="check"><input name="completo" type="checkbox" required>Confirmo que completé un descanso válido y lo inicié con al menos 1 PG.</label>${exhausted ? '<label class="check"><input name="ateAndDrank" type="checkbox">Comí y bebí durante el descanso. Reduce el agotamiento en un nivel.</label><p class="dialog-result" data-long-result aria-live="polite"></p>' : ''}
      ${UIDialog.note('Se limpian PG temporales y concentración. Las condiciones se conservan para que revises su duración.')}`),
    fd => {
      let charged = [];
      commit('Descanso largo completado', s => {
        if (s.hdSpent === null) s.hdSpent = R.totalLevel(s) - number(fd, 'dados', 0, R.totalLevel(s));
        Classes.recoverHitDice(s, recover);
        s.temp = 0;
        s.inspirationSpent = 0;
        s.slotsSpent = Array(9).fill(0);
        s.reactionUsed = false;
        s.concentration = null;
        s.combatState = Combat.fresh();
        Classes.reset(s, 'long', { ateAndDrank: fd.has('ateAndDrank') });
        Effects.tick(s, 8 * 600);
        // Después del descanso: si bajó el agotamiento de 4, el máximo vuelve a ser el completo.
        s.hp = R.stats(s).maxHP;
        s.death = { success: 0, failure: 0 };
        s.universalSpent = 0;
        s.infectiousSpent = 0;
        s.extraResources.forEach(x => {
          if (x.reset !== 'manual') x.spent = 0;
        });
        // Objetos mágicos: las cargas se recuperan «al amanecer».
        charged = MagicItems.dawn(s);
      });
      toast(
        charged.length
          ? 'Descanso largo. ' + charged.join(' · ') + '.'
          : `Descanso largo · ${state.hp} PG · Agotamiento ${state.exhaustion}.`,
      );
    },
    'Aplicar descanso',
  );
  if (exhausted) {
    const update = () => {
      const fed = form.elements.ateAndDrank.checked;
      form.querySelector('[data-long-result]').textContent =
        `Agotamiento ${exhausted} → ${exhausted - Number(fed)} · ${fed && exhausted === 4 ? R.stats({ ...state, exhaustion: 3 }).maxHP : max} PG al terminar.`;
    };
    form.addEventListener('change', update);
    update();
  }
}
function itemEdit(id) {
  const x = state.inventory.find(x => x.id === id);
  modal(
    x ? 'Editar objeto' : 'Añadir objeto',
    `${field('Nombre', 'nombre', x?.name || '', 'text', 'required maxlength="200"')}<div class="form-grid">${field('Cantidad', 'cantidad', x?.qty ?? 1, 'number', 'min="0" max="999999" required')}${select(
      'Categoría',
      'categoría',
      ['Equipo', 'Armas', 'Armaduras', 'Paquete', 'Consumibles', 'Transporte', 'Tesoro', 'Otro'].map(x => [x, x]),
      x?.category || 'Equipo',
    )}${field('Peso unitario (lb, opcional)', 'peso', x?.weight ?? '', 'number', 'min="0" max="999999" step="0.01"')}${field('Ubicación', 'ubicación', x?.location || 'Sin asignar', 'text', 'maxlength="200"')}</div>${EquipmentUI.itemFields(x)}${area('Descripción / propiedades', 'notas', x?.notes || '')}${x ? button('Eliminar objeto', 'item-delete', 'danger', `data-id="${esc(x.id)}"`) : ''}`,
    fd => {
      const obj = {
        ...x,
        id: x?.id || uid(),
        name: String(fd.get('nombre')).trim(),
        qty: number(fd, 'cantidad', 0, 999999),
        category: fd.get('categoría'),
        notes: fd.get('notas'),
        location: fd.get('ubicación'),
        weight: fd.get('peso') === '' ? null : Number(fd.get('peso')),
      };
      if (fd.get('equipmentId')) obj.equipmentId = String(fd.get('equipmentId'));
      if (!obj.name) throw Error('Escribí un nombre.');
      commit((x ? 'Editado: ' : 'Añadido: ') + obj.name, s => {
        if (x) s.inventory[s.inventory.findIndex(a => a.id === x.id)] = obj;
        else s.inventory.push(obj);
      });
    },
  );
}
function goldEdit() {
  modal(
    'Saldo de monedas',
    `<p class="small">pc cobre · pp plata · pe electro · po oro · ppt platino.</p><div class="form-grid">${[
      ['cp', 'Cobre'],
      ['sp', 'Plata'],
      ['ep', 'Electro'],
      ['gp', 'Oro'],
      ['pp', 'Platino'],
    ]
      .map(([k, l]) => field(l, k, state.gold[k], 'number', 'min="0" max="99999999" required'))
      .join('')}</div>`,
    fd =>
      commit('Saldo de monedas confirmado', s => {
        for (let k in s.gold) s.gold[k] = number(fd, k, 0, 99999999);
        s.goldConfirmed = true;
      }),
  );
}
function transaction() {
  modal(
    'Ingreso o gasto',
    `<div class="form-grid">${select(
      'Movimiento',
      'tipo',
      [
        ['income', 'Ingreso'],
        ['expense', 'Gasto'],
      ],
      'expense',
    )}${field('Cantidad', 'cantidad', '', 'number', 'min="0.01" max="999999" step="0.01" required')}${select(
      'Moneda',
      'moneda',
      [
        ['1', 'Cobre'],
        ['10', 'Plata'],
        ['50', 'Electro'],
        ['100', 'Oro'],
        ['1000', 'Platino'],
      ],
      '100',
    )}</div>${field('Motivo', 'motivo', '', 'text', 'required maxlength="200"')}<p class="small">Las monedas se guardan como son: un ingreso suma esa moneda y un gasto paga con lo que tenés, dando cambio si hace falta romper una moneda grande.</p>`,
    fd => {
      const amount = Number(fd.get('cantidad')),
        unit = Number(fd.get('moneda')),
        coin = { 1: 'cp', 10: 'sp', 50: 'ep', 100: 'gp', 1000: 'pp' }[unit];
      let value = amount * unit;
      if (!coin || !Number.isFinite(value) || value <= 0 || Math.abs(value - Math.round(value)) > 0.00001)
        throw Error('El importe debe equivaler a una cantidad entera de cobre.');
      value = Math.round(value);
      // Monedas enteras de la elegida; una fracción («2,5 po») se reparte en oro, plata y cobre.
      const coins = Number.isInteger(amount)
        ? { [coin]: amount }
        : { gp: Math.floor(value / 100), sp: Math.floor((value % 100) / 10), cp: value % 10 };
      const income = fd.get('tipo') === 'income',
        next = income
          ? Object.fromEntries(
              ['cp', 'sp', 'ep', 'gp', 'pp'].map(k => [k, Math.min(99999999, state.gold[k] + (coins[k] || 0))]),
            )
          : PartyView.pay(state.gold, coins);
      if (!next) throw Error('No alcanza el saldo: tenés ' + PartyView.goldText(state.gold) + '.');
      commit(
        `${income ? 'Ingreso' : 'Gasto'}: ${fd.get('cantidad')} ${{ cp: 'pc', sp: 'pp', ep: 'pe', gp: 'po', pp: 'ppt' }[coin]} · ${fd.get('motivo')}`,
        s => {
          s.gold = next;
          s.goldConfirmed = true;
        },
      );
    },
  );
}
function editStats() {
  let d = R.stats(state);
  modal(
    'Características y armadura',
    `<div class="form-grid">${Object.entries(R.attrs)
      .map(([k, l]) => field(l, k, state.abilities[k], 'number', 'min="1" max="30" required'))
      .join(
        '',
      )}${field('Base de CA (sin DES)', 'base', state.acBase, 'number', 'min="0" max="40" required')}${field('Otros bonos de CA', 'bonus', state.acBonus, 'number', 'min="-20" max="30" required')}</div><p class="small">Los cambios de CON ajustan los PG máximos retroactivamente (${state.level} niveles). Conservamos tus PG actuales, limitados al nuevo máximo. La armadura se calcula como base + DES + otros bonos; para armaduras con límite de DES, ajustá el bono manualmente.</p>`,
    fd =>
      commit('Características actualizadas', s => {
        for (let k in R.attrs) s.abilities[k] = number(fd, k, 1, 30);
        s.acBase = number(fd, 'base', 0, 40);
        s.acBonus = number(fd, 'bonus', -20, 30);
        const next = R.stats(s);
        if (s.hp !== null) s.hp = Math.min(s.hp, next.maxHP);
        if (s.inspirationSpent !== null) s.inspirationSpent = Math.min(s.inspirationSpent, next.inspirationMax);
        s.infectiousSpent = Math.min(s.infectiousSpent, next.inspirationMax);
      }),
  );
}
function levelup() {
  PartyUI.levelup();
}
function character() {
  return PartyUI.character();
}
function spellPage() {
  return PartyUI.spells();
}
function settings() {
  modal(
    'Mi ficha',
    `${field('Nombre', 'nombre', state.name, 'text', 'required maxlength="100"')}${UIStyle.field()}<div class="actions">${button('Ajustar recursos', 'resources')}${button('Características', 'stats')}${button('Foto del personaje', 'portrait-edit')}${button('Recurso personalizado', 'resource-new')}</div><div class="divider"></div><h3>Copias y dispositivos</h3><p class="settings-copy">${typeof AccountUI !== 'undefined' ? AccountUI.copyTag(KEY) : ''}</p><p class="small">${esc(PartyUI.storageHelp())}</p><div class="actions">${PartyUI.accountReady() ? button('Tu cuenta', 'account', '') : ''}${button('Imprimir / PDF', 'print-sheet', '')}${button('Exportar JSON', 'backup', '')}${button('Importar JSON', 'import')}${button('Recuperar copia anterior', 'recover')}${rawBroken ? button('Descargar datos no legibles', 'raw-backup') : ''}</div><div class="divider"></div><p class="small">El nivel actual es ${state.level}. Los PG máximos ${state.hpConfirmed ? 'fueron confirmados' : 'están sugeridos con aumento fijo'}. Para impresiones, usá la versión PDF de tu ficha o la función del navegador.</p>${button('Eliminar personaje', 'reset', 'danger')}`,
    fd => commit('Nombre actualizado', s => (s.name = String(fd.get('nombre')).trim())),
  );
}
function sources() {
  modal(
    'Reglas y créditos',
    `<p>Ficha para <b>D&D 5e 2014</b>. Las reglas de mesa del DM prevalecen sobre la referencia. Los cálculos automáticos cubren las 13 clases, la multiclase, los ataques con armas, las dotes más comunes, la magia de linaje y los objetos mágicos del catálogo; otras excepciones se registran y ajustan manualmente.</p><p><a href="https://media.wizards.com/2023/downloads/dnd/SRD_CC_v5.1.pdf" target="_blank" rel="noopener">SRD 5.1</a></p><p class="small">Referencias resumidas para uso de mesa de los libros de la línea 2014. Los libros se habilitan en cada ficha o los elige el DM para su mesa. Los conjuros incluyen resúmenes de uso en español; las excepciones y tablas se consultan en su fuente. Aplicación no oficial, sin afiliación con Wizards of the Coast.</p><p class="small">This work includes material taken from the System Reference Document 5.1 (“SRD 5.1”) by Wizards of the Coast LLC and available at https://dnd.wizards.com/resources/systems-reference-document. The SRD 5.1 is licensed under the Creative Commons Attribution 4.0 International License available at https://creativecommons.org/licenses/by/4.0/legalcode.</p><p class="small"><b>Tus datos.</b> Tus fichas se guardan en este dispositivo. Si te unís a una mesa, el servidor (Supabase) guarda tu ficha y el DM puede verla. Los demás jugadores reciben un resumen, tus tiradas compartidas y tu nombre de jugador. El ingreso usa Cloudflare Turnstile contra bots y podés usar tu email para abrir tus fichas en otros dispositivos. Con una cuenta, cada ficha también se copia en ese servidor. Nada sale de este dispositivo si no te unís a una mesa ni creás una cuenta.</p>`,
  );
}
const actions = {
  'toast-dismiss': hideToast,
  settings: settings,
  resources: editResources,
  stats: editStats,
  rest: rest,
  'long-rest': longRest,
  levelup: levelup,
  'spell-manage': () => PartyUI.manageSpells(),
  'spell-new': () => customSpell(),
  'spell-edit': e => customSpell(e.dataset.id),
  cast: e => (TableUI.link() && globalThis.BoardPlayer ? BoardPlayer.openCast(e.dataset.id) : cast(e.dataset.id)),
  ritual: e => cast(e.dataset.id, true),
  sources: sources,
  backup: () => {
    const name =
      state.name
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase()
        .replace(/[^\p{L}\p{N}]+/gu, '-')
        .replace(/^-+|-+$/g, '') || 'personaje';

    download(name + '-' + new Date().toISOString().slice(0, 10) + '.json', JSON.stringify(state, null, 2));
    toast('Copia exportada.');
  },
  'raw-backup': () => download('ficha-datos-por-recuperar.txt', rawBroken || '', 'text/plain'),
  undo: () => {
    if (!history.length) throw Error('No hay cambios para deshacer en esta sesión.');
    let previous = history.pop(),
      before = clone(state);
    state = previous;
    persist(before);
    render();
    toast('Último cambio deshecho.');
  },
  import: () => $('#import-file').click(),
  recover: () => {
    let raw = localStorage.getItem(BACKUP);
    if (!raw) throw Error('No hay una copia anterior.');
    const imported = R.validate(JSON.parse(raw));
    confirmAction(
      'Recuperar copia anterior',
      'Se reemplaza la ficha abierta. Podés exportarla antes de continuar.',
      () => {
        const before = clone(state);
        history.push(before);
        state = imported;
        rawBroken = null;
        persist(before);
        render();
        toast('Copia anterior recuperada.');
      },
    );
  },
  reset: () =>
    confirmAction(
      'Eliminar personaje',
      'Se borra este personaje de este dispositivo. Exportá una copia antes si querés conservarlo.',
      () => CharacterStorage.removeActive(),
      'Eliminar',
      { danger: true },
    ),
  damage: () => {
    if (state.hp === null) throw Error('Confirmá primero tus PG actuales.');
    const raw = Number($('#hp-amount').value);
    if (!Number.isInteger(raw) || raw < 1 || raw > 9999) throw Error('Usá una cantidad de daño válida.');
    const adj = Defenses.apply(state, [{ amount: raw, type: $('#hp-type')?.value }]),
      n = adj.total;
    const why = adj.notes.length ? ' (' + adj.notes.join('; ') + ')' : '';
    if (!n) {
      closeCombatPopover();
      return toast('No recibís daño' + why + '.');
    }
    const conc = state.concentration;
    let wild = null;
    commit('Daño recibido: ' + n, s => {
      wild = Combat.takeDamage(s, n, !!$('#hp-critical')?.checked);
    });
    closeCombatPopover();
    if (wild?.beast)
      return toast(
        wild.reverted
          ? `Tu forma salvaje cae (${wild.beast} de daño): volvés a tu forma${wild.toCharacter ? ' y recibís ' + wild.toCharacter : ''}.`
          : `La bestia recibe ${wild.beast} de daño${why}.`,
      );
    toast(
      conc && state.hp > 0
        ? `Daño registrado: ${n}${why}. Resolvé la salvación en «Concentración».`
        : `Daño registrado: ${n}${why}.${Combat.dead(state) ? ' El personaje murió.' : ''}`,
    );
  },
  heal: () => {
    if (state.hp === null) throw Error('Confirmá primero tus PG actuales.');
    let n = Number($('#hp-amount').value);
    if (!Number.isInteger(n) || n < 1 || n > 9999) throw Error('Usá una cantidad de curación válida.');
    commit('Curación: ' + n, s => {
      Companions.heal(s, n);
    });
    closeCombatPopover();
    toast('Curación registrada.');
  },
  temp: () =>
    modal(
      'PG temporales',
      field('Nuevo valor', 'temporales', state.temp, 'number', 'min="0" max="9999" required') +
        '<p class="small">No se suman con otros PG temporales: elegí qué valor conservar.</p>',
      fd => commit('PG temporales ajustados', s => (s.temp = number(fd, 'temporales', 0, 9999))),
    ),
  pip: e => {
    let t = e.dataset.type,
      i = t === 'slot' ? Number(e.dataset.index) : e.dataset.index,
      u = poolValue(state, t, i),
      max = poolMax(state, t, i);
    if (u === null) return editPool(t, i);
    let next = u + (Number(e.dataset.pip) < u ? -1 : 1);
    commit(
      'Uso ' +
        (next > u ? 'gastado' : 'recuperado') +
        ': ' +
        (t === 'slot'
          ? 'espacio Nv. ' + (i + 1)
          : t === 'inspiration'
            ? 'Inspiración'
            : t === 'hd'
              ? 'Dado de Golpe'
              : t),
      s => setPool(s, t, i, Math.max(0, Math.min(max, next))),
    );
  },
  'pool-edit': e => editPool(e.dataset.type, e.dataset.type === 'slot' ? Number(e.dataset.index) : e.dataset.index),
  reaction: () =>
    commit('Reacción ' + (state.reactionUsed ? 'recuperada' : 'gastada'), s => (s.reactionUsed = !s.reactionUsed)),
  turn: () => {
    commit('Inicio de mi turno: reacción disponible', s => (s.reactionUsed = false));
    toast('Reacción recuperada.');
  },
  'ritual-complete': () =>
    commit('Ritual completado: ' + spellName(state.ritualCasting), s => Combat.completeRitual(s)),
  'concentration-end': () =>
    commit('Concentración terminada', s => {
      Combat.endConcentration(s);
    }),
  'ammo-recover': e => {
    const keep = e.dataset.keep === '1',
      back = Attacks.ammoRecovery(state).reduce((t, x) => t + x.back, 0);
    commit(keep ? `Munición recuperada: ${back}` : 'Munición gastada sin recuperar', s => Attacks.recoverAmmo(s, keep));
  },
  'encumbrance-variant': e =>
    commit(e.checked ? 'Regla variante de carga activada' : 'Regla variante de carga desactivada', s => {
      s.encumbranceVariant = e.checked;
    }),
  exhaustion: e => {
    const next = Math.max(0, Math.min(6, Number(e.dataset.level ?? R.exhaustion(state) + Number(e.dataset.delta))));
    if (next === R.exhaustion(state)) return;
    const apply = () =>
      commit(`Agotamiento ${next}`, s => {
        s.exhaustion = next;
        // Nivel 4: PG máximos a la mitad (los actuales no pueden superarlos). Nivel 6: muerte.
        if (s.hp !== null) s.hp = Math.min(s.hp, R.stats(s).maxHP);
        if (next === 6) {
          s.hp = 0;
          s.death = { success: 0, failure: 3 };
          Combat.condition(s, 'Inconsciente', true);
        }
      });
    if (next === 6)
      confirmAction(
        'Agotamiento 6',
        'El sexto nivel de agotamiento es la muerte: la ficha queda a 0 PG con tres salvaciones fallidas.',
        apply,
        'Aplicar',
        { danger: true },
      );
    else apply();
  },
  condition: e => {
    let c = e.dataset.condition;
    commit((state.conditions.includes(c) ? 'Quitada: ' : 'Añadida: ') + c, s => {
      Combat.condition(s, c, !s.conditions.includes(c));
    });
  },
  'death-stabilize': () =>
    commit('Personaje estabilizado', s => {
      if (s.hp !== 0 || Combat.dead(s)) throw Error('El personaje no se puede estabilizar.');
      s.death = { success: 3, failure: 0 };
    }),
  'death-revive': () =>
    confirmAction('Resucitar personaje', 'Confirmá que el DM resolvió la resurrección. La ficha recupera 1 PG.', () =>
      commit('Personaje resucitado', s => {
        if (!Combat.dead(s)) throw Error('El personaje no está muerto.');
        s.death = { success: 0, failure: 0 };
        Companions.heal(s, 1);
      }),
    ),
  death: e =>
    commit('Salvación de muerte registrada', s => {
      const kind = e.dataset.kind;
      Combat.deathSave(s, kind === 'success' ? 10 : 2);
    }),
  'death-reset': () => commit('Salvaciones de muerte reiniciadas', s => (s.death = { success: 0, failure: 0 })),
  dice: () =>
    modal(
      'Tirada de dados',
      `<div class="form-grid">${field('Cantidad', 'cantidad', 1, 'number', 'min="1" max="30" required')}${select(
        'Dado',
        'dado',
        [4, 6, 8, 10, 12, 20, 100].map(x => [x, 'd' + x]),
        20,
      )}${field('Modificador', 'modificador', 0, 'number', 'min="-100" max="100" required')}</div>${field('Ya tiré mis dados: suma (opcional, sin modificador)', 'fisica', '', 'number', 'min="1" max="3000" inputmode="numeric"')}${Cloud.link(KEY) ? '<label class="check"><input type="checkbox" name="secreta">Solo para el DM</label>' : ''}`,
      fd => {
        const n = number(fd, 'cantidad', 1, 30),
          die = number(fd, 'dado', 4, 100),
          physical = fd.get('fisica') !== '',
          own = physical ? number(fd, 'fisica', n, n * die) : 0;
        const raw = physical ? [own] : roll(die, n),
          a = die === 20 && (!physical || n === 1) ? raw.map(value => characterD20(value)) : raw,
          b = number(fd, 'modificador', -100, 100),
          sum = a.reduce((x, y) => x + y, 0) + b;
        commit(
          'Dados: ' +
            n +
            'd' +
            die +
            ' ' +
            a.join(', ') +
            ' ' +
            sign(b) +
            ' = ' +
            sum +
            (physical ? ' (dados físicos)' : ''),
          () => {},
        );
        TableUI.shareRoll(
          {
            label: n + 'd' + die,
            rolls: a,
            dice: physical ? RollDice.physical([[n, die]], own) : RollDice.faces(die, a),
            bonus: b,
            total: sum,
            physical,
          },
          fd.has('secreta') ? 'dm' : 'all',
        );
        setTimeout(() =>
          RollFX.show({
            label: n + 'd' + die,
            total: sum,
            face: n === 1 && !physical ? a[0] : 'd' + die,
            detail: (physical ? 'dados físicos ' : a.join(' + ')) + (b ? ' ' + sign(b) : ''),
            crit: die === 20 && n === 1 && a[0] === 20,
            fumble: die === 20 && n === 1 && a[0] === 1,
            die,
            dice: physical ? [] : a.map(v => ({ die, v })),
          }),
        );
      },
      'Tirar',
    ),
  'spell-open': e => {
    location.hash = 'spells';
    setTimeout(() => {
      let el = document.getElementById('spell-' + e.dataset.id);
      if (el) {
        el.open = true;
        el.scrollIntoView({ block: 'center' });
      }
    }, 20);
  },
  'item-new': () => itemEdit(),
  'item-edit': e => itemEdit(e.dataset.id),
  'item-delete': e =>
    confirmAction(
      'Eliminar objeto',
      'Se quitará esta entrada del inventario.',
      () => commit('Objeto eliminado', s => (s.inventory = s.inventory.filter(x => x.id !== e.dataset.id))),
      'Eliminar',
      { danger: true },
    ),
  qty: e =>
    commit('Cantidad de ' + state.inventory.find(x => x.id === e.dataset.id).name + ' modificada', s => {
      let x = s.inventory.find(x => x.id === e.dataset.id);
      x.qty = Math.max(0, Math.min(999999, x.qty + Number(e.dataset.delta)));
    }),
  'gold-edit': goldEdit,
  'gold-transaction': transaction,
  mule: () =>
    modal(
      'Tu mula',
      `${field('Nombre', 'nombre', state.mule.name, 'text', 'maxlength="100" required')}<div class="form-grid">${field('PG máximos', 'máximo', state.mule.max, 'number', 'min="1" max="9999" required')}${field('PG actuales', 'PG', state.mule.hp ?? '', 'number', 'min="0" max="9999" required')}</div>${area('Notas', 'notas', state.mule.notes)}`,
      fd =>
        commit('Mula actualizada', s => {
          let max = number(fd, 'máximo', 1, 9999);
          s.mule = { name: fd.get('nombre'), max, hp: number(fd, 'PG', 0, max), notes: fd.get('notas') };
        }),
    ),
  'notes-save': () => flushNotes(),
  companion: () =>
    modal(
      'Compañeros y mascotas',
      `${field('Nombre', 'nombre', state.companion.name, 'text', 'maxlength="100"')}${area('Descripción y notas', 'notas', state.companion.notes)}`,
      fd => commit('Compañeros actualizados', s => (s.companion = { name: fd.get('nombre'), notes: fd.get('notas') })),
    ),
  'feature-new': () =>
    modal(
      'Rasgo personalizado',
      `${field('Nombre', 'nombre', '', 'text', 'maxlength="150" required')}${area('Qué hace y cómo se usa', 'texto', '')}`,
      fd => commit('Rasgo añadido', s => s.features.push({ name: fd.get('nombre'), text: fd.get('texto') })),
    ),
  'feature-manage': () =>
    modal(
      'Rasgos personalizados',
      state.features
        .map(
          (x, i) =>
            `<div class="feature">${field('Nombre', 'name' + i, x.name, 'text', 'required maxlength="150"')}${area('Descripción', 'text' + i, x.text)}</div>`,
        )
        .join(''),
      fd =>
        commit(
          'Rasgos personalizados actualizados',
          s => (s.features = s.features.map((x, i) => ({ name: fd.get('name' + i), text: fd.get('text' + i) }))),
        ),
    ),
  'resource-new': () =>
    modal(
      'Recurso personalizado',
      `${field('Nombre', 'nombre', '', 'text', 'required maxlength="100"')}${field('Usos máximos', 'máximo', 1, 'number', 'min="1" max="30" required')}${select(
        'Recuperación',
        'recuperación',
        [
          ['short', 'Descanso corto o largo'],
          ['long', 'Descanso largo'],
          ['manual', 'Manual'],
        ],
        'long',
      )}`,
      fd =>
        commit('Recurso personalizado añadido', s =>
          s.extraResources.push({
            id: uid(),
            name: fd.get('nombre'),
            max: number(fd, 'máximo', 1, 30),
            spent: 0,
            reset: fd.get('recuperación'),
          }),
        ),
    ),
};
installCombatActions();
PartyUI.install();
GrantUI.install();
Campaign.install();
EquipmentUI.install();
TableUI.install();
AttackUI.install();
MulticlassUI.install();
RollUI.install();
SheetStatus.install();
MagicUI.install();
if (typeof Metamagic !== 'undefined') Metamagic.install(actions);
if (typeof Cannon !== 'undefined') Cannon.install(actions);
CompanionsUI.install();
PrintSheet.install();
Persona.install();
Surge.install();
SporesUI.install();
SubclassUI.install();
InteropUI.install();
document.addEventListener('click', e => {
  const el = e.target.closest('[data-action]');
  if (!el) return;
  try {
    if (
      !state &&
      ![
        'party',
        'party-create',
        'party-import',
        'interop-import',
        'party-export',
        'party-open',
        'account',
        'table-pending-cancel',
        'toast-dismiss',
        'sources',
        'raw-backup',
      ].includes(el.dataset.action)
    )
      throw Error('Creá o importá un personaje primero.');
    actions[el.dataset.action]?.(el);
  } catch (err) {
    toast(err.message);
  }
});
document.addEventListener('input', e => {
  const f = e.target.dataset?.autosave;
  if (f && AUTOSAVE[f] && KEY) {
    try {
      localStorage.setItem(draftKey(f), e.target.value);
    } catch {}
    setNoteStatus(f, 'Sin guardar…');
    clearTimeout(autosaveTimer);
    autosaveTimer = setTimeout(flushNotes, 1500);
    return;
  }
  if (e.target.id === 'spell-search') {
    let pos = e.target.selectionStart;
    query = e.target.value;
    render();
    $('#spell-search').focus();
    $('#spell-search').setSelectionRange(pos, pos);
  }
});
document.addEventListener('change', e => {
  if (e.target.id === 'spell-filter') {
    filter = e.target.value;
    render();
  }
});
$('#import-file').addEventListener('change', async e => {
  let file = e.target.files[0];
  e.target.value = '';
  if (!file) return;
  try {
    if (file.size > 2 * 1024 * 1024) throw Error('La copia debe pesar menos de 2 MB.');
    const next = R.validate(JSON.parse(await file.text()));
    confirmAction(
      'Importar ficha',
      `Vas a abrir ${next.name}, nivel ${next.level}. Reemplazará la ficha de este navegador; exportá una copia si querés conservarla.`,
      () => {
        const before = clone(state);
        history.push(before);
        state = next;
        rawBroken = null;
        persist(before);
        render();
        toast('Ficha importada.');
      },
      'Importar',
    );
  } catch (err) {
    toast('No se importó: ' + err.message);
  }
});
window.addEventListener('hashchange', go);
document.addEventListener('visibilitychange', () => document.visibilityState === 'hidden' && flushNotes());
window.addEventListener('pagehide', flushNotes);
document.addEventListener('visibilitychange', () => {
  if (document.hidden) hideToast();
});
window.addEventListener('pageshow', hideToast);
window.addEventListener('storage', e => {
  if (e.key === KEY && e.newValue) {
    try {
      state = R.validate(JSON.parse(e.newValue));
      history = [];
      render();
      toast('Ficha actualizada desde otra pestaña.');
    } catch {
      toast('No se pudo leer el cambio de otra pestaña. Exportá tu ficha.');
    }
  }
});
go();
TableUI.boot();
Cloud.backupMissing();
try {
  if (document.modelContext?.registerTool)
    document.modelContext.registerTool({
      name: 'read_character_sheet',
      description: 'Read the active character sheet and remaining resources without changing it.',
      inputSchema: { type: 'object', properties: {}, additionalProperties: false },
      annotations: { readOnlyHint: true, untrustedContentHint: true },
      execute: () =>
        state
          ? {
              name: state.name,
              level: state.level,
              stats: R.stats(state),
              hp: state.hp,
              slotsSpent: state.slotsSpent,
              inspirationSpent: state.inspirationSpent,
              known: state.known.map(spellName),
              extras: state.extras.map(spellName),
            }
          : { needsCharacter: true },
    });
} catch {}
