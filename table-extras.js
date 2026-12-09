/* Botín compartido y homebrew de la mesa. Se usa en la sección Mesa (jugador) y en la pantalla del DM.
   Ambas páginas definen modal(), field(), select(), button(), toast() y el objeto actions. */
const TableExtras = (() => {
  'use strict';
  const esc = PartyView.esc;
  const COINS = [
    ['pp', 'Platino'],
    ['gp', 'Oro'],
    ['ep', 'Electro'],
    ['sp', 'Plata'],
    ['cp', 'Cobre'],
  ];
  const TIMES = ['Acción', 'Adicional', 'Reacción', 'Especial'];
  const SAVES = ['', 'Fuerza', 'Destreza', 'Constitución', 'Inteligencia', 'Sabiduría', 'Carisma'];
  const ITEM_TYPES = [
    ['gear', 'Objeto (anillo, capa, varita…)'],
    ['weapon', 'Arma'],
    ['ammo', 'Munición'],
    ['armor', 'Armadura'],
    ['shield', 'Escudo'],
    ['potion', 'Poción o consumible'],
  ];
  const RARITIES = ['común', 'poco común', 'raro', 'muy raro', 'legendario', 'artefacto'];
  const BASE_FIELD = { weapon: 'baseWeapon', ammo: 'baseAmmo', armor: 'baseArmor', shield: 'baseShield' };
  const inventory = () => (typeof state !== 'undefined' && Array.isArray(state?.inventory) ? state.inventory : []);
  // Los objetos homebrew no se muestran a los jugadores hasta que les llegan (botín o «Dar objeto»).
  const received = x => inventory().some(i => i.homebrewId === x.id);
  const LOOT_OPEN_KEY = 'dnd-loot-open-v1';
  const openChests = new Map();
  let ctx = { party: null, campaignId: '', refresh: () => {} };
  let lootBatch;
  const ref = x => (typeof ItemRef !== 'undefined' ? ItemRef.clean(x.data?.ref) : null);
  const about = x => {
    const r = ref(x);
    return r ? ItemRef.describe(r) : '';
  };
  const charName = id => ctx.party?.characters?.find(c => c.id === id)?.name || 'otra ficha';
  const cleanChest = value => (typeof value === 'string' ? value.trim().slice(0, 80).trimEnd() : '');
  const chestName = x => cleanChest(x.data?.chest);
  function chestField(loot = [], value = '') {
    const names = [...new Set(loot.map(chestName).filter(Boolean))];
    return `${field('Cofre o lugar', 'chest', value, 'text', 'maxlength="80" placeholder="Ej.: Cofre de la cripta" list="loot-chests"', true)}<datalist id="loot-chests">${names.map(name => `<option value="${esc(name)}"></option>`).join('')}</datalist>`;
  }

  function readOpenChests() {
    try {
      return JSON.parse(localStorage.getItem(LOOT_OPEN_KEY)) || {};
    } catch {
      return {};
    }
  }
  function chestsFor(campaignId) {
    if (!openChests.has(campaignId)) {
      const saved = readOpenChests()[campaignId];
      openChests.set(campaignId, new Set(Array.isArray(saved) ? saved : []));
    }
    return openChests.get(campaignId);
  }
  function setChestOpen(campaignId, chest, open = true) {
    if (!chest) return;
    const chests = chestsFor(campaignId);
    if (chests.has(chest) === open) return;
    if (open) chests.add(chest);
    else chests.delete(chest);
    try {
      localStorage.setItem(LOOT_OPEN_KEY, JSON.stringify({ ...readOpenChests(), [campaignId]: [...chests] }));
    } catch {}
  }
  function toggleChest(button) {
    const rows = document.getElementById(button.getAttribute('aria-controls'));
    const open = rows.hidden;
    rows.hidden = !open;
    button.setAttribute('aria-expanded', String(open));
    setChestOpen(ctx.party.campaign.id, button.dataset.chest, open);
  }

  // ---------- Jugador ----------
  // Fecha del mundo y misiones que el DM comparte (chronicle.js).
  function chronicleHtml(party, part = '') {
    if (typeof Chronicle === 'undefined') return '';
    const st = Cloud.cleanSettings(party.campaign?.settings || {}),
      c = part === 'quests' ? null : st.calendar,
      quests = part === 'chronicle' ? [] : st.quests.filter(q => q.shared),
      active = quests.filter(q => q.status === 'active'),
      closed = quests.filter(q => q.status !== 'active');
    if (!c && !quests.length) return '';
    const row = q =>
      `<div class="list-row quest ${q.status}" data-journal-entry><div><b>${esc(q.title)}</b>${q.status === 'active' ? '' : ` <span class="chip">${Chronicle.STATUS[q.status]}</span>`}${q.giver ? `<p class="small muted">Encargo de ${esc(q.giver)}</p>` : ''}${q.text ? `<p class="small">${esc(q.text)}</p>` : ''}${q.reward ? `<p class="small"><b>Recompensa:</b> ${esc(q.reward)}</p>` : ''}</div></div>`;
    return `<section class="ui-section sheet-part-section chronicle-card"><h2>${part === 'quests' ? 'Misiones' : 'Crónica'}</h2>${
      c
        ? `<p class="chron-date" data-journal-entry><b>${esc(Chronicle.dateText(c))}</b></p>${c.notes
            .filter(n => n.year === c.year && n.day === c.day)
            .map(
              n =>
                `<p class="small" data-journal-entry>${UIIcons.html('pin', { label: 'Anotación' })} ${esc(n.text)}</p>`,
            )
            .join('')}`
        : ''
    }${
      quests.length
        ? `${part ? '' : '<h3>Misiones</h3>'}<div class="party-list">${active.map(row).join('') || '<p class="small muted">Sin misiones en curso.</p>'}</div>${closed.length ? `<details class="battle-rule"><summary>Terminadas (${closed.length})</summary><div class="party-list">${closed.map(row).join('')}</div></details>` : ''}`
        : ''
    }</section>`;
  }
  function playerHtml(party, characterId) {
    ctx = { ...ctx, party };
    const loot = (party.loot || []).filter(x => !x.hidden),
      free = loot.filter(x => !x.claimed_character),
      taken = loot.filter(x => x.claimed_character),
      rules = (party.homebrew || []).filter(x => x.kind === 'rule'),
      items = (party.homebrew || []).filter(x => x.kind === 'item' && received(x)),
      spells = (party.homebrew || []).filter(x => x.kind === 'spell');
    const lootCard = loot.length
      ? `<section class="ui-section sheet-part-section"><h2>Botín compartido</h2>${
          free.length
            ? `<div class="party-list">${free
                .map(x => {
                  const mine = !x.data?.for || x.data.for === characterId,
                    chest = chestName(x);
                  return `<div class="sheet-line"><div><b>${x.qty > 1 ? x.qty + ' × ' : ''}${esc(x.name)}</b>${chest ? `<p class="small muted">${esc(chest)}</p>` : ''}${about(x) ? `<p class="small">${esc(about(x))}</p>` : ''}${x.notes ? `<p class="small muted">${esc(x.notes)}</p>` : ''}</div>${mine ? sheetButton('Tomar', 'loot-claim', 'secondary', `data-id="${esc(x.id)}"`) : `<span class="tag">Para ${esc(charName(x.data.for))}</span>`}</div>`;
                })
                .join('')}</div>`
            : '<p class="muted">No queda nada por repartir.</p>'
        }${
          taken.length
            ? `<p class="small section-space">${taken
                .map(x => {
                  const chest = chestName(x);
                  return `${esc(x.claimed_name || 'Alguien')} tomó ${esc(x.name)}${chest ? ` <span class="small muted">(${esc(chest)})</span>` : ''}`;
                })
                .join(' · ')}</p>`
            : ''
        }</section>`
      : '';
    const hb = rules.length || items.length || spells.length;
    const hbCard = hb
      ? `<section class="card section-space"><h2>Homebrew de la mesa</h2>${rules
          .map(
            r =>
              `<details class="battle-rule"><summary>${esc(r.name)}</summary><p>${esc(r.data.text || '')}</p></details>`,
          )
          .join(
            '',
          )}${items.length ? `<h3 class="section-space">Objetos</h3>${items.map(x => hbRow(x, 'Agregar a mi inventario')).join('')}` : ''}${spells.length ? `<h3 class="section-space">Conjuros</h3>${spells.map(x => hbRow(x, 'Agregar a mi ficha', characterId)).join('')}` : ''}</section>`
      : '';
    return lootCard + chronicleHtml(party) + hbCard;
  }
  function hbRow(x, label) {
    const d = x.data || {};
    const fx =
      x.kind === 'item' && d.magic && typeof MagicItems !== 'undefined'
        ? (() => {
            try {
              return MagicItems.effects(MagicItems.cleanMagic(d.magic) || {});
            } catch {
              return [];
            }
          })()
        : [];
    const meta =
      x.kind === 'spell'
        ? `${d.level ? 'Nivel ' + d.level : 'Truco'} · ${esc(d.time || 'Acción')} · ${esc(d.range || '')} · ${esc(d.duration || '')}`
        : `${esc(d.category || 'Equipo')}${d.weight ? ' · ' + esc(d.weight) + ' lb' : ''}${fx.length ? ' · ' + esc(fx.join(' · ')) : ''}`;
    const have = x.kind === 'spell' ? (state.customSpells || []).some(s => s.id === 'hb-' + x.id) : received(x);
    return `<div class="list-row"><div><b>${esc(x.name)}</b><p class="small muted">${meta}</p>${d.text ? `<p class="small">${esc(d.text)}</p>` : ''}</div>${have ? '<span class="tag">En tu ficha</span>' : button(label, 'homebrew-take', 'secondary', `data-id="${esc(x.id)}"`)}</div>`;
  }
  function claim(id, characterId) {
    const item = ctx.party?.loot.find(x => x.id === id);
    if (!item) throw Error('Ese objeto ya no está.');
    if (item.data?.for && item.data.for !== characterId)
      throw Error('El DM lo reservó para ' + charName(item.data.for) + '.');
    return Cloud.claimLoot(id, characterId).then(async () => {
      await ctx.receiveCommands?.();
      ctx.refresh();
    });
  }
  function take(id) {
    const x = ctx.party?.homebrew.find(h => h.id === id);
    if (!x) throw Error('No encontrado.');
    const d = x.data || {};
    if (x.kind === 'item') {
      if (!received(x)) throw Error('El DM todavía no te dio ese objeto.');
      return;
    }
    commit('Homebrew: conjuro ' + x.name, s => {
      const sp = {
        id: 'hb-' + x.id,
        name: x.name,
        level: Number(d.level) || 0,
        time: TIMES.includes(d.time) ? d.time : 'Acción',
        range: String(d.range || '—').slice(0, 100),
        components: String(d.components || '—').slice(0, 500),
        duration: String(d.duration || 'Instantáneo').slice(0, 100),
        text: String(d.text || '').slice(0, 12000),
        brief: String(d.brief || d.text || '').slice(0, 1000),
        source: 'Mesa: ' + (ctx.party?.campaign.name || 'homebrew'),
        bard: false,
        concentration: Boolean(d.concentration),
        ritual: Boolean(d.ritual),
        attackKind: d.attack ? ['R'] : [],
        saveAbility: d.save ? [d.save] : [],
      };
      s.customSpells = [...s.customSpells.filter(c => c.id !== sp.id), sp];
      if (!s.extras.includes(sp.id)) s.extras.push(sp.id);
    });
    toast(x.name + ' quedó en tus conjuros (Extra del DM).');
  }

  // ---------- DM ----------
  function dmLootRow(x) {
    const data = `data-id="${esc(x.id)}"`;
    const toggle = x.claimed_character
      ? ''
      : dmButton(x.hidden ? 'Mostrar' : 'Ocultar', 'loot-toggle', 'quiet', `${data} data-hidden="${!x.hidden}"`);
    return `<div class="list-row"><div><b>${x.qty > 1 ? x.qty + ' × ' : ''}${esc(x.name)}</b>${x.hidden ? ' <span class="tag">Oculto</span>' : ''}${about(x) ? `<p class="small">${esc(about(x))}</p>` : ''}<p class="small muted">${x.claimed_character ? 'Lo tomó ' + esc(x.claimed_name || 'alguien') : x.data?.for ? 'Reservado para ' + esc(charName(x.data.for)) : 'Sin reclamar'}</p></div><div class="dm-actions">${toggle}${button('×', 'loot-remove', 'text-btn', `${data} aria-label="Quitar ${esc(x.name)}"`)}</div></div>`;
  }
  function dmLootList(loot, campaignId, idPrefix = 'dm-loot-chest') {
    if (!loot.length) return '';
    const groups = new Map([['', []]]);
    for (const x of loot) {
      const chest = chestName(x);
      if (!groups.has(chest)) groups.set(chest, []);
      groups.get(chest).push(x);
    }
    const open = chestsFor(campaignId);
    const sections = Array.from(groups, ([chest, items], index) => {
      const rows = items.map(dmLootRow).join('');
      if (!chest) return rows;
      const hidden = items.filter(x => x.hidden).length;
      const reveal = items.some(x => x.hidden && !x.claimed_character);
      const meta = `${items.length} ${items.length === 1 ? 'objeto' : 'objetos'} · ${hidden} ${hidden === 1 ? 'oculto' : 'ocultos'}`;
      const rowsId = `${idPrefix}-${index}`;
      const expanded = open.has(chest);
      const chestAttr = `data-chest="${esc(chest)}"`;
      const toggle = dmButton(
        esc(chest),
        'loot-chest-toggle',
        'quiet',
        `${chestAttr} aria-expanded="${expanded}" aria-controls="${rowsId}"`,
        'chevron',
      );
      const add = dmButton('+ Agregar', 'loot-add', 'quiet', chestAttr);
      const action = items.some(x => !x.claimed_character)
        ? dmButton(
            reveal ? 'Mostrar a la mesa' : 'Ocultar',
            'loot-toggle',
            'quiet',
            `${chestAttr} data-hidden="${!reveal}"`,
          )
        : '';
      return `<div><div class="dm-line dm-loot-chest-head"><div><h3>${toggle}</h3>${dmMeta(meta)}</div><div class="dm-actions">${add}${action}</div></div><div id="${rowsId}"${expanded ? '' : ' hidden'}>${rows}</div></div>`;
    });
    return `<div class="party-list">${sections.join('')}</div>`;
  }
  function dmLootHtml(party, idPrefix = 'dm-loot-chest') {
    ctx = { ...ctx, party };
    return dmLootList(party?.loot || [], party?.campaign?.id, idPrefix);
  }
  function dmHtml(party) {
    ctx = { ...ctx, party };
    const loot = party.loot || [],
      hb = party.homebrew || [];
    const kindName = { item: 'Objeto', spell: 'Conjuro', rule: 'Regla' };
    const lootRows = dmLootList(loot, party.campaign?.id);
    const spells = Homebrew.state.entries.filter(e => e.kind === 'spell' && Homebrew.book(e.bookId)?.mine);
    const legacyRows = hb.map(
      x =>
        `<div class="list-row"><div><b>${esc(x.name)}</b><p class="small muted">${kindName[x.kind]}</p></div><div class="actions">${button('Editar', 'homebrew-edit', 'text-btn', `data-id="${esc(x.id)}"`)}${button('×', 'homebrew-remove', 'text-btn', `data-id="${esc(x.id)}" aria-label="Quitar ${esc(x.name)}"`)}</div></div>`,
    );
    const spellRows = spells.map(
      ({ bookId, data }) =>
        `<div class="list-row"><div><b>${esc(data.name)}</b><p class="small muted">${data.level ? 'Nivel ' + esc(data.level) : 'Truco'} · ${esc(Homebrew.book(bookId).title)}</p></div><div class="actions">${dmButton('Editar', 'homebrew-spell-edit', 'quiet', `data-id="${esc(data.id)}"`)}</div></div>`,
    );
    const enemyRows = Homebrew.state.entries
      .filter(e => e.kind === 'creature' && Homebrew.book(e.bookId)?.mine)
      .map(({ data }) => {
        const id = `data-id="${esc(data.id)}"`;
        return `<div class="list-row"><div><b>${esc(data.name)}</b><p class="small muted">Enemigo · ${esc(data.type)}</p></div><div class="actions">${dmButton('Editar', 'homebrew-enemy-edit', 'quiet', id)}${dmButton('Sumar', 'homebrew-enemy-add', 'quiet', id)}${dmButton('✕', 'homebrew-enemy-remove', 'quiet', `${id} aria-label="Quitar ${esc(data.name)}"`)}</div></div>`;
      });
    const rows = [...enemyRows, ...spellRows, ...legacyRows].join('');
    const hbRows = rows ? `<div class="party-list">${rows}</div>` : '';
    return (
      dmSection('Botín de la party', lootRows, {
        meta: lootRows ? '' : dmMeta('Sin botín para repartir.'),
        actions:
          dmHelp(
            'loot',
            'Cómo se comparte el botín',
            'Lo que agregues queda oculto hasta que lo muestres. Agrupalo por cofre o lugar para mostrar todo junto cuando la party lo encuentre.',
          ) +
          dmButton('+ Agregar botín', 'loot-add', 'quiet') +
          dmButton('Repartir monedas', 'coins-split', 'quiet'),
      }) +
      dmSection('Homebrew', hbRows, {
        meta: hbRows ? '' : dmMeta('Sin contenido propio.'),
        actions:
          dmHelp(
            'homebrew',
            'Qué podés agregar a Homebrew',
            'Creá conjuros y elegí si los compartís con esta mesa. Tus objetos (también armas y munición con sus efectos) quedan ocultos para los jugadores hasta que se los des con el botín o con «Dar objeto»; las reglas propias se leen en Mesa.',
          ) +
          dmButton('+ Nuevo enemigo', 'homebrew-enemy-new', 'quiet') +
          dmButton('+ Nuevo conjuro', 'homebrew-spell-new', 'quiet') +
          dmButton('+ Agregar', 'homebrew-new', 'quiet'),
      })
    );
  }
  const n = (fd, k, min, max, def = 0) => {
    const raw = fd.get(k);
    if (raw === null || raw === '') return def;
    const v = Number(raw);
    if (!Number.isInteger(v) || v < min || v > max) throw Error(`Revisá «${k}».`);
    return v;
  };
  function deferLootRefresh(campaignId) {
    if (!lootBatch || lootBatch.campaignId !== campaignId) return false;
    lootBatch.refresh = true;
    return true;
  }
  function lootAdd(prefill, currentCampaign) {
    const chars = ctx.party?.characters || [];
    const campaignId = currentCampaign();
    const batch = { campaignId, refresh: false, pending: null };
    const added = [];
    const form = modal(
      'Agregar al botín',
      `${ItemRef.picker('name')}<div class="form-grid">${field('Cantidad', 'qty', 1, 'number', 'min="1" max="9999" required')}${select(
        'Para',
        'for',
        [['', 'Cualquiera de la party'], ...chars.map(c => [c.id, c.name])],
        '',
      )}</div>${chestField(ctx.party?.loot, prefill)}<label class="check"><input type="checkbox" name="show" aria-describedby="loot-show-help">Mostrar ya a la mesa</label><p class="small muted" id="loot-show-help">Si no lo marcás, queda oculto hasta que lo muestres.</p><label class="field">Notas<textarea name="notes" maxlength="2000"></textarea></label><p class="small muted" aria-live="polite" aria-atomic="true" data-loot-added></p>`,
      fd => (batch.pending = save(fd, fd.get('dialog-submit') === 'continue')),
      'Agregar',
      {
        repeatLabel: 'Agregar otro',
        onClose: async () => {
          await batch.pending?.catch(() => {});
          if (lootBatch === batch) lootBatch = null;
          if (batch.refresh && currentCampaign() === campaignId && !deferLootRefresh(campaignId)) ctx.refresh();
        },
      },
    );
    lootBatch = batch;
    const object = form.elements.namedItem('name');
    const primary = form.querySelector('button[type=submit]');
    object.addEventListener('input', () => {
      primary.formNoValidate = added.length > 0 && !object.value.trim();
    });
    object.addEventListener('keydown', event => {
      if (event.key === 'Enter' && form.querySelector('.item-ref-results').childElementCount) event.preventDefault();
    });

    async function save(fd, keepOpen) {
      const input = String(fd.get('name')).trim();
      if (!input) {
        if (added.length && !keepOpen) return;
        throw Error('Escribí o elegí un objeto.');
      }
      const r = ItemRef.fromForm(fd),
        who = String(fd.get('for') || ''),
        chest = cleanChest(fd.get('chest'));
      if (who && !chars.some(c => c.id === who)) throw Error('Elegí una ficha de la mesa.');
      const data = { ...(r ? { ref: r } : {}), ...(who ? { for: who } : {}), ...(chest ? { chest } : {}) };
      const name = (r ? ItemRef.name(r, input) : input).trim().slice(0, 150);
      const qty = n(fd, 'qty', 1, 9999, 1);
      const row = await Cloud.addLoot(campaignId, {
        name,
        qty,
        notes: String(fd.get('notes')).trim(),
        hidden: !fd.has('show'),
        ...(Object.keys(data).length ? { data } : {}),
      });
      batch.refresh = true;
      if (row?.legacy)
        toast(
          'Agregado como texto. Aplicá la migración 013 en Supabase para guardar los efectos, la reserva y el cofre.',
        );
      else setChestOpen(campaignId, chest);
      if (!keepOpen || !form.isConnected || !form.closest('dialog').open) return;
      added.push(qty > 1 ? `${qty} × ${name}` : name);
      form.querySelector('[data-loot-added]').textContent = 'Agregados: ' + added.join(', ');
      form.querySelector('#form-error').textContent = '';
      object.value = '';
      object.dispatchEvent(new Event('input', { bubbles: true }));
      form.elements.namedItem('qty').value = 1;
      form.elements.namedItem('notes').value = '';
      object.focus();
      return false;
    }
  }
  async function lootToggle({ id, chest, hidden }) {
    const hide = hidden === 'true';
    const ids = (ctx.party?.loot || [])
      .filter(x => !x.claimed_character && Boolean(x.hidden) !== hide && (id ? x.id === id : chestName(x) === chest))
      .map(x => x.id);
    if (!ids.length) return;
    await Cloud.setLootHidden(ids, hide);
    await ctx.refresh();
  }
  // Reparte monedas en partes iguales; lo que no divide exacto queda anotado para el DM.
  function coinsSplit() {
    const chars = ctx.party?.characters || [];
    if (!chars.length) throw Error('Todavía no hay fichas en la mesa.');
    modal(
      'Repartir monedas',
      `<div class="form-grid">${COINS.map(([k, l]) => field(l, k, '', 'number', 'min="0" max="9999999"')).join('')}</div><fieldset class="campaign-sources"><legend>Entre</legend><div class="source-grid">${chars.map(c => `<label class="check"><input type="checkbox" name="who" value="${esc(c.id)}" checked>${esc(c.name)}</label>`).join('')}</div></fieldset>`,
      async fd => {
        const who = fd.getAll('who');
        if (!who.length) throw Error('Elegí al menos una ficha.');
        const each = {},
          rest = [];
        for (const [k, l] of COINS) {
          const total = n(fd, k, 0, 9999999);
          each[k] = Math.floor(total / who.length);
          if (total % who.length) rest.push(`${total % who.length} ${l.toLowerCase()}`);
        }
        if (!Object.values(each).some(Boolean)) throw Error('No alcanza para repartir.');
        for (const id of who) await Cloud.post(ctx.campaignId, 'gold', each, { target: id });
        toast('Monedas repartidas.' + (rest.length ? ' Sobra: ' + rest.join(', ') + '.' : ''));
        ctx.refresh();
      },
      'Repartir',
    );
  }
  function homebrewForm(x = null) {
    const d = x?.data || {},
      kind = x?.kind || 'item';
    modal(
      x ? 'Editar ' + x.name : 'Nuevo homebrew',
      `${select(
        'Tipo',
        'kind',
        [
          ['item', 'Objeto'],
          ['spell', 'Conjuro'],
          ['rule', 'Regla de la casa'],
        ],
        kind,
      )}${field('Nombre', 'name', x?.name || '', 'text', 'required maxlength="150"')}<label class="field">Descripción<textarea name="text" maxlength="5000">${esc(d.text || '')}</textarea></label>
      <details class="battle-rule" ${kind === 'item' ? 'open' : ''}><summary>Si es objeto</summary>${itemFields(d)}</details>
      <details class="battle-rule" ${kind === 'spell' ? 'open' : ''}><summary>Si es conjuro</summary><div class="form-grid">${field('Nivel (0 = truco)', 'level', d.level ?? 1, 'number', 'min="0" max="9"')}${select(
        'Tiempo',
        'time',
        TIMES.map(t => [t, t]),
        d.time || 'Acción',
      )}${field('Alcance', 'range', d.range || '', 'text', 'maxlength="100" placeholder="60 pies"')}${field('Componentes', 'components', d.components || '', 'text', 'maxlength="200" placeholder="V, S"')}${field('Duración', 'duration', d.duration || '', 'text', 'maxlength="100" placeholder="Concentración, hasta 1 minuto"')}${field('Dados (para la tirada)', 'dice', d.dice || '', 'text', 'maxlength="20" placeholder="2d8"')}${select(
        'Salvación',
        'save',
        SAVES.map(s => [s, s || 'Ninguna']),
        d.save || '',
      )}</div><label class="check"><input type="checkbox" name="attack" ${d.attack ? 'checked' : ''}>Usa tirada de ataque de conjuro</label><label class="check"><input type="checkbox" name="concentration" ${d.concentration ? 'checked' : ''}>Concentración</label><label class="check"><input type="checkbox" name="ritual" ${d.ritual ? 'checked' : ''}>Ritual</label></details>`,
      async fd => {
        const k = fd.get('kind'),
          text = String(fd.get('text')).trim(),
          dice = String(fd.get('dice') || '').trim();
        if (!x && k === 'spell') {
          HomebrewSpellUI.open({ campaign: ctx.party.campaign });
          return false;
        }
        if (dice && !/^\d+d\d+$/.test(dice)) throw Error('Los dados se escriben como «2d8».');
        const data =
          k === 'item'
            ? itemData(fd, text)
            : k === 'spell'
              ? {
                  text,
                  brief: (dice ? dice + '. ' : '') + text.slice(0, 900),
                  level: n(fd, 'level', 0, 9, 1),
                  time: fd.get('time'),
                  range: String(fd.get('range')).trim(),
                  components: String(fd.get('components')).trim(),
                  duration: String(fd.get('duration')).trim() || 'Instantáneo',
                  dice,
                  save: fd.get('save'),
                  attack: fd.has('attack'),
                  concentration: fd.has('concentration'),
                  ritual: fd.has('ritual'),
                }
              : { text };
        await Cloud.saveHomebrew(ctx.campaignId, { kind: k, name: String(fd.get('name')).trim(), data }, x?.id || null);
        ctx.refresh();
      },
      'Guardar',
    );
    if (!x)
      document.querySelector('#dialog-form [name=kind]')?.addEventListener('change', event => {
        if (event.target.value === 'spell') HomebrewSpellUI.open({ campaign: ctx.party.campaign });
      });
    const type = document.querySelector('#dialog-form [name=itemType]');
    type?.addEventListener('change', () => showItemType(type.value));
    if (type) showItemType(type.value);
    // Con rareza, el arma es mágica.
    const rarity = document.querySelector('#dialog-form [name=rarity]'),
      magical = document.querySelector('#dialog-form [name=fxMagical]');
    rarity?.addEventListener('change', () => magical && (magical.checked = Boolean(rarity.value)));
  }

  // ---------- Objeto homebrew: tipo, base y efectos (los mismos campos que los ajustes de un arma) ----------
  function itemFields(d) {
    const m = d.magic || {},
      type = ITEM_TYPES.some(([k]) => k === d.itemType) ? d.itemType : 'gear';
    const has = typeof MagicItems !== 'undefined' && typeof ItemFxUI !== 'undefined';
    const baseSelect = (kind, label) =>
      `<div data-hb-show="${kind}">${select(
        label,
        BASE_FIELD[kind],
        MagicItems.bases(kind).map(b => [b.id, b.name]),
        type === kind ? d.base : '',
      )}</div>`;
    const plus = (name, label, value) => field(label, name, value || 0, 'number', 'min="-5" max="10" step="1"');
    return `<div class="form-grid">${select('Tipo de objeto', 'itemType', ITEM_TYPES, type)}${field('Categoría', 'category', d.category || 'Equipo', 'text', 'maxlength="100"')}${field('Peso (lb)', 'weight', d.weight ?? '', 'number', 'min="0" max="9999" step="0.1"')}${select(
      'Rareza',
      'rarity',
      [['', 'No es mágico'], ...RARITIES.map(r => [r, r])],
      m.rarity || '',
    )}</div><label class="check"><input type="checkbox" name="attune" ${m.attune ? 'checked' : ''}>Requiere sintonía</label>${
      has
        ? `${baseSelect('weapon', 'Arma base')}${baseSelect('ammo', 'Munición base')}${baseSelect('armor', 'Armadura base')}${baseSelect('shield', 'Escudo base')}<div data-hb-show="armor">${plus('armorBonus', 'Bono de la armadura a la CA (+1, +2, +3)', m.armor)}</div><div data-hb-show="shield">${plus('shieldBonus', 'Bono del escudo a la CA (+1, +2, +3)', m.shield)}</div><div data-hb-show="weapon ammo"><h4>Efectos de arma</h4>${ItemFxUI.weaponFields(
            m,
            {
              both: {
                name: 'weaponBonus',
                label: 'Bono mágico al ataque y al daño (+1, +2, +3)',
                value: m.weapon || m.ammo,
              },
              magical: Boolean(m.rarity),
            },
          )}</div><details class="battle-rule"><summary>Otros efectos (CA, salvaciones, características, resistencias, cargas, curación)</summary>${ItemFxUI.otherFields(m)}</details>`
        : ''
    }`;
  }
  function showItemType(type) {
    for (const el of document.querySelectorAll('#dialog-form [data-hb-show]'))
      el.hidden = !el.dataset.hbShow.split(' ').includes(type);
  }
  function itemData(fd, text) {
    const type = ITEM_TYPES.some(([k]) => k === fd.get('itemType')) ? String(fd.get('itemType')) : 'gear';
    const data = {
      text,
      category: String(fd.get('category') || '').trim() || 'Equipo',
      weight: fd.get('weight') === '' || fd.get('weight') === null ? null : Number(fd.get('weight')),
      itemType: type,
    };
    if (typeof MagicItems === 'undefined' || typeof ItemFxUI === 'undefined') return data;
    const base = BASE_FIELD[type] ? String(fd.get(BASE_FIELD[type]) || '') : '';
    if (BASE_FIELD[type] && !MagicItems.bases(type).some(b => b.id === base)) throw Error('Elegí la base del objeto.');
    if (base) data.base = base;
    const magic = {};
    const rarity = String(fd.get('rarity') || '');
    if (RARITIES.includes(rarity)) magic.rarity = rarity;
    if (fd.has('attune')) magic.attune = true;
    if (type === 'weapon' || type === 'ammo') {
      const both = n(fd, 'weaponBonus', -5, 10);
      if (both) magic[type === 'weapon' ? 'weapon' : 'ammo'] = both;
      Object.assign(magic, ItemFxUI.readWeapon(fd));
      // Un objeto con rareza es mágico.
      if (magic.rarity) magic.magical = true;
    }
    if (type === 'armor' && n(fd, 'armorBonus', -5, 10)) magic.armor = n(fd, 'armorBonus', -5, 10);
    if (type === 'shield' && n(fd, 'shieldBonus', -5, 10)) magic.shield = n(fd, 'shieldBonus', -5, 10);
    Object.assign(magic, ItemFxUI.readOther(fd));
    if (type === 'potion') magic.consumable = true;
    const clean = MagicItems.cleanMagic(magic);
    if (clean) data.magic = clean;
    return data;
  }

  // Ambas páginas llaman a install con su forma de refrescar y la mesa actual.
  function install({ refresh, campaignId, characterId, party }) {
    ctx.refresh = refresh;
    if (typeof ItemRef !== 'undefined') {
      ItemRef.install(actions);
      // El buscador del botín y de «Dar objeto» también encuentra los objetos homebrew de la mesa.
      ItemRef.useHomebrew(() => ((party && party()) || ctx.party)?.homebrew || []);
    }
    Object.assign(actions, {
      'loot-claim': e => claim(e.dataset.id, characterId()).catch(err => toast(err.message)),
      'homebrew-take': e => take(e.dataset.id),
      'loot-add': e => lootAdd(e.dataset.chest, campaignId),
      'loot-chest-toggle': toggleChest,
      'loot-remove': e => Cloud.removeLoot(e.dataset.id).then(ctx.refresh),
      'loot-toggle': e => lootToggle(e.dataset),
      'coins-split': () => {
        ctx.campaignId = campaignId();
        coinsSplit();
      },
      'homebrew-new': () => {
        ctx.campaignId = campaignId();
        homebrewForm();
      },
      'homebrew-spell-new': e => HomebrewSpellUI.open({ campaign: ctx.party.campaign, opener: e }),
      'homebrew-enemy-new': async e => {
        const campaign = ctx.party.campaign;
        await OfficialContent.ready();
        if (ctx.party?.campaign.id === campaign.id) HomebrewEnemyUI.open({ campaign, opener: e });
      },
      'homebrew-enemy-edit': async e => {
        const campaign = ctx.party.campaign;
        const entry = Homebrew.entry(e.dataset.id);
        if (entry?.kind !== 'creature' || !Homebrew.book(entry.bookId)?.mine) return;
        await OfficialContent.ready();
        if (ctx.party?.campaign.id === campaign.id) HomebrewEnemyUI.open({ data: entry.data, campaign, opener: e });
      },
      'homebrew-enemy-add': e => {
        const entry = Homebrew.entry(e.dataset.id);
        if (entry?.kind === 'creature' && Homebrew.book(entry.bookId)?.mine)
          HomebrewEnemyUI.addDialog(entry.data, ctx.party.campaign, e);
      },
      'homebrew-enemy-remove': async e => {
        const entry = Homebrew.entry(e.dataset.id);
        if (
          entry?.kind === 'creature' &&
          Homebrew.book(entry.bookId)?.mine &&
          confirm(`¿Quitar «${entry.data.name}» de tu homebrew?`)
        )
          await Homebrew.remove(entry.bookId, 'creature', entry.data.id);
      },
      'homebrew-spell-edit': e => {
        const entry = Homebrew.entry(e.dataset.id);
        if (entry && Homebrew.book(entry.bookId)?.mine)
          HomebrewSpellUI.open({ data: entry.data, bookId: entry.bookId, campaign: ctx.party.campaign, opener: e });
      },
      'homebrew-edit': e => {
        ctx.campaignId = campaignId();
        homebrewForm(ctx.party?.homebrew.find(x => x.id === e.dataset.id));
      },
      'homebrew-remove': e => {
        if (confirm('¿Quitar este homebrew de la mesa? Las fichas que ya lo agregaron lo conservan.'))
          Cloud.removeHomebrew(e.dataset.id).then(ctx.refresh);
      },
    });
  }
  return {
    playerHtml,
    chronicleHtml,
    dmHtml,
    dmLootHtml,
    install,
    chestField,
    cleanChest,
    setChestOpen,
    deferLootRefresh,
  };
})();
