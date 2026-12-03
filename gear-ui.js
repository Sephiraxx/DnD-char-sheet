/* Equipo de la ficha. Las acciones siguen usando el inventario y las reglas compartidas. */
const GearUI = (() => {
  const fmt = n => n.toLocaleString('es-AR', { maximumFractionDigits: 2 });
  const coins = [
    ['cp', 'pc', 'Cobre', 1],
    ['sp', 'pp', 'Plata', 10],
    ['ep', 'pe', 'Electro', 50],
    ['gp', 'po', 'Oro', 100],
    ['pp', 'ppt', 'Platino', 1000],
  ];
  const section = (title, content) => `<section class="ui-section gear-section"><h3>${title}</h3>${content}</section>`;
  const unitWeight = rows => rows.reduce((total, x) => total + (x.weight ?? 0) * x.qty, 0);

  function stepper(x) {
    const attrs = `data-id="${esc(x.id)}"`;
    return `<div class="gear-stepper">
      ${sheetButton('−', 'qty', 'quiet ui-icon-button', `${attrs} data-delta="-1" aria-label="Restar ${esc(x.name)}" ${x.qty === 0 ? 'disabled' : ''}`)}
      <span class="ui-count" aria-label="Cantidad">${fmt(x.qty)}</span>
      ${sheetButton('+', 'qty', 'quiet ui-icon-button', `${attrs} data-delta="1" aria-label="Sumar ${esc(x.name)}" ${x.qty >= 999999 ? 'disabled' : ''}`)}
    </div>`;
  }

  function inventoryRow(x) {
    const equipped = x.qty > 0 && [state.equipmentDefense?.armorId, state.equipmentDefense?.shieldId].includes(x.id);
    const meta = [x.category, x.location, equipped && 'Equipado'].filter(Boolean).map(esc).join(' · ');
    return `<li class="ui-action-row">
      ${sheetButton(`${esc(x.name)}<small>${meta}</small>`, 'item-edit', 'quiet ui-action-name sheet-row-name item-name', `data-id="${esc(x.id)}" aria-label="${esc(x.name)}"`)}
      <span class="sheet-meta gear-weight">${x.weight == null ? '— lb' : fmt(unitWeight([x])) + ' lb'}</span>
      ${stepper(x)}
    </li>`;
  }

  function loadMeter() {
    const c = R.carrying(state);
    const status = {
      ok: 'Dentro de tu capacidad',
      light: 'Cargado · −10 pies de velocidad',
      heavy: 'Muy cargado · −20 pies y desventaja en pruebas, ataques y salvaciones de FUE, DES y CON',
      over: 'Sobre tu capacidad · velocidad 5 pies (solo empujar o arrastrar)',
      stuck: 'Más del doble de tu capacidad · no podés moverte',
    }[c.level];
    return `<div class="gear-load ${c.level}">
      <div class="gear-spread"><b>${fmt(c.weight)} / ${fmt(c.capacity)} lb</b><div class="sheet-cluster"><span class="sheet-meta">FUE ${c.str} × 15${c.factor !== 1 ? ' × ' + c.factor : ''}</span>${sheetButton('?', 'gear-load-help', 'quiet ui-icon-button', 'aria-label="Regla variante de carga" aria-haspopup="dialog"')}</div></div>
      <meter class="ui-hp-bar" min="0" max="${c.capacity}" value="${Math.min(c.weight, c.capacity)}" aria-label="Carga transportada"></meter>
      <small class="sheet-meta">${status}</small>
    </div>`;
  }

  function inventory(rows) {
    const loose = [];
    const groups = new Map();
    for (const x of rows) {
      const location = x.location.trim();
      if (!location || /^(con el personaje|sin asignar)$/i.test(location)) loose.push(x);
      else {
        if (!groups.has(location)) groups.set(location, []);
        groups.get(location).push(x);
      }
    }
    return (
      loadMeter() +
      (loose.length ? `<ul class="ui-action-list gear-items">${loose.map(inventoryRow).join('')}</ul>` : '') +
      [...groups]
        .map(
          ([location, items]) =>
            `<details class="gear-container" data-gear-container="${esc(location)}"><summary>${UIIcons.html('chevron')} <b>${esc(location)}</b><small class="sheet-meta">${items.length} · ${fmt(unitWeight(items))} lb</small></summary><ul class="ui-action-list gear-items">${items.map(inventoryRow).join('')}</ul></details>`,
        )
        .join('') +
      (rows.length ? '' : '<p class="sheet-meta">El inventario está vacío.</p>')
    );
  }

  function coinPanel() {
    const total = coins.reduce((sum, [key, , , value]) => sum + state.gold[key] * value, 0);
    return `<dl class="ui-medals gear-coins" style="--ui-columns:5">${coins
      .map(
        ([key, label, name]) =>
          `<div class="ui-medal"><dt><abbr title="${name}">${label}</abbr></dt><dd class="ui-medal-face"><b>${fmt(state.gold[key])}</b></dd></div>`,
      )
      .join('')}</dl>
    <div class="gear-spread"><span class="sheet-meta">Total <b class="gear-gold" data-coin-total>${fmt(total / 100)} po</b></span>${sheetButton('Editar saldo', 'gold-edit')}</div>
    <div class="sheet-cluster">${sheetButton('Dar', 'gold-transaction', 'secondary', 'data-mode="give"')}${sheetButton('Gastar', 'gold-transaction', 'secondary', 'data-mode="spend"')}${sheetButton('Ingreso / gasto', 'gold-transaction')}</div>
    ${state.goldConfirmed ? '' : '<p class="sheet-meta">Confirmá gastos y recompensas.</p>'}`;
  }

  function legacyGear() {
    if (state.classId) return '';
    return (
      section(
        esc(state.mule.name),
        `<p><b>${state.mule.hp ?? '—'} / ${state.mule.max} PG · CA 10</b></p><p class="sheet-meta">40 pies · Iniciativa +0 · Mediana<br>Pezuñas +2 · 1d4 + 2 contundente<br>Paso firme: ventaja FUE/DES contra derribo.</p><p class="sheet-meta">Carga: 420 lb. Con carro: 2.100 lb incluido el carro. El DM maneja su conducta; no es un ataque adicional automático. Un personaje puede ir en el carro; la mula no es de un tamaño mayor que él.</p>${sheetButton('Editar mula', 'mule')}`,
      ) +
      section(
        'Comerciante gremial',
        '<p class="sheet-meta">Cuota: 5 po al mes. Herramientas de navegante: competencia confirmada, juego físico por confirmar. No se añadieron raciones, cuerda ni otros objetos que no tuvieras.</p>',
      )
    );
  }

  function renderGear() {
    const ammo = state.inventory.filter(x => Attacks.isAmmo(x) || state.ammoUsed?.[x.id]);
    const ammoIds = new Set(ammo.map(x => x.id));
    const weapons = AttackUI.choices('action', row => combatRow({ ...row, meta: row.properties || row.meta }));
    return `<div class="sheet-gear">
      <header class="sheet-view-head gear-spread"><h1 class="ui-heading">Equipo</h1><div class="sheet-cluster gear-actions">${sheetButton('+ Agregar objeto', 'gear-add')}${sheetButton(UIIcons.html('coin') + ' Tienda', 'gear-shop')}</div></header>
      ${EquipmentUI.panel(state)}
      <div class="gear-layout">
        <div>
          ${section('Armas', `<ul class="ui-action-list gear-weapons">${weapons.join('')}</ul>`)}
          ${section('Inventario', inventory(state.inventory.filter(x => !ammoIds.has(x.id))))}
          ${legacyGear()}
        </div>
        <div>
          ${section('Monedas', coinPanel())}
          ${MagicUI.panel()}
          ${section('Munición', (ammo.length ? `<ul class="ui-action-list gear-items">${ammo.map(inventoryRow).join('')}</ul>` : '<p class="sheet-meta">No tenés munición registrada.</p>') + ammoBanner())}
        </div>
      </div>
    </div>`;
  }

  function shop() {
    const prices = query =>
      Shop.search(query, Infinity)
        .sort((a, b) => a.name.localeCompare(b.name, 'es-AR'))
        .map(row => {
          const price = row.range ? fmt(row.range.min) + '–' + fmt(row.range.max) : fmt(row.gp);
          return `<div class="gear-spread gear-shop-row"><dt>${esc(row.name)}<small class="sheet-meta">${esc(row.category)}</small></dt><dd>${price} po</dd></div>`;
        })
        .join('') || '<div><dt>No hay resultados.</dt><dd></dd></div>';
    modal(
      'Tienda de equipo',
      UIDialog.section(`<p class="sheet-meta">Precios de referencia. Acordá los precios y la disponibilidad con tu DM.</p>
        <input id="gear-shop-search" class="ui-control" type="search" placeholder="Buscá por nombre o categoría…" aria-label="Buscar en la tienda" maxlength="150">
        <div class="sheet-cluster">${sheetButton('Añadir del catálogo', 'equipment-catalog', 'secondary')}${sheetButton('Registrar un gasto', 'gold-transaction', 'quiet', 'data-mode="spend"')}</div>
        <dl id="gear-shop-results">${prices('')}</dl>`),
    );
    $('#gear-shop-search').addEventListener('input', e => {
      $('#gear-shop-results').innerHTML = prices(e.target.value);
    });
  }

  function install() {
    Object.assign(actions, {
      'gear-add': () =>
        modal(
          'Agregar objeto',
          UIDialog.section(`<div class="sheet-cluster">
          ${sheetButton('Añadir del catálogo', 'equipment-catalog', 'secondary')}
          ${sheetButton('Añadir objeto libre', 'item-new', 'secondary')}
          ${sheetButton('Añadir objeto mágico', 'magic-add', 'secondary')}
        </div>`),
        ),
      'gear-load-help': () => {
        const c = R.carrying(state);
        modal(
          'Capacidad de carga',
          UIDialog.section(`
          <p>FUE ${c.str} × 15${c.factor !== 1 ? ' × ' + c.factor : ''}. Incluye ${fmt(c.coins)} lb de monedas (50 por libra). No cuenta lo que tenga como ubicación la mula, el carro, el campamento o un cofre.${c.unknown ? ` ${c.unknown} objeto(s) sin peso informado.` : ''}</p>
          <label class="check"><input type="checkbox" data-action="encumbrance-variant" ${c.variant ? 'checked' : ''}>Regla variante de carga (Manual del Jugador): −10 pies a partir de FUE × 5 y −20 a partir de FUE × 10</label>
        `),
        );
      },
      'gear-shop': shop,
    });
  }

  return { render: renderGear, install };
})();
