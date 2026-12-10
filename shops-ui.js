/* Tiendas en la pantalla del DM (pestaña Preparar): varias tiendas por mesa, con precio y existencias.
   Solo las ve el DM: se guardan en la tabla shops (migración 041), que los jugadores no pueden leer.
   Vender o entregar descuenta existencias y manda el objeto a la ficha, como «Dar objeto». */
const ShopsUI = (() => {
  'use strict';
  const S = Shops;
  let snapshot = { id: null, rows: [], error: '' };
  let loading = null;
  let queue = Promise.resolve();
  function enqueue(fn) {
    const job = queue.then(fn);
    queue = job.catch(() => {});
    return job;
  }
  function sync(id = current) {
    loading = id;
    return enqueue(async () => {
      if (!id || id !== current) return;
      try {
        const rows = (await Cloud.shops(id)).map(row => ({ ...row, data: S.clean(row.data) }));
        if (id === current) snapshot = { id, rows, error: '' };
      } catch (err) {
        if (id === current) snapshot = { id, rows: snapshot.id === id ? snapshot.rows : [], error: err.message };
      } finally {
        if (loading === id) loading = null;
      }
      if (id === current) draw();
    });
  }
  const ready = () => snapshot.id === current && !snapshot.error;
  const list = () => (snapshot.id === current ? snapshot.rows.map(row => row.data) : []);
  const get = id => list().find(x => x.id === id);
  // make(tienda actual) devuelve la tienda nueva, o null para borrarla.
  function save(id, make) {
    return enqueue(async () => {
      const campaignId = current;
      if (!ready()) throw Error('Volvé a cargar las tiendas de esta mesa.');
      const row = snapshot.rows.find(item => item.data.id === id);
      const data = make(row ? structuredClone(row.data) : null);
      if (data === null) {
        if (row) await Cloud.deleteShop(campaignId, id);
      } else {
        const saved = await Cloud.saveShop(campaignId, id, data, row?.revision ?? null);
        if (campaignId !== current) return data;
        if (!saved) {
          sync(campaignId);
          throw Error('La tienda cambió en otro dispositivo. Probá de nuevo.');
        }
        const next = { ...saved, data: S.clean(saved.data) };
        snapshot.rows.splice(row ? snapshot.rows.indexOf(row) : snapshot.rows.length, row ? 1 : 0, next);
      }
      if (campaignId !== current) return data;
      if (data === null) snapshot.rows = snapshot.rows.filter(item => item !== row);
      draw();
      return data;
    });
  }
  const update = (id, fn) =>
    save(id, shop => {
      if (!shop) throw Error('Esa tienda ya no está.');
      return fn(shop);
    });

  // Tiendas plegadas: cuáles quedaron abiertas se recuerda en este dispositivo.
  const OPEN_KEY = 'dnd-dm-shops-open';
  let opened = new Set();
  try {
    opened = new Set(JSON.parse(localStorage.getItem(OPEN_KEY) || '[]'));
  } catch {
    /* sin almacenamiento: todas plegadas */
  }
  function setOpen(id, on) {
    if (on) opened.add(id);
    else opened.delete(id);
    try {
      localStorage.setItem(OPEN_KEY, JSON.stringify([...opened]));
    } catch {
      /* queda en memoria */
    }
  }
  document.addEventListener(
    'toggle',
    e => e.target?.matches?.('details.shop-entry') && setOpen(e.target.dataset.shop, e.target.open),
    true,
  );

  // ---------- Vista ----------
  const data = (shop, item) => `data-shop="${esc(shop.id)}"${item ? ` data-item="${esc(item.uid)}"` : ''}`;
  function itemRow(shop, item) {
    const out = item.stock === 0;
    const meta = [S.stockText(item), item.notes].filter(Boolean).join(' · ');
    return `<div class="list-row shop-item${out ? ' sold-out' : ''}"><div><b>${esc(item.name)}</b><p class="small muted">${esc(meta)}</p></div><div class="actions"><span class="shop-price">${esc(S.priceText(item.cp))}</span>${button('Vender', 'shops-sell', 'text-btn', `${data(shop, item)} aria-label="Vender ${esc(item.name)}" ${out ? 'disabled' : ''}`)}${button('Editar', 'shops-item-edit', 'text-btn', `${data(shop, item)} aria-label="Editar ${esc(item.name)}"`)}</div></div>`;
  }
  function shopHtml(shop) {
    const sum = [shop.location, S.summary(shop)].filter(Boolean).join(' · ');
    return `<details class="prepared shop-entry" data-shop="${esc(shop.id)}"${opened.has(shop.id) ? ' open' : ''}><summary class="prepared-head"><span class="prepared-title"><b>${esc(shop.name)}</b>${shop.kind ? ` <span class="tag">${esc(shop.kind)}</span>` : ''}<span class="small muted prepared-sum">${esc(sum)}</span></span></summary><div class="prepared-body">${shop.items.length ? `<div class="party-list">${shop.items.map(item => itemRow(shop, item)).join('')}</div>` : '<p class="small muted">Sin objetos todavía.</p>'}${shop.notes ? `<details class="section-space"><summary>Notas privadas de la tienda</summary><p class="encounter-notes">${esc(shop.notes)}</p></details>` : ''}<div class="actions">${button('+ Objeto', 'shops-item-add', '', data(shop))}${button('Editar tienda', 'shops-edit', 'secondary', data(shop))}${button('Eliminar tienda', 'shops-delete', 'secondary', data(shop))}</div></div></details>`;
  }
  function card() {
    if (current && snapshot.id !== current && loading !== current) sync(current);
    const shops = list();
    const status =
      snapshot.id !== current
        ? '<p class="small muted">Cargando tiendas…</p>'
        : snapshot.error
          ? `<p class="form-error">${esc(snapshot.error)}</p>${button('Reintentar', 'shops-sync')}`
          : '';
    return dmSection('Tiendas', status + shops.map(shopHtml).join(''), {
      classes: 'prepared-card shops-card',
      meta: ready() && !shops.length ? dmMeta('Sin tiendas.') : '',
      actions:
        dmHelp(
          'shops',
          'Quién ve las tiendas',
          'Solo vos: los jugadores no reciben las tiendas, sus precios ni sus existencias. Se guardan en la mesa y aparecen en tus otros dispositivos.',
        ) + dmButton('+ Nueva tienda', 'shops-new', 'quiet', ready() ? '' : 'disabled'),
    });
  }

  // ---------- Formularios ----------
  const str = (fd, k) => String(fd.get(k) || '').trim();
  function shopForm(shop = {}) {
    return `${field('Nombre (solo lo ves vos)', 'name', shop.name || '', 'text', `required maxlength="${S.LIMITS.name}" placeholder="La Forja de Brom"`)}<div class="form-grid">${field('Tipo', 'kind', shop.kind || '', 'text', `maxlength="${S.LIMITS.kind}" placeholder="Herrería, alquimista, mercado…"`)}${field('Dónde queda (opcional)', 'location', shop.location || '', 'text', `maxlength="${S.LIMITS.location}" placeholder="Puerto de Aguasprofundas"`)}</div><label class="field">Notas privadas<textarea name="notes" maxlength="${S.LIMITS.notes}" placeholder="Quién atiende, qué compra, rumores…">${esc(shop.notes || '')}</textarea></label>`;
  }
  const readShop = fd => ({
    name: str(fd, 'name'),
    kind: str(fd, 'kind'),
    location: str(fd, 'location'),
    notes: str(fd, 'notes'),
  });
  function priceFields(cp, label = 'Precio por unidad') {
    const c = S.coins(cp);
    return `<fieldset class="shop-price-fields"><legend>${label}</legend><div class="form-grid">${field('po', 'gp', c.gp, 'number', 'min="0" max="100000000" step="1"')}${field('pp', 'sp', c.sp, 'number', 'min="0" max="999" step="1"')}${field('pc', 'cp', c.cp, 'number', 'min="0" max="999" step="1"')}</div></fieldset>`;
  }
  const readPrice = fd =>
    S.toCp({ gp: int(fd, 'gp', 0, 100000000, 0), sp: int(fd, 'sp', 0, 999, 0), cp: int(fd, 'cp', 0, 999, 0) });
  const stockField = stock =>
    field(
      'Existencias (vacío = sin límite)',
      'stock',
      stock ?? '',
      'number',
      `min="0" max="${S.MAX_STOCK}" placeholder="Sin límite"`,
    );
  const readStock = fd => (str(fd, 'stock') === '' ? null : int(fd, 'stock', 0, S.MAX_STOCK));
  function setPrice(form, cp) {
    if (cp === null || cp === undefined) return;
    const c = S.coins(cp);
    for (const k of ['gp', 'sp', 'cp']) form.elements.namedItem(k).value = c[k];
  }

  function newShop() {
    modal(
      'Nueva tienda',
      shopForm(),
      async fd => {
        const shop = S.create(readShop(fd));
        setOpen(shop.id, true);
        await save(shop.id, () => shop);
        toast(`Tienda «${shop.name}» creada. Agregale objetos.`);
      },
      'Crear tienda',
    );
  }
  function editShop(el) {
    const shop = get(el.dataset.shop);
    if (!shop) throw Error('Esa tienda ya no está.');
    modal('Editar tienda', shopForm(shop), fd => update(shop.id, s => S.edit(s, readShop(fd))), 'Guardar');
  }
  function deleteShop(el) {
    const shop = get(el.dataset.shop);
    if (!shop || !confirm(`¿Eliminar la tienda «${shop.name}» con todos sus objetos?`)) return;
    setOpen(shop.id, false);
    return save(shop.id, () => null);
  }

  function addItem(el) {
    const shop = get(el.dataset.shop);
    if (!shop) throw Error('Esa tienda ya no está.');
    const added = [];
    const form = modal(
      'Agregar a ' + shop.name,
      `${ItemRef.picker('name')}${priceFields(0)}<div class="form-grid">${stockField(1)}</div><label class="field">Notas (solo las ves vos)<input name="notes" maxlength="${S.LIMITS.itemNotes}" placeholder="Hecha por enanos, solo por encargo…"></label><p class="small muted">Del catálogo llega con sus efectos y con el precio del Manual del Jugador (o uno sugerido según la rareza): cambialo a gusto.</p><p class="small muted" aria-live="polite" aria-atomic="true" data-shop-added></p>`,
      fd => saveItem(fd, fd.get('dialog-submit') === 'continue'),
      'Agregar',
      { repeatLabel: 'Agregar otro' },
    );
    const object = form.elements.namedItem('name');
    object.addEventListener('keydown', event => {
      if (event.key === 'Enter' && form.querySelector('.item-ref-results').childElementCount) event.preventDefault();
    });
    // Al elegir del catálogo, el precio sugerido.
    form.addEventListener('click', e => {
      const pick = e.target.closest('.item-ref-pick');
      if (pick) setPrice(form, S.suggestedCp(pick.dataset.ref));
    });
    async function saveItem(fd, keepOpen) {
      const input = str(fd, 'name');
      if (!input) throw Error('Escribí o elegí un objeto.');
      const ref = ItemRef.fromForm(fd);
      const item = {
        name: (ref ? ItemRef.name(ref, input) : input).slice(0, S.LIMITS.itemName),
        ...(ref ? { ref } : {}),
        cp: readPrice(fd),
        stock: readStock(fd),
        notes: str(fd, 'notes'),
      };
      await update(shop.id, s => S.addItem(s, item));
      if (!keepOpen || !form.isConnected || !form.closest('dialog').open) return;
      added.push(item.name);
      form.querySelector('[data-shop-added]').textContent = 'Agregados: ' + added.join(', ');
      form.querySelector('#form-error').textContent = '';
      object.value = '';
      object.dispatchEvent(new Event('input', { bubbles: true }));
      setPrice(form, 0);
      form.elements.namedItem('stock').value = 1;
      form.elements.namedItem('notes').value = '';
      object.focus();
      return false;
    }
  }
  function findItem(el) {
    const shop = get(el.dataset.shop),
      item = shop?.items.find(x => x.uid === el.dataset.item);
    if (!item) throw Error('Ese objeto ya no está en la tienda.');
    return { shop, item };
  }
  function editItem(el) {
    const { shop, item } = findItem(el);
    modal(
      'Editar: ' + item.name,
      `${field('Nombre', 'name', item.name, 'text', `required maxlength="${S.LIMITS.itemName}"`)}${priceFields(item.cp)}<div class="form-grid">${stockField(item.stock)}</div><label class="field">Notas (solo las ves vos)<input name="notes" maxlength="${S.LIMITS.itemNotes}" value="${esc(item.notes)}"></label><label class="check"><input type="checkbox" name="remove">Quitar este objeto de la tienda</label>`,
      fd =>
        update(shop.id, s =>
          fd.has('remove')
            ? S.removeItem(s, item.uid)
            : S.updateItem(s, item.uid, {
                name: str(fd, 'name'),
                cp: readPrice(fd),
                stock: readStock(fd),
                notes: str(fd, 'notes'),
              }),
        ),
      'Guardar',
    );
  }

  // ---------- Vender o entregar ----------
  function sell(el) {
    const { shop, item } = findItem(el);
    const chars = party?.characters || [];
    if (!chars.length) throw Error('Todavía no hay fichas en la mesa.');
    const max = item.stock === null ? 999 : Math.min(999, item.stock);
    const form = modal(
      'Vender: ' + item.name,
      `<p class="small">${esc(shop.name)} · ${esc(S.stockText(item))}</p><div class="form-grid">${select(
        'Para',
        'who',
        chars.map(c => [c.id, `${c.name} · ${PV.goldText(PV.summarize(c.data).gold)}`]),
      )}${field('Cantidad', 'qty', 1, 'number', `min="1" max="${max}" required`)}</div>${priceFields(item.cp)}<label class="check"><input type="checkbox" name="charge" checked>Cobrarle a la ficha (sin marcar, se lo entregás gratis)</label><p class="small muted">El objeto llega a su equipo y se descuenta de las existencias.</p>`,
      async fd => {
        const id = str(fd, 'who'),
          row = characterById(id),
          qty = int(fd, 'qty', 1, 999),
          charge = fd.has('charge');
        if (!row) throw Error('Elegí una ficha de la mesa.');
        const sale = S.sell(get(shop.id) || shop, item.uid, qty, charge ? readPrice(fd) : 0);
        const pay = S.payment(sale.total),
          gold = PV.summarize(row.data).gold;
        if (sale.total && !PV.pay(gold, pay))
          throw Error(`No le alcanza: cuesta ${PV.goldText(pay)} y tiene ${PV.goldText(gold)}.`);
        // Primero se reservan las existencias; si la tienda cambió en otro dispositivo, no se cobra nada.
        await update(shop.id, s => S.sell(s, item.uid, qty).shop);
        if (sale.total) await send('gold-remove', pay, id);
        await send(
          'item',
          {
            name: item.name,
            qty,
            notes: sale.total ? `Comprado en ${shop.name} por ${PV.goldText(pay)}` : `Entregado por ${shop.name}`,
            ...(item.ref ? { ref: item.ref } : {}),
          },
          id,
        );
        toast(
          `${row.name} ${sale.total ? 'compró' : 'recibió'} ${qty > 1 ? qty + ' × ' : ''}${item.name}${sale.total ? ' por ' + PV.goldText(pay) : ''}.`,
        );
      },
      'Vender',
    );
    const submit = form.querySelector('button[type=submit]');
    form.elements.namedItem('charge').addEventListener('change', e => {
      submit.textContent = e.target.checked ? 'Vender' : 'Entregar';
    });
  }

  Object.assign(actions, {
    'shops-sync': () => sync(current),
    'shops-new': newShop,
    'shops-edit': editShop,
    'shops-delete': deleteShop,
    'shops-item-add': addItem,
    'shops-item-edit': editItem,
    'shops-sell': sell,
  });
  return { card, sync, list, get };
})();
