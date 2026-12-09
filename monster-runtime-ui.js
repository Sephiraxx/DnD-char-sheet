/* Monstruos sin ficha en la pantalla del DM: el panel del tablero muestra ataques, acciones con salvación,
   conjuros, recargas y acciones legendarias de cualquier criatura del combate, con su bloque (catálogo u
   homebrew) y el estado guardado en combatant_secrets.state. Las áreas se apuntan en el mapa con el mismo
   flujo de conjuros del tablero; sin ficha en el mapa se eligen los objetivos en una lista.
   Usa las utilidades de dm.js (modal, button, esc, toast, send, tracker, party…). */
const MonsterRuntimeUI = (() => {
  'use strict';
  const R = MonsterRuntime;
  const ABIL_ES = {
    str: 'Fuerza',
    dex: 'Destreza',
    con: 'Constitución',
    int: 'Inteligencia',
    wis: 'Sabiduría',
    cha: 'Carisma',
  };
  const ABIL_KEY = Object.fromEntries(Object.entries(ABIL_ES).map(([k, v]) => [v, k]));
  const SECTION = { action: 'actions', bonus: 'bonus', reaction: 'reactions', legendary: 'legendary' };
  let hooks = null;
  let aiming = null; // { entryId, spellId, slot }

  const entryById = id => tracker().entries.find(e => e.id === id) || null;
  const catalogSpells = () => Rules.allSpells({ customSpells: [] });
  const spellById = id => catalogSpells().find(sp => sp.id === id) || null;
  // Monstruo del catálogo o criatura homebrew de la mesa (aunque el catálogo todavía no la haya sumado).
  function monsterFor(id) {
    const listed = typeof MonsterUI !== 'undefined' ? MonsterUI.byId(id) : null;
    if (listed) return listed;
    const data = typeof Homebrew !== 'undefined' ? Homebrew.entry?.(id)?.data : null;
    return data ? { ...data, homebrew: { data } } : null;
  }
  function runtimeOf(entry) {
    if (!entry || entry.characterId || entry.kind !== 'monster' || !entry.monsterId) return null;
    const monster = monsterFor(entry.monsterId);
    const block = monster ? R.blockFor(monster) : null;
    if (!block) return null;
    return { entry, monster, block, state: R.normalize(entry.state, entry.monsterId) };
  }
  const modelOf = rt =>
    R.dockModel(rt.block, rt.state, {
      entry: rt.entry,
      monster: rt.monster,
      spellById,
      moveText: s => Homebrew.moveText(s),
    });
  const refreshViews = () => {
    globalThis.Board?.refresh?.();
    if (typeof draw === 'function') draw();
  };
  // Guarda el estado nuevo; si la base lo rechaza, vuelve al anterior.
  async function save(entry, next) {
    const secret = party?.secrets?.find(x => x.combatant_id === entry.id);
    const previous = secret?.state;
    if (secret) secret.state = next;
    refreshViews();
    try {
      await Cloud.updateMonsterState(entry.id, next);
    } catch (err) {
      if (secret) secret.state = previous;
      refreshViews();
      throw err;
    }
  }

  // ---------- Panel ----------
  const action = (name, summary, buttons) =>
    `<div class="dm-dock-action"><p class="small"><b>${esc(name)}.</b> ${esc(summary)}</p>${buttons ? `<div class="actions">${buttons}</div>` : ''}</div>`;
  const heading = text => `<h3 class="small eyebrow section-space">${text}</h3>`;
  function dockHtml(rt, { actionButtons, short = s => s } = {}) {
    const m = modelOf(rt);
    if (!m) return '';
    const id = `data-entry="${esc(rt.entry.id)}"`;
    const conc = m.concentration
      ? `<p class="small section-space">Concentrado en <b>${esc(spellById(m.concentration)?.name || m.concentration)}</b> ${button('Terminar', 'rt-conc-end', 'text-btn', id)}</p>`
      : '';
    const aimingHere = aiming?.entryId === rt.entry.id;
    const aimNote = aimingHere
      ? `<p class="small section-space">Tocá el mapa para apuntar <b>${esc(aiming.name)}</b>. ${button('Cancelar', 'rt-aim-cancel', 'text-btn')}</p>`
      : '';
    const attacks = m.attacks.length
      ? heading(`Ataques${m.multiattack > 1 ? ` · ataque múltiple: ${m.multiattack} por acción` : ''}`) +
        m.attacks
          .map(a =>
            action(
              a.name,
              a.summary,
              button('Atacar', 'monster-attack', '', `${id} data-kind="${esc(a.section)}" data-name="${esc(a.name)}"`),
            ),
          )
          .join('')
      : '';
    const saves = m.saveActions.length
      ? heading('Acciones con salvación') +
        m.saveActions
          .map(a =>
            action(
              a.name,
              a.summary,
              (a.rechargeable ? button('Tirar recarga', 'rt-recharge', '', `${id} data-spell="${esc(a.id)}"`) : '') +
                button(
                  a.area ? 'Apuntar' : 'Usar',
                  'rt-use',
                  a.rechargeable ? 'secondary' : '',
                  `${id} data-spell="${esc(a.id)}" ${a.disabled ? 'disabled' : ''}`,
                ),
            ),
          )
          .join('')
      : '';
    const spells = m.spells.length
      ? heading(
          `Conjuros${m.spellDc ? ` · CD ${m.spellDc}` : ''}${m.spellAttack != null ? ` · ${m.spellAttack >= 0 ? '+' : ''}${m.spellAttack} al ataque` : ''}`,
        ) +
        m.spells
          .map(sp =>
            action(
              sp.name,
              sp.meta,
              button(
                'Lanzar',
                'rt-cast',
                'secondary',
                `${id} data-spell="${esc(sp.id)}" ${sp.disabled ? 'disabled' : ''}`,
              ),
            ),
          )
          .join('')
      : '';
    const legendary = m.legendary.max
      ? heading(`Acciones legendarias · quedan ${m.legendary.left}/${m.legendary.max}`) +
        m.legendary.actions
          .map(a =>
            action(
              a.name,
              a.cost > 1 ? `Cuesta ${a.cost} acciones.` : 'Cuesta 1 acción.',
              button(
                'Gastar',
                'rt-legendary',
                'secondary',
                `${id} data-cost="${a.cost}" ${m.legendary.left < a.cost ? 'disabled' : ''}`,
              ),
            ),
          )
          .join('') +
        `<div class="actions">${button('Recuperar todas', 'rt-legendary-reset', 'text-btn', id)}</div>`
      : '';
    // Acciones del texto que el bloque no pudo leer (miedo, rasgos con salvación sin área…).
    const covered = new Set([...rt.block.attacks, ...rt.block.saveActions].map(a => a.name));
    const others = ['actions', 'bonus', 'reactions']
      .flatMap(kind =>
        (rt.monster[kind] || [])
          .filter(a => a?.n && !covered.has(a.n) && !/^(?:ataque m[uú]ltiple|multiattack)\b/i.test(a.n))
          .map(a => [a, kind]),
      )
      .map(([a, kind]) => action(a.n, short(a.d || ''), actionButtons ? actionButtons(rt.entry, a, kind) : ''))
      .join('');
    return `${aimNote}${conc}${attacks}${saves}${spells}${legendary}${others ? heading('Otras acciones') + others : ''}`;
  }

  // ---------- Usar una acción o un conjuro ----------
  function castable(rt, spellId) {
    if (/^block-save-\d+$/.test(spellId)) {
      const sp = Combat.blockActions(R.virtualSheet(rt.block, rt.state, rt.entry)).find(x => x.id === spellId);
      if (!sp) throw Error('Esa acción ya no está en el bloque.');
      R.spend(rt.state, rt.block, { actionId: sp.id }); // avisa si no está recargada
      return sp;
    }
    const sp = spellById(spellId);
    if (!sp) throw Error('Ese conjuro no está en el catálogo.');
    return sp;
  }
  async function chooseSlot(rt, sp) {
    const use = rt.block.spellcasting?.spells.find(x => x.id === sp.id)?.use;
    if (use !== 'slot' || !sp.level) {
      R.spend(rt.state, rt.block, { spellId: sp.id, level: sp.level }); // avisa si no quedan usos
      return sp.level;
    }
    const options = R.slotOptions(rt.block, rt.state, sp.level);
    if (!options.length) throw Error('No le quedan espacios para ese conjuro.');
    if (options.length === 1) return options[0].level;
    return new Promise(resolve =>
      modal(
        `${rt.entry.name}: ${sp.name}`,
        select(
          'Espacio de conjuro',
          'slot',
          options.map(o => [o.level, `Nivel ${o.level} · quedan ${o.left}/${o.max}`]),
          options[0].level,
        ),
        fd => resolve(Number(fd.get('slot'))),
        'Elegir',
      ),
    );
  }
  async function begin(entryId, spellId) {
    const rt = runtimeOf(entryById(entryId));
    if (!rt) throw Error('Esa criatura ya no está en el encuentro.');
    const sp = castable(rt, spellId);
    const slot = sp.blockAction ? 0 : await chooseSlot(rt, sp);
    if (globalThis.Board?.hasCombatantToken?.(entryId) && hooks) return aim(rt, sp, slot);
    return pickTargets(rt, sp, slot);
  }
  function stopAiming() {
    aiming = null;
    if (hooks) for (const key of ['cast', 'spells', 'castCaster', 'castLabel']) delete hooks[key];
    globalThis.Board?.stopAim?.();
  }
  function aim(rt, sp, slot) {
    aiming = { entryId: rt.entry.id, spellId: sp.id, slot, name: sp.name };
    Object.assign(hooks, {
      spells: () => [sp],
      castCaster: () => rt.entry.id,
      castLabel: () => rt.entry.name,
      cast: (id, _sheet, placement) => {
        if (id !== sp.id) return;
        const job = { ...aiming };
        stopAiming();
        resolve(job.entryId, sp, job.slot, placement.hits || [], placement).catch(err => toast(err.message));
      },
    });
    Board.aimSpell(sp.id);
    refreshViews();
    toast(`Tocá el mapa para apuntar ${sp.name}.`);
  }
  // Sin la ficha en el mapa: el DM marca a quién alcanza.
  function pickTargets(rt, sp, slot) {
    const pcs = (party?.characters || []).map(c => ({ id: c.id, name: c.name }));
    const foes = tracker().entries.filter(e => e.kind === 'monster' && e.id !== rt.entry.id && e.hp !== 0);
    const box = (name, value, label) =>
      `<label class="check"><input type="checkbox" name="${name}" value="${esc(value)}">${esc(label)}</label>`;
    modal(
      `${rt.entry.name}: ${sp.name}`,
      `${pcs.length ? `<fieldset class="target-list"><legend>Personajes alcanzados</legend>${pcs.map(p => box('who', p.id, p.name)).join('')}</fieldset>` : ''}
      ${foes.length ? `<fieldset class="target-list"><legend>Criaturas alcanzadas</legend>${foes.map(f => box('foe', f.id, f.name)).join('')}</fieldset>` : ''}
      <p class="small">Su ficha no está en el mapa activo: elegí los objetivos a mano. Si no elegís ninguno, solo se gasta el uso.</p>`,
      fd =>
        resolve(rt.entry.id, sp, slot, [
          ...fd.getAll('who').map(character => ({ character })),
          ...fd.getAll('foe').map(combatant => ({ combatant })),
        ]),
      'Usar',
    );
  }

  // ---------- Resolver ----------
  const sign = n => (n < 0 ? '−' + Math.abs(n) : '+' + n);
  function rollExpr(expr) {
    const out = { rolls: [], total: 0, mod: 0, sides: 0 };
    for (const piece of String(expr).replace(/\s+/g, '').replace(/-/g, '+-').split('+').filter(Boolean)) {
      const r = MonsterUI.rollDice(piece);
      out.rolls.push(...r.rolls);
      out.total += r.total;
      out.mod += r.rolls.length ? r.mod : Number(piece) || 0;
      out.sides ||= r.sides || 0;
    }
    return out;
  }
  function damageRows(rt, sp, slot) {
    if (sp.blockAction) return { rows: sp.blockAction.dmg.map(([dice, type]) => ({ dice, type })), count: 0 };
    const sc = rt.block.spellcasting;
    const abilityMod = Math.floor(
      (rt.block.ab[['str', 'dex', 'con', 'int', 'wis', 'cha'].indexOf(sc?.ability)] - 10) / 2,
    );
    const level = sc?.casterLevel || Math.max(1, Math.round(rt.block.cr || 1));
    const r = Rules.spellDice(sp, { slot, level, mod: abilityMod });
    if (!r) return { rows: [], count: 0 };
    const rows = r.rows
      .filter(x => x.dice)
      .map(x => ({
        dice: x.dice + (x.mod && abilityMod ? (abilityMod > 0 ? '+' : '') + abilityMod : ''),
        type: x.type || '',
      }));
    if (r.heal && !rows.length) rows.push({ dice: r.heal.dice, type: 'curación', heal: true });
    return { rows, count: r.count || 0 };
  }
  function rollDamage(rows, count, crit = false) {
    const times = Math.max(1, count || 1);
    const parts = [];
    for (let i = 0; i < times; i++)
      for (const row of rows) {
        const r = rollExpr(row.dice);
        if (crit && r.rolls.length) {
          const extra = rollExpr(row.dice.replace(/[+-]\d+$/, ''));
          r.rolls.push(...extra.rolls);
          r.total += extra.total - extra.mod;
        }
        parts.push({ type: row.type, rolls: r.rolls, mod: r.mod, sides: r.sides, total: Math.max(0, r.total) });
      }
    return { parts, total: parts.reduce((t, p) => t + p.total, 0) };
  }
  async function resolve(entryId, sp, slot, hits, placement = null) {
    const rt = runtimeOf(entryById(entryId));
    if (!rt) throw Error('Esa criatura ya no está en el encuentro.');
    const { entry, block } = rt;
    let next = sp.blockAction
      ? R.spend(rt.state, block, { actionId: sp.id })
      : R.spend(rt.state, block, { spellId: sp.id, level: sp.level, slot });
    let endedNote = '';
    if (sp.concentration) {
      const c = R.concentrate(next, sp.id);
      next = c.state;
      if (c.previous) endedNote = `Termina su concentración en ${spellById(c.previous)?.name || c.previous}.`;
    }
    await save(entry, next);
    const sc = block.spellcasting;
    const saveInfo = sp.blockAction
      ? { ability: sp.blockAction.ability, dc: sp.blockAction.dc, half: sp.blockAction.onSave === 'half' }
      : sp.saveAbility?.length && ABIL_KEY[sp.saveAbility[0]]
        ? {
            ability: ABIL_KEY[sp.saveAbility[0]],
            dc: sc?.dc ?? 10,
            half: /mitad|half/i.test(`${sp.brief || ''} ${sp.text || ''}`),
          }
        : null;
    const attackBonus = !saveInfo && sp.attackKind?.length ? (sc?.attack ?? 0) : null;
    const { rows, count } = damageRows(rt, sp, slot);
    const healing = rows.some(r => r.heal);
    const targets = hits.filter(h => h.combatant !== entry.id);
    const pcs = targets.filter(h => h.character);
    const foes = targets
      .filter(h => !h.character && h.combatant)
      .map(h => entryById(h.combatant))
      .filter(Boolean);
    const types = [...new Set(rows.filter(r => !r.heal).map(r => r.type))];
    const lines = [];
    let rolled = null;
    if (placement && globalThis.Board?.projectSpell) {
      try {
        Board.projectSpell(placement, Rules.spellImpact(sp, slot || sp.level).types, sp, slot || sp.level);
      } catch {
        /* la animación es opcional */
      }
    }
    const shareRoll = (label, roll) =>
      send(
        'roll',
        {
          boardOnly: true,
          combatantId: entry.id,
          label,
          rolls: roll.parts.flatMap(p => p.rolls),
          dice: RollDice.parts(roll.parts),
          diceTypes: RollDice.partTypes(roll.parts),
          total: roll.total,
        },
        null,
        'dm',
      ).catch(() => {});
    if (saveInfo) {
      rolled = rows.length && !healing ? rollDamage(rows, count) : null;
      const request = {
        caster: entry.name,
        spell: sp.name,
        ability: saveInfo.ability,
        abilityName: ABIL_ES[saveInfo.ability],
        dc: saveInfo.dc,
        half: saveInfo.half,
        damage: rolled?.total || 0,
        types: types.join(', '),
      };
      for (const h of pcs) await send('area-save', request, h.character);
      if (foes.length)
        await send('creature-save', { ...request, targets: foes.map(f => ({ id: f.id, name: f.name })) });
      if (rolled) {
        shareRoll(sp.name, rolled);
        lines.push(
          `Daño: <b>${rolled.total}</b> ${esc(types.join(', '))}${saveInfo.half ? ' (mitad si salvan)' : ''}.`,
        );
      }
      lines.push(
        `Salvación de ${ABIL_ES[saveInfo.ability]} CD ${saveInfo.dc}: ${
          pcs.length + foes.length
            ? [
                pcs.length ? `${pcs.length} ${pcs.length === 1 ? 'ficha tira' : 'fichas tiran'} su salvación` : '',
                foes.length ? `${foes.length} criatura(s) en «Salvaciones pendientes»` : '',
              ]
                .filter(Boolean)
                .join(' · ')
            : 'nadie en el área'
        }.`,
      );
    } else if (attackBonus != null) {
      for (const h of targets) {
        const row = h.character ? characterById(h.character) : null;
        const foe = h.character ? null : entryById(h.combatant);
        const name = row?.name || foe?.name || 'Objetivo';
        const ac = row ? PV.summarize(row.data).ac : foe?.ac;
        const natural = d20();
        const total = natural + attackBonus;
        const crit = natural === 20;
        const hit = crit || (natural !== 1 && ac != null && total >= ac);
        let text = `${esc(name)}: d20 ${natural} ${sign(attackBonus)} = <b>${total}</b> ${ac == null ? '' : `(CA ${ac})`} · ${hit ? (crit ? '¡crítico!' : 'impacta') : 'falla'}`;
        if (hit && rows.length) {
          const dmg = rollDamage(rows, count, crit);
          shareRoll(sp.name, dmg);
          text += ` · daño <b>${dmg.total}</b>`;
          if (row) {
            const attack = { total, natural, attackId: crypto.randomUUID() };
            await send(
              'attack',
              { ...attack, hit: true, attacker: entry.name, target: name, targetId: row.id },
              row.id,
            );
            await send(
              'damage',
              {
                amount: dmg.total,
                crit,
                attack,
                parts: dmg.parts.map(p => ({ amount: p.total, type: p.type })),
                source: entry.name + ': ' + sp.name,
              },
              row.id,
            );
          } else text += ' (aplicalo en la iniciativa)';
        }
        lines.push(text + '.');
      }
      if (!targets.length) lines.push('Sin objetivo: se gastó el uso.');
    } else if (rows.length) {
      rolled = rollDamage(rows, count);
      shareRoll(sp.name, rolled);
      lines.push(
        `${healing ? 'Curación' : 'Daño'}: <b>${rolled.total}</b>${types.length ? ' ' + esc(types.join(', ')) : ''}. Aplicalo a ${targets.length ? 'los objetivos' : 'quien corresponda'}.`,
      );
    } else lines.push('Efecto sin tirada: resolvelo en la mesa.');
    if (sp.concentration) lines.push('Queda concentrado en este conjuro.');
    if (endedNote) lines.push(endedNote);
    if (!sp.blockAction && sp.level && rt.block.spellcasting?.spells.find(x => x.id === sp.id)?.use === 'slot')
      lines.unshift(`Gasta un espacio de nivel ${slot}.`);
    modal(`${entry.name}: ${sp.name}`, lines.map(l => `<p>${l}</p>`).join(''), null);
  }

  // ---------- Recargas, legendarias y concentración ----------
  async function rollRecharge(entryId, id) {
    const rt = runtimeOf(entryById(entryId));
    if (!rt) throw Error('Esa criatura ya no está en el encuentro.');
    const r = R.recharge(rt.state, rt.block, id, MonsterUI.rollDice('1d6').total);
    await save(rt.entry, r.state);
    toast(`${r.name}: d6 ${r.roll} → ${r.success ? 'se recargó' : 'sigue sin recargar'}.`);
  }
  async function turnStarted(combatantId) {
    const rt = runtimeOf(entryById(combatantId));
    if (!rt) return;
    const { state, rolls } = R.startTurn(rt.state, rt.block, () => MonsterUI.rollDice('1d6').total);
    if (!rolls.length && !rt.state.legendary) return;
    await save(rt.entry, state);
    if (rolls.length)
      toast(
        `${rt.entry.name}: ` +
          rolls.map(r => `${r.name} d6 ${r.roll} → ${r.success ? 'recargado' : 'sin recargar'}`).join(' · '),
      );
  }
  async function legendary(entryId, cost) {
    const rt = runtimeOf(entryById(entryId));
    if (!rt) throw Error('Esa criatura ya no está en el encuentro.');
    const info = R.legendaryInfo(rt.block, rt.monster);
    await save(rt.entry, R.useLegendary(rt.state, rt.block.legendaryActions || info.max, cost));
  }
  async function patchState(entryId, fn) {
    const rt = runtimeOf(entryById(entryId));
    if (!rt) throw Error('Esa criatura ya no está en el encuentro.');
    await save(rt.entry, fn(R.normalize(rt.state, rt.entry.monsterId)));
  }

  if (typeof actions !== 'undefined')
    Object.assign(actions, {
      'rt-use': e => begin(e.dataset.entry, e.dataset.spell),
      'rt-cast': e => begin(e.dataset.entry, e.dataset.spell),
      'rt-aim-cancel': () => {
        stopAiming();
        refreshViews();
      },
      'rt-recharge': e => rollRecharge(e.dataset.entry, e.dataset.spell),
      'rt-legendary': e => legendary(e.dataset.entry, Number(e.dataset.cost) || 1),
      'rt-legendary-reset': e => patchState(e.dataset.entry, s => ({ ...s, legendary: 0 })),
      'rt-conc-end': e => patchState(e.dataset.entry, s => R.concentrate(s, '').state),
    });

  return {
    bindHooks: h => (hooks = h),
    runtimeOf,
    // Miniatura de una criatura homebrew sin ficha (modelo, forma y tamaño de su bloque) para su ficha del mapa.
    appearanceOf: entry => {
      const rt = runtimeOf(entry);
      return rt?.monster?.homebrew && typeof BoardCore !== 'undefined'
        ? BoardCore.blockTokenAppearance(rt.block, { raceModel: true })
        : null;
    },
    dockHtml,
    begin,
    resolve,
    turnStarted,
    aiming: () => aiming,
    SECTION,
  };
})();
