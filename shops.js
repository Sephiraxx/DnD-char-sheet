/* Tiendas del DM: varias por mesa, cada una con sus objetos, precio y existencias.
   Solo las ve el DM (tabla shops, migración 041). Acá vive la lógica sin navegador: limpiar los datos,
   precios en piezas de cobre y vender o entregar descontando existencias. La pantalla está en shops-ui.js. */
(function (root) {
  'use strict';
  const LIMITS = { items: 300, name: 80, kind: 60, location: 120, notes: 4000, itemName: 150, itemNotes: 500 };
  const MAX_CP = 1e10; // 100 millones de po
  const MAX_STOCK = 99999;
  const text = (v, max) =>
    String(v ?? '')
      .trim()
      .slice(0, max);
  const uid = () => 'i' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  const clampInt = (v, min, max) => {
    const n = Math.floor(Number(v));
    return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : min;
  };

  // ---------- Precios ----------
  // Todo se guarda en piezas de cobre para no arrastrar decimales.
  const toCp = ({ gp = 0, sp = 0, cp = 0 } = {}) =>
    clampInt(clampInt(gp, 0, MAX_CP) * 100 + clampInt(sp, 0, MAX_CP) * 10 + clampInt(cp, 0, MAX_CP), 0, MAX_CP);
  const fromGp = gp => clampInt(Math.round(Number(gp) * 100), 0, MAX_CP);
  function coins(cp) {
    const n = clampInt(cp, 0, MAX_CP);
    return { gp: Math.floor(n / 100), sp: Math.floor((n % 100) / 10), cp: n % 10 };
  }
  // Para cobrarle a una ficha (mismo formato que «gold-remove»).
  const payment = cp => ({ pp: 0, ep: 0, ...coins(cp) });
  function priceText(cp) {
    const c = coins(cp);
    return (
      [c.gp && c.gp.toLocaleString('es-AR') + ' po', c.sp && c.sp + ' pp', c.cp && c.cp + ' pc']
        .filter(Boolean)
        .join(' ') || 'gratis'
    );
  }
  // Precio del Manual del Jugador para el equipo; para objetos mágicos, el sugerido de su rareza.
  function suggestedCp(ref) {
    const r = typeof ref === 'string' ? ref : ref?.kind && ref?.id ? ref.kind + ':' + ref.id : '';
    const [kind, id] = [r.slice(0, r.indexOf(':')), r.slice(r.indexOf(':') + 1)];
    const S = root.Shop;
    if (!S || !id) return null;
    if (kind === 'gear' && S.PRICES[id] !== undefined) return fromGp(S.PRICES[id]);
    if (kind === 'magic') {
      const p = S.magicPrice(root.MagicItems?.byId?.(id));
      return p ? fromGp(p.suggested) : null;
    }
    return null;
  }

  // ---------- Datos ----------
  function cleanItem(raw = {}) {
    const stock = raw.stock === null || raw.stock === undefined || raw.stock === '' ? null : raw.stock;
    return {
      uid: text(raw.uid, 40) || uid(),
      name: text(raw.name, LIMITS.itemName),
      ...(raw.ref && typeof raw.ref === 'object' ? { ref: raw.ref } : {}),
      cp: clampInt(raw.cp, 0, MAX_CP),
      stock: stock === null ? null : clampInt(stock, 0, MAX_STOCK),
      notes: text(raw.notes, LIMITS.itemNotes),
    };
  }
  function clean(raw = {}) {
    const items = (Array.isArray(raw.items) ? raw.items : [])
      .map(cleanItem)
      .filter(x => x.name)
      .slice(0, LIMITS.items);
    const seen = new Set();
    for (const x of items) {
      if (seen.has(x.uid)) x.uid = uid();
      seen.add(x.uid);
    }
    return {
      id: text(raw.id, 100),
      name: text(raw.name, LIMITS.name),
      kind: text(raw.kind, LIMITS.kind),
      location: text(raw.location, LIMITS.location),
      notes: text(raw.notes, LIMITS.notes),
      items,
    };
  }
  function create({ name, kind = '', location = '', notes = '' } = {}) {
    const shop = clean({ id: 'shop-' + uid().slice(1), name, kind, location, notes, items: [] });
    if (!shop.name) throw Error('Poné un nombre a la tienda.');
    return shop;
  }
  function edit(shop, patch) {
    const next = clean({ ...shop, ...patch, id: shop.id, items: shop.items });
    if (!next.name) throw Error('Poné un nombre a la tienda.');
    return next;
  }
  function addItem(shop, item) {
    const row = cleanItem({ ...item, uid: '' });
    if (!row.name) throw Error('Escribí o elegí un objeto.');
    if (shop.items.length >= LIMITS.items) throw Error(`Una tienda admite hasta ${LIMITS.items} objetos.`);
    return { ...clean(shop), items: [...shop.items, row] };
  }
  function updateItem(shop, id, patch) {
    if (!shop.items.some(x => x.uid === id)) throw Error('Ese objeto ya no está en la tienda.');
    const items = shop.items.map(x => (x.uid === id ? cleanItem({ ...x, ...patch, uid: id }) : x));
    if (items.some(x => !x.name)) throw Error('Escribí el nombre del objeto.');
    return { ...clean(shop), items };
  }
  const removeItem = (shop, id) => ({ ...clean(shop), items: shop.items.filter(x => x.uid !== id) });

  // Vende o entrega: descuenta existencias (salvo «sin límite») y devuelve el total a cobrar en pc.
  function sell(shop, id, qty, unitCp) {
    const item = shop.items.find(x => x.uid === id);
    if (!item) throw Error('Ese objeto ya no está en la tienda.');
    const n = Number(qty);
    if (!Number.isInteger(n) || n < 1 || n > 999) throw Error('La cantidad va de 1 a 999.');
    if (item.stock !== null && item.stock < n)
      throw Error(item.stock ? `Solo quedan ${item.stock}.` : `${item.name} está agotado.`);
    const unit = unitCp === undefined ? item.cp : clampInt(unitCp, 0, MAX_CP);
    const next = item.stock === null ? shop : updateItem(shop, id, { stock: item.stock - n });
    return { shop: next, item, qty: n, total: clampInt(unit * n, 0, MAX_CP) };
  }
  function stockText(item) {
    if (item.stock === null) return 'Sin límite';
    if (!item.stock) return 'Agotado';
    return item.stock === 1 ? 'Queda 1' : `Quedan ${item.stock.toLocaleString('es-AR')}`;
  }
  function summary(shop) {
    const n = shop.items.length,
      out = shop.items.filter(x => x.stock === 0).length;
    return [
      n ? `${n} ${n === 1 ? 'objeto' : 'objetos'}` : 'sin objetos',
      out ? `${out} ${out === 1 ? 'agotado' : 'agotados'}` : '',
    ]
      .filter(Boolean)
      .join(' · ');
  }

  root.Shops = {
    LIMITS,
    MAX_STOCK,
    toCp,
    fromGp,
    coins,
    payment,
    priceText,
    suggestedCp,
    clean,
    cleanItem,
    create,
    edit,
    addItem,
    updateItem,
    removeItem,
    sell,
    stockText,
    summary,
  };
})(typeof window !== 'undefined' ? window : globalThis);
