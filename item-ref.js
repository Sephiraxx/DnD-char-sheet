/* Objetos de verdad para el botín y lo que entrega el DM: un buscador de objetos mágicos (catálogo y
   libros) y de equipo, y la fila que recibe la ficha del jugador con sus efectos, su arma o armadura base
   y sus cargas. Lo que no está en el catálogo se sigue entregando como texto libre.
   La referencia viaja como { kind: 'magic' | 'gear', id, base?, resist? }. Un objeto homebrew de la mesa viaja
   como { kind: 'homebrew', id, name, category?, weight?, itemType?, base?, magic?, text? }: copia sus mecánicas
   (y su texto si entra en el botín) por si el DM lo borra antes de que llegue. */
(function (root) {
  'use strict';
  const fold = s =>
    String(s || '')
      .normalize('NFD')
      .replace(/[̀-ͯ]/g, '')
      .toLowerCase()
      .replace(/[^a-z0-9+]+/g, ' ')
      .trim();
  const esc = s =>
    String(s ?? '').replace(
      /[&<>"']/g,
      c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
    );
  const M = () => root.MagicItems;
  const gear = id => root.EquipmentData?.items[id];
  const filler = new Set('de del la el los las al a y of the'.split(' '));

  // Objetos homebrew de la mesa (party.homebrew, kind 'item'): la página dice de dónde salen.
  let homebrewList = () => [];
  function useHomebrew(fn) {
    homebrewList = typeof fn === 'function' ? fn : () => [];
  }
  function hbItems() {
    try {
      return (homebrewList() || []).filter(x => x && x.kind === 'item' && typeof x.id === 'string' && x.name);
    } catch {
      return [];
    }
  }
  const hbById = id => hbItems().find(x => x.id === id);
  const bytes = v => (typeof TextEncoder !== 'undefined' ? new TextEncoder().encode(v).length : v.length * 2);
  // Referencia con copia de las mecánicas. El texto va si entra (el botín guarda hasta 2000 bytes en total).
  function homebrewRef(entry, room = 1700) {
    if (!entry) return null;
    const d = entry.data || {};
    const ref = { kind: 'homebrew', id: String(entry.id).slice(0, 100), name: String(entry.name).slice(0, 150) };
    if (typeof d.category === 'string' && d.category.trim()) ref.category = d.category.trim().slice(0, 100);
    if (Number.isFinite(d.weight) && d.weight >= 0) ref.weight = d.weight;
    if (M()?.ITEM_TYPES.includes(d.itemType) && d.itemType !== 'gear') ref.itemType = d.itemType;
    if (typeof d.base === 'string' && gear(d.base)) ref.base = d.base;
    try {
      const magic = M()?.cleanMagic(d.magic);
      if (magic) ref.magic = magic;
    } catch {}
    const text = String(d.text || '').trim();
    if (text && bytes(JSON.stringify({ ...ref, text })) <= room) ref.text = text;
    return ref;
  }

  let index = null;
  function all() {
    if (index) return index;
    const magic = (M()?.ITEMS || []).map(it => ({
      ref: 'magic:' + it.id,
      name: it.name,
      q: fold([it.name, it.english, ...(it.englishAliases || [])].join(' ')),
      sub: [it.rarity, it.attune ? 'sintonía' : '', it.source || ''].filter(Boolean).join(' · '),
      magic: true,
      ...(it.resist === 'choose' ? { resist: 'fire' } : {}),
    }));
    const mundane = Object.values(root.EquipmentData?.items || {})
      .filter(x => !x.id.startsWith('origin-'))
      .map(x => ({
        ref: 'gear:' + x.id,
        name: x.name,
        q: fold(x.name + ' ' + x.id.replace(/-/g, ' ')),
        sub: x.category,
      }));
    return (index = [...magic, ...mundane]);
  }
  function search(text, limit = 12) {
    const q = fold(text);
    if (q.length < 2) return [];
    const tokens = q.split(' ');
    const words = tokens.length > 1 ? tokens.filter(w => !filler.has(w)) : tokens;
    if (!words.length) return [];
    const typedResistance = words.includes('resistencia') || words.includes('resistance');
    const matches = haystack => words.every(w => haystack.includes(w));
    const hits = [];
    const homebrew = hbItems().map(x => ({
      ref: 'homebrew:' + x.id,
      name: x.name,
      q: fold(x.name + ' ' + (x.data?.category || '')),
      sub: ['Homebrew de la mesa', x.data?.magic?.rarity || x.data?.category || ''].filter(Boolean).join(' · '),
      magic: true,
    }));
    for (const entry of [...homebrew, ...all()]) {
      if (entry.resist && typedResistance) {
        const it = M().byId(entry.ref.slice('magic:'.length));
        const variants = M()
          .resistanceTypes(it)
          .filter(([type, label]) => {
            const es = fold(label);
            return (
              (words.includes(type) || words.includes(es)) && matches(`${entry.q} resistencia resistance ${type} ${es}`)
            );
          });
        if (variants.length) {
          // Después de las coincidencias de frase y antes de las de palabras sueltas.
          for (const [type, label] of variants)
            hits.push({ entry: { ...entry, name: `${entry.name} (${label})`, resist: type }, score: 1.25 });
          continue;
        }
      }
      if (matches(entry.q)) {
        const score = entry.q.startsWith(q) ? 0 : entry.q.includes(' ' + q) ? 1 : 2;
        hits.push({ entry, score: score + (entry.magic ? 0 : 0.5) });
      }
    }
    return hits
      .sort((a, b) => a.score - b.score || a.entry.name.localeCompare(b.entry.name, 'es'))
      .slice(0, limit)
      .map(hit => hit.entry);
  }

  // Referencia segura: lo que llega de la nube se valida contra el catálogo de esta copia.
  function clean(ref) {
    if (!ref || typeof ref !== 'object') return null;
    const id = typeof ref.id === 'string' ? ref.id.slice(0, 100) : '';
    if (ref.kind === 'magic') {
      const it = M()?.byId(id);
      if (!it) return null;
      const out = { kind: 'magic', id: it.id };
      if (
        it.base &&
        typeof ref.base === 'string' &&
        M()
          .bases(it.base)
          .some(b => b.id === ref.base)
      )
        out.base = ref.base;
      if (
        it.resist === 'choose' &&
        M()
          .resistanceTypes(it)
          .some(([type]) => type === ref.resist)
      )
        out.resist = ref.resist;
      if (it.scroll) {
        if (typeof ref.spell !== 'string' || !M().scrollSpell(ref.spell)) return ref.loose ? out : null;
        out.spell = ref.spell;
      }
      return out;
    }
    if (ref.kind === 'gear' && gear(id)) return { kind: 'gear', id };
    if (ref.kind === 'homebrew') return cleanHomebrew(ref, id);
    return null;
  }
  function cleanHomebrew(ref, id) {
    const name = typeof ref.name === 'string' ? ref.name.trim().slice(0, 150) : '';
    if (!id || !name) return null;
    const out = { kind: 'homebrew', id, name };
    if (typeof ref.category === 'string' && ref.category.trim()) out.category = ref.category.trim().slice(0, 100);
    if (Number.isFinite(ref.weight) && ref.weight >= 0 && ref.weight <= 999999) out.weight = ref.weight;
    if (M()?.ITEM_TYPES.includes(ref.itemType)) out.itemType = ref.itemType;
    if (typeof ref.base === 'string' && gear(ref.base)) out.base = ref.base;
    if (ref.magic !== undefined) {
      try {
        const magic = M().cleanMagic(ref.magic);
        if (magic) out.magic = magic;
      } catch {
        return null;
      }
    }
    if (typeof ref.text === 'string' && ref.text.trim()) out.text = ref.text.trim().slice(0, 5000);
    return out;
  }
  // El objeto homebrew como entrada de la mesa: el de la mesa si sigue ahí; si no, la copia de la referencia.
  function hbEntry(r) {
    const live = hbById(r.id);
    if (live) return live;
    const { kind, id, name, ...data } = r;
    return { id, name, data };
  }
  // Del buscador: el pergamino todavía no tiene conjuro elegido.
  function parse(value, resist) {
    const [kind, ...rest] = String(value || '').split(':');
    if (kind === 'homebrew') return clean(homebrewRef(hbById(rest.join(':'))));
    return clean({ kind, id: rest.join(':'), resist, loose: true });
  }
  // Lista de conjuros para un pergamino, por nivel.
  function scrollSelect(name = 'refSpell', value = '') {
    const all = (root.Catalog?.spells || [])
      .slice()
      .sort((a, b) => a.level - b.level || a.name.localeCompare(b.name, 'es'));
    const groups = Array.from({ length: 10 }, (_, l) => all.filter(x => x.level === l));
    return `<label class="field">Conjuro del pergamino<select name="${name}" required><option value="">Elegí un conjuro</option>${groups
      .map((g, l) =>
        g.length
          ? `<optgroup label="${l ? 'Nivel ' + l : 'Trucos'} · CD ${M().scroll(l).dc}">${g.map(x => `<option value="${esc(x.id)}" ${x.id === value ? 'selected' : ''}>${esc(x.name)}</option>`).join('')}</optgroup>`
          : '',
      )
      .join('')}</select></label>`;
  }

  // Qué es y qué hace, en una línea (para el DM y para la tarjeta del botín).
  function describe(ref) {
    const r = clean(ref);
    if (!r) return '';
    if (r.kind === 'gear') {
      const x = gear(r.id);
      return [x.category, x.notes].filter(Boolean).join(' · ');
    }
    if (r.kind === 'homebrew') {
      const d = hbEntry(r).data || {},
        m = d.magic || {};
      return [
        'Homebrew de la mesa',
        m.rarity,
        m.attune ? 'requiere sintonía' : '',
        gear(d.base)?.name || d.category,
        ...M().effects(m).slice(0, 3),
      ]
        .filter(Boolean)
        .join(' · ');
    }
    const it = M().byId(r.id);
    const m = M().fromCatalog(it.id, { resist: r.resist || 'fire', spell: r.spell });
    const fx = it.resistDuration ? [m.note] : M().effects(m);
    const base = it.base ? gear(r.base || M().baseFor(it))?.name : '';
    return [m.rarity, it.attune ? 'requiere sintonía' : '', base, ...fx.slice(0, 3)].filter(Boolean).join(' · ');
  }
  function name(ref, fallback = '') {
    const r = clean(ref);
    if (!r) return fallback;
    if (r.kind === 'gear') return gear(r.id).name;
    if (r.kind === 'homebrew') return hbEntry(r).name || r.name;
    if (M().byId(r.id).scroll && !r.spell) return M().byId(r.id).name;
    return M().inventoryRow(r.id, { base: r.base, resist: r.resist, spell: r.spell }).name;
  }

  // Filas para el inventario. Los paquetes se abren en sus objetos, como en «Añadir del catálogo».
  function rows(ref, { qty = 1, notes = '', uid } = {}) {
    const r = clean(ref);
    if (!r) return null;
    const n = Math.max(1, Math.min(9999, Math.trunc(Number(qty)) || 1));
    const id = () => (uid ? uid() : 'item-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6));
    if (r.kind === 'homebrew') {
      // Con mecánicas mágicas, hasta 99 por fila (como los objetos mágicos del catálogo).
      const out = [],
        entry = hbEntry(r);
      for (let left = n; left > 0;) {
        const row = M().homebrewRow(entry, { qty: left, notes, uid: id() });
        out.push(row);
        left -= row.qty;
      }
      return out;
    }
    if (r.kind === 'magic') {
      const out = [];
      // El inventario mágico admite hasta 99 por fila.
      for (let left = n; left > 0; left -= 99)
        out.push(
          M().inventoryRow(r.id, {
            base: r.base,
            resist: r.resist,
            spell: r.spell,
            qty: Math.min(99, left),
            uid: id(),
            notes,
          }),
        );
      return out;
    }
    const out = [];
    const add = (gid, k) => {
      const x = gear(gid);
      if (!x) return;
      if (x.contents) return x.contents.forEach(t => add(t.item, t.qty * k));
      out.push({
        id: id(),
        equipmentId: gid,
        name: x.name,
        qty: k,
        category: x.category,
        weight: x.weight ?? null,
        location: 'Con el personaje',
        notes: notes || x.notes || '',
      });
    };
    add(r.id, n);
    return out;
  }

  // ---------- Buscador dentro de un formulario ----------
  // Va dentro de modal(): un campo de texto que busca, la lista de resultados y, al elegir, el arma o
  // armadura base y el tipo de resistencia cuando el objeto los pide.
  function picker(field = 'name', value = '') {
    return `<div class="item-ref"><label class="field">Objeto<input name="${field}" class="item-ref-q" type="search" autocomplete="off" required maxlength="150" value="${esc(value)}" placeholder="Buscá en el catálogo o escribí uno propio" aria-describedby="item-ref-help"></label><input type="hidden" name="ref" value=""><div class="item-ref-results" role="listbox" aria-label="Objetos del catálogo"></div><div class="item-ref-extra"></div><p class="small muted" id="item-ref-help">Elegí uno de la lista para que llegue con sus efectos (bonos, cargas, curación) y se pueda equipar o sintonizar. Si no está, queda como texto.</p></div>`;
  }
  function extraHtml(r) {
    if (!r) return '';
    let html = `<p class="small item-ref-chosen">${UIIcons.html('check', { label: 'Seleccionado' })} ${esc(describe(r) || 'Del catálogo')}</p>`;
    if (r.kind !== 'magic') return html;
    const it = M().byId(r.id);
    const sel = (label, name, opts, v) =>
      `<label class="field">${label}<select name="${name}">${opts.map(([k, t]) => `<option value="${esc(k)}" ${k === v ? 'selected' : ''}>${esc(t)}</option>`).join('')}</select></label>`;
    if (it.base)
      html += sel(
        it.base === 'weapon' ? 'Arma' : it.base === 'shield' ? 'Escudo' : 'Armadura',
        'refBase',
        M()
          .bases(it.base)
          .map(x => [x.id, x.name]),
        M().baseFor(it),
      );
    if (it.scroll) html += scrollSelect('refSpell');
    if (it.resist === 'choose' && root.Defenses)
      html += sel('Resistencia a', 'refResist', M().resistanceTypes(it), r.resist || 'fire');
    return html;
  }
  function choose(el) {
    const box = el.closest('.item-ref');
    const r = parse(el.dataset.ref, el.dataset.resist);
    if (!box || !r) return;
    box.querySelector('.item-ref-q').value = name(r, el.dataset.name || '');
    box.querySelector('[name=ref]').value = el.dataset.ref;
    box.querySelector('.item-ref-results').innerHTML = '';
    box.querySelector('.item-ref-extra').innerHTML = extraHtml(r);
  }
  // Lo elegido en el formulario, o null si es texto libre.
  function fromForm(fd) {
    const r = parse(fd.get('ref'));
    if (!r) return null;
    if (r.kind === 'magic') {
      const it = M().byId(r.id);
      if (it.base && fd.get('refBase')) r.base = String(fd.get('refBase'));
      if (it.resist === 'choose') r.resist = String(fd.get('refResist') || 'fire');
      if (it.scroll) {
        r.spell = String(fd.get('refSpell') || '');
        if (!M().scrollSpell(r.spell)) throw Error('Elegí el conjuro del pergamino.');
      }
    }
    return clean(r);
  }
  let installed = false;
  function install(actions) {
    if (actions) actions['item-ref-pick'] = choose;
    if (installed || typeof document === 'undefined') return;
    installed = true;
    document.addEventListener('input', e => {
      if (!e.target.classList?.contains('item-ref-q')) return;
      const box = e.target.closest('.item-ref');
      box.querySelector('[name=ref]').value = '';
      box.querySelector('.item-ref-extra').innerHTML = '';
      box.querySelector('.item-ref-results').innerHTML = search(e.target.value)
        .map(
          x =>
            `<button type="button" class="item-ref-pick" role="option" data-action="item-ref-pick" data-ref="${esc(x.ref)}" data-name="${esc(x.name)}" data-resist="${esc(x.resist)}"><b>${esc(x.name)}</b><span class="small muted">${esc(x.sub)}</span></button>`,
        )
        .join('');
    });
  }

  root.ItemRef = {
    search,
    clean,
    parse,
    describe,
    name,
    rows,
    picker,
    fromForm,
    install,
    scrollSelect,
    useHomebrew,
    homebrewRef,
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = root.ItemRef;
})(typeof window !== 'undefined' ? window : globalThis);
